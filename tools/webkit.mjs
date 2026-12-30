// Safari engine check, shaped like an iPhone.
import { webkit, devices } from 'playwright-core'; import { readdirSync } from 'node:fs'; import { clockShift, root, shiftClock } from './browser.mjs';
const dir = readdirSync(root).find((d) => d.startsWith('webkit-'));
const b = await webkit.launch({ executablePath: `${root}/${dir}/pw_run.sh`, headless: true }), p = await (await b.newContext(devices['iPhone 13'])).newPage();
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 400))); p.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await shiftClock(p, clockShift(process.argv[3] || 16));
await p.goto(`${process.argv[2]}#k=${crypto.randomUUID()}&r=joanne`); await p.waitForFunction(() => !document.getElementById('board').disabled, null, { timeout: 30000 }); await p.screenshot({ path: 'shots/wk_0.png' }); await p.tap('#board'); await p.waitForTimeout(4500); await p.screenshot({ path: 'shots/wk_1.png' });
console.log(await p.evaluate(() => new Promise((r) => { let n = 0; const s = performance.now(), f = () => { n++; performance.now() - s > 2000 ? r(`fps ${n / 2}, canvas ${document.getElementById('c').width}`) : requestAnimationFrame(f); }; f(); }))); await b.close();
