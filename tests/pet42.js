// v42 pet: surprise unlock at 15 logged minutes, core functions only, stat bars, sprite animation.
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 const db=H.makeDB(),errs=[];const p=await H.device(b,db,{signedIn:true,errs,scale:2,surprise:true});await p.goto(H.URL);await p.waitForTimeout(1500);await p.evaluate(()=>{S.settings.pet={bed:0,wake:0};save()});
 // locked: nothing about the pet anywhere
 ok(!(await p.$('.pet-card')),'no pet card on Home before 15 min');
 ok(!(await p.evaluate(()=>!!document.querySelector('#tabs [data-v=pet]'))),'no Pet in the nav');
 await p.click('[data-act=menu]');await p.waitForTimeout(200);ok(!(await p.$('.drawer-wrap [data-v=pet]')),'no Pet in the menu');await p.keyboard.press('Escape');
 await p.evaluate(()=>{document.querySelector('.drawer-wrap')?.remove();UI.view='shop';render()});ok(!(await p.$('.shop-tabs')),'no Pet shop tab');
 await p.evaluate(()=>{UI.view='pet';render()});ok(await p.evaluate(()=>UI.view)==='home','pet page redirects home while locked');
 await p.evaluate(()=>settingsSheet());ok(!(await p.$('select[name=pdie]')),'no Pet settings');await p.evaluate(()=>document.querySelector('.backdrop').remove());
 // 10 min: still locked
 await p.evaluate(()=>{logTime(S.skills[0].id,10);render()});await p.waitForTimeout(2200);ok(!(await p.$('.pet-surp')),'10 min: still a secret');
 // 15 min: surprise
 await p.evaluate(()=>{logTime(S.skills[0].id,6);render()});await p.waitForTimeout(2200);ok(await p.$('.pet-surp'),'16 min: the egg surprise appears');
 await p.screenshot({path:'p42_surprise.png'});
 await p.click('.sheet .btn[value=ok]');await p.waitForTimeout(300);ok(await p.evaluate(()=>UI.view)==='pet','Choose your pet opens the picker');
 ok(await p.$('.egg-row'),'egg picker shown');await p.screenshot({path:'p42_pick.png'});
 await p.click('.egg-b[data-v=kit]');await p.fill('#pet-name','Pip');await p.click('[data-act=pet-new]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>S.pet&&S.pet.species==='kit'&&S.pet.name==='Pip'),'pet created');
 await p.evaluate(()=>{petFocus(25,true,S.skills[0].id);document.querySelectorAll('.celebrate,.cele').forEach(e=>e.remove());render()});await p.waitForTimeout(400);
 ok(await p.evaluate(()=>!!S.pet.hatched),'hatched after a focus round');
 // actions: only the core ones
 const acts=await p.$$eval('.pet-acts [data-act]',a=>a.map(x=>x.dataset.act));console.log(acts.join(' '));
 ok(!acts.includes('pet-praise')&&!acts.includes('pet-style')&&acts.includes('pet-pat')&&acts.includes('pet-feed')&&acts.includes('pet-light')&&acts.includes('pet-med')&&acts.includes('pet-clean')&&acts.includes('pet-play')&&acts.includes('pet-status'),'core actions only');
 ok((await p.$$('.pr-stats .sbar')).length===3,'three stat bars');
 ok(!(await p.$('.hearts')),'no hearts');
 // bars drain
 await p.evaluate(()=>{S.pet.full=2;S.pet.hungerT=2*3600000;render()});const w=await p.$eval('.sb-full',e=>e.getAttribute('aria-valuenow'));ok(w==='38'||w==='37','fullness bar 1.5/4 = 37-38% ('+w+')');
 await p.evaluate(()=>{S.pet.hp=1;render()});ok(await p.$('.sb-hp.low'),'low health flashes red');
 await p.evaluate(()=>{S.pet.full=3;S.pet.hungerT=0;S.pet.hp=4;S.pet.joy=3;S.pet.mood=null;render()});
 // shop: meal, snack, medicine
 await p.evaluate(()=>{S.gold=100;UI.view='shop';UI.shopTab='pet';render()});const items=await p.$$eval('[data-act=pet-buy]',a=>a.map(x=>x.dataset.id));ok(items.join()==='meal,snack,med','shop sells meal, snack, medicine: '+items);
 await p.click('[data-act=pet-buy][data-id=snack]');ok(await p.evaluate(()=>S.petBag.snack===1&&S.gold===92),'bought a snack');
 await p.evaluate(()=>{UI.view='pet';UI.petPanel='feed';render()});await p.click('[data-act=pet-eat][data-v=snack]');ok(await p.evaluate(()=>S.pet.joy===4&&S.pet.weight===7),'snack: +1 joy, +2 weight');
 await p.screenshot({path:'p42_room.png'});
 // sprite animates
 const anim=await p.$eval('.pr-stage .pet-spr',e=>getComputedStyle(e).animationName);ok(anim==='petFrames','sprite frames animate');
 const walk=await p.evaluate(()=>{S.pet.mood=null;render();const m=document.querySelector('.pr-stage .pet-fig');return m.className});console.log(walk);
 await p.evaluate(()=>{UI.view='home';render()});await p.waitForTimeout(200);ok((await p.$$('.pet-card .sbar.cmp')).length===3,'home card: 3 compact bars');
 await p.screenshot({path:'p42_home.png'});
 // migration refunds retired items
 await p.evaluate(()=>{S.petV=1;S.petBag={berry:2,feather:1,meal:1};S.petOwned={ball:true,hats:['crown'],rooms:['space']};S.gold=0;render()});await p.waitForTimeout(200);
 ok(await p.evaluate(()=>S.gold===2*5+300+25+150+100&&!S.petBag.berry&&!S.petBag.feather&&S.petBag.meal===1&&!S.petOwned&&S.petV===2),'old items refunded once');
 await p.evaluate(()=>render());ok(await p.evaluate(()=>S.gold===585),'refund not repeated');
 ok(errs.length===0,'no errors '+errs.join('|'));
 // existing user who logged before v42 and has no pet: surprise on first open
 {const db2=H.makeDB();const q=await H.device(b,db2,{signedIn:true,surprise:true});await q.goto(H.URL);await q.waitForTimeout(1200);
  await q.evaluate(()=>{S.skills[0].minutes=120;save();});await q.reload();await q.waitForTimeout(3000);ok(await q.$('.pet-surp'),'existing user with time logged gets the surprise');
  await q.click('.sheet .btn[value=later]');await q.waitForTimeout(200);ok(await q.$('.pet-card.pet-new'),'Later: Home shows the waiting egg')}
 // two devices on one account: logging time on one shows the surprise on both, with no "Which progress" clash
 {const db3=H.makeDB();const A=await H.device(b,db3,{signedIn:true,surprise:true});await A.goto(H.URL);await A.waitForTimeout(1500);
  const B=await H.device(b,db3,{signedIn:true,surprise:true,w:1180,h:820});await B.goto(H.URL);await B.waitForTimeout(1500);
  await B.evaluate(()=>{logTime(S.skills[0].id,20);render()});await A.waitForTimeout(5000);
  const sheets=async q=>q.$$eval('.backdrop',a=>a.map(e=>e.textContent.trim().slice(0,30)));const sa=await sheets(A),sb=await sheets(B);console.log(sa,sb);
  ok(!sa.concat(sb).some(t=>/Which progress/.test(t)),'two devices: no sync conflict');
  ok(sa.some(t=>/egg turned up/.test(t))&&sb.some(t=>/egg turned up/.test(t)),'two devices: both get the surprise');
  await A.click('.sheet .btn[value=later]');await B.click('.sheet .btn[value=later]');await A.waitForTimeout(3500);
  ok(!(await A.$('.backdrop'))&&!(await B.$('.backdrop')),'two devices: it does not come back after syncing')}
 await b.close();srv.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
