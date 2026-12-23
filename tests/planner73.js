// v73 planner: the Calendar as a visual day timeline. Ticks and XP, repeat exceptions, drag and drop, the inbox,
// the slide-up editor, Replan, energy, copy a day, the day frame, on a phone (touch) and a computer (mouse).
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// the page's clock starts at 9:40 on Wednesday 23 December 2026
const clock=()=>{const D=Date,base=new D(2026,11,23,9,40,0).getTime(),t0=D.now();class F extends D{constructor(...a){if(a.length)super(...a);else super(base+D.now()-t0)}static now(){return base+D.now()-t0}}window.Date=F};
const T='2026-12-23',TM='2026-12-24',YD='2026-12-22';
const seed=()=>{S.settings.dayFrame=1;S.settings.planSince='2026-12-10';S.events=[
  {id:'rep',title:'Workout',date:'2026-12-14',start:450,end:510,rep:{u:'d',n:1},diff:'hard'},
  {id:'one',title:'Essay',date:'2026-12-23',start:720,end:780,diff:'medium',subs:[{id:'s1',t:'Outline'},{id:'s2',t:'Draft'}]},
  {id:'old',title:'Pay rent',date:'2026-12-22',start:600,end:630},{id:'old2',title:'Email Sam',date:'2026-12-22',start:660,end:690},
  {id:'anc',title:'Before ticks',date:'2026-12-01',start:660,end:690},{id:'old3',title:'Fix bike',date:'2026-12-21',start:660,end:720},{id:'old4',title:'Sort mail',date:'2026-12-20',start:660,end:720}];
  S.tasks=[{id:'q1',title:'Buy strings',diff:'easy',done:false,children:[]},{id:'q2',title:'Report',diff:'hard',done:false,children:[],due:'2026-12-23',start:1020,end:1080}];
  S.habits=[{id:'h1',name:'Drink water',emoji:'💧',createdAt:'2026-12-10'},{id:'h2',name:'Read',emoji:'📚',createdAt:'2026-12-10',remind:1290}];
  S.log={};S.xp=0;S.gold=0;UI.plExp=false;UI.plClip=null;save();UI.view='cal';UI.calDate='2026-12-23';UI.cvTop=null;setCalView('day');render()};
const ev=(p,id)=>p.evaluate(id=>JSON.parse(JSON.stringify(S.events.find(e=>e.id===id)||null)),id);
const toastBtn=async p=>{await p.locator('#utoast button,.utoast button').first().click();await wait(250)};
const mid=async(p,sel)=>{const b=await p.locator(sel).first().boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2,...{b}}};
// drag from an element to wherever at() says, by mouse or by press and hold
async function drag(p,touch,sel,at,o={}){const pill=sel+(o.grab||'');await p.locator(sel).first().scrollIntoViewIfNeeded();const a=await mid(p,pill);let c;
  if(touch){c=await p.context().newCDPSession(p);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x,y:a.y}]});await wait(430)}
  else{await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(a.x+4,a.y+7)}
  await wait(80);const move=async(x,y)=>touch?c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]}):p.mouse.move(x,y);
  if(touch)await move(a.x+1,a.y+1);await wait(300);
  let t=await at(a);await move((a.x+t.x)/2,(a.y+t.y)/2);await move(t.x,t.y);t=await at(a);await move(t.x,t.y);await wait(o.rest||120);if(o.shot)await p.screenshot({path:o.shot});if(o.during)await o.during();
  if(touch)await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.mouse.up();await wait(400)}
// the point where dropping something grabbed at offset dy lands on that time
const timeAt=(p,min,id)=>async()=>p.evaluate(([m,id])=>{const tl=document.querySelector('.pl-tl'),sc=document.querySelector('#cvscroll'),y=anchY(UI.plL.anch,m);
  const r=sc.getBoundingClientRect();sc.scrollTop=Math.max(0,y-sc.clientHeight/2);return{x:tl.getBoundingClientRect().left+90,y:tl.getBoundingClientRect().top+y-PD.dy}},[min,id]);

