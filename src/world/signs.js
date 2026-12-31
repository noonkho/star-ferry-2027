import * as THREE from 'three';
import { countDigit, T } from '../timeline.js';
import { mod } from '../util.js';
import { AFTER, BEFORE, SHOWS, words } from './ledshows.js';

const RED = '#ff3348', GOLD = '#ffc24a', GREEN = '#36f08c';
const FPS = 5, LONG = 5, Q = 4; // pictures each second, seconds for one show, pixels for one lamp
const FIXED = { pier: ['中環', GREEN], tst: ['尖沙咀', GOLD] };

// What a light screen shows at time t. The key changes only when the picture must be drawn again.
export function content(s, t) {
  const { id, gw: w, gh: h, n } = s;
  if (id.startsWith('clock')) return { key: `c${Math.floor(t / 60)}`, clock: t };
  if (FIXED[id]) return { key: id, draw: (p) => words(p, w, h, [FIXED[id][0]], () => FIXED[id][1]) };
  const d = countDigit(t);
  if (d !== null) return { key: `d${d}`, draw: (p) => words(p, w, h, [String(d)], () => (d <= 3 ? RED : GOLD)) };
  const f = Math.floor(t * FPS);
  if (t >= 0 && t < T.drones + 3) { const flat = w > h * 2.3, tall = h > w * 1.2; return { key: flat ? `w${f}` : 'w', draw: (p) => words(p, w, h, flat ? ['Welcome 2027!'] : tall ? ['20', '27'] : ['2027'], (l) => (l ? RED : GOLD), f) }; }
  const list = t >= 0 ? AFTER : BEFORE, k = Math.floor(t / LONG), show = list[mod(k * 5 + n * 3, list.length)], g = f - k * LONG * FPS; // 5 and 3 share no number with 14 and 11: each screen sees all the shows, and near screens are different
  return { key: `${show}${f}`, show, draw: (p) => SHOWS[show]((x, y, c) => { if (y < (h * (g + 1)) / 3) p(x, y, c); }, w, h, show === 'hello' || show === 'merry' ? g + 8 : f, n) }; // a new show opens from the top
}

export class Signs {
  constructor(list) {
    this.group = new THREE.Group(); const ids = []; this.sphere = new THREE.Sphere(); this.view = new THREE.Frustum(); this.m4 = new THREE.Matrix4();
    const dots = document.createElement('canvas'); dots.width = dots.height = Q; const dg = dots.getContext('2d'); dg.fillStyle = 'rgba(5,7,16,0.62)'; dg.fillRect(Q - 1, 0, 1, Q); dg.fillRect(0, Q - 1, Q, 1); // the dark lines between the lamps
    this.small = document.createElement('canvas'); this.small.width = this.small.height = 128; this.sg = this.small.getContext('2d', { willReadFrequently: false });
    this.items = list.map((s) => {
      const clock = s.id.startsWith('clock'), base = s.id.replace(/E$/, ''); if (!ids.includes(base)) ids.push(base); // two sides of one tower show the same
      const lamp = Math.max(s.w > s.h * 2.3 ? 0 : s.w / 28, s.w > s.h * 2.3 ? s.h / 14 : 0, s.h / 120, s.w / 120), gw = Math.round(s.w / lamp), gh = Math.round(s.h / lamp);
      const cv = document.createElement('canvas'); cv.width = clock ? Math.round(s.w * 11) : gw * Q; cv.height = clock ? Math.round(s.h * 11) : gh * Q;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
      m.position.set(...s.p); m.rotation.y = Math.PI - (s.deg * Math.PI) / 180; m.translateZ(0.7); m.layers.enable(1); this.group.add(m);
      const g = cv.getContext('2d'); return { ...s, cv, g, tex, m, gw, gh, n: ids.indexOf(base), grid: clock ? null : g.createPattern(dots, 'repeat'), key: '' };
    });
  }
  // Draw again only the screens that the camera sees, and not more than `most` in one picture: this keeps the phone fast.
  update(t, quiet = 1, camera = null, most = 3) {
    const tick = t - Math.floor(t), counting = countDigit(t) !== null, must = counting || (t >= 0 && t < 0.3) || Math.abs(t - (this.t ?? -1e9)) > 0.5; this.t = t; let left = must ? 99 : most;
    if (camera) { camera.updateMatrixWorld(); this.view.setFromProjectionMatrix(this.m4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
    const N = this.items.length; this.at = ((this.at ?? 0) + 1) % N;
    for (let i = 0; i < N; i++) {
      const s = this.items[(this.at + i) % N], fixed = !!FIXED[s.id] || s.id.startsWith('clock');
      s.m.material.color.setScalar(fixed ? 1.3 : counting ? 1.15 + 0.9 * Math.exp(-tick * 3.5) : 1.2); if (s.id.startsWith('ifc')) s.m.material.color.multiplyScalar(quiet);
      if (left <= 0) continue;
      if (camera && !must) { this.sphere.center.copy(s.m.position); this.sphere.radius = Math.max(s.w, s.h) * 0.6; if (!this.view.intersectsSphere(this.sphere)) continue; }
      const c = content(s, t); if (c.key !== s.key) { s.key = c.key; this.draw(s, c); left--; }
    }
  }
  draw(s, c) {
    const g = s.g, W = s.cv.width, H = s.cv.height; g.clearRect(0, 0, W, H);
    if (c.clock !== undefined) {
      const mins = Math.floor(c.clock / 60) + 1440, a = ((mins % 60) / 60) * Math.PI * 2, b = ((mins % 720) / 720) * Math.PI * 2, R = W / 2;
      g.fillStyle = '#fff2cf'; g.beginPath(); g.arc(R, R, R * 0.96, 0, 7); g.fill(); g.strokeStyle = '#2a1a12'; g.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; g.lineWidth = 2.4; g.beginPath(); g.moveTo(R + Math.sin(q) * R * 0.76, R - Math.cos(q) * R * 0.76); g.lineTo(R + Math.sin(q) * R * 0.87, R - Math.cos(q) * R * 0.87); g.stroke(); }
      for (const [q, l, w] of [[a, 0.72, 3], [b, 0.46, 4.5]]) { g.lineWidth = w; g.beginPath(); g.moveTo(R, R); g.lineTo(R + Math.sin(q) * R * l, R - Math.cos(q) * R * l); g.stroke(); }
      s.tex.needsUpdate = true; return;
    }
    const q = this.sg, w = s.gw, h = s.gh; q.fillStyle = '#05070f'; q.fillRect(0, 0, w, h); let now = '';
    c.draw((x, y, col) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; if (col !== now) q.fillStyle = now = col; q.fillRect(x, y, 1, 1); });
    g.imageSmoothingEnabled = false; g.drawImage(this.small, 0, 0, w, h, 0, 0, W, H); g.fillStyle = s.grid; g.fillRect(0, 0, W, H); s.tex.needsUpdate = true;
  }
}
