// Updates: version.js check on resume offers Reload (works even when the service worker never reports an update, as on iOS home-screen apps)
const {chromium}=require('playwright');const H=require('./harness');const fs=require('fs');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const VF=require('path').resolve(__dirname,'../version.js'),orig=fs.readFileSync(VF,'utf8'),cur=orig.match(/'([^']+)'/)[1];
const resume=p=>p.evaluate(()=>{updT=0;Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
(async()=>{const b=await chromium.launch(),srv=await H.serve(8767);const URL='http://localhost:8767/';
try{
  // 1) normal browser with a service worker
  const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();
  await p.goto(URL);await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await wait(1000);
  ok(await p.evaluate(()=>!!navigator.serviceWorker.controller),'worker controls the page');
  ok(await p.evaluate(c=>self.APP_VERSION===c,cur)&&await p.evaluate(async c=>(await caches.keys()).includes(c),cur),'running version = version.js = cache name ('+cur+')');
  await resume(p);await wait(800);ok(await p.locator('#utoast').count()===0,'no change: no toast');
  fs.writeFileSync(VF,orig.replace(cur,'xplife-vTEST'));
  await resume(p);await p.waitForSelector('#utoast',{timeout:8000}).catch(()=>{});
  ok((await p.locator('#utoast').textContent().catch(()=>'')).includes('XP Life was updated'),'new version.js: resume shows Reload');
  await Promise.all([p.waitForEvent('load'),p.click('#utoast button')]);await wait(1500);
  ok(await p.evaluate(()=>self.APP_VERSION)==='xplife-vTEST','after Reload the new version runs');
  await resume(p);await wait(800);ok(await p.locator('#utoast').count()===0,'no toast once up to date');
  await ctx.close();fs.writeFileSync(VF,orig);
  // 2) iOS-like: no service worker events at all
  const c2=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c2.addInitScript(()=>{if(navigator.serviceWorker)navigator.serviceWorker.register=()=>new Promise(()=>{})});
  const q=await c2.newPage();await q.goto(URL);await wait(800);
  fs.writeFileSync(VF,orig.replace(cur,'xplife-vIOS'));await resume(q);await q.waitForSelector('#utoast',{timeout:8000}).catch(()=>{});
  ok((await q.locator('#utoast').textContent().catch(()=>'')).includes('XP Life was updated'),'without any service worker event (like iOS), resume still offers Reload');
  await resume(q);await wait(500);ok(await q.locator('#utoast').count()===1,'only one toast');
  await c2.close();
}finally{fs.writeFileSync(VF,orig);await b.close();srv.close()}})();
