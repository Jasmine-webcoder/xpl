// v84: after a reset (or restore, or import) the old progress can't come back: not from a device that was away, not from an app
// stopped at a bad moment, an old window, or an old answer from the account. Each part has its own account.
const {chromium}=require('playwright');const H=require('./harness');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[],get=(p,f,a)=>p.evaluate(f,a);
  const until=async(f,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await wait(50)}return false};
  const clean=p=>until(()=>get(p,()=>syncState==='synced'&&!syncRun&&!pushT&&!localDirty()));
  const dev=async(db,o={})=>{const p=await H.device(b,db,{errs,signedIn:true,...o});await p.goto(H.URL);await clean(p);return p};
  const seed=async p=>{await get(p,()=>{S.xp=5000;S.gold=900;S.tasks=[{id:'t1',title:'Old quest',diff:'easy',done:false,children:[]}];S.habits=[{id:'h1',name:'Old habit',emoji:'💧',days:null,createdAt:'2026-11-01'}];S.skills[0].minutes=4000;S.skills[0].name='Old skill';
    for(let i=1;i<9;i++)addLog({type:'habit',habitId:'h1',title:'x'},'2026-11-0'+i);save()});await clean(p)};
  const pull=async p=>{await get(p,()=>requestSync({pull:true}));await clean(p)};
  const reset=async p=>{await get(p,()=>settingsSheet());await p.click('.sheet [value=reset]');await get(p,()=>{S.skills[0].name='New skill';S.xp=70;save()})};
  const look=p=>get(p,()=>S.xp+' '+S.skills.map(s=>s.name)+' '+S.tasks.length+S.habits.length+Object.keys(S.log).filter(k=>S.log[k].length).length);
  const acct=db=>{const c=JSON.parse(db.users.u1.core.json);return c.xp+' '+c.skills.map(s=>s.name)+' '+c.tasks.length+c.habits.length+db.users.u1.core.months.length};
  const NEW='70 New skill 000',OLD='5000 Old skill 118',OLDA='5000 Old skill 111';
  const two=async()=>{const db=H.makeDB(),A=await dev(db);await seed(A);const B=await dev(db);return{db,A,B}};
  const parts={
    // the device was away, changed something, and comes back after the reset
    async away(ok){for(const base of [true,false]){const{db,A,B}=await two();db.offline.add(B);
        await get(B,b=>{if(!b)localStorage.removeItem('questly.syncbase');S.gold-=5;S.xp+=10;S.habits[0].remind='08:00';S.skills[0].minutes+=5;save()},base);await reset(A);await clean(A);db.offline.delete(B);await pull(B);await pull(A);
        const w=base?'':' (and lost its last-synced copy)',r=[await look(A),await look(B),acct(db)];
        ok(r.every(x=>x===NEW),'a device that was away'+w+' takes the reset instead of bringing the old progress back: '+r.join(' | '));
        ok(await B.locator('#utoast:has-text("reset or restored")').count()===1,'...and says so'+w);
        if(!base)continue;
        // its old progress can still be brought back, there, and then wins everywhere
        await get(B,()=>{document.querySelector('#utoast button').click()});await B.click('.sheet [data-x=restore][data-k="questly.backup2"]');await clean(B);await pull(A);
        ok((await look(A)).startsWith('5010 Old skill')&&(await look(B)).startsWith('5010 Old skill'),'restoring that old copy there makes it the progress on both: '+await look(A));
        // and what the restore replaced is a copy too
        await get(B,()=>settingsSheet());await B.click('.sheet [data-x=restore][data-k="questly.backup2"]');await clean(B);await pull(A);
        ok(await look(A)===NEW&&await look(B)===NEW,'restoring once more swaps back: '+await look(A))}},
    // reset while the account has moved on
    async busy(ok){const{db,A,B}=await two();db.offline.add(A);await get(B,()=>{S.gold+=7;S.xp+=1;save()});await clean(B);await reset(A);db.offline.delete(A);await pull(A);await pull(B);
      ok(await look(A)===NEW&&await look(B)===NEW&&acct(db)===NEW,'a reset made offline still wins over what another device uploaded meanwhile: '+await look(B))},
    async twice(ok){const{db,A,B}=await two();db.offline.add(A);db.offline.add(B);await reset(A);await reset(B);await get(B,()=>{S.xp=71;save()});db.offline.delete(A);await pull(A);db.offline.delete(B);await pull(B);await pull(A);
      ok(await look(A)===NEW&&await look(B)===NEW&&await get(B,()=>S.rewards.length)===3,'two resets apart from each other: one of them, not a mix: '+await look(B))},
    // the app is stopped the moment newer progress has arrived
    async stopped(ok){const{db,A,B}=await two();await reset(A);await clean(A);
      const s=await get(B,async()=>{await requestSync({pull:true});const st=JSON.parse(localStorage.getItem('questly.v1'));return{xp:st.xp,ok:st._sync&&st._sync.ver===SY.ver&&st._sync.cleanU===st._u}});
      ok(s.xp===70&&s.ok,'progress that arrived is stored at once, together with the version it matches');
      // v83 could be left with old progress and a note about newer progress: starting v84 on that
      const P=await dev(db);const old=await get(P,()=>{const o={...S,xp:5000,tasks:[{id:'t1',title:'Old quest',diff:'easy',done:false,children:[]}],_u:S._u-50000};delete o.gen;return JSON.stringify(o)});
      await P.goto(H.URL+'version.js');await P.context().addInitScript(o=>{if(location.protocol==='http:'&&!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('questly.v1',o)}},old);
      const n=db.pushes;await P.goto(H.URL);await clean(P);ok(await look(P)===NEW&&acct(db)===NEW,'old progress left behind by v83 is not uploaded: '+await look(P));
      ok(await get(P,()=>JSON.parse(localStorage.getItem('questly.backup2')).S.xp)===5000,'...it is kept as a copy')},
    async v83(ok){const db=H.makeDB(),A=await dev(db);await seed(A);   // an ordinary update from v83: no note in the stored progress, changes not uploaded yet
      const st=await get(A,()=>{const o={...S,gold:905,_u:S._u+10};return JSON.stringify(o)});await A.goto(H.URL+'version.js');await A.context().addInitScript(o=>{if(location.protocol==='http:'&&!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('questly.v1',o)}},st);
      await A.goto(H.URL);await clean(A);ok(await get(A,()=>S.gold)===905&&JSON.parse(db.users.u1.core.json).gold===905,'updating from v83 keeps a change that was still waiting')},
    async gone(ok){const db=H.makeDB(),A=await dev(db);await seed(A);await A.goto(H.URL+'version.js');await A.context().addInitScript(()=>{if(location.protocol==='http:'&&!sessionStorage.x){sessionStorage.x=1;localStorage.removeItem('questly.v1')}});
      await A.goto(H.URL);await clean(A);ok(await look(A)===OLD&&acct(db)===OLDA,'a device that lost its stored progress gets it from the account, and does not empty the account: '+await look(A))},
    // two windows of one browser, the old one closes last
    async windows(ok){const db=H.makeDB(),a=await dev(db);await seed(a);const c=await a.context().newPage();c.on('dialog',d=>d.accept());await c.goto(H.URL);await clean(c);   // c isn't told about uploads, like a sleeping tab
      db.pages.delete(a);await reset(c);await clean(c);await c.close();await a.goto(H.URL+'version.js');await a.goto(H.URL);await clean(a);
      ok(await look(a)===NEW&&acct(db)===NEW,'an old window closing last does not bring its progress back: '+await look(a));
      const d=await a.context().newPage();await d.goto(H.URL);await clean(d);db.pages.add(d);db.pages.add(a);await get(a,()=>{S.gold+=3;save()});await clean(a);
      ok(await until(async()=>await get(d,()=>S.gold)===await get(a,()=>S.gold)),'a second window follows what the first one uploads')},
    // the account answers with an old copy once
    async oldanswer(ok){const db=H.makeDB(),A=await dev(db);await get(A,()=>{S.xp=60;save()});await clean(A);const old=JSON.parse(JSON.stringify(db.users.u1));await get(A,()=>{S.xp=90;save()});await clean(A);const now=db.users.u1;
      await A.goto(H.URL+'version.js');db.users.u1=old;await A.goto(H.URL);await clean(A);db.users.u1=now;await get(A,([c,v])=>window.__fireWatch(c,v),[now.core,now.core.rev]);
      ok(await until(()=>get(A,()=>S.xp===90)),'after an old answer, the live update puts it right by itself')},
    async claim(ok){const{db,A,B}=await two();db.offline.add(B);await get(B,()=>{S.gold=1;S.tasks.push({id:'t2',title:'Stray',diff:'easy',done:false,children:[]});save()});
      await get(A,()=>settingsSheet());await A.click('.sheet [data-x=claim]');await clean(A);db.offline.delete(B);await pull(B);
      ok(await look(B)===OLD&&await get(B,()=>S.gold)===900,'"Use this progress on all devices" replaces what is on the other one: '+await look(B));
      const f=await get(A,()=>JSON.stringify({...S,xp:1234,gen:undefined}));await get(A,()=>settingsSheet());await A.setInputFiles('#impf',{name:'b.json',mimeType:'application/json',buffer:Buffer.from(f)});
      ok(await until(()=>get(A,()=>S.xp===1234)),'import works');await clean(A);await pull(B);ok(await get(B,()=>S.xp)===1234,'...and an imported backup reaches the other device')},
    // the other device hasn't been updated yet: v83 resets without a gen
    async oldapp(ok){const{db,A,B}=await two();await get(A,()=>{claimAll()});await clean(A);await pull(B);
      await get(B,()=>{S=defaultState();S.skills[0].name='New skill';S.xp=70;save()});await clean(B);await pull(A);ok(await look(A)===NEW&&acct(db)===NEW,'a reset on a device still on v83 is respected: '+await look(A))},
    // ordinary syncing is still a merge
    async merge(ok){const{db,A,B}=await two();await reset(A);await clean(A);await pull(B);db.offline.add(B);
      await get(B,()=>{S.gold+=5;S.tasks.push({id:'b',title:'From B',diff:'easy',done:false,children:[]});save()});await get(A,()=>{S.gold+=2;S.tasks.push({id:'a',title:'From A',diff:'easy',done:false,children:[]});save()});await clean(A);
      const g=await get(A,()=>S.gold);db.offline.delete(B);await pull(B);await pull(A);const r=await get(A,()=>S.tasks.map(t=>t.id).sort().join()+S.gold);ok(r==='a,b'+(g+5),'after a reset, changes on both devices still add up: '+r);
      // the routine copy and the one from the reset are apart
      const k=await get(B,()=>[JSON.parse(localStorage.getItem('questly.backup2')).S.xp,JSON.parse(localStorage.getItem('questly.backup')).S.xp]);ok(k[0]===5000&&k[1]===70,'syncing does not overwrite the copy kept from before the reset: '+k);
      await get(B,()=>doSignOut());await until(()=>get(B,()=>!SY.uid));ok(await get(B,()=>!localStorage.getItem('questly.backup2')&&!localStorage.getItem('questly.backup')),'signing out removes the copies')},
    // storage full: the progress is still saved
    async full(ok){const db=H.makeDB(),A=await dev(db);await get(A,()=>{localStorage.setItem('questly.backup','x'.repeat(2e6));for(let n=4e6,i=0;n>50;n=Math.floor(n/2))try{localStorage.setItem('fill'+i++,'x'.repeat(n))}catch(e){}S.xp=321;S.note='y'.repeat(9e5);save();persistNow()});
      ok(await get(A,()=>JSON.parse(localStorage.getItem('questly.v1')).xp)===321,'with the storage full, the spare copies make room for the progress')}};
  const only=process.argv[2],run=Object.entries(parts).filter(([k])=>!only||k===only);let bad=0;
  const one=async([k,f])=>{const out=[];try{await f((c,m)=>{out.push((c?'PASS ':'FAIL ')+m);if(!c)bad++})}catch(e){bad++;out.push('FAIL '+k+' crashed: '+e.message.split('\n')[0])}console.log(out.join('\n'))};
  for(let i=0;i<run.length;i+=4)await Promise.all(run.slice(i,i+4).map(one));
  console.log((errs.length?'FAIL':'PASS')+' no page errors '+errs.join(' | '));
  if(bad||errs.length)process.exitCode=1;await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
