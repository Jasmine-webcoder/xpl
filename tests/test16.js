// Calendar planner: views, drag-to-create, click-create, move/resize + undo, repeats, Start focus, quests, day log, phone, sync
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true,w:1440,h:900});await p.goto(H.URL);await wait(600);
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:0,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}];
  S.tasks=[{id:'q1',title:'Send invoice',diff:'medium',done:false,open:true,children:[],due:t}];S.events=[];save();render()});
await p.click('#tabs [data-v=cal]');await wait(200);
ok(await p.locator('.calw').count()===1&&await p.locator('.cv-seg button.on').textContent()==='Week','desktop opens on Week');
ok(await p.locator('.cv-head .cv-dh').count()===7&&await p.locator('.cv-dh.today').count()===1,'week has 7 days with today marked');
ok((await p.textContent('.cv-allrow')).includes('Send invoice'),'quest due today shows in the all-day row');
ok(await p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'calendar page does not scroll');
// drag to create: today 10:00 → 11:30
const today=await p.evaluate(()=>dkey());
const pt=async(day,min)=>p.evaluate(([d,m])=>{const c=document.querySelector(`.cv-col[data-day="${d}"]`),sc=$('#cvscroll'),g=$('.cv-grid');sc.scrollTop=Math.max(0,m/60*HOUR-200);const r=c.getBoundingClientRect(),gr=g.getBoundingClientRect();return{x:r.left+r.width/2,y:gr.top+m/60*HOUR}},[day,min]);
let a=await pt(today,600);await p.mouse.move(a.x,a.y+3);await p.mouse.down();await p.mouse.move(a.x,a.y+40,{steps:4});await p.mouse.move(a.x,a.y+70,{steps:4});
ok(await p.locator('.cv-ev.draft').count()===1,'dragging draws a draft block');await p.mouse.up();await wait(150);
ok(await p.locator('.cmp.float').count()===1,'release opens the add box beside the block');
ok((await p.textContent('.cmp-chip[data-k=time]')).includes('10am – 11:30am'),'box has the dragged time (10am – 11:30am): '+await p.textContent('.cmp-chip[data-k=time]'));
await p.screenshot({path:__dirname+'/cal-create.png'});
await p.fill('.cmp-name','Deep work');await p.press('.cmp-name','Enter');await wait(200);
let ev=await p.evaluate(()=>S.events.map(e=>({...e})));
ok(ev.length===1&&ev[0].title==='Deep work'&&ev[0].start===600&&ev[0].end===690&&ev[0].date===today,'block saved: '+JSON.stringify(ev[0]));
ok(await p.locator('.cmp').count()===0&&await p.locator('.cv-ev[data-ev]').count()===1,'box closes, block shows on the grid');
// click to create 1h
a=await pt(today,840);await p.mouse.click(a.x,a.y+5);await wait(150);
ok((await p.textContent('.cmp-chip[data-k=time]')).includes('2pm – 3pm'),'a click plans an hour at that slot');
// typed time + link
await p.fill('.cmp-name','Practice 6-7:30pm');await wait(50);
ok((await p.textContent('.cmp-chip[data-k=time]')).includes('6pm – 7:30pm')&&await p.locator('.cmp-hl mark.hl-time').count()===1,'typed "6-7:30pm" sets and highlights the time');
await p.click('.cmp-chip[data-k=link]');await wait(80);await p.click('.pop.menu .mi[data-v="g1"]');await wait(80);
ok((await p.textContent('.cmp-chip[data-k=link]')).includes('Guitar'),'habit link chip');
await p.click('.cmp [data-c=ok]');await wait(200);
ev=await p.evaluate(()=>S.events.find(e=>e.title==='Practice'));ok(ev&&ev.start===1080&&ev.end===1170&&ev.skillId==='g1','typed time saved and words removed from the title');
// time menu
await p.evaluate(()=>{const e=S.events.find(x=>x.title==='Deep work');openComposer('event',{item:e})});await wait(100);
await p.click('.cmp-chip[data-k=time]');await wait(100);
ok(await p.locator('.pop.menu .mt.on').count()===2,'time menu marks start and end');
await p.click('.pop.menu .mt[data-s="540"]');await wait(80);
ok((await p.textContent('.cmp-chip[data-k=time]')).includes('9am – 10:30am'),'picking a start keeps the length');
await p.click('.pop.menu .mt[data-e="720"]');await wait(80);
ok((await p.textContent('.cmp-chip[data-k=time]')).includes('9am – 12pm'),'picking an end sets it');
await p.click('.cmp [data-c=ok]');await wait(150);
ok(await p.evaluate(()=>{const e=S.events.find(x=>x.title==='Deep work');return e.start===540&&e.end===720}),'edit saved');
// move by dragging (to tomorrow, or yesterday if today is Sunday), +1h
const other=await p.evaluate(()=>{const t=dkey(),ws=weekStart(t);return t===addDays(ws,6)?addDays(t,-1):addDays(t,1)});
const box=await p.evaluate(()=>{const el=document.querySelector('.cv-ev[data-ev]');const e=S.events.find(x=>x.id===el.dataset.ev);return{id:e.id}});
await p.evaluate(()=>{$('#cvscroll').scrollTop=8*HOUR});await wait(50);
let r=await p.evaluate(id=>{const el=document.querySelector(`.cv-ev[data-ev="${id}"]`).getBoundingClientRect();return{x:el.left+el.width/2,y:el.top+15}},box.id);
const tgt=await p.evaluate(d=>{const r=document.querySelector(`.cv-col[data-day="${d}"]`).getBoundingClientRect();return r.left+r.width/2},other);
await p.mouse.move(r.x,r.y);await p.mouse.down();await p.mouse.move(r.x+10,r.y+10,{steps:3});await p.mouse.move(tgt,r.y+HOURPX(),{steps:6});await p.mouse.up();await wait(200);
function HOURPX(){return 48}
ev=await p.evaluate(id=>S.events.find(e=>e.id===id),box.id);ok(ev.date===other&&ev.start===600&&ev.end===780,'drag moves the block to another day and time: '+ev.date+' '+ev.start);
ok(await p.locator('#utoast').count()===1,'move shows Undo');await p.click('#utoast button');await wait(150);
ev=await p.evaluate(id=>S.events.find(e=>e.id===id),box.id);ok(ev.date===today&&ev.start===540,'Undo puts it back');
// resize
r=await p.evaluate(id=>{const el=document.querySelector(`.cv-ev[data-ev="${id}"]`).getBoundingClientRect();return{x:el.left+el.width/2,y:el.bottom-3}},box.id);
await p.mouse.move(r.x,r.y);await p.mouse.down();await p.mouse.move(r.x,r.y+24,{steps:4});await p.mouse.up();await wait(150);
ev=await p.evaluate(id=>S.events.find(e=>e.id===id),box.id);ok(ev.start===540&&ev.end===750,'bottom edge resizes (+30 min): '+ev.end);
// click a block → details; Start focus
await p.evaluate(()=>{$('#cvscroll').scrollTop=17*HOUR});await wait(50);
const pid=await p.evaluate(()=>S.events.find(e=>e.title==='Practice').id);
await p.click(`.cv-ev[data-ev="${pid}"]`);await wait(120);
ok(await p.locator('.pop .cvp').count()===1&&(await p.textContent('.pop')).includes('Guitar'),'clicking a block shows its details');
await p.click('.pop [data-p=focus]');await wait(150);
ok(await p.evaluate(()=>UI.view==='home'&&S.timer.running&&S.timer.skillId==='g1'),'Start focus starts the timer on the linked habit');
await p.evaluate(()=>{timerReset();UI.view='cal';render()});await wait(100);
// repeat: every weekday
await p.evaluate(()=>{S.events.push({id:'rw',title:'Standup',date:weekStart(dkey()),start:480,end:495,rep:{u:'w',n:1,wd:[1,2,3,4,5]}});save();render()});await wait(100);
ok(await p.locator('.cv-ev[data-ev="rw"]').count()===5,'a weekday repeat shows Monday to Friday');
ok(await p.evaluate(()=>occurrences('2030-01-01','2030-01-31').filter(o=>o.e.id==='rw').length)===23,'repeats far ahead (Jan 2030 has 23 weekdays)');
// month view + more + quest chip
await p.click('.cv-seg [data-v=month]');await wait(150);
ok(await p.locator('.cv-mc').count()===42&&await p.locator('.cv-mc.today').count()===1,'month grid of 6 weeks');
ok((await p.textContent('.cv-mc.today')).includes('Send invoice'),'quest shows in month view');
await p.evaluate(()=>{for(let i=0;i<4;i++)S.events.push({id:'m'+i,title:'Extra '+i,date:dkey(),start:60*i,end:60*i+30});save();render()});await wait(100);
ok(await p.locator('.cv-mc.today .cv-more').count()===1,'+N more appears when a day is full');
await p.click('.cv-mc.today .cv-more');await wait(150);
ok(await p.locator('.cv-seg button.on').textContent()==='Day'&&await p.evaluate(()=>UI.calDate===dkey()),'+N more opens that day');
await p.evaluate(()=>{S.events=S.events.filter(e=>!/^m\d/.test(e.id));save();render()});
// quest popover
await p.click('.cv-chip.q');await wait(100);ok((await p.textContent('.pop')).includes('Complete'),'quest chip offers Complete');
await p.click('.pop [data-p=done]');await wait(150);ok(await p.evaluate(()=>findNode('q1').node.done),'Complete finishes the quest');
// year
await p.click('.cv-seg [data-v=year]');await wait(150);
const left=await p.evaluate(()=>{let n=0;for(let d=dkey();d.slice(0,4)===dkey().slice(0,4);d=addDays(d,1))if(wdayOf(d)%6)n++;return n});   // weekdays left this year (fewer than 10 in late December)
ok(await p.locator('.cv-ym').count()===12&&await p.locator('.cv-ymg button.n1, .cv-ymg button.n2, .cv-ymg button.n3').count()>=Math.min(10,left),'year view tints planned days');
await p.click('.cv-ym:nth-child(3) .cv-ymh');await wait(100);ok(await p.evaluate(()=>UI.calView==='month'&&UI.calDate.slice(5,7)==='03'),'month name opens that month');
await p.click('[data-act=cal-nav][data-v="1"]');await wait(80);ok(await p.evaluate(()=>UI.calDate.slice(5,7)==='04'),'› goes to the next month');
await p.click('[data-act=cal-today]');await wait(80);ok(await p.evaluate(()=>UI.calDate===dkey()),'Today jumps back');
// day log keeps log editing
await p.evaluate(()=>{logTime('g1',30,'Manual');setCalView('day');render()});await wait(100);
await p.click('[data-act=cal-log]');await wait(120);
ok((await p.textContent('.sheet .daylog')).includes('30 min'),'Day log lists the day');
await p.locator('.sheet .log-ed').last().click();await wait(200);await p.fill('.sheet.logsheet input[name=m]','45');await p.click('.sheet.logsheet [value=ok]');await wait(200);
ok((await p.textContent('.sheet .daylog')).includes('45 min'),'editing a log entry from the Day log updates it');
await p.click('.sheet [data-close]');await wait(80);
// delete with undo
await p.evaluate(()=>{setCalView('week');render()});await wait(80);
await p.evaluate(()=>{$('#cvscroll').scrollTop=17*HOUR});await p.click(`.cv-ev[data-ev="${pid}"]`);await wait(80);await p.click('.pop [data-p=del]');await wait(120);
ok(!(await p.evaluate(id=>S.events.some(e=>e.id===id),pid)),'Delete removes the block');await p.click('#utoast button');await wait(120);
ok(await p.evaluate(id=>S.events.some(e=>e.id===id),pid),'Undo restores it');
await p.screenshot({path:__dirname+'/cal-final.png'});
// phone: Day view, tap to create in the dock
await wait(1500);
const q=await H.device(b,db,{errs,w:390,h:844,signedIn:true,touch:true});await q.goto(H.URL);await wait(800);
await q.evaluate(()=>{UI.view='cal';render()});await wait(150);
ok(await q.locator('.cv-seg button.on').textContent()==='Day','phone opens on Day');
ok(await q.evaluate(()=>S.events.some(e=>e.title==='Deep work')),'blocks synced to the second device');
ok(await q.evaluate(()=>document.documentElement.scrollHeight<=innerHeight),'phone calendar fits the screen');
const tp=await q.evaluate(()=>{const sc=$('#cvscroll');sc.scrollTop=20*HOUR;const c=document.querySelector('.cv-col'),r=c.getBoundingClientRect(),g=$('.cv-grid').getBoundingClientRect();return{x:r.left+r.width/2,y:g.top+21*HOUR+10}});
await q.touchscreen.tap(tp.x,tp.y);await wait(200);
ok(await q.locator('.cmp.dock').count()===1&&(await q.textContent('.cmp-chip[data-k=time]')).includes('9pm – 10pm'),'phone: a tap plans an hour in the docked box');
await q.fill('.cmp-name','Read');await q.click('.cmp [data-c=ok]');await wait(150);
ok(await q.evaluate(()=>S.events.some(e=>e.title==='Read'&&e.start===1260)),'phone block saved');
await q.evaluate(()=>{$('#fab').click()});await wait(150);ok(await q.locator('.cmp.dock').count()===1,'phone + opens the plan box');
await q.screenshot({path:__dirname+'/cal-phone-dock.png'});
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
