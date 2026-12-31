import * as THREE from 'three';
import { Voxels } from '../voxel.js';
import { clamp, mod, rng, smooth } from '../util.js';
import { DRONES_AT, T } from '../timeline.js';

const S = 0.072; // one block of a person, in metres
const mesh = (v, mat, origin) => { const m = new THREE.Mesh(v.geometry(S, origin, 0.035), mat); return m; };

// Head: 10 wide, 9 high, 9 deep. The face looks to +z.
function skull(h, skin) { h.box(-5, 0, -4, 10, 9, 9, skin); for (const x of [-5, 4]) for (const z of [-4, 4]) h.del(x, 0, z); }

// Face details use half-size blocks: a grid of 20 x 18 on the front of the head.
const FACES = {
  noon: { pal: { e: 0x1c1311, g: 0xffffff, b: 0x2a1d18, t: 0xffffff, m: 0x8e2f35, n: 0xd99b74, r: 0xe9927c }, base: [
    '....................', '....................', '....................', '....................', '....................', '..bbbb........bbbb..', '.bbbbb........bbbbb.', '....................', '....................', '....................', '....................', '.........nn.........', '..rr............rr..', '.rrr.tttttttttt.rrr.', '.....mttttttttm.....', '......mmmmmmmm......', '....................', '....................'],
    open: ['...ge..........ge...', '..eeee........eeee..', '..eeee........eeee..', '..eeee........eeee..'], shut: ['....................', '...ee..........ee...', '..e..e........e..e..', '....................'], y: 8 },
  joanne: { pal: { e: 0x2a1713, g: 0xffffff, b: 0x4a2c22, m: 0xd8485c, l: 0xf08a94, n: 0xe7ac90, r: 0xff9ca6 }, base: [
    '....................', '....................', '....................', '....................', '....................', '....................', '....................', '....................', '....................', '....................', '....................', '....................', '.rrrr....nn....rrrr.', '.rrrr..........rrrr.', '......m......m......', '.......mmmmmm.......', '........llll........', '....................'],
    open: ['.e.eee........eee.e.', '..egee........egee..', '..eeee........eeee..', '..eeee........eeee..', '...ege........ege...'], shut: ['....................', '....................', '...ee..........ee...', '..e..e........e..e..', '.e................e.'], y: 7 },
};
function faceParts(mat, who) {
  const F = FACES[who], g = new THREE.Group(), out = {};
  const make = (rows, y0) => { const v = new Voxels(); rows.forEach((row, y) => [...row].forEach((c, x) => { if (F.pal[c] !== undefined) v.set(x - 10, 17 - y - y0, 0, F.pal[c], c === 'g' ? 0.5 : c === 't' ? 0.12 : 0); })); return new THREE.Mesh(v.geometry(S / 2, [0, 0, 0.35], 0), mat); };
  g.add(make(F.base, 0)); out.open = make(F.open, F.y); out.shut = make(F.shut, F.y); g.add(out.open, out.shut); g.position.z = 5 * S; out.g = g; return out;
}

function noonHead() {
  const h = new Voxels(), r = rng(27), skin = 0xf3c199; skull(h, skin);
  const hair = 0x2b2422, hi = 0x4a4048, fade = 0x5a4840;
  h.box(-6, 3, -1, 1, 3, 2, skin).box(5, 3, -1, 1, 3, 2, skin); // ears
  for (let z = -4; z <= 1; z++) for (let y = 3; y <= 8; y++) for (const x of [-5, 4]) if (!(z > -2 && y < 6)) h.set(x, y, z, y < 6 ? fade : hair);
  h.box(-5, 4, -5, 10, 5, 1, hair).box(-4, 2, -5, 8, 2, 1, fade);
  // Thick wavy top that lifts at the front.
  for (let x = -5; x < 5; x++) for (let z = -5; z <= 5; z++) {
    const up = 1 + Math.round(1 + r() * 1.3 + (z > 1 ? 1 : 0)) - (Math.abs(x + 0.5) > 4 ? 1 : 0);
    if (z === 5 && r() < 0.3) continue;
    for (let y = 0; y < up; y++) h.set(x, 9 + y, z, y === up - 1 && r() < 0.45 ? hi : hair);
  }
  h.box(-4, 8, 4, 8, 1, 1, hair);
  return h;
}

