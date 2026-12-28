// v64: calendar blocks over several days (all-day and timed), typed ranges, Starts/Ends, bars in week/month, repeats, drag
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));const sp=__dirname;
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  for(const ph of [false,true]){const tag=ph?'phone':'desktop';
    const p=await H.device(b,H.makeDB(),ph?{errs,signedIn:true,w:390,h:844,touch:true,scale:2}:{errs,signedIn:true,w:1280,h:860});await p.context().addInitScript(()=>{const R=Date,n=new R(),off=new R(2026,11,14,n.getHours(),n.getMinutes())-n;window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+off)}static now(){return R.now()+off}}});   // always Dec 14: "dec 22-26" is this year
    await p.goto(H.URL);await wait(900);
    await p.evaluate(()=>{S.settings.dayFrame=1;S.events=[{id:'one',title:'Dentist',date:dkey(),start:600,end:660}];save();UI.view='cal';setCalView('week');render()});await wait(300);
    const plan=async text=>{await p.evaluate(()=>{openPlan({date:dkey()})});await wait(300);await p.fill('.cmp-name',text);await wait(200)};
    const save=async()=>{await p.keyboard.press('Enter');await wait(400)};
    const ev=t=>p.evaluate(t=>{const e=S.events.find(x=>x.title===t);return e&&{date:e.date,span:e.span||1,allDay:!!e.allDay,start:e.start,end:e.end,rep:e.rep||null}},t);
    // ---- typed all-day range
    await plan('Trip to Lisbon dec 22-26');
    const chip=await p.textContent('.pe [data-x=date] span');ok(/Dec 22 → Dec 26/.test(chip),tag+': typing "dec 22-26" → date chip "Dec 22 → Dec 26" ('+chip.trim()+')');
    await save();const trip=await ev('Trip to Lisbon');
    ok(trip&&trip.date.endsWith('-12-22')&&trip.span===5&&trip.allDay,tag+': saved as one all-day block over 5 days '+JSON.stringify(trip));
    // ---- week view: one bar across Mon-Fri
    await p.evaluate(d=>{UI.calDate=d;setCalView('week');render()},trip.date);await wait(300);
    const wb=await p.$$eval('.pw-all .cv-span',l=>l.map(x=>[x.textContent,x.style.gridColumn]));
    ok(wb.length===1&&/Trip to Lisbon/.test(wb[0][0])&&/span 5/.test(wb[0][1]),tag+': week view shows one bar over 5 days '+JSON.stringify(wb));
    ok(await p.locator('.pw-col .pw-ev',{hasText:'Trip'}).count()===0,'...and not as a block in the hour grid');
    // ---- a range across a week break, month view
    await plan('Holidays dec 26 - jan 2');await save();const hol=await ev('Holidays');
    ok(hol&&hol.span===8&&hol.date.endsWith('-12-26'),tag+': "dec 26 - jan 2" → 8 days '+JSON.stringify(hol));
    await p.evaluate(d=>{UI.calDate=d;setCalView('month');render()},trip.date);await wait(300);
    const mb=await p.$$eval('.cv-span',l=>l.map(x=>({t:x.textContent.trim(),cl:x.classList.contains('cl'),cr:x.classList.contains('cr')})));
    const hb=mb.filter(x=>/Holidays/.test(x.t));
    ok(hb.length===2&&hb[0].cr&&hb[1].cl,tag+': month view: the 8-day block is a bar on two week rows, cut where it continues '+JSON.stringify(hb));
    ok(await p.locator('.cv-mc').count()===42,'...month grid still 42 days');
    if(ph)await p.screenshot({path:sp+'/calspan-month-phone.png'});else await p.screenshot({path:sp+'/calspan-month.png'});
    // ---- year view counts each covered day
    await p.evaluate(()=>{setCalView('year');render()});await wait(200);
    ok(await p.evaluate(d=>{const b=document.querySelector(`.cv-year [data-v="${d}"]`);return b&&/n\d/.test(b.className)},trip.date.slice(0,8)+'24'),tag+': year view marks the middle day of a span');
    // ---- Starts / Ends in the date menu
    await p.evaluate(()=>{setCalView('week');render()});await plan('Course');
    await p.click('.pe [data-x=date]');await wait(250);await p.click('[data-se=end]');await wait(200);
    const start=await p.evaluate(()=>cmpVals(PE).due),end3=await p.evaluate(s=>addDays(s,2),start);
    await p.click(`.mcal-g [data-day="${end3}"]`);await wait(250);
    ok(/→/.test(await p.textContent('.pe [data-x=date] span'))&&await p.evaluate(()=>cmpVals(PE).span)===3,tag+': Ends in the date menu sets the last day (3 days)');
    await p.click('.pe [data-x=date]');await wait(250);await p.click('[data-se=end]');await wait(200);
    const before=await p.evaluate(s=>addDays(s,-1),start);
    if(await p.locator(`.mcal-g [data-day="${before}"]`).count()){await p.click(`.mcal-g [data-day="${before}"]`);await wait(250);
      ok(await p.evaluate(b=>{const v=cmpVals(PE);return v.due===b&&v.span===1},before),tag+': an end before the start moves the start there')}
    await p.keyboard.press('Escape');await wait(300);
    // ---- timed span
    await plan('Retreat fri 6pm to sun 2pm');await save();const rt=await ev('Retreat');
    ok(rt&&rt.span===3&&!rt.allDay&&rt.start===1080&&rt.end===840,tag+': "fri 6pm to sun 2pm" → 3 days, 6pm to 2pm '+JSON.stringify(rt));
    await p.evaluate(d=>{UI.calDate=d;setCalView('week');render()},rt.date);await wait(250);
    ok(/6pm → Sun 2pm/.test(await p.textContent('.pw-all')),tag+': its bar reads "6pm → Sun 2pm"');
    const rem=await p.evaluate(()=>{S.settings.remind={...(S.settings.remind||{}),blocks:'0'};return buildSchedule(Date.now()).filter(i=>/Retreat/.test(i.title)).length});
    ok(rem===1,tag+': it gets one reminder, at the start ('+rem+')');
    // ---- "for 3 days" and a repeating span
    await plan('Workshop dec 28 for 3 days');await save();const ws=await ev('Workshop');ok(ws&&ws.span===3&&ws.date.endsWith('-12-28'),tag+': "dec 28 for 3 days" '+JSON.stringify(ws));
    const reps=await p.evaluate(()=>{S.events.push({id:'rp',title:'Course block',date:'2027-01-05',start:0,end:1440,allDay:1,span:3,rep:{u:'m',n:1,md:5}});
      return occurrences('2027-02-01','2027-03-31').filter(o=>o.e.id==='rp').map(o=>o.d+'..'+o.end)});
    ok(JSON.stringify(reps)==='["2027-02-05..2027-02-07","2027-03-05..2027-03-07"]','monthly repeat covers 3 days each time '+JSON.stringify(reps));
    ok(await p.evaluate(()=>occurrences('2027-02-06','2027-02-06').some(o=>o.e.id==='rp')),'a span that started earlier still shows on its middle day');
    // ---- the one-day block is unchanged
    await p.evaluate(()=>{UI.calDate=dkey();setCalView('week');render()});await wait(250);
    ok(await p.locator('.pw-col .pw-ev',{hasText:'Dentist'}).count()===1,tag+': a one-day timed block is still a block in the hour grid');
    if(ph)await p.screenshot({path:sp+'/calspan-week-phone.png'});
    // ---- drag a bar 2 days in month view (mouse), then Undo
    if(!ph){await p.evaluate(d=>{UI.calDate=d;setCalView('month');render()},trip.date);await wait(300);
      const bar=p.locator('.cv-span',{hasText:'Trip to Lisbon'}).first(),bb=await bar.boundingBox(),cw=await p.evaluate(()=>document.querySelector('.cv-mc').getBoundingClientRect().width);
      await p.mouse.move(bb.x+20,bb.y+bb.height/2);await p.mouse.down();await p.mouse.move(bb.x+20+cw*2,bb.y+bb.height/2,{steps:10});await p.mouse.up();await wait(400);
      const moved=await ev('Trip to Lisbon');
      ok(moved.date===await p.evaluate(d=>addDays(d,2),trip.date)&&moved.span===5,'dragging the bar 2 days moves the whole block '+JSON.stringify(moved));
      ok(/2 days later/.test(await p.textContent('#utoast')),'the toast says "2 days later"');
      await p.click('#utoast button');await wait(300);ok((await ev('Trip to Lisbon')).date===trip.date,'Undo puts it back');
      await p.evaluate(d=>{UI.calDate=d;setCalView('week');render()},trip.date);await wait(300);await p.screenshot({path:sp+'/calspan-week.png'})}
    if(!ph){   // v71: a typed span that's under way stays this year (on Dec 23, "dec 22-26" is this week, not next year)
      const r=await p.evaluate(()=>{const R=Date,at=(...a)=>new R(...a);window.Date=class extends R{constructor(...a){a.length?super(...a):super(2026,11,23,10)}static now(){return at(2026,11,23,10).getTime()}};
        const tok=t=>{const x=findTokens(t,['span']).find(o=>o.v&&o.v.span);return x&&x.v.due+'+'+x.v.span},out=[tok('trip dec 22-26'),tok('trip dec 10-12'),tok('trip dec 30 - jan 2')];window.Date=R;return out});
      ok(r[0]==='2026-12-22+5','on Dec 23, "dec 22-26" (under way) stays this year: '+r[0]);
      ok(r[1]==='2027-12-10+3','on Dec 23, "dec 10-12" (over) means next year: '+r[1]);
      ok(r[2]==='2026-12-30+4','on Dec 23, "dec 30 - jan 2" runs into next January: '+r[2])}
    await p.context().close()}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
