import * as THREE from 'three';
import { rng } from '../util.js';
import { DRONES_AT, T } from '../timeline.js';

const PAL = [[0xffc04a, 0xffe9a8], [0xff4f7b, 0xffc1d6], [0x4fc3ff, 0xd8f4ff], [0x8cff9a, 0xf0ffd8], [0xb58bff, 0xffc8ff], [0xff7a3c, 0xffe07a], [0xffffff, 0xffd37a]];
const TRAIL = 4;
const VERT = `
  attribute vec3 dir, color, colorB; attribute vec4 info; // info: start time, life, fall, trail step
  attribute vec2 kind; // kind.x: 0 star, 1 rocket. kind.y: random
  uniform float uT, uScale; varying vec3 vC;
  void main(){
    float age=uT-info.x-info.w; vec3 p=position; float a=0., size=2.6;
    if(kind.x<.5){
      if(age>0.&&age<info.y){ float q=age/info.y;
        p+=dir*(1.-exp(-2.1*age))/2.1; p.y-=info.z*age*age*.5;
        a=pow(1.-q,1.35); float tw=q>.45?.45+.55*step(.35,fract(kind.y*9.+age*(5.+kind.y*4.))):1.; a*=tw;
        a*=1.-info.w*2.4; size=mix(4.4,1.9,q)*(1.-info.w*1.2);
        vC=mix(vec3(1.4),mix(color,colorB,smoothstep(.25,.9,q)*kind.y),smoothstep(0.,.12,q))*a*2.1; }
    } else {
      float up=uT-(info.x-1.25)-info.w*2.; float q=up/1.25;
      if(q>0.&&q<1.){ float e=1.-pow(1.-q,2.); p.y=mix(4.,position.y,e); p.x+=sin(q*16.+kind.y)*.7; a=.8*(1.-info.w*3.5); vC=vec3(1.,.75,.4)*a; size=2.3; }
    }
    vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=a>.01?projectionMatrix*v:vec4(9.,9.,9.,1.);
    gl_PointSize=a>.01?clamp(size*uScale/max(-v.z,1.),1.6,40.):0.;
  }`;
const FRAG = `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; gl_FragColor=vec4(vC*(smoothstep(.7,.2,d)+.25*(1.-d)),1.); }`;

function make(count, uniforms) {
  const g = new THREE.BufferGeometry(); const add = (n, s) => g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(count * s), s));
  add('position', 3); add('dir', 3); add('color', 3); add('colorB', 3); add('info', 4); add('kind', 2);
  g.attributes.info.array.fill(-1e6);
  const m = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; return p;
}

// Write one firework into the buffer. right/up = the plane that faces the viewer, for hearts and rings.
function write(points, at, n, b, right, up) {
  const A = points.geometry.attributes, r = rng(b.seed), c = new THREE.Color(PAL[b.pal][0]), c2 = new THREE.Color(PAL[b.pal][1]), d = new THREE.Vector3();
  const stars = Math.floor((n - TRAIL * 2) / TRAIL); let i = at;
  const put = (kind, life, fall, trail, rnd) => {
    A.position.setXYZ(i, b.x, b.y, b.z); A.dir.setXYZ(i, d.x, d.y, d.z); A.color.setXYZ(i, c.r, c.g, c.b); A.colorB.setXYZ(i, c2.r, c2.g, c2.b);
    A.info.setXYZW(i, b.t, life, fall, trail); A.kind.setXY(i, kind, rnd); i++;
  };
  for (let s = 0; s < stars; s++) {
    const f = s / stars, a = f * Math.PI * 2, rnd = r(); let life = b.life * (0.8 + 0.4 * r());
    if (b.type === 'heart') {
      const hx = 16 * Math.sin(a) ** 3 / 16, hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2) / 16, k = s % 4 === 3 ? 0.72 : 1;
      d.copy(right).multiplyScalar(hx * k).addScaledVector(up, hy * k); life = b.life;
    } else if (SHAPE[b.type]) { // flat pictures that face the viewer
      const [px, py] = SHAPE[b.type](f, s, r); d.copy(right).multiplyScalar(px).addScaledVector(up, py); life = b.life;
      if (b.type === 'bauhinia' && s % 6 === 0) c.setHex(0xffd34a); else if (b.type === 'bauhinia') c.setHex(0xff4fa8);
    } else if (b.type === 'ring') {
      d.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a) * 0.45); if (s % 3 === 0) d.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(0.55);
    } else {
      const y = 1 - 2 * (s + 0.5) / stars, q = Math.sqrt(1 - y * y), g = s * 2.39996; d.set(Math.cos(g) * q, y, Math.sin(g) * q).multiplyScalar(b.type === 'double' && s % 3 === 0 ? 0.5 : 0.92 + r() * 0.12);
    }
    d.multiplyScalar(b.speed);
    for (let q = 0; q < TRAIL; q++) put(0, life, b.type === 'willow' ? 9 : b.type === 'heart' || SHAPE[b.type] ? 2.2 : 5, q * (b.type === 'willow' ? 0.1 : 0.05), rnd);
  }
  d.set(0, 0, 0); while (i < at + n) put(1, 1, 0, ((i - at) % (TRAIL * 2)) * 0.03, r());
}

