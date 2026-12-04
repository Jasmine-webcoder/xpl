const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});await p.goto(H.URL);await p.waitForTimeout(600);
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'a',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:30*60,createdAt:t,penalizedThrough:t,attrs:[],asc:{0:{title:'Play a song for friends'}}}];save();render()});
await p.waitForTimeout(300);
console.log(await p.evaluate(()=>{const col=document.querySelector('.home>div:last-child');const out=[];
  const walk=(el,d)=>{for(const c of el.children){const cs=getComputedStyle(c);const prev=c.style.width;c.style.width='min-content';const mc=c.getBoundingClientRect().width;c.style.width=prev;
      if(mc>300)out.push(' '.repeat(d)+c.tagName+'.'+String(c.className).slice(0,28)+' minContent='+Math.round(mc));if(d<5)walk(c,d+1)}};walk(col,0);return out.join('\n')}));
await b.close();srv.close()})();
