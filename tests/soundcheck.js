// v59: the ▶ alarm test says so when the device can't play sound, instead of staying silent
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),srv=await H.serve(),errs=[];
  for(const broken of [false,true]){const tag=broken?'no audio':'normal';
    const p=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1280,h:860});
    if(broken)await p.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=function(){throw new Error('no audio backend')}});
    await p.goto(H.URL);await wait(800);await p.click('.hdr-gear');await wait(400);
    await p.click('.sheet [data-play=aw]');await wait(1000);
    const r=await p.evaluate(()=>({note:document.querySelector('#alarm-note').textContent,state:actx&&actx.state}));
    if(!broken)ok(r.state==='running'&&!r.note.includes('isn’t playing sound'),tag+': ▶ plays (audio running, no warning)');
    else ok(r.note.includes('isn’t playing sound'),tag+': ▶ shows "isn’t playing sound" instead of silence');
    await p.context().close()}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
