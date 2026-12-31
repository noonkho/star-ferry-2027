import { DRONES_AT, T } from './timeline.js';
import { clamp, rng, smooth } from './util.js';

// All sound is made by code. The same time t always gives the same notes on both phones.
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (n) => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 440 * 2 ** ((NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) - 4) * 12 - 9) / 12); };
const seq = (s) => s.trim().split(/\s+/).map((x) => { const [n, d] = x.split(':'); return [n, Number(d)]; });

// Every song here is in the public domain.
// Joy to the World (Mason 1839, after Handel)
const JOY = seq(`D5:1 C#5:.75 B4:.25 A4:1.5 G4:.5 F#4:1 E4:1 D4:1.5 A4:.5 B4:1.5 B4:.5 C#5:1.5 C#5:.5 D5:1.5 D5:.5 D5:.5 C#5:.5 B4:.5 A4:.5 A4:.75 G4:.25 F#4:.5 D5:.5 D5:.5 C#5:.5 B4:.5 A4:.5 A4:.75 G4:.25 F#4:.5 F#4:.5
  F#4:.5 F#4:.5 F#4:.5 F#4:.25 G4:.25 A4:1.5 G4:.25 F#4:.25 E4:.5 E4:.5 E4:.5 E4:.25 F#4:.25 G4:1.5 F#4:.25 E4:.25 D4:.5 D5:1 B4:.5 A4:.75 G4:.25 F#4:.5 G4:.5 F#4:1 E4:1 D4:2`);
const JOY_CHORDS = 'D:2 D:2 D:1 A7:1 D:2 G:2 A7:2 D:2 D:2 D:2 D:2 D:2 D:2 D:2 A7:2 A7:2 D:1 G:1 D:2 D:1 A7:1 D:2';
// We Wish You a Merry Christmas and a Happy New Year (traditional)
const WISH_A = 'D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2', WISH_B = ' D4:1 G4:1 G4:1 G4:1 F#4:2 F#4:1 G4:1 F#4:1 E4:1 D4:2 A4:1 B4:1 A4:.5 A4:.5 G4:.5 G4:.5 D5:1 D4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2 ';
const WISH = seq(WISH_A + WISH_B + WISH_A), WISH_AC = 'G:3 C:3 A7:3 D7:3 B7:3 Em:3 C:1 D7:2 G:3', WISH_CHORDS = `${WISH_AC} G:3 D7:3 A7:3 D7:3 G:3 D7:3 C:1 D7:2 G:3 ${WISH_AC}`;
// Canon in D (Pachelbel, about 1680)
const CANON = seq(`F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 F#5:1 A5:1 E5:1 C#5:1 D5:1 F#5:1 C#5:1 A4:1 B4:1 D5:1 A4:1 D5:1 B4:1 G4:1 C#5:1 E5:1
  D5:.5 F#5:.5 A5:.5 G5:.5 F#5:.5 D5:.5 F#5:.5 E5:.5 D5:.5 B4:.5 D5:.5 A5:.5 G5:.5 B5:.5 A5:.5 G5:.5 F#5:.5 D5:.5 E5:.5 C#6:.5 D6:.5 F#6:.5 A6:.5 A5:.5 B5:.5 G5:.5 A5:.5 F#5:.5 D5:.5 D6:1 C#6:.5
  A5:.5 F#5:.25 G5:.25 A5:.5 F#5:.25 G5:.25 A5:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 F#5:.5 D5:.25 E5:.25 F#5:.5 F#4:.25 G4:.25 A4:.25 B4:.25 A4:.25 G4:.25 A4:.25 F#4:.25 G4:.25 A4:.25
  G4:.5 B4:.25 A4:.25 G4:.5 F#4:.25 E4:.25 F#4:.25 E4:.25 D4:.25 E4:.25 F#4:.25 G4:.25 A4:.25 B4:.25 G4:.5 B4:.25 A4:.25 B4:.5 C#5:.25 D5:.25 A4:.25 B4:.25 C#5:.25 D5:.25 E5:.25 F#5:.25 G5:.25 A5:.25 F#5:3`);
