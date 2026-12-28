import * as net from './net.js';
import Q from './questions.js';
import * as custom from './custom.js';
import { face, lookOf, setLooks } from './slime.js';
import * as scene from './scene.js';
export let auto = true;
export const setAuto = v => { auto = v; drawn = '' };
const $ = id => document.getElementById(id);
let ctx, busy = false, key = '', mine = {}, drawn = '';
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e };
const btn = (text, fn, cls, off) => { const b = el('button', text, cls); b.type = 'button'; b.disabled = !!off; b.onclick = () => Promise.resolve(fn()).catch(() => toast('That didn’t save. Try again.')); return b };
const toast = t => { $('toast').textContent = t; setTimeout(() => $('toast').textContent = '', 3500) };
const nameOf = n => ctx().room.players[n] ? n : n + ' (left)';
const root = () => 'rooms/' + ctx().code;

// Questions seen in earlier games on this device are skipped until the pool runs out.
let seen = []; try { seen = JSON.parse(localStorage.getItem('p.seen')) || [] } catch { }
function question(used) {
  const { room } = ctx(), names = Object.keys(room.players), packs = room.meta.settings?.packs || {};
  const own = packs.custom ? custom.usable(names.length) : [];
  const pool = [...own, ...Q.filter(q => packs[q.pack] && (q.pack !== 'friends' || names.length >= 4))];
  if (!pool.length) return;
  const unused = pool.filter(q => !used.includes(q.id));
  let fresh = unused.filter(q => !seen.includes(q.id));
  if (!fresh.length) { seen = seen.filter(id => !pool.some(q => q.id === id)); fresh = unused.length ? unused : pool }
  const mineFirst = fresh.filter(q => q.pack === 'custom');
  const q = shuffle(mineFirst.length ? mineFirst : fresh)[0];
  seen.push(q.id); try { localStorage.setItem('p.seen', JSON.stringify(seen.slice(-1000))) } catch { }
  return { qid: q.id, text: q.text, opts: q.opts.length && q.pack !== 'friends' ? q.opts : shuffle(names).slice(0, 4) };
}
// Host only: move to the next turn whose player is online, or to the results.
async function next(queue, i, used) {
  const { room } = ctx(), s = room.state;
  queue = queue.map(t => ({ ...t }));
  if (i > 0) { // late joiners go to the end of the current round, and join later rounds
    const rounds = Math.max(...queue.map(t => t.r)) + 1, cur = queue[i - 1].r;
    for (const n of Object.keys(room.players)) if (!queue.some(t => t.p === n))
      for (let r = cur; r < rounds; r++) { const at = queue.map(t => t.r).lastIndexOf(r); queue.splice(at + 1, 0, { p: n, r }) }
  }
  while (i < queue.length && !room.players[queue[i].p]?.online) i++;
  const q = i < queue.length && question(used);
  if (!q) return net.set(root() + '/state', { ...s, phase: 'results', endsAt: 0 });
  await net.set(root() + '/state', { turnId: rid(), try: '0', phase: 'answer', hot: queue[i].p, ...q, i, queue, used: [...used, q.qid], endsAt: net.now() + 20000 });
}
export const autoRounds = n => n <= 2 ? 5 : n <= 6 ? 2 : 1;
export async function start() {
  const { room } = ctx(), names = Object.entries(room.players).sort((a, b) => a[1].joinedAt - b[1].joinedAt).map(x => x[0]);
  const rounds = room.meta.settings?.rounds || autoRounds(names.length);
  const queue = Array.from({ length: rounds }, (_, r) => names.map(p => ({ p, r }))).flat();
  await net.update(root(), { scores: null, results: null });
  await next(queue, 0, []);
  await net.set(root() + '/meta/status', 'playing');
}
async function score() {
  const { room, code } = ctx(), s = room.state;
  const all = await net.get(`secrets/${code}/${s.turnId}/${s.try}`) || {};
  const pick = all[s.hot]?.c, up = {};
  if (pick === undefined || !room.players[s.hot]?.online) up['results/' + s.turnId] = { hot: s.hot, skipped: true };
  else {
    const guesses = {}; let right = 0, wrong = 0;
    const add = (n, pts, used) => { const o = room.scores?.[n] || {}; up['scores/' + n] = { points: Math.max(0, (o.points || 0) + pts), ddUsed: !!(o.ddUsed || used) } };
    for (const n of Object.keys(room.players)) {
      if (n === s.hot) continue;
      const g = all[n]; if (!g) { guesses[n] = { c: -1, pts: 0 }; continue }
      const ok = g.c === pick, dd = g.dd && !room.scores?.[n]?.ddUsed, pts = dd ? (ok ? 4 : -2) : (ok ? 2 : 0);
      ok ? right++ : wrong++; guesses[n] = { c: g.c, pts }; add(n, pts, dd);
    }
    const split = right > 0 && wrong > 0; if (split) add(s.hot, 2);
    // Two players: a wrong guess earns the hot seat a point and an optional explanation.
    const duel = Object.keys(room.players).length === 2 && wrong === 1; if (duel) add(s.hot, 1);
    up['results/' + s.turnId] = { hot: s.hot, pick, guesses, split, duel };
  }
  await net.update(root(), up);
}
async function hostTick() {
  const { room, me } = ctx(), s = room.state;
  if (room.meta.host !== me || busy) return;
  busy = true;
  try {
    const res = room.results?.[s.turnId], late = net.now() >= s.endsAt;
    if (s.phase === 'answer') {
      const locks = room.locks?.[s.turnId]?.[s.try] || {};
      const all = Object.entries(room.players).filter(([, p]) => p.online).every(([n]) => locks[n]);
      if (room.skip?.[s.turnId] && s.try === '0') await net.set(root() + '/state', { ...s, try: '1', ...question(s.used), endsAt: net.now() + 20000 });
      else if (all || net.now() >= s.endsAt + 1200) await net.set(root() + '/state', { ...s, phase: 'reveal', endsAt: net.now() + 8000 });
    } else if (s.phase === 'reveal') {
      if (!res) await score();
      else if (late) res.split || res.duel ? await net.set(root() + '/state', { ...s, phase: 'defend', endsAt: net.now() + 20000 }) : await next(s.queue, s.i + 1, s.used);
    } else if (s.phase === 'defend' && (late || room.done?.[s.turnId])) await next(s.queue, s.i + 1, s.used);
  } catch (e) { console.error(e); toast('Game sync failed. Check the database rules.') }
  busy = false;
}
async function choose(c, dd, lock) {
  scene.react(c, lock ? 'love' : 'spark');
  const { code, me } = ctx(), s = ctx().room.state, path = `${code}/${s.turnId}/${s.try}`;
  const before = mine; mine = { c, dd, locked: lock }; drawn = ''; render();
  try {
    if (lock) await net.update('', { [`secrets/${path}/${me}`]: { c, dd }, [`rooms/${code}/locks/${s.turnId}/${s.try}/${me}`]: true });
    else await net.set(`secrets/${path}/${me}`, { c, dd });
  } catch (e) { mine = before; drawn = ''; render(); throw e }
}
const box = (cls, ...kids) => { const d = el('div', '', cls); d.append(...kids.filter(Boolean)); return d };
const player = (n, mood, note, size) => box('player', face(n, mood, size), el('b', n), note && el('small', note));
let shown = '';
export function render() {
  const { room, me, code } = ctx(), s = room?.state; if (!s) return;
  const host = room.meta.host === me, hot = s.hot === me, k = s.turnId + s.try;
  if (k !== key) {
    key = k; mine = {}; drawn = '';
    net.get(`secrets/${code}/${s.turnId}/${s.try}/${me}`).then(v => { if (v && key === k && mine.c === undefined) { mine = { ...v, locked: !!ctx().room?.locks?.[s.turnId]?.[s.try]?.[me] }; drawn = ''; render() } }).catch(() => { });
  }
  const res = room.results?.[s.turnId];
  const sig = JSON.stringify([s, res, room.locks?.[s.turnId], room.scores, room.players, host, mine]);
  setLooks(room.players);
  document.body.dataset.view = s.phase;
  if (auto) scene.setScene(s.phase === 'results' ? 0 : Math.floor(3 * s.i / s.queue.length));
  if (sig === drawn) return; drawn = sig;
  const star = s.phase === 'results' ? Object.keys(room.players).sort((a, b) => (room.scores?.[b]?.points || 0) - (room.scores?.[a]?.points || 0))[0] : s.hot;
  scene.setHero(lookOf(star), s.phase === 'answer' ? 'idle' : res?.skipped ? 'lose' : 'win');
  const out = [], add = (...e) => out.push(...e.filter(Boolean));
  const pts = n => room.scores?.[n]?.points || 0;
  const ranking = Object.keys(room.players).sort((a, b) => pts(b) - pts(a));
  const place = n => ranking.findIndex(m => pts(m) === pts(n)) + 1;
  const locks = room.locks?.[s.turnId]?.[s.try] || {};
  const open = s.phase === 'answer', locked = mine.locked || !!locks[me], used = room.scores?.[me]?.ddUsed;
  const stage = k + (open ? 'a' : 'r'), deal = stage !== shown; shown = stage; // animate cards only when they are first dealt
  if (s.phase === 'results') {
    const top = ranking.filter(n => place(n) === 1);
    add(el('h2', top.length > 1 ? `Tie: ${top.join(' and ')}` : `${top[0]} wins!`, 'title'));
    add(box('podium', ...ranking.slice(0, 3).map(n => box('step p' + Math.min(place(n), 3), player(n, place(n) === 1 ? 'win' : 'idle', pts(n) + ' points', place(n) === 1 ? 92 : 64), el('span', place(n) === 1 ? '🏆 1' : String(place(n)), 'rank')))));
    for (const n of ranking.slice(3)) add(box('line', face(n, 'idle', 36), el('b', `${place(n)}. ${n}`), el('span', pts(n) + ' points')));
    const all = Object.values(room.results || {});
    add(el('h2', 'Friendship map'));
    for (const n of ranking) {
      const c = {}; for (const r of all) if (!r.skipped && r.guesses?.[n]?.c === r.pick) c[r.hot] = (c[r.hot] || 0) + 1;
      const best = Math.max(0, ...Object.values(c));
      add(box('line', face(n, best ? 'win' : 'idle', 36), el('span', best ? `${n} knew ${Object.keys(c).filter(h => c[h] === best).join(' and ')} best: ${best} correct` : `${n} has no correct guesses yet`)));
    }
    add(host ? btn('Play again', () => net.update(root() + '/meta', { status: 'lobby' }), 'primary') : el('p', 'Waiting for the host to play again.', 'center'));
  } else {
    const up = s.queue[s.i + 1], reveal = !open && res && !res.skipped;
    add(box('hud', el('span', `Turn ${s.i + 1} of ${s.queue.length}`), el('span', up ? `Up next: ${up.p}` : 'Last turn')));
    const clock = el('b', '', 'clock'); clock.id = 'clock';
    add(box('stage', el('p', hot ? 'Your turn: answer honestly' : `Predict ${nameOf(s.hot)}’s answer`, 'role')),
      box('question', el('h2', s.text), box('timer', box('fuse', el('i', '')), clock)));
    if (!open && !res) add(el('p', 'Counting…', 'center'));
    else if (res?.skipped && !open) add(el('p', `${s.hot} didn’t answer, so this turn is skipped.`, 'center'));
    else {
      const cards = box('cards' + (deal ? ' deal' : ''), ...s.opts.map((o, i) => {
        const c = btn('', () => choose(i, !!mine.dd, false), 'opt', !open || locked);
        c.append(el('span', 'ABCD'[i], 'corner'), el('span', o, 'label'), el('span', '▲●■◆'[i], 'pip'));
        if (open) { c.setAttribute('aria-pressed', mine.c === i); if (mine.c === i) c.append(el('span', locked ? '🔒 Locked' : '✓ Your pick', 'tag')) }
        if (reveal) {
          if (res.pick === i) { c.classList.add('truth'); c.append(el('span', `✓ ${s.hot}’s pick`, 'tag')) }
          const here = Object.entries(res.guesses || {}).filter(([, v]) => v.c === i);
          c.append(box('pickers', ...here.map(([n, v]) => player(n, i === res.pick ? 'win' : 'lose', `${i === res.pick ? '✓' : '✗'} ${v.pts > 0 ? '+' : ''}${v.pts}`, 34))));
        }
        return c;
      }));
      add(cards);
    }
    if (open) {
      add(box('crowd', ...Object.keys(room.players).map(n => player(n, locks[n] ? 'locked' : 'wait', locks[n] ? '✓ Locked' : 'Thinking', 44))));
      const extra = !hot ? btn(used ? 'Double down used' : mine.dd ? '✓ Doubled: +4 or -2' : 'Double down x2', () => mine.c === undefined ? toast('Pick a card first.') : choose(mine.c, !mine.dd, false), mine.dd ? 'doubled' : '', locked || used)
        : s.try === '0' ? btn('Skip question', confirmSkip, '', locked) : null;
      add(box('actions', extra, btn(locked ? 'Locked in' : 'Lock in', () => choose(mine.c, !!mine.dd, true), 'primary', locked || mine.c === undefined)));
    } else if (reveal) {
      const g = Object.entries(res.guesses || {}), none = g.filter(([, v]) => v.c < 0).map(([n]) => n);
      add(el('p', `${g.filter(([, v]) => v.c === res.pick).length} of ${g.length} predicted ${s.hot}${res.split ? ` · ${s.hot} +2` : res.duel ? ` · ${s.hot} +1` : ''}`, 'sum'), none.length && el('p', 'No guess: ' + none.join(', '), 'center'));
      if (s.phase === 'defend') {
        add(el('h2', res.duel ? 'Want to explain? Optional' : 'Explain your choice!', 'title'));
        if (hot || host) add(btn(res.duel ? 'Next turn' : 'End early', () => host ? net.set(root() + '/state', { ...s, endsAt: 0 }) : net.set(`${root()}/done/${s.turnId}`, true), 'primary'))
      }
    }
  }
  const sc = $('game').querySelector('.scores'); if (s.phase !== 'results') { const d = el('details', '', 'scores'); d.open = sc?.open; d.append(el('summary', 'Scores'), ...ranking.map(n => box('line', face(n, 'idle', 32), el('b', n), el('span', String(pts(n)))))); out.push(d) }
  // Keep keyboard focus on the same control after a redraw, and tell screen readers about new phases.
  const at = [...$('game').querySelectorAll('button')].indexOf(document.activeElement);
  $('game').replaceChildren(...out);
  if (at >= 0) $('game').querySelectorAll('button')[at]?.focus({ preventScroll: true });
  const news = open ? `${hot ? 'Your turn' : 'Predict ' + s.hot}. ${s.text}` : $('game').querySelector('.sum')?.textContent || '';
  if (news && $('announce').textContent !== news) { $('announce').textContent = news; if (!open) scene.react() }
}
function confirmSkip() {
  const { me } = ctx(), s = ctx().room.state, b = [...$('game').querySelectorAll('button')].find(x => x.textContent === 'Skip question');
  if (b) b.replaceWith(btn('Tap again to skip this question', () => net.set(`${root()}/skip/${s.turnId}`, true)));
}
export function init(get) {
  ctx = get;
  document.addEventListener('keydown', e => { // desktop: A to D or 1 to 4 picks an answer
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const i = Math.max('abcd'.indexOf(e.key.toLowerCase()), '1234'.indexOf(e.key));
    if (e.key.length === 1 && i >= 0 && !$('game').hidden) $('game').querySelectorAll('.opt:not([disabled])')[i]?.click();
  });
  setInterval(() => {
    const { room } = ctx(); if (!room?.state || room.meta.status !== 'playing') return;
    const s = room.state, c = $('clock');
    if (c && s.phase !== 'results') { const t = Math.max(0, Math.ceil((s.endsAt - net.now()) / 1000)); const low = t <= 5 && s.phase === 'answer'; c.textContent = low ? `${t} s Hurry!` : `${t} s`; c.parentNode.classList.toggle('low', low); c.parentNode.querySelector('i').style.width = Math.min(100, t / (s.phase === 'reveal' ? 8 : 20) * 100) + '%' }
    hostTick();
  }, 500);
}
