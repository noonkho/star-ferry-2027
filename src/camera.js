import * as THREE from 'three';
import { clamp, smooth, lerp } from './util.js';
import { T } from './timeline.js';
import { COUPLE_X, DECK_Y } from './world/ferry.js';

const X = COUPLE_X, Y = DECK_Y;
// Film shots. Points are in ferry metres: x = forward, y = up, z = right side.
// p = camera place, l = the point it looks at, f = view angle on a phone, tilt = toy blur.
export const SHOTS = [
  { from: -1e9, keys: [{ t: -54, p: [X + 5.4, Y + 1.75, 0.9], l: [X, Y + 1.75, 0.02], f: 50, tilt: 0.4 }] },
  { from: -54, keys: [ // Kowloon behind us
    { t: -54, p: [44, 9, 17], l: [-6, 12, -3], f: 60, tilt: 0.7 }, { t: -43, p: [57, 14.5, 29], l: [-6, 13, -2], f: 60, tilt: 0.7 }] },
  { from: -43, keys: [
    { t: -43, p: [-40, 25, 12], l: [30, 14, 0], f: 62, tilt: 0.8 }, { t: -35, p: [-6, 17, 3], l: [50, 18, 0], f: 62, tilt: 0.5 }, { t: -28, p: [X - 7.4, Y + 2.5, 1.2], l: [X + 20, Y + 6, 0], f: 62, tilt: 0.3 }] },
  { from: -27, keys: [
    { t: -27, p: [X + 5.1, Y + 1.75, -1.7], l: [X, Y + 1.6, 0.02], f: 49, tilt: 0.35 }, { t: -18, p: [X + 4.7, Y + 1.7, 1.2], l: [X, Y + 1.6, 0.02], f: 48, tilt: 0.35 }] },
  { from: -18, hold: true, keys: [ // Wan Chai, then a slow turn along the full skyline
    { t: -18, p: [X - 2.9, Y + 1.9, 6.6], l: [X + 2.4, Y + 3.7, -6], f: 58, tilt: 0.3 }, { t: -12, p: [X - 3.6, Y + 1.95, 6.3], l: [X + 5.4, Y + 4.2, -8], f: 60, tilt: 0.25 }, { t: -7, p: [X - 5.3, Y + 1.9, 5.0], l: [X + 8, Y + 5.2, -8], f: 61, tilt: 0.2 },
    { t: -2, p: [X - 7.1, Y + 1.7, 0.5], l: [X + 20, Y + 8.6, -0.4], f: 60, tilt: 0.1 }, { t: 1, p: [X - 7.1, Y + 1.6, 0], l: [X + 20, Y + 9, 0], f: 60, tilt: 0 }, { t: 9, p: [X - 7.2, Y + 1.4, 0], l: [X + 20, Y + 10.2, 0], f: 62, tilt: 0 },
    { t: 15, p: [X - 7.2, Y + 1.2, 0], l: [X + 20, Y + 13, 0], f: 62, tilt: 0 }, { t: 26, p: [X - 7.2, Y + 1.2, 0], l: [X + 20, Y + 13, 0], f: 62, tilt: 0 }, { t: 30, p: [X - 6.2, Y + 1.2, 0], l: [X + 20, Y + 13, 0], f: 57, tilt: 0 }, { t: 32, p: [X - 7.4, Y + 1.2, 0], l: [X + 20, Y + 13, 0], f: 63, tilt: 0 }, // closer to the portal, then back when 2027 is born
    { t: 36, p: [X - 7.2, Y + 1.2, 0], l: [X + 20, Y + 13, 0], f: 62, tilt: 0 }, { t: 74, p: [X - 6.9, Y + 1.2, 0.2], l: [X + 20, Y + 13, 0.1], f: 62, tilt: 0 }, { t: 112.4, p: [X - 7.2, Y + 1.2, 0], l: [X + 20, Y + 13, 0], f: 62, tilt: 0 },
    { t: 117, p: [X - 2.7, Y + 1.45, 6.6], l: [X + 4.6, Y + 9.4, -14], f: 62, tilt: 0 }, { t: 136.5, p: [X - 2.2, Y + 1.4, 7.0], l: [X + 4.9, Y + 9.6, -14], f: 62, tilt: 0 }, { t: 154.5, p: [X - 2.6, Y + 1.4, 6.8], l: [X + 4.6, Y + 10, -14], f: 63, tilt: 0 },
    { t: 171.5, p: [X - 3.2, Y + 1.7, 7.9], l: [X + 4.4, Y + 10, -14], f: 64, tilt: 0 }] },
  { from: 173, keys: [ // from the air: into the berth at Pier 7
    { t: 173, p: [-54, 27, -27], l: [22, 15, 5], f: 60, tilt: 0.8 }, { t: 181.5, p: [-40, 20, -25], l: [20, 14, 4], f: 60, tilt: 0.7 }] },
  { from: 182, keys: [{ t: 182, p: [47, 15, -21], l: [-6, 10, 5], f: 58, tilt: 0.6 }, { t: 193, p: [38, 11.5, -14], l: [-6, 11.5, 6], f: 56, tilt: 0.4 }] },
  { from: 193.5, keys: [{ t: 193.5, p: [X + 5.3, Y + 1.8, -2.0], l: [X, Y + 2.1, 0.1], f: 54, tilt: 0.3 }, { t: 205, p: [X + 5.0, Y + 1.8, -1.5], l: [X, Y + 2.1, 0.1], f: 54, tilt: 0.3 }] },
];

