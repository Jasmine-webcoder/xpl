// Tree topics, .md/.docx import, Time's up window, session editing
const {chromium}=require('playwright');const H=require('./harness');const fs=require('fs'),zlib=require('zlib');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function zip(files){const parts=[],cent=[];let off=0;for(const [name,str] of files){const data=Buffer.from(str),comp=zlib.deflateRawSync(data),crc=zlib.crc32(data),nm=Buffer.from(name);
  const lh=Buffer.alloc(30);lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(8,8);lh.writeUInt32LE(crc,14);lh.writeUInt32LE(comp.length,18);lh.writeUInt32LE(data.length,22);lh.writeUInt16LE(nm.length,26);
  const ch=Buffer.alloc(46);ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);ch.writeUInt16LE(8,10);ch.writeUInt32LE(crc,16);ch.writeUInt32LE(comp.length,20);ch.writeUInt32LE(data.length,24);ch.writeUInt16LE(nm.length,28);ch.writeUInt32LE(off,42);
  parts.push(lh,nm,comp);cent.push(ch,nm);off+=30+nm.length+comp.length}
  const cd=Buffer.concat(cent),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(files.length,8);e.writeUInt16LE(files.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(off,16);return Buffer.concat([...parts,cd,e])}
const W=(style,txt,ilvl)=>`<w:p><w:pPr>${style?`<w:pStyle w:val="${style}"/>`:''}${ilvl!=null?`<w:numPr><w:ilvl w:val="${ilvl}"/><w:numId w:val="1"/></w:numPr>`:''}</w:pPr><w:r><w:t>${txt}</w:t></w:r></w:p>`;
const docXml=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${[W('Title','Learn Spanish'),W('Heading1','Grammar'),W('ListParagraph','Present tense 8h',0),W('ListParagraph','Irregular verbs',1),W('Heading1','Speaking'),W('ListParagraph','Daily conversation 20 hours',0),W(null,'Some long note that is a paragraph and should not become a skill because there are bullets in this document.')].join('')}</w:body></w:document>`;
const sp=__dirname;fs.writeFileSync(sp+'/sample.docx',zip([['[Content_Types].xml','<Types/>'],['word/document.xml',docXml]]));
fs.writeFileSync(sp+'/broken.docx','not a zip at all');
fs.writeFileSync(sp+'/guitar.md',`# Guitar\n\nSome intro text.\n\n## Chords\n- Open chords 10h\n  - G, C and D\n  - **Barre** chords 1.5 hours\n- Strumming\n\n## Theory\n1. Scales\n2. [x] Reading [tabs](http://x)\n`);
(async()=>{const b=await chromium.launch(),srv=await H.serve(8777),db=H.makeDB(),errs=[];const URL='http://localhost:8777/';
const p=await H.device(b,db,{errs,signedIn:true,w:1280,h:860,scale:2});await p.goto(URL);await wait(600);
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:0,createdAt:addDays(t,-3),penalizedThrough:t,attrs:[],asc:{}},{id:'c1',name:'Coding',emoji:'💻',color:'#6bc8ff',minutes:120,createdAt:addDays(t,-3),penalizedThrough:t,attrs:[],asc:{}}];
  S.trees=[{id:'t1',goal:'Coder',emoji:'🎯',color:'#e46bff',createdAt:t,doneAt:null,nodes:[]}];save();UI.view='tree';UI.treeId='t1';render()});await wait(300);
