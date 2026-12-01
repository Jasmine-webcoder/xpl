// Makes the app icon and splash source images in native/assets/ (and the desktop icon) from ../icon.svg.
// Needs Playwright (npx playwright install chromium). Then: npx @capacitor/assets generate, npx tauri icon assets/app-icon.png
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = dirname(fileURLToPath(import.meta.url)), A = join(here, 'assets');
const svg = readFileSync(join(here, '..', 'icon.svg'), 'utf8');
const square = svg.replace('rx="112" ', '');                                      // iOS rounds the corners itself
const inner = svg.replace(/<rect width="512" height="512" rx="112" fill="url\(#bg\)"\/>/, '');   // the potion only
const bg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a1258"/><stop offset="1" stop-color="#6a2fc0"/></linearGradient></defs><rect width="512" height="512" fill="url(#bg)"/></svg>';
const url = s => 'data:image/svg+xml;base64,' + Buffer.from(s).toString('base64');
const shots = [
  ['icon-only.png', 1024, 1024, `<img src="${url(square)}" style="width:1024px;height:1024px">`, '#2a1258'],
  // Android adaptive icon: the potion inside the middle 2/3 (the rest can be cut off by the launcher's mask)
  ['icon-foreground.png', 1024, 1024, `<img src="${url(inner)}" style="width:860px;height:860px;margin:82px 82px 0 82px;transform:translateY(-30px)">`, 'transparent'],
  ['icon-background.png', 1024, 1024, `<img src="${url(bg)}" style="width:1024px;height:1024px">`, '#2a1258'],
  ['splash.png', 2732, 2732, `<img src="${url(svg)}" style="width:560px;height:560px;margin:1086px">`, '#120828'],
  ['splash-dark.png', 2732, 2732, `<img src="${url(svg)}" style="width:560px;height:560px;margin:1086px">`, '#120828'],
  ['app-icon.png', 1024, 1024, `<img src="${url(svg)}" style="width:1024px;height:1024px">`, 'transparent']
];
const b = await chromium.launch();
for (const [name, w, h, body, color] of shots) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<html><body style="margin:0;background:${color}">${body}</body></html>`);
  await p.waitForFunction(() => [...document.images].every(i => i.complete));
  await p.screenshot({ path: join(A, name), omitBackground: color === 'transparent' });
  await p.close();
  console.log('made', name);
}
await b.close();