// Shapes from the real Hong Kong New Year show: bauhinia flower, butterfly, smile.
const SHAPE = {
  bauhinia: (f, s) => { if (s % 6 === 0) { const a = f * 40; return [Math.cos(a) * 0.16, Math.sin(a) * 0.16]; } const a = f * Math.PI * 2, q = 0.30 + 0.72 * Math.pow(Math.abs(Math.cos(2.5 * a)), 0.6), k = s % 3 === 1 ? 0.72 : 1; return [Math.sin(a) * q * k, Math.cos(a) * q * k]; },
  butterfly: (f, s) => { const a = f * Math.PI * 2, q = (Math.exp(Math.sin(a)) - 2 * Math.cos(4 * a) + Math.pow(Math.sin((2 * a - Math.PI) / 24), 5)) / 4.2, k = s % 4 === 3 ? 0.6 : 1; return [Math.cos(a) * q * 1.25 * k, Math.sin(a) * q * k]; },
  smile: (f, s) => { if (s % 9 < 5) { const a = f * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; } if (s % 9 < 7) { const a = Math.PI * (1.18 + 0.64 * f); return [Math.cos(a) * 0.6, Math.sin(a) * 0.6]; } const e = s % 9 === 7 ? -1 : 1, a = f * 44; return [e * 0.34 + Math.cos(a) * 0.08, 0.3 + Math.sin(a) * 0.13]; },
};
const PER = 560, PER_TAP = 360, TAPS = 8;
export class Fireworks {
  // base: centre point in the sky. right/toward: directions that face the viewer.
  constructor(uniforms, base, right, base2, right2) {
    const up = new THREE.Vector3(0, 1, 0), r = rng(2027); this.right = right; this.up = up; this.list = [];
    const add = (t, u, y, type, pal, speed, life, depth = 0, o = base, e = right) => {
      const p = o.clone().addScaledVector(e, u); p.addScaledVector(new THREE.Vector3().crossVectors(up, e), depth);
      this.list.push({ t, x: p.x, y, z: p.z, type, pal, speed, life, seed: Math.floor(r() * 1e9) });
    };
    const F = T.fireworks, y27 = DRONES_AT.year; // the birth of 2027: gold bursts behind the drones
    for (const [t, u, y, k, pal, v] of [[0.35, 0, 215, 'double', 0, 170], [0.9, -75, 200, 'ball', 1, 120], [0.9, 75, 200, 'ball', 2, 120], [1.6, -30, 285, 'ball', 0, 110], [1.6, 30, 285, 'ball', 0, 110], [2.3, -95, 240, 'willow', 0, 110], [2.3, 95, 240, 'willow', 0, 110]]) add(y27 + t, u, y, k, pal, v, 2.2, 0, base2, right2);
    const types = ['ball', 'double', 'ball', 'willow', 'ring'];
    add(T.fireworks + 1.5, 0, 215, 'willow', 0, 120, 4);
    for (let t = T.fireworks + 3.4; t < T.finale; t += 1.15 - 0.45 * ((t - T.fireworks) / 40) + r() * 0.35) {
      add(t, (r() - 0.5) * 190, 165 + r() * 110, types[Math.floor(r() * 5)], Math.floor(r() * 7), 95 + r() * 65, 2.4 + r() * 1.2, (r() - 0.5) * 90);
    }
    for (const [t, u, y] of [[F + 18, 0, 240]]) add(t, u, y, 'heart', 1, 165, 3.4);
    add(F + 7, -8, 235, 'bauhinia', 1, 175, 3.6); add(F + 12.6, 18, 240, 'butterfly', 2, 165, 3.4); add(F + 13.4, -36, 215, 'butterfly', 4, 115, 3.2); add(F + 25, 0, 240, 'bauhinia', 1, 190, 3.6); add(F + 31, 8, 240, 'smile', 0, 150, 3.4); add(F + 36.4, -6, 240, 'butterfly', 5, 180, 3.4);
    for (let t = T.finale; t < F + 56; t += 0.42 + r() * 0.16) add(t, (r() - 0.5) * 230, 150 + r() * 135, types[Math.floor(r() * 4)], Math.floor(r() * 7), 105 + r() * 70, 2.4 + r() * 1.4, (r() - 0.5) * 100);
    add(F + 47, 0, 240, 'heart', 1, 185, 3.8); add(F + 56.6, 0, 250, 'heart', 1, 205, 4.6);
    for (const u of [-95, -50, 50, 95]) add(F + 57.4, u, 215, 'willow', 0, 125, 5);
    this.list.sort((a, b) => a.t - b.t);
    this.show = make(this.list.length * PER, { uT: { value: 0 }, uScale: uniforms.uScale });
    this.list.forEach((b, i) => write(this.show, i * PER, PER, b, right, up));
    this.tap = make(TAPS * PER_TAP, { uT: { value: 0 }, uScale: uniforms.uScale }); this.next = 0; this.taps = [];
    this.group = new THREE.Group(); this.group.add(this.show, this.tap); this.light = new THREE.Color();
  }
  // A firework that a person started. now = page clock in seconds.
  launch(p, seed, now) {
    const b = { x: p.x, y: p.y, z: p.z, t: now + 1.25, type: seed % 3 === 0 ? 'heart' : seed % 3 === 1 ? 'double' : 'ball', pal: seed % PAL.length, speed: 85, life: 2.8, seed };
    if (b.type === 'heart') b.pal = 1;
    write(this.tap, this.next * PER_TAP, PER_TAP, b, this.right, this.up);
    this.next = (this.next + 1) % TAPS; for (const a of Object.values(this.tap.geometry.attributes)) a.needsUpdate = true;
    this.taps.push(b); if (this.taps.length > TAPS) this.taps.shift();
    return b;
  }
  update(t, now) {
    this.show.material.uniforms.uT.value = t;
    let a = -1, z = -1; this.list.forEach((b, i) => { if (t > b.t - 1.3 && t < b.t + b.life * 1.2 + 0.4) { if (a < 0) a = i; z = i; } }); // draw only the living ones
    this.show.visible = a >= 0; this.show.geometry.setDrawRange(Math.max(a, 0) * PER, (a < 0 ? 0 : z - a + 1) * PER);
    this.tap.visible = this.taps.some((b) => now < b.t + 5); this.tap.material.uniforms.uT.value = now;
    this.light.setRGB(0, 0, 0); const c = new THREE.Color();
    const glow = (b, time) => { const a = time - b.t; if (a > 0 && a < 1.8) this.light.add(c.setHex(PAL[b.pal][0]).multiplyScalar(0.5 * Math.min(1, a * 8) * (1 - a / 1.8) ** 1.5)); };
    if (this.show.visible) this.list.forEach((b) => glow(b, t)); this.taps.forEach((b) => glow(b, now));
  }
}
