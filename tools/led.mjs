// All LED shows in one picture: shots/led.png
import { launchChromium, openLab } from './browser.mjs'; import { writeFileSync } from 'node:fs';
const b = await launchChromium(), p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); await openLab(p);
const d = await p.evaluate(async () => {
  const { SHOWS, AFTER, BEFORE } = await import('/src/world/ledshows.js'); const o = document.createElement('canvas'); o.width = 2500; o.height = 1500; const g = o.getContext('2d'); g.fillStyle = '#333'; g.fillRect(0, 0, 2500, 1500); g.font = '18px system-ui';
  [...AFTER, '-', ...BEFORE].forEach((n, i) => { if (n === '-') return; const X = 8 + (i % 13) * 190, Y = 24 + Math.floor(i / 13) * 740; g.fillStyle = '#fff'; g.fillText(n, X, Y - 6);
    let dy = 0; for (const [w, h] of [[28, 56], [28, 22], [84, 14]]) { [3, 9].forEach((f, k) => { const z = w > 60 ? 1 : 3, ox = X + (w > 60 ? 0 : k * (w * z + 4)), oy = Y + dy + (w > 60 ? k * 32 : 0), zz = w > 60 ? 2 : 3; g.fillStyle = '#05070f'; g.fillRect(ox, oy, w * zz, h * zz); SHOWS[n]((x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h) return; g.fillStyle = c; g.fillRect(ox + x * zz, oy + y * zz, zz, zz); }, w, h, f + 10, 0); }); dy += w > 60 ? 0 : h * 3 + 8; } });
  return o.toDataURL('image/png'); }); writeFileSync('shots/led.png', Buffer.from(d.split(',')[1], 'base64')); await b.close();
