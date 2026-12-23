// The time zone guard. Everything in XP Life reads local time through Date, so a device that suddenly reports the
// wrong time zone would move the clock, the days, the streaks and the reminders. This file remembers the device's usual
// zone (localStorage 'xplife.tz', per device, not synced). When the device reports another one, the app stays on the
// usual zone and a bar asks which time is right; Settings can also pick a zone by hand.
//   zone, sig  the accepted zone, and what the device reported when it was accepted
//   keep       the report you said no to: the app stays on `zone` while the device keeps reporting it
//   pick       a zone picked in Settings
// While a zone is kept or picked, `Date` is replaced by ZDate, which reads and builds local times in that zone.
// Otherwise the browser's own Date is left alone. Loaded before every script that uses Date.
(()=>{
const KEY='xplife.tz',Raw=Date,fmts={};
const load=()=>{try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.zone){offset(s.zone,0);if(s.pick)offset(s.pick,0);return s}}catch(e){}return{}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}};
let st={},on=null,asking=null;

// Minutes ahead of UTC in a zone at a moment. Zones only change on a quarter hour, so one answer covers 15 minutes.
function offset(zone,ms){if(isNaN(ms))return NaN;
  const f=fmts[zone]||(fmts[zone]={seen:new Map(),dtf:new Intl.DateTimeFormat('en-US',{timeZone:zone,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'})});
  const q=Math.floor(ms/9e5);let o=f.seen.get(q);
  if(o==null){const p={};for(const x of f.dtf.formatToParts(q*9e5))p[x.type]=+x.value;
    o=(Raw.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-q*9e5)/6e4;if(f.seen.size>2e4)f.seen.clear();f.seen.set(q,o)}
  return o}
// The moment when a zone's clock shows `l` (a local time written as if it were UTC). Like Date itself: a time that
// comes twice when the clocks go back means the first one, and one that's skipped in spring lands after the jump.
function moment(zone,l){const a=offset(zone,l-864e5),b=offset(zone,l+864e5),x=l-a*6e4,y=l-b*6e4;
  return a===b||offset(zone,x)===a||offset(zone,y)!==b?x:y}

function zoned(zone){
  const parse=s=>{const t=Raw.parse(s);if(isNaN(t)||/(Z|GMT|UTC|[+-]\d\d:?\d\d)\s*$/i.test(s)||/^\d{4}(-\d\d){0,2}$/.test(s))return t;
    return moment(zone,t-new Raw(t).getTimezoneOffset()*6e4)};
  const from=a=>a.length>1?moment(zone,Raw.UTC(...a)):typeof a[0]==='string'?parse(a[0]):a[0];
  const local=d=>new Raw(d.getTime()+offset(zone,d.getTime())*6e4);
  class ZDate extends Raw{
    constructor(...a){if(a.length)super(from(a));else super()}
    static parse(s){return parse(String(s))}
    static[Symbol.hasInstance](x){return x instanceof Raw}
    getTimezoneOffset(){return-offset(zone,this.getTime())}
    toDateString(){return isNaN(this)?'Invalid Date':local(this).toUTCString().replace(/^(\w+), (\d+) (\w+) (\d+).*/,'$1 $3 $2 $4')}
    toTimeString(){if(isNaN(this))return'Invalid Date';const o=offset(zone,this.getTime()),n=Math.abs(o),p=x=>String(x).padStart(2,'0');
      return`${local(this).toISOString().slice(11,19)} GMT${o<0?'-':'+'}${p(Math.floor(n/60))}${p(n%60)}`}
    toString(){return isNaN(this)?'Invalid Date':this.toDateString()+' '+this.toTimeString()}}
  const P=ZDate.prototype;
  for(const k of['FullYear','Month','Date','Day','Hours','Minutes','Seconds'])P['get'+k]=function(){return local(this)['getUTC'+k]()};
  for(const k of['FullYear','Month','Date','Hours','Minutes','Seconds'])P['set'+k]=function(...a){const l=local(this);l['setUTC'+k](...a);return this.setTime(moment(zone,l.getTime()))};
  for(const k of['toLocaleString','toLocaleDateString','toLocaleTimeString'])P[k]=function(l,o){return Raw.prototype[k].call(this,l,{timeZone:zone,...o})};
  return ZDate}

// What the device says now: its zone's name, and how far ahead of UTC its clock runs. If those two disagree, the
// signature says so too.
function device(){const now=Raw.now(),off=-new Raw(now).getTimezoneOffset();let zone='';
  try{zone=new Intl.DateTimeFormat().resolvedOptions().timeZone||'';offset(zone,now)}catch(e){zone=''}
  if(!zone)return null;
  return{zone,off,sig:offset(zone,now)===off?zone:zone+'@'+off}}
const sameAllYear=(a,b)=>[0,182].every(n=>{const t=Raw.now()+n*864e5;return offset(a,t)===offset(b,t)});

// Works out which zone to use, and switches to it. Returns true when the time in use changed.
function check(){const d=device();if(!d)return false;
  st=load();let use=null,ask=null;
  const accept=()=>{st={zone:d.zone,sig:d.sig,...(st.pick?{pick:st.pick}:{})};save(st)};
  if(!st.zone)accept();
  if(st.pick)use=st.pick;
  else if(d.sig===st.sig){if(st.keep){delete st.keep;save(st)}}
  else if(d.off===offset(st.zone,Raw.now())){if(sameAllYear(d.zone,st.zone))accept()}   // the same time under another name
  else{use=st.zone;if(st.keep!==d.sig)ask=d}
  asking=ask;const changed=use!==on;
  if(changed){on=use;window.Date=use?zoned(use):Raw}
  bar();return changed}
function refresh(){if(check()&&Clock.onchange)Clock.onchange()}

const mins=(zone,off)=>{const now=Raw.now(),m=Math.floor(now/6e4)+(off!=null?off:offset(zone,now));return((m%1440)+1440)%1440};
const city=z=>/^(Etc\/)?(UTC|GMT|UCT|Zulu|Universal)$/.test(z)?'UTC':z.split('/').pop().replace(/_/g,' ');
function bar(){let el=document.querySelector('.tzbar');if(!asking||!document.body||typeof fmtT!=='function'){if(el)el.remove();return}
  const d=asking,there=fmtT(mins(d.zone,d.off)),here=fmtT(mins(st.zone));
  if(!el){el=document.createElement('div');el.className='tzbar';el.setAttribute('role','alertdialog');el.setAttribute('aria-labelledby','tz-q');
    el.innerHTML='<div><b id="tz-q"></b><span></span></div><button type="button" class="btn sm ghost" data-tz="yes"></button><button type="button" class="btn sm" data-tz="no"></button>';
    el.addEventListener('click',e=>{const b=e.target.closest('[data-tz]');if(b)answer(b.dataset.tz==='yes')});document.body.appendChild(el)}
  const put=(s,t)=>{const x=el.querySelector(s);if(x.textContent!==t)x.textContent=t};
  put('#tz-q',`Is it ${there}?`);put('span',d.zone===st.zone?'Your device’s clock changed.':`Your device switched to ${city(d.zone)} time.`);put('[data-tz=yes]','Yes');put('[data-tz=no]',`No, it’s ${here}`)}
function answer(yes){const d=device();if(!d)return;st=load();if(yes)st={zone:d.zone,sig:d.sig};else st.keep=d.sig;save(st);refresh()}

window.Clock={check,refresh,city,onchange:null,
  // the zone in use, what the device reports, and what "Automatic" means right now (for Settings)
  state(){const d=device(),z=d?d.zone:'UTC',off=d&&st.zone&&d.sig!==st.sig&&d.off!==offset(st.zone,Raw.now()),auto=off?st.zone:z;
    return{zone:on||z,pick:st.pick||'',auto,autoMin:off?mins(auto):mins(z,d?d.off:null),off,device:z,deviceMin:mins(z,d?d.off:null)}},
  zones(){let l=[];try{l=Intl.supportedValuesOf('timeZone')}catch(e){}return[...new Set(['UTC',st.zone,st.pick,...l].filter(Boolean))].sort()},   // the ones in use too, whatever this browser calls them
  pick(z){st=load();if(z)st.pick=z;else delete st.pick;save(st);refresh()},
  useDevice(){st=load();delete st.pick;save(st);answer(true)}};
check();
for(const t of['focus','pageshow'])addEventListener(t,refresh);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
setInterval(refresh,15000);
})();
