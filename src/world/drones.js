import * as THREE from 'three';
import { blockCells } from '../dots.js';
import { DRONE_WORDS } from '../words.js';
import { clamp, mod, rng, smooth } from '../util.js';
import { DRONES_AT, T } from '../timeline.js';
import { coupleArt, ferryArt, HEART, MINI } from './art.js';

export const N = 3300, M = 660; // drones for the picture, and drones that dance round it
const C = (h) => new THREE.Color(h), TAU = Math.PI * 2;
const PINK = C(0xff5fa2), CYAN = C(0x4fd8ff), GOLD = C(0xffc04a), WHITE = C(0xfff4de), RED = C(0xff3b4e), VIOLET = C(0xa77bff), MINT = C(0x6dffc0), ORANGE = C(0xff8a3c);
const mix = (a, b, k) => a.clone().lerp(b, clamp(k));
const rainbow = (k) => new THREE.Color().setHSL(mod(k, 1), 0.95, 0.62);
const fract = (x) => x - Math.floor(x), rnd = (x) => fract(Math.sin(x * 127.1 + 11.7) * 43758.5453);

// Each letter has only one colour. The computer and the phone use the same colours. tag = letter + its number, for example '21' is the second 2.
const YEAR = { 20: 0, '00': 1, 21: 2, 70: 3 }, year = (tag) => (tag in YEAR ? rainbow(0.02 + YEAR[tag] * 0.25) : null);
const letter = (map) => (u, v, ch, line, text, tag) => { for (const [set, c] of map) if (set.includes(ch)) return c; return year(tag) || WHITE; };
const NAMES = letter([['No', CYAN], ['與', WHITE], ['Jae', PINK], ['攜手', GOLD]]);
const names = (u, v, ch, line, text, tag) => (ch === 'n' || ch === 'o' ? (text.indexOf('J') >= 0 && (text.indexOf('N') < 0 || u > 0.5) ? PINK : CYAN) : NAMES(u, v, ch, line, text, tag));
const FIRST = letter([['許總', CYAN], ['呂', PINK], ['2026、', WHITE], ['初相識', GOLD]]);

// start = time when the drones begin to move into this picture. dance = what flies round it.
// carry = the part of the last picture that stays whole and flies to its new place. The other drones melt into the ring, and then make the rest.
export const SCENES = [
  { id: 'rise', start: DRONES_AT.rise, move: 5, words: 'meet', color: (u, v, ch, l, x, tag) => (tag === '總1' ? PINK : FIRST(u, v, ch, l, x, tag)), dance: [['comets', 1, [CYAN, PINK, GOLD]]] },
  { id: 'step', start: DRONES_AT.step, move: 3.4, carry: '2026', words: 'step', color: letter([['踏入', GOLD], ['2026', WHITE]]), dance: [['warp', 1, [GOLD, WHITE, CYAN]]] },
  { id: 'portal', start: DRONES_AT.portal, move: 2.4, shape: 'galaxy', dance: [['warp', 1, [VIOLET, CYAN, PINK]]] },
  { id: 'year', start: DRONES_AT.year, move: 2.6, words: 'year27', solid: true, color: letter([]), dance: [['shock', 0.6, [GOLD, WHITE, PINK]], ['pops', 0.4, [GOLD, PINK, CYAN]]] },
  { id: 'hello', start: DRONES_AT.hello, move: 3.6, carry: '2027', words: 'hello27', color: names, dance: [['ribbon', 0.55, [CYAN, PINK]], ['pops', 0.45, [GOLD, PINK, CYAN]]] },
  { id: 'newyear', start: DRONES_AT.newyear, move: 3.4, carry: '2027', words: 'newyear', color: letter([['新年', RED], ['快樂', GOLD]]), dance: [['parade', 0.55, ['lantern', 'star']], ['pops', 0.45, [GOLD, RED, ORANGE]]] },
  { id: 'everyyear', start: DRONES_AT.everyyear, move: 3.4, carry: '年', words: 'everyyear', color: letter([['年', GOLD], ['你', PINK], ['每一都', CYAN], ['同齊過', C(0x86b4ff)]]), dance: [['parade', 1, ['flower', 'sun', 'leaf', 'flake']]] }, // the four seasons
  { id: 'withyou', start: DRONES_AT.withyou, move: 3.4, carry: '你', words: 'withyou', color: letter([['有你', PINK], ['真好', C(0xffb8d4)]]), dance: [['parade', 1, ['heart']]] },
  { id: 'getwell', start: DRONES_AT.getwell, move: 3.4, carry: '好', words: 'getwell', color: letter([['♥', C(HEART)], ['快D', MINT], ['病好', C(0xb0ffdc)]]), dance: [['parade', 0.6, ['clover', 'heart']], ['ribbon', 0.4, [MINT, WHITE]]] },
  { id: 'ferry', start: DRONES_AT.ferry, move: 3.4, carry: '♥', art: ferryArt, dance: [['parade', 0.45, ['gull', 'star']], ['comets', 0.55, [CYAN, GOLD]]] },
  { id: 'couple', start: DRONES_AT.couple, move: 3.4, carry: '♥', art: coupleArt, fine: true, dance: [['parade', 0.6, ['star', 'heart']], ['comets', 0.4, [GOLD, PINK]]] },
  { id: 'heart', start: DRONES_AT.heart, move: 3.2, carry: '♥', shape: 'heart', spin: 0.8, dance: [['ribbon', 1, [PINK, GOLD]]] },
  { id: 'love', start: DRONES_AT.love, move: 3.2, carry: '♥', words: 'love', color: letter([['♥', C(HEART)], ['我愛你', RED], ['Joane', PINK]]), dance: [['parade', 0.5, ['heart']], ['pops', 0.5, [PINK, RED, GOLD]]] },
  { id: 'away', start: DRONES_AT.away, move: 4.5, shape: 'away', dance: [['off', 1]] },
];

