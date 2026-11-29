// Questly cloud sync: Firebase sign-in + Firestore storage.
// The config below only identifies the Firebase project; it is not a secret.
// Data is protected by the Firestore security rules (each user can only read/write users/<their uid>/...).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache, doc, getDoc, getDocs, collection, writeBatch, onSnapshot } from 'https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyD32wV-KVo3-ZD8xIaRwKL9EG6U8oE4BoM',
  authDomain: 'xplife-81f80.firebaseapp.com',
  projectId: 'xplife-81f80',
  storageBucket: 'xplife-81f80.firebasestorage.app',
  messagingSenderId: '252269471721',
  appId: '1:252269471721:web:b2de2a3b6581b6eb940d78'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
let db;
try { db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); }
catch (e) { db = initializeFirestore(app, { localCache: memoryLocalCache() }); }

const coreRef = uid => doc(db, 'users', uid, 'data', 'core');

window.Cloud = {
  onAuth: cb => onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, email: u.email } : null)),
  signIn: (email, password) => signInWithEmailAndPassword(auth, email, password),
  signOut: () => signOut(auth),
  reset: email => sendPasswordResetEmail(auth, email),
  // Returns null when the account has no data yet, else { core, months: { 'YYYY-MM': json } }
  async pull(uid) {
    const c = await getDoc(coreRef(uid));
    if (!c.exists()) return null;
    const months = {};
    (await getDocs(collection(db, 'users', uid, 'log'))).forEach(d => { months[d.id] = d.data().json; });
    return { core: c.data(), months };
  },
  // p = { core: { u, device, json, months: [...] }, months: { 'YYYY-MM': json (only changed ones) } }
  async push(uid, p) {
    const b = writeBatch(db);
    for (const [m, json] of Object.entries(p.months)) b.set(doc(db, 'users', uid, 'log', m), { json, u: p.core.u });
    b.set(coreRef(uid), p.core);
    await b.commit();
  },
  watch(uid, cb) {
    return onSnapshot(coreRef(uid), s => { if (s.metadata.hasPendingWrites || !s.exists()) return; cb(s.data()); }, e => console.warn('watch', e));
  }
};
window.dispatchEvent(new Event('cloud-ready'));
