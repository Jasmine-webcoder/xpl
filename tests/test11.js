// Quests: Todoist-style add/edit box — typed shortcuts, date menu, repeats, # parent, subtasks, move, edit, delete+undo,
// drafts, re-render, Q key, due labels, phone dock
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true,w:1180,h:820});const dialogs=[];p.on('dialog',d=>dialogs.push(d.message()));
await p.goto(H.URL);await wait(500);
await p.evaluate(()=>{S.tasks=[{id:'a',title:'Build portfolio',diff:'medium',done:false,open:true,children:[{id:'a1',title:'Pick projects',diff:'easy',done:false,open:true,children:[]}]},
  {id:'z',title:'Plan Sunday lunch',diff:'easy',done:false,open:true,children:[]}];UI.view='tasks';save();render()});
const focused=()=>p.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('cmp-name'));
const marks=()=>p.$$eval('.cmp-hl mark',x=>x.map(e=>e.textContent).join('|'));
const last=()=>p.evaluate(()=>S.tasks[S.tasks.length-1]);

// ---- the old form is gone; "+ Add quest" opens the inline box
ok(await p.locator('[data-form=task-add]').count()===0&&await p.locator('.add-row[data-slot="q:add"]').count()===1,'top add form replaced by a "+ Add quest" row');
await p.click('.add-row[data-slot="q:add"]');await wait(120);
ok(await p.locator('.tasks-card .cmp.inline').count()===1&&await focused(),'the box opens inline in the list with the name focused');
ok(await p.isDisabled('.cmp [data-c=ok]'),'Add quest stays disabled until you type');

// ---- typed shortcuts
await p.keyboard.type('Read ch 3 tomorrow !hard');await wait(80);
ok(await marks()==='tomorrow|!hard','"tomorrow" and "!hard" are highlighted');
ok((await p.textContent('.cmp-chip[data-k=date]')).includes('Tomorrow')&&(await p.textContent('.cmp-chip[data-k=diff]')).includes('Hard'),'chips show Tomorrow and Hard');
await p.keyboard.press('Enter');await wait(150);
const q1=await p.evaluate(()=>{const n=S.tasks[S.tasks.length-1];return{t:n.title,d:n.diff,due:n.due===addDays(dkey(),1)}});
ok(q1.t==='Read ch 3'&&q1.d==='hard'&&q1.due,'saved as "Read ch 3", Hard, due tomorrow');
ok(await p.inputValue('.cmp-name')===''&&await focused()&&await p.locator('.cmp.inline').count()===1,'the box stays open, empty and focused for the next quest');
ok((await p.textContent('.tasks-card')).includes('📅 Tomorrow')&&await p.locator('.trow.glow').count()===1,'the new row shows its date and glows');
await p.keyboard.type('Call Sun Li p1');await wait(60);
ok((await p.textContent('.cmp-chip[data-k=diff]')).includes('Tiring')&&await p.locator('.cmp-chip[data-k=date] .cx').count()===1,'p1 = Tiring; "Sun" reads as a date');
await p.click('.cmp-chip[data-k=date] .cx');await wait(60);
ok(await marks()==='p1'&&await p.locator('.cmp-chip[data-k=date] .cx').count()===0,'× on the date chip keeps "Sun" as a plain word');
await p.keyboard.press('Enter');await wait(120);
ok(await p.evaluate(()=>{const n=S.tasks[S.tasks.length-1];return n.title==='Call Sun Li'&&!n.due&&n.diff==='epic'}),'saved "Call Sun Li", Epic, no date');

