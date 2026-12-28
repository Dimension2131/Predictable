// The host's own questions. They stay in this browser and are never uploaded as a list.
let text = '';
try { text = localStorage.getItem('p.custom') || '' } catch { }
export const raw = () => text;
export const kept = () => { try { return localStorage.getItem('p.custom') !== null } catch { return false } };
export function save(value, keep) {
  text = value; try { keep && value.trim() ? localStorage.setItem('p.custom', value) : localStorage.removeItem('p.custom') } catch { }
}
// One per line: Question | option | option (2 to 4). A question alone uses players’ names.
export const parse = (value = text) => value.split('\n').slice(0, 300).map(line => {
  const [q, ...o] = line.split('|').map(x => x.trim()).filter(Boolean);
  if (!q || o.length === 1 || o.length > 4) return null;
  return { id: 'c:' + q.slice(0, 120), pack: 'custom', text: q.slice(0, 120), opts: o.map(x => x.slice(0, 40)) };
}).filter(Boolean);
export const usable = players => parse().filter(q => q.opts.length || players >= 4);
