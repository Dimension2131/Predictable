// Each username gets its own drawn character. Moods: idle, wait, locked, win, lose.
const INK = '#1c1a2e', FILL = ['#ffc94a', '#ff8a70', '#6fe0b0', '#86c8ff', '#c9a8ff', '#ff9fc4'];
const HEAD = ['M50 8C78 8 92 28 92 54S76 94 50 94 8 80 8 54 22 8 50 8Z', 'M22 12H78Q92 12 92 28V76Q92 92 76 92H24Q8 92 8 76V28Q8 12 22 12Z', 'M50 6C70 6 94 52 94 70S74 94 50 94 6 88 6 70 30 6 50 6Z', 'M50 7 90 30V72L50 95 10 72V30Z'];
const TOP = ['M50 9C46 0 58-3 60 3', 'M36 12 42 1 50 10 58 1 64 12', 'M20 18 14 4 34 12M80 18 86 4 66 12', ''];
const path = (d, fill = 'none', w = 5) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export function face(name, mood = 'idle', size = 48) {
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const eye = (x, y = 47) => `<circle cx="${x}" cy="${y}" r="${h % 2 ? 7 : 5.5}" fill="${INK}"/><circle cx="${x + 2}" cy="${y - 2}" r="2" fill="#fff"/>`;
  const m = {
    idle: eye(35) + eye(65) + path('M38 66Q50 76 62 66'), wait: eye(37, 43) + eye(67, 43) + path('M43 69H57'),
    locked: path('M27 47Q35 55 43 47M57 47Q65 55 73 47M40 68Q54 76 64 63'),
    win: path('M27 50Q35 39 43 50M57 50Q65 39 73 50') + path('M34 62Q50 88 66 62Z', '#fff'),
    lose: eye(35, 49) + eye(65, 49) + path('M27 36 41 40M73 36 59 40M39 73Q50 63 61 73')
  }[mood];
  const s = document.createElement('span'); s.className = 'face'; s.style.width = s.style.height = size + 'px'; s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg viewBox="-3 -6 106 106">${path(TOP[(h >>> 4) % 4])}${path(HEAD[(h >>> 2) % 4], FILL[(h >>> 6) % 6])}${m}</svg>`;
  return s;
}
