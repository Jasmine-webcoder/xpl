// Skill tree rewiring: connector dot drag, tap a line, Not connected (free) items, edit box "Where it goes"
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const SETUP=()=>{const t=dkey();
  S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:0,createdAt:addDays(t,-3),penalizedThrough:t,attrs:[],asc:{}}];
  const N=(id,name,parentId,o={})=>({id,name,emoji:'🎸',skillId:'g1',hours:5,parentId,unlockedAt:null,startMin:null,doneAt:null,...o});
  S.trees=[{id:'t1',goal:'Guitarist',emoji:'🎯',color:'#e46bff',createdAt:t,doneAt:null,nodes:[
    N('a','Chords',null,{unlockedAt:t,startMin:0,x:0,y:150}),N('b','Strumming',null,{unlockedAt:t,startMin:0,x:200,y:150}),
    N('c','Barre',  'a',{x:0,y:300}),{id:'tp',kind:'topic',name:'Theory',emoji:'',shape:'box',color:'#ffb35c',skillId:null,hours:0,parentId:null,unlockedAt:t,startMin:null,doneAt:t,x:400,y:150}],gx:200,gy:0}];
  save();UI.view='tree';UI.treeId='t1';render()};
const tree=p=>p.evaluate(()=>JSON.parse(JSON.stringify(S.trees[0])));
const node=(t,id)=>t.nodes.find(n=>n.id===id);
async function dragDot(p,from,to,touch){const d=await p.locator(`.tnode[data-node="${from}"] .tn-link`).boundingBox();
  let tx,ty;if(typeof to==='string'){const b=await p.locator(`.tnode[data-node="${to}"] .tn-body`).boundingBox();tx=b.x+b.width/2;ty=b.y+b.height/2}else{[tx,ty]=to}
  const sx=d.x+d.width/2,sy=d.y+d.height/2;
  if(touch){const c=await p.context().newCDPSession(p);const tp=(type,x,y)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]});
    await tp('touchStart',sx,sy);for(let i=1;i<=12;i++){await tp('touchMove',sx+(tx-sx)*i/12,sy+(ty-sy)*i/12);await wait(16)}await tp('touchEnd');await wait(250);return}
  await p.mouse.move(sx,sy);await p.mouse.down();for(let i=1;i<=12;i++){await p.mouse.move(sx+(tx-sx)*i/12,sy+(ty-sy)*i/12);await wait(10)}
  return async()=>{await p.mouse.up();await wait(250)}}
