import * as net from './net.js';
import * as custom from './custom.js';
import { face, lookOf, setLooks, parse, LISTS, PARTS } from './slime.js';
import * as scene from './scene.js';
import * as chat from './chat.js';
import * as game from './game.js';
const $ = id => document.getElementById(id);
const PACKS = { films: 'Films and series', sport: 'Sport', games: 'Games and Pokémon', what: 'Hypotheticals', habits: 'Habits', friends: 'Friend group', duo: 'Just us two', custom: 'Your questions' };
const store = { get: k => { try { return localStorage.getItem('p.' + k) } catch { return null } }, set: (k, v) => { try { v ? localStorage.setItem('p.' + k, v) : localStorage.removeItem('p.' + k) } catch { } } };
let me = store.get('name'), code, room, stops = [], timers = [], wake, busy = false;

const SCENES = ['Auto', 'Day', 'Dusk', 'Storm']; let pickScene = +store.get('scene') || 0;
function applyScene() { $('mode').textContent = 'Scene: ' + SCENES[pickScene]; game.setAuto(!pickScene); scene.setScene(pickScene ? pickScene - 1 : 0); if (room) render() }
$('mode').onclick = () => { pickScene = (pickScene + 1) % 4; store.set('scene', pickScene || null); applyScene() };
// Slime wardrobe: saved on the device, with the account, and on the seat so friends see it.
let look = parse(store.get('look') || '0,0,0,0,0');
function wear() {
  const v = look.join(','); store.set('look', v); scene.setHero(look);
  $('preview').replaceChildren(face('', 'idle', 96, look));
  LISTS.forEach((l, i) => $('v' + i).textContent = `${PARTS[i]}: ${l[look[i]]}`);
}
function saveLook() {
  const v = look.join(',');
  if (me) net.set(`me/${me}/look`, v).catch(() => { });
  if (room && me) net.set(`rooms/${code}/players/${me}/look`, v).catch(() => toast('Could not share your slime.'));
}
PARTS.forEach((part, i) => {
  const d = document.createElement('div'); d.className = 'pick';
  for (const [t, step] of [['◀', -1], [null, 0], ['▶', 1]]) {
    const e = document.createElement(t ? 'button' : 'span'); if (t) {
      e.type = 'button'; e.textContent = t; e.setAttribute('aria-label', (step < 0 ? 'Previous ' : 'Next ') + part);
      e.onclick = () => { look[i] = (look[i] + step + LISTS[i].length) % LISTS[i].length; wear() }
    } else { e.id = 'v' + i; e.setAttribute('aria-live', 'polite') }
    d.append(e)
  }
  $('picks').append(d)
});
let opener; const wardrobe = o => { $('wardrobe').hidden = !o; if (o) { wear(); $('picks').querySelector('button').focus() } else { saveLook(); opener?.focus() } };
document.querySelectorAll('.dress').forEach(b => b.onclick = () => { opener = b; wardrobe(true) });
$('done').onclick = () => wardrobe(false);
$('rand').onclick = () => { look = LISTS.map(l => Math.random() * l.length | 0); wear() };
let mode = 'join';
function setMode(m) {
  mode = m; document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  $('roomField').hidden = m !== 'join'; $('submit').textContent = m === 'join' ? 'Join room' : 'Create room'; fail('')
}
document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => setMode(b.dataset.m));
function toast(t) { $('toast').textContent = t; clearTimeout(toast.id); toast.id = setTimeout(() => $('toast').textContent = '', 3500) }
function fail(t = '') {
  const id = /^Username|name is taken/.test(t) ? 'user' : /PIN|Wait 10/.test(t) ? 'pin' : /room code|Room not found|Room is full|room has ended|that room/i.test(t) ? 'room' : '';
  for (const f of ['user', 'pin', 'room']) { $('e-' + f).textContent = f === id ? t : ''; $(f).setAttribute('aria-invalid', f === id) }
  const shown = id && !$(id).closest('[hidden]'); $('error').textContent = shown ? '' : t; if (shown) $(id).focus();
}
function show(view) {
  for (const v of ['home', 'lobby', 'game']) $(v).hidden = v !== view; $('loading').hidden = true;
  if (view !== 'game') document.body.dataset.view = view;
}
function remembered() { const on = !!me; $('who').hidden = !on; $('creds').hidden = on; $('whoName').textContent = me || '' }

async function ensureSignedIn() {
  if (me && await net.resume(me)) return;
  if (me) { me = null; store.set('name'); remembered(); throw Error('Please enter your name and PIN again.') }
  const display = $('user').value.trim(), name = display.toLowerCase(), pin = $('pin').value;
  if (!/^[a-z0-9_]{2,16}$/.test(name)) throw Error('Username: 2 to 16 letters, numbers or _.');
  if (!/^\d{6}$/.test(pin)) throw Error('PIN must be 6 digits.');
  await net.signIn(name, display, pin);
  me = name; store.set('name', name); $('pin').value = ''; remembered();
}

