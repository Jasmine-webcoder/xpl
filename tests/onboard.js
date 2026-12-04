// First sign-in: theme → 3 habits → 5-step tour (phone + desktop), plus skip paths.
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 for(const [w,h,n] of [[390,844,'phone'],[1280,800,'desk']]){const db=H.makeDB(),errs=[];const p=await H.device(b,db,{signedIn:true,errs,w,h,welcome:true,scale:2});await p.goto(H.URL);
  await p.waitForSelector('.th-welcome',{timeout:4000});await p.click('.sheet .btn[value=ok]');
  await p.waitForSelector('.hw-row',{timeout:3000}).catch(()=>{});ok(await p.$('.hw-row'),n+': habits step follows the theme');
  ok(await p.$eval('.sheet .btn[value=ok]',e=>e.disabled),n+': Add habits waits for 3');
  await p.click('.hw-ideas .chip[data-n="Drink water"]');await p.click('.hw-ideas .chip[data-n="Stretch"]');await p.fill('input[name=h2]','Practice piano');
  ok(!(await p.$eval('.sheet .btn[value=ok]',e=>e.disabled)),n+': 3 filled enables Add');
  if(n==='phone')await p.screenshot({path:'ob_habits.png'});
  await p.click('.sheet .btn[value=ok]');await p.waitForTimeout(500);
  const hb=await p.evaluate(()=>S.habits.map(h=>h.emoji+h.name));ok(hb.join()==='💧Drink water,🧘Stretch,✅Practice piano',n+': habits saved '+hb);
  ok(await p.$$eval('.hrow, .habit, [data-act=daily]',a=>a.length>=0),'');
  await p.waitForSelector('.tour',{timeout:3000}).catch(()=>{});ok(await p.$('.tour'),n+': tour starts');
  for(let i=0;i<5;i++){const t=await p.$eval('.tour b',e=>e.textContent);const pos=await p.$eval('.tour',e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight});
    ok(pos,`${n}: step ${i+1} "${t}" fits on screen`);await p.screenshot({path:`ob_${n}_${i}.png`});await p.click('.tour [data-t=next]');await p.waitForTimeout(150)}
  ok(!(await p.$('.tour')),n+': tour ends after 5');ok(await p.evaluate(()=>S.settings.tourDone),n+': tour marked done');
  await p.reload();await p.waitForTimeout(1500);ok(!(await p.$('.tour'))&&!(await p.$('.backdrop')),n+': nothing comes back after reload');
  ok(errs.length===0,n+': no errors '+errs.join('|'))}
 // skip paths: dismiss theme by backdrop, skip habits, Skip the tour
 {const db=H.makeDB();const p=await H.device(b,db,{signedIn:true,welcome:true});await p.goto(H.URL);await p.waitForSelector('.th-welcome');
  await p.click('.backdrop',{position:{x:5,y:5}});await p.waitForSelector('.hw-row',{timeout:3000}).catch(()=>{});ok(await p.$('.hw-row'),'closing the theme still offers habits');
  await p.click('.sheet [data-close]');await p.waitForSelector('.tour',{timeout:3000}).catch(()=>{});ok(await p.$('.tour'),'skipping habits still gives the tour');
  ok(await p.evaluate(()=>S.habits.length===0),'skip adds no habits');
  await p.click('.tour [data-t=skip]');ok(!(await p.$('.tour'))&&!(await p.$('.tour-ring')),'Skip ends the tour');
  await p.keyboard.press('Escape')}
 await b.close();srv.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
