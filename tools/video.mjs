// Backup video, picture by picture. node tools/video.mjs from to out.mp4  (needs the dev server and ffmpeg)
import { spawn } from 'node:child_process'; import { launchChromium, openLab } from './browser.mjs';
const [A, B, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]], FPS = 30;
const b = await launchChromium(), p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 }); await openLab(p);
const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-maxrate', '4M', '-bufsize', '8M', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
await p.evaluate(async () => { await document.fonts.load('80px "Ferry Pixel"'); const c = document.createElement('canvas'); c.width = 720; c.height = 1280; window.g = c.getContext('2d'); });
for (let i = 0; i < Math.round((B - A) * FPS); i += 15) {
  const pics = await p.evaluate(([A, i, FPS, last]) => { const o = []; for (let k = i; k < Math.min(i + 15, last); k++) {
    const t = A + k / FPS; world.render(t, 1000 + t, 1 / FPS); g.drawImage(document.getElementById('c'), 0, 0, 720, 1280);
    if (t >= 0 && t < 7.4) { g.globalAlpha = Math.min(1, t * 3, (7.4 - t) / 1.4); g.textAlign = 'center'; g.shadowBlur = 34; for (const [s, y, z, c, h] of [['Welcome', 300, 110, '#fff6d8', '#ff9a3c'], ['2027!', 450, 165, '#ffe2ec', '#ff2f6e']]) { g.font = `${z}px "Ferry Pixel"`; g.fillStyle = c; g.shadowColor = h; g.fillText(s, 360, y); } g.globalAlpha = 1; g.shadowBlur = 0; }
    o.push(g.canvas.toDataURL('image/jpeg', 0.93).split(',')[1]); } return o; }, [A, i, FPS, Math.round((B - A) * FPS)]);
  for (const x of pics) if (!f.stdin.write(Buffer.from(x, 'base64'))) await new Promise((r) => f.stdin.once('drain', r));
}
f.stdin.end(); await new Promise((r) => f.on('close', r)); await b.close();
