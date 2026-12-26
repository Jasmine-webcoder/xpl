// v88: more good days than bad: the score per habit, the steps it climbs, and no streaks or gold loss anywhere
const {chromium}=require('playwright');const H=require('./harness');const fs=require('fs');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// mk(id, age in days, days ago that are bad, weekdays): a habit with its past filled in
const lib=()=>{window.mk=(id,age,bad,days=null,extra={})=>{const t=dkey(),h={id,name:id,emoji:'💪',createdAt:addDays(t,-age),days,...extra};S.habits.push(h);
    for(let i=1;i<=age;i++){const k=addDays(t,-i);if(habitDue(h,k)&&!(typeof bad==='function'?bad(i):bad.includes(i)))addLog({type:'daily',habitId:id,xp:5,gold:1,title:'x'},k)}return h};
  window.wipe=()=>{S.habits=[];S.log={};S.gold=100;S.settings.tourDone=true};
  window.steps=()=>Object.values(S.log).flat().filter(e=>e.type==='step').map(e=>e.step+'/'+e.gold).join()};
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  const p=await H.device(b,H.makeDB(),{errs,signedIn:true,w:390,h:844,touch:true});await p.goto(H.URL);await wait(900);await p.evaluate(lib);const S_=(f,a)=>p.evaluate(f,a);
  // the score
  const s=await S_(()=>{wipe();const o={},sc=h=>{const x=habitScore(h);return[x.good,x.bad.length,x.text,x.step]};
    o.three=sc(mk('a',16,[2,6,10,14]));o.today=habitDays(getHabit('a')).bad.includes(dkey());
    o.old=sc(mk('b',60,i=>i>=30));o.none=sc(mk('c',20,[]));o.floor=sc(mk('d',29,[1,2,3,4,5,6]));o.young=sc(mk('e',13,[]));o.two=sc(mk('f',14,[]));
    const g=mk('g',29,[],[1,3,5]);o.off=sc(g);o.due=Array.from({length:29},(_,i)=>addDays(dkey(),-i-1)).filter(k=>habitDue(g,k)).length;
    o.allbad=sc(mk('h',5,i=>true));o.fresh=sc(mk('i',0,[]));return o});
  ok(s.three.join()==='12,4,3 to 1,3','12 good and 4 bad is 3 to 1 '+s.three);ok(!s.today,"today isn't bad before it's over");
  ok(s.old.join()==='29,0,29 to 0,10','bad days older than 30 days are gone '+s.old);ok(s.none[2]==='20 to 0','no bad days shows the counts '+s.none);
  ok(s.floor.join()==='23,6,3.8 to 1,3','3.83 shows as 3.8, still on step 3 '+s.floor);ok(s.young[3]===0&&s.two[3]===10,'steps start when the habit is two weeks old');
  ok(s.off[0]===s.due&&s.off[1]===0,'days off count neither way '+s.off);ok(s.allbad[2]==='0 to 1'&&s.fresh[2]==='0 to 0','only bad days, and a brand-new habit '+s.allbad+' '+s.fresh);
  // "n more good days" holds when you follow it day by day
  const f=await S_(()=>{const bad=[],out=[];for(const [n,pat,days] of [['p',i=>i%4===0,null],['q',i=>i%2===0,null],['r',i=>[3,8,9,20].includes(i),null],['s',i=>i%5===0,[1,3,5,6]]]){const h=mk(n,50,pat,days),x=habitScore(h),left=daysToStep(h,x.next);
      let done=0,hit=null;for(let i=0;i<40&&hit===null;i++){const k=addDays(dkey(),i);if(habitDue(h,k))done++;const w=habitDays(h,k,true);if(w.good>=x.next*Math.max(1,w.bad.length))hit=done}out.push([x.text,x.next,left,hit].join('/'));if(left!==hit)bad.push(n)}
    const w=mk('w',60,[],[2]);return{bad,out,weekly:daysToStep(w,10),wk:habitScore(w).step}});
  ok(!f.bad.length,'the days still to go are right '+f.out.join(' '));ok(f.weekly===null&&f.wk>=4,'a once-a-week habit stops at the highest step it can reach');
  // reaching a step: paid once. 12 good and 4 bad (3 to 1), then fixing the past days
  await S_(()=>{wipe();mk('gym',16,[2,6,10,14]);UI.view='home';save();render()});await wait(100);
  ok((await p.textContent('.hrow[data-id=gym] .hr-st'))==='3 to 1','Home shows the score');
  await p.click('.hrow[data-id=gym] .hcheck');await wait(150);ok(await S_(()=>getHabit('gym').step===3&&S.gold===101&&!steps()),'a habit from before starts at its step, unpaid');
  ok(/3\.2 to 1/.test(await p.textContent('#toasts')),'the message after a tick says the score');
  await p.click('.hrow[data-id=gym] .hr-log');await wait(250);const d2=await S_(()=>addDays(dkey(),-2)),d6=await S_(()=>addDays(dkey(),-6));
  const back=async k=>{if(!await p.locator(`.hl-d[data-k="${k}"]`).count()){await p.click('.hl-nav [data-m="-1"]');await wait(80)}await p.click(`.hl-d[data-k="${k}"]`);await wait(200)};
  ok(/3\.2good days per bad day/.test(await p.textContent('.hl-score'))&&/Next: 4 to 1/.test(await p.textContent('.hl-score')),'the log shows the score and the next step');
  await back(d2);ok(await S_(()=>getHabit('gym').step===4&&S.gold===142&&steps()==='4/40'),'fixing a past day reaches 4 to 1: +40 gold '+await S_(()=>[S.gold,steps()]+''));
  await wait(500);ok(/4 TO 1/.test(await p.textContent('.celebrate')),'and it cheers');const cb=await p.evaluate(()=>[...document.querySelectorAll('.celebrate .sub')].every(e=>{const r=document.createRange();r.selectNodeContents(e);const q=r.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth}));ok(cb,'the cheer fits a phone');
  await back(d2);ok(await S_(()=>getHabit('gym').step===3&&S.gold===101&&!steps()),'unticking it takes the step and its gold back');
  await p.click('#utoast button');await wait(200);ok(await S_(()=>getHabit('gym').step===4&&S.gold===142&&steps()==='4/40'),'Undo gives both back');
  await S_(()=>{const e=Object.values(S.log).flat().find(e=>e.type==='step'),l=S.log[dkey()];l.splice(l.indexOf(e),1);addLog(e,addDays(dkey(),-1));toggleDaily('gym',addDays(dkey(),-2))});   // as if it was reached yesterday
  ok(await S_(()=>habitScore(getHabit('gym')).step===3&&getHabit('gym').step===4&&S.gold===101+40),'dropping later keeps the gold');
  await S_(()=>toggleDaily('gym',addDays(dkey(),-2)));ok(await S_(()=>S.gold===142&&steps()==='4/40'),"climbing back to the same step doesn't pay twice");
  await S_(k=>toggleDaily('gym',k),d6);ok(await S_(()=>getHabit('gym').step===5&&steps().split(',').includes('5/50')),'the next one, 5 to 1, pays 50');
  ok(await S_(()=>{wipe();mk('new',14,[],null,{step:0});toggleDaily('new');return getHabit('new').step===10&&S.gold===201&&steps()==='10/100'}),'several steps at once: only the highest pays');
  await S_(()=>document.querySelectorAll('.backdrop,.celebrate').forEach(e=>e.remove()));
  // a new habit in its first two weeks
  await S_(()=>{wipe();mk('n',5,[2]);render();habitLogSheet(getHabit('n'))});await wait(150);ok(/Steps to climb start on/.test(await p.textContent('.hl-score')),'the log says when steps start');
  await S_(()=>{document.querySelectorAll('.backdrop').forEach(e=>e.remove());mk('m',70,i=>i>30&&i%2===0);habitLogSheet(getHabit('m'))});await wait(150);ok(/A month ago 1.1 to 1/.test(await p.textContent('.hl-score'))&&/Top step reached/.test(await p.textContent('.hl-score')),'the log compares with a month ago');
  await S_(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
  // no streaks or gold loss left, on any page
  const left=await S_(()=>{wipe();mk('gym',40,[3]);S.gold=50;S.settings.penalty=5;const sk=S.skills[0];sk.createdAt=sk.penalizedThrough=addDays(dkey(),-10);migrate();const bad=[],chk=n=>{const x=document.body.innerText;const m=x.match(/🔗|🔥|streak|\bchain|don't break|gold lost/i);if(m)bad.push(n+': '+m[0])};
    S.trees=[{id:'t1',goal:'Guitar',emoji:'🎯',color:'#a66bff',createdAt:addDays(dkey(),-9),nodes:[{id:'a',name:'Basics',emoji:'🎼',skillId:sk.id,hours:20,parentId:null,unlockedAt:addDays(dkey(),-9),startMin:0,doneAt:null}]}];logTime(sk.id,30);
    for(const v of ['home','skills','progress','tree','shop','tasks']){UI.view=v;UI.treeId=null;render();chk(v)}
    for(const [n,f] of [['skill',()=>skillSheet(sk)],['goal',()=>goalSheet(S.trees[0])],['log',()=>habitLogSheet(S.habits[0])],['settings',()=>settingsSheet()],['ranks',()=>infoSheet('ranks')],['goals',()=>infoSheet('goals')]]){f();chk(n);document.querySelectorAll('.backdrop').forEach(e=>e.remove())}
    return{bad,gold:S.gold,pen:Object.values(S.log).flat().filter(e=>e.type==='penalty').length,set:S.settings.penalty,thr:sk.penalizedThrough===addDays(dkey(),-1)}});
  ok(!left.bad.length,'no streaks, chains or gold loss on any page '+left.bad.join(' | '));ok(left.gold===56&&!left.pen&&left.set===0&&left.thr,'ten days without skill time cost nothing, and older versions are told so '+JSON.stringify(left));
  await p.context().close();
  // two devices on one account
  const db=H.makeDB(),A=await H.device(b,db,{errs,signedIn:true});await A.goto(H.URL);await wait(900);await A.evaluate(lib);
  await A.evaluate(()=>{wipe();mk('gym',16,[2,6,10,14]);toggleDaily('gym');save();return requestSync({manual:true})});
  const B=await H.device(b,db,{errs,signedIn:true});await B.goto(H.URL);await wait(900);await B.evaluate(()=>requestSync({pull:true}));
  await A.evaluate(()=>{toggleDaily('gym',addDays(dkey(),-2));return requestSync({pull:true})});await B.evaluate(()=>requestSync({pull:true}));
  const two=[];for(const d of [A,B])two.push(await d.evaluate(()=>[habitScore(getHabit('gym')).text,getHabit('gym').step,S.gold].join('|')));ok(two[0]===two[1]&&two[0].includes('|4|'),'both devices show the same score, step and gold '+two.join('  '));
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
