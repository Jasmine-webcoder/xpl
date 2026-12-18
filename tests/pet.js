// v39 focus pet: hatch, decay, sleep, poop/sickness, shop + feed, levels/stages, give up, strict focus, missed days, pause, revive, album, game, reminders, sync
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(8792),db=H.makeDB(),errs=[];
let p=await H.device(b,db,{errs,signedIn:true,w:390,h:844,touch:true});p.on('dialog',d=>d.accept());await p.goto('http://localhost:8792/');await wait(700);await p.evaluate(()=>{S.petSeen=1;S.petV=2;save();render()});
ok(await p.locator('.pet-card.pet-new').count()===1,'Home: "Hatch your focus pet" card');
await p.click('.pet-card');await wait(250);
ok(await p.locator('.egg-b').count()===10,'pet page: 10 eggs to pick');
const fit=await p.evaluate(()=>{const r=document.querySelector('.egg-row').getBoundingClientRect(),c=document.querySelector('.pet-pick').getBoundingClientRect();return r.right<=c.right+1&&document.documentElement.scrollWidth<=innerWidth});ok(fit,'egg picker fits the phone width');
await p.click('.egg-b[data-v=moth]');await p.fill('#pet-name','Luna');await p.click('[data-act=pet-new]');await wait(250);
let s=await p.evaluate(()=>({sp:S.pet.species,n:S.pet.name,h:S.pet.hatched}));ok(s.sp==='moth'&&s.n==='Luna'&&!s.h,'egg chosen and named: '+JSON.stringify(s));
await p.evaluate(()=>petFocus(4,true,null));ok(await p.evaluate(()=>!S.pet.hatched),'a 4-minute round does not hatch it');
await p.evaluate(()=>petFocus(5,true,null));ok(await p.evaluate(()=>!!S.pet.hatched&&S.pet.xp===5),'a 5-minute round hatches it (and counts as XP)');
// decay (never asleep: bedtime = wake time)
const dec=await p.evaluate(()=>{S.settings.pet={...PS(),bed:600,wake:600};const pt=S.pet;Object.assign(pt,{full:4,joy:4,hungerT:0,joyT:0,poopT:0,poop:0,at:Date.now()-8*HR});petSim();return{f:pt.full,j:pt.joy,poop:pt.poop}});
ok(dec.f===2&&dec.j===2&&dec.poop===1,'8 hours awake: −2 fullness, −2 joy, 1 poop '+JSON.stringify(dec));
const slp=await p.evaluate(()=>{S.settings.pet={...PS(),bed:0,wake:1439};const pt=S.pet;Object.assign(pt,{full:4,joy:4,hungerT:0,joyT:0,at:Date.now()-8*HR});petSim();return{f:pt.full,j:pt.joy}});
ok(slp.f===4&&slp.j===4,'8 hours asleep: nothing drops');
const sick=await p.evaluate(()=>{S.settings.pet={...PS(),bed:600,wake:600};const pt=S.pet;Object.assign(pt,{full:4,joy:4,hungerT:0,joyT:0,poop:1,poopSince:Date.now()-8.1*HR,poopT:0,sick:false,at:Date.now()-20*60000,marks:{}});const m=petSim().msgs;return{sick:pt.sick,m}});
ok(sick.sick&&sick.m.some(x=>/sick/.test(x)),'poop left 8 hours: it gets sick');
// shop + feed + medicine
await p.evaluate(()=>{S.gold=500;S.petBag={};UI.view='shop';UI.shopTab='pet';render()});await wait(200);
await p.click('[data-act=pet-buy][data-id=meal]');await wait(150);ok(await p.evaluate(()=>S.gold===488&&S.petBag.meal===1),'Pet shop: buying a meal costs 12 gold, goes in the bag');
await p.click('#utoast button');await wait(150);ok(await p.evaluate(()=>S.gold===500&&!S.petBag.meal),'Undo gives the gold back');
for(const id of ['meal','snack','med'])await p.click(`[data-act=pet-buy][data-id=${id}]`),await wait(80);
ok(await p.locator('[data-act=pet-buy][data-id=crown]').count()===0,'no hats in the shop');
await p.evaluate(()=>{UI.view='pet';UI.petPanel='feed';S.pet.full=1;S.pet.acting=null;render()});await wait(200);
await p.click('[data-act=pet-eat][data-v=meal]');await wait(150);ok(await p.evaluate(()=>S.pet.full===3&&!S.petBag.meal),'feeding a meal: +2 fullness');
await p.evaluate(()=>{S.pet.full=4;S.petBag.meal=1;render()});await p.click('[data-act=pet-eat][data-v=meal]');await wait(150);ok(await p.evaluate(()=>S.petBag.meal===1),'too full: the meal is refused');
await p.click('[data-act=pet-med]');await wait(150);ok(await p.evaluate(()=>!S.pet.sick&&!S.petBag.med),'medicine cures it');
await p.evaluate(()=>{S.pet.poop=2;S.pet.poopSince=Date.now();render()});await p.click('[data-act=pet-clean]');await wait(100);ok(await p.evaluate(()=>S.pet.poop===0),'clean removes the poop');
// levels and stages
const lv=await p.evaluate(()=>{const o=[];petFocus(200,true,null);o.push([petLevel(S.pet.xp).level,petStage(S.pet)]);petFocus(1000,true,null);o.push([petLevel(S.pet.xp).level,petStage(S.pet)]);petFocus(1200,true,null);o.push([petLevel(S.pet.xp).level,petStage(S.pet),S.pet.form]);return o});
ok(lv[0][1]===2&&lv[1][1]===3&&lv[2][1]===4&&lv[2][2],'stages: Child at Lv5+, Teen at Lv12+, Adult at Lv20 with a form '+JSON.stringify(lv));
// give up
const gu=await p.evaluate(()=>{S.pet.joy=3;const t=T();t.mode='pomo';t.phase='work';t.running=true;t.startedAt=Date.now()-3*60000;t.acc=0;t.duration=25*60000;timerStop();const e=(S.log[dkey()]||[]).filter(x=>x.type==='focus').pop();return{ok:e.ok,min:e.minutes,joy:S.pet.joy}});
ok(gu.ok===false&&gu.min===3&&gu.joy===2,'stopping a Pomodoro early: a broken star, −1 joy');
// strict focus
const strict=async on=>p.evaluate(on=>{S.settings.pet={...PS(),strict:on};const t=T();t.mode='countdown';t.running=true;t.startedAt=Date.now()-2*60000;t.acc=0;t.duration=30*60000;const n0=(S.log[dkey()]||[]).filter(x=>x.type==='focus').length;
  Object.defineProperty(document,'hidden',{get:()=>true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));if(petHidAt)petHidAt-=11000;
  Object.defineProperty(document,'hidden',{get:()=>false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));
  const l=(S.log[dkey()]||[]).filter(x=>x.type==='focus');return{running:S.timer.running,added:l.length-n0,ok:l.length?l[l.length-1].ok:null}},on);
