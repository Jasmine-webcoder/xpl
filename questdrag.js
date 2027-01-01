// Dragging quests in the list (the Quests page, and Home in big windows): drag with a mouse, press and hold on a phone.
// On the middle of a quest it becomes its subtask. Between two quests a line shows the place, and left or right picks the level.
// With a keyboard: Alt+↑↓ moves it, Alt+← takes it out a level, Alt+→ puts it under the quest above. moveQuest() does the move.
let QD=null;
const Q_STEP=27,Q_EDGE=70;   // how far a level of .tree is set in, and how near the top or bottom the page starts to scroll
const questPlace=n=>{const f=findNode(n.id),next=f.list[f.list.indexOf(n)+1];return{pid:f.parent?f.parent.id:null,before:next?next.id:null}};
function questPath(id,list=S.tasks){for(const n of list){if(n.id===id)return[n];const p=questPath(id,n.children||[]);if(p)return[n,...p]}return null}

// Moves a quest with everything under it, and offers Undo.
function questMoveTo(n,to){const was=questPlace(n);if(was.pid===to.pid&&was.before===to.before)return false;
  moveQuest(n,to.pid,to.before);flash(n.id);save();render();
  const p=to.pid&&findNode(to.pid);
  toastAction(to.pid!==was.pid?(p?`${n.title} is under ${p.node.title} now`:`${n.title} is on its own now`):`Moved ${n.title}`,'Undo',()=>{const f=findNode(n.id);if(!f||(was.pid&&!findNode(was.pid))||questIds(f.node).includes(was.pid))return;moveQuest(f.node,was.pid,was.before);save();render()});
  return true}

document.addEventListener('pointerdown',ev=>{const t=ev.target;if(QD||ev.button||!ev.isPrimary||!(t instanceof Element)||t.closest('button'))return;
  const row=t.closest('.tree .trow[data-q]'),n=row&&findNode(row.dataset.q);if(!n)return;
  const touch=ev.pointerType==='touch',q=QD={n:n.node,row,touch,x0:ev.clientX,y0:ev.clientY,x:ev.clientX,y:ev.clientY,to:null,off:[]};
  const on=(el,types,fn,o)=>types.split(' ').forEach(k=>{el.addEventListener(k,fn,o);q.off.push(()=>el.removeEventListener(k,fn,o))});
  const far=(x,y,d)=>Math.hypot(x-q.x0,y-q.y0)>d;
  if(touch){   // the finger scrolls the page until the quest is picked up
    on(t,'touchmove',e=>{const p=e.touches[0];if(!q.lift){if(far(p.clientX,p.clientY,9))qdStop();return}e.preventDefault();qdMove(p.clientX,p.clientY)},{passive:false});
    on(t,'touchend touchcancel',e=>{if(!q.lift)return void qdStop();if(e.cancelable)e.preventDefault();qdDrop(e.type==='touchcancel')});
    q.hold=setTimeout(qdLift,HOLD)}
  else{on(window,'pointermove',e=>{if(!q.lift){if(!far(e.clientX,e.clientY,5))return;qdLift()}qdMove(e.clientX,e.clientY)});
    on(window,'pointerup pointercancel',e=>{if(q.lift)qdDrop(e.type==='pointercancel');else qdStop()})}
  on(document,'keydown',e=>{if(e.key==='Escape'&&q.lift){e.stopPropagation();e.preventDefault();qdDrop(true)}},true);
  on(document,'contextmenu',e=>{if(touch)e.preventDefault()})});
function qdStop(){const q=QD;QD=null;if(!q)return;clearTimeout(q.hold);cancelAnimationFrame(q.raf);q.off.forEach(f=>f());return q}

function qdLift(){const q=QD;if(!q||!q.row.isConnected||!findNode(q.n.id)){qdStop();return}clearTimeout(q.hold);q.lift=UI.treeDragging=true;if(popClose)popClose();if(q.touch)vibrate(12);
  q.li=q.row.closest('li');q.tree=q.row.closest('.tree');q.left=q.row.getBoundingClientRect().left;q.li.classList.add('lifted');document.body.classList.add('q-drag');
  q.g=document.createElement('div');q.g.className='q-ghost';const k=countNodes(q.n.children||[]);q.g.innerHTML=`<b>${esc(q.n.title)}${k?` <i>+${k}</i>`:''}</b><small></small>`;
  q.line=document.createElement('div');q.line.className='q-line';q.line.hidden=true;document.body.append(q.line,q.g);
  q.top=$('#hdr')?$('#hdr').getBoundingClientRect().bottom:0;const tabs=$('#tabs'),r=tabs&&tabs.getBoundingClientRect();q.bottom=r&&r.width&&r.top>innerHeight/2?r.top:innerHeight;   // what you can see between the bars
  qdMove(q.x,q.y);qdAuto()}
function qdAuto(){const q=QD;if(!q)return;const up=q.top+Q_EDGE-q.y,down=q.y-(q.bottom-Q_EDGE),v=up>0?-Math.min(up,Q_EDGE)/5:down>0?Math.min(down,Q_EDGE)/5:0;
  if(v){const y=scrollY;scrollBy(0,v);if(scrollY!==y)qdAim()}
  q.raf=requestAnimationFrame(qdAuto)}
