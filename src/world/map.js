import { clamp, smooth } from '../util.js';

// Real map points (latitude, longitude) become metres. x = east, z = south.
export const LAT0 = 22.2903, LON0 = 114.1649;
export const geo = (lat, lon) => [(lon - LON0) * 102990, -(lat - LAT0) * 110740];

export const SHIP_A = geo(22.29300, 114.16755); // off Tsim Sha Tsui Star Ferry pier
export const SHIP_B = geo(22.28775, 114.16195); // off Central Pier 7

const line = (pts) => pts.map(([a, b]) => geo(a, b));
// Shore of Hong Kong Island, west to east.
export const COAST = line([[22.2900, 114.1330], [22.2893, 114.1420], [22.2888, 114.1500], [22.2880, 114.1540], [22.2876, 114.1572], [22.2865, 114.1609], [22.2852, 114.1635], [22.2832, 114.1662], [22.2822, 114.1690], [22.2826, 114.1712],
  [22.2838, 114.1720], [22.2840, 114.1748], [22.2826, 114.1768], [22.2822, 114.1815], [22.2835, 114.1860], [22.2872, 114.1905], [22.2905, 114.1950], [22.2925, 114.2010], [22.2915, 114.2090]]);
export function coastZ(x) {
  if (x <= COAST[0][0]) return COAST[0][1]; const n = COAST.length;
  for (let i = 1; i < n; i++) if (x <= COAST[i][0]) { const a = COAST[i - 1], b = COAST[i]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); }
  return COAST[n - 1][1];
}
export const KOWLOON = line([[22.2934, 114.1688], [22.2928, 114.1712], [22.2931, 114.1745], [22.2943, 114.1772], [22.2972, 114.1800], [22.3010, 114.1850], [22.3150, 114.1900], [22.3150, 114.1700], [22.3040, 114.1690], [22.3000, 114.1682], [22.2985, 114.1684], [22.2968, 114.1685]]);
export const WEST_KOWLOON = line([[22.3003, 114.1545], [22.2998, 114.1590], [22.3008, 114.1640], [22.3030, 114.1660], [22.3150, 114.1660], [22.3150, 114.1540]]);
export function inside(poly, x, z) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) r = !r; }
  return r;
}

// Ridge of the island from terrain data: height in metres for each step of longitude, with the latitude of the crest.
const CREST = [154, 303, 420, 455, 423, 496, 545, 500, 434, 472, 474, 460, 437, 355, 300, 308, 264, 350, 425, 374, 300, 380, 400, 342, 278, 230, 290, 396, 386, 319, 380, 414];
const CREST_LAT = [[114.1300, 22.2745], [114.1363, 22.2722], [114.1455, 22.2760], [114.1500, 22.2713], [114.1560, 22.2686], [114.1597, 22.2686], [114.1680, 22.2665], [114.1751, 22.2624], [114.1857, 22.2600], [114.1983, 22.2664], [114.2090, 22.2690]];
const latAt = (lon) => { for (let i = 1; i < CREST_LAT.length; i++) if (lon <= CREST_LAT[i][0]) { const a = CREST_LAT[i - 1], b = CREST_LAT[i]; return a[1] + ((b[1] - a[1]) * (lon - a[0])) / (b[0] - a[0]); } return CREST_LAT.at(-1)[1]; };
const RIDGE = CREST.map((h, i) => { const lon = 114.13 + i * 0.0025; return [...geo(latAt(lon), lon), h]; });
export function ground(x, z) {
  const d = z - coastZ(x); if (d < 260) return 3;
  let h = 0;
  for (let i = 0; i < RIDGE.length - 1; i++) {
    const [ax, az, ah] = RIDGE[i], [bx, bz, bh] = RIDGE[i + 1], vx = bx - ax, vz = bz - az, k = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz));
    const dx = x - ax - vx * k, dz = z - az - vz * k, q = dx * dx + dz * dz; h = Math.max(h, (ah + (bh - ah) * k) * Math.exp(-q / (2 * 430 * 430)));
  }
  return 3 + h * smooth(260, 950, d);
}