const CANON_CHORDS = `${'D:2 A:2 Bm:2 F#m:2 G:2 D:2 G:2 A:2 '.repeat(4)}D:3`;
// Auld Lang Syne (traditional)
const AULD = seq(`C4:1 F4:1.5 F4:.5 F4:1 A4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 F4:.5 A4:1 C5:1 D5:3 D5:1 C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 D4:.5 D4:1 C4:1 F4:3
  D5:1 C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 D5:1 C5:1.5 A4:.5 A4:1 C5:1 D5:3 D5:1 C5:1.5 A4:.5 A4:1 F4:1 G4:1.5 F4:.5 G4:1 A4:1 F4:1.5 D4:.5 D4:1 C4:1 F4:3`);
const AULD_CHORDS = 'F:4 C7:4 F:4 Bb:4 F:4 C7:4 Dm:2 Gm:1 C7:1 F:4 F:4 C7:4 F:4 Bb:4 F:4 C7:4 Dm:2 Gm:1 C7:1 F:3';
// Ode to Joy (Beethoven, 1824)
const ODE_A = 'F#4:1 F#4:1 G4:1 A4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 D4:1 E4:1 F#4:1 ', ODE = seq(`${ODE_A}F#4:1.5 E4:.5 E4:2 ${ODE_A}E4:1.5 D4:.5 D4:2 E4:1 E4:1 F#4:1 D4:1 E4:1 F#4:.5 G4:.5 F#4:1 D4:1 E4:1 F#4:.5 G4:.5 F#4:1 E4:1 D4:1 E4:1 A3:2 ${ODE_A}E4:1.5 D4:.5 D4:2`);
const ODE_CHORDS = 'D:4 A7:4 Bm:4 D:2 A7:2 D:4 A7:4 Bm:2 G:2 A7:2 D:2 A7:2 D:2 A7:2 D:2 A7:2 Bm:2 A7:4 D:4 A7:4 Bm:2 G:2 A7:2 D:2';
// Silent Night (Gruber, 1818)
const SILENT = seq(`G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3
  D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6`);
const SILENT_CHORDS = [['C', 12], ['G7', 6], ['C', 6], ['F', 6], ['C', 6], ['F', 6], ['C', 6], ['G7', 6], ['C', 9], ['G7', 3], ['C', 6]];
const CHORD = { F: ['F3', 'A3', 'C4'], C7: ['E3', 'Bb3', 'C4'], Bb: ['F3', 'Bb3', 'D4'], Dm: ['F3', 'A3', 'D4'], Gm: ['G3', 'Bb3', 'D4'], C: ['E3', 'G3', 'C4'], G7: ['F3', 'G3', 'B3'],
  D: ['F#3', 'A3', 'D4'], G: ['G3', 'B3', 'D4'], A: ['E3', 'A3', 'C#4'], A7: ['G3', 'A3', 'C#4'], D7: ['F#3', 'A3', 'C4'], B7: ['F#3', 'A3', 'B3'], Em: ['G3', 'B3', 'E4'], Bm: ['F#3', 'B3', 'D4'], 'F#m': ['F#3', 'A3', 'C#4'] };
const ROOT = { F: 'F2', C7: 'C3', Bb: 'Bb2', Dm: 'D3', Gm: 'G2', C: 'C3', G7: 'G2', D: 'D3', G: 'G2', A: 'A2', A7: 'A2', D7: 'D3', B7: 'B2', Em: 'E3', Bm: 'B2', 'F#m': 'F#2' };

