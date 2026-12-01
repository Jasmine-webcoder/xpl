// Used by the "Build apps" workflow (apps.yml) to finish a release:
//   node .github/app-release.mjs <out dir> <previous release dir> <build> <version> [<public download base URL>]
// - Platforms not built this time keep their files from the previous release, so every release has the full set.
// - version.json: what the download page and the apps' "update available" check read (it's put on the website).
//   "base" is where the files can be downloaded (the public downloads repo's release); without it they aren't public.
// - latest.json: the desktop apps' self-update list (only platforms built now, with their signatures).
// - altstore.json: an AltStore "source" for the iPhone/iPad app, so updates show up in AltStore (put on the website).
//   AltStore checks it against the .ipa: same version and build, and the same permissions (XP Life uses none).
import { existsSync, readFileSync, writeFileSync, copyFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const [out, prev, build, version, base = ''] = process.argv.slice(2);
const P = {
  android: { file: 'XP-Life.apk' },
  ios: { file: 'XP-Life-unsigned.ipa' },
  windows: { file: 'XP-Life-setup.exe', sig: 'XP-Life-setup.exe.sig', updater: 'windows-x86_64' },
  linux: { file: 'XP-Life.AppImage', sig: 'XP-Life.AppImage.sig', updater: 'linux-x86_64', extra: ['XP-Life.deb', 'XP-Life.rpm'] }
};
const has = (d, f) => d && existsSync(join(d, f));
let old = {};
try { old = JSON.parse(readFileSync(join(prev, 'version.json'), 'utf8')).platforms || {}; } catch (e) {}

const platforms = {}, updater = {};
for (const [k, p] of Object.entries(P)) {
  if (has(out, p.file)) {
    platforms[k] = { build: +build, version, date: new Date().toISOString(), file: p.file, ...(p.extra ? { extra: p.extra.filter(f => has(out, f)) } : {}) };
    if (base && p.sig && has(out, p.sig)) updater[p.updater] = { signature: readFileSync(join(out, p.sig), 'utf8').trim(), url: base + p.file };
  } else if (old[k] && has(prev, p.file)) {
    for (const f of [p.file, p.sig, ...(p.extra || [])]) if (f && has(prev, f)) copyFileSync(join(prev, f), join(out, f));
    platforms[k] = old[k];
    console.log(`${k}: not built this time, keeping build ${old[k].build}`);
  }
}
const date = new Date().toISOString();
writeFileSync(join(out, 'version.json'), JSON.stringify({ date, build: +build, version, ...(base ? { base } : {}), platforms }, null, 2));
if (base && platforms.ios && has(out, P.ios.file)) {
  const ios = platforms.ios, SITE = 'https://xplife-81f80.web.app/';
  writeFileSync(join(out, 'altstore.json'), JSON.stringify({
    name: 'XP Life', identifier: 'app.xplife.source', subtitle: 'A habit tracker that plays like a game',
    description: 'Updates for XP Life on iPhone and iPad.', iconURL: SITE + 'icon-512.png', website: SITE, tintColor: '#a97dff',
    apps: [{
      name: 'XP Life', bundleIdentifier: 'app.xplife.habits', developerName: 'XP Life',
      subtitle: 'Turn habits into a game', iconURL: SITE + 'icon-512.png', tintColor: '#a97dff', category: 'lifestyle',
      localizedDescription: 'Earn XP and gold for your habits, level up, rank up your skills, plan your days and keep your chains going. Sign in to sync with your other devices.',
      versions: [{
        version: ios.version, buildVersion: String(ios.build), date: (ios.date || date).slice(0, 10),
        localizedDescription: `XP Life ${ios.version}`, downloadURL: base + P.ios.file,
        size: statSync(join(out, P.ios.file)).size, minOSVersion: '15.0'
      }],
      appPermissions: { entitlements: [], privacy: {} }
    }],
    news: []
  }, null, 2));
}
if (Object.keys(updater).length) writeFileSync(join(out, 'latest.json'), JSON.stringify({ version, notes: `XP Life ${version}`, pub_date: date, platforms: updater }, null, 2));
// no desktop app built this time: the previous self-update list still describes the desktop files that were carried over
else if (has(prev, 'latest.json')) copyFileSync(join(prev, 'latest.json'), join(out, 'latest.json'));
console.log(JSON.stringify(platforms, null, 2));
