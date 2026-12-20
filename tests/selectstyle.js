// v58: dropdowns are drawn by the app (readable in the Linux app's WebKitGTK), and native pickers follow the theme
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));const sp=__dirname;
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  for(const ph of [true,false]){const tag=ph?'phone':'desktop';
    const p=await H.device(b,H.makeDB(),ph?{errs,signedIn:true,w:390,h:844,touch:true,scale:2}:{errs,signedIn:true,w:1280,h:860});await p.goto(H.URL);await wait(800);
    await p.click(ph?'#tabs .set-b':'.hdr-gear');await wait(400);
    const r=await p.evaluate(()=>{const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);return(.2126*m[0]+.7152*m[1]+.0722*m[2])/255};
      const sel=[...document.querySelectorAll('.sheet select')],cs=sel.map(s=>getComputedStyle(s));
      return{n:sel.length,app:cs.every(c=>c.appearance==='none'),arrow:cs.every(c=>/gradient/.test(c.backgroundImage)),text:Math.min(...cs.map(c=>lum(c.color))),
        scheme:getComputedStyle(document.documentElement).colorScheme,fits:sel.every(s=>s.scrollWidth<=s.clientWidth+1||s.offsetWidth>=120)}});
    ok(r.n>=5,tag+': Settings has dropdowns ('+r.n+')');
    ok(r.app,tag+': every dropdown is drawn by the app (appearance: none)');
    ok(r.arrow,tag+': every dropdown has the themed arrow');
    ok(r.text>.6&&r.scheme==='dark',tag+': light text with a dark colour scheme on a dark theme');
    const pet=p.locator('.sheet select').last();await pet.scrollIntoViewIfNeeded();await wait(200);
    await p.screenshot({path:sp+'/select-'+tag+'.png'});
    if(!ph){await p.evaluate(()=>{const id=Object.keys(THEMES).find(k=>lumHex(THEMES[k].bg)>.4);S.settings.theme=id;applyTheme(true)});await wait(200);
      const l=await p.evaluate(()=>({scheme:getComputedStyle(document.documentElement).colorScheme,light:document.documentElement.classList.contains('theme-light')}));
      ok(l.light&&l.scheme==='light','light theme: native pickers switch to light');
      await p.screenshot({path:sp+'/select-light.png'})}
    await p.context().close()}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