(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
await Promise.all([...[true,false].map(async ph=>{const tag=ph?'phone: ':'computer: ';
  const p=await H.device(b,H.makeDB(),ph?{errs,signedIn:true,w:390,h:844,touch:true,scale:1}:{errs,signedIn:true,w:1280,h:860});p.setDefaultTimeout(4000);await p.addInitScript(clock);await p.goto(H.URL);await wait(900);
  const reset=async()=>{await p.evaluate(()=>{document.querySelectorAll('.backdrop,.pl-wrap,.utoast,.pop,.celebrate').forEach(x=>x.remove());PE=null});await p.evaluate(seed);await wait(250)};
  await reset();

  // --- the timeline
  ok(await p.locator('.pl-tl .pl-row').count()===4,tag+'the day shows its tasks, the timed quest and the habit with a reminder');
  ok(await p.locator('.pl-top .pl-bub').count()===1,tag+'a habit without a time is a bubble on top');
  const tops=await p.$$eval('.pl-row',a=>a.map(r=>[r.dataset.id,r.getBoundingClientRect().top,r.getBoundingClientRect().height]));
  ok(tops.map(x=>x[0]).join()==='rep,one,q2,h2'&&tops[0][2]>tops[3][2],tag+'in time order, longer tasks taller');
  ok(/2h 20m until Essay/.test(await p.textContent('.pl-tl')),tag+'the current gap counts down to the next task');
  ok(/9:40am/.test(await p.textContent('.pl-now')),tag+'the time it is now is marked');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tag+'nothing spills sideways');

  // --- ticks
  await p.click('.pl-row[data-id=rep] .pl-ck');await wait(400);
  ok((await p.evaluate(()=>S.xp))===50&&(await ev(p,'rep')).done[T],tag+'ticking a hard task pays 50 XP');
  ok(await p.locator('.pl-row[data-id=rep].done').count()===1,tag+'and it shows as done');
  await p.evaluate(()=>{document.querySelectorAll('.celebrate,.backdrop').forEach(x=>x.remove())});
  await p.evaluate(d=>{UI.calDate=d;render()},YD);ok(await p.locator('.pl-row[data-id=rep].done').count()===0,tag+'a repeating task is ticked per day');
  await p.evaluate(d=>{UI.calDate=d;render()},TM);await p.click('.pl-row[data-id=rep] .pl-ck');await wait(200);
  ok(!(await ev(p,'rep')).done[TM],tag+'a day in the future can’t be ticked yet');
  await p.evaluate(d=>{UI.calDate=d;render()},T);await p.click('.pl-row[data-id=rep] .pl-ck');await wait(300);
  ok((await p.evaluate(()=>S.xp))===0&&!(await ev(p,'rep')).done,tag+'unticking takes the XP back');
  await toastBtn(p);ok((await p.evaluate(()=>S.xp))===50&&(await ev(p,'rep')).done[T],tag+'Undo puts the tick back');
  for(const[d,x]of [['easy',10],['medium',25],['hard',50],['epic',100]]){const got=await p.evaluate(([d])=>{const a=S.xp;S.events.push({id:'t'+d,title:d,date:dkey(),start:600,end:630,diff:d});togglePlan('t'+d,dkey());const g=S.xp-a;togglePlan('t'+d,dkey());S.events.pop();return[g,S.xp-a]},[d]);ok(got[0]===x&&got[1]===0,tag+d+' pays '+x+' and gives it back')}
  await reset();
  await p.click('.pl-top .pl-bub');await wait(300);ok(await p.evaluate(()=>habitDone(getHabit('h1'))),tag+'tapping a habit bubble ticks the habit, as on Home');
  await p.click('.pl-row[data-id=q2] .pl-ck');await wait(300);ok(await p.evaluate(()=>findNode('q2').node.done),tag+'a quest is completed from the timeline');
  await reset();
  await p.click('.pl-row[data-id=one] .pl-chip');await wait(200);await p.click('.pl-subr >> nth=0');await wait(200);
  ok(/1\/2/.test(await p.textContent('.pl-row[data-id=one] .pl-chip')),tag+'subtasks tick from the timeline');await p.keyboard.press('Escape');await wait(150);

  // --- repeats: only this day / every time
  await p.evaluate(()=>{moveEvent(getEvent('rep'),'2026-12-23',{d:'2026-12-24',s:600,t:660})});await wait(300);
  ok(/Only this day/.test(await p.textContent('.backdrop')),tag+'moving a repeating task asks which days');
  await p.click('.backdrop [data-s=one]');await wait(350);
  let r=await p.evaluate(()=>({n:S.events.length,skip:getEvent('rep').skip,on:occurrences('2026-12-23','2026-12-23').some(o=>o.e.id==='rep'),nw:S.events[S.events.length-1]}));
  ok(r.skip[T]&&!r.on&&r.nw.date===TM&&r.nw.start===600&&!r.nw.rep,tag+'Only this day leaves the rest of the repeat alone');
  await toastBtn(p);r=await p.evaluate(()=>[S.events.length,!!getEvent('rep').skip]);ok(r[0]===7&&!r[1],tag+'and Undo puts it back');
  await p.evaluate(()=>{togglePlan('rep','2026-12-23');moveEvent(getEvent('rep'),'2026-12-23',{d:'2026-12-23',s:480,t:540})});await wait(300);await p.click('.backdrop [data-s=all]');await wait(300);
  r=await ev(p,'rep');ok(r.start===480&&r.done[T]&&!r.skip,tag+'Every time moves the whole repeat and keeps its ticks');
  await p.evaluate(()=>deleteEvent(getEvent('rep'),'2026-12-24'));await wait(250);await p.click('.backdrop [data-s=one]');await wait(300);
  ok((await ev(p,'rep')).skip[TM],tag+'deleting one day of a repeat keeps the others');
  await reset();

  // --- drag and drop
  await drag(p,ph,'.pl-row[data-id=one]',timeAt(p,870),{grab:' .pl-pill',shot:ph?'planner73-drag.png':undefined});
  r=await ev(p,'one');ok(r.start===870&&r.end===930&&r.date===T,tag+'drag to another time keeps its length ('+r.start+'–'+r.end+')');
  ok(await p.evaluate(()=>!UI.plExp&&!UI.treeDragging&&!document.querySelector('.pl-ghost')&&!PD),tag+'and the timeline goes back to normal');
  await toastBtn(p);ok((await ev(p,'one')).start===720,tag+'Undo puts it back');
  await drag(p,ph,'.pl-row[data-id=one]',()=>mid(p,'.pl-top'),{grab:' .pl-pill'});
  ok((await ev(p,'one')).allDay===1&&await p.locator('.pl-bub[data-id=one]').count()===1,tag+'drag to the top row makes it all day');
  await drag(p,ph,'.pl-bub[data-id=one]',timeAt(p,840));
  r=await ev(p,'one');ok(!r.allDay&&r.start===840&&r.end===870,tag+'and back down gives it a time');
  await drag(p,ph,'.pl-row[data-id=one]',()=>mid(p,`.pl-sd[data-day="${TM}"]`),{grab:' .pl-pill'});
  ok((await ev(p,'one')).date===TM,tag+'drop it on a date in the week strip');
  await reset();
  await drag(p,ph,'.pl-row[data-id=one]',()=>mid(p,`.pl-sd[data-day="${TM}"]`),{grab:' .pl-pill',rest:750,during:async()=>{ok(await p.evaluate(()=>calDate())===TM,tag+'resting on a date opens that day')}});
  await reset();
  if(ph){await p.click('.pl-inb');await wait(500)}
  await drag(p,ph,`${ph?'.pl-inbox':'.pl-side'} .pl-in[data-id=q1]`,timeAt(p,660));
  r=await p.evaluate(()=>findNode('q1').node);ok(r.due===T&&r.start===660&&r.end===690,tag+'drag a quest from the inbox onto the day ('+[r.due,r.start,r.end]+')');
  ok(await p.locator('.pl-row[data-id=q1]').count()===1&&!await p.locator('.pl-inbox').count(),tag+'it’s on the timeline');
  await drag(p,ph,'.pl-row[data-id=q1]',()=>mid(p,ph?'.pl-inb':'.pl-side'),{grab:' .pl-pill'});
  r=await p.evaluate(()=>findNode('q1').node);ok(!r.due&&r.start==null,tag+'and back into the inbox');
  await drag(p,ph,'.pl-row[data-id=one]',()=>mid(p,ph?'.pl-inb':'.pl-side'),{grab:' .pl-pill'});
  r=await p.evaluate(()=>({e:!!getEvent('one'),q:S.tasks.find(t=>t.title==='Essay')}));ok(!r.e&&r.q&&r.q.diff==='medium'&&r.q.children.length===2,tag+'a task dropped in the inbox becomes a quest with its difficulty and subtasks');
  await reset();
  await drag(p,ph,'.pl-row[data-id=one]',()=>mid(p,ph?'#fab':'.pl-new'),{grab:' .pl-pill'});ok(!(await ev(p,'one')),tag+'dropping on the bin deletes it');
  await toastBtn(p);ok(!!(await ev(p,'one')),tag+'and Undo brings it back');
  await p.evaluate(()=>{getEvent('one').end=840;save();render()});
  if(!ph){await drag(p,false,'.pl-row[data-id=one]',()=>p.evaluate(()=>({x:document.querySelector('.pl-row.lifted .pl-pill').getBoundingClientRect().left+20,y:document.querySelector('.pl-tl').getBoundingClientRect().top+anchY(UI.plL.anch,810)-3})),{grab:' .pl-rs'});
    r=await ev(p,'one');ok(r.start===720&&Math.abs(r.end-810)<=5,tag+'drag the bottom edge to change its length ('+r.end+')')}
  if(!ph){await drag(p,false,'.pl-new',timeAt(p,1140));const w=await p.locator('.pe-when').allTextContents();ok(/7(:00)?( –|pm)/.test(w),tag+'drag the + onto the day to plan at that time ('+w+')');await p.keyboard.press('Escape');await wait(300)}
  await reset();
  await p.evaluate(()=>{const e=getEvent('one');window.__s=JSON.stringify(e)});const s0=await p.evaluate(()=>document.querySelector('#cvscroll').scrollTop);
  if(!ph){const a=await mid(p,'.pl-row[data-id=one] .pl-pill');await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(a.x,a.y+90);await p.keyboard.press('Escape');await p.mouse.up();await wait(300);ok(await p.evaluate(()=>JSON.stringify(getEvent('one'))===window.__s&&!PE),tag+'Esc cancels a drag')}

  // --- the editor
  await p.click('.pl-row[data-id=one] .pl-ti');await wait(500);ok(await p.locator('.pe').count()===1&&await p.inputValue('.pe .cmp-name')==='Essay',tag+'tap a task to edit it');
  await p.click('.pe [data-len="45"]');await p.click('.pe [data-diff=epic]');await p.click('.pe [data-en="2"]');await p.click('.pe-cols [data-col] >> nth=3');
  await p.click('.pe [data-x=sub]');await p.keyboard.type('Edit');await p.fill('.pe-notes','Chapter 2');await p.locator('.pl-wl').focus();await p.keyboard.press('ArrowDown');
  if(ph)await p.screenshot({path:'planner73-edit.png'});
  await p.click('.pe-foot button');await wait(500);r=await ev(p,'one');
  ok(r.start===735&&r.end===780&&r.diff==='epic'&&r.energy===2&&r.subs.length===3&&r.desc==='Chapter 2'&&!!r.color,tag+'length, difficulty, energy, colour, subtask, notes and the time wheel are saved');
  ok(await p.locator('.pe').count()===0,tag+'and the editor closes');
  ok(await p.locator('.pl-bub.en').count()===1&&/4/.test(await p.textContent('.pl-bub.en b')),tag+'the energy ring appears with the points used');
  await p.evaluate(()=>openPlan({date:dkey()}));await wait(400);await p.fill('.pe .cmp-name','gym 7am for 45m every mon');await wait(100);
  ok(await p.textContent('.pe-ic')==='🏋️',tag+'the icon follows what you type');
  await p.keyboard.press('Enter');await wait(400);r=await p.evaluate(()=>S.events[S.events.length-1]);
  ok(r.title==='gym'&&r.start===420&&r.end===465&&r.rep&&r.rep.wd.join()==='1',tag+'a typed time, length and repeat still work');
  await reset();await p.evaluate(()=>openPlan({date:dkey()}));await wait(400);await p.fill('.pe .cmp-name','Half typed');await p.keyboard.press('Escape');await wait(350);ok(await p.locator('.pe').count()===0,tag+'Esc closes it');
  await toastBtn(p);await wait(300);ok(await p.inputValue('.pe .cmp-name')==='Half typed',tag+'Reopen brings back what you typed');await p.keyboard.press('Escape');await wait(300);
  await p.evaluate(()=>openPlan({item:getEvent('rep'),occ:'2026-12-23'}));await wait(400);await p.fill('.pe .cmp-name','Leg day');await p.keyboard.press('Enter');await wait(350);await p.click('.backdrop [data-s=one]');await wait(300);
  r=await p.evaluate(()=>[getEvent('rep').title,S.events[S.events.length-1].title,S.events[S.events.length-1].date]);ok(r.join()==='Workout,Leg day,'+T,tag+'editing one day of a repeat');
  await p.evaluate(()=>openPlan({item:getEvent('one'),occ:'2026-12-23'}));await wait(400);await p.click('.pe [data-x=rep]');await wait(150);ok(await p.locator('.pe-date .mi').count()>3,tag+'the date and repeat menus open inside the editor');
  if(ph)await p.screenshot({path:'planner73-date.png'});await p.click('.pe [data-x=close]');await wait(300);

  // --- replan
  await reset();ok(/4 tasks left unfinished/.test(await p.textContent('.pl-re')),tag+'unfinished tasks are offered (not repeats, nor from before the planner had ticks)');
  await p.click('.pl-re');await wait(450);const title=()=>p.textContent('.rp-card h3');
  ok(await title()==='Sort mail',tag+'one at a time, oldest first');await p.click('.rp [data-r=right]');await wait(300);ok(!!(await ev(p,'old4')).done['2026-12-20'],tag+'Done ticks it on its own day');
  await p.click('.rp [data-r=up]');await p.click('.rp-when [data-d] >> nth=1');await wait(300);r=await ev(p,'old3');ok(r.date===TM&&r.moved===1,tag+'Another time moves it');
  await p.click('.rp [data-r=left]');await wait(350);ok(!(await ev(p,'old'))&&await p.evaluate(()=>S.tasks.some(t=>t.title==='Pay rent')),tag+'Inbox turns it into a quest');
  const c=await mid(p,'.rp-card');await p.mouse.move(c.x,c.y);await p.mouse.down();await p.mouse.move(c.x,c.y+60,{steps:3});await p.mouse.move(c.x,c.y+130,{steps:3});await p.mouse.up();await wait(400);ok(!(await ev(p,'old2')),tag+'a swipe down deletes it');
  ok(/All sorted/.test(await p.textContent('.rp')),tag+'then you’re done');await p.click('.rp [data-x=undo]');await wait(200);ok(!!(await ev(p,'old2'))&&await title()==='Email Sam',tag+'Undo steps back');await p.keyboard.press('Escape');await wait(300);

  // --- copy, paste, clear
  await reset();await p.click('.pl-head [data-act=pl-menu]');await wait(200);await p.click('.pop [data-p=copy]');await wait(300);
  ok(await p.locator('.pl-pick input:checked').count()===1,tag+'Copy a day ticks one-off tasks, not repeats');await p.click('.backdrop button.btn:not(.ghost)');await wait(300);
  await p.evaluate(d=>{UI.calDate=d;render()},TM);await p.click('[data-act=pl-paste]');await wait(300);r=await p.evaluate(()=>S.events.filter(e=>e.title==='Essay').map(e=>e.date).join());ok(r===T+','+TM,tag+'and pastes them on another day');
  await p.evaluate(d=>clearDay(d),TM);await wait(200);r=await p.evaluate(d=>dayItems(d).timed.filter(x=>x.k==='ev').length,TM);ok(r===0&&(await ev(p,'rep')).skip[TM],tag+'Clear this day empties it, repeats only for that day');
  await toastBtn(p);ok(await p.evaluate(d=>dayItems(d).timed.filter(x=>x.k==='ev').length,TM)===2,tag+'with Undo');

  // --- views and swipes
  await reset();
  for(const v of ['week','month','year','day']){await p.evaluate(v=>{setCalView(v);render()},v);await wait(150);ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1),tag+v+' fits the screen')}
  await p.evaluate(()=>{setCalView('week');render()});ok(await p.locator('.pw-ev').count()>=7,tag+'the week shows pills in seven columns');
  await drag(p,ph,'.pw-ev[data-id=one]',a=>p.evaluate(a=>{const c=document.querySelector('.pw-col[data-day="2026-12-25"]').getBoundingClientRect();return{x:c.left+c.width/2,y:a.y}},a),{grab:' .pl-pill'});
  ok((await ev(p,'one')).date==='2026-12-25',tag+'drag between days in the week');
  await reset();await p.evaluate(()=>{setCalView('month');render()});await drag(p,ph,'.cv-chip[data-id=one]',()=>mid(p,'.cv-mc[data-day="2026-12-29"]'));ok((await ev(p,'one')).date==='2026-12-29'&&(await ev(p,'one')).start===720,tag+'drag to another day in the month, at the same time');
  await reset();
  if(ph){const s=await p.context().newCDPSession(p),sw=async(x0,x1,y0,y1)=>{await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x0,y:y0}]});for(let i=1;i<=5;i++){await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x0+(x1-x0)*i/5,y:y0+(y1-y0)*i/5}]});await wait(16)}await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await wait(400)};
    await sw(300,120,600,604);ok(await p.evaluate(()=>calDate())===TM,tag+'swipe left for the next day');await sw(120,300,600,604);ok(await p.evaluate(()=>calDate())===T,tag+'and right to go back');
    const h=await mid(p,'.pl-h');await sw(h.x,h.x,h.y,h.y+110);ok(await p.evaluate(()=>calView())==='week',tag+'pull the handle down for the week');const h2=await mid(p,'.pl-h');await sw(h2.x,h2.x,h2.y,h2.y-90);ok(await p.evaluate(()=>calView())==='day',tag+'and up for the day');
    const before=await p.evaluate(()=>JSON.stringify(S.events)),q=await mid(p,'.pl-row[data-id=q2]');await sw(q.x,q.x,q.y,q.y-200);ok(await p.evaluate(()=>document.querySelector('#cvscroll').scrollTop)>0&&await p.evaluate(()=>JSON.stringify(S.events))===before,tag+'a quick drag still scrolls the day');
    const small=await p.$$eval('.pl button:not(.pl-ti):not(.pl-chip):not(.pl-add):not(.pl-h):not(.pl-sd)',a=>a.filter(x=>x.offsetParent&&(x.offsetWidth<40||x.offsetHeight<40)).map(x=>x.className+x.dataset.act));ok(!small.length,tag+'buttons are big enough to tap '+small.join())}
  await p.context().close()}),

  // --- wake-up and bedtime: asked once
  (async()=>{const p=await H.device(b,H.makeDB(),{errs,signedIn:true,welcome:true});await p.addInitScript(clock);await p.goto(H.URL);await wait(900);p.setDefaultTimeout(4000);
    await p.evaluate(()=>{S.habits=[{id:'h1',name:'Read',emoji:'📚',createdAt:'2026-12-10',remind:1290}];S.settings.themePicked=true;S.events=[];save();document.querySelectorAll('.backdrop').forEach(x=>x.remove())});await wait(600);
    await p.evaluate(()=>{document.querySelectorAll('.tour,.tour-ring,.backdrop').forEach(x=>x.remove());setCalView('day');UI.view='cal';render()});await wait(700);
    ok(await p.locator('.pl-frame').count()===1,'the first visit asks when your day starts and ends');await p.screenshot({path:'planner73-frame.png'});await p.click('.backdrop button.btn:not(.ghost)');await wait(400);
    ok(await p.evaluate(()=>S.events.filter(e=>e.frame&&e.rep&&e.start===e.end).length)===2&&await p.locator('.pl-row').count()===3,'and adds both as daily tasks');
    await p.evaluate(()=>{UI.view='home';render();UI.view='cal';render()});await wait(700);ok(await p.locator('.pl-frame').count()===0,'it only asks once');await p.context().close()})(),

  // --- ticks made on two devices both survive a sync
  (async()=>{const db=H.makeDB(),A=await H.device(b,db,{errs,signedIn:true}),B=await H.device(b,db,{errs,signedIn:true,w:1280,h:860});await A.addInitScript(clock);await B.addInitScript(clock);await A.goto(H.URL);await wait(900);await A.evaluate(seed);await wait(2500);await B.goto(H.URL);await wait(1800);
    db.offline.add(B);await B.evaluate(()=>togglePlan('one','2026-12-23'));await A.evaluate(()=>{togglePlan('rep','2026-12-23');togglePlan('rep','2026-12-22')});await wait(2500);db.offline.delete(B);await B.evaluate(()=>{dispatchEvent(new Event('online'));UI.plClip=null;S.settings.zz=1;save()});await wait(5000);
    const f=p=>p.evaluate(()=>[Object.keys(getEvent('rep').done||{}).length,Object.keys(getEvent('one').done||{}).length,S.xp].join());const a=await f(A),c=await f(B);ok(a==='2,1,125'&&a===c,'ticks from two devices merge ('+a+' / '+c+')')})()]);
  ok(errs.filter(e=>!/offline/.test(e)).length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
