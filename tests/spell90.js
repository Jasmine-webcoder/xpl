// v90: the spell check
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[],db=H.makeDB();
  const phone=await H.device(b,db,{errs,signedIn:true,w:390,h:844,touch:true});await phone.goto(H.URL);await wait(900);
  const desk=await H.device(b,db,{errs,signedIn:true,w:1280,h:800});await desk.goto(H.URL);await wait(900);
  for(const p of [phone,desk])await p.evaluate(()=>{S.settings.tourDone=true;S.xp=10;save()});
  ok(await desk.evaluate(()=>!performance.getEntriesByName(new URL('words.txt',location).href).length),'the word list isn’t loaded until a box needs it');
  await desk.evaluate(()=>Spell.load());
  const bad=t=>desk.evaluate(t=>Spell.wrong(t).map(x=>x.w).join(' '),t);
  const slips={recieve:'receive',definately:'definitely',tommorow:'tomorrow',excercise:'exercise',thier:'their',wierd:'weird',seperate:'separate',untill:'until',freind:'friend',becuase:'because',teh:'the',dont:"don't",cant:"can't",im:"I'm",alot:'a lot',groccery:'grocery',vaccum:'vacuum',calender:'calendar',medecine:'medicine',homewrok:'homework',laundrey:'laundry',Brekfast:'Breakfast',japaneese:'Japanese',adress:'address',grammer:'grammar',pratice:'practice',guitarr:'guitar',stretchs:'stretch',"freind's":"friend's",occured:'occurred',apointment:'appointment',buisness:'business',libary:'library',wich:'which',runing:'running',writting:'writing',studdy:'study',colour:'color'};
  const res=await desk.evaluate(l=>l.map(w=>[w,Spell.wrong(w).length,Spell.suggest(w)]),Object.keys(slips));
  for(const[w,n,l]of res)ok(n===1&&l.includes(slips[w]),`${w} → ${l.join(', ')}`);
  const first=res.filter(([w,,l])=>l[0]===slips[w]).length;ok(first>=res.length*.8,`the right word is usually first (${first} of ${res.length})`);ok(res.every(r=>r[2].length<=4),'never more than 4');
  for(const t of ["Don't forget Mom's birthday, it's on Monday","Read café résumé, naïve","Email sam@exmple.com about https://exmpl.org/abcd and notes.docx","Meet at 7am for 45min, 3x10 reps, A4 and B12vit","#skool !hardd @jhon","NASA GTD HIIT iPhone JavaScript eBay","workout app podcast wifi todo netflix youtube spotify","monday english homework with sarah","日本語を勉強する и русский","re-do the T-shirt, follow-up","Declutter my wardrobe; journaling, meds & burpees","The kids' rooms and James's desk","Übung macht den Meister".split(' ')[0],'I’m sure we’ll go','a b c'])ok(await bad(t)==='',`left alone: ${t}`+(await bad(t)?` but marked ${await bad(t)}`:''));
  ok(await bad('Finish my asignment tomorow and the essay')==='asignment tomorow','marks just the wrong words');
  const ms=await desk.evaluate(()=>{const t='Finish teh asignment and practice guitar every evening. '.repeat(18).slice(0,1000),a=performance.now();for(let i=0;i<20;i++)Spell.wrong(t);const c=performance.now();for(let i=0;i<5;i++)Spell.suggest('definately');return[(c-a)/20,(performance.now()-c)/5].map(x=>Math.round(x*10)/10)});ok(ms[0]<16&&ms[1]<300,`quick: a full note ${ms[0]} ms, suggestions ${ms[1]} ms`);
  // ---- in the boxes
  const marks=(p,sel)=>p.locator(sel).evaluate(el=>[...el._sp.layer.querySelectorAll('u')].map(u=>u.textContent).join(' '));
  // taps in the middle of a marked word
  const tap=async(p,sel,i=0)=>{const r=await p.locator(sel).evaluate((el,i)=>{const r=el._sp.layer.querySelectorAll('u')[i].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]},i);p===phone?await p.touchscreen.tap(...r):await p.mouse.click(...r);await wait(120)};
  // the line must lie under the right letters: compare with where the browser puts the same text
  const lined=(p,sel)=>p.locator(sel).evaluate(el=>{const u=el._sp.layer.querySelector('u'),r=u.getBoundingClientRect(),b=el.getBoundingClientRect(),c=getComputedStyle(el),l=getComputedStyle(el._sp.layer);return c.fontFamily===l.fontFamily&&c.fontSize===l.fontSize&&c.fontWeight===l.fontWeight&&c.letterSpacing===l.letterSpacing&&Math.abs(el._sp.layer.getBoundingClientRect().top-b.top)<1&&Math.abs(el._sp.layer.getBoundingClientRect().left-b.left)<1&&Math.abs(el._sp.layer.offsetWidth-el.offsetWidth)<1&&r.width>5&&r.bottom<=b.bottom+1});
  for(const p of [phone,desk]){const tag=p===phone?'phone: ':'computer: ';await p.evaluate(()=>{S.tasks=[];UI.view='tasks';render();openComposer('quest')});await wait(400);
    await p.focus('.cmp-name');await p.keyboard.type('Finish my asignment');await wait(60);ok(await marks(p,'.cmp-name')==='',tag+'not while the word is being typed');
    await p.keyboard.type(' tomorrow !hard');await wait(60);ok(await marks(p,'.cmp-name')==='asignment',tag+'a red line once it is finished, and none under !hard');ok(await lined(p,'.cmp-name'),tag+'the line sits under the word');
    ok(await p.evaluate(()=>CX.nameTa.spellcheck===false),tag+'the browser’s own red lines are off');
    await tap(p,'.cmp-name');ok(await p.locator('.pop.sp').count()===1&&await p.locator('.sp-fix').first().textContent()==='assignment',tag+'a tap offers the right spelling');
    const r=await p.locator('.pop.sp').boundingBox(),sm=await p.locator('.pop.sp .mi').evaluateAll(l=>Math.min(...l.map(x=>x.offsetHeight)));ok(r.x>=0&&r.y>=0&&r.x+r.width<=(p===phone?390:1280)&&r.y+r.height<=844&&sm>=40,tag+'the menu fits the screen, with rows to tap');
    if(p===phone)await p.screenshot({path:__dirname+'/spell-phone.png'});
    await p.locator('.sp-fix').first().click();await wait(100);ok(await p.inputValue('.cmp-name')==='Finish my assignment tomorrow !hard'&&await marks(p,'.cmp-name')===''&&await p.evaluate(()=>document.activeElement===CX.nameTa&&CX.toks.diff.v==='hard'),tag+'picking it puts it in, and you can go on typing');
    await p.keyboard.press('Control+z');await wait(60);ok(/asignment/.test(await p.inputValue('.cmp-name')),tag+'Ctrl+Z takes it back');
    await p.fill('.cmp-name','Call Kaitoo');await p.focus('.cmp-desc');await p.keyboard.type('Ask abuot the trip, then bring snaks');await p.keyboard.press('ArrowLeft');await wait(60);
    ok(await marks(p,'.cmp-desc')==='abuot snaks'&&await lined(p,'.cmp-desc'),tag+'the description too');await p.keyboard.press('Home');await p.keyboard.press('F7');await wait(100);
    ok(await p.evaluate(()=>document.activeElement.matches('.sp-fix')&&/abuot/.test(document.querySelector('.pop.sp').getAttribute('aria-label'))),tag+'F7 opens the next one with the keyboard');
    await p.keyboard.press('ArrowDown');await p.keyboard.press('ArrowUp');await p.keyboard.press('Enter');await wait(100);ok(/Ask about the/.test(await p.inputValue('.cmp-desc'))&&await p.evaluate(()=>document.activeElement===CX.descTa),tag+'arrows and Enter pick, and the focus goes back');
    await p.keyboard.press('F7');await wait(80);await p.keyboard.press('Escape');await wait(60);ok(await p.evaluate(()=>!!CX&&!document.querySelector('.pop')&&document.activeElement===CX.descTa),tag+'Esc closes only the menu');
    await p.keyboard.press('Control+End');await p.keyboard.press('Shift+Enter');await p.keyboard.type('More linez here');await p.keyboard.press('ArrowLeft');await wait(80);ok(await marks(p,'.cmp-desc')==='snaks linez'&&await lined(p,'.cmp-desc'),tag+'on more lines');
    await p.evaluate(()=>closeComposer(false));await wait(100)}
  // your own words, on both devices
  await phone.evaluate(()=>openComposer('quest'));await wait(300);await phone.fill('.cmp-name','Call Kaitoo and Zorbiq');await phone.evaluate(()=>CX.nameTa.blur());await wait(50);await tap(phone,'.cmp-name');ok(/Add “Kaitoo” to my words/.test(await phone.textContent('.sp-add')),'a name can be added');
  await phone.click('.sp-add');await wait(100);ok(await marks(phone,'.cmp-name')==='Zorbiq'&&await phone.evaluate(()=>S.words.Kaitoo===1),'then it isn’t marked any more');await phone.evaluate(()=>closeComposer(false));
  ok(await phone.evaluate(()=>!Spell.wrong("kaitoo Kaitoo's").length&&Spell.suggest('Kaito')[0]==='Kaitoo'),'small, with ’s, and as a suggestion');
  await desk.evaluate(()=>{S.words={...S.words,Zorbiq:1};save()});for(const p of[phone,desk,phone,desk]){await p.evaluate(()=>requestSync({pull:true}));await wait(150)}
  for(const p of[phone,desk]){const w=await p.evaluate(()=>Object.keys(S.words).sort().join());ok(w==='Kaitoo,Zorbiq','words added on two devices are kept on both '+w)}
  // ---- every kind of box
  const p=desk;const chk=async(sel,m)=>{await p.fill(sel,'Nice wrods');await p.locator(sel).evaluate(el=>el.blur());await wait(50);ok(await marks(p,sel)==='wrods'&&await lined(p,sel),m)};
  for(const[kind,view]of[['daily','home'],['habit','skills'],['goal','tree']]){await p.evaluate(([k,v])=>{UI.view=v;UI.treeId=null;render();openComposer(k)},[kind,view]);await wait(200);await chk('.cmp-name',kind+' name');await chk('.cmp-desc',kind+' description');await p.evaluate(()=>closeComposer(false))}
  for(const q of[desk,phone]){await q.evaluate(()=>{UI.view='cal';render();openPlan({date:dkey()})});await wait(450);for(const s of['.pe .cmp-name','.pe-notes']){await q.fill(s,'Nice wrods');await q.locator(s).evaluate(el=>el.blur());await wait(50);ok(await marks(q,s)==='wrods'&&await lined(q,s),'Calendar '+s)}
    await q.click('[data-x=sub]');await wait(80);await q.fill('.pe-sub input','Nice wrods');await q.locator('.pe-sub input').evaluate(el=>el.blur());ok(await marks(q,'.pe-sub input')==='wrods'&&await lined(q,'.pe-sub input'),'Calendar subtask');
    ok(await q.evaluate(()=>{const r=document.querySelector('.pe-sub').getBoundingClientRect(),i=document.querySelector('.pe-sub input').getBoundingClientRect(),x=document.querySelector('.pe-sub [data-subx]').getBoundingClientRect();return i.width>150&&i.right<=x.left+1&&x.right<=r.right+1}),'its row keeps its layout');
    await tap(q,'.pe-sub input');await q.locator('.sp-fix').first().click();await wait(80);ok(await q.evaluate(()=>PE.subs[0].t)==='Nice words','fixing a subtask is saved with the task');await q.evaluate(()=>closePlan())}
  await p.evaluate(()=>{UI.view='rewards';render();rewardForm()});await wait(200);if(await p.locator('.sheet input[name=name]').count())await chk('.sheet input[name=name]','reward name');else ok(false,'no reward box');
  await p.fill('.sheet input[name=name]','A very long reward name with many words wrods');await p.evaluate(()=>{const i=document.querySelector('.sheet input[name=name]');i.style.width='160px';i.focus();i.setSelectionRange(45,45);i.scrollLeft=9999});await wait(80);ok(await p.evaluate(()=>{const i=document.querySelector('.sheet input[name=name]');return i.scrollLeft>0&&Math.abs(parseFloat(i._sp.layer.style.textIndent)+i.scrollLeft)<2}),'a name longer than its box: the line scrolls with it');
  await p.evaluate(()=>document.querySelector('.backdrop').remove());
  ok(await p.evaluate(()=>![...document.querySelectorAll('.pet-name')].some(x=>x._sp)),'pet names are left alone');
  // ---- Settings
  await p.evaluate(()=>settingsSheet());await wait(250);ok(/Kaitoo/.test(await p.textContent('.sp-mine')),'Settings lists your words');await p.click('.sp-mine [data-w=Kaitoo]');await wait(60);ok(await p.evaluate(()=>!S.words.Kaitoo&&S.words.Zorbiq===1&&Spell.wrong('Kaitoo').length===1)&&!/Kaitoo/.test(await p.textContent('.sp-mine')),'× removes one');
  await p.click('.sp-seg [data-v="0"]');await p.click('.sheet button[value=ok]');await wait(150);await p.evaluate(()=>{UI.view='tasks';render();openComposer('quest')});await wait(150);await p.fill('.cmp-name','Nice wrods here');await wait(60);
  ok(await p.evaluate(()=>!CX.nameTa._sp&&CX.nameTa.spellcheck&&S.settings.spell===false),'Off means off');await p.evaluate(()=>{closeComposer(false);S.settings.spell=true;save()});
  // ---- offline
  ok(/words\.txt/.test(await p.evaluate(()=>fetch('sw.js').then(r=>r.text())))&&/spell\.js/.test(await p.evaluate(()=>fetch('sw.js').then(r=>r.text()))),'the list is kept for offline use');
  ok(!errs.length,'no errors '+errs.slice(0,3).join(' | '));await b.close();srv.close()})().catch(e=>{console.log('CRASH',e);process.exit(1)});
