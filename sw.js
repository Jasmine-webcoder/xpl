// Offline cache for XP Life. Bump VERSION when you change files.
const VERSION = 'questly-v15';
const FILES = ['./', 'index.html', 'styles.css', 'cloud.js', 'emoji.json', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'fonts/TwemojiCountryFlags.woff2', 'fonts/ArcadeClassic.ttf', 'fonts/DotGothic16.woff2', 'fonts/PixelifySans-400.woff2', 'fonts/PixelifySans-600.woff2'];
const SDK = ['app', 'auth', 'firestore'].map(n => `https://www.gstatic.com/firebasejs/11.0.2/firebase-${n}.js`);

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES).then(() => c.addAll(SDK).catch(() => {}))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Firebase SDK files are versioned and never change: serve from cache first.
  if (url.hostname === 'www.gstatic.com') {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return res;
    })));
    return;
  }
  // Leave sign-in and database traffic (Google APIs) alone.
  if (url.origin !== self.location.origin) return;
  // App files: network first so updates arrive, cache as offline fallback.
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
