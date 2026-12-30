// Take test pictures: node tools/shots.mjs 390x844 -60,0,20 [extra page query]
import { mkdirSync } from 'node:fs'; import { launchChromium, openLab } from './browser.mjs';
const [size = '390x844', times = '-60', q = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const b = await launchChromium();
const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 600 ? 2 : 1 });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 700))); p.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.slice(0, 500)));
await openLab(p, q); mkdirSync('shots', { recursive: true });
for (const t of times.split(',')) {
  const r = await p.evaluate((x) => { window.shot(+x); const s = performance.now(); const i = window.shot(+x); return { ms: +(performance.now() - s).toFixed(1), calls: i.calls, tri: i.triangles, img: document.getElementById('c').toDataURL('image/png') }; }, t);
  const { writeFileSync } = await import('node:fs'); writeFileSync(`shots/${w}_${t}.png`, Buffer.from(r.img.split(',')[1], 'base64')); console.log(t, r.ms, 'ms', r.calls, r.tri);
}
await b.close();
