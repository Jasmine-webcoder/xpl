/* XP Life cloud sync, on top of window.Cloud (cloud.js). Loaded before the main script: everything here runs on demand.

   Sync never compares clocks between devices (a PC's clock can be hours off):
   - Every upload gets a version id from cloud.js. This device remembers the one it last synced (SY.ver).
   - An upload only goes through if the account is still at SY.ver; otherwise the account is pulled and the two copies merged.
   - "Changed here since then" is S._u !== SY.cleanU, both stamps from this device's own clock.
   - Those two are stored inside the progress itself (_sync), in one write: progress and the note of what it matches can't
     drift apart, whatever window closes last or whenever the app is stopped.
   - Replacing everything on purpose (Reset all, Restore, Import) raises S.gen. A higher gen wins outright, no merging, so
     a device that was away can't bring the old progress back.
   All triggers (a save, the live watcher, coming back to the app, going online, "Sync now") call requestSync, and one
   sync runs at a time. */
const SYNC_KEY='questly.sync',BASE_KEY='questly.syncbase';
// copies of progress that was swapped out: by an ordinary sync, and by a reset, restore or import (kept apart, so syncing never overwrites it)
const BACKUP_KEY='questly.backup',REPLACED_KEY='questly.backup2';
let SY={uid:null,email:null,lastUid:null,device:null,ver:undefined,cleanU:undefined,at:0};
try{Object.assign(SY,JSON.parse(localStorage.getItem(SYNC_KEY))||{})}catch(e){}
if(!SY.device)SY.device=Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const saveSY=()=>{try{localStorage.setItem(SYNC_KEY,JSON.stringify(SY))}catch(e){}};saveSY();
// the note inside the stored progress (null: nothing stored). Progress from before v84 has none: it goes by SY's own, unless
// it's older than the copy SY says was synced. Then it's a leftover, and the account's copy replaces it.
function takeNote(st){const n=st&&st._sync;if(st)delete st._sync;
  if(!st)Object.assign(SY,{ver:undefined,cleanU:undefined,stale:false,gen:0});
  else if(n)Object.assign(SY,{ver:n.ver,cleanU:n.cleanU,stale:!!n.stale,gen:n.gen||0});
  else SY.stale=SY.cleanU!==undefined&&!(st._u>=SY.cleanU)}
function persistNow(){clearTimeout(saveT);saveT=0;const j=JSON.stringify({...S,_sync:{ver:SY.ver,cleanU:SY.cleanU,stale:SY.stale,gen:SY.gen}});
  for(const spare of [BASE_KEY,BACKUP_KEY,null])try{localStorage.setItem(KEY,j);otherWrote=false;return}catch(e){if(spare)try{localStorage.removeItem(spare)}catch(_){}}}   // full: the progress matters more than the spare copies
