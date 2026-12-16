// Quest timing: start/stop a timer on a quest, track minutes, earn XP.
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve();const b=await chromium.launch();let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const p=await H.device(b,H.makeDB(),{signedIn:true,w:390,h:844});await p.goto(H.URL);await wait(600);
// Seed: one skill, one quest linked to it
await p.evaluate(()=>{
  S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',minutes:0,xp:0,gold:0,color:'#ff0000',createdAt:dkey(),asc:{}}];
  S.tasks=[{id:'q1',title:'Practice scales',diff:'medium',done:false,open:true,children:[],skillId:'g1',minutes:0,due:null,rep:null}];
  S.gold=100;S.xp=0;save();render()});await wait(300);
await p.click('#tabs [data-v=tasks]');await wait(300);

// ---- start timing a quest from its row -------------------------------
await p.click('.tstart');await wait(300);
ok(await p.evaluate(()=>S.timer.questId==='q1'&&S.timer.running&&S.timer.skillId==='g1'),'quest timer starts, skillId from quest');
ok(await p.evaluate(()=>document.querySelector('.tstop')!==null),'stop button shows when timing');

// Simulate 5 minutes elapsed then stop (enough for XP + gold)
await p.evaluate(()=>{const t=S.timer;t.startedAt=Date.now()-300000;t.running=true;save();render()});await wait(300);
await p.click('.tstop');await wait(300);
const t1=await p.evaluate(()=>({min:S.tasks[0].minutes,xp:S.xp,gold:S.gold,qid:S.timer.questId}));
ok(t1.qid===''&&t1.min>=0.1,'quest minutes tracked after stopping');
ok(t1.xp>0&&t1.gold>0,'XP and gold earned for quest time');

// ---- start timing again, add more minutes ----------------------------
await p.click('.tstart');await wait(300);
await p.evaluate(()=>{const t=S.timer;t.startedAt=Date.now()-300000;t.running=true;save();render()});await wait(300);
await p.click('.tstop');await wait(300);
const t2=await p.evaluate(()=>({min:S.tasks[0].minutes,xp:S.xp,gold:S.gold}));
ok(t2.min>t1.min,'minutes accumulate across sessions');

// ---- quest without skill: time tracked, no XP ------------------------
await p.evaluate(()=>{
  S.tasks=[{id:'q2',title:'No-skill quest',diff:'easy',done:false,open:true,children:[],skillId:null,minutes:0,due:null,rep:null}];
  S.gold=100;S.xp=0;S.timer={mode:'pomo',skillId:'',questId:'',running:false,startedAt:0,acc:0,duration:25*60000,phase:'work',cycles:0,cdMin:25};
  save();render()});await wait(300);
await p.click('#tabs [data-v=tasks]');await wait(300);
await p.click('.tstart');await wait(300);
await p.evaluate(()=>{const t=S.timer;t.startedAt=Date.now()-300000;t.running=true;save();render()});await wait(300);
await p.click('.tstop');await wait(300);
const t3=await p.evaluate(()=>({min:S.tasks.find(t=>t.id==='q2').minutes,xp:S.xp,gold:S.gold}));
ok(t3.min>=0.1,'quest without skill still tracks minutes');
ok(t3.xp===0&&t3.gold===100,'quest without skill earns no XP/gold');

// ---- timer card shows quest name -------------------------------------
await p.evaluate(()=>{
  S.tasks=[{id:'q3',title:'Timer test',diff:'medium',done:false,open:true,children:[],skillId:'g1',minutes:0,due:null,rep:null}];
  S.timer={mode:'pomo',skillId:'g1',questId:'q3',running:true,startedAt:Date.now(),acc:0,duration:25*60000,phase:'work',cycles:0,cdMin:25};
  UI.view='home';save();render()});await wait(300);
ok(await p.evaluate(()=>document.querySelector('.t-rate').textContent.includes('Timer test')),'timer card shows quest name');

// ---- picking a quest from the timer's menu shows it on the chip (idle) ----
for(const [qid,title,sk] of [['q4','Learn a riff','g1'],['q5','Clean desk',null]]){
  await p.evaluate(([qid,title,sk])=>{S.tasks=[{id:qid,title,diff:'easy',done:false,open:true,children:[],skillId:sk,minutes:0,due:null,rep:null}];
    S.timer={mode:'pomo',skillId:'',questId:'',running:false,startedAt:0,acc:0,duration:25*60000,phase:'work',cycles:0,cdMin:25};UI.view='home';save();render()},[qid,title,sk]);await wait(200);
  await p.click('.t-chip[data-act=t-sk]');await wait(150);await p.click(`.pop .mi[data-v="q:${qid}"]`);await wait(200);
  const chip=await p.textContent('.t-chip[data-act=t-sk]');
  ok(chip.includes(title)&&!chip.includes('No skill'),`picked quest shows on the timer chip (${sk?'with':'without'} a skill): ${chip.trim()}`);
  ok(await p.evaluate(([qid,sk])=>S.timer.questId===qid&&S.timer.skillId===(sk||''),[qid,sk]),`picking keeps the quest's linked skill (${sk||'none'})`);
  if(sk)ok(chip.includes('Guitar'),'chip names the linked skill too');
  await p.click('[data-act=t-start]');await wait(200);
  ok((await p.textContent('.t-rate')).includes(title),'running: the line under the timer names the quest');
  if(!sk)ok((await p.textContent('.t-rate')).includes('link a skill'),'no skill: says how to earn XP');
  await p.evaluate(()=>timerReset());await wait(100)}

console.log(fails===0?'\nALL QUEST TIMING TESTS PASSED':`\n${fails} QUEST TIMING TEST(S) FAILED`);
process.exitCode=fails?1:0;await b.close();srv.close();})();
