import * as THREE from 'three';
import { rng } from './util.js';

const DIRS = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const OFF = 512;
const key = (x, y, z) => (x + OFF) * 1048576 + (y + OFF) * 1024 + (z + OFF);

// A small block model. Each block has a colour and a glow value. Corners get soft shade.
export class Voxels {
  constructor() { this.m = new Map(); }
  set(x, y, z, c, glow = 0) { this.m.set(key(x, y, z), { x, y, z, c, glow }); return this; }
  del(x, y, z) { this.m.delete(key(x, y, z)); return this; }
  has(x, y, z) { return this.m.has(key(x, y, z)); }
  get(x, y, z) { return this.m.get(key(x, y, z)); }
  box(x, y, z, w, h, d, c, glow = 0) {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) this.set(x + i, y + j, z + k, c, glow);
    return this;
  }
  cut(x, y, z, w, h, d) {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) this.del(x + i, y + j, z + k);
    return this;
  }
  // Put thin snow on blocks that see the sky.
  snow(chance, seed = 5, color = 0xeef4ff, test = () => true) {
    const r = rng(seed);
    for (const b of [...this.m.values()]) {
      if (b.glow || this.has(b.x, b.y + 1, b.z) || !test(b)) continue;
      if (r() < chance) this.m.set(key(b.x, b.y, b.z), { ...b, c: color });
    }
    return this;
  }
  geometry(size, origin = [0, 0, 0], jitter = 0.05) {
    const pos = [], nor = [], col = [], glow = [], idx = [];
    const c = new THREE.Color();
    for (const b of this.m.values()) {
      const h = Math.abs(Math.sin(b.x * 12.9898 + b.y * 78.233 + b.z * 37.719) * 43758.5453) % 1;
      c.setHex(b.c).multiplyScalar(1 + (h - 0.5) * 2 * jitter);
      for (const { n, u, v } of DIRS) {
        if (this.has(b.x + n[0], b.y + n[1], b.z + n[2])) continue;
        const base = pos.length / 3;
        const ao = [];
        for (const [a, d] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const su = a ? 1 : -1, sv = d ? 1 : -1;
          const at = (p, q) => this.has(b.x + n[0] + u[0] * p + v[0] * q, b.y + n[1] + u[1] * p + v[1] * q, b.z + n[2] + u[2] * p + v[2] * q);
          const s1 = at(su, 0), s2 = at(0, sv), cr = at(su, sv);
          const o = s1 && s2 ? 0 : 3 - (s1 + s2 + cr);
          ao.push(o);
          const shade = b.glow ? 1 : 0.55 + 0.15 * o;
          for (let i = 0; i < 3; i++) {
            const p = [b.x, b.y, b.z][i] + Math.max(n[i], 0) + u[i] * a + v[i] * d;
            pos.push((p - origin[i]) * size);
          }
          nor.push(...n);
          col.push(c.r * shade, c.g * shade, c.b * shade);
          glow.push(b.glow);
        }
        if (ao[0] + ao[2] > ao[1] + ao[3]) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 1));
    g.setIndex(idx);
    return g;
  }
}

// Lit block material. Glow blocks shine by themselves.
export function voxelMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  return m;
}