// t0 = time of beat 0. pick = beats before beat 0. level 1: music box. 2: with bass and low notes. 3: full, with sleigh bells. up = how much higher the box plays.
function song(t0, beat, notes, chords, { pick = 0, level = 1, up = 2, soft = 1 } = {}) {
  const out = []; let b = -pick, c = 0;
  for (const [n, d] of notes) { const t = t0 + b * beat; out.push({ t, k: 'box', f: hz(n) * up, v: 0.32 * soft }); if (level > 1) out.push({ t, k: 'box', f: hz(n) * up / 2, v: 0.19 * soft }); if (level > 2) out.push({ t, k: 'lead', f: hz(n) * up / 2, v: 0.10 * soft, d: d * beat }); b += d; }
  for (const x of chords.trim().split(/\s+/)) {
    const [n, d] = x.split(':'), L = Number(d) * beat, t = t0 + c * beat; CHORD[n].forEach((q) => out.push({ t, k: 'pad', f: hz(q), v: 0.045 * (0.7 + level * 0.25) * soft, d: L }));
    if (level > 1) out.push({ t, k: 'bass', f: hz(ROOT[n]), v: 0.2 * soft, d: L }); if (level > 2) for (let q = 1; q < Number(d); q += 2) out.push({ t: t + q * beat, k: 'sleigh', v: 0.05 }); c += Number(d);
  }
  return out;
}
const BEAT = 60 / 72, EIGHTH = 0.5, SILENT_LEN = 72 * EIGHTH, AFTER = 208, ODE_BEAT = 0.52, REST = 3, LOOP = 64 * ODE_BEAT + REST + 66 * BEAT;
function silent(t0) {
  const out = []; let b = 0; for (const [n, d] of SILENT) { out.push({ t: t0 + b * EIGHTH, k: 'box', f: hz(n) * 2, v: 0.18 }); b += d; }
  b = 0; for (const [n, d] of SILENT_CHORDS) { for (const q of CHORD[n]) out.push({ t: t0 + b * EIGHTH, k: 'pad', f: hz(q), v: 0.034, d: d * EIGHTH }); b += d; } return out;
}
// The songs of the show, one after the other.
export const SONGS = [
  { name: 'Joy to the World', t: 4 }, { name: 'We Wish You a Happy New Year', t: 45.6 }, { name: 'Canon in D', t: 71.4 }, { name: 'Auld Lang Syne', t: 115.4 }, { name: 'Ode to Joy', t: 173 },
];
function program() {
  const joy = 0.53; // two verses. The second one is bigger: the portal opens there.
  return [...song(4, joy, JOY, JOY_CHORDS, { level: 2 }), ...song(4 + 38 * joy, joy, JOY, JOY_CHORDS, { level: 3 }),
    ...song(45.6, 0.345, WISH, WISH_CHORDS, { pick: 1, level: 3 }), ...song(71.4, 0.64, CANON, CANON_CHORDS, { level: 2, up: 1, soft: 1.15 }),
    ...song(115.4, BEAT, AULD, AULD_CHORDS, { pick: 1, level: 3 }), ...song(173, ODE_BEAT, ODE, ODE_CHORDS, { level: 2, soft: 0.8 })];
}

