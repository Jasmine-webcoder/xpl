// v72 pet room: the pet stays in place (no walking side to side), tapping a poop picks it up,
// and a Pet shop button under the actions opens the Pet shop
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  for(const ph of [true,false]){const tag=ph?'phone':'desktop';
    const p=await H.device(b,H.makeDB(),ph?{errs,signedIn:true,w:390,h:844,touch:true,scale:2}:{errs,signedIn:true,w:1280,h:860});await p.goto(H.URL);await wait(900);
    await p.evaluate(()=>{S.settings.pet={...PS(),bed:0,wake:0};S.gold=40;S.pet=newPet('trash','Ash');S.pet.hatched=Date.now()-3*864e5;S.pet.xp=200;S.pet.poop=2;S.pet.poopSince=Date.now();save();UI.view='pet';UI.petPanel='';render()});await wait(400);
    // stays in place
    const anim=await p.$eval('.pr-stage .pet-mv',e=>getComputedStyle(e).animationName);
    const x0=await p.$eval('.pr-stage .pet-mv',e=>e.getBoundingClientRect().left);await wait(2500);
    const x1=await p.$eval('.pr-stage .pet-mv',e=>e.getBoundingClientRect().left);
    ok(!/petWalk/.test(anim)&&Math.abs(x1-x0)<1,tag+': the pet stays in place, no walking side to side (animation "'+anim+'", moved '+(x1-x0).toFixed(1)+'px)');
    if(ph)await p.screenshot({path:'petroom72.png'});
    // poop: tap to pick up, one at a time
    ok(await p.locator('.poop-b').count()===2,tag+': two poops to tap');
    const box=await p.locator('.poop-b').first().boundingBox();ok(box.width>=36&&box.height>=36,tag+': each poop is a big enough tap target ('+box.width+'×'+box.height+')');
    await p.locator('.poop-b').first().click();await wait(250);
    ok(await p.evaluate(()=>S.pet.poop)===1&&await p.locator('.poop-b').count()===1,tag+': tapping one picks it up');
    await p.locator('.poop-b').first().click();await wait(250);
    ok(await p.evaluate(()=>S.pet.poop===0&&S.pet.poopSince==null)&&await p.locator('.poop-b').count()===0,tag+': tapping the last one: all clean');
    ok(/All clean/.test(await p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' '))),tag+': says "All clean"');
    // Pet shop button
    const sb=p.locator('.pet-shop-b');ok(await sb.count()===1&&/40 gold/.test(await sb.textContent()),tag+': a Pet shop button under the actions, with your gold');
    await sb.click();await wait(300);
    ok(await p.evaluate(()=>UI.view==='shop'&&UI.shopTab==='pet')&&await p.locator('[data-act=pet-buy]').count()===3,tag+': it opens the Pet shop (meal, snack, medicine)');
    await p.context().close()}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
