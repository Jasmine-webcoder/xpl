// App builds (native/www): the code paths that only run inside the phone/desktop apps, with a stand-in window.Native.
const {chromium}=require('playwright');const H=require('./harness');const http=require('http'),fs=require('fs'),path=require('path');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const WWW=require('path').resolve(__dirname,'../native/www');
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ttf':'font/ttf'};
const serveWww=port=>new Promise(r=>{const s=http.createServer((q,res)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/')f='/index.html';const p=path.join(WWW,f);
  fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(d)})});s.listen(port,()=>r(s))});
const fake=(kind)=>`(()=>{window.__calls=[];const rec=(n,...a)=>__calls.push([n,JSON.parse(JSON.stringify(a))]);
  const desk=${kind==='desk'};
  window.Native={platform:desk?'windows':'android',mobile:!desk,desktop:desk,build:29,downloadPage:'https://xplife-81f80.web.app/download.html',
    notify:{allow:async()=>{rec('allow');return true},granted:async()=>true,set:async items=>{rec('set',items);return items.length},onTap(cb){window.__tap=cb}},
    vibrate(p){rec('vibrate',p)},saveFile:async(n,t)=>{rec('saveFile',n,t.length);return true},openUrl(u){rec('openUrl',u)},
    update:{check:async()=>{rec('check');return{build:31,version:'1.31.0',url:'https://xplife-81f80.web.app/download.html',canInstall:desk}},install:async()=>{rec('install');return true}},
    onBack(cb){window.__back=cb},
    autostart:desk?{get:async()=>false,set:async on=>rec('autostart',on)}:undefined,
    pop:desk?{open:async o=>{rec('popopen',!!(o.head&&o.head.css));window.__popCmd=o.onCmd;window.__popClosed=o.onClosed},send:s=>{window.__popState=s},focus(){rec('popfocus')}}:null};
  const reg=navigator.serviceWorker&&navigator.serviceWorker.register;if(reg)navigator.serviceWorker.register=(...a)=>{rec('sw',a[0]);return reg.apply(navigator.serviceWorker,a)};
})()`;
const calls=(p,n)=>p.evaluate(n=>__calls.filter(c=>c[0]===n),n);

