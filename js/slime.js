// Original slime mascot. A look is [colour, hat, eyes, face, neck]. Add unlockable gear to these lists.
export const PARTS = ['Colour', 'Hat', 'Eyes', 'Face', 'Neck'];
const SKIN = [['Mint', '#58c99a', '#2f9372', '#c4f2da'], ['Berry', '#e8668a', '#b83f68', '#ffc2cf'], ['Sun', '#f6c043', '#c58420', '#ffeaa6'], ['Plum', '#a17fe0', '#6f50ab', '#ddccff'], ['Sky', '#6cb0f2', '#3f74c0', '#cbe6ff'], ['Tangerine', '#f58a3c', '#bb5a1c', '#ffd0a6'], ['Snow', '#e4ecf5', '#9fb0c8', '#ffffff'], ['Slate', '#7d88a8', '#4c5474', '#b9c2da'], ['Cherry', '#e0483f', '#9c2622', '#ffa59c'], ['Lime', '#a9d63c', '#6f961f', '#e2f5a0']];
export const LISTS = [SKIN.map(s => s[0]), ['No hat', 'Wizard hat', 'Crown', 'Cap', 'Sprout', 'Headphones', 'Party hat', 'Chef hat', 'Pirate hat', 'Halo', 'Ribbon'], ['Bright', 'Sleepy', 'Dots', 'Starry', 'Winking'], ['Nothing', 'Glasses', 'Shades', 'Eyepatch', 'Moustache'], ['Nothing', 'Scarf', 'Bow tie', 'Medal', 'Cape', 'Bell']];
const INK = '#24162e', GOLD = '#ffd45c', RED = '#d8452f';
const px = (c, x, y, col, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w, h) };
const oval = (c, cx, cy, rx, ry, col) => { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - y * y / (ry + .5) ** 2)); px(c, cx - w, cy + y, col, w * 2, 1) } };
const HATS = [null,
  c => { for (let i = 0; i < 15; i++) { const w = 2 + i; px(c, 18 - w / 2 + (i < 5 ? (5 - i) / 2 : 0), 3 + i, '#4a3a9a', w, 1) } px(c, 7, 18, '#32256e', 22, 3); px(c, 11, 16, GOLD, 14, 2); px(c, 17, 9, GOLD, 2, 4); px(c, 16, 10, GOLD, 4, 2) },
  c => { px(c, 11, 13, GOLD, 14, 6); for (const x of [11, 17, 23]) px(c, x, 9, GOLD, 2, 4); px(c, 11, 17, '#c58420', 14, 2); px(c, 17, 14, RED, 2, 3) },
  c => { oval(c, 18, 17, 9, 4, RED); px(c, 8, 18, '#a52f25', 27, 3); px(c, 16, 12, '#fff', 4, 2) },
  c => { px(c, 17, 11, '#2f8a34', 2, 7); oval(c, 13, 10, 4, 2, '#56b23c'); oval(c, 23, 8, 4, 2, '#86cc48') },
  c => { px(c, 9, 13, INK, 18, 3); px(c, 6, 15, INK, 4, 8); px(c, 26, 15, INK, 4, 8); px(c, 3, 21, RED, 5, 9); px(c, 28, 21, RED, 5, 9) },
  c => { for (let i = 0; i < 14; i++)px(c, 18 - i / 2, 4 + i, (i / 3 | 0) % 2 ? '#6cb0f2' : '#e8668a', i + 1, 1); oval(c, 18, 3, 2, 2, GOLD) },
  c => { for (const x of [13, 18, 23]) oval(c, x, 9, 5, 4, '#fff'); px(c, 11, 11, '#fff', 14, 8); px(c, 11, 16, '#b9c2da', 14, 1) },
  c => { oval(c, 18, 14, 9, 5, INK); px(c, 5, 17, INK, 26, 3); px(c, 5, 17, GOLD, 26, 1); px(c, 16, 11, '#fff', 4, 3); px(c, 15, 15, '#fff', 6, 1) },
  c => { px(c, 10, 8, GOLD, 16, 2); px(c, 8, 10, GOLD, 3, 2); px(c, 25, 10, GOLD, 3, 2); px(c, 10, 12, GOLD, 16, 2) },
  c => { oval(c, 22, 15, 4, 3, '#ff8fbe'); oval(c, 32, 15, 4, 3, '#ff8fbe'); oval(c, 27, 16, 2, 2, '#c94f86') }];

