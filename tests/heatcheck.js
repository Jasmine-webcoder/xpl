const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
for(const [n,w,h] of [['p',390,844],['i',1180,820]]){const p=await H.device(b,db,{errs,signedIn:true,w,h});await p.goto(H.URL);await p.waitForTimeout(500);
await p.evaluate(()=>{const t=dkey(),d=n=>addDays(t,-n);
  S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:150*60,createdAt:d(120),penalizedThrough:d(1),attrs:[],asc:{}}];S.log={};
  for(let i=1;i<75;i++){if(i%3===0)continue;addLog({type:'time',skillId:'g1',minutes:[20,45,90,150][i%4],xp:1,gold:1,title:'Pomodoro'},d(i))}
  S.trees=[{id:'t1',goal:'Become a guitarist',emoji:'🎸',color:'#a66bff',createdAt:d(70),doneAt:null,nodes:[{id:'a',name:'Basics',emoji:'🎼',skillId:'g1',hours:500,parentId:null,unlockedAt:d(70),startMin:0,doneAt:null}]}];
  UI.view='tree';UI.treeId=null;UI.openHeat={};save();render()});
await p.waitForTimeout(200);
if(n==='p'){ok(await p.locator('.card.goal .chain').count()===0,'no chain strip on goal cards');
  await p.click('.hm-toggle');await p.waitForTimeout(150);ok(await p.evaluate(()=>UI.view==='tree'&&!UI.treeId)&&await p.locator('.hm i').count()>=84,'arrow expands heatmap without opening the tree');
  const lv=await p.$$eval('.hm-grid i',x=>x.map(e=>e.className));ok(['h1','h2','h3','h4'].every(c=>lv.includes(c))&&lv.includes('out'),'heatmap has all shades + blank days');
  ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no overflow at 390px');}
await p.screenshot({path:__dirname+`/heat-${n}.png`,fullPage:true});
if(n==='p'){await p.click('.hm-toggle');await p.waitForTimeout(100);ok(await p.locator('.hm').count()===0,'collapses');
  await p.click('.card.goal .sk-main');await p.waitForTimeout(200);ok(await p.evaluate(()=>UI.treeId==='t1')&&await p.locator('#tboard').count()===1,'card opens the tree');
  await p.click('[data-act=tg-more]').then(()=>p.waitForTimeout(150)).then(()=>p.click('.pop .mi[data-v=details]'));await p.waitForTimeout(300);ok(await p.locator('.sheet .cgrid').count()===1,'Details opens the sheet');
  await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
  // picker tabs
  await p.evaluate(()=>rewardForm());await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e');await p.waitForTimeout(300);
  const st=()=>p.evaluate(()=>{const w=document.querySelector('.ep-tabwrap');return{s:w.classList.contains('at-start'),e:w.classList.contains('at-end'),l:getComputedStyle(w.querySelector('.l')).display,r:getComputedStyle(w.querySelector('.r')).display}});
  let a=await st();ok(a.s&&!a.e&&a.r!=='none'&&a.l==='none','at start: › arrow shows, ‹ hidden');
  await p.screenshot({path:__dirname+'/tabs-start.png'});
  for(let i=0;i<4;i++){await p.click('.ep-arr.r').catch(()=>{});await p.waitForTimeout(450)}
  a=await st();ok(a.e&&a.l!=='none'&&a.r==='none','scrolled to end: ‹ shows, › hidden');
  const g=await p.evaluate(()=>{const t=document.querySelector('.ep-tabs'),f=t.querySelector('[data-tab=flags]').getBoundingClientRect(),r=t.getBoundingClientRect();return Math.round(r.right-f.right)});ok(g>=20,`Flags tab has a ${g}px gap after it`);
  await p.screenshot({path:__dirname+'/tabs-end.png'});
  await p.mouse.move(150,300);await p.evaluate(()=>{document.querySelector('.ep-tabs').scrollLeft=0});await p.waitForTimeout(300);
  const tb=await p.locator('.ep-tabs').boundingBox();await p.mouse.move(tb.x+50,tb.y+15);await p.mouse.wheel(0,300);await p.waitForTimeout(400);
  ok(await p.evaluate(()=>document.querySelector('.ep-tabs').scrollLeft>50),'mouse wheel scrolls the row');}}
console.log('errors',errs);await b.close();srv.close()})();
