// v60: in the Linux app, sounds are rendered to WAV and played by the app's own player (the web view's live audio stalls)
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// a stand-in Linux app bridge: sound.play records each WAV (and can be made to fail)
const fake=`(()=>{window.__wavs=[];window.__stops=0;window.__fail=false;window.__live=0;
  const AC=window.AudioContext;window.AudioContext=function(...a){window.__live++;return new AC(...a)};   // count live audio use
  window.Native={platform:'linux',mobile:false,desktop:true,build:60,downloadPage:'x',
    notify:{allow:async()=>true,granted:async()=>true,set:async i=>i.length,onTap(){}},vibrate(){},saveFile:async()=>true,openUrl(){},
    update:{check:async()=>null,install:async()=>false},onBack(){},autostart:{get:async()=>false,set:async()=>{}},pop:null,
    sound:{play:async b=>{if(window.__fail)throw new Error('no sound output on this computer');__wavs.push(Array.from(b.slice(0,44)).concat([b.length,(()=>{let m=0;for(let i=44;i+1<b.length;i+=2){const v=Math.abs((b[i]|b[i+1]<<8)<<16>>16);if(v>m)m=v}return m})()]))},
           stop:async()=>{__stops++}}}})()`;
const wavs=p=>p.evaluate(()=>__wavs.map(w=>({riff:String.fromCharCode(...w.slice(0,4))+String.fromCharCode(...w.slice(8,12)),rate:w[24]|w[25]<<8|w[26]<<16,len:w[44],peak:w[45]})));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  const p=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1280,h:860});await p.addInitScript(fake);
  await p.goto(H.URL);await wait(900);
  ok(await p.evaluate(()=>appPlayer()),'Linux app: uses the app\'s own player');
  // ---- ▶ alarm test
  await p.click('.hdr-gear');await wait(400);await p.click('.sheet [data-play=aw]');await wait(900);
  let w=await wavs(p);
  ok(w.length===1&&w[0].riff==='RIFFWAVE'&&w[0].rate===22050,'▶ sends one WAV (22 kHz)');
  ok(w[0]&&w[0].len>44+22050*1.4*2&&w[0].len<44+22050*2*2&&w[0].peak>3000,'the WAV is the whole tune (about 1.6 s) and not silent (peak '+(w[0]&&w[0].peak)+')');
  ok(!(await p.textContent('#alarm-note')).includes('isn’t playing sound'),'no warning when it plays');
  for(let i=0;i<3;i++){await p.click('.sheet [data-play=aw]');await wait(500)}
  ok((await wavs(p)).length===4,'pressing ▶ again keeps playing (each press sends a sound)');
  ok(await p.evaluate(()=>__live===0),'the web view\'s live audio is never used');
  // ---- a ringing alarm repeats, and a tap stops it
  await p.evaluate(()=>{document.querySelectorAll('.backdrop').forEach(e=>e.remove());__wavs.length=0;playAlarm('klaxon')});await wait(4300);
  const n=(await wavs(p)).length;ok(n>=2,'the loud alarm repeats ('+n+' rounds in 4 s)');
  await p.mouse.click(5,5);await wait(2500);
  ok(await p.evaluate(()=>__stops>0)&&(await wavs(p)).length===n,'a tap stops it: player told to stop, no more rounds');
  // ---- pet sound and dice ticks
  await p.evaluate(()=>{__wavs.length=0;petSound('happy');tick()});await wait(600);
  w=await wavs(p);ok(w.length===2&&w.every(x=>x.riff==='RIFFWAVE'&&x.peak>500),'pet sound and dice tick play too');
  // ---- the player fails: say so, and fall back to the web view's audio
  await p.evaluate(()=>{__fail=true;document.querySelectorAll(".backdrop").forEach(e=>e.remove())});await p.click('.hdr-gear');await wait(400);await p.click('.sheet [data-play=aw]');await wait(1000);
  ok((await p.textContent('.sheet #alarm-note')).includes('isn’t playing sound'),'player fails: ▶ says this device isn\'t playing sound');
  ok(await p.evaluate(()=>__live>0),'...and falls back to the web view\'s audio');
  ok(errs.filter(e=>!/app sound failed/.test(e)).length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