function qdMove(x,y){const q=QD;q.x=x;q.y=y;const w=q.g.offsetWidth;q.g.style.transform=`translate(${Math.max(8,Math.min(innerWidth-w-8,x+(q.touch?-w/2:14)))}px,${Math.max(4,y-(q.touch?78:-12))}px)`;qdAim()}
function qdAim(){const q=QD,to=q.to=qdTarget(q),p=to&&to.pid&&findNode(to.pid).node;
  for(const r of q.tree.querySelectorAll('.trow.into'))if(r!==(to&&to.row))r.classList.remove('into');if(to&&to.row)to.row.classList.add('into');
  q.line.hidden=!to||!to.line;if(to&&to.line)Object.assign(q.line.style,{left:to.line.x+'px',top:to.line.y+'px',width:to.line.w+'px'});
  q.g.querySelector('small').textContent=!to?'Let go to leave it where it was':p?`Under ${p.title}`:'On its own'}
// Where it would land: {pid, before} plus what to draw (row: light it up, line: the gap).
function qdTarget(q){const box=q.tree.getBoundingClientRect(),{x,y}=q;if(x<box.left-60||x>box.right+60||y<box.top-50||y>box.bottom+70)return null;
  const rows=[...q.tree.querySelectorAll('.trow[data-q]')].filter(r=>!q.li.contains(r)).map(r=>({r,b:r.getBoundingClientRect(),path:questPath(r.dataset.q)})).filter(r=>r.path);if(!rows.length)return null;
  const open=path=>!path.some(n=>n.done),on=rows.find(r=>y>=r.b.top&&y<=r.b.bottom);
  if(on&&open(on.path)){const f=(y-on.b.top)/on.b.height;if(f>.27&&f<.73)return{pid:on.r.dataset.q,before:null,row:on.r}}
  let g=rows.findIndex(r=>y<(r.b.top+r.b.bottom)/2);if(g<0)g=rows.length;
  const above=rows[g-1],below=rows[g],deep=r=>r.path.length-1,lo=below?deep(below):0,want=Math.round((q.left+x-q.x0-box.left)/Q_STEP);
  // as deep as the one below at least, and at most just under the one above (only if its subtasks aren't folded away)
  const a=above&&above.path[above.path.length-1],hi=above?deep(above)+(open(above.path)&&!(a.children||[]).some(n=>n!==q.n&&a.open===false)?1:0):0;
  let d=Math.max(Math.min(want,hi),Math.min(lo,hi));while(d>lo&&!open(above.path.slice(0,d)))d--;
  const parent=d?above.path[d-1]:null;if(parent&&!open(above.path.slice(0,d)))return null;
  const list=(parent?parent.children:S.tasks).filter(n=>n!==q.n),next=above?list[list.indexOf(above.path[d])+1]:list[0],left=box.left+d*Q_STEP+6;
  const ly=above&&below?(above.b.bottom+below.b.top)/2:above?above.b.bottom+1:below.b.top-1;
  return{pid:parent?parent.id:null,before:next?next.id:null,line:{x:left,y:ly,w:box.right-left}}}
function qdDrop(cancel){const q=qdStop();if(!q)return;UI.treeDragging=false;UI.plSwallow=true;setTimeout(()=>{UI.plSwallow=false},60);   // the click that ends a drag isn't a tap
  document.body.classList.remove('q-drag');q.g.remove();q.line.remove();q.li.classList.remove('lifted');q.tree.querySelectorAll('.into').forEach(r=>r.classList.remove('into'));
  const f=findNode(q.n.id),to=cancel?null:q.to,moved=f&&to&&(!to.pid||findNode(to.pid))&&questMoveTo(f.node,to);
  if(UI.renderPending){UI.renderPending=false;if(!moved)render()}}

document.addEventListener('keydown',e=>{const dir={ArrowUp:-1,ArrowDown:1,ArrowLeft:'out',ArrowRight:'in'}[e.key],row=dir&&e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!QD&&e.target instanceof Element&&e.target.closest('.tree .trow[data-q]');
  const f=row&&findNode(row.dataset.q);if(!f)return;e.preventDefault();
  const l=f.list.filter(n=>document.querySelector(`.tree .trow[data-q="${CSS.escape(n.id)}"]`)),i=l.indexOf(f.node),pid=f.parent?f.parent.id:null;let to=null;
  if(dir===-1&&i>0)to={pid,before:l[i-1].id};else if(dir===1&&i<l.length-1)to=questPlace(l[i+1]);
  else if(dir==='out'&&f.parent)to=questPlace(f.parent);else if(dir==='in'&&i>0&&!l[i-1].done)to={pid:l[i-1].id,before:null};
  if(!to||!questMoveTo(f.node,to))return;const t=document.querySelector(`.tree .trow[data-q="${CSS.escape(f.node.id)}"] .tt`);if(t){t.focus({preventScroll:true});t.scrollIntoView({block:'nearest'})}});
