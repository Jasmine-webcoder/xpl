const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),srv=await H.serve(8769),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});await p.goto('http://localhost:8769/');await p.waitForTimeout(600);
const E=['💻','♟️','🎯','🎨','🎸','🏃','📚','🇯🇵'];
const check=()=>p.evaluate(E=>Promise.all(E.map(async e=>{SPRITES.delete(e);const im=new Image();im.src=sprite(e);await im.decode();const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(im,0,0);
  const d=x.getImageData(0,0,16,16).data;let x0=16,y0=16,x1=-1,y1=-1;for(let i=0;i<256;i++)if(d[i*4+3]>0){const a=i%16,b=(i/16)|0;x0=Math.min(x0,a);x1=Math.max(x1,a);y0=Math.min(y0,b);y1=Math.max(y1,b)}
  return{e,l:x0,r:15-x1,t:y0,b:15-y1}})),E);
await p.waitForTimeout(300);
let r=await check();for(const s of r)ok(Math.abs(s.l-s.r)<=1&&Math.abs(s.t-s.b)<=1&&Math.min(s.l,s.r,s.t,s.b)>=0,`${s.e} centred (l${s.l} r${s.r} t${s.t} b${s.b})`);
// simulate a font that draws glyphs off-centre (like iOS)
await p.evaluate(()=>{const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,x,y){return f.call(this,t,x-9,y-7)}});
r=await check();for(const s of r)ok(Math.abs(s.l-s.r)<=1&&Math.abs(s.t-s.b)<=1,`${s.e} still centred when the font is offset (l${s.l} r${s.r} t${s.t} b${s.b})`);
console.log(errs);await b.close();srv.close()})();
