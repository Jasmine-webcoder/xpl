/* XP Life cloud sync, on top of window.Cloud (cloud.js). Loaded before the main script: everything here runs on demand.

   Sync never compares clocks between devices (a PC's clock can be hours off):
   - Every upload gets a version id from cloud.js. This device remembers the one it last synced (SY.ver).
   - An upload only goes through if the account is still at SY.ver; otherwise the account is pulled and the two copies merged.
   - "Changed here since then" is S._u !== SY.cleanU, both stamps from this device's own clock.
   All triggers (a save, the live watcher, coming back to the app, going online, "Sync now") call requestSync, and one
   sync runs at a time. */
const SYNC_KEY='questly.sync',BACKUP_KEY='questly.backup',BASE_KEY='questly.syncbase';
let SY={uid:null,email:null,lastUid:null,device:null,ver:undefined,cleanU:undefined,at:0};
try{Object.assign(SY,JSON.parse(localStorage.getItem(SYNC_KEY))||{})}catch(e){}
if(!SY.device)SY.device=Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const saveSY=()=>{try{localStorage.setItem(SYNC_KEY,JSON.stringify(SY))}catch(e){}};saveSY();
let syncState=navigator.onLine?'pending':'offline',monthCache={},unwatch=null,cloudOK=false,lastPull=0,pushT=0;
const localDirty=()=>S._u!==SY.cleanU;
function setSync(st){syncState=st;if(SY.uid)document.querySelectorAll('[data-act=settings]').forEach(g=>g.dataset.sync=st);const l=$('#sync-line');if(l)l.textContent=syncLabel()}
function syncLabel(){if(syncState==='synced')return'✓ Synced'+(SY.at?' · '+new Date(SY.at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}):'');
  return{pending:'Syncing…',offline:'Offline. Changes will sync when you reconnect',error:'Sync problem. Will retry'}[syncState]||''}
const hasBackup=()=>{try{return!!localStorage.getItem(BACKUP_KEY)}catch(e){return false}};
function isPristine(){return!S.xp&&!S.tasks.length&&!(S.habits||[]).length&&!(S.trees||[]).length&&!(S.events||[]).length&&!Object.values(S.log||{}).some(d=>d.length)}
function backupLocal(){if(isPristine())return;try{localStorage.setItem(BACKUP_KEY,JSON.stringify({t:Date.now(),S}))}catch(e){}}

/* ---- the packed form {core, months}: what the cloud stores, and what this device keeps as "the last synced copy" ---- */
function packState(){const{log,radarFloat,_u,...core}=S,all={},changed={};
  for(const k in log||{}){if(!log[k].length)continue;const m=k.slice(0,7);(all[m]||(all[m]={}))[k]=log[k]}
  for(const m in all){const j=JSON.stringify(all[m]);if(monthCache[m]!==j)changed[m]=j}
  return{core:{u:S._u||Date.now(),device:SY.device,json:JSON.stringify(core),months:Object.keys(all)},months:changed}}
function unpack(P){const log={};for(const m of P.core.months||[]){const j=P.months[m];if(j)Object.assign(log,JSON.parse(j))}return{...defaultState(),...JSON.parse(P.core.json),log}}
const syncPart=st=>{const{radarFloat,_u,...rest}=st;return rest};   // what syncs: not the window position or the save stamp
function primeCache(R){monthCache={};for(const m of R.core.months||[])if(R.months[m])monthCache[m]=R.months[m]}
const baseSet=(core,months)=>{try{localStorage.setItem(BASE_KEY,JSON.stringify({core,months}))}catch(e){try{localStorage.removeItem(BASE_KEY)}catch(_){}}};
const baseGet=()=>{try{return JSON.parse(localStorage.getItem(BASE_KEY))}catch(e){return null}};
// swap in a new state (from the account, or merged) at account version ver, keeping this window's own position.
// clean: it matches the account as is (a merged copy doesn't: it still has to be uploaded). Marked before the day's
// penalties run, so a change they make counts as a change here.
function replaceState(st,u,ver,clean){const float=S.radarFloat;S={...st,radarFloat:float||defaultState().radarFloat,_u:u};migrate();
  Object.assign(SY,{ver,cleanU:clean?u:undefined});saveSY();persistLocal();UI.dice=null;applyPenalties();checkTrees();render()}