export function sceneAt(t) {
  let i = -1;
  for (let k = 0; k < SCENES.length; k++) if (t >= SCENES[k].start) i = k;
  return { i, k: i < 0 ? 0 : clamp((t - SCENES[i].start) / SCENES[i].move) };
}

// All pictures fit in a box of w x h metres that faces the camera. rx, ry: the frame where the other drones dance.
function layout(scene, w, h, wide) {
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), tag = new Array(N), r = rng(scene.start * 10 + 3);
  let used = 0, dot = 2, rx = w * 0.5, ry = h * 0.42, rows = []; // rows: the box of each line of letters. Dancing drones are dark there.
  const put = (x, y, z, c, b = 1, name = '') => { if (used >= N) return; tag[used] = name; pos.set([x, y, z], used * 3); col.set([c.r * b, c.g * b, c.b * b], used * 3); used++; };
  const frame = (a, b) => { rx = Math.min(w * 0.55, Math.max(a / 2 + w * 0.05, w * 0.42)); ry = Math.min(h * (wide ? 0.6 : 0.56), Math.max(b / 2 + w * 0.09, h * 0.34)); };
  if (scene.words || scene.art) {
    const lines = scene.words && DRONE_WORDS[scene.words][wide ? 'wide' : 'tall'], a = scene.art ? scene.art() : blockCells(lines, 3, 0), n = a.cells.length;
    const pitch = Math.min(w / a.w, h / a.h, scene.fine ? 9 : w / 30), per = scene.fine ? 1 : n * 4 <= N ? 4 : n * 2 <= N ? 2 : 1;
    const off = per === 4 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : per === 2 ? [[-1, -1], [1, 1]] : [[0, 0]];
    const box = {}, seen = {}; // the name and the middle of each letter: one letter has one colour
    if (lines) { lines.forEach((l, y) => [...l].forEach((c, n) => { box[`${y},${n}`] = { tag: c + (seen[c] = (seen[c] ?? -1) + 1), x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }; })); for (const [x, y, q, , n] of a.cells) { const o = box[`${q},${n}`]; o.x0 = Math.min(o.x0, x); o.x1 = Math.max(o.x1, x); o.y0 = Math.min(o.y0, y); o.y1 = Math.max(o.y1, y); } }
    for (const deep of scene.solid ? [0, -1, 1] : [0]) for (const [x, y, q, ch, n] of a.cells) { // solid: three layers, so that the letters are thick when they turn
      const o = lines && box[`${q},${n}`], name = o ? o.tag : q === HEART ? '♥0' : '', c = scene.art ? C(q) : scene.color((o.x0 + o.x1) / 2 / a.w, (o.y0 + o.y1) / 2 / a.h, ch, q, lines[q], name), dark = c.r + c.g + c.b < 0.02;
      for (const [i, j] of off) put((x + 0.5 - a.w / 2 + i * 0.25) * pitch, (a.h / 2 - y - 0.5 - j * 0.25) * pitch, deep * pitch * 0.9, c, dark ? 1 : (scene.art ? 0.55 : per === 4 ? 1 : 1.5) * (deep ? 0.42 : 1), name);
    }
    const edge = pitch * 0.9;
    for (const [x, y, q] of a.cells) { const i = scene.art ? 0 : q, X = (x + 0.5 - a.w / 2) * pitch, Y = (a.h / 2 - y - 0.5) * pitch, b = (rows[i] ||= [X, X, Y, Y]); b[0] = Math.min(b[0], X - edge); b[1] = Math.max(b[1], X + edge); b[2] = Math.min(b[2], Y - edge); b[3] = Math.max(b[3], Y + edge); }
    dot = scene.fine ? pitch * 1.62 : pitch * 0.98; frame(a.w * pitch, a.h * pitch);
  } else if (scene.shape === 'heart') {
    const s = Math.min(w, h) * 0.029, n = 1700;
    for (let i = 0; i < n; i++) {
      const a = i * 2.399963, q = i % 3 === 0 ? 1 : Math.sqrt(r());
      const hx = 16 * Math.sin(a) ** 3, hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      const z = Math.sqrt(Math.max(0, 1 - q * q)) * 6.5 * (i % 2 ? 1 : -1);
      put(hx * q * s, (hy * q + 2) * s, z * s, mix(RED, PINK, 0.5 + (hy * q) / 26), q > 0.98 ? 1.05 : 0.55, '♥0');
    }
    dot = s * 0.98; frame(34 * s, 32 * s);
  } else if (scene.shape === 'galaxy') { // six arms of light
    const R = Math.min(w * 0.52, h * (wide ? 0.52 : 0.62));
    for (let i = 0; i < N; i++) {
      const q = Math.sqrt((i + 0.5) / N), a = (i % 6) * (TAU / 6) + q * 3.6 + (r() - 0.5) * (0.62 - q * 0.3), c = q < 0.22 ? mix(WHITE, GOLD, q * 4) : q < 0.6 ? mix(GOLD, PINK, (q - 0.22) * 2.6) : mix(PINK, i % 2 ? VIOLET : CYAN, (q - 0.6) * 2.5);
      put(Math.cos(a) * R * q, Math.sin(a) * R * q, (r() - 0.5) * R * 0.25 * (1 - q), c, 0.5 + 0.5 * r());
    }
    dot = w / 62; rx = R; ry = R;
  } else {
    for (let i = 0; i < N; i++) { const a = r() * TAU, q = 1 + r() * 1.6; put(Math.cos(a) * w * q, h * (0.9 + r()), Math.sin(a) * w * 0.5, WHITE, 0); }
  }
  while (used < N) { const a = r() * TAU, q = 0.5 + r() * 0.5; put(Math.cos(a) * rx * q, Math.sin(a) * ry * q, (r() - 0.5) * 20, GOLD, 0); } // spare drones turn their light off
  return { pos, col, tag, dot, rx, ry, rows: rows.filter(Boolean) };
}

