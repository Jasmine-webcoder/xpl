// v56: tidy skill trees wrap into rows instead of growing sideways (imports and Tidy up)
const {chromium}=require('playwright');const H=require('./harness');const fs=require('fs'),os=require('os'),path=require('path');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));const sp=__dirname;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'xpwrap-'));
let md='# Web developer\n\n';
for(const [t,sk] of [['HTML',['Tags','Forms','Tables','Semantics','Media','Meta tags','Accessibility','SEO basics']],['CSS',['Selectors','Box model','Flexbox','Grid','Colours','Fonts','Animations','Media queries','Variables']],['JavaScript',['Variables','Functions','Arrays','Objects','DOM','Events','Fetch','Promises','Modules','Classes']],['Tools',['Git','Terminal','DevTools','npm','Deploying','Testing','Linting','Debugging']]])
  md+=`## ${t}\n`+sk.map(s=>`- ${s} 4h\n`+(s==='Flexbox'?'  - Alignment\n  - Wrapping\n':'')).join('')+'\n';
fs.writeFileSync(tmp+'/web.md',md);
fs.writeFileSync(tmp+'/extra.md','# Extra\n\n## Design\n- Colour theory\n- Layout\n- Type\n- Icons\n');
// tree geometry, read in the page
const GEO=()=>{const tr=S.trees.find(t=>t.id===UI.treeId)||S.trees[0],P=[{id:'goal',x:tr.gx,y:tr.gy},...tr.nodes.map(n=>({id:n.id,x:n.x,y:n.y,p:n.parentId}))];
  const xs=P.map(p=>p.x);let overlap=0,above=0;
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)if(Math.abs(P[i].x-P[j].x)<96&&Math.abs(P[i].y-P[j].y)<100)overlap++;
  for(const n of tr.nodes){const par=n.parentId?tr.nodes.find(m=>m.id===n.parentId):{y:tr.gy};if(!(n.y>par.y))above++}
  return{w:Math.max(...xs)-Math.min(...xs),overlap,above,n:tr.nodes.length,wrap:tr.nodes.filter(n=>n.wrap).length,rails:[...document.querySelectorAll('.tlink')].filter(e=>/H/.test(e.getAttribute('d'))).length}};
(async()=>{const b=await chromium.launch(),srv=await H.serve(8765),errs=[];const URL='http://localhost:8765/';
  for(const ph of [true,false]){const tag=ph?'phone':'desktop';
    const p=await H.device(b,H.makeDB(),ph?{errs,signedIn:true,w:390,h:844,touch:true,scale:2}:{errs,signedIn:true,w:1280,h:860});await p.goto(URL);await wait(700);
    await p.evaluate(()=>{S.trees=[];save();UI.view='tree';UI.treeId=null;render()});await wait(200);
    // ---- import a big outline into a new goal
    await p.click('[data-act=tg-import]');await wait(150);await p.setInputFiles('.sheet .imp-file',tmp+'/web.md');await wait(400);
    await p.click('.sheet [value=ok]');await wait(800);await p.evaluate(()=>document.querySelectorAll('#utoast').forEach(e=>e.remove()));
    const g=await p.evaluate(GEO);
    ok(g.n===41,tag+': all 41 items imported');
    ok(g.w<=(ph?4:10)*112,tag+': tree stays narrow ('+g.w+'px wide, was about 3900px)');
    ok(g.overlap===0,tag+': no two cards overlap');
    ok(g.above===0,tag+': every skill sits below what it hangs from');
    ok(g.wrap>0&&g.rails>0,tag+': wrapped rows get a side line ('+g.wrap+' wrapped, '+g.rails+' side lines)');
    if(ph){await p.screenshot({path:sp+'/treewrap-phone.png'});
      const z=await p.evaluate(()=>UI.tv[UI.treeId].z);ok(z>=.6,'phone: opens readable ('+Math.round(z*100)+'%)')}
    else await p.screenshot({path:sp+'/treewrap-desktop.png'});
    if(!ph){
      // ---- import into this goal: goes below the tree, centred under the goal
      const before=await p.evaluate(()=>{const tr=S.trees[0];return{maxY:Math.max(...tr.nodes.map(n=>n.y)),gx:tr.gx,n:tr.nodes.length}});
      await p.evaluate(()=>importSheet(S.trees[0]));await wait(150);await p.setInputFiles('.sheet >> nth=-1 >> .imp-file',tmp+'/extra.md');await wait(400);
      ok(await p.inputValue('.sheet >> nth=-1 >> select[name=dest]')==='here','import into this goal by default');
      await p.click('.sheet >> nth=-1 >> [value=ok]');await wait(700);
      const e=await p.evaluate(n0=>{const tr=S.trees[0],nw=tr.nodes.slice(n0),xs=nw.map(n=>n.x);return{minY:Math.min(...nw.map(n=>n.y)),mid:(Math.min(...xs)+Math.max(...xs))/2,top:nw.find(n=>!n.parentId)}},before.n);
      ok(e.minY>before.maxY,'added block sits below the existing tree');
      ok(Math.abs(e.mid-before.gx)<60&&e.top.wrap,'centred under the goal, with a side line from the goal');
      ok((await p.evaluate(GEO)).overlap===0,'no overlaps after adding');
      // ---- reconnecting clears the side-line flag
      const cleared=await p.evaluate(()=>{const tr=S.trees[0],n=tr.nodes.find(x=>x.wrap&&x.parentId);const t=tr.nodes.find(x=>x.kind==='topic'&&x.id!==n.parentId);setParent(tr,n,t.id,true);return!n.wrap});
      ok(cleared,'moving a skill to another parent drops its side line');
      // ---- Tidy up a wide hand-made tree
      await p.evaluate(()=>{const t=dkey();S.trees=[{id:'w1',goal:'Wide',emoji:'🎯',color:'#e46bff',createdAt:t,doneAt:null,gx:1100,gy:0,
        nodes:Array.from({length:20},(_,i)=>({id:'n'+i,name:'Skill '+i,emoji:'📘',skillId:null,hours:5,parentId:null,unlockedAt:t,startMin:null,doneAt:null,x:i*112,y:184}))}];save();UI.view='tree';UI.treeId='w1';resetTreeView('w1');render()});await wait(400);
      const w0=(await p.evaluate(GEO)).w;await p.click('[data-act=tg-tidy]');await wait(400);const t1=await p.evaluate(GEO);
      ok(w0>2000&&t1.w<=10*112&&t1.overlap===0&&t1.above===0,'Tidy up wraps a 20-wide row ('+w0+'px → '+t1.w+'px)');
      await p.click('#utoast button');await wait(300);
      ok(await p.evaluate(()=>{const tr=S.trees[0];return tr.nodes.every((n,i)=>n.x===i*112&&n.y===184&&!n.wrap)&&tr.gx===1100}),'Undo puts every skill back');
      // ---- a small tree stays a plain tree (no side lines)
      await p.evaluate(()=>{const tr=S.trees[0];tr.nodes=tr.nodes.slice(0,3);render()});await p.click('[data-act=tg-tidy]');await wait(300);
      const s3=await p.evaluate(GEO);ok(s3.wrap===0&&s3.rails===0,'3 skills: one row, ordinary lines')}
    await p.context().close()}
  ok(errs.length===0,'no page errors '+errs.join(' | '));
  fs.rmSync(tmp,{recursive:true,force:true});await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
