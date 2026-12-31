// Small moving pictures for the light screens on the buildings. One cell = one lamp.
// Each show draws with p(x, y, colour). f = picture number (5 each second), w x h = number of lamps, n = number of the screen.
import { blockCells, textCells } from '../dots.js';
import { mod } from '../util.js';

const C = { r: '#ff3348', y: '#ffc24a', g: '#36f08c', c: '#4fdcff', p: '#ff6fae', w: '#fff6e0', b: '#4a7dff', v: '#b07bff', o: '#ff8a3c', k: '#0a0c18', n: '#a86c48', s: '#ffd9b8' };
const hue = (k, l = 60) => `hsl(${Math.round(mod(k, 1) * 360)} 95% ${l}%)`, rnd = (x) => { const q = Math.sin(x * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); };
const A = {
  heart: ['.rr...rr.', 'rprr.rrrr', 'rrrrrrrrr', 'rrrrrrrrr', '.rrrrrrr.', '..rrrrr..', '...rrr...', '....r....'],
  tree: ['......y......', '.....yyy.....', '......y......', '.....ggg.....', '....grggg....', '...ggggygg...', '.....ggg.....', '...gyggggg...', '..gggggrggg..', '.grggyggggyg.', '...ggggggg...', '..gyggggrgg..', '.ggggrggggyg.', 'grgggggyggggr', '.....nnn.....', '.....nnn.....'],
  lantern: ['.....y.....', '...yyyyy...', '..rroyorr..', '.rrroyorrr.', '.rrroyorrr.', '.rrroyorrr.', '.rrroyorrr.', '..rroyorr..', '...yyyyy...', '.....y.....', '....y.y....', '....y.y....'],
  goat: ['..yy.....yy..', '.y..y...y..y.', '.y.wwwwwww.y.', '..wwwwwwwww..', 'pwwwwwwwwwwwp', '.wwkwwwwwkww.', '.wwkwwwwwkww.', '..wwwwwwwww..', '..rwwpppwwr..', '...wwwkwww...', '....wwwww....', '.....www.....'],
  goatWink: ['..yy.....yy..', '.y..y...y..y.', '.y.wwwwwww.y.', '..wwwwwwwww..', 'pwwwwwwwwwwwp', '.wwwwwwwwwww.', '.wkkkwwwkkkw.', '..wwwwwwwww..', '..rwwpppwwr..', '...wkkkwww...', '....wwwww....', '.....www.....'],
  glass: ['w...w', 'wyyyw', 'wyyyw', 'wyyyw', '.wyw.', '..w..', '..w..', '.www.'],
  ferry: ['........hh.......', '........ww.......', '...ggg..rr..ggg..', '...wyw..ww..wyw..', '.wwwwwwwwwwwwwww.', '.wyywyywyywyywyw.', '.wwwwwwwwwwwwwww.', 'ggggggggggggggggg', '.ggggggggggggggg.'],
  snowman: ['..bbbbb..', '..bbbbb..', '.rrrrrrr.', '..wwwww..', '..wkwkw..', '..wwoww..', '..wwwww..', '.ggggggg.', '.wwwkwgw.', 'wwwwwwgww', 'wwwwkwwww', 'wwwwwwwww', '.wwwwwww.'],
  gift: ['..yy...yy..', '.y..y.y..y.', '..yyyyyyy..', 'rrrrryrrrrr', 'rrrrryrrrrr', '.rrrryrrrr.', '.yyyyyyyyy.', '.rrrryrrrr.', '.rrrryrrrr.', '.rrrryrrrr.'],
  bell: ['....r....', '..rrrrr..', '....y....', '...yyy...', '..yyyyy..', '..ywyyy..', '..ywyyy..', '.yyyyyyy.', 'yyyyyyyyy', '....o....'],
  face: ['...yyyyy...', '.yyyyyyyyy.', '.yyyyyyyyy.', 'yyykyyykyyy', 'yyykyyykyyy', 'yyyyyyyyyyy', 'yykyyyyykyy', 'ypykkkkkypy', '.yyyyyyyyy.', '.yyyyyyyyy.', '...yyyyy...'],
  faceWink: ['...yyyyy...', '.yyyyyyyyy.', '.yyyyyyyyy.', 'yyykyyyyyyy', 'yyykyykkkyy', 'yyyyyyyyyyy', 'yykyyyyykyy', 'ypykrrrkypy', '.yyykrkyyy.', '.yyyyyyyyy.', '...yyyyy...'],
  star: ['.....y.....', '.....y.....', '....yyy....', 'yyyyyyyyyyy', '..yyyyyyy..', '...yyyyy...', '...yyyyy...', '..yyy.yyy..', '..y.....y..'],
};
// Put a picture on the screen. A tall screen gets up to 3 copies, one over the other.
function sprite(p, w, h, name, { dx = () => 0, dy = () => 0, size = 1, copies = 3, pick } = {}) {
  const R = A[name], sw = R[0].length, sh = R.length, k = Math.max(1, Math.floor(Math.min((w * 0.96) / sw, (h * 0.96) / sh))), z = Math.max(1, k - (size < 1 ? 1 : 0)), n = Math.max(1, Math.min(copies, Math.floor(h / (sh * k + 3))));
  for (let i = 0; i < n; i++) {
    const rows = pick ? A[pick(i)] : R, x0 = Math.round((w - sw * z) / 2 + dx(i)), y0 = Math.round((h * (i + 0.5)) / n - (sh * z) / 2 + dy(i));
    rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') for (let a = 0; a < z; a++) for (let b = 0; b < z; b++) p(x0 + x * z + a, y0 + y * z + b, C[r[x]] || C.w); });
  }
}
// Words: big when they fit, else they run from right to left.
export function words(p, w, h, lines, color, f = 0) {
  const b = blockCells(lines, 2), k = Math.floor(Math.min(w / b.w, h / b.h));
  if (k >= 1) { const x0 = Math.floor((w - b.w * k) / 2), y0 = Math.floor((h - b.h * k) / 2); for (const [x, y, l, , n] of b.cells) for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) p(x0 + x * k + a, y0 + y * k + c, color(l, n, x / b.w)); return; }
  run(p, w, h, lines.join(' '), (n, u) => color(0, n, u), f);
}
function run(p, w, h, text, color, f) {
  const b = textCells(text), k = Math.max(1, Math.floor((h * 0.8) / Math.max(b.h, 11)) > 2 ? 2 : 1), L = b.w * k + w, x0 = w - mod(f * 2 * k, L), y0 = Math.floor((h - b.h * k) / 2);
  for (const [x, y, n] of b.cells) { const X = x0 + x * k; if (X > -k && X < w) for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) p(X + a, y0 + y * k + c, color(n, x / b.w)); }
}
const sparks = (p, w, h, f, n, colors, seed = 0) => { for (let i = 0; i < n; i++) { const g = Math.floor((f + i * 3) / 6), on = mod(f + i * 3, 6); if (on < 4) p(Math.floor(rnd(i * 3 + g * 7 + seed) * w), Math.floor(rnd(i * 5 + g * 11 + seed + 2) * h), colors[i % colors.length]); } };
const snow = (p, w, h, f) => { const n = Math.round((w * h) / 42); for (let i = 0; i < n; i++) { const v = 0.5 + rnd(i) * 0.7, y = Math.floor(mod(rnd(i + 50) * h + f * v, h)), x = Math.floor(mod(rnd(i + 90) * w + Math.sin(f * 0.15 + i) * 1.5, w)); p(x, y, C.w); if (i % 4 === 0) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p(x + a, y + b, C.c); } };
const tall = (w, h) => h > w * 1.2, flat = (w, h) => w > h * 2.3;

