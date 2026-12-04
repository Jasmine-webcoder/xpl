const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
for(const [w,h] of [[1180,820],[1440,900],[1920,1080]]){const p=await H.device(b,db,{errs,signedIn:true,w,h});await p.goto(H.URL);await p.waitForTimeout(500);
  for(const v of ['home','stats','tree']){await p.evaluate(v=>{UI.view=v;UI.treeId=null;render()},v);await p.waitForTimeout(150);
    const m=await p.evaluate(()=>{const kids=[...document.querySelector('#view').children].filter(e=>e.getBoundingClientRect().width>0);const L=Math.min(...kids.map(e=>e.getBoundingClientRect().left)),R=Math.max(...kids.map(e=>e.getBoundingClientRect().right));
      const side=document.querySelector('nav.tabs').getBoundingClientRect().right,hb=[...document.querySelector('#hdr').children].map(e=>e.getBoundingClientRect());
      return{left:Math.round(L-side),right:Math.round(innerWidth-R),col:Math.round(R-L),hdrL:Math.round(Math.min(...hb.map(r=>r.left))-side),hdrR:Math.round(innerWidth-Math.max(...hb.map(r=>r.right))),sw:document.documentElement.scrollWidth}});
    console.log(`${w}x${h} ${v.padEnd(5)} gap left ${m.left} right ${m.right} column ${m.col} | header ${m.hdrL}/${m.hdrR} | overflow ${m.sw>w}`)}
  if(w===1440)await p.evaluate(()=>{UI.view='home';render()}),await p.screenshot({path:__dirname+'/layout-1440.png'});
  if(w===1180)await p.evaluate(()=>{UI.view='home';render()}),await p.screenshot({path:__dirname+'/layout-1180.png'})}
console.log('errors',errs);await b.close();srv.close()})();
