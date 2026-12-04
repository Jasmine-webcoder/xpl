// The running timer outside the app (Native.live): what gets sent, and when
const {chromium}=require('playwright');const H=require('./harness');const http=require('http'),fs=require('fs'),path=require('path');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const WWW=require('path').resolve(__dirname,'../native/www');const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ttf':'font/ttf'};
const serve=port=>new Promise(r=>{const s=http.createServer((q,res)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/')f='/index.html';const p=path.join(WWW,f);fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(d)})});s.listen(port,()=>r(s))});
const fake=platform=>`(()=>{window.__live=[];window.__allow=0;
  window.Native={platform:'${platform}',mobile:true,desktop:false,build:30,downloadPage:'x',
    notify:{allow:async()=>{__allow++;return true},granted:async()=>true,set:async i=>{(window.__sets=window.__sets||[]).push(JSON.parse(JSON.stringify(i)));return i.length},onTap(){}},
    vibrate(){},saveFile:async()=>true,openUrl(){},update:{check:async()=>null},onBack(){},pop:null,
    live:{sync:async s=>{__live.push(['sync',JSON.parse(JSON.stringify(s)),Date.now()]);if(window.__fail){window.__fail--;throw new Error('unsupportedTarget')}return{shown:true,count:1,state:'active',reason:'started'}},end:async()=>{__live.push(['end'])},
      available:async()=>(window.__avail||{value:true,enabled:true,supported:true,os:'18.1',count:0})}}})()`;
(async()=>{const b=await chromium.launch(),srv=await serve(8795),db=H.makeDB(),errs=[];
let p=await H.device(b,db,{errs,signedIn:true,w:390,h:844});await p.addInitScript(fake('ios'));
await p.goto('http://localhost:8795/');await wait(900);
const L=()=>p.evaluate(()=>__live.slice());
let l=await L();ok(l.length===1&&l[0][0]==='end','start-up with no timer running: clears any old one (once)');
await p.evaluate(()=>{S.skills.unshift({id:'sg',name:'Guitar',emoji:'🎸',hours:0,minutes:0,createdAt:dkey()});const t=T();t.mode='pomo';t.phase='work';t.skillId='sg';t.duration=S.settings.work*60000;t.acc=0;t.running=false;save();timerStart()});
await wait(400);l=await L();let s=l[l.length-1];
const now=Date.now(),dur=await p.evaluate(()=>S.settings.work*60);
ok(l.length>=2&&l.length<=3&&s[0]==='sync'&&s[1].title==='Guitar'&&s[1].emoji==='🎸'&&s[1].label==='Focus'&&s[1].mode==='pomo'&&s[1].running===true,'start: one sync with the skill, icon and phase '+JSON.stringify(s&&s[1]));
ok(Math.abs(s[1].endsAt-(s[2]+dur*1000))<1500&&s[1].startedAt===s[1].endsAt-dur*1000&&s[1].total===dur,'start: end time = now + round length, start = end − length');
const n0=(await L()).length;await wait(1500);ok((await L()).length===n0,'while it simply runs: nothing more is sent');
await p.evaluate(()=>timerPause());await wait(400);l=await L();s=l[l.length-1];
ok(s[0]==='sync'&&s[1].running===false&&s[1].endsAt===null&&Math.abs(s[1].shown-(dur-2))<=1&&s[1].progress>0,'pause: sync with running off and the time left ('+s[1].shown+'s)');
await wait(1200);await p.evaluate(()=>timerStart());await wait(400);l=await L();s=l[l.length-1];
ok(s[0]==='sync'&&s[1].running&&Math.abs(s[1].endsAt-(s[2]+s[1].shown*1000))<1500,'resume: a new end time from the time left');
// the focus round runs out → the break starts by itself
await p.evaluate(()=>{const t=T();t.startedAt=Date.now()-t.duration-500;});await wait(900);l=await L();s=l[l.length-1];
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
ok(s[0]==='sync'&&s[1].label==='Short break'&&s[1].title==='Guitar'&&s[1].running&&Math.abs(s[1].total-60*(await p.evaluate(()=>S.settings.short)))<1,'focus round over: the break shows ('+s[1].label+')');
await p.evaluate(()=>{timerReset()});await wait(400);l=await L();
ok(l[l.length-1][0]==='end','stop: removed from the Lock Screen');
const n=l.length;
await p.evaluate(()=>{const t=T();t.mode='stopwatch';t.skillId='';t.acc=65000;t.running=false;save();timerStart()});await wait(400);l=await L();s=l[l.length-1];
ok(s[0]==='sync'&&s[1].mode==='stopwatch'&&s[1].endsAt===null&&Math.abs(s[1].startedAt-(s[2]-65000))<1500&&s[1].title==='Stopwatch'&&s[1].emoji==='⏱','stopwatch: counts up from (now − 65 s), no end time');
ok(await p.evaluate(()=>__allow)===1,'iPhone: asks for notification permission once (for the timer-done alarm)');
// the "timer done" notification: scheduled even with reminders off, with the chosen alarm sound
await p.evaluate(()=>{timerReset();S.settings.remind={...S.settings.remind,on:false,timer:true};S.settings.alarmWork='klaxon';S.settings.alarmBreak='bells';
  localStorage.removeItem('xplife.localRem');window.__sets=[];const t=T();t.mode='pomo';t.phase='work';t.duration=60000;t.acc=0;timerStart()});await wait(2200);
let sets=await p.evaluate(()=>window.__sets.slice()),lastSet=sets.at(-1)||[];
ok(sets.length>=1&&lastSet.length===1&&lastSet[0].tag==='timer'&&lastSet[0].sound==='klaxon'&&Math.abs(lastSet[0].at-Date.now()-60000)<3000,'reminders off: still one "timer done" notification, with the focus sound (Klaxon) '+JSON.stringify(lastSet.map(i=>[i.tag,i.sound])));
await p.evaluate(()=>{window.__sets=[];const t=T();t.phase='short';t.duration=60000;t.acc=0;t.running=false;timerStart()});await wait(2200);
lastSet=(await p.evaluate(()=>window.__sets.slice())).at(-1)||[];
ok(lastSet.length===1&&lastSet[0].sound==='bells','on a break: the break sound (Soft bells)');
await p.evaluate(()=>{window.__sets=[];S.settings.remind.timer=false;save();timerPause();timerStart()});await wait(2200);
lastSet=(await p.evaluate(()=>window.__sets.slice())).at(-1)||[];
ok(lastSet.length===0,'"Timer finished: Off" → no timer notification');
await p.evaluate(()=>{S.settings.remind.timer=true;window.__sets=[];timerReset()});await wait(2200);
lastSet=(await p.evaluate(()=>window.__sets.slice())).at(-1);
ok(!lastSet||lastSet.length===0,'stopping the timer cancels it');
ok(await p.evaluate(()=>__allow)===1,'permission still asked only once');
ok(errs.length===0,'no errors '+errs.join(' | '));
await p.context().close();
// Android: asks for notification permission once, at the first timer start
const e2=[];p=await H.device(b,db,{errs:e2,signedIn:true,w:390,h:844});await p.addInitScript(fake('android'));
await p.goto('http://localhost:8795/');await wait(900);
await p.evaluate(()=>{timerStart()});await wait(300);await p.evaluate(()=>{timerPause();timerStart()});await wait(300);
ok(await p.evaluate(()=>__allow)===1,'Android: asks for notification permission once, at the first timer start');
const syncs=await p.evaluate(()=>__live.filter(x=>x[0]==='sync').length);ok(syncs>=2,'Android: timer shown and updated ('+syncs+' syncs)');
ok(e2.length===0,'no errors (Android) '+e2.join(' | '));
await p.context().close();
// Settings → Lock Screen timer (iPhone): status, Test, and retry after a failure
const e3=[];p=await H.device(b,db,{errs:e3,signedIn:true,w:390,h:844});await p.addInitScript(fake('ios'));
await p.goto('http://localhost:8795/');await wait(900);
await p.evaluate(()=>{timerReset();__live.length=0});await wait(300);
await p.evaluate(()=>settingsSheet());await wait(300);
ok((await p.textContent('.sheet label.f'))!==null&&await p.locator('.sheet label.f',{hasText:'Lock Screen timer'}).count()===1,'Settings has "Lock Screen timer"');
ok((await p.textContent('#live-status'))==='Ready ✓ (iOS 18.1)','status: Ready ✓ (iOS 18.1)');
await p.click('[data-x=livetest]');await wait(300);
let lv=await p.evaluate(()=>__live.slice());let ls=lv.at(-1);
ok(ls[0]==='sync'&&ls[1].label==='Test'&&ls[1].running&&Math.abs(ls[1].endsAt-ls[2]-60000)<1500,'Test shows a 1-minute "Test" countdown');
ok(/^Showing ✓ \(1 active, active\)\. Lock your phone/.test(await p.textContent('#live-note')),'Test result: '+await p.textContent('#live-note'));
await p.evaluate(()=>{window.__fail=1});await p.click('[data-x=livetest]');await wait(300);
ok(/Last try failed: .*unsupportedTarget/.test(await p.textContent('#live-note')),'a refusal shows the exact error: '+await p.textContent('#live-note'));
await p.evaluate(()=>{window.__avail={value:false,enabled:false,supported:true,os:'18.1'}});await p.evaluate(()=>{document.querySelectorAll('.backdrop').forEach(e=>e.remove());settingsSheet()});await wait(300);
ok(/Off: turn on iPhone Settings → XP Life → Live Activities/.test(await p.textContent('#live-status')),'switched off in iPhone Settings: says where to turn it on');
await p.evaluate(()=>{window.__avail={value:false,enabled:false,supported:false,os:'16.0'}});await p.evaluate(()=>{document.querySelectorAll('.backdrop').forEach(e=>e.remove());settingsSheet()});await wait(300);
ok(/Needs iOS 16.2 or newer \(this iPhone: iOS 16.0\)/.test(await p.textContent('#live-status')),'old iOS: says it needs 16.2');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// a failed sync for a real timer is tried again
await p.evaluate(()=>{localStorage.setItem('xplife.liveAsked','1');window.__fail=1;__live.length=0;timerStart()});await wait(500);
ok(await p.evaluate(()=>UI.live&&!UI.live.ok&&__live.length===1),'timer start refused once…');
await p.evaluate(()=>{liveSig=null});await wait(400);   // (stands in for the 20 s retry)
ok(await p.evaluate(()=>UI.live.ok&&__live.filter(x=>x[0]==='sync').length===2),'…and shown on the retry');
ok(await p.evaluate(()=>typeof liveRetryT==='number'),'retry timer is set after a failure');
ok(e3.length===0,'no errors (Settings) '+e3.join(' | '));
await b.close();srv.close()})();
