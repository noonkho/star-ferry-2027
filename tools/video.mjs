// The show as a video for an iPhone, picture by picture. node tools/video.mjs from to out.mp4   (needs the dev server and ffmpeg)
// No sound here: tools/record_sound.mjs records the sound of the real page. tools/make_video.sh puts both together.
import { spawn } from 'node:child_process'; import { launchChromium, openLab } from './browser.mjs';
const [A, B, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]], FPS = 30, W = 1080, H = 2338, LAST = Math.round((B - A) * FPS), STEP = 8;
const b = await launchChromium(), p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => console.log('PAGEERROR', e.message)); await openLab(p);
const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'fast', '-crf', '22', '-maxrate', '6M', '-bufsize', '12M', '-g', FPS * 2, '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', out], { stdio: ['pipe', 'inherit', 'inherit'] });
await p.evaluate(async ([W, H]) => {
  await document.fonts.load('80px "Ferry Pixel"'); world.resize(390, 844, W / 390); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), S = W / 390, src = document.getElementById('c');
  const text = (s, x, y, size, col, glow, blur, k = 1) => { g.save(); g.translate(x, y); g.scale(k, k); g.font = `${size * S}px "Ferry Pixel"`; g.fillStyle = col; g.shadowColor = glow; g.shadowBlur = blur * S; g.fillText(s, 0, 0); g.shadowBlur = blur * 0.35 * S; g.fillText(s, 0, 0); g.restore(); };
  window.frame = (t, dt) => {
    world.render(t, 1000 + t, dt); g.globalAlpha = 1; g.drawImage(src, 0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle';
    if (t < -49.4) { g.globalAlpha = Math.min(1, (-49.4 - t) / 0.6); text('距離 2027', W / 2, 62 * S, 18, '#ffd257', '#0b1026', 14); text(String(Math.ceil(-t)), W / 2, 98 * S, 48, '#fff6d8', '#0b1026', 14); } // the same words as on the page
    if (t >= 0 && t < 7.4) { let i = 0; for (const [s, y, z, col, glow] of [['Welcome', 0.17 * 844 + 33, 66.3, '#fff6d8', '#ff9a3c'], ['2027!', 0.17 * 844 + 66 + 50, 99.5, '#ffe2ec', '#ff2f6e']]) {
      g.font = `${z * S}px "Ferry Pixel"`; const w = [...s].map((q) => g.measureText(q).width); let x = W / 2 - w.reduce((m, q) => m + q, 0) / 2;
      [...s].forEach((q, k) => { const a = Math.min(1, Math.max(0, (t - i++ * 0.045) / 0.5)), u = a - 1, pop = 1 + 2.7 * u ** 3 + 1.7 * u ** 2; g.globalAlpha = Math.min(1, a * 3) * Math.min(1, Math.max(0, (7.4 - t) / 1.4)); if (a > 0) text(q, x + w[k] / 2, y * S, z, col, glow, 26, Math.max(0.01, pop)); x += w[k]; }); } }
    return new Promise((ok) => c.toBlob((x) => x.arrayBuffer().then((y) => { const u = new Uint8Array(y); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); ok(btoa(s)); }), 'image/jpeg', 0.95));
  };
  for (let i = 0; i < 30; i++) world.render(-60, 1000, 1 / 30); // let the camera come to rest
}, [W, H]);
const t0 = Date.now();
for (let i = 0; i < LAST; i += STEP) {
  const pics = await p.evaluate(async ([A, i, FPS, last]) => { const o = []; for (let k = i; k < last; k++) o.push(await frame(A + k / FPS, 1 / FPS)); return o; }, [A, i, FPS, Math.min(i + STEP, LAST)]);
  for (const x of pics) if (!f.stdin.write(Buffer.from(x, 'base64'))) await new Promise((r) => f.stdin.once('drain', r));
}
f.stdin.end(); await new Promise((r) => f.on('close', r)); await b.close(); console.log(LAST, 'pictures', ((Date.now() - t0) / LAST).toFixed(0), 'ms each');
