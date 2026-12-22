// v65–v68: Honkai: Star Rail cat cakes and chimeras as pets: 45 critters drawn at 32×32 in every stage, mood, frame and form;
// every eye drawn by the app (open and shut match), chimeras on four legs;
// mystery eggs that roll one you haven't raised yet and reveal it on hatching; the Collection in the album
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  // ---- the art
  const p=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1280,h:860});await p.goto(H.URL);await wait(900);
  const r=await p.evaluate(()=>{const bad=[],grids={};let n=0;
    for(const sp of HSR_KEYS){for(const stage of [0,1,2,3,4])for(const form of [null,'bright','scruffy'])for(const mood of Object.keys(HSR_FRAMES))for(const f of new Set(HSR_FRAMES[mood]))for(const crack of stage?[0]:[0,2,4]){
        const g=hsrDraw(sp,stage,form,mood,crack,f),px=g.filter(Boolean).length;n++;if(g.length!==HSR_N*HSR_N||px<HSR_N*HSR_N*(stage===1?.065:.1))bad.push([sp,stage,form,mood,f,px].join('/'))}
      grids[sp]=hsrDraw(sp,4,null,'normal',0,'n')}
    const same=[];for(let i=0;i<HSR_KEYS.length;i++)for(let j=i+1;j<HSR_KEYS.length;j++){const a=grids[HSR_KEYS[i]],c=grids[HSR_KEYS[j]];let d=0;for(let k=0;k<HSR_N*HSR_N;k++)if(a[k]!==c[k])d++;if(d<HSR_N*HSR_N*.054)same.push(HSR_KEYS[i]+'~'+HSR_KEYS[j]+':'+d)}
    const eggs=new Set(HSR_KEYS.map(k=>petArt(k,0,null,'egg').u));
    const cakes=HSR_KEYS.filter(k=>HSR[k].t==='cake').length,chims=HSR_KEYS.filter(k=>HSR[k].t==='chim').length;
    // closed eyes really cover each critter's eyes; the jelly squash and stretch keep it inside the frame
    const shut=HSR_KEYS.filter(k=>{const o=hsrDraw(k,4,null,'normal',0,'n'),c=hsrDraw(k,4,null,'sleep',0,'n');let d=0;
      for(const e of HSR_ART[k].e.filter(Boolean))for(let y=Math.floor(e[1]-e[3]);y<=e[1]+e[3];y++)for(let x=Math.floor(e[0]-e[2]);x<=e[0]+e[2];x++)if(o[y*HSR_N+x]!==c[y*HSR_N+x])d++;return d<Math.max(4,HSR_N*HSR_N/460)});
    const clipped=HSR_KEYS.filter(k=>['q','t','l','r'].some(f=>{const g=hsrDraw(k,4,null,'normal',0,f);const N=HSR_N;for(let y=0;y<N;y++)if(g[y*N]&&g[y*N+N-1])return true;return g.slice(0,N).filter(Boolean).length>30}));
    // the pictures have no eyes of their own (the app draws them), every eye has a colour, and chimeras stand on four legs (wider than tall)
    const eyeless=HSR_KEYS.filter(k=>HSR_ART[k].e.some(e=>e&&!/^[0-9a-f]{6}$/.test(e[4])));
    const feet=g=>{const N=HSR_N;let b=0;g.forEach((c,i)=>{if(c)b=Math.max(b,Math.floor(i/N))});let best=0;for(let y=b-6;y<b;y++){let n=0,on=false;for(let x=0;x<N;x++){const c=!!g[y*N+x];if(c&&!on)n++;on=c}best=Math.max(best,n)}return best};
    const upright=HSR_KEYS.filter(k=>HSR[k].t==='chim').filter(k=>{const b=HSR_ART[k].b;return !(b==='four-legged picture'||b==='four-legged picture, recoloured')});
    return{N:HSR_N,eyeless,upright,shut,clipped,n,bad,same,eggs:eggs.size,cakes,chims,kinds:['trash','honey','dumpling','figstew','dux'].map(k=>PET_SP[k].kind),top:petArt('honey',4,null,'normal').top}});
  ok(r.cakes===28&&r.chims===17,'45 critters: 28 cat cakes and 17 chimeras');
  ok(r.eyeless.length===0,'every eye has its critter\'s colour '+r.eyeless.join(' '));
  ok(r.upright.length===0,'every chimera stands on four legs (its official four-legged picture, or General Doe-Eyes recoloured to it) '+r.upright.join(' '));
  ok(r.bad.length===0,'every critter draws at '+r.N+'×'+r.N+' in every stage, form, mood and frame ('+r.n+' drawings) '+r.bad.slice(0,4).join(' '));
  ok(r.same.length===0,'every adult looks different '+r.same.slice(0,4).join(' '));
  ok(r.shut.length===0,'closed eyes cover the eyes on every critter '+r.shut.join(' '));
  ok(r.clipped.length===0,'the jelly squash, stretch and sway stay inside the frame '+r.clipped.join(' '));
  ok(/'pets-art\.js'/.test(require('fs').readFileSync(__dirname+'/../sw.js','utf8')),'the pictures (pets-art.js) are in the offline cache');
  ok(r.eggs===1,'every egg looks the same (a mystery egg gives nothing away)');
  ok(JSON.stringify(r.kinds)===JSON.stringify(['Cat cake · Trailblazer','Cat cake · Aventurine','Cat cake · Dan Heng','Chimera · Mydei','Chimera · Cerydra']),'each shows its character '+r.kinds.join(', '));
  ok(r.top>0&&r.top<32,'the art reports its top row in 32-pixel units, for the hunger bubble ('+r.top+')');
  // ---- mystery eggs: something you haven't raised yet, then anything once you have them all
  const roll=await p.evaluate(()=>{const keep=HSR_KEYS.slice(0,44);S.petAlbum=keep.map((k,i)=>({id:'a'+i,name:HSR[k].name,species:k,born:1,hatched:2,died:3,cause:'missed',level:1,stage:1,focusMin:0}));S.pet=null;
    const a=new Set();for(let i=0;i<40;i++)a.add(petRoll());const left=[...a];
    S.petAlbum.push({id:'z',name:'x',species:HSR_KEYS[44],born:1,hatched:2,died:3,cause:'missed',level:1,stage:1,focusMin:0});const b=new Set();for(let i=0;i<200;i++)b.add(petRoll());return{left,all:b.size}});
  ok(roll.left.length===1&&roll.left[0]==='sesamepaste','with 44 raised, the egg is always the one left ('+roll.left+')');
  ok(roll.all>20,'with all 45 raised, it can be any of them ('+roll.all+' different in 200 rolls)');
  await p.context().close();
  for(const ph of [true,false]){const tag=ph?'phone':'desktop';
    const q=await H.device(b,H.makeDB(),ph?{errs,signedIn:true,w:390,h:844,touch:true,scale:2}:{errs,signedIn:true,w:1280,h:860});await q.goto(H.URL);await wait(900);
    await q.evaluate(()=>{S.petSeen=1;S.petV=2;S.pet=null;S.petAlbum=[{id:'o',name:'Old Pup',species:'pup',born:Date.now()-9e8,hatched:Date.now()-8e8,died:Date.now()-1e8,cause:'missed',level:6,stage:2,focusMin:300},
      {id:'t',name:'Trash Cake',species:'trash',born:Date.now()-9e8,hatched:Date.now()-8e8,died:Date.now()-2e8,cause:'missed',level:9,stage:2,focusMin:400}];save();UI.view='pet';render()});await wait(300);
    ok(await q.locator('.egg-mys').count()===1&&/2\/45 collected/.test(await q.textContent('.egg-mys')),tag+': no pet: a mystery egg card, "2/45 collected"');
    await q.click('[data-act=pet-new]');await wait(300);
    const egg=await q.evaluate(()=>({sp:S.pet.species,name:S.pet.name,hidden:!document.querySelector('.pet-pg').textContent.includes(PET_SP[S.pet.species].name)}));
    ok(egg.name==='Mystery egg'&&egg.hidden&&!['trash'].includes(egg.sp),tag+': the egg is a "Mystery egg" and its species stays hidden '+JSON.stringify(egg));
    await q.evaluate(()=>{petFocus(6,true);document.querySelectorAll('.toast').forEach(t=>t.remove())});await wait(1200);
    const hat=await q.evaluate(sp=>({name:S.pet.name,auto:S.pet.autoName,cel:[...document.querySelectorAll('.celebrate')].map(e=>e.textContent).join(' ')}),egg.sp);
    ok(hat.name===await q.evaluate(()=>PET_SP[S.pet.species].name)&&!hat.auto&&/It's .+! \(.+\)/.test(hat.cel),tag+': hatching reveals it and gives it its own name ('+hat.cel+')');
    await wait(2500);
    // the Collection
    await q.evaluate(()=>{UI.view='pet';UI.petPanel='album';UI.albumTab='col';UI.colTab='cake';render()});await wait(300);
    const col=await q.evaluate(()=>({n:document.querySelectorAll('.col-c').length,have:[...document.querySelectorAll('.col-c:not(.no) b')].map(e=>e.textContent),q:document.querySelectorAll('.col-c.no').length,
      cols:getComputedStyle(document.querySelector('.col-grid')).gridTemplateColumns.split(' ').length,fit:document.documentElement.scrollWidth<=innerWidth}));
    ok(col.n===28&&col.have.includes('Trash Cake')&&col.q===28-col.have.length,tag+': Collection → Cat cakes: 28 cards, raised ones named, the rest "???" '+JSON.stringify(col.have));
    ok(col.cols===(ph?3:5)&&col.fit,tag+': '+col.cols+' columns, fits the screen');
    if(ph){await q.locator('.col-grid').scrollIntoViewIfNeeded();await q.screenshot({path:'hsr_collection.png'})}
    await q.click('.col-c.no >> nth=0');await wait(300);
    const pk=await q.evaluate(()=>({name:(document.querySelector('.sheet .peek h3')||{}).textContent,spr:!!document.querySelector('.sheet .peek .pet-spr'),note:/Not raised yet/.test(document.querySelector('.sheet').textContent),got:petCollected().size}));
    ok(pk.name&&pk.name!=='???'&&pk.spr&&pk.note,tag+': tapping a silhouette shows that critter in colour ('+pk.name+')');
    if(ph)await q.screenshot({path:'hsr_peek.png'});
    await q.click('.sheet .btn[value=ok]');await wait(250);
    ok(await q.evaluate(n=>petCollected().size===n&&document.querySelectorAll('.col-c.no').length===28-[...document.querySelectorAll('.col-c:not(.no)')].length,pk.got),tag+': looking doesn\'t collect it');
    await q.click('[data-act=pet-ctab][data-v=chim]');await wait(250);
    ok(await q.locator('.col-c').count()===17,tag+': Chimeras: 17 cards');
    await q.click('[data-act=pet-atab][data-v=pets]');await wait(250);
    ok(/Old Pup/.test(await q.textContent('.album'))&&/Trash Cake/.test(await q.textContent('.album')),tag+': the Pets tab still lists the old puppy and the cat cake');
    if(ph){await q.evaluate(()=>{UI.petPanel='';S.pet.xp=900;S.pet.hatched=Date.now()-9*864e5;S.settings.pet={...PS(),bed:0,wake:0};render()});await wait(400);await q.screenshot({path:'hsr_room.png'})}
    await q.context().close()}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
