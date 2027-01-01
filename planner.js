'use strict';
/* The planner (Calendar page): a visual day timeline, with week, month and year views.
   Loaded before the main script in index.html and shares its globals (S, UI, render, DayLog, sheet, popover…).

   S.events: {id,title,date,start,end,allDay?,span?,color?,skillId?,rep?,desc?, emoji?,diff?,energy?,subs?,done?,sd?,skip?,moved?}
   - start/end: minutes after midnight. end===start is a moment (Wake up). span: how many days it covers (none = 1);
     a timed task over several days starts on date at start and ends span-1 days later at end.
   - rep: a repeating task is one series; date is its first day, rep.until its last, if it has one. skip:{day:1} are days taken out of the series.
   - diff: what ticking it pays (none = easy). energy: -1 relaxing, 1–3 low to high (none = neutral).
   - subs:[{id,t}] are its subtasks. done:{day: log entry id} and sd:{day:{subId:1}} keep the ticks of each day apart. */

/* ---------- 1. small helpers ---------- */
const CAL_VK='xplife.calView',SNAP=15,PL_STEP=5,PL_LEN=30;
const fmtT=m=>{m=Math.round(m);const h=Math.floor(m/60)%24,mm=m%60;return(h%12||12)+(mm?':'+pad(mm):'')+(h<12?'am':'pm')};
const fmtRange=(a,b)=>a===b?fmtT(a):fmtT(a)+' – '+fmtT(b);
const fmtTight=(a,b)=>a!==b&&a<720===b<720?fmtT(a).replace(/[ap]m$/,'')+' – '+fmtT(b):fmtRange(a,b);   // 7:30 – 8:30am
const durTxt=m=>m<60?m+' min':+(m/60).toFixed(2)+' hr';
const durS=m=>{m=Math.round(m);const h=Math.floor(m/60),x=m%60;return h?h+'h'+(x?' '+x+'m':''):x+'m'};
const nowMin=()=>{const n=new Date();return n.getHours()*60+n.getMinutes()};
const getEvent=id=>(S.events||[]).find(e=>e.id===id);
const evColor=e=>e.color||(getSkill(e.skillId)||{}).color||'var(--accent)';
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
const PL_EASE='cubic-bezier(.23,1,.32,1)',calmMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const hideUndo=()=>{const u=document.getElementById('utoast');if(u)u.remove()};   // it would sit on top of a sheet's buttons
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;

// An icon for a title: "gym" → 🏋️. Only used until you pick one yourself.
const ICON_WORDS=[['wake|rise|morning routine','☀️'],['sleep|bed|bedtime|nap|wind down','🌙'],['gym|lift|weights|workout|training|train','🏋️'],['run|running|jog','🏃'],['walk|dog walk|hike','🚶'],['yoga|stretch|pilates','🧘'],['meditat\\w*|breathe|relax','🪷'],['swim\\w*','🏊'],['bike|cycl\\w*','🚴'],['football|soccer','⚽'],['basketball','🏀'],['tennis|padel','🎾'],
  ['breakfast|brunch','🥐'],['lunch','🥪'],['dinner|supper','🍽️'],['cook\\w*|meal prep','🍳'],['coffee|cafe','☕'],['tea','🍵'],['water|hydrate','💧'],['snack|fruit','🍎'],['groceries|shopping|shop|buy','🛒'],
  ['meeting|standup|sync|interview','💬'],['call|phone','📞'],['email|emails|inbox|mail','✉️'],['focus|deep work|think','🧠'],['code|coding|program\\w*|debug','💻'],['write|writing|essay|journal|blog|report','✍️'],['read|reading|book','📚'],['study|homework|revise|revision|exam|class|lecture|school|lesson','🎓'],['math|maths','🧮'],['language|spanish|french|german|japanese|chinese|english|korean','🗣️'],
  ['guitar','🎸'],['piano|keyboard','🎹'],['sing|choir','🎤'],['music|practice|practise|band','🎵'],['draw\\w*|paint\\w*|art|sketch','🎨'],['photo\\w*|shoot','📷'],['game|gaming|play','🎮'],['movie|film|cinema','🎬'],['tv|show|series|episode|watch','📺'],
  ['clean\\w*|tidy|vacuum|chores','🧹'],['laundry|wash|washing','🧺'],['dishes','🧽'],['trash|bins|rubbish','🗑️'],['garden\\w*|plants?','🪴'],['shower|bath','🚿'],['teeth|dentist','🦷'],['doctor|hospital|clinic|checkup','🩺'],['meds|medicine|vitamins?|pills?','💊'],['haircut|barber|hair','💈'],['skincare|spa','🧴'],
  ['bus|commute','🚌'],['train ride|station','🚆'],['drive|car','🚗'],['flight|fly|airport|trip|travel|holiday\\w*|vacation','✈️'],['hotel|retreat','🏨'],['beach','🏖️'],
  ['birthday|party','🎂'],['date|anniversary','❤️'],['family|mum|mom|dad|kids','👨‍👩‍👧'],['friends?|hangout|meet','👋'],['church|pray\\w*','🙏'],['bank|bills?|pay|taxes|tax|budget|invoice','💰'],['pet|cat|vet','🐾'],['dog','🐶'],['podcast','🎧'],['course|workshop','📓'],['work|office|job|shift','💼'],['plan\\w*','🗒️'],['morning','☀️'],['evening|night','🌙']].map(([w,e])=>[new RegExp(`(?:^|[^a-z])(?:${w})(?:$|[^a-z])`,'i'),e]);
function guessIcon(t){const s=' '+(t||'').toLowerCase()+' ';for(const[rx,e]of ICON_WORDS)if(rx.test(s))return e;return''}
const evIcon=e=>e.emoji||(getSkill(e.skillId)||{}).emoji||guessIcon(e.title)||'🗓️';
const questIcon=n=>n.emoji||guessIcon(n.title)||'⚔️';

/* ---------- 2. which days a task falls on ---------- */
function calView(){if(!UI.calView){let v=null;try{v=localStorage.getItem(CAL_VK)}catch(e){}UI.calView=['day','week','month','year'].includes(v)?v:'day'}return UI.calView}
function setCalView(v){UI.calView=v;UI.cvTop=null;try{localStorage.setItem(CAL_VK,v)}catch(e){}}
const calDate=()=>UI.calDate||(UI.calDate=dkey());
function calRange(){const v=calView(),k=calDate();if(v==='day')return[k,k];if(v==='week')return[weekStart(k),addDays(weekStart(k),6)];
  if(v==='month'){const f=k.slice(0,8)+'01';return[f,addDays(addMonths(f,1,1),-1)]}return[k.slice(0,4)+'-01-01',k.slice(0,4)+'-12-31']}
const spanOf=e=>Math.max(1,e.span||1),dayGap=(a,b)=>Math.round((parseKey(b)-parseKey(a))/864e5);
// every time a task happens and touches from..to (inclusive): d is its first day, end its last
function occurrences(from,to){const out=[],back=Math.max(1,...(S.events||[]).map(spanOf))-1,f0=addDays(from,-back);   // look back for tasks that started earlier
  for(const e of S.events||[]){const n=spanOf(e)-1,add=d=>{const end=addDays(d,n);if(end>=from&&!(e.skip&&e.skip[d]))out.push({e,d,end})};
    if(!e.rep){if(e.date<=to)add(e.date);continue}
    const r=e.rep,last=r.until&&r.until<to?r.until:to;let d=e.date,k=0;
    if(d<f0&&(r.u==='d'||(r.u==='w'&&!(r.wd&&r.wd.length)))){const step=(r.n||1)*(r.u==='d'?1:7),gap=dayGap(d,f0);d=addDays(d,Math.floor(gap/step)*step)}
    while(d<=last&&k++<3000){if(d>=f0)add(d);d=repNext(r,d)}}
  return out}
function questsDue(from,to,withDone){const out=[];const walk=l=>{for(const n of l){if((withDone||!n.done)&&n.due&&n.due>=from&&n.due<=to)out.push(n);walk(n.children||[])}};walk(S.tasks);return out}
// The inbox is your quests without a day, and the ones whose day has passed.
function inboxQuests(){const t=dkey(),open=l=>l.flatMap(n=>n.done?[]:[n,...open(n.children||[])]);
  return{late:open(S.tasks).filter(n=>n.due&&n.due<t).sort((a,b)=>a.due.localeCompare(b.due)),free:S.tasks.filter(n=>!n.done&&!n.due)}}

const isFrame=x=>!!(x.e&&x.e.frame);   // wake-up and bedtime are on every day, so overviews leave them out
const isDone=(e,d)=>!!(e.done&&e.done[d]);
const subsLeft=(e,d)=>{const s=e.subs||[],m=e.sd&&e.sd[d]||{};return[s.filter(x=>m[x.id]).length,s.length]};
// One shape for everything a day can hold: planned tasks (ev), quests (q) and daily habits (h).
function evItem(o){const e=o.e;return{k:'ev',id:e.id,d:o.d,e,o,title:e.title,ic:evIcon(e),c:evColor(e),s:e.start,t:Math.max(e.start,e.end),top:!!(e.allDay||o.end>o.d),done:isDone(e,o.d),can:o.d<=dkey(),rep:!!e.rep,desc:!!e.desc,subs:subsLeft(e,o.d),energy:e.energy||0,moved:e.moved||0}}
function questItem(n,d){const s=n.start,kids=n.children||[];return{k:'q',id:n.id,d,n,title:n.title,ic:questIcon(n),c:n.color||DIFFC[n.diff]||'var(--accent)',s,t:s==null?null:Math.max(n.end||s+PL_LEN,s),top:s==null,done:!!n.done,can:true,rep:false,desc:!!n.desc,subs:[kids.filter(x=>x.done).length,kids.length],energy:0,moved:0}}
function habitItem(h,d){return{k:'h',id:h.id,d,h,title:h.name,ic:h.emoji,c:'var(--ok)',s:h.remind,t:h.remind,top:h.remind==null,done:habitDone(h,d),can:d<=dkey(),rep:true,desc:false,subs:[0,0],energy:0,moved:0}}
function dayItems(d){const all=[...occurrences(d,d).map(evItem),...questsDue(d,d,true).map(n=>questItem(n,d)),...(S.habits||[]).filter(h=>habitDue(h,d)).map(h=>habitItem(h,d))];
  return{top:all.filter(x=>x.top),timed:all.filter(x=>!x.top).sort((a,b)=>a.s-b.s||a.t-b.t)}}

/* ---------- 3. changing tasks (every change has Undo) ---------- */
// Runs fn, then offers Undo. Only what fn changed is put back, so anything you did meanwhile stays.
function undoable(msg,fn,o={}){const snap=()=>({ev:new Map(S.events.map((e,i)=>[e.id,[JSON.stringify(e),i]])),q:new Map(S.tasks.map((n,i)=>[n.id,[JSON.stringify(n),i]]))});
  const a=snap(),ctx={back:[]};const r=fn(ctx),b=snap();save();render();
  const restore=(list,x,y)=>{const ids=[...new Set([...x.keys(),...y.keys()])].filter(id=>(x.get(id)||[])[0]!==(y.get(id)||[])[0]);
    for(const id of ids){const i=list.findIndex(z=>z.id===id),was=x.get(id);
      if(!was){if(i>=0)list.splice(i,1)}else if(i>=0)list[i]=JSON.parse(was[0]);else list.splice(Math.min(was[1],list.length),0,JSON.parse(was[0]))}};
  const undo=()=>{restore(S.events,a.ev,b.ev);restore(S.tasks,a.q,b.q);ctx.back.forEach(f=>f());save();render()};
  if(!o.silent)toastAction(typeof msg==='function'?msg(r):msg,'Undo',undo);
  return undo}
function shiftSeries(e,delta){if(!delta)return;e.date=addDays(e.date,delta);
  for(const k of ['done','sd','skip'])if(e[k])e[k]=Object.fromEntries(Object.entries(e[k]).map(([d,v])=>[addDays(d,delta),v]));   // each day's ticks travel with it
  const r=e.rep;if(!r)return;if(r.until)r.until=addDays(r.until,delta);
  if(r.wd&&r.wd.length)r.wd=r.wd.map(x=>((x+delta)%7+7)%7);if(r.u==='m'||r.u==='y')r.md=parseKey(e.date).getDate()}
const logEntry=id=>{for(const k in S.log){const e=(S.log[k]||[]).find(x=>x.id===id);if(e)return e}return null};
// A one-off copy of a task on another day, without its repeat or its ticks
function copyEvent(e,d){const x=clone(e);for(const k of ['rep','skip','done','sd','moved','frame'])delete x[k];x.id=uid();x.date=d;return x}
// Takes one day out of a repeating task and makes it a task of its own (with that day's ticks).
function detachDay(e,d,ctx){const x=copyEvent(e,d);
  if(e.sd&&e.sd[d]){x.sd={[d]:e.sd[d]};delete e.sd[d]}
  const eid=e.done&&e.done[d];if(eid){x.done={[d]:eid};delete e.done[d];const en=logEntry(eid);if(en){const was=en.eventId;en.eventId=x.id;if(ctx)ctx.back.push(()=>{en.eventId=was})}}
  (e.skip||(e.skip={}))[d]=1;S.events.push(x);return x}
// A repeating task asks whether a change is for that day or for all of them.
function askScope(e,verb,cb){if(!e.rep)return cb('all');hideUndo();
  sheet(`<h3>${esc(verb)} a repeating task</h3><p class="muted fs-85">${esc(e.title)} repeats ${esc(repWords(e.rep))}.</p>
    <div class="pl-scope"><button type="button" class="btn" data-s="one">Only this day</button><button type="button" class="btn ghost" data-s="all">Every time</button><button type="button" class="btn ghost" data-close>Cancel</button></div>`,null,
    (f,close)=>{f.classList.add('pl-ask');f.addEventListener('click',ev=>{const b=ev.target.closest('[data-s]');if(b){close();cb(b.dataset.s)}})})}
// to: {d, s, t, allDay}. from: the day it was grabbed on (a long bar moves by the days it was dragged).
function moveEvent(e,occ,to,from=occ){const delta=dayGap(from,to.d);
  askScope(e,'Move',scope=>{undoable(x=>`${x.title}: ${movedTxt(x,delta,to)}`,ctx=>{
    const x=scope==='one'?detachDay(e,occ,ctx):e;shiftSeries(x,delta);
    if(to.allDay!=null){setOpt(x,'allDay',to.allDay?1:null);if(to.allDay){x.start=0;x.end=1440}}
    if(to.s!=null){x.start=to.s;x.end=to.t}
    if(delta&&!x.rep)x.moved=(x.moved||0)+1;flash(x.id);return x})})}
