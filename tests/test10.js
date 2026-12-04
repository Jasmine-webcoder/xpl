// Radar pop-out (attributes only), emoji search category tabs, centred layout
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});await p.goto(H.URL);await wait(600);
await p.evaluate(()=>{const t=dkey(),A=S.attributes;S.skills=[
  {id:'s1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:600,createdAt:t,penalizedThrough:t,attrs:[A[2].id],asc:{}},
  {id:'s2',name:'Running',emoji:'🏃',color:'#6fe3b4',minutes:300,createdAt:t,penalizedThrough:t,attrs:[A[0].id],asc:{}},
  {id:'s3',name:'Spanish',emoji:'🗣️',color:'#6bc8ff',minutes:120,createdAt:t,penalizedThrough:t,attrs:[A[1].id],asc:{}}];UI.view='radar';UI.radarMode='skills';save();render()});

// ---- radar
ok(await p.locator('[data-act=radar-pop]').count()===0,'Skills radar has no pop-out button');
await p.click('[data-act=radar-mode][data-v=attrs]');ok(await p.locator('[data-act=radar-pop]').count()===1,'Attributes radar has the pop-out button');
await p.click('[data-act=radar-pop]');await wait(200);
ok((await p.textContent('#rfloat .rf-head')).includes('Attributes')&&await p.locator('#rfloat [data-fact=mode]').count()===0,'floating radar shows attributes, no skills switch');
ok(await p.$eval('#rfloat polygon:last-of-type',e=>e.getAttribute('points').split(' ').length)===await p.evaluate(()=>S.attributes.length),'one point per attribute');
await p.evaluate(()=>{S.radarFloat={on:true,min:false,x:20,y:200,mode:'skills'};migrate();renderFloat()});
ok(await p.evaluate(()=>S.radarFloat.mode)==='attrs'&&(await p.textContent('#rfloat .rf-head')).includes('Attributes'),'an old "skills" pop-out migrates to attributes');
await p.evaluate(()=>{S.radarFloat.on=false;renderFloat()});

// ---- emoji search category tabs
await p.evaluate(()=>rewardForm());await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e');
await p.fill('.ep-search','heart');await wait(120);
const tabs=await p.$$eval('.ep-tab',x=>x.map(e=>({id:e.dataset.stab,n:Number((e.querySelector('small')||{}).textContent),on:e.classList.contains('on'),off:e.disabled})));
const all=tabs.find(t=>t.id==='all'),cats=tabs.filter(t=>t.id!=='all'&&t.id!=='popular');
ok(all&&all.on&&all.n===cats.reduce((a,t)=>a+t.n,0)&&all.n>10,`searching shows tabs: All (${all&&all.n}) + categories with counts`);
ok(tabs.some(t=>t.off)&&tabs.some(t=>t.n>0&&t.id!=='all'),'categories without matches are dimmed');
const labels=await p.$$eval('.ep-grid .ep-label',x=>x.map(e=>e.textContent));ok(labels.length>=2&&labels.filter(l=>l!=='Best matches').every(l=>/ · \d+$/.test(l)),'"All" groups results under category headings: '+labels.slice(0,3).join(' | '));
const pickTab=cats.filter(t=>t.n>0)[1];const pickName=await p.getAttribute(`.ep-tab[data-stab="${pickTab.id}"]`,'title');
await p.click(`.ep-tab[data-stab="${pickTab.id}"]`);await wait(80);
const sym=await p.$$eval('.ep-grid .ep-label',x=>x.map(e=>e.textContent));
ok(sym.length===1&&sym[0]===`${pickName} · ${pickTab.n}`&&await p.locator('.ep-grid [data-e]').count()===pickTab.n&&(await p.inputValue('.ep-search'))==='heart',`tapping "${pickName}" filters to its ${pickTab.n} matches and keeps the search`);
await p.screenshot({path:sp+'/emoji-tabs.png'});
const first=await p.$eval('.ep-grid [data-e]',e=>e.dataset.e);await p.press('.ep-search','Enter');await wait(120);
ok(await p.evaluate(()=>document.querySelector('.sheet [name=emoji]').value)===first,'Enter picks the first visible match ('+first+')');
await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e');await p.fill('.ep-search','heart');await wait(60);await p.fill('.ep-search','');await wait(60);
ok(await p.locator('.ep-tab[data-tab]').count()>=10&&await p.locator('.ep-tab[data-stab]').count()===0,'clearing the search brings back the normal tabs');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));

// ---- layout
for(const [w,h] of [[1180,820],[1440,900],[1920,1080]]){const q=await H.device(b,db,{errs,signedIn:true,w,h});await q.goto(H.URL);await wait(400);
  const m=await q.evaluate(()=>{const kids=[...document.querySelector('#view').children].filter(e=>e.getBoundingClientRect().width>0),L=Math.min(...kids.map(e=>e.getBoundingClientRect().left)),R=Math.max(...kids.map(e=>e.getBoundingClientRect().right)),side=document.querySelector('nav.tabs').getBoundingClientRect().right;
    const brand=document.querySelector('#hdr .brand').getBoundingClientRect();return{l:L-side,r:innerWidth-R,brand:Math.round(brand.left-L),sw:document.documentElement.scrollWidth}});
  ok(Math.abs(m.l-m.r)<=2&&m.l>=36&&m.sw<=w&&Math.abs(m.brand)<=2,`${w}×${h}: content centred (${Math.round(m.l)}px | ${Math.round(m.r)}px), header aligned`)}
const ph=await H.device(b,db,{errs,signedIn:true});await ph.goto(H.URL);await wait(400);
for(const v of ['home','tasks','timer','cal','stats','radar','decide','shop','tree']){await ph.evaluate(v=>{UI.view=v;render()},v);await wait(60)}
ok(await ph.evaluate(()=>{for(const v of ['home','tasks','timer','cal','stats','radar','decide','shop','tree']){UI.view=v;render();if(document.documentElement.scrollWidth>innerWidth)return false}return true}),'phone: no page is wider than the screen');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
