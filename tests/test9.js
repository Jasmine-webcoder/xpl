// Skill tree list = Home's Skills & habits: goal cards, chain + check-in, details sheet; quick-add details; delete goal + undo
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});const dialogs=[];p.on('dialog',d=>dialogs.push(d.message()));
await p.goto(H.URL);await wait(600);
await p.evaluate(()=>{const t=dkey(),d=n=>addDays(t,-n);
  S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:150*60,createdAt:d(40),penalizedThrough:d(1),attrs:[],asc:{}},{id:'r1',name:'Reading',emoji:'📚',color:'#a66bff',minutes:30*60,createdAt:d(40),penalizedThrough:d(1),attrs:[],asc:{}}];
  for(let i=1;i<=3;i++)addLog({type:'time',skillId:'g1',minutes:30,xp:60,gold:6,title:'Pomodoro'},d(i));
  S.trees=[{id:'t1',goal:'Become a guitarist',emoji:'🎸',color:'#a66bff',createdAt:d(20),doneAt:null,nodes:[
    {id:'a',name:'Basics',emoji:'🎼',skillId:'g1',hours:1,parentId:null,unlockedAt:d(20),startMin:0,doneAt:d(15)},
    {id:'b',name:'Barre chords',emoji:'✋',skillId:'g1',hours:200,parentId:'a',unlockedAt:d(15),startMin:60,doneAt:null},
    {id:'c',name:'Theory',emoji:'📖',skillId:'r1',hours:40,parentId:null,unlockedAt:d(20),startMin:0,doneAt:null}]},
   {id:'t2',goal:'Read 20 books',emoji:'📚',color:'#6fe3b4',createdAt:d(60),doneAt:d(2),nodes:[{id:'x',name:'First 10',emoji:'📘',skillId:'r1',hours:10,parentId:null,unlockedAt:d(60),startMin:0,doneAt:d(2)}]}];
  UI.view='tree';UI.treeId=null;save();render()});
await wait(300);

// ---- same layout as Home's Skills & habits
const card='.card.skill[data-id="t1"]';
const parts=await p.evaluate(c=>{const e=document.querySelector(c);return['.sk-emoji','.sk-main .sk-top b','.sk-main .bar i','.sk-main .sk-meta','.check','.hm-toggle'].map(s=>!!e.querySelector(s))},card);
ok(parts.every(Boolean),'goal card has Home\'s parts: icon tile, name, bar, details, round ✓, activity arrow (no chain strip)');
ok(await p.locator('.card.skill .rank').count()===0,'no status pill on goal cards');
ok((await p.textContent('.sec-h')).includes('Goals')&&await p.locator('.sec-h [data-act=info][data-v=goals]').count()===1&&await p.locator('[data-act=cmp-add][data-slot="g:add"]').count()===1,'header: Goals + ⓘ; one "Add goal" row');
ok((await p.textContent(card+' .sk-meta')).includes('1/3 skills')&&(await p.textContent(card+' .sk-meta')).includes('next: Barre chords'),'details line: progress + next skill');
ok((await p.textContent('.card.skill[data-id="t2"] .sk-meta')).includes('Achieved'),'achieved goal says so in its details line');
ok((await p.textContent(card+' .sk-meta')).includes('🔗 3'),'chain counts days with time on a linked habit');
ok(await p.getAttribute(card+' .check','class')==='check ','no check-in yet today');

// ---- ✓ check-in works like a habit
const x0=await p.evaluate(()=>S.xp);await p.click(card+' .check');await wait(300);
ok(await p.evaluate(()=>S.xp)-x0===15&&(await p.getAttribute(card+' .check','class')).includes('on'),'✓ check-in: +15 XP and the button fills');
ok((await p.textContent(card+' .sk-meta')).includes('🔗 4'),'check-in extends the goal\'s chain to 4 days');
await p.click(card+' .check');await wait(300);ok(await p.evaluate(()=>S.xp)===x0,'tap again to undo the check-in');
await p.click(card+' .check');await wait(1200);
await p.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));await p.screenshot({path:sp+'/goals-list.png',fullPage:true});

