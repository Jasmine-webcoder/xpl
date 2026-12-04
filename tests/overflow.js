const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});await p.goto(H.URL);await p.waitForTimeout(600);
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'a',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:30*60,createdAt:t,penalizedThrough:t,attrs:[],asc:{0:{title:'Play a song for friends'}}}];save();render()});
await p.waitForTimeout(300);
console.log(await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,wide:[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+0.5).slice(0,6).map(e=>e.tagName+'.'+String(e.className).slice(0,30)+' w'+Math.round(e.getBoundingClientRect().width))})));
await b.close();srv.close()})();
