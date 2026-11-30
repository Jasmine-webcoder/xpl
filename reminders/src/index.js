// XP Life reminders sender (Cloudflare Worker, runs every minute).
// 1. Signs in to Google with the service account in the FIREBASE_SERVICE_ACCOUNT secret.
// 2. Lists users and reads each users/<uid>/push/schedule document the app keeps up to date.
// 3. Sends every reminder whose time has come (and wasn't sent before) to each of that user's devices
//    through Firebase Cloud Messaging, then records how far it got (sentUntil) so nothing is sent twice.
// No dependencies: Google sign-in is a JWT signed with the Worker's built-in WebCrypto.

const STALE_MS = 10 * 60 * 1000; // reminders more than 10 minutes late are skipped, not sent
const SCOPES = 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging';
let cachedToken = null; // { value, exp } reused while this Worker instance stays warm

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(run(env).then(r => console.log('reminders', JSON.stringify(r)), e => console.error('reminders failed:', e && e.message || e))); },
  async fetch() { return new Response('XP Life reminders sender. It runs on a schedule; there is nothing to see here.\n', { headers: { 'content-type': 'text/plain' } }); }
};

export async function run(env, { now = Date.now(), fetch: f = fetch } = {}) {
  // tolerate a stray space or different capitals in the secret's name
  const key = Object.keys(env || {}).find(k => k.trim().toUpperCase() === 'FIREBASE_SERVICE_ACCOUNT');
  if (!key || !env[key]) {
    const seen = Object.keys(env || {}).map(k => JSON.stringify(k)).join(', ') || 'none';
    return { error: `FIREBASE_SERVICE_ACCOUNT secret is missing (runtime variables this Worker can see: ${seen}). Add it under habit-tracker → Settings → Variables and Secrets (not Build variables).` };
  }
  let sa;
  try { sa = JSON.parse(String(env[key]).trim()); } catch (e) { return { error: 'FIREBASE_SERVICE_ACCOUNT is not valid JSON: paste the whole key file, from the first { to the last }' }; }
  if (!sa.private_key || !sa.client_email || !sa.project_id) return { error: 'FIREBASE_SERVICE_ACCOUNT is missing private_key, client_email or project_id: paste the whole key file' };
  const pid = sa.project_id;
  const token = await googleToken(sa, now, f);
  const auth = { Authorization: `Bearer ${token}` };
  const base = `https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents`;
  const uids = await listUsers(base, auth, f);
  const out = { users: uids.length, sent: 0, failed: 0, removedTokens: 0 };
  if (!uids.length) return out;
  const docs = await batchGet(base, auth, f, uids.map(u => `projects/${pid}/databases/(default)/documents/users/${u}/push/schedule`));
  for (const d of docs) {
    const fields = d.fields || {}, tokens = Object.keys((fields.tokens && fields.tokens.mapValue && fields.tokens.mapValue.fields) || {});
    const items = ((fields.items && fields.items.arrayValue && fields.items.arrayValue.values) || []).map(v => fromValue(v));
    const since = Math.max(num(fields.sentUntil), now - STALE_MS);
    const due = items.filter(it => num(it.at) <= now && num(it.at) > since);
    if (!tokens.length || !due.length) continue;
    const dead = new Set(), rep = { sent: 0, failed: 0, error: '' };
    for (const it of due) for (const tok of tokens) {
      if (dead.has(tok)) continue;
      const { r, err } = await sendPush(pid, auth, f, tok, it);
      if (r === 'ok') rep.sent++; else if (r === 'dead') dead.add(tok); else { rep.failed++; if (!rep.error) rep.error = err; }
    }
    if (dead.size && !rep.error) rep.error = `${dead.size} device${dead.size > 1 ? 's' : ''} no longer accept notifications (removed); turn them on again in Settings`;
    out.sent += rep.sent; out.failed += rep.failed;
    // record progress, plus a short report the app shows in Settings → Reminders
    const mask = ['sentUntil', 'lastSend', ...[...dead].map(t => 'tokens.' + quoteSeg(t))];
    const qs = mask.map(m => 'updateMask.fieldPaths=' + encodeURIComponent(m)).join('&');
    const lastSend = { mapValue: { fields: { at: { integerValue: String(now) }, sent: { integerValue: String(rep.sent) }, failed: { integerValue: String(rep.failed + dead.size) }, error: { stringValue: rep.error.slice(0, 300) } } } };
    const pr = await f(`https://firestore.googleapis.com/v1/${d.name}?${qs}`, { method: 'PATCH', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ fields: { sentUntil: { integerValue: String(now) }, lastSend } }) });
    if (!pr.ok) console.error('saving progress failed', pr.status, (await pr.text()).slice(0, 200));
    out.removedTokens += dead.size;
  }
  return out;
}

