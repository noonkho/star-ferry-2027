import { City, ST } from './city.js';
import { geo, coastZ, ground, inside, KOWLOON, WEST_KOWLOON, COAST } from './map.js';
import { rng, lerp } from '../util.js';
import { route } from './route.js';

const WARM = 0xffd29a, COOL = 0xcfe4ff, WHITE = 0xf4f7ff, RED = 0xff2f3f, GREEN = 0x2fff8a, GOLD = 0xffb63c, CYAN = 0x3fd8ff, MAG = 0xff3fa8;
const D = 14; // the city grid turns 14 degrees from east-west along the Central shore

// Boxes [x, z, radius] that must stay free of filler buildings.
const keep = [];

export function buildSkyline(uniforms, glow) {
  const c = new City(), signs = [], air = [];
  const put = (lat, lon, deg = D, radius = 45, y = 3) => { const [x, z] = geo(lat, lon); keep.push([x, z, radius]); return c.at(x, z, deg, y); };
  // A light screen on a wall. lx,lz: wall centre; face: turn in degrees from north; w,h in metres.
  const sign = (id, lx, y, lz, w, h, face = 0) => { const p = c.p(lx, y, lz), a = Math.asin(c.o.s) * 180 / Math.PI; signs.push({ id, p, deg: a + face, w, h }); };
  const beacon = (x, y, z) => air.push(c.p(x, y, z));

  // ---------- CENTRAL ----------
  { // Two International Finance Centre, 412 m
    put(22.28530, 114.15928, 30, 62);
    const o = { col: 0x7d8ba6, lit: COOL, st: ST.windows, cell: 3.6, on: 0.5, roof: 0xb9c6de };
    c.box(0, 0, 70, 66, 0, 26, { col: 0x8b94a8, lit: WARM, st: ST.bands, on: 0.8, cell: 6 });
    const tiers = [[0, 236, 50, 36], [236, 300, 47, 33], [300, 346, 43, 30], [346, 376, 38, 26]];
    for (const [a, b, w, k] of tiers) { c.box(0, 0, w, w, a, b, o); c.box(0, 0, w + 7, k, a, b - 5, o); c.box(0, 0, k, w + 7, a, b - 5, o); }
    c.box(0, 0, 30, 30, 376, 392, { col: 0xdfe9ff, lit: WHITE, st: ST.glow, power: 0.85 });
    for (let s = 0; s < 4; s++) for (let i = -3; i <= 3; i++) { // crown of claws
      const h = 412 - Math.abs(i) * 5.5, q = 19.5 - (Math.abs(i) === 3 ? 1.5 : 0), X = [i * 5.3, q, i * 5.3, -q][s], Z = [q, i * 5.3, -q, i * 5.3][s];
      c.bar([X * 1.04, 350, Z * 1.04], [X * 0.86, h, Z * 0.86], 1.15, WHITE, { power: 1.5 });
    }
    for (const x of [-25, 25]) for (const z of [-25, 25]) c.bar([x, 20, z], [x * 0.88, 340, z * 0.88], 0.6, 0x9fc4ff, { st: ST.chase, power: 0.9 });
    sign('ifc', 0, 250, -29.4, 46, 92); sign('ifcE', 29.4, 250, 0, 40, 80, 90); beacon(0, 415, 0);
  }
  { // One IFC, 210 m
    put(22.28511, 114.15695, 52, 40); const o = { col: 0x76849e, lit: COOL, st: ST.windows, cell: 3.6, on: 0.5 };
    c.box(0, 0, 42, 42, 0, 176, o).box(0, 0, 36, 48, 0, 168, o).box(0, 0, 48, 36, 0, 168, o).box(0, 0, 32, 32, 176, 198, o);
    for (let s = 0; s < 4; s++) for (let i = -2; i <= 2; i++) { const X = [i * 6, 16, i * 6, -16][s], Z = [16, i * 6, -16, i * 6][s]; c.bar([X, 180, Z], [X * 0.88, 210 - Math.abs(i) * 4, Z * 0.88], 0.9, WHITE); }
  }
  put(22.28590, 114.15815, 24, 70); c.box(0, 6, 150, 60, 0, 22, { col: 0x8c93a5, lit: WARM, st: ST.bands, on: 0.85, cell: 7 }); // IFC mall
  for (const [la, lo, h, w] of [[22.28632, 114.15709, 205, 66], [22.28662, 114.15663, 165, 52]]) { // Four Seasons
    put(la, lo, 15, 40); c.box(0, 0, w, 24, 0, h, { col: 0x6d7f95, lit: WARM, st: ST.windows, cell: 4, on: 0.6 }); c.box(0, 0, w + 1, 25, h - 5, h, { col: 0xffffff, lit: GOLD, st: ST.glow, power: 0.8 });
  }
  for (const [la, lo, h] of [[22.28389, 114.15826, 188], [22.28344, 114.15838, 188], [22.28454, 114.15733, 144]]) { // Exchange Square
    put(la, lo, 31, 34); const o = { col: 0xa88a86, lit: WARM, st: ST.bands, cell: 5, on: 0.55 };
    c.box(0, 0, 30, 38, 0, h, o); c.round(-13, 0, 15, 17, 12, 0, h - 6, o); c.round(13, 0, 15, 17, 12, 0, h - 6, o); c.box(0, 0, 30, 38.6, h - 4, h, { lit: 0xffc7b0, st: ST.glow, power: 0.9 });
  }
  { // Jardine House, 179 m: round windows
    put(22.28300, 114.15916, 32, 36); c.box(0, 0, 41, 41, 0, 172, { col: 0xb9bfca, lit: WARM, st: ST.round, cell: 4, on: 0.62 }); c.box(0, 0, 41.6, 41.6, 172, 179, { lit: 0x8fd0ff, st: ST.glow, power: 1 }); sign('jardine', 0, 150, -20.9, 30, 24);
  }
  put(22.28194, 114.15941, 16, 34); c.box(0, 0, 44, 48, 0, 88, { col: 0xc4bda9, lit: WARM, st: ST.windows, cell: 5, on: 0.7 }); c.box(0, 0, 44.6, 48.6, 84, 88, { lit: GOLD, st: ST.glow }); // Mandarin Oriental
  put(22.28146, 114.15855, 16, 38); c.box(0, 0, 44, 42, 0, 115, { col: 0x9aa3b4, lit: WARM, st: ST.bands, on: 0.6 }); // Alexandra House
  put(22.28120, 114.15800, D, 34); c.box(0, 0, 38, 38, 0, 143, { col: 0x8f9bb0, lit: COOL, st: ST.windows, cell: 3.6, on: 0.5 }); // Landmark towers
  { // HSBC Main Building, 179 m: hanging steps and trusses
    put(22.28029, 114.15954, 15, 42); const o = { col: 0x6c7482, lit: COOL, st: ST.bands, cell: 4, on: 0.75 };
    c.box(-22, 0, 20, 50, 12, 126, o).box(0, 0, 24, 54, 12, 179, o).box(22, 0, 20, 50, 12, 150, o);
    for (const y of [44, 78, 112, 146]) for (const s of [-1, 1]) { const z = s * 27.6; if (y < 140) c.bar([-32, y - 13, z], [-22, y, z], 1, RED).bar([-22, y, z], [-12, y - 13, z], 1, RED); c.bar([-12, y - 13, z], [0, y, z], 1, WHITE).bar([0, y, z], [12, y - 13, z], 1, WHITE); if (y < 140) c.bar([12, y - 13, z], [22, y, z], 1, RED).bar([22, y, z], [32, y - 13, z], 1, RED); }
    for (const x of [-32, -12, 12, 32]) c.bar([x, 4, -27.4], [x, x === -32 ? 126 : x === 32 ? 150 : 184, -27.4], 1.2, 0xbfd8ff, { st: ST.chase });
    c.box(-6, 0, 3, 3, 179, 190, { col: 0x888888 }).box(8, 0, 3, 3, 179, 188, { col: 0x888888 }); sign('hsbc', 0, 164, -27.8, 22, 18);
  }
  { // Bank of China Tower: 315 m, masts to 367 m. Four triangle shafts of different height.
    put(22.27927, 114.16157, 16, 44); const q = 26, C = [0, 0], P = [[-q, -q], [q, -q], [q, q], [-q, q]], h = [112, 212, 315, 162], o = { col: 0x55708f, lit: COOL, st: ST.windows, cell: 4.3, on: 0.42, roof: 0x9cc2e8 };
    c.box(0, 0, 58, 58, 0, 14, { col: 0x9a9a98, lit: WARM, st: ST.bands, on: 0.7 });
    P.forEach((a, i) => { const b = P[(i + 1) % 4], H = h[i], drop = 34; c.prism([a, b, C], 0, [H - drop, H - drop, H], { ...o, seed: 11 + i }); });
    const W = { power: 1.9 };
    P.forEach((a, i) => { // white cross bracing
      const b = P[(i + 1) % 4], H = h[i], top = H - 34, out = 1.02, A = [a[0] * out, a[1] * out], B = [b[0] * out, b[1] * out]; const corner = Math.max(top, h[(i + 3) % 4] - 34);
      c.bar([A[0], 12, A[1]], [A[0], corner, A[1]], 0.85, WHITE, W);
      for (let y = 14; y < top - 3; y += 52) { const y2 = Math.min(y + 52, top), k = (y2 - y) / 52; const M = (s, t) => [lerp(s[0], t[0], k), y2, lerp(s[1], t[1], k)]; c.bar([A[0], y, A[1]], M(A, B), 0.75, WHITE, W).bar([B[0], y, B[1]], M(B, A), 0.75, WHITE, W); }
      c.bar([A[0], top, A[1]], [0, H, 0], 0.8, WHITE, W).bar([B[0], top, B[1]], [0, H, 0], 0.8, WHITE, W).bar([A[0], top, A[1]], [B[0], top, B[1]], 0.7, WHITE, W);
    });
    c.bar([0, 112, 0], [0, 315, 0], 0.8, WHITE, W); for (const x of [-5, 5]) { c.bar([x, 300, 4], [x, 367, 4], 0.9, WHITE, W); beacon(x, 368, 4); }
  }
  put(22.27952, 114.16056, 45, 42); c.box(0, 0, 47, 47, 0, 283, { col: 0x59616f, lit: COOL, st: ST.dots, cell: 4.7, on: 0.5 }); c.box(0, 0, 47.6, 47.6, 279, 283, { lit: WHITE, st: ST.glow, power: 0.9 }); beacon(0, 285, 0); sign('ckc', 0, 232, -24, 40, 62); sign('ckcE', 24, 232, 0, 40, 62, 90); // Cheung Kong Center
  { // The Henderson, 190 m: a glass bud with soft curves
    put(22.28016, 114.16213, 16, 34); const p = [[0, 40, 20, 17], [40, 90, 24, 19], [90, 140, 23, 18], [140, 172, 20, 15], [172, 190, 14, 10]];
    for (const [a, b, rx, rz] of p) { c.round(0, 0, rx, rz, 14, a, b - 1.5, { col: 0x7fa0bd, lit: 0xffe3bd, st: ST.bands, cell: 3, on: 0.72 }); c.round(0, 0, rx + 0.6, rz + 0.6, 14, b - 2, b, { lit: 0xffd9a0, st: ST.glow, power: 1.2 }); }
  }
  put(22.28130, 114.16183, 16, 32); c.box(0, 0, 42, 41, 0, 172, { col: 0x8d9db2, lit: COOL, st: ST.windows, cell: 3.8, on: 0.55 }); c.box(0, 0, 30, 34, 172, 185, { lit: RED, st: ST.glow, power: 0.7 }); sign('aia', 0, 138, -20.9, 34, 52); // AIA Central
  put(22.28225, 114.16150, 15, 50); c.box(30, 0, 70, 34, 0, 18, { col: 0xd5d6d0, lit: WARM, st: ST.bands, on: 0.8 }); c.box(-56, 6, 34, 21, 0, 58, { col: 0xcfd0cb, lit: WARM, st: ST.windows, on: 0.5 }); // City Hall
  put(22.27840, 114.16078, 45, 40); c.box(-10, 0, 26, 36, 0, 206, { col: 0x78869a, lit: COOL, st: ST.bands, on: 0.5 }); c.box(14, 6, 24, 30, 0, 168, { col: 0x78869a, lit: COOL, st: ST.bands, on: 0.5 }); // Three Garden Road
  { // The Center, 346 m: dark blue glass, light blue lines on the corners, a stepped crown and a mast
    put(22.28461, 114.15473, 10, 38); const ICE = 0x8fd4ff, star = []; for (let i = 0; i < 16; i++) { const a = -(i / 16) * Math.PI * 2, r = i % 2 ? 21 : 27; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
    c.prism(star, 0, 292, { col: 0x33435c, lit: 0xbfe0ff, st: ST.windows, cell: 3.4, on: 0.4 });
    for (let i = 0; i < 16; i++) { const [x, z] = star[i], k = 1.01; c.bar([x * k, i % 2 ? 214 : 150, z * k], [x * k, i % 2 ? 286 : 268, z * k], i % 2 ? 0.55 : 0.8, ICE, { power: 0.95 }); }
    for (const [r, a, b] of [[25, 290, 293], [19, 300, 302.6], [12, 309, 311.4]]) c.round(0, 0, r, r, 16, a, b, { lit: ICE, st: ST.glow, power: 1.15 });
    c.round(0, 0, 20, 20, 12, 292, 300, { col: 0x33435c, lit: ICE, st: ST.bands, on: 0.6 }); c.round(0, 0, 13, 13, 12, 300, 309, { col: 0x33435c, lit: ICE, st: ST.bands, on: 0.7 }); c.round(0, 0, 6, 6, 8, 309, 319, { lit: 0xdff2ff, st: ST.glow, power: 0.8 });
    c.bar([0, 318, 0], [0, 346, 0], 0.9, 0xdff2ff, { power: 1.2 }); beacon(0, 347, 0);
  }

  // ---------- SHEUNG WAN ----------
  put(22.28560, 114.15286, 17, 40); c.round(0, 0, 23, 21, 12, 0, 214, { col: 0x6f8797, lit: COOL, st: ST.bands, on: 0.5 }); c.round(0, 0, 21, 19, 12, 214, 228, { lit: 0x4fffb0, st: ST.glow, power: 0.9 }); // Cosco Tower
  for (const [la, lo, west] of [[22.28807, 114.15106, true], [22.28774, 114.15260, false]]) { // Shun Tak Centre: two dark glass towers, a red light sign on the west one, a white one on the east one
    put(la, lo, 15, 36); c.box(0, 0, 38, 34, 0, 150, { col: 0x5b4a52, lit: 0xffd9b8, st: ST.windows, cell: 3.2, on: 0.4 }); for (const y of [58, 104]) c.box(0, 0, 38.5, 34.5, y, y + 2.4, { lit: 0xb84a52, st: ST.glow, power: 0.42 });
    c.box(0, 0, 38.6, 34.6, 146, 150, { col: 0x4a3c44, lit: 0xffe6d0, st: ST.bands, on: 0.9 }); c.box(0, 0, 30, 26, 150, 154, { col: 0x3a3038 });
    c.box(0, -14, west ? 27 : 24, 2, 154, west ? 163 : 161, { lit: west ? 0xff2436 : 0xe4ecff, st: ST.glow, power: west ? 1.7 : 1.35 }); if (!west) c.round(16, -14, 3, 3, 10, 154.5, 161, { lit: 0xffc53a, st: ST.glow, power: 1.4 });
  }
  put(22.28815, 114.15190, 15, 60); c.box(0, 0, 130, 40, 0, 18, { col: 0x8a5a58, lit: WARM, st: ST.bands, on: 0.9 });

  // ---------- ADMIRALTY ----------
  { // Central government offices at Tamar: the open door
    put(22.28056, 114.16540, 18, 66); const o = { col: 0x93a3b3, lit: WARM, st: ST.windows, cell: 4, on: 0.55 }, N = -13.4;
    c.box(-36, 0, 34, 26, 0, 130, o).box(36, 0, 34, 26, 0, 130, o).box(0, 0, 106, 26, 100, 130, o); c.bar([-53, 130, N], [53, 130, N], 1, WHITE).bar([-19, 100, N], [19, 100, N], 1, WHITE).bar([-19, 4, N], [-19, 100, N], 1, WHITE).bar([19, 4, N], [19, 100, N], 1, WHITE).bar([-53, 4, N], [-53, 130, N], 1, WHITE).bar([53, 4, N], [53, 130, N], 1, WHITE);
    sign('tamar', 0, 56, -8, 36, 80);
    put(22.28104, 114.16635, 28, 44); c.box(0, 0, 41, 90, 0, 40, { col: 0xa9b3be, lit: WARM, st: ST.bands, on: 0.8 }); c.round(0, -24, 20, 20, 14, 0, 57, { col: 0xb9c3ce, lit: WARM, st: ST.windows, on: 0.6 }); // Legislative Council
  }
  { // PLA Forces building, 113 m: narrow foot
    put(22.28171, 114.16417, 15, 40); c.box(0, 0, 15, 15, 0, 26, { col: 0xb8bcc2 }); c.prism([[-9, -9], [-9, 9], [9, 9], [9, -9]].map(([a, b]) => [a, b]), 16, 32, { col: 0xc6cad0, taper: 2 }); c.box(0, 0, 36, 36, 32, 113, { col: 0xb4bac3, lit: WARM, st: ST.windows, cell: 4, on: 0.4 }); c.box(0, 0, 36.6, 36.6, 110, 113, { lit: GOLD, st: ST.glow }); c.box(0, -18.4, 9, 0.8, 84, 93, { lit: RED, st: ST.glow, power: 1.2 });
  }
  put(22.28062, 114.16719, 50, 40); [[56, 60], [48, 76], [40, 92], [32, 108], [24, 126]].forEach(([w, h]) => c.box((w - 56) / 2, 0, w, 51, 0, h, { col: 0x9099a6, lit: COOL, st: ST.windows, on: 0.5 })); c.box(-16, 0, 24.6, 51.6, 121, 126, { lit: RED, st: ST.glow, power: 0.9 }); // CITIC Tower: steps
  for (const [la, lo, h] of [[22.27949, 114.16331, 186], [22.27920, 114.16368, 172]]) { // Lippo Centre: climbing koala shapes
    put(la, lo, 38, 26); const o = { col: 0x5d7186, lit: 0xbfe0ff, st: ST.bands, cell: 3, on: 0.5 }; c.round(0, 0, 15, 15, 6, 0, h, o);
    for (let y = 30, k = 0; y < h - 24; y += 34, k++) for (let s = 0; s < 3; s++) { const a = s * 2.094 + (k % 2) * 1.047; c.round(Math.cos(a) * 12, Math.sin(a) * 12, 9, 9, 6, y, y + 25, { ...o, on: 0.65 }); }
    c.round(0, 0, 15.5, 15.5, 6, h - 4, h, { lit: CYAN, st: ST.glow });
  }
  for (const [la, lo, h] of [[22.27720, 114.16442, 213], [22.27681, 114.16527, 198], [22.27750, 114.16633, 164]]) { put(la, lo, 22, 34, 14); c.round(0, 0, 22, 17, 10, 0, h, { col: 0x8794a8, lit: WARM, st: ST.windows, cell: 4, on: 0.52 }); c.round(0, 0, 22.5, 17.5, 10, h - 3, h, { lit: GOLD, st: ST.glow }); } // Pacific Place

  // ---------- WAN CHAI ----------
  { // Convention centre: low glass hall with wing roofs
    put(22.28348, 114.17301, 4, 130, 2); const o = { col: 0x9fb0c4, lit: WARM, st: ST.bands, cell: 5, on: 0.95, power: 1.25 };
    c.box(0, 10, 150, 96, 0, 22, o); c.round(0, -34, 60, 26, 16, 0, 20, o);
    const wing = (cx, cz, w, d, y, h) => { const n = 12; for (let i = 0; i < n; i++) { const a = i / n * 2 - 1, b = (i + 1) / n * 2 - 1, f = (q) => y + h * (1 - q * q) + Math.abs(q) ** 3 * h * 0.35, g = (q) => d * (1 - 0.45 * q * q);
      const P = (q, z, dy) => c.p(cx + q * w, f(q) + dy, cz + z); const P2 = (q) => [P(q, -g(q), 5), P(q, g(q) * 0.8, -2)]; const [A, A2] = P2(a), [B, B2] = P2(b);
      c.quad([A, B, B2, A2], [[0, 0], [1, 0], [1, 1], [0, 1]], { col: 0xdfe6f2, up: true }); c.bar([cx + a * w, f(a) + 5, cz - g(a)], [cx + b * w, f(b) + 5, cz - g(b)], 0.8, 0xbfe4ff, { power: 1.3 }); } };
    wing(0, -8, 96, 46, 22, 12); wing(0, -28, 70, 36, 31, 13); wing(0, -46, 44, 26, 41, 12);
    sign('hkcec', 0, 11.5, -61, 96, 16);
  }
  { // Central Plaza, 374 m: gold crown and mast
    put(22.28000, 114.17365, 4, 42); const tri = (r) => { const p = []; for (let i = 0; i < 3; i++) { const a = -(i / 3) * Math.PI * 2 - Math.PI / 2; for (const d of [0.28, -0.28]) p.push([Math.cos(a + d) * r, Math.sin(a + d) * r]); } return p; };
    c.prism(tri(30), 0, 268, { col: 0x8d8a92, lit: 0xffd9a8, st: ST.windows, cell: 4, on: 0.48 }); c.prism(tri(30.6), 262, 270, { lit: GOLD, st: ST.glow, power: 1.2 });
    c.prism(tri(26), 270, 282, { lit: MAG, st: ST.party, power: 1.1 }); c.prism(tri(25), 282, 309, { lit: GOLD, st: ST.glow, power: 1.15, taper: 0.14 }); c.bar([0, 305, 0], [0, 374, 0], 1.1, 0xfff0c0, { st: ST.party, power: 1.7 }); beacon(0, 375, 0);
    for (const [x, z] of tri(30.4)) c.bar([x, 10, z], [x, 268, z], 0.7, GOLD, { st: ST.chase }); sign('plaza', 0, 226, -28, 24, 44);
  }
  put(22.28033, 114.17694, 85, 34); c.box(0, 0, 33, 48, 0, 206, { col: 0x9a7f74, lit: WARM, st: ST.bands, on: 0.55 }); c.box(0, 0, 33.6, 48.6, 206, 215, { lit: 0xff8f3c, st: ST.glow, power: 0.8 }); // Sun Hung Kai Centre
  put(22.28103, 114.17488, 5, 34); c.box(0, 0, 44, 40, 0, 140, { col: 0x9a8a6a, lit: GOLD, st: ST.bands, on: 0.5 }); sign('eagle', 0, 149, -20, 44, 17); // Great Eagle Centre
  // More real towers: [lat, lon, height, width, depth, turn, wall, light, look, top light]
  for (const [la, lo, h, w, d, a, col, lit, st, top] of [
    [22.28461, 114.15624, 137, 44, 32, 52, 0x8f9bb0, COOL, ST.windows, GREEN], [22.28219, 114.15841, 110, 75, 49, 16, 0xa7adb5, WARM, ST.bands, 0], [22.28044, 114.15901, 185, 21, 58, 16, 0x8793a5, COOL, ST.windows, CYAN], [22.28122, 114.15917, 118, 62, 43, 16, 0xb5ab9a, WARM, ST.windows, 0],
    [22.28021, 114.16013, 70, 35, 46, 15, 0xc9b99c, WARM, ST.windows, GOLD], [22.28091, 114.16036, 24, 39, 71, 15, 0xe3d6bd, WARM, ST.windows, GOLD], [22.28150, 114.16105, 92, 49, 34, 16, 0x9aa2ae, WARM, ST.windows, 0], [22.28140, 114.16147, 135, 26, 45, 16, 0x8b9aae, COOL, ST.bands, 0x4f7bff],
    [22.28108, 114.16258, 205, 51, 28, 16, 0x7f8ea4, COOL, ST.bands, WHITE], [22.28004, 114.16398, 176, 38, 24, 39, 0xc79a45, GOLD, ST.bands, GOLD], [22.27945, 114.16486, 126, 44, 44, 34, 0xb09a68, GOLD, ST.windows, 0], [22.27769, 114.16387, 199, 50, 40, 38, 0x98a0ac, COOL, ST.windows, 0],
    [22.27772, 114.16543, 161, 69, 38, 5, 0x8d99aa, WARM, ST.windows, GOLD], [22.27696, 114.16803, 182, 35, 64, 35, 0x8492a5, COOL, ST.bands, 0], [22.27877, 114.16797, 205, 55, 47, 4, 0xa4a8ae, COOL, ST.windows, 0x4f7bff], [22.27977, 114.17182, 180, 44, 50, 86, 0x9b9fa8, WARM, ST.windows, 0], [22.27980, 114.17299, 180, 43, 51, 86, 0x9b9fa8, WARM, ST.windows, 0],
    [22.28128, 114.17220, 129, 78, 33, 51, 0x6e6a66, GOLD, ST.windows, GOLD], [22.28139, 114.17361, 150, 77, 30, 30, 0x857b70, WARM, ST.windows, GOLD], [22.28097, 114.17376, 181, 51, 41, 85, 0x7c8798, COOL, ST.bands, CYAN], [22.28002, 114.17547, 178, 37, 57, 86, 0xc9ccd0, WARM, ST.windows, RED], [22.28108, 114.17559, 140, 45, 40, 5, 0x8c8f98, WARM, ST.windows, MAG],
    [22.27839, 114.18254, 194, 36, 68, 31, 0x8d93a0, COOL, ST.bands, GOLD], [22.27969, 114.18378, 200, 66, 60, 68, 0x8fa0b4, COOL, ST.bands, 0x9a6bff], [22.28171, 114.18409, 152, 48, 44, 10, 0x6d5e55, WARM, ST.windows, MAG], [22.27850, 114.18479, 211, 46, 80, 68, 0x93866f, WARM, ST.windows, GOLD], [22.28837, 114.19247, 180, 32, 42, 40, 0x7f8ea4, COOL, ST.bands, RED],
  ]) { put(la, lo, a, Math.max(w, d) * 0.62); c.box(0, 0, w, d, 0, h, { col, lit, st, cell: 4, on: 0.52 }); if (top) c.box(0, 0, w + 0.6, d + 0.6, h - 5, h, { lit: top, st: ST.glow, power: 0.9 }); if (h > 190) beacon(0, h + 3, 0); }
  put(22.27467, 114.17159, 20, 38, 12); c.round(0, 0, 23, 23, 18, 0, 200, { col: 0xc8c6be, lit: WARM, st: ST.windows, cell: 4, on: 0.55 }); c.round(0, 0, 25, 25, 18, 200, 216, { lit: 0xffc07a, st: ST.glow, power: 0.9 }); // Hopewell Centre

  // ---------- WATERFRONT ----------
  for (const [la, lo] of [[22.28816, 114.15753], [22.28792, 114.15845], [22.28768, 114.15938], [22.28739, 114.16030], [22.28707, 114.16120], [22.28672, 114.16208]]) { // Central Piers
    const [x, z] = geo(la, lo), seven = la === 22.28707 || la === 22.28672; put(la, lo, 22, 40, 0); const o = { col: seven ? 0xf2ead2 : 0xd8dde0, lit: 0xe0aa70, power: 0.72, st: ST.bands, cell: 4, on: 0.95, roof: seven ? 0x2e7a5c : 0x8fa4a8 };
    c.box(0, 0, 26, 92, 0, 3, { col: 0x5c6068 }); c.box(0, 4, 22, 78, 3, 8.4, o); c.box(0, 4, 23, 80, 8.4, 9.6, { col: 0xffffff, lit: 0xfff0d0, st: ST.glow, power: 0.5 }); c.box(0, 4, 20, 74, 9.6, 14, o); c.box(0, 4, 24, 80, 14, 16.4, { col: seven ? 0x2e7a5c : 0x8898a0, roof: seven ? 0x3c9471 : 0xaebcc4 });
    if (la === 22.28707) { // pier 7 clock tower and name
      c.box(0, -32, 8, 8, 14, 30, { col: 0xf6efda, lit: WARM, st: ST.solid }); c.box(0, -32, 9.4, 9.4, 30, 31.4, { col: 0xffffff }); c.box(0, -32, 7.4, 7.4, 31.4, 36, { col: 0xf6efda }); c.prism([[-5, -37], [-5, -27], [5, -27], [5, -37]], 36, [36, 36, 36, 36], {}); c.bar([0, 36, -32], [0, 43, -32], 0.5, GOLD);
      sign('clock', 0, 26, -36.3, 6, 6); sign('clock', 4.2, 26, -32, 6, 6, 90); sign('clock', -4.2, 26, -32, 6, 6, 270); c.box(0, -32, 8.3, 8.3, 20.5, 21.3, { col: 0x2e7a5c }); c.box(0, -32, 8.3, 8.3, 29.2, 30, { col: 0x2e7a5c }); sign('pier', 0, 12, -36.2, 20, 5.2);
      glow.string(c.p(-12, 16, -36), c.p(10, 16, -36), 0.6, 13, [GOLD, RED, GREEN], 2.2);
    }
  }
  { // Observation wheel, 60 m
    put(22.28533, 114.16177, D, 40); const R = 27, n = 42; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2; c.bar([Math.cos(a) * R, 33 + Math.sin(a) * R, 0], [Math.cos(b) * R, 33 + Math.sin(b) * R, 0], 0.75, 0xff2a3c, { power: 1.5 }); if (i % 3 === 0) c.bar([0, 33, 0], [Math.cos(a) * R, 33 + Math.sin(a) * R, 0], 0.22, 0xff8a94, { power: 0.7 }).box(Math.cos(a) * (R + 1.6), 0, 2.6, 2.6, 31.7 + Math.sin(a) * (R + 1.6), 34.4 + Math.sin(a) * (R + 1.6), { lit: 0xffe6b8, st: ST.glow, power: 0.9 }); }
    c.box(0, 0, 5, 3, 30.5, 35.5, { lit: 0xffffff, st: ST.glow, power: 2 }); glow.add(...c.p(0, 33, -3), 0xf4f8ff, 15, 0);
    for (const s of [-1, 1]) c.bar([s * 13, 0, 5], [0, 33, 1], 0.9, WHITE, { power: 0.8 }).bar([s * 13, 0, -5], [0, 33, -1], 0.9, WHITE, { power: 0.8 });
  }
  { // Giant Christmas tree on the Central shore
    const [x, z] = geo(22.28395, 114.16330); keep.push([x, z, 40]); c.at(x, z, D, 3); for (let i = 0; i < 9; i++) c.round(0, 0, 15 - i * 1.6, 15 - i * 1.6, 8, 2 + i * 5, 7.2 + i * 5, { col: 0x1f6a42, lit: i % 2 ? 0x39ff9a : 0xffc24a, st: ST.dots, cell: 2.5, taper: 0.72, roof: 0xe9f2ff }); c.box(0, 0, 3.4, 3.4, 47, 51, { lit: 0xffe27a, st: ST.glow, power: 2.4 }); glow.add(...c.p(0, 50, 0), 0xffe08a, 26, 1);
  }
  { // The Peak Tower on the ridge
    const [x, z] = geo(22.27126, 114.14999); c.at(x, z, D, Math.round(ground(x, z) / 14) * 14 + 6); c.box(0, 0, 22, 22, 0, 18, { col: 0xbfc6cf, lit: WARM, st: ST.bands, on: 0.9 }); c.prism([[-32, -11], [-32, 11], [0, 11], [0, -11]], 18, [36, 36, 26, 26], { col: 0xe4e8ee, lit: 0x9fd0ff, st: ST.glow, power: 0.7 }); c.prism([[0, -11], [0, 11], [32, 11], [32, -11]], 18, [26, 26, 36, 36], { col: 0xe4e8ee, lit: 0x9fd0ff, st: ST.glow, power: 0.7 });
  }

  // ---------- KOWLOON (behind the boat) ----------
  { // ICC, 484 m
    put(22.30338, 114.16023, 42, 60); const o = { col: 0x5f7086, lit: COOL, st: ST.windows, cell: 4, on: 0.45 }; c.box(0, 0, 66, 66, 0, 420, { ...o, taper: 0.94 }); c.box(0, 0, 58, 58, 420, 484, o); for (const x of [-31, 31]) for (const z of [-31, 31]) c.bar([x * 1.06, 6, z * 1.06], [x * 0.95, 480, z * 0.95], 1.1, 0x7fb8ff, { st: ST.chase, power: 1.3 }); sign('icc', 0, 330, 33.4, 52, 150, 180); sign('iccE', 33.4, 330, 0, 52, 150, 90); beacon(0, 486, 0);
  }
  for (const [la, lo, h, w, col] of [[22.30562, 114.16102, 270, 58, WARM], [22.30479, 114.16062, 270, 58, WARM], [22.30327, 114.16160, 255, 90, WARM], [22.30430, 114.16230, 231, 40, WARM]]) { put(la, lo, 6, 40); c.box(0, 0, w, 26, 0, h, { col: 0x77808f, lit: col, st: ST.homes, on: 0.55 }); }
  put(22.29757, 114.17384, 42, 40); c.box(0, 0, 70, 27, 0, 245, { col: 0x8f98a8, lit: WARM, st: ST.homes, cell: 3.6, on: 0.5 }); c.box(0, 0, 56, 22, 245, 261, { lit: 0xffe2b0, st: ST.glow, power: 0.7 }); // The Masterpiece
  put(22.29489, 114.17575, 0, 44); c.box(0, 0, 56, 46, 0, 262, { col: 0xa39884, lit: WARM, st: ST.windows, cell: 4, on: 0.6 }); c.box(0, 0, 48, 38, 262, 284, { lit: 0xffcf8a, st: ST.glow, power: 0.75 }); // Rosewood, Victoria Dockside
  put(22.29425, 114.17470, -10, 60); c.box(0, 0, 90, 26, 0, 42, { col: 0x9a8f7f, lit: WARM, st: ST.bands, on: 0.9 }); sign('k11', 0, 24, 13.6, 70, 24, 180);
  put(22.29517, 114.17178, -5, 46); c.box(0, 12, 74, 30, 0, 30, { col: 0xe4d9bd, lit: WARM, st: ST.windows, on: 0.85 }); c.box(0, -12, 34, 26, 0, 112, { col: 0xd9cfb6, lit: WARM, st: ST.windows, on: 0.6 }); c.box(0, 12, 74.6, 30.6, 28, 30, { lit: GOLD, st: ST.glow }); // The Peninsula
  put(22.29600, 114.16978, 82, 34); c.prism([[-30, -14], [-30, 14], [30, 14], [30, -14]], 0, [160, 150, 134, 146], { col: 0x5f7f92, lit: COOL, st: ST.bands, on: 0.55 }); // One Peking
  put(22.30083, 114.15915, 0, 60); c.box(0, 0, 110, 100, 0, 18, { col: 0x5a5f66, lit: WARM, st: ST.bands, on: 0.8 }); c.box(0, 0, 108, 18, 18, 90, { col: 0x3d4046, lit: 0xbfe4ff, st: ST.dots, cell: 4 }); sign('mplus', 0, 56, 9.6, 96, 56, 180); // M+
  put(22.29467, 114.16902, 0, 44); c.box(0, 0, 80, 44, 0, 55, { col: 0x9a948c, lit: WARM, st: ST.windows, on: 0.6 }); sign('star', 0, 42, 22.6, 46, 18, 180); // Star House
  put(22.29422, 114.17187, 0, 40); [[27, 0, 9], [25, 9, 16], [20, 16, 22], [12, 22, 26]].forEach(([R, a, b]) => c.round(0, 0, R, R, 16, a, b, { col: 0xf4f4f0, lit: 0xdfe8ff, st: ST.glow, power: 0.16, roof: 0xf4f4f0 })); // Space Museum dome
  for (let i = 0; i < 4; i++) { put(22.29640 + i * 0.00115, 114.16800, 0, 40); c.box(-6, 0, 60, 96, 0, 24, { col: 0x8e8b87, lit: WARM, st: ST.bands, on: 0.9 }); c.box(4, 0, 34, 52, 24, 66 + i * 14, { col: 0x8a8f9a, lit: COOL, st: ST.windows, on: 0.5 }); } // Harbour City
  { const [x, z] = geo(22.29530, 114.16560); c.at(x, z, 0, 0); c.box(0, 0, 330, 70, 0, 19, { col: 0x8f959e, lit: WARM, st: ST.bands, on: 0.92, cell: 6 }); c.box(-158, 0, 18, 70, 19, 27, { col: 0xc9d2da, lit: WARM, st: ST.bands, on: 0.9 }); keep.push([x, z, 160]); sign('ocean', 60, 11, 35.4, 90, 12, 180); }
  { // Cultural Centre: the ski-slope roof
    put(22.29372, 114.17035, -6, 62); const o = { col: 0xd9b8a4, lit: 0xff9f6a, st: ST.solid }; c.prism([[-46, -16], [-46, 16], [-4, 16], [-4, -16]], 0, [44, 44, 13, 13], o); c.prism([[-4, -16], [-4, 16], [40, 16], [40, -16]], 0, [13, 13, 32, 32], o); c.bar([-46, 44, 16.4], [-4, 13, 16.4], 0.8, MAG).bar([-4, 13, 16.4], [40, 32, 16.4], 0.8, CYAN);
  }
  { // Clock Tower, 44 m, red brick
    put(22.29359, 114.16954, -4, 24); const o = { col: 0xc4543c, lit: 0xffa66a, st: ST.solid }; c.box(0, 0, 8, 8, 0, 29, { col: 0xd9704f, lit: 0xff9a5a, st: ST.glow, power: 0.20 }); c.box(0, 0, 9, 9, 29, 30.4, { col: 0xf6ead2 }); c.box(0, 0, 6.6, 6.6, 30.4, 37, { col: 0xf0e2c8, lit: 0xffd9a0, st: ST.glow, power: 0.34 }); c.round(0, 0, 3.6, 3.6, 8, 37, 42, { col: 0xf6ead2, lit: 0xffd9a0, st: ST.glow, power: 0.5, taper: 0.4 }); c.bar([0, 42, 0], [0, 51, 0], 0.35, GOLD); sign('clock2', 0, 25, 4.3, 5.4, 5.4, 180);
  }
  { // Tsim Sha Tsui Star Ferry pier
    for (const lo of [114.16862, 114.16800]) { put(22.29372, lo, 28, 34, 0); c.box(0, 0, 18, 80, 0, 3, { col: 0x5c6068 }); c.box(0, 0, 15, 74, 3, 8, { col: 0x2f7a5c, lit: WARM, st: ST.bands, cell: 4, on: 0.95 }); c.box(0, 0, 17, 78, 8, 9.4, { lit: 0xfff0d0, st: ST.glow, power: 0.45 }); c.box(0, 0, 14, 70, 9.4, 13.4, { col: 0xe8e2d0, lit: WARM, st: ST.bands, on: 0.95 }); c.box(0, 0, 18, 78, 13.4, 15.4, { col: 0x2f7a5c, roof: 0xdfe8f4 }); }
    sign('tst', 0, 17.8, 36, 15, 5, 180);
  }

  for (let i = 0; i < 9; i++) { const k = 0.58 + i * 0.045; keep.push([...geo(22.2921 - 0.01195 * k, 114.1702 - 0.0108 * k), 44]); } // open ground from the shore to HSBC: you can see it from Tsim Sha Tsui
  { const h = geo(22.28015, 114.1594), a = route(-6); for (let i = 0; i < 9; i++) { const k = 0.6 + i * 0.043; keep.push([a.x + (h[0] - a.x) * k, a.z + (h[1] - a.z) * k, 40]); } } // and you can see it from the boat in the countdown
  fill(c, signs, air); shores(c, glow);
  for (const p of air) glow.add(...p, 0xff2a2a, 9, 2);
  return { mesh: c.build(uniforms), signs };
}

