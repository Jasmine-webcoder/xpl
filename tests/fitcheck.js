// Pages fit the screen: no page scroll on the open tree, the calendar, or short pages; long pages still scroll.
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
for(const [w,h,n] of [[390,844,'phone'],[1180,820,'iPad'],[1440,900,'desktop']]){
  const p=await H.device(b,db,{errs,signedIn:true,w,h});await p.goto(H.URL);await p.waitForTimeout(500);
  await p.evaluate(()=>{const s=S.skills[0],tr={id:'t1',goal:'Coder',emoji:'🎯',color:'#e46bff',createdAt:dkey(),doneAt:null,nodes:[]};
    for(let i=0;i<4;i++)tr.nodes.push({id:'n'+i,name:'Skill '+i,emoji:'💻',skillId:s.id,hours:5,parentId:i?'n0':null,unlockedAt:i?null:dkey(),startMin:i?null:0,doneAt:null});S.trees=[tr];save()});
  const fits=()=>p.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1);
  await p.evaluate(()=>{UI.view='tree';UI.treeId='t1';render()});await p.waitForTimeout(200);
  ok(await fits(),n+': open skill tree fits');ok(await p.evaluate(()=>$('#tboard').getBoundingClientRect().bottom<=innerHeight),n+': tree board ends inside the window');
  for(const v of ['day','week','month','year']){await p.evaluate(v=>{UI.view='cal';setCalView(v);render()},v);await p.waitForTimeout(120);ok(await fits(),`${n}: calendar ${v} fits`)}
  for(const v of ['shop','decide','tasks']){await p.evaluate(v=>{UI.view=v;render()},v);await p.waitForTimeout(120);ok(await fits(),`${n}: ${v} with little data has no scroll`)}
  await p.evaluate(()=>{for(let i=0;i<14;i++)S.skills.push({...S.skills[0],id:'x'+i,name:'Habit '+i});save();UI.view='skills';render()});await p.waitForTimeout(150);
  ok(!(await fits()),n+': a long Skills page still scrolls');
  await p.close()}
console.log('errors',errs);ok(!errs.length,'no page errors');await b.close();srv.close()})();
