import { T, MIDNIGHT, showTime, handShow, makeT0, canStart, validT0, clockText } from './timeline.js';
import { Clock } from './clock.js';
import { Link } from './net.js';
import { icon } from './icons.js';
import { Score, Sound } from './audio.js';

const $ = (id) => document.getElementById(id), show = (el, on) => { if (el.hidden === on) el.hidden = !on; }, say = (el, s) => { if (el.textContent !== s) el.textContent = s; };
const NAME = { noon: 'Noon', joanne: 'Joanne' }, other = (w) => (w === 'noon' ? 'joanne' : 'noon');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
const keep = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

// The link is  …/#k=SECRET&r=noon  or  …/#k=SECRET&r=joanne . Text after # never goes to a server.
const hash = new URLSearchParams(location.hash.slice(1)), goodKey = (k) => (/^[\w-]{20,64}$/.test(k || '') ? k : null);
let key = goodKey(hash.get('k')) || goodKey(keep.get('sf-key')); if (key) keep.set('sf-key', key);
let me = NAME[hash.get('r')] ? hash.get('r') : null;
const clock = new Clock(), session = { t0: null, rev: 0 };
let world, sound, link, aboard = false, lastTouch = 0, hand = false, stayed = false;

/* ---------- small things on the screen ---------- */
let toastTimer; function toast(s) { say($('toast'), s); $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200); }
function heart(who) {
  const box = $('hearts'); if (box.childElementCount > 26 || !world) return; const h = world.headOnScreen(who), s = icon('heart');
  const x = h.on ? h.x : who === 'noon' ? 0.4 : 0.6, y = h.on ? Math.min(h.y, 0.86) : 0.8; s.classList.add(who); s.style.left = `${(x * 100).toFixed(1)}%`; s.style.top = `${(y * 100).toFixed(1)}%`; s.style.setProperty('--dx', `${Math.round(Math.random() * 90 - 45)}px`);
  s.addEventListener('animationend', () => s.remove()); box.append(s); sound?.once({ k: 'heart', v: who === me ? 0.05 : 0.1 });
}
const wave = (who) => { world.couple.wave[who] = performance.now() / 1000; };
function fire(x, y, seed) { const b = world.fw.launch(world.skyPoint(x, y), Math.floor(seed), performance.now() / 1000); sound?.once({ k: 'whistle', v: 0.02 }); sound?.once({ k: 'boom', v: 0.28, t: b.seed % 7 }, 1.55); }

/* ---------- the ticket ---------- */
$('b-heart').append(icon('heart')); $('b-wave').append(icon('hand')); $('b-view').append(icon('cam')); $('b-sound').append(icon('on')); document.querySelector('.route i').append(icon('boat'));
function pick(w) { me = w; document.querySelectorAll('[data-who]').forEach((b) => { b.classList.toggle('on', b.dataset.who === w); b.setAttribute('aria-pressed', b.dataset.who === w); }); ready(); }
function ready() { const b = $('board'); if (!world) return; b.disabled = !me; b.textContent = me ? '上船' : '你係邊位？'; }
document.querySelectorAll('[data-who]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.who)));
if (/MicroMessenger|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent)) say($('note'), '想有聲同埋順暢，請用 Safari 或者 Chrome 打開條 link。');
$('board').addEventListener('click', () => {
  if (aboard || !me || !world) return; aboard = true; lastTouch = performance.now(); world.rig.me = me;
  sound.unlock(); awake(); document.body.classList.add('aboard'); setTimeout(() => $('ticket').remove(), 1000); show($('top'), true); show($('bar'), true);
  if (!key && me === 'noon') { key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/\+/g, '-').replace(/\//g, '_'); keep.set('sf-key', key); }
  if (key) { history.replaceState(null, '', `#k=${key}&r=${me}`); connect(); }
  wave(me);
});
let lock; async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* the phone said no */ } }

/* ---------- the live link ---------- */
function connect() {
  link = new Link({ key, me, clock: clock.now, session: () => session }); const you = other(me);
  link.addEventListener('join', () => { toast(`${NAME[you]} 上咗船喇！`); wave(you); sound.once({ k: 'shine', v: 0.14 }); });
  link.addEventListener('heart', () => heart(you)); link.addEventListener('wave', () => { wave(you); toast(`${NAME[you]} 同你揮手`); });
  link.addEventListener('fire', (e) => fire(e.detail.x, e.detail.y, e.detail.seed));
  link.addEventListener('session', (e) => { const was = session.t0; session.t0 = e.detail.t0; session.rev = e.detail.rev; if (session.t0 !== null && was !== session.t0 && T.depart > showTime(clock.now(), session.t0)) toast(`${NAME[you]} 開船喇`); });
}
function setSession(t0) { session.t0 = t0; session.rev = Math.round(clock.now()); stayed = false; link?.hello(); }
function start() { const now = clock.now(); if (!canStart(now)) return toast('就快到真正倒數，等埋佢！'); setSession(makeT0(now)); toast(link?.peerHere ? '兩部手機一齊開船' : '開船喇'); }

