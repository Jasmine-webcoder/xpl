// Reminders (app side): settings switch, schedule contents, habit ⏰ chip, service-worker handlers
const {chromium}=require('playwright');const H=require('./harness');const fs=require('fs'),vm=require('vm');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(8774),db=H.makeDB(),errs=[];const URL='http://localhost:8774/';
const p=await H.device(b,db,{errs,signedIn:true,w:1280,h:860});
await p.addInitScript(()=>{window.Notification&&(Notification.requestPermission=async()=>'granted');Object.defineProperty(Notification,'permission',{get:()=>'granted',configurable:true})});
await p.goto(URL);await wait(700);
// without the push key yet: clear message
ok(await p.evaluate(()=>FCM_VAPID.length===87&&FCM_VAPID.startsWith('BL7T5gn3')),'the public Web Push key is in the app');
await p.click('[data-act=settings]');await p.click('.sheet [data-x=push]');await wait(400);
ok(!(await p.textContent('#push-note')).includes('push key'),'Turn on goes straight to permission (no "push key" message): '+(await p.textContent('#push-note')));
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// pretend the key is set (tests only)
// FCM_VAPID is empty until the real key is added: test the rest of the flow with a stand-in key
await p.evaluate(()=>{const src=pushEnable.toString().replace("if(!FCM_VAPID)","if(false)").replace("Cloud.pushToken(FCM_VAPID,reg)","Cloud.pushToken('BTestKey',reg)").replace("await swReady()","null");window.pushEnableT=(0,eval)('('+src+')')});
const r=await p.evaluate(async()=>{let msg='';const ok=await pushEnableT(t=>msg=t);return{ok,msg,tok:localStorage.getItem('xplife.pushTok'),on:S.settings.remind.on}});
ok(r.ok&&r.tok==='tok-1'&&r.on&&/On for this/.test(r.msg),'turning on: permission, push address saved, reminders on '+JSON.stringify(r));
await wait(300);
ok(db.push&&db.push.u1&&db.push.u1.tokens['tok-1']&&db.push.u1.tokens['tok-1'].dev,'device address stored in the account with a device name');
// data for the schedule
await p.evaluate(()=>{const t=dkey(),now=new Date(),m=now.getHours()*60+now.getMinutes();
  S.habits=[{id:'hv',name:'Vitamins',emoji:'💊',createdAt:t,remind:Math.min(1430,m+30)},{id:'hg',name:'Gym',emoji:'🏋️',createdAt:t}];
  S.events=[{id:'e1',title:'Deep work',date:addDays(t,1),start:600,end:660}];
  S.tasks=[{id:'q1',title:'Send invoice',diff:'medium',done:false,open:true,children:[],due:addDays(t,1)}];
  S.settings.remind={...S.settings.remind,blocks:'10',quests:'480',timer:true};save();render()});
