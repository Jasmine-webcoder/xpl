const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
for(const [w,h,n] of [[390,844,'m'],[360,780,'s'],[1440,900,'d']]){const p=await H.device(b,db,{errs,signedIn:true,w,h,scale:2});await p.goto(H.URL);await p.waitForTimeout(500);
 const r=await p.evaluate(()=>{const R=[...document.querySelectorAll('#tm-ring rect')].map(e=>[+e.getAttribute('x'),+e.getAttribute('y')]),k=new Set(R.map(a=>a.join()));
   const sym=R.every(([x,y])=>k.has([252-x,y].join())&&k.has([x,252-y].join())&&k.has([y,x].join()));
   const sizes=new Set([...document.querySelectorAll('#tm-ring rect')].map(e=>{const b=e.getBoundingClientRect();return Math.round(b.width*100)/100}));
   const t=T();t.running=true;t.startedAt=Date.now()-t.duration/2;t.acc=0;updateTimerUI();const on=[...document.querySelectorAll('#tm-ring rect.on')].map(e=>+e.getAttribute('x'));
   t.running=false;return{n:R.length,sym,sizes:[...sizes],half:on.every(x=>x>=126)&&on.length*2===R.length}});
 ok(r.sym,`${n}: ring symmetric (${r.n} blocks)`);ok(r.sizes.length===1,`${n}: blocks same size ${r.sizes}`);ok(r.half,`${n}: 50% lights the right half`);
 await p.evaluate(()=>{const t=T();t.running=false;t.acc=0;updateTimerUI()});const {x,y,width,height}=await p.evaluate(()=>{const r=document.querySelector('.ring').getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}});await p.screenshot({clip:{x,y,width,height},path:__dirname+`/ring-${n}.png`})}
console.log(errs);await b.close();srv.close()})();
