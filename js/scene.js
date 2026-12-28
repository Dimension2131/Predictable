// Animated pixel scenery, drawn from scratch on a 130x300 canvas.
import { drawSlime } from './slime.js';
let g, hero = [0, 0, 0, 0, 0], mood = 'idle';
let W = 130, pos = 0, target = 0, jumped = -9999, burst = '';
const H = 150, HZ = 102;
const oval = (c, cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - y * y / (ry + .5) ** 2)); c.fillStyle = col; c.fillRect(cx - w, cy + y, w * 2, 1) } };
const buddy = document.createElement('canvas'); buddy.width = buddy.height = 44;
const bx = buddy.getContext('2d', { willReadFrequently: true });
const P = [{ sky: ['#1f63a8', '#2f86c4', '#4aa6d8', '#7cc8e8'], cl: ['#f4fbfa', '#cfe6ee', '#94bfdc'], hill: ['#5ca3b4', '#3f8a78'], leaf: ['#14402f', '#1f6a3a', '#3d9a3f', '#86cc48'], grass: ['#2f8a34', '#56b23c', '#a8dc4c'], dirt: ['#5a3624', '#43281c', '#7a4c30'], bit: '#e8564a' },
{ sky: ['#5b3d7e', '#8d5592', '#c9759c', '#f4a9a0'], cl: ['#ffd9cf', '#e9a3b4', '#a8709c'], hill: ['#8b5f92', '#5d4274'], leaf: ['#2c1b45', '#66275f', '#a83b78', '#ee7aa4'], grass: ['#35325c', '#564c7c', '#a87ca4'], dirt: ['#33243c', '#261a30', '#4c3854'], bit: '#ff9fbe' },
{ sky: ['#140f2b', '#231a40', '#3a2a58', '#b9557c'], cl: ['#5a4a78', '#3d3260', '#2a2248'], hill: ['#2d6a72', '#1d3f50'], leaf: ['#0b1a24', '#12303a', '#1d4a50', '#3a7a70'], grass: ['#123238', '#1d4c4a', '#4a8a78'], dirt: ['#1a1a28', '#11111c', '#2a2a3c'], bit: '#7fe0c8' }];
let seed, scene = 0, land, clouds;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h) };
function blob(c, cx, cy, r, col) { for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y) | 0; px(c, cx - w, cy + y, col, w * 2 + 1) } }
function layer() { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')] }
function tree(c, p, x, top, dir) {
  px(c, x - 3, top + 18, '#3a2418', 7, HZ - top - 16); px(c, x - 3, top + 18, '#6b4226', 2, HZ - top - 16);
  for (let i = 0; i < 9; i++)px(c, x + dir * i, top + 40 - i, '#3a2418', 3, 2);
  const pts = Array.from({ length: 46 }, () => [x + (rnd() - .5) * 40 + dir * 4, top + rnd() * 32, 4 + rnd() * 5 | 0]);
  for (const [a, b, r] of pts) blob(c, a, b + 3, r, p.leaf[0]);
  for (const [a, b, r] of pts) blob(c, a, b, r - 1, p.leaf[1]);
  for (const [a, b, r] of pts) if (rnd() < .6) blob(c, a - 1, b - 2, r - 3, p.leaf[2]);
  for (let i = 0; i < 150; i++) { const [a, b, r] = pts[rnd() * 46 | 0]; px(c, a + (rnd() - .7) * r * 1.4, b - rnd() * r, p.leaf[rnd() < .4 ? 3 : 2], 2, 1) }
}
const WIN = [[52, 52], [53, 61], [64, 38], [64, 47], [60, 59], [70, 59], [77, 50], [77, 60], [65, 66]];
function castle(c) {
  const wall = '#3b2a5c', lit = '#59407a', roof = '#261a44';
  for (let y = 64; y < HZ; y++) { const w = 24 + (y - 64) * 1.5 + rnd() * 3 | 0; px(c, 66 - w, y, '#4a3470', w * 2, 1) }
  const tower = (x, top, w) => { px(c, x, top, wall, w, 68 - top); px(c, x, top, lit, 2, 68 - top); for (let i = 0; i <= w / 2 + 1; i++)px(c, x - 1 + i, top - i * 2, roof, w + 2 - i * 2, 2) };
  const block = (x, y, w, h) => { px(c, x, y, wall, w, h); px(c, x, y, lit, w, 1); for (let i = 0; i < w; i += 4)px(c, x + i, y - 2, wall, 2, 2) };
  block(46, 56, 40, 12); tower(50, 46, 7); tower(75, 44, 7); block(56, 50, 20, 18); tower(61, 34, 9); tower(43, 56, 5); tower(84, 54, 5);
  px(c, 65, 19, roof, 1, 6); px(c, 66, 19, '#ee7aa4', 5, 3);
  px(c, 63, 62, roof, 6, 6); px(c, 64, 61, roof, 4, 1);
}
function build() {
  const p = P[scene]; seed = 7; let c;
  [clouds, c] = layer();
  for (const [x, y, s] of [[18, 20, 1], [78, 12, .6], [104, 42, 1.1], [50, 52, .7], [160, 26, .9], [214, 44, .8], [272, 18, 1]]) {
    const b = Array.from({ length: 11 }, (_, i) => [x + (i - 5) * 3.4 * s + rnd() * 3, y - Math.sin(i / 10 * Math.PI) * 7 * s + rnd() * 3, (3 + Math.sin(i / 10 * Math.PI) * 5) * s | 0]);
    for (const [a, q, r] of b) blob(c, a, q + 2, r, p.cl[2]); for (const [a, q, r] of b) blob(c, a, q, r, p.cl[1]); for (const [a, q, r] of b) blob(c, a - 1, q - 2, r - 2, p.cl[0]);
    c.clearRect(x - 30, y + 6 * s, 60, 14); px(c, x - 16 * s, y + 6 * s - 2, p.cl[2], 32 * s, 2);
  }
  [land, c] = layer();
  const ridge = (col, base, amp, len, off) => { for (let x = 0; x < W; x++) { const y = base + Math.sin(x / len + off) * amp + rnd() * 2 | 0; px(c, x, y, col, 1, HZ - y) } };
  ridge(p.hill[0], 72, 7, 13, 0);
  if (scene == 1) { c.save(); c.translate((W >> 1) - 65, 0); castle(c); c.restore() }
  ridge(p.hill[1], scene == 1 ? 89 : 86, 4, 9, 2);
  tree(c, p, 12, 34, 1); tree(c, p, W - (scene == 1 ? 8 : 12), 40, -1);
  for (let i = 0; i < 60; i++) { const x = rnd() * W, left = x < 40 || x > W - 40; if (left) blob(c, x, HZ - 3 - rnd() * 4, 2 + rnd() * 3 | 0, p.leaf[1 + (rnd() * 2 | 0)]) }
  px(c, 0, HZ, p.grass[1], W, 9); px(c, 0, HZ + 7, p.grass[0], W, 5);
  for (let i = 0; i < 420; i++) { const x = rnd() * W, y = HZ + rnd() * 8 - 2; px(c, x, y, p.grass[rnd() * 3 | 0], 1, 2 + rnd() * 2 | 0) }
  for (let i = 0; i < 14; i++) { const x = rnd() * W, y = HZ + 1 + rnd() * 6; px(c, x, y, p.bit, 2, 2); px(c, x, y + 2, p.grass[0]) }
  px(c, 0, HZ + 11, p.dirt[0], W, H);
  for (let x = 0; x < W; x += 3)px(c, x, HZ + 10, p.grass[0], 2, 1 + rnd() * 4 | 0);
  for (let i = 0; i < 900; i++) { const y = HZ + 14 + rnd() * (H - HZ); px(c, rnd() * W, y, p.dirt[rnd() < .6 ? 1 : 2], 2 + rnd() * 3 | 0, 1 + rnd() * 2 | 0) }
}
// storm shelter: a striped tarp on two poles
const roofY = x => 54 + Math.abs(x - 65) * .3 | 0;
function tent() {
  for (const x of [27, 101]) { px(g, x, roofY(x), '#3a2418', 3, HZ + 6 - roofY(x)); px(g, x, roofY(x), '#8a5f34', 1, HZ + 6 - roofY(x)) }
  for (let x = 22; x < 109; x++) { const y = roofY(x), a = (x / 9 | 0) % 2; px(g, x, y, '#24162e'); px(g, x, y + 1, a ? '#b9557c' : '#d9c58a', 1, 6); px(g, x, y + 7, a ? '#7d3458' : '#a8935c', 1, 2 + (x % 9 > 2 && x % 9 < 7 ? 2 : 0)) }
}
const DROPS = Array.from({ length: 260 }, () => [Math.random(), Math.random() * (HZ + 8), 65 + Math.random() * 25]);
function draw(t) {
  const p = P[scene], s = t / 1000;
  p.sky.forEach((col, i) => { const y = i * 26; px(g, 0, y, col, W, i == 3 ? H - y : 26); if (i) for (let x = 0; x < W; x += 2) { px(g, x + 1, y - 2, col); px(g, x, y - 1, col) } });
  if (scene == 1) blob(g, 40, 66, 9, '#ffe2b8');
  if (scene == 2 && s % 5 < .18) { g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(58, 0);[[52, 22], [62, 30], [54, 52], [60, 60], [55, 80]].forEach(a => g.lineTo(...a)); g.stroke(); px(g, 0, 0, '#ffffff30', W, HZ) }
  const o = (s * 2.5) % W | 0; g.drawImage(clouds, o, 0); g.drawImage(clouds, o - W, 0); g.drawImage(land, 0, 0);
  const bob = (s * 2 | 0) % 2;
  if (scene == 2) {
    const gust = Math.max(0, Math.sin(s * .7)) ** 3; // a few seconds of wind, then calm
    const dx = (W >> 1) - 65;
    for (let i = 0; i < Math.min(DROPS.length, W * .9); i++) {
      const [x0, y0, v] = DROPS[i], y = (y0 + s * v) % (HZ + 8) - 6, x = (x0 * W + y * gust * .8 + s * 3) % W | 0;
      if (x > 21 + dx && x < 109 + dx && y + 5 > roofY(x - dx)) { if (i % 4 == 0) { const f = (s * 6 + i) % 2 | 0; px(g, x - 1 - f, roofY(x - dx) - 1 - f, '#a8d8ff'); px(g, x + 1 + f, roofY(x - dx) - 1 - f, '#a8d8ff') } continue }
      for (let k = 0; k < 5; k++)px(g, x + (k * gust * .8 | 0), y + k, '#a8d8ff99');
      if (y > HZ - 3) px(g, x - 2, HZ + 4, '#a8d8ff99', 5, 1);
    }
    if (gust > .25) for (let i = 0; i < 7; i++)px(g, (i * 41 + s * 70) % W, 30 + (i * 29) % 65 + Math.sin(s * 5 + i) * 3, p.leaf[3], 3, 1);
    g.save(); g.translate(dx, 0);
    for (const x of [22, 108]) { px(g, x, roofY(x) + 10 + (s * 45) % 30, '#a8d8ff', 1, 3) }
    oval(g, 89, HZ, 13, 11, '#ff9a3c22'); px(g, 82, HZ + 4, '#5a3624', 14, 3);
    for (let i = 0; i < 5; i++) { const h = 6 + ((Math.sin(s * 9 + i * 2) + 1) * 3 | 0) - Math.abs(i - 2) * 2; px(g, 83 + i * 2 + (Math.max(0, Math.sin(s * .7)) ** 3 * h / 3 | 0), HZ + 4 - h, '#f0542c', 3, h); px(g, 84 + i * 2, HZ + 4 - (h >> 1), '#ffd45c', 1, h >> 1) }
    tent(); g.restore();
  } else for (let i = 0; i < 9; i++) { const y = 30 + (i * 23 + s * (7 + i % 3 * 2)) % 75, x = (i * 31 + Math.sin(s + i) * 7 + W) % W; px(g, x, y, scene ? p.bit : p.leaf[3], 2, 1) }
  if (scene == 1) WIN.forEach(([x, y], i) => px(g, x + (W >> 1) - 65, y, (s * 2 + i * 3 | 0) % 11 ? '#ffd45c' : '#c58420', 2, 3));
  // The slime slides towards the answer you picked and hops when something happens.
  pos += (target - pos) * .18;
  const age = (t - jumped) / 600, up = age < 1 ? Math.abs(Math.sin(age * Math.PI * 2)) * (1 - age) * 18 : mood === 'win' ? bob * 2 : 0;
  const cx = (W >> 1) - (scene == 2 ? 7 : 0) + Math.round(pos);
  g.fillStyle = '#0005'; g.fillRect(cx - 14, HZ + 6, 30, 3);
  drawSlime(bx, hero, mood, s); g.drawImage(buddy, cx - 22, Math.round(HZ - 34 - up));
  if (age < 1.6) for (let i = 0; i < 6; i++) {
    const x = cx + Math.cos(i * 1.05) * (14 + age * 12), y = HZ - 18 + Math.sin(i * 1.05) * (10 + age * 8) - age * 10;
    if (burst === 'love') { px(g, x - 2, y, '#ff6f91', 2, 2); px(g, x + 1, y, '#ff6f91', 2, 2); px(g, x - 1, y + 2, '#ff6f91', 3, 1); px(g, x, y + 3, '#ff6f91') }
    else { px(g, x, y - 2, '#ffd45c', 1, 5); px(g, x - 2, y, '#ffd45c', 5, 1) }
  }
}
export function react(choice, kind = 'spark') {
  if (still) return;
  if (choice !== undefined) target = (choice - 1.5) * 9;
  jumped = now; burst = kind;
}
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let now = 600; function loop(t) { now = still ? 600 : t; if (g && !document.hidden && !paused) draw(now); if (!still) setTimeout(() => requestAnimationFrame(loop), 40) }
export function setScene(n) { if (n !== scene || !land) { scene = n; if (!g) return; build(); if ((still || paused) && g) draw(600) } }
export function setHero(look, m = 'idle') { hero = look; mood = m; if ((still || paused) && g) draw(600) }
export let paused = false;
export function setPaused(v) { paused = v; if (v && g) draw(600) }
export function start(canvas) {
  // The canvas fills its box: the pixel width follows the box's shape.
  const fit = () => {
    const b = canvas.getBoundingClientRect(); if (!b.height) return; const w = Math.min(300, Math.max(110, Math.round(128 * b.width / b.height)));
    if (w !== W || !g) { W = w; canvas.width = W; canvas.height = 128; g = canvas.getContext('2d'); g.imageSmoothingEnabled = false; build(); if (still || paused) draw(600) }
  };
  new ResizeObserver(fit).observe(canvas); fit();
  canvas.onclick = () => react(undefined, 'love');
  requestAnimationFrame(loop);
}
