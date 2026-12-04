// Pop-out timer: Document PiP window (computer) and canvas/video PiP fallback (phones/tablets)
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true,w:1280,h:860,scale:2});
await p.addInitScript(()=>{window.documentPictureInPicture={requestWindow:async({width,height})=>{const w=window.open('about:blank','pip',`width=${width},height=${height}`);window.__pip=w;return w}}});
await p.goto(H.URL);await wait(600);
ok(await p.locator('[data-act=t-pop]').count()===1,'timer card has ⧉ Pop out');
const popP=p.context().waitForEvent('page');await p.click('[data-act=t-start]');await p.click('[data-act=t-pop]');const w=await popP;await wait(700);
ok(await w.locator('#pr rect').count()===72,'mini window shows the pixel dial');
const t1=await w.textContent('#pv');await wait(1300);const t2=await w.textContent('#pv');
ok(t1!==t2&&/^\d\d:\d\d$/.test(t2),`time counts down in the mini window (${t1} → ${t2})`);
ok(await w.textContent('#pa')==='Pause'&&await w.isVisible('#po'),'mini window has Pause and Stop');
await w.click('#pa');await wait(200);ok(await p.evaluate(()=>!S.timer.running),'Pause in the mini window pauses the timer');
ok((await w.textContent('#pl')).includes('paused')&&await w.textContent('#pa')==='Resume','mini window shows paused + Resume');
{const html=await w.evaluate(()=>document.documentElement.outerHTML);const sp=await p.context().newPage();await sp.setViewportSize({width:240,height:290});await sp.goto(H.URL+'manifest.json');await sp.setContent(html);await wait(400);await sp.screenshot({path:__dirname+'/pop-doc.png'});await sp.close()}
await w.click('#pa');await wait(200);ok(await p.evaluate(()=>S.timer.running),'Resume works');
await p.evaluate(()=>timerReset());await wait(600);ok(await w.textContent('#pa')==='Start'&&!(await w.isVisible('#po')),'after Discard it shows the idle time and Start');
await w.close();await wait(700);ok(await p.evaluate(()=>POP===null),'closing the mini window clears it');
// fallback: no Document PiP → video PiP
await p.evaluate(()=>{delete window.documentPictureInPicture;window.__vpip=0;HTMLVideoElement.prototype.requestPictureInPicture=async function(){window.__vpip++;return{}}});
await p.click('[data-act=t-start]');await p.click('[data-act=t-pop]');await wait(1300);
ok(await p.evaluate(()=>window.__vpip===1&&POP&&POP.kind==='vid'),'fallback opens the floating video player');
const px=await p.evaluate(()=>{const d=POP.x.getImageData(0,0,260,260).data;let lit=0,white=0;for(let i=0;i<d.length;i+=4){if(d[i]===0xa9&&d[i+1]===0x7d)lit++;if(d[i]>240&&d[i+1]>240&&d[i+2]>240)white++}return{lit,white}});
ok(px.white>200,'video frame shows the time '+JSON.stringify(px));
await p.evaluate(()=>POP.c.toBlob(b=>{const r=new FileReader();r.onload=()=>window.__png=r.result;r.readAsDataURL(b)}));await wait(300);
require('fs').writeFileSync(__dirname+'/pop-vid.png',Buffer.from((await p.evaluate(()=>window.__png)).split(',')[1],'base64'));
await p.evaluate(()=>{timerReset();popClear()});
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