// Names of letters: '2026' -> 20, 00, 21, 60 (letter + how many times it came before).
const tagsOf = (text) => { const n = {}; return [...text].map((c) => c + (n[c] = (n[c] ?? -1) + 1)); };
// Give each drone its next place. First the part that stays whole: each dot goes to the same dot of the same letter.
function match(prev, next, carry) {
  const out = { ...next, pos: new Float32Array(N * 3), col: new Float32Array(N * 3), tag: new Array(N), keep: new Float32Array(N) }, taken = new Uint8Array(N), done = new Uint8Array(N);
  const lit = (o, i) => o.col[i * 3] + o.col[i * 3 + 1] + o.col[i * 3 + 2] > 0;
  const give = (from, to) => { for (let q = 0; q < 3; q++) { out.pos[from * 3 + q] = next.pos[to * 3 + q]; out.col[from * 3 + q] = next.col[to * 3 + q]; } out.tag[from] = next.tag[to]; taken[from] = done[to] = 1; };
  const part = (o, tag) => { const l = []; for (let i = 0; i < N; i++) if (o.tag[i] === tag) l.push(i); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const i of l) { x0 = Math.min(x0, o.pos[i * 3]); x1 = Math.max(x1, o.pos[i * 3]); y0 = Math.min(y0, o.pos[i * 3 + 1]); y1 = Math.max(y1, o.pos[i * 3 + 1]); }
    return l.map((i) => ({ i, x: (o.pos[i * 3] - x0) / (x1 - x0 || 1), y: (o.pos[i * 3 + 1] - y0) / (y1 - y0 || 1), z: Math.abs(o.pos[i * 3 + 2]) * 1e-5 })); };
  if (carry) { tagsOf(carry).forEach((t) => {
    const from = part(prev, t), to = part(next, t); for (const q of to) { let best = null, m = 1e9; for (const p of from) if (!taken[p.i]) { const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + p.z; if (d < m) { m = d; best = p; } } if (best) { give(best.i, q.i); out.keep[best.i] = 1; } } }); }
  const freeNext = [], freePrev = []; for (let i = 0; i < N; i++) { if (!done[i]) freeNext.push(i); if (!taken[i]) freePrev.push(i); }
  const sortKey = (o) => (i) => (lit(o, i) ? 0 : 1e6) + o.pos[i * 3] + o.pos[i * 3 + 1] * 0.13, a = sortKey(prev), b = sortKey(next);
  freePrev.sort((x, y) => a(x) - a(y)); freeNext.sort((x, y) => b(x) - b(y)); freePrev.forEach((i, q) => give(i, freeNext[q]));
  return out;
}

