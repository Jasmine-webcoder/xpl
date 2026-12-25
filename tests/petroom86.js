// v86: the pet's room and its shelf (feeding never needs scrolling), Zs at its head, lights off by themselves,
// one Shop page, the quests' timer button, and big windows
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const pet=()=>{S.settings.pet={...PS(),bed:0,wake:0};S.gold=100;S.pet=newPet('redbean','Bean');S.pet.hatched=Date.now()-3*864e5;S.pet.xp=20;S.petBag={};UI.view='pet';UI.petPanel='';save();render();scrollTo(0,0)};
const toasts=p=>p.evaluate(()=>[...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' '));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  const open=async o=>{const p=await H.device(b,H.makeDB(),{errs,signedIn:true,...o});await p.goto(H.URL);await wait(900);await p.evaluate(pet);await wait(250);return p};
  // food in view without scrolling, on every size, also with four things on the shelf
  await Promise.all([[320,568],[375,667],[390,844],[1000,700],[1280,800],[2000,1100]].map(async([w,h])=>{const p=await open({w,h,touch:w<999});
    for(const sick of [false,true]){await p.evaluate(s=>{S.pet.sick=s;render()},sick);await wait(80);
      const r=await p.evaluate(()=>{const t=document.querySelector('.pet-tray').getBoundingClientRect(),n=document.querySelector('#tabs').getBoundingClientRect();return{bottom:t.bottom,end:innerWidth<1000?n.top:innerHeight,cut:[...document.querySelectorAll('.pt-b b')].filter(x=>x.scrollWidth>x.clientWidth+1).length,side:document.documentElement.scrollWidth-innerWidth}});
      ok(r.bottom<=r.end&&!r.cut&&r.side<=0,`${w}x${h}${sick?' sick':''}: the food is in view without scrolling (${Math.round(r.bottom)} of ${Math.round(r.end)})`)}
    await p.context().close()}));
  const p=await open({w:390,h:844,touch:true});
  // no menu, no light, clean or pet buttons
  ok(await p.locator('[data-act=pet-feed],[data-act=pet-light],[data-act=pet-clean]').count()===0&&await p.locator('[data-act=pet-pat]').count()===1,'no Feed menu, Light, Clean or Pet button');
  ok(await p.locator('.pet-tray [data-act=pet-med]').count()===0,'medicine is only there when it is sick');
  // feeding: from the bag, or bought on the way
  await p.evaluate(()=>{S.pet.full=0;S.pet.hungerT=0;S.petBag={meal:1};render()});
  await p.click('.pt-b[data-v=meal]');await wait(120);ok(await p.evaluate(()=>S.pet.full===2&&!S.petBag.meal&&S.gold===100),'a meal from the bag is free');
  await p.click('.pt-b[data-v=meal]');await wait(120);ok(await p.evaluate(()=>S.pet.full===4&&S.gold===88),'none left: one tap buys it for 12 and feeds it');
  ok(await p.evaluate(()=>(S.log[dkey()]||[]).some(e=>e.type==='purchase'&&e.gold===-12)),'the 12 gold is in the day log');
  await p.click('.pt-b[data-v=meal]');await wait(120);ok(await p.evaluate(()=>S.gold===88),'too full: nothing is bought');
  await p.evaluate(()=>{S.gold=5;S.pet.sick=true;render()});await p.click('.pt-b[data-act=pet-med]');await wait(120);
  ok(await p.evaluate(()=>S.gold===5&&S.pet.sick)&&/15 more gold/.test(await toasts(p)),'not enough gold: says how much is missing, takes nothing');
  await p.evaluate(()=>{S.gold=30;render()});await p.click('.pt-b[data-act=pet-med]');await wait(120);ok(await p.evaluate(()=>S.gold===10&&!S.pet.sick),'sick: one tap buys the medicine and cures it');
  // status and album open in place
  for(const k of ['status','album']){await p.click(`.pet-tabs [data-v=${k}]`);await wait(120);const y=await p.evaluate(()=>document.querySelector('.pet-panel').getBoundingClientRect().top);ok(y<700&&await p.evaluate(()=>scrollY)===0,`${k} opens right under the room, in view (${Math.round(y)})`)}
  // asleep: lights off, Zs close to the head and moving
  const night=()=>{const m=nowMin();S.settings.pet={...PS(),bed:(m+1380)%1440,wake:(m+120)%1440};S.pet.mood=null;S.pet.light=true;S.pet.mistakes=0;UI.petPanel='';S.gold=100;render()};
  await p.evaluate(night);await wait(500);
  const z=await p.evaluate(()=>{const z=document.querySelector('.pr-stage .zzz'),s=document.querySelector('.pr-stage .pet-fig').getBoundingClientRect(),fig=document.querySelector('.pr-stage .pet-fig'),k=+fig.style.getPropertyValue('--k'),w=s.width,top=+fig.style.getPropertyValue('--top'),head=s.top+w*top/32,r=z.getBoundingClientRect();
    return{dark:!!document.querySelector('.pr-stage.dark'),dx:(r.left-(s.left+w/2))/(w*k/2),dy:head-r.bottom,anim:getComputedStyle(z.firstChild).animationName}});
  ok(z.dark,'asleep: the lights are off by themselves');ok(z.dx>0&&z.dx<1&&Math.abs(z.dy)<25&&z.anim==='zUp',`the Zs start at its head and drift up (${z.dx.toFixed(2)} across, ${Math.round(z.dy)}px above)`);
  ok(await p.evaluate(()=>{S.pet.light=true;S.pet.at=Date.now()-50*60000;petSim();return S.pet.mistakes===0&&!('light' in S.pet)}),'an old "light on" no longer counts as a care mistake');
  await p.click('.pt-b[data-v=snack]');await wait(120);ok(await p.evaluate(()=>S.gold===100),'asleep: nothing is bought');
  await p.emulateMedia({reducedMotion:'reduce'});ok(await p.evaluate(()=>[...document.querySelectorAll('.zzz i')].every(i=>getComputedStyle(i).animationName==='none'&&getComputedStyle(i).opacity==='1')),'less motion: three still Zs');await p.emulateMedia({reducedMotion:null});
  // the room follows the theme and the time
  ok(await p.evaluate(()=>{const u=(...a)=>roomArt(...a),s=new Set([u('day',false,[69,196,180]),u('dusk',true,[69,196,180]),u('night',true,[69,196,180]),u('night',false,[69,196,180]),u('day',false,[200,60,60])]);return s.size===5&&/^data:image\/png/.test([...s][0])}),'the room changes with the sky, the lamp and the theme');
  // shop: both kinds on one page
  await p.click('.pet-shop-b');await wait(200);const sh=await p.evaluate(()=>({h:[...document.querySelectorAll('.shop-sec h2')].map(x=>x.textContent),pet:document.querySelectorAll('[data-act=pet-buy]').length,rw:document.querySelectorAll('[data-act=rw-buy]').length,tabs:document.querySelectorAll('.shop-tabs').length,y:document.querySelector('[data-act=rw-buy]').getBoundingClientRect().bottom,end:document.querySelector('#tabs').getBoundingClientRect().top}));
  ok(sh.h.join()==='For your pet,Personal rewards'&&sh.pet===4&&sh.rw>0&&!sh.tabs&&sh.y<sh.end,'Shop: pet items and rewards together, both in view on a phone '+JSON.stringify(sh));
  await p.evaluate(()=>{S.gold=999;render()});await p.click('[data-act=pet-buy][data-id=med]');await wait(100);ok(await p.evaluate(()=>S.petBag.med===1&&S.gold===979&&UI.view==='shop'),'buying keeps you on the page');
  // quests: the timer button's icon is drawn and centred
  await p.evaluate(()=>{S.tasks=[{id:'a',title:'One',diff:'easy',children:[]},{id:'b',title:'Two',diff:'easy',children:[]}];UI.view='tasks';render()});await p.click('.tstart >> nth=0');await wait(200);await p.evaluate(()=>{UI.view='tasks';render()});
  const off=await p.evaluate(()=>[...document.querySelectorAll('.tstart,.tstop')].map(x=>{const a=x.getBoundingClientRect(),s=x.querySelector('svg').getBoundingClientRect();return Math.hypot(s.x+s.width/2-a.x-a.width/2,s.y+s.height/2-a.y-a.height/2)}));
  ok(off.length===2&&off.every(d=>d<=.6)&&await p.locator('.tstop').count()===1,'start and stop are drawn icons in the middle of their button '+off.map(x=>x.toFixed(2)));
  ok(await p.locator('.home-plan,.pet-home').count()===0,'phone: no big-window parts');await p.context().close();
  // big window
  const w=await open({w:2000,h:1167});
  ok(await w.locator('.pet-tabs').count()===0&&await w.locator('.pr-stats').count()===1&&await w.locator('.pet-panel').count()===2,'big window: meters, status and album all at once');
  ok(await w.evaluate(()=>{const s=document.querySelector('.pr-stage').getBoundingClientRect();return s.width<=parseFloat(getComputedStyle(document.querySelector('.pr-stage')).getPropertyValue('--px'))*320}),'big window: the room picture fills its card');
  await w.evaluate(()=>{const t=dkey();S.events=[{id:'e1',title:'Gym',date:t,start:600,end:660}];S.tasks=[{id:'a',title:'One',diff:'easy',children:[]}];S.pet.poop=1;S.pet.joy=2;S.pet.patAt=0;UI.view='home';save();render()});await wait(300);
  const hm=await w.evaluate(()=>{const c=[...document.querySelector('.home').children].map(x=>x.getBoundingClientRect());return{n:c.length,row:new Set(c.map(r=>Math.round(r.top))).size,used:(c[c.length-1].right-c[0].left)/(innerWidth-210)}});
  ok(hm.n===3&&hm.row===1&&hm.used>.9,'Home uses the whole big window in three columns '+JSON.stringify(hm));
  await w.click('.hp-row .pl-ck');await wait(300);ok(await w.evaluate(()=>!!(S.events[0].done||{})[dkey()]&&UI.view==='home'),"today's plan: tick a task on Home");
  await w.click('.home .tcheck');await wait(300);ok(await w.evaluate(()=>S.tasks[0].done&&!document.querySelector('.home .tree li')),'quests: tick one on Home and it leaves the list');
  await w.click('.pet-home .poop-b');await wait(150);await w.click('.pet-home .pet-fig');await wait(150);ok(await w.evaluate(()=>S.pet.poop===0&&S.pet.joy===3&&UI.view==='home'),'the room on Home: clean up and pet it there');
  await w.click('.home .add-row[data-act=pl-add]');await wait(300);await w.keyboard.type('Read');await w.keyboard.press('Enter');await wait(400);ok(await w.evaluate(()=>S.events.some(e=>e.title==='Read'&&e.date===dkey())&&!!document.querySelector('.hp-card')?.textContent.includes('Read')),'plan something from Home');
  await w.setViewportSize({width:1200,height:800});await wait(300);ok(await w.locator('.home-plan').count()===0&&await w.locator('.home>div').count()===2,'making the window smaller goes back to two columns');
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
