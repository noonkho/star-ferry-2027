// Record the sound of the real page while it plays, in real time. node tools/record_sound.mjs url from to out.wav
// So the sound in the video is the same as the sound on the phone.
import { writeFileSync } from 'node:fs'; import { launchChromium, clockShift, shiftClock } from './browser.mjs'; import { MIDNIGHT } from '../src/timeline.js';
const [url, A, B, out] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), process.argv[5]];
const b = await launchChromium(), p = await b.newPage({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 1, bypassCSP: true }); p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await p.addInitScript((MIDNIGHT) => {
  const connect = AudioNode.prototype.connect; window.rec = { parts: [], pairs: [] };
  AudioNode.prototype.connect = function (to, ...a) {
    if (to instanceof AudioDestinationNode && !window.rec.ctx) {
      const c = (window.rec.ctx = this.context), from = this, src = `registerProcessor('tape', class extends AudioWorkletProcessor { constructor(){super();this.b=new Int16Array(16384);this.n=0;this.f=0;} process(i){const x=i[0];if(!this.n)this.f=currentFrame;const l=x[0],r=x[1]||x[0];for(let k=0;k<128;k++){this.b[this.n++]=l?Math.max(-1,Math.min(1,l[k]))*32767:0;this.b[this.n++]=r?Math.max(-1,Math.min(1,r[k]))*32767:0;}if(this.n===16384){this.port.postMessage([this.f,this.b.slice()]);this.n=0;}return true;} })`;
      c.audioWorklet.addModule('data:text/javascript,' + encodeURIComponent(src)).then(() => { const n = new AudioWorkletNode(c, 'tape', { numberOfOutputs: 0 }); connect.call(from, n); n.port.onmessage = (e) => window.rec.parts.push(e.data); });
      setInterval(() => { if (c.state === 'running') window.rec.pairs.push((Date.now() - MIDNIGHT) / 1000 - c.currentTime); }, 50);
    }
    return connect.call(this, to, ...a);
  };
}, MIDNIGHT);
await shiftClock(p, clockShift(A - 9)); await p.unroute('**/*'); await p.route((u) => u.protocol.startsWith('http'), (r) => (r.request().method() === 'HEAD' ? r.abort() : r.continue())); await p.goto(url + '#r=noon'); await p.waitForSelector('body.ready', { timeout: 15000 }); await p.click('#board', { timeout: 5000 });
await p.waitForFunction(([M, B]) => (Date.now() - M) / 1000 > B + 1, [MIDNIGHT, B], { timeout: (B - A + 60) * 1000, polling: 500 });
const r = await p.evaluate(([A, B]) => {
  const { parts, pairs, ctx } = window.rec, R = ctx.sampleRate, s = [...pairs].sort((a, b) => a - b), shift = s[s.length >> 1], N = Math.round((B - A) * R), pcm = new Int16Array(N * 2); let holes = 0, last = 0;
  for (const [f, d] of parts) { if (last && f !== last) holes++; last = f + d.length / 2; const at = Math.round((f / R + shift - A) * R); for (let i = 0; i < d.length / 2; i++) { const k = at + i; if (k >= 0 && k < N) { pcm[k * 2] = d[i * 2]; pcm[k * 2 + 1] = d[i * 2 + 1]; } } }
  const u = new Uint8Array(pcm.buffer); let str = ''; for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode(...u.subarray(i, i + 32768)); return { R, holes, parts: parts.length, spread: s.at(Math.floor(s.length * 0.98)) - s[Math.floor(s.length * 0.02)], data: btoa(str) };
}, [A, B]); await b.close();
const d = Buffer.from(r.data, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(r.R, 24); h.writeUInt32LE(r.R * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); writeFileSync(out, Buffer.concat([h, d]));
console.log(`rate ${r.R}, blocks ${r.parts}, holes ${r.holes}, clock spread ${(r.spread * 1000).toFixed(0)} ms`);
