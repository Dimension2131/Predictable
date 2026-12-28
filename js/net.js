import config from './firebase-config.js';
const V = 'https://www.gstatic.com/firebasejs/12.19.0/firebase-';
const A = await import(V + 'app.js'), U = await import(V + 'auth.js'), D = await import(V + 'database.js');
export const configured = !config.apiKey.startsWith('PASTE');
let auth, db, offset = 0;
export const now = () => Date.now() + offset, stamp = () => D.serverTimestamp();
const r = p => D.ref(db, p || undefined);
export const get = async p => (await D.get(r(p))).val();
export const set = (p, v) => D.set(r(p), v), update = (p, v) => D.update(r(p), v);
export const watch = (p, f, err) => D.onValue(r(p), s => f(s.val()), err);
export const claim = async (p, v) => (await D.runTransaction(r(p), c => c === null ? v : undefined, { applyLocally: false })).committed;
export async function init() {
  const app = A.initializeApp(config); auth = U.getAuth(app); db = D.getDatabase(app);
  await auth.authStateReady(); if (!auth.currentUser) await U.signInAnonymously(auth);
  watch('.info/serverTimeOffset', v => offset = v || 0);
}
export async function signIn(name, display, pin) {
  await set('pins/' + name, pin).catch(() => { }); // only succeeds for a new name
  try { await update('', { ['gate/' + name]: stamp(), ['claims/' + auth.currentUser.uid]: { name, pin } }) }
  catch { throw Error('Wait 10 seconds, then try again.') }
  try { await update('me/' + name, { display }) }
  catch { throw Error('Wrong PIN. If this name isn’t yours, pick another.') }
}
export const resume = name => get('me/' + name).catch(() => null);
export function presence(path) {
  return watch('.info/connected', on => { if (on) D.onDisconnect(r(path)).set(false).then(() => set(path, true)).catch(() => { }) });
}
export const stopPresence = path => D.onDisconnect(r(path)).cancel();
