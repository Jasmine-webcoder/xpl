const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});await p.goto(H.URL);await p.waitForTimeout(600);
const r=await p.evaluate(()=>{const s={minutes:0,asc:{}},o=[];const at=(h,asc)=>{s.minutes=h*60;s.asc=asc||{};const x=rankInfo(s);return`${h}h→${x.name}${x.gated?' (gated)':''} ${Math.round(x.pct*100)}%`};
  o.push(at(0),at(7.9),at(8),at(18),at(28),at(29),at(29,{0:{title:'Gig',doneAt:'2026-11-29'}}),at(400,{0:{doneAt:'x'}}),at(400,{0:{doneAt:'x'},1:{doneAt:'x'}}),at(10000,Object.fromEntries([...Array(11)].map((_,i)=>[i,{doneAt:'x'}]))),at(12000,Object.fromEntries([...Array(11)].map((_,i)=>[i,{doneAt:'x'}]))));return o});
console.log(r.join('\n'));
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'a',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:30*60,createdAt:t,penalizedThrough:t,attrs:[],asc:{0:{title:'Play a song for friends'}}},
  {id:'b',name:'Reading',emoji:'📚',color:'#a66bff',minutes:45*60,createdAt:t,penalizedThrough:t,attrs:[],asc:{0:{title:'x',doneAt:t}}},{id:'c',name:'Running',emoji:'🏃',color:'#6fe3b4',minutes:5*60,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}];save();render()});
await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/rank-home.png',fullPage:true});
await p.evaluate(()=>skillSheet(getSkill('a')));await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('.qlist').open=true);await p.screenshot({path:__dirname+'/rank-sheet.png',fullPage:true});
console.log('errors',errs);await b.close();srv.close()})();
