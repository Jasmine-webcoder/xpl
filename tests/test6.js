// Skill tree board tests: +/- buttons, mouse + touch dragging of whole branches, layout, persistence, sync
const {chromium}=require('playwright');const H=require('./harness');
const sp=__dirname,ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
const p=await H.device(b,db,{errs,signedIn:true});const msgs=[];p.on('dialog',d=>msgs.push(d.message()));
await p.goto(H.URL);await wait(600);
await p.evaluate(()=>{const t=dkey();S.skills.push({id:'g1',name:'Guitar',emoji:'🎸',color:'#e46bff',minutes:150,createdAt:t,penalizedThrough:t,attrs:[]});
  S.trees=[{id:'t1',goal:'Become a guitarist',emoji:'🎸',color:'#a66bff',createdAt:t,doneAt:null,nodes:[
    {id:'a',name:'Basics',emoji:'🎼',skillId:'g1',hours:1,parentId:null,unlockedAt:t,startMin:0,doneAt:t},
    {id:'b',name:'Barre',emoji:'✋',skillId:'g1',hours:2,parentId:'a',unlockedAt:t,startMin:60,doneAt:null},
    {id:'c',name:'Solos',emoji:'🔥',skillId:'g1',hours:5,parentId:'b',unlockedAt:null,startMin:null,doneAt:null},
    {id:'d',name:'Theory',emoji:'📖',skillId:'g1',hours:3,parentId:null,unlockedAt:t,startMin:0,doneAt:null}]}];
  UI.view='tree';UI.treeId='t1';save();render()});
await wait(300);
const T=()=>p.evaluate(()=>JSON.parse(JSON.stringify(S.trees[0])));
const pos=async()=>{const t=await T();const o={goal:[t.gx,t.gy]};for(const n of t.nodes)o[n.id]=[n.x,n.y];return o};
const center=async(page,id)=>{const r=await page.locator(`.tnode[data-node="${id}"] .tn-body .tring`).boundingBox();return[r.x+r.width/2,r.y+r.height/2]};
const rect=(page,id)=>page.locator(`.tnode[data-node="${id}"]`).boundingBox();

// ---- automatic layout for a tree saved without positions
let t=await T();ok(t.gx!=null&&t.nodes.every(n=>n.x!=null&&n.y!=null),'tree without positions gets an automatic layout');
ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('questly.v1')).trees[0].gx!=null),'layout saved');
const links=await p.$$eval('.tlink',x=>x.map(e=>e.getAttribute('class')));
ok(links.length===4&&links.filter(c=>c.includes('lit')).length===3&&links.filter(c=>c.includes('dim')).length===1,`one line per skill, lit/dim correct (${links.join('|')})`);
const boxes=await p.$$eval('.tnode .tn-body',x=>x.map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]}));
ok(!boxes.some((a,i)=>boxes.some((b,j)=>j>i&&a[0]<b[2]-2&&b[0]<a[2]-2&&a[1]<b[3]-2&&b[1]<a[3]-2)),'no skills overlap');
ok(await p.evaluate(()=>{const c=document.querySelector('.tcanvas');return c.offsetWidth*UI.tv.t1.z<=document.querySelector('#tboard').clientWidth+1}),'the whole tree fits the phone screen when it opens');
await p.screenshot({path:sp+'/tree-board-start.png',fullPage:true});

// ---- mouse drag moves the whole branch, others stay
let before=await pos();let [cx,cy]=await center(p,'a');const zz=await p.evaluate(()=>UI.tv.t1.z);
await p.mouse.move(cx,cy);await p.mouse.down();for(let i=1;i<=10;i++)await p.mouse.move(cx+6*i,cy+2*i);
await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const live=await rect(p,'a');await p.mouse.up();await wait(250);
let after=await pos();const dl=k=>[after[k][0]-before[k][0],after[k][1]-before[k][1]];
ok(['a','b','c'].every(k=>Math.abs(dl(k)[0]-60/zz)<=2&&Math.abs(dl(k)[1]-20/zz)<=2),`branch a→b→c moved together by ${JSON.stringify(dl('a'))} (60×20 px at ${Math.round(zz*100)}%)`);
ok(dl('d')[0]===0&&dl('d')[1]===0&&dl('goal')[0]===0,'other skills and the goal stayed put');
ok(await p.locator('.sheet').count()===0,'dragging does not open the skill sheet');
const settled=await rect(p,'a');ok(Math.abs(settled.x-live.x)<=2&&Math.abs(settled.y-live.y)<=2,'no jump when the drag ends');
await wait(3000);const cloud=JSON.parse(db.users.u1.core.json).trees[0];
ok(cloud.nodes.find(n=>n.id==='a').x===after.a[0],'new positions synced to the account');

