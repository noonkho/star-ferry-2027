import * as THREE from 'three';
import { Voxels } from '../voxel.js';
import { GlowSet } from './glow.js';
import { textCells } from '../dots.js';
import { rng } from '../util.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const V = 0.25; // one ferry block, in metres
export const DECK_Y = 28 * V;
export const COUPLE_X = 57 * V;
const half = (x, flat = 40, end = 28, w = 17) => {
  const a = Math.max(0, Math.abs(x + 0.5) - flat) / end;
  return a >= 1 ? 0 : Math.round(w * Math.pow(1 - a * a, 0.62));
};

// Star Ferry: pointed at both ends, green below, white above, open windows, one funnel with a star.
export function buildFerry(voxMat, glowMat) {
  const G = 0x1a6e4e, GD = 0x0f4a3a, W = 0xf1eee2, WD = 0xd9d3c0, TEAK = 0x9a663c, TEAK2 = 0x86552f, WARM = 0xffc98a;
  const v = new Voxels();
  for (let x = -68; x < 68; x++) {
    const h = half(x), hu = Math.min(half(x, 40, 24), h);
    for (let z = -h; z < h; z++) {
      const edge = z === -h || z === h - 1 || Math.abs(z + 0.5) > half(x + (x > 0 ? 1 : -1)) - 0.1;
      if (edge) {
        for (let y = -3; y < 8; y++) v.set(x, y, z, y < 0 ? 0x5a1f1c : y === 6 ? W : y < 3 ? GD : G);
      }
      v.set(x, 7, z, 0x6b4a32);
    }
    // Two decks with windows. The light inside comes from a warm core.
    for (let z = -hu; z < hu; z++) {
      const edge = z === -hu || z === hu - 1 || Math.abs(z + 0.5) > half(x + (x > 0 ? 1 : -1), 40, 24) - 0.1;
      const post = (((x % 7) + 7) % 7) === 0;
      if (edge) {
        for (let y = 8; y < 12; y++) v.set(x, y, z, y === 11 ? W : G);
        if (post) for (let y = 12; y < 16; y++) v.set(x, y, z, W);
        v.set(x, 16, z, W).set(x, 17, z, W).set(x, 18, z, G).set(x, 19, z, W).set(x, 20, z, W);
        if (post) for (let y = 21; y < 26; y++) v.set(x, y, z, W);
        v.set(x, 26, z, W);
      }
      v.set(x, 27, z, edge ? W : 0xb9c2b8);
    }
  }
  for (let x = -54; x < 54; x++) { // warm cabin core and seat backs
    const c = Math.max(0, half(x, 36, 22, 13));
    for (const z of [-c, c - 1]) if (c > 1) {
      for (let y = 12; y < 16; y++) v.set(x, y, z, WARM, y === 15 ? 0.95 : 0.5);
      for (let y = 21; y < 26; y++) v.set(x, y, z, y < 23 ? 0xb98254 : WARM, y < 23 ? 0.28 : y === 25 ? 1.0 : 0.55);
    }
  }
  // Top deck at the front: warm wood and a white rail.
  for (let x = 20; x < 64; x++) { const h = Math.min(half(x, 40, 24), 17) - 1; for (let z = -h; z < h; z++) v.set(x, 27, z, ((z % 3) + 3) % 3 === 0 ? TEAK2 : TEAK); }
  const rail = [], edgeAt = (x) => { const a = Math.max(0, x - 40) / 24; return a >= 1 ? 0.4 : Math.max(0.4, 17 * Math.pow(1 - a * a, 0.62) - 1.3); };
  for (const s of [-1, 1]) for (let x = 20; x < 63; x += 1) rail.push([x, s * edgeAt(x), x + 1, s * edgeAt(x + 1)]);
  rail.push([63, -edgeAt(63), 63, edgeAt(63)]);
  // Life rings: a full row on each side, the best known sign of a Star Ferry
  for (let x = -46; x < 46; x += 4) for (const q of [-1, 1]) { const h = half(x + 1, 40, 24), z = q > 0 ? h : -h - 1; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 1 || j !== 1) v.set(x + i, 17 + j, z, (i === 1) !== (j === 1) ? 0xb0452f : 0xf3f0e6); }
  // Life-raft racks on the roof
  for (const x of [-44, -30]) for (const z of [-10, 5]) { v.box(x, 28, z, 9, 1, 5, 0xe8e6dc); for (let i = 0; i < 9; i += 2) v.box(x + i, 29, z, 1, 1, 5, 0xffffff); }
  // Name board on two legs
  v.box(9, 28, -8, 1, 3, 1, 0x3a2a22).box(9, 28, 7, 1, 3, 1, 0x3a2a22).box(9, 31, -9, 1, 7, 18, G).box(9, 38, -9, 1, 1, 18, W).box(9, 30, -9, 1, 1, 18, W);
  // Funnel: white, black top, black star on both sides
  for (let x = -14; x < -5; x++) for (let z = -4; z < 4; z++) if (!((x === -14 || x === -6) && (z === -4 || z === 3))) v.box(x, 28, z, 1, 15, 1, 0xf8f6ee).box(x, 43, z, 1, 3, 1, 0x1d1f24);
  const star = ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'];
  star.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') v.set(-13 + i, 38 - j, 4, 0x1a1d22).set(-13 + i, 38 - j, -5, 0x1a1d22); }));
  // Teak bench with a small star pattern, behind the couple
  for (const z0 of [5]) { v.box(36, 29, z0, 3, 1, 8, TEAK).box(36, 30, z0, 1, 3, 8, TEAK).box(37, 28, z0, 1, 1, 1, 0x2a2a2a).box(37, 28, z0 + 7, 1, 1, 1, 0x2a2a2a); }
  // Christmas tree and gifts at the port side
  const r = rng(24);
  v.box(25, 28, -12, 2, 2, 2, 0x5a3a22);
  for (let y = 0; y < 13; y++) {
    const s = Math.max(0, 5 - Math.floor(y * 0.42) - (y % 3 === 2 ? 1 : 0));
    for (let x = -s; x <= s; x++) for (let z = -s; z <= s; z++) if (Math.abs(x) + Math.abs(z) <= s * 1.45 + 0.4) {
      const lamp = r() < 0.13;
      v.set(26 + x, 30 + y, -11 + z, lamp ? [0xff4a4a, 0xffd25a, 0x66c8ff, 0xff9d3a][Math.floor(r() * 4)] : r() < 0.5 ? 0x1f6b42 : 0x2a7d4d, lamp ? 1.3 : 0);
    }
  }
  v.box(26, 43, -11, 1, 2, 1, 0xffe27a, 1.6).box(25, 43, -11, 3, 1, 1, 0xffe27a, 1.6);
  v.box(31, 28, -9, 3, 3, 3, 0xc22f3a).box(32, 28, -9, 1, 3, 3, 0xffe9b0).box(30, 28, -13, 2, 2, 2, 0x2f6fb2).box(22, 28, -6, 2, 2, 3, 0x3b9a63);
  v.snow(0.34, 7, 0xe9f1ff, (b) => b.y >= 27 && !(b.y === 27 && b.x > 40 && b.x < 62));
  v.snow(0.1, 9, 0xe9f1ff, (b) => b.y === 27);

  const group = new THREE.Group();
  group.add(new THREE.Mesh(v.geometry(V, [0, 0, 0], 0.04), voxMat));

  // Name boards made of light blocks
  const board = new Voxels();
  const cells = textCells('天星小輪', 1);
  for (const [cx, cy] of cells.cells) board.set(0, -cy, cx, 0xfff0c0, 1.2);
  const b = new THREE.Mesh(board.geometry(0.075, [0, -cells.h / 2, cells.w / 2], 0), voxMat); b.position.set(10 * V + 0.06, 34.5 * V, 0); b.rotation.y = Math.PI;
  const b2 = b.clone(); b2.rotation.y = 0; b2.position.x = 9 * V - 0.06;
  group.add(b, b2);

  const lamps = new GlowSet();
  const warm = [0xffb14d, 0xffc979, 0xffa03a], xmas = [0xff4d4d, 0xffc24d, 0x55dd88, 0x5ab7ff, 0xff7ad0];
  const p = (x, y, z) => [x * V, y * V, z * V];
  // Lamp strings: wheelhouse to the two front poles, and along the rail.
  for (const s of [-1, 1]) {
    lamps.string(p(-9, 47, 0), p(61, 46, s * 6), 1.3, 46, warm, 0.2);
    lamps.string(p(-9, 47, 0), p(-60, 40, 0), 1.0, 30, xmas, 0.24, 1);
    lamps.string(p(-52, 28, s * 13), p(18, 28, s * 17.5), 0.2, 40, warm, 0.22, 3);
  }
  rail.filter((_, i) => i % 2 === 0).forEach(([x, z], i) => lamps.add(x * V, 32.3 * V, z * V, xmas[i % 5], 0.13, 1, i / 5));
  lamps.add(26.5 * V, 44.5 * V, -10.5 * V, 0xffdf80, 1.5, 1);
  lamps.add(-60 * V, 41 * V, 0, 0xffffff, 0.8);
  group.add(lamps.build(glowMat));
  // Thin parts: rail and lamp poles
  const thin = [], rod = (p, q, w, c) => {
    const A = new THREE.Vector3(...p), B = new THREE.Vector3(...q), g = new THREE.BoxGeometry(w, A.distanceTo(B) + w * 0.6, w), n = g.attributes.position.count, k = new THREE.Color(c);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(0.5).toArray());
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [k.r, k.g, k.b][i % 3]), 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); g.deleteAttribute('uv'); thin.push(g);
  };
  rail.forEach(([x, z, x2, z2], i) => {
    rod([x * V, 31.9 * V, z * V], [x2 * V, 31.9 * V, z2 * V], 0.075, 0xf6f2e6); for (const y of [29.4, 30.6]) rod([x * V, y * V, z * V], [x2 * V, y * V, z2 * V], 0.03, 0xdfe6ee);
    if (i % 4 === 0) rod([x * V, 28 * V, z * V], [x * V, 31.9 * V, z * V], 0.05, 0xf6f2e6);
  });
  for (const z of [-1, 1]) rod([61 * V, 28 * V, z * 6 * V], [61 * V, 46.5 * V, z * 6 * V], 0.06, 0xf4efe2);
  rod([-60 * V, 28 * V, 0], [-60 * V, 41 * V, 0], 0.08, 0xf4efe2);
  group.add(new THREE.Mesh(mergeGeometries(thin), voxMat));
  return group;
}
