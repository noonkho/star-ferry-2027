import * as THREE from 'three';
import { T, DRONES_AT, countDigit } from '../timeline.js';
import { smooth, lerp, mod, clamp } from '../util.js';
import { voxelMaterial } from '../voxel.js';
import { glowMaterial, GlowSet } from './glow.js';
import { buildFerry, COUPLE_X, DECK_Y } from './ferry.js';
import { Couple } from './people.js';
import { buildSky, buildSnow, Water } from './sky.js';
import { buildSkyline } from './skyline.js';
import { Signs } from './signs.js';
import { Drones } from './drones.js';
import { Fireworks } from './fireworks.js';
import { HEAD, YAW, route } from './route.js';
import { Berth } from './berth.js';
import { CameraRig } from '../camera.js';
import { Post } from '../post.js';

const DIR = new THREE.Vector3(HEAD[0], 0, HEAD[1]), UP = new THREE.Vector3(0, 1, 0);
const LEFT = DIR.clone().applyAxisAngle(UP, 1.28); // the way to the fireworks: along the harbour, to Wan Chai

export class World {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false }));
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = true; r.setClearColor(0x05070f);
    const v = (x) => ({ value: x });
    this.u = { uTime: v(0), uScale: v(800), uFlash: v(new THREE.Color(0, 0, 0)), uGold: v(0), uParty: v(0), uDim: v(1), uWords: v(0) };
    const s = (this.scene = new THREE.Scene()); this.camera = new THREE.PerspectiveCamera(60, 1, 0.25, 9000);
    this.sky = buildSky(this.u); this.sky.layers.enable(1); s.add(this.sky);
    const glow = new GlowSet(), city = buildSkyline(this.u, glow); s.add(city.mesh); this.signs = new Signs(city.signs); s.add(this.signs.group);
    const gm = glowMaterial(this.u), cityGlow = glow.build(gm); cityGlow.layers.enable(1); s.add(cityGlow);
    this.water = new Water(this.u); s.add(this.water.mesh);
    const vm = voxelMaterial(); this.ship = new THREE.Group(); this.ship.rotation.order = 'YXZ'; this.ship.add(buildFerry(vm, gm));
    this.couple = new Couple(vm); this.couple.group.position.set(COUPLE_X, DECK_Y, 0); this.couple.group.rotation.y = Math.PI / 2; this.ship.add(this.couple.group); s.add(this.ship);
    this.hemi = new THREE.HemisphereLight(0x8fa6ff, 0x3a2430, 1.25); s.add(this.hemi);
    this.key = new THREE.PointLight(0xffc88a, 15, 16, 1.6); this.key.position.set(COUPLE_X + 2.6, DECK_Y + 3.4, 1.6); this.ship.add(this.key);
    this.back = new THREE.PointLight(0xffb676, 26, 18, 1.5); this.back.position.set(COUPLE_X - 4.6, DECK_Y + 4.2, 1.2); this.ship.add(this.back);
    this.rim = new THREE.DirectionalLight(0x7fa8ff, 0.9); this.rim.position.set(-0.4, 0.8, -0.5); s.add(this.rim);
    this.snow = [buildSnow(this.u, 520, 26, 0.055, 0.85, 3), buildSnow(this.u, 900, 120, 0.2, 1.5, 4)]; s.add(...this.snow);
    this.drones = new Drones(this.u); s.add(this.drones.group); this.berth = new Berth(vm, gm); s.add(this.berth.group);
    const base = this.shipAt(T.fireworks + 30).addScaledVector(LEFT, 360), year = this.shipAt(DRONES_AT.year).addScaledVector(DIR, 380);
    this.fwFrom = this.shipAt(T.fireworks + 30); this.fw = new Fireworks(this.u, base, new THREE.Vector3().crossVectors(LEFT, UP), year, new THREE.Vector3().crossVectors(DIR, UP)); this.fw.show.layers.enable(1); this.fw.tap.layers.enable(1); s.add(this.fw.group);
    city.mesh.renderOrder = -3; this.water.mesh.renderOrder = -2; this.ship.traverse((o) => { if (o.isMesh && !o.material.transparent) o.renderOrder = -4; }); // near things first: the phone then skips hidden sky and water
    this.rig = new CameraRig(this.camera); this.post = new Post(r); this.q = 1;
  }
  shipAt(t) { const r = route(t); return new THREE.Vector3(r.x, 0, r.z); }
  resize(w, h, q = this.q) {
    this.q = q; const W = Math.max(2, Math.round(w * q)), H = Math.max(2, Math.round(h * q)); this.r.setPixelRatio(1); this.r.setSize(W, H, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.post.setSize(W, H); this.water.setSize(W * 0.5, H * 0.5); this.H = H;
    const wide = (this.wide = w / h > 0.9), fov = ((wide ? 62 * 0.8 : 62) * Math.PI) / 180, D = 360, vis = 2 * D * Math.tan(fov / 2);
    this.drones.resize(Math.min(vis * (w / h) * (wide ? 0.86 : 0.79), vis * 0.95), vis * (wide ? 0.38 : 0.44), wide);
  }
  // t = show time. now = page seconds. dt = frame time.
  render(t, now, dt, calm = 1) {
    const u = this.u, tick = mod(t, 1), count = countDigit(t) !== null; u.uTime.value = mod(t, 3600) + 10;
    this.fw.update(t, now); u.uFlash.value.copy(this.fw.light).multiplyScalar(0.5); const m = Math.max(u.uFlash.value.r, u.uFlash.value.g, u.uFlash.value.b); if (m > 0.6) u.uFlash.value.multiplyScalar(0.6 / m);
    const born = t - DRONES_AT.year; if (born > 0 && born < 5) u.uFlash.value.add(new THREE.Color(0.42, 0.30, 0.34).multiplyScalar(smooth(0, 0.2, born) * Math.exp(-born * 1.1)));
    if (t > 0 && t < 5) u.uFlash.value.add(new THREE.Color(0.35, 0.22, 0.08).multiplyScalar(smooth(0, 0.35, t) * Math.exp(-t)));
    u.uGold.value = smooth(0, 0.8, t) * (1 - smooth(6, 12, t)); u.uParty.value = smooth(0, 0.5, t);
    const words = smooth(9, 14, t) * (1 - smooth(T.fireworks - 4, T.fireworks + 1, t)); // lower the city light so that the drone words are clear
    u.uDim.value = count ? 0.62 + 0.55 * Math.exp(-tick * 3) : 1.0 - 0.42 * words + 0.25 * smooth(0, 0.5, t) * (1 - smooth(4, 9, t));
    const at = route(t), p = new THREE.Vector3(at.x, 0, at.z), turned = at.yaw - YAW; this.ship.position.copy(p); this.ship.position.y = Math.sin(t * 0.9) * 0.09; this.ship.rotation.set(Math.sin(t * 0.9) * 0.010 * calm, at.yaw, Math.sin(t * 1.23) * 0.005 * calm); this.ship.updateMatrixWorld();
    const first = this.rig.view === 'first', me = this.rig.me; this.couple.noon.g.visible = !(first && me === 'noon'); this.couple.joanne.g.visible = !(first && me === 'joanne'); // you do not see your own head
    this.couple.update(t, now, calm); if (first) { const s = me === 'noon' ? 1 : -1, k = this.rig.peek, h = this.couple[me === 'noon' ? 'joanne' : 'noon'].head; h.rotation.y += (s * 1.0 - h.rotation.y) * k; h.rotation.x *= 1 - k; } // turn to your love: the eyes turn to you
    const hold = turned * (1 - smooth(T.dock - 16, T.dock - 14, t)); // the boat turns at the end, but the eyes stay on the fireworks
    this.couple.group.rotation.y = Math.PI / 2 + (0.95 - hold) * smooth(T.fireworks - 2, T.fireworks + 2, t) * (1 - smooth(T.dock - 16, T.dock - 13, t));
    this.key.color.setRGB(1 + u.uFlash.value.r, 0.72 + u.uFlash.value.g * 0.9, 0.42 + u.uFlash.value.b); this.key.intensity = 14 + 22 * m;
    this.key.position.z = lerp(1.6, me === 'noon' ? -2.6 : 2.6, this.rig.peek); this.key.position.y = DECK_Y + 3.4 - this.rig.peek; this.hemi.intensity = 1.25 + m * 2.2 + this.rig.peek * 0.7;
    this.drones.group.position.copy(p).addScaledVector(DIR, 285).setY(this.wide ? 200 : 216); this.drones.group.lookAt(p.x, 9, p.z); this.drones.update(t);
    this.signs.update(t, 1 - 0.5 * words, this.camera); u.uWords.value = words;
    this.fw.show.position.copy(p).sub(this.fwFrom).setY(0).multiplyScalar(t > T.drones + 60 ? 1 : 0); // the fireworks stay in front of you while the boat moves
    this.berth.update(t); this.rig.update(t, dt, this.ship, hold); this.sky.position.copy(this.camera.position).setY(0);
    this.water.u.uShip.value.set(p.x, p.z, at.dir[0], at.dir[1]); this.water.u.uWake.value = smooth(T.depart, T.depart + 14, t) * (1 - smooth(T.dock - 14, T.dock + 2, t));
    u.uScale.value = this.H / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
    this.camera.updateMatrixWorld(); const main = u.uScale.value; u.uScale.value = main * 0.5; this.snow.forEach((s) => (s.visible = false)); this.water.render(this.r, this.scene, this.camera); this.snow.forEach((s) => (s.visible = true)); u.uScale.value = main;
    this.post.u.uTilt.value = this.rig.tilt; this.post.u.uFade.value = 0.06 + 0.94 * this.rig.fade; this.post.render(this.scene, this.camera);
  }
  // A point in the sky behind a finger tap. x,y are 0 to 1 on the screen.
  skyPoint(x, y) { const v = new THREE.Vector3(x * 2 - 1, 1 - y * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize(); const p = this.camera.position.clone().addScaledVector(v, 330); p.y = clamp(p.y, 70, 280); return p; }
  headOnScreen(who) { const h = this.couple[who]; const v = new THREE.Vector3(0, 0.95, 0).applyMatrix4(h.head.matrixWorld).project(this.camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, on: v.z < 1 && Math.abs(v.x) < 1.1 }; }
}
