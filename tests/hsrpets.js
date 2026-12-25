// v75: the pets are the owner's cat cake pictures: four frames each (eyes open, half shut, closed, and a happy one made from the closed), blinking in the app;
// mystery eggs, the Collection, and pets whose cake was taken out turn into one that's still here (the same on every device)
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const CAKES=['snowcap','dumpling','redbean','wisteria','dozing','trash','tiramisu','sesame','icecake','honey','gravi','sundae','blueberry'],N=CAKES.length;
const PH={signedIn:true,w:390,h:844,touch:true,scale:2},DT={signedIn:true,w:1280,h:860};
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  const open=async(db,o)=>{const p=await H.device(b,db,{errs,...o});await p.goto(H.URL);await wait(800);await p.evaluate(()=>{S.settings.pet={...PS(),bed:0,wake:0};save()});return p};

  // ---- the frames themselves
  const partArt=async()=>{const p=await open(H.makeDB(),DT);
    const r=await p.evaluate(async()=>{const out={};
      for(const k of HSR_KEYS){const A=HSR_ART[k],im=new Image();im.src=A.u;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
        const n=A.n,f=[0,1,2,3].map(i=>x.getImageData(i*n,0,n,n).data),bod={l:n,r:0,t:n,b:0};
        for(let i=0;i<n*n;i++)if(f[0][i*4+3]){const X=i%n,Y=Math.floor(i/n);bod.l=Math.min(bod.l,X);bod.r=Math.max(bod.r,X);bod.t=Math.min(bod.t,Y);bod.b=Math.max(bod.b,Y)}
        const diff=(a,c)=>{let d=0,same=true,away=0;for(let i=0;i<n*n;i++){if((a[i*4+3]>0)!==(c[i*4+3]>0))same=false;
          if(Math.abs(a[i*4]-c[i*4])+Math.abs(a[i*4+1]-c[i*4+1])+Math.abs(a[i*4+2]-c[i*4+2])>60){d++;const Y=(Math.floor(i/n)-bod.t)/(bod.b-bod.t);if(Y<.33||Y>.9)away++}}return{d,same,away}};
        out[k]={w:im.width,h:im.height,n,bod,top:A.top,clear:f[0][3]===0,half:diff(f[0],f[1]),shut:diff(f[0],f[2]),hs:diff(f[1],f[2]),joy:diff(f[2],f[3])}}
      return{keys:HSR_KEYS,out,names:Object.keys(HSR).length}});
    ok(r.keys.join()===CAKES.join(),N+' pets: '+r.keys.join(', '));
    ok(r.names===45,'all 45 names stay known, for old album entries');
    ok(r.keys.every(k=>r.out[k].n===84),'all in the same chunky pixels: 84 to a cake');
    for(const k of r.keys){const o=r.out[k];
      ok(o.w===4*o.n&&o.h===o.n&&o.clear,k+': four '+o.n+'×'+o.n+' frames on a see-through background');
      if(k==='honey')ok([o.half,o.shut,o.joy].every(d=>d.d===0),k+': the same face every time, as drawn: its sunglasses hide the eyes');
      else ok([o.half,o.shut,o.hs].every(d=>d.d>50),k+': open, half shut and closed all differ ('+[o.half,o.shut,o.hs].map(d=>d.d).join(', ')+' pixels)');
      if(k!=='honey')ok(o.joy.d>=20&&o.joy.d<130,k+': happy, its eye lines turn up ('+o.joy.d+' pixels)');
      ok([o.half,o.shut,o.joy].every(d=>d.same&&d.away===0),k+': only the face changes, so nothing else flickers');
      ok(o.bod.b===o.n-1&&o.bod.l>=0&&o.bod.r<o.n&&Math.abs(o.top-o.bod.t/o.n)<.01,k+': stands on the bottom edge and fits its frame')}
    ok(/'pets-art\.js'/.test(require('fs').readFileSync(__dirname+'/../sw.js','utf8')),'the pictures are in the offline cache');
    // the egg gives nothing away; a stone shows for any pet there has ever been
    const st=await p.evaluate(()=>({egg:petFig({id:'a',species:'gravi',name:'E'}).includes(petStill('egg')),none:petFig(null,{mood:'egg'}).includes(petStill('egg')),
      stone:Object.keys(PET_SP).every(k=>petFig({id:'a',species:k,name:'E',hatched:1,xp:0,dead:{at:1}}).includes(petStill('dead',0,PET_SP[k].c))),n:Object.keys(PET_SP).length,cr:petStill('egg',4)!==petStill('egg')}));
    ok(st.egg&&st.none&&st.cr,'every egg looks the same, and cracks');ok(st.stone&&st.n===55,'all '+st.n+' pets there have ever been can still have a stone');
    // eggs: one you haven't raised yet, then any
    const roll=await p.evaluate(()=>{const e=k=>({id:k,name:k,species:k,born:1,hatched:2,died:3,cause:'missed',level:1,stage:1,focusMin:0});S.pet=null;S.petAlbum=[e('latte'),e('pup'),...HSR_KEYS.filter(k=>k!=='gravi').map(e)];
      const a=new Set();for(let i=0;i<40;i++)a.add(petRoll());const got=petCollected().size;S.petAlbum.push(e('gravi'));const c=new Set();for(let i=0;i<200;i++)c.add(petRoll());return{a:[...a],got,c:c.size}});
    ok(roll.a.join()==='gravi'&&roll.got===N-1,'with all but one raised, the egg is always the one left ('+roll.a+'), and removed cakes don\'t count');ok(roll.c===N,'with all raised, it can be any of them');
    await p.context().close()};

  // ---- blinking and moods
  const partMoods=async()=>{const p=await open(H.makeDB(),PH);
    const setup=()=>p.evaluate(()=>{S.pet=newPet('redbean','Mochi');S.pet.hatched=Date.now()-3*864e5;S.pet.xp=3000;S.petV=3;save();UI.view='pet';UI.petPanel='';render()});await setup();await wait(200);
    // step through a whole cycle of the blink
    const seq=await p.evaluate(()=>{const e=document.querySelector('.pr-stage .cake'),a=e.getAnimations()[0];a.pause();const dur=a.effect.getTiming().duration,o=[];let t0=0,last=null;
      for(let t=0;t<dur;t+=4){a.currentTime=t;const x=getComputedStyle(e).backgroundPositionX;if(x!==last){if(last!==null)o.push([last,t-t0]);last=x;t0=t}}o.push([last,dur-t0]);a.play();return{dur,o}});
    const EY={'0%':'open','33.333%':'half','66.667%':'closed','100%':'smiling'},names=seq.o.map(([x])=>EY[x]).join(' ');
    ok(names==='open half closed half open half closed half open half closed half open','the blink: '+names);
    const len=seq.o.slice(1,4).reduce((a,x)=>a+x[1],0);ok(len>=150&&len<=300,'one blink takes '+len+' ms');
    ok(seq.o[0][1]>2000,'eyes stay open '+(seq.o[0][1]/1000).toFixed(1)+' s before it');
    const at=await p.evaluate(()=>{const f=(mood,o={})=>{const d=document.createElement('div');d.innerHTML=petFig(S.pet,{mood,size:168,...o});document.body.appendChild(d);const e=d.querySelector('.cake'),a=e.getAnimations()[0];if(a){a.pause();a.currentTime=0}
        const r={x:getComputedStyle(e).backgroundPositionX,sign:(d.querySelector('.pet-sign')||{className:''}).className.replace('pet-sign s-',''),bub:!!d.querySelector('.pet-bub'),tint:getComputedStyle(e).filter!=='none',blinks:!!a};d.remove();return r};
      return Object.fromEntries(['normal','happy','eat','hungry','focus','sad','angry','sick','sleep'].map(m=>[m,f(m)]))});
    const eyes={normal:'open',happy:'smiling',eat:'open',hungry:'open',focus:'half',sad:'half',angry:'half',sick:'half',sleep:'closed'};
    for(const m in eyes)ok(EY[at[m].x]===eyes[m],m+': eyes '+EY[at[m].x]);
    ok(at.happy.sign==='happy'&&at.sad.sign==='sad'&&at.angry.sign==='angry'&&at.sick.sign==='sick'&&!at.normal.sign&&!at.focus.sign&&!at.sleep.sign,'heart, tear, anger mark and swirl beside the right moods');
    ok(at.hungry.bub&&!at.normal.bub&&at.sick.tint&&!at.normal.tint&&!at.sleep.blinks&&!at.happy.blinks,'a food bubble when hungry, a tint when sick, no blinking asleep or happy');
    // the idle: one slow, even rise and sink from the feet
    const bn=await p.evaluate(()=>{const f=mood=>{const d=document.createElement('div');d.innerHTML=petFig(S.pet,{mood,size:168});document.body.appendChild(d);const e=d.querySelector('.pet-flip'),c=d.querySelector('.cake'),A=e.getAnimations().pop(),t=A.effect.getTiming();A.pause();
        const o=[],pic=getComputedStyle(c).backgroundImage;let foot=0;const b0=d.querySelector('.pet-fig').getBoundingClientRect().bottom;for(let i=0;i<120;i++){A.currentTime=t.delay+Math.max(0,Math.ceil(-t.delay/t.duration))*t.duration+t.duration*i/120;const m=new DOMMatrix(getComputedStyle(e).transform);o.push([m.a,m.d,m.b||m.c||m.e]);foot=Math.max(foot,Math.abs(c.getBoundingClientRect().bottom-b0))}
        const r={dur:t.duration,min:Math.min(...o.map(x=>x[1])),max:Math.max(...o.map(x=>x[1])),turns:o.filter((x,i)=>{const a=o[(i+119)%120][1],b=o[(i+1)%120][1];return(x[1]-a)*(b-x[1])<0||x[1]===a&&x[1]!==b}).length,step:Math.max(...o.map((x,i)=>Math.abs(x[1]-o[(i+119)%120][1]))),side:o.some(x=>x[2]),foot,same:pic===getComputedStyle(c).backgroundImage};d.remove();return r};
      return Object.fromEntries(['normal','hungry','happy','focus','sleep'].map(m=>[m,f(m)]))});
    ok(['normal','hungry','happy'].every(m=>bn[m].dur===3200&&bn[m].min>.96&&bn[m].min<.97&&bn[m].max>1.015&&bn[m].max<1.025&&bn[m].turns===2&&bn[m].step<.003),'the idle goes up and down once, smoothly, in 3.2 s: '+bn.normal.min.toFixed(3)+' to '+bn.normal.max.toFixed(3)+' ('+bn.normal.turns+' turns)');
    ok(['focus','sleep'].every(m=>bn[m].max-bn[m].min<.04&&bn[m].dur===3600),'smaller and slower while focusing and asleep');
    ok(Object.values(bn).every(x=>!x.side&&x.foot<1&&x.same),'feet stay put and nothing tilts');
    ok(await p.evaluate(()=>getComputedStyle(document.querySelector('.pr-stage .pet-mv'),'::before').content==='none'),'no shadow under it');
    // redrawing the page carries on from the same point of the idle
    const jump=await p.evaluate(async()=>{const ph=()=>document.querySelector('.pr-stage .pet-flip').getAnimations()[0].effect.getComputedTiming().progress,raf=()=>new Promise(r=>requestAnimationFrame(r));
      while(ph()<.4||ph()>.5)await raf();const a=ph();render();await raf();await raf();return[a,ph()]});
    ok(jump[1]>=.38&&jump[1]<.8,'a redraw carries on mid-way ('+jump.map(x=>x.toFixed(2)).join(' → ')+')');
    // growth, forms, and everything inside the room
    const sz=await p.evaluate(()=>[20,300,900,3000].map(xp=>{S.pet.xp=xp;S.pet.form=null;render();const e=document.querySelector('.pr-stage .cake').getBoundingClientRect(),f=document.querySelector('.pr-stage .pet-fig').getBoundingClientRect(),r=document.querySelector('.pet-room').getBoundingClientRect();return{st:petStage(S.pet),w:Math.round(e.width),low:Math.abs(e.bottom-f.bottom)<4,fits:f.left>=r.left&&f.right<=r.right}}));
    ok(sz.map(s=>s.st).join()==='1,2,3,4'&&sz.every((s,i)=>!i||s.w>sz[i-1].w)&&sz.every(s=>s.low&&s.fits),'it grows from Baby to Adult, standing on the ground: '+sz.map(s=>s.w).join(' → ')+' px');
    // every cake, at every size, sits on the floor: all of its bottom edge is below the floor's back line
    const fl=await p.evaluate(async()=>{const bad=[];for(const k of HSR_KEYS){const A=HSR_ART[k],n=A.n,im=new Image();im.src=A.u;await im.decode();const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,n,n).data;
        let up=0;for(let X=Math.round(n*.1);X<n*.92;X++)for(let y=n-1;y>=0;y--)if(d[(y*n+X)*4+3]){up=Math.max(up,n-1-y);break}
        for(const xp of [20,300,900,3000]){S.pet.species=k;S.pet.xp=xp;S.pet.form=null;render();const st=document.querySelector('.pr-stage'),e=st.querySelector('.cake'),cs=getComputedStyle(st),foot=parseFloat(cs.paddingBottom)+up/n*e.offsetWidth;
          if(foot>parseFloat(cs.getPropertyValue('--floor'))-4||parseFloat(cs.getPropertyValue('--floor'))>e.offsetWidth*.6)bad.push(k+' '+xp+' '+foot.toFixed(0))}}S.pet.species='redbean';render();return bad});
    ok(!fl.length,'every pet sits on the floor, at every age '+fl.join(', '));
    const form=await p.evaluate(()=>['bright','scruffy'].map(f=>{S.pet.form=f;render();const g=document.querySelector('.pr-stage .pet-fig');return[getComputedStyle(g.querySelector('.pet-mv'),'::after').backgroundImage!=='none',getComputedStyle(g.querySelector('.cake')).filter!=='none']}));
    ok(form[0][0]&&!form[0][1]&&!form[1][0]&&form[1][1],'Bright sparkles, Scruffy is dusty');
    await p.evaluate(()=>{S.pet.form=null;render()});await p.click('.pr-stage .pet-fig');await wait(150);
    ok(await p.locator('.pr-stage .pet-hearts').count()===1&&await p.locator('.pr-stage .pet-sign').count()===0,'tapping it: hearts float up (no second heart beside it)');
    await p.evaluate(()=>{UI.view='home';render()});await wait(150);
    ok(await p.evaluate(()=>{const e=document.querySelector('.pet-card .cake');return!!e&&!e.classList.contains('px')&&document.documentElement.scrollWidth<=innerWidth}),'the Home card shows it, shrunk smoothly');
    // a passing mood ends by itself: happy after a round, then back to focusing on the timer, with no tap
    await p.evaluate(()=>{const t=T();t.mode='pomo';t.phase='work';t.running=true;t.startedAt=Date.now();t.acc=0;S.pet.mood={k:'happy',t:Date.now()-4500};render()});
    const m0=await p.getAttribute('#tt-pet .pet-fig','class');await wait(2800);const m1=await p.getAttribute('#tt-pet .pet-fig','class'),m2=await p.getAttribute('.pet-card .pet-fig','class');
    ok(/m-happy/.test(m0)&&/m-focus/.test(m1)&&/m-focus/.test(m2),'happy passes by itself, then it focuses with you on the timer and the Home card');
    await p.evaluate(()=>{const t=T();t.running=false;t.startedAt=0;S.pet.mood={k:'eat',t:Date.now()-4500};S.settings.pet={...PS(),bed:0,wake:1439};UI.view='pet';render()});await wait(2800);
    ok(await p.evaluate(()=>/m-sleep/.test(document.querySelector('.pr-stage .pet-fig').className)&&!!document.querySelector('.zzz')||new Date().getHours()*60+new Date().getMinutes()===1439),'at bedtime it falls asleep by itself');
    await p.evaluate(()=>{S.settings.pet={...PS(),bed:0,wake:0}});
    await p.emulateMedia({reducedMotion:'reduce'});await setup();await wait(100);
    ok(await p.evaluate(()=>{const e=document.querySelector('.pr-stage .cake');return getComputedStyle(e).animationName==='none'&&getComputedStyle(e).backgroundPositionX==='0%'&&getComputedStyle(e.parentElement).animationName==='none'}),'reduced motion: eyes open, no movement');
    await p.context().close()};

  // ---- a pet whose cake was taken out, on two devices
  const partSwap=async()=>{
    for(const [sp,name,own,what] of [['latte','AstraLatte',false,'never named'],['figstew','Ember',true,'named'],['pup','Pup',false,'an old puppy']]){
      const db=H.makeDB(),a=await open(db,PH);
      await a.evaluate(([sp,name])=>{S.pet=newPet('redbean',name);S.pet.species=sp;S.pet.hatched=Date.now()-9*864e5;S.pet.xp=900;S.pet.joy=3;S.petAlbum=[{id:'t',name:'Old',species:'shader',born:1,hatched:2,died:Date.now(),cause:'missed',level:9,stage:2,focusMin:400}];S.petV=2;save();if(typeof syncNow==='function')syncNow()},[sp,name]);
      const before=await a.evaluate(()=>JSON.parse(JSON.stringify(S)));
      const c=await open(H.makeDB(),DT);
      const run=(p,s)=>p.evaluate(s=>{S=JSON.parse(JSON.stringify(s));UI.view='pet';render();const q=S.pet;return{sp:q.species,name:q.name,lv:petLevel(q.xp).level,joy:q.joy,v:S.petV,al:S.petAlbum[0].species}},s);
      const x=await run(a,before),y=await run(c,before);
      ok(CAKES.includes(x.sp)&&x.sp===y.sp,what+' ('+sp+'): becomes '+x.sp+' on both devices');
      ok(x.lv===12&&x.joy===3&&x.v===3&&x.al==='shader',what+': level and care stay, and so does the album');
      const own2=await a.evaluate(()=>PET_SP[S.pet.species].name);
      ok(own?x.name===name:x.name===own2,what+': '+(own?'keeps the name "'+x.name+'"':'takes its new cake\'s name, "'+x.name+'"'));
      ok(await a.evaluate(()=>{const n=S.pet.species;render();render();return S.pet.species===n&&!!document.querySelector('.pr-stage .cake')}),what+': swapped once, and drawn');
      await a.context().close();await c.context().close()}
    // an app that hasn't updated yet can still send one: it's drawn as a cake, and hatches into it
    const p=await open(H.makeDB(),PH);
    const r=await p.evaluate(()=>{S.petV=3;S.pet=newPet('dux');S.pet.species='dux';UI.view='pet';render();const pic=petPic(S.pet);petFocus(6,true);return{pic,sp:S.pet.species,name:S.pet.name,want:PET_SP[pic].name}});
    ok(CAKES.includes(r.pic)&&r.sp===r.pic&&r.name===r.want,'an egg from an app that isn\'t updated yet hatches into one that\'s still here ('+r.name+')');
    await p.context().close()};

  // ---- taking an egg, hatching, the Collection
  const partEgg=async ph=>{const tag=ph?'phone':'desktop',q=await open(H.makeDB(),ph?PH:DT);
    await q.evaluate(()=>{S.petSeen=1;S.petV=3;S.pet=null;const e=(id,name,species)=>({id,name,species,born:Date.now()-9e8,hatched:Date.now()-8e8,died:Date.now()-1e8,cause:'missed',level:6,stage:2,focusMin:300});
      S.petAlbum=[e('o','Old Pup','pup'),e('t','AstraLatte','latte'),e('g','Gravi','gravi')];save();UI.view='pet';render()});await wait(250);
    ok((await q.textContent('.egg-mys')).includes('1/'+N+' collected')&&!!(await q.textContent('.egg-mys'))&&!/chimera/i.test(await q.textContent('.egg-mys')),tag+': no pet: a mystery egg card, "1/'+N+' collected"');
    await q.click('[data-act=pet-new]');await wait(250);
    const egg=await q.evaluate(()=>({sp:S.pet.species,name:S.pet.name,hidden:!document.querySelector('.pet-pg').textContent.includes(PET_SP[S.pet.species].name)&&!document.querySelector('.pr-stage .cake')}));
    ok(egg.name==='Mystery egg'&&egg.hidden&&CAKES.includes(egg.sp)&&egg.sp!=='gravi',tag+': the egg keeps its cake a secret '+JSON.stringify(egg));
    await q.evaluate(()=>petFocus(6,true));await wait(1100);
    const hat=await q.evaluate(()=>({name:S.pet.name,want:PET_SP[S.pet.species].name,cel:[...document.querySelectorAll('.celebrate')].map(e=>e.textContent).join(' ')}));
    ok(hat.name===hat.want&&hat.cel.includes("It's "+hat.want+'!'),tag+': hatching reveals it ('+hat.cel+')');
    await wait(2500);
    await q.evaluate(()=>{UI.petPanel='album';UI.albumTab='col';UI.colTab='chim';render()});await wait(250);
    const col=await q.evaluate(()=>({n:document.querySelectorAll('.col-c').length,have:[...document.querySelectorAll('.col-c:not(.no) b')].map(e=>e.textContent),shade:document.querySelectorAll('.col-c.no .shade').length,tabs:document.querySelectorAll('.col-tabs').length,fit:document.documentElement.scrollWidth<=innerWidth}));
    ok(col.n===N&&col.have.length===2&&col.have.includes('GraviCrisp')&&col.shade===N-2&&col.fit,tag+': Collection: '+N+' cards, two raised, the rest shapes '+JSON.stringify(col.have));
    ok(col.tabs===0,tag+': no Chimeras tab while there are none');
    await q.click('.col-c.no >> nth=0');await wait(250);
    ok(await q.evaluate(()=>!!document.querySelector('.sheet .peek .cake')&&/Not raised yet/.test(document.querySelector('.sheet').textContent)),tag+': tapping a shape shows that cake');
    await q.click('.sheet .btn[value=ok]');await wait(200);
    await q.click('[data-act=pet-atab][data-v=pets]');await wait(200);
    const al=await q.textContent('.album');ok(/Old Pup/.test(al)&&/AstraLatte/.test(al)&&/Cat cake · Himeko/.test(al),tag+': the Pets tab still lists the pets from before');
    await q.context().close()};

  await Promise.all([partArt(),partMoods(),partSwap(),partEgg(true),partEgg(false)]);
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
