// v43: no scold, petting, hunger + feelings on the pet, Personal rewards, Skills page, tree edit keeps its menu
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const [w,h,n] of [[390,844,'phone'],[1280,800,'desk']]){const db=H.makeDB(),errs=[];const p=await H.device(b,db,{signedIn:true,errs,w,h});await p.goto(H.URL);await wait(1200);
  await p.evaluate(()=>{S.settings.pet={bed:0,wake:0};S.skills[0].minutes=60;S.petSeen=1;S.pet=newPet('kit','Pip');S.pet.hatched=Date.now()-5*864e5;S.pet.xp=400;save();UI.view='pet';render()});await wait(300);
  // 1. no scold, a Pet button, tap to pet
  const acts=await p.$$eval('.pet-acts [data-act]',a=>a.map(x=>x.dataset.act));
  ok(!acts.includes('pet-scold')&&acts.includes('pet-pat')&&acts.length===8,n+': no Scold, a Pet button ('+acts.join(' ')+')');
  ok(!(await p.evaluate(()=>/Discipline/.test(petStatusHTML(S.pet)))),n+': no Discipline on Status');
  await p.evaluate(()=>{S.pet.joy=2;S.pet.patAt=0;render()});
  await p.click('.pr-stage .pet-fig');await wait(200);
  ok(await p.evaluate(()=>S.pet.joy===3),n+': tapping the pet gives +1 joy');
  ok(await p.$('.pr-stage .pet-hearts'),n+': hearts float up');
  await p.click('.pr-stage .pet-fig');await wait(200);
  ok(await p.evaluate(()=>S.pet.joy===3)&&await p.$('.pr-stage .pet-hearts'),n+': a second pat within 30 min: hearts but no more joy');
  await p.click('[data-act=pet-pat]');await wait(150);ok(await p.evaluate(()=>S.pet.joy===3),n+': the Pet button does the same');
  await p.evaluate(()=>{S.settings.pet={bed:0,wake:1439};S.pet.patAt=0;S.pet.mood=null;render()});await wait(100);
  const asleep=await p.evaluate(()=>petAsleep(Date.now()));
  if(asleep){await p.click('.pr-stage .pet-fig');await wait(200);ok(await p.evaluate(()=>S.pet.joy===3&&!(S.pet.mood&&S.pet.mood.k==='loved')),n+': asleep: no wake, no joy');
    ok((await p.$$eval('.toast',t=>t.map(x=>x.textContent).join('|'))).includes('sleeping'),n+': asleep: "Shh" toast')}
  await p.evaluate(()=>{S.settings.pet={bed:0,wake:0};S.pet.mood=null;save();render()});
  // 3. hunger label and one feeling at a time
  ok(await p.$eval('.pr-stats .sb-full',e=>e.getAttribute('aria-label'))==='Hunger'&&(await p.$eval('.pr-stats .sb-full .sb-l',e=>e.textContent)).includes('🍗')&&!(await p.evaluate(()=>document.body.textContent.includes('Fullness'))),n+': Hunger bar with a drumstick');
  const moodOf=()=>p.evaluate(()=>document.querySelector('.pr-stage .pet-fig').className);
  await p.evaluate(()=>{S.pet.full=1;S.pet.hungerT=0;S.pet.joy=4;S.pet.sick=false;render()});ok((await moodOf()).includes('m-hungry')&&await p.$('.pr-stage .pet-bub'),n+': hungry: speech bubble');
  await p.evaluate(()=>{S.pet.full=4;S.pet.joy=1;S.pet.joyT=0;render()});ok((await moodOf()).includes('m-angry')&&!(await p.$('.pet-bub')),n+': joy low: angry');
  await p.evaluate(()=>{S.pet.full=0;S.pet.joy=0;S.pet.sick=true;render()});
  ok((await moodOf()).includes('m-sick')&&!(await p.$('.pet-bub')),n+': sick + hungry + bored: only sick shows');
  ok(!(await p.$('.pr-need')),n+': no emoji badges in the room');
  const sickArt=await p.evaluate(()=>{const g=petDraw('kit',3,null,'sick',0,'n');return g.includes('#9ed8f7')&&g.includes('#ff4d5e')});ok(sickArt,n+': sick art has the ice pack and thermometer');
  const angryArt=await p.evaluate(()=>petDraw('blob',2,null,'angry',0,'n').includes('#ff3f55'));ok(angryArt,n+': angry art has the anger mark');
  await p.evaluate(()=>{S.pet.poop=1;UI.view='home';render()});
  ok(!(await p.$('.pc-need'))&&await p.$('.pet-card .pc-poop')&&(await p.$eval('.pet-card',e=>e.getAttribute('aria-label'))).includes('sick'),n+': Home card: no badges, a little poop, feelings in its label');
  await p.evaluate(()=>{S.pet.sick=false;S.pet.full=4;S.pet.joy=4;S.pet.poop=0;save();render()});
  // 2. Personal rewards
  await p.evaluate(()=>{UI.view='shop';UI.shopTab='rewards';render()});
  ok((await p.textContent('.shop-tabs')).includes('Personal rewards')&&(await p.textContent('.shop-h h2'))==='Personal rewards',n+': Personal rewards');
  // 4. Skills page
  await p.evaluate(()=>{UI.view='home';render()});
  ok(!(await p.$('#view .card.skill'))&&!(await p.$('#view [data-slot="h:add"]')),n+': Home has no skills');
  if(n==='phone'){await p.click('.hdr-menu');await wait(250);const it=await p.$$eval('.drawer .dr-item b',a=>a.map(x=>x.textContent.trim()));ok(it[0]==='Skills',n+': menu lists Skills first ('+it.join(',')+')');
    await p.click('.drawer [data-v=skills]');await wait(250)}
  else{ok(await p.isVisible('#tabs [data-v=skills]'),n+': sidebar has Skills');await p.click('#tabs [data-v=skills]');await wait(200)}
  ok(await p.evaluate(()=>UI.view)==='skills'&&(await p.$$('#view .card.skill')).length===await p.evaluate(()=>S.skills.length),n+': Skills page lists the skills');
  await p.click('#view .add-row[data-slot="h:add"]');await wait(200);
  await p.keyboard.type('Piano');await p.keyboard.press('Enter');await wait(300);
  ok(await p.evaluate(()=>S.skills.some(s=>s.name==='Piano')),n+': add a skill from the Skills page');
  await p.keyboard.press('Escape');await wait(150);
  const sid=await p.evaluate(()=>S.skills.find(s=>s.name==='Piano').id);
  await p.click(`#view [data-act=skill-play][data-id="${sid}"]`);await wait(300);
  ok(await p.evaluate(sid=>UI.view==='home'&&S.timer.running&&S.timer.skillId===sid,sid),n+': ▶ starts the timer and shows Home');
  await p.evaluate(()=>timerReset());
  // 5. tree skill: Edit keeps its menu
  await p.evaluate(()=>{const t=dkey(),sk=S.skills[0];S.trees=[{id:'t1',goal:'Learn',emoji:'🎯',color:'#a66bff',createdAt:t,doneAt:null,nodes:[{id:'a',name:'Basics',emoji:'🎼',skillId:sk.id,hours:2,parentId:null,unlockedAt:t,startMin:0,doneAt:null}]}];UI.view='tree';UI.treeId='t1';save();render()});await wait(400);
  await p.evaluate(()=>{const tr=S.trees[0];tnSheet(tr,tr.nodes[0])});await wait(250);
  await p.click('.backdrop.tn-sh .btn[value=edit]');await wait(300);
  ok(await p.$('.backdrop.tn-sh')&&await p.$('.cmp.over'),n+': Edit opens the edit box above the skill menu, which stays');
  await p.click('.cmp.over .cmp-name');await p.keyboard.press('Control+A');await p.keyboard.type('Fundamentals');await p.keyboard.press('Enter');await wait(400);
  ok(await p.evaluate(()=>S.trees[0].nodes[0].name==='Fundamentals'),n+': saved the new name');
  ok(await p.$('.backdrop.tn-sh')&&(await p.textContent('.backdrop.tn-sh h3'))==='Fundamentals'&&!(await p.$('.cmp')),n+': back in the same menu, showing the new name');
  await p.click('.backdrop.tn-sh .btn[value=edit]');await wait(250);await p.keyboard.press('Escape');await wait(300);
  ok(await p.$('.backdrop.tn-sh')&&!(await p.$('.cmp')),n+': Esc in the edit box returns to the menu');
  await p.screenshot({path:`v43_tree_${n}.png`});
  ok(errs.length===0,n+': no errors '+errs.join('|'))}
 await b.close();srv.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