function movedTxt(x,delta,to){const days=`${plural(Math.abs(delta),'day')} ${delta>0?'later':'earlier'}`;
  if(spanOf(x)>1)return delta?days:'not moved';
  return[delta?fmtLong(to.d):'',x.allDay?'all day':fmtRange(x.start,x.end)].filter(Boolean).join(', ')}
function resizeEvent(e,occ,end){askScope(e,'Change',scope=>undoable(x=>`${x.title}: ${fmtRange(x.start,x.end)}`,ctx=>{const x=scope==='one'?detachDay(e,occ,ctx):e;x.end=end;return x}))}
function deleteEvent(e,occ){askScope(occ?e:{},'Delete',scope=>undoable(`Deleted ${e.title}`,()=>{if(scope==='one')(e.skip||(e.skip={}))[occ]=1;else S.events.splice(S.events.indexOf(e),1)}))}
function duplicateEvent(e,occ){undoable(`Copied ${e.title}`,()=>{const x=copyEvent(e,occ);S.events.push(x);flash(x.id)})}
// A planned task that goes back to the inbox becomes a quest, and keeps its difficulty, notes, subtasks and icon.
function eventToInbox(e,occ){if(isDone(e,occ)){toast('It’s already done');return}
  askScope(e,'Move',scope=>undoable(`${e.title} is in your inbox`,()=>{putInInbox(e,occ);if(scope==='one')(e.skip||(e.skip={}))[occ]=1;else S.events.splice(S.events.indexOf(e),1)}))}
function putInInbox(e,occ){const sd=e.sd&&e.sd[occ]||{},n={id:uid(),title:e.title,diff:e.diff||'easy',done:false,open:true,children:(e.subs||[]).map(s=>({id:uid(),title:s.t,diff:'easy',done:!!sd[s.id],...(sd[s.id]?{doneDay:dkey()}:{}),children:[],skillId:null,minutes:0})),skillId:null,minutes:0,emoji:evIcon(e)};
  setOpt(n,'desc',e.desc);setOpt(n,'color',e.color);if(e.skillId)n.skillId=e.skillId;placeQuest(S.tasks,n);return n}
// when: {d, s, t} plans a quest; {d} gives it just a day; null puts it back in the inbox
function planQuest(id,when){const f=findNode(id);if(!f)return;
  undoable(n=>when?`${n.title}: ${fmtLong(when.d)}${when.s!=null?', '+fmtRange(when.s,when.t):''}`:`${n.title} is in your inbox`,()=>{const n=f.node;
    setOpt(n,'due',when?when.d:null);setOpt(n,'start',when&&when.s!=null?when.s:null);setOpt(n,'end',when&&when.s!=null?when.t:null);flash(n.id);return n})}
// The first free time of a day for something len minutes long: from now today, from 9am on other days.
function freeSlot(d,len=PL_LEN){let s=d===dkey()?Math.ceil((nowMin()+1)/15)*15:540;
  for(const x of dayItems(d).timed)if(x.k!=='h'&&x.t>s&&x.s<s+len)s=Math.ceil(x.t/5)*5;
  return Math.max(0,Math.min(1440-len,s))}

function togglePlan(id,d){const e=getEvent(id);if(!e)return;const eid=e.done&&e.done[d];
  if(eid){const en=logEntry(eid);if(!en){delete e.done[d];save();render();return}
    const r=DayLog.revoke(en,{feedback:false});r.events.push({type:'action',msg:`Unticked ${e.title}`,label:'Undo',undo:()=>DayLog.restore(r.undo)});presentDayLog(r);return}
  if(d>dkey()){toast(`You can tick this off on ${fmtLong(d)}`);return}
  UI.plPop=id;const end=addDays(d,spanOf(e)-1),t=dkey();
  presentDayLog(DayLog.record('plan',{eventId:id,occ:d,title:e.title},end<t?end:t))}
function tickItem(k,id,d){UI.plPop=id;if(k==='ev')return togglePlan(id,d);if(k==='q')return toggleTask(id);
  if(d>dkey()){toast(`You can tick this off on ${fmtLong(d)}`);return}toggleDaily(id,d)}
function toggleSub(e,d,sid){const m=((e.sd||(e.sd={}))[d]||(e.sd[d]={}));if(m[sid])delete m[sid];else m[sid]=1;save();render()}

/* ---------- 4. unfinished tasks, energy, copy and paste, clear ---------- */
// Tasks of the last two weeks you never ticked. Repeats and all-day tasks don't count, nor anything from before the
// planner had ticks (settings.planSince).
function unfinished(withToday){const t=dkey(),from=[addDays(t,-14),S.settings.planSince||t].sort().pop(),now=nowMin();
  return occurrences(from,t).filter(({e,d,end})=>!e.rep&&!e.allDay&&!isDone(e,d)&&(end<t||(withToday&&end===t&&e.end<=now))).sort((a,b)=>a.d.localeCompare(b.d)||a.e.start-b.e.start)}
const ENERGY=[[-1,'🪷','Relaxing'],[0,'○','Neutral'],[1,'🔥','Low'],[2,'🔥🔥','Medium'],[3,'🔥🔥🔥','High']];
const energyPts=(lvl,len)=>lvl*(len<=30?1:len<=60?2:len<=180?3:4);
const energyMax=()=>S.settings.energyMax||20;
// Points a day uses, in time order: relaxing gives back only what was used before it.
function dayEnergy(timed){let n=0,any=false;for(const x of timed)if(x.energy){any=true;n=Math.max(0,n+energyPts(x.energy,x.t-x.s))}return any?n:null}
function copySheet(d){const its=[...dayItems(d).timed,...dayItems(d).top].filter(x=>x.k==='ev');if(!its.length){toast('No planned tasks to copy on this day');return}
  sheet(`<h3>Copy tasks</h3><p class="muted fs-85">From ${esc(fmtLong(d))}. Open another day and paste them there.</p>
    <div class="pl-pick">${its.map(x=>`<label><input type="checkbox" name="c" value="${x.id}"${x.rep?'':' checked'}><span class="pl-dot" style="--ec:${x.c}">${esc(x.ic)}</span><span><b>${esc(x.title)}</b><small>${x.top?'All day':fmtRange(x.s,x.t)}${x.rep?' · repeats':''}</small></span></label>`).join('')}</div>
    <div class="acts"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn">Copy</button></div>`,
  fd=>{const ids=fd.getAll('c');if(!ids.length){toast('Tick at least one task');return false}
    UI.plClip={from:d,items:ids.map(id=>clone(getEvent(id)))};render();toast(`${plural(ids.length,'task')} copied`)},f=>f.classList.add('pl-ask'))}
function pasteDay(d){const c=UI.plClip;if(!c)return;undoable(`${plural(c.items.length,'task')} added to ${fmtLong(d)}`,()=>{
  for(const e of c.items){const x=copyEvent(e,d);S.events.push(x);flash(x.id)}})}
function clearDay(d){const os=occurrences(d,d).filter(o=>o.d===d&&!isDone(o.e,d)&&spanOf(o.e)===1);if(!os.length){toast('No planned tasks to clear');return}
  undoable(`Cleared ${plural(os.length,'task')}`,()=>{for(const{e}of os)if(e.rep)(e.skip||(e.skip={}))[d]=1;else S.events.splice(S.events.indexOf(e),1)})}

/* ---------- 5. the day timeline ---------- */
// Long tasks get taller pills and gaps are shortened, so a whole day fits in a short scroll. While something is being
// dragged the day stretches to about a pixel a minute (exp), so it can be dropped on the right time.
// anch is the one table that turns a time into a height and back; everything on the timeline is placed with it.
const PL_PILL=56,pillH=(len,exp)=>exp?Math.max(PL_PILL,len):len<=30?PL_PILL:Math.min(200,Math.round(PL_PILL+(len-30)*.7)),gapH=(len,exp)=>exp?Math.max(16,len):len<20?18:Math.min(84,Math.round(46+(len-20)*.12));
function timeline(items,exp,d){const rows=[],gaps=[],anch=[[0,0]];let y,last;
  if(!items.length){y=exp?1440:220;return{rows,gaps,anch:[[0,0],[y,1440]],h:y,end:0}}
  y=exp?Math.max(16,items[0].s):d===dkey()&&nowMin()<items[0].s?58:14;anch.push([y,items[0].s]);gaps.push({y:0,h:y,a:0,b:items[0].s,first:1,next:items[0]});last=items[0].s;
  for(const x of items){const g=x.s-last,over=last-x.s;
    if(rows.length){if(g>0){const h=gapH(g,exp);gaps.push({y,h,a:last,b:x.s,next:x});y+=h;anch.push([y,x.s])}else y+=over>0?20:6}
    const more=!exp&&(x.subs[1]||x.desc||x.moved>=3||(x.e&&x.e.skillId)),h=Math.max(pillH(x.t-x.s,exp),more?80:0);rows.push({x,y,h,over:over>0&&rows.length?over:0});anch.push([y,Math.max(last,x.s)]);y+=h;last=Math.max(last,x.t);anch.push([y,last])}
  const tail=exp?Math.max(60,1440-last):86;gaps.push({y,h:tail,a:last,b:1440,last:1});anch.push([y+tail,1440]);
  return{rows,gaps,anch,h:y+tail,end:last}}
function anchY(anch,t){for(let i=1;i<anch.length;i++){const[y0,t0]=anch[i-1],[y1,t1]=anch[i];if(t<=t1)return t1===t0?y0:y0+(y1-y0)*(t-t0)/(t1-t0)}return anch[anch.length-1][0]}
function anchT(anch,y){if(y<=0)return 0;for(let i=1;i<anch.length;i++){const[y0,t0]=anch[i-1],[y1,t1]=anch[i];if(y<=y1)return y1===y0?t0:t0+(t1-t0)*(y-y0)/(y1-y0)}return 1440}

const plSvg=(d,w=22)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLI={check:plSvg('<path d="M5.5 12.5l4.2 4.2L18.5 7.8"/>',16),plus:plSvg('<path d="M12 5v14M5 12h14"/>',18),inbox:plSvg('<path d="M4 13.5l2.2-7.2A2 2 0 0 1 8.1 5h7.8a2 2 0 0 1 1.9 1.3L20 13.5V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13.5h4.5l1.2 2.2h4.6l1.2-2.2H20"/>'),
  dots:plSvg('<circle cx="5.5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor"/>'),left:plSvg('<path d="M14.5 6l-6 6 6 6"/>',20),right:plSvg('<path d="M9.5 6l6 6-6 6"/>',20),x:plSvg('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',20),
  note:plSvg('<path d="M5 7h14M5 12h14M5 17h8"/>',14),rep:plSvg('<path d="M5 11V9.5A3.5 3.5 0 0 1 8.5 6H18M15.5 3.5L18 6l-2.500 2.500M19 13v1.500a3.500 3.500 0 0 1-3.500 3.500H6M8.500 20.500L6 18l2.500-2.500"/>',13),sub:plSvg('<rect x="4.500" y="4.500" width="15" height="15" rx="4"/><path d="M8.500 12.300l2.400 2.400 4.700-5"/>',14),play:'<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/></svg>',
  replan:plSvg('<path d="M4.500 12a7.500 7.500 0 1 1 2.400 5.500M4.500 12V7M4.500 12h5"/>',18)};
const tickBtn=x=>`<button type="button" class="pl-ck${x.done?' on':''}${x.can?'':' off'}" role="checkbox" aria-checked="${x.done}" data-act="pl-tick" data-k="${x.k}" data-id="${x.id}" data-v="${x.d}" aria-label="${x.done?'Untick':'Tick off'} ${esc(x.title)}"><i>${PLI.check}</i></button>`;
const fillAt=(s,t,m)=>m>=t?1:m<=s?0:(m-s)/(t-s);   // how much of a task has gone by
const itemRef=x=>`data-k="${x.k}" data-id="${x.id}" data-v="${x.d}"`;
const gapTxt=(g,t0)=>g.next&&!g.first&&t0<=g.a?durS(g.b-g.a)+' free':g.next?`${durS(g.b-Math.max(g.a,t0))} until ${g.next.title}`:'';
function rowHTML({x,y,h,over},today,nextS){const past=x.d<today,cur=x.d===today,len=x.t-x.s,sk=x.e&&getSkill(x.e.skillId);
  const meta=[x.subs[1]?`<button type="button" class="pl-chip" data-act="pl-subs" ${itemRef(x)} aria-label="${x.subs[0]} of ${x.subs[1]} subtasks done">${PLI.sub}${x.subs[0]}/${x.subs[1]}</button>`:'',x.desc?`<span class="pl-chip flat" title="Has notes">${PLI.note}</span>`:'',x.moved>=3?`<span class="pl-chip warn" title="Moved ${x.moved} times">${PLI.replan}${x.moved}×</span>`:'',
    sk&&cur&&!x.done?`<button type="button" class="pl-chip go" data-act="pl-focus" ${itemRef(x)}>${PLI.play}Focus</button>`:''].join('');
  const en=ENERGY.find(z=>z[0]===x.energy);
  return`<div class="pl-row${x.done?' done':''}${h>=78?' tall':''}${past?' past':''}${glow(x.id)}" data-act="pl-open" data-drag="${x.k==='h'?'':x.k}" ${itemRef(x)} data-s="${x.s}" data-t="${x.t}" data-y="${y}" style="top:${y}px;height:${h}px;--ec:${x.c}">
    <span class="pl-tm">${fmtT(x.s)}</span>${len>=45&&nextS!==x.t?`<span class="pl-tm end">${fmtT(x.t)}</span>`:''}
    <span class="pl-pill" aria-hidden="true"><i class="pl-fill" style="transform:scaleY(${past?1:cur?fillAt(x.s,x.t,nowMin()):0})"></i><span class="pl-em">${esc(x.ic)}</span>${x.k==='h'?'':'<i class="pl-rs"></i>'}</span>
    <div class="pl-tx"><small>${fmtTight(x.s,x.t)}${over?` <em>overlaps ${durS(over)}</em>`:len?` (${durS(len)})`:''}${x.rep?` ${PLI.rep}`:''}${x.energy?` <span class="pl-en" title="${en[2]} energy">${en[1]}</span>`:''}</small>
      <button type="button" class="pl-ti" data-act="pl-open" ${itemRef(x)}>${esc(x.title)}</button>${meta?`<span class="pl-meta">${meta}</span>`:''}</div>
    ${tickBtn(x)}</div>`}
