// Milanote-style tree canvas: no scrollbar, wheel scrolls inside, Ctrl+wheel zooms, Space = hand tool, pinch on phones
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};const wait=ms=>new Promise(r=>setTimeout(r,ms));
const SEED=()=>{const t=dkey();S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:120,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}];
  const N=(id,name,parentId,x,y)=>({id,name,emoji:'🎵',skillId:'g1',hours:5,parentId,unlockedAt:parentId?null:t,startMin:parentId?null:0,doneAt:null,x,y});
  const nodes=[N('a','Basics',null,0,184),N('b','Theory',null,224,184),N('c','Solos',null,448,184),N('a1','Barre','a',0,368),N('c1','Speed','c',448,368)];
  for(let i=0;i<6;i++)nodes.push(N('d'+i,'Deep '+i,i?'d'+(i-1):'b',224,552+i*184));
  S.trees=[{id:'t1',goal:'Guitarist',emoji:'🎸',color:'#a66bff',createdAt:t,doneAt:null,gx:224,gy:0,nodes}];UI.view='tree';UI.treeId='t1';resetTreeView('t1');save();render()};
(async()=>{const b=await chromium.launch(),srv=await H.serve(),errs=[],dialogs=[];
const p=await H.device(b,H.makeDB(),{errs,signedIn:true,w:1280,h:900});p.on('dialog',d=>dialogs.push(d.message()));await p.goto(H.URL);await wait(500);await p.evaluate(SEED);await wait(300);
const V=()=>p.evaluate(()=>({...UI.tv.t1}));const nb=id=>p.locator(`.tnode[data-node="${id}"] .tn-body`).boundingBox();
const bd=await p.evaluate(()=>{const b=$('#tboard');return{sw:b.scrollWidth-b.clientWidth,sh:b.scrollHeight-b.clientHeight,ov:getComputedStyle(b).overflow,h:b.clientHeight}});
ok(bd.ov==='hidden'&&bd.h>=380,'board is a fixed window with no scrollbar ('+bd.h+'px tall)');
const v0=await V();ok(v0.z<1,'a tall tree opens fitted on screen ('+Math.round(v0.z*100)+'%)');
// ---- page doesn't jump when selecting
await p.evaluate(()=>window.scrollTo(0,200));await wait(50);const y0=await p.evaluate(()=>scrollY),h0=await p.evaluate(()=>$('#tboard').clientHeight);
const A=await nb('a'),B=await nb('b');await p.mouse.move(A.x-10,A.y-10);await p.mouse.down();await p.mouse.move(B.x+B.width+6,B.y+B.height+6,{steps:6});await p.mouse.up();await wait(150);
ok(await p.evaluate(()=>selIds(S.trees[0]).length)===2&&await p.evaluate(()=>scrollY)===y0&&await p.evaluate(()=>$('#tboard').clientHeight)===h0,'selecting several skills keeps the page and board where they are');
ok(JSON.stringify(await V())===JSON.stringify(v0),'…and the view does not move');
// ---- wheel scrolls inside the tree, not the page
const bb=await p.locator('#tboard').boundingBox();await p.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);
await p.mouse.wheel(0,300);await wait(120);let v1=await V();
ok(Math.round(v0.y-v1.y)===300&&await p.evaluate(()=>scrollY)===y0,'wheel scrolls up/down inside the tree; the page stays put');
await p.keyboard.down('Shift');await p.mouse.wheel(0,120);await p.keyboard.up('Shift');await wait(100);const v2=await V();
ok(Math.round(v1.x-v2.x)===120&&v2.y===v1.y,'Shift + wheel scrolls sideways');
// ---- Ctrl + wheel zooms at the pointer
await p.click('.tzoom [data-z=fit]');await wait(80);const v2b=await V();const T=await nb('b'),px=T.x+T.width/2,py=T.y+20;await p.mouse.move(px,py);
await p.keyboard.down('Control');await p.mouse.wheel(0,-300);await p.keyboard.up('Control');await wait(150);
const v3=await V(),T2=await nb('b');ok(v3.z>v2b.z&&Math.abs(T2.x+T2.width/2-px)<3&&Math.abs(T2.y+20*(v3.z/v2b.z)-py)<4,`Ctrl + wheel zooms (${Math.round(v2b.z*100)}% → ${Math.round(v3.z*100)}%) and the skill under the pointer stays put`);
ok((await p.textContent('.tz-pct'))===Math.round(v3.z*100)+'%','the zoom control shows the zoom');
// ---- Space = hand tool, even over a skill
await p.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="c"]')));const v3b=await V();const pos0=await p.evaluate(()=>JSON.stringify(S.trees[0].nodes.map(n=>[n.x,n.y])));const C=await nb('c');
await p.keyboard.down('Space');ok(await p.evaluate(()=>$('#tboard').classList.contains('hand')),'holding Space shows the hand cursor');
await p.mouse.move(C.x+C.width/2,C.y+20);await p.mouse.down();await p.mouse.move(C.x+C.width/2-150,C.y+20-90,{steps:8});await p.mouse.up();await p.keyboard.up('Space');await wait(150);
const v4=await V();ok(Math.round(v3b.x-v4.x)===150&&Math.round(v3b.y-v4.y)===90&&await p.evaluate(()=>JSON.stringify(S.trees[0].nodes.map(n=>[n.x,n.y])))===pos0,'Space + drag pans the view (started on a skill, which did not move)');
ok(await p.locator('.sheet').count()===0&&await p.evaluate(()=>scrollY)===y0&&!(await p.evaluate(()=>$('#tboard').classList.contains('hand'))),'no sheet opened, no page scroll, hand off after Space');
// ---- zoom buttons
await p.click('.tzoom [data-z="100"]');await wait(80);ok((await V()).z===1,'100% button');
await p.click('.tzoom [data-z=out]');await p.click('.tzoom [data-z=out]');await wait(80);ok(Math.abs((await V()).z-.64)<.01,'− button zooms out');
await p.click('.tzoom [data-z=fit]');await wait(80);
const all=await p.evaluate(()=>{const b=$('#tboard').getBoundingClientRect();return[...document.querySelectorAll('#tboard .tnode')].every(e=>{const r=e.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1})});
ok(all,'Fit shows every skill');
// ---- at 50%: dragging moves by the right amount, a box selects the right skills
await p.evaluate(()=>{UI.tv.t1.z=.5;applyView($('#tboard'),S.trees[0])});await p.evaluate(()=>{UI.treeSel=null;updateSel(S.trees[0])});await wait(50);
const before=await p.evaluate(()=>{const n=S.trees[0].nodes.find(n=>n.id==='c');return[n.x,n.y]});const Cc=await nb('c');
await p.mouse.move(Cc.x+Cc.width/2,Cc.y+15);await p.mouse.down();await p.mouse.move(Cc.x+Cc.width/2+30,Cc.y+15+20,{steps:5});await p.mouse.move(Cc.x+Cc.width/2+50,Cc.y+15+40,{steps:5});await p.mouse.up();await wait(150);
const after=await p.evaluate(()=>{const n=S.trees[0].nodes.find(n=>n.id==='c');return[n.x,n.y]});
ok(after[0]-before[0]===100&&after[1]-before[1]===80,'at 50% zoom a 50×40 px drag moves the skill 100×80 canvas units '+JSON.stringify([before,after]));
const A2=await nb('a'),A3=await nb('a1');await p.mouse.move(A2.x-6,A2.y-6);await p.mouse.down();await p.mouse.move(A3.x+A3.width+4,A3.y+A3.height+4,{steps:6});await p.mouse.up();await wait(120);
ok(JSON.stringify(await p.evaluate(()=>selIds(S.trees[0]).sort()))==='["a","a1"]','at 50% zoom a selection box selects the skills inside it');
// ---- view survives redraws and adding a skill
const v5=await V();await p.evaluate(()=>render());ok(JSON.stringify(await V())===JSON.stringify(v5),'the view survives a redraw');
await p.click('.tzoom [data-z="100"]');await p.screenshot({path:sp+'/canvas-desk.png'});
// ---- phone: one finger pans, two fingers pinch
const q=await H.device(b,H.makeDB(),{errs,signedIn:true,touch:true,scale:2});await q.goto(H.URL);await wait(500);await q.evaluate(SEED);await wait(300);
const cdp=await q.context().newCDPSession(q);const tp=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
const qb=await q.locator('#tboard').boundingBox(),u0=await q.evaluate(()=>({...UI.tv.t1})),sy0=await q.evaluate(()=>scrollY);
const [ex,ey]=await q.evaluate(()=>{const b=$('#tboard').getBoundingClientRect();for(let y=b.bottom-20;y>b.top+20;y-=15)for(let x=b.left+15;x<b.right-15;x+=15){const e=document.elementFromPoint(x,y);if(e&&(e.id==='tboard'||e.classList.contains('tcanvas')||e.closest('svg.tlinks')))return[x,y]}});   // an empty spot
await tp('touchStart',[{x:ex,y:ey}]);for(let i=1;i<=6;i++){await tp('touchMove',[{x:ex+i*10,y:ey-i*15}]);await wait(16)}await tp('touchEnd',[]);await wait(150);
const u1=await q.evaluate(()=>({...UI.tv.t1}));ok(Math.round(u1.x-u0.x)===60&&Math.round(u1.y-u0.y)===-90&&await q.evaluate(()=>scrollY)===sy0,'phone: one finger on empty space pans the tree, not the page');
const cx=qb.x+qb.width/2,cy=qb.y+qb.height/2;await tp('touchStart',[{x:cx-40,y:cy,id:1},{x:cx+40,y:cy,id:2}]);
for(let i=1;i<=6;i++){await tp('touchMove',[{x:cx-40-i*10,y:cy,id:1},{x:cx+40+i*10,y:cy,id:2}]);await wait(16)}await tp('touchEnd',[]);await wait(150);
const u2=await q.evaluate(()=>({...UI.tv.t1}));ok(u2.z>u1.z*1.5,`pinch zooms in (${Math.round(u1.z*100)}% → ${Math.round(u2.z*100)}%)`);
await q.screenshot({path:sp+'/canvas-phone.png'});
ok(dialogs.length===0,'no browser dialogs');console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