let sc=await p.evaluate(()=>buildSchedule(Date.now()));
const tags=sc.map(i=>i.tag);
ok(tags.some(t=>t.startsWith('h-hv-'))&&!tags.some(t=>t.startsWith('h-hg-')),'habit with a time gets reminders; one without does not');
ok(sc.filter(i=>i.tag.startsWith('h-hv-')).length>=6,'habit reminders for the next 7 days');
const blk=sc.find(i=>i.tag.startsWith('b-e1-'));
ok(blk&&blk.body.includes('starts in 10 min')&&blk.at===await p.evaluate(()=>remindAt(addDays(dkey(),1),600)-600000),'calendar block: 10 min before its start');
const tmr=await p.evaluate(()=>addDays(dkey(),1));const q=sc.find(i=>i.tag==='q-'+tmr);ok(q&&q.body.includes('Send invoice')&&q.url==='./?v=tasks','quests due: morning note with the quest names');
await p.evaluate(()=>{const h=S.habits[0];addLog({type:'daily',habitId:h.id,xp:5,gold:1,title:'x'})});
sc=await p.evaluate(()=>buildSchedule(Date.now()));
const today=await p.evaluate(()=>dkey());ok(!sc.some(i=>i.tag==='h-hv-'+today),'ticking the habit removes today\'s reminder');
await p.evaluate(()=>{const t=T();t.mode='countdown';UI.timerMode='countdown';t.cdMin=25;timerReset();timerStart()});
sc=await p.evaluate(()=>buildSchedule(Date.now()));const tm=sc.find(i=>i.tag==='timer');
ok(tm&&tm.title.includes('Countdown')&&Math.abs(tm.at-(Date.now()+25*60000))<5000,'running timer adds a "finished" reminder at its end');
await p.evaluate(()=>timerPause());sc=await p.evaluate(()=>buildSchedule(Date.now()));ok(!sc.some(i=>i.tag==='timer'),'pausing removes it');
await p.evaluate(()=>timerReset());
// sync to the account (debounced write)
await p.evaluate(()=>{lastSched='';schedulePushSync()});await wait(3200);
ok(db.push.u1.items&&db.push.u1.items.length>5&&db.push.u1.tz,'schedule written to the account ('+(db.push.u1.items||[]).length+' reminders)');
// settings: test button + options saved
await p.click('[data-act=settings]');await wait(100);
ok((await p.textContent('.sheet .rem:has([data-x=push])')).includes('Turn off'),'settings shows the device as on');
await p.click('.sheet [data-x=pushtest]');await wait(400);
ok(db.push.u1.items.some(i=>i.tag==='test'),'Send a test adds a test reminder for now');
await p.selectOption('.sheet select[name=rblk]','off');await p.selectOption('.sheet select[name=rq]','off');await p.click('.sheet .acts .btn:not(.danger)');await wait(200);
sc=await p.evaluate(()=>buildSchedule(Date.now()));ok(!sc.some(i=>i.tag.startsWith('b-')||i.tag.startsWith('q-')),'turning blocks and quests off removes them');
// habit ⏰ chip
await p.click('.hrow[data-id=hg] b');await p.click('.cmp-chip[data-k=remind]');await wait(100);
ok(await p.locator('.pop .rem-list .mi').count()>30,'⏰ Remind menu lists times');
await p.click('.pop .mi[data-v="480"]');await wait(80);ok((await p.textContent('.cmp-chip[data-k=remind]')).includes('8am'),'chip shows the picked time');
await p.click('.cmp [data-c=ok]');await wait(150);ok(await p.evaluate(()=>getHabit('hg').remind)===480,'habit saved with its reminder time');
ok((await p.textContent('.hrow[data-id=hg]')).includes('⏰ 8am'),'habit row shows ⏰ 8am');
// turning off
await p.click('[data-act=settings]');await p.click('.sheet [data-x=push]');await wait(300);
ok(!db.push.u1.tokens['tok-1']&&!(await p.evaluate(()=>localStorage.getItem('xplife.pushTok'))),'turning off removes this device');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// ?v= opens a page
await p.goto(URL+'?v=cal');await wait(600);ok(await p.evaluate(()=>UI.view)==='cal','a reminder link (?v=cal) opens that page');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close();
// ---- service worker handlers (in a sandbox)
const H2={};const shown=[];const opened=[];
const self={addEventListener:(t,f)=>H2[t]=f,registration:{scope:'https://xplife-81f80.web.app/',showNotification:(t,o)=>{shown.push([t,o]);return Promise.resolve()}},
  clients:{matchAll:async()=>[],openWindow:async u=>{opened.push(u)}},skipWaiting(){},APP_VERSION:'t'};
vm.runInNewContext(fs.readFileSync(require('path').resolve(__dirname,'../sw.js'),'utf8'),{self,importScripts(){},caches:{},fetch(){},URL:globalThis.URL,Request:function(){},console});
let wu=[];H2.push({data:{json:()=>({data:{title:'💊 Vitamins',body:'Time',tag:'h-1',url:'./?v=home'}})},waitUntil:x=>wu.push(x)});await Promise.all(wu);
ok(shown.length===1&&shown[0][0]==='💊 Vitamins'&&shown[0][1].tag==='h-1'&&shown[0][1].data.url==='./?v=home','push shows the notification from the data');
wu=[];H2.notificationclick({notification:{close(){},data:{url:'./?v=cal'}},waitUntil:x=>wu.push(x)});await Promise.all(wu);
ok(opened[0]==='https://xplife-81f80.web.app/?v=cal','tapping it opens the app on that page');
})();
