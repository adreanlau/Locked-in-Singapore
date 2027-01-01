// The line a race follows: a smooth 3D curve cut into equal steps, with "where along it am I?" lookups.
// Used by the kart tracks (closed loops) and the ski slopes (open, top to bottom). No pictures here, just the numbers.
import { CatmullRomCurve3, Vector3 } from 'three';
import { angN } from './ang.js';

const PI = Math.PI, wrap = a => angN(a);
// pts: [[x, z, height], ...]. ramps: [{ s, len, h, w, d }] little jumps on the road (d: how far right of the middle).
export function makePath(pts, { closed = true, step = 1.3, half = 6, ramps = [], hills = [], lift = null } = {}) {
  const cur = new CatmullRomCurve3(pts.map(p => new Vector3(p[0], p[2] || 0, p[1])), closed, 'centripetal'); cur.arcLengthDivisions = 3000;
  const len = cur.getLength(), N = Math.round(len / step), n = closed ? N : N + 1, st = len / N;
  const X = new Float32Array(n), Y = new Float32Array(n), Zz = new Float32Array(n), TX = new Float32Array(n), TZ = new Float32Array(n), K = new Float32Array(n);
  const v = new Vector3(); for (let i = 0; i < n; i++) { cur.getPointAt(Math.min(1, i / N), v); X[i] = v.x; Y[i] = v.y; Zz[i] = v.z; }
  const ix = i => closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
  // extra hills and dips on top: [where (0..1 of the way round), how long in metres, how high (minus = a dip)]
  for (const [f, L, h] of hills) { const c = f * len; for (let i = 0; i < n; i++) { let q = i * st - c; if (closed) { if (q > len / 2) q -= len; if (q < -len / 2) q += len; } if (Math.abs(q) < L / 2) Y[i] += h * (.5 + .5 * Math.cos(q / L * PI * 2)); } }
  // hills: rounded off a little so nothing jerks
  for (let k = 0; k < 6; k++) { const o = Y.slice(); for (let i = 0; i < n; i++) Y[i] = (o[ix(i - 2)] + o[ix(i - 1)] * 2 + o[i] * 2 + o[ix(i + 1)] * 2 + o[ix(i + 2)]) / 8; }
  if (lift) for (let i = 0; i < n; i++) Y[i] = lift(Y[i]);
  for (let i = 0; i < n; i++) { const a = ix(i - 1), b = ix(i + 1), dx = X[b] - X[a], dz = Zz[b] - Zz[a], l = Math.hypot(dx, dz) || 1; TX[i] = dx / l; TZ[i] = dz / l; }
  for (let i = 0; i < n; i++) { const a = ix(i - 3), b = ix(i + 3); K[i] = wrap(Math.atan2(TX[b], TZ[b]) - Math.atan2(TX[a], TZ[a])) / (6 * st); } // + bends to the left
  const P = {
    n, len, step: st, closed, half, ramps, X, Y, Z: Zz, TX, TZ, K, ix,
    norm: s => closed ? ((s % len) + len) % len : Math.max(0, Math.min(len - .01, s)),
    // the middle of the road at distance s (metres along it)
    at(s, o = {}) { const f = P.norm(s) / st, i = Math.floor(f), t = f - i, a = ix(i), b = ix(i + 1); o.x = X[a] + (X[b] - X[a]) * t; o.y = Y[a] + (Y[b] - Y[a]) * t; o.z = Zz[a] + (Zz[b] - Zz[a]) * t; let tx = TX[a] + (TX[b] - TX[a]) * t, tz = TZ[a] + (TZ[b] - TZ[a]) * t; const l = Math.hypot(tx, tz) || 1; o.tx = tx / l; o.tz = tz / l; o.k = K[a] + (K[b] - K[a]) * t; o.ang = Math.atan2(o.tx, o.tz); return o; },
    // a spot d metres to the right of the middle, at distance s
    side(s, d, o = {}) { P.at(s, o); o.x -= o.tz * d; o.z += o.tx * d; o.y = P.h(s, d); return o; },
    // height of the road surface, jumps included
    h(s, d = 0) { s = P.norm(s); const f = s / st, i = Math.floor(f), t = f - i, a = ix(i), b = ix(i + 1); return Y[a] + (Y[b] - Y[a]) * t + P.rampH(s, d); },
    rampH(s, d) { for (const r of ramps) if (s >= r.s && s < r.s + r.len && Math.abs(d - (r.d || 0)) < r.w / 2) return r.h * Math.pow((s - r.s) / r.len, 1.25); return 0; },
    // the other way round: which s and d is (x, z)? near: the last s, so it only looks close by (quick, and never jumps to another part of the track)
    find(x, z, near) {
      let bi = 0, bd = 1e9; const chk = i => { const d = (X[i] - x) ** 2 + (Zz[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } };
      if (near == null) for (let i = 0; i < n; i++) chk(i); else { const c = Math.round(P.norm(near) / st); for (let k = -14; k <= 14; k++) chk(ix(c + k)); }
      const dx = x - X[bi], dz = z - Zz[bi], along = Math.max(-st, Math.min(st, dx * TX[bi] + dz * TZ[bi]));
      return { s: P.norm(bi * st + along), d: -dx * TZ[bi] + dz * TX[bi], dist: Math.sqrt(bd), i: bi };
    }
  };
  return P;
}

/* ---------- the kart tracks ---------- (start line at the first point; metres; height last) */
export const KART = {
  gardens: { name: 'Supertree Loop', pts: [[0, 0, 0], [48, 0, 0], [92, -8, 1], [122, -40, 5], [120, -86, 9], [86, -112, 11], [44, -98, 8], [22, -62, 5], [-12, -48, 4], [-44, -66, 6], [-62, -104, 9], [-104, -112, 7], [-134, -78, 3], [-128, -32, 1], [-92, -4, 0], [-48, 0, 0]], hills: [[.10, 90, 6], [.27, 84, 7], [.47, 100, -6], [.56, 46, 3], [.605, 46, 3], [.74, 96, 7], [.86, 84, 5]], ramps: [[.17, 0], [.63, 0]], tunnel: [.36, .43] },
  punggol: { name: 'Waterway Dash', pts: [[0, 0, 0], [52, 2, 0], [100, 14, 1], [136, 46, 3], [130, 92, 6], [92, 112, 8], [52, 94, 5], [16, 72, 2], [-24, 82, 1], [-58, 112, 3], [-104, 116, 6], [-136, 84, 8], [-128, 40, 5], [-96, 10, 1], [-50, 0, 0]], hills: [[.09, 90, 6], [.18, 70, 3], [.33, 96, 7], [.58, 48, 3.2], [.63, 48, 3.2], [.79, 100, 7], [.90, 70, 4]], ramps: [[.24, 0], [.70, 0]], tunnel: [.44, .50] },
  amk: { name: 'Kopitiam Circuit', pts: [[0, 0, 0], [50, 0, 0], [94, -4, 0], [118, -36, 3], [96, -70, 6], [62, -84, 7], [58, -120, 5], [18, -146, 2], [-24, -138, 1], [-44, -102, 3], [-84, -88, 6], [-122, -106, 8], [-152, -76, 6], [-142, -32, 2], [-104, -4, 0], [-52, 0, 0]], hills: [[.05, 60, 3], [.20, 96, 7], [.32, 90, -5], [.43, 90, 7], [.60, 48, 3.2], [.645, 48, 3.2], [.74, 92, 6], [.92, 76, 5]], ramps: [[.10, 0], [.52, 0]], tunnel: [.80, .86] },
  ecp: { name: 'Seaside Sprint', pts: [[0, 0, 0], [56, -2, 0], [112, -10, 1], [152, -38, 4], [146, -80, 8], [106, -92, 7], [70, -66, 3], [28, -54, 1], [-6, -80, 3], [-34, -112, 7], [-78, -108, 9], [-98, -70, 6], [-134, -52, 2], [-146, -18, 0], [-112, 0, 0], [-56, 0, 0]], hills: [[.08, 90, 6], [.17, 50, 3], [.215, 50, 3], [.42, 100, 7], [.50, 80, -3], [.75, 96, 7], [.87, 84, 5]], ramps: [[.30, 0], [.66, 0]], tunnel: [.53, .58] },
  changi: { name: 'Runway Rush', pts: [[-100, 0, 0], [-60, 0, 0], [0, 0, 0], [64, 0, 0], [128, 0, 0], [168, -26, 2], [170, -70, 5], [130, -92, 8], [84, -74, 8], [38, -66, 5], [2, -92, 3], [-4, -134, 4], [-46, -154, 7], [-86, -130, 9], [-92, -86, 6], [-130, -60, 3], [-148, -24, 0], [-130, -3, 0]], hills: [[.12, 80, 5], [.184, 84, 6], [.329, 96, 7], [.419, 84, -4], [.689, 96, 7], [.789, 48, 3.2], [.829, 48, 3.2], [.93, 70, 5]], ramps: [[.249, 0], [.63, 0]], tunnel: [.479, .539] },
  poppiloo: { name: 'Rainbow Roll', pts: [[0, 0, 0], [52, 0, 0], [100, -6, 1], [138, -30, 4], [140, -74, 8], [104, -100, 10], [66, -84, 7], [44, -50, 4], [10, -44, 3], [-10, -76, 6], [-30, -112, 9], [-76, -114, 8], [-92, -80, 5], [-126, -64, 3], [-140, -28, 1], [-106, -2, 0], [-52, 0, 0]], hills: [[.08, 90, 6], [.21, 90, 7], [.37, 60, 3.4], [.42, 60, 3.4], [.55, 96, 7], [.70, 80, -4], [.86, 84, 6]], ramps: [[.29, 0], [.64, 0]], tunnel: [.47, .53] }
};
/* ---------- the ski runs ---------- (start gate at the top, finish at the bottom) */
export const SKI = {
  gardens: { name: 'Frosty Supertrees', pts: [[0, 0, 96], [2, -40, 91], [16, -95, 80], [-14, -150, 70], [-34, -205, 59], [4, -262, 49], [34, -318, 38], [6, -376, 29], [-26, -430, 20], [-4, -486, 11], [4, -540, 4], [4, -600, 1], [4, -650, 0]] },
  punggol: { name: 'Waterway White Run', pts: [[0, 0, 100], [-2, -40, 95], [-24, -92, 84], [-40, -148, 73], [-6, -200, 62], [28, -254, 53], [30, -312, 42], [-8, -366, 32], [-30, -424, 22], [-6, -482, 12], [4, -540, 4], [4, -600, 1], [4, -650, 0]] },
  amk: { name: 'Snowy Town Slope', pts: [[0, 0, 92], [0, -44, 87], [26, -98, 76], [36, -152, 67], [2, -204, 57], [-34, -256, 47], [-30, -316, 37], [8, -368, 28], [28, -428, 19], [2, -486, 10], [-2, -540, 4], [-2, -600, 1], [-2, -650, 0]] },
  ecp: { name: 'Snow Beach Run', pts: [[0, 0, 94], [0, -42, 89], [-20, -98, 79], [10, -152, 68], [40, -206, 58], [14, -262, 48], [-28, -314, 38], [-34, -374, 28], [2, -430, 19], [22, -488, 10], [4, -542, 4], [2, -600, 1], [2, -650, 0]] },
  changi: { name: 'Runway Snow Dive', pts: [[0, 0, 108], [0, -46, 102], [24, -100, 90], [-10, -156, 78], [-42, -210, 66], [-20, -268, 55], [24, -320, 45], [36, -380, 34], [0, -436, 23], [-22, -492, 13], [-2, -548, 5], [0, -604, 1], [0, -656, 0]] },
  poppiloo: { name: 'Marshmallow Slide', pts: [[0, 0, 102], [-2, -42, 96], [22, -96, 85], [38, -150, 74], [8, -204, 64], [-26, -258, 53], [-32, -316, 42], [-2, -372, 32], [28, -428, 21], [14, -486, 11], [-2, -544, 4], [0, -602, 1], [0, -652, 0]] }
};
const KS = 1.42, SS = 1.25, HALF = 7.6; // how much bigger than the drawings above the tracks are built, and half the width of the road
// where each track lies on its map, right beside the edge kitties can walk to. m turns the drawing (x, z) into metres on the map;
// at: the middle of the start line; n: the way to the map from there; edge: where the old map stops; deck: the viewing deck along the start straight; stand: how long the stands are; gate: where the banner over the way in stands; join: the race entrance; brd: the leaderboard on the deck; scr: the big screen across the road (from the gate you see past the start arch at u = 0 and past the entrance, straight at it); stop: where a town road ends in front of the track (u, v, how wide)
export const PLACE = {
  gardens: { m: [1, 0, 0, -1], at: [0, 117], n: [0, -1], edge: 90, deck: [-34, 30], gate: 0, join: -13, brd: 13.5, scr: -27, tint: '#7fcf8f' },
  punggol: { m: [1, 0, 0, 1], at: [30, 107], n: [0, -1], edge: 80, deck: [-16, 38], gate: 11, join: 25, brd: -7.5, scr: 11, tint: '#8fd69a' },
  amk: { m: [1, 0, 0, -1], at: [0, 102], n: [0, -1], edge: 75, deck: [-60, -9], gate: -35, join: -21, brd: -51.5, scr: -35, stop: [0, 17, 10], tint: '#94da8e', more: [700, 400, 0, 380] },
  ecp: { m: [1, 0, 0, 1], at: [0, -77], n: [0, 1], edge: -50, deck: [-34, 30], gate: 2, join: 15, brd: -25.5, scr: 28, tint: '#94da8e' },
  changi: { m: [0, -1, -1, 0], at: [112, -18], n: [-1, 0], edge: 85, deck: [-24, 16], gate: -4, join: -17, brd: 9.8, scr: -9, stand: 14, tint: '#8fd69a', more: [500, 700, 440, -100] },
  poppiloo: { m: [1, 0, 0, 1], at: [-32, -77], n: [0, 1], edge: -50, deck: [-26, 20], gate: 0, join: -13, brd: 10.1, scr: -27, tint: '#a4e6a6' }
};
// the road never dips under the ground of the map
const lift = y => .4 + (y + Math.sqrt(y * y + .05)) / 2;
export const kartPath = z => { const D = KART[z], L = PLACE[z], [x0, z0] = D.pts[0], up = D.pts.map(q => { const a = (q[0] - x0) * KS, b = (q[1] - z0) * KS; return [L.at[0] + L.m[0] * a + L.m[1] * b, L.at[1] + L.m[2] * a + L.m[3] * b, q[2] * 1.75]; }), o = { half: HALF, hills: D.hills, lift }, p0 = makePath(up, o), ramps = D.ramps.map(([f, d]) => ({ s: f * p0.len, len: 7.5, h: 1.35, w: 7.6, d })); return makePath(up, { ...o, ramps }); };
export const skiPath = z => { const up = SKI[z].pts.map(q => [q[0] * SS, q[1] * SS, q[2] * SS]), o = { closed: false, half: 11, hills: [[.2, 60, 2.2], [.42, 56, 2.4], [.63, 60, 2.2], [.8, 50, 1.4]] }, p0 = makePath(up, o); return makePath(up, { ...o, ramps: [.27, .52, .74].map((f, i) => ({ s: f * p0.len, len: 6, h: 1.3, w: 7.5, d: [-2.5, 2.5, 0][i] })) }); };
