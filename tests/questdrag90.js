// v90: dragging quests (mouse, touch, keyboard), the order staying put, and two devices moving the same quests
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// A(a1,a2(x)) B C(done) D ; E is folded with e1 under it
const seed=p=>p.evaluate(()=>{const q=(id,diff,children=[],x={})=>({id,title:'Quest '+id,diff,done:false,open:true,children,skillId:null,minutes:0,...x});document.querySelectorAll('.backdrop').forEach(b=>b.remove());hideUndo();
  S.settings.tourDone=true;S.tasks=[q('A','easy',[q('a1','easy'),q('a2','easy',[q('x','hard')])]),q('B','easy'),q('C','medium',[],{done:true,doneDay:dkey()}),q('D','hard'),q('E','epic',[q('e1','easy')],{open:false})];UI.view='tasks';save();render();scrollTo(0,0)});
const shape=p=>p.evaluate(()=>{const f=l=>l.map(n=>n.id+(n.children.length?`(${f(n.children)})`:'')).join(' ');return f(S.tasks)});
const START='A(a1 a2(x)) B C D E(e1)';
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[];
  const phone=await H.device(b,H.makeDB(),{errs,signedIn:true,w:390,h:844,touch:true}),desk=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1280,h:800});
  await Promise.all([phone,desk].map(async p=>{await p.goto(H.URL);await wait(900)}));
  const cdp=await phone.context().newCDPSession(phone);
  const box=(p,id)=>p.locator(`.trow[data-q="${id}"]`).first().boundingBox(),at=async(p,id,f)=>{const r=await box(p,id);return r.y+r.height*f};
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y}]});
  // picks up a quest and carries it to (x change, y); drop:false leaves it in the air
  const drag=async(p,id,dx,y,drop=true)=>{const r=await p.locator(`.trow[data-q="${id}"] .tt`).boundingBox(),x0=r.x+12,y0=r.y+r.height/2;
    if(p===phone){await touch('touchStart',x0,y0);await wait(420);for(let i=1;i<=5;i++)await touch('touchMove',x0+dx*i/5,y0+(y-y0)*i/5);await wait(40);if(drop)await touch('touchEnd')}
    else{await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move(x0+dx,y,{steps:6});await wait(40);if(drop)await p.mouse.up()}
    if(drop)await wait(140)};
  const undo=async p=>{await p.click('#utoast button');await wait(100)};
  for(const p of [phone,desk]){const tag=p===phone?'phone: ':'computer: ',is=async(want,m)=>{const s=await shape(p);ok(s===want,tag+m+(s===want?'':`, got ${s}, want ${want}`))};
    await seed(p);await is(START,'starts as set up');
    await drag(p,'D',0,await at(p,'B',.5),false);
    ok(await p.locator('.trow.into').getAttribute('data-q')==='B'&&/Under Quest B/.test(await p.textContent('.q-ghost')),tag+'over the middle of a quest it lights up and says so');
    if(p===phone)await touch('touchEnd');else await p.mouse.up();await wait(140);
    await is('A(a1 a2(x)) B(D) C E(e1)','dropped on a quest it becomes its subtask');ok(!await p.evaluate(()=>CX)&&await p.locator('.q-ghost,.q-line,.into,.lifted').count()===0,tag+'the drop opens nothing and leaves nothing behind');
    ok(/Quest D is under Quest B now/.test(await p.textContent('#utoast')),tag+'it says where it went');await undo(p);await is(START,'Undo puts it back in its place');
    await drag(p,'A',0,await at(p,'D',.5));await is('B C D(A(a1 a2(x))) E(e1)','its subtasks come along');await undo(p);await is(START,'and go back with Undo');
    await drag(p,'D',0,await at(p,'A',.05));await is('D A(a1 a2(x)) B C E(e1)','to the top of the list');
    await p.evaluate(()=>{render();render()});await is('D A(a1 a2(x)) B C E(e1)','a hard quest stays above an easy one');
    await seed(p);await drag(p,'B',0,await at(p,'a1',.95));await is('A(a1 B a2(x)) C D E(e1)','between two subtasks');
    await seed(p);await drag(p,'x',-27*2,await at(p,'x',.9)+14);await is('A(a1 a2) x B C D E(e1)','left takes a subtask all the way out');
    await seed(p);await drag(p,'x',-27,await at(p,'x',.9)+6);await is('A(a1 a2 x) B C D E(e1)','or out one level');
    await seed(p);await drag(p,'D',27,await at(p,'B',.97));await is('A(a1 a2(x)) B(D) C E(e1)','right puts it in the one above the line');
    await seed(p);await drag(p,'A',0,await at(p,'E',1)+20);await is('B C D E(e1) A(a1 a2(x))','to the very end');
    await seed(p);await drag(p,'D',0,await at(p,'E',.5));ok(await shape(p)==='A(a1 a2(x)) B C E(e1 D)'&&await p.evaluate(()=>findNode('E').node.open===true),tag+'a folded quest opens when something is dropped in it');
    await seed(p);await drag(p,'D',0,await at(p,'C',.5));ok(!/C\(/.test(await shape(p)),tag+'nothing goes under a quest that is done');
    await seed(p);for(const[id,f]of[['a1',.5],['x',.5],['x',.95]]){await drag(p,'A',30,await at(p,id,f));ok(/^A\(a1 a2\(x\)\)/.test(await shape(p))||/A\(a1 a2\(x\)\)/.test(await shape(p)),tag+`never into itself (${id})`);await seed(p)}
    await drag(p,'D',0,p===phone?await at(p,'B',.5):700,false);if(p===desk){await p.mouse.move(1270,40);await wait(50);ok(/leave it where it was/.test(await p.textContent('.q-ghost')),tag+'outside the list it says it goes back');await p.mouse.up()}else await touch('touchCancel');
    await wait(100);await is(START,'outside the list, or interrupted: nothing moves');
    await p.evaluate(()=>{const n=findNode('E').node;n.diff='easy';save();render()});await is(START,'changing the difficulty doesn’t move it')}
  await seed(desk);await drag(desk,'D',0,await at(desk,'B',.5),false);await desk.keyboard.press('Escape');await wait(50);await desk.mouse.up();await wait(100);ok(await shape(desk)===START&&!await desk.evaluate(()=>CX||UI.treeDragging),'computer: Esc cancels');
  // a tap opens, a swipe scrolls
  await seed(phone);await phone.tap('.trow[data-q=B] .tt');await wait(200);ok(await phone.evaluate(()=>CX&&CX.item&&CX.item.id==='B'),'phone: a tap still opens the quest');await phone.evaluate(()=>closeComposer(false));
  await phone.evaluate(()=>{for(let i=0;i<30;i++)S.tasks.push({id:'f'+i,title:'Filler '+i,diff:'epic',done:false,open:true,children:[]});save();render()});
  await touch('touchStart',200,600);for(let i=1;i<=8;i++){await touch('touchMove',200,600-i*40);await wait(16)}await touch('touchEnd');await wait(300);
  ok(await phone.evaluate(()=>scrollY>100&&!QD),'phone: a swipe still scrolls the page');
  for(const p of [phone,desk]){await p.evaluate(()=>{if(S.tasks.length<20)for(let i=0;i<30;i++)S.tasks.push({id:'f'+i,title:'Filler '+i,diff:'epic',done:false,open:true,children:[]});render();scrollTo(0,0)});await wait(100);
    await drag(p,'B',0,p===phone?735:760,false);await wait(900);const y=await p.evaluate(()=>scrollY);if(p===phone)await touch('touchEnd');else await p.mouse.up();await wait(150);
    ok(y>150&&await p.evaluate(()=>S.tasks.findIndex(n=>n.id==='B')>6||!!findNode('B').parent),(p===phone?'phone':'computer')+': near the edge the list scrolls by itself '+y)}
  // keyboard
  await seed(desk);const k=async(key,want,m)=>{await desk.keyboard.press('Alt+'+key);await wait(80);const s=await shape(desk);ok(s===want&&await desk.evaluate(()=>!!document.activeElement.closest('.trow[data-q=B]')),`keyboard: ${m}${s===want?'':' got '+s}`)};
  await desk.focus('.trow[data-q=B] .tt');await k('ArrowUp','B A(a1 a2(x)) C D E(e1)','Alt+↑');await k('ArrowDown','A(a1 a2(x)) B C D E(e1)','Alt+↓');await k('ArrowRight','A(a1 a2(x) B) C D E(e1)','Alt+→ puts it under the one above');await k('ArrowLeft','A(a1 a2(x)) B C D E(e1)','Alt+← takes it out');
  // new quests still start in their place, even between moved ones
  await seed(desk);await desk.evaluate(()=>{const n=(id,diff)=>placeQuest(S.tasks,{id,title:id,diff,done:false,children:[]});n('n1','easy');n('n2','hard');n('n3','epic')});ok(await shape(desk)==='A(a1 a2(x)) B n1 C D n2 E(e1) n3','new quests start in their Easy to Tiring place');
  // Home in a big window
  const big=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1600,h:950});await big.goto(H.URL);await wait(900);await seed(big);await big.evaluate(()=>{UI.view='home';render()});await wait(200);
  await drag(big,'D',0,await at(big,'B',.5));ok(await shape(big)==='A(a1 a2(x)) B(D) C E(e1)','Home in a big window can do it too');
  await big.reload();await wait(900);ok(await shape(big)==='A(a1 a2(x)) B(D) C E(e1)','and it is still there after a restart');
  // ---- two devices on one account
  const db=H.makeDB(),one=await H.device(b,db,{errs,signedIn:true,w:900,h:800}),two=await H.device(b,db,{errs,signedIn:true,w:390,h:844});await one.goto(H.URL);await wait(900);await two.goto(H.URL);await wait(900);
  const settle=async()=>{for(const p of[one,two,one,two]){await p.evaluate(()=>requestSync({pull:true}));await wait(120)}};
  const both=async(f1,f2)=>{await seed(one);await settle();await one.evaluate(f1);await two.evaluate(f2);await one.evaluate(()=>save());await two.evaluate(()=>save());await settle();
    const a=await shape(one),c=await shape(two),ids=a.match(/\w+/g);return{a,same:a===c,dup:new Set(ids).size!==ids.length,a1:await one.evaluate(()=>JSON.stringify(S.tasks))}};
  let r=await both(()=>moveQuest(findNode('D').node,'B',null),()=>{findNode('D').node.title='Renamed'});
  ok(r.same&&!r.dup&&r.a==='A(a1 a2(x)) B(D) C E(e1)'&&/Renamed/.test(r.a1),'moved here, renamed there: one quest, moved and renamed '+r.a);
  r=await both(()=>moveQuest(findNode('D').node,'B',null),()=>moveQuest(findNode('D').node,'A',null));ok(r.same&&!r.dup&&(r.a.match(/D/g)||[]).length===1,'moved to two places: it is in one of them '+r.a);
  r=await both(()=>removeNode('A'),()=>{moveQuest(findNode('B').node,'A',null)});ok(r.same&&!r.dup&&/B/.test(r.a),'put under a quest that was deleted elsewhere: it is not lost '+r.a);
  r=await both(()=>moveQuest(findNode('A').node,'B',null),()=>moveQuest(findNode('B').node,'A',null));ok(r.same&&!r.dup&&['A','B','a1','a2','x','D','E','e1'].every(i=>r.a.includes(i)),'put into each other: nothing lost '+r.a);
  r=await both(()=>moveQuest(findNode('D').node,null,'A'),()=>{placeQuest(S.tasks,{id:'N',title:'New',diff:'easy',done:false,open:true,children:[],skillId:null,minutes:0})});ok(r.same&&r.a==='D A(a1 a2(x)) B N C E(e1)','the new order here, a new quest there: both kept '+r.a);
  r=await both(()=>{S.gold+=5},()=>moveQuest(findNode('E').node,null,'A'));ok(r.same&&r.a==='E(e1) A(a1 a2(x)) B C D','only the order changed there: it arrives '+r.a);
  r=await both(()=>removeNode('B'),()=>{S.gold+=5});ok(r.same&&r.a==='A(a1 a2(x)) C D E(e1)','a deleted quest stays deleted '+r.a);
  // one made in the box itself: deleted here while something else changes there, it stays deleted
  await seed(one);await one.evaluate(()=>openComposer('quest'));await wait(150);await one.fill('.cmp-name','Fresh one');await one.press('.cmp-name','Enter');await one.evaluate(()=>closeComposer(false));await settle();
  await two.evaluate(()=>{S.gold+=5;save()});await one.evaluate(()=>{deleteQuest(S.tasks.find(n=>n.title==='Fresh one'))});await settle();ok(await one.evaluate(()=>!S.tasks.some(n=>n.title==='Fresh one'))&&await two.evaluate(()=>!S.tasks.some(n=>n.title==='Fresh one')),'a new quest that was deleted doesn’t come back from the other device');
  ok(!errs.length,'no errors '+errs.slice(0,3).join(' | '));await b.close();srv.close()})().catch(e=>{console.log('CRASH',e);process.exit(1)});
