/* XP Life sounds: every sound effect and timer alarm, made on the fly (no sound files, so they work offline).
   Loaded before the main script; everything here runs on demand (it uses S and NATIVE from there). */
let actx=null;
const vol=()=>{const v=S&&S.settings&&S.settings.volume;return v==null?.7:Math.max(0,Math.min(100,+v))/100};
function audio(){try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch(e){}   // Safari 17+: play in Silent mode too
  actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume().catch(()=>{});return actx}
/* Every sound is a score: build(ctx,out,t) schedules notes on `out` from time t and returns its length in seconds.
   playScore plays it live with Web Audio, or, in the Linux app (whose web view's live audio stalls after one sound), renders it
   to a small WAV and hands it to the app's own player. Returns a handle with stop(). */
let soundOK=null;   // false once a sound has failed to start (the ▶ test then says so)
const appPlayer=()=>!!(NATIVE&&NATIVE.sound&&window.OfflineAudioContext);
function playScore(build,gain=vol()){return appPlayer()?appScore(build,gain):liveScore(build,gain)}
function liveScore(build,gain){let ctx;try{ctx=audio()}catch(e){soundOK=false;return{stop(){}}}
  const out=ctx.createGain();out.gain.value=gain;out.connect(ctx.destination);const len=build(ctx,out,ctx.currentTime+.03);
  const end=setTimeout(()=>{try{out.disconnect()}catch(e){}},(len+.6)*1000);
  return{stop(){clearTimeout(end);try{const n=ctx.currentTime;out.gain.cancelScheduledValues(n);out.gain.setValueAtTime(out.gain.value,n);out.gain.linearRampToValueAtTime(0,n+.08);setTimeout(()=>out.disconnect(),200)}catch(e){}}}}
const WAV_RATE=22050,WAV_MAX=4.5;
// renders a score offline into 16-bit mono WAV bytes
async function scoreWav(build,gain){const ctx=new OfflineAudioContext(1,Math.ceil(WAV_RATE*WAV_MAX),WAV_RATE),out=ctx.createGain();out.gain.value=gain;out.connect(ctx.destination);
  const len=Math.min(WAV_MAX,build(ctx,out,.01)+.15),pcm=(await ctx.startRendering()).getChannelData(0),n=Math.ceil(len*WAV_RATE),w=new DataView(new ArrayBuffer(44+n*2));
  const str=(o,x)=>{for(let i=0;i<x.length;i++)w.setUint8(o+i,x.charCodeAt(i))};
  str(0,'RIFF');w.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');w.setUint32(16,16,true);w.setUint16(20,1,true);w.setUint16(22,1,true);
  w.setUint32(24,WAV_RATE,true);w.setUint32(28,WAV_RATE*2,true);w.setUint16(32,2,true);w.setUint16(34,16,true);str(36,'data');w.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const v=Math.max(-1,Math.min(1,pcm[i]||0));w.setInt16(44+i*2,v<0?v*32768:v*32767,true)}
  return new Uint8Array(w.buffer)}
function appScore(build,gain){let stopped=false;
  scoreWav(build,gain).then(b=>stopped?null:NATIVE.sound.play(b)).then(()=>{if(!stopped)soundOK=true})
    .catch(e=>{console.warn('app sound failed',e);soundOK=false;if(!stopped)liveScore(build,gain)});   // last resort: the web view's own audio
  return{stop(){stopped=true;Promise.resolve().then(()=>NATIVE.sound.stop()).catch(()=>{})}}}
function beep(notes=[880,660,880]){if(!S.settings.sound)return;playScore((c,o,t)=>{notes.forEach((f,i)=>tone(c,o,'sine',f,t+i*.14,.35,.18,{attack:.02}));return notes.length*.14+.4})}
/* ---------- timer alarms ----------
   Five sounds, from aggressive to soft, made on the fly (no sound files, so they work offline). Settings → Timer alarms
   picks one for "focus / countdown done" and one for "break over", plus the volume. The loud ones keep ringing until you
   tap anywhere (at most a minute); the gentle ones play once. */
const ALARMS=[['klaxon','🚨 Klaxon','Aggressive: rings until you tap'],['alarm','⏰ Alarm clock','Loud: rings until you tap'],
  ['arcade','👾 Level up','A bright 8-bit tune'],['chime','🔔 Chime','Gentle bells'],['bells','🎐 Soft bells','Soft and calm'],['none','🔕 None','Silent']];
let alarmStop=null;
function tone(ctx,out,type,f,t,dur,peak,o={}){const os=ctx.createOscillator(),g=ctx.createGain();os.type=type;os.frequency.setValueAtTime(f,t);
  if(o.to)os.frequency.linearRampToValueAtTime(o.to,t+dur);os.connect(g);g.connect(out);const a=o.attack||.008;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);
  if(o.hold)g.gain.setValueAtTime(peak,t+dur-.01),g.gain.linearRampToValueAtTime(0,t+dur);else g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  os.start(t);os.stop(t+dur+.05)}
// one round of a sound; returns its length in seconds
function alarmRound(id,ctx,out,t){
  if(id==='klaxon'){for(let i=0;i<8;i++)tone(ctx,out,'sawtooth',i%2?640:960,t+i*.2,.19,.5,{hold:1,to:i%2?600:1000});return 1.75}
  if(id==='alarm'){for(let g=0;g<2;g++)for(let i=0;i<4;i++)tone(ctx,out,'square',1046,t+g*.75+i*.12,.07,.35,{hold:1});return 1.6}
  if(id==='arcade'){[523,659,784,1046,1318].forEach((f,i)=>tone(ctx,out,'square',f,t+i*.08,.09,.22,{hold:1}));tone(ctx,out,'square',1568,t+.42,.42,.22,{hold:1});
    [784,1046,1568].forEach((f,i)=>tone(ctx,out,'square',f,t+1.05+i*.09,.1,.2,{hold:1}));return 1.5}
  if(id==='chime'){[880,1109,1319].forEach((f,i)=>{tone(ctx,out,'sine',f,t+i*.22,1.8,.34);tone(ctx,out,'sine',f*2,t+i*.22,.9,.07)});return 2.3}
  if(id==='bells'){[392,494,587].forEach((f,i)=>tone(ctx,out,'triangle',f,t+i*.5,2.6,.16,{attack:.09}));return 3.4}
  return 0}
function stopAlarm(){if(alarmStop){const s=alarmStop;alarmStop=null;s()}}
// play a timer alarm (preview: once, at the given volume 0..1)
function playAlarm(id,o={}){stopAlarm();if(!id||id==='none')return;
  const gain=o.volume!=null?o.volume:vol(),loops=!o.preview&&(id==='klaxon'||id==='alarm'),end=Date.now()+60000;let timer=0,cur=null;
  const round=()=>{let len=0;cur=playScore((c,out,t)=>len=alarmRound(id,c,out,t),gain);if(loops&&Date.now()<end)timer=setTimeout(round,(len+.5)*1000)};
  round();
  alarmStop=()=>{clearTimeout(timer);if(cur)cur.stop()};
  if(loops){const off=()=>{document.removeEventListener('pointerdown',off,true);document.removeEventListener('keydown',off,true);stopAlarm()};
    setTimeout(()=>{document.addEventListener('pointerdown',off,true);document.addEventListener('keydown',off,true)},300)}}
const alarmFor=kind=>kind==='break'?(S.settings.alarmBreak||'chime'):(S.settings.alarmWork||'arcade');