let otherWrote=false;   // another window of this browser saved since we last did
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue)otherWrote=true});
let syncState=navigator.onLine?'pending':'offline',monthCache={},unwatch=null,cloudOK=false,lastPull=0,pushT=0;
const localDirty=()=>S._u!==SY.cleanU;
function setSync(st){syncState=st;if(SY.uid)document.querySelectorAll('[data-act=settings][data-sync]').forEach(g=>{g.dataset.sync=st;g.setAttribute('aria-label',gearName())});const l=$('#sync-line');if(l)l.textContent=syncLabel()}
// the Settings button says when syncing isn't fine, so its dot isn't the only sign
function gearName(){return'Settings'+(SY.uid?{pending:', syncing',offline:', offline',error:', sync problem'}[syncState]||'':'')}
function syncLabel(){if(syncState==='synced')return'✓ Synced'+(SY.at?' · '+new Date(SY.at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'');
  return{pending:'Syncing…',offline:'Offline. Changes will sync when you reconnect',error:'Sync problem. Will retry'}[syncState]||''}
const readCopy=key=>{try{const b=JSON.parse(localStorage.getItem(key));return b&&b.S&&Array.isArray(b.S.skills)?b:null}catch(e){return null}};
function isPristine(){return!S.xp&&!S.tasks.length&&!(S.habits||[]).length&&!(S.trees||[]).length&&!(S.events||[]).length&&!Object.values(S.log||{}).some(d=>d.length)}
function backupLocal(key=BACKUP_KEY){if(isPristine())return;try{localStorage.setItem(key,JSON.stringify({t:Date.now(),S}))}catch(e){}}
// everything swapped on purpose: st becomes the progress on every device. The old progress is kept as a copy here
function replaceAll(st){backupLocal(REPLACED_KEY);const u=S._u,n=Math.max(genOf(S),genOf(st));S={...defaultState(),...st,gen:{n,id:''},_u:u};delete S._sync;migrate();settleQuests();UI.treeId=null;claimAll()}
// this device's progress wins over the account's and every other device's
function claimAll(){S.gen={n:genOf(S)+1,id:uid()};SY.stale=false;save();persistNow()}
const genOf=st=>st.gen&&st.gen.n||0;

/* ---- the packed form {core, months}: what the cloud stores, and what this device keeps as "the last synced copy" ---- */
function packState(){const{log,radarFloat,_u,...core}=S,all={},changed={};
  for(const k in log||{}){if(!log[k].length)continue;const m=k.slice(0,7);(all[m]||(all[m]={}))[k]=log[k]}
  for(const m in all){const j=JSON.stringify(all[m]);if(monthCache[m]!==j)changed[m]=j}
  return{core:{u:S._u||Date.now(),device:SY.device,json:JSON.stringify(core),months:Object.keys(all)},months:changed}}
function unpack(P){const log={};for(const m of P.core.months||[]){const j=P.months[m];if(j)Object.assign(log,JSON.parse(j))}return{...defaultState(),...JSON.parse(P.core.json),log}}
const syncPart=st=>{const{radarFloat,_u,...rest}=st;return rest};   // what syncs: not the window position or the save stamp
function primeCache(R){monthCache={};for(const m of R.core.months||[])if(R.months[m])monthCache[m]=R.months[m]}
const baseSet=(core,months)=>{try{localStorage.setItem(BASE_KEY,JSON.stringify({core,months,ver:SY.ver}))}catch(e){try{localStorage.removeItem(BASE_KEY)}catch(_){}}};
const baseGet=()=>{try{const b=JSON.parse(localStorage.getItem(BASE_KEY));return b&&(b.ver===undefined||b.ver===SY.ver)?b:null}catch(e){return null}};   // only if it's the version we last synced
// swap in a new state (from the account, or merged) at account version ver, keeping this window's own position.
// clean: it matches the account as is (a merged copy doesn't: it still has to be uploaded). Marked before
// checkTrees runs, so a change it makes counts as a change here.
function replaceState(st,u,ver,clean){const float=S.radarFloat;S={...st,radarFloat:float||defaultState().radarFloat,_u:u};migrate();
  Object.assign(SY,{ver,cleanU:clean?u:undefined,stale:false,gen:genOf(S)});saveSY();persistNow();UI.dice=null;settleQuests();checkTrees();render()}

/* ---- 3-way merge against the last synced copy (base) ----
   Lists of items with an id are matched by id: additions on either side stay, an item deleted on one side and untouched on the
   other goes, an item edited on both is merged field by field. The counters below add up when both sides changed them;
   any other value changed on both sides keeps this device's edit. */
const MERGE_COUNTERS=new Set(['xp','gold','pets.xp','eggsGot','skills.minutes']);   // paths: object keys joined by '.', list items skipped
const isObj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v),sameV=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b);
const isIdList=a=>Array.isArray(a)&&a.every(x=>isObj(x)&&x.id!=null);
function merge3(b,l,r,path=''){
  if(sameV(l,r))return l;
  if(b!==undefined&&sameV(b,l))return r;
  if(b!==undefined&&sameV(b,r))return l;
  if(typeof l==='number'&&typeof r==='number'&&MERGE_COUNTERS.has(path))return typeof b==='number'?l+r-b:Math.max(l,r);
  if(isIdList(l)&&isIdList(r)){const bm=new Map((isIdList(b)?b:[]).map(x=>[x.id,x])),lm=new Map(l.map(x=>[x.id,x])),rm=new Map(r.map(x=>[x.id,x])),out=[],seen=new Set();
    const keep=(side,id)=>!(bm.has(id)&&sameV(bm.get(id),side.get(id)));   // on one side only: keep it unless the other side deleted it untouched
    for(const id of [...lm.keys(),...rm.keys()]){if(seen.has(id))continue;seen.add(id);
      if(lm.has(id)&&rm.has(id))out.push(merge3(bm.get(id),lm.get(id),rm.get(id),path));
      else{const side=lm.has(id)?lm:rm;if(keep(side,id))out.push(side.get(id))}}
    return out}
  if(isObj(l)&&isObj(r)){const bo=isObj(b)?b:{},o={};
    for(const key of new Set([...Object.keys(l),...Object.keys(r)])){const p=path?path+'.'+key:key;
      if(key in l&&key in r)o[key]=merge3(bo[key],l[key],r[key],p);
      else{const side=key in l?l:r;if(!(key in bo&&sameV(bo[key],side[key])))o[key]=side[key]}}
    return o}
  return l}

