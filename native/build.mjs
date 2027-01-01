// Builds native/www: the website's files, made ready to run inside the apps.
//   node build.mjs        (run from native/, or via `npm run build`)
// - Copies the app files from the repo root (the website keeps using those directly).
// - cloud.js: the Firebase SDK is bundled in from npm instead of loaded from gstatic.com, so the apps start offline.
// - native.js: the app bridge (src/native.js), loaded right after version.js.
// - pop.html: the desktop pop-out timer window.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..'), out = join(here, 'www');
const FILES = ['styles.css', 'version.js', 'clock.js', 'sync.js', 'sound.js', 'import.js', 'pets-art.js', 'pets.js', 'room.js', 'planner.js', 'spell.js', 'questdrag.js', 'words.txt', 'words-licence.txt', 'emoji.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of FILES) cpSync(join(root, f), join(out, f));
cpSync(join(root, 'fonts'), join(out, 'fonts'), { recursive: true });
cpSync(join(root, 'vendor'), join(out, 'vendor'), { recursive: true });   // pdf.js for the goal import (loaded only when a PDF is picked)
cpSync(join(here, 'src', 'pop.html'), join(out, 'pop.html'));

// index.html: no web manifest or gstatic preconnect (no service worker in the apps); load the bridge after version.js
let html = readFileSync(join(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');   // Windows checkouts use CRLF
const swap = (from, to) => { if (!html.includes(from)) throw new Error('build.mjs: index.html no longer contains ' + JSON.stringify(from)); html = html.replace(from, to); };
swap('<link rel="manifest" href="manifest.json">\n', '');
swap('<link rel="preconnect" href="https://www.gstatic.com" crossorigin>\n', '');
swap('<script src="version.js"></script>\n', '<script src="version.js"></script>\n<script src="native.js"></script>\n');
writeFileSync(join(out, 'index.html'), html);

// Firebase from npm (same version as the website's gstatic copy). Messaging (web push) is website-only: left as is, never loaded in the apps.
const gstatic = {
  name: 'firebase-from-npm',
  setup(b) {
    b.onResolve({ filter: /^https:\/\/www\.gstatic\.com\/firebasejs\// }, a => {
      const m = a.path.match(/firebase-([a-z-]+)\.js$/);
      if (!m || m[1] === 'messaging') return { path: a.path, external: true };
      return b.resolve('firebase/' + m[1], { resolveDir: here, kind: a.kind });
    });
  }
};
if (!existsSync(join(here, 'node_modules', 'firebase'))) throw new Error('build.mjs: run npm install in native/ first');
await build({ entryPoints: [join(root, 'cloud.js')], outfile: join(out, 'cloud.js'), bundle: true, format: 'esm', minify: true, target: 'es2020', plugins: [gstatic], logLevel: 'warning', legalComments: 'none' });
await build({ entryPoints: [join(here, 'src', 'native.js')], outfile: join(out, 'native.js'), bundle: true, format: 'iife', minify: true, target: 'es2020', logLevel: 'warning', legalComments: 'none' });

const v = (readFileSync(join(root, 'version.js'), 'utf8').match(/APP_VERSION\s*=\s*['"]([^'"]+)/) || [])[1];
console.log(`native/www ready (${v})`);