/* ---------- buttons ---------- */
const VIEW = { film: '電影鏡頭', third: '企喺後面睇', first: '用自己對眼睇' };
$('b-heart').addEventListener('click', () => { heart(me); link?.send('heart'); });
$('b-wave').addEventListener('click', () => { wave(me); link?.send('wave'); });
$('b-view').addEventListener('click', () => { const r = world.rig, v = Object.keys(VIEW); r.view = v[(v.indexOf(r.view) + 1) % 3]; r.yaw = r.pitch = 0; toast(VIEW[r.view]); });
$('b-sound').addEventListener('click', () => { const m = sound.on && !wasSilent && sound.ctx?.state === 'running'; wasSilent = false; sound.unlock(); sound.setMuted(m); $('b-sound').replaceChildren(icon(m ? 'off' : 'on')); });
$('b-start').addEventListener('click', () => (hand ? setSession(null) : start())); $('again').addEventListener('click', start); $('stay').addEventListener('click', () => { stayed = true; });
$('b-invite').append(icon('send'), '傳俾 Joanne'); $('b-invite').addEventListener('click', async () => {
  const url = `${location.origin}${location.pathname}#k=${key}&r=joanne`;
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast('條 link 已經複製咗'); } } catch { /* closed the sheet */ }
});

/* ---------- finger: drag to look, tap for fireworks ---------- */
let down = null; const pad = $('touch');
pad.addEventListener('pointerdown', (e) => { if (!world || down) return; down = { id: e.pointerId, x: e.clientX, y: e.clientY, far: false }; pad.setPointerCapture(e.pointerId); lastTouch = performance.now(); });
pad.addEventListener('pointermove', (e) => { if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (!down.far && Math.hypot(dx, dy) < 9) return; down.far = true; world.rig.drag = true; world.rig.turn(-dx * 0.0042, dy * 0.0036); down.x = e.clientX; down.y = e.clientY; });
const up = (e) => {
  if (!down || e.pointerId !== down.id) return; const tap = !down.far && e.type === 'pointerup'; down = null; world.rig.drag = false;
  if (tap && aboard && showTime(clock.now(), session.t0) >= T.fireworks) { const m = { x: e.clientX / innerWidth, y: Math.min(0.6, e.clientY / innerHeight), seed: Math.floor(Math.random() * 1e6) }; fire(m.x, m.y, m.seed); link?.send('fire', m); }
};
pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);

/* ---------- big words ---------- */
let bigNow = '';
function big(t) {
  const n = t >= 0 && t < 7.6 ? 'Welcome|2027!' : ''; const el = $('big');
  if (n !== bigNow) { bigNow = n; if (n) { let i = 0; el.replaceChildren(...n.split('|').map((line) => { const b = document.createElement('b'); b.append(...[...line].map((c) => { const s = document.createElement('span'); s.textContent = c; s.style.animationDelay = `${i++ * 0.045}s`; return s; })); return b; })); } el.classList.toggle('on', !!n); if (!n) el.replaceChildren(); }
  el.classList.toggle('out', !!n && t > 6);
}

let hinted = false;
function screen(t, now) {
  const real = (now - MIDNIGHT) / 1000, busy = t > T.depart + 4 && t < T.end, ended = t > T.end + 5, idle = performance.now() - lastTouch > 5000;
  hand = handShow(now, session.t0); document.body.classList.toggle('quiet', busy && idle && !down);
  say($('label'), t < 0 ? (hand && t < T.depart ? '就快開船' : '距離 2027') : ''); say($('time'), t < 0 ? (t > -61 ? String(Math.ceil(-t)) : clockText(-t * 1000).replace(/^00:/, '')) : '');
  const here = !!link?.peerHere, you = NAME[other(me)]; $('peer').classList.toggle('on', here); say($('peer').lastElementChild, here ? `${you} 喺你隔籬` : link?.online ? `等緊 ${you}…` : link ? '連緊線…' : '自己睇');
  const waiting = t < T.depart || hand; show($('side'), waiting && !ended && me === 'noon'); say($('b-start'), hand ? '返去碼頭等' : '而家開船'); show($('b-start'), hand || canStart(now)); show($('b-invite'), !!key && !here && !hand);
  show($('end'), ended && !stayed); show($('top'), !ended && t < 0); show($('again'), canStart(now)); if (ended) say($('end-line'), real < 0 ? '頭先係綵排。12 點，真係一齊過。' : 'Noon 與 Joanne，新一年繼續攜手。');
  if (t > T.fireworks + 1 && t < T.fireworks + 4 && !hinted) { hinted = true; toast('撳個天，放你哋嘅煙花'); } if (t < 0) hinted = stayed = false;
  big(t);
}

