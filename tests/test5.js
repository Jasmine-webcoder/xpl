// Emoji icon picker tests: the icon field (reward / attribute forms) and the Icon chips in the add box
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});await p.goto(H.URL);await wait(600);
await p.evaluate(()=>{const t=dkey();S.skills.push({id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:0,createdAt:t,penalizedThrough:t,attrs:[]});save();render()});
const val=()=>p.evaluate(()=>[...document.querySelectorAll('.sheet')].shift().querySelector('[name=emoji]').value);
const tile=()=>p.textContent('.sheet .if-val');

// ---- icon field (reward form)
await p.evaluate(()=>rewardForm());
ok(await p.locator('.sheet input[name=emoji][type=hidden]').count()===1&&await p.locator('.sheet input[type=text][name=emoji]').count()===0,'reward form: no typed emoji box, hidden value + icon tile');
await p.click('.sheet .icon-field');await p.waitForSelector('.sheet.picker .ep-e');
const counts=await p.evaluate(()=>({total:new Set(emojiData.groups.flatMap(g=>g.items.map(i=>noVS(i[0])))).size,tabs:document.querySelectorAll('.ep-tab').length,shown:document.querySelectorAll('.ep-e').length,active:document.querySelector('.ep-tab.on').title}));
ok(counts.total>1000,`picker has ${counts.total} icons`);ok(counts.tabs===10&&counts.active==='Popular for habits',`10 tabs, opens on Popular (${counts.tabs}, ${counts.active})`);
await p.screenshot({path:sp+'/picker-popular.png'});
await p.click('.ep-tab[data-tab=nature]');ok((await p.textContent('.ep-label')).includes('Animals')&&await p.locator('.ep-e').count()>100,'category tab switches grid');
await p.fill('.ep-search','guitar');await wait(100);
ok((await p.$$eval('.ep-e',x=>x.map(e=>e.dataset.e))).includes('🎸'),'search "guitar" finds 🎸');
await p.fill('.ep-search','gym');await wait(100);ok((await p.$$eval('.ep-e',x=>x.map(e=>e.dataset.e))).some(e=>e.startsWith('🏋')),'search "gym" finds weightlifting');
await p.fill('.ep-search','red heart');await wait(100);ok((await p.$$eval('.ep-e',x=>x.map(e=>e.dataset.e))).includes('❤️'),'two-word search "red heart" works');
await p.fill('.ep-search','zzzqqq');await wait(100);ok((await p.textContent('.ep-grid')).includes('No icons match'),'no-match message');
await p.fill('.ep-search','guitar');await wait(100);await p.screenshot({path:sp+'/picker-search.png'});
await p.click('.ep-e[data-e="🎸"]');await wait(150);
ok(await p.locator('.sheet.picker').count()===0&&await p.locator('.sheet').count()===1,'picking closes only the picker');
ok(await val()==='🎸'&&await tile()==='🎸','form updated with 🎸');
await p.fill('.sheet input[name=name]','Banjo night');await p.click('.sheet button[value=ok]');await wait(150);
ok(await p.evaluate(()=>S.rewards.find(r=>r.name==='Banjo night').emoji)==='🎸','saved reward has the picked icon');

// ---- recent + enter-to-pick + close without picking
await p.evaluate(()=>rewardForm());await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e');
ok(await p.evaluate(()=>document.querySelector('.ep-tab.on').dataset.tab)==='recent'&&(await p.$$eval('.ep-e',x=>x.map(e=>e.dataset.e)))[0]==='🎸','reopens on Recently used with 🎸');
await p.fill('.ep-search','rocket');await p.press('.ep-search','Enter');await wait(150);ok(await val()==='🚀','Enter picks the first match');
await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e');await p.click('.sheet.picker [data-close]');await wait(100);
ok(await p.locator('.sheet').count()===1&&await val()==='🚀','closing the picker keeps the form value');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));

