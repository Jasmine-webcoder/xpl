// v51 pets (puppy, bunny, frog, owl, penguin, axolotl, baby dragon...): since v65 they're not offered for new eggs, but existing ones still draw in every stage and mood
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve(8765);const b=await chromium.launch();let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 for(const [w,h,n] of [[390,844,'phone'],[1280,800,'desk']]){const errs=[];const p=await H.device(b,H.makeDB(),{signedIn:true,errs,w,h,touch:w<500});await p.goto(H.URL);await wait(1000);
  await p.evaluate(()=>{S.petSeen=1;S.petV=2;S.pet=null;save();UI.view='pet';render()});await wait(250);
  // an existing puppy (from before v65) still lives on
  await p.evaluate(()=>{S.pet=newPet('pup');save();render()});await wait(200);
  let s=await p.evaluate(()=>({sp:S.pet.species,n:S.pet.name}));ok(s.sp==='pup'&&s.n==='Pup',n+': an existing puppy egg named Pup '+JSON.stringify(s));
  // hatch it and look at its room and the Home card
  await p.evaluate(()=>{S.settings.pet={bed:0,wake:0};S.pet.hatched=Date.now()-3*864e5;S.pet.xp=60;save();render()});await wait(250);
  ok(await p.evaluate(()=>{const f=document.querySelector('.pr-stage .pet-fig');return!!f&&/Pup/.test(f.getAttribute('aria-label'))}),n+': the puppy shows in its room');
  await p.evaluate(()=>{UI.view='home';render()});await wait(250);
  ok(await p.evaluate(()=>{const c=document.querySelector('.pet-card');return!!c&&/Pup/.test(c.textContent)&&!!c.querySelector('.pet-spr')}),n+': the Home card shows Pup');
  ok(errs.length===0,n+': no errors '+errs.join(' | '));
  if(w<500){    await p.evaluate(()=>{S.pet=newPet('pup');S.pet.hatched=Date.now()-9*864e5;S.pet.xp=420;S.pet.full=4;S.pet.joy=4;S.pet.hp=4;render()});await wait(400);await p.screenshot({path:'pets51_room.png'});
    await p.evaluate(()=>{UI.view='home';render()});await wait(300);await p.screenshot({path:'pets51_home.png'})}
  await p.close()}
 // the art itself
 const p=await H.device(b,H.makeDB(),{signedIn:true,errs:[],w:800,h:600});await p.goto(H.URL);await wait(800);
 const r=await p.evaluate(()=>{const sps=Object.keys(PET_SP).filter(k=>!isHsr(k)),moods=Object.keys(PET_FRAMES),bad=[],grids={},has={};
  for(const sp of sps){for(const stage of [0,1,2,3,4])for(const form of [null,'bright','scruffy'])for(const mood of moods)for(const f of new Set(PET_FRAMES[mood]))for(const crack of stage?[0]:[0,2,4]){
      try{const g=petDraw(sp,stage,form,mood,crack,f);const n=g.filter(Boolean).length;if(g.length!==1024||n<60)bad.push([sp,stage,form,mood,f,n].join('/'))}catch(e){bad.push([sp,stage,mood,f,e.message].join('/'))}}
    grids[sp]=petDraw(sp,4,null,'normal',0,'n');
    const cols=m=>new Set(petDraw(sp,4,null,m,0,'n'));has[sp]={sick:cols('sick').has('#9ed8f7'),angry:cols('angry').has('#ff3f55'),sad:cols('sad').has('#7fd4ff')}}
  let same=[];for(let i=0;i<sps.length;i++)for(let j=i+1;j<sps.length;j++){const a=grids[sps[i]],c=grids[sps[j]];let d=0;for(let k=0;k<1024;k++)if(a[k]!==c[k])d++;if(d<150)same.push(sps[i]+'~'+sps[j]+':'+d)}
  const beak=['owl','peng'].every(sp=>grids[sp].includes('#ffa63d'));
  return{n:sps.length,bad,same,has,beak}});
 ok(r.n===10&&r.bad.length===0,'every pet draws in every stage, form, mood and frame ('+r.n+' species) '+r.bad.slice(0,5).join(' '));
 ok(r.same.length===0,'each adult looks different from the others '+r.same.join(' '));
 ok(Object.values(r.has).every(h=>h.sick&&h.angry&&h.sad),'every pet gets the ice bag, the anger mark and tears '+JSON.stringify(r.has));
 ok(r.beak,'the owl and the penguin have orange beaks');
 await b.close();srv.close();process.exitCode=fails?1:0})();
