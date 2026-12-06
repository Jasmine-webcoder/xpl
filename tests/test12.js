// Habits, goals and tree skills use the same Todoist-style box; flag font for devices without flag emoji
const {chromium}=require('playwright');const H=require('./harness');const fs=require('fs');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true,w:1180,h:820});const dialogs=[];p.on('dialog',d=>dialogs.push(d.message()));
await p.goto(H.URL);await wait(500);
await p.evaluate(()=>{const t=dkey();S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:120,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}];S.trees=[];UI.view='skills';save();render()});
const marks=()=>p.$$eval('.cmp-hl mark',x=>x.map(e=>e.textContent).join('|'));
const toastGone=()=>p.evaluate(()=>document.querySelectorAll('#utoast,.toast').forEach(e=>e.remove()));

// ---- habits
ok(await p.locator('.add-row[data-slot="h:add"]').count()===1,'Skills page has a "+ Add skill" row');
await p.click('[data-act=cmp-add][data-slot="h:add"]');await wait(120);
ok(await p.locator('.skills-pg .cmp.inline').count()===1&&await p.locator('.backdrop').count()===0,'"+ New" opens the box in the list (no sheet, no blur)');
ok((await p.$$eval('.cmp-chip',x=>x.map(e=>e.dataset.k))).join()==='icon,color,attrs','habit chips: Icon, Colour, Attributes');
await p.keyboard.type('Running');
await p.click('.cmp-chip[data-k=icon]');await p.waitForSelector('.ep-e');await p.fill('.ep-search','running');await wait(80);await p.click('.ep-e[data-e]');await wait(150);
const ic=await p.evaluate(()=>CX.emoji);
ok(!!ic&&ic!=='✨'&&(await p.textContent('.cmp-chip[data-k=icon]')).includes(ic)&&await p.locator('.cmp.inline').count()===1,'Icon chip opens the picker; the box keeps the pick ('+ic+')');
await p.click('.cmp-chip[data-k=color]');await wait(80);await p.click('.pop.menu .sw-grid button >> nth=5');await wait(60);
ok((await p.$eval('.cmp-chip[data-k=color] .sw',e=>e.style.background)).length>0&&await p.evaluate(()=>CX.color)==='#6fe3b4','Colour menu: 8 swatches, pick applies');
await p.click('.cmp-chip[data-k=attrs]');await wait(80);await p.click('.pop.menu .mi >> nth=0');await p.click('.pop.menu .mi >> nth=3');await wait(60);
ok(await p.locator('.pop.menu').count()===1&&(await p.textContent('.cmp-chip[data-k=attrs]')).includes('+1'),'Attributes menu stays open to tick several; chip shows "+1"');
await p.keyboard.press('Escape');await p.fill('.cmp-desc','Three times a week');
await p.click('.cmp [data-c=ok]');await wait(150);
const s=await p.evaluate(()=>{const s=S.skills.find(x=>x.name==='Running');return s&&{emoji:s.emoji,color:s.color,attrs:s.attrs.length,desc:s.desc}});
ok(!!s&&s.color==='#6fe3b4'&&s.attrs===2&&s.desc==='Three times a week'&&s.emoji===ic,'habit saved with icon, colour, 2 attributes and a description');
ok(await p.locator('.skills-pg .cmp.inline').count()===1&&await p.locator('.card.skill.glow').count()===1,'the box stays open; the new card glows');
await p.keyboard.press('Escape');await wait(60);
const rid=await p.evaluate(()=>S.skills.find(x=>x.name==='Running').id);
await p.click(`.card.skill[data-id="${rid}"] .sk-main`);await wait(150);
ok((await p.textContent('.sheet .desc-t'))==='Three times a week','the description shows in the skill sheet');
await p.click('.sheet button[value=edit]');await wait(150);
ok(await p.locator('.sheet').count()===0&&await p.locator(`.skills-pg .cmp-slot[data-slot="h:ed:${rid}"] .cmp`).count()===1&&await p.inputValue('.cmp-name')==='Running','sheet → Edit opens the box in place of the card');
ok(await p.locator('.cmp-chip[data-k=more]').count()===1&&(await p.textContent('.cmp [data-c=ok]'))==='Save','editing adds ⋯ and Save');
await p.fill('.cmp-name','Morning run');await p.keyboard.press('Enter');await wait(150);
ok(await p.evaluate(id=>getSkill(id).name,rid)==='Morning run'&&await p.locator('.cmp').count()===0,'Enter saves and closes');
await p.click(`.card.skill[data-id="${rid}"] .sk-main`);await p.click('.sheet button[value=edit]');await wait(120);await p.click('.cmp-chip[data-k=more]');await wait(60);await p.click('.pop.menu .mi[data-v=del]');await wait(150);
ok(!(await p.evaluate(id=>!!getSkill(id),rid))&&(await p.textContent('#utoast')).includes('Deleted Morning run'),'⋯ → Delete removes the habit straight away (no popup)');
await p.click('#utoast button');await wait(150);ok(await p.evaluate(id=>S.skills[1]&&S.skills[1].id===id,rid),'Undo brings it back in place');

