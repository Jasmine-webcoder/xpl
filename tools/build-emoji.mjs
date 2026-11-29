// Builds emoji.json, the data behind Questly's icon picker.
// Source: emojibase-data (MIT licence, https://emojibase.dev) — labels and search tags in English.
//
// To regenerate (only needed if you want different emoji or newer data):
//   npm install --no-save emojibase-data@16.0.3
//   node tools/build-emoji.mjs
// You can also point it at a downloaded copy: EMOJIBASE_DATA=/path/to/en/data.json node tools/build-emoji.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = process.env.EMOJIBASE_DATA || new URL('../node_modules/emojibase-data/en/data.json', import.meta.url);
const OUT = new URL('../emoji.json', import.meta.url);
const MAX_VERSION = 13.1; // newest emoji that iPhones/iPads on iOS 14.5+ and Android 12+ can all show

// Picker tabs, in order. [emojibase group number, id, name, tab icon]
const GROUPS = [
  [0, 'smileys', 'Smileys & emotion', '😀'], [1, 'people', 'People & body', '🧑'], [3, 'nature', 'Animals & nature', '🐻'],
  [4, 'food', 'Food & drink', '🍔'], [5, 'travel', 'Travel & places', '✈️'], [6, 'activities', 'Activities', '⚽'],
  [7, 'objects', 'Objects', '💡'], [8, 'symbols', 'Symbols', '💜'], [9, 'flags', 'Flags', '🏁'],
];

// First tab: hand-picked icons that suit habits, skills and goals.
const POPULAR = `📚 📖 ✍️ 📝 🧠 🎓 💻 ⌨️ 🔬 🧪 🧮 🗣️ 🌍 💼 📈 📊 🗂️ 📅 ⏰ ⏳
🎨 🖌️ ✏️ 📷 🎬 🎤 🎧 🎸 🎹 🎻 🥁 🎷 🎺 🧶 🧵 🪡 🎮 ♟️ 🧩
🏃 🚶 🚴 🏊 🧘 🏋️ 🤸 🧗 ⛹️ 🥊 ⚽ 🏀 🎾 🏓 🛹 ⛷️ 🏔️ 💪 ❤️ 🫀 🦷 💊 🩺
🥗 🍎 🥦 🥑 🍳 🥛 💧 🍵 ☕ 🚭 🚫
😴 🛏️ 🛁 🧴 💆 💅 🌙 ☀️ 😌 🙏 🕯️ 🌸
🧹 🧺 🧽 🍽️ 🪴 🌱 🐶 🐱 🏡 🛒 🔧 🛠️ 🚗
💰 💵 🏦 🪙 💳 🤝 💬 📞 ✉️ 🫂 🎁 🎉
🎯 🏆 🥇 ⭐ ✨ 🔥 🚀 💎 👑 🌈 ⚡ 🧭 🗺️ 🏁`.split(/\s+/);

// Extra search words people use for habits that the official tags miss.
const EXTRA = {
  '🏋️': 'gym workout fitness exercise strength', '💪': 'gym strength workout fitness', '🧘': 'meditation meditate yoga mindfulness calm',
  '💧': 'water drink hydrate hydration', '😴': 'sleep rest nap bedtime', '🛏️': 'sleep bedtime rest', '📚': 'study read reading books learn',
  '📖': 'read reading study', '💻': 'code coding programming computer work', '⌨️': 'typing code coding', '🧹': 'clean cleaning chores tidy',
  '🧺': 'laundry chores', '💰': 'money save saving savings budget finance', '💵': 'money cash budget', '🏦': 'bank savings finance',
  '🎸': 'guitar music practice', '🎹': 'piano keyboard music practice', '🗣️': 'language languages speak speaking talk',
  '✍️': 'write writing journal', '📝': 'notes journal todo write', '🥗': 'diet healthy eat eating salad', '🍎': 'healthy fruit diet',
  '🚭': 'quit smoking', '🧠': 'learn think focus brain mind', '🙏': 'pray prayer gratitude thanks', '🌱': 'grow growth plant garden',
  '🪴': 'plants garden', '🏃': 'run running jog jogging cardio', '🚶': 'walk walking steps', '🚴': 'cycle cycling bike', '🏊': 'swim swimming',
  '🎯': 'goal focus target', '📅': 'plan planning schedule', '⏰': 'wake up early alarm', '🦷': 'teeth floss brush dental', '💊': 'vitamins medicine pills',
  '🍳': 'cook cooking breakfast', '📷': 'photo photography', '🎨': 'art draw drawing paint painting', '✏️': 'draw drawing sketch',
  '🤝': 'networking friends meet', '📞': 'call family friends', '🧴': 'skincare self care', '💆': 'self care relax', '🛁': 'bath self care relax',
};

const data = JSON.parse(readFileSync(SRC, 'utf8'));
const strip = s => s.replace(/️/g, '');
// Single characters: add the "show as emoji" marker only where the character needs it.
const canon = e => { const b = strip(e); return [...b].length === 1 ? (/\p{Emoji_Presentation}/u.test(b) ? b : b + '️') : e; };
// "label|extra search words" — the label is shown as the icon's name, everything is searchable.
const words = e => {
  const label = e.label.toLowerCase(), inLabel = new Set(label.split(/\s+/));
  const rest = [...new Set([...(e.tags || []), EXTRA[canon(e.emoji)] || ''].join(' ').toLowerCase().split(/\s+/).filter(w => w && !inLabel.has(w)))];
  return rest.length ? label + '|' + rest.join(' ') : label;
};
const usable = data.filter(e => e.group !== undefined && e.group !== 2 && e.version <= MAX_VERSION);
const byBase = new Map(usable.map(e => [strip(e.emoji), e]));

const groups = [{
  id: 'popular', name: 'Popular for habits', icon: '⭐',
  items: POPULAR.map(p => { const e = byBase.get(strip(p)); if (!e) throw new Error('Popular emoji not in data: ' + p); return [canon(e.emoji), words(e)]; }),
}];
for (const [g, id, name, icon] of GROUPS) {
  groups.push({ id, name, icon, items: usable.filter(e => e.group === g).sort((a, b) => a.order - b.order).map(e => [canon(e.emoji), words(e)]) });
}
writeFileSync(OUT, JSON.stringify({ source: 'emojibase-data@16.0.3 (MIT licence)', maxVersion: MAX_VERSION, groups }));
console.log('emoji.json:', groups.map(g => `${g.id} ${g.items.length}`).join(', '));