function joanneHead() {
  const h = new Voxels(), r = rng(12); skull(h, 0xffdcc2);
  const hair = 0x3b2a27, light = 0x57403a;
  const c = (x = 0) => (r() < 0.16 || (Math.abs(x) % 4 === 2 && r() < 0.5) ? light : hair);
  for (let x = -5; x < 5; x++) for (let z = -5; z <= 4; z++) h.set(x, 9, z, c(x));
  for (let x = -4; x < 4; x++) for (let z = -4; z <= 3; z++) h.set(x, 10, z, z === 0 ? 0x6e524a : c(x)); // light band
  for (let y = -6; y <= 9; y++) for (let x = -5; x < 5; x++) { if (y < -4 && (x + 20) % 3 === 0) continue; h.set(x, y, -5, y === 5 ? 0x6e524a : c(x)); } // long back
  for (const x of [-6, 5]) for (let z = -5; z <= 3; z++) for (let y = z > 1 ? -5 : -2; y <= 8; y++) { if (z === 0 && y < 3) continue; h.set(x, y, z, c(z)); }
  for (const x of [-6, 5]) for (let y = -5; y <= 7; y++) h.set(x, y, 4, c(y));
  for (let x = -5; x < 5; x++) { h.set(x, 8, 5, c(x)).set(x, 7, 5, c(x)); if (x !== -2 && x !== 2) h.set(x, 6, 5, c(x)); if (x === -5 || x === 4 || x === 0) h.set(x, 5, 5, c(x)); } // thin fringe
  h.box(1, 11, -1, 4, 1, 3, 0xffffff).box(2, 12, -1, 2, 2, 2, 0xe0283a).set(3, 14, 0, 0xffffff); // little Santa hat clip
  h.set(1, 11, 2, 0x3fae5a).set(4, 11, 2, 0x3fae5a).set(2, 11, 2, 0xffd45a, 0.8);
  h.set(-7, 1, 2, 0xffe08a, 0.7).set(6, 1, 2, 0xffe08a, 0.7); // earrings
  return h;
}

function person(mat, who) {
  const g = new THREE.Group(), body = new THREE.Group(), n = who === 'noon';
  const legH = n ? 7 : 6, bodyH = n ? 8 : 7, w = n ? 8 : 7;
  const legs = new Voxels();
  if (n) { // blue jeans, white shoes
    legs.box(-4, 1, -2, 4, 6, 4, 0x3f66a6).box(0, 1, -2, 4, 6, 4, 0x385d9a).box(-4, 0, -2, 3, 1, 5, 0xf2f2ee).box(1, 0, -2, 3, 1, 5, 0xf2f2ee);
    for (const x of [-3, 2]) legs.box(x, 2, 1, 1, 4, 1, 0x5a82c4); legs.cut(-1, 1, 1, 2, 5, 1).cut(-1, 1, -2, 2, 5, 1);
  } else { // long black skirt, brown shoes
    legs.box(-4, 1, -3, 8, 4, 6, 0x23242e).box(-3, 5, -2, 7, 1, 5, 0x2b2c38).box(-3, 0, -1, 2, 1, 4, 0x5a3626).box(1, 0, -1, 2, 1, 4, 0x5a3626);
    for (let x = -4; x < 4; x += 2) legs.box(x, 1, 2, 1, 4, 1, 0x343645).box(x, 1, -3, 1, 4, 1, 0x343645);
  }
  g.add(mesh(legs, mat, [0, 0, 0]));
  const b = new Voxels(), x0 = n ? -4 : -3;
  if (n) { // open black shirt with two pockets, dark red T-shirt
    b.box(x0, 0, -3, w, bodyH, 6, 0x2a2b33).box(-2, 0, 2, 4, bodyH, 1, 0x8c1c30).box(-1, 7, 2, 2, 1, 1, 0xf3c199);
    for (const x of [-3, 2]) b.box(x, 0, 2, 1, bodyH, 1, 0x3a3c47); b.box(-4, 7, 2, 2, 1, 1, 0x474a57).box(2, 7, 2, 2, 1, 1, 0x474a57);
    b.set(-4, 4, 2, 0x4a4d5b).set(3, 4, 2, 0x4a4d5b).set(-4, 5, 2, 0x5b5f70).set(3, 5, 2, 0x5b5f70).set(-3, 2, 2, 0xb8bac4).box(-4, 0, -3, 8, 1, 1, 0x363843).box(-4, 6, -3, 8, 1, 1, 0x3b3e4a);
  } else { // open dark grey cardigan, white shirt
    const r = rng(8);
    for (let x = x0; x < x0 + w; x++) for (let y = 0; y < bodyH; y++) for (let z = -3; z < 3; z++) b.set(x, y, z, y === 0 ? 0x666b75 : (x + y) % 2 ? 0x5b606a : r() < 0.5 ? 0x4c515b : 0x535862);
    b.box(-1, 0, 2, 3, bodyH, 1, 0xfaf6ee).set(0, 2, 2, 0xd8d0c0).set(0, 4, 2, 0xd8d0c0).set(0, 6, 2, 0xffdcc2); b.box(-1, 6, 3, 1, 1, 1, 0xffffff).box(1, 6, 3, 1, 1, 1, 0xffffff); // white collar
    for (const x of [-2, 2]) b.box(x, 0, 2, 1, bodyH, 1, 0x757b87);
  }
  body.position.y = legH * S; body.add(mesh(b, mat, [0, 0, 0])); g.add(body);
  const head = new THREE.Group(); head.position.y = bodyH * S; head.add(mesh(n ? noonHead() : joanneHead(), mat, [0, 0, 0])); const face = faceParts(mat, who); head.add(face.g); body.add(head);
  const arms = [-1, 1].map((side) => {
    const a = new Voxels(), skin = n ? 0xf3c199 : 0xffdcc2, cloth = n ? 0x2e3039 : 0x545963;
    const len = n ? 7 : 6;
    a.box(-1, -len, -1, 3, len + 1, 3, cloth);
    if (!n) for (let y = -len; y <= 0; y += 2) a.box(-1, y, -1, 3, 1, 3, 0x646a76);
    a.box(-1, -len - 2, -1, 3, 2, 3, skin);
    if (!n) a.set(0, -len - 2, 1, 0xa3202e).set(1, -len - 2, 1, 0xa3202e);
    if (side === (n ? 1 : -1)) a.box(-1, -len, -1, 3, 1, 3, 0x15161a).set(0, -len, 2, 0x7fe0ff, 0.6); // watch
    const p = new THREE.Group(); p.position.set(side * (w / 2 + 0.6) * S + (n ? 0 : 0.5 * S), (bodyH - 1.5) * S, 0);
    p.add(mesh(a, mat, [0.5, 0, 0.5])); body.add(p); return p;
  });
  return { g, body, head, face, armL: arms[0], armR: arms[1], h: (legH + bodyH + 9) * S };
}