function gapHTML(g,exp,today,d){const now=d===today?nowMin():d<today?1441:-1,over=now>=g.b&&!g.last,free=g.b-g.a;
  let ticks='';if(exp)for(let m=Math.ceil(g.a/60)*60;m<=g.b;m+=60)if(m-g.a>12&&g.b-m>12)ticks+=`<span class="pl-tm hr" style="top:${(m-g.a)/(g.b-g.a)*g.h}px">${fmtT(m)}</span>`;
  const add=!over&&free>=15&&(!g.last||g.a<1440)?`<button type="button" class="pl-add" data-act="pl-add" data-v="${d}" data-s="${Math.max(g.a,now>g.a?Math.ceil(now/5)*5:0)||(g.first?Math.max(0,g.b-PL_LEN):g.a)}">${PLI.plus}Add</button>`:'';
  const txt=over?'':g.last?(d<today?'':'Nothing else planned'):g.first&&!(now>=0&&now<g.b)?'':free>=15?gapTxt(g,now):'';
  return`<div class="pl-gap${g.first?' first':''}${g.last?' last':''}${over?' over':''}" data-a="${g.a}" data-b="${g.b}" data-y="${g.y}" style="top:${g.y}px;height:${g.h}px">${exp?ticks:txt||add?`<span class="pl-gt"><span class="pl-cd">${esc(txt)}</span>${g.first&&!txt?'':add}</span>`:''}</div>`}
function dayTimeline(d,timed){const today=dkey(),exp=!!UI.plExp,L=UI.plL=timeline(timed,exp,d);
  if(!timed.length&&!exp)return`<div class="pl-none"><span class="pl-em">${d<today?'🌘':'🌤️'}</span><b>${d<today?'Nothing was planned':'Nothing planned yet'}</b><span>${d<today?'You can still add what you did.':'Add your first task, or drag one here from the inbox.'}</span><button type="button" class="pl-btn main" data-act="pl-add" data-v="${d}">${PLI.plus}Plan a task</button></div>`;
  return`<div class="pl-tl${exp?' exp':''}" data-day="${d}" style="height:${L.h}px">${L.gaps.map(g=>gapHTML(g,exp,today,d)).join('')}${L.rows.map((r,i)=>rowHTML(r,today,L.rows[i+1]&&L.rows[i+1].x.s)).join('')}${d===today?'<div class="pl-now"><b></b><i></i></div>':''}</div>`}
// All-day tasks, quests and habits without a time, and the energy ring: round bubbles above the timeline.
function topRow(d,top,timed){const used=dayEnergy(timed),mx=energyMax(),n=used==null?0:used/mx,days=[d];
  const ring=used==null?'':`<button type="button" class="pl-bub en ${n>1?'over':n>=.8?'near':'ok'}" data-act="pl-energy" aria-label="Energy: ${used} of ${mx} points"><span class="pl-pill"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="v" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="${Math.min(100,n*100).toFixed(1)} 100"/></svg><b>${used}</b></span><small>of ${mx}</small></button>`;
  const bub=top.map(x=>{const o=x.o,nth=o&&o.end>o.d?`Day ${dayGap(o.d,days[0])+1} of ${spanOf(x.e)}`:'';
    return`<button type="button" class="pl-bub${x.done?' done':''}${glow(x.id)}" data-act="${x.k==='h'?'pl-tick':'pl-open'}" data-drag="${x.k==='h'?'':x.k}" ${itemRef(x)} style="--ec:${x.c}"${x.k==='h'?` role="checkbox" aria-checked="${x.done}"`:''} aria-label="${esc(x.title)}${nth?', '+nth:''}"><span class="pl-pill"><span class="pl-em">${esc(x.ic)}</span>${x.done?`<i class="pl-ok">${PLI.check}</i>`:''}</span><small>${esc(x.title)}</small></button>`}).join('');
  return`<div class="pl-top${ring||bub?'':' none'}" data-drop="top" data-day="${d}">${ring}${bub}<span class="pl-tophint">Drop here for all day</span></div>`}

/* ---------- 6. the page: header, week strip, inbox ---------- */
function calTitle(v,k){const D=parseKey(k),f=o=>D.toLocaleDateString(undefined,o);
  if(v==='day')return`<b>${f({month:'long',day:'numeric'})}</b> <span class="y">${D.getFullYear()}</span>`;if(v==='month')return`<b>${f({month:'long'})}</b> ${D.getFullYear()}`;if(v==='year')return`<b>${D.getFullYear()}</b>`;
  const a=parseKey(weekStart(k)),b=parseKey(addDays(weekStart(k),6)),sm=a.getMonth()===b.getMonth(),mo=x=>x.toLocaleDateString(undefined,{month:'short'});
  return`<b>${sm?`${mo(a)} ${a.getDate()} – ${b.getDate()}`:`${mo(a)} ${a.getDate()} – ${mo(b)} ${b.getDate()}`}</b> ${b.getFullYear()}`}
function weekStrip(k,today){const ws=weekStart(k),wk=calView()==='week';
  return`<div class="pl-strip${wk?' wk':''}">${Array.from({length:7},(_,i)=>{const d=addDays(ws,i),D=parseKey(d),it=dayItems(d),ic=[...it.timed,...it.top].filter(x=>x.k!=='h'&&!isFrame(x));
    return`<button type="button" class="pl-sd${d===k&&!wk?' on':''}${d===today?' today':''}" data-act="${wk?'cal-day':'cal-go'}" data-v="${d}" data-lp="${d}" data-drop="day" data-day="${d}" aria-label="${fmtLong(d)}${ic.length?`, ${ic.length} planned`:''}"${d===k&&!wk?' aria-current="date"':''}><span>${D.toLocaleDateString(undefined,{weekday:'short'})}</span><b>${D.getDate()}</b>${wk?'':`<i>${ic.slice(0,3).map(x=>`<em class="${x.done?'done':''}">${esc(x.ic)}</em>`).join('')}</i>`}</button>`}).join('')}</div>`}
const inboxRow=n=>`<div class="pl-in" data-act="pl-open" data-k="q" data-id="${n.id}" data-v="" data-drag="q" style="--ec:${n.color||DIFFC[n.diff]||'var(--accent)'}"><span class="pl-pill"><span class="pl-em">${esc(questIcon(n))}</span></span><span class="pl-tx"><button type="button" class="pl-ti" data-act="pl-open" data-k="q" data-id="${n.id}" data-v="">${esc(n.title)}</button><small>${[n.due?`<span class="c-late">${esc(dueInfo(n.due).l)}</span>`:'',DIFF[n.diff]?DIFF[n.diff].label:'',(n.children||[]).length?plural(n.children.length,'subtask'):''].filter(Boolean).join(' · ')}</small></span>
    <button type="button" class="pl-ck" role="checkbox" aria-checked="false" data-act="pl-tick" data-k="q" data-id="${n.id}" data-v="" aria-label="Complete ${esc(n.title)}"><i>${PLI.check}</i></button></div>`;
function inboxHTML(){const{late,free}=inboxQuests();
  return`<div class="pl-inh"><h3>Inbox</h3><small>Quests without a time. ${matchMedia('(pointer:coarse)').matches?'Hold one and drag it':'Drag one'} onto your day.</small></div>
    <div class="pl-inl">${late.length?`<div class="pl-inlab">Overdue</div>${late.map(inboxRow).join('')}<div class="pl-inlab">No date</div>`:''}${free.map(inboxRow).join('')||`<div class="pl-inempty">${late.length?'Nothing else waiting.':'All clear. New ideas can wait here until you plan them.'}</div>`}
    <button type="button" class="pl-inadd" data-act="pl-quest">${PLI.plus}<span>Add to inbox</span></button></div>`}
function vCal(){const v=calView(),k=calDate(),today=dkey(),ib=inboxQuests(),n=ib.late.length+ib.free.length,ph=isPhone();
  const seg=[['day','Day'],['week','Week'],['month','Month'],['year','Year']].map(([x,l])=>`<button type="button" class="${v===x?'on':''}" data-act="cal-v" data-v="${x}" aria-pressed="${v===x}">${l}</button>`).join('');
  const here=calRange(),off=today<here[0]||today>here[1],nav=`<button type="button" class="pl-ib" data-act="cal-nav" data-v="-1" aria-label="Previous ${v}">${PLI.left}</button><button type="button" class="pl-ib" data-act="cal-nav" data-v="1" aria-label="Next ${v}">${PLI.right}</button>`;
  const up={day:'month',week:'month',month:'year'}[v];
  const head=`<div class="pl-head"><h2 class="pl-title">${up?`<button type="button" data-act="cal-v" data-v="${up}" aria-label="Show the ${up}">${calTitle(v,k)}${PLI.right}</button>`:`<span>${calTitle(v,k)}</span>`}</h2>
    ${off?'<button type="button" class="pl-btn pl-tod" data-act="cal-today">Today</button>':''}${ph&&(v==='day'||v==='week')?'':nav}<span class="pl-seg">${seg}</span>
    ${v==='day'||v==='week'?`<button type="button" class="pl-ib pl-inb" data-act="pl-inbox" data-drop="inbox" aria-label="Inbox, ${plural(n,'quest')}">${PLI.inbox}${n?`<b>${n>99?'99+':n}</b>`:''}</button>`:''}
    <button type="button" class="pl-ib" data-act="pl-menu" aria-label="More for this day">${PLI.dots}</button>
    <button type="button" class="pl-btn main pl-new" data-act="cal-plan" data-drag="new" data-drop="bin">${PLI.plus}<span>Plan</span></button></div>`;
  let body;
  if(v==='day'){const it=dayItems(k),late=k===today?unfinished().length:0;
    body=`${weekStrip(k,today)}<div class="pl-body"><div class="pl-card"><button type="button" class="pl-h" data-h="day" data-act="cal-v" data-v="week" aria-label="Show the week"><i></i></button>
      ${topRow(k,it.top,it.timed)}${late?`<button type="button" class="pl-re" data-act="pl-replan">${PLI.replan}<span>${plural(late,'task')} left unfinished</span><b>Replan</b></button>`:''}
      <div class="pl-sc" id="cvscroll">${dayTimeline(k,it.timed)}</div></div><aside class="pl-side" data-drop="inbox">${inboxHTML()}</aside></div>`}
  else if(v==='week')body=`<div class="pl-body"><div class="pl-card"><button type="button" class="pl-h" data-h="week" data-act="cal-v" data-v="day" aria-label="Show the day"><i></i></button>${weekStrip(k,today)}${weekGrid(k,today)}</div><aside class="pl-side" data-drop="inbox">${inboxHTML()}</aside></div>`;
  else body=`<div class="pl-card pl-${v}">${v==='month'?calMonth(k,today):calYear(k,today)}</div>`;
  const clip=UI.plClip&&v==='day'?`<div class="pl-paste"><span>${plural(UI.plClip.items.length,'task')} copied from ${esc(fmtDay(UI.plClip.from))}</span><button type="button" class="pl-btn main" data-act="pl-paste">Paste here</button><button type="button" class="pl-ib" data-act="pl-unclip" aria-label="Forget the copied tasks">${PLI.x}</button></div>`:'';
  return`<div class="calw pl plv-${v}">${head}${body}${clip}</div>`}

/* ---------- 7. week, month, year ---------- */
// side-by-side columns for tasks that overlap
function layoutDay(items){items.sort((a,b)=>a.s-b.s||b.t-a.t);let group=[],end=-1;const out=[];
  const flush=()=>{const cols=[];for(const it of group){let c=cols.findIndex(x=>x<=it.s);if(c<0){c=cols.length;cols.push(0)}cols[c]=it.t;it.col=c}for(const it of group)it.cols=cols.length;out.push(...group);group=[]};
  for(const it of items){if(it.s>=end&&group.length)flush();group.push(it);end=Math.max(end,it.t)}if(group.length)flush();return out}
// Tasks lasting several days across a run of consecutive days: one bar each, in lanes that don't overlap
function spanBars(occ,days){const a=days[0],z=days[days.length-1],lanes=[],bars=[];
  for(const o of occ.filter(o=>o.end>o.d&&o.d<=z&&o.end>=a).sort((x,y)=>x.d.localeCompare(y.d)||y.end.localeCompare(x.end))){
    const c0=o.d<a?0:days.indexOf(o.d),c1=o.end>z?days.length-1:days.indexOf(o.end);let lane=lanes.findIndex(x=>x<c0);
    if(lane<0){lane=lanes.length;lanes.push(0)}lanes[lane]=c1;bars.push({o,c0,c1,lane,cutL:o.d<a,cutR:o.end>z})}
  return bars}
const barDepth=(bars,i,max)=>Math.min(max,Math.max(0,...bars.filter(b=>b.c0<=i&&b.c1>=i).map(b=>b.lane+1)));   // bar rows a day's cell keeps free
const barsHidden=(bars,i,max)=>bars.filter(b=>b.lane>=max&&b.c0<=i&&b.c1>=i).length;
const barPh=n=>'<span class="cv-chip cv-ph" aria-hidden="true">&nbsp;</span>'.repeat(n);   // same height as a bar, so chips sit below the bars
function barHTML(b){const e=b.o.e,wk=d=>parseKey(d).toLocaleDateString(undefined,{weekday:'short'}),when=e.allDay?'':`${fmtT(e.start)} → ${wk(b.o.end)} ${fmtT(e.end)}`;
  return`<button type="button" class="cv-chip cv-span${b.cutL?' cl':''}${b.cutR?' cr':''}${isDone(e,b.o.d)?' done':''}" data-act="pl-open" data-drag="ev" data-k="ev" data-id="${e.id}" data-v="${b.o.d}" style="grid-column:${b.c0+1}/span ${b.c1-b.c0+1};grid-row:${b.lane+1};--ec:${evColor(e)}" title="${esc(e.title)}"><i>${esc(evIcon(e))}</i> ${esc(e.title)}${when?` <span class="cv-ct">${esc(when)}</span>`:''}</button>`}
