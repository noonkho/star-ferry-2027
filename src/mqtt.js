// A very small MQTT 3.1.1 client over WebSocket. Only what we need: connect, subscribe, publish (QoS 0), ping.
const enc = new TextEncoder(), dec = new TextDecoder();
const str = (s) => { const b = typeof s === 'string' ? enc.encode(s) : s; return [b.length >> 8, b.length & 255, ...b]; };
export function packet(type, body) { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n); return new Uint8Array([type, ...len, ...body]); }
export const connectPacket = (id, keep) => packet(0x10, [...str('MQTT'), 4, 2, keep >> 8, keep & 255, ...str(id)]);
export const subscribePacket = (topic) => packet(0x82, [0, 1, ...str(topic), 0]);
export const publishPacket = (topic, data) => packet(0x30, [...str(topic), ...data]);

// Cut the byte stream into packets. Returns the bytes that are left.
export function readPackets(buf, each) {
  let at = 0;
  for (;;) {
    let i = at + 1, n = 0, k = 1, d;
    do { if (i >= buf.length || i > at + 4) return i > at + 4 ? new Uint8Array(0) : buf.slice(at); d = buf[i++]; n += (d & 127) * k; k *= 128; } while (d & 128);
    if (i + n > buf.length) return buf.slice(at);
    each(buf[at], buf.subarray(i, i + n)); at = i + n; if (at >= buf.length) return new Uint8Array(0);
  }
}

export class Mqtt {
  constructor(url, topic, onData, onState) { Object.assign(this, { url, topic, onData, onState }); this.wait = 1000; this.dead = false; this.open(); }
  open() {
    if (this.dead) return; let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch { return; }
    this.ws = ws; ws.binaryType = 'arraybuffer'; let left = new Uint8Array(0); const slow = setTimeout(() => ws.close(), 9000);
    ws.onopen = () => ws.send(connectPacket('sf' + crypto.randomUUID().replace(/-/g, '').slice(0, 18), 30));
    ws.onmessage = (m) => { this.last = performance.now();
      const a = new Uint8Array(m.data); if (a.length > 65536) return; const all = new Uint8Array(left.length + a.length); all.set(left); all.set(a, left.length);
      left = readPackets(all, (type, b) => {
        const k = type >> 4;
        if (k === 2) { if (b[1] !== 0) return ws.close(); ws.send(subscribePacket(this.topic)); }
        else if (k === 9) { clearTimeout(slow); this.up = true; this.wait = 1000; this.ping = setInterval(() => ws.readyState === 1 && ws.send(new Uint8Array([0xc0, 0])), 20000); this.onState(); }
        else if (k === 3) { const n = (b[0] << 8) | b[1], q = (type >> 1) & 3; if (dec.decode(b.subarray(2, 2 + n)) === this.topic) this.onData(b.slice(2 + n + (q ? 2 : 0))); }
      });
    };
    ws.onclose = () => { clearTimeout(slow); clearInterval(this.ping); const was = this.up; this.up = false; if (this.ws !== ws) return; if (was) this.onState(); if (!this.dead) { setTimeout(() => this.open(), this.wait); this.wait = Math.min(this.wait * 1.8, 20000); } };
    ws.onerror = () => {};
  }
  send(data) { if (!this.up || this.ws.readyState !== 1) return false; this.ws.send(publishPacket(this.topic, data)); return true; }
  kick() { this.last = performance.now(); const ws = this.ws; ws.onclose?.(); ws.onclose = ws.onmessage = null; ws.close(); }
  close() { this.dead = true; this.ws?.close(); }
}