/* ---------- the dancers: each function says where drone j of n is at time t ---------- */
// o = answer: x, y, z, colour c, light b. f = frame: rx, ry, q (size of one small block). s = seconds from the start of the scene.
const DANCE = {
  // Bright heads with long tails that race round the words, in both directions.
  comets(o, j, n, t, s, f, cols) { const c = 8, i = j % c, tail = Math.floor(j / c) / (n / c), way = i % 2 ? 1 : -1, a = (i / c) * TAU + way * (t * (0.75 + 0.12 * (i % 3)) - tail * 0.8), w = 1 + 0.07 * Math.sin(3 * a + i * 2) + (rnd(j) - 0.5) * 0.05 * tail; o.x = Math.cos(a) * f.rx * w; o.y = Math.sin(a) * f.ry * w; o.z = Math.sin(a * 2 + i) * 14; o.c = cols[i % cols.length]; o.b = 1.25 * (1 - tail) ** 1.7; },
  // Two waves of light that twist round each other.
  ribbon(o, j, n, t, s, f, cols) { const k = j % 2, a = (j / n) * TAU, p = a * 8 + t * 1.9 + k * Math.PI, w = 1 + 0.065 * Math.sin(p); o.x = Math.cos(a) * f.rx * w; o.y = Math.sin(a) * f.ry * w; o.z = Math.cos(p) * 9; o.c = cols[k % cols.length]; o.b = 0.35 + 0.85 * Math.max(0, Math.sin(a * 3 - t * 2.4)) ** 3; },
  // Small pictures that sail round the words, turn, and beat.
  parade(o, j, n, t, s, f, shapes) { const list = shapes.map((x) => MINI[x]), big = Math.max(...list.map((x) => x.length)), c = Math.max(1, Math.floor(n / big)), i = j % c, e = Math.floor(j / c), m = list[i % list.length][e]; o.b = 0; o.x = o.y = o.z = 0; o.c = WHITE; if (!m) return;
    const a = (i / c) * TAU + t * 0.16, bob = 1 + 0.03 * Math.sin(t * 1.6 + i * 2.1), z = f.q * (1 + 0.16 * Math.sin(t * 3 + i * 1.7)), r = Math.sin(t * 1.1 + i) * 0.35, X = m[0] * z, Y = m[1] * z; o.x = Math.cos(a) * f.rx * bob + X * Math.cos(r) - Y * Math.sin(r); o.y = Math.sin(a) * f.ry * bob + X * Math.sin(r) + Y * Math.cos(r); o.z = 6; o.c = hex(m[2]); o.b = 0.62 + 0.22 * Math.sin(t * 3 + i * 1.7); },
  // Small star bursts that pop at new places.
  pops(o, j, n, t, s, f, cols) { const c = 9, i = j % c, e = Math.floor(j / c), m = Math.ceil(n / c), x = t / 2.1 + i / c, id = Math.floor(x) * 17 + i * 5, q = fract(x), a = f.tall ? (rnd(id) - 0.5) * 1.7 + (id % 2 ? 0.5 : 1.5) * Math.PI : rnd(id) * TAU, g = e * 2.39996, R = f.q * 9 * (1 - (1 - q) ** 2.4) * (e % 3 === 0 ? 0.55 : 1), y = 1 - (2 * (e + 0.5)) / m, k = Math.sqrt(1 - y * y); o.x = Math.cos(a) * f.rx + Math.cos(g) * k * R; o.y = Math.sin(a) * f.ry + y * R - q * q * f.q * 2; o.z = Math.sin(g) * k * R; o.c = cols[mod(id, cols.length)]; o.b = 1.2 * (1 - q) ** 1.4 * smooth(0, 0.06, q); },
  // Lines of light that fall into the middle, faster and faster.
  warp(o, j, n, t, s, f, cols) { const c = 44, i = j % c, tail = Math.floor(j / c) / (n / c), q = fract(rnd(i) + t * 0.42 - tail * 0.2), a = (i / c) * TAU + t * 0.35 + (1 - q) * 0.5, d = 1.45 * (1 - q) ** 1.5 + 0.16; o.x = Math.cos(a) * f.rx * d; o.y = Math.sin(a) * f.ry * 1.15 * d; o.z = -q * 30; o.c = cols[i % cols.length]; o.b = (1 - tail) * smooth(0, 0.25, q) * (1 - smooth(0.8, 1, q)); },
  // Rings that race outwards when 2027 is born.
  shock(o, j, n, t, s, f, cols) { const c = 3, i = j % c, a = (Math.floor(j / c) / (n / c)) * TAU, q = clamp((s - 0.1 - i * 0.42) / 2.6), d = 0.05 + 1.9 * (1 - (1 - q) ** 2.2); o.x = Math.cos(a) * f.rx * d; o.y = Math.sin(a) * f.rx * d * 0.92; o.z = i * 8; o.c = cols[i % cols.length]; o.b = q <= 0 || q >= 1 ? 0 : 1.5 * (1 - q) ** 1.5; },
  off(o, j) { o.x = (rnd(j) - 0.5) * 300; o.y = 160; o.z = 0; o.c = WHITE; o.b = 0; },
};
const HEX = {}, hex = (h) => (HEX[h] ??= C(h));

