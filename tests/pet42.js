// v42 pet: core functions only, stat bars, sprite animation; v71: the pet is there from a fresh start and after Reset all.
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 const db=H.makeDB(),errs=[];const p=await H.device(b,db,{signedIn:true,errs,scale:2});await p.goto(H.URL);await p.waitForTimeout(1500);await p.evaluate(()=>{S.settings.pet={bed:0,wake:0};save()});
 // v71: the pet is there from a fresh start, with no focus time logged
 ok(await p.evaluate(()=>/A mystery egg is waiting/.test(document.querySelector('.pet-card.pet-new')?.textContent||'')),'fresh account: Home shows "A mystery egg is waiting"');
 await p.click('[data-act=menu]');await p.waitForTimeout(200);ok(await p.$('.drawer-wrap [data-v=pet]'),'Pet is in the menu');await p.keyboard.press('Escape');
 await p.evaluate(()=>{document.querySelector('.drawer-wrap')?.remove();UI.view='shop';render()});ok(await p.$('.shop-tabs'),'the Pet shop tab is there');
 await p.evaluate(()=>settingsSheet());ok(await p.$('select[name=pdie]'),'Pet settings are there');await p.evaluate(()=>document.querySelector('.backdrop').remove());
 await p.click('.pet-card.pet-new').catch(async()=>{await p.evaluate(()=>{UI.view='home';render()});await p.click('.pet-card.pet-new')});await p.waitForTimeout(300);
 ok(await p.evaluate(()=>UI.view)==='pet','the egg card opens the Pet page');
 ok(await p.$('.egg-mys'),'the mystery egg is shown');await p.screenshot({path:'p42_pick.png'});
 await p.fill('#pet-name','Pip');await p.click('[data-act=pet-new]');await p.waitForTimeout(300);
 ok(await p.evaluate(()=>S.pet&&isHsr(S.pet.species)&&S.pet.name==='Pip'),'pet created');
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
 // Reset all: the pet option stays, with a new egg to take
 {const db2=H.makeDB();const q=await H.device(b,db2,{signedIn:true});await q.goto(H.URL);await q.waitForTimeout(1200);
  await q.evaluate(()=>{S.pet=newPet('trash','Ash');S.pet.hatched=Date.now();save();render()});
  await q.evaluate(()=>{S=defaultState();save();UI.view='home';render()});await q.waitForTimeout(300);
  ok(await q.$('.pet-card.pet-new'),'after Reset all: Home still shows the waiting egg');
  await q.evaluate(()=>{UI.view='pet';render()});ok(await q.evaluate(()=>UI.view)==='pet'&&await q.$('.egg-mys'),'after Reset all: the Pet page offers a new egg')}
 await b.close();srv.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
