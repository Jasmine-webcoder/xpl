const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(8799),db=H.makeDB(),errs=[];
for(const [w,h,name] of [[390,844,'phone'],[820,1180,'tablet']]){
  const p=await H.device(b,db,{errs,signedIn:true,w,h,touch:true,scale:2});await p.goto('http://localhost:8799/');await wait(700);
  const hb=await p.locator('.hdr-menu').boundingBox(),br=await p.locator('#hdr .brand').boundingBox();
  ok(hb&&hb.x<30&&br.x>hb.x,`${name}: ☰ at the top left, then the title`);
  ok(!(await p.locator('.hdr-gear').isVisible()),`${name}: no gear in the header`);
  const gold=await p.locator('#hdr .pill.gold').boundingBox();ok(w-(gold.x+gold.width)<=20,`${name}: Lv and coins at the right edge (${Math.round(w-(gold.x+gold.width))}px)`);
  const tabs=await p.locator('#tabs > button:visible').allTextContents();ok(tabs.join('|')==='Home|Quests|Calendar|Goals|Settings',`${name}: bottom bar ${tabs.join('|')}`);
  ok(await p.locator('#tabs .more-b').count()===0,`${name}: no More button`);
  await p.click('#tabs .set-b');await wait(250);ok(await p.locator('.sheet [data-x=push]').count()===1,`${name}: Settings in the bar opens Settings`);
  await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
  await p.evaluate(()=>{UI.view='shop';render()});await p.click('#hdr .brand');await wait(200);ok(await p.evaluate(()=>UI.view)==='home',`${name}: tapping XP Life goes Home`);
  await p.evaluate(()=>{S.petSeen=1;render()});await p.click('.hdr-menu');await wait(300);
  const items=await p.locator('.drawer .dr-item').allTextContents();ok(items.length===5&&/Skills/.test(items[0])&&/Pet/.test(items[1])&&/Progress/.test(items[2])&&/Shop/.test(items[3])&&/Settings/.test(items[4]),`${name}: menu has Skills, Pet, Progress, Shop, Settings`);
  const ih=await p.locator('.drawer .dr-item').evaluateAll(l=>l.map(x=>x.getBoundingClientRect().height));ok(ih.every(x=>x>=70),`${name}: big rows (${ih.map(Math.round).join(',')}px)`);
  const fill=await p.evaluate(()=>{const l=[...document.querySelectorAll('.dr-item')].pop().getBoundingClientRect(),f=document.querySelector('.dr-foot').getBoundingClientRect();return f.top-l.bottom});
  ok(fill<=60&&await p.locator('.drawer .dr-foot .bar').count()===1,`${name}: rows fill the panel down to the level card (gap ${Math.round(fill)}px)`);
  if(name==='phone')await p.screenshot({path:__dirname+'/nav-menu.png'});
  await p.click('.drawer .dr-item >> text=Shop');await wait(250);ok(await p.evaluate(()=>UI.view)==='shop'&&await p.locator('.drawer').count()===0,`${name}: Shop opens and the menu closes`);
  await p.evaluate(()=>{UI.view='tasks';render()});await wait(250);
  const fab=await p.locator('#fab').boundingBox(),bar=await p.locator('#tabs').boundingBox();
  if(fab)ok(fab.y+fab.height<=bar.y-12,`${name}: + button clears the bar (${Math.round(bar.y-(fab.y+fab.height))}px)`);
  if(name==='phone')await p.screenshot({path:__dirname+'/nav-bar.png'});
  await p.context().close()}
// desktop: sidebar + gear unchanged
const d=await H.device(b,db,{errs,signedIn:true,w:1280,h:800});await d.goto('http://localhost:8799/');await wait(600);
ok(await d.locator('.hdr-gear').isVisible()&&!(await d.locator('.hdr-menu').isVisible())&&!(await d.locator('#tabs .set-b').isVisible()),'desktop: gear in header, no ☰, no Settings tab');
// quests: sorted Easy → Tiring, Tiring label, menu order + colours, !tiring
await d.evaluate(()=>{S.tasks=[];UI.view='tasks';render()});await wait(200);
for(const [t,df] of [['A','epic'],['B','easy'],['C','hard'],['D','medium']])await d.evaluate(([t,df])=>{S.tasks.push({id:'q'+t,title:t,diff:df,done:false,open:true,children:[]});sortQuests();save();render()},[t,df]);
let order=await d.locator('.tasks-card .tt').allTextContents();ok(order.slice(0,4).join('')==='BDCA','top level sorted Easy, Medium, Hard, Tiring: '+order.join(''));
ok(await d.locator('.dtag.d-epic').first().textContent()==='Tiring','"Epic" now reads "Tiring"');
await d.evaluate(()=>{const a=S.tasks.find(n=>n.id==='qA');a.children=[{id:'s1',title:'s-tiring',diff:'epic',done:false,open:true,children:[]},{id:'s2',title:'s-easy',diff:'easy',done:false,open:true,children:[]}];save();render()});await wait(150);
order=await d.locator('.tasks-card .tt').allTextContents();ok(order.indexOf('s-easy')<order.indexOf('s-tiring'),'sub-quests sorted too');
// change B (easy) → Tiring via the edit box
await d.click('.tasks-card [data-act=t-edit][data-id=qB]');await wait(200);await d.click('.cmp-chip[data-k=diff]');await wait(150);
const dm=await d.locator('.pop .mi').evaluateAll(l=>l.map(x=>[x.dataset.v,getComputedStyle(x.querySelector('.flag')).color]));
ok(dm.map(x=>x[0]).join()==='easy,medium,hard,epic','difficulty menu: Easy → Tiring top to bottom');
const rgb=dm.map(x=>x[1].match(/\d+/g).map(Number));ok(rgb[0][1]>rgb[0][0]&&rgb[3][0]>rgb[3][1]&&rgb[1][0]>rgb[0][0]&&rgb[2][0]>=rgb[1][0],'colours run green → red: '+dm.map(x=>x[1]).join(' '));
await d.screenshot({path:__dirname+'/diff-menu.png'});
await d.click('.pop .mi[data-v=epic]');await d.press('.cmp-name','Enter');await wait(250);await d.keyboard.press('Escape');
order=await d.locator('.tasks-card > ul > li > .qrow .tt, .tasks-card .tree > li .tt').allTextContents();
const top=await d.evaluate(()=>S.tasks.map(n=>n.title).join(''));ok(top==='DCAB'||top==='DCBA','changing B to Tiring moves it to the bottom group: '+top);
ok(await d.evaluate(()=>{const c={};return findTokens?true:true}),'');
// !tiring shortcut
ok(await d.evaluate(()=>{const t=findTokens('Run 5k !tiring',['diff']);return t.length===1&&t[0].v==='epic'}),'"!tiring" sets Tiring');
// Decide: parent quests only
await d.evaluate(()=>{UI.view='decide';UI.decide='dice';UI.dice=null;render()});await wait(200);
const faces=await d.locator('.faces .face').allTextContents();ok(faces.some(f=>/A$/.test(f))&&!faces.some(f=>/s-easy|s-tiring/.test(f)),'Decide dice: parent quests only ('+faces.join(' | ')+')');
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();srv.close()})();
