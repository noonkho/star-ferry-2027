// Two test phones on the built page. node tools/duo.mjs URL startSecondsFromMidnight wait1,wait2,... [WxH] [actions]
import { mkdirSync } from 'node:fs'; import { clockShift, launchChromium, shiftClock } from './browser.mjs';
const [url, start, waits = '3', size = '390x844', act = ''] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const b = await launchChromium();
const key = crypto.randomUUID(), delta = clockShift(start); mkdirSync('shots', { recursive: true });
const open = async (who) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 600 ? 2 : 1, hasTouch: true }); const p = await c.newPage(); p.who = who;
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(who, m.type(), m.text().slice(0, 300))); p.on('pageerror', (e) => console.log(who, 'PAGEERROR', e.message, e.stack?.slice(0, 400)));
  await shiftClock(p, delta);
  const t = performance.now(); await p.goto(`${url}#k=${key}&r=${who}`); await p.waitForFunction(() => !document.getElementById('board').disabled, null, { timeout: 40000 }); console.log(who, 'ready in', Math.round(performance.now() - t), 'ms'); return p;
};
const pages = [await open('noon'), await open('joanne')];
await pages[1].screenshot({ path: `shots/duo_${start}_ticket.png` }); for (const p of pages) await p.click('#board');
let i = 0; for (const s of waits.split(',')) {
  await new Promise((r) => setTimeout(r, Number(s) * 1000)); const a = act.split(';')[i]; if (a) { const [who, sel] = a.split('>'); const p = pages[who === 'noon' ? 0 : 1]; if (sel.startsWith('@')) { const [x, y] = sel.slice(1).split(','); await p.mouse.click(x * w, y * h); } else await p.click(sel, { timeout: 5000 }); await new Promise((r) => setTimeout(r, 1400)); }
  await Promise.all(pages.map((p) => p.screenshot({ path: `shots/duo_${start}_${i}_${p.who}.png` }))); i++;
  console.log(i, await Promise.all(pages.map((p) => p.evaluate(() => ['label', 'time', 'peer', 'toast'].map((x) => document.getElementById(x).textContent.trim()).join(' | '))))); }
const fps = await pages[0].evaluate(() => new Promise((r) => { let n = 0; const s = performance.now(); const f = () => { n++; performance.now() - s > 2000 ? r(n / 2) : requestAnimationFrame(f); }; f(); })); console.log('fps', fps); await b.close();