const barLayer=(bars,max)=>{const v=bars.filter(b=>b.lane<max);return v.length?`<div class="cv-bars">${v.map(barHTML).join('')}</div>`:''};
const evChip=x=>`<button type="button" class="cv-chip${x.k==='q'?' q':''}${x.done?' done':''}" data-act="pl-open" data-drag="${x.k}" ${itemRef(x)} style="--ec:${x.c}" title="${esc(x.title)}" aria-label="${esc(x.title)}${x.top?'':', '+fmtT(x.s)}"><i>${esc(x.ic)}</i><span>${esc(x.title)}</span></button>`;
// Seven slim timelines side by side, all on the same hours, so free time lines up across the week
function weekGrid(k,today){const ws=weekStart(k),days=Array.from({length:7},(_,i)=>addDays(ws,i)),occ=occurrences(ws,days[6]),bars=spanBars(occ,days),ph=isPhone(),max=ph?2:3;
  const its=days.map(d=>dayItems(d)),all=its.flatMap(x=>x.timed),lo=Math.max(0,Math.floor(Math.min(480,...all.map(x=>x.s))/60)*60),hi=Math.min(1440,Math.ceil(Math.max(1200,...all.map(x=>x.t))/60)*60);
  const px=UI.plExp?1:Math.max(ph?.56:.62,Math.min(1,(innerHeight-(ph?330:300))/(hi-lo))),a=UI.plExp?0:lo,z=UI.plExp?1440:hi,H=Math.round((z-a)*px)+24,Y=m=>Math.round((m-a)*px)+12;
  UI.plW={a,z,px};
  const adays=its.map((it,i)=>{const deep=barDepth(bars,i,max),c=it.top.filter(x=>x.k!=='h'&&!(x.o&&x.o.end>x.o.d)),room=Math.max(0,(ph?4:max)-deep),more=Math.max(0,c.length-room)+barsHidden(bars,i,max);
    return`<div class="cv-ad" data-drop="top" data-day="${days[i]}" style="grid-column:${i+1}">${barPh(deep)}${c.slice(0,room).map(evChip).join('')}${more?`<button type="button" class="cv-more" data-act="cal-day" data-v="${days[i]}">+${more}</button>`:''}</div>`}).join('');
  let hrs='';for(let m=a+60;m<z;m+=60)if(px*60>=44||m%120===0)hrs+=`<span style="top:${Y(m)}px">${fmtT(m)}</span>`;
  const now=nowMin();
  const cols=days.map((d,i)=>`<button type="button" tabindex="-1" class="pw-bg" data-act="cal-day" data-v="${d}" aria-label="Open ${fmtLong(d)}"></button>${layoutDay(its[i].timed.map(x=>({x,s:x.s,t:Math.max(x.t,x.s+Math.ceil(34/px))}))).map(({x,col,cols})=>{const past=d<today||(d===today&&x.t<=now),h=Math.max(ph?32:34,Math.round((x.t-x.s)*px)-3);
      return`<button type="button" class="pw-ev${x.done?' done':''}${past?' past':''}${h>=50?' tall':''}${cols>1?' thin':''}${glow(x.id)}" data-act="pl-open" data-drag="${x.k==='h'?'':x.k}" ${itemRef(x)} style="top:${Y(x.s)}px;height:${h}px;left:${col/cols*100}%;width:${100/cols}%;--ec:${x.c}" title="${esc(x.title)}, ${fmtRange(x.s,x.t)}" aria-label="${esc(x.title)}, ${fmtRange(x.s,x.t)}"><span class="pl-pill"><i class="pl-fill" style="transform:scaleY(${past?1:d===today?fillAt(x.s,x.t,now):0})"></i><span class="pl-em">${esc(x.ic)}</span></span><span class="pw-tx"><b>${esc(x.title)}</b><small>${fmtRange(x.s,x.t)}</small></span></button>`}).join('')}${d===today&&now>=a&&now<=z?`<div class="pw-now" style="top:${Y(now)}px"></div>`:''}`);
  const adayRow=bars.length||its.some(x=>x.top.some(t=>t.k!=='h'));
  return`<div class="pw-all${adayRow?'':' none'}"><span class="pw-gut">all day</span><div class="pw-ad">${adays}${barLayer(bars,max)}</div></div>
    <div class="pl-sc" id="cvscroll"><div class="pw" style="height:${H}px"><div class="pw-hrs">${hrs}</div>${cols.map((c,i)=>`<div class="pw-col${days[i]===today?' today':''}" data-day="${days[i]}">${c}</div>`).join('')}</div></div>`}
function calMonth(k,today){const first=k.slice(0,8)+'01',start=weekStart(first),end=addDays(start,41),occ=occurrences(start,end),ph=isPhone(),max=ph?2:3,mo=first.slice(0,7);
  const by={},put=x=>(by[x.d]||(by[x.d]=[])).push(x);
  for(const o of occ)if(o.d===o.end&&!o.e.frame)put(evItem(o));for(const n of questsDue(start,end,true))put(questItem(n,n.due));
  let weeks='';for(let w=0;w<6;w++){const days=Array.from({length:7},(_,i)=>addDays(start,w*7+i)),bars=spanBars(occ,days);let cells='';
    days.forEach((d,i)=>{const c=(by[d]||[]).sort((a,b)=>(b.top?1:0)-(a.top?1:0)||(a.s||0)-(b.s||0)),deep=barDepth(bars,i,max),room=ph?(deep?3:6):max-deep,cut=c.length>room?Math.max(0,room-1):room,more=Math.max(0,c.length-cut)+barsHidden(bars,i,max);
      cells+=`<div class="cv-mc${d.slice(0,7)!==mo?' out':''}${d===today?' today':''}" data-drop="day" data-day="${d}" style="grid-column:${i+1}"><button type="button" class="cv-mn" data-act="cal-day" data-v="${d}" data-lp="${d}" aria-label="${fmtLong(d)}">${parseKey(d).getDate()}</button>${barPh(deep)}<div class="cv-cs">${c.slice(0,cut).map(evChip).join('')}${more?`<button type="button" class="cv-more" data-act="cal-day" data-v="${d}" aria-label="${more} more on ${fmtLong(d)}">+${more}</button>`:''}</div></div>`});
    weeks+=`<div class="cv-wk">${cells}${barLayer(bars,max)}</div>`}
  return`<div class="cv-month"><div class="cv-mdow">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(x=>`<span>${x}</span>`).join('')}</div><div class="cv-mgrid">${weeks}</div></div>`}
function calYear(k,today){const y=k.slice(0,4),from=y+'-01-01',to=y+'-12-31',cnt={};
  for(const o of occurrences(from,to))if(!o.e.frame)for(let d=o.d<from?from:o.d;d<=o.end&&d<=to;d=addDays(d,1))cnt[d]=(cnt[d]||0)+1;for(const q of questsDue(from,to))cnt[q.due]=(cnt[q.due]||0)+1;
  let h='';for(let m=0;m<12;m++){const f=`${y}-${pad(m+1)}-01`,D=parseKey(f);let g='<span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>'+'<i></i>'.repeat(monthLead(f));
    for(let i=1,n=daysIn(+y,m);i<=n;i++){const d=`${y}-${pad(m+1)}-${pad(i)}`,c=cnt[d]||0;g+=`<button type="button" data-act="cal-day" data-v="${d}" class="${c?'n'+Math.min(3,c):''}${d===today?' td':''}" aria-label="${fmtLong(d)}${c?`, ${c} planned`:''}">${i}</button>`}
    h+=`<div class="cv-ym"><button type="button" class="cv-ymh" data-act="cal-month" data-v="${f}">${D.toLocaleDateString(undefined,{month:'long'})}</button><div class="cv-ymg">${g}</div></div>`}
  return`<div class="cv-scroll cv-year">${h}</div>`}
function calNav(dir,anim){const v=calView(),k=calDate();
  UI.calDate=v==='day'?addDays(k,dir):v==='week'?addDays(k,7*dir):v==='month'?addMonths(k.slice(0,8)+'01',dir,1):`${+k.slice(0,4)+dir}-${k.slice(5)}`.replace(/-02-29$/,'-02-28');
  UI.cvTop=null;render();if(anim)slideIn(dir)}
const slideIn=dir=>{const el=$('.pl-sc>*,.cv-month,.cv-year');if(el&&!calmMotion())el.animate([{transform:`translateX(${dir*44}px)`,opacity:0},{transform:'none',opacity:1}],{duration:220,easing:PL_EASE})};

/* ---------- 8. after drawing: scroll position, the current time ---------- */
function mountCal(){const v=calView(),sc=$('#cvscroll');UI.plPop=null;
  if(sc){sc.addEventListener('scroll',()=>{if(!UI.plExp)UI.cvTop=sc.scrollTop;else if(PD&&PD.lift)plAim()},{passive:true});plPaintNow();
    if(!UI.plExp){if(UI.cvTop!=null)sc.scrollTop=UI.cvTop;
      else{const now=$('.pl-now,.pw-now');sc.scrollTop=now?Math.max(0,now.offsetTop-sc.clientHeight*.34):0;UI.cvTop=sc.scrollTop}}}
  if(v==='year'){const td=$('.cv-year .td');if(td)td.closest('.cv-ym').scrollIntoView({block:'nearest'})}
  if(v==='day'||v==='week')askDayFrame()}
// Fills the pill of what's on now, moves the current time, and counts down to what's next. Runs every half minute.
function plPaintNow(){const tl=$('.pl-tl'),today=dkey(),m=nowMin();
  if(!tl){const w=$('.pw-now');if(w&&UI.plW)w.style.top=(m-UI.plW.a)*UI.plW.px+12+'px';return}
  if(tl.dataset.day!==today)return;const y=anchY(UI.plL.anch,m),nw=tl.querySelector('.pl-now');
  if(nw){nw.style.transform=`translateY(${Math.round(y)}px)`;nw.querySelector('b').textContent=fmtT(m)}
  tl.querySelectorAll('.pl-row').forEach(r=>{const s=+r.dataset.s,t=+r.dataset.t,p=fillAt(s,t,m);r.classList.toggle('past',p===1);r.classList.toggle('cur',p>0&&p<1);r.querySelector('.pl-fill').style.transform=`scaleY(${p})`;
    r.querySelectorAll('.pl-tm').forEach(l=>{const ly=+r.dataset.y+(l.classList.contains('end')?r.offsetHeight-9:l.offsetTop+9);l.classList.toggle('hid',Math.abs(ly-y)<18)})});
  if(!UI.plExp)UI.plL.gaps.forEach((g,i)=>{const el=tl.querySelectorAll('.pl-gap')[i];if(!el)return;el.classList.toggle('over',m>=g.b&&!g.last);const c=el.querySelector('.pl-cd');if(c&&g.next&&m<g.b&&m>=(g.first?0:g.a))c.textContent=gapTxt(g,m)})}
const plTick=()=>{if(typeof $==='function'&&S&&UI.view==='cal'&&!UI.plExp)plPaintNow()};
setInterval(plTick,30000);
// coming back to the app: straight away, not at the next half minute
for(const t of['focus','pageshow'])addEventListener(t,plTick);document.addEventListener('visibilitychange',()=>{if(!document.hidden)plTick()});

/* ---------- 9. small sheets: a quest or habit, subtasks, energy, the day menu, wake-up and bedtime ---------- */
const menuRow=(p,ic,label,cls='')=>`<button type="button" class="mi${cls?' '+cls:''}" data-p="${p}"><i>${ic}</i><span class="ml">${label}</span></button>`;
function openItem(el,k,id,d){if(k==='h'){const h=getHabit(id);if(!h)return;const done=habitDone(h,d);
    return popover(el,`<div class="pt cvp"><b>${esc(h.emoji)} ${esc(h.name)}</b><div class="muted fs-82">Daily habit${h.remind!=null?` · ${fmtT(h.remind)}`:''}</div></div>${d<=dkey()?menuRow('tick','✓',done?'Untick':'Tick off'):''}${menuRow('edit','✏️','Edit habit')}`,
      (p,close)=>p.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;close();if(b.dataset.p==='tick')tickItem('h',id,d);else openComposer('daily',{item:h})}),{cls:'menu plm',label:'Habit'})}
  if(k==='q')return questPop(el,id);
  const e=getEvent(id);if(e)openPlan({item:e,occ:d})}
function questPop(anchor,id){const f=findNode(id);if(!f)return;const n=f.node,day=calView()==='day'?calDate():dkey(),to=day<dkey()?dkey():day,s=freeSlot(to),when=n.due?`${dueInfo(n.due).l}${n.start!=null?', '+fmtRange(n.start,n.end||n.start+PL_LEN):''}`:'In your inbox';
  popover(anchor,`<div class="pt cvp"><b>${esc(questIcon(n))} ${esc(n.title)}</b><div class="muted fs-82">Quest · ${esc(when)} · +${(DIFF[n.diff]||DIFF.easy).xp} XP</div></div>
    ${menuRow('done','✓',n.done?'Untick':'Complete')}${n.done||n.start!=null&&n.due>=dkey()?'':menuRow('plan','🕒',`Plan for ${to===dkey()?'today':esc(fmtLong(to))}, ${fmtT(s)}`)}${menuRow('edit','✏️','Edit')}${n.due&&!n.done?menuRow('inbox','📥','Move to inbox'):''}${menuRow('open','⚔️','Open in Quests')}`,
  (el,close)=>el.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;close();const p=b.dataset.p;
    if(p==='done')tickItem('q',id,n.due||'');else if(p==='plan')planQuest(id,{d:to,s,t:s+PL_LEN});else if(p==='inbox')planQuest(id,null);
    else{if(p==='open'){UI.view='tasks';render();window.scrollTo(0,0)}const g=findNode(id);if(g&&(p==='edit'||p==='open'))openComposer('quest',{item:g.node,over:!!document.querySelector('.pl-inbox')})}}),{cls:'menu plm',label:'Quest'})}
