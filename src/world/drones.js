import * as THREE from 'three';
import { blockCells } from '../dots.js';
import { DRONE_WORDS } from '../words.js';
import { clamp, mod, rng } from '../util.js';
import { DRONES_AT, T } from '../timeline.js';

export const N = 1800;
const C = (h) => new THREE.Color(h);
const PINK = C(0xff5fa2), CYAN = C(0x4fd8ff), GOLD = C(0xffc04a), WHITE = C(0xfff4de), RED = C(0xff3b4e), VIOLET = C(0xa77bff), MINT = C(0x6dffc0);
const mix = (a, b, k) => a.clone().lerp(b, clamp(k));
const rainbow = (k) => new THREE.Color().setHSL(mod(k, 1), 0.95, 0.62);

const ART = {
  couple: { pal: { h: 0x6f7dff, s: 0xffcfa6, b: 0x3f74ff, m: 0xff3d58, j: 0x4aa3ff, J: 0xd07b45, c: 0xc9d6ea, w: 0xffffff, k: 0xb07bff, r: 0xff3b6b, y: 0xffd25a, p: 0xff9fb8 }, rows: [
    '..............rr.rr..............', '.............rrrrrrr.............', '.............rrrrrrr.............', '..............rrrrr..............', '...............rrr...............', '................r................',
    '......h.hh.h...........rr........', '.....hhhhhhhh........JJJrwJ......', '....hhhhhhhhh.......JJJJJJJJ.....', '....hhsssssshh.....JJJJJJJJJJ....', '....hsssssssh......JJsssssssJ....', '....sswsssws.......JJswsssws.J...', '....sssssssss......JJssssssssJ...', '.....sswwwss.......JJpsrrsps.J...', '......sssss........JJ.sssss.JJ...',
    '....bbbmmbbbb......JJyryryryJJ...', '...bbbbmmbbbbb.....JcccwwcccJJ...', '...bb.bmmb.bbb....ccccwwwccccc...', '...bb.bmmb..bbb..ccc.cwwwc..cc...', '...bb.bmmb...bbsscc..cwwwc..cc...', '...ss.bbbb....sss....ccccc..ss...', '......jjjj...........kkkkk.......', '.....jjj.jjj........kkkkkkk......', '.....jjj.jjj........kkkkkkk......', '.....jj...jj.......kkkkkkkkk.....', '.....ww...www........ww.ww.......'] },
  ferry: { pal: { w: 0xfff6e4, g: 0x2ee08a, y: 0xffc35a, r: 0xff4a55, b: 0x3fa9ff, c: 0x8fe0ff, k: 0x8ea0c8 }, rows: [
    '.................kkkk..................', '.................wwww..................', '........gggggg...wrrw......gggggg......', '........wyyyyw...wwww......wyyyyw......', '........wyyyyw...wwww......wyyyyw......', '....wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww...', '....wyywyywyywyywyywyywyywyywyywyyww...', '....wyywyywyywyywyywyywyywyywyywyyww...', '...wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww..', '..ggyyggyyggyyggyyggyyggyyggyyggyygggg.', '.ggggggggggggggggggggggggggggggggggggg.', '..wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww..', '...ggggggggggggggggggggggggggggggggg...', '....ggggggggggggggggggggggggggggggg....', 'bb...bbbb....bbbb....bbbb....bbbb...bbb', '..ccc....cccc....cccc....cccc....ccc...'] },
};

const nameColor = (yearGold) => (u, v, line, wide, lines) => {
  if (wide) return line === 0 ? (u < 0.32 ? mix(CYAN, WHITE, u) : u < 0.46 ? WHITE : PINK) : (u < 0.45 ? GOLD : yearGold ? rainbow(u * 1.3) : WHITE);
  return [CYAN, WHITE, PINK, GOLD, yearGold ? rainbow(u * 0.8 + 0.02) : WHITE][line];
};

// start = time when the drones begin to move into this picture.
export const SCENES = [
  { id: 'rise', start: DRONES_AT.rise, move: 5.5, words: 'hello26', color: nameColor(false) },
  { id: 'year', start: DRONES_AT.year, move: 3.2, words: 'hello27', color: nameColor(true) },
  { id: 'newyear', start: DRONES_AT.newyear, move: 3, words: 'newyear', color: (u, v) => mix(RED, GOLD, v * 1.1) },
  { id: 'heart', start: DRONES_AT.heart, move: 3, shape: 'heart', spin: 0.8 },
  { id: 'withyou', start: DRONES_AT.withyou, move: 2.8, words: 'withyou', color: (u, v) => mix(PINK, WHITE, v * 0.55) },
  { id: 'couple', start: DRONES_AT.couple, move: 3, art: 'couple' },
  { id: 'everyyear', start: DRONES_AT.everyyear, move: 3, words: 'everyyear', color: (u, v) => mix(CYAN, VIOLET, u) },
  { id: 'getwell', start: DRONES_AT.getwell, move: 2.8, words: 'getwell', color: (u, v) => mix(MINT, WHITE, v * 0.5) },
  { id: 'ferry', start: DRONES_AT.ferry, move: 2.8, art: 'ferry' },
  { id: 'love', start: DRONES_AT.love, move: 3, words: 'love', color: (u, v, line, wide) => (wide ? (u < 0.42 ? RED : PINK) : line === 0 ? RED : PINK) },
  { id: 'away', start: DRONES_AT.away, move: 4.5, shape: 'away' },
];

