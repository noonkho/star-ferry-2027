// The phone clock can be wrong. The web server tells the true time in its "Date" line (steps of 1 s).
// True offset is in [D - b, D + 1000 - a]. Some samples together make the range small.
export async function askOffset(url = location.pathname, want = 350, max = 6) {
  let lo = -Infinity, hi = Infinity;
  for (let n = 0; n < max && hi - lo > want; n++) {
    try {
      if (Number.isFinite(lo)) { const mid = (lo + hi) / 2; await new Promise((r) => setTimeout(r, (2000 - ((Date.now() + mid) % 1000) - 80) % 1000)); }
      const a = Date.now(), r = await fetch(url, { method: 'HEAD', cache: 'no-store' }), b = Date.now(), D = Date.parse(r.headers.get('date'));
      if (!D || b - a > 4000) continue;
      const l = D - b, h = D + 1000 - a; if (l > hi || h < lo) { lo = l; hi = h; } else { lo = Math.max(lo, l); hi = Math.min(hi, h); }
    } catch { /* no network: use the phone clock */ }
  }
  if (!Number.isFinite(lo)) return null;
  const off = (lo + hi) / 2; return Math.abs(off) > (hi - lo) / 2 + 60 ? Math.round(off) : 0; // small difference = the phone is right
}

export class Clock {
  constructor() { this.off = 0; this.want = 0; this.set = false; this.at = performance.now(); }
  async sync() {
    const w = await askOffset(); clearTimeout(this.again);
    if (w === null) { this.again = setTimeout(() => this.sync(), 5000); return; } // no answer: keep the last correction, and ask again
    this.want = w; if (!this.set) { this.off = w; this.set = true; }
  }
  // Call each frame. A correction moves slowly, so the show never jumps.
  step() { const n = performance.now(), d = Math.min(1000, n - this.at) * 0.05; this.at = n; const e = this.want - this.off; this.off += Math.abs(e) > 20000 ? e : Math.max(-d, Math.min(d, e)); }
  now = () => Date.now() + this.off;
}