function subsPop(anchor,k,id,d){const e=k==='ev'?getEvent(id):null,n=k==='q'?(findNode(id)||{}).node:null;if(!e&&!n)return;
  const rows=()=>e?(e.subs||[]).map(s=>[s.id,s.t,!!(e.sd&&e.sd[d]&&e.sd[d][s.id])]):(n.children||[]).map(c=>[c.id,c.title,!!c.done]);
  const html=()=>`<div class="pt"><b>${esc(e?e.title:n.title)}</b></div>${rows().map(([i,t,on])=>`<button type="button" class="pl-subr${on?' on':''}" role="checkbox" aria-checked="${on}" data-s="${i}"><i>${PLI.check}</i><span>${esc(t)}</span></button>`).join('')}`;
  const r=anchor.getBoundingClientRect(),ghost={isConnected:true,getBoundingClientRect:()=>r};   // ticking redraws the page, so keep the place, not the button
  popover(ghost,html(),el=>el.addEventListener('click',ev=>{const b=ev.target.closest('[data-s]');if(!b)return;if(e)toggleSub(e,d,b.dataset.s);else toggleTask(b.dataset.s);el.innerHTML=html()}),{cls:'menu plm',label:'Subtasks'})}
function energyPop(anchor){const d=calDate(),it=dayItems(d).timed,html=()=>{const used=dayEnergy(it)||0,mx=energyMax();
    return`<div class="pt"><b>${used} of ${mx} energy points</b><div>${used>mx?'That’s more than your day holds. Move something, or add a relaxing task.':used>=mx*.8?'Nearly full. Leave some room to rest.':'You have room left.'}</div></div>
      ${it.filter(x=>x.energy).map(x=>`<div class="pl-er"><span>${esc(x.ic)} ${esc(x.title)}</span><b>${x.energy>0?'+':''}${energyPts(x.energy,x.t-x.s)}</b></div>`).join('')}
      <div class="pl-er lim"><span>My daily limit</span><span class="pl-step"><button type="button" data-n="-1" aria-label="Lower the limit">−</button><b>${mx}</b><button type="button" data-n="1" aria-label="Raise the limit">+</button></span></div>`};
  const r=anchor.getBoundingClientRect();popover({isConnected:true,getBoundingClientRect:()=>r},html(),el=>el.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;S.settings.energyMax=Math.max(5,Math.min(60,energyMax()+Number(b.dataset.n)));save();render();el.innerHTML=html()}),{cls:'menu plm',label:'Energy'})}
function dayMenu(anchor,d){const v=calView(),n=unfinished(true).length,row=(p,ic,l,on)=>`<button type="button" class="mi${on?' on':''}" data-p="${p}"><i>${ic}</i><span class="ml">${l}</span>${on?'<b class="ck">✓</b>':''}</button>`;
  popover(anchor,`<div class="pt"><b>${esc(fmtLong(d))}</b></div>
    ${isPhone()?`<div class="pl-vs">${['day','week','month','year'].map(x=>`<button type="button" data-p="v:${x}" class="${x===v?'on':''}" aria-pressed="${x===v}">${x[0].toUpperCase()+x.slice(1)}</button>`).join('')}</div>`:''}
    ${row('copy','📋','Copy tasks')}${UI.plClip?row('paste','📥',`Paste ${plural(UI.plClip.items.length,'task')}`):''}${row('clear','🧹','Clear this day')}${n?row('replan','🔄',`Replan ${plural(n,'task')}`):''}<div class="mn-sep"></div>${row('log','📖','Day log')}${row('frame','⏰','Wake-up and bedtime')}`,
  (el,close)=>el.addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;close();const p=b.dataset.p;
    if(p.startsWith('v:')){UI.calDate=d;setCalView(p.slice(2));render()}
    else({copy:()=>copySheet(d),paste:()=>pasteDay(d),clear:()=>clearDay(d),replan:()=>openReplan(unfinished(true)),log:()=>dayLogSheet(d),frame:()=>dayFrameSheet()})[p]()}),{cls:'menu plm',label:'Day'})}
// Asked once, the first time the planner opens.
function askDayFrame(){if(S.settings.dayFrame||UI.plExp||document.querySelector('.tour,.backdrop,.pop,.pl-wrap'))return;S.settings.dayFrame=1;save();setTimeout(()=>{if(UI.view==='cal'&&!document.querySelector('.backdrop,.pl-wrap'))dayFrameSheet(true)},350)}
function dayFrameSheet(first){const cur=k=>S.events.find(e=>e.frame===k),st={wake:cur('wake')?cur('wake').start:420,bed:cur('bed')?cur('bed').start:1380};
  sheet(`<h3>When does your day start and end?</h3><p class="muted fs-85">Two daily tasks mark your waking hours, so you can see the time you really have. Move or delete them like any other task.</p>
    <div class="pl-frame"><div><b>☀️ Wake up</b><div data-w="wake"></div></div><div><b>🌙 Bedtime</b><div data-w="bed"></div></div></div>
    <div class="acts"><button type="button" class="btn ghost" data-close>${first?'Skip':'Cancel'}</button><button class="btn">${cur('wake')||cur('bed')?'Save':'Add to my days'}</button></div>`,
  ()=>{undoable('Your day is set',()=>{for(const[k,title,emoji,color]of[['wake','Wake up','☀️','#ffd86b'],['bed','Wind down','🌙','#7d7bff']]){const e=cur(k);if(e)e.start=e.end=st[k];
      else S.events.push({id:uid(),title,emoji,color,date:dkey(),start:st[k],end:st[k],rep:{u:'d',n:1},frame:k})}})},
  f=>{f.classList.add('pl-ask');for(const k of ['wake','bed'])wheel(f.querySelector(`[data-w=${k}]`),{value:st[k],label:k==='wake'?'Wake-up time':'Bedtime',text:fmtT,pick:v=>{st[k]=v}})})}

// The time wheel: a list that snaps to the time in the middle. Works by flicking, clicking, the mouse wheel and arrow keys.
function wheel(host,o){const R=40;let vals=[],i=0,lock=0;
  const el=document.createElement('div');el.className='pl-wheel';el.innerHTML='<div class="pl-wband" aria-hidden="true"></div><div class="pl-wl" tabindex="0" role="slider"></div>';host.replaceChildren(el);const list=el.querySelector('.pl-wl');
  const show=()=>{list.querySelectorAll('.on').forEach(x=>x.classList.remove('on'));const b=list.children[i];if(b)b.classList.add('on');list.setAttribute('aria-valuenow',vals[i]);list.setAttribute('aria-valuetext',o.text(vals[i]))};
  const jump=()=>{lock=Date.now()+90;list.scrollTop=i*R};
  const fill=v=>{vals=[];for(let m=0;m<1440;m+=15)vals.push(m);if(!vals.includes(v)){vals.push(v);vals.sort((a,b)=>a-b)}   // a time like 9:05 gets its own row
    i=vals.indexOf(v);list.innerHTML=vals.map(m=>`<div data-m="${m}">${o.text(m)}</div>`).join('');show();jump()};
  const go=n=>{i=Math.max(0,Math.min(vals.length-1,n));show();o.pick(vals[i])};
  list.setAttribute('aria-label',o.label);list.setAttribute('aria-valuemin',0);list.setAttribute('aria-valuemax',1439);
  list.addEventListener('scroll',()=>{if(Date.now()<lock)return;const n=Math.round(list.scrollTop/R);if(n!==i)go(n)},{passive:true});
  list.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)list.scrollTo({top:[...list.children].indexOf(b)*R,behavior:calmMotion()?'auto':'smooth'})});
  list.addEventListener('keydown',e=>{const n={ArrowDown:1,ArrowUp:-1,PageDown:4,PageUp:-4}[e.key];if(!n)return;e.preventDefault();go(i+n);jump()});
  fill(o.value);requestAnimationFrame(jump);
  return{set(v){if(v===vals[i]){if(o.redraw)[...list.children].forEach((x,n)=>{x.textContent=o.text(vals[n])});return}fill(v)},text(){[...list.children].forEach((x,n)=>{x.textContent=o.text(vals[n])});show()},jump}}

/* ---------- 10. the editor: slides up, big icon and colour, a time wheel ---------- */
// c is shaped like the Todoist box's state, so typed times and the date menu (Starts, Ends, Repeat) work the same here.
let PE=null;
const LENS=[15,30,45,60,90];
function openPlan(o={}){if(PE)closePlan();hideUndo();if(typeof CX!=='undefined'&&CX)closeComposer(true,true);if(popClose)popClose();
  const e=o.item||null,occ=e?o.occ||e.date:null,d=o.date||(calView()==='day'||UI.view!=='cal'?calDate():calRange()[0]<=dkey()&&dkey()<=calRange()[1]?dkey():calRange()[0]);
  const c=o.state||{kind:'event',item:e,occ,ign:new Set(),toks:{list:[]},name:e?e.title:'',desc:e&&e.desc||'',emoji:e&&e.emoji||'',color:e&&e.color||'',skillId:e&&e.skillId||o.skillId||'',energy:e&&e.energy||0,
    subs:e?(e.subs||[]).map(s=>({...s,on:!!(e.sd&&e.sd[occ]&&e.sd[occ][s.id])})):[],
    base:e?{due:occ,rep:clone(e.rep)||null,start:e.allDay?540:e.start,end:e.allDay?540+PL_LEN:e.end,allDay:!!e.allDay,span:spanOf(e),diff:e.diff||'easy'}
      :{due:d,rep:null,start:o.start!=null?o.start:freeSlot(d),end:0,allDay:!!o.allDay,span:1,diff:'easy'}};
  if(!e&&!o.state)c.base.end=o.end!=null?o.end:Math.min(1440,c.base.start+PL_LEN);
  if(e&&!o.state)c.ign=new Set(findTokens(c.name,['date','diff','span','time','dur']).map(k=>k.txt.toLowerCase()));   // words already in a name stay words
  const w=c.el=document.createElement('div');w.className='pl-wrap pe-wrap';
  w.innerHTML=`<div class="pl-bd"></div><form class="pe" role="dialog" aria-modal="true" aria-label="${e?'Edit task':'New task'}" autocomplete="off">
    <div class="pe-top"><i class="pe-grab" aria-hidden="true"></i><button type="button" class="pl-ib" data-x="close" aria-label="Close">${PLI.x}</button><b class="pe-h">${e?'Edit task':'New task'}</b>${e?`<button type="button" class="pl-ib" data-x="more" aria-label="More actions">${PLI.dots}</button>`:'<span class="pl-ib"></span>'}
      <div class="pe-id"><button type="button" class="pe-ic" data-x="icon" aria-label="Choose an icon"><span class="pl-em"></span></button>
        <div class="pe-nw"><small class="pe-when" aria-live="polite"></small><div class="cmp-nw"><div class="cmp-hl" aria-hidden="true"></div><textarea class="cmp-name" rows="1" maxlength="160" placeholder="What’s the plan?" aria-label="Task name" enterkeyhint="done"></textarea></div></div></div>
      <div class="pe-cols" role="radiogroup" aria-label="Colour"></div></div>
    <div class="pe-body">
      <section><div class="pe-row"><button type="button" class="pe-line" data-x="date" aria-expanded="false"><i>📅</i><span></span></button><button type="button" class="pe-line" data-x="rep" aria-expanded="false"><i>🔁</i><span></span></button><button type="button" class="pe-line pe-ends" data-x="ends" aria-expanded="false"><i>⏳</i><span></span></button></div><div class="pe-date menu" hidden></div></section>
      <section class="pe-time"><div class="pe-sh"><b>Time</b><label class="pe-sw">All day<input type="checkbox" name="allday"><i></i></label></div><div class="pe-timed"><div class="pe-w"></div>
        <div class="pe-ch pe-len" role="radiogroup" aria-label="Length"></div><div class="pe-cust" hidden><button type="button" data-x="len-" aria-label="5 minutes shorter">−</button><b></b><button type="button" data-x="len+" aria-label="5 minutes longer">+</button></div>
        <label class="pe-end" hidden>Ends on the last day at <input type="time" step="300"></label></div></section>
      <section><div class="pe-sh"><b>Difficulty</b><small class="pe-pay"></small></div><div class="pe-ch pe-diff" role="radiogroup" aria-label="Difficulty"></div></section>
      <section class="pe-ens"><div class="pe-sh"><b>Energy</b><small></small></div><div class="pe-ch pe-en" role="radiogroup" aria-label="Energy"></div></section>
      ${S.skills.length?'<section><div class="pe-sh"><b>Skill</b></div><div class="pe-ch pe-sk" role="radiogroup" aria-label="Linked skill"></div></section>':''}
      <section><div class="pe-sh"><b>Subtasks</b></div><div class="pe-subs"></div></section>
      <section><div class="pe-sh"><b>Notes</b></div><textarea class="pe-notes" rows="2" maxlength="1000" placeholder="Anything to remember" aria-label="Notes"></textarea></section>
    </div>
    <div class="pe-foot"><button class="pl-btn main big" data-x="save">${e?'Save':'Add task'}</button></div></form>`;
  document.body.appendChild(w);PE=c;const f=c.f=w.querySelector('.pe'),q=s=>f.querySelector(s);
  c.nameTa=q('.cmp-name');c.hl=q('.cmp-hl');c.nameTa.value=c.name;q('.pe-notes').value=c.desc;Spell.on(c.nameTa,()=>c.toks.list);Spell.on(q('.pe-notes'));c.update=()=>planUpdate(c);
  c.wheel=wheel(q('.pe-w'),{value:cmpVals(c).start,label:'Start time',text:m=>{const v=PE===c?cmpVals(c):null,len=v&&v.span===1?v.end-v.start:0;return fmtRange(m,Math.min(1440,m+Math.max(0,len)))},pick:m=>{const v=cmpVals(c);c.byWheel=1;setTime(c,m,v.span>1?v.end:Math.min(1440,m+v.end-v.start));c.byWheel=0}});
  drawSubs(c);planUpdate(c);c.was=planSig(c);c.wasRep=planSig(c,true);
  f.addEventListener('submit',ev=>{ev.preventDefault();savePlan(c)});
  f.addEventListener('click',ev=>planClick(c,ev));
  c.nameTa.addEventListener('input',()=>{c.nameTa.value=c.nameTa.value.replace(/[\r\n]+/g,' ');c.name=c.nameTa.value;planUpdate(c)});
  c.nameTa.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.isComposing){ev.preventDefault();savePlan(c)}});
  q('.pe-notes').addEventListener('input',ev=>{c.desc=ev.target.value;growTA(ev.target)});
  q('[name=allday]').addEventListener('change',ev=>{const v=cmpVals(c);setTime(c,v.start,v.end,ev.target.checked)});
  q('.pe-end input').addEventListener('change',ev=>{const[h,m]=ev.target.value.split(':').map(Number);if(h>=0)setTime(c,cmpVals(c).start,h*60+m)});
  w.querySelector('.pl-bd').addEventListener('click',()=>closePlan(true));
  c.key=ev=>{if(document.querySelector('.backdrop,.pop'))return;if(ev.key==='Escape'){ev.preventDefault();closePlan(true)}
    if(ev.key==='Tab'){const a=[...f.querySelectorAll('button,input,textarea,[tabindex="0"]')].filter(x=>x.offsetParent&&!x.disabled),i=a.indexOf(document.activeElement);if(ev.shiftKey?i<=0:i===a.length-1){ev.preventDefault();a[ev.shiftKey?a.length-1:0].focus()}}};
  document.addEventListener('keydown',c.key);
  const vv=window.visualViewport;c.fit=()=>{w.style.height=(vv?vv.height:innerHeight)+'px';w.style.top=(vv?vv.offsetTop:0)+'px'};c.fit();if(vv){vv.addEventListener('resize',c.fit);vv.addEventListener('scroll',c.fit)}
  dragToClose(f,q('.pe-top'),()=>closePlan(true));c.back=document.activeElement;
  void f.offsetWidth;w.classList.add('in');if(!e||!isPhone()){c.nameTa.focus({preventScroll:true});c.nameTa.setSelectionRange(c.name.length,c.name.length)}
  requestAnimationFrame(()=>{growTA(c.nameTa);growTA(q('.pe-notes'));c.wheel.jump()})}