// Both people. `side`: local +x of each person is their left hand side when we see the face.
export class Couple {
  constructor(mat) {
    this.group = new THREE.Group();
    this.noon = person(mat, 'noon'); this.joanne = person(mat, 'joanne');
        this.group.add(this.noon.g, this.joanne.g);
    this.wave = { noon: -99, joanne: -99 };
  }
  // t: show time. now: seconds on the page clock, for taps.
  update(t, now, calm = 1) {
    const { noon: n, joanne: j } = this;
    const breathe = Math.sin(t * 1.9) * 0.012, sway = Math.sin(t * 0.8) * 0.03 * calm;
    n.body.scale.y = 1 + breathe; j.body.scale.y = 1 + Math.sin(t * 1.9 + 0.8) * 0.012;
    const close = smooth(-40, -30, t);                    // they move together
    const look = smooth(T0, T0 + 3, t) * (1 - smooth(T.fireworks - 4, T.fireworks - 1, t) * 0.25); // look up at the drones
    const cheer = pulse(t, -0.2, 7) + pulse(t, 30.4, 35) + pulse(t, T.finale + 1, T.dock - 16);
    const glance = pulse(t, -23, -18) + pulse(t, 5, 9) + pulse(t, DRONES_AT.couple + 1, DRONES_AT.heart) + pulse(t, DRONES_AT.love + 1, DRONES_AT.away - 2) + pulse(t, T.dock + 3, 1e6);
    const room = 0.06 * clamp(glance); n.g.position.x = 0.62 - close * 0.13 + room; j.g.position.x = -0.58 + close * 0.13 - room; // room: the heads do not touch when they turn
    n.g.rotation.z = sway * 0.5 + close * 0.02; j.g.rotation.z = sway * 0.5 - close * 0.03;
    const blink = (o) => mod(t + o, 4.3) < 0.13, joy = pulse(t, 0.2, 7) + pulse(t, 30.4, 35) + pulse(t, T.finale + 1, T.dock - 16);
    n.head.rotation.set(-0.3 * look + 0.04 * glance, -0.27 * glance, 0.05 * close + sway);
    j.head.rotation.set(-0.34 * look - 0.05 * glance, 0.27 * glance, -0.08 * close + sway);
    for (const [p, o] of [[n, 0], [j, 1.9]]) { const shut = blink(o) || joy > 0.5 || (p === j && glance > 0.7); p.face.open.visible = !shut; p.face.shut.visible = shut; }
    // Inside arms meet: they hold hands.
    n.armL.rotation.set(-0.15 * close, 0, -0.1 - 0.22 * close); j.armR.rotation.set(-0.15 * close, 0, 0.1 + 0.22 * close);
    n.armR.rotation.set(Math.sin(t * 1.1) * 0.05, 0, 0.1); j.armL.rotation.set(Math.sin(t * 1.1 + 1) * 0.05, 0, -0.1);
    const up = 2.65 * Math.min(1, cheer);
    if (up > 0.01) {
      n.armR.rotation.set(0, 0, 0.1 + up + Math.sin(t * 9) * 0.16 * cheer); j.armL.rotation.set(0, 0, -0.1 - up - Math.sin(t * 9 + 1) * 0.16 * cheer);
    }
    const hop = Math.abs(Math.sin(t * 6.2)) * 0.09 * pulse(t, 0, 4.2) * calm;
    n.g.position.y = hop; j.g.position.y = Math.abs(Math.sin(t * 6.2 + 0.7)) * 0.09 * pulse(t, 0, 4.2) * calm;
    for (const [who, p, arm, s] of [['noon', n, 'armR', 1], ['joanne', j, 'armL', -1]]) {
      const w = now - this.wave[who];
      if (w >= 0 && w < 2.4) {
        const k = smooth(0, 0.3, w) * (1 - smooth(2, 2.4, w));
        p[arm].rotation.z = s * (0.1 + k * (2.5 + Math.sin(w * 12) * 0.35)); p.g.position.y += k * 0.02;
      }
    }
  }
}
const T0 = 8.5;
function pulse(t, a, b) { return smooth(a, a + 0.6, t) * (1 - smooth(b - 0.8, b, t)); }