// ---- tapping the card opens the tree; Details opens the sheet
await p.click(card+' .sk-main');await wait(300);ok(await p.evaluate(()=>UI.treeId==='t1'),'tapping the card opens the tree');
const openSheet=async()=>{await p.evaluate(()=>{UI.view='tree';UI.treeId='t1';render()});await p.click('[data-act=tg-more]').then(()=>p.waitForTimeout(150)).then(()=>p.click('.pop .mi[data-v=details]'));await wait(400)};await openSheet();
ok(await p.locator('.sheet .stats').count()===1&&await p.locator('.sheet .cgrid .lk').count()===30,'details sheet: stats + 30-day chain grid');
ok((await p.$$eval('.sheet #gpick .chip',x=>x.map(e=>e.textContent.trim()))).join('|')==='✋ Barre chords|📖 Theory','"Work on" lists the unlocked skills');
await p.click('.sheet #gpick [data-n="c"]');await p.fill('.sheet input[name=min]','45');const r0=await p.evaluate(()=>getSkill('r1').minutes);
await p.click('.sheet button[value=log]');await wait(300);
ok(await p.evaluate(()=>getSkill('r1').minutes)-r0===45,'Log time goes to the chosen skill\'s habit (Reading)');
await openSheet();await p.click('.sheet button[value=focus]');await wait(300);
ok(await p.evaluate(()=>UI.view==='home'&&!!document.querySelector('#view .timer-card')&&T().skillId==='r1'),'Start focus timer uses the chosen skill');
await openSheet();
await p.screenshot({path:sp+'/goals-sheet.png'});
await p.click('.sheet button[value=tree]');await wait(300);ok(await p.evaluate(()=>UI.treeId==='t1')&&await p.locator('#tboard').count()===1,'🌳 Open tree shows the board');

// ---- the add box on the board (phone: docked at the bottom)
const M=':is(.pop.menu,.cmp-panel)';
await p.click('.tnode[data-node="goal"] .tn-add');await wait(150);
const box=await p.locator('.cmp.dock').boundingBox();ok(!!box&&box.height<=200,`a compact box docked at the bottom (${box&&Math.round(box.height)}px tall)`);
await p.fill('.cmp-name','Scales');await p.click('.cmp-chip[data-k=link]');await p.click(`${M} .mi[data-v="r1"]`);
ok((await p.textContent('.cmp-chip[data-k=link]')).includes('Reading')&&(await p.textContent('.cmp-chip[data-k=icon]')).includes('📚'),'linked habit chip switches habit (icon follows)');
await p.click('.cmp-chip[data-k=hours]');await p.click(`${M} [data-h="1"]`);await p.click(`${M} [data-h="1"]`);ok((await p.textContent('.cmp-chip[data-k=hours]')).includes('7h'),'hours stepper 5 → 7');
await p.click(`${M} [data-hv="10"]`);await p.click('.cmp-chip[data-k=icon]');await p.waitForSelector('.sheet.picker .ep-e');
ok(await p.evaluate(()=>+getComputedStyle(document.querySelector('.backdrop')).zIndex>+getComputedStyle(document.querySelector('.cmp')).zIndex),'the icon picker opens above the box');
await p.fill('.ep-search','drum');await wait(80);await p.click('.ep-e[data-e]');await wait(200);
ok(await p.locator('.cmp.dock').count()===1&&await p.locator('.sheet.picker').count()===0,'the box is still there after picking');
await p.click('.cmp [data-c=ok]');await wait(300);
const sc=await p.evaluate(()=>S.trees[0].nodes.find(n=>n.name==='Scales'));
ok(sc&&sc.skillId==='r1'&&sc.hours===10&&sc.emoji!=='📚'&&sc.parentId===null,'added with chosen habit, 10h and the picked icon');
ok(await p.locator('.tnode.fresh').count()===1,'the new skill pulses');
await p.fill('.cmp-name','Nope');await p.press('.cmp-name','Escape');await wait(100);
ok(await p.locator('.cmp').count()===0&&!(await p.evaluate(()=>S.trees[0].nodes.some(n=>n.name==='Nope'))),'Esc closes without adding');
await p.click('[data-act=tn-new]');await wait(100);await p.mouse.click(195,120);await wait(150);ok(await p.locator('.cmp').count()===0,'tapping the dim closes it');

// ---- delete goal: no popup, Undo restores
await p.click('.sec-h [data-act=tg-more]').then(()=>p.waitForTimeout(150)).then(()=>p.click('.pop .mi[data-v=edit]'));await wait(200);await p.click('.cmp-chip[data-k=more]');await wait(80);await p.click(`${M} .mi[data-v=del]`);await wait(300);
ok(!(await p.evaluate(()=>S.trees.some(t=>t.id==='t1')))&&(await p.textContent('#utoast')).includes('Deleted Become a guitarist'),'goal deleted without a popup');
await p.click('#utoast button');await wait(300);ok(await p.evaluate(()=>S.trees[0].id==='t1'&&S.trees[0].nodes.length===4),'Undo restores the goal and its skills');
ok(dialogs.length===0,'no browser dialogs anywhere');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
