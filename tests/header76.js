// The phone's top bar with a timer running: nothing cut off, nothing on two lines, whatever is showing in it.
const {chromium}=require('playwright');const H=require('./harness');let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
await Promise.all([320,360,375,390,412,430,768].map(async w=>{
  const p=await H.device(b,H.makeDB(),{errs,signedIn:true,w,h:844,touch:true});await p.goto(H.URL);await p.waitForSelector('.hdr-menu');await p.evaluate(()=>document.fonts.ready);await wait(300);
  const r=await p.evaluate(()=>{const bad=[];let calm='';
    for(const back of [0,1])for(const [timer,ms] of [['no timer',0],['24:50',9e3],['1:23:45',5025e3]])for(const [gold,xp] of [[25,0],[12345,2e5]]){
      const t=T();t.mode=ms>1e6?'stopwatch':'pomo';t.phase='work';t.acc=0;t.duration=15e5;t.running=!!ms;t.startedAt=ms?Date.now()-ms:0;
      S.gold=gold;S.xp=xp;UI.hist=back?[{view:'pet'}]:[];UI.view='home';render();
      const h=document.querySelector('#hdr'),kids=[...h.children].filter(e=>e.offsetWidth),R=e=>e.getBoundingClientRect(),name=[back?'back':'',timer,gold].join(' ');
      const brand=R(h.querySelector('.brand')),whole=e=>{const q=R(e);return q.top<brand.bottom&&q.right<=brand.right+1},gone=e=>R(e).top>=brand.bottom;
      const logo=h.querySelector('.brand i'),bt=h.querySelector('.bt');
      if(kids.some(e=>R(e).right>innerWidth-11||R(e).left<11)||document.documentElement.scrollWidth>innerWidth)bad.push(name+': runs off the edge');
      if(h.offsetHeight!==58)bad.push(name+': bar is '+h.offsetHeight+' high');
      for(const [n,e] of [['logo',logo],['title',bt]])if(!whole(e)&&!gone(e))bad.push(name+': half a '+n);
      const pills=[...h.querySelectorAll('.pill')].filter(e=>e.offsetWidth);if(pills.some((e,i)=>i&&R(e).left<R(pills[i-1]).right))bad.push(name+': pills overlap');
      if(!h.querySelector('.gold').offsetWidth||ms&&!h.querySelector('#tpill').offsetWidth)bad.push(name+': gold or timer missing');
      if([...h.querySelectorAll('.icon-btn')].some(e=>e.offsetWidth&&(e.offsetWidth<44||e.offsetHeight<44)))bad.push(name+': small tap target');
      if(!back&&!ms&&gold===25)calm=whole(logo)&&(innerWidth<360||whole(bt))}
    return{bad,calm}});
  ok(!r.bad.length,w+': everything fits'+(r.bad.length?' | '+r.bad.join('; '):''));ok(r.calm,w+': the title is there when nothing crowds it');
  await p.evaluate(()=>{UI.hist=[];UI.view='pet';render()});await p.click('.hdr-menu');await wait(300);ok(await p.locator('.drawer').count()===1,w+': ☰ still opens the menu');
}));
const d=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1280,h:800});await d.goto(H.URL);await d.waitForSelector('.hdr-gear');
ok(await d.evaluate(()=>{const e=document.querySelector('.hdr-gear');return e.offsetWidth===36&&getComputedStyle(document.querySelector('.hdr-menu')).display==='none'&&document.querySelector('.bt').getBoundingClientRect().top<document.querySelector('.brand').getBoundingClientRect().bottom}),'computer: title and gear as before');
ok(!errs.length,'no errors '+errs.join('|'));console.log(fail?fail+' FAILED':'ALL PASS');await b.close();srv.close();process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
