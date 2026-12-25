// XP Life cloud sync: Firebase sign-in + Firestore storage.
// The config below only identifies the Firebase project; it is not a secret.
// Data is protected by the Firestore security rules (each user can only read/write users/<their uid>/...).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, doc, getDoc, getDocsFromServer, collection, runTransaction, onSnapshot, getDocFromServer, setDoc, updateDoc, deleteField, FieldPath } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyD32wV-KVo3-ZD8xIaRwKL9EG6U8oE4BoM',
  authDomain: 'xplife-81f80.firebaseapp.com',
  projectId: 'xplife-81f80',
  storageBucket: 'xplife-81f80.firebasestorage.app',
  messagingSenderId: '252269471721',
  appId: '1:252269471721:web:b2de2a3b6581b6eb940d78'
};

const app = initializeApp(firebaseConfig);
// initializeAuth (not getAuth): getAuth also loads the pop-up sign-in helper, which can hang inside the iPhone/iPad app.
// Same saved sign-in as before (IndexedDB), so nobody is signed out by this.
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { db = initializeFirestore(app, { localCache: memoryLocalCache() }); }

const coreRef = uid => doc(db, 'users', uid, 'data', 'core');
// The account's version id. Uploads from older app versions have no rev, so their save stamp and device stand in.
const versionOf = c => c ? (c.rev || ('u' + c.u + '.' + (c.device || ''))) : null;

window.Cloud = {
  onAuth: cb => onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: u.email } : null)),
  signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
  signOut: () => signOut(auth),
  reset: email => sendPasswordResetEmail(auth, email),
  // Always asks the server: the copy saved on the device can be old, and would look like the account going back in time.
  // Returns null when the account has no data yet, else { core, months: { 'YYYY-MM': json }, ver }
  async pull(uid) {
    for (let tries = 0; tries < 4; tries++) {
      const c = await getDocFromServer(coreRef(uid));
      if (!c.exists()) return null;
      const ver = versionOf(c.data()), months = {};
      (await getDocsFromServer(collection(db, 'users', uid, 'log'))).forEach(d => { months[d.id] = d.data().json; });
      const now = await getDocFromServer(coreRef(uid));   // another device may have uploaded in between: then its months don't fit
      if (now.exists() && versionOf(now.data()) === ver) return { core: c.data(), months, ver };
    }
    throw new Error('the account kept changing');
  },
  // p = { core: { u, device, json, months: [...] }, months: { 'YYYY-MM': json (only changed ones) } }
  // Uploads only if the account is still at version baseVer (what this device last synced); otherwise throws code 'conflict'
  // so the app merges first. Returns the new version id. Versions are compared for equality only, never by clock.
  async pushIf(uid, p, baseVer) {
    const ref = coreRef(uid), ver = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    await runTransaction(db, async t => {
      const s = await t.get(ref);
      if (versionOf(s.exists() ? s.data() : null) !== baseVer) throw Object.assign(new Error('conflict'), { code: 'conflict' });
      for (const [m, json] of Object.entries(p.months)) t.set(doc(db, 'users', uid, 'log', m), { json, u: p.core.u });
      t.set(ref, { ...p.core, rev: ver });
    });
    return ver;
  },
  // ---- reminders (push notifications sent by the reminders/ sender) ----
  // This device's push address from Firebase Cloud Messaging, delivered to our own service worker (sw.js).
  async pushToken(vapidKey, swReg) {
    const m = await import('https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging.js');
    if (!(await m.isSupported())) throw Object.assign(new Error('Push is not supported here'), { code: 'unsupported' });
    return m.getToken(m.getMessaging(app), { vapidKey, serviceWorkerRegistration: swReg });
  },
  // users/<uid>/push/schedule = { tokens: { <token>: { t, dev } }, items: [{ at, title, body, tag, url }], updated, sentUntil (set by the sender) }
  saveSchedule: (uid, data) => setDoc(doc(db, 'users', uid, 'push', 'schedule'), data, { merge: true }),
  // the schedule document as the server has it (falls back to the local copy when offline)
  async readSchedule(uid) {
    const r = doc(db, 'users', uid, 'push', 'schedule');
    let s; try { s = await getDocFromServer(r); } catch (e) { s = await getDoc(r); }
    return s.exists() ? s.data() : null;
  },
  addToken: (uid, token, info) => setDoc(doc(db, 'users', uid, 'push', 'schedule'), { tokens: { [token]: info } }, { merge: true }),
  removeToken: (uid, token) => updateDoc(doc(db, 'users', uid, 'push', 'schedule'), new FieldPath('tokens', token), deleteField()),
  watch(uid, cb) {
    return onSnapshot(coreRef(uid), s => { if (s.metadata.hasPendingWrites || !s.exists()) return; cb(s.data(), versionOf(s.data())); }, e => console.warn('watch', e));
  }
};
window.dispatchEvent(new Event('cloud-ready'));