const planSig=(c,noEnd)=>JSON.stringify([c.name,c.desc,c.emoji,c.color,c.skillId,c.energy,c.subs.filter(s=>s.t.trim()).map(s=>[s.id,s.t]),noEnd&&c.base.rep?{...c.base,rep:{...c.base.rep,until:0}}:c.base]);
function planUpdate(c){c.toks=boxToks(c,['date','diff','span','time','dur']);const v=cmpVals(c),f=c.f,q=s=>f.querySelector(s),sk=getSkill(c.skillId),col=c.color||(sk&&sk.color)||'var(--accent)',len=v.end-v.start,many=v.span>1;
  c.hl.innerHTML=hlHTML(c.name,c.toks.list)+'​';growTA(c.nameTa);f.style.setProperty('--ec',col);
  q('.pe-ic .pl-em').textContent=c.emoji||(sk&&sk.emoji)||guessIcon(c.name)||'🗓️';
  q('.pe-when').textContent=(many?`${fmtLong(v.due)} – ${fmtLong(addDays(v.due,v.span-1))}`:fmtLong(v.due))+(v.allDay?', all day':many?`, ${fmtT(v.start)} → ${fmtT(v.end)}`:`, ${fmtRange(v.start,v.end)}${len?` (${durS(len)})`:''}`);
  q('.pe-cols').innerHTML=`<button type="button" role="radio" data-col="" class="${c.color?'':'on'}" aria-checked="${!c.color}" aria-label="Automatic colour" title="Automatic" style="--c:${sk?sk.color:'var(--accent)'}"><i${sk?'':' class="au"'}>A</i></button>`+COLORS.map((x,i)=>`<button type="button" role="radio" data-col="${x}" class="${x===c.color?'on':''}" aria-checked="${x===c.color}" aria-label="Colour ${i+1}" style="--c:${x}"></button>`).join('');
  q('[data-x=date] span').textContent=many?`${shortDay(v.due)} → ${shortDay(addDays(v.due,v.span-1))}`:dueInfo(v.due).l;q('[data-x=rep] span').textContent=v.rep?repLabel(v.rep):'Once';q('[data-x=rep]').classList.toggle('set',!!v.rep);q('.pe-ends').hidden=!v.rep;q('.pe-ends span').textContent=v.rep&&v.rep.until?`Until ${untilDay(v.rep.until)}`:'Forever';
  q('[name=allday]').checked=v.allDay;q('.pe-timed').hidden=v.allDay;q('.pe-ens').hidden=v.allDay||many;q('.pe-len').hidden=many;q('.pe-end').hidden=!many;q('.pe-cust').hidden=many||!c.custom;if(many)q('.pe-end input').value=`${pad(Math.floor(v.end/60)%24)}:${pad(v.end%60)}`;
  if(!c.byWheel)c.wheel.set(v.start);if(len!==c.len){c.len=len;c.wheel.text()}
  const chip=(d,k,on,h,t='')=>`<button type="button" role="radio" aria-checked="${on}" class="${on?'on':''}" data-${d}="${k}"${t?` title="${t}"`:''}>${h}</button>`,odd=!LENS.includes(len)&&len>0;
  q('.pe-len').innerHTML=(len===0?chip('len',0,true,'No length'):'')+LENS.map(m=>chip('len',m,len===m&&!c.custom,m===90?'1.5h':durS(m))).join('')+chip('len','c',odd||c.custom,odd?durS(len):'Other');q('.pe-cust b').textContent=len?durS(len):'0m';
  q('.pe-diff').innerHTML=Object.entries(DIFF).map(([k,D])=>chip('diff',k,v.diff===k,`<i style="background:${DIFFC[k]}"></i>${D.label}`)).join('');q('.pe-pay').textContent=`+${DIFF[v.diff].xp} XP, +${DIFF[v.diff].gold} gold when you tick it`;
  q('.pe-en').innerHTML=ENERGY.map(([k,i,l])=>chip('en',k,c.energy===k,`<i class="pl-em">${i}</i><small>${l}</small>`)).join('');const pts=energyPts(c.energy,len);q('.pe-ens .pe-sh small').textContent=c.energy>0?`Uses ${plural(pts,'point')}`:c.energy<0?`Gives back up to ${plural(-pts,'point')}`:'';
  const s=q('.pe-sk');if(s)s.innerHTML=chip('sk','',!c.skillId,'None')+S.skills.map(x=>chip('sk',x.id,x.id===c.skillId,`${esc(x.emoji)} ${esc(x.name)}`)).join('')}
function drawSubs(c,focus){const h=c.f.querySelector('.pe-subs');h.innerHTML=c.subs.map((s,i)=>`<div class="pe-sub${s.on?' on':''}"><button type="button" class="pl-ck${s.on?' on':''}" role="checkbox" aria-checked="${!!s.on}" data-sub="${i}" aria-label="Tick subtask"><i>${PLI.check}</i></button><input type="text" value="${esc(s.t)}" maxlength="120" data-sp data-si="${i}" aria-label="Subtask ${i+1}" placeholder="Subtask"><button type="button" class="pl-ib" data-subx="${i}" aria-label="Remove subtask">${PLI.x}</button></div>`).join('')+`<button type="button" class="pl-inadd" data-x="sub">${PLI.plus}<span>Add a subtask</span></button>`;
  h.querySelectorAll('input').forEach(n=>{n.oninput=()=>{c.subs[+n.dataset.si].t=n.value};n.onkeydown=e=>{const i=+n.dataset.si;if(e.key==='Enter'){e.preventDefault();c.subs.splice(i+1,0,{id:uid(),t:''});drawSubs(c,i+1)}else if(e.key==='Backspace'&&!n.value&&c.subs.length){e.preventDefault();c.subs.splice(i,1);drawSubs(c,Math.max(0,i-1))}}});
  Spell.scan(h);if(focus!=null){const n=h.querySelector(`[data-si="${focus}"]`);if(n)n.focus()}}
// which: 'date', 'rep' (Repeat) or 'ends' (how long it repeats)
function planDate(c,which){const p=c.f.querySelector('.pe-date'),on=!p.hidden&&c.panel===which,lines=()=>c.f.querySelectorAll('.pe-line');lines().forEach(b=>b.setAttribute('aria-expanded',!on&&b.dataset.x===which));
  if(on){p.hidden=true;p.innerHTML='';return}
  c.panel=which;const rep=which==='rep',k=which==='ends'?'ends':'date';Object.assign(c,{calM:null,custOpen:false,cust:null,pickEnd:false,repOpen:rep,endCal:false});
  const box=document.createElement('div');p.replaceChildren(box);p.hidden=false;box.innerHTML=menuHTML(c,k);p.classList.toggle('rep',rep);p.classList.toggle('ends',k==='ends');
  menuBind(c,k,box,()=>{p.hidden=true;p.innerHTML='';lines().forEach(b=>b.setAttribute('aria-expanded',false));if(rep){const b=c.f.querySelector('.pe-ends');if(!b.hidden)b.focus()}},null)}
function planClick(c,ev){const b=ev.target.closest('button');if(!b||b.closest('.pe-date'))return;const D=b.dataset,v=cmpVals(c),x=D.x;
  if(D.col!=null)c.color=D.col;
  else if(D.len!=null){if(D.len==='c')c.custom=!c.custom;else{c.custom=false;setTime(c,Math.min(v.start,1440-+D.len),Math.min(v.start,1440-+D.len)+ +D.len)}}
  else if(x==='len-'||x==='len+'){const n=Math.max(0,Math.min(1440-v.start,v.end-v.start+(x==='len+'?5:-5)));setTime(c,v.start,v.start+n)}
  else if(D.diff){dropTok(c,c.toks.diff);c.base.diff=D.diff}else if(D.en!=null)c.energy=+D.en;else if(D.sk!=null)c.skillId=D.sk;
  else if(D.sub!=null){const s=c.subs[+D.sub];s.on=!s.on;drawSubs(c);return}else if(D.subx!=null){c.subs.splice(+D.subx,1);drawSubs(c);return}
  else if(x==='sub'){c.subs.push({id:uid(),t:''});drawSubs(c,c.subs.length-1);return}
  else if(x==='date'||x==='rep'||x==='ends')return planDate(c,x);
  else if(x==='icon')return openEmojiPicker(c.f.querySelector('.pe-ic .pl-em').textContent,e=>{c.emoji=e;planUpdate(c)});
  else if(x==='close')return closePlan(true);
  else if(x==='more')return planMore(c,b);
  else return;
  planUpdate(c)}
function planMore(c,b){const e=c.item,sk=getSkill(e.skillId),done=isDone(e,c.occ);
  popover(b,`${sk?menuRow('focus','▶','Start focus'):''}${c.occ<=dkey()?menuRow('tick','✓',done?'Untick':'Tick off'):''}${menuRow('dup','📋','Duplicate')}${done?'':menuRow('inbox','📥','Move to inbox')}${menuRow('del','🗑️','Delete','danger')}`,
    (el,close)=>el.addEventListener('click',ev=>{const p=ev.target.closest('[data-p]');if(!p)return;close();closePlan();
      ({focus:()=>startFocus(e),tick:()=>togglePlan(e.id,c.occ),dup:()=>duplicateEvent(e,c.occ),inbox:()=>eventToInbox(e,c.occ),del:()=>deleteEvent(e,c.occ)})[p.dataset.p]()}),{cls:'menu plm',label:'More actions'})}
function startFocus(e){const sk=getSkill(e.skillId),t=T();if(!sk)return;if(t.running||t.acc>0){toast('A timer is already running');return}t.skillId=sk.id;UI.view='home';timerStart();window.scrollTo(0,0);toast(`▶ Focusing on ${sk.name}`)}
function closePlan(ask){const c=PE;if(!c)return;PE=null;document.removeEventListener('keydown',c.key);const vv=window.visualViewport;if(vv){vv.removeEventListener('resize',c.fit);vv.removeEventListener('scroll',c.fit)}
  c.el.classList.remove('in');c.el.style.pointerEvents='none';setTimeout(()=>c.el.remove(),calmMotion()?0:240);if(c.back&&c.back.isConnected)c.back.focus({preventScroll:true});
  if(ask&&planSig(c)!==c.was&&c.name.trim())toastAction(c.item?'Changes not saved':'Task not saved','Reopen',()=>openPlan({item:c.item,occ:c.occ,state:c}))}
function savePlan(c){if(PE!==c)return;const name=finalName(c);if(!name){const n=c.nameTa;n.classList.remove('shake');void n.offsetWidth;n.classList.add('shake');n.focus();return}
  const v=cmpVals(c),e=c.item,subs=c.subs.filter(s=>s.t.trim()).map(s=>({id:s.id,t:s.t.trim()})),ticks=Object.fromEntries(c.subs.filter(s=>s.on&&s.t.trim()).map(s=>[s.id,1]));
  const write=(x,day)=>{Object.assign(x,{title:name,start:v.allDay?0:v.start,end:v.allDay?1440:v.end});
    setOpt(x,'allDay',v.allDay?1:null);setOpt(x,'span',v.span>1?v.span:null);setOpt(x,'skillId',getSkill(c.skillId)?c.skillId:null);setOpt(x,'color',c.color);setOpt(x,'emoji',c.emoji);setOpt(x,'desc',c.desc.trim());
    setOpt(x,'diff',v.diff==='easy'?null:v.diff);setOpt(x,'energy',v.allDay||v.span>1?null:c.energy||null);setOpt(x,'subs',subs.length?subs:null);
    if(Object.keys(ticks).length)(x.sd||(x.sd={}))[day]=ticks;else if(x.sd)delete x.sd[day]};
  if(!e){const x={id:uid(),date:v.due||dkey()};write(x,x.date);setOpt(x,'rep',v.rep);S.events.push(x);flash(x.id);closePlan();
    if(UI.view==='cal'){const r=calRange();if(!occurrences(r[0],r[1]).some(o=>o.e===x)){UI.calDate=x.date;UI.cvTop=null}}
    save();render();return}
  const same=planSig(c)===c.was&&JSON.stringify(ticks)===JSON.stringify(e.sd&&e.sd[c.occ]||{});closePlan();if(same)return;
  if(planSig(c)===c.was){write(e,c.occ);save();render();return}   // only subtasks were ticked: that's always just this day
  const until=(v.rep&&v.rep.until)||null,endOnly=planSig(c,true)===c.wasRep;   // only how long it repeats: that's never about one day
  (endOnly?(x,y,cb)=>cb('all'):askScope)(e,'Change',scope=>undoable(`Saved ${name}`,ctx=>{const x=scope==='one'?detachDay(e,c.occ,ctx):e,delta=dayGap(c.occ,v.due||c.occ),rep0=x.rep,until0=(rep0&&rep0.until)||null;
    if(scope==='one'||repKey(v.rep)===repKey(rep0))shiftSeries(x,delta);
    else{delete x.rep;shiftSeries(x,rep0&&!v.rep?dayGap(x.date,v.due):delta);if(v.rep){x.rep=clone(v.rep);x.date=repFirst(x.rep,x.date)}}
    if(x.rep){if(until!==until0)setOpt(x.rep,'until',until);if(x.rep.until&&x.rep.until<x.date)x.rep.until=x.date}
    if(delta&&!x.rep)x.moved=(x.moved||0)+1;write(x,scope==='one'||!x.rep?x.date:addDays(c.occ,delta));flash(x.id)}))}
