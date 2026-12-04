// Offline: the service worker must cache styles.css and emoji.json
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),srv=await H.serve(8766);const URL='http://localhost:8766/';
const ctx=await b.newContext({viewport:{width:390,height:844}});
await ctx.addInitScript(()=>{if(!localStorage.getItem('__init')){localStorage.setItem('__init','1');localStorage.setItem('questly.sync',JSON.stringify({uid:'u1',email:'me@test.com',lastUid:'u1',syncedAt:0}))}});
const p=await ctx.newPage();await p.goto(URL);
await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForTimeout(800);
ok(await p.evaluate(()=>!!navigator.serviceWorker.controller),'service worker controls the page');
const cached=await p.evaluate(async()=>{const c=await caches.open(self.APP_VERSION);return(await c.keys()).map(r=>new URL(r.url).pathname)});
ok(cached.includes('/styles.css')&&cached.includes('/emoji.json'),'styles.css and emoji.json are cached: '+cached.join(' '));
await ctx.setOffline(true);await p.reload();await p.waitForTimeout(800);
ok(await p.evaluate(()=>getComputedStyle(document.querySelector('nav.tabs')).position==='fixed'&&getComputedStyle(document.body).backgroundColor!=='rgba(0, 0, 0, 0)'),'offline reload is fully styled');
await p.evaluate(()=>rewardForm());await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e',{timeout:5000});
ok(await p.locator('.ep-e').count()>50,'icon picker works offline');
await b.close();srv.close()})();