// Everyday towers between the famous ones.
function fill(c, signs, air) {
  const r = rng(1997), busy = new Map(), G = 60, k = (x, z) => `${Math.floor(x / G)},${Math.floor(z / G)}`;
  const free = (x, z, q) => !keep.some(([a, b, R]) => Math.hypot(a - x, b - z) < R + q * 0.62);
  const walls = [0x6f7688, 0x847a78, 0x7a8794, 0x927f70, 0x67758a, 0x8b8f98, 0x9a8a82], neon = [MAG, CYAN, GREEN, GOLD, 0x9a6bff, 0xff6a2a];
  const tower = (x, z, h, deg, home) => {
    const w = 20 + r() * 20, d = 20 + r() * 16; if (!free(x, z, w)) return; const y = ground(x, z); c.at(x, z, deg, y - 14);
    const o = { col: walls[Math.floor(r() * walls.length)], lit: home ? 0xffffff : r() < 0.5 ? WARM : COOL, st: home ? ST.homes : r() < 0.6 ? ST.windows : ST.bands, cell: 3.6 + r() * 1.2, on: home ? 0.42 + r() * 0.2 : 0.3 + r() * 0.35, roof: r() < 0.7 ? 0xb9c6e2 : 0x596478 };
    c.box(0, 0, w, d, 0, h + 14, o); if (home && r() < 0.6) c.box(0, 0, w * 0.55, d + 7, 0, h + 11, o);
    if (r() < 0.45) c.box((r() - 0.5) * 6, 0, w * 0.5, d * 0.5, h + 14, h + 20 + r() * 9, { ...o, on: 0.2 });
    const n = neon[Math.floor(r() * 6)]; if (!home && r() < 0.42) { c.box(0, 0, w + 0.6, d + 0.6, h + 10, h + 14, { lit: n, st: r() < 0.5 ? ST.party : ST.glow, power: 0.9 }); }
    if (!home && r() < 0.16) for (const s of [-1, 1]) c.bar([s * w / 2, 20, -d / 2 - 0.4], [s * w / 2, h + 12, -d / 2 - 0.4], 0.6, n, { st: ST.chase });
    if (h > 175) air.push(c.p(0, h + 24, 0));
  };
  // Island: rows go back from the shore and up the hill.
  for (let x = -3250; x < 3700; x += 47) for (let row = 0; row < 19; row++) {
    const px = x + (r() - 0.5) * 24, pz = coastZ(px) + 78 + row * 53 + (r() - 0.5) * 22, a = r(), b = r(); const depth = pz - coastZ(px), g = ground(px, pz);
    const core = Math.exp(-(((px + 250) / 900) ** 2)); // Central is mostly known towers, parks and roads
    const p = row < 2 ? 0.34 - core * 0.22 : row < 11 ? 0.66 - core * 0.12 : 0.42; if (a > p || g > 215) continue;
    const home = row > 8 || px < -1500 || px > 1700; let h = home ? 70 + b * 85 : 55 + b * 105 + core * 25; if (row < 2) h *= 0.72; if (row > 11) h += 25; if (px < -2300 || px > 3000) h *= 0.8;
    tower(px, pz, h, 14 + (r() - 0.5) * 8, home);
  }
  for (let x = 420; x < 2300; x += 52) for (let z = -2500; z < -300; z += 54) { // Tsim Sha Tsui
    const px = x + (r() - 0.5) * 24, pz = z + (r() - 0.5) * 24; if (r() > 0.55 || !inside(KOWLOON, px, pz + 45) || !inside(KOWLOON, px - 40, pz)) continue; tower(px, pz, 36 + r() * 70 + (r() < 0.1 ? 60 : 0), 0, r() < 0.5);
  }
  for (let x = -1050; x < 150; x += 62) for (let z = -2600; z < -1350; z += 62) { if (r() > 0.42 || !inside(WEST_KOWLOON, x, z + 60)) continue; tower(x, z, 90 + r() * 120, 6, true); }
}