// Pull a sheet down by its top to close it: it follows the finger, and a quick flick is enough.
function dragToClose(card,grip,close){let y0=0,t0=0,id=null,dy=0;
  grip.addEventListener('pointerdown',e=>{if(id!=null||e.button||e.target.closest('button,textarea,input'))return;id=e.pointerId;y0=e.clientY;t0=Date.now();dy=0;try{grip.setPointerCapture(id)}catch(x){}card.style.transition='none'});
  grip.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;dy=e.clientY-y0;card.style.transform=`translateY(${dy>0?dy:dy/6}px)`});
  const end=e=>{if(e.pointerId!==id)return;id=null;card.style.transition='';card.style.transform='';if(e.type==='pointerup'&&(dy>140||(dy>24&&dy/(Date.now()-t0)>.5)))close()};
  grip.addEventListener('pointerup',end);grip.addEventListener('pointercancel',end)}

/* ---------- 11. dragging ---------- */
// Anything with data-drag can be picked up: drag with a mouse, press and hold on a phone. Where it can go is marked with
// data-drop (top = all day, day, inbox, bin) plus the timeline (.pl-tl) and the week columns (.pw-col).
let PD=null;
const HOLD=330;
function plDragSource(el){const k=el.dataset.drag,id=el.dataset.id,d=el.dataset.v;
  if(k==='new')return{k,title:'New task',ic:'✨',c:'var(--accent)',len:PL_LEN};
  if(k==='ev'){const e=getEvent(id);return e&&{k,e,occ:d,title:e.title,ic:evIcon(e),c:evColor(e),len:e.allDay||spanOf(e)>1?PL_LEN:e.end-e.start,many:spanOf(e)>1}}
  const f=findNode(id);return f&&!f.node.done&&{k:'q',id,title:f.node.title,ic:questIcon(f.node),c:f.node.color||DIFFC[f.node.diff],len:f.node.start!=null?Math.max(PL_STEP,(f.node.end||f.node.start+PL_LEN)-f.node.start):PL_LEN,s:f.node.start}}
document.addEventListener('pointerdown',ev=>{const t=ev.target;if(PD||UI.view!=='cal'||ev.button||!(t instanceof Element)||!ev.isPrimary)return;
  const el=t.closest('[data-drag]');if(!el||!el.dataset.drag||t.closest('.pl-ck,.pl-chip'))return;
  const src=plDragSource(el);if(!src)return;const touch=ev.pointerType==='touch',pill=el.matches('.pl-row')?el.querySelector('.pl-pill').getBoundingClientRect():null;
  const size=src.k==='ev'&&!src.many&&el.matches('.pl-row')&&pill&&(t.closest('.pl-rs')||(touch&&pill.height>=70&&ev.clientX<pill.right+6&&ev.clientX>pill.left-6&&ev.clientY>pill.bottom-20));
  const r=(pill||el.getBoundingClientRect());
  PD={src,el,touch,size:!!size,x0:ev.clientX,y0:ev.clientY,x:ev.clientX,y:ev.clientY,dx:src.k==='new'||!pill?-28:r.left-ev.clientX,dy:pill?r.top-ev.clientY:-28,from:(document.elementsFromPoint(ev.clientX,ev.clientY).find(x=>x.dataset&&x.dataset.day)||{dataset:{}}).dataset.day||el.dataset.v};
  if(touch){   // the finger moves the page until the task is picked up; after that it moves the task
    PD.move=e=>{const p=e.touches[0];if(!PD||!p)return;if(!PD.lift){const far=Math.hypot(p.clientX-PD.x0,p.clientY-PD.y0)>9;if(far&&src.k==='new'){e.preventDefault();plLift()}else if(far){plStop();return}else return}
      e.preventDefault();plMove(p.clientX,p.clientY)};
    PD.end=e=>{if(!PD)return;if(PD.lift){e.preventDefault();plDrop(e.type==='touchcancel')}else plStop()};
    PD.t=t;t.addEventListener('touchmove',PD.move,{passive:false});t.addEventListener('touchend',PD.end);t.addEventListener('touchcancel',PD.end);
    if(src.k!=='new')PD.hold=setTimeout(plLift,HOLD)}
  else{PD.move=e=>{if(!PD)return;if(!PD.lift){if(Math.hypot(e.clientX-PD.x0,e.clientY-PD.y0)<5)return;plLift()}plMove(e.clientX,e.clientY)};
    PD.end=e=>{if(!PD)return;if(PD.lift)plDrop(e.type==='pointercancel');else plStop()};
    PD.key=e=>{if(e.key==='Escape'&&PD&&PD.lift){e.stopPropagation();plDrop(true)}};
    addEventListener('pointermove',PD.move);addEventListener('pointerup',PD.end);addEventListener('pointercancel',PD.end);document.addEventListener('keydown',PD.key,true)}});
document.addEventListener('contextmenu',e=>{if(UI.view==='cal'&&e.target instanceof Element&&(PD||e.target.closest('.pl [data-drag],.pl [data-lp]')))e.preventDefault()});
function plStop(){const p=PD;PD=null;if(!p)return;clearTimeout(p.hold);clearTimeout(p.hover);cancelAnimationFrame(p.raf);
  if(p.touch){p.t.removeEventListener('touchmove',p.move);p.t.removeEventListener('touchend',p.end);p.t.removeEventListener('touchcancel',p.end)}
  else{removeEventListener('pointermove',p.move);removeEventListener('pointerup',p.end);removeEventListener('pointercancel',p.end);document.removeEventListener('keydown',p.key,true)}
  return p}
// Redraws the calendar while something is held (render() waits until it's let go).
function plRedraw(){$('#view').innerHTML=vCal();mountCal()}
function plLift(){const p=PD;if(!p||p.lift)return;clearTimeout(p.hold);p.lift=true;UI.treeDragging=true;if(popClose)popClose();if(p.touch)vibrate(12);
  const ib=document.querySelector('.pl-inbox');if(ib)ib.classList.add('away');
  document.body.classList.add('pl-drag');if(p.src.k==='new')document.body.classList.add('pl-drag-new');
  // stretch the day around what was picked up, so it stays under the finger
  const v=calView();if(v==='day'||v==='week'){const sc=$('#cvscroll'),row=p.el.closest('.pl-row,.pw-ev'),old=new Map([...document.querySelectorAll('.pl-row')].map(r=>[r.dataset.k+r.dataset.id,r.getBoundingClientRect().top]));
    const y0=row?row.getBoundingClientRect().top:null,mid=!row&&sc&&UI.plL&&v==='day'?anchT(UI.plL.anch,sc.scrollTop+sc.clientHeight/2):!row&&UI.plW?(sc.scrollTop+sc.clientHeight/2)/UI.plW.px+UI.plW.a:0;
    UI.plExp=true;plRedraw();const s2=$('#cvscroll'),key=row&&`[data-k="${row.dataset.k}"][data-id="${row.dataset.id}"][data-v="${row.dataset.v}"]`,r2=row&&(document.querySelector('.pl-row'+key)||document.querySelector('.pw-ev'+key));
    if(r2)s2.scrollTop+=r2.getBoundingClientRect().top-y0;else s2.scrollTop=(v==='day'?anchY(UI.plL.anch,mid):(mid-UI.plW.a)*UI.plW.px)-s2.clientHeight/2;
    if(!calmMotion())document.querySelectorAll('.pl-row').forEach(r=>{const o=old.get(r.dataset.k+r.dataset.id),dy=o==null?0:o-r.getBoundingClientRect().top;if(Math.abs(dy)>1&&Math.abs(dy)<900)r.animate([{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:220,easing:PL_EASE})});
    if(r2)r2.classList.add('lifted')}
  else if(p.el.isConnected)p.el.classList.add('lifted');
  if(!p.size){const g=p.g=document.createElement('div');g.className='pl-ghost';g.style.setProperty('--ec',p.src.c);g.innerHTML=`<span class="pl-pill"><span class="pl-em">${esc(p.src.ic)}</span></span><span class="pl-gl"><b>${esc(p.src.title)}</b><small></small></span>`;document.body.appendChild(g);void g.offsetWidth;g.classList.add('in')}
  plMove(p.x,p.y);plAuto()}
// Near the top or bottom edge the day scrolls by itself.
function plAuto(){const p=PD;if(!p||!p.lift)return;const sc=$('#cvscroll');if(sc){const r=sc.getBoundingClientRect(),z=54;if(p.x>r.left&&p.x<r.right){const v=p.y<r.top+z&&p.y>r.top-30?(p.y-r.top-z)/6:p.y>r.bottom-z&&p.y<r.bottom+30?(p.y-r.bottom+z)/6:0;if(v){sc.scrollTop+=v;plAim()}}}
  p.raf=requestAnimationFrame(plAuto)}
function plMove(x,y){const p=PD;p.x=x;p.y=y;if(p.g)p.g.style.transform=`translate(${x+p.dx}px,${y+p.dy}px)`;plAim()}
const snap5=m=>Math.round(m/PL_STEP)*PL_STEP;
// What's under the pointer, and the time it stands for.
function plAim(){const p=PD,src=p.src,els=document.elementsFromPoint(p.x,p.y),at=s=>{for(const e of els){const h=e.closest&&e.closest(s);if(h)return h}return null};
  document.querySelectorAll('.pl-prev,.pw-prev').forEach(x=>x.remove());let to=null,mark=null;
  if(p.size){const tl=$('.pl-tl'),row=tl&&tl.querySelector('.pl-row.lifted');if(!row)return;const y=p.y-tl.getBoundingClientRect().top,end=Math.max(src.e.start+PL_STEP,Math.min(1440,snap5(anchT(UI.plL.anch,y+3))));
    p.to={type:'size',end};row.style.height=Math.max(40,anchY(UI.plL.anch,end)-(+row.dataset.y))+'px';row.querySelector('.pl-tx small').textContent=`${fmtRange(src.e.start,end)} (${durS(end-src.e.start)})`;return}
  const fab=$('#fab'),bin=src.k!=='new'&&(at('[data-drop=bin]')||(fab&&els.some(e=>fab.contains(e))&&fab)),drop=at('[data-drop]'),tl=at('.pl-tl'),col=at('.pw-col'),sc=$('#cvscroll');
  if(bin){to={type:'bin'};mark=fab&&els.some(e=>fab.contains(e))?fab:bin}
  else if(drop&&drop.dataset.drop==='inbox'&&!(src.k==='ev'&&src.many)){if(src.k!=='new'){to={type:'inbox'};mark=drop}}
  else if(drop&&(drop.dataset.drop==='day'||drop.dataset.drop==='top')){to={type:drop.dataset.drop,d:drop.dataset.day};mark=drop}
  else if((tl||col)&&!src.many){const y=p.y+p.dy;let t,d;
    if(tl){d=tl.dataset.day;t=anchT(UI.plL.anch,y-tl.getBoundingClientRect().top)}else{d=col.dataset.day;t=(y-col.getBoundingClientRect().top-12)/UI.plW.px+UI.plW.a}
    t=Math.max(0,Math.min(1440-Math.max(PL_STEP,src.len),snap5(t)));to={type:'time',d,s:t,t:t+src.len};
    const l=document.createElement('div');l.style.setProperty('--ec',src.c);
    if(tl){const y0=anchY(UI.plL.anch,t);l.className='pl-prev';l.style.top=y0+'px';l.innerHTML=`<b>${fmtT(t)}</b>`;tl.appendChild(l)}
    else{l.className='pw-prev';l.style.top=(t-UI.plW.a)*UI.plW.px+12+'px';l.style.height=Math.max(30,src.len*UI.plW.px)+'px';col.appendChild(l)}}
  else if(sc&&col&&src.many)to={type:'day',d:col.dataset.day};
  p.to=to;document.querySelectorAll('.drop').forEach(x=>{if(x!==mark)x.classList.remove('drop')});if(mark)mark.classList.add('drop');
  if(p.g)p.g.querySelector('small').textContent=!to?'Drop it on a time':to.type==='time'?(calView()==='week'?parseKey(to.d).toLocaleDateString(undefined,{weekday:'short'})+', ':'')+fmtRange(to.s,to.t):to.type==='day'?fmtLong(to.d):to.type==='top'?'All day':to.type==='inbox'?'To the inbox':'Delete';
  const strip=to&&to.type==='day'&&mark&&mark.closest('.pl-strip')&&calView()==='day'&&to.d!==calDate()?to.d:null;   // resting on a date opens that day
  if(strip!==p.over){clearTimeout(p.hover);p.over=strip;if(strip)p.hover=setTimeout(()=>{if(PD!==p||p.over!==strip)return;UI.calDate=strip;const top=$('#cvscroll').scrollTop;plRedraw();$('#cvscroll').scrollTop=top;p.over=null;plAim()},480)}}
function plDrop(cancel){const p=plStop();if(!p)return;const to=cancel?null:p.to,src=p.src;UI.treeDragging=false;UI.renderPending=false;UI.plSwallow=true;setTimeout(()=>{UI.plSwallow=false},60);
  document.body.classList.remove('pl-drag','pl-drag-new');document.querySelectorAll('.drop').forEach(x=>x.classList.remove('drop'));if(p.g)p.g.remove();
  const sc=$('#cvscroll'),v=calView(),keep=sc&&(v==='day'&&UI.plL?anchT(UI.plL.anch,sc.scrollTop+sc.clientHeight/3):null),was=UI.plExp;UI.plExp=false;UI.cvTop=null;
  const ib=document.querySelector('.pl-inbox');if(ib){if(to&&to.type!=='inbox')ib.remove();else ib.classList.remove('away')}
  const act=!to?null:src.k==='new'?()=>openPlan({date:to.d||calDate(),start:to.s,allDay:to.type==='top'})
    :to.type==='size'?to.end!==src.e.end&&(()=>resizeEvent(src.e,src.occ,to.end))
    :src.k==='q'?{bin:()=>deleteQuest(findNode(src.id).node),inbox:()=>planQuest(src.id,null),time:()=>planQuest(src.id,to),top:()=>planQuest(src.id,{d:to.d}),day:()=>planQuest(src.id,{d:to.d,s:src.s,t:src.s!=null?src.s+src.len:null})}[to.type]
    :{bin:()=>deleteEvent(src.e,src.occ),inbox:()=>eventToInbox(src.e,src.occ),time:()=>(to.d!==p.from||to.s!==src.e.start||src.e.allDay)&&moveEvent(src.e,src.occ,{...to,allDay:false},src.occ),top:()=>src.many?to.d!==p.from&&moveEvent(src.e,src.occ,{d:to.d},p.from):(!src.e.allDay||to.d!==src.occ)&&moveEvent(src.e,src.occ,{d:to.d,allDay:true}),
      day:()=>to.d!==p.from&&moveEvent(src.e,src.occ,{d:to.d},src.many?p.from:src.occ)}[to.type];
  render();if(was&&keep!=null&&v==='day'&&$('#cvscroll')&&UI.plL){const s=$('#cvscroll');s.scrollTop=Math.max(0,anchY(UI.plL.anch,to&&to.s!=null?to.s:keep)-s.clientHeight/3);UI.cvTop=s.scrollTop}
  if(act)act();refreshInbox()}
// The click that ends a drag or a long press isn't a tap.
document.addEventListener('click',e=>{if(UI.plSwallow){UI.plSwallow=false;e.stopPropagation();e.preventDefault()}},true);

/* ---------- 12. swipes, the grey handle, long presses on a date ---------- */
document.addEventListener('pointerdown',ev=>{const t=ev.target;if(UI.view!=='cal'||ev.button||!(t instanceof Element)||!ev.isPrimary)return;
  const h=t.closest('.pl-h'),lp=t.closest('[data-lp]'),strip=t.closest('.pl-strip'),card=ev.pointerType==='touch'&&!t.closest('.pl-top,.pl-side,.pw-ad')&&t.closest('.pl-card');
  if(!h&&!lp&&!card&&!strip)return;const x0=ev.clientX,y0=ev.clientY,t0=Date.now(),id=ev.pointerId,body=h?h.closest('.pl-card'):strip||$('.pl-sc>*,.cv-month,.cv-year');let mode=h?'h':null,dx=0,dy=0,hold=0;
  if(lp)hold=setTimeout(()=>{if(PD)return;off();UI.plSwallow=true;setTimeout(()=>{UI.plSwallow=false},700);vibrate(12);dayMenu(lp,lp.dataset.lp)},480);
  const move=e=>{if(e.pointerId!==id)return;if(PD&&PD.lift)return off(true);dx=e.clientX-x0;dy=e.clientY-y0;if(Math.hypot(dx,dy)>8)clearTimeout(hold);
    if(!mode){if(Math.abs(dx)>10&&Math.abs(dx)>Math.abs(dy)*1.4&&(card||strip))mode='x';else if(Math.abs(dy)>12)return off();else return}
    if(!body||calmMotion())return;body.style.transition='none';body.style.transform=mode==='x'?`translateX(${dx*.55}px)`:`translateY(${Math.max(-26,Math.min(90,dy))*.6}px)`};
  const off=back=>{clearTimeout(hold);removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);if(body&&(mode||back)){body.style.transition='';body.style.transform=''}};
  const up=e=>{if(e.pointerId!==id)return;const m=mode,v=Date.now()-t0;off();if(!m||e.type==='pointercancel'||(PD&&PD.lift))return;
    if(m==='x'&&(Math.abs(dx)>80||(Math.abs(dx)>30&&Math.abs(dx)/v>.35))){UI.plSwallow=true;setTimeout(()=>{UI.plSwallow=false},60);const dir=dx<0?1:-1;if(strip&&calView()==='day'){UI.calDate=addDays(calDate(),7*dir);UI.cvTop=null;render()}else calNav(dir,true)}
    else if(m==='h'&&Math.abs(dy)>6){UI.plSwallow=true;setTimeout(()=>{UI.plSwallow=false},60);if(Math.abs(dy)>50||Math.abs(dy)/v>.25){const day=calView()==='day';if(day===dy>0){setCalView(day?'week':'day');render()}}}};
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up)});

