// Pictures for the drones, made from small blocks. y goes down.

// Noon and Joanne hand in hand. Clothes: open black shirt, dark red T-shirt, blue jeans / dark grey cardigan, white shirt, long black skirt.
export const HEART = 0xff2f62; // drones with this colour are the heart that goes from picture to picture
export function coupleArt() {
  const W = 64, H = 58, g = Array.from({ length: H }, () => new Array(W).fill(null));
  const put = (x, y, c) => { if (y >= 0 && y < H && x >= 0 && x < W) g[y][x] = c; }, box = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, typeof c === 'function' ? c(i, j) : c); };
  const rows = (x, y, list, c) => list.forEach(([a, w], j) => box(x + a, y + j, w, 1, c));
  const SKIN = 0xffcfa6, SKIN2 = 0xffdcc4, BLACK = 0x3f4661, MAROON = 0xc4283f, JEAN = 0x3d78d8, JEAN2 = 0x2f62b8, WHITE = 0xffffff, EYE = 0x020204, KNIT = 0x8f98ad, KNIT2 = 0x6f778c, SKIRT = 0x474c6a, HAIR = 0x4a4f78, HAIR2 = 0x7078ac, BROWN = 0x7d4c34, BROWN2 = 0xa86c48;
  const heart = [[1, 3], [0, 5], [0, 11], [0, 11], [1, 9], [2, 7], [3, 5], [4, 3], [5, 1]]; rows(27, 0, heart, 0xff2f62); box(34, 0, 3, 1, 0xff2f62); box(33, 1, 5, 1, 0xff2f62);
  // ---- Noon
  rows(5, 9, [[5, 3], [3, 8], [2, 18], [1, 21], [1, 21], [1, 21], [1, 21]], (x, y) => ((x * 5 + y * 3) % 7 < 2 ? HAIR2 : HAIR)); box(15, 8, 3, 1, HAIR); box(20, 9, 4, 2, HAIR2);
  box(8, 14, 17, 12, SKIN); box(9, 26, 15, 1, SKIN); box(6, 16, 2, 4, HAIR); box(25, 16, 2, 4, HAIR); box(6, 19, 2, 4, SKIN); box(25, 19, 2, 4, SKIN); box(8, 14, 2, 1, HAIR); box(12, 14, 4, 1, HAIR); box(20, 14, 5, 1, HAIR);
  for (const x of [11, 19]) { box(x, 16, 4, 1, 0x6a4a3c); box(x + 1, 18, 2, 4, EYE); }
  box(9, 22, 2, 1, 0xff9f8a); box(22, 22, 2, 1, 0xff9f8a); box(13, 23, 7, 2, WHITE); box(12, 23, 1, 1, 0xb8404a); box(20, 23, 1, 1, 0xb8404a); box(14, 25, 5, 1, 0xb8404a);
  box(13, 27, 7, 1, SKIN); box(8, 28, 17, 15, BLACK); box(13, 28, 7, 15, MAROON); box(14, 28, 5, 1, SKIN); // open shirt over the T-shirt
  for (const x of [9, 21]) { box(x, 33, 3, 1, 0x8b94b8); put(x + 1, 34, WHITE); } box(12, 28, 1, 15, 0x7c85a8); box(20, 28, 1, 15, 0x7c85a8); box(11, 28, 2, 2, 0x8b94b8); box(20, 28, 2, 2, 0x8b94b8);
  box(4, 29, 4, 11, BLACK); box(4, 29, 1, 11, 0x7c85a8); box(4, 40, 4, 3, SKIN); // arm on the outside
  for (let i = 0; i < 7; i++) box(24 + i, 29 + Math.round(i * 1.45), 3, 4, BLACK);
  box(8, 43, 17, 12, (x) => (x % 4 === 1 ? JEAN2 : JEAN)); box(8, 43, 17, 1, 0x9cc0ff); for (let y = 46; y < 55; y++) box(16, y, 1, 1, null); box(7, 55, 8, 2, WHITE); box(18, 55, 8, 2, WHITE);
  // ---- Joanne
  rows(37, 10, [[6, 10], [4, 15], [2, 19], [1, 21], [0, 23], [0, 23]], (x, y) => ((x + y) % 5 === 0 ? BROWN2 : BROWN)); box(37, 16, 3, 20, (x, y) => (y % 5 === 0 ? BROWN2 : BROWN)); box(57, 16, 3, 20, (x, y) => (y % 5 === 2 ? BROWN2 : BROWN));
  box(40, 15, 17, 12, SKIN2); box(42, 27, 13, 1, SKIN2); for (const [x, h] of [[40, 5], [41, 3], [43, 2], [45, 3], [47, 2], [49, 2], [51, 3], [53, 2], [55, 3], [56, 5]]) box(x, 15, 1, h, BROWN); box(40, 15, 17, 1, BROWN);
  for (const x of [43, 52]) { box(x, 19, 2, 4, EYE); put(x - (x < 48 ? 1 : -2), 19, EYE); }
  box(41, 23, 3, 1, 0xff8fa6); box(53, 23, 3, 1, 0xff8fa6); box(46, 24, 1, 1, 0xe0405c); box(50, 24, 1, 1, 0xe0405c); box(46, 25, 5, 1, 0xe0405c); box(47, 26, 3, 1, 0xff8f9c);
  box(50, 8, 7, 2, WHITE); box(51, 5, 5, 3, 0xff2f48); box(54, 3, 3, 2, 0xff2f48); box(56, 2, 2, 2, WHITE); // little Santa hat
  box(40, 28, 17, 15, (x, y) => ((x + y) % 2 ? KNIT : KNIT2)); box(45, 28, 7, 15, 0xf4f1ff); box(47, 28, 3, 1, SKIN2); box(44, 28, 1, 15, 0xc3cade); box(52, 28, 1, 15, 0xc3cade); for (const y of [32, 36, 40]) put(48, y, 0x9aa0b8); // cardigan over the white shirt
  box(57, 29, 4, 11, (x, y) => ((x + y) % 2 ? KNIT : KNIT2)); box(57, 38, 4, 2, 0xc3cade); box(57, 40, 4, 3, SKIN2);
  for (let i = 0; i < 7; i++) box(38 - i, 29 + Math.round(i * 1.45), 3, 4, (x, y) => ((x + y) % 2 ? KNIT : KNIT2));
  box(29, 40, 7, 3, SKIN); box(32, 40, 4, 3, SKIN2); // the hands meet
  for (let y = 43; y < 55; y++) { const k = y < 47 ? 0 : 1; box(40 - k, y, 17 + 2 * k, 1, (x) => (x === 40 - k || x === 56 + k ? 0x8f97c4 : x % 4 === 0 ? 0x5e648a : SKIRT)); } box(42, 55, 5, 2, 0xa8643e); box(50, 55, 5, 2, 0xa8643e);
  const cells = []; g.forEach((row, y) => row.forEach((c, x) => { if (c !== null) cells.push([x, y, c]); })); return { cells, w: W, h: 57 };
}