// The pet with you (S.pet) and the resting ones (S.pets) are merged as one list by id, with petOn saying which is with you, so a
// switch on one device and a feeding on the other never mix two pets into one or lose either.
const petsJoin=st=>{if(!st)return st;const{pet,pets,...o}=st;return{...o,pets:[...(pets||[]),...(pet?[pet]:[])],petOn:pet?pet.id:null}};
const petsSplit=st=>{const{petOn,pets,...o}=st;return{...o,pet:pets.find(p=>p.id===petOn)||null,pets:pets.filter(p=>p.id!==petOn&&!p.dead)}};

// Quests are merged as one flat list, each with the id of the quest it's under (up), so a quest moved on one device and changed
// on the other stays one quest. If the one above it is gone, or two were put into each other, it goes to the top level.
const questsFlat=(list,up=null)=>(list||[]).flatMap(({children,...n})=>[{...n,up},...questsFlat(children,n.id)]);
function questsTree(flat,ids){const m=new Map(flat.map(({up,...n})=>[n.id,{...n,children:[]}])),up=new Map(flat.map(n=>[n.id,n.up])),top=[];
  for(const id of ids){const seen=new Set([id]);let p=up.get(id);while(p&&m.has(p)&&!seen.has(p)){seen.add(p);p=up.get(p)}
    if(p===id||!m.has(up.get(id)))up.set(id,null);(up.get(id)?m.get(up.get(id)).children:top).push(m.get(id))}
  return top}
// The order comes from the device that changed it (this one if both did). What only the other has goes after its neighbour there.
function mergeOrder(b,l,r){const both=new Set(l.filter(id=>r.includes(id)&&b.includes(id))),pick=a=>a.filter(id=>both.has(id)),mine=!b.length||!sameV(pick(l),pick(b)),out=[...(mine?l:r)],other=mine?r:l;
  other.forEach((id,i)=>{if(out.includes(id))return;let k=i-1;while(k>=0&&!out.includes(other[k]))k--;out.splice(k<0?0:out.indexOf(other[k])+1,0,id)});return out}
function mergeStates(b,l,r){const flat=st=>st&&{...petsJoin(st),tasks:questsFlat(st.tasks)},[B,L,R]=[b,l,r].map(flat),ids=x=>x?x.tasks.map(n=>n.id):[];
  const m=petsSplit(merge3(B,L,R)),left=new Set(ids(m));
  return{...m,tasks:questsTree(m.tasks,mergeOrder(ids(B),ids(L),ids(R)).filter(id=>left.has(id)))}}

/* ---- the sync loop ---- */
let syncRun=null,syncWant=null;   // the sync that's running, and what the next pass should do
// o.pull: check the account first; o.manual: "Sync now" (say what happened); o.announce: say when another device's changes arrive
function requestSync(o={}){if(!SY.uid||!cloudOK)return Promise.resolve();
  const w=syncWant||{};syncWant={pull:!!(o.pull||w.pull),manual:!!(o.manual||w.manual),announce:!!(o.announce||w.announce)};
  if(!syncRun)syncRun=(async()=>{try{while(syncWant){const want=syncWant;syncWant=null;await syncPass(want)}}finally{syncRun=null}})();
  return syncRun}
async function syncPass({pull,manual,announce}){setSync(navigator.onLine?'pending':'offline');let welcome=false;
  try{
    for(let tries=0;tries<5;tries++){
      if(pull||SY.ver===undefined){lastPull=Date.now();const R=await window.Cloud.pull(SY.uid);
        if(!R&&isPristine()&&!S.settings.themePicked)welcome=true;   // a brand-new account: pick a theme once it's uploaded
        const got=absorb(R);
        if(got==='new'&&manual)toast('☁️ Uploaded to your account');
        else if(got==='same'&&manual&&!localDirty())toast('✓ Up to date');
        else if(got==='took'&&(manual||announce))toast(announce?'☁️ Updated from your other device':'☁️ Loaded progress from your account');
        else if(got==='replaced')toastAction('Your progress was reset or restored on another device','Old copy',settingsSheet,20000);
        else if(got==='merged'&&(manual||announce))toast(announce?'☁️ Updated from your other device':'☁️ Merged with your other device')}
      if(localDirty()){const p=packState(),gen=genOf(S);
        try{const ver=await window.Cloud.pushIf(SY.uid,p,SY.ver);Object.assign(monthCache,p.months);
          Object.assign(SY,{ver,cleanU:p.core.u,gen});persistNow();baseSet(p.core,{...monthCache})}
        catch(e){if(e&&e.code==='conflict'){pull=true;continue}throw e}}   // the account moved on: pull, merge, upload again
      SY.at=Date.now();saveSY();setSync(localDirty()?'pending':'synced');
      if(welcome&&!document.querySelector('.backdrop'))themeWelcome();
      return}
    throw new Error('the account kept changing during upload');
  }catch(e){console.warn('sync failed',e);setSync(navigator.onLine?'error':'offline');if(manual)toast('Could not reach the cloud. Will retry',true);
    setTimeout(()=>{if(pull||localDirty())requestSync({pull})},15000)}}
