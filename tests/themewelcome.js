const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 // 1. Brand-new account: gate -> sign in -> popup
 {const db=H.makeDB(),errs=[];const p=await H.device(b,db,{errs,welcome:true});await p.goto(H.URL);await p.waitForSelector('#gate');
  await p.fill('[data-form=signin] [name=email]','me@test.com');await p.fill('[data-form=signin] [name=password]','pw123456');await p.click('[data-form=signin] button');
  await p.waitForSelector('.th-welcome',{timeout:4000}).catch(()=>{});ok(await p.$('.th-welcome'),'popup shows for a new account');
  ok((await p.$$('.th-welcome .th-tile')).length===20,'20 themes');
  await p.screenshot({path:'tw_phone.png'});
  await p.click('.th-welcome [data-theme=forest]');await p.waitForTimeout(200);
  ok(await p.evaluate(()=>document.documentElement.dataset.theme)==='forest','tap previews theme');
  await p.screenshot({path:'tw_forest.png'});
  const fit=await p.evaluate(()=>{const s=document.querySelector('.sheet');return{sh:s.scrollHeight,ch:s.clientHeight,sw:s.scrollWidth,cw:s.clientWidth}});console.log(fit);ok(fit.sw<=fit.cw,'no sideways scroll');
  await p.click('.sheet .btn[value=ok]');await p.waitForTimeout(600);ok(!(await p.$('.th-welcome'))&&!!(await p.$('.hw-row')),'Next closes the themes and offers 3 habits');await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));
  ok(await p.evaluate(()=>S.settings.theme==='forest'&&S.settings.themePicked),'saved');
  await p.waitForTimeout(1500);ok(JSON.stringify(db.users.u1&&db.users.u1.core||'').includes('forest'),'synced to cloud');
  await p.reload();await p.waitForTimeout(1500);ok(!(await p.$('.th-welcome')),'not shown again after reload');
  ok(await p.evaluate(()=>document.documentElement.dataset.theme)==='forest','theme kept');
  const p2=await H.device(b,db,{signedIn:true,welcome:true});await p2.goto(H.URL);await p2.waitForTimeout(1500);ok(!(await p2.$('.th-welcome')),'existing account: no popup on new device');
  ok(await p2.evaluate(()=>document.documentElement.dataset.theme)==='forest','new device gets the theme');
  ok(errs.length===0,'no errors '+errs.join('|'))}
 // 2. Desktop look, dismiss by backdrop
 {const db=H.makeDB();const p=await H.device(b,db,{signedIn:true,w:1280,h:800,welcome:true});await p.goto(H.URL);await p.waitForSelector('.th-welcome',{timeout:4000}).catch(()=>{});
  ok(await p.$('.th-welcome'),'desktop popup');await p.waitForTimeout(600);await p.screenshot({path:'tw_desk.png'});
  await p.click('.backdrop',{position:{x:5,y:5}});await p.waitForTimeout(200);ok(!(await p.$('.backdrop')),'backdrop closes');
  ok(await p.evaluate(()=>S.settings.themePicked===true),'flag set even when dismissed');
  await p.click('[data-act=settings], [data-x=settings]').catch(()=>{});}
 await b.close();srv.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