let st=await strict(true);ok(!st.running&&st.added===1&&st.ok===false,'Strict: away 11 s → the round fails '+JSON.stringify(st));
st=await strict(false);ok(st.running&&st.added===0,'Gentle: away 11 s → the round keeps going');
await p.evaluate(()=>timerReset());
// missed days
const md=await p.evaluate(()=>{const pt=S.pet;S.settings.pet={...PS(),die:3,paused:false};const t=dkey();for(let i=1;i<=6;i++)delete S.log[addDays(t,-i)];
  Object.assign(pt,{hatched:Date.now()-10*864e5,checkedThrough:addDays(t,-2),miss:0,hp:4,at:Date.now()});petSim();const a={miss:pt.miss,hp:pt.hp,left:petDaysLeft(pt)};
  pt.checkedThrough=addDays(t,-4);pt.miss=0;petSim();a.dead=!!pt.dead;a.album=(S.petAlbum||[]).length;return a});
ok(md.miss===1&&md.hp===3,'1 missed day: −1 health '+JSON.stringify(md));
ok(md.dead&&md.album===1,'3 missed days in a row with "3 days": it passes away, into the album');
await p.evaluate(()=>{UI.view='pet';render()});await wait(200);
ok(await p.locator('[data-act=pet-revive]').count()===0&&await p.locator('[data-act=pet-again]').count()===1,'passed away: a gravestone and "Hatch a new egg", no revive');
await p.evaluate(()=>{S.pet.dead=null;S.pet.hp=1;S.petAlbum=[];render()});
const nv=await p.evaluate(()=>{const pt=S.pet,t=dkey();S.settings.pet={...PS(),die:0};pt.checkedThrough=addDays(t,-6);pt.miss=0;pt.hp=4;petSim();return{dead:!!pt.dead,miss:pt.miss,hp:pt.hp}});
ok(!nv.dead&&nv.miss===5&&nv.hp>=1,'"Never": misses pile up but it never passes away '+JSON.stringify(nv));
const warn=await p.evaluate(()=>{const pt=S.pet;S.settings.pet={...PS(),die:7};pt.miss=5;for(const e of S.log[dkey()]||[])if(e.type==='focus')e.ok=false;render();return{left:petDaysLeft(pt),txt:(document.querySelector('.pc-warn')||{}).textContent||''}});
ok(warn.left===2&&/2 days left/.test(warn.txt),'warning: "2 days left" '+warn.txt.trim());
const pz=await p.evaluate(()=>{const pt=S.pet;S.settings.pet={...PS(),paused:true,bed:600,wake:600};pt.full=4;pt.at=Date.now()-12*HR;pt.checkedThrough=addDays(dkey(),-5);pt.miss=0;petSim();return{f:pt.full,miss:pt.miss}});
ok(pz.f===4&&pz.miss===0,'Pause: nothing drops, no missed days');
await p.evaluate(()=>{S.settings.pet={...PS(),paused:false,die:7};S.pet.miss=0;save()});
// album stars
await p.evaluate(()=>{UI.petPanel='album';UI.albumTab='stars';UI.petRange='day';render()});await wait(200);
const stars=await p.locator('.album .star-b').count(),want=await p.evaluate(()=>(S.log[dkey()]||[]).filter(e=>e.type==='focus').length);
ok(stars===want&&stars>0,`album: one star per focus round today (${stars})`);
for(const r of ['week','month','year']){await p.click(`[data-act=pet-range][data-v=${r}]`);await wait(100)}ok(await p.locator('.album .al-row').count()>=1,'album: week, month and year views');
await p.click('[data-act=pet-atab][data-v=pets]');await wait(100);ok(await p.locator('.album .al-pet').count()>=1,'album: pets list');
await p.screenshot({path:__dirname+'/pet-album.png',fullPage:true});
// game
await p.evaluate(()=>{S.settings.pet={...PS(),bed:600,wake:600};S.pet.acting=null;S.pet.games={d:'',n:0};UI.petPanel='';render()});await p.click('[data-act=pet-play]');await wait(500);
ok(await p.locator('.pg-c').count()===1,'Play opens the star game');
const cb=await p.locator('.pg-c').boundingBox();for(let i=0;i<10;i++){await p.mouse.move(cb.x+cb.width*(i%2?.25:.75),cb.y+cb.height-20);await wait(1050)}await wait(500);
ok(await p.locator('#pg-again:not(.hidden)').count()===1&&(await p.textContent('#pg-msg')).length>5,'after 10 s it ends with a result: '+await p.textContent('#pg-msg'));
await p.screenshot({path:__dirname+'/pet-game.png'});
await p.click('[data-close]');await wait(150);
// reminders + sync
const rem=await p.evaluate(()=>{S.pet.full=1;S.pet.hungerT=0;S.pet.at=Date.now();return buildSchedule(Date.now()).filter(x=>/^pet-/.test(x.tag)).map(x=>x.tag)});
ok(rem.includes('pet-hungry'),'reminders include "is hungry" '+rem.join(','));
ok(await p.evaluate(()=>{const c=JSON.parse(packState().core.json);return!!c.pet&&!!c.petBag&&c.pet.name==='Luna'}),'the pet is part of the synced data');
// strict/gentle and other settings save
await p.evaluate(()=>settingsSheet());await wait(250);await p.selectOption('select[name=pdie]','5');await p.selectOption('select[name=pfm]','1');await p.click('.sheet .acts button[value=ok]');await wait(200);
ok(await p.evaluate(()=>PS().die===5&&PS().strict===true),'Settings → Pet saves "5 days" and Strict');
// theme check: light theme pet room
await p.evaluate(()=>{S.settings.theme='porcelain';UI.view='pet';render()});await wait(300);await p.screenshot({path:__dirname+'/pet-light.png'});
ok(errs.length===0,'no errors '+errs.join(' | '));
await b.close();srv.close()})();