export class Score {
  constructor(bursts = []) {
    const e = [], r = rng(8), E4 = 329.63, Gs = 415.3, Fs = 369.99, B3 = 246.94;
    e.push({ t: T.depart - 1, k: 'clang', v: 0.4 }, { t: T.depart, k: 'horn', f: [262, 330], v: 0.34, d: 3.2, cut: 1700 });
    [E4, Gs, Fs, B3, E4, Fs, Gs, E4].forEach((f, i) => e.push({ t: -21 + i * 0.95 + (i > 3 ? 0.8 : 0), k: 'bell', f, v: 0.30, d: 5 })); // pier clock
    for (let i = 10; i > 0; i--) e.push({ t: -i, k: 'bell', f: i <= 3 ? 880 : 659.26, v: 0.3, d: 1.1 }, { t: -i, k: 'tick', v: 0.35 });
    e.push({ t: 0, k: 'bell', f: 329.63, v: 0.5, d: 7 }, { t: 0, k: 'bell', f: 164.8, v: 0.4, d: 8 }, { t: 0.05, k: 'boom', v: 0.5 }, { t: 0.1, k: 'shine', v: 0.2 });
    e.push({ t: 0.7, k: 'horn', f: [262, 330], v: 0.3, d: 3.6, cut: 1700 });
    for (const [t, f, c] of [[1.3, [147, 185], 1000], [2.0, [87.3, 110, 130.8], 700], [2.7, [196, 247], 1200], [3.6, [110, 138.6], 800]]) e.push({ t, k: 'horn', f, v: 0.13, d: 3, cut: c, pan: r() * 1.6 - 0.8 });
    e.push(...program());
    e.push({ t: DRONES_AT.portal + 0.2, k: 'riser', v: 0.16, d: DRONES_AT.year - DRONES_AT.portal - 0.3 }, { t: DRONES_AT.year, k: 'boom', v: 0.55 }, { t: DRONES_AT.year + 0.05, k: 'bell', f: 293.66, v: 0.4, d: 6 }, { t: DRONES_AT.year + 0.1, k: 'shine', v: 0.24 });
    e.push({ t: T.dock - 13, k: 'horn', f: [262, 330], v: 0.2, d: 1.2, cut: 1700 }, { t: T.dock, k: 'clang', v: 0.2 }, { t: T.dock + 3.3, k: 'clang', v: 0.28 });
    for (const s of Object.values(DRONES_AT)) e.push({ t: s, k: 'whoosh', v: 0.10 }, { t: s + 2.9, k: 'shine', v: 0.09 });
    for (const b of bursts) { e.push({ t: b.t - 1.2, k: 'whistle', v: 0.018 }, { t: b.t + 0.32, k: 'boom', v: 0.13 + 0.09 * r(), pan: r() - 0.5 }); if (b.type === 'willow' || r() < 0.35) e.push({ t: b.t + 1.1, k: 'crackle', v: 0.05 }); }
    this.list = e.sort((a, b) => a.t - b.t);
    this.silent = silent(0); this.after = [...song(0, ODE_BEAT, ODE, ODE_CHORDS), ...song(64 * ODE_BEAT + REST, BEAT, AULD, AULD_CHORDS, { pick: 1 })];
  }
  // All sounds that start in the time window [a, b).
  between(a, b) {
    const out = this.list.filter((e) => e.t >= a && e.t < b);
    const loop = (base, len, list) => { for (let k = Math.floor((a - base) / len) - 1; k <= Math.floor((b - base) / len); k++) for (const e of list) { const t = base + k * len + e.t; if (t >= a && t < b) out.push({ ...e, t }); } };
    if (a < -24) loop(-24, SILENT_LEN, this.silent); if (b > AFTER) loop(AFTER, LOOP, this.after);
    return out.filter((e) => !(e.t >= -24 && e.t < AFTER) || this.list.includes(e));
  }
}

