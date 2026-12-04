const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(8770),db=H.makeDB(),errs=[];const URL='http://localhost:8770/';
for(const [w,h,n] of [[390,844,'m'],[320,640,'s'],[1440,900,'d']]){const p=await H.device(b,db,{errs,signedIn:true,w,h,scale:2});await p.goto(URL);await wait(500);
  for(const m of [25,60,600]){await p.evaluate(m=>{const t=T();t.mode='countdown';UI.timerMode='countdown';t.cdMin=m;timerReset()},m);await wait(150);
    const r=await p.evaluate(()=>{const b=$('#tm-time').getBoundingClientRect(),g=$('.ring').getBoundingClientRect();return{w:b.width,rw:g.width,dc:Math.abs((b.left+b.width/2)-(g.left+g.width/2)),txt:$('#tm-time').textContent}});
    ok(r.w<=r.rw*0.72&&r.dc<=1.5,`${n}: ${r.txt} fits inside the dial (${Math.round(r.w)} of ${Math.round(r.rw)}px)`)}
  if(n!=='d'){await p.evaluate(()=>{UI.view='tasks';render()});await wait(150);
    const f=await p.evaluate(()=>{const b=$('#fab').getBoundingClientRect(),g=$('#fab .pxg').getBoundingClientRect();return{dx:(g.left+g.width/2)-(b.left+b.width/2),dy:(g.top+g.height/2)-(b.top+(b.height-4)/2),bw:b.width,bh:b.height,gap:$('#tabs').getBoundingClientRect().top-b.bottom}});
    ok(Math.abs(f.dx)<=1&&Math.abs(f.dy)<=1&&f.bw===56&&f.bh===56,`${n}: + centred on the button face (dx ${f.dx}, dy ${f.dy})`);ok(f.gap>=12&&f.gap<=28,`${n}: + sits clear above the tab bar (${f.gap}px)`);
    if(n==='m')await p.locator('#fab').screenshot({path:__dirname+'/fab.png'})}
  await p.evaluate(()=>{UI.view='home';const t=T();t.cdMin=60;timerReset();render()});if(n==='m')await p.locator('.ring').screenshot({path:__dirname+'/ring-long.png'});
  await p.close()}
console.log(errs);await b.close();srv.close()})();