// ---- attribute form: picker + colour tint; reward form keeps its cost
const viaPicker=async(open,term,emoji,save)=>{await p.evaluate(open);await p.click('.sheet .icon-field');await p.waitForSelector('.ep-e');await p.fill('.ep-search',term);await wait(80);await p.click(`.ep-e[data-e="${emoji}"]`);await wait(80);await p.evaluate(save)};
await p.evaluate(()=>attrForm(S.attributes[0]));await p.click('.sheet .swatches button[data-c="#6fe3b4"]');
ok((await p.getAttribute('.sheet .icon-field','style')||'').includes('#6fe3b42e'),'colour swatch tints the icon tile');
await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
await viaPicker(()=>attrForm(S.attributes[0]),'brain','🧠',()=>document.querySelector('.sheet button[value=ok]').click());
ok(await p.evaluate(()=>S.attributes[0].emoji)==='🧠','attribute form uses picker');
await viaPicker(()=>rewardForm(S.rewards[0]),'pizza','🍕',()=>document.querySelector('.sheet button[value=ok]').click());
ok(await p.evaluate(()=>S.rewards[0].emoji)==='🍕'&&await p.evaluate(()=>S.rewards[0].cost)===40,'reward form uses picker (cost kept)');

// ---- add box: Icon chips (goal, and a tree skill whose icon follows its linked habit)
await p.evaluate(()=>{UI.view='tree';UI.treeId=null;render()});await p.click('[data-act=cmp-add][data-slot="g:add"]');await wait(100);
await p.click('.cmp-chip[data-k=icon]');await p.waitForSelector('.ep-e');await p.fill('.ep-search','trophy');await wait(80);await p.click('.ep-e[data-e="🏆"]');await wait(120);
await p.fill('.cmp-name','Win a race');await p.press('.cmp-name','Enter');await wait(150);
ok(await p.evaluate(()=>S.trees.find(t=>t.goal==='Win a race').emoji)==='🏆','goal Icon chip uses the picker');
await p.press('.cmp-name','Escape');
await p.evaluate(()=>{const tr=S.trees.find(t=>t.goal==='Win a race');UI.treeId=tr.id;render();openComposer('node',{tree:tr})});await wait(120);
await p.click('.cmp-chip[data-k=link]');await wait(60);await p.click(':is(.pop.menu,.cmp-panel) .mi[data-v="g1"]');await wait(60);
ok((await p.textContent('.cmp-chip[data-k=icon]')).includes('🎸')&&await p.evaluate(()=>CX.emoji)==='','tree skill: icon follows the linked habit (🎸)');
const rid=await p.evaluate(()=>S.skills[0].id);await p.click('.cmp-chip[data-k=link]');await wait(60);await p.click(`:is(.pop.menu,.cmp-panel) .mi[data-v="${rid}"]`);await wait(60);
ok((await p.textContent('.cmp-chip[data-k=icon]')).includes(await p.evaluate(()=>S.skills[0].emoji)),'changing the linked habit changes the auto icon');
await p.click('.cmp-chip[data-k=icon]');await p.waitForSelector('.ep-e');await p.fill('.ep-search','fire');await wait(80);await p.click('.ep-e[data-e="🔥"]');await wait(100);
ok((await p.textContent('.cmp-chip[data-k=icon]')).includes('🔥')&&await p.locator('.cmp-chip[data-k=icon] .cx').count()===1,'a custom icon shows × to go back');
await p.screenshot({path:sp+'/picker-nodeform.png'});
await p.click('.cmp-chip[data-k=icon] .cx');await wait(60);
ok(await p.evaluate(()=>CX.emoji)===''&&(await p.textContent('.cmp-chip[data-k=icon]')).includes(await p.evaluate(()=>S.skills[0].emoji)),'× goes back to the linked habit icon');
await p.fill('.cmp-name','Sprint');await p.press('.cmp-name','Enter');await wait(150);
ok(await p.evaluate(()=>{const t=S.trees.find(t=>t.goal==='Win a race');return t.nodes[0].emoji===S.skills[0].emoji}),'tree skill saved with the linked habit icon');

// ---- iPad picker look
const q=await H.device(b,db,{errs,w:1180,h:820,signedIn:true});await q.goto(H.URL);await wait(500);
await q.evaluate(()=>rewardForm());await q.click('.sheet .icon-field');await q.waitForSelector('.ep-e');await q.click('.ep-tab[data-tab=food]');await q.screenshot({path:sp+'/picker-ipad.png'});
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
