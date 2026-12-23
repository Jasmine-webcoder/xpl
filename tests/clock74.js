// v74: the time is right when you come back, the Calendar follows the day, and a device that reports the wrong time
// zone is caught (clock.js): the bar, keeping the usual zone, Settings → Time zone, and the zoned Date itself.
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// A pinned clock that can be moved: __at(ms)
const CLOCK=t=>{const R=Date;let off=t-R.now();const s=+sessionStorage.getItem('__t');if(s)off=s-R.now();window.__raw=null;
  window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};window.__raw=window.Date;
  window.__at=ms=>{off=ms-R.now();sessionStorage.setItem('__t',ms)}};
const Z=(...a)=>Date.UTC(...a);const T950=Z(2026,11,23,14,50);   // 9:50am in New York, 2:50pm UTC
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
const open=async(tz,t,o={})=>{const db=o.db||H.makeDB(),p=await H.device(b,db,{errs,signedIn:true,w:390,h:844,touch:true,scale:2,...o});p.setDefaultTimeout(5000);
  p.cdp=await p.context().newCDPSession(p);p.zone=z=>p.cdp.send('Emulation.setTimezoneOverride',{timezoneId:z});p.db=db;
  await p.zone(tz);await p.addInitScript(CLOCK,t);await p.goto(H.URL);await wait(700);
  await p.evaluate(()=>{S.settings.dayFrame=1;S.events=[{id:'w',title:'Work',date:'2026-12-01',start:540,end:1020,rep:{u:'d',n:1}}];save();UI.view='cal';setCalView('day');UI.calDate=dkey();render()});return p};
const back=p=>p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
const now=p=>p.evaluate(()=>{const n=document.querySelector('.pl-now b');return n?n.textContent:null});
const native=p=>p.evaluate(()=>Date===__raw);

const partDay=async()=>{
  const p=await open('America/New_York',Z(2026,11,22,19,0));
  ok(await now(p)==='2pm','Calendar shows the current time: '+await now(p));
  await p.evaluate(t=>__at(t),Z(2026,11,22,20,30));await back(p);ok(await now(p)==='3:30pm','coming back shows the time right away: '+await now(p));
  await p.evaluate(t=>__at(t),T950);await back(p);await wait(400);
  ok(await p.evaluate(()=>UI.calDate)==='2026-12-23'&&await now(p)==='9:50am','the next morning the Calendar is on the new day at 9:50am');
  await p.evaluate(()=>{UI.calDate='2026-12-30';render()});await p.evaluate(t=>__at(t),T950+864e5);await wait(500);
  ok(await p.evaluate(()=>UI.today+' '+UI.calDate)==='2026-12-24 2026-12-30','a day you opened yourself stays open');
  ok(await native(p)&&await p.locator('.tzbar').count()===0,'nothing wrong: the browser’s own Date, no question')};

const partZone=async()=>{
  const p=await open('America/New_York',T950);
  await p.evaluate(()=>{const k=dkey();S.habits=[{id:'h1',name:'Read',emoji:'📚',color:'#e46bff',createdAt:k,remind:600,log:{}}];save()}).catch(()=>{});
  const sched=()=>p.evaluate(()=>{S.settings.remind={...S.settings.remind,blocks:'0'};return buildSchedule(Date.now()).filter(x=>/^b-w-/.test(x.tag)).map(x=>x.at)[0]});
  await p.zone('UTC');await back(p);await wait(200);
  ok(await p.locator('.tzbar').count()===1&&/Is it 2:50pm\?/.test(await p.textContent('.tzbar'))&&/switched to UTC time/.test(await p.textContent('.tzbar'))&&/No, it’s 9:50am/.test(await p.textContent('.tzbar')),'the device switches to UTC: '+(await p.textContent('.tzbar')));
  ok(await now(p)==='9:50am','while it asks, the time stays right: '+await now(p));
  await p.screenshot({path:__dirname+'/clock74-bar.png'});
  const bx=await p.evaluate(()=>[...document.querySelectorAll('.tzbar .btn')].map(e=>e.getBoundingClientRect()).every(r=>r.height>=44&&r.left>=0&&r.right<=innerWidth));ok(bx,'its buttons are big enough and on screen');
  await p.tap('[data-tz=no]');await wait(150);
  ok(await p.locator('.tzbar').count()===0&&await now(p)==='9:50am','No keeps 9:50am');
  ok(await p.evaluate(()=>{SY.at=Date.now();syncState='synced';return syncLabel().replace(/\u202f/g,' ')})==='✓ Synced · 9:50 AM','the sync time in Settings is right too: '+await p.evaluate(()=>syncLabel()));
  ok(await sched()===Z(2026,11,24,14,0),'the 9am reminder is for 9am in New York');
  await p.evaluate(()=>{togglePlan('w',dkey())});ok(await p.evaluate(()=>!!(getEvent('w').done||{})['2026-12-23']),'a tick lands on the right day');
  await p.reload();await wait(800);
  ok(await p.locator('.tzbar').count()===0&&await p.evaluate(()=>new Date().getHours())===9,'closing and opening the app: still 9am, and it doesn’t ask again');
  // late evening: UTC is already on tomorrow
  await p.evaluate(t=>__at(t),Z(2026,11,24,1,30));await back(p);await wait(400);
  ok(await p.evaluate(()=>dkey()+' '+UI.today)==='2026-12-23 2026-12-23','at 8:30pm the day isn’t over early');
  await p.evaluate(()=>settingsSheet());await wait(300);
  ok(/Automatic \(New York, 8:30pm\)/.test(await p.textContent('[name=tz] option:checked'))&&/Your device says UTC, 1:30am/.test(await p.textContent('#tz-field')),'Settings shows both times');
  await p.evaluate(()=>document.querySelector('#tz-field').scrollIntoView({block:'center'}));await wait(150);await p.screenshot({path:__dirname+'/clock74-settings.png'});
  await p.evaluate(()=>document.querySelector('.backdrop').remove());
  await p.zone('America/New_York');await back(p);await wait(150);
  ok(await native(p)&&await p.evaluate(()=>!JSON.parse(localStorage.getItem('xplife.tz')).keep),'the device is right again: the guard steps aside');
  await p.zone('UTC');await back(p);await wait(150);ok(await p.locator('.tzbar').count()===1,'if it happens again, it asks again');
  await p.tap('[data-tz=yes]');await wait(200);ok(await native(p)&&await p.evaluate(()=>new Date().getHours())===1&&await p.locator('.tzbar').count()===0,'Yes uses the device’s new time');
  await p.zone('America/New_York');await back(p);await p.tap('[data-tz=yes]');await wait(100);
  await p.zone('America/Detroit');await back(p);await wait(100);ok(await p.locator('.tzbar').count()===0&&await native(p),'a zone with the same time (Detroit) doesn’t ask')};