export class Sound {
  constructor(score, ctx = null) { this.score = score; this.ctx = ctx; this.on = true; this.last = null; if (ctx) this.setup(); }
  // Call this inside a tap. Phones do not permit sound before a tap.
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* old phone */ }
    if (!this.ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; this.ctx = new A(); this.setup(); }
    this.ctx.resume?.();
  }
  setMuted(m) { this.on = !m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.08); }
  setup() {
    const c = this.ctx, g = (v) => { const n = c.createGain(); n.gain.value = v; return n; }, f = (type, hzv, q = 0.7) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = hzv; n.Q.value = q; return n; };
    this.g = g; this.f = f; this.master = g(this.on ? 0.8 : 0); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.25; 
    const soft = c.createWaveShaper(), sc = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i / 1024 - 1) * 2, a = Math.abs(x); sc[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.36 * Math.tanh((a - 0.6) / 0.36)); } soft.curve = sc; const half = c.createGain(); half.gain.value = 0.5; // never louder than 0.96
    this.master.connect(comp).connect(half).connect(soft).connect(c.destination);
    const R = c.sampleRate, r = rng(4), white = (s) => { const b = c.createBuffer(1, Math.floor(s * R), R), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; return b; };
    this.white = white(2);
    const ir = c.createBuffer(2, Math.floor(R * 2.2), R); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); }
    this.room = c.createConvolver(); this.room.buffer = ir; const wet = g(0.32); this.room.connect(wet).connect(this.master);
    // One boom sound, made once, used many times.
    const boom = c.createBuffer(1, Math.floor(R * 2.2), R), d = boom.getChannelData(0); let lp = 0, ph = 0;
    for (let i = 0; i < d.length; i++) { const t = i / R, cut = 180 + 2300 * Math.exp(-t * 3.2), k = 1 - Math.exp((-6.283 * cut) / R); lp += k * (r() * 2 - 1 - lp); ph += (6.283 * (42 + 85 * Math.exp(-t * 9))) / R; d[i] = Math.min(1, t * 400) * (lp * 1.5 * Math.exp(-t * 2.5) + Math.sin(ph) * 0.8 * Math.exp(-t * 6)); }
    this.boom = boom;
    const loop = (nodes, v) => { const s = c.createBufferSource(); s.buffer = this.white; s.loop = true; let n = s; for (const q of nodes) n = n.connect(q); const o = g(v); n.connect(o).connect(this.master); s.start(); return o; };
    this.water = loop([f('bandpass', 460, 0.6)], 0.05); this.hiss = loop([f('highpass', 2600), f('lowpass', 7000)], 0.008);
    const o = c.createOscillator(), shape = c.createWaveShaper(), curve = new Float32Array(512); for (let i = 0; i < 512; i++) curve[i] = Math.tanh((i / 255.5 - 1) * 4); shape.curve = curve; o.type = 'sawtooth'; o.frequency.value = 36; this.engine = g(0); const am = g(0.8), lfo = c.createOscillator(), depth = g(0.2); lfo.frequency.value = 4.5; lfo.connect(depth).connect(am.gain);
    o.connect(shape).connect(f('lowpass', 330)).connect(am).connect(this.engine).connect(this.master); o.start(); lfo.start();
  }
  // Call often. It puts the next sounds on the sound clock.
  update(t, ahead = 0.4) {
    if (!this.ctx || this.ctx.state !== 'running') { this.last = null; return; }
    if (this.last === null || Math.abs(t - this.lastT) > 1.5 || t < this.lastT - 0.2) this.last = t;
    this.last = Math.max(this.last, t - 0.1); // the picture stopped for a moment: do not play the old notes all at once
    this.lastT = t; const now = this.ctx.currentTime;
    if (t + ahead > this.last) { for (const e of this.score.between(this.last, t + ahead)) this.play(e, now + Math.max(0, e.t - t)); this.last = t + ahead; }
    this.ambience(t, now);
  }
  ambience(t, now) {
    const move = smooth(T.depart, T.depart + 12, t) * (1 - smooth(T.dock - 14, T.dock, t)); const q = 0.25;
    this.water.gain.setTargetAtTime(0.035 + 0.035 * move + 0.01 * Math.sin(t * 1.1), now, q); this.hiss.gain.setTargetAtTime(0.004 + 0.008 * move, now, q); this.engine.gain.setTargetAtTime(0.012 + 0.05 * move * (1 - 0.5 * smooth(8, 14, t)), now, q);
  }
  env(node, at, a, v, d) { const g = this.g(0); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d); node.connect(g); return g; }
  out(node, pan = 0, wet = true) { let n = node; if (pan && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); n = node.connect(p); } n.connect(this.master); if (wet) n.connect(this.room); }
  tone(type, f, at, a, v, d, wet = true) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; this.out(this.env(o, at, a, v, d), 0, wet); o.start(at); o.stop(at + a + d + 0.05); return o; }
  noise(at, dur, filters, a, v, pan = 0) { const s = this.ctx.createBufferSource(); s.buffer = this.white; s.loop = true; let n = s; for (const q of filters) n = n.connect(q); this.out(this.env(n, at, a, v, dur), pan); s.start(at, (at * 7.3) % 1.5); s.stop(at + dur + a + 0.05); }
  once(e, wait = 0) { if (this.ctx?.state === 'running') this.play({ t: 0, ...e }, this.ctx.currentTime + wait + 0.01); }
  play(e, at) {
    const c = this.ctx, v = e.v;
    if (e.k === 'box') { this.tone('sine', e.f, at, 0.003, v, 1.7); this.tone('sine', e.f * 3, at, 0.002, v * 0.22, 0.5); this.tone('sine', e.f * 6.27, at, 0.002, v * 0.07, 0.25, false); }
    else if (e.k === 'pad' || e.k === 'lead') { const g = this.g(0), f = this.f('lowpass', e.k === 'pad' ? 900 : 1900); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + (e.k === 'pad' ? 0.35 : 0.06)); g.gain.setValueAtTime(v, at + Math.max(0.36, e.d - 0.1)); g.gain.linearRampToValueAtTime(0, at + e.d + 0.5); for (const q of [-5, 5]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = e.f; o.detune.value = q; o.connect(f); o.start(at); o.stop(at + e.d + 0.6); } f.connect(g); this.out(g); }
    else if (e.k === 'bass') { this.tone('triangle', e.f, at, 0.02, v, e.d * 0.9, false); this.tone('sine', e.f * 2, at, 0.02, v * 0.5, e.d * 0.8, false); }
    else if (e.k === 'bell') for (const [r, a, d] of [[0.5, 0.45, 1], [1, 1, 0.75], [1.183, 0.5, 0.6], [1.506, 0.35, 0.5], [2, 0.6, 0.45], [2.662, 0.2, 0.28], [4.166, 0.12, 0.15]]) this.tone('sine', e.f * r, at, 0.004, (v * a) / 2.2, e.d * d);
    else if (e.k === 'tick') this.noise(at, 0.05, [this.f('bandpass', 1900, 2)], 0.001, v);
    else if (e.k === 'sleigh') this.noise(at, 0.12, [this.f('highpass', 6500)], 0.002, v);
    else if (e.k === 'shine') [1318.5, 1760, 2093, 2637, 3520].forEach((f, i) => this.tone('sine', f, at + i * 0.07, 0.004, v * 0.5, 1.2));
    else if (e.k === 'whoosh') { const f = this.f('bandpass', 300, 0.9); f.frequency.setValueAtTime(260, at); f.frequency.exponentialRampToValueAtTime(1500, at + 1.4); f.frequency.exponentialRampToValueAtTime(400, at + 3); this.noise(at, 2.2, [f], 0.9, v); }
    else if (e.k === 'riser') { const f = this.f('bandpass', 200, 1.2); f.frequency.setValueAtTime(180, at); f.frequency.exponentialRampToValueAtTime(5200, at + e.d); this.noise(at, 0.25, [f], e.d, v); const o = this.tone('sawtooth', 55, at, e.d, v * 0.35, 0.2); o.frequency.setValueAtTime(55, at); o.frequency.exponentialRampToValueAtTime(440, at + e.d); }
    else if (e.k === 'whistle') { const o = this.tone('sine', 520, at, 0.2, v, 1); o.frequency.setValueAtTime(520, at); o.frequency.exponentialRampToValueAtTime(1500, at + 1.1); }
    else if (e.k === 'boom') { const s = c.createBufferSource(), g = this.g(v * 1.5); s.buffer = this.boom; s.playbackRate.value = 0.85 + ((e.t * 37) % 1 + 1) % 1 * 0.35; s.connect(g); this.out(g, e.pan); s.start(at); }
    else if (e.k === 'crackle') for (let i = 0; i < 14; i++) this.noise(at + ((i * 0.618) % 1) * 1.0, 0.018, [this.f('highpass', 4000)], 0.001, v * (0.5 + ((i * 0.37) % 1)), ((i * 0.77) % 1) - 0.5);
    else if (e.k === 'clang') { [[187, 0.5, 0.35], [431, 0.45, 0.5], [683, 0.35, 0.42], [1129, 0.3, 0.3], [1747, 0.2, 0.22]].forEach(([f, a, d]) => this.tone('triangle', f, at, 0.002, v * a, d)); this.noise(at, 0.09, [this.f('bandpass', 1500, 0.8)], 0.001, v * 0.6); }
    else if (e.k === 'heart') { this.tone('sine', 880, at, 0.004, v, 0.5); this.tone('sine', 1318.5, at + 0.09, 0.004, v, 0.8); }
    else if (e.k === 'horn') {
      const lp = this.f('lowpass', 300, 1), g = this.g(0), end = at + e.d; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.18); g.gain.setValueAtTime(v, end - 0.1); g.gain.exponentialRampToValueAtTime(0.0008, end + 0.6);
      lp.frequency.setValueAtTime(300, at); lp.frequency.linearRampToValueAtTime(e.cut, at + 0.25); lp.frequency.setValueAtTime(e.cut, end); lp.frequency.linearRampToValueAtTime(260, end + 0.5);
      for (const f of e.f) for (const q of [-6, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = q; o.frequency.setValueAtTime(f * 0.94, at); o.frequency.linearRampToValueAtTime(f, at + 0.22); o.frequency.setValueAtTime(f, end); o.frequency.linearRampToValueAtTime(f * 0.93, end + 0.6); const k = this.g(0.42 / e.f.length); o.connect(k).connect(lp); o.start(at); o.stop(end + 0.7); }
      lp.connect(g); this.out(g, e.pan);
    }
  }
}
