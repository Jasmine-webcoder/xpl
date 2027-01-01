// Offline cache for XP Life. The version lives in version.js: bump it there when you change files.
importScripts('version.js');
const VERSION = self.APP_VERSION;
const FILES = ['./', 'index.html', 'version.js', 'clock.js', 'styles.css', 'cloud.js', 'sync.js', 'sound.js', 'import.js', 'pets-art.js', 'pets.js', 'room.js', 'planner.js', 'spell.js', 'questdrag.js', 'words.txt', 'emoji.json', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'fonts/TwemojiCountryFlags.woff2', 'fonts/ArcadeClassic.ttf', 'fonts/DotGothic16.woff2', 'fonts/PixelifySans-400.woff2', 'fonts/PixelifySans-600.woff2'];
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
  // (revalidate with the server every time, so neither the browser nor Cloudflare can hand back an old copy)
  e.respondWith(fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then(r => { const copy = r.clone(); if (r.ok) caches.open(VERSION).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});

// Reminders: the reminders/ sender pushes { title, body, tag, url } through Firebase Cloud Messaging.
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (x) { p = { body: e.data ? e.data.text() : '' }; }
  const d = p.data || p.notification || p;
  e.waitUntil(self.registration.showNotification(d.title || 'XP Life', {
    body: d.body || '', tag: d.tag || undefined, icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './' }
  }));
});
// Tapping a reminder opens XP Life (or brings it forward) on the right page.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) { w.postMessage({ type: 'open', url }); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
