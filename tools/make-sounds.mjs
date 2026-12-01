// Renders XP Life's five timer alarms to WAV files for the phone apps' "timer done" notifications
// (a notification can't make sound on the fly; it needs a file). Same recipes as alarmRound() in index.html.
//   node tools/make-sounds.mjs
// Writes native/ios/App/App/sounds/alarm_<id>.wav and native/android/app/src/main/res/raw/alarm_<id>.wav.
// Klaxon and Alarm clock repeat for ~25 s (iOS plays at most 30 s of a notification sound); the others play once.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const RATE = 22050;

// one tone, added into buf: same envelope as tone() in index.html
function tone(buf, type, f, t, dur, peak, o = {}) {
  const a = o.attack || 0.008, start = Math.floor(t * RATE), n = Math.floor((dur + 0.05) * RATE);
  let phase = 0;
  for (let i = 0; i < n && start + i < buf.length; i++) {
    const x = i / RATE;
    const fr = o.to ? f + (o.to - f) * Math.min(1, x / dur) : f;
    phase += fr / RATE;
    const p = phase % 1;
    const w = type === 'sine' ? Math.sin(2 * Math.PI * p)
      : type === 'square' ? (p < 0.5 ? 1 : -1)
      : type === 'sawtooth' ? 2 * p - 1
      : 1 - 4 * Math.abs(p - 0.5); // triangle
    let g;
    if (x < a) g = peak * x / a;
    else if (o.hold) g = x < dur - 0.01 ? peak : x < dur ? peak * (dur - x) / 0.01 : 0;
    else g = x < dur ? peak * Math.pow(0.0001 / peak, (x - a) / (dur - a)) : 0;
    buf[start + i] += w * g;
  }
}

// one round; returns its length in seconds (same as alarmRound in index.html)
function round(id, buf, t) {
  if (id === 'klaxon') { for (let i = 0; i < 8; i++) tone(buf, 'sawtooth', i % 2 ? 640 : 960, t + i * 0.2, 0.19, 0.5, { hold: 1, to: i % 2 ? 600 : 1000 }); return 1.75; }
  if (id === 'alarm') { for (let g = 0; g < 2; g++) for (let i = 0; i < 4; i++) tone(buf, 'square', 1046, t + g * 0.75 + i * 0.12, 0.07, 0.35, { hold: 1 }); return 1.6; }
  if (id === 'arcade') {
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(buf, 'square', f, t + i * 0.08, 0.09, 0.22, { hold: 1 }));
    tone(buf, 'square', 1568, t + 0.42, 0.42, 0.22, { hold: 1 });
    [784, 1046, 1568].forEach((f, i) => tone(buf, 'square', f, t + 1.05 + i * 0.09, 0.1, 0.2, { hold: 1 }));
    return 1.5;
  }
  if (id === 'chime') { [880, 1109, 1319].forEach((f, i) => { tone(buf, 'sine', f, t + i * 0.22, 1.8, 0.34); tone(buf, 'sine', f * 2, t + i * 0.22, 0.9, 0.07); }); return 2.3; }
  if (id === 'bells') { [392, 494, 587].forEach((f, i) => tone(buf, 'triangle', f, t + i * 0.5, 2.6, 0.16, { attack: 0.09 })); return 3.4; }
  return 0;
}

function render(id) {
  const loops = id === 'klaxon' || id === 'alarm';
  const total = loops ? 25 : { arcade: 2.1, chime: 2.9, bells: 4.6 }[id];
  const buf = new Float32Array(Math.ceil(total * RATE));
  let t = 0.02;
  do { t += round(id, buf, t) + 0.45; } while (loops && t + 2 < total);
  // loud enough for a notification: normalise to 90% of full scale
  let max = 0; for (const v of buf) max = Math.max(max, Math.abs(v));
  const k = max ? 0.9 / max : 1;
  const pcm = Buffer.alloc(44 + buf.length * 2);
  pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + buf.length * 2, 4); pcm.write('WAVE', 8);
  pcm.write('fmt ', 12); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22);
  pcm.writeUInt32LE(RATE, 24); pcm.writeUInt32LE(RATE * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34);
  pcm.write('data', 36); pcm.writeUInt32LE(buf.length * 2, 40);
  buf.forEach((v, i) => pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * k * 32767))), 44 + i * 2));
  return pcm;
}

const out = [join(root, 'native/ios/App/App/sounds'), join(root, 'native/android/app/src/main/res/raw')];
out.forEach(d => mkdirSync(d, { recursive: true }));
for (const id of ['klaxon', 'alarm', 'arcade', 'chime', 'bells']) {
  const wav = render(id);
  out.forEach(d => writeFileSync(join(d, `alarm_${id}.wav`), wav));
  console.log(`alarm_${id}.wav  ${((wav.length - 44) / 2 / RATE).toFixed(1)} s  ${(wav.length / 1024).toFixed(0)} KB`);
}
