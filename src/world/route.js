import { crossing } from '../timeline.js';
import { geo } from './map.js';

// The way of the boat: a straight line over the harbour, then a slow left turn into the berth beside Central Pier 7.
export const PIER7 = { at: geo(22.28707, 114.16120), deg: 22 };
export const BERTH = { x: 19.6, z: -8 }; // in pier metres: x = east of the middle line, z = to the land
const A = geo(22.29300, 114.16755), a7 = (PIER7.deg * Math.PI) / 180, R = 100;
export const pierPoint = (x, z) => [PIER7.at[0] + x * Math.cos(a7) - z * Math.sin(a7), PIER7.at[1] + x * Math.sin(a7) + z * Math.cos(a7)];
const B = pierPoint(BERTH.x, BERTH.z), H1 = a7 + Math.PI / 2; // the last heading: along the pier, to the land

let h0 = Math.atan2(B[1] - A[1], B[0] - A[0]), C = B;
for (let i = 0; i < 30; i++) { const s = Math.sign(H1 - h0); C = [B[0] - (R / s) * (Math.sin(H1) - Math.sin(h0)), B[1] + (R / s) * (Math.cos(H1) - Math.cos(h0))]; h0 = Math.atan2(C[1] - A[1], C[0] - A[0]); }
const L0 = Math.hypot(C[0] - A[0], C[1] - A[1]), side = Math.sign(H1 - h0), L1 = Math.abs(H1 - h0) * R;
export const HEAD = [Math.cos(h0), Math.sin(h0)]; // heading on the straight part
export const YAW = -h0;

export function route(t) {
  const s = crossing(t) * (L0 + L1); if (s <= L0) return { x: A[0] + HEAD[0] * s, z: A[1] + HEAD[1] * s, yaw: YAW, dir: HEAD };
  const h = h0 + (side * (s - L0)) / R; return { x: C[0] + (R / side) * (Math.sin(h) - Math.sin(h0)), z: C[1] - (R / side) * (Math.cos(h) - Math.cos(h0)), yaw: -h, dir: [Math.cos(h), Math.sin(h)] };
}