async function syncLook() { // a saved slime follows the username to a new device
  const v = (await net.get(`me/${me}`).catch(() => null))?.look;
  if (v && !store.get('look')) { look = parse(v); wear() } else saveLook();
}
async function cleanup() {
  const all = await net.get('roomIndex') || {};
  for (const [c, at] of Object.entries(all)) if (at < net.now() - 864e5 - 6e4) {
    await net.set('rooms/' + c, null).catch(() => { });
    await net.set('secrets/' + c, null).catch(() => { });
    await net.set('roomIndex/' + c, null).catch(() => { });
  }
}

async function create() {
  cleanup().catch(() => { });
  const L = 'ABCDEFGHJKMNPQRSTUVWXYZ';
  for (let i = 0; i < 8; i++) {
    const c = Array.from({ length: 4 }, () => L[Math.random() * L.length | 0]).join('');
    const ok = await net.claim(`rooms/${c}/meta`, { host: me, heartbeat: net.stamp(), createdAt: net.stamp(), status: 'lobby', settings: { rounds: 0, packs: { films: true } } }).catch(() => false);
    if (ok) { await net.set('roomIndex/' + c, net.stamp()).catch(() => { }); return join(c) }
  }
  throw Error('Could not create a room. Try again.');
}

async function join(c) {
  if (!await net.get(`rooms/${c}/meta`)) throw Error('Room not found.');
  const seats = await net.get(`rooms/${c}/seats`) || {};
  let seat = Object.keys(seats).find(k => seats[k] === me);
  for (let i = 0; seat === undefined && i < 15; i++)
    if (!seats[i] && await net.claim(`rooms/${c}/seats/${i}`, me)) seat = String(i);
  if (seat === undefined) throw Error('Room is full.');
  const path = `rooms/${c}/players/${me}`;
  const old = await net.get(path).catch(() => null);
  await net.set(path, { seat: String(seat), joinedAt: old?.joinedAt || net.stamp(), online: true, look: look.join(',') });
  enter(c, !!old);
}

function enter(c, back) {
  code = c; store.set('room', c); history.replaceState(null, '', '?room=' + c);
  let prev;
  stops = [net.presence(`rooms/${c}/players/${me}/online`),
  net.watch('rooms/' + c, v => {
    if (!v?.meta || !v.players?.[me]) return home('That room has ended.');
    room = v; const names = Object.keys(v.players);
    if (prev) {
      names.filter(n => !prev.names.includes(n)).forEach(n => toast(n + ' joined'));
      prev.names.filter(n => !names.includes(n)).forEach(n => toast(n + ' left'));
      if (prev.host !== me && v.meta.host === me) toast('You’re the host now.')
    }
    prev = { names, host: v.meta.host }; render();
  }, () => home('Lost access to that room.'))];
  timers = [setInterval(beat, 3000), setInterval(takeover, 1000)];
  if (back) toast('Welcome back, ' + me);
}

const ordered = () => Object.entries(room.players).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
function beat() { if (room?.meta.host === me) net.set(`rooms/${code}/meta/heartbeat`, net.stamp()).catch(() => { }) }
function takeover() {
  if (!room || room.meta.host === me || busy) return;
  const rank = ordered().filter(([n, p]) => p.online && n !== room.meta.host).findIndex(([n]) => n === me);
  const limit = (room.meta.status === 'lobby' ? 60000 : 10000) + rank * 3000;
  if (rank < 0 || net.now() - room.meta.heartbeat < limit) return;
  busy = true; net.update(`rooms/${code}/meta`, { host: me, heartbeat: net.stamp() }).catch(() => { }).finally(() => busy = false);
}

async function keepAwake(on) {
  try { if (on && !wake) { wake = await navigator.wakeLock.request('screen'); wake.onrelease = () => wake = null } else if (!on && wake) await wake.release() } catch { }
}

function render() {
  const { meta } = room, host = meta.host === me;
  keepAwake(host); setLooks(room.players); chat.render();
  if (meta.status === 'playing' && room.state) { show('game'); return game.render() }
  show('lobby'); scene.setHero(look);
  const list = ordered(), set = meta.settings || {}, packs = set.packs || {};
  $('code').textContent = code; $('count').textContent = `Players ${list.length}/15`;
  const rows = list.map(([n, p]) => {
    const li = document.createElement('li'), a = face(n, p.online ? 'idle' : 'wait', 56);
    const t = document.createElement('span'), m = document.createElement('small');
    m.textContent = [n === me && 'You', n === meta.host && '★ Host', !p.online && 'Offline'].filter(Boolean).join(', ');
    t.append(n, m); li.append(a, t); li.classList.toggle('off', !p.online); return li
  });
  if (list.length < 2) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Invite a friend'; rows.push(li) }
  $('players').replaceChildren(...rows);
  $('hostNote').textContent = host ? 'You’re the host. Pick what to play.' : 'Only the host can change these.';
  $('rounds').disabled = !host;
  const n = list.filter(([, p]) => p.online).length;
  for (const b of document.querySelectorAll('[data-pack]')) {
    b.setAttribute('aria-pressed', !!packs[b.dataset.pack]);
    b.disabled = !host || (b.dataset.pack === 'friends' && n < 4 && !packs.friends)
  }
  if (document.activeElement !== $('rounds')) $('rounds').value = set.rounds || '';
  const r = set.rounds || game.autoRounds(list.length);
  $('turns').textContent = `${set.rounds ? '' : 'Auto: '}${r} ${r === 1 ? 'round' : 'rounds'}, ${r * list.length} turns`;
  const usable = Object.keys(packs).filter(k => k === 'friends' ? n >= 4 : k === 'custom' ? host && custom.usable(n).length || !host : true).length;
  $('mine').hidden = !host;
  $('why').textContent = n < 2 ? 'Need 1 more player to start.' : !usable ? 'Pick at least one question pack.' : host ? 'Ready when you are.' : 'Lobby is ready. Waiting for the host.';
  $('start').disabled = !(host && n >= 2 && usable);
}
game.init(() => ({ room, code, me })); chat.init(() => ({ room, code, me }));
$('start').onclick = () => game.start().catch(e => { console.error(e); toast('Could not start. Check the database rules.') });

