// Flag font: not injected where flags already work; when forced it loads and draws colour flags.
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true,w:1180,h:820});await p.goto(H.URL);await wait(500);
const flagState=await p.evaluate(()=>({emoji:emojiOK('\u{1F60A}'),flag:emojiOK('\u{1F1E8}\u{1F1ED}'),injected:!!document.getElementById('flagfont')}));
const flagMsg=!flagState.emoji?'no emoji font, so the flag font is not injected':flagState.flag?'this browser draws colour flags, so the font is not injected':'this browser draws flags as letters, so the font is injected';
ok(flagState.injected===(flagState.emoji&&!flagState.flag),flagMsg);
await p.evaluate(()=>flagFont());
const r=await p.evaluate(async()=>{const f=await document.fonts.load('40px "Twemoji Country Flags"','\u{1F1E8}\u{1F1ED}');
  const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{willReadFrequently:true});x.textBaseline='top';x.font='100px "Twemoji Country Flags",monospace';x.scale(.01,.01);
  const px=s=>{x.clearRect(0,0,100,100);x.fillStyle=s;x.fillText('\u{1F1E8}\u{1F1ED}',0,0);return x.getImageData(0,0,1,1).data.join()};return{n:f.length,w:px('#fff'),k:px('#000')}});
ok(r.n>=1&&r.w===r.k&&!r.k.startsWith('0,0,0,'),`forced: the font loads (${r.n}) and draws a colour flag (${r.k})`);
// visual: the Flags tab with only the Twemoji font (as on Windows)
await p.evaluate(()=>{UI.view='shop';render();rewardForm()});await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e');
await p.click('.ep-tab[data-tab=flags]');await wait(100);
await p.addStyleTag({content:'.ep-e{font-family:"Twemoji Country Flags",monospace!important}'});await wait(400);
await p.screenshot({path:sp+'/flags-twemoji.png'});
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
