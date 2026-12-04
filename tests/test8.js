// Rank system + ascension quests
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});const dialogs=[];p.on('dialog',d=>dialogs.push(d.message()));
await p.goto(H.URL);await wait(600);

// ---- table
const tbl=await p.evaluate(()=>({n:RANKS.length,first:RANKS[0].name,gc1:RANKS[30].name,last:RANKS[33].name,top:RANK_T[33],
  inc:RANK_T.slice(1).map((h,i)=>h-RANK_T[i]),gates:RANKS.filter(r=>r.gate).map(r=>r.name),m:[RANKS[0].mult,RANKS[3].mult,RANKS[33].mult]}));
ok(tbl.n===34&&tbl.first==='Rookie 1'&&tbl.gc1==='Prodigy 1'&&tbl.last==='Legend','34 ranks from Rookie 1 to Legend');
ok(tbl.top===10000,'Legend at 10,000 hours');
ok(tbl.inc.every((x,i)=>i===0||x>tbl.inc[i-1]),'each rank takes longer than the one before ('+tbl.inc.slice(0,5).join(', ')+' … '+tbl.inc.slice(-2).join(', ')+'h)');
ok(tbl.gates.length===11&&tbl.gates[0]==='Rookie 3'&&tbl.gates[10]==='Prodigy 3','11 gates at the "3" ranks');
ok(tbl.m[0]===1&&tbl.m[1]===1.18&&tbl.m[2]===2.98,'XP multiplier +6% per rank (×1 → ×2.98)');

// ---- gating
const g=await p.evaluate(()=>{const s={minutes:0,asc:{}},at=(h,asc)=>{s.minutes=h*60;s.asc=asc||{};const x=rankInfo(s);return x.name+(x.gated?'*':'')};
  const all=Object.fromEntries([...Array(11)].map((_,i)=>[i,{doneAt:'d'}]));
  return[at(0),at(8),at(18),at(29),at(29,{0:{doneAt:'d'}}),at(400,{0:{doneAt:'d'}}),at(10000,all),at(9999,all)]});
ok(JSON.stringify(g)===JSON.stringify(['Rookie 1','Rookie 2','Rookie 3','Rookie 3*','Amateur 1','Amateur 3*','Legend','Prodigy 3']),'gating: '+g.join(' | '));

// ---- XP uses the rank multiplier
const xp=await p.evaluate(()=>{const t=dkey();S.skills=[{id:'w',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:29*60,createdAt:t,penalizedThrough:t,attrs:[],asc:{0:{title:'x',doneAt:t}}}];
  const x0=S.xp;logTime('w',10,'t');const a=S.xp-x0;const x1=S.xp;toggleHabit('w');return[a,S.xp-x1]});
ok(xp[0]===24&&xp[1]===18,`Amateur 1 earns ×1.18: 10 min = ${xp[0]} XP, check-in = ${xp[1]} XP`);

// ---- reaching a gate by logging time → toast → sheet → write goal → complete
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'g',name:'Piano',emoji:'🎹',color:'#6bc8ff',minutes:28*60,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}];UI.view='skills';save();render()});
await p.evaluate(()=>logTime('g',90,'Manual log'));await wait(1500);
ok(await p.locator('#utoast').count()===1&&(await p.textContent('#utoast')).includes('Ascension quest ready'),'gate reached → "Ascension quest ready" toast');
ok(await p.locator('.card.skill.ascend').count()===1&&(await p.textContent('.card.skill.ascend .sk-meta')).includes('Ascension quest'),'Skills card glows and shows the quest line');
await p.screenshot({path:sp+'/asc-home.png'});
await p.click('#utoast button');await wait(400);
ok(await p.locator('.sheet .quest.ready input[name=qtitle]').count()===1,'Open → sheet asks for the big goal');
await p.fill('.sheet [name=qtitle]','Play a full piece for my family');await p.press('.sheet [name=qtitle]','Enter');await wait(150);
ok(await p.evaluate(()=>getSkill('g').asc[0].title)==='Play a full piece for my family'&&await p.locator('.sheet [data-q=done]').count()===1,'goal saved → Complete quest button');
await p.screenshot({path:sp+'/asc-sheet.png'});
const before=await p.evaluate(()=>[S.xp,S.gold]);
await p.click('.sheet [data-q=done]');await wait(150);
ok(await p.locator('.pop').count()===1&&(await p.textContent('.pop')).includes('Did you finish'),'in-app confirm bubble (no browser popup)');
await p.screenshot({path:sp+'/asc-confirm.png'});
await p.click('.pop [data-p=ok]');await wait(700);
const aft=await p.evaluate(()=>{const s=getSkill('g');return{r:rankInfo(s).name,done:!!s.asc[0].doneAt,xp:S.xp,gold:S.gold,log:Object.values(S.log).flat().some(e=>e.type==='ascend'&&e.skillId==='g')}});
ok(aft.r==='Amateur 1'&&aft.done,'quest complete → rank up to Amateur 1');
ok(aft.xp-before[0]===174&&aft.gold-before[1]===15,`reward +${aft.xp-before[0]} XP +${aft.gold-before[1]} gold (29h gate)`);
ok(aft.log&&await p.locator('.celebrate').count()>=1,'logged + celebration shown');
ok(dialogs.length===0,'no browser dialogs during the whole flow');

// ---- plan ahead: edit a later quest from the list
await wait(5000);await p.evaluate(()=>{document.querySelectorAll('.backdrop').forEach(e=>e.remove());skillSheet(getSkill('g'))});await wait(300);
await p.evaluate(()=>{document.querySelector('.sheet .qlist').open=true});
await p.click('.sheet .qrow[data-t="1"]');await wait(100);await p.fill('.pop input','Run a 10k without stopping');await p.press('.pop input','Enter');await wait(150);
ok(await p.evaluate(()=>getSkill('g').asc[1].title)==='Run a 10k without stopping'&&(await p.textContent('.sheet .qrow[data-t="1"] .qt'))==='Run a 10k without stopping','plan a later quest from the list');
ok((await p.textContent('.sheet .qlist summary')).includes('1/11 done'),'list shows 1/11 done');
await p.screenshot({path:sp+'/asc-list.png',fullPage:true});
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));

// ---- calendar, timer text, migration, sync
await p.evaluate(()=>{UI.view='cal';render();dayLogSheet(dkey())});ok((await p.textContent('.entries')).includes('🏅'),'calendar day log shows the 🏅 ascension');await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
await p.evaluate(()=>{T().skillId='g';UI.view='timer';render()});await p.click('.t-chip[data-act=t-sk]');ok((await p.textContent('.pop')).includes('Amateur 1'),'timer habit menu shows the new rank name');await p.keyboard.press('Escape');
await p.evaluate(()=>save());await wait(1800);
ok(JSON.parse(db.users.u1.core.json).skills.some(s=>s.asc&&s.asc[0]&&s.asc[0].doneAt),'quests sync to the account');
ok(await p.evaluate(()=>{S.skills.push({id:'old',name:'Old',emoji:'✨',color:'#a66bff',minutes:0,createdAt:dkey(),penalizedThrough:dkey(),attrs:[]});migrate();const r=typeof getSkill('old').asc==='object'&&!!getSkill('g').asc[0].doneAt;S.skills=S.skills.filter(s=>s.id!=='old');return r}),'old skills get an empty quest list on migrate (others untouched)');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