// ---- goals
await toastGone();await p.evaluate(()=>{UI.view='tree';UI.treeId=null;render()});
ok(await p.locator('.add-row[data-slot="g:add"]').count()===1,'Skill tree has a "+ Add goal" row');
await p.click('[data-act=cmp-add][data-slot="g:add"]');await wait(100);
ok((await p.$$eval('.cmp-chip',x=>x.map(e=>e.dataset.k))).join()==='icon,color','goal chips: Icon, Colour');
await p.keyboard.type('Become a guitarist');await p.keyboard.press('Enter');await wait(150);
const tid=await p.evaluate(()=>S.trees[0]&&S.trees[0].id);
ok(!!tid&&await p.locator('.card.skill.goal').count()===1&&(await p.textContent('#utoast')).includes('Open tree')&&await p.locator('.cmp.inline').count()===1,'goal added (box stays open); toast offers "Open tree"');
await p.click('#utoast button');await wait(200);
ok(await p.evaluate(()=>UI.treeId)===tid&&await p.locator('.cmp').count()===0,'"Open tree" goes to its board');
await p.click('.sec-h [data-act=tg-more]').then(()=>p.waitForTimeout(150)).then(()=>p.click('.pop .mi[data-v=edit]'));await wait(150);
ok(await p.locator(`#view > .cmp-slot[data-slot="g:ed:${tid}"] .cmp.inline`).count()===1&&await p.inputValue('.cmp-name')==='Become a guitarist','board → Edit: the box takes the place of the goal header');
await p.fill('.cmp-desc','Play 10 songs by summer');await p.click('.cmp [data-c=ok]');await wait(150);
await p.click('.sec-h [data-act=tg-more]').then(()=>p.waitForTimeout(150)).then(()=>p.click('.pop .mi[data-v=details]'));await wait(120);ok((await p.textContent('.sheet .desc-t'))==='Play 10 songs by summer','the goal description shows in Details');await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));

// ---- tree skills
await p.click('.tnode[data-node="goal"] .tn-add');await wait(150);
ok(await p.locator('.cmp.float').count()===1,'tree +: a floating box');
ok((await p.$$eval('.cmp-chip',x=>x.map(e=>e.dataset.k))).join()==='link,hours,icon'&&(await p.textContent('.cmp-where')).includes('Become a guitarist'),'skill chips: linked habit, hours, icon; footer: the goal');
await p.keyboard.type('Barre chords 20h');await wait(60);
ok(await marks()==='20h'&&(await p.textContent('.cmp-chip[data-k=hours]')).includes('20h'),'"20h" is highlighted and sets the hours');
await p.keyboard.press('Enter');await wait(300);
ok(await p.evaluate(()=>{const n=S.trees[0].nodes[0];return!!n&&n.name==='Barre chords'&&n.hours===20&&!!n.unlockedAt}),'skill added: "Barre chords", 20 h, unlocked');
const fb=await p.locator('.cmp.float').boundingBox(),nb=await p.locator('.tnode:not(.tgoal)').boundingBox();
ok(fb.y+fb.height<nb.y,'the box sits above the board, so the new skill is visible');
ok((await p.textContent('.cmp-chip[data-k=hours]')).includes('20h')&&await p.inputValue('.cmp-name')==='','box stays open, empty, remembering 20 h');
await p.keyboard.type('Power chords #barre');await wait(100);
ok((await p.textContent('.pop.menu.ac')).includes('Barre chords'),'# lists skills to put it under');
await p.keyboard.press('Enter');await wait(60);await p.keyboard.press('Enter');await wait(250);
ok(await p.evaluate(()=>{const n=S.trees[0].nodes.find(x=>x.name==='Power chords');return!!n&&n.parentId===S.trees[0].nodes[0].id&&!n.unlockedAt}),'sub-skill added under Barre chords (locked until it is done)');
await p.keyboard.press('Escape');await wait(60);
const nid=await p.evaluate(()=>S.trees[0].nodes[0].id);
await p.click(`[data-act=tn-open][data-id="${nid}"]`);await wait(150);await p.click('.sheet button[value=edit]');await wait(150);
ok(await p.locator('.cmp.float').count()===1&&await p.inputValue('.cmp-name')==='Barre chords'&&!(await p.isDisabled('.cmp-where')),'skill sheet → Edit opens the box; where it sits can be changed');
await p.click('.cmp-chip[data-k=hours]');await wait(80);await p.click('.pop.menu [data-h="1"]');await wait(40);
ok((await p.inputValue('.pop.menu .mn-h'))==='21'&&(await p.textContent('.pop.menu .mn-pays')).includes('+1050 XP'),'hours stepper: 20 → 21, reward updates');
await p.click('.pop.menu [data-hv="10"]');await wait(60);await p.click('.cmp [data-c=ok]');await wait(200);
ok(await p.evaluate(id=>S.trees[0].nodes.find(n=>n.id===id).hours,nid)===10,'quick pick 10h saved');
ok(await p.locator(".backdrop.tn-sh").count()===1,"after saving, the skill menu is still open");await p.click('.sheet button[value=edit]');await wait(120);await p.click('.cmp-chip[data-k=more]');await wait(60);
ok((await p.textContent('.pop.menu')).includes('Delete skill and 1 sub-skill'),'⋯ shows Delete with the sub-skill count');
await p.click('.pop.menu .mi[data-v=del]');await wait(200);
ok(await p.evaluate(()=>S.trees[0].nodes.length)===0&&(await p.textContent('#utoast')).includes('Removed Barre chords'),'skill and sub-skill removed, Undo offered');
await p.click('#utoast button');await wait(200);ok(await p.evaluate(()=>S.trees[0].nodes.length)===2,'Undo restores both');
await p.evaluate(()=>{const tr=S.trees[0];tr.nodes.push({id:'o1',name:'Solo',emoji:'🎵',skillId:'gone',hours:1,parentId:null,unlockedAt:dkey(),startMin:0,doneAt:null});render()});
await p.click('[data-act=tn-open][data-id=o1]');await wait(120);await p.click('.sheet button[value=edit]');await wait(120);
await p.click('.cmp-chip[data-k=link]');await wait(60);await p.click('.pop.menu .mi[data-v="g1"]');await wait(60);await p.click('.cmp [data-c=ok]');await wait(150);
ok(await p.evaluate(()=>nodeState(S.trees[0].nodes.find(n=>n.id==='o1')))==='active','an orphaned skill relinks through the linked-habit chip');
ok(await p.locator('.backdrop.tn-sh').count()===1,'relinked: the menu is still open');await p.click('.backdrop.tn-sh',{position:{x:5,y:5}});await wait(250);await p.evaluate(()=>{S.skills=[];render()});await p.click('.tnode[data-node="goal"] .tn-add');await wait(120);
ok((await p.textContent('.pop')).includes('Add one there first')&&await p.locator('.cmp').count()===0,'with no skills, + explains what to do first');