const partPick=async()=>{
  const p=await open('America/New_York',T950,{w:1280,h:860,touch:false});
  const pick=async z=>{await p.evaluate(()=>settingsSheet());await wait(200);await p.selectOption('[name=tz]',z);await p.click('.sheet [value=ok]');await wait(250)};
  await pick('Asia/Calcutta');ok(await now(p)==='8:20pm','Settings: picking India (a half-hour zone) shows 8:20pm: '+await now(p));
  await p.evaluate(()=>settingsSheet());ok(await p.evaluate(()=>document.querySelector('[name=tz]').value)==='Asia/Calcutta','Settings remembers the pick');
  await p.reload();await wait(700);ok(await p.evaluate(()=>new Date().getHours()*60+new Date().getMinutes())===1220,'and it’s kept after a restart');
  await pick('');ok(await native(p)&&await p.evaluate(()=>new Date().getHours())===9,'Automatic goes back to the device’s time');
  // ZDate against the browser's own Date, for the same zone
  for(const z of['America/New_York','Asia/Kolkata','Australia/Lord_Howe','Europe/London']){
    await p.zone(z);await p.evaluate(()=>{localStorage.removeItem('xplife.tz');Clock.check()});
    const bad=await p.evaluate(z=>{const R=__raw,out=[];Clock.pick(z);const D=Date;if(D===R)return['not switched'];
      const show=d=>[d.getTime(),d.getFullYear(),d.getMonth(),d.getDate(),d.getDay(),d.getHours(),d.getMinutes(),d.getSeconds(),d.getTimezoneOffset(),d.toLocaleString(),d.toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'}),d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}),d.toDateString(),d.toString().slice(0,33)].join('|');
      const same=(n,f)=>{const a=show(f(D)),c=show(f(R));if(a!==c&&out.length<6)out.push(n+': '+a+' ≠ '+c)};
      for(let i=0;i<2*365*8;i++){const t=R.UTC(2026,0,1)+i*108e5;same('at '+t,X=>new X(t));   // every 3 hours for two years
        const l=new R(t);same('build '+i,X=>new X(2026,0,1+Math.floor(i/8),(i%8)*3+(i%3),30*(i%2)))}
      for(const[y,m,d]of[[2026,2,8],[2026,10,1],[2026,3,5],[2026,9,4],[2026,2,29],[2026,9,25]])for(let q=0;q<96;q++)same(`change ${m+1}/${d} q${q}`,X=>new X(y,m,d,0,q*15));   // both clock changes
      same('hours',X=>{const x=new X(2026,2,7,2,30);x.setDate(8);return x});same('setHours',X=>{const x=new X(2026,10,1);x.setHours(0,570,0,0);return x});same('setMonth',X=>{const x=new X(2026,0,31);x.setMonth(6,4);return x});same('setFullYear',X=>{const x=new X(2026,5,1,9);x.setFullYear(2027);return x});
      for(const s of['2026-07-01','2026-07-01T09:30','2026-07-01T09:30:00Z','2026-07-01T09:30:00+02:00','July 1, 2026 9:30'])same('parse '+s,X=>new X(s));
      if(!isNaN(new D('nope'))||String(new D(NaN))!=='Invalid Date')out.push('invalid dates');if(!(new R()instanceof D)||!(new D()instanceof R))out.push('instanceof');
      Clock.pick('');return out},z);
    ok(!bad.length,z+': the zoned Date matches the browser’s own, clock changes included '+bad.join(' ; ').slice(0,500))}
  const ms=await p.evaluate(()=>{Clock.pick('Europe/Paris');const t=performance.now();for(let i=0;i<20;i++)render();const a=performance.now()-t;Clock.pick('');const u=performance.now();for(let i=0;i<20;i++)render();return[a/20,(performance.now()-u)/20]});
  ok(ms[0]<ms[1]+25,`drawing the page stays quick with a kept zone: ${ms.map(x=>x.toFixed(1)).join(' vs ')} ms`)};

await Promise.all([partDay(),partZone(),partPick()]);
ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
