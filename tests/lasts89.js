// v89: habits and repeating Calendar tasks that end, quests that are done once, and old repeating quests changed over
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fresh=p=>p.evaluate(()=>{if(PE)closePlan();if(CX)closeComposer(false);document.querySelectorAll('.backdrop').forEach(b=>b.remove());hideUndo();S.habits=[];S.tasks=[];S.events=[];S.log={};S.xp=0;S.settings.tourDone=true;UI.drafts={};UI.view='home';save();render()});
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  const phone=await H.device(b,H.makeDB(),{errs,signedIn:true,w:390,h:844,touch:true}),desk=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1280,h:800});
  await Promise.all([phone,desk].map(async p=>{await p.goto(H.URL);await wait(900);await fresh(p)}));
  // ---- the habit box, on a phone and a computer
  for(const p of [phone,desk]){const tag=p===phone?'phone: ':'computer: ',S_=(f,a)=>p.evaluate(f,a),chip=async()=>(await p.textContent('.cmp-chip[data-k=ends]')).trim(),open=()=>p.click('.cmp-chip[data-k=ends]');
    const menu=p===phone?'.cmp-panel':'.pop.menu',habit=n=>S_(n=>{const h=S.habits.find(x=>x.name===n);return h&&{days:h.days||null,until:h.until||null,left:h.until?dayGap(dkey(),h.until)+1:null}},n);
    await p.click('[data-act=cmp-add][data-slot="d:add"]');await wait(150);ok(/Forever/.test(await chip()),tag+'a habit goes on forever unless you say otherwise');
    await p.keyboard.type('Stretch');await open();await wait(150);
    ok(/until you delete it/.test(await p.textContent(menu+' .mn-foot')),tag+'the menu says so');
    const month=await S_(()=>{const t=dkey(),x=parseKey(t);return fmtLong(addDays(addMonths(t,1),-1))});
    ok((await p.textContent(menu+' [data-v="1m"]')).includes(month),tag+'1 month shows its last day, a day before the same date next month');
    await p.click(menu+' [data-v="1m"]');await wait(150);ok(/Until/.test(await chip()),tag+'the chip shows the last day');
    await p.focus('.cmp-name');await p.keyboard.press('Enter');await wait(200);let h=await habit('Stretch');
    ok(h.until===await S_(()=>addDays(addMonths(dkey(),1),-1)),tag+'saved with that last day');ok(/Forever/.test(await chip()),tag+'and the box is back to Forever');
    for(const[v,n]of[['1w',7],['2w',14]]){await p.fill('.cmp-name','Pick '+v);await open();await wait(100);await p.click(`${menu} [data-v="${v}"]`);await wait(100);await p.focus('.cmp-name');await p.keyboard.press('Enter');await wait(150);ok((await habit('Pick '+v)).left===n,tag+v+' is '+n+' days, today included')}
    // number of days, − and +
    await p.fill('.cmp-name','Count');await open();await wait(100);await p.fill(menu+' .mn-days','30');await wait(50);
    ok((await p.textContent(menu+' .mn-foot')).includes(await S_(()=>fmtLong(addDays(dkey(),29)))),tag+'30 days: the last day is shown while you type');
    await p.click(menu+' [data-en="1"]');await wait(60);ok(await p.evaluate(()=>document.activeElement.dataset.en==='1'),tag+'+ keeps the focus');await p.click(menu+' [data-en="-1"]');await p.click(menu+' [data-en="-1"]');await wait(60);
    ok(await p.inputValue(menu+' .mn-days')==='29',tag+'− and + step a day');
    await p.fill(menu+' .mn-days','1');await wait(40);ok(await p.isDisabled(menu+' [data-en="-1"]'),tag+'never less than a day');
    // the last day on a calendar
    await p.click(menu+' [data-ec]');await wait(100);await p.click(menu+' .mcal [data-cal="1"]');await wait(60);const day=await p.getAttribute(menu+' .mcal-g [data-day]:nth-of-type(15)','data-day');await p.click(`${menu} [data-day="${day}"]`);await wait(100);
    await p.focus('.cmp-name');await p.keyboard.press('Enter');await wait(150);ok((await habit('Count')).until===day,tag+'or pick the last day');
    // typed
    for(const[txt,name,days,left]of[['Read every day for a month','Read',null,'m'],['Swim every mon, wed for 4 weeks','Swim','1,3',28],['No sugar for 30 days','No sugar',null,30],['Walk every weekday until tomorrow','Walk','1,2,3,4,5',2],['Plank for the next 100 days','Plank',null,100],['Pushups every day','Pushups',null,null],['Clean every weekend for two weeks','Clean','0,6',14]]){
      await p.fill('.cmp-name',txt);await p.focus('.cmp-name');await wait(50);await p.keyboard.press('Enter');await wait(120);const x=await habit(name),want=left==='m'?await S_(()=>dayGap(dkey(),addDays(addMonths(dkey(),1),-1))+1):left;
      ok(x&&(x.days?x.days.join():null)===days&&x.left===want,tag+`"${txt}" `+JSON.stringify(x))}
    for(const txt of ['Every other day run','Wait until ready','Daily walk']){await p.fill('.cmp-name',txt);await p.focus('.cmp-name');await p.keyboard.press('Enter');await wait(120);ok(!!await habit(txt),tag+`"${txt}" stays a plain name`)}
    await p.fill('.cmp-name','Song for 2 days');await wait(60);await p.click('.cmp-chip[data-k=ends] .cx');await wait(60);ok(/Forever/.test(await chip())&&await S_(()=>finalName(CX))==='Song for 2 days',tag+'× keeps the words in the name');
    await p.fill('.cmp-name','Jog every weekday');await wait(50);await p.click('.cmp-chip[data-k=days]');await wait(100);await p.click(menu+' [data-v=wke]');await wait(80);ok(await S_(()=>CX.name.trim()==='Jog'&&cmpVals(CX).days.join()==='0,6'),tag+'a menu pick replaces the typed days');
    await p.fill('.cmp-name','');await p.keyboard.press('Escape');await wait(100)}
  // ---- until its last day, and after it
  const p=phone,S_=(f,a)=>p.evaluate(f,a);
  await fresh(p);await S_(()=>{const t=dkey(),mk=(id,age,until,x)=>{const h={id,name:id,emoji:'💪',createdAt:addDays(t,-age),until:until==null?undefined:addDays(t,until),step:0,...x};S.habits.push(h);for(let i=1;i<=age;i++){const k=addDays(t,-i);if(habitDue(h,k)&&i%5)addLog({type:'daily',habitId:id,xp:5,gold:1,title:'x'},k)}};
    mk('eighteen',10,17);mk('last',10,0);mk('over',30,-1);mk('long',60,-20);mk('always',3);save();render()});await wait(150);
  const row=id=>p.textContent(`.hrow[data-id=${id}]`);
  ok(/18 days left/.test(await row('eighteen')),'Home says how long is left');ok(/Last day/.test(await row('last'))&&await p.locator('.hrow[data-id=last] .hcheck').count()===1,'and when it is the last day, which still counts');
  ok(!/left|Last/.test(await row('always')),'a habit without an end says nothing');
  ok(await p.locator('.hrow[data-id=over]').count()===0&&!/on other days/.test(await p.textContent('.hlist')),'the day after its last day it is gone from Home');
  const ends=await S_(()=>{const o=getHabit('over'),l=getHabit('long'),a=habitScore(l),t=dkey();return{today:habitDue(o,t),bad:habitDays(l).bad.every(k=>k<=l.until),n:a.n,off:habitDay(l,t),miss:habitDay(o,addDays(t,-5)),cal:dayItems(addDays(t,1)).top.filter(x=>x.k==='h').map(x=>x.id).join(),past:dayItems(addDays(t,-1)).top.some(x=>x.id==='over')}});
  ok(!ends.today&&ends.bad&&ends.n===30&&ends.off==='off','no bad days after the end: the score stops there '+JSON.stringify(ends));ok(ends.miss==='miss'&&ends.past,'its days stay in the history and the Calendar');ok(ends.cal==='eighteen,always','the Calendar stops showing it');
  const rem=await S_(()=>{getHabit('last').remind=1435;getHabit('over').remind=1435;getHabit('eighteen').remind=1435;const l=buildSchedule(Date.now()).filter(x=>x.tag.startsWith('h-'));return['last','over','eighteen'].map(id=>l.filter(x=>x.tag.startsWith('h-'+id)).length)});ok(rem[0]===1&&rem[1]===0&&rem[2]>=6,'reminders stop with it '+rem);
  ok(await S_(()=>{const h=getHabit('last');return daysToStep(h,10)===null}),'a step it can’t reach before its last day isn’t promised');
  await S_(()=>{UI.view='progress';UI.progTab='overview';render()});await wait(150);const fin=await p.textContent('.prog-g');ok(/Finished/.test(fin)&&/Ended/.test(fin),'Progress lists it as finished');
  await p.click('.hl-open[data-id=long]');await wait(200);let sh=await p.textContent('.sheet');ok(/Finished on/.test(sh)&&/32 good · 9 bad in all/.test(sh)&&!/more good day/.test(sh),'its log still opens');
  // doing it again: as long as last time, and the days in between are days off
  await p.click('.sheet [data-x=again]');await wait(250);const ag=await S_(()=>({left:dayGap(dkey(),cmpVals(CX).until)+1,was:dayGap(getHabit('long').createdAt,getHabit('long').until)+1}));ok(ag.left===ag.was,'Do it again offers the same number of days '+JSON.stringify(ag));
  await p.focus('.cmp-name');await p.keyboard.press('Enter');await wait(200);const re=await S_(()=>{const h=getHabit('long'),t=dkey();return{due:habitDue(h,t),gap:habitDay(h,addDays(t,-3)),old:habitDay(h,addDays(t,-25)),bad:habitDays(h).bad.length,rest:h.rest.length}});
  ok(re.due&&re.gap==='off'&&re.old==='miss'&&re.rest===1,'it is due again, and the gap has no bad days '+JSON.stringify(re));
  ok(await S_(()=>{const h=getHabit('over');setUntil(h,null);return habitDue(h,dkey())&&!h.until&&!h.rest}),'carrying on right after the last day leaves no gap');
  await S_(()=>{getHabit('over').until=addDays(dkey(),-2);UI.view='progress';render();openComposer('daily',{item:getHabit('over')})});await wait(150);await p.fill('.cmp-name','Over it');await p.keyboard.press('Enter');await wait(150);ok(await S_(()=>getHabit('over').name==='Over it'&&habitOver(getHabit('over'))),'renaming a finished habit doesn’t start it again');
  await S_(()=>{render()});await p.click('.hl-open[data-id=over]');await wait(150);await p.click('.sheet [data-x=del]');await wait(150);ok(await S_(()=>!getHabit('over')&&/Undo/.test(document.getElementById('utoast').textContent)),'a finished habit can be deleted, with Undo');
  // ---- repeating Calendar tasks
  await fresh(p);await S_(()=>{UI.view='cal';setCalView('day');UI.calDate=dkey();render();openPlan({date:dkey()})});await wait(400);
  ok(await p.isHidden('.pe [data-x=ends]'),'Calendar: a task done once has no end to pick');await p.fill('.pe .cmp-name','Class 9am');await p.click('.pe [data-x=rep]');await wait(150);await p.click('.pe-date [data-v="rep:d"]');await wait(150);
  ok(await p.isVisible('.pe [data-x=ends]')&&/Forever/.test(await p.textContent('.pe [data-x=ends]')),'Calendar: a repeating one does');await p.click('.pe [data-x=ends]');await wait(150);await p.click('.pe-date [data-v="1w"]');await wait(150);
  ok(/Until/.test(await p.textContent('.pe [data-x=ends]')),'Calendar: the line shows the last day');await p.click('.pe [data-x=save]');await wait(350);
  const occ=(t,n=60)=>S_(([t,n])=>occurrences(addDays(dkey(),-40),addDays(dkey(),n)).filter(o=>o.e.title===t).map(o=>dayGap(dkey(),o.d)),[t,n]);
  ok((await occ('Class')).join()==='0,1,2,3,4,5,6','Calendar: every day for a week is 7 times');
  const typed=async txt=>{await S_(()=>openPlan({date:dkey()}));await wait(350);await p.fill('.pe .cmp-name',txt);await wait(80);await p.keyboard.press('Enter');await wait(300)};
  await typed('Yoga 7am every day for 3 days');ok((await occ('Yoga')).join()==='0,1,2','Calendar: "every day for 3 days" ends after 3');
  await typed('Trip for 3 days');ok(await S_(()=>{const e=S.events.find(x=>x.title==='Trip');return e.span===3&&!e.rep}),'Calendar: "for 3 days" alone is still one 3-day block');
  await typed('Choir every mon for 4 weeks');const ch=await occ('Choir');ok(ch.length===4&&ch[3]-ch[0]===21,'Calendar: "every mon for 4 weeks" is 4 Mondays '+ch);
  // editing: only the end changes, so it doesn't ask which days
  await S_(()=>openPlan({item:S.events.find(e=>e.title==='Class'),occ:addDays(dkey(),2)}));await wait(400);await p.click('.pe [data-x=ends]');await wait(120);await p.fill('.pe-date .mn-days','3');await p.keyboard.press('Enter');await wait(120);await p.click('.pe [data-x=save]');await wait(350);
  ok(await p.locator('.backdrop').count()===0&&(await occ('Class')).join()==='0,1,2','Calendar: changing only the end doesn’t ask about one day');
  await S_(()=>{const e=S.events.find(e=>e.title==='Class');moveEvent(e,addDays(dkey(),1),{d:addDays(dkey(),3)})});await wait(250);ok(/until/.test(await p.textContent('.backdrop')),'Calendar: the question says until when it repeats');await p.click('.backdrop [data-s=all]');await wait(250);
  ok((await occ('Class')).join()==='2,3,4','Calendar: moving every time moves the last day too');
  await S_(()=>openPlan({item:S.events.find(e=>e.title==='Class'),occ:addDays(dkey(),2)}));await wait(400);await p.click('.pe [data-x=ends]');await wait(120);await p.click('.pe-date [data-v=none]');await wait(120);await p.click('.pe [data-x=save]');await wait(350);
  ok((await occ('Class',40)).length===39&&await S_(()=>!('until' in S.events.find(e=>e.title==='Class').rep)),'Calendar: back to Forever');
  await S_(()=>openPlan({item:S.events.find(e=>e.title==='Yoga'),occ:dkey()}));await wait(400);await p.click('.pe [data-x=rep]');await wait(120);await p.click('.pe-date [data-v="rep:none"]');await wait(120);ok(await p.isHidden('.pe [data-x=ends]'),'Calendar: no repeat, no end');await S_(()=>closePlan());await wait(300);
  // ---- quests are done once
  await fresh(p);await S_(()=>{UI.view='tasks';render()});await p.click('[data-act=cmp-add][data-slot="q:add"]');await wait(150);await p.click('.cmp-chip[data-k=date]');await wait(120);
  ok(await p.locator('.cmp-panel [data-rep]').count()===0,'quest: no Repeat in the date menu');await p.fill('.cmp-panel .mn-q','every mon');await wait(60);ok(/done once/.test(await p.textContent('.cmp-panel .mn-hint')),'quest: a repeat typed there says why');
  await p.fill('.cmp-name','Water plants every day for a month');await wait(80);ok(/Habit: every day until/.test(await p.textContent('.cmp-chip[data-k=date]'))&&await p.getAttribute('.cmp-send','aria-label')==='Add habit','quest: "every day" says it will be a habit');
  await p.focus('.cmp-name');await p.keyboard.press('Enter');await wait(200);
  ok(await S_(()=>!S.tasks.length&&S.habits.length===1&&S.habits[0].name==='Water plants'&&!!S.habits[0].until&&/habit now/.test(document.getElementById('utoast').textContent)),'quest: Enter makes the habit');
  await p.keyboard.type('Rent every month !hard');await wait(80);ok(/Calendar: every month/.test(await p.textContent('.cmp-chip[data-k=date]')),'quest: every month goes to the Calendar');await p.keyboard.press('Enter');await wait(200);ok(await S_(()=>!S.tasks.length&&S.events.length===1&&S.events[0].allDay===1&&S.events[0].rep.u==='m'&&S.events[0].diff==='hard'),'quest: as an all-day task there');
  await p.keyboard.type('Every day carry');await p.click('.cmp-chip[data-k=date] .cx');await wait(60);await p.focus('.cmp-name');await p.keyboard.press('Enter');await wait(200);ok(await S_(()=>S.tasks.length===1&&S.tasks[0].title==='Every day carry'&&!S.tasks[0].rep),'quest: × keeps it a quest');
  await p.keyboard.press('Escape');await wait(100);await S_(()=>openComposer('quest',{item:S.tasks[0]}));await wait(150);await p.fill('.cmp-name','Vitamins every weekday');await p.keyboard.press('Enter');await wait(200);ok(await S_(()=>!S.tasks.length&&S.habits.some(h=>h.name==='Vitamins')),'quest: an old one can turn into a habit');
  // ---- the menu on a small phone: nothing cut off sideways, and every control has a name
  {const s=await H.device(b,H.makeDB(),{errs,signedIn:true,w:320,h:640,touch:true});await s.goto(H.URL);await wait(900);await fresh(s);await s.evaluate(()=>{S.habits=[{id:'a',name:'A long name for a habit in the morning',emoji:'🧘',createdAt:addDays(dkey(),-3),until:addDays(dkey(),17),remind:450}];save();render();openComposer('daily')});await wait(200);await s.click('.cmp-chip[data-k=ends]');await wait(150);await s.click('.cmp-panel [data-ec]');await wait(200);
    const r=await s.evaluate(()=>({side:[...document.querySelectorAll('.cmp-panel *,.hrow *')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>innerWidth+1||r.left<-1)}).length,names:[...document.querySelectorAll('.cmp-panel button,.cmp-panel input')].filter(e=>!(e.getAttribute('aria-label')||e.textContent).trim()).length,low:document.querySelector('.cmp').getBoundingClientRect().bottom<=innerHeight+1,top:document.querySelector('.cmp').getBoundingClientRect().top>=0,
      over:(()=>{const q=document.querySelector('.hr-sq').getBoundingClientRect(),m=document.querySelector('.hr-main').getBoundingClientRect(),d=document.querySelector('.hr-sq small').getBoundingClientRect();return d.right<=m.right+1})()}));
    ok(!r.side&&!r.names&&r.low&&r.top&&r.over,'320 px: the menu and the habit row fit '+JSON.stringify(r));await s.context().close()}
  // ---- repeating quests from before v89
  const OLD=()=>{const t=dkey(),q=(id,x)=>({id,title:id,diff:'medium',done:false,open:true,children:[],due:t,...x}),wd=parseKey(t).getDay();
    S.tasks=[q('daily',{rep:{u:'d',n:1},start:450,end:480,desc:'With water',emoji:'💊',diff:'hard',children:[q('sub1',{due:undefined}),q('sub2',{due:undefined,done:true,doneDay:t})]}),
      q('mwf',{rep:{u:'w',n:1,wd:[5,1,3]}}),q('weekly',{rep:{u:'w',n:1}}),q('ticked',{rep:{u:'d',n:1},due:addDays(t,1)}),
      q('rent',{rep:{u:'m',n:1,md:parseKey(addDays(t,3)).getDate()},due:addDays(t,3),children:[q('sub3',{due:undefined})]}),q('biweekly',{rep:{u:'w',n:2,wd:[wd]},start:600,end:660,due:addDays(t,-14)}),
      q('late',{rep:{u:'d',n:3},due:addDays(t,-4)}),q('parent',{children:[q('inner',{rep:{u:'d',n:1}})]}),q('once',{}),q('odd',{rep:'1d'}),q('nul',{rep:null})];
    S.habits=[];S.events=[];S.log={};S.xp=0};
  const view=()=>S_(()=>({q:S.tasks.map(n=>n.id+(n.rep!==undefined?'!':'')).join(),h:Object.fromEntries(S.habits.map(h=>[h.name,{days:h.days||null,at:dayGap(dkey(),h.createdAt),remind:h.remind,desc:h.desc,emoji:h.emoji,due:habitDue(h,dkey()),bad:habitDays(h).bad.length}])),
    e:Object.fromEntries(S.events.map(e=>[e.title,{at:dayGap(dkey(),e.date),allDay:!!e.allDay,start:e.start,diff:e.diff,subs:(e.subs||[]).map(s=>s.t).join(),rep:repLabel(e.rep)}]))}));
  await fresh(p);await S_(OLD);await S_(()=>{UI.view='home';settleQuests();render()});await wait(300);const v=await view();
  ok(v.q==='late,parent,once,odd,nul'||v.q==='biweekly,late,parent,once,odd,nul','no quest repeats any more '+v.q);ok(Object.keys(v.h).sort().join()==='daily,inner,mwf,ticked,weekly','every day and weekdays are habits '+Object.keys(v.h));
  ok(v.h.daily.remind===450&&v.h.daily.emoji==='💊'&&v.h.daily.desc==='With water\n• sub1\n• sub2'&&v.h.daily.due,'with its icon, notes, subtasks and time '+JSON.stringify(v.h.daily));
  ok(v.h.mwf.days.join()==='1,3,5'&&v.h.weekly.days.length===1&&v.h.weekly.due,'on the same weekdays');ok(!v.h.ticked.due&&v.h.ticked.at===1,'one already ticked today isn’t due twice');ok(Object.values(v.h).every(h=>!h.bad),'no bad days from before');
  ok(v.e.rent.allDay&&v.e.rent.at===3&&v.e.rent.subs==='sub3'&&v.e.rent.diff==='medium'&&v.e.rent.rep==='Every month','every month is an all-day Calendar task '+JSON.stringify(v.e.rent));ok(!v.e.biweekly.allDay&&v.e.biweekly.start===600&&v.e.biweekly.at===0,'every 2 weeks keeps its time and its weeks '+JSON.stringify(v.e.biweekly));ok(v.e.late.at===2,'a late one stays as a quest to do once, and goes on in the Calendar '+JSON.stringify(v.e.late));
  sh=await p.textContent('.sheet');ok(/done once/.test(sh)&&['daily','mwf','weekly','ticked','rent','biweekly','late','inner'].every(n=>sh.includes(n)),'one message names them all');await p.click('.sheet [data-close]');await S_(()=>{settleQuests();render()});await wait(150);ok(await p.locator('.sheet').count()===0,'and only once');
  // an old backup, and old ticks in the history
  await S_(OLD);await S_(()=>{const st=JSON.parse(JSON.stringify(S));st.log={[dkey()]:[{id:'e1',type:'task',taskId:'ticked',title:'ticked',xp:25,gold:12,t:1,rev:{before:{done:false,due:dkey(),kids:'[]'},after:{due:addDays(dkey(),1),kids:'[]'}}}]};st.xp=25;replaceAll(st);render()});await wait(200);
  ok(await S_(()=>S.habits.length===5&&!S.tasks.some(n=>n.rep)),'an old backup changes over too');ok(await S_(()=>{const e=DayLog.entries(dkey()).find(x=>x.id==='e1');DayLog.revoke(e);return S.xp===0&&!DayLog.entries(dkey()).length}),'a tick from before can still be taken back');
  // ---- two devices on one account: both change over by themselves, no doubles
  const db=H.makeDB(),A=await H.device(b,db,{errs,signedIn:true}),B=await H.device(b,db,{errs,signedIn:true});await A.goto(H.URL);await wait(1200);await A.evaluate(()=>{S.settings.tourDone=true;save()});await B.goto(H.URL);await wait(1500);
  const Q=()=>{S.tasks.push({id:'w1',title:'Water',diff:'easy',done:false,open:true,children:[],due:dkey(),rep:{u:'d',n:1}},{id:'r1',title:'Rent',diff:'easy',done:false,open:true,children:[],due:dkey(),rep:{u:'m',n:1,md:1}})};
  await Promise.all([A,B].map(x=>x.evaluate(q=>{eval('('+q+')()');settleQuests()},Q.toString())));await wait(4000);
  const both=x=>x.evaluate(()=>[S.habits.map(h=>h.name).join(),S.events.filter(e=>!e.frame).map(e=>e.title).join(),S.tasks.length].join('|')),a1=await both(A),b1=await both(B);ok(a1==='Water|Rent|0'&&a1===b1,'two devices changing over at once make one of each '+a1+' '+b1);
  await B.evaluate(q=>{eval('('+q+')()');S.tasks[0].id='w2';S.tasks[0].title='From an old app';S.tasks.pop();save()},Q.toString());await wait(3500);
  ok(await A.evaluate(()=>S.habits.length===2&&S.habits.some(h=>h.name==='From an old app')&&!S.tasks.length),'a repeating quest that arrives from an older app changes over here');
  ok(!errs.filter(e=>!/offline|Failed to load/.test(e)).length,'no errors '+errs.slice(0,3).join(' / '));
  await b.close();srv.close()})();
