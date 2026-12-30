// Auto walk: the kitty follows the paw prints by itself (see navRoute in main.js for the route).
// It looks before crossing: at a zebra it waits for the green kitty, anywhere else it lets cars go by first.
import { blockedW } from './world.js';

// is (x, z) where the cars drive? -> [road, metres along it, metres to the side] or null
function lane(Z, x, z) {
  for (const R of Z.carRoads || []) { const dx = x - R.p.x, dz = z - R.p.z, a = dx * R.ux + dz * R.uz, l = dx * R.lx + dz * R.lz; if (Math.abs(l) < R.o + 2.1 && a > R.a0 - R.o - 3.5 && a < R.a1 + R.o + 3.5) return [R, a, l]; }
  return null;
}
// may the kitty step onto the road here? '' = yes, 'light' = red kitty, 'car' = a car is coming
function look([R, a]) {
  for (const k of R.cross) if (k.c.ped && Math.abs(k.s - a) < k.c.half + .9) return k.c.ok ? '' : 'light';
  for (const c of R.cars) { const q = c.q; if (q.a == null || c.v < .4) continue; const gap = (a - q.a) * q.dir; if (gap > -4 && gap < 5 + c.v * 3) return 'car'; }
  return '';
}
// already on the road: is a moving car about to pass right where the next step goes?
function near(Z, x, z, nx, nz) {
  for (const c of Z.cars || []) { if (c.v < .6) continue; const q = c.q, dx = nx - q.x, dz = nz - q.z, ahead = dx * q.hx + dz * q.hz; if (ahead < -2.8 || ahead > 3.2 + c.v * 1.1) continue; const s1 = Math.abs(dx * q.hz - dz * q.hx), s0 = Math.abs((x - q.x) * q.hz - (z - q.z) * q.hx); if (s1 < 1.75 && s0 > 1.5 && s1 < s0) return true; }
  return false;
}
const clear = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / .3)); for (let i = 1; i <= n; i++) if (blockedW(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, .36)) return false; return true; };

export function autoWalker() {
  const A = { wait: '', wT: 0, stT: 0, sx: 0, sz: 0, tries: 0, best: 1e9, bT: 0, v: 0, cT: 0, cool: 0, yT: 0 };
  const start = () => { A.wait = ''; A.wT = A.stT = A.tries = A.bT = A.v = A.cT = A.cool = A.yT = 0; A.best = 1e9; };
  // pts: the route from the kitty to the goal. Returns { x, z, v } to walk with, plus end (as close as it gets), lost (no way through)
  // redo: [x, z] (something is in the way there: find another route) or round (find one round the cars)
  const step = (Z, P, pts, dt, ride) => {
    const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (l > .001) seg.push([L, l, pts[i - 1], pts[i]]); L += l; }
    if (!seg.length || L < .25) return { x: 0, z: 0, v: 0, end: true };
    const at = d => { let S = seg[seg.length - 1]; for (const q of seg) if (d <= q[0] + q[1]) { S = q; break; } const u = Math.min(1, (d - S[0]) / S[1]); return [S[2][0] + (S[3][0] - S[2][0]) * u, S[2][1] + (S[3][1] - S[2][1]) * u]; };
    // aim a little way ahead along the route (rounds off the corners), as long as nothing is in between
    let aim = null; for (const d of ride ? [3.2, 2.2, 1.4, .8] : [2.2, 1.5, .9]) { const p = at(Math.min(d, L)); if (clear(P.x, P.z, p[0], p[1])) { aim = p; break; } } if (!aim) aim = at(Math.min(.5, L));
    let dx = aim[0] - P.x, dz = aim[1] - P.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    // speed: run when it is far, walk the last bit, take corners on the scooter gently
    let v = ride ? (L < 14 ? Math.max(3.5, L * .9) : 15) : L > 7 ? 8 : 4.6;
    if (ride) { const a = at(Math.min(L, 2)), b = at(Math.min(L, 7)), c = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, turn = ((b[0] - a[0]) * dx + (b[1] - a[1]) * dz) / c; if (turn < .9) v = Math.min(v, 5 + 7 * Math.max(0, turn)); }
    // the road: look before stepping onto it
    let w = '', stop = 0; if (!lane(Z, P.x, P.z)) for (let d = .4; d < Math.min(L, ride ? 7 : 3); d += .4) { const p = at(d), r = lane(Z, p[0], p[1]); if (r) { w = look(r); stop = d - .5; break; } }
    if (w) { if (stop > .3) v = Math.min(v, Math.max(1.2, stop * 2.4)); else { v = 0; A.wT += dt; } if (A.wT > 20) w = ''; } else if (!lane(Z, P.x, P.z)) A.wT = 0;
    if (!w && near(Z, P.x, P.z, P.x + dx * (ride ? 1.6 : 1.1), P.z + dz * (ride ? 1.6 : 1.1))) { if ((A.yT += dt) < 3) { w = 'car'; v = 0; } } else A.yT = Math.max(0, A.yT - dt * .5);
    if (!w && !v) v = 4.6; A.wait = v === 0 ? w : '';
    if (A.wait) { A.stT = 0; A.sx = P.x; A.sz = P.z; A.v = 0; return { x: dx, z: dz, v: 0 }; }
    A.v += Math.max(-dt * 40, Math.min(dt * 18, v - A.v)); // (no jerks)
    // a car standing in the way (often it stopped for you): go round it instead of waiting for each other
    A.cool -= dt; const hx = P.x + dx * .6, hz = P.z + dz * .6; A.cT = blockedW(hx, hz, .36) && !blockedW(hx, hz, .36, true) ? A.cT + dt : 0;
    if (A.cT > .25 && A.cool <= 0) { A.cool = 1; A.stT = 0; A.sx = P.x; A.sz = P.z; A.best = 1e9; return { x: dx, z: dz, v: A.v, round: true }; }
    // held up by something the route didn't know about
    if (L < A.best - 1) { A.best = L; A.bT = 0; if (A.tries) A.tries = Math.max(0, A.tries - .25); } else if ((A.bT += dt) > 14) return { x: 0, z: 0, v: 0, lost: true };
    if ((A.stT += dt) > .9) { const m = Math.hypot(P.x - A.sx, P.z - A.sz); A.stT = 0; A.sx = P.x; A.sz = P.z; if (m < .45) { if (L < 1.2) return { x: 0, z: 0, v: 0, end: true }; if (++A.tries > 5) return { x: 0, z: 0, v: 0, lost: true }; A.best = 1e9; return { x: dx, z: dz, v: A.v, redo: [P.x + dx * .9, P.z + dz * .9] }; } }
    return { x: dx, z: dz, v: A.v };
  };
  return { step, start, get wait() { return A.wait; } };
}