// ---- tap still opens the sheet
await p.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="d"]')));await p.click('.tnode[data-node="d"] .tn-body');await wait(150);
ok((await p.textContent('.sheet h3'))==='Theory','tapping a skill opens its sheet');await p.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));

// ---- dragging past the left edge keeps everything on the board
await p.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="d"]')));before=await pos();[cx,cy]=await center(p,'d');await p.mouse.move(cx,cy);await p.mouse.down();
for(let i=1;i<=12;i++)await p.mouse.move(cx-40*i,cy);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const live2=await rect(p,'d');await p.mouse.up();await wait(250);
const minLeft=await p.$$eval('.tnode',x=>Math.min(...x.map(e=>e.offsetLeft)));
ok(minLeft>=0,`after dropping off the left edge every skill is still on the board (min left ${minLeft})`);
const s2=await rect(p,'d'),bl=await p.locator('#tboard').boundingBox();ok(s2.x>=bl.x-1&&s2.x+s2.width<=bl.x+bl.width+1&&s2.y>=bl.y-1&&s2.y+s2.height<=bl.y+bl.height+1,`a skill dropped off the left edge is brought back into view (live ${Math.round(live2.x)},${Math.round(live2.y)} → ${Math.round(s2.x)},${Math.round(s2.y)}, board left ${Math.round(bl.x)})`);

// ---- a re-render during a drag waits until the drop
await p.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="a"]')));await wait(120);[cx,cy]=await center(p,'a');await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+20,cy+10);await p.mouse.move(cx+30,cy+10);
await p.evaluate(()=>{document.querySelector('#tboard')._mark=1;render()});
ok(await p.evaluate(()=>UI.renderPending===true&&document.querySelector('#tboard')._mark===1),'render during drag is deferred');
await p.mouse.up();await wait(150);ok(await p.evaluate(()=>!UI.renderPending&&!UI.treeDragging&&document.querySelector('#tboard')._mark===undefined),'deferred render runs after the drop');

// ---- + on goal adds a top-level skill, + on a skill adds a sub-skill
await p.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="goal"]')));await p.click('.tnode[data-node="goal"] .tn-add');await wait(100);ok(await p.locator('.cmp').count()===1&&(await p.getAttribute('.cmp-name','placeholder')).startsWith('Skill name')&&await p.locator('.backdrop').count()===0,'goal + opens the add box (no blurred sheet)');
await p.fill('.cmp-name','Scales 1h');await p.press('.cmp-name','Enter');await wait(200);await p.press('.cmp-name','Escape');await wait(60);
t=await T();const sc=t.nodes.find(n=>n.name==='Scales');ok(sc&&sc.parentId===null&&sc.x!=null,'new top-level skill placed on the board');
await p.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="d"]')));await p.click('.tnode[data-node="d"] .tn-add');await wait(100);ok((await p.getAttribute('.cmp-name','placeholder')).startsWith('Sub-skill of Theory'),'skill + opens the box for a sub-skill of Theory');
await p.fill('.cmp-name','Modes');await p.press('.cmp-name','Enter');await wait(200);await p.press('.cmp-name','Escape');await wait(60);
t=await T();const md=t.nodes.find(n=>n.name==='Modes'),dn=t.nodes.find(n=>n.id==='d');ok(md&&md.parentId==='d'&&md.y===dn.y+184,'sub-skill placed one level under its parent');
const boxes2=await p.$$eval('.tnode .tn-body',x=>x.map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]}));
ok(!boxes2.some((a,i)=>boxes2.some((b,j)=>j>i&&a[0]<b[2]-2&&b[0]<a[2]-2&&a[1]<b[3]-2&&b[1]<a[3]-2)),'new skills do not overlap existing ones');

// ---- reload keeps positions; second device gets them
before=await pos();await p.reload();await wait(800);await p.evaluate(()=>{UI.view='tree';UI.treeId='t1';render()});
ok(JSON.stringify(await pos())===JSON.stringify(before),'positions survive a reload');
await wait(1500);
const q=await H.device(b,db,{errs,signedIn:true,w:1180,h:820});await q.goto(H.URL);await wait(900);
await q.evaluate(()=>{UI.view='tree';UI.treeId='t1';render()});await wait(200);
const qp=await q.evaluate(()=>{const t=S.trees[0];const o={goal:[t.gx,t.gy]};for(const n of t.nodes)o[n.id]=[n.x,n.y];return o});
ok(JSON.stringify(qp)===JSON.stringify(before),'second device shows the same arrangement');
await q.screenshot({path:sp+'/tree-board-ipad.png'});