(async()=>{const b=await chromium.launch(),srv=await H.serve(8797),db=H.makeDB(),errs=[];
let p=await H.device(b,db,{errs,signedIn:true,w:1280,h:860});await p.goto('http://localhost:8797/');await wait(600);
await p.evaluate(SETUP);await wait(500);
ok(await p.locator('.tnode[data-node] .tn-link').count()===4,'every skill and topic has a connector dot');
// drag Strumming's dot onto Chords
let release=await dragDot(p,'b','a');
ok(await p.locator('#tboard.linking').count()===1&&await p.locator('.tnode[data-node="a"].link-ok').count()===1&&(await p.getAttribute('.tlink-temp','d')).length>5,'while dragging: dashed line follows, the target lights up');
await p.screenshot({path:__dirname+'/link-drag.png'});
await release();let t=await tree(p);
ok(node(t,'b').parentId==='a'&&!node(t,'b').free,'drop on Chords: Strumming now hangs off Chords');
ok(await p.locator('.tlink[data-link="b"]').count()===1&&(await p.textContent('#utoast')).includes('Connected Strumming → Chords'),'line redrawn; toast "Connected Strumming → Chords"');
ok(node(t,'b').unlockedAt==null,'under a skill that isn\'t done it locks (game-style)');
await p.click('#utoast button');await wait(250);t=await tree(p);ok(!node(t,'b').parentId&&!node(t,'b').free&&node(t,'b').unlockedAt!=null,'Undo puts the line back and unlocks it again');
// drop on empty space → not connected
release=await dragDot(p,'b',[1150,760]);await release();t=await tree(p);
ok(node(t,'b').free===true&&!node(t,'b').parentId&&node(t,'b').unlockedAt==null,'drop on empty space: Strumming is not connected, and locked');
ok(await p.locator('.tlink[data-link="b"]').count()===0&&/Not connected/.test(await p.textContent('.tnode[data-node="b"]')),'no line, "Not connected" caption');
ok((await p.textContent('.tg-head')).includes('/3 skills'),'it still counts toward the goal (3 skills)');
// drop onto own child is refused
release=await dragDot(p,'a','c');ok(await p.locator('.tnode[data-node="c"].link-bad').count()===1,'its own branch shows red');await release();t=await tree(p);
ok(!node(t,'a').parentId&&!node(t,'a').free&&(await p.textContent('.toasts')).includes("own branch"),'dropping onto its own sub-skill is refused');
// drag onto the goal reconnects
release=await dragDot(p,'b','goal');await release();t=await tree(p);ok(!node(t,'b').parentId&&!node(t,'b').free,'drop on the goal: connected to the goal');
// a locked skill moved to the goal unlocks
release=await dragDot(p,'c','goal');await release();t=await tree(p);ok(!node(t,'c').parentId&&node(t,'c').unlockedAt!=null,'locked Barre moved to the goal: unlocks');
await p.evaluate(()=>{const n=S.trees[0].nodes.find(n=>n.id==='c');n.parentId='a';n.unlockedAt=null;save();render()});await wait(300);
// tap a line → menu
const box=await p.locator('.tlink-hit[data-hit="c"]').boundingBox();
const len=await p.evaluate(()=>{const pth=document.querySelector('.tlink-hit[data-hit="c"]'),L=pth.getTotalLength(),pt=pth.getPointAtLength(L/2),m=pth.getScreenCTM();return{x:pt.x*m.a+m.e,y:pt.y*m.d+m.f}});
await p.mouse.click(len.x,len.y);await wait(250);
ok(await p.locator('.pop.menu .mi[data-v=__free]').count()===1&&/Barre.*← Chords/.test(await p.textContent('.pop.menu .pt')),'tap a line: menu "Barre ← Chords" with Disconnect');
await p.click('.pop.menu .mi[data-v=__pick]');await wait(150);
const opts=await p.locator('.pop.menu .mi').evaluateAll(l=>l.map(x=>x.dataset.v));
ok(opts.includes('goal')&&opts.includes('b')&&opts.includes('tp')&&!opts.includes('c'),'Connect to… lists the goal and other items, not itself: '+opts.join(','));
await p.click('.pop.menu .mi[data-v=tp]');await wait(250);t=await tree(p);
ok(node(t,'c').parentId==='tp'&&node(t,'c').unlockedAt!=null,'connected under the Theory topic (reached) → unlocks');
await p.mouse.click(len.x,len.y);await wait(200);   // may not hit any more: use the dot instead
await p.evaluate(()=>document.querySelectorAll('.pop').forEach(x=>x.remove()));
await p.click('.tnode[data-node="c"] .tn-link');await wait(200);
ok(await p.locator('.pop.menu .mi[data-v=__free]').count()===1,'tapping the dot opens the same menu');
await p.click('.pop.menu .mi[data-v=__free]');await wait(250);t=await tree(p);ok(node(t,'c').free===true&&node(t,'c').unlockedAt==null,'Disconnect makes it not connected and locks it again');
// edit box: Where it goes now works for existing items
await p.click('.tnode[data-node="c"] .tn-ed');await wait(200);
ok(await p.locator('.cmp [data-c=where]').count()===1&&(await p.textContent('.cmp [data-c=where]')).includes('Not connected'),'edit box shows "Not connected"');
await p.click('.cmp [data-c=where]');await wait(150);
const wopts=await p.locator('.pop.menu .mi').evaluateAll(l=>l.map(x=>x.dataset.v));ok(wopts[0]==='__free'&&!wopts.includes('c'),'Where it goes: "Not connected" first, item itself left out');
await p.click('.pop.menu .mi[data-v=b]');await p.press('.cmp-name','Enter');await wait(250);t=await tree(p);
ok(node(t,'c').parentId==='b'&&!node(t,'c').free&&node(t,'c').unlockedAt==null,'saving the edit box really moves it (under Strumming, still locked until Strumming is done)');
await p.keyboard.press('Escape');await wait(100);
// + Topic starts not connected, placed to the right
await p.click('[data-act=tp-new]');await wait(150);ok((await p.textContent('.cmp [data-c=where]')).includes('Not connected'),'+ Topic: starts "Not connected"');
await p.fill('.cmp-name','Ear training');await p.press('.cmp-name','Enter');await wait(250);await p.keyboard.press('Escape');t=await tree(p);
const et=t.nodes.find(n=>n.name==='Ear training');ok(et&&et.free&&!et.parentId&&et.x>Math.max(...t.nodes.filter(n=>n!==et).map(n=>n.x))&&et.y===t.gy,'new topic: not connected, to the right on the goal\'s row');
ok(await p.locator(`.tlink[data-link="${et.id}"]`).count()===0,'no line from the goal');
// a skill under a free topic unlocks
await p.click(`.tnode[data-node="${et.id}"] .tn-add`);await wait(150);await p.fill('.cmp-name','Intervals 3h');await p.press('.cmp-name','Enter');await wait(250);await p.keyboard.press('Escape');
t=await tree(p);const iv=t.nodes.find(n=>n.name==='Intervals');ok(iv&&iv.parentId===et.id&&iv.unlockedAt==null,'skill under a not-connected topic: connected to it, locked');
// Tidy up keeps free items beside the goal's tree
await p.evaluate(()=>{const tr=S.trees[0];layoutTree(tr,false);save();render()});await wait(300);t=await tree(p);

const freeX=t.nodes.filter(n=>n.free&&!n.parentId).map(n=>n.x),connX=t.nodes.filter(n=>{let x=n;while(x&&x.parentId)x=t.nodes.find(y=>y.id===x.parentId);return x&&!x.free}).map(n=>n.x);
ok(freeX.every(x=>x>Math.max(t.gx,...connX))&&t.nodes.filter(n=>n.free&&!n.parentId).every(n=>n.y===t.gy),'Tidy up: free items beside the goal\'s tree, on its row');
await p.screenshot({path:__dirname+'/link-board.png'});
ok(errs.length===0,'no errors '+errs.join(' | '));
await p.context().close();
// touch: drag the dot with a finger
const e2=[];p=await H.device(b,db,{errs:e2,signedIn:true,w:390,h:844,touch:true});await p.goto('http://localhost:8797/');await wait(600);await p.evaluate(SETUP);await wait(500);
await p.evaluate(()=>{const v=view(S.trees[0]);})
await dragDot(p,'b','a',true);t=await tree(p);ok(node(t,'b').parentId==='a','touch: dragging the dot with a finger connects it');
await p.screenshot({path:__dirname+'/link-phone.png'});
ok(e2.length===0,'no errors (touch) '+e2.join(' | '));
await b.close();srv.close()})();
