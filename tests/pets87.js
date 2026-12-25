// v87: collecting without losing a pet: mystery eggs in the Shop, resting pets, switching, and two devices doing it at once
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const start=()=>{S.settings.pet={...PS(),bed:0,wake:0};S.gold=1000;S.petAlbum=[];S.pets=[];S.petBag={};S.eggsGot=0;S.pet=newPet('redbean','Bean');S.pet.hatched=Date.now()-3*864e5;S.pet.xp=900;S.pet.full=3;S.pet.joy=2;UI.petPanel='';UI.albumTab='';UI.view='shop';save();render()};
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  const p=await H.device(b,H.makeDB(),{errs,signedIn:true,w:390,h:844,touch:true});await p.goto(H.URL);await wait(900);await p.evaluate(start);await wait(200);
  const buy='[data-act=pet-buy][data-id=egg]',S_=f=>p.evaluate(f);
  // buying
  ok(/100/.test(await p.textContent(buy)),'the first egg costs 100');
  await p.click(buy);await wait(150);ok(await S_(()=>S.gold===900&&petEggs().length===1&&S.pets.length===1)&&/125/.test(await p.textContent(buy)),'bought: it waits in the bag, the next costs 125');
  await p.click('#utoast button');await wait(150);ok(await S_(()=>S.gold===1000&&!S.pets.length)&&/100/.test(await p.textContent(buy)),'Undo gives back the gold and the price');
  await p.click(buy);await wait(120);
  ok(await S_(()=>S.pet.name==='Bean'&&!S.pets[0].hatched),'the egg waits: your pet stays with you');
  await S_(()=>{S.gold=50;render()});ok(await p.locator(buy).isDisabled(),'not enough gold: the button is off');
  // hatching from the Album
  await S_(()=>{UI.view='pet';render()});ok(await p.textContent('.pet-tabs .tab-n')==='1','the Album tab shows an egg is waiting');
  await p.click('.pet-tabs [data-v=album]');await wait(120);await p.click('[data-act=pet-hatch]');await wait(200);
  await p.fill('.sheet [name=name]','Dot');await p.press('.sheet [name=name]','Enter');await wait(250);
  ok(await S_(()=>!S.pet.hatched&&S.pet.species!=='redbean'&&S.pets.length===1&&S.pets[0].name==='Bean'),'hatching: the egg takes the room, Bean rests');
  await S_(()=>{petFocus(25,true,null);document.querySelectorAll('.celebrate').forEach(e=>e.remove());render()});await wait(150);
  ok(await S_(()=>!!S.pet.hatched&&S.pet.name==='Dot'&&S.pets[0].xp===900&&petCollected().size===2),'it hatches after a focus round, with its name: 2 collected; Bean gets no XP while resting');
  // resting: a month goes by
  const r=await S_(()=>{const m=30*864e5,x=S.pets[0];x.poop=1;x.poopSince=x.at-3600000;x.at-=m;x.poopSince-=m;x.checkedThrough=addDays(x.checkedThrough,-30);UI.view='pet';UI.petPanel='album';render();return{full:x.full,joy:x.joy}});
  await p.click('[data-act=pet-bring]');await wait(200);
  const bk=await S_(()=>{petSim();const x=S.pet;return{n:x.name,full:x.full,joy:x.joy,sick:x.sick,miss:x.miss,dead:!!x.dead,rest:S.pets.map(q=>q.name).join(),ago:(Date.now()-x.poopSince)/3600000}});
  ok(bk.n==='Bean'&&bk.full===r.full&&bk.joy===r.joy&&!bk.sick&&!bk.miss&&!bk.dead&&Math.abs(bk.ago-1)<.1&&bk.rest==='Dot','a month of rest: no hunger, no sickness, no missed days '+JSON.stringify(bk));
  // every egg is a pet you don't have, until there are none left
  const all=await S_(()=>{S.gold=99999;const prices=[];let n=0;while(eggsLeft()&&n++<40){prices.push(petCost(petItem('egg')));petBuy('egg');petSwitch(petEggs()[0]);S.pet.hatched=Date.now()}UI.view='shop';render();
    return{prices,got:petCollected().size,total:HSR_KEYS.length,kinds:new Set(petMine().map(x=>x.species)).size,ids:new Set(petMine().map(x=>x.id)).size,len:petMine().length}});
  ok(all.got===all.total&&all.kinds===all.total&&all.len===all.total&&all.ids===all.total,'eggs complete the collection, never a double '+JSON.stringify(all));
  ok(all.prices.every((x,i)=>!i||x-all.prices[i-1]===25),'each egg costs 25 more than the last');
  ok(await p.locator(buy).isDisabled()&&/every pet/.test(await p.textContent('.pet-goods')),'all collected: the Shop says so and sells no more');
  // Album
  await S_(()=>{UI.view='pet';UI.petPanel='album';UI.albumTab='';render()});ok(await p.locator('[data-act=pet-bring]').count()===all.total-1&&/With you now/.test(await p.textContent('.album')),'the Album lists every pet, each one tap away');
  ok(await S_(()=>document.documentElement.scrollWidth<=innerWidth),'nothing sticks out');
  // a pet that passes away: the resting ones are still there
  await S_(()=>{petDie(S.pet,'missed',Date.now(),[]);render()});await wait(100);
  const nm=await S_(()=>S.pets[0].name),n0=await S_(()=>S.pets.length);await p.locator('[data-act=pet-bring]').first().click();await wait(150);
  ok(await S_(()=>S.pet.name)===nm&&await S_(()=>S.pets.length)===n0-1&&await S_(()=>S.pets.every(x=>!x.dead)&&petCollected().size===HSR_KEYS.length),'after one passes away you can bring a resting pet instead, and it still counts as collected');
  ok(await S_(()=>{S.pet=null;UI.view='pet';render();return !!document.querySelector('[data-act=pet-new]')&&!!document.querySelector('[data-act=pet-bring]')}),'no pet with you: a free egg or a resting pet');
  // merging: a switch on one device, a feeding on the other
  const m=await S_(()=>{const X=o=>({id:'x',name:'X',xp:10,full:1,...o}),Y=o=>({id:'y',name:'Y',xp:5,full:4,...o}),B={pet:X(),pets:[Y()],eggsGot:1,gold:0};
    return{a:mergeStates(B,{...B,pet:Y(),pets:[X()]},{...B,pet:X({full:3,xp:35}),pets:[Y()]}),c:mergeStates(B,{...B,pet:X({full:3}),pets:[Y()]},{...B,pet:Y(),pets:[X()]}),
      e:mergeStates(B,{...B,pets:[Y(),{id:'e1'}],eggsGot:2},{...B,pets:[Y(),{id:'e2'}],eggsGot:3}),
      d:mergeStates(B,{...B,pet:{id:'z',name:'Z',xp:0},pets:[Y(),X()]},{...B,pet:X({xp:40})}),
      o:mergeStates({pet:X()},{pet:X({xp:12})},{pet:X({xp:15})})}});
  for(const k of ['a','c'])ok(m[k].pet.id==='y'&&m[k].pet.full===4&&m[k].pets.length===1&&m[k].pets[0].id==='x'&&m[k].pets[0].full===3,`two devices (${k}): the switch wins, the feeding is kept, no pet is lost or mixed`);
  ok(m.a.pets[0].xp===35,'focus time from the other device goes to the right pet');
  ok(m.e.pets.map(x=>x.id).sort().join()==='e1,e2,y'&&m.e.eggsGot===4,'eggs bought on both devices are all kept');
  ok(m.d.pet.id==='z'&&m.d.pets.map(x=>x.id).sort().join()==='x,y'&&m.d.pets.find(x=>x.id==='x').xp===40,'a new egg here and focus there: all three pets are kept');
  ok(m.o.pet.xp===17&&m.o.pets.length===0,'data from before v87 merges as before');
  await p.context().close();
  // two devices on one account
  const db=H.makeDB(),A=await H.device(b,db,{errs,signedIn:true});await A.goto(H.URL);await wait(900);await A.evaluate(start);await A.evaluate(()=>{petBuy('egg');save();return requestSync({manual:true})});
  const B=await H.device(b,db,{errs,signedIn:true});await B.goto(H.URL);await wait(900);await B.evaluate(()=>requestSync({pull:true}));
  await A.evaluate(()=>{const e=petEggs()[0];e.name='New';petSwitch(e);return requestSync({pull:true})});await B.evaluate(()=>requestSync({pull:true}));
  ok(await B.evaluate(()=>S.pet.name==='New'&&S.pets.length===1&&S.pets[0].name==='Bean'),'the other device shows the new egg and the resting pet');
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