/* ---- 3-way merge against the last synced copy (base) ----
   Lists of items with an id are matched by id: additions on either side stay, an item deleted on one side and untouched on the
   other goes, an item edited on both is merged field by field. The counters below add up when both sides changed them;
   any other value changed on both sides keeps this device's edit. */
const MERGE_COUNTERS=new Set(['xp','gold','pet.xp','skills.minutes']);   // paths: object keys joined by '.', list items skipped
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

/* ---- the sync loop ---- */
let syncRun=null,syncWant=null;   // the sync that's running, and what the next pass should do
// o.pull: check the account first; o.manual: "Sync now" (say what happened); o.announce: say when another device's changes arrive
function requestSync(o={}){if(!SY.uid||!cloudOK||!window.Cloud)return Promise.resolve();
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
        else if(got==='merged'&&(manual||announce))toast(announce?'☁️ Updated from your other device':'☁️ Merged with your other device')}
      if(localDirty()){const p=packState();
        try{const ver=await window.Cloud.pushIf(SY.uid,p,SY.ver);Object.assign(monthCache,p.months);
          Object.assign(SY,{ver,cleanU:p.core.u});baseSet(p.core,{...monthCache})}
        catch(e){if(e&&e.code==='conflict'){pull=true;continue}throw e}}   // the account moved on: pull, merge, upload again
      SY.at=Date.now();saveSY();setSync(localDirty()?'pending':'synced');
      if(welcome&&!document.querySelector('.backdrop'))themeWelcome();
      return}
    throw new Error('the account kept changing during upload');
  }catch(e){console.warn('sync failed',e);setSync(navigator.onLine?'error':'offline');if(manual)toast('Could not reach the cloud. Will retry',true);
    setTimeout(()=>{if(localDirty())requestSync()},15000)}}
// brings the account's copy in. Returns 'new' (no data yet), 'same' (nothing new), 'took' (replaced ours) or 'merged'.
function absorb(R){
  if(!R){Object.assign(SY,{ver:null,cleanU:undefined});if(!S._u)S._u=Date.now();return'new'}   // nothing in the account: upload this copy
  const known=SY.ver!==undefined&&SY.cleanU!==undefined;
  if(known&&R.ver===SY.ver){primeCache(R);return'same'}
  backupLocal();
  if((known&&!localDirty())||isPristine()){primeCache(R);UI.treeId=null;replaceState(unpack(R),R.core.u,R.ver,true);baseSet(R.core,R.months);return'took'}
  // both changed (or this device never synced with version ids): merge, nothing is dropped
  const B=known&&baseGet();
  primeCache(R);replaceState(merge3(B?syncPart(unpack(B)):undefined,syncPart(S),syncPart(unpack(R))),Date.now(),R.ver,false);return'merged'}

/* ---- triggers ---- */
function schedulePush(){if(!SY.uid)return;setSync(navigator.onLine?'pending':'offline');clearTimeout(pushT);pushT=setTimeout(()=>{pushT=0;requestSync()},1200)}
// upload now if a save is waiting (leaving the app, updating, signing out); resolves when done
function flushPush(){clearTimeout(pushT);pushT=0;return SY.uid&&localDirty()?requestSync():(syncRun||Promise.resolve())}
function startWatch(){if(unwatch)unwatch();unwatch=window.Cloud.watch(SY.uid,(core,ver)=>{
  if(core.device!==SY.device&&ver!==SY.ver)requestSync({pull:true,announce:true})})}   // skip our own uploads and versions we have
// coming back to the app (phones pause the live connection in the background): check the account again
function resumeSync(){if(!document.hidden&&Date.now()-lastPull>15000)requestSync({pull:true})}
document.addEventListener('visibilitychange',resumeSync);window.addEventListener('focus',resumeSync);
window.addEventListener('online',()=>requestSync({pull:true}));
function onCloudReady(){cloudOK=true;window.Cloud.onAuth(user=>{
  if(user){const fresh=!SY.uid;if(SY.lastUid&&SY.lastUid!==user.uid){SY.ver=undefined;SY.cleanU=undefined;try{localStorage.removeItem(BASE_KEY)}catch(e){}}
    Object.assign(SY,{uid:user.uid,email:user.email,lastUid:user.uid});saveSY();
    if(fresh)render();requestSync({pull:true});startWatch()}
  else{if(unwatch){unwatch();unwatch=null}if(SY.uid){SY.uid=null;saveSY();render()}else renderGate()}})}
