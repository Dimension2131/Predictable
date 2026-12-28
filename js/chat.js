import * as net from './net.js';
const $ = id => document.getElementById(id);
let ctx, seen = new Set(), room0 = '', unread = 0;
const log = () => $('log'), atBottom = () => log().scrollHeight - log().scrollTop - log().clientHeight < 30;
const toEnd = () => { log().scrollTop = log().scrollHeight; unread = 0; $('unread').hidden = true };

export function render() {
  const { room, code, me } = ctx(); $('chat').hidden = !room; if (!room) return;
  if (code !== room0) { room0 = code; seen = new Set(); log().replaceChildren(); unread = 0; $('unread').hidden = true }
  const closed = room.meta.status === 'playing' && room.state?.phase === 'answer';
  $('closed').hidden = !closed; $('open').hidden = closed;
  const all = Object.entries(room.chat || {}).sort((a, b) => a[1].t - b[1].t);
  if (room.meta.host === me) for (const [id] of all.slice(0, -50)) net.set(`rooms/${code}/chat/${id}`, null).catch(() => { });
  const stick = atBottom();
  for (const [id, m] of all) {
    if (seen.has(id)) continue; seen.add(id);
    const p = document.createElement('p'), who = document.createElement('b'), time = document.createElement('small');
    who.textContent = m.name; who.className = 'who c' + (room.players[m.name]?.seat ?? 0) % 4;
    time.textContent = new Date(m.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    p.append(who, ' ' + m.text + ' ', time); log().append(p);
    if (!stick && m.name !== me) unread++;
  }
  while (log().children.length > 50) log().firstChild.remove();
  $('empty').hidden = all.length > 0;
  if (stick) toEnd(); else if (unread) { $('unread').hidden = false; $('unread').textContent = `${unread} new ↓` }
}
function typed() { const n = $('msg').value.length; $('left').textContent = `${n}/200`; $('send').disabled = !$('msg').value.trim() }
export function init(get) {
  ctx = get; $('msg').oninput = typed; $('unread').onclick = toEnd; log().onscroll = () => { if (atBottom()) { unread = 0; $('unread').hidden = true } };
  $('say').onsubmit = async e => {
    e.preventDefault();
    const { code, me } = ctx(), text = $('msg').value.trim().slice(0, 200); if (!text) return;
    const id = net.now().toString(36) + Math.random().toString(36).slice(2, 6);
    $('msg').value = ''; typed();
    try { await net.update('rooms/' + code, { ['chat/' + id]: { name: me, text, t: net.stamp() }, ['chatAt/' + me]: { at: net.stamp(), id } }); toEnd() }
    catch { $('msg').value = text; typed(); $('toast').textContent = 'Message not sent. Wait a second and try again.'; setTimeout(() => $('toast').textContent = '', 3000) }
  };
}