/* ---------- 13. the inbox sheet (phones; wide screens have it beside the day) ---------- */
function openInbox(){if(innerWidth>=1000||document.querySelector('.pl-inbox'))return;hideUndo();const w=document.createElement('div');w.className='pl-wrap pl-inbox';
  w.innerHTML=`<div class="pl-bd"></div><div class="pe pl-inbs" role="dialog" aria-label="Inbox"><div class="pe-top"><i class="pe-grab" aria-hidden="true"></i></div><div class="pl-inbox-b">${inboxHTML()}</div></div>`;document.body.appendChild(w);
  const close=()=>{document.removeEventListener('keydown',key);w.classList.remove('in');w.style.pointerEvents='none';setTimeout(()=>w.remove(),calmMotion()?0:220)},key=e=>{if(!w.isConnected)document.removeEventListener('keydown',key);else if(e.key==='Escape'&&!document.querySelector('.cmp,.pop,.backdrop'))close()};
  w.querySelector('.pl-bd').onclick=close;document.addEventListener('keydown',key);dragToClose(w.querySelector('.pe'),w.querySelector('.pe-top'),close);void w.offsetWidth;w.classList.add('in')}
function refreshInbox(){const b=document.querySelector('.pl-inbox .pl-inbox-b');if(b&&!UI.treeDragging)b.innerHTML=inboxHTML()}

/* ---------- 14. replan: unfinished tasks, one at a time ---------- */
// Swipe or tap: up = another time, left = inbox, right = done, down = delete.
const RP={up:['Another time','🕒','move'],left:['Inbox','📥','inbox'],right:['Done','✓','done'],down:['Delete','🗑️','del']};
function openReplan(list){if(!list.length){toast('Nothing left to replan');return}hideUndo();
  const w=document.createElement('div');w.className='pl-wrap rp';document.body.appendChild(w);const todo=list.map(o=>({id:o.e.id,d:o.d})),past=[];let i=0;
  const cur=()=>{while(i<todo.length&&!getEvent(todo[i].id))i++;return i<todo.length?{e:getEvent(todo[i].id),d:todo[i].d}:null},silent={silent:true};
  const close=()=>{document.removeEventListener('keydown',key);w.classList.remove('in');w.style.pointerEvents='none';setTimeout(()=>w.remove(),calmMotion()?0:220)};
  const slots=o=>{const len=o.e.end-o.e.start,t=dkey(),tm=addDays(t,1),mon=nextWday(t,1,false),s=freeSlot(t,len);return[[`Today, ${fmtT(s)}`,t,s],[`Tomorrow, ${fmtT(o.e.start)}`,tm,o.e.start],[`${fmtLong(mon)}, ${fmtT(o.e.start)}`,mon,o.e.start]].filter((x,n)=>n!==2||mon!==tm)};
  const draw=()=>{const o=cur();if(!o){w.innerHTML=`<div class="pl-bd"></div><div class="pe rp-end" role="dialog" aria-label="Replan"><span class="pl-em">🎉</span><h3>All sorted</h3><p>Nothing unfinished is left behind you.</p><div class="rp-f">${past.length?'<button type="button" class="pl-btn" data-x="undo">Undo last</button>':''}<button type="button" class="pl-btn main" data-x="close">Back to my day</button></div></div>`;return}
    const e=o.e;w.innerHTML=`<div class="pl-bd"></div><div class="pe" role="dialog" aria-label="Replan"><div class="pe-top rp-h"><button type="button" class="pl-ib" data-x="close" aria-label="Close">${PLI.x}</button><b class="pe-h">Replan <span>${i+1} of ${todo.length}</span></b><button type="button" class="pl-btn" data-x="undo"${past.length?'':' disabled'}>Undo</button></div>
      <div class="rp-stage"><div class="rp-card" style="--ec:${evColor(e)}"><span class="pl-pill"><span class="pl-em">${esc(evIcon(e))}</span></span><h3>${esc(e.title)}</h3><p>${esc(dueInfo(o.d).l)}, ${fmtRange(e.start,e.end)}</p>${e.moved>=3?`<p class="warn">Moved ${e.moved} times already</p>`:''}<b class="rp-hint"></b></div></div>
      <div class="rp-when" hidden>${slots(o).map(([l,d,s])=>`<button type="button" class="pl-btn" data-d="${d}" data-s="${s}">${esc(l)}</button>`).join('')}<button type="button" class="pl-btn" data-x="pick">Pick a time</button></div>
      <div class="rp-b">${['left','up','down','right'].map(k=>`<button type="button" class="rp-${k}" data-r="${k}"><i>${RP[k][1]}</i><span>${RP[k][0]}</span></button>`).join('')}</div><button type="button" class="rp-skip" data-x="skip">Skip for now</button></div>`;swipe(w.querySelector('.rp-card'))};
  const next=undo=>{past.push([i,undo]);i++;draw()};
  const run=(k,card)=>{const o=cur();if(!o)return;if(k==='up'){w.querySelector('.rp-when').hidden=false;w.querySelector('.rp-b').hidden=true;return}
    const go=()=>{if(k==='right'){const end=addDays(o.d,spanOf(o.e)-1),r=DayLog.record('plan',{eventId:o.e.id,occ:o.d,title:o.e.title},end);presentDayLog(r);next(()=>{if(r.entry)presentDayLog(DayLog.revoke(r.entry,{feedback:false}))})}
      else next(undoable('',()=>{if(k==='left')putInInbox(o.e,o.d);S.events.splice(S.events.indexOf(o.e),1)},silent))};
    const V={left:'translate(-120%,0) rotate(-9deg)',right:'translate(120%,0) rotate(9deg)',down:'translate(0,90%)'}[k];if(!card||calmMotion())return go();
    card.style.transition=`transform 200ms ${PL_EASE},opacity 200ms ease`;card.style.transform=V;card.style.opacity=0;setTimeout(go,170)};
  const move=(d,s)=>{const o=cur();next(undoable('',()=>{const x=o.e,len=x.end-x.start,delta=dayGap(o.d,d);shiftSeries(x,delta);x.start=Math.min(s,1440-len);x.end=x.start+len;x.moved=(x.moved||0)+1},silent))};
  const swipe=c=>{let id=null,x0,y0,t0,dx,dy;const dir=()=>Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
    c.addEventListener('pointerdown',e=>{if(id!=null||e.button)return;id=e.pointerId;x0=e.clientX;y0=e.clientY;t0=Date.now();dx=dy=0;try{c.setPointerCapture(id)}catch(x){}c.style.transition='none'});
    c.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;dx=e.clientX-x0;dy=e.clientY-y0;c.style.transform=`translate(${dx}px,${dy}px) rotate(${dx/22}deg)`;const k=Math.hypot(dx,dy)>34?dir():'';c.dataset.dir=k;c.querySelector('.rp-hint').textContent=k?RP[k][0]:''});
    const end=e=>{if(e.pointerId!==id)return;id=null;const D=Math.hypot(dx,dy),k=dir();c.style.transition='';c.dataset.dir='';if(e.type==='pointerup'&&(D>90||(D>30&&D/(Date.now()-t0)>.5))){if(k==='up')c.style.transform='';run(k,c)}else{c.style.transform='';c.querySelector('.rp-hint').textContent=''}};
    c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end)};
  const key=e=>{if(!w.isConnected)return document.removeEventListener('keydown',key);if(PE||document.querySelector('.backdrop,.pop'))return;const k={ArrowUp:'up',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down'}[e.key];if(e.key==='Escape')close();else if(k){e.preventDefault();run(k)}};
  document.addEventListener('keydown',key);
  w.addEventListener('click',e=>{const b=e.target.closest('button');if(!b){if(e.target.classList.contains('pl-bd'))close();return}const D=b.dataset;
    if(D.r)run(D.r,w.querySelector('.rp-card'));else if(D.d)move(D.d,+D.s);
    else if(D.x==='close')close();else if(D.x==='skip'){past.push([i,null]);i++;draw()}
    else if(D.x==='undo'&&past.length){const[n,u]=past.pop();i=n;if(u)u();draw()}
    else if(D.x==='pick'){const o=cur();close();openPlan({item:o.e,occ:o.d})}});
  draw();void w.offsetWidth;w.classList.add('in')}

/* ---------- 15. what the buttons do (called from the page's click handler) ---------- */
function calAction(act,el,id,v){switch(act){
  case'cal-v':setCalView(v);if(v==='day'&&el.closest('.pl-h')){const r=[weekStart(calDate()),addDays(weekStart(calDate()),6)],t=dkey();if(t>=r[0]&&t<=r[1])UI.calDate=t}render();break;
  case'cal-nav':calNav(Number(v));break;
  case'cal-today':UI.calDate=dkey();UI.cvTop=null;render();break;
  case'cal-day':UI.calDate=v;setCalView('day');render();break;
  case'cal-go':if(v!==calDate()){UI.calDate=v;UI.cvTop=null;render()}break;
  case'cal-month':UI.calDate=v;setCalView('month');render();break;
  case'cal-plan':openPlan({skillId:id||''});break;
  case'pl-add':openPlan({date:v,start:el.dataset.s!=null?+el.dataset.s:undefined});break;
  case'pl-open':openItem(el,el.dataset.k,id,v||'');break;
  case'pl-tick':tickItem(el.dataset.k,id,v||'');refreshInbox();break;
  case'pl-subs':subsPop(el,el.dataset.k,id,v);break;
  case'pl-focus':{const e=getEvent(id);if(e)startFocus(e);break}
  case'pl-energy':energyPop(el);break;
  case'pl-menu':dayMenu(el,calView()==='day'?calDate():dkey()>=calRange()[0]&&dkey()<=calRange()[1]?dkey():calRange()[0]);break;
  case'pl-inbox':if(innerWidth<1000)openInbox();break;
  case'pl-quest':openComposer('quest',{over:!!el.closest('.pl-inbox'),after:refreshInbox});break;
  case'pl-replan':openReplan(unfinished());break;
  case'pl-paste':pasteDay(calDate());break;
  case'pl-unclip':UI.plClip=null;render();break}}
