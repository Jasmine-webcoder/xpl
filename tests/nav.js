// Navigation: back button, decide tab, breadcrumb, FAB tooltip, scroll position.
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve();const b=await chromium.launch();let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const p=await H.device(b,H.makeDB(),{signedIn:true,w:390,h:844});await p.goto(H.URL);await wait(600);

// ---- back button: appears after navigating away from Home -------------------
await p.click('#tabs [data-v=tasks]');await wait(300);
ok((await p.evaluate(()=>document.querySelector('.hdr-back')!==null)),'back button shows after leaving Home');
await p.click('.hdr-back');await wait(300);
ok(await p.evaluate(()=>UI.view==='home'),'back returns to Home');

// ---- decide tab: opens inside Quests, tasks tab stays active ---------------
await p.evaluate(()=>{while(openQuests().length<2)S.tasks.push({id:uid(),title:'Quest '+S.tasks.length,diff:'easy',done:false,open:true,children:[]});save()});await wait(200);
await p.click('#tabs [data-v=tasks]');await wait(300);
await p.click('.dice-strip');await wait(300);
ok(await p.evaluate(()=>UI.view==='decide'),'decide view opens from Quests');
ok(await p.evaluate(()=>document.querySelector('#tabs [data-v=tasks].on')!==null),'tasks tab active on decide page');

// ---- breadcrumb: shows inside a tree ---------------------------------------
await p.evaluate(()=>{
  S.trees=[{id:'t1',goal:'Learn guitar',emoji:'🎯',createdAt:dkey(),nodes:[]}];
  UI.treeId='t1';UI.view='tree';render();window.scrollTo(0,0);
});await wait(300);
ok((await p.evaluate(()=>document.querySelector('.bc')!==null)),'breadcrumb shows in tree view');
ok(await p.evaluate(()=>document.querySelector('.bc').textContent.includes('Learn guitar')),'breadcrumb names the goal');

// ---- FAB tooltip: changes per view -----------------------------------------
const t1=await p.evaluate(()=>{const f=document.querySelector('#fab');return f?f.getAttribute('title'):null;});
ok(t1&&t1.includes('Add skill'),'FAB tooltip on tree page mentions skill');
await p.click('#tabs [data-v=home]');await wait(300);
const t2=await p.evaluate(()=>{const f=document.querySelector('#fab');return f?f.getAttribute('title'):null;});
ok(t2&&t2.includes('Add habit'),'FAB tooltip on home page mentions habit');
await p.click('#tabs [data-v=cal]');await wait(300);
const t3=await p.evaluate(()=>{const f=document.querySelector('#fab');return f?f.getAttribute('title'):null;});
ok(t3&&t3.includes('Plan a task'),'FAB tooltip on cal page mentions a task');

// ---- back button hidden on home --------------------------------------------
await p.evaluate(()=>{UI.hist=[];UI.view='home';render();window.scrollTo(0,0)});await wait(300);
ok((await p.evaluate(()=>document.querySelector('.hdr-back')===null)),'no back button on Home');

console.log(fails===0?'\nALL NAV TESTS PASSED':`\n${fails} NAV TEST(S) FAILED`);
process.exitCode=fails?1:0;await b.close();srv.close();})();