(async()=>{const b=await chromium.launch(),srv=await serveWww(8781),web=await H.serve(8782),db=H.makeDB(),errs=[];
const html=fs.readFileSync(WWW+'/index.html','utf8');
ok(html.includes('<script src="version.js"></script>\n<script src="native.js"></script>')&&!html.includes('manifest.json')&&!html.includes('preconnect'),'app index.html: bridge loaded after version.js, no web manifest or gstatic preconnect');
ok(fs.existsSync(WWW+'/pop.html')&&fs.existsSync(WWW+'/fonts/DotGothic16.woff2')&&!fs.existsSync(WWW+'/sw.js'),'app files: pop.html and fonts copied, no service worker');
ok(['clock.js','sync.js','sound.js','import.js','pets-art.js','pets.js','planner.js','spell.js','questdrag.js','words.txt','words-licence.txt'].every(f=>fs.existsSync(WWW+'/'+f))&&fs.existsSync(WWW+'/vendor/pdfjs/pdf.min.js'),'app files: sync, sound and import scripts and pdf.js copied');
const cj=fs.readFileSync(WWW+'/cloud.js','utf8');
ok(!/gstatic\.com\/firebasejs\/11\.0\.2\/firebase-(app|auth|firestore)\.js/.test(cj)&&cj.includes('firebase-messaging.js'),'cloud.js: Firebase app/auth/firestore bundled in (only web push left on gstatic)');

// ---- phone (Android) ----
let p=await H.device(b,db,{errs,signedIn:true,w:390,h:844});
await p.addInitScript(fake('phone'));
await p.goto('http://localhost:8781/');await wait(900);
ok(await p.evaluate(()=>NATIVE&&NATIVE.platform==='android'),'the app code sees window.Native');
ok((await calls(p,'sw')).length===0,'no service worker registered in the app');
ok(await p.locator('.t-pop').count()===0,'no Pop out button on Android');
await wait(2600);
ok((await calls(p,'check')).length>=1&&(await p.textContent('#utoast')||'').includes('XP Life 1.31.0 is ready'),'newer build on the website: "XP Life 1.31.0 is ready" toast');
await p.click('#utoast button');await wait(100);
ok((await calls(p,'openUrl')).some(c=>c[1][0].endsWith('/download.html')),'Download opens the download page in the browser');
// reminders
await p.evaluate(()=>settingsSheet());await wait(200);
ok(await p.locator('.sheet [data-x=push]').count()===1,'Settings → Reminders is there');
ok(/Reminders arrive even when XP Life is closed/.test(await p.textContent('#push-note')),'reminder note before turning on');
ok(!(await p.textContent('.sheet')).includes('Get the app'),'no "Get the app" link inside the app');
await p.click('.sheet [data-x=push]');await wait(500);
const note=await p.textContent('#push-note');
ok((await calls(p,'allow')).length===1&&/On for this Android device/.test(note)&&/no internet needed/.test(note),'Turn on: asks permission, says on + offline: '+note);
ok(await p.evaluate(()=>S.settings.remind.on&&localStorage.getItem('xplife.localRem')==='1'),'reminders on, remembered on this device');
await p.evaluate(()=>{const t=dkey(),now=new Date(),m=now.getHours()*60+now.getMinutes();S.habits=[{id:'hv',name:'Vitamins',emoji:'💊',createdAt:t,remind:Math.min(1430,m+30)}];
  S.events=[{id:'e1',title:'Deep work',date:addDays(t,1),start:600,end:660}];S.settings.remind.blocks='10';save()});
await wait(2200);
let sets=await calls(p,'set'),last=sets[sets.length-1][1][0];
ok(last.some(i=>i.tag.startsWith('h-hv-'))&&last.some(i=>i.tag.startsWith('b-e1-')&&/starts in 10 min/.test(i.body)),'a change reschedules on the device: habit + calendar block ('+last.length+' items)');
ok(last.every(i=>i.url&&i.title&&typeof i.at==='number')&&!last.some(i=>i.tag==='test'),'items have time, title, page link; no test item');
await p.click('.sheet [data-x=pushtest]');await wait(300);
sets=await calls(p,'set');last=sets[sets.length-1][1][0];const tst=last.find(i=>i.tag==='test');
ok(tst&&tst.at>Date.now()+20000&&tst.at<Date.now()+40000&&/30 seconds/.test(await p.textContent('#push-note')),'Send a test: one in ~30 s, on this device only');
ok(!(db.push&&db.push.u1&&(db.push.u1.items||[]).some(i=>i.tag==='test')),'the test isn\'t sent to your other devices');
// export
await p.click('.sheet [data-x=export]');await wait(200);
const sv=await calls(p,'saveFile');ok(sv.length===1&&/^questly-backup-\d{4}-\d\d-\d\d\.json$/.test(sv[0][1][0])&&sv[0][1][1]>100,'Export backup goes to the save/share sheet: '+(sv[0]&&sv[0][1][0]));
// back button
ok(await p.evaluate(()=>__back())===true&&await p.locator('.backdrop').count()===0,'back closes the open sheet');
await p.evaluate(()=>__tap('./?v=cal'));await wait(150);
ok(await p.evaluate(()=>UI.view)==='cal','tapping a reminder opens its page (Calendar)');
ok(await p.evaluate(()=>__back())===true&&await p.evaluate(()=>UI.view)==='home','back from another page goes Home');
ok(await p.evaluate(()=>__back())===false,'back on Home leaves the app');
await p.evaluate(()=>vibrate([200,100,200]));ok((await calls(p,'vibrate')).length>=1,'vibration goes through the app (haptics)');
// links to other sites
await p.evaluate(()=>{const a=document.createElement('a');a.href='https://example.com/x';a.id='xl';a.textContent='x';a.style.cssText='position:fixed;top:60px;left:10px;z-index:9999';document.body.appendChild(a)});
await p.click('#xl');await wait(150);
ok(p.url().startsWith('http://localhost:8781')&&(await calls(p,'openUrl')).some(c=>c[1][0]==='https://example.com/x'),'links to other sites open in the browser, the app stays');
ok(errs.length===0,'no errors (phone) '+errs.join(' | '));
await p.context().close();

// ---- computer (Windows) ----
const e2=[];p=await H.device(b,db,{errs:e2,signedIn:true,w:1280,h:800});
await p.addInitScript(fake('desk'));
await p.goto('http://localhost:8781/');await wait(3400);
ok((await p.textContent('#utoast')||'').includes('XP Life 1.31.0 is ready')&&(await p.textContent('#utoast button'))==='Update','computer: "Update" offered');
await p.click('#utoast button');await wait(150);ok((await calls(p,'install')).length===1,'Update installs (and restarts)');
await p.evaluate(()=>settingsSheet());await wait(250);
ok(/open or in the tray/.test(await p.textContent('#push-note')),'computer reminder note mentions the tray');
ok(await p.locator('.sheet [data-x=auto]').count()===1,'computer: "Open XP Life when I sign in" setting');
await wait(100);await p.click('.sheet [data-x=auto]');await wait(150);
ok(JSON.stringify(await calls(p,'autostart'))==='[["autostart",[true]]]'&&(await p.textContent('.sheet [data-x=auto]'))==='Turn off','autostart turns on');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
await p.evaluate(()=>{UI.view='home';render()});await wait(150);
ok(await p.locator('.t-pop').count()===1,'computer: Pop out button');
await p.click('.t-pop');await wait(700);
const st=await p.evaluate(()=>window.__popState);
ok((await calls(p,'popopen')).length===1&&(await calls(p,'popopen'))[0][1][0]===true,'Pop out opens the app window with the dial style');
ok(st&&/id="pa"/.test(st.body)&&/class="tk/.test(st.body)&&/Start|Resume/.test(st.body),'the mini window gets the dial and buttons');
await p.evaluate(()=>__popCmd('pa'));await wait(700);
ok(await p.evaluate(()=>T().running)&&/Pause/.test(await p.evaluate(()=>window.__popState.body)),'its Start button starts the timer here (and the window updates)');
await p.evaluate(()=>__popCmd('pa'));await wait(300);ok(await p.evaluate(()=>!T().running),'Pause works from the mini window');
await p.click('.t-pop');await wait(200);ok((await calls(p,'popopen')).length===1,'Pop out again focuses the open window');
await p.evaluate(()=>__popClosed());await wait(100);ok(await p.evaluate(()=>POP===null),'closing the mini window clears it');
ok(e2.length===0,'no errors (computer) '+e2.join(' | '));
await p.context().close();

// ---- the website: unchanged, plus "Get the app" ----
const e3=[];p=await H.device(b,db,{errs:e3,signedIn:true,w:1280,h:800});
await p.goto('http://localhost:8782/');await wait(800);
ok(await p.evaluate(()=>NATIVE===null&&typeof window.Native==='undefined'),'website: no app bridge');
await p.evaluate(()=>settingsSheet());await wait(250);
ok(await p.locator('.sheet a[href="download.html"]').count()===1,'website Settings: "Get the app" link');
ok(e3.length===0,'no errors (website) '+e3.join(' | '));
await p.context().close();

// ---- the bundled cloud.js really loads (Firebase from the bundle, sign-in check works offline) ----
const ctx=await b.newContext({serviceWorkers:'block'});const q=await ctx.newPage();const e4=[];q.on('pageerror',e=>e4.push(e.message));
await ctx.route(/googleapis|firebase|gstatic/,r=>r.abort());
await q.goto('http://localhost:8781/');await wait(2500);
ok(await q.evaluate(()=>!!(window.Cloud&&Cloud.signIn&&Cloud.saveSchedule)),'bundled cloud.js defines Cloud with no internet');
ok(await q.evaluate(()=>new Promise(r=>{Cloud.onAuth(u=>r(u===null));setTimeout(()=>r('timeout'),4000)}))===true,'signed-out state reported (sign-in check doesn\'t hang)');
ok(await q.locator('#view').count()===1&&e4.length===0,'app runs '+e4.join(' | '));
await ctx.close();

// ---- download page ----
const dctx=await b.newContext({viewport:{width:390,height:844},userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36'});const d=await dctx.newPage();
await d.route('**/download/version.json*',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({build:31,version:'1.31.0',base:'https://github.com/o/xplife-downloads/releases/download/app-v31/',platforms:{android:{build:31,version:'1.31.0',file:'XP-Life.apk'},windows:{build:31,version:'1.31.0',file:'XP-Life-setup.exe'},linux:{build:30,version:'1.30.0',file:'XP-Life.AppImage',extra:['XP-Life.deb','XP-Life.rpm']}}})}));
await d.goto('http://localhost:8782/download.html');await wait(500);
ok((await d.textContent('.card.mine h2'))==='Android'&&await d.locator('.card.mine details[open]').count()===1,'download page: this device (Android) first, steps open');
ok(await d.locator('a[href="https://github.com/o/xplife-downloads/releases/download/app-v31/XP-Life.apk"]').count()===1&&await d.locator('a[href$="/XP-Life.deb"]').count()===1&&await d.locator('a[href$="/XP-Life.rpm"]').count()===1,'download links point at the public downloads (AppImage + .deb + .rpm)');
ok(/Not available yet/.test(await d.textContent('#h-ios >> xpath=../..')),'a platform not built yet says so');
ok(await d.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll on a phone');
await d.screenshot({path:__dirname+'/dl-phone.png',fullPage:true});
await d.setViewportSize({width:1100,height:900});await d.screenshot({path:__dirname+'/dl-desk.png',fullPage:true});
await dctx.close();
await b.close();srv.close();web.close();})();