export function drawSlime(c, look, mood = 'idle', s = 1) {
  const [co = 0, hat = 0, eyes = 0, fc = 0, neck = 0] = look, [, main, dark, light] = SKIN[co] || SKIN[0];
  const happy = mood === 'win' || mood === 'locked', q = happy ? 0 : Math.round(Math.sin(s * 3)), top = 17 + q, rx = 15 + q, ey = 27 + q;
  c.clearRect(0, 0, 44, 44);
  if (neck === 4) { oval(c, 22, 34, 19, 8, '#8a2440'); px(c, 3, 34, '#8a2440', 38, 8) } // cape sits behind
  const dome = (cx, y0, w, col) => { for (let y = y0; y <= (col === dark ? 41 : 39); y++) { const t = (y - y0) / ((col === dark ? 41 : 39) - y0), k = t < .7 ? Math.sqrt(1 - ((.7 - t) / .7) ** 2) : 1 - ((t - .7) / .3) ** 2 * .2; const h = Math.max(2, Math.round(w * k)); px(c, cx - h, y, col, h * 2, 1) } };
  dome(22, top, rx, dark); dome(21, top + 1, rx - 2, main);
  oval(c, 22, 37, 9, 2, light); px(c, 12, top + 5, light, 3, 4); px(c, 13, top + 4, light, 4, 2); oval(c, 31, 34, 2, 2, light);
  if (!hat) { px(c, 21, top - 2, main, 4, 2); px(c, 23, top - 4, main, 3, 2) }
  const blink = s % 3.4 < .14;
  [14, 25].forEach((x, i) => {
    if (happy) { px(c, x, ey + 2, INK, 1, 2); px(c, x + 1, ey, INK, 3, 2); px(c, x + 4, ey + 2, INK, 1, 2) }
    else if (blink || (eyes === 4 && i)) px(c, x, ey + 2, INK, 5, 1);
    else if (eyes === 1) { px(c, x, ey + 1, INK, 5, 1); px(c, x + 1, ey + 2, INK, 3, 3) }
    else if (eyes === 2) px(c, x + 1, ey + 1, INK, 3, 3);
    else { px(c, x, ey, INK, 5, 6); px(c, x + 1, ey + 1, '#fff', 2, 2); px(c, x + 3, ey + 4, '#fff'); if (eyes === 3) { px(c, x + 2, ey, GOLD, 1, 5); px(c, x, ey + 2, GOLD, 5, 1) } }
  });
  px(c, 10, ey + 6, '#ff8f9c', 3, 2); px(c, 31, ey + 6, '#ff8f9c', 3, 2);
  if (mood === 'lose') { px(c, 20, ey + 7, INK, 4, 1); px(c, 19, ey + 8, INK); px(c, 24, ey + 8, INK) } else px(c, 20, ey + 6, INK, 4, happy ? 3 : 1);
  if (fc === 1) { for (const x of [13, 24]) { px(c, x, ey - 1, INK, 7, 1); px(c, x, ey + 6, INK, 7, 1); px(c, x, ey, INK, 1, 6); px(c, x + 6, ey, INK, 1, 6) } px(c, 20, ey + 1, INK, 4, 1) }
  if (fc === 2) { px(c, 12, ey, INK, 9, 5); px(c, 23, ey, INK, 9, 5); px(c, 21, ey + 1, INK, 2, 1); px(c, 14, ey + 1, '#8fd0ff', 2, 1); px(c, 25, ey + 1, '#8fd0ff', 2, 1) }
  if (fc === 3) { oval(c, 27, ey + 2, 4, 3, INK); for (let i = 0; i < 22; i++)px(c, 11 + i, ey - 6 + i / 3, INK) }
  if (fc === 4) { px(c, 15, ey + 5, '#4a2c1c', 6, 2); px(c, 23, ey + 5, '#4a2c1c', 6, 2); px(c, 13, ey + 4, '#4a2c1c', 2, 2); px(c, 29, ey + 4, '#4a2c1c', 2, 2) }
  if (neck === 1) { px(c, 9, 36, RED, 26, 3); px(c, 9, 36, '#f4775a', 26, 1); px(c, 28, 39, RED, 4, 4) }
  if (neck === 2) { px(c, 16, 35, RED, 4, 6); px(c, 24, 35, RED, 4, 6); px(c, 20, 37, '#f4775a', 4, 3) }
  if (neck === 3) { px(c, 17, 34, '#3f74c0', 2, 3); px(c, 25, 34, '#3f74c0', 2, 3); oval(c, 22, 39, 3, 3, GOLD) }
  if (neck === 5) { px(c, 10, 35, RED, 24, 2); oval(c, 22, 39, 3, 3, GOLD); px(c, 21, 40, INK, 2, 2) }
  if (HATS[hat]) { c.save(); c.translate(4, q - 1); HATS[hat](c); c.restore() }
  const d = c.getImageData(0, 0, 44, 44).data, on = (x, y) => x >= 0 && x < 44 && y >= 0 && y < 44 && d[(y * 44 + x) * 4 + 3] > 0;
  for (let y = 0; y < 44; y++)for (let x = 0; x < 44; x++)if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) px(c, x, y, INK);
}
let looks = {};
export const parse = v => String(v ?? '').split(',').map((n, i) => Math.min(Math.abs(n | 0), LISTS[i]?.length - 1 || 0));
export function lookOf(name) {
  if (looks[name] !== undefined) return parse(looks[name]);
  let h = 0; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return [h % 10, 0, 0, 0, 0];
}
export const setLooks = players => { for (const [n, p] of Object.entries(players || {})) p.look === undefined ? delete looks[n] : looks[n] = p.look };
export function face(name, mood = 'idle', size = 48, look = lookOf(name)) {
  const e = document.createElement('canvas'); e.width = e.height = 44; e.className = 'face ' + mood; e.setAttribute('aria-hidden', 'true');
  e.style.width = e.style.height = size * 1.15 + 'px'; drawSlime(e.getContext('2d', { willReadFrequently: true }), look, mood); return e;
}
