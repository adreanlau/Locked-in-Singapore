// Whisker Whoosh, the kitty roller coaster: the shape of the ride and how fast the train goes on every metre of it.
// Only numbers here, no pictures. The speed comes from real ride physics (a launch, then gravity, drag and brakes), and the
// launch is tuned so one ride takes RIDE seconds on every map. Trains run by the clock, so everyone sees the same ride.
import { CatmullRomCurve3, Vector3 } from 'three';

export const COASTER = 'Whisker Whoosh', RIDE = 45, STAY = 15, CYCLE = RIDE + STAY, GAP = CYCLE / 2; // two trains, one leaves every GAP seconds
export const CARS = 6, SEATS = CARS * 2, PITCH = 2.5; // one row of two kitties per car, PITCH metres from car to car
const PI = Math.PI, G = 9.8, STEP = .5, Y0 = .42;
// The way round: [along the edge of the map, metres away from it, height]. The station is at (-34, 8), the launch runs along
// the edge so everybody can watch it, and the track comes home behind the station.
const HOME = [[-50, 8, 0], [-34, 8, 0], [-20, 8, 0], [0, 8, 0], [18, 8, 0]];
export const RIDES = {
  // a tall hill, a swoop, an airtime hill and a long bend through the trees
  gardens: { pts: [[34, 9, 3], [50, 15, 14], [61, 28, 24], [60, 45, 22], [46, 56, 9], [26, 56, 2.4], [6, 54, 9], [-8, 54, 12.5], [-24, 56, 9], [-46, 60, 3.4], [-62, 72, 6], [-62, 90, 10], [-46, 101, 10], [-26, 98, 5], [-8, 94, 3], [10, 95, 8], [26, 98, 8], [44, 96, 4], [54, 84, 5], [46, 72, 6.5], [28, 71, 4], [10, 66, 3.4], [-6, 50, 3.2], [-20, 37, 4], [-38, 29, 3.2], [-54, 27, 2], [-66, 22, 1], [-67, 13, .3]] },
  // over the river side: a big drop, a full circle, then hops
  punggol: { pts: [[34, 8, 3], [50, 10, 14], [64, 21, 24], [66, 39, 21], [56, 54, 9], [40, 63, 2.8], [22, 68, 2.6], [7, 76, 5], [0, 89, 8.5], [10, 102, 11], [27, 102, 12.5], [35, 88, 12.8], [25, 74, 12.6], [8, 65, 11.5], [-8, 61, 7], [-24, 63, 3], [-40, 72, 6.5], [-53, 82, 8], [-66, 74, 6], [-65, 59, 4], [-50, 50, 2.6], [-32, 47, 5], [-14, 46.5, 5.2], [4, 46, 3.4], [16, 40, 3.2], [16, 30, 3.6], [4, 25, 3.6], [-18, 25.5, 2.6], [-42, 27, 2], [-58, 25, 1.4], [-67, 17, .5], [-62, 9, 0]] },
  // town: two tall camel humps and a steep turn
  amk: { pts: [[34, 9, 3.4], [48, 13, 14], [60, 25, 23.5], [63, 42, 22], [54, 58, 10], [40, 65, 2.4], [24, 66, 4.5], [6, 66, 10], [-12, 66, 6.5], [-26, 66, 3], [-40, 68, 7], [-55, 76, 10.5], [-61, 90, 9], [-48, 102, 5], [-30, 102, 3], [-12, 98, 7.5], [2, 97, 8.5], [18, 98, 4], [36, 98, 3.4], [51, 89, 7], [50, 75, 10], [37, 62, 10], [23, 48, 5], [8, 40, 3.2], [-10, 36, 5.5], [-26, 32, 3.4], [-44, 28, 2], [-60, 25, 1.2], [-68, 17, .4], [-62, 9, 0]] },
  // out over the sea: long swoops close to the waves
  ecp: { pts: [[34, 9, 3], [50, 14, 14], [62, 27, 24], [62, 45, 21], [52, 60, 8], [38, 74, 3], [22, 86, 6.5], [4, 94, 10.5], [-16, 96, 7], [-34, 92, 3], [-50, 82, 6], [-62, 68, 8.5], [-52, 54, 7], [-34, 54, 3.2], [-16, 60, 6.5], [0, 68, 8.5], [18, 68, 5], [34, 58, 3.2], [39, 44, 5], [28, 32, 6], [10, 30, 3.4], [-8, 32, 4.8], [-24, 32, 4.6], [-42, 28, 2.4], [-58, 26, 1.3], [-68, 18, .4], [-62, 9, 0]] },
  // the airport: take-off, a wide turn high up, then low and fast
  changi: { pts: [[34, 9, 3], [50, 12, 13], [63, 23, 23], [67, 41, 24], [59, 57, 19], [43, 67, 9.5], [24, 71, 2.8], [6, 71, 5], [-10, 71, 8], [-26, 72, 5.5], [-42, 77, 3], [-57, 86, 5], [-60, 98, 7.6], [-48, 108, 9], [-32, 107, 7.5], [-18, 99, 5], [0, 93, 3], [18, 94, 7], [35, 97, 7], [50, 91, 3.4], [53, 78, 2.6], [42, 56, 2.8], [30, 43, 6], [14, 36, 7.6], [-4, 34, 5], [-20, 32, 3.4], [-40, 28, 2.2], [-58, 26, 1.3], [-68, 18, .4], [-62, 9, 0]] },
  // over the bay: a tall first hill, then rolling round like a ribbon
  poppiloo: { pts: [[34, 9, 3], [50, 14, 14], [62, 27, 25], [63, 46, 23], [54, 62, 10], [40, 75, 3], [24, 84, 7], [6, 86, 11.5], [-12, 84, 8], [-28, 84, 3.4], [-44, 78, 7], [-56, 66, 9], [-50, 53, 7], [-34, 52, 3.2], [-17, 58, 7], [0, 64, 9.5], [18, 65, 5.4], [34, 57, 3.2], [39, 44, 5], [28, 33, 6.4], [10, 31, 3.4], [-8, 33, 5], [-24, 32, 4.6], [-42, 28, 2.4], [-58, 26, 1.3], [-68, 18, .4], [-62, 9, 0]] }
};
const sm = (a, n, w, keep) => { for (let k = 0; k < w; k++) { const o = a.slice(); for (let i = 0; i < n; i++) { if (keep && keep[i]) continue; a[i] = (o[(i + n - 2) % n] + o[(i + n - 1) % n] * 2 + o[i] * 2 + o[(i + 1) % n] * 2 + o[(i + 2) % n]) / 8; } } };
// place: { at: [x, z] on the edge of the map, m: [ux, uz] along it (the way the train leaves), o: [ox, oz] away from the map }
export function coastPath(id, place) {
  const D = RIDES[id], { at, m, o } = place, W = (u, v) => [at[0] + m[0] * u + o[0] * v, at[1] + m[1] * u + o[1] * v];
  const cur = new CatmullRomCurve3([...HOME, ...D.pts].map(([u, v, h]) => { const [x, z] = W(u, v); return new Vector3(x, h, z); }), true, 'centripetal'); cur.arcLengthDivisions = 4000;
  let n = Math.round(cur.getLength() / STEP); const X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), v = new Vector3();
  for (let i = 0; i < n; i++) { cur.getPointAt(i / n, v); X[i] = v.x; Y[i] = v.y; Z[i] = v.z; }
  // round every bend and hill off; the station and the launch stay dead straight
  const uOf = i => (X[i] - at[0]) * m[0] + (Z[i] - at[1]) * m[1], vOf = i => (X[i] - at[0]) * o[0] + (Z[i] - at[1]) * o[1], keep = new Uint8Array(n); for (let i = 0; i < n; i++) keep[i] = +(uOf(i) > -48 && uOf(i) < 16 && vOf(i) < 9.5);
  sm(X, n, 60, keep); sm(Z, n, 60, keep); sm(Y, n, 60, keep); for (let i = 0; i < n; i++) Y[i] = keep[i] ? Y0 : Y0 + Math.max(0, Y[i]); sm(Y, n, 10, null); for (let i = 0; i < n; i++) if (keep[i] && uOf(i) < 10) Y[i] = Y0;
  const S = new Float64Array(n + 1); for (let i = 0; i < n; i++) { const j = (i + 1) % n; S[i + 1] = S[i] + Math.hypot(X[j] - X[i], Y[j] - Y[i], Z[j] - Z[i]); }
  const len = S[n], N = Math.round(len / STEP), st = len / N, A = () => new Float64Array(N), px = A(), py = A(), pz = A();
  { let k = 0; for (let i = 0; i < N; i++) { const s = i * st; while (S[k + 1] < s) k++; const f = (s - S[k]) / (S[k + 1] - S[k]), j = (k + 1) % n; px[i] = X[k] + (X[j] - X[k]) * f; py[i] = Y[k] + (Y[j] - Y[k]) * f; pz[i] = Z[k] + (Z[j] - Z[k]) * f; } } n = N;
  const ix = i => ((i % n) + n) % n, tx = A(), ty = A(), tz = A(), kh = A(), kv = A();
  for (let i = 0; i < n; i++) { const a = ix(i - 1), b = ix(i + 1), x = px[b] - px[a], y = py[b] - py[a], z = pz[b] - pz[a], l = Math.hypot(x, y, z); tx[i] = x / l; ty[i] = y / l; tz[i] = z / l; }
  const ang = (a, b) => { const d = a - b; return d - 2 * PI * Math.round(d / (2 * PI)); };
  for (let i = 0; i < n; i++) { const a = ix(i - 4), b = ix(i + 4); kh[i] = ang(Math.atan2(tx[b], tz[b]), Math.atan2(tx[a], tz[a])) / (8 * st); kv[i] = (Math.asin(ty[b]) - Math.asin(ty[a])) / (8 * st); }
  // where along the track: the middle of the station, the launch, the brakes
  const near = (u0, v0) => { const [x, z] = W(u0, v0); let bi = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = (px[i] - x) ** 2 + (pz[i] - z) ** 2 + (py[i] - Y0) ** 2; if (d < bd) { bd = d; bi = i; } } return bi * st; };
  const s0 = near(-34, 8), l0 = near(-20, 8) - s0, l1 = near(18, 8) - s0, brake = len - 47;
  // one run with this launch speed: how fast on every step (s counted from the middle of the station)
  const run = V => { const vv = A(); let v2 = .3, T = 0; const acc = (V * V - 9) / (2 * (l1 - l0)); for (let i = 0; i < n; i++) { const s = i * st, a = ix(Math.round((s0 + s) / st)), left = len - s; let c = -G * ty[a] - .0016 * v2 - .12;
      if (s < l0) c = v2 < 9 ? 1.5 : 0; else if (s < l1) c = acc; else if (s > brake) { const lim = left > 24 ? 9 : 6.5; if (v2 > lim * lim) c = Math.min(c, -Math.min(6, (v2 - lim * lim) / 6 + .4)); else c = 0; }
      if (left < 14) c = -v2 / (2 * left); v2 = Math.max(s > l1 && left > 14 ? 25 : .16, v2 + 2 * c * st); vv[i] = Math.sqrt(v2); T += st / vv[i]; } return [T, vv]; };
  let lo = 18, hi = 40; for (let k = 0; k < 40; k++) { const V = (lo + hi) / 2; run(V)[0] > RIDE ? lo = V : hi = V; } const V = (lo + hi) / 2, [T, vv] = run(V);
  // time table: distance at every 1/20 s, stretched the last little bit so it is exactly RIDE seconds
  const K = RIDE * 20, tab = new Float64Array(K + 2); { let i = 0, t = 0; for (let k = 0; k <= K; k++) { const w = k / K * T; while (i < n - 1 && t + st / vv[i] < w) { t += st / vv[i]; i++; } tab[k] = Math.min(len, (i + Math.min(1, (w - t) * vv[i] / st)) * st); } tab[K] = tab[K + 1] = len; }
  // leaning into the bends: enough that kitties are pressed down into the seat, a little more than needed on the big ones
  const bank = A(); for (let i = 0; i < n; i++) { const w = vv[ix(i - Math.round(s0 / st))]; bank[i] = Math.max(-1.25, Math.min(1.25, Math.atan2(w * w * kh[i], G * 1.0 + Math.max(-4, w * w * kv[i])) * 1.02)); if (py[i] < Y0 + .06) bank[i] = 0; } sm(bank, n, 220, null); for (let i = 0; i < n; i++) if (uOf2(i)) bank[i] = 0; sm(bank, n, 12, null);
  function uOf2(i) { const u = (px[i] - at[0]) * m[0] + (pz[i] - at[1]) * m[1], q = (px[i] - at[0]) * o[0] + (pz[i] - at[1]) * o[1]; return u > -52 && u < 12 && q < 9.5; }
  const lift = place.lift || 0; for (let i = 0; i < n; i++) py[i] += lift;
  const P = {
    lift, base: Y0 + lift,
    id, n, len, st, X: px, Y: py, Z: pz, TX: tx, TY: ty, TZ: tz, KH: kh, KV: kv, bank, V, T, vv, s0, l0, l1, brake, W, place, ix,
    uv: (x, z) => [(x - at[0]) * m[0] + (z - at[1]) * m[1], (x - at[0]) * o[0] + (z - at[1]) * o[1]],
    // a spot on the rails, s metres after the middle of the station: where, which way it points, which way is up, and the side
    at(s, q = {}) { const f = (((s + s0) % len) + len) % len / st, i = Math.floor(f), t = f - i, a = ix(i), b = ix(i + 1), L = (A) => A[a] + (A[b] - A[a]) * t; q.x = L(px); q.y = L(py); q.z = L(pz); let x = L(tx), y = L(ty), z = L(tz), l = Math.hypot(x, y, z); q.tx = x /= l; q.ty = y /= l; q.tz = z /= l; const r = L(bank); q.bank = r;
      // side: to the left of the train, level; then lean both by the bank
      l = Math.hypot(x, z) || 1; const lx = z / l, lz = -x / l, ux = y * lz, uy = z * lx - x * lz, uz = -y * lx, c = Math.cos(r), n2 = Math.sin(r); q.sx = lx * c - ux * n2; q.sy = -uy * n2; q.sz = lz * c - uz * n2; q.ux = ux * c + lx * n2; q.uy = uy * c; q.uz = uz * c + lz * n2; return q; },
    // how far along after t seconds of riding, and how fast
    sAt(t) { const f = Math.max(0, Math.min(RIDE, t)) * 20, i = Math.min(K - 1, Math.floor(f)), r = f - i; const a = tab[Math.max(0, i - 1)], b = tab[i], c = tab[i + 1], d = tab[Math.min(K, i + 2)]; return b + .5 * r * (c - a + r * (2 * a - 5 * b + 4 * c - d + r * (3 * (b - c) + d - a))); },
    vAt: t => { const a = P.sAt(t - .05), b = P.sAt(t + .05); return Math.max(0, (b - a) / (Math.min(RIDE, t + .05) - Math.max(0, t - .05))); }
  };
  return P;
}
// Two trains share the track. A ride has a number that goes up by one every GAP seconds; even rides are train 0, odd rides
// train 1. now: seconds on the clock. Gives the ride each train is on, and t: seconds since it left (below 0: doors open).
export function trainAt(j, now, q = {}) { const c = (now - j * GAP) / CYCLE, k = Math.floor(c), t = (c - k) * CYCLE; q.j = j; q.n = k * 2 + j; q.t = t; if (t >= RIDE) { q.n += 2; q.t = t - CYCLE; } return q; }
// where each map has room for it. at: a spot on the edge of the map, m: the way the launch goes, o: away from the map
export const SITE = {
  gardens: { at: [90, 14], m: [0, -1], o: [1, 0] },
  punggol: { at: [80, -10], m: [0, -1], o: [1, 0] },
  amk: { at: [11, -75], m: [-1, 0], o: [0, -1], lawn: ['#94da8e', [0, 58, 156, 116]] },
  ecp: { at: [24, 58], m: [1, 0], o: [0, 1], lift: .42, pier: [0, 3.2, 47.5] },
  changi: { at: [-85, -14], m: [0, -1], o: [-1, 0], lawn: ['#8fd69a', [48.5, 165, 5, 296]] }, poppiloo: { at: [44, 58], m: [1, 0], o: [0, 1], lift: .42, pier: [10, 3.2, 47.5] } // (closes a gap in the airfield's grass)
};
export const DECK_U = [-50, -17], DECK_V = 6.4; // the platform kitties can stand on
const PATHS = {}; export const ridePath = id => PATHS[id] || (PATHS[id] = coastPath(id, SITE[id]));
// the clock everybody shares: the phone's own, put right once if it is set wrong
let off = Date.now() - performance.now(), corr = 0;
export function rideNow() { const p = performance.now(), d = Date.now() + corr; if (Math.abs(d - p - off) > 400) off = d - p; return (p + off) / 1000; }
export async function setClock() { try { const a = Date.now(), r = await fetch('version.json?t=' + a, { method: 'HEAD', cache: 'no-store' }), b = Date.now(), h = Date.parse(r.headers.get('date')); if (h && b - a < 4000) { const d = h + 500 - (a + b) / 2; if (Math.abs(d) > 2500) { corr = d; off = Date.now() + corr - performance.now(); } } } catch (e) { } }
