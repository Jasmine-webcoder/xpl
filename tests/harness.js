// Shared test harness: static server for the repo + mock cloud adapter backed by an in-node "database".
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=process.env.XROOT||require('path').resolve(__dirname,'..');
const MIME={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.md':'text/markdown'};
function serve(port=8765){return new Promise(r=>{const s=http.createServer((q,res)=>{let f=decodeURIComponent(q.url.split('?')[0]);if(f==='/')f='/index.html';
  const p=path.join(ROOT,f);fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);return res.end()}res.writeHead(200,{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'});res.end(d)})});s.listen(port,()=>r(s))})}
const MOCK=`const call=(op,...a)=>window.__db(op,...a);
let user=null;try{user=JSON.parse(localStorage.getItem('__mockuser'))}catch(e){}
const authCbs=[];let watchers=[];
window.Cloud={onAuth(cb){authCbs.push(cb);setTimeout(()=>cb(user),20)},
 async signIn(e,p){const r=await call('signIn',e,p);if(!r){const x=new Error('bad');x.code='auth/invalid-credential';throw x}user=r;localStorage.setItem('__mockuser',JSON.stringify(r));authCbs.forEach(c=>c(user))},
 async signOut(){user=null;localStorage.removeItem('__mockuser');authCbs.forEach(c=>c(null))},
 async reset(){},pull:uid=>call('pull',uid),pushIf:async(uid,p,v)=>{const r=await call('pushIf',uid,p,v);if(r&&r.conflict){const e=new Error('conflict');e.code='conflict';throw e}return r},
 watch(uid,cb){watchers.push(cb);return()=>{watchers=watchers.filter(w=>w!==cb)}},
 pushToken:(v,reg)=>call('pushToken',v),saveSchedule:(uid,d)=>call('saveSchedule',uid,d),addToken:(uid,t,i)=>call('addToken',uid,t,i),removeToken:(uid,t)=>call('removeToken',uid,t),readSchedule:uid=>call('readSchedule',uid)};
window.__fireWatch=(c,v)=>watchers.forEach(w=>w(c,v));
window.dispatchEvent(new Event('cloud-ready'));`;
// the account's version id, as cloud.js works it out
const versionOf=c=>c?(c.rev||('u'+c.u+'.'+(c.device||''))):null;
function makeDB(){return{users:{},offline:new Set(),pages:new Set(),pushes:0}}
async function device(browser,db,{w=390,h=844,signedIn=false,errs=[],touch=false,scale=1,welcome=false,surprise=false,clockMin=0}={}){
  const ctx=await browser.newContext({viewport:{width:w,height:h},serviceWorkers:'block',hasTouch:touch,deviceScaleFactor:scale});
  await ctx.route('**/cloud.js',r=>r.fulfill({contentType:'text/javascript',body:MOCK}));
  if(clockMin)await ctx.addInitScript(m=>{const n=Date.now,off=m*60000;Date.now=()=>n()+off},clockMin);   // this device's clock is off by clockMin minutes
  await ctx.exposeBinding('__db',async(src,op,...a)=>{
    if(op==='signIn'){const[e,p]=a;return e==='me@test.com'&&p==='pw123456'?{uid:'u1',email:e}:null}
    if(db.offline.has(src.page)){throw new Error('offline')}
    if(op==='pushToken'){db.tokN=(db.tokN||0)+1;return 'tok-'+db.tokN}
    if(op==='readSchedule'){if(db.readFail)throw new Error('permission-denied');const ps=db.push&&db.push[a[0]];return ps?JSON.parse(JSON.stringify(ps)):null}
    if(op==='saveSchedule'||op==='addToken'||op==='removeToken'){if(db.writeFail)throw new Error(db.writeFail);const ps=(db.push||(db.push={}))[a[0]]||(db.push[a[0]]={tokens:{}});
      if(op==='saveSchedule'){const {tokens,...rest}=a[1];Object.assign(ps,rest);if(tokens)Object.assign(ps.tokens,tokens)}else if(op==='addToken')ps.tokens[a[1]]=a[2];else delete ps.tokens[a[1]];return true}
    const u=db.users[a[0]];
    if(op==='pull')return u&&u.core?{core:u.core,months:{...u.months},ver:versionOf(u.core)}:null;
    if(op==='pushIf'){const x=db.users[a[0]]||(db.users[a[0]]={core:null,months:{}});
      if(versionOf(x.core)!==a[2]){db.conflicts=(db.conflicts||0)+1;return{conflict:true}}
      const ver='r'+(++db.revN||(db.revN=1))+Math.random().toString(36).slice(2,6);Object.assign(x.months,a[1].months);x.core={...a[1].core,rev:ver};db.pushes++;
      for(const pg of db.pages)if(pg!==src.page&&!db.offline.has(pg))pg.evaluate(([c,v])=>window.__fireWatch&&window.__fireWatch(c,v),[x.core,ver]).catch(()=>{});return ver}});
  if(signedIn)await ctx.addInitScript(()=>{if(!localStorage.getItem('__init')){localStorage.setItem('__init','1');localStorage.setItem('__mockuser',JSON.stringify({uid:'u1',email:'me@test.com'}));localStorage.setItem('questly.sync',JSON.stringify({uid:'u1',email:'me@test.com',lastUid:'u1',syncedAt:0}))}});
  // Older tests start brand-new accounts; close the first sign-in popups (theme, habits, tour) for them.
  if(!welcome)await ctx.addInitScript(()=>{new MutationObserver(()=>{for(const q of ['.th-welcome','.hw-row']){const g=document.querySelector(q);if(g){const bd=g.closest('.backdrop');if(bd)bd.remove()}}document.querySelectorAll('.tour,.tour-ring').forEach(e=>e.remove())}).observe(document,{childList:true,subtree:true})});
  // ...and the 15-minute pet surprise, which older tests trip over by seeding logged time.
  if(!surprise)await ctx.addInitScript(()=>{new MutationObserver(()=>{const g=document.querySelector('.pet-surp');if(g){const bd=g.closest('.backdrop');if(bd)bd.remove()}}).observe(document,{childList:true,subtree:true})});
  const p=await ctx.newPage();db.pages.add(p);
  p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('dialog',d=>d.accept());
  return p}
module.exports={serve,makeDB,device,URL:'http://localhost:8765/'};