function home(msg) {
  stops.forEach(s => s()); timers.forEach(clearInterval); stops = []; timers = []; room = null; keepAwake(false);
  chat.render(); store.set('room'); history.replaceState(null, '', location.pathname); show('home'); fail(msg);
}

async function leave() {
  const path = `rooms/${code}`, next = ordered().find(([n, p]) => n !== me && p.online), seat = room.players[me].seat;
  if (room.meta.host === me && next) await net.set(path + '/meta/host', next[0]);
  net.stopPresence(`${path}/players/${me}/online`);
  const c = code; home();
  await net.update('rooms/' + c, { ['players/' + me]: null, ['seats/' + seat]: null });
}

async function act(fn) {
  fail(); document.querySelectorAll('.go').forEach(b => b.disabled = true);
  const slow = setTimeout(() => $('loading').hidden = false, 1000);
  try { await fn() } catch (e) { fail(e.message || 'Something went wrong. Try again.') }
  clearTimeout(slow); $('loading').hidden = true; document.querySelectorAll('.go').forEach(b => b.disabled = false);
}
$('form').onsubmit = e => {
  e.preventDefault(); act(async () => {
    const c = $('room').value.trim().toUpperCase();
    if (mode === 'join' && c.length !== 4) throw Error('Enter the 4-letter room code.');
    await ensureSignedIn(); await syncLook(); await (mode === 'join' ? join(c) : create())
  })
};
$('switch').onclick = () => { me = null; store.set('name'); remembered(); $('user').focus() };
$('leave').onclick = () => leave().catch(() => toast('Could not leave cleanly.'));
const copy = (t, m) => navigator.clipboard.writeText(t).then(() => toast(m), () => toast('Copy failed: ' + t));
$('copyCode').onclick = () => copy(code, 'Code copied');
$('copyLink').onclick = () => copy(location.href, 'Invite link copied');
for (const [k, label] of Object.entries(PACKS)) {
  const b = document.createElement('button'); b.type = 'button'; b.dataset.pack = k; b.textContent = label + (k === 'friends' ? ' (4+ players)' : '');
  b.onclick = () => net.set(`rooms/${code}/meta/settings/packs/${k}`, b.getAttribute('aria-pressed') === 'true' ? null : true).catch(() => toast('Could not save. Try again.'));
  $('packs').append(b);
}
const count = () => { const n = custom.parse($('own').value).length; $('ownCount').textContent = n + (n === 1 ? ' question ready' : ' questions ready') };
$('own').value = custom.raw(); $('keep').checked = custom.kept(); count(); $('own').oninput = count;
$('useOwn').onclick = () => {
  custom.save($('own').value, $('keep').checked); count();
  const any = custom.parse().length > 0;
  net.set(`rooms/${code}/meta/settings/packs/custom`, any || null).then(() => toast(any ? 'Your questions are in the game.' : 'Your questions are cleared.'), () => toast('Could not save. Try again.'));
  render();
};
$('rounds').onchange = e => net.set(`rooms/${code}/meta/settings/rounds`, Math.min(30, Math.max(0, Math.floor(+e.target.value) || 0))).catch(() => toast('Could not save. Try again.'));

$('room').value = (new URLSearchParams(location.search).get('room') || '').toUpperCase().slice(0, 4);
remembered(); setMode('join');
const motion = off => { scene.setPaused(off); document.body.classList.toggle('calm', off); $('motion').textContent = off ? 'Motion: off' : 'Motion: on'; store.set('calm', off ? '1' : null) };
$('motion').onclick = () => motion(!scene.paused);
scene.start($('sky')); motion(!!store.get('calm')); wear(); applyScene();
if (!net.configured) { show('home'); fail('Add your apiKey and appId to js/firebase-config.js.'); document.querySelectorAll('.go').forEach(b => b.disabled = true) }
else act(async () => {
  await net.init();
  const last = store.get('room'), asked = $('room').value; show('home');
  if (me && !await net.resume(me)) { me = null; store.set('name'); remembered() }
  else if (me && last && (!asked || asked === last)) await join(last).catch(e => { store.set('room'); throw e });
});
