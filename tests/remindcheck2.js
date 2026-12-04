// Reminders follow-up: device status, test follow-through, immediate timer saves, start-up with reminders on
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(8776),db=H.makeDB(),errs=[];const URL='http://localhost:8776/';
const p=await H.device(b,db,{errs,signedIn:true,w:1280,h:860});
await p.addInitScript(()=>{Object.defineProperty(Notification,'permission',{get:()=>'granted',configurable:true});Notification.requestPermission=async()=>'granted'});
await p.goto(URL);await wait(700);
const enable=()=>p.evaluate(async()=>{const src=pushEnable.toString().replace("await swReady()","null");const f=(0,eval)('('+src+')');let m='';await f(t=>m=t);return m});
ok(/On for this/.test(await enable()),'turned on');await wait(200);
// status line
await p.click('[data-act=settings]');await wait(400);
ok((await p.textContent('#push-note')).includes('saved to your account'),'status: device saved to the account');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// test flow: fast polling; sender reports success
await p.evaluate(()=>{UI.pollEvery=200;UI.pollMax=1500});
await p.click('[data-act=settings]');await wait(300);await p.click('.sheet [data-x=pushtest]');await wait(150);
ok((await p.textContent('#push-note')).includes('Saved. Now lock your phone'),'test: says it is saved once the save completes');
ok(db.push.u1.items.some(i=>i.tag==='test'),'test reminder is in the account');
db.push.u1.lastSend={at:Date.now()+1,sent:1,failed:0,error:''};await wait(500);
ok(/Sent to 1 device/.test(await p.textContent('#push-note')),'test: shows "Sent to 1 device" when the sender reports');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// sender reports an error
await p.click('[data-act=settings]');await wait(300);await p.click('.sheet [data-x=pushtest]');await wait(150);
db.push.u1.lastSend={at:Date.now()+1,sent:0,failed:1,error:'FCM PERMISSION_DENIED: API not enabled'};await wait(500);
ok(/couldn’t deliver it: FCM PERMISSION_DENIED/.test(await p.textContent('#push-note')),'test: shows the sender\'s error');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// sender never picks it up
await p.click('[data-act=settings]');await wait(300);await p.click('.sheet [data-x=pushtest]');await wait(1900);
ok(/hasn’t picked it up/.test(await p.textContent('#push-note')),'test: no report → points to the Worker logs');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// save failure shows its code
db.writeFail='permission-denied';await p.click('[data-act=settings]');await wait(300);await p.click('.sheet [data-x=pushtest]');await wait(300);
ok(/Couldn’t save the test to your account \(.*permission-denied/.test(await p.textContent('#push-note')),'a failed save shows the real error');db.writeFail=null;
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// timer saves straight away (no 2.5 s wait)
await p.evaluate(()=>{const t=T();t.mode='countdown';UI.timerMode='countdown';t.cdMin=15;timerReset()});await wait(300);
await p.evaluate(()=>timerStart());await wait(250);
ok(db.push.u1.items.some(i=>i.tag==='timer'),'starting the timer saves its reminder immediately');
await p.evaluate(()=>timerPause());await wait(250);ok(!db.push.u1.items.some(i=>i.tag==='timer'),'pausing removes it immediately');
await p.evaluate(()=>timerReset());
// a pending save is sent when the app is hidden
await p.evaluate(()=>{S.habits=[{id:'hz',name:'Stretch',emoji:'🤸',createdAt:dkey(),remind:1430}];save()});await wait(100);
ok(!db.push.u1.items.some(i=>i.tag&&i.tag.startsWith('h-hz-')),'(edit is still waiting for the 2.5 s pause)');
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});await wait(250);
ok(db.push.u1.items.some(i=>i.tag&&i.tag.startsWith('h-hz-')),'switching away sends the pending save at once');
await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true})});
// start-up with reminders on and a missed skill day (used to crash)
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'sk',name:'Coding',emoji:'💻',color:'#6bc8ff',minutes:60,createdAt:addDays(t,-5),penalizedThrough:addDays(t,-4),attrs:[],asc:{}}];S.settings.remind.on=true;localStorage.setItem('questly.v1',JSON.stringify(S))});
const e0=errs.length;await p.reload();await wait(900);
ok(errs.length===e0&&await p.evaluate(()=>S.skills.length===1&&!!document.querySelector('#view .timer-card')),'starts fine with reminders on after missed skill days '+JSON.stringify(errs.slice(e0)));
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
