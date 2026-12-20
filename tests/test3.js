const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const get=(p,f)=>p.evaluate(f);
// ---- Device A: existing local progress, not signed in
const A=await H.device(b,db,{errs});await A.goto(H.URL);await wait(300);
ok(await A.locator('#gate').count()===1&&await A.locator('#tabs button').count()===0,'signed out -> sign-in screen only');
await A.screenshot({path:sp+'/gate.png'});
await get(A,()=>{S.xp=500;S.gold=77;S.tasks.push({id:'t1',title:'Phone quest',diff:'easy',done:false,open:true,children:[]});persistLocal()});
await A.fill('[name=email]','me@test.com');await A.fill('[name=password]','nope');await A.click('#gate button.btn');await wait(200);
ok((await A.textContent('#gate-err')).includes('Wrong email or password'),'wrong password message');
await A.fill('[name=password]','pw123456');await A.click('#gate button.btn');await wait(2000);
ok(await A.locator('#tabs button').count()>0,'signed in -> app shows');
const c1=db.users.u1&&JSON.parse(db.users.u1.core.json);
ok(c1&&c1.xp===500&&c1.tasks[0].title==='Phone quest','existing device progress uploaded on first sign-in');
ok(await A.getAttribute('#tabs .set-b','data-sync')==='synced','phone settings tab shows synced dot');

// ---- Device B: fresh device signs in -> gets A's progress
const B=await H.device(b,db,{errs,w:1180,h:820});await B.goto(H.URL);await wait(200);
await B.fill('[name=email]','me@test.com');await B.fill('[name=password]','pw123456');await B.click('#gate button.btn');await wait(800);
ok(await get(B,()=>S.xp===500&&S.gold===77&&S.tasks.length===1),'second device downloads progress');

// ---- live sync B -> A
const sid=await get(B,()=>S.skills[0].id);
await B.evaluate(sid=>logTime(sid,30,'Manual'),sid);await wait(2200);
const [ax,bx]=[await get(A,()=>S.xp),await get(B,()=>S.xp)];
ok(ax===bx&&bx>500,`time logged on tablet appears on phone (A ${ax}, B ${bx})`);
ok((await A.$$eval('.toast',t=>t.map(x=>x.textContent).join('|'))).includes('Updated from your other device'),'phone shows update toast');

// ---- months split
await get(B,()=>{const d=new Date();d.setMonth(d.getMonth()-1);const k=dkey(d);addLog({type:'task',taskId:'x',title:'old',xp:10,gold:5},k);save()});await wait(3500);
ok(Object.keys(db.users.u1.months).length===2&&JSON.parse(db.users.u1.core.json).log===undefined,'log stored as one doc per month, not in core');
ok(await get(A,()=>Object.values(S.log).flat().some(e=>e.title==='old')),'old-month entry reached phone');

// ---- conflict: A offline edits, B edits
db.offline.add(A);
await get(A,()=>{S.tasks.push({id:'ta',title:'Offline phone quest',diff:'easy',done:false,open:true,children:[]});save();render()});await wait(3000);
ok(['offline','error'].includes(await A.getAttribute('#tabs .set-b','data-sync')),'phone shows not-synced dot while offline');
db.offline.delete(A);
await get(B,()=>{S.tasks.push({id:'tb',title:'Tablet quest',diff:'easy',done:false,open:true,children:[]});save()});await wait(3500);
await wait(2500);
ok(await A.locator('.sheet h3:has-text("Which progress")').count()===0,'both changed -> no pop-up, merged instead');
const ids=x=>x.split(',').sort().join();
ok(ids(await get(A,()=>S.tasks.map(t=>t.id).join()))==='t1,ta,tb'&&ids(await get(B,()=>S.tasks.map(t=>t.id).join()))==='t1,ta,tb','merged: both devices have the offline quest and the tablet quest');
ok(await get(A,()=>JSON.parse(localStorage.getItem('questly.backup')).S.tasks.some(t=>t.id==='ta')),'phone copy before the merge kept as backup');
await A.click('#tabs .set-b');await A.click('.sheet [data-x=restore]');await wait(2200);
ok(await get(B,()=>S.tasks.some(t=>t.id==='ta')),'restore backup -> syncs to tablet');

// ---- reload keeps session + data
await A.reload();await wait(800);
ok(await A.locator('#gate').count()===0&&await get(A,()=>S.tasks.some(t=>t.id==='ta')),'reload: still signed in, data intact');

// ---- sign out clears device; sign back in restores
await B.click('.hdr-gear');await B.click('.sheet [data-x=signout]');await B.waitForFunction(()=>!localStorage.getItem('questly.v1'),null,{timeout:5000});
ok(await B.locator('#gate').count()===1&&await get(B,()=>localStorage.getItem('questly.v1')===null),'sign out -> gate, local copy removed');
await B.fill('[name=password]','pw123456');await B.click('#gate button.btn');await wait(800);
ok(await get(B,()=>S.tasks.some(t=>t.id==='ta')&&S.xp>500),'sign back in -> progress restored');

// ---- reset all propagates and drops old months
await get(B,()=>{S=defaultState();save();render()});await wait(2000);
const C=await H.device(b,db,{errs});await C.goto(H.URL);await C.fill('[name=email]','me@test.com');await C.fill('[name=password]','pw123456');await C.click('#gate button.btn');await wait(800);
ok(await get(C,()=>Object.keys(S.log).length===0&&S.xp===0),'reset-all: new device gets clean state (stale months ignored)');

console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
