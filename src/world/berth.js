import * as THREE from 'three';
import { Voxels } from '../voxel.js';
import { GlowSet } from './glow.js';
import { T } from '../timeline.js';
import { textCells } from '../dots.js';
import { smooth } from '../util.js';
import { BERTH, PIER7, pierPoint } from './route.js';

// The berth beside Pier 7: rubber fenders, lamps, two ropes and a gangway that comes down when the boat stops.
const B = 0.25, F = 0.4, EDGE = 13; // the side of the pier, in pier metres
// The front of the pier: cream arches below, green windows above, a name board and a green roof with snow. One block is 0.4 m.
function front() {
  const v = new Voxels(), CREAM = 0xf0e6cc, SHADE = 0xcdbf9c, GREEN = 0x1f6e50, DARK = 0x14503a, x0 = -4, BAY = 15, HALF = 97;
  for (let z = -HALF; z <= HALF; z++) {
    const m = (((z + 7) % BAY) + BAY) % BAY, d = Math.abs(m - 7), post = d >= 6; // d = steps from the middle of an arch
    for (let y = 8; y < 41; y++) {
      if (y < 21) { const open = !post && y < 20 - Math.max(0, d - 2); if (!open) v.set(x0 + 1, y, z, post && d === 7 ? SHADE : CREAM); else v.set(x0 - 1, y, z, y < 11 ? 0x7a5230 : 0xffc98a, y < 11 ? 0.12 : y > 16 ? 0.75 : 0.42 + 0.1 * (d % 2)); } // warm hall
      else if (y < 24) v.set(x0 + 1, y, z, y === 22 ? GREEN : CREAM);
      else if (y < 35) { const win = d <= 4 && y > 25 && y < 34; if (!win) v.set(x0 + 1, y, z, d === 5 ? GREEN : CREAM); else if (d === 0 || y === 30 || d === 4) v.set(x0 + 1, y, z, DARK); else v.set(x0, y, z, 0xffd9a0, 0.6); }
      else v.set(x0 + 1, y, z, y < 37 ? SHADE : GREEN);
    }
    for (let k = 0; k < 4; k++) v.set(x0 + 2 + k, 41 - Math.floor(k / 2), z, (z * 7 + k * 3) % 5 < 2 ? 0xeaf1ff : GREEN); // edge of the roof
    if (post) for (let y = 8; y < 35; y++) v.set(x0 + 2, y, z, d === 7 ? CREAM : SHADE);
  }
  const word = (text, z0, y0, size, c) => { const b = textCells(text, 2); for (const [a, r] of b.cells) v.box(x0 + 4, y0 - r * size, z0 - (a - b.w / 2) * size, 1, size, size, c, 0.42); return b.w * size; }; // you read it from the boat
  v.box(x0 + 3, 21, 18, 1, 16, 60, DARK).box(x0 + 3, 37, 17, 1, 1, 62, 0xffd257, 0.4).box(x0 + 3, 20, 17, 1, 1, 62, 0xffd257, 0.4); word('中環', 48, 34, 1, 0xfff2cf);
  return v;
}
export class Berth {
  constructor(voxMat, glowMat) {
    const g = (this.group = new THREE.Group()), at = pierPoint(EDGE, BERTH.z); g.position.set(at[0], 0, at[1]); g.rotation.y = -(PIER7.deg * Math.PI) / 180; // here +x = to the boat, +z = to the land
    const mesh = (v) => new THREE.Mesh(v.geometry(B, [0, 0, 0], 0), voxMat), quay = new Voxels();
    for (let z = -68; z <= 68; z += 17) { quay.box(0, 1, z, 3, 9, 3, 0x20242c).box(3, 3, z, 1, 5, 3, 0x3b414c); } // fenders
    quay.box(-6, 12, -80, 6, 1, 160, 0xb9b2a0).box(-1, 13, -80, 1, 1, 160, 0xffd257); // walkway with a yellow line
    for (const z of [-40, 40]) quay.box(-5, 13, z, 3, 3, 3, 0x2f3540).box(-6, 16, z - 1, 5, 1, 5, 0x2f3540); // posts for the ropes
    g.add(mesh(quay)); g.add(new THREE.Mesh(front().geometry(F, [0, 0, 0], 0.03), voxMat)); const lamps = new GlowSet(); for (let i = -36; i <= 36; i++) lamps.add(0.1, 9.35 - 0.35 * Math.abs(Math.sin((i * Math.PI) / 6)), i, [0xffc978, 0xff6a5a, 0x6affb0][Math.abs(i) % 3], 0.8, 1); for (let z = -36; z <= 36; z += 6) lamps.add(0.2, 7.3, z, 0xffd9a0, 1.9, 0); g.add(lamps.build(glowMat));
    this.plank = new THREE.Group(); this.plank.position.set(-0.3, 3.3, 6); const v = new Voxels(); v.box(0, 0, -5, 12, 1, 10, 0x9a663c); for (let x = 0; x < 12; x += 3) v.box(x, 1, -5, 1, 1, 10, 0xf1eee2); for (const z of [-5, 4]) { v.box(0, 4, z, 12, 1, 1, 0xf6f2e4); for (let x = 0; x < 12; x += 4) v.box(x, 1, z, 1, 3, 1, 0xf6f2e4); } this.plank.add(mesh(v)); g.add(this.plank);
    this.ropes = [-10, 10].map((z) => { const r = new Voxels(); for (let i = 0; i < 12; i++) r.box(i, Math.round(-3 * Math.sin((i / 11) * Math.PI)), Math.round(i * (z < 0 ? -0.5 : 0.5)), 1, 1, 1, 0xf3e3b8); const m = mesh(r); m.position.set(-0.6, 4.2, z); g.add(m); return m; });
  }
  update(t) {
    this.group.visible = t > T.dock - 60; const k = smooth(T.dock + 0.6, T.dock + 3.4, t); this.plank.rotation.z = 1.35 * (1 - k) - 0.06;
    for (const r of this.ropes) { r.visible = t > T.dock - 1; r.scale.x = Math.max(0.05, smooth(T.dock - 1, T.dock + 0.4, t)); }
  }
}