export function sceneAt(t) {
  let i = -1;
  for (let k = 0; k < SCENES.length; k++) if (t >= SCENES[k].start) i = k;
  return { i, k: i < 0 ? 0 : clamp((t - SCENES[i].start) / SCENES[i].move) };
}

// All pictures fit in a box of w x h metres that faces the camera.
function layout(scene, w, h, wide) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), r = rng(scene.start * 10 + 3);
  let used = 0;
  const put = (x, y, z, c, b = 1) => { if (used >= N) return; pos.set([x, y, z], used * 3); col.set([c.r * b, c.g * b, c.b * b], used * 3); used++; };
  let cells = null, cw = 0, ch = 0, colorOf;
  if (scene.words) {
    const lines = DRONE_WORDS[scene.words][wide ? 'wide' : 'tall'];
    const b = blockCells(lines, 3, 0); cells = b.cells; cw = b.w; ch = b.h;
    colorOf = (x, y, line) => scene.color(x / cw, y / ch, line, wide, lines.length);
  } else if (scene.art) {
    const a = ART[scene.art]; cells = []; cw = Math.max(...a.rows.map((s) => s.length)); ch = a.rows.length;
    a.rows.forEach((row, y) => [...row].forEach((q, x) => { if (a.pal[q]) cells.push([x, y, a.pal[q]]); }));
    colorOf = (x, y, hex) => C(hex);
  }
  let pitch = 2;
  if (cells) {
    pitch = Math.min(w / cw, h / ch, w / 30);
    const per = cells.length * 4 <= N ? 4 : cells.length * 2 <= N ? 2 : 1;
    const off = per === 4 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : per === 2 ? [[-1, -1], [1, 1]] : [[0, 0]];
    for (const [x, y, extra] of cells) {
      const c = colorOf(x, y, extra);
      for (const [a, b] of off) put((x + 0.5 - cw / 2 + a * 0.25) * pitch, (ch / 2 - y - 0.5 - b * 0.25) * pitch, 0, c, scene.art ? 0.5 : per === 4 ? 1 : 1.5);
    }
  } else if (scene.shape === 'heart') {
    const s = Math.min(w, h) * 0.029, n = 1500;
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963, q = i % 3 === 0 ? 1 : Math.sqrt(r());
      const hx = 16 * Math.sin(a) ** 3, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      const z = Math.sqrt(Math.max(0, 1 - q * q)) * 6.5 * (i % 2 ? 1 : -1);
      put(hx * q * s, (hy * q + 2) * s, z * s, mix(RED, PINK, 0.5 + (hy * q) / 26), q > 0.98 ? 1.05 : 0.55);
    }
    pitch = s;
  } else {
    for (let i = 0; i < N; i++) { const a = r() * 6.283, q = 1 + r() * 1.6; put(Math.cos(a) * w * q, h * (0.9 + r()), Math.sin(a) * w * 0.5, WHITE, 0); }
  }
  // Spare drones: a few make a slow sparkle ring, the others turn their light off.
  let ring = 0;
  while (used < N) {
    const a = r() * Math.PI * 2, on = ring++ < 110;
    const rx = Math.min(w * 0.56, Math.max(cw * pitch * 0.5 + pitch * 3, w * 0.4)), ry = Math.max(ch * pitch * 0.5 + pitch * 5, h * 0.36);
    put(Math.cos(a) * rx * (1 + r() * 0.08), Math.sin(a) * ry * (1 + r() * 0.08), (r() - 0.5) * 20, GOLD, on ? 0.38 : 0);
  }
  return { pos, col, pitch };
}

// Give each drone its next place. Drones that already stand in the right place stay there.
function match(prev, next) {
  const out = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), pitch: next.pitch };
  const k = (p, i) => `${Math.round(p[i * 3] * 4)},${Math.round(p[i * 3 + 1] * 4)}`;
  const at = new Map(); const lit = (o, i) => o.col[i * 3] + o.col[i * 3 + 1] + o.col[i * 3 + 2] > 0.8;
  for (let i = 0; i < N; i++) if (lit(prev, i)) at.set(k(prev.pos, i), i);
  const freeNext = [], taken = new Uint8Array(N);
  const give = (from, to) => { for (let q = 0; q < 3; q++) { out.pos[from * 3 + q] = next.pos[to * 3 + q]; out.col[from * 3 + q] = next.col[to * 3 + q]; } taken[from] = 1; };
  for (let j = 0; j < N; j++) {
    const i = lit(next, j) ? at.get(k(next.pos, j)) : undefined;
    if (i !== undefined && !taken[i]) give(i, j); else freeNext.push(j);
  }
  const freePrev = []; for (let i = 0; i < N; i++) if (!taken[i]) freePrev.push(i);
  const sortKey = (o) => (i) => (lit(o, i) ? 0 : 1e6) + o.pos[i * 3] + o.pos[i * 3 + 1] * 0.13;
  const a = sortKey(prev), b = sortKey(next);
  freePrev.sort((x, y) => a(x) - a(y)); freeNext.sort((x, y) => b(x) - b(y));
  freePrev.forEach((i, q) => give(i, freeNext[q]));
  return out;
}