// brings the account's copy in. Returns 'new' (no data yet), 'same' (nothing new), 'took' (replaced ours), 'merged',
// 'replaced' (a reset or restore elsewhere wins) or 'kept' (the one here wins).
function absorb(R){
  if(!R){Object.assign(SY,{ver:null,cleanU:undefined,stale:false,gen:0});if(!S._u)S._u=Date.now();persistNow();return'new'}   // nothing in the account: upload this copy
  const known=SY.ver!==undefined&&SY.cleanU!==undefined&&!SY.stale;
  if(known&&R.ver===SY.ver){primeCache(R);return'same'}
  const theirs=unpack(R),n=genOf(theirs)-genOf(S);
  // the account's was put in on purpose: a higher gen; of two resets apart from each other the one uploaded first; or a lower
  // gen than the one we already uploaded: v83 or older reset or restored it
  const won=n>0||(!n&&genOf(S)>0&&theirs.gen.id!==S.gen.id)||(n<0&&SY.gen===genOf(S));
  const take=()=>{primeCache(R);UI.treeId=null;replaceState(theirs,R.core.u,R.ver,true);baseSet(R.core,R.months)};
  if(n<0&&!won){primeCache(R);Object.assign(SY,{ver:R.ver,cleanU:undefined});persistNow();return'kept'}
  if((won||SY.stale)&&!isPristine()){backupLocal(REPLACED_KEY);take();return won?'replaced':'took'}
  if(isPristine()||(known&&!localDirty())){backupLocal();take();return'took'}
  backupLocal();
  // both changed (or this device never synced with version ids): merge, nothing is dropped
  const B=known&&baseGet();
  primeCache(R);replaceState(mergeStates(B?syncPart(unpack(B)):undefined,syncPart(S),syncPart(theirs)),Date.now(),R.ver,false);return'merged'}

/* ---- triggers ---- */
function schedulePush(){if(!SY.uid)return;setSync(navigator.onLine?'pending':'offline');clearTimeout(pushT);pushT=setTimeout(()=>{pushT=0;requestSync()},1200)}
// upload now if a save is waiting (leaving the app, updating, signing out); resolves when done
function flushPush(){clearTimeout(pushT);pushT=0;return SY.uid&&localDirty()?requestSync():(syncRun||Promise.resolve())}
function startWatch(){if(unwatch)unwatch();unwatch=window.Cloud.watch(SY.uid,async(core,ver)=>{
  await syncRun;   // it may be the upload we're in the middle of
  if(ver!==SY.ver)requestSync({pull:true,announce:core.device!==SY.device})})}   // skip versions we have
// coming back to the app (phones pause the live connection in the background): check the account again
function resumeSync(){if(!document.hidden&&Date.now()-lastPull>15000)requestSync({pull:true})}
document.addEventListener('visibilitychange',resumeSync);window.addEventListener('focus',resumeSync);
window.addEventListener('online',()=>requestSync({pull:true}));
function onCloudReady(){cloudOK=true;window.Cloud.onAuth(user=>{
  if(user){const fresh=!SY.uid;if(SY.lastUid&&SY.lastUid!==user.uid){SY.ver=undefined;SY.cleanU=undefined;SY.stale=false;try{localStorage.removeItem(BASE_KEY)}catch(e){}}
    Object.assign(SY,{uid:user.uid,email:user.email,lastUid:user.uid});saveSY();
    if(fresh)render();requestSync({pull:true});startWatch()}
  else{if(unwatch){unwatch();unwatch=null}if(SY.uid){SY.uid=null;saveSY();render()}else renderGate()}})}
