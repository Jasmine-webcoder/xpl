// Makes words.txt, the US English word list behind the spell check (spell.js).
//   cd tools && npm install --no-save --ignore-scripts nspell@2 dictionary-en@4 wordlist-english@1 && node words.mjs
// Lines go from the most common words to the rarest, so a better-known word is suggested first. Both packages come from
// SCOWL by Kevin Atkinson; words-licence.txt (kept next to words.txt, as it asks) is dictionary-en's own notice.
import nspell from 'nspell';
import { createRequire } from 'node:module';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), need = createRequire(import.meta.url);
const dict = dirname(need.resolve('dictionary-en')), levels = need('wordlist-english');

// Real words, but far more often a slip ("can't", "won't").
const DROP = new Set(['cant', 'wont']);
// Words people type today that the dictionary doesn't know.
const EXTRA = `app apps ok todo todos meds vlog vlogs vlogging declutter decluttering decluttered journaling journaled journals
  burpee burpees pullup pullups pushup pushups situp situps kettlebell kettlebells barbell barbells deadlift deadlifts plank planks
  hiit cardio reps mins min hrs hr secs sec mon tue tues wed thu thur thurs fri sat jan feb mar apr jun jul aug sep sept oct nov dec
  wifi bluetooth pomodoro flashcard flashcards anki duolingo discord spotify netflix youtube instagram tiktok whatsapp reddit github
  twitch notion gmail chatgpt iphone ipad macbook playstation xbox nintendo android google kanji hiragana katakana anime manga
  skincare sunscreen moisturize moisturizer matcha tofu kimchi ramen hoodie crypto blockchain startup startups freelancing screenshot
  screenshots gamer gamers gaming gamification gamify roadmap roadmaps workflow workflows onboarding login logins signup username
  usernames dropdown timestamp frontend backend fullstack javascript typescript css html sql chromebook ebook ebooks audiobook
  audiobooks livestream selfcare bedtime screentime mindfulness multivitamin multivitamins probiotic probiotics electrolyte
  electrolytes meetup meetups coworker coworkers coworking cosplay speedrun speedruns ukulele synth mixtape playlist playlists
  barista airbnb uber costco ikea walmart spreadsheet spreadsheets dataset datasets brainstorm stats exp xp
  prepping prepped reorganize reorganizing rewatch reread rereading redo retake remake resell reinstall unsubscribe unfollow
  workout workouts warmup warmups cooldown standup standups checkup checkups takeout`.split(/\s+/);

const fold = w => w.normalize('NFD').replace(/\p{M}/gu, '');   // café → cafe: spell.js looks words up without accents
const known = nspell(readFileSync(join(dict, 'index.aff')), readFileSync(join(dict, 'index.dic'))).data;
const words = new Set([...Object.keys(known), ...EXTRA].map(fold).filter(w => /^[A-Za-z][A-Za-z']*$/.test(w) && !/'s$/.test(w) && !DROP.has(w)));
const lines = [], used = new Set();
for (const from of [[10], [20], [35], [40, 50], null]) {
  const all = from ? from.flatMap(n => [...levels['english/' + n] || [], ...levels['english/american/' + n] || []]).map(fold) : words;
  if (from && from[0] === 20) all.push(...[...words].filter(w => w.includes("'")));   // don't, I'm: the lists don't say how common they are
  lines.push([...new Set(all)].filter(w => words.has(w) && !used.has(w) && used.add(w)).sort().join(' '));
}
writeFileSync(join(root, 'words.txt'), lines.join('\n') + '\n');
copyFileSync(join(dict, 'license'), join(root, 'words-licence.txt'));
console.log(`${used.size} words, per line: ${lines.map(l => l.split(' ').length).join(', ')}`);
