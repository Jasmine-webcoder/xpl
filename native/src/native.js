// XP Life app bridge: gives index.html one small API (window.Native) for the things a plain web page can't do
// inside the phone apps (Capacitor: Android, iOS) and the desktop apps (Tauri: Windows, Linux).
// On the website none of this loads, and index.html works exactly as before.
import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Haptics } from '@capacitor/haptics';
import { App } from '@capacitor/app';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { invoke } from '@tauri-apps/api/core';
import { emitTo, listen } from '@tauri-apps/api/event';
import { WebviewWindow } from '@tauri-apps/api/webviewWindow';
import { save as saveDialog } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import { isPermissionGranted, requestPermission } from '@tauri-apps/plugin-notification';
import { openUrl } from '@tauri-apps/plugin-opener';
import { check as checkUpdate } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';
import { enable as autoOn, disable as autoOff, isEnabled as autoIsOn } from '@tauri-apps/plugin-autostart';

const SITE = 'https://xplife-81f80.web.app/';
const DOWNLOAD_PAGE = SITE + 'download.html';
// the build number of this copy: version.js says e.g. "xplife-v31" → 31
const build = () => +(String(self.APP_VERSION || '').match(/(\d+)\s*$/) || [0, 0])[1];
const MAX = 60;   // iPhone/iPad keep at most 64 scheduled notifications per app
// a stable number for each reminder (the notification systems want integer ids)
const idOf = tag => { let h = 0; for (const c of String(tag)) h = (h * 31 + c.charCodeAt(0)) | 0; return (h & 0x7fffffff) || 1; };

// Newer app build on the website? /download/version.json is written by the "Build apps" workflow.
async function latest(platform) {
  try {
    const r = await fetch(SITE + 'download/version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return null;
    const v = await r.json();
    const p = v && v.base && v.platforms && v.platforms[platform];   // base: the files are public (downloads repo)
    return p && +p.build > build() ? { build: +p.build, version: p.version || String(p.build), url: DOWNLOAD_PAGE } : null;
  } catch (e) { return null; }
}

// the timer alarm sounds bundled with the phone apps (tools/make-sounds.mjs); same ids as ALARMS in index.html
const TIMER_SOUNDS = [['klaxon', 'Klaxon'], ['alarm', 'Alarm clock'], ['arcade', 'Level up'], ['chime', 'Chime'], ['bells', 'Soft bells'], ['none', 'Silent']];

// XP Life's own plugin: the running timer outside the app (iPhone Live Activity, Android ongoing notification)
const LiveTimer = registerPlugin('LiveTimer');

function capacitorBridge() {
  const platform = Capacitor.getPlatform();   // 'android' | 'ios'
  let tapCb = null, pendingTap = null, backCb = null;
  SystemBars.setStyle({ style: SystemBarsStyle.Dark }).catch(() => {});   // light status bar text on the dark app
  LocalNotifications.addListener('localNotificationActionPerformed', a => {
    const url = a && a.notification && a.notification.extra && a.notification.extra.url;
    if (!url) return; if (tapCb) tapCb(url); else pendingTap = url;
  });
  if (platform === 'android') {
    LocalNotifications.createChannel({ id: 'reminders', name: 'Reminders', description: 'Habits, calendar blocks and quests', importance: 4, vibration: true }).catch(() => {});
    // "timer done": Android ties a notification's sound to its channel, so one channel per alarm sound (files in res/raw)
    for (const [id, name] of TIMER_SOUNDS) LocalNotifications.createChannel({ id: 'timer_' + id, name: 'Timer done: ' + name, description: 'Plays when your timer finishes',
      importance: id === 'none' ? 2 : 4, vibration: id !== 'none', ...(id === 'none' ? {} : { sound: 'alarm_' + id + '.wav' }) }).catch(() => {});
    App.addListener('backButton', () => { if (!(backCb && backCb())) App.minimizeApp().catch(() => {}); });
  }
  return {
    platform, mobile: true, desktop: false,
    notify: {
      async allow() { let p = await LocalNotifications.checkPermissions(); if (p.display !== 'granted') p = await LocalNotifications.requestPermissions(); return p.display === 'granted'; },
      async granted() { try { return (await LocalNotifications.checkPermissions()).display === 'granted'; } catch (e) { return false; } },
      // replace every scheduled reminder with this list ({at, title, body, tag, url})
      async set(items) {
        const now = Date.now(), list = items.filter(i => i.at > now + 1000).slice(0, MAX);
        const old = (await LocalNotifications.getPending()).notifications || [];
        if (old.length) await LocalNotifications.cancel({ notifications: old.map(n => ({ id: n.id })) });
        if (list.length) await LocalNotifications.schedule({
          notifications: list.map(i => ({
            id: idOf(i.tag), title: i.title, body: i.body, extra: { url: i.url || './' },
            schedule: { at: new Date(i.at), allowWhileIdle: true },
            // the timer's own alarm sound (iPhone: a file in the app; Android: its channel); other reminders: the usual channel
            ...(i.sound ? { channelId: 'timer_' + i.sound, ...(i.sound !== 'none' ? { sound: 'alarm_' + i.sound + '.wav' } : {}) } : { channelId: 'reminders' }),
            smallIcon: 'ic_stat_xp', iconColor: '#a97dff'
          }))
        });
        return list.length;
      },
      onTap(cb) { tapCb = cb; if (pendingTap) { const u = pendingTap; pendingTap = null; cb(u); } }
    },
    vibrate(ms) { const d = Array.isArray(ms) ? ms.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) : +ms || 50; Haptics.vibrate({ duration: Math.min(d, 1000) }).catch(() => {}); },
    async saveFile(name, text) {
      const w = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
      await Share.share({ title: name, url: w.uri, dialogTitle: 'Save your XP Life backup' });
      return true;
    },
    // links outside the app open in the phone's browser (Capacitor hands navigation to other sites to the system)
    openUrl(url) { location.href = url; },
    update: { check: () => latest(platform), canInstall: false },
    onBack(cb) { backCb = cb; },
    // show / update the running timer on the Lock Screen (state: see liveState() in index.html), or remove it
    live: { sync: state => LiveTimer.sync(state), end: () => LiveTimer.end(), available: () => LiveTimer.available() },
    // status bar text: dark on light colour themes, light on dark ones
    bars(light) { SystemBars.setStyle({ style: light ? SystemBarsStyle.Light : SystemBarsStyle.Dark }).catch(() => {}); },
    pop: null
  };
}