// ---- phone: the + opens the right box per page
const ph=await H.device(b,H.makeDB(),{errs,signedIn:true,touch:true});ph.on('dialog',d=>dialogs.push(d.message()));await ph.goto(H.URL);await wait(500);
await ph.evaluate(()=>{const t=dkey();S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:0,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}];S.trees=[{id:'t9',goal:'Learn songs',emoji:'🎵',color:'#a66bff',createdAt:t,doneAt:null,nodes:[]}];UI.view='home';UI.treeId=null;render()});
const kind=async v=>{await ph.evaluate(([v,t])=>{UI.view=v;UI.treeId=t;render()},v);await ph.tap('#fab');await wait(200);const k=await ph.evaluate(()=>CX&&CX.host==='dock'&&CX.kind);await ph.tap('.cmp-scrim',{position:{x:195,y:100}});await wait(120);return k};
ok(await kind(['home',null])==='daily'&&await kind(['tree',null])==='goal'&&await kind(['tree','t9'])==='node'&&await kind(['tasks',null])==='quest','phone +: habit on Home, goal on Skill tree, skill on a board, quest on Quests');
ok(!(await ph.evaluate(()=>{UI.view='stats';render();return getComputedStyle($('#fab')).display!=='none'})),'no + on other pages');

// ---- flags
ok(await p.evaluate(()=>!!document.getElementById('flagfont')===(emojiOK('\u{1F60A}')&&!emojiOK('\u{1F1E8}\u{1F1ED}'))),'the flag font loads only where this browser draws flags as letters');
await p.evaluate(()=>flagFont());
const fl=await p.evaluate(async()=>{const f=await document.fonts.load('40px "Twemoji Country Flags"','\u{1F1E8}\u{1F1ED}');const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d',{willReadFrequently:true});x.textBaseline='top';x.font='100px "Twemoji Country Flags",monospace';x.scale(.01,.01);
  const px=s=>{x.clearRect(0,0,100,100);x.fillStyle=s;x.fillText('\u{1F1E8}\u{1F1ED}',0,0);return x.getImageData(0,0,1,1).data.join()};return{n:f.length,w:px('#fff'),k:px('#000')}});
ok(fl.n>=1&&fl.w===fl.k&&!fl.k.startsWith('0,0,0,'),'when needed, the flag font loads and draws flags in colour');
const css=fs.readFileSync(require('path').resolve(__dirname,'../styles.css'),'utf8'),sw=fs.readFileSync(require('path').resolve(__dirname,'../sw.js'),'utf8');
ok(/body\{font-family:"Twemoji Country Flags"/.test(css)&&!/font-family:"Apple Color Emoji"/.test(css)&&sw.includes("'fonts/TwemojiCountryFlags.woff2'"),'every emoji font stack starts with the flag font; it is cached for offline use');
ok(dialogs.length===0,'no browser dialogs');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