export class Drones {
  constructor(uniforms) {
    this.u = { uTime: uniforms.uTime, uScale: uniforms.uScale, uK: { value: 0 }, uAngA: { value: 0 }, uAngB: { value: 0 }, uSize: { value: 2 }, uOn: { value: 0 }, uSwirl: { value: 40 } };
    const g = new THREE.BufferGeometry(), r = rng(99), seed = new Float32Array(N);
    for (let i = 0; i < N; i++) seed[i] = r();
    for (const n of ['position', 'aB', 'cA', 'cB']) { const a = new THREE.BufferAttribute(new Float32Array(N * 3), 3); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); }
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aB, cA, cB; attribute float seed;
        uniform float uTime,uScale,uK,uAngA,uAngB,uSize,uOn,uSwirl; varying vec3 vC;
        vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
        void main(){
          float k=smoothstep(seed*.34,seed*.34+.66,uK);
          vec3 a=ry(position,uAngA), b=ry(aB,uAngB);
          float mv=min(1.,distance(a,b)/20.), arc=sin(3.14159*k)*mv;
          vec3 p=mix(a,b,k);
          p+=arc*uSwirl*vec3(sin(seed*40.+k*3.),cos(seed*31.+k*4.)*.5,sin(seed*57.)*1.3);
          p+=.22*vec3(sin(uTime*1.3+seed*50.),cos(uTime*1.1+seed*70.),0.);
          vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
          vec3 c=mix(cA,cB,k); c=mix(c,vec3(1.)*max(max(c.r,c.g),c.b),arc*.35);
          c*=.9+.1*sin(uTime*3.+seed*90.);
          float lum=max(max(c.r,c.g),c.b);
          vC=c*uOn*1.7; gl_PointSize=lum*uOn<.02?0.:clamp(uSize*uScale/max(-v.z,1.),2.2,60.);
        }`,
      fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
        float core=smoothstep(.62,.3,d); gl_FragColor=vec4(vC*(core+.28*pow(1.-d,2.))+vec3(.25)*core*vC,1.); }`,
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 6;
    this.group = new THREE.Group(); this.group.add(this.points); this.cur = -9;
  }
  // w,h: size of the picture box in metres. Call again when the screen changes.
  resize(w, h, wide) {
    if (this.w === w && this.h === h && this.wide === wide) return;
    Object.assign(this, { w, h, wide });
    const grid = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), pitch: w / 60 };
    const cols = 60; // start: neat rows just over the water
    for (let i = 0; i < N; i++) { grid.pos.set([((i % cols) / (cols - 1) - 0.5) * w * 1.1, -h * 1.05, (Math.floor(i / cols) - 15) * 3.2], i * 3); grid.col.set([0.25, 0.4, 0.6], i * 3); }
    this.plan = [grid];
    for (const s of SCENES) this.plan.push(match(this.plan[this.plan.length - 1], layout(s, w, h, wide)));
    this.cur = -9;
  }
  update(t) {
    const { i, k } = sceneAt(t);
    const on = i >= 0 && t < SCENES[SCENES.length - 1].start + 5;
    this.group.visible = on; if (!on) return;
    if (i !== this.cur) {
      const g = this.points.geometry.attributes, a = this.plan[i], b = this.plan[i + 1];
      g.position.copyArray(a.pos); g.aB.copyArray(b.pos); g.cA.copyArray(a.col); g.cB.copyArray(b.col);
      for (const n of ['position', 'aB', 'cA', 'cB']) g[n].needsUpdate = true;
      this.cur = i; this.pa = a.pitch; this.pb = b.pitch;
    }
    const ang = (s) => (s && s.spin ? Math.sin((t - s.start) * 1.1) * s.spin : Math.sin(t * 0.5) * 0.07);
    this.u.uK.value = k; this.u.uAngA.value = ang(SCENES[i - 1]); this.u.uAngB.value = ang(SCENES[i]);
    this.u.uSize.value = (this.pa + (this.pb - this.pa) * k) * 0.98;
    this.u.uSwirl.value = SCENES[i].id === 'rise' ? this.w * 0.05 : this.w * 0.1;
    this.u.uOn.value = clamp((t - T.drones) / 1.5);
  }
}
