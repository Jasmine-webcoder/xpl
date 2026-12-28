// DayLog module: record / amend / revoke / restore and the read surface.
// Each verb chain runs inside a single page.evaluate so entry object references stay valid.
const {chromium}=require('playwright');const H=require('./harness');
(async()=>{const srv=await H.serve();const b=await chromium.launch();let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const p=await H.device(b,H.makeDB(),{signedIn:true,w:390,h:844});await p.goto(H.URL);await wait(500);
// Seed a clean slate: one skill, one daily habit, one task, one goal tree, empty log.
await p.evaluate(()=>{
  S.gold=100;S.xp=0;
  S.skills=[{id:'g1',name:'Guitar',emoji:'🎸',minutes:0,color:'#ff0000',asc:{}}];
  S.habits=[{id:'hv',name:'Vitamins',emoji:'💊',createdAt:dkey()}];
  S.trees=[{id:'t1',goal:'Learn guitar',emoji:'🎯',createdAt:dkey(),
    nodes:[{id:'n1',skillId:'g1',name:'Chords',hours:1,emoji:'🎸',doneAt:null,unlockedAt:dkey()}]}];
  S.tasks=[{id:'tk',title:'Practice',diff:'medium',due:dkey(),done:false,children:[]}];
  S.log={};S.settings={remind:{on:false}};UI.today=dkey();
  save();render()});await wait(200);

// ---- record / revoke / restore a time session ------------------------------
const t1=await p.evaluate(()=>{
  const r=DayLog.record('time',{skillId:'g1',minutes:30,title:'Pomodoro'});
  const a={created:!!r.entry&&r.entry.minutes===30, xp:S.xp, gold:S.gold, min:getSkill('g1').minutes};
  const u=DayLog.revoke(r.entry);
  a.revoked=!!u.undo; a.xp2=S.xp; a.gold2=S.gold; a.min2=getSkill('g1').minutes;
  a.empty=(S.log[dkey()]||[]).length===0;
  DayLog.restore(u.undo);
  a.restored=S.xp===60&&S.gold===106&&getSkill('g1').minutes===30;
  return a;
});
ok(t1.created&&t1.xp===60&&t1.gold===106&&t1.min===30,'time record creates + pays');
ok(t1.revoked&&t1.xp2===0&&t1.gold2===100&&t1.min2===0&&t1.empty,'revoke time pays back + removes');
ok(t1.restored,'restore re-applies time');

// ---- amend time: 30 min -> 20 min, nets the balance -------------------------
const t2=await p.evaluate(()=>{
  const e=S.log[dkey()].find(x=>x.type==='time');
  DayLog.amend(e,{minutes:20});
  return{xp:S.xp,gold:S.gold,min:getSkill('g1').minutes,em:e.minutes};
});
ok(t2.xp===40&&t2.gold===104&&t2.min===20&&t2.em===20,'amend nets +20 min and adjusts XP/gold');

// ---- habit check-in + revoke ----------------------------------------------
const t3=await p.evaluate(()=>{
  DayLog.record('habit',{skillId:'g1',title:'Checked in'});
  const a={xp:S.xp,gold:S.gold};
  const e=DayLog.find('habit','g1',dkey());DayLog.revoke(e);
  a.xp2=S.xp;a.gold2=S.gold;return a;
});
ok(t3.xp===55&&t3.gold===107,'habit check-in +15 XP / +1 gold');
ok(t3.xp2===40&&t3.gold2===104,'revoke habit pays back');

// ---- daily habit tick + untick --------------------------------------------
const t4=await p.evaluate(()=>{
  DayLog.record('daily',{habitId:'hv',title:'Did Vitamins'});
  const a={xp:S.xp,gold:S.gold,done:DayLog.habitDone(getHabit('hv'),dkey())};
  const e=DayLog.find('daily','hv',dkey());DayLog.revoke(e);
  a.xp2=S.xp;a.gold2=S.gold;a.done2=DayLog.habitDone(getHabit('hv'),dkey());return a;
});
ok(t4.xp===45&&t4.gold===105&&t4.done,'daily tick +5 XP / +1 gold');
ok(t4.xp2===40&&t4.gold2===104&&!t4.done2,'revoke daily unticks');

// ---- a task: done and paid once, revoke restores -------------------
const t5=await p.evaluate(()=>{
  const before=S.tasks[0].due;
  DayLog.record('task',{taskId:'tk',title:'Practice',xp:25,gold:12});
  const a={once:S.tasks[0].done&&S.tasks[0].due===before&&!DayLog.record('task',{taskId:'tk',title:'Practice',xp:25,gold:12}).entry,min:getSkill('g1').minutes,xp:S.xp};
  const e=DayLog.find('task','tk',dkey());const u=DayLog.revoke(e);
  a.back=!S.tasks[0].done&&S.tasks[0].due===before;a.xp2=S.xp;a.min2=getSkill('g1').minutes;return a;
});
ok(t5.once&&t5.min===20&&t5.xp===65,'a task earns once');
ok(t5.back&&t5.xp2===40&&t5.min===20,'taking it back opens it again and pays back');

// ---- goalcheck + revoke -----------------------------------------------------
const t6=await p.evaluate(()=>{
  DayLog.record('goalcheck',{treeId:'t1',title:'Worked on Learn guitar'});
  const a={checked:DayLog.goalChecked('t1',dkey()),xp:S.xp,doneAt:S.trees.find(t=>t.id==='t1').nodes[0].doneAt};
  const e=DayLog.find('goalcheck','t1',dkey());DayLog.revoke(e);
  a.checked2=DayLog.goalChecked('t1',dkey());a.xp2=S.xp;return a;
});
ok(t6.checked&&t6.xp===55&&t6.doneAt===null,'goalcheck recorded, does not complete tree skills');
ok(!t6.checked2&&t6.xp2===40,'revoke goalcheck');

// ---- non-repeating task done / undone --------------------------------------
const t7=await p.evaluate(()=>{
  S.tasks=[{id:'tk2',title:'One-off',diff:'easy',rep:null,due:dkey(),done:false,children:[]}];save();
  DayLog.record('task',{taskId:'tk2',title:'One-off',xp:10,gold:5});
  const a={done:S.tasks.find(t=>t.id==='tk2').done};
  const e=DayLog.find('task','tk2',dkey());DayLog.revoke(e);
  a.done2=S.tasks.find(t=>t.id==='tk2').done;return a;
});
ok(t7.done,'non-repeating task marked done');
ok(!t7.done2,'revoke non-repeating task un-does it');

// ---- read surface -----------------------------------------------------------
const t8=await p.evaluate(()=>{
  DayLog.record('task',{taskId:'tk2',title:'One-off',xp:10,gold:5});
  const es=DayLog.entries(dkey());
  return{n:es.length,hasTime:!!es.find(e=>e.type==='time'),hasTask:!!es.find(e=>e.type==='task'),
    find:!!DayLog.find('time','g1',dkey()),skillDone:DayLog.skillDone('g1',dkey()),
    count:DayLog.count('task',dkey()),tally:DayLog.tally(dkey(),dkey()),
    canTime:DayLog.canAmend(DayLog.find('time','g1',dkey())),canTree:DayLog.canAmend(DayLog.find('tree','n1',dkey())),};
});
ok(t8.n===2&&t8.hasTime&&t8.hasTask,'entries returns today\'s log');
ok(t8.find&&t8.skillDone,'find / skillDone work');
ok(t8.count===1,'count counts kind entries');
ok(t8.tally.tasks===1&&t8.tally.minutes===20,'tally sums tasks/minutes');
ok(t8.canTime&&!t8.canTree,'canAmend gates on editable kinds');

// ---- penalty re-charge on time revoke --------------------------------------
const t9=await p.evaluate(()=>{
  S.gold=100;
  S.log[addDays(dkey(),-1)]=[{id:'p1',type:'penalty',skillId:'g1',xp:0,gold:-3,title:'Missed Guitar'}];
  const r=DayLog.record('time',{skillId:'g1',minutes:5,title:'x'},addDays(dkey(),-1));
  const a={g:S.gold,revpen:r.entry&&r.entry.rev&&r.entry.rev.penalty};
  const day=addDays(dkey(),-1);const e=(S.log[day]||[]).find(x=>x.type==='time');
  DayLog.revoke(e);
  a.g2=S.gold;a.penaltyRestored=(S.log[day]||[]).some(x=>x.type==='penalty');return a;
});
ok(t9.g===104,'logging time on a penalised day earns + refunds (100+1+3)');
ok(t9.revpen===-3,'rev snapshot stores the refunded penalty');
ok(t9.g2===100&&t9.penaltyRestored,'revoking that time re-charges the penalty and pays back');

// ---- old entry without rev snapshot: best-effort reversal -------------------
const t10=await p.evaluate(()=>{
  S.xp=60;S.gold=104;
  const day=addDays(dkey(),-5);const e={id:'old',type:'habit',skillId:'g1',xp:15,gold:3,title:'old'};
  (S.log[day]=(S.log[day]||[])).push(e);save();
  const r=DayLog.revoke(e);
  return{xp:S.xp,gold:S.gold,hadUndo:!!r.undo};
});
ok(t10.xp===45&&t10.gold===101&&t10.hadUndo,'old entry without rev still pays back');

console.log(fails===0?'\nALL DAYLOG TESTS PASSED':`\n${fails} DAYLOG TEST(S) FAILED`);
process.exitCode=fails?1:0;await b.close();srv.close();})();
