import * as THREE from 'three';
import { blockCells } from '../dots.js';
import { countDigit, T } from '../timeline.js';
import { mod } from '../util.js';

const ART = {
  heart: ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'],
  tree: ['......#......', '.....###.....', '......#......', '.....###.....', '....#####....', '...#######...', '.....###.....', '...#######...', '..#########..', '.###########.', '...#######...', '..#########..', '.###########.', '#############', '.....###.....', '.....###.....'],
  flake: ['.....#.....', '...#.#.#...', '....###....', '.#...#...#.', '..#..#..#..', '###########', '..#..#..#..', '.#...#...#.', '....###....', '...#.#.#...', '.....#.....'],
};
const artCells = (rows) => { const cells = []; rows.forEach((r, y) => [...r].forEach((c, x) => c === '#' && cells.push([x, y, y]))); return { cells, w: rows[0].length, h: rows.length }; };
const RED = '#ff3348', GOLD = '#ffc24a', GREEN = '#36f08c', CYAN = '#4fdcff', PINK = '#ff6fae', WHITE = '#fff6e0';

// What each light screen shows at time t. The answer changes slowly, so the picture is drawn again only when it must.
function content(id, w, h, t) {
  const tall = h > w * 1.25, wide = w > h * 2.6;
  if (id === 'clock' || id === 'clock2') { const m = Math.floor(t / 60); return { key: `c${m}${t >= 0}`, clock: t }; }
  if (id === 'pier') return { key: 'pier', lines: ['中環'], color: [GREEN] };
  if (id === 'tst') return { key: 'tst', lines: ['尖沙咀'], color: [GOLD] };
  const d = countDigit(t);
  if (d !== null) return { key: `d${d}`, lines: [String(d)], color: [d <= 3 ? RED : GOLD], big: true };
  if (t >= 0 && t < T.drones + 3) {
    if (wide) return { key: 'w', lines: ['Welcome 2027!'], color: [GOLD] };
    if (tall) return { key: 'w2', lines: ['20', '27'], color: [GOLD, RED], big: true };
    return { key: 'w3', lines: ['2027'], color: [GOLD] };
  }
  const step = Math.floor(t / 4 + w * 0.37), after = t >= 0;
  if (wide) { const s = mod(step, 2); return after ? (s ? { key: 'a1', lines: ['新年快樂 2027'], color: [RED] } : { key: 'a2', lines: ['Happy New Year'], color: [GOLD] }) : s ? { key: 'b1', lines: ['聖誕快樂'], color: [GREEN] } : { key: 'b2', lines: ['Merry Christmas'], color: [RED] }; }
  const s = mod(step, 3);
  if (after) return s === 0 ? { key: 'h', art: 'heart', color: [PINK] } : s === 1 ? (tall ? { key: 'y2', lines: ['新年', '快樂'], color: [RED, GOLD] } : { key: 'y1', lines: ['2027'], color: [GOLD] }) : { key: 'f', art: 'flake', color: [CYAN] };
  return s === 0 ? { key: 't', art: 'tree', color: [GREEN] } : s === 1 ? { key: 'f', art: 'flake', color: [WHITE] } : tall ? { key: 'x', lines: ['聖誕', '快樂'], color: [RED, GOLD] } : { key: 'h', art: 'heart', color: [RED] };
}

export class Signs {
  constructor(list) {
    this.group = new THREE.Group();
    this.items = list.map((s) => {
      const small = s.id === 'clock' || s.id === 'clock2', k = small ? 11 : s.w > 60 ? 2.6 : 3.4; const cv = document.createElement('canvas'); cv.width = Math.round(s.w * k); cv.height = Math.round(s.h * k);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
      m.position.set(...s.p); m.rotation.y = Math.PI - (s.deg * Math.PI) / 180; m.translateZ(0.7); m.layers.enable(1); this.group.add(m);
      return { ...s, cv, tex, m, key: '' };
    });
  }
  update(t, quiet = 1) {
    const tick = t - Math.floor(t), counting = countDigit(t) !== null;
    for (const s of this.items) {
      const c = content(s.id, s.w, s.h, t);
      if (c.key !== s.key) { s.key = c.key; this.draw(s, c); }
      const fixed = s.id === 'pier' || s.id === 'tst' || s.id.startsWith('clock');
      s.m.material.color.setScalar(fixed ? 1.3 : counting ? 1.15 + 0.9 * Math.exp(-tick * 3.5) : 1.15 + 0.15 * Math.sin(t * 1.5 + s.w)); if (s.id.startsWith('ifc')) s.m.material.color.multiplyScalar(quiet);
    }
  }
  draw(s, c) {
    const g = s.cv.getContext('2d'), W = s.cv.width, H = s.cv.height; g.clearRect(0, 0, W, H);
    if (c.clock !== undefined) {
      const mins = Math.floor(c.clock / 60) + 1440, a = ((mins % 60) / 60) * Math.PI * 2, b = ((mins % 720) / 720) * Math.PI * 2, R = W / 2;
      g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(R, R, R * 0.96, 0, 7); g.fill(); g.strokeStyle = '#2a1a12'; g.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; g.lineWidth = 2.4; g.beginPath(); g.moveTo(R + Math.sin(q) * R * 0.76, R - Math.cos(q) * R * 0.76); g.lineTo(R + Math.sin(q) * R * 0.87, R - Math.cos(q) * R * 0.87); g.stroke(); }
      for (const [q, l, w] of [[a, 0.72, 3], [b, 0.46, 4.5]]) { g.lineWidth = w; g.beginPath(); g.moveTo(R, R); g.lineTo(R + Math.sin(q) * R * l, R - Math.cos(q) * R * l); g.stroke(); }
      s.tex.needsUpdate = true; return;
    }
    g.fillStyle = 'rgba(5,7,16,0.93)'; g.fillRect(0, 0, W, H);
    const b = c.art ? artCells(ART[c.art]) : blockCells(c.lines, 2);
    const p = Math.max(1, Math.min((W * 0.9) / b.w, (H * 0.88) / b.h)), q = Math.max(1, p >= 3 ? Math.floor(p) : p), x0 = (W - b.w * q) / 2, y0 = (H - b.h * q) / 2;
    for (const [x, y, line] of b.cells) { g.fillStyle = c.art === 'tree' ? (y < 3 ? GOLD : (x * 7 + y * 5) % 6 === 0 ? RED : GREEN) : c.color[Math.min(line, c.color.length - 1)] ?? c.color[0]; g.fillRect(x0 + x * q, y0 + y * q, q * (q > 3 ? 0.88 : 1), q * (q > 3 ? 0.88 : 1)); }
    s.tex.needsUpdate = true;
  }
}
