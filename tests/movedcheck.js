// Old Cloudflare address shows "XP Life has a new address"; other addresses don't.
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(8771),db=H.makeDB(),errs=[];
const local=async(p,host)=>{await p.route(u=>u.hostname===host,async r=>{const u=new URL(r.request().url());if(u.pathname.endsWith('cloud.js'))return r.fallback();r.fulfill({response:await r.fetch({url:'http://localhost:8771'+u.pathname+u.search})})})};
const p=await H.device(b,db,{errs,signedIn:true,scale:2});await local(p,'xplife.jasminetknowles.workers.dev');
await p.goto('http://xplife.jasminetknowles.workers.dev/');await wait(800);
ok(await p.locator('.moved').count()===1,'old address shows the moved notice');
ok(await p.getAttribute('.moved a','href')==='https://xplife-81f80.web.app/','notice links to the new address');
await p.screenshot({path:__dirname+'/moved.png'});
await p.click('.moved button');ok(await p.locator('.moved').count()===0,'Later hides it');
await p.reload();await wait(800);ok(await p.locator('.moved').count()===0,'stays hidden for this session');
const q=await H.device(b,db,{errs,signedIn:true});await local(q,'xplife-81f80.web.app');await q.goto('http://xplife-81f80.web.app/');await wait(800);
ok(await q.locator('.moved').count()===0&&await q.locator('#hdr .brand').count()===1,'new address: app, no notice');
const r=await H.device(b,db,{errs,signedIn:true});await r.goto('http://localhost:8771/');await wait(600);ok(await r.locator('.moved').count()===0,'localhost: no notice');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