// Smooth curve through all points of a shot.
function curve(keys, t, get) {
  const n = keys.length; if (n === 1 || t <= keys[0].t) return get(keys[0]); if (t >= keys[n - 1].t) return get(keys[n - 1]);
  let i = 0; while (t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], d = b.t - a.t, k = (t - a.t) / d, va = get(a), vb = get(b);
  const slope = (q) => { // never swing past a key
    if (q === 0 || q === n - 1) return 0; const s1 = (get(keys[q]) - get(keys[q - 1])) / (keys[q].t - keys[q - 1].t), s2 = (get(keys[q + 1]) - get(keys[q])) / (keys[q + 1].t - keys[q].t);
    return s1 * s2 <= 0 ? 0 : Math.sign(s1) * Math.min(Math.abs(s1 + s2) / 2, 3 * Math.abs(s1), 3 * Math.abs(s2));
  };
  const k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * va + (k3 - 2 * k2 + k) * d * slope(i) + (-2 * k3 + 3 * k2) * vb + (k3 - k2) * d * slope(i + 1);
}

export class CameraRig {
  constructor(camera) { this.c = camera; this.view = 'film'; this.me = 'noon'; this.yaw = 0; this.pitch = 0; this.drag = false; this.tilt = 0; this.fade = 1; this.p = new THREE.Vector3(); this.l = new THREE.Vector3(); }
  turn(dx, dy) { const lim = this.view === 'film' ? 0.55 : Math.PI; this.yaw = clamp(this.yaw + dx, -lim, lim); this.pitch = clamp(this.pitch + dy, -0.5, this.view === 'film' ? 0.35 : 0.8); }
  // aim: how much the show wants the eye to look up (drones) and left (fireworks)
  // hold: how far the boat has turned while the eyes must stay on the fireworks
  update(t, dt, ship, hold = 0) {
    if (!this.drag) { const k = Math.exp(-dt * (this.view === 'film' ? 1.6 : 0.25)); this.yaw *= k; this.pitch *= k; }
    let f, p = this.p, l = this.l; this.fade = 1; this.peek = 0; let turn = 0;
    if (this.view === 'film') {
      let s = SHOTS[0], q = 0; SHOTS.forEach((x, i) => { if (t >= x.from) { s = x; q = i; } });
      for (const a of ['x', 'y', 'z']) { const i = 'xyz'.indexOf(a); p[a] = curve(s.keys, t, (k) => k.p[i]); l[a] = curve(s.keys, t, (k) => k.l[i]); }
      f = curve(s.keys, t, (k) => k.f); if (s.hold) turn = hold; this.tilt = curve(s.keys, t, (k) => k.tilt);
      const joined = q > 0 && s.keys[0].p.every((v, i) => v === SHOTS[q - 1].keys.at(-1).p[i]); // no dip when the shot goes on
      const next = SHOTS[q + 1], nextJoined = next && next.keys[0].p.every((v, i) => v === s.keys.at(-1).p[i]);
      if (q > 0 && !joined) this.fade = smooth(s.from, s.from + 0.7, t); if (next && !nextJoined) this.fade = Math.min(this.fade, 1 - smooth(next.from - 0.45, next.from, t));
      const w = q === 0 ? 1 : smooth(205, 213, t); p.x += w * Math.sin(t * 0.11) * 0.25; p.z += w * Math.sin(t * 0.13) * 0.45;
    } else {
      const up = smooth(7, 13, t) * (1 - smooth(T.fireworks - 4, T.fireworks, t)), left = smooth(T.fireworks - 2, T.fireworks + 2, t) * (1 - smooth(T.dock - 16, T.dock - 13, t)), side = this.me === 'noon' ? -1 : 1;
      if (this.view === 'third') p.set(X - 5.4 - 1.8 * up, Y + 2.3 - 1.1 * up, 0.2); else { // turn to your love: step back a little, and look at the face
        const y = -side * this.yaw; this.peek = smooth(0.35, 1.05, y) * (1 - smooth(1.9, 2.6, y)); p.set(X + 0.1 + 0.75 * this.peek + left * 1.3, Y + (this.me === 'noon' ? 1.62 : 1.5), side * (1 + 0.42 * this.peek)); }
      const el = 0.10 + up * (this.view === 'third' ? 0.32 : 0.40) + left * 0.26, az = -left * 1.24; turn = hold * left;
      l.set(p.x + Math.cos(el) * Math.cos(az), p.y + Math.sin(el), p.z + Math.cos(el) * Math.sin(az)); if (this.view === 'third' && left > 0) { const dx = left * 2.9, dz = left * 6.5, dy = -left * 0.8; p.x += dx; l.x += dx; p.y += dy; l.y += dy; p.z += dz; l.z += dz; }
      f = 62; this.tilt = 0;
    }
    if (turn) for (const v of [p, l]) { const x = v.x - X, c = Math.cos(turn), q = Math.sin(turn); v.x = X + x * c - v.z * q; v.z = x * q + v.z * c; }
    // Drag: film turns the head a little; third person goes round the couple; first person turns freely.
    const d = l.clone().sub(p), len = d.length(); let az = Math.atan2(d.z, d.x) + this.yaw, el = clamp(Math.asin(d.y / len) + this.pitch, -1.2, 1.35);
    if (this.view === 'third' && Math.abs(this.yaw) > 0.001) { const o = new THREE.Vector3(X, 0, 0), a = p.clone().sub(o), y = p.y; a.y = 0; a.applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.yaw); p.copy(o).add(a); p.y = y; }
    if (this.peek > 0) { const s = this.me === 'noon' ? 1 : -1; az = lerp(az, Math.atan2(s * 0.45 - p.z, X - p.x), this.peek * 0.9); el = lerp(el, this.pitch * 0.4 - 0.06, this.peek * 0.9); }
    l.set(p.x + Math.cos(el) * Math.cos(az), p.y + Math.sin(el), p.z + Math.cos(el) * Math.sin(az));
    if (this.free) { p.set(...this.free.p); l.set(...this.free.l); f = this.free.f; this.tilt = 0; this.fade = 1; } // only for test pictures: a camera at any place, in world metres
    const c = this.c, asp = c.aspect; let fov = f;
    if (asp > 0.75) fov = lerp(f, f * 0.74, clamp((asp - 0.75) / 0.9)); // a wide screen needs a smaller angle
    if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix(); }
    const at = (v) => (this.free ? v : ship.localToWorld(v.clone())); c.position.copy(at(p)); c.up.set(0, 1, 0); c.lookAt(at(l));
  }
}