// ---- topics
await p.click('[data-act=tp-new]');await wait(150);ok(await p.locator('.cmp-chip[data-k=shape]').count()===1,'+ Topic opens the box with a Shape chip');
await p.click('.cmp-chip[data-k=shape]');await p.click('.pop .mi[data-v=pill]');await p.fill('.cmp-name','Frontend');await p.press('.cmp-name','Enter');await wait(200);
const tp=await p.evaluate(()=>S.trees[0].nodes.find(n=>n.kind==='topic'));
ok(tp&&tp.name==='Frontend'&&tp.shape==='pill'&&tp.free&&!tp.doneAt,'topic saved (pill), not connected yet → locked');
await p.evaluate(id=>{const tr=S.trees[0];setParent(tr,tr.nodes.find(n=>n.id===id),'goal',true)},tp.id);await wait(200);
ok(await p.evaluate(id=>!!S.trees[0].nodes.find(n=>n.id===id).doneAt,tp.id),'connected to the goal: reached');
ok(await p.locator(`.tnode.topic[data-node="${tp.id}"] .tshape.sh-pill`).count()===1,'topic drawn as a pill shape');
await p.keyboard.press('Escape');
await p.click(`.tnode.topic[data-node="${tp.id}"] .tn-add`);await wait(150);await p.fill('.cmp-name','HTML 2h');await p.press('.cmp-name','Enter');await wait(200);await p.keyboard.press('Escape');
const s1=await p.evaluate(id=>S.trees[0].nodes.find(n=>n.parentId===id),tp.id);
ok(s1&&s1.unlockedAt&&s1.hours===2,'skill under a reached topic is unlocked');
ok((await p.textContent(`.tnode.topic[data-node="${tp.id}"]`)).includes('0/1 skills')&&(await p.textContent('.tg-head')).includes('0/1 skills'),'topic shows 0/1 skills; goal counts only skills');
// topic under a locked skill keeps skills locked until that skill completes
await p.evaluate(()=>{const tr=S.trees[0],a={id:'a',name:'Basics',emoji:'💻',skillId:'c1',hours:1,parentId:null,unlockedAt:dkey(),startMin:120,doneAt:null};
  const t2={id:'t2',kind:'topic',name:'Advanced',emoji:'',shape:'box',color:'#6fe3b4',skillId:null,hours:0,parentId:'a',unlockedAt:null,startMin:null,doneAt:null},x={id:'x',name:'Hooks',emoji:'💻',skillId:'c1',hours:1,parentId:'t2',unlockedAt:null,startMin:null,doneAt:null};
  tr.nodes.push(a,t2,x);save();render()});
ok(await p.evaluate(()=>S.trees[0].nodes.find(n=>n.id==='x').unlockedAt==null),'skill under a topic under a locked path stays locked');
await p.evaluate(()=>{logTime('c1',60,'t')});await wait(300);
ok(await p.evaluate(()=>{const n=S.trees[0].nodes;return !!n.find(x=>x.id==='a').doneAt&&!!n.find(x=>x.id==='t2').doneAt&&!!n.find(x=>x.id==='x').unlockedAt}),'finishing the skill passes through the topic and unlocks the skill under it');
// rename via ✎
await p.click(`.tnode.topic[data-node="${tp.id}"] .tn-ed`);await wait(150);await p.fill('.cmp-name','Front end');await p.click('.cmp-chip[data-k=shape]');await p.click('.pop .mi[data-v=diamond]');await p.click('.cmp [data-c=ok]');await wait(200);
ok(await p.evaluate(id=>{const n=S.trees[0].nodes.find(x=>x.id===id);return n.name==='Front end'&&n.shape==='diamond'},tp.id)&&await p.locator('.tshape.sh-diamond').count()===1,'✎ renames the topic and changes its shape');
ok(await p.locator('.tnode:not(.topic):not(.tgoal) .tn-ed').count()>=1,'skills have a ✎ too');
await p.click(`.tnode.topic[data-node="${tp.id}"] .tn-del`);await wait(200);ok(!(await p.evaluate(id=>S.trees[0].nodes.some(x=>x.id===id),tp.id)),'− deletes the topic and its skills');
await p.click('#utoast button');await wait(200);ok(await p.evaluate(id=>S.trees[0].nodes.some(x=>x.id===id),tp.id),'Undo restores it');
await p.screenshot({path:sp+'/tp-board.png'});
// ---- import .md into a new goal
await p.evaluate(()=>{UI.view='tree';UI.treeId=null;render()});await p.click('[data-act=tg-import]');await wait(150);
await p.setInputFiles('.sheet .imp-file',sp+'/guitar.md');await wait(300);
ok((await p.textContent('.imp-count')).includes('6 skills and 2 topics'),'md preview counts: '+(await p.textContent('.imp-count')));
ok(await p.inputValue('.sheet input[name=goal]')==='Guitar','goal name from the single top heading');
await p.screenshot({path:sp+'/tp-import.png'});
await p.selectOption('.sheet select[name=sk]','g1');await p.click('.sheet [value=ok]');await wait(400);
const g=await p.evaluate(()=>{const tr=S.trees.find(t=>t.goal==='Guitar');const by=n=>tr.nodes.find(x=>x.name===n);const par=n=>(tr.nodes.find(x=>x.id===by(n).parentId)||{}).name||null;
  return tr&&{topics:tr.nodes.filter(x=>x.kind==='topic').map(x=>x.name),open:by('Open chords').hours,barre:[by('Barre chords').hours,par('Barre chords')],gcd:par('G, C and D'),scales:par('Scales'),tabs:!!by('Reading tabs'),link:by('Strumming').skillId,openState:nodeState(by('Open chords')),subState:nodeState(by('G, C and D')),view:UI.treeId===tr.id}});
