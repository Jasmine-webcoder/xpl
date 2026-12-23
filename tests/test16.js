// Calendar planner: planning by typing, linked skill and Start focus, repeats, month/year, the day log, delete + undo, sync to a phone.
// (The day timeline, dragging, Replan and the rest are in planner73.js.)
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true,w:1440,h:900});p.setDefaultTimeout(5000);await p.goto(H.URL);await wait(600);
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:0,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}];
  S.settings.dayFrame=1;S.tasks=[{id:'q1',title:'Send invoice',diff:'medium',done:false,open:true,children:[],due:t}];S.events=[];save();render()});
await p.click('#tabs [data-v=cal]');await wait(200);
ok(await p.locator('.pl-seg button.on').textContent()==='Day','opens on Day');
ok((await p.textContent('.pl-top')).includes('Send invoice'),'a quest due today without a time is a bubble on top');
ok(await p.locator('.pl-none').count()===1,'an empty day invites you to plan');
ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'calendar page does not scroll');
// typed time + linked skill
await p.click('.pl-new');await wait(400);ok(await p.locator('.pe').count()===1,'+ Plan opens the editor');
await p.fill('.pe .cmp-name','Practice 6-7:30pm');await wait(80);
ok((await p.textContent('.pe-when')).includes('6pm – 7:30pm')&&await p.locator('.cmp-hl mark.hl-time').count()===1,'typed "6-7:30pm" sets and highlights the time');
ok(/6pm – 7:30pm/.test(await p.textContent('.pl-wl .on')),'and the time wheel follows');
await p.click('.pe-sk [data-sk=g1]');ok(await p.textContent('.pe-ic')==='🎸','a linked skill gives its icon');await p.click('.pe-foot button');await wait(400);
let ev=await p.evaluate(()=>S.events.find(e=>e.title==='Practice'));ok(ev&&ev.start===1080&&ev.end===1170&&ev.skillId==='g1','typed time saved and words removed from the title');
const pid=ev.id;
// Start focus
await p.click(`.pl-row[data-id="${pid}"] .pl-ti`);await wait(400);await p.click('.pe [data-x=more]');await wait(150);await p.click('.pop [data-p=focus]');await wait(200);
ok(await p.evaluate(()=>UI.view==='home'&&S.timer.running&&S.timer.skillId==='g1'),'Start focus starts the timer on the linked skill');
await p.evaluate(()=>{timerReset();UI.view='cal';render()});await wait(100);
// all day and back keeps it valid
await p.evaluate(id=>openPlan({item:getEvent(id),occ:dkey()}),pid);await wait(400);await p.click('.pe-sw i');await wait(80);ok(await p.locator('.pe-timed').isHidden(),'All day hides the time wheel');await p.keyboard.press('Escape');await wait(300);
// repeat: every weekday
await p.evaluate(()=>{S.events.push({id:'rw',title:'Standup',date:weekStart(dkey()),start:480,end:495,rep:{u:'w',n:1,wd:[1,2,3,4,5]}});save();setCalView('week');render()});await wait(100);
ok(await p.locator('.pw-ev[data-id="rw"]').count()===5,'a weekday repeat shows Monday to Friday');
ok(await p.evaluate(()=>occurrences('2030-01-01','2030-01-31').filter(o=>o.e.id==='rw').length)===23,'repeats far ahead (Jan 2030 has 23 weekdays)');
// month
await p.click('.pl-seg [data-v=month]');await wait(150);
ok(await p.locator('.cv-mc').count()===42&&await p.locator('.cv-mc.today').count()===1,'month grid of 6 weeks');
ok((await p.textContent('.cv-mc.today')).includes('Send invoice'),'quest shows in month view');
await p.evaluate(()=>{for(let i=0;i<4;i++)S.events.push({id:'m'+i,title:'Extra '+i,date:dkey(),start:60*i,end:60*i+30});save();render()});await wait(100);
ok(await p.locator('.cv-mc.today .cv-more').count()===1,'+N appears when a day is full');
ok(await p.evaluate(()=>{const m=document.querySelector('.cv-mc.today .cv-more').getBoundingClientRect(),c=document.querySelector('.cv-mc.today').getBoundingClientRect();return m.bottom<=c.bottom+1}),'and fits in its day');
await p.click('.cv-mc.today .cv-more');await wait(150);
ok(await p.locator('.pl-seg button.on').textContent()==='Day'&&await p.evaluate(()=>UI.calDate===dkey()),'+N opens that day');
await p.evaluate(()=>{S.events=S.events.filter(e=>!/^m\d/.test(e.id));save();setCalView('month');render()});
// quest popover
await p.click('.cv-chip.q');await wait(100);ok((await p.textContent('.pop')).includes('Complete')&&/Plan for today/.test(await p.textContent('.pop')),'a quest offers Complete and a free time to plan it');
await p.click('.pop [data-p=done]');await wait(150);ok(await p.evaluate(()=>findNode('q1').node.done),'Complete finishes the quest');
// year
await p.click('.pl-seg [data-v=year]');await wait(150);
const left=await p.evaluate(()=>{let n=0;for(let d=dkey();d.slice(0,4)===dkey().slice(0,4);d=addDays(d,1))if(wdayOf(d)%6)n++;return n});   // weekdays left this year (fewer than 10 in late December)
ok(await p.locator('.cv-ym').count()===12&&await p.locator('.cv-ymg button.n1, .cv-ymg button.n2, .cv-ymg button.n3').count()>=Math.min(10,left),'year view tints planned days');
await p.click('.cv-ym:nth-child(3) .cv-ymh');await wait(100);ok(await p.evaluate(()=>UI.calView==='month'&&UI.calDate.slice(5,7)==='03'),'month name opens that month');
await p.click('[data-act=cal-nav][data-v="1"]');await wait(80);ok(await p.evaluate(()=>UI.calDate.slice(5,7)==='04'),'› goes to the next month');
await p.click('[data-act=cal-today]');await wait(80);ok(await p.evaluate(()=>UI.calDate===dkey()),'Today jumps back');
// day log keeps log editing
await p.evaluate(()=>{logTime('g1',30,'Manual');setCalView('day');render()});await wait(100);
await p.click('[data-act=pl-menu]');await wait(150);await p.click('.pop [data-p=log]');await wait(200);
ok((await p.textContent('.sheet .daylog')).includes('30 min'),'Day log lists the day');
await p.locator('.sheet .log-ed').last().click();await wait(200);await p.fill('.sheet.logsheet input[name=m]','45');await p.click('.sheet.logsheet [value=ok]');await wait(200);
ok((await p.textContent('.sheet .daylog')).includes('45 min'),'editing a log entry from the Day log updates it');
await p.click('.sheet [data-close]');await wait(80);
// a ticked task is in the day log too, and removing it there unticks it
await p.evaluate(()=>{S.events.push({id:'tk',title:'Stretch',date:dkey(),start:0,end:15});togglePlan('tk',dkey());dayLogSheet(dkey())});await wait(250);
ok(/Stretch/.test(await p.textContent('.sheet .daylog')),'ticked tasks are in the Day log');await p.evaluate(()=>{presentDayLog(DayLog.revoke(logEntry(getEvent('tk').done[dkey()])));document.querySelector('.backdrop').remove()});await wait(150);
ok(await p.evaluate(()=>!getEvent('tk').done),'removing the entry unticks the task');
// delete with undo
await p.evaluate(id=>openPlan({item:getEvent(id),occ:dkey()}),pid);await wait(400);await p.click('.pe [data-x=more]');await wait(150);await p.click('.pop [data-p=del]');await wait(200);
ok(!(await p.evaluate(id=>S.events.some(e=>e.id===id),pid)),'Delete removes the task');await p.click('#utoast button');await wait(120);
ok(await p.evaluate(id=>S.events.some(e=>e.id===id),pid),'Undo restores it');
await p.screenshot({path:__dirname+'/cal-final.png'});
// phone
await wait(1500);
const q=await H.device(b,db,{errs,w:390,h:844,signedIn:true,touch:true});q.setDefaultTimeout(5000);await q.goto(H.URL);await wait(800);
await q.evaluate(()=>{UI.view='cal';render()});await wait(150);
ok(await q.evaluate(()=>S.events.some(e=>e.title==='Practice')),'tasks synced to the second device');
ok(await q.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'phone calendar fits the screen');
await q.tap('#fab');await wait(500);ok(await q.locator('.pe').count()===1,'phone + opens the editor');
await q.fill('.pe .cmp-name','Read 9pm');await q.tap('.pe-foot button');await wait(400);
ok(await q.evaluate(()=>S.events.some(e=>e.title==='Read'&&e.start===1260&&e.end===1290)),'phone task saved');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