// ---- date menu: quick picks, calendar, repeat, typed date
await p.keyboard.type('Gym');await p.click('.cmp-chip[data-k=date]');await wait(150);
ok(await p.locator('.pop.menu .mcal-g button').count()>=28&&await p.locator('.pop.menu .mi[data-v=today]').count()===1,'date menu: quick picks and a mini calendar');
const mb=await p.locator('.pop.menu').boundingBox(),cb=await p.locator('.cmp-chip[data-k=date]').boundingBox();
console.log('MB',JSON.stringify(mb),JSON.stringify(cb));
'';ok(mb.x>=cb.x+cb.width-1||mb.x+mb.width<=cb.x+1||mb.y+mb.height<=cb.y+1||mb.y>=cb.y+cb.height-1,'the menu never covers its chip');
await p.click('.pop.menu .mi[data-v=nextwk]');await wait(80);
ok(await p.evaluate(()=>cmpVals(CX).due===nextWday(dkey(),1,false)),'"Next week" = next Monday');
await p.click('.cmp-chip[data-k=date]');await wait(120);
const target=await p.evaluate(()=>addDays(dkey(),10));
if(!await p.locator(`.pop.menu [data-day="${target}"]`).count()){await p.click('.pop.menu [data-cal="1"]');await wait(60)}
await p.click(`.pop.menu [data-day="${target}"]`);await wait(80);
ok(await p.evaluate(t=>cmpVals(CX).due===t,target),'a calendar day sets that date');
await p.click('.cmp-chip[data-k=date]');await wait(120);await p.click('.pop.menu [data-rep=toggle]');await wait(60);await p.click('.pop.menu .mi[data-v="rep:w"]');await wait(80);
const rv=await p.evaluate(()=>repLabel(cmpVals(CX).rep));
ok(/^Every (Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/.test(rv)&&(await p.textContent('.cmp-chip[data-k=date]')).includes('🔁'),'Repeat → "every week on that day": '+rv);
await p.click('.cmp-chip[data-k=date]');await wait(120);await p.fill('.pop.menu .mn-q','in 3 days');await wait(60);
ok((await p.textContent('.pop.menu .mn-hint')).startsWith('→'),'typing a date in the menu previews it');
await p.press('.pop.menu .mn-q','Enter');await wait(80);
ok(await p.evaluate(()=>{const v=cmpVals(CX);return v.due===addDays(dkey(),3)&&!v.rep}),'Enter applies "in 3 days" (and drops the repeat)');
await p.keyboard.type(' every day');await wait(40);await p.click('.cmp-chip[data-k=date]');await wait(120);await p.click('.pop.menu .mi[data-v=tmr]');await wait(80);
ok(await p.inputValue('.cmp-name')==='Gym '&&await p.evaluate(()=>{const v=cmpVals(CX);return v.due===addDays(dkey(),1)&&v.rep&&v.rep.u==='d'}),'a menu pick replaces the typed "every day": the words go, the repeat stays from tomorrow');
await p.click('.cmp [data-c=ok]');await wait(120);

// ---- repeating quests
await p.keyboard.type('Water plants every mon');await p.keyboard.press('Enter');await wait(120);
const wp=await p.evaluate(()=>{const n=S.tasks.find(t=>t.title==='Water plants');return{id:n.id,due:n.due,ok:n.due===nextWday(dkey(),1,true)&&JSON.stringify(n.rep.wd)==='[1]'}});
ok(wp.ok,'"every mon": repeats weekly on Monday, due the coming Monday');
await p.keyboard.type('Stretch every day');await p.keyboard.press('Enter');await wait(120);await p.keyboard.press('Escape');await wait(80);
const stId=await p.evaluate(()=>{const n=S.tasks.find(t=>t.title==='Stretch');return n&&n.due===dkey()&&n.rep.u==='d'?n.id:null});
ok(!!stId,'"every day": due today');
ok((await p.textContent(`.trow:has([data-id="${stId}"]) .tdue`)).includes('🔁'),'repeating rows show 🔁');
const x0=await p.evaluate(()=>S.xp);
await p.click(`[data-act=t-done][data-id="${stId}"]`);await wait(150);
ok(await p.evaluate(id=>{const n=findNode(id).node;return!n.done&&n.due===addDays(dkey(),1)},stId)&&await p.evaluate(()=>S.xp)>x0,'completing it pays XP and moves it to tomorrow');
ok((await p.textContent('#utoast')).includes('next: Tomorrow'),'the toast says when it comes back');
await p.click('#utoast button');await wait(150);
ok(await p.evaluate(id=>findNode(id).node.due===dkey(),stId)&&await p.evaluate(()=>S.xp)===x0,'Undo restores the date and takes the XP back');
await p.evaluate(id=>{const n=findNode(id).node;n.children=[{id:'w1',title:'Balcony',diff:'easy',done:true,doneDay:dkey(),open:true,children:[]}];save();render()},wp.id);
await p.click(`[data-act=t-done][data-id="${wp.id}"]`);await wait(150);
ok(await p.evaluate(([id,due])=>{const n=findNode(id).node;return n.due===addDays(due,7)&&!n.children[0].done},[wp.id,wp.due]),'"every mon" moves on a week and its subtasks reset');

// ---- "#" puts it under a quest
await p.click('.add-row[data-slot="q:add"]');await wait(100);await p.keyboard.type('Update CV #port');await wait(120);
ok(await p.locator('.pop.menu.ac .mi').count()>=1&&(await p.textContent('.pop.menu.ac')).includes('Build portfolio'),'typing # lists quests to put it under');
await p.keyboard.press('Enter');await wait(80);
ok(await p.inputValue('.cmp-name')==='Update CV '&&(await p.textContent('.cmp-where')).includes('Build portfolio')&&await focused(),'Enter picks it: "#port" goes and the footer says ↳ Build portfolio');
await p.keyboard.press('Enter');await wait(120);
ok(await p.evaluate(()=>findNode('a').node.children.some(k=>k.title==='Update CV')),'saved under Build portfolio');
await p.keyboard.press('Escape');await wait(80);

// ---- subtask via ＋
await p.click('[data-act=t-sub][data-id="a1"]');await wait(120);
ok(await p.locator('.cmp-li .cmp.inline').count()===1&&(await p.textContent('.cmp-where')).includes('Pick projects'),'＋ opens the box indented under that quest');
await p.keyboard.type('Shortlist 3');await p.keyboard.press('Enter');await wait(120);
ok(await p.evaluate(()=>findNode('a1').node.children.some(k=>k.title==='Shortlist 3'))&&await p.locator('.cmp-li .cmp.inline').count()===1,'subtask added; the box stays for the next one');
await p.keyboard.press('Escape');await wait(80);

// ---- edit in place, move, description; delete with Undo
await p.click('.ttitle[data-id="z"]');await wait(120);
ok(await p.locator('.tasks-card .cmp.inline').count()===1&&await p.inputValue('.cmp-name')==='Plan Sunday lunch'&&(await p.textContent('.cmp [data-c=ok]'))==='Save','tapping a quest opens it in the box, with Save');
ok(await p.locator('.cmp-hl mark').count()===0,'words already in the name ("Sunday") are not shortcuts');
await p.fill('.cmp-desc','Ask everyone first');await p.click('.cmp-where');await wait(100);await p.click('.pop.menu .mi[data-v="a"]');await wait(80);
await p.click('.cmp [data-c=ok]');await wait(150);
ok(await p.evaluate(()=>{const f=findNode('z');return f.parent&&f.parent.id==='a'&&f.node.desc==='Ask everyone first'&&!f.node.due&&f.node.title==='Plan Sunday lunch'}),'Save moves it under Build portfolio with its description (still no date)');
ok(await p.locator('.cmp').count()===0&&(await p.textContent('.tasks-card')).includes('Ask everyone first'),'the box closes after Save; the row shows the description');
await p.click('.ttitle[data-id="a"]');await wait(120);await p.click('.cmp-chip[data-k=more]');await wait(80);
ok((await p.textContent('.pop.menu')).includes('Delete quest and'),'⋯ offers Delete, with the subtask count');
await p.click('.pop.menu .mi[data-v=del]');await wait(150);
ok(!(await p.evaluate(()=>!!findNode('a')))&&(await p.textContent('#utoast')).includes('Deleted Build portfolio'),'deleted straight away, no popup');
await p.click('#utoast button');await wait(150);
ok(await p.evaluate(()=>S.tasks[0].id==='a'&&countNodes(S.tasks[0].children)>=4),'Undo restores it in place with its subtasks');

// ---- drafts, re-render, closing
await p.click('.add-row[data-slot="q:add"]');await wait(80);await p.keyboard.type('Half typed');await p.keyboard.press('Escape');await wait(80);
ok(await p.locator('.cmp').count()===0,'Esc closes the box');
await p.click('.add-row[data-slot="q:add"]');await wait(80);
ok(await p.inputValue('.cmp-name')==='Half typed','reopening brings the draft back');
await p.keyboard.type(' more');await p.evaluate(()=>render());await wait(50);
ok(await p.inputValue('.cmp-name')==='Half typed more'&&await focused(),'a re-render (timer, sync) keeps the text and the focus');
await p.click('.cmp [data-c=cancel]');await wait(80);await p.click('.add-row[data-slot="q:add"]');await wait(80);
ok(await p.inputValue('.cmp-name')==='','Cancel discards the draft');
const cl=await p.evaluate(()=>S.tasks.find(t=>t.title==='Call Sun Li').id);
await p.click(`[data-act=t-done][data-id="${cl}"]`);await wait(250);
ok(await p.evaluate(id=>findNode(id).node.done,cl)&&await p.locator('.cmp').count()===0&&await p.locator('.add-row[data-slot="q:add"]').count()===1,'tapping elsewhere closes an empty box, and the tap still works (quest ticked)');

// ---- due-date labels
await p.evaluate(()=>{const t=dkey(),q=(id,d)=>({id,title:id,diff:'easy',done:false,open:true,children:[],due:addDays(t,d)});S.tasks=[q('d1',0),q('d2',1),q('d3',3),q('d4',-2),q('d5',20)];render()});
const cls=await p.$$eval('.tdue',x=>x.map(e=>e.className.replace('tdue ','')));
ok(cls.join()==='due-today,due-tmr,due-week,due-late,due-later','due labels coloured like Todoist: '+cls.join());

// ---- Q key
await p.evaluate(()=>{UI.view='stats';render()});await p.keyboard.press('q');await wait(150);
ok(await p.evaluate(()=>UI.view)==='tasks'&&await p.locator('.cmp.inline').count()===1,'Q opens the quest box (switching to Quests)');
await p.keyboard.press('Escape');await p.evaluate(()=>{UI.view='home';render()});await p.keyboard.press('q');await wait(120);
ok(await p.evaluate(()=>CX&&CX.kind==='daily'),'Q on Home opens the daily habit box');await p.keyboard.press('Escape');

// ---- screenshot for the user: computer, inline box with the date menu
await p.evaluate(()=>{const t=dkey();S.tasks=[{id:'s1',title:'Build portfolio',diff:'medium',done:false,open:true,desc:'3 projects, case studies',children:[{id:'s2',title:'Pick projects',diff:'easy',done:true,open:true,children:[]},{id:'s3',title:'Write case studies',diff:'hard',done:false,open:true,children:[],due:addDays(t,2)}]},
  {id:'s4',title:'Water plants',diff:'easy',done:false,open:true,children:[],due:t,rep:{u:'w',n:1,wd:[0,3]}},{id:'s5',title:'Tax forms',diff:'epic',done:false,open:true,children:[],due:addDays(t,-1)}];UI.view='tasks';render()});
await p.click('.add-row[data-slot="q:add"]');await p.keyboard.type('Read chapter 3 tomorrow !hard');await p.click('.cmp-chip[data-k=date]');await wait(250);
await p.screenshot({path:sp+'/cmp-desktop.png'});await p.keyboard.press('Escape');await p.keyboard.press('Escape');

// ---- phone: floating + and the docked box
const ph=await H.device(b,H.makeDB(),{errs,signedIn:true,touch:true});ph.on('dialog',d=>dialogs.push(d.message()));await ph.goto(H.URL);await wait(500);
await ph.evaluate(()=>{UI.view='tasks';render()});
ok(await ph.isVisible('#fab'),'phone: floating + on Quests');
await ph.tap('#fab');await wait(250);
ok(await ph.locator('.cmp.dock').count()===1&&await ph.$eval('.cmp-scrim',e=>getComputedStyle(e).backdropFilter)==='none'&&!(await ph.isVisible('#fab')),'+ opens the docked box over a light dim (no blur); the + hides');
const bx=await ph.locator('.cmp.dock').boundingBox();ok(Math.abs(bx.y+bx.height-844)<=1&&Math.round(bx.width)===390,'docked to the bottom, full width');
ok(await ph.isDisabled('.cmp-send'),'send button disabled until there is text');
await ph.keyboard.type('Laundry tomorrow');await ph.tap('.cmp-chip[data-k=diff]');await wait(150);
ok(await ph.locator('.cmp-panel:not([hidden]) .mi').count()===4&&await ph.locator('.pop').count()===0,'chip menus open as a panel inside the box');
await ph.tap('.cmp-panel .mi[data-v=easy]');await wait(100);
await ph.screenshot({path:sp+'/cmp-phone.png'});
await ph.tap('.cmp-send');await wait(150);
ok(await ph.evaluate(()=>{const n=S.tasks.find(t=>t.title==='Laundry');return!!n&&n.diff==='easy'&&n.due===addDays(dkey(),1)}),'send adds it (Easy, tomorrow)');
await ph.tap('.cmp-scrim',{position:{x:195,y:120}});await wait(150);
ok(await ph.locator('.cmp').count()===0&&await ph.isVisible('#fab'),'tapping the dim closes the box; the + is back');
ok(await ph.evaluate(()=>{for(const v of ['home','tasks','tree','cal','stats']){UI.view=v;render();if(document.documentElement.scrollWidth>innerWidth)return false}return true}),'phone: no page is wider than the screen');
ok(dialogs.length===0,'no browser dialogs');
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