/* ---------- the loop ---------- */
const STEPS = [2, 1.6, 1.3, 1, 0.8]; let step = 0, sum = 0, frames = 0, before = 0, locked = false, prev = 0, drawn = 0;
const quality = () => Math.min(STEPS[step], Math.max(devicePixelRatio, 1), Math.sqrt(2.4e6 / (innerWidth * innerHeight)));
const fit = () => world.resize(innerWidth, innerHeight, quality());
// Slow phone: draw fewer dots. If that does not help (power saving mode), go back.
function measure(ms) {
  if (locked || ms > 250) return; sum += ms; if (++frames < 50) return; const avg = sum / frames; sum = frames = 0;
  if (before && avg > before * 0.92) { step = Math.max(0, step - 1); locked = true; before = 0; return fit(); }
  if (avg > 23 && step < STEPS.length - 1) { before = avg; step++; fit(); } else before = 0;
}
let lost = false;
function loop(ms) {
  requestAnimationFrame(loop); if (lost || document.hidden) return; const gap = ms - prev; prev = ms; clock.step(); const now = clock.now();
  if (session.t0 !== null && !validT0(now, session.t0)) { session.t0 = null; }
  const t = showTime(now, session.t0), slow = aboard && (t < T.depart - 25 || t > T.end + 30); // at the pier: 30 pictures a second, to keep the phone cool
  if (ms - drawn < (slow ? 30 : 12)) return; if (!slow) measure(gap); const dt = Math.min(0.1, (ms - drawn) / 1000); drawn = ms;
  world.render(t, ms / 1000, dt, calm); if (aboard) { sound.update(t); screen(t, now); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sound?.ctx?.suspend(); else { sum = frames = 0; if (aboard) { sound.unlock(); awake(); link?.hello(); } clock.sync(); } });
let wasSilent = false; addEventListener('pointerdown', () => { wasSilent = aboard && sound.ctx?.state !== 'running'; if (wasSilent) sound.unlock(); }, true); // iPhone: sound can come back only in a tap
addEventListener('pagehide', () => link?.send('bye')); let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => world && fit(), 120); });

async function boot() {
  const test = document.createElement('canvas').getContext('webgl2'); if (!test) { $('board').textContent = '呢部機開唔到 3D，試下 Safari 或者 Chrome'; return; } test.getExtension('WEBGL_lose_context')?.loseContext();
  clock.sync(); const { World } = await import('./world/index.js'); await new Promise((r) => setTimeout(r, 30));
  const w = new World($('c')); world = w; fit(); $('c').addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; setTimeout(() => lost && location.reload(), 4000); }); $('c').addEventListener('webglcontextrestored', () => { lost = false; fit(); });
  for (const t of [24, 120]) { w.render(t, 0, 0.016); await new Promise((r) => setTimeout(r, 0)); } // prepare all parts now, so that the show does not stop later
  sound = new Sound(new Score(w.fw.list)); document.body.classList.add('ready'); if (me) pick(me); else ready();
  if (import.meta.env.DEV) { window.world = w; window.sound = sound; window.Score = Score; window.Sound = Sound; if (location.search.includes('lab')) { $('ticket').remove(); w.rig.fade = 1; window.shot = (t) => { w.rig.drag = false; w.render(t, 1000 + t, 0.016); return w.r.info.render; }; window.ready = true; return; } }
  requestAnimationFrame(loop);
}
if (me) pick(me);
boot().catch((e) => { // weak network: let the person try again
  console.error(e); if (aboard) return; world = null; const old = $('board'), b = old.cloneNode(); b.disabled = false; b.textContent = '網絡唔穩，撳一下再試'; b.addEventListener('click', () => location.reload()); old.replaceWith(b);
});
