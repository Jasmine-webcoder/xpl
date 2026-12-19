// v52: "every N days" habits: due N days after the last tick, and still due each day until ticked
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const [w,h,n] of [[390,844,'phone'],[1280,800,'desk']]){const errs=[];const p=await H.device(b,H.makeDB(),{signedIn:true,errs,w,h,touch:w<500});await p.goto(H.URL);await wait(1000);
  await p.evaluate(()=>{S.habits=[];S.log={};UI.view='home';save();render()});await wait(150);
  // 1. make one from the Days menu
  await p.click('[data-act=cmp-add][data-slot="d:add"]');await p.fill('.cmp-name','Change filter');await p.click('.cmp-chip[data-k=days]');await wait(100);
  ok(await p.locator('.mn-ev').count()===1&&await p.locator('[data-evn]').count()===6,n+': the Days menu has an "Every N days" row with quick picks');
  if(w<500){await p.screenshot({path:'habitevery_menu.png'})}
  await p.click('[data-evn="21"]');await wait(100);
  ok((await p.textContent('.cmp-chip[data-k=days]')).includes('Every 21 days'),n+': the chip reads "Every 21 days"');
  await p.press('.cmp-name','Enter');await wait(150);await p.press('.cmp-name','Escape');await wait(100);
  let hb=await p.evaluate(()=>S.habits.map(h=>({n:h.name,every:h.every,days:h.days||null})));
  ok(hb.length===1&&hb[0].every===21&&hb[0].days===null,n+': saved as every 21 days '+JSON.stringify(hb));
  // typing a number in the field, and + / −
  await p.click('.hrow .hr-main b');await wait(200);await p.click('.cmp-chip[data-k=days]');await wait(100);
  await p.click('[data-ev="1"]');await wait(60);ok((await p.textContent('.cmp-chip[data-k=days]')).includes('Every 22 days'),n+': + makes it 22');
  await p.fill('.mn-ev','45');await wait(60);ok((await p.textContent('.cmp-chip[data-k=days]')).includes('Every 45 days'),n+': typing 45 sets it');
  await p.click('.mi[data-v=wkd]');await wait(100);ok((await p.textContent('.cmp-chip[data-k=days]')).includes('Weekdays'),n+': picking Weekdays switches back');
  await p.click('.cmp-chip[data-k=days]');await wait(100);await p.click('[data-evn="21"]');await wait(100);
  await p.press('.cmp-name','Enter');await wait(200);
  hb=await p.evaluate(()=>S.habits.map(h=>({every:h.every,days:h.days||null})));ok(hb[0].every===21&&hb[0].days===null,n+': saved again as every 21 days '+JSON.stringify(hb));
  await p.evaluate(()=>{S.habits[0].days=[1,2,3,4,5];delete S.habits[0].every});
  // 2. due logic
  const r=await p.evaluate(()=>{const t=dkey(),D=i=>addDays(t,-60+i),hb={id:'hf',name:'Filter',emoji:'🫧',createdAt:D(0),every:21};S.habits=[hb];S.log={};
    const tick=i=>addLog({type:'daily',habitId:'hf',xp:DAILY_XP,gold:DAILY_GOLD,title:'Did Filter'},D(i));
    const due=i=>habitDue(hb,D(i)),o={};
    o.first=due(0);tick(0);o.gap=[1,10,20].map(due);o.d21=due(21);o.late=[22,23].map(due);tick(23);o.after=[24,43].map(due);o.d44=due(44);
    tick(44);o.next=habitNextDue(hb,D(44))===D(65);
    const c=dailyChain(hb);o.st=[cDayState(c,D(10),t),cDayState(c,D(21),t),cDayState(c,D(23),t)];o.streak=chainCalc(c);
    return o});
  ok(r.first,'due the day it is made');
  ok(r.gap.every(x=>!x)&&r.d21,'ticked on day 0: not due on days 1–20, due on day 21');
  ok(r.late.every(Boolean),'not ticked on day 21: still due on days 22 and 23');
  ok(r.after.every(x=>!x)&&r.d44,'ticked late on day 23: next due on day 44');
  ok(r.next,'next due is 21 days after the last tick');
  ok(r.st[0]==='off'&&r.st[1]==='miss'&&r.st[2]==='done','log: days in between are days off, a late day is missed ('+r.st.join(' ')+')');
  // 3. Home: not due → "more on other days" with next date; overdue → main list
  await p.evaluate(()=>{const t=dkey();S.habits=[{id:'hf',name:'Filter',emoji:'🫧',createdAt:addDays(t,-30),every:21}];S.log={};
    addLog({type:'daily',habitId:'hf',xp:DAILY_XP,gold:DAILY_GOLD,title:'Did Filter'},addDays(t,-5));UI.moreHabits=true;render()});await wait(200);
  const later=await p.evaluate(()=>{const r=document.querySelector('.hrow.later[data-id=hf]');return r?r.querySelector('.hr-days').textContent:null});
  const want=await p.evaluate(()=>parseKey(addDays(dkey(),16)).toLocaleDateString(undefined,{month:'short',day:'numeric'}));
  ok(later&&later.includes('Every 21 days')&&later.includes('next '+want),n+': not due: in "more on other days" with the next date ('+later+')');
  if(w<500){await p.evaluate(()=>{const e=document.querySelector('.hlist');scrollTo(0,e.getBoundingClientRect().top+scrollY-140)});await wait(150);await p.screenshot({path:'habitevery_home.png'})}
  await p.evaluate(()=>{const t=dkey();S.log={};addLog({type:'daily',habitId:'hf',xp:DAILY_XP,gold:DAILY_GOLD,title:'Did Filter'},addDays(t,-24));render()});await wait(200);
  ok(await p.locator('.hrow:not(.later)[data-id=hf] .hcheck').count()===1,n+': overdue: in the main list with its ✓');
  await p.click('.hrow[data-id=hf] .hcheck');await wait(200);
  ok(await p.evaluate(()=>habitDone(getHabit('hf'))&&!habitDue(getHabit('hf'),addDays(dkey(),1))&&habitNextDue(getHabit('hf'))===addDays(dkey(),21)),n+': ticking it late moves the next one to 21 days from today');
  await p.click('.hrow[data-id=hf] .hr-log');await wait(250);
  ok((await p.textContent('.backdrop .hl-head')).includes('Every 21 days'),n+': the log says "Every 21 days"');
  if(w<500)await p.screenshot({path:'habitevery_log.png'});
  ok(errs.length===0,n+': no errors '+errs.join(' | '));
  await p.close()}
 await b.close();srv.close();process.exitCode=fails?1:0})();
