// Camera views and sound file. node tools/views.mjs views|sound
import { chromium } from 'playwright-core'; import { homedir } from 'node:os'; import { existsSync, readdirSync, writeFileSync } from 'node:fs';
const root = `${homedir()}/Library/Caches/ms-playwright`, dir = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
const exe = ['Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'Chromium.app/Contents/MacOS/Chromium'].map((p) => `${root}/${dir}/chrome-mac-arm64/${p}`).find(existsSync);
const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.slice(0, 400)));
await p.goto('http://localhost:5199/?lab=1'); await p.waitForFunction('window.ready===true', null, { timeout: 40000 });
if (process.argv[2] === 'views') for (const [v, me, t, yaw] of [['third', 'noon', -20, 0], ['third', 'noon', 24, 0], ['third', 'noon', 119, 0], ['first', 'noon', -5, 0], ['first', 'noon', -20, 1.35], ['first', 'joanne', 93, 0], ['first', 'joanne', 119, 0], ['first', 'joanne', 50, -1.35]]) {
  const d = await p.evaluate(([v, me, t, yaw]) => { const r = world.rig; r.view = v; r.me = me; window.shot(t); r.yaw = yaw; r.drag = true; world.render(t, 5, 0.016); world.render(t, 5, 0.016); return document.getElementById('c').toDataURL(); }, [v, me, t, yaw]); writeFileSync(`shots/v_${v}_${me}_${t}.png`, Buffer.from(d.split(',')[1], 'base64'));
} else {
  const r = await p.evaluate(async (AB) => {
    const [A, B] = AB, R = 32000, c = new OfflineAudioContext(2, (B - A) * R, R), score = new Score(world.fw.list), s = new Sound(score, c); let n = 0;
    for (const e of score.between(A, B)) { s.play(e, e.t - A); n++; } for (let t = A; t < B; t += 1) s.ambience(t, t - A);
    const t0 = performance.now(), buf = await c.startRendering(), L = buf.getChannelData(0), Q = buf.getChannelData(1), lv = []; let peak = 0; for (let i = 0; i < L.length; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(Q[i]));
    for (let s = 0; s < B - A; s += 7) { let e = 0, m = 0; for (let i = s * R; i < Math.min(L.length, (s + 7) * R); i++) { e += L[i] * L[i]; m = Math.max(m, Math.abs(L[i])); } lv.push(`${s + A}:${(10 * Math.log10(e / (7 * R) + 1e-9)).toFixed(0)}/${m.toFixed(2)}`); }
    const pcm = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, Q[i])) * 32767; }
    let str = ''; const u = new Uint8Array(pcm.buffer); for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode(...u.subarray(i, i + 32768)); return { n, ms: performance.now() - t0, peak, lv, data: btoa(str) };
  }, process.argv.slice(3, 5).map(Number)); console.log(r.n, 'sounds', Math.round(r.ms), 'ms, peak', r.peak.toFixed(2)); console.log(r.lv.join('  ')); writeFileSync(`shots/sound_${process.argv[3]}.pcm`, Buffer.from(r.data, 'base64'));
}
await b.close();