function tauriBridge() {
  const ua = navigator.userAgent, platform = /Windows/.test(ua) ? 'windows' : /Mac/.test(ua) ? 'macos' : 'linux';
  let pending = null, popWin = null;
  return {
    platform, mobile: false, desktop: true,
    notify: {
      async allow() { let ok = await isPermissionGranted(); if (!ok) ok = (await requestPermission()) === 'granted'; return ok; },
      async granted() { try { return await isPermissionGranted(); } catch (e) { return false; } },
      // the desktop app keeps the list and shows each one on time while it runs (also from the tray)
      async set(items) {
        const now = Date.now(), list = items.filter(i => i.at > now - 60000).slice(0, 200).map(i => ({ at: Math.round(i.at), title: String(i.title), body: String(i.body || ''), tag: String(i.tag) }));
        await invoke('set_reminders', { items: list });
        return list.length;
      },
      onTap() {}
    },
    vibrate() {},
    async saveFile(name, text) {
      const path = await saveDialog({ defaultPath: name, filters: [{ name: 'XP Life backup', extensions: ['json'] }] });
      if (!path) return false;
      await writeTextFile(path, text);
      return true;
    },
    openUrl(url) { openUrl(url).catch(() => window.open(url, '_blank')); },
    update: {
      async check() {
        try { const u = await checkUpdate(); if (u) { pending = u; return { build: 0, version: u.version, url: DOWNLOAD_PAGE, canInstall: true }; } return null; }
        catch (e) { return latest(platform); }   // no self-update in this build (made without the signing key): offer the download instead
      },
      async install(progress) { if (!pending) return false; await pending.downloadAndInstall(ev => { if (progress) progress(ev); }); await relaunch(); return true; }
    },
    onBack() {},
    autostart: { get: () => autoIsOn().catch(() => false), set: on => (on ? autoOn() : autoOff()) },
    // Linux: the web view's live audio stops after one sound, so sounds (rendered to WAV by the page) play in the app's own player
    sound: platform === 'linux' ? { play: bytes => invoke('play_sound', bytes), stop: () => invoke('stop_sound') } : null,
    onHidden(cb) { listen('hidden-to-tray', () => cb()); },
    // Pop out: a small always-on-top window (pop.html) that shows what the main window sends it
    pop: {
      async open({ head, onCmd, onClosed }) {
        const old = await WebviewWindow.getByLabel('pop');
        if (old) { await old.setFocus(); return; }
        const unCmd = await listen('pop-cmd', e => { if (e.payload === 'ready') emitTo('pop', 'pop-head', head); else onCmd(e.payload); });
        popWin = new WebviewWindow('pop', { url: 'pop.html', title: 'XP Life timer', width: 240, height: 300, minWidth: 180, minHeight: 220, alwaysOnTop: true, resizable: true });
        popWin.once('tauri://destroyed', () => { unCmd(); popWin = null; onClosed(); });
        popWin.once('tauri://error', () => { unCmd(); popWin = null; onClosed(); });
      },
      send(state) { if (popWin) emitTo('pop', 'pop-state', state).catch(() => {}); },
      focus() { if (popWin) popWin.setFocus().catch(() => {}); }
    }
  };
}

let N = null;
try {
  if (window.__TAURI_INTERNALS__) N = tauriBridge();
  else if (Capacitor.isNativePlatform()) N = capacitorBridge();
} catch (e) { console.warn('XP Life app bridge', e); }
if (N) {
  N.build = build();
  N.downloadPage = DOWNLOAD_PAGE;
  window.Native = N;
  document.documentElement.classList.add('app', 'app-' + N.platform);
}
