// v38: date menu fits, custom repeat, quest time (row, calendar, reminder), Pop out hidden on touch, themes, game-style locking, glyphs
const {chromium}=require('playwright');const H=require('./harness');
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)process.exitCode=1};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(),srv=await H.serve(),db=H.makeDB(),errs=[];
let p=await H.device(b,db,{errs,signedIn:true,w:390,h:844,touch:true});await p.goto(H.URL);await wait(700);
await p.evaluate(()=>{S.tasks=[];UI.view='tasks';save();render()});await wait(200);
// ---- date menu: everything on screen, no scrollbar
await p.click('[data-act=cmp-add]');await wait(150);await p.keyboard.type('Gym');
await p.click('.cmp-chip[data-k=date]');await wait(200);
await p.screenshot({path:__dirname+'/b38-date.png'});
const fit=await p.evaluate(()=>{const m=document.querySelector('.cmp-panel')||document.querySelector('.pop.menu'),box=document.querySelector('.cmp.dock')||m,r=box.getBoundingClientRect();
  const sc=[m,...m.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+1&&/auto|scroll/.test(getComputedStyle(e).overflowY)).map(e=>e.className);return{top:r.top,bot:Math.round(r.bottom),vh:innerHeight,sc}});
ok(fit.top>=0&&fit.bot<=fit.vh&&fit.sc.length===0,'date menu fits on a phone, no scrollbar '+JSON.stringify(fit));
const sq=await p.evaluate(()=>[...document.querySelectorAll('.mcal-g button')].slice(0,3).map(x=>{const r=x.getBoundingClientRect();return Math.abs(r.width-r.height)}));
ok(sq.length&&sq.every(d=>d<1),'date circles are round (width = height)');
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await wait(150);
// custom repeat (the Calendar's, since v89): Mon–Fri + Sat, every 2 weeks
await p.evaluate(()=>{UI.view='cal';render();openPlan({date:dkey()})});await wait(400);await p.fill('.pe .cmp-name','Gym');await p.click('.pe [data-x=rep]');await wait(200);await p.click('.pe-date [data-v="rep:custom"]');await wait(200);
await p.evaluate(()=>{const c=document.querySelectorAll('.wd.on');c.forEach(x=>x.click())});await wait(100);
for(const d of [1,2,3,4,5,6]){await p.click(`.wd[data-wd="${d}"]`);await wait(60)}
ok((await p.textContent('.cust-sum')).includes('Mon–Sat'),'summary: '+await p.textContent('.cust-sum'));
await p.click('[data-cn="1"]');await wait(80);
await p.click('[data-cust=ok]');await wait(200);
await p.press('.pe .cmp-name','Enter');await wait(350);
let q=await p.evaluate(()=>S.events.find(t=>t.title==='Gym'));await p.evaluate(()=>{S.events=[];UI.view='tasks';render()});
ok(q&&q.rep&&q.rep.u==='w'&&q.rep.n===2&&JSON.stringify(q.rep.wd.slice().sort())==='[1,2,3,4,5,6]','custom repeat saved: '+JSON.stringify(q&&q.rep));
const nx=await p.evaluate(()=>{const r={u:'w',n:2,wd:[1,2,3,4,5,6]};let d='2026-12-05',o=[];for(let i=0;i<3;i++){d=repNext(r,d);o.push(d)}return o});
ok(nx[0]==='2026-12-14'&&nx[1]==='2026-12-15'&&nx[2]==='2026-12-16','every 2 weeks: after Sat 5 Dec comes Mon 14 Dec '+nx.join(','));
await p.keyboard.press('Escape');await wait(100);
// ---- quest time
await p.click('[data-act=cmp-add]');await wait(150);await p.keyboard.type('Call mom at 3pm for 30m');await wait(100);
await p.press('.cmp-name','Enter');await wait(250);await p.keyboard.press('Escape');
q=await p.evaluate(()=>({...S.tasks.find(t=>/Call mom/.test(t.title)),today:dkey()}));
ok(q&&q.start===900&&q.end===930&&q.due===q.today,'"at 3pm for 30m": start 15:00, end 15:30, due today '+JSON.stringify(q&&{t:q.title,s:q.start,e:q.end,d:q.due}));
await p.evaluate(()=>render());await wait(150);
const rowT=await p.evaluate(()=>{const r=[...document.querySelectorAll('.trow')].find(x=>x.textContent.includes('Call mom'));return r?r.textContent.replace(/\s+/g,' '):'(no row)'});
ok(rowT.includes(' · '+(await p.evaluate(()=>fmtT(900)))),'quest row shows the time: '+rowT);
const sch=await p.evaluate(()=>{S.settings.remind={...S.settings.remind};const d=new Date();d.setHours(6,0,0,0);return buildSchedule(d.getTime()).filter(x=>/^qt-/.test(x.tag)).map(x=>({t:x.title,h:new Date(x.at).getHours()}))});
ok(sch.length===1&&sch[0].h===15&&sch[0].t.includes('Call mom'),'reminder at 15:00 '+JSON.stringify(sch));
await p.evaluate(()=>{setCalView('day');UI.view='cal';render()});await wait(300);
const blk=await p.locator('.pl-row[data-k=q]').count();ok(blk===1,'calendar day view: a timed quest block ('+blk+')');
// ---- Pop out: none on touch phones
await p.evaluate(()=>{UI.view='home';render()});await wait(200);
ok(await p.evaluate(()=>!canPop()),'touch phone: no Pop out');
// ---- themes
const th=await p.evaluate(()=>Object.keys(THEMES));ok(th.length===20,'20 themes: '+th.join(','));
const cr=await p.evaluate(()=>Object.keys(THEMES).filter(i=>i!=='xp').map(i=>{const v=themeVars(i);return[i,contrastHex(v['--text'],v['--bg1']),contrastHex(v['--muted'],THEMES[i].panel),contrastHex(v['--ink'],v['--accent'])]}).filter(x=>Math.min(x[1],x[2],x[3])<4.5).map(x=>x.map(y=>typeof y==='number'?y.toFixed(2):y).join(' ')));
ok(cr.length===0,'every theme: text, muted text and button text ≥ 4.5:1 '+cr.join(','));
await p.evaluate(()=>{settingsSheet()});await wait(300);
await p.click('.th-tile[data-theme=porcelain]');await wait(200);
const pv=await p.evaluate(()=>({bg:getComputedStyle(document.documentElement).getPropertyValue('--bg1').trim(),tc:document.querySelector('meta[name=theme-color]').content,s:S.settings.theme,light:document.documentElement.classList.contains('theme-light')}));
ok(pv.bg==='#edf0f2'&&pv.tc==='#ffffff'&&pv.s==='porcelain'&&pv.light,'picking Porcelain applies it right away '+JSON.stringify(pv));
await p.reload();await wait(800);
ok(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg1').trim())==='#edf0f2','theme survives a reload');
await p.evaluate(()=>{S.settings.theme='xp';save();render()});await wait(150);
ok(await p.evaluate(()=>document.documentElement.style.getPropertyValue('--bg1')==='')&&await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg1').trim())==='#0f0b1c','XP Life removes the overrides');
// ---- glyphs centred
await p.evaluate(()=>{UI.view='tasks';render()});await wait(200);
const gl=await p.evaluate(()=>{const o=[];document.querySelectorAll('.add-row i').forEach(i=>{const s=i.querySelector('svg');if(!s)return;const a=i.getBoundingClientRect(),c=s.getBoundingClientRect();o.push(Math.max(Math.abs((a.left+a.right)/2-(c.left+c.right)/2),Math.abs((a.top+a.bottom)/2-(c.top+c.bottom)/2)))});return o});
ok(gl.length&&gl.every(d=>d<=1),'add-row + is centred '+gl.map(x=>x.toFixed(1)).join(','));
// ---- game-style locking (the drawing example)
const L=await p.evaluate(()=>{const t=dkey();
  S.skills=['an','cd','bd','pe'].map(id=>({id:'s'+id,name:id,emoji:'✏️',color:'#e46bff',minutes:0,createdAt:t,penalizedThrough:t,attrs:[],asc:{}}));
  const N=(id,parentId,hours,o={})=>({id,name:{an:'Anatomy',cd:'Character design',bd:'Background design',pe:'Perspective'}[id],emoji:'✏️',skillId:'s'+id,hours,parentId,unlockedAt:null,startMin:null,doneAt:null,x:0,y:0,...o});
  S.trees=[{id:'d',goal:'Draw',emoji:'🎨',color:'#e46bff',createdAt:t,doneAt:null,gx:0,gy:0,nodes:[{id:'f',kind:'topic',name:'Foundation',emoji:'',skillId:null,hours:0,parentId:null,unlockedAt:null,startMin:null,doneAt:null,x:0,y:0},
    N('an','f',20),N('pe','f',10),N('cd','an',40),N('bd','cd',30)]}];
  checkTrees();const st=()=>Object.fromEntries(S.trees[0].nodes.map(n=>[n.id,n.doneAt?'done':n.unlockedAt!=null?'open':'locked']));
  const r={start:st()};
  getSkill('san').minutes=20*60;checkTrees();r.anatomy20=st();
  getSkill('scd').minutes=10*60;checkTrees();const cd=S.trees[0].nodes.find(n=>n.id==='cd');r.cdHours=Math.round(nodeMin(cd)/60);
  setParent(S.trees[0],cd,null,true);r.disc=st();r.disconnected=S.trees[0].nodes.find(n=>n.id==='cd').free;
  r.why=lockWhy(S.trees[0],cd);
  getSkill('scd').minutes=25*60;checkTrees();           // locked skills don't gain hours
  cd.free=false;cd.parentId='an';checkTrees();r.re=st();r.cdHours2=Math.round(nodeMin(cd)/60);
  getSkill('scd').minutes=25*60+30*60;checkTrees();r.cd40=st();
  r.bdWhy=lockWhy(S.trees[0],S.trees[0].nodes.find(n=>n.id==='bd'));
  return r});
ok(L.start.f==='done'&&L.start.an==='open'&&L.start.pe==='open'&&L.start.cd==='locked'&&L.start.bd==='locked','start: Foundation passes through; Anatomy + Perspective open; the rest locked '+JSON.stringify(L.start));
ok(L.anatomy20.an==='done'&&L.anatomy20.cd==='open'&&L.anatomy20.bd==='locked','Anatomy 20h → Character design opens; Background design still locked');
ok(L.disc.cd==='locked'&&L.disc.bd==='locked'&&/Not connected/.test(L.why),'disconnecting Character design locks it ('+L.why+')');
ok(L.re.cd==='open'&&L.cdHours2===L.cdHours,'reconnected under finished Anatomy: opens again with its '+L.cdHours+'h kept (no hours while locked: '+L.cdHours2+'h)');
ok(L.cd40.cd==='done'&&L.cd40.bd==='open','Character design 40h → Background design opens');
await p.screenshot({path:__dirname+'/b38-last.png'});
ok(errs.length===0,'no errors '+errs.join(' | '));
await p.context().close();
// desktop keeps Pop out
p=await H.device(b,db,{errs,signedIn:true,w:1280,h:860});await p.goto(H.URL);await wait(600);
ok(await p.evaluate(()=>canPop()),'computer: Pop out still there');
await b.close();srv.close()})();
