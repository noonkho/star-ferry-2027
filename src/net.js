import { Mqtt } from './mqtt.js';
import { nostrLink } from './nostr.js';
import { validT0 } from './timeline.js';

// Free public message servers. Each message goes through all of them, so one can fail.
// They see only secret bytes: the key is in the link and never goes to a server.
export const MQTT = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
export const NOSTR = ['wss://relay.ditto.pub', 'wss://relay.primal.net', 'wss://nos.lol']; // port 443: works on strict networks
const enc = new TextEncoder(), dec = new TextDecoder();

export async function secrets(key) {
  const base = await crypto.subtle.importKey('raw', enc.encode(key), 'HKDF', false, ['deriveBits', 'deriveKey']);
  const p = (info) => ({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('star-ferry-2027'), info: enc.encode(info) });
  const room = new Uint8Array(await crypto.subtle.deriveBits(p('room'), base, 128));
  return { topic: 'sf27/' + [...room].map((b) => b.toString(16).padStart(2, '0')).join(''), aes: await crypto.subtle.deriveKey(p('aes'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
}
export async function seal(aes, msg) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, enc.encode(JSON.stringify(msg)))); const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); return out; }
export async function unseal(aes, data) { if (data.length < 29 || data.length > 1200) return null; try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, aes, data.slice(12)))); } catch { return null; } }

const num = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
// Accept only the message forms that we know.
export function check(m, me) {
  if (!m || typeof m !== 'object' || typeof m.id !== 'string' || m.id.length > 24 || !['noon', 'joanne'].includes(m.who) || m.who === me || !num(m.at, 1e12, 1e14)) return null;
  if (m.k === 'hi' || m.k === 'bye' || m.k === 'heart' || m.k === 'wave') return m;
  if (m.k === 'fire') return num(m.x, 0, 1) && num(m.y, 0, 1) && num(m.seed, 0, 1e9) ? m : null;
  return null;
}

export class Link extends EventTarget {
  // clock: gives the corrected time in ms. session: gives { t0, rev } of a show that a person started.
  constructor({ key, me, clock, session }) {
    super(); Object.assign(this, { me, clock, session }); this.seen = new Set(); this.got = []; this.peerAt = -1e9; this.relays = []; this.sent = [];
    const data = (d) => this.receive(d), state = () => { this.emit('state'); this.hello(); };
    secrets(key).then((s) => { if (this.dead) return; this.s = s; this.relays = [...MQTT.map((u) => new Mqtt(u, s.topic, data, state)), ...NOSTR.map((u) => nostrLink(u, s.topic, { onMessage: data, onState: state }))]; });
    this.timer = setInterval(() => { const n = performance.now(); for (const r of this.relays) if (r.up && n - r.last > 25000) r.kick(); // no answer: the network changed
      this.hello(); this.emit('state'); }, 5000);
  }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail })); }
  get online() { return this.relays.some((r) => r.up); }
  get peerHere() { return performance.now() - this.peerAt < 17000; }
  hello() { const s = this.session(); return this.send('hi', { t0: s.t0, rev: s.rev }); }
  async send(k, more = {}) {
    if (!this.s || !this.online) return false;
    if (k === 'heart' || k === 'wave' || k === 'fire') { const n = performance.now(); this.sent = this.sent.filter((x) => n - x < 1000); if (this.sent.length >= 5) return false; this.sent.push(n); }
    const m = { id: crypto.randomUUID().slice(0, 13), who: this.me, k, ...more, at: this.clock() };
    const d = await seal(this.s.aes, m); let ok = false; for (const r of this.relays) ok = r.send(d) || ok; return ok;
  }
  async receive(d) {
    const got = performance.now(), m = check(await unseal(this.s.aes, d), this.me); if (!m) return;
    if (Math.abs(m.at - this.clock()) > 60000) return; // an old copy
    if (this.seen.has(m.id)) return; this.seen.add(m.id); if (this.seen.size > 400) this.seen = new Set([...this.seen].slice(-200));
    const was = this.peerHere; if (m.k === 'bye') { this.peerAt = -1e9; this.emit('state'); return; } this.peerAt = got; if (!was) { this.emit('join'); this.hello(); }
    if (m.k === 'hi') {
      const mine = this.session(); if (num(m.rev, 1, 1e14) && m.rev > mine.rev && (m.t0 === null || validT0(this.clock(), m.t0))) this.emit('session', { t0: m.t0, rev: m.rev });
    } else { this.got = this.got.filter((x) => got - x < 1000); if (this.got.length < 8) { this.got.push(got); this.emit(m.k, m); } }
    this.emit('state');
  }
  close() { this.dead = true; clearInterval(this.timer); this.send('bye'); setTimeout(() => this.relays.forEach((r) => r.close()), 250); }
}