ok(g&&JSON.stringify(g.topics)==='["Chords","Theory"]','headings → topics');
ok(g.open===10&&g.barre[0]===1.5&&g.barre[1]==='Open chords'&&g.gcd==='Open chords'&&g.scales==='Theory'&&g.tabs,'bullets → skills, nesting and hours (10h, 1.5 hours), formatting stripped');
ok(g.link==='g1'&&g.openState==='active'&&g.subState==='locked'&&g.view,'linked to the chosen skill; top skills unlocked, sub-skills locked; tree opens');
await p.click('#utoast button');await wait(200);ok(!(await p.evaluate(()=>S.trees.some(t=>t.goal==='Guitar'))),'Undo removes the imported goal');
// ---- import .docx into the existing goal
await p.evaluate(()=>{UI.view='tree';UI.treeId='t1';render()});const n0=await p.evaluate(()=>S.trees[0].nodes.length);
await p.click('[data-act=tg-more]');await p.click('.pop .mi[data-v=import]');await wait(150);
await p.setInputFiles('.sheet .imp-file',sp+'/sample.docx');await wait(400);
ok((await p.textContent('.imp-count')).includes('3 skills and 2 topics'),'docx preview counts: '+(await p.textContent('.imp-count')));
ok(await p.inputValue('.sheet select[name=dest]')==='here','docx: adds to this goal by default');
await p.click('.sheet [value=ok]');await wait(400);
const d=await p.evaluate(n0=>{const tr=S.trees[0],nw=tr.nodes.slice(n0),by=n=>nw.find(x=>x.name===n);return{n:nw.length,topics:nw.filter(x=>x.kind==='topic').map(x=>x.name),pres:by('Present tense').hours,irr:(nw.find(x=>x.id===by('Irregular verbs').parentId)||{}).name,talk:by('Daily conversation').hours,par:(nw.find(x=>x.id===by('Present tense').parentId)||{}).name}},n0);
ok(d.n===5&&JSON.stringify(d.topics)==='["Grammar","Speaking"]'&&d.pres===8&&d.irr==='Present tense'&&d.talk===20&&d.par==='Grammar','docx: headings, list levels and hours mapped; long paragraph skipped '+JSON.stringify(d));
await p.click('[data-act=tg-import]').catch(()=>{});await p.evaluate(()=>importSheet(S.trees[0]));await wait(150);
await p.setInputFiles('.sheet >> nth=-1 >> .imp-file',sp+'/broken.docx');await wait(300);
ok((await p.textContent('.sheet >> nth=-1 >> .imp-err')).includes('Couldn’t read this .docx'),'broken docx: friendly error');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// ---- Time's up window
await p.evaluate(()=>{UI.view='home';render();const t=T();t.mode='countdown';UI.timerMode='countdown';t.cdMin=1;t.skillId='g1';timerReset();timerStart();t.startedAt=Date.now()-61000});await wait(900);
ok(await p.locator('.sheet.timeup').count()===1&&(await p.textContent('.sheet.timeup')).includes("TIME'S UP")&&(await p.textContent('.sheet.timeup')).includes('1 min of Guitar logged'),'countdown done: window with what was logged');
await p.screenshot({path:sp+'/tp-timeup.png'});
await p.click('.sheet.timeup [data-tu=again]');await wait(150);ok(await p.evaluate(()=>S.timer.running)&&await p.locator('.sheet.timeup').count()===0,'Again restarts the countdown');
await p.evaluate(()=>timerReset());
await p.evaluate(()=>{const t=T();t.mode='pomo';UI.timerMode='pomo';t.phase='work';S.settings.work=1;timerReset();timerStart();t.startedAt=Date.now()-61000});await wait(900);
ok((await p.textContent('.sheet.timeup')).includes('break started'),'focus done: says the break started');
await p.click('.sheet.timeup [data-tu=skip]');await wait(150);ok(await p.evaluate(()=>S.timer.phase==='work'&&!S.timer.running),'Skip break goes back to focus');
await p.evaluate(()=>{const t=T();t.phase='short';t.duration=60000;t.acc=0;t.running=true;t.startedAt=Date.now()-61000});await wait(900);
ok((await p.textContent('.sheet.timeup')).includes('BREAK OVER')&&await p.locator('.sheet.timeup [data-tu=start]').count()===1,'break over: offers Start focus');
await p.click('.sheet.timeup [data-tu=later]');await wait(100);
await p.evaluate(()=>{S.settings.work=25;const t=T();t.mode='countdown';UI.timerMode='countdown';t.cdMin=25;timerReset();timerStart()});await wait(300);await p.evaluate(()=>timerStop());await wait(300);
ok(await p.locator('.sheet.timeup').count()===0,'stopping the timer yourself shows no window');
// ---- session editing
const today=await p.evaluate(()=>dkey()),yday=await p.evaluate(()=>addDays(dkey(),-1));
await p.evaluate(()=>{logTime('g1',30,'Pomodoro')});await wait(200);
const before=await p.evaluate(()=>({g:getSkill('g1').minutes,c:getSkill('c1').minutes}));
await p.evaluate(()=>skillSheet(getSkill('g1')));await wait(200);
ok(await p.locator('.sheet .slog .e').count()>=2,'skill details show a History of sessions');
await p.locator('.sheet .slog .log-ed').first().click();await wait(200);
ok(await p.locator('.sheet.logsheet').count()===1,'✎ opens the session editor');
await p.selectOption('.sheet.logsheet select[name=sk]','c1');await p.fill('.sheet.logsheet input[name=d]',yday);await p.fill('.sheet.logsheet input[name=m]','45');await p.click('.sheet.logsheet [value=ok]');await wait(300);
const after=await p.evaluate(()=>({g:getSkill('g1').minutes,c:getSkill('c1').minutes}));
const moved=await p.evaluate(([t,y])=>{const e=(S.log[y]||[]).find(x=>x.type==='time'&&x.skillId==='c1'&&x.minutes===45);return!!e&&!(S.log[t]||[]).some(x=>x.id===e.id)},[today,yday]);
ok(after.g===before.g-30&&after.c===before.c+45&&moved,'edit: minutes, skill and day changed; hours moved between skills '+JSON.stringify([before,after]));
ok(!(await p.textContent('.sheet .slog')).includes('45 min'),'History refreshed (session moved to the other skill)');
await p.click('.sheet [data-x=addpast]');await wait(200);await p.fill('.sheet.logsheet input[name=d]',yday);await p.fill('.sheet.logsheet input[name=m]','20');await p.click('.sheet.logsheet [value=ok]');await wait(300);
ok(await p.evaluate(y=>(S.log[y]||[]).some(e=>e.type==='time'&&e.skillId==='g1'&&e.minutes===20&&e.title==='Added later'),yday),'add a past session from skill details');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
await p.evaluate(y=>{addLog({type:'penalty',skillId:'g1',xp:0,gold:-5,title:'Missed Guitar'},addDays(y,-1))},yday);
const g0=await p.evaluate(()=>S.gold);
await p.evaluate(y=>{UI.view='cal';render();dayLogSheet(addDays(y,-1))},yday);await wait(200);await p.click('.sheet [data-x=addsess]');await wait(200);
await p.click('.sheet.logsheet [value=ok]');await wait(300);
ok(await p.evaluate(g0=>S.gold>=g0+5,g0)&&!(await p.evaluate(y=>(S.log[addDays(y,-1)]||[]).some(e=>e.type==='penalty'),yday)),'adding time on a penalised day refunds the missed-day gold');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
// phone: tree header fits
const q=await H.device(b,db,{errs,signedIn:true,scale:2});await q.goto(URL);await wait(700);
await q.evaluate(()=>{UI.view='tree';UI.treeId=S.trees[0].id;render()});await wait(300);
ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone: tree page not wider than the screen');
await q.screenshot({path:sp+'/tp-phone.png'});
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