export const SHOWS = {
  heart: (p, w, h, f) => { sparks(p, w, h, f, 8, [C.p, C.w]); sprite(p, w, h, 'heart', { size: f % 5 < 2 ? 1 : 0.8 }); },
  newyear: (p, w, h, f) => words(p, w, h, flat(w, h) ? ['新年快樂'] : ['新年', '快樂'], (l, n) => (mod(l * 2 + n + Math.floor(f / 2), 4) === 0 ? C.w : l || n > 1 ? C.y : C.r), f),
  year: (p, w, h, f) => { sparks(p, w, h, f, 10, [C.y, C.c, C.p]); words(p, w, h, tall(w, h) ? ['20', '27'] : ['2027'], (l, n) => hue(l * 0.5 + n * 0.25 + f * 0.03), f); },
  snow,
  fireworks: (p, w, h, f) => { const n = Math.max(2, Math.round(h / 22)); for (let i = 0; i < n * 2; i++) { const q = f + i * 5, a = mod(q, 14), g = Math.floor(q / 14) + i * 31, x = w * (0.2 + 0.6 * rnd(g)), y = h * (0.15 + 0.6 * rnd(g + 7)), R = Math.min(w * 0.55, h * 0.5), c = hue(rnd(g + 3)); if (a < 4) p(x, h - ((h - y) * a) / 4, C.y); else { const r = R * (1 - (1 - (a - 3) / 11) ** 2); for (let d = 0; d < 14; d++) { const t = (d / 14) * 6.283; p(x + Math.cos(t) * r, y + Math.sin(t) * r + a * 0.15, a > 10 && d % 2 ? C.k : c); if (a < 9) p(x + Math.cos(t) * r * 0.55, y + Math.sin(t) * r * 0.55, C.w); } } } },
  ferry: (p, w, h, f) => { const y = Math.round(h * 0.62), k = Math.min(w / 17, y / 9) >= 2 ? 2 : 1; sparks(p, w, Math.round(h * 0.45), f, 7, [C.w, C.y]); const R = A.ferry, x0 = Math.round(mod(f * 0.8, w + 17 * k) - 17 * k), up = f % 8 < 4 ? 0 : 1; R.forEach((r, j) => [...r].forEach((q, x) => { if (q !== '.') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) p(x0 + x * k + a, y - 9 * k + j * k + b + up, q === 'h' ? C.v : C[q]); })); for (let j = y; j < h; j++) for (let x = 0; x < w; x++) if (Math.sin(x * 0.7 + f * 0.5 + j * 1.9) > 0.1) p(x, j, j - y < 2 ? C.c : C.b); },
  lantern: (p, w, h, f) => { sparks(p, w, h, f, 6, [C.y]); sprite(p, w, h, 'lantern', { dx: (i) => Math.sin(f * 0.35 + i * 1.3) * 2 }); },
  goat: (p, w, h, f) => { sparks(p, w, h, f, 6, [C.g, C.y]); sprite(p, w, h, 'goat', { dy: (i) => (mod(f + i * 2, 6) < 3 ? 0 : -1), pick: (i) => (mod(f + i * 5, 12) < 3 ? 'goatWink' : 'goat') }); }, // 2027 is the year of the goat
  cheers: (p, w, h, f) => { const k = Math.max(1, Math.floor(Math.min(w / 14, h / 13))), hit = mod(f, 8), d = [3, 2, 1, 0, 0, 1, 2, 3][hit], n = Math.max(1, Math.min(3, Math.floor(h / (13 * k + 2)))); for (let i = 0; i < n; i++) { const y0 = Math.round((h * (i + 0.5)) / n - 3 * k); for (const s of [-1, 1]) A.glass.forEach((r, y) => [...r].forEach((q, x) => { if (q !== '.') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) p(w / 2 + (s < 0 ? -5 * k - d : d) + x * k + a, y0 + y * k + b, C[q]); })); if (hit === 3 || hit === 4) for (let q = 0; q < 7; q++) p(w / 2 + (q - 3) * (hit - 1), y0 - 2 - (3 - Math.abs(q - 3)) * (hit - 2), q % 2 ? C.y : C.w); } },
  music: (p, w, h, f) => { for (let x = 0; x < w; x += 3) { const v = 0.18 + 0.72 * Math.abs(Math.sin(f * (0.23 + 0.05 * rnd(x)) + x * 1.7) * Math.cos(f * 0.11 + x * 0.6)), n = Math.round(v * h); for (let y = 0; y < n; y++) if (y % 2 === 0 || h < 20) { const c = hue(0.45 - (y / h) * 0.5 + x * 0.002); p(x, h - 1 - y, c); p(x + 1, h - 1 - y, c); } } },
  rainbow: (p, w, h, f) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.sin(x * 0.28 + Math.sin(y * 0.16 + f * 0.17) * 2.2 + f * 0.2); if (v > -0.15) p(x, y, hue(y / Math.max(h, 30) + x * 0.008 + f * 0.015, 38 + v * 24)); } },
  names: (p, w, h, f) => words(p, w, h, flat(w, h) ? ['Noon ♥ Joanne'] : tall(w, h) ? ['N', '♥', 'J'] : ['N♥J'], (l, n, u) => (flat(w, h) ? (n < 4 ? C.c : n === 5 ? (f % 4 < 2 ? C.r : C.w) : C.p) : tall(w, h) ? [C.c, f % 4 < 2 ? C.r : '#ff8fa8', C.p][l] : [C.c, f % 4 < 2 ? C.r : '#ff8fa8', C.p][n]), f),
  hello: (p, w, h, f) => { run(p, w, tall(w, h) ? Math.round(h * 0.5) : h, 'HAPPY NEW YEAR 2027', (n) => hue(n * 0.09), f); if (tall(w, h)) for (let i = 0; i < 3; i++) for (let x = 0; x < w; x++) p(x, h * (0.62 + i * 0.1) + Math.sin(x * 0.4 + f * 0.4 + i) * 3, [C.p, C.y, C.c][i]); },
  smile: (p, w, h, f) => { sparks(p, w, h, f, 6, [C.p, C.c]); sprite(p, w, h, 'face', { pick: (i) => (mod(f + i * 4, 10) < 4 ? 'faceWink' : 'face') }); },
  // before midnight
  tree: (p, w, h, f) => { sprite(p, w, h, 'tree'); sparks(p, w, h, f, 9, [C.w, C.y, C.r]); },
  xmas: (p, w, h, f) => words(p, w, h, flat(w, h) ? ['聖誕快樂'] : ['聖誕', '快樂'], (l, n) => (mod(l * 2 + n + Math.floor(f / 2), 4) === 0 ? C.w : l || n > 1 ? C.g : C.r), f),
  snowman: (p, w, h, f) => { snow(p, w, h, f); sprite(p, w, h, 'snowman', { dx: (i) => (mod(f + i * 3, 8) < 4 ? 0 : 1) }); },
  gift: (p, w, h, f) => { sparks(p, w, h, f, 8, [C.y, C.w]); sprite(p, w, h, 'gift', { dy: (i) => -Math.abs(Math.sin(f * 0.5 + i)) * 2 }); },
  bell: (p, w, h, f) => { sparks(p, w, h, f, 6, [C.g, C.w]); sprite(p, w, h, 'bell', { dx: (i) => Math.sin(f * 0.7 + i) * 2 }); },
  star: (p, w, h, f) => { sparks(p, w, h, f, 14, [C.y, C.w, C.c]); sprite(p, w, h, 'star', { size: f % 6 < 3 ? 1 : 0.8 }); },
  merry: (p, w, h, f) => { run(p, w, tall(w, h) ? Math.round(h * 0.5) : h, 'MERRY CHRISTMAS', (n) => (n % 2 ? C.g : C.r), f); if (tall(w, h)) sprite((x, y, c) => p(x, y + h * 0.5, c), w, Math.floor(h * 0.5), 'tree', { copies: 1 }); },
};
export const AFTER = ['heart', 'newyear', 'fireworks', 'goat', 'year', 'music', 'lantern', 'names', 'rainbow', 'ferry', 'smile', 'cheers', 'hello', 'snow'];
export const BEFORE = ['tree', 'snow', 'xmas', 'snowman', 'gift', 'heart', 'bell', 'ferry', 'star', 'music', 'merry'];
