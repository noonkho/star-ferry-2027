// Take test pictures: node tools/shots.mjs 390x844 -60,0,20 [extra page query]
import { chromium } from 'playwright-core'; import { homedir } from 'node:os'; import { mkdirSync, readdirSync } from 'node:fs';
const [size = '390x844', times = '-60', q = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const root = `${homedir()}/Library/Caches/ms-playwright`, dir = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
import { existsSync } from 'node:fs';
const exe = ['Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'Chromium.app/Contents/MacOS/Chromium'].map((p) => `${root}/${dir}/chrome-mac-arm64/${p}`).find(existsSync);
const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 600 ? 2 : 1 });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 700))); p.on('pageerror', (e) => console.log('PAGEERROR', e.message, e.stack?.slice(0, 500)));
await p.goto(`http://localhost:5199/?lab=1${q}`); await p.waitForFunction('window.ready===true', null, { timeout: 40000 }); mkdirSync('shots', { recursive: true });
for (const t of times.split(',')) {
  const r = await p.evaluate((x) => { window.shot(+x); const s = performance.now(); const i = window.shot(+x); return { ms: +(performance.now() - s).toFixed(1), calls: i.calls, tri: i.triangles, img: document.getElementById('c').toDataURL('image/png') }; }, t);
  const { writeFileSync } = await import('node:fs'); writeFileSync(`shots/${w}_${t}.png`, Buffer.from(r.img.split(',')[1], 'base64')); console.log(t, r.ms, 'ms', r.calls, r.tri);
}
await b.close();