const FERRY = { pal: { w: 0xfff6e4, g: 0x2ee08a, y: 0xffc35a, r: 0xff4a55, b: 0x3fa9ff, c: 0x8fe0ff, k: 0x8ea0c8 }, rows: [
  '.................kkkk..................', '.................wwww..................', '........gggggg...wrrw......gggggg......', '........wyyyyw...wwww......wyyyyw......', '........wyyyyw...wwww......wyyyyw......', '....wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww...', '....wyywyywyywyywyywyywyywyywyywyyww...', '....wyywyywyywyywyywyywyywyywyywyyww...', '...wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww..', '..ggyyggyyggyyggyyggyyggyyggyyggyygggg.', '.ggggggggggggggggggggggggggggggggggggg.', '..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww..', '...ggggggggggggggggggggggggggggggggg...', '....ggggggggggggggggggggggggggggggg....', 'bb...bbbb....bbbb....bbbb....bbbb...bbb', '..ccc....cccc....cccc....cccc....ccc...'] };
// the heart of 快D病好 goes up from the funnel
export function ferryArt() { const cells = [], F = 8; ['.hh.hh.', 'hhhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'].forEach((row, y) => [...row].forEach((q, x) => { if (q === 'h') cells.push([x + 15, y, HEART]); }));
  FERRY.rows.forEach((row, y) => [...row].forEach((q, x) => { if (FERRY.pal[q]) cells.push([x, y + F, FERRY.pal[q]]); })); return { cells, w: 39, h: 16 + F }; }

// Small pictures that fly round the words.
const S = (rows, pal) => { const c = []; const w = rows[0].length, h = rows.length; rows.forEach((r, y) => [...r].forEach((q, x) => { if (pal[q]) c.push([x - (w - 1) / 2, (h - 1) / 2 - y, pal[q]]); })); return c; };
export const MINI = {
  heart: S(['.xx.xx.', 'xxxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], { x: 0xff3b74 }),
  star: S(['...x...', '..xxx..', 'xxxxxxx', '.xxxxx.', '.xx.xx.', '.x...x.'], { x: 0xffd257 }),
  flake: S(['...x...', '.x.x.x.', '..xxx..', 'xxxoxxx', '..xxx..', '.x.x.x.', '...x...'], { x: 0x8fe4ff, o: 0xffffff }),
  flower: S(['..xx.', 'xxoxx', 'xoooo', 'xxoxx', '..xx.'], { x: 0xff8fc4, o: 0xffe070 }),
  sun: S(['.x.x.', 'xooox', '.ooo.', 'xooox', '.x.x.'], { x: 0xff9a3c, o: 0xffe070 }),
  leaf: S(['..x..', 'x.x.x', 'xxxxx', '.xxx.', '..o..', '..o..'], { x: 0xff6a2a, o: 0xffb060 }),
  lantern: S(['..o..', '.xxx.', 'xxoxx', 'xxoxx', '.xxx.', '..o..', '.o.o.'], { x: 0xff3040, o: 0xffd257 }),
  gull: S(['xx.....xx', '..xx.xx..', '....x....'], { x: 0xe8f2ff }),
  clover: S(['.xx.xx.', 'xxxxxxx', '.xxxxx.', '..xxx..', '.xxoxx.', '.xx.oo.'], { x: 0x5fffa8, o: 0xc8ffd8 }),
};
