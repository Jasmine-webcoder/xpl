// v57: sync between devices whose clocks disagree, merging when both changed, resume check
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];const get=(p,f,a)=>p.evaluate(f,a);
  const Q=(id,title)=>({id,title,diff:'easy',done:false,open:true,children:[]});
  const resume=p=>p.evaluate(()=>{lastPull=0;document.dispatchEvent(new Event('visibilitychange'))});
  // ---- iPhone signs in first with some progress; the Linux PC's clock is 3 hours behind
  const P=await H.device(b,db,{errs,signedIn:true});await P.goto(H.URL);await wait(900);
  await get(P,q=>{S.tasks.push(q);save()},Q('q1','Read a chapter'));await wait(1800);
  const L=await H.device(b,db,{errs,signedIn:true,w:1280,h:800,clockMin:-180});await L.goto(H.URL);await wait(1200);
  ok(await get(L,()=>S.tasks.some(t=>t.id==='q1')),'Linux (clock 3h behind) downloads the phone\'s progress');
  // ---- the bug: Linux changes didn't reach the phone because Linux's save times looked older
  await get(L,q=>{S.tasks.push(q);save();render()},Q('q2','Made on Linux'));await wait(2500);
  ok(await get(P,()=>S.tasks.some(t=>t.id==='q2')),'Linux change reaches the phone live, despite the clock');
  await P.reload();await wait(1200);
  ok(await get(P,()=>S.tasks.some(t=>t.id==='q2')),'...and is still there after reopening the phone app');
  ok(/✓ Synced · /.test(await get(P,()=>syncLabel())),'Settings shows when it last synced');
  // ---- phone was in the background (no live updates): coming back checks the account
  db.offline.add(P);await get(L,q=>{S.tasks.push(q);save()},Q('q3','While the phone slept'));await wait(2000);db.offline.delete(P);
  ok(!(await get(P,()=>S.tasks.some(t=>t.id==='q3'))),'(phone missed the live update)');
  await resume(P);await wait(1500);
  ok(await get(P,()=>S.tasks.some(t=>t.id==='q3')),'reopening the app pulls what it missed');
  // ---- both change at once: merged, nothing lost, counters add up
  const g0=await get(P,()=>S.gold),x0=await get(P,()=>S.xp),c0=db.conflicts||0;
  db.offline.add(P);
  await get(P,()=>{S.rewards.push({id:'rw1',name:'Movie night',emoji:'🎬',cost:80});logTime(S.skills[0].id,30,'Manual');S.gold+=5;save()});await wait(400);
  const xP=await get(P,()=>S.xp);
  await get(L,()=>{S.tasks=S.tasks.filter(t=>t.id!=='q1');S.tasks.push({id:'q4',title:'Second Linux quest',diff:'easy',done:false,open:true,children:[]});S.gold+=10;save()});await wait(2000);
  db.offline.delete(P);await get(P,()=>requestSync());await wait(3500);   // the stale phone tries to upload straight away
  const st=p=>get(p,()=>({t:S.tasks.map(t=>t.id).sort().join(),rw:S.rewards.some(r=>r.id==='rw1'),gold:S.gold,xp:S.xp,logs:Object.values(S.log).flat().filter(e=>e.type==='time').length}));
  const sp=await st(P),sl=await st(L);
  ok(sp.t==='q2,q3,q4'&&sl.t==='q2,q3,q4','quests merged on both: Linux\'s new quest kept, its deleted quest stays deleted ('+sp.t+' / '+sl.t+')');
  ok(sp.rw&&sl.rw,'phone\'s new reward kept on both');
  ok(sp.xp===xP&&sl.xp===xP&&xP>x0&&sp.logs>=1&&sl.logs===sp.logs,'phone\'s logged time and XP kept on both');
  ok(sp.gold===sl.gold&&sp.gold>=g0+15,'gold changes from both devices add up ('+g0+' → '+sp.gold+')');
  ok((db.conflicts||0)>c0,'the stale copy was not allowed to overwrite the account (it merged instead)');
  ok(await P.locator('.sheet h3:has-text("Which progress")').count()===0,'no "which to keep" pop-up');
  // ---- an upload from an older app version (no version id) still gets picked up
  await get(P,()=>{});const cur=db.users.u1.core,js=JSON.parse(cur.json);js.tasks.push(Q('q5','From an old app'));
  db.users.u1.core={u:cur.u-999999,device:'old-device',json:JSON.stringify(js),months:cur.months};
  await get(P,c=>window.__fireWatch(c),db.users.u1.core);await wait(1500);
  ok(await get(P,()=>S.tasks.some(t=>t.id==='q5')),'upload from an older app version is picked up');
  await wait(1500);await resume(L);await wait(1500);
  ok(await get(L,()=>S.tasks.some(t=>t.id==='q5')),'...and reaches the other device too');
  // ---- merge rule: only the listed counters add up, not any field that happens to share a name
  const m=await get(P,()=>merge3({xp:1,pets:[{id:'p',xp:10}],skills:[{id:'a',minutes:5}],other:{minutes:3}},{xp:3,pets:[{id:'p',xp:12}],skills:[{id:'a',minutes:8}],other:{minutes:4}},{xp:2,pets:[{id:'p',xp:15}],skills:[{id:'a',minutes:6}],other:{minutes:9}}));
  ok(m.xp===4&&m.pets[0].xp===17&&m.skills[0].minutes===9,'counters from both devices add up (XP, pet XP, skill minutes)');
  ok(m.other.minutes===4,'an unrelated field called "minutes" is not added up (this device\'s edit wins)');
  // ---- a burst of saves and a watcher event during an upload: one sync at a time, ends synced
  await wait(2500);const n0=db.pushes;
  await get(P,()=>{for(let i=0;i<5;i++){S.gold+=1;save()}requestSync();requestSync({pull:true});window.__fireWatch({u:1,device:'zz'},'other');S.gold+=1;save()});
  await wait(4000);
  ok(db.pushes-n0>=1&&db.pushes-n0<=3,'burst of saves: '+(db.pushes-n0)+' upload(s), not one per save');
  ok(await get(P,()=>syncState==='synced'&&!syncRun&&!localDirty()),'...and it ends synced, nothing left running');
  const ag=JSON.parse(db.users.u1.core.json).gold,pg=await get(P,()=>S.gold);ok(ag===pg,'the account has the last save ('+ag+' / '+pg+')');
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
