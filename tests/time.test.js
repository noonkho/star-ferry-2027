import { describe, expect, it } from 'vitest';
import { MIDNIGHT, T, canStart, clockText, countDigit, crossing, makeT0, phase, showTime, validT0 } from '../src/timeline.js';
const at = (s) => MIDNIGHT + s * 1000;
describe('show time', () => {
  it('midnight is Hong Kong midnight', () => {
    expect(new Date(MIDNIGHT).toLocaleString('en-GB', { timeZone: 'Asia/Hong_Kong' })).toBe('01/01/2027, 00:00:00');
    expect(showTime(MIDNIGHT)).toBe(0);
  });
  it('a hand-started show runs, then goes back to the pier', () => {
    const now = at(-7200), t0 = makeT0(now);
    expect(showTime(now, t0)).toBeLessThanOrEqual(T.depart - 6); expect(showTime(now, t0)).toBeGreaterThan(T.depart - 12);
    expect(showTime(t0 + 1000, t0)).toBe(1); expect(showTime(t0 + 300000, t0)).toBeLessThan(-6000);
  });
  it('the real midnight always wins', () => { for (const s of [-104, -50, 0, 100, 170]) for (const d of [-3000, -600, -200, 0, 60]) expect(showTime(at(s), at(s + d))).toBe(s); });
  it('no start near midnight', () => { expect(canStart(at(-1800))).toBe(true); expect(canStart(at(-300))).toBe(false); expect(canStart(at(0))).toBe(false); expect(canStart(at(T.end + 1))).toBe(true); });
  it('each permitted start ends before the real show', () => {
    for (let s = -2000; s < T.end + 100; s += 7) if (canStart(at(s))) { const t0 = makeT0(at(s)); expect(validT0(at(s), t0)).toBe(true); if (s < 0) expect(t0 + T.end * 1000).toBeLessThan(at(T.depart)); }
  });
  it('bad start times are refused', () => { for (const x of [NaN, Infinity, 0, at(1e6)]) expect(validT0(at(-7200), x)).toBe(false); });
  it('two people who press in the same 5 s get the same show', () => expect(makeT0(1000001)).toBe(makeT0(1004000)));
  it('counts 10 to 1', () => { expect([-10, -9.5, -9, -0.01].map(countDigit)).toEqual([10, 10, 9, 1]); expect(countDigit(0)).toBe(null); });
  it('the boat goes only forward and stops at the pier', () => { let p = 0; for (let t = -120; t < 200; t += 0.5) { const c = crossing(t); expect(c).toBeGreaterThanOrEqual(p - 1e-9); p = c; } expect(crossing(T.dock)).toBeCloseTo(1); });
  it('clock text', () => { expect(clockText(7199000)).toBe('01:59:59'); expect(phase(5)).toBe('welcome'); });
});