// ---- touch: press-and-hold then drag moves the branch; a quick swipe does not
const tp=await H.device(b,db,{errs,signedIn:true,touch:true});await tp.goto(H.URL);await wait(900);
await tp.evaluate(()=>{UI.view='tree';UI.treeId='t1';render()});await wait(200);
// Check the tap first: after a raw CDP drag, Chrome swallows the click from the next synthetic tap.
await tp.tap('.tnode[data-node="b"] .tn-body');await wait(300);
ok((await tp.textContent('.sheet h3'))==='Barre','a quick tap opens the sheet on touch screens');
await tp.evaluate(()=>document.querySelectorAll('.backdrop').forEach(e=>e.remove()));await wait(300);
const cdp=await tp.context().newCDPSession(tp);const tch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:Math.round(x),y:Math.round(y)}]});
const tpos=()=>tp.evaluate(()=>{const t=S.trees[0];const o={};for(const n of t.nodes)o[n.id]=[n.x,n.y];return o});
let tb=await tpos();await tp.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="d"]')));await wait(120);[cx,cy]=await center(tp,'d');
await tch('touchStart',cx,cy);await wait(420);for(let i=1;i<=8;i++){await tch('touchMove',cx+10*i,cy+5*i);await wait(16)}await tch('touchEnd');await wait(250);
let ta=await tpos();const md2=[ta.d[0]-tb.d[0],ta.d[1]-tb.d[1]],mm=[ta[md.id][0]-tb[md.id][0],ta[md.id][1]-tb[md.id][1]];
const tz=await tp.evaluate(()=>UI.tv.t1.z);ok(Math.abs(md2[0]-80/tz)<=3&&Math.abs(md2[1]-40/tz)<=3&&mm[0]===md2[0]&&mm[1]===md2[1],`touch hold-and-drag moved Theory + Modes by ${JSON.stringify(md2)} (80×40 px at ${Math.round(tz*100)}%)`);
ok(await tp.locator('.sheet').count()===0,'touch drag does not open the sheet');
tb=await tpos();await tp.evaluate(()=>showNode($('#tboard'),S.trees[0],document.querySelector('.tnode[data-node="a"]')));await wait(120);[cx,cy]=await center(tp,'a');await tch('touchStart',cx,cy);for(let i=1;i<=4;i++){await tch('touchMove',cx-15*i,cy);await wait(10)}await tch('touchEnd');await wait(250);
ta=await tpos();ok(ta.a[0]===tb.a[0]&&ta.a[1]===tb.a[1],'a quick swipe does not move the skill (it moves the view instead)');await wait(900);

// ---- − removes a skill and its sub-skills (after asking)
await p.evaluate(()=>{UI.view='tree';UI.treeId='t1';render()});await wait(1600);
await p.click('.tnode[data-node="b"] .tn-del');await wait(200);
t=await T();ok(!t.nodes.some(n=>n.id==='b'||n.id==='c')&&t.nodes.some(n=>n.id==='a'),'− removed Barre and its sub-skill Solos');
ok(msgs.length===0&&(await p.textContent('#utoast')).includes('Removed Barre and 1 sub-skill'),'no browser popup; toast says "'+(await p.textContent('#utoast span'))+'"');
await p.click('#utoast button');await wait(200);t=await T();ok(t.nodes.some(n=>n.id==='b')&&t.nodes.some(n=>n.id==='c'),'Undo brings Barre and Solos back');
await p.click('.tnode[data-node="b"] .tn-del');await wait(200);

// ---- tidy up restores the automatic layout
const pre=await pos();await p.click('[data-act=tg-tidy]');await wait(200);ok(msgs.length===0&&(await p.textContent('#utoast')).includes('Tree tidied up'),'Tidy up needs no popup');
await p.click('#utoast button');await wait(200);ok(JSON.stringify(await pos())===JSON.stringify(pre),'Undo restores the arrangement');
await p.click('[data-act=tg-tidy]');await wait(200);
const exp=await p.evaluate(()=>{const c=JSON.parse(JSON.stringify(S.trees[0]));c.nodes.forEach(n=>{delete n.x;delete n.y});delete c.gx;delete c.gy;layoutTree(c,false);const o={goal:[c.gx,c.gy]};for(const n of c.nodes)o[n.id]=[n.x,n.y];return o});
ok(JSON.stringify(await pos())===JSON.stringify(exp),'Tidy up resets to the automatic layout');
await p.screenshot({path:sp+'/tree-board-end.png',fullPage:true});
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
