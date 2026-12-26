// Daily habits checklist on Home, separate from skills
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(8773),db=H.makeDB(),errs=[];const URL='http://localhost:8773/';
const p=await H.device(b,db,{errs,signedIn:true,w:1280,h:860});await p.goto(URL);await wait(600);
const wd=await p.evaluate(()=>wdayOf(dkey()));
ok((await p.textContent('.hlist')).includes('vitamins or a stretch'),'empty habits list invites you to add some');
// add Vitamins (every day) inline
await p.click('[data-act=cmp-add][data-slot="d:add"]');await p.fill('.cmp-name','Take vitamins');await p.press('.cmp-name','Enter');await wait(150);await p.press('.cmp-name','Escape');
// add Gym on two days that are not today
await p.click('[data-act=cmp-add][data-slot="d:add"]');await p.fill('.cmp-name','Gym');await p.click('.cmp-chip[data-k=days]');await wait(80);
const others=[(wd+1)%7,(wd+3)%7],keep=new Set(others);for(const d of [0,1,2,3,4,5,6])if(!keep.has(d))await p.click(`.pop .dayt[data-d="${d}"]`);
ok(await p.locator('.mn-ev, .mn-con, .every, .cycle').count()===0,'the Days menu has no "Every N days" or cycle row');
ok((await p.textContent('.cmp-chip[data-k=days]')).trim().length>0&&!(await p.textContent('.cmp-chip[data-k=days]')).includes('Every day'),'Days chip shows the picked days');
await p.keyboard.press('Escape');await p.press('.cmp-name','Enter');await wait(150);await p.press('.cmp-name','Escape');await wait(100);
const hs=await p.evaluate(()=>S.habits.map(h=>({n:h.name,d:h.days||null})));
ok(hs.length===2&&hs[0].d===null&&JSON.stringify(hs[1].d)===JSON.stringify([...others].sort()),'habits saved with their days '+JSON.stringify(hs));
ok(await p.locator('.hrow:not(.later)').count()===1&&(await p.textContent('.hr-more')).includes('1 more on other days'),'only habits due today show; "1 more on other days"');
await p.click('.hr-more');ok(await p.locator('.hrow.later').count()===1&&(await p.textContent('.hrow.later')).includes('Gym'),'expanding shows the other habit with its days');
// tick
const x0=await p.evaluate(()=>[S.xp,S.gold]);const vid=await p.evaluate(()=>S.habits[0].id);
await p.click(`[data-act=daily][data-id="${vid}"]`);await wait(150);
const x1=await p.evaluate(()=>[S.xp,S.gold]);ok(x1[0]-x0[0]===5&&x1[1]-x0[1]===1,'tick: +5 XP, +1 gold');
ok(await p.locator('.hrow.done').count()===1&&(await p.textContent('.hr-count')).includes('1/1')&&(await p.textContent('.lvl-card')).includes('1/1'),'row marked done; counts 1/1');
await p.click(`[data-act=daily][data-id="${vid}"]`);await wait(150);ok((await p.evaluate(()=>S.xp))===x0[0],'ticking again undoes it');
// good and bad days skip days off: Gym due on its days, done on the last 3 scheduled days
const st=await p.evaluate(()=>{const h=S.habits[1],t=dkey();h.createdAt=addDays(t,-40);let k=addDays(t,-1),n=0;while(n<3){if(habitDue(h,k)){addLog({type:'daily',habitId:h.id,xp:5,gold:1,title:'x'},k);n++}k=addDays(k,-1)}const d=habitDays(h);return[d.good,d.n,Array.from({length:30},(_,i)=>addDays(t,-i)).filter(k=>habitDue(h,k)&&(k!==t||habitDone(h,k))).length]});
ok(st[0]===3&&st[1]===st[2]&&st[1]<25,'good and bad days count scheduled days only ('+st+')');
// no penalty for habits
const g0=await p.evaluate(()=>{S.habits[0].createdAt=addDays(dkey(),-5);const g=S.gold;S.skills[0].penalizedThrough=S.skills[0].createdAt=addDays(dkey(),-9);migrate();newDay();return S.gold-g});ok(g0===0,'missed habit and skill days cost no gold');
// all done
await p.click(`[data-act=daily][data-id="${vid}"]`);await wait(400);
await p.evaluate(()=>{S.habits.push({id:'hm',name:'Meditate',emoji:'🧘',createdAt:dkey()});save();render()});await p.click('[data-act=daily][data-id="hm"]');await wait(500);
ok(await p.locator('.celebrate').count()===1&&(await p.textContent('.celebrate')).includes('ALL DONE'),'ticking the last one celebrates ALL DONE');
await wait(2500);
// edit + delete with undo
await p.click('.hrow[data-id="hm"] b');await wait(120);ok(await p.inputValue('.cmp-name')==='Meditate','tapping a row opens it for editing');
await p.fill('.cmp-name','Meditate 10 min');await p.click('.cmp [data-c=ok]');await wait(150);ok(await p.evaluate(()=>getHabit('hm').name)==='Meditate 10 min','rename saved');
await p.click('.hrow[data-id="hm"] b');await p.click('.cmp-chip[data-k=more]');await p.click('.pop .mi[data-v=del]');await wait(150);
ok(!(await p.evaluate(()=>!!getHabit('hm'))),'delete removes it');await p.click('#utoast button');await wait(150);ok(await p.evaluate(()=>!!getHabit('hm')),'Undo restores it');
// skill play
await p.evaluate(()=>{S.skills=[{id:'sk',name:'Coding',emoji:'💻',color:'#6bc8ff',minutes:60,createdAt:dkey(),penalizedThrough:dkey(),attrs:[],asc:{}}];UI.view='skills';save();render()});
ok(await p.locator('.card.skill .check.play').count()===1&&await p.locator('.card.skill [data-act=habit]').count()===0,'skills show ▶ instead of a check-in');
await p.click('[data-act=skill-play][data-id=sk]');await wait(150);ok(await p.evaluate(()=>S.timer.running&&S.timer.skillId==='sk'),'▶ starts the timer on that skill');
await p.evaluate(()=>timerReset());
// progress + day log
await p.evaluate(()=>{UI.view='progress';UI.statP='today';render()});ok(/\d+ good · \d+ bad/.test(await p.textContent('.card-list')),'Progress lists good and bad days');
ok(+(await p.textContent('.psum-g div:nth-child(2) b'))===2,'Progress counts today\'s habit ticks');
await p.evaluate(()=>{UI.view='cal';render();dayLogSheet(dkey())});ok((await p.textContent('.sheet .daylog')).includes('Did Take vitamins'),'day log shows habit ticks');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// phone + sync
await wait(1500);
const q=await H.device(b,db,{errs,signedIn:true});await q.goto(URL);await wait(900);
ok(await q.evaluate(()=>S.habits.length)===3,'habits sync to the second device');
await q.evaluate(()=>{UI.view='home';render()});await q.click('#fab');await wait(150);ok(await q.locator('.cmp.dock').count()===1&&(await q.getAttribute('.cmp-name','placeholder')).includes('Daily habit'),'phone + opens the habit box');
ok(await q.evaluate(()=>{S.habits.push({id:'hx',name:'Old',emoji:'💊',createdAt:dkey(),every:21},{id:'hy',name:'Old2',emoji:'💊',createdAt:dkey(),cycle:{on:21,off:7,from:dkey()}});migrate();
  return S.habits.filter(h=>h.id==='hx'||h.id==='hy').every(h=>h.every===undefined&&h.cycle===undefined&&habitDue(h,dkey())&&habitDue(h,addDays(dkey(),3)))}),'a saved "every N days" or cycle habit loads as an every-day habit');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