async function listUsers(base, auth, f) {
  const ids = []; let page = '';
  for (let i = 0; i < 50; i++) {
    const r = await f(`${base}/users?pageSize=300&showMissing=true&mask.fieldPaths=x${page ? '&pageToken=' + encodeURIComponent(page) : ''}`, { headers: auth });
    if (!r.ok) throw new Error('list users ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const j = await r.json();
    for (const d of j.documents || []) ids.push(d.name.split('/').pop());
    if (!j.nextPageToken) break; page = j.nextPageToken;
  }
  return ids;
}
async function batchGet(base, auth, f, names) {
  const out = [];
  for (let i = 0; i < names.length; i += 100) {
    const r = await f(`${base}:batchGet`, { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ documents: names.slice(i, i + 100) }) });
    if (!r.ok) throw new Error('batchGet ' + r.status + ' ' + (await r.text()).slice(0, 200));
    for (const x of await r.json()) if (x.found) out.push(x.found);
  }
  return out;
}
// { r: 'ok' | 'dead' (the device's push address is gone: forget it) | 'fail', err }
async function sendPush(pid, auth, f, token, it) {
  const data = { title: str(it.title) || 'XP Life', body: str(it.body), tag: str(it.tag), url: str(it.url) || './' };
  const r = await f(`https://fcm.googleapis.com/v1/projects/${pid}/messages:send`, {
    method: 'POST', headers: { ...auth, 'content-type': 'application/json' },
    body: JSON.stringify({ message: { token, data, webpush: { headers: { Urgency: 'high', TTL: '3600' } } } })
  });
  if (r.ok) return { r: 'ok' };
  const t = await r.text();
  if (r.status === 404 || /UNREGISTERED|registration-token-not-registered/.test(t) || (r.status === 400 && /token/i.test(t))) return { r: 'dead' };
  console.error('fcm', r.status, t.slice(0, 300));
  let msg = ''; try { const e = JSON.parse(t).error; msg = `${e.status || r.status}: ${e.message || ''}`; } catch (x) { msg = `${r.status}: ${t.slice(0, 160)}`; }
  return { r: 'fail', err: 'FCM ' + msg };
}

// ---- Google sign-in with a service account (OAuth 2.0 JWT bearer) ----
async function googleToken(sa, now, f) {
  if (cachedToken && cachedToken.exp - 60000 > now) return cachedToken.value;
  const iat = Math.floor(now / 1000), uri = sa.token_uri || 'https://oauth2.googleapis.com/token';
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })), claim = b64url(JSON.stringify({ iss: sa.client_email, scope: SCOPES, aud: uri, iat, exp: iat + 3600 }));
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claim}`));
  const jwt = `${head}.${claim}.${b64url(new Uint8Array(sig))}`;
  const r = await f(uri, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${jwt}` });
  if (!r.ok) throw new Error('google sign-in ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const j = await r.json();
  cachedToken = { value: j.access_token, exp: now + (j.expires_in || 3600) * 1000 };
  return j.access_token;
}
export function resetTokenCache() { cachedToken = null; }

// ---- small helpers ----
function pemToDer(pem) { const b = atob(String(pem).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
function b64url(x) { const bytes = typeof x === 'string' ? new TextEncoder().encode(x) : x; let s = ''; for (const c of bytes) s += String.fromCharCode(c); return btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_'); }
function fromValue(v) {
  if (!v || typeof v !== 'object') return v;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('stringValue' in v) return v.stringValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = fromValue(x); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(fromValue);
  return null;
}
const num = v => { const n = typeof v === 'object' && v ? fromValue(v) : v; return Number.isFinite(Number(n)) ? Number(n) : 0; };
const str = v => (v == null ? '' : String(v)).slice(0, 300);
const quoteSeg = s => '`' + String(s).replace(/\\/g, '\\\\').replace(/`/g, '\\`') + '`';
