// v44: habit log: 7-day strip on Home, full log sheet, fix a day in the past week
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const [w,h,n] of [[390,844,'phone'],[1280,800,'desk']]){const errs=[];const p=await H.device(b,H.makeDB(),{signedIn:true,errs,w,h,scale:2});await p.goto(H.URL);await wait(1200);
  // a habit made 40 days ago, done most days; missed 1 and 3 days ago
  await p.evaluate(()=>{const t=dkey();S.habits=[{id:'hv',name:'Vitamins',emoji:'💊',createdAt:addDays(t,-40)},{id:'hw',name:'Walk',emoji:'🚶',createdAt:addDays(t,-2)}];S.log={};
    for(let i=1;i<=40;i++){if(i===1||i===3||i===12)continue;addLog({type:'daily',habitId:'hv',xp:DAILY_XP,gold:DAILY_GOLD,title:'Did Vitamins'},addDays(t,-i))}
    UI.view='home';save();render()});await wait(200);
  const strip=await p.$$eval('.hrow[data-id=hv] .hr-log i',x=>x.map(e=>e.className));
  ok(strip.length===7&&strip[6]==='hs-today'&&strip[5]==='hs-miss'&&strip[3]==='hs-miss'&&strip[4]==='hs-done',n+': Home row shows the last 7 days ('+strip.join(' ')+')');
  ok(/1 done|4 done/.test(await p.getAttribute('.hrow[data-id=hv] .hr-log','aria-label'))&&(await p.getAttribute('.hrow[data-id=hv] .hr-log','aria-label')).includes('2 missed'),n+': strip label says done and missed');
  const ws=await p.$$eval('.hrow[data-id=hw] .hr-log i',x=>x.map(e=>e.className));ok(ws.slice(0,4).every(c=>c==='hs-none'),n+': days before a new habit existed are blank');
  await p.screenshot({path:`v44_home_${n}.png`});
  // tap the strip: the log opens (not the edit box)
  await p.click('.hrow[data-id=hv] .hr-log');await wait(250);
  ok(await p.$('.backdrop.hl-sh')&&!(await p.$('.cmp')),n+': tapping the strip opens the log, not the edit box');
  const st=await p.$$eval('.hl-stats b',x=>x.map(e=>e.textContent.trim()));
  ok(st[0]==='🔥 0'&&st[1]==='🏆 28'&&st[3]==='3',n+': stats: streak, best, missed ('+st.join('|')+')');
  ok((await p.textContent('.hl-missed')).includes('Missed in the last 30 days'),n+': lists the missed days');
  const t=await p.evaluate(()=>dkey()),d1=await p.evaluate(()=>addDays(dkey(),-1)),d12=await p.evaluate(()=>addDays(dkey(),-12));
  if(d1.slice(0,7)===t.slice(0,7)){ok(await p.$(`.hl-d.hs-miss[data-k="${d1}"]`),n+': yesterday shows as missed and can be fixed')}
  if(d12.slice(0,7)===t.slice(0,7))ok(await p.$eval(`.hl-cal span.hl-d.hs-miss`,e=>!!e),n+': an older miss shows but cannot be changed');
  await p.screenshot({path:`v44_log_${n}.png`});
  // fix yesterday from the log (go back a month if yesterday was last month)
  if(d1.slice(0,7)!==t.slice(0,7)){await p.click('.hl-nav [data-m="-1"]');await wait(100)}
  const xp0=await p.evaluate(()=>S.xp);
  await p.click(`.hl-d[data-k="${d1}"]`);await wait(200);
  ok(await p.evaluate(d=>habitDone(getHabit('hv'),d),d1)&&await p.evaluate(()=>S.xp)>xp0,n+': ticking yesterday in the log counts it');
  ok(await p.$(`.hl-d.hs-done[data-k="${d1}"]`)&&await p.$('.backdrop.hl-sh'),n+': the log updates and stays open');
  ok((await p.$$eval('.toast',x=>x.map(e=>e.textContent).join('|'))).includes('ticked for'),n+': toast names the day');
  await p.click(`.hl-d[data-k="${d1}"]`);await wait(200);ok(!(await p.evaluate(d=>habitDone(getHabit('hv'),d),d1))&&await p.evaluate(()=>S.xp)===xp0,n+': tapping again unticks it');
  // month nav
  await p.click('.hl-nav [data-m="-1"]');await wait(100);ok(await p.$$eval('.hl-cal .hl-d',x=>x.length)>=28,n+': previous month shows');
  // edit from the log
  await p.click('.backdrop.hl-sh [data-x=edit]');await wait(250);ok(!(await p.$('.backdrop.hl-sh'))&&await p.evaluate(()=>CX&&CX.kind==='daily'&&CX.item.id==='hv'),n+': Edit habit opens the edit box');
  await p.keyboard.press('Escape');await wait(200);
  // tapping the row itself still edits
  await p.click('.hrow[data-id=hv] .hr-ic');await wait(250);ok(await p.evaluate(()=>CX&&CX.kind==='daily'),n+': tapping the row still edits');await p.keyboard.press('Escape');await wait(200);
  // the check still works
  await p.click('.hrow[data-id=hv] .hcheck');await wait(150);ok(await p.evaluate(()=>habitDone(getHabit('hv'),dkey())),n+': the check still ticks today');
  // Progress rows open the log
  await p.evaluate(()=>{UI.view='progress';UI.statP='today';render()});await wait(150);await p.click('.hl-open[data-id=hv]');await wait(200);ok(await p.$('.backdrop.hl-sh'),n+': Progress habit row opens the log');
  ok(errs.length===0,n+': no errors '+errs.join('|'))}
 await b.close();srv.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)})();