const VERT = `
  attribute vec3 aB, cA, cB; attribute float seed, keep; // keep: this drone belongs to the part that stays whole
  uniform float uTime,uScale,uK,uAngA,uAngB,uSizeA,uSizeB,uOn,uWait,uSwirl,uBurst,uDark; uniform vec2 uFlyA,uFlyB,uRing; varying vec4 vC;
  vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);}
  vec3 fly(vec3 p,vec2 f){float a=f.x*(1.6-min(1.,length(p.xy)/130.)),c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z)*f.y;} // turn round the middle, and grow or shrink
  void main(){
    float k=smoothstep(seed*.34,seed*.34+.66,uK);
    vec3 a=ry(uFlyA.x==0.&&uFlyA.y==1.?position:fly(position,uFlyA),uAngA), b=ry(uFlyB.x==0.&&uFlyB.y==1.?aB:fly(aB,uFlyB),uAngB);
    float mv=min(1.,distance(a,b)/20.), arc=sin(3.14159*k)*mv;
    vec3 p=mix(a,b,k);
    p+=arc*uSwirl*vec3(sin(seed*40.+k*3.),cos(seed*31.+k*4.)*.5,sin(seed*57.)*1.3);
    float q=seed*6.2832*37.; p+=uBurst*sin(3.14159*pow(k,.6))*(.35+fract(seed*91.7))*vec3(cos(q),sin(q),sin(q*3.)*.4);
    p+=.22*vec3(sin(uTime*1.3+seed*50.),cos(uTime*1.1+seed*70.),0.);
    float glow=1.;
    if(uWait>.5){
      if(keep>.5){ k=smoothstep(.06,.60,uK); arc=0.; p=mix(a,b,k); p.z+=sin(3.14159*k)*26.; glow=1.+.6*sin(3.14159*k); }
      else { // old letter -> ring -> new letter
        float j=seed*.14, s1=smoothstep(j,.28+j,uK), s2=smoothstep(.46+j,.86+j,uK), qa=atan(a.y,a.x), dq=atan(b.y,b.x)-qa; dq-=6.28318*floor(dq/6.28318+.5);
        float q=qa+dq*smoothstep(.15,.75,uK)+1.5*uK, w=.93+.2*fract(seed*91.7);
        p=mix(mix(a,vec3(cos(q)*uRing.x*w,sin(q)*uRing.y*w,(fract(seed*57.3)-.5)*24.),s1),b,s2); k=s2; arc=0.; glow=1.-.5*s1*(1.-s2); }
      p+=.22*vec3(sin(uTime*1.3+seed*50.),cos(uTime*1.1+seed*70.),0.);
    }
    vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
    vec3 c=mix(cA,cB,k); c=mix(c,vec3(1.)*max(max(c.r,c.g),c.b),arc*.35);
    c*=glow*(.9+.1*sin(uTime*3.+seed*90.));
    float lum=max(max(c.r,c.g),c.b);
    vC=vec4(c*uOn*1.7,.88*uOn*mix(smoothstep(0.,.25,lum),smoothstep(0.,.0015,lum),uDark)); gl_PointSize=lum*uOn<(uDark>0.?.0004:.01)?0.:clamp(mix(uSizeA,uSizeB,k)*uScale/max(-v.z,1.),2.2,60.);
  }`;
