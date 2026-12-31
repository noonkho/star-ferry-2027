// One place that starts the test browsers.
import { chromium } from 'playwright-core'; import { homedir } from 'node:os'; import { existsSync, readdirSync } from 'node:fs';
import { MIDNIGHT } from '../src/timeline.js';
export const root = `${homedir()}/Library/Caches/ms-playwright`;
export function launchChromium() {
  const dir = readdirSync(root).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1);
  const executablePath = ['Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'Chromium.app/Contents/MacOS/Chromium'].map((p) => `${root}/${dir}/chrome-mac-arm64/${p}`).find(existsSync);
  return chromium.launch({ executablePath, headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
}
// Move the clock of a page: seconds = show time at the start. HEAD is stopped so that the page cannot correct it.
export const clockShift = (seconds) => MIDNIGHT + Number(seconds) * 1000 - Date.now();
export async function shiftClock(page, delta) {
  await page.addInitScript((d) => { const real = Date.now.bind(Date); Date.now = () => real() + d; }, delta);
  await page.route('**/*', (r) => (r.request().method() === 'HEAD' ? r.abort() : r.continue()));
}
export async function openLab(page, query = '') { await page.goto(`http://localhost:5199/?lab=1${query}`); await page.waitForFunction('window.ready===true', null, { timeout: 15000 }); }
