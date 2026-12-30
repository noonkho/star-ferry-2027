import { clamp } from './util.js';

// All show times are seconds from midnight in Hong Kong (UTC+8).
export const MIDNIGHT = Date.UTC(2026, 11, 31, 16, 0, 0);
export const T = { depart: -100, count: -10, zero: 0, drones: 9, fireworks: 100, finale: 140, dock: 162, end: 176 };
// When the drones begin to move into each picture. The sound uses the same times.
export const DRONES_AT = { rise: 9, year: 21, newyear: 30.5, heart: 39.5, withyou: 47.5, couple: 55, everyyear: 63.5, getwell: 72, ferry: 79.5, love: 87, away: 97 };
export const LEAD = 6; // seconds from "start" to the first move, so that both phones get the message

const live = (now) => (now - MIDNIGHT) / 1000;

// t0 = the clock time (ms) that counts as "midnight" for a show that a person started by hand.
export function showTime(now, t0 = null) {
  const real = live(now);
  if (t0 === null || (real > T.depart - 5 && real <= T.end)) return real;
  const t = (now - t0) / 1000;
  return t <= T.end + (real < 0 ? 90 : 3600) ? t : real; // before midnight, go back to the pier and wait
}

// The hand-started show is the one on the screen.
export function handShow(now, t0) {
  return t0 !== null && showTime(now, t0) !== live(now);
}

// Full steps of 5 s: two people who press at the same time without a link still match.
export const makeT0 = (now) => Math.ceil(now / 5000) * 5000 + (LEAD - T.depart) * 1000;

// The real midnight always wins. Do not let a hand-started show run into it.
export function canStart(now) {
  const t = live(now);
  const length = LEAD + 5 - T.depart + T.end;
  return t < T.depart - length - 5 || t > T.end;
}

// Drop a hand-started show when the real one is about to start.
export function validT0(now, t0) {
  if (!Number.isFinite(t0)) return false;
  if (t0 < now - (T.end + 3600) * 1000 || t0 > now + 180000) return false;
  const overlapsStart = t0 + T.end * 1000 > MIDNIGHT + T.depart * 1000;
  const overlapsEnd = t0 + (T.depart - LEAD) * 1000 < MIDNIGHT + T.end * 1000;
  return !(overlapsStart && overlapsEnd);
}

export function phase(t) {
  if (t < T.depart) return 'wait';
  if (t < T.count) return 'ride';
  if (t < T.zero) return 'count';
  if (t < T.drones) return 'welcome';
  if (t < T.fireworks) return 'drones';
  if (t < T.dock) return 'fireworks';
  if (t < T.end) return 'dock';
  return 'end';
}

export const countDigit = (t) => (t >= T.count && t < 0 ? Math.ceil(-t) : null);

// Part of the crossing that is done (0 to 1): slow start, steady middle, slow stop.
const UP = 18, DOWN = 34;
export function crossing(t) {
  const L = T.dock - T.depart;
  const x = clamp(t - T.depart, 0, L);
  const v = 1 / (L - UP / 2 - DOWN / 2);
  if (x < UP) return (v * x * x) / (2 * UP);
  if (x < L - DOWN) return v * (x - UP / 2);
  const r = L - x;
  return 1 - (v * r * r) / (2 * DOWN);
}

export function clockText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}