function shores(c, glow) {
  const land = (pts, o) => { c.at(0, 0, 0, 0); for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; c.quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 3, b[1]], [a[0], 3, a[1]]], [[0, 0], [1, 0], [1, 3], [0, 3]], o); } };
  // Island ground: strips from the shore to the hill. Block steps make the hill.
  const S = 82, H = 14;
  c.at(0, 0, 0, 0); const wall = { col: 0x4a5160 }, park = { col: 0x33405a };
  for (let i = 0; i < COAST.length - 1; i++) { const a = COAST[i], b = COAST[i + 1]; c.quad([[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 3, b[1]], [a[0], 3, a[1]]], [[0, 0], [1, 0], [1, 3], [0, 3]], wall); c.quad([[a[0], 3, a[1]], [b[0], 3, b[1]], [b[0], 3, b[1] + 420], [a[0], 3, a[1] + 420]], [[0, 0], [1, 0], [1, 1], [0, 1]], { ...park, up: true }); }
  const q = (x, z) => { const h = ground(x, z); return h <= 4 ? 0 : Math.round(h / H) * H; }, r = rng(552);
  for (let x = -3900; x < 4600; x += S) for (let z = 380; z < 4200; z += S) {
    const h = q(x, z); if (!h) continue; const g = 0.5 + r() * 0.5, col = z - coastZ(x) > 700 ? [0x1c3a34, 0x21443a, 0x26463a][Math.floor(g * 2.99)] : 0x2a3946, a = S / 2;
    c.quad([[x - a, h, z - a], [x + a, h, z - a], [x + a, h, z + a], [x - a, h, z + a]], [[0, 0], [1, 0], [1, 1], [0, 1]], { col: r() < 0.3 ? 0x8fa2c4 : col, up: true });
    for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0]]) { const n = q(x + dx * S, z + dz * S); if (n >= h) continue; const ex = -dz * a, ez = dx * a, X = x + dx * a, Z = z + dz * a; c.quad([[X - ex, n, Z - ez], [X + ex, n, Z + ez], [X + ex, h, Z + ez], [X - ex, h, Z - ez]], [[0, 0], [1, 0], [1, 1], [0, 1]], { col, ref: [x, h, z] }); }
    if (h > 60 && h < 480 && r() < 0.2) glow.add(x + (r() - 0.5) * S, h + 4, z - a - 2, r() < 0.8 ? 0xffc27a : 0xdfeaff, 7 + r() * 5, 0);
  }
  for (const poly of [KOWLOON, WEST_KOWLOON]) { land(poly, wall); const o = { col: 0x343d52, up: true }; for (let x = -1200; x < 2400; x += 60) for (let z = -2760; z < -200; z += 60) if (inside(poly, x + 30, z + 30)) c.quad([[x, 3, z], [x + 60, 3, z], [x + 60, 3, z + 60], [x, 3, z + 60]], [[0, 0], [1, 0], [1, 1], [0, 1]], o); }
  // Lamps along both shores
  const lamps = (pts, step, cols, size) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 0; d < L; d += step) { const k = d / L; glow.add(lerp(a[0], b[0], k), 7.5, lerp(a[1], b[1], k) + 1, cols[Math.floor(d / step) % cols.length], size, 1); } } };
  lamps(COAST, 17, [0xffb860, 0xffb860, 0xffd9a0, 0xffb860, 0xff6a5a, 0xffb860, 0x6affb0], 5.5); lamps(KOWLOON.slice(0, 5), 14, [0xffc070, 0xff5a7a, 0xffc070, 0x6ad8ff], 5); lamps(WEST_KOWLOON.slice(0, 4), 18, [0xffc070, 0xffe0b0], 5);
}