// The middle of a dot covers what is behind it. So a drone can also be dark: this makes black eyes.
const FRAG = `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard;
  float core=smoothstep(.62,.3,d); gl_FragColor=vec4(vC.rgb*(core+.28*pow(1.-d,2.))+vec3(.25)*core*vC.rgb,core*vC.a); }`;

function points(n, uniforms, r) {
  const g = new THREE.BufferGeometry(), seed = new Float32Array(n); for (let i = 0; i < n; i++) seed[i] = r();
  for (const a of ['position', 'aB', 'cA', 'cB']) { const b = new THREE.BufferAttribute(new Float32Array(n * 3), 3); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(a, b); }
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1)); g.setAttribute('keep', new THREE.BufferAttribute(new Float32Array(n), 1));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, vertexShader: VERT, fragmentShader: FRAG,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
  p.frustumCulled = false; p.renderOrder = 6; p.layers.enable(1); return p;
}

export class Drones {
  constructor(uniforms) {
    const v = (value) => ({ value }), r = rng(99);
    this.u = { uDark: v(0), uWait: v(0), uRing: v(new THREE.Vector2(1, 1)), uTime: uniforms.uTime, uScale: uniforms.uScale, uK: v(0), uAngA: v(0), uAngB: v(0), uSizeA: v(2), uSizeB: v(2), uOn: v(0), uSwirl: v(40), uBurst: v(0), uFlyA: v(new THREE.Vector2(0, 1)), uFlyB: v(new THREE.Vector2(0, 1)) };
    this.d = { ...this.u, uDark: v(0), uWait: v(0), uAngA: v(0), uAngB: v(0), uSizeA: v(2), uSizeB: v(2), uSwirl: v(20), uBurst: v(0), uFlyA: v(new THREE.Vector2(0, 1)), uFlyB: v(new THREE.Vector2(0, 1)) };
    this.points = points(N, this.u, r); this.dance = points(M, this.d, r);
    this.group = new THREE.Group(); this.group.add(this.points, this.dance); this.cur = -9;
  }
  // w,h: size of the picture box in metres. Call again when the screen changes.
  resize(w, h, wide) {
    if (this.w === w && this.h === h && this.wide === wide) return;
    Object.assign(this, { w, h, wide });
    const grid = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), tag: new Array(N), dot: w / 60, rx: w * 0.5, ry: h * 0.5, rows: [] };
    const cols = 60; // start: neat rows just over the water
    for (let i = 0; i < N; i++) { grid.pos.set([((i % cols) / (cols - 1) - 0.5) * w * 1.1, -h * 1.05, (Math.floor(i / cols) - 20) * 3.2], i * 3); grid.col.set([0.25, 0.4, 0.6], i * 3); }
    this.plan = [grid];
    for (const s of SCENES) this.plan.push(match(this.plan[this.plan.length - 1], layout(s, w, h, wide), s.carry));
    this.cur = -9;
  }
  // The portal turns faster and faster, then falls into one point.
  fly(s, t) { if (!s || s.id !== 'portal') return [0, 1]; const x = t - s.start; return [-(0.5 * x + 0.16 * x ** 3), 1 - 0.975 * smooth(4.0, 5.45, x) ** 1.5]; }
  dancers(which, i, t) {
    const s = SCENES[i], g = this.dance.geometry.attributes, P = g[which ? 'aB' : 'position'].array, K = g[which ? 'cB' : 'cA'].array, o = { x: 0, y: 0, z: 0, c: WHITE, b: 0 };
    if (!s) for (let j = 0; j < M; j++) { P[j * 3] = (j / M - 0.5) * this.w; P[j * 3 + 1] = -this.h * 1.05; P[j * 3 + 2] = 0; K[j * 3] = K[j * 3 + 1] = K[j * 3 + 2] = 0; }
    else {
      const f = { rx: this.plan[i + 1].rx, ry: this.plan[i + 1].ry, q: this.w / (this.wide ? 105 : 78), tall: !this.wide }, rows = this.plan[i + 1].rows; let j = 0;
      s.dance.forEach(([name, part, arg], e) => { const n = e === s.dance.length - 1 ? M - j : Math.floor(M * part), at = j; for (; j < at + n; j++) { DANCE[name](o, j - at, n, t, t - s.start, f, arg); if (rows.some((b) => o.x > b[0] && o.x < b[1] && o.y > b[2] && o.y < b[3])) o.b = 0; P[j * 3] = o.x; P[j * 3 + 1] = o.y; P[j * 3 + 2] = o.z; K[j * 3] = o.c.r * o.b; K[j * 3 + 1] = o.c.g * o.b; K[j * 3 + 2] = o.c.b * o.b; } });
    }
    for (const n of which ? ['aB', 'cB'] : ['position', 'cA']) g[n].needsUpdate = true;
  }
  update(t) {
    const { i, k } = sceneAt(t);
    const on = i >= 0 && t < SCENES[SCENES.length - 1].start + 5;
    this.group.visible = on; if (!on) return;
    const s = SCENES[i], x = t - s.start, a = this.plan[i], b = this.plan[i + 1], u = this.u;
    if (i !== this.cur) {
      const g = this.points.geometry.attributes;
      g.position.copyArray(a.pos); g.aB.copyArray(b.pos); g.cA.copyArray(a.col); g.cB.copyArray(b.col); g.keep.copyArray(b.keep);
      for (const n of ['position', 'aB', 'cA', 'cB', 'keep']) g[n].needsUpdate = true;
      this.cur = i;
    }
    if (k < 1) this.dancers(0, i - 1, t); this.dancers(1, i, t);
    const ang = (q) => (q && q.spin ? Math.sin((t - q.start) * 1.1) * q.spin : q && q.id === 'year' ? -TAU * (1 - smooth(0.2, 4.2, t - q.start)) : Math.sin(t * 0.5) * 0.07);
    u.uK.value = k; u.uAngA.value = ang(SCENES[i - 1]); u.uAngB.value = ang(s);
    u.uFlyA.value.set(...this.fly(SCENES[i - 1], t)); if (s.id === 'portal') u.uFlyA.value.set(this.fly(s, t)[0], 1); u.uFlyB.value.set(...this.fly(s, t)); // the letters turn with the gate
    u.uSizeA.value = a.dot; u.uSizeB.value = b.dot; this.d.uSizeA.value = this.d.uSizeB.value = this.w / (this.wide ? 60 : 46);
    u.uWait.value = s.carry ? 1 : 0; u.uRing.value.set((a.rx + b.rx) / 2, (a.ry + b.ry) / 2);
    u.uDark.value = s.id === 'couple' ? smooth(0.6, 1, k) : SCENES[i - 1]?.id === 'couple' ? 1 - smooth(0, 0.25, k) : 0; // black drones: only for the eyes
    u.uSwirl.value = s.id === 'rise' ? this.w * 0.05 : s.id === 'year' ? 0 : this.w * 0.1; u.uBurst.value = s.id === 'year' ? this.w * 0.62 : 0;
    u.uOn.value = clamp((t - T.drones) / 1.5) * (1 + (s.id === 'portal' ? 0.5 * smooth(3.6, 5.4, x) : s.id === 'year' ? 0.9 * Math.exp(-x * 1.6) : 0));
  }
}
