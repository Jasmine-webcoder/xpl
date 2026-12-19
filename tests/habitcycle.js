// v53: on/off cycle habits (say 21 days on, 7 off, repeating by the calendar from a start date)
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const [w,h,n] of [[390,844,'phone'],[1280,800,'desk']]){const errs=[];const p=await H.device(b,H.makeDB(),{signedIn:true,errs,w,h,touch:w<500});await p.goto(H.URL);await wait(1000);
  await p.evaluate(()=>{S.habits=[];S.log={};UI.view='home';save();render()});await wait(150);
  // 1. the menu
  await p.click('[data-act=cmp-add][data-slot="d:add"]');await p.fill('.cmp-name','Supplement');await p.click('.cmp-chip[data-k=days]');await wait(100);
  ok(await p.locator('.cycle .mn-con').count()===1&&await p.locator('.cycle .mn-coff').count()===1&&await p.locator('.cycle .mn-cfrom').count()===1&&await p.locator('[data-cyc="21,7"]').count()===1,n+': the Days menu has a Cycle row and a "21 on / 7 off" pick');
  const fit=await p.evaluate(()=>{const r=document.querySelector('.cycle').getBoundingClientRect();return r.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth});ok(fit,n+': the Cycle row fits the screen');
  await p.click('[data-cyc="21,7"]');await wait(100);
  ok((await p.textContent('.cmp-chip[data-k=days]')).includes('21 on, 7 off'),n+': the chip reads "21 on, 7 off"');
  await p.press('.cmp-name','Enter');await wait(150);await p.press('.cmp-name','Escape');await wait(100);
  let hb=await p.evaluate(()=>S.habits.map(h=>({cycle:h.cycle,days:h.days||null,every:h.every||null,t:dkey()})));
  ok(hb.length===1&&hb[0].cycle&&hb[0].cycle.on===21&&hb[0].cycle.off===7&&hb[0].cycle.from===hb[0].t&&!hb[0].days&&!hb[0].every,n+': saved as a cycle from today '+JSON.stringify(hb));
  // change the start date and the numbers by typing
  await p.click('.hrow .hr-main b');await wait(200);await p.click('.cmp-chip[data-k=days]');await wait(100);
  if(w<500)await p.screenshot({path:'habitcycle_menu.png'});
  const back5=await p.evaluate(()=>addDays(dkey(),-5));
  await p.fill('.cycle .mn-cfrom',back5);await wait(60);await p.fill('.cycle .mn-con','20');await wait(60);
  ok((await p.textContent('.cmp-chip[data-k=days]')).includes('20 on, 7 off'),n+': typing 20 days on updates the chip');
  ok((await p.textContent('.mn-foot')).includes("doesn't move the break"),n+': the footer explains the cycle');
  await p.fill('.cycle .mn-con','21');await wait(60);
  await p.keyboard.press('Escape');await wait(80);await p.press('.cmp-name','Enter');await wait(200);
  hb=await p.evaluate(()=>S.habits[0].cycle);ok(hb&&hb.from===back5&&hb.on===21,n+': the start date is saved '+JSON.stringify(hb));
  // switching back
  await p.evaluate(()=>{UI.view='home';render()});await wait(100);
  await p.click('.hrow .hr-main b');await wait(200);await p.click('.cmp-chip[data-k=days]');await wait(100);await p.click('.mi[data-v=wkd]');await wait(100);
  ok((await p.textContent('.cmp-chip[data-k=days]')).includes('Weekdays'),n+': picking Weekdays switches the cycle off');
  await p.keyboard.press('Escape');await wait(80);
  // 2. due logic
  const r=await p.evaluate(()=>{const t=dkey(),D=i=>addDays(t,-100+i),hb={id:'hc',name:'Supplement',emoji:'💊',createdAt:D(-10),cycle:{on:21,off:7,from:D(0)}};
    const due=i=>habitDue(hb,D(i));
    return{on:[0,5,20].map(due),off:[21,24,27].map(due),back:[28,48,56].map(due),off2:[49,55].map(due),before:due(-3),day:habitCycleDay(hb,D(33)),
      next:habitNextDue(hb,D(22))===D(28)}});
  ok(r.on.every(Boolean)&&r.off.every(x=>!x),'due on days 0–20, not due on days 21–27');
  ok(r.back.every(Boolean)&&r.off2.every(x=>!x),'back on day 28, break again on days 49–55, back on day 56');
  ok(!r.before,'not due before the start date');
  ok(r.day===6,'day 33 is day 6 of the second cycle');
  ok(r.next,'during the break, the next due day is the first day back');
  // 3. Home: an on-day shows "Day 6/21"; a break day sits in "more on other days"
  await p.evaluate(()=>{const t=dkey();S.habits=[{id:'hc',name:'Supplement',emoji:'💊',createdAt:addDays(t,-40),cycle:{on:21,off:7,from:addDays(t,-5)}}];S.log={};UI.moreHabits=true;UI.view='home';render()});await wait(200);
  ok(await p.locator('.hrow:not(.later)[data-id=hc] .hcheck').count()===1&&(await p.textContent('.hrow[data-id=hc]')).includes('Day 6/21'),n+': on-day: in the main list with "Day 6/21"');
  if(w<500){await p.evaluate(()=>{const e=document.querySelector('.hlist');scrollTo(0,e.getBoundingClientRect().top+scrollY-140)});await wait(150);await p.screenshot({path:'habitcycle_on.png'})}
  await p.evaluate(()=>{const t=dkey();S.habits[0].cycle.from=addDays(t,-23);render()});await wait(200);
  const later=await p.evaluate(()=>{const r=document.querySelector('.hrow.later[data-id=hc]');return r?r.querySelector('.hr-days').textContent:null});
  const back=await p.evaluate(()=>parseKey(addDays(dkey(),5)).toLocaleDateString(undefined,{month:'short',day:'numeric'}));
  ok(later&&later.includes('On a break')&&later.includes('back '+back),n+': break: in "more on other days" with "On a break · back '+back+'" ('+later+')');
  if(w<500){await p.evaluate(()=>{const e=document.querySelector('.hlist');scrollTo(0,e.getBoundingClientRect().top+scrollY-140)});await wait(150);await p.screenshot({path:'habitcycle_break.png'})}
  // 4. log and streak: a streak runs across a break; a missed on-day is missed and the break stays put
  const lg=await p.evaluate(()=>{const t=dkey(),hb=S.habits[0];hb.cycle={on:3,off:2,from:addDays(t,-9)};S.log={};
    // cycles: days -9..-7 on, -6..-5 off, -4..-2 on, -1..0 off
    for(const i of [-9,-8,-7,-4,-3,-2])addLog({type:'daily',habitId:'hc',xp:DAILY_XP,gold:DAILY_GOLD,title:'Did it'},addDays(t,i));
    const c=dailyChain(hb),a={streak:chainCalc(c).current,off:cDayState(c,addDays(t,-6),t)};
    S.log={};for(const i of [-9,-7,-4,-3,-2])addLog({type:'daily',habitId:'hc',xp:DAILY_XP,gold:DAILY_GOLD,title:'Did it'},addDays(t,i));
    a.miss=cDayState(c,addDays(t,-8),t);a.breakStill=!habitDue(hb,addDays(t,-6))&&habitDue(hb,addDays(t,-4));return a});
  ok(lg.streak===6&&lg.off==='off',n+': break days are days off and the streak runs across them ('+JSON.stringify(lg)+')');
  ok(lg.miss==='miss'&&lg.breakStill,n+': a missed on-day is missed, and the break does not move');
  ok(errs.length===0,n+': no errors '+errs.join(' | '));
  await p.close()}
 await b.close();srv.close();process.exitCode=fails?1:0})();
