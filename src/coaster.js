// Whisker Whoosh: a full-size kitty roller coaster beside every map. The two trains run by the clock (see coastpath.js), so
// everybody on the map sees them go round at the same moment, with the players who are riding, their names and their paws up.
import { THREE, PI, M, mesh, TX, CTX, clamp, ease, mkRng, dispose } from './core.js';
import { ridePath, SITE, trainAt, rideNow, setClock, COASTER, RIDE, STAY, GAP, CARS, SEATS, PITCH, DECK_U, DECK_V } from './coastpath.js';
import { THEME, bannerTex, stripeTex } from './course.js';
import { makeAvatar, randomLook } from './avatar.js';
import { batchStatic } from './town.js';
import { nameTag } from './race.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sfx } from './audio.js';

// few, but round enough: a car is made of thirty of these and there are twelve cars
const rbox = (w, h, d, r, m, x, y, z, p) => mesh(new RoundedBoxGeometry(w, h, d, r > .12 ? 2 : 1, Math.min(r, w / 2, h / 2, d / 2) * .999), m, x, y + h / 2, z, p);
const V3 = THREE.Vector3, FLOOR = .2, SX = .55, SY = .4, SZ = -.3, KS = .9; // where a kitty sits in a car (from the rails), and how big
const COL = { // rails, spine, legs, two trains
  gardens: ['#ff6fae', '#b18cf5', '#ffffff'], punggol: ['#4fc3d9', '#ff9f7a', '#fffaf2'], amk: ['#ff6f7f', '#ffc94a', '#ffffff'], ecp: ['#ff7fb0', '#5fd0c4', '#ffffff'], changi: ['#7f9cf5', '#ffb84a', '#ffffff'], poppiloo: ['#ff8fc4', '#9fd8ff', '#ffffff']
}, SIGN = { gardens: ['#ff7fb8', '#a884ff'], punggol: ['#4fc3d9', '#7f9cf5'], amk: ['#ff6f7f', '#ffb04a'], ecp: ['#3fb8e8', '#8a8df5'], changi: ['#7f9cf5', '#c48af5'], poppiloo: ['#ff7fb8', '#7fb8ff'] }, TRAIN = [['#ff86b8', '#ffe6f0', '#ff5f9e'], ['#a98bf7', '#efe8ff', '#8a68ec']];

/* ---------- one mesh out of many coloured pieces ---------- */
function builder() {
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color(), a = new V3(), b = new V3(), d = new V3(), e = new V3(), n = new V3();
  const B = {
    n: () => pos.length / 3, color(h) { c.set(h); }, vert(x, y, z, nx, ny, nz) { pos.push(x, y, z); nor.push(nx, ny, nz); col.push(c.r, c.g, c.b); }, idx,
    // a round bar from p to q
    rod(p, q, r, seg = 6, h, r2 = r) { if (h) c.set(h); a.set(...p); b.set(...q); d.subVectors(b, a).normalize(); e.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(); n.crossVectors(d, e); const o = B.n();
      for (let i = 0; i <= seg; i++) { const t = i / seg * PI * 2, x = e.x * Math.cos(t) + n.x * Math.sin(t), y = e.y * Math.cos(t) + n.y * Math.sin(t), z = e.z * Math.cos(t) + n.z * Math.sin(t); B.vert(a.x + x * r, a.y + y * r, a.z + z * r, x, y, z); B.vert(b.x + x * r2, b.y + y * r2, b.z + z * r2, x, y, z); if (i < seg) { const k = o + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } },
    ball(x, y, z, r, h, S = 8, R = 5) { c.set(h); const o = B.n(); for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const t = i / S * PI * 2, f = j / R * PI, X = Math.sin(f) * Math.cos(t), Y = Math.cos(f), Z = Math.sin(f) * Math.sin(t); B.vert(x + X * r, y + Y * r, z + Z * r, X, Y, Z); if (i < S && j < R) { const k = o + j * (S + 1) + i; idx.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1); } } },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; }
  }; return B;
}
// painted plastic that can glow softly in its own colours after dark
function paint(rough = .4) { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: rough, emissive: '#ffffff', emissiveIntensity: 0 }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; m.customProgramCacheKey = () => 'coaster'; return m; }
// join plain coloured parts into one geometry, their colours painted in
function fuse(root) {
  root.updateMatrixWorld(true); const pos = [], nor = [], col = [], v = new V3(), nm = new THREE.Matrix3();
  root.traverse(o => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal, c = o.material.color; nm.getNormalMatrix(o.matrixWorld); const flip = o.matrixWorld.determinant() < 0; for (let i = 0; i < p.count; i++) { const k = flip ? i - i % 3 + [0, 2, 1][i % 3] : i; v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, k).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } });
  dispose(root); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
const Sp = (r, m, x, y, z, p, s = 16) => mesh(new THREE.SphereGeometry(r, s, Math.round(s * .7)), m, x, y, z, p), Cy = (a, b, h, m, x, y, z, p, s = 12) => mesh(new THREE.CylinderGeometry(a, b, h, s), m, x, y, z, p), Co = (r, h, m, x, y, z, p, s = 14) => mesh(new THREE.ConeGeometry(r, h, s), m, x, y, z, p);

// one car, seen from the rails: +z is forward. kind 0: the kitty's face, 1: a middle car, 2: the last one with a tail
function carGeo(kind, [a, b, deep]) {
  const g = new THREE.Group(), A = M(a), B = M(b), W = M('#ffffff'), D = M('#5b4460'), P = M('#ffb0c8'), G = M('#ffd35a'), Q = M(deep);
  rbox(2.34, .2, 2.24, .09, B, 0, FLOOR, 0, g); rbox(2.1, .16, 1.9, .06, D, 0, FLOOR - .12, 0, g);
  for (const e of [-1, 1]) { rbox(.2, .62, 1.9, .1, A, e * 1.14, FLOOR + .06, -.08, g); rbox(.1, .16, 1.5, .05, W, e * 1.24, FLOOR + .3, -.08, g); const c = Sp(.2, A, e * 1.14, FLOOR + .6, -.92, g, 12); c.scale.set(.55, .8, .8);
    for (const z of [-.72, .72]) { const w = Cy(.17, .17, .12, D, e * .62, .17, z, g, 14); w.rotation.z = PI / 2; const h = Cy(.08, .08, .14, G, e * .62, .17, z, g, 10); h.rotation.z = PI / 2; const u = Cy(.1, .1, .1, D, e * .62, -.17, z, g, 10); u.rotation.z = PI / 2; rbox(.1, .5, .14, .03, Q, e * .76, -.22, z, g); }
    // two seats with kitty-ear headrests
    const x = e * SX; const bk = rbox(.96, 1.08, .2, .1, Q, x, FLOOR + .16, -.98, g); bk.rotation.x = -.08; rbox(.74, .62, .07, .035, B, x, FLOOR + .38, -.86, g); rbox(.96, .16, .84, .07, Q, x, FLOOR + .12, -.44, g);
    for (const k of [-1, 1]) { const r = Co(.15, .28, Q, x + k * .28, FLOOR + 1.34, -1.02, g, 10); r.rotation.z = -k * .2; r.scale.z = .6; } }
  rbox(2.3, .5, .2, .1, A, 0, FLOOR + .08, .98, g); rbox(1.7, .12, .06, .03, W, 0, FLOOR + .32, 1.09, g);
  if (kind) { rbox(.16, .12, PITCH - 1.9, .04, D, 0, FLOOR - .08, 1.32, g); }
  if (!kind) { // the front: a big round kitty face
    const n = Sp(1, A, 0, FLOOR + .36, 1.12, g, 28); n.scale.set(1.2, .66, .92); const mz = Sp(.42, W, 0, FLOOR + .22, 1.82, g, 18); mz.scale.set(1.15, .62, .5); Sp(.085, P, 0, FLOOR + .4, 2.03, g, 12).scale.set(1.35, .85, .7);
    for (const e of [-1, 1]) { const er = Co(.36, .62, A, e * .72, FLOOR + 1.02, .98, g, 18); er.rotation.z = -e * .3; er.scale.z = .55; const i2 = Co(.21, .4, P, e * .715, FLOOR + .98, 1.09, g, 14); i2.rotation.z = -e * .3; i2.scale.z = .45;
      // big shiny eyes sitting on top of the cheeks, turned the way the face curves there
      const ey = new THREE.Group(); ey.position.set(e * .47, FLOOR + .55, 1.9); ey.rotation.set(-.2, e * .42, 0); g.add(ey); Sp(.29, D, 0, 0, 0, ey, 22).scale.set(.9, 1.12, .46);
      Sp(.105, W, e * -.02 + .07, .12, .115, ey, 14).scale.z = .45; Sp(.055, W, e * -.02 - .08, -.12, .12, ey, 10).scale.z = .45; Sp(.12, M('#a98bd8'), 0, -.17, .085, ey, 12).scale.set(1.2, .6, .4);
      for (const q of [0, 1]) { const l = Cy(.02, .014, .17, D, e * (.235 + q * .03), .2 - q * .11, .03, ey, 6); l.rotation.z = -e * (.9 + q * .3); }
      const ck = Sp(.17, P, e * .8, FLOOR + .22, 1.72, g, 12); ck.scale.set(1, .62, .5); ck.rotation.y = e * .7;
      for (const q of [-1, 0, 1]) { const w = Cy(.017, .017, .72, W, e * 1.12, FLOOR + .3 + q * .1, 1.66, g, 6); w.rotation.set(0, e * .55, PI / 2 + e * q * .16); }
      const mo = mesh(new THREE.TorusGeometry(.085, .018, 6, 12, PI), D, e * .085, FLOOR + .28, 2.02, g); mo.rotation.z = PI; }
    const bow = new THREE.Group(); bow.position.set(.72, FLOOR + 1.05, 1.22); bow.rotation.z = -.3; g.add(bow); for (const e of [-1, 1]) { const w = Sp(.17, G, e * .16, 0, 0, bow, 12); w.scale.set(1, .72, .5); } Sp(.08, W, 0, 0, .05, bow, 10); }
  if (kind === 2) { const pts = [[0, FLOOR + .3, -1.1], [0, FLOOR + .5, -1.5], [.1, FLOOR + 1, -1.75], [.05, FLOOR + 1.5, -1.6], [-.12, FLOOR + 1.75, -1.4]].map(q => new V3(...q)); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, .13, 10), A, 0, 0, 0, g); Sp(.17, W, -.14, FLOOR + 1.78, -1.38, g, 12); }
  return fuse(g);
}

/* ---------- trees and flowers outside the old edge make room (called before they are joined into one mesh) ---------- */
export function clearCoaster(Z, id) {
  const B = Z.bounds, P = ridePath(id); for (const g of [Z.treeG, Z.flowerG]) if (g) for (const o of [...g.children]) { const { x, z } = o.position; if ((!x && !z) || (x > B[0] && x < B[1] && z > B[2] && z < B[3])) continue; const [u, v] = P.uv(x, z); if (u < -76 || u > 76 || v < -2 || v > 116) continue;
    let hit = u > DECK_U[0] - 6 && u < DECK_U[1] + 8 && v < 18; for (let i = 0; i < P.n && !hit; i += 3) hit = (P.X[i] - x) ** 2 + (P.Z[i] - z) ** 2 < 49; if (hit) g.remove(o); }
}

// how high the hills of the race track may be here, so the rails always run clear above the grass
const CAPS = {}; export const coasterCap = id => { const P = ridePath(id), Q = CAPS[id] || (CAPS[id] = Array.from({ length: Math.ceil(P.n / 4) }, (_, i) => [P.X[i * 4], P.Y[i * 4], P.Z[i * 4]])); return (x, z) => { let m = 1e9; for (const q of Q) { const d = Math.hypot(q[0] - x, q[2] - z); if (d < 60) m = Math.min(m, q[1] - 1.9 + Math.max(0, d - 7) * .3); } return m; }; };

export function addCoaster(H) {
  const { Z, id, addBox, addCirc, lamp, bench, patch, paving, lawn } = H, P = ridePath(id), S = SITE[id], T = THEME[id], LO = CTX.q === 'fast' || CTX.q === 'lite', F = P.lift, FL = F || .05, [c1, c2, c3] = COL[id], W = P.W;
  const G = new THREE.Group(); G.userData.noCull = true; Z.group.add(G); const pm = paint(.38), parts = [], lit = Z.venLit = Z.venLit || []; lit.push([pm, 0, .34]);
  const face = Math.atan2(S.o[0], S.o[1]), [d0, d1] = DECK_U, du = (d0 + d1) / 2, Q = {}; // face: the way kitties look when they look at the train
  const put = (g, x, z, r, far = 0) => { parts.push([g, x, z, r, far]); };
  if (S.lawn) { const [cu, cv, w, d] = S.lawn[1], [x, z] = W(cu, cv), p = patch(lawn(S.lawn[0]), x, z, S.o[0] ? d : w, S.o[0] ? w : d, S.o[0] ? [d / 10, w / 10] : [w / 10, d / 10]); p.position.y = Z.paths[Z.paths.length - 1].y = .025; H.low(p); }

  /* ---------- the track: two rails, a fat spine and little ribs, in pieces so the ones behind you are not drawn ---------- */
  // low down there is no room for the fat spine: it gets slim and moves up under the rails, and the track rests on a bed
  const GY = (x, z) => F ? .1 : Math.max(0, Z.track ? Z.track.ground(x, z) : 0), hOf = q => q.y - GY(q.x, q.z), spR = h => .1 + .15 * clamp((h - .42) / .55, 0, 1), spO = h => -(.24 + .38 * clamp((h - .42) / .55, 0, 1)), LOW = 1.02;
  const N = 6, dirV = (q, a, b, c = 0) => [q.x + q.sx * a + q.ux * b + q.tx * c, q.y + q.sy * a + q.uy * b + q.ty * c, q.z + q.sz * a + q.uz * b + q.tz * c];
  for (let c = 0; c < N; c++) {
    const b = builder(), i0 = Math.floor(P.n * c / N), i1 = Math.floor(P.n * (c + 1) / N), ds = LO ? 3 : 2, hd = [];
    for (let i = i0; ; i = Math.min(i1, i + ds)) { hd.push(P.at(i * P.st - P.s0, {})); if (i >= i1) break; }
    for (const [a, h, r, k, seg] of [[.62, 0, .085, c1, 6], [-.62, 0, .085, c1, 6], [0, -.62, .25, c2, 8]]) { b.color(k); const o = b.n(); hd.forEach((q, j) => { const hh = seg === 8 ? hOf(q) : 0, R2 = seg === 8 ? spR(hh) : r, a2 = seg === 8 ? spO(hh) : h; for (let e = 0; e <= seg; e++) { const w = e / seg * PI * 2, x = Math.cos(w), y = Math.sin(w), n = [q.sx * x + q.ux * y, q.sy * x + q.uy * y, q.sz * x + q.uz * y], p = dirV(q, a, a2); b.vert(p[0] + n[0] * R2, p[1] + n[1] * R2, p[2] + n[2] * R2, ...n); if (j < hd.length - 1 && e < seg) { const m = o + j * (seg + 1) + e; b.idx.push(m, m + 1, m + seg + 1, m + 1, m + seg + 2, m + seg + 1); } } }); }
    // the bed: a smooth raised strip with coloured edges, and a chunky block under the rails every 3 metres
    const BP = [[-1.5, -.3], [-1.42, .1], [-1.14, .13], [1.14, .13], [1.42, .1], [1.5, -.3]], BC = [c2, c2, '#f4effa', '#f4effa', c2, c2]; let row = -1;
    for (let j = 0; j < hd.length; j++) { const q = hd[j], h = hOf(q); if (h > LOW) { row = -1; continue; } const l = Math.hypot(q.tx, q.tz) || 1, lx = q.tz / l, lz = -q.tx / l, y = q.y - h, o = b.n(); for (let e = 0; e < 5; e++) { const [a0, b0] = BP[e], [a1, b1] = BP[e + 1], sl = Math.hypot(a1 - a0, b1 - b0), nn = -(b1 - b0) / sl, up = (a1 - a0) / sl; b.color(BC[e === 2 ? 2 : 0]); for (const [a, k] of [[a0, b0], [a1, b1]]) b.vert(q.x + lx * a, y + k, q.z + lz * a, lx * nn, up, lz * nn); }
      if (row >= 0) for (let e = 0; e < 5; e++) { const A = row + e * 2, B2 = o + e * 2; b.idx.push(A, B2, A + 1, A + 1, B2, B2 + 1); } row = o; }
    for (let i = i0; i < i1; i += 6) { const q = P.at(i * P.st - P.s0, Q), h = hOf(q); if (h > LOW + .1) continue; const g0 = q.y - h; for (const e of [-.62, .62]) { const p = dirV(q, e, -.06); b.rod([p[0], g0, p[2]], p, .15, 6, c3, .1); } }
    for (let i = i0; i < i1; i += LO ? 5 : 3) { const q = P.at(i * P.st - P.s0, Q), s = dirV(q, 0, Math.min(-.2, spO(hOf(q)) + .12)); b.rod(dirV(q, .6, -.05), s, .055, 4, c2); b.rod(dirV(q, -.6, -.05), s, .055, 4); b.rod(dirV(q, .6, -.03), dirV(q, -.6, -.03), .045, 4); }
    const g = b.geo(), m = new THREE.Mesh(g, pm); m.castShadow = m.receiveShadow = true; G.add(m); g.computeBoundingSphere(); const s = g.boundingSphere; put(m, s.center.x, s.center.z, s.radius);
  }
  /* ---------- legs: straight under low track, a pair of slanting ones under the hills; never through a piece of track below ---------- */
  { const b = builder(), gy = F ? -1.5 : 0, clear = (x, z, y, from) => { for (let i = 0; i < P.n; i += 2) { if ((P.X[i] - x) ** 2 + (P.Z[i] - z) ** 2 < 4.4 && P.Y[i] < y - 1.6 && Math.abs(i - from) > 24) return false; } return true; }, foot = (x, z, r) => { const g = F ? 0 : GY(x, z); b.rod([x, g + gy - .05, z], [x, g + (F ? .5 : .28), z], r * 1.9, 10, c2, r * 1.5); b.rod([x, g + (F ? .5 : .28), z], [x, g + (F ? .5 : .28) + .06, z], r * 1.5, 10, c2, .02); };
    const deck = (x, z) => { const [u, v] = P.uv(x, z); return v < 13 && u > d0 - 2 && u < d1 + 2; }; let last = -99;
    for (let i = 0; i < P.n; i++) { const y = P.Y[i] - P.lift; if (y < .95 || hOf(P.at(i * P.st - P.s0, Q)) < LOW || (i - last) * P.st < (y > 9 ? 8 : 9.5)) continue; const q = P.at(i * P.st - P.s0, Q), t = dirV(q, 0, -.7), top = t[1]; if (deck(t[0], t[2])) continue; const l = Math.hypot(q.tx, q.tz) || 1, nx = q.tz / l, nz = -q.tx / l, sp = y > 7 ? Math.min(3.4, y * .15) : 0;
      if (sp) { const L = [-1, 1].map(e => [t[0] + nx * e * sp, t[2] + nz * e * sp]); if (!L.every(([x, z], k) => [.15, .4, .7, 1].every(f => clear(t[0] + (x - t[0]) * f, t[2] + (z - t[2]) * f, top - (top - gy) * f + 5, i)))) continue; for (const [x, z] of L) { b.rod([x, gy, z], [t[0], top + .1, t[2]], .2, 8, c3, .16); foot(x, z, .2); } const f = .5; b.rod([t[0] - nx * sp * f, top * (1 - f), t[2] - nz * sp * f], [t[0] + nx * sp * f, top * (1 - f), t[2] + nz * sp * f], .09, 6, c3); }
      else { if (!clear(t[0], t[2], top, i)) continue; b.rod([t[0], gy, t[2]], [t[0], top + .12, t[2]], .19, 8, c3); foot(t[0], t[2], .19); } last = i; }
    // something to look at down there: round candy trees and giant balls of yarn (rubber rings and beach balls out at sea)
    const R = mkRng(id.length * 53 + id.charCodeAt(1)), used = [], band = (x, y, z, r, h, tilt, a, w = .1) => { let p0 = null; for (let i = 0; i <= 16; i++) { const t = i / 16 * PI * 2, X = Math.cos(t) * r, Y = Math.sin(t) * r * Math.sin(tilt), Zz = Math.sin(t) * r * Math.cos(tilt), p = [x + X * Math.cos(a) + Zz * Math.sin(a), y + Y, z - X * Math.sin(a) + Zz * Math.cos(a)]; if (p0) b.rod(p0, p, w, 5, h); p0 = p; } };
    for (let k = 0; k < 300 && used.length < (LO ? 14 : 26); k++) { const u = -68 + R() * 136, v = 14 + R() * 92, [x, z] = W(u, v); if (used.some(q => Math.hypot(q[0] - x, q[1] - z) < 11)) continue; let ok = 1; for (let i = 0; i < P.n && ok; i += 3) if ((P.X[i] - x) ** 2 + (P.Z[i] - z) ** 2 < (P.Y[i] - F > 12 ? 30 : 56)) ok = 0; if (!ok) continue; const n = used.push([x, z]), pick = l => l[Math.floor(R() * l.length)], yarn = ['#ff9cc4', '#9fd4ff', '#ffe08a', '#c9b2ff', '#a8e6c0'];
      if (F) { const y = .3, h = pick(['#ff7fb0', '#ffd35a', '#7fc8ff', '#ff9f7a']); if (n % 3) { band(x, y, z, 1.5, h, 0, 0, .36); for (let i = 0; i < 4; i++) { const t = i / 4 * PI * 2 + R(); b.ball(x + Math.cos(t) * 1.5, y, z + Math.sin(t) * 1.5, .43, '#ffffff', 10, 7); } } else { b.ball(x, y + .7, z, 1.1, h, 14, 9); band(x, y + .7, z, 1.1, '#ffffff', 1.1, R() * 3, .07); band(x, y + .7, z, 1.1, '#ffffff', -1.1, R() * 3, .07); } }
      else if (n % 4 === 0) { const r = 1.5 + R() * .7, h = pick(yarn); b.ball(x, r * .93, z, r, h, 18, 12); for (let i = 0; i < 7; i++) band(x, r * .93, z, r * 1.005, i % 2 ? '#ffffff' : h, i * .5 - 1.4, i * 1.9 + R(), .07); }
      else { const s = .85 + R() * .5, h = pick(['#8fd6a0', '#7fcf9a', '#a6e0a0', '#ffb3cf']), h2 = h === '#ffb3cf' ? '#ffd0e2' : '#b4e8b4'; b.rod([x, -.1, z], [x, 2.2 * s, z], .2 * s, 7, '#c99a78', .15 * s); b.ball(x, 3.1 * s, z, 1.35 * s, h, 12, 8); b.ball(x + .8 * s, 2.6 * s, z + .3 * s, .85 * s, h2, 10, 7); b.ball(x - .75 * s, 2.7 * s, z - .3 * s, .9 * s, h, 10, 7); b.ball(x + .1 * s, 4 * s, z + .15 * s, .8 * s, h2, 10, 7); } }
    // round glowing kitty heads over the launch: the train shoots through them
    const g = b.geo(), m = new THREE.Mesh(g, pm); m.castShadow = m.receiveShadow = true; G.add(m); g.computeBoundingSphere(); const s = g.boundingSphere; put(m, s.center.x, s.center.z, s.radius); }
  const rings = []; { const tor = new THREE.TorusGeometry(2.75, .16, 10, 44), ear = new THREE.ConeGeometry(.62, 1.05, 4), geo = (() => { const g = new THREE.Group(), W0 = M('#ffffff'); mesh(tor, W0, 0, 0, 0, g); for (const e of [-1, 1]) { const c = mesh(ear, W0, e * 1.75, 2.62, 0, g); c.rotation.set(0, PI / 4, 0); c.scale.z = .32; const w = new THREE.Group(); w.add(c); c.position.set(0, 0, 0); w.position.set(e * 1.75, 2.55, 0); w.rotation.z = -e * .5; g.add(w); } return fuse(g); })();
    const cols = ['#ff7fb8', '#ffb347', '#ffe14d', '#7fe0a0', '#6fc8ff', '#b893ff']; for (let i = 0; i < cols.length; i++) { const q = P.at(P.l0 + 5 + i * 5.2, Q), m = new THREE.MeshStandardMaterial({ color: cols[i], emissive: cols[i], emissiveIntensity: .25, roughness: .4 }), r = new THREE.Mesh(geo, m); r.position.set(q.x, q.y + 1.95, q.z); r.rotation.y = Math.atan2(q.tx, q.tz); r.castShadow = true; r.userData.noSnow = true; G.add(r); rings.push(m); put(r, q.x, q.z, 4); } }

  /* ---------- the station: a platform to stand on, a striped roof with ears, a board that counts down ---------- */
  Z.apron2 = (([a, b], [c, d]) => [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)])(W(d0, -1.5), W(d1, DECK_V)); const MT = {}, mat = c => MT[c] || (MT[c] = M(c, { roughness: .5 })), WH = mat('#ffffff'), g0 = new THREE.Group();
  const ry = Math.atan2(-S.o[0], -S.o[1]), sg = S.m[0] * Math.cos(ry) - S.m[1] * Math.sin(ry) > 0 ? 1 : -1, L = (u, v) => [sg * (u + 34), -v]; { const [x, z] = W(-34, 0); g0.position.set(x, 0, z); g0.rotation.y = ry; } G.add(g0); // g0: +z looks at the map
  const post = M('#ffffff', { map: TX(stripeTex(T.acc, '#ffffff'), 1, 4), roughness: .5 }), roofM = M('#ffffff', { map: TX(stripeTex(T.acc, '#ffffff'), 1, 9), roughness: .6, side: THREE.DoubleSide });
  if (!F) { const [x, z] = W(du, 2.6), w = d1 - d0, d = 8; const fl = patch(paving, x, z, S.o[0] ? d : w, S.o[0] ? w : d, S.o[0] ? [d / 5, w / 5] : [w / 5, d / 5]); fl.position.y = Z.paths[Z.paths.length - 1].y = .039; H.low(fl); }
  else { // a wooden pier out over the sea
    const [px, pw, pz] = S.pier, wd = ['#f6cfa6', '#efc095', '#f9d8b4'].map(c => M(c, { roughness: .8 })), pg = new THREE.Group(), [x0, x1, z0, z1] = [Z.apron2[0], Z.apron2[1], 57.6, Z.apron2[3] + .5]; G.add(pg); const plank = (w, h, d, i, x, y, z, rx = 0) => { const m = mesh(new THREE.BoxGeometry(w, h, d), wd[i % 3], x, y, z, pg); m.rotation.x = rx; };
    for (let i = 0, x = x0 + .3; x < x1; x += .6, i++) plank(.57, .12, z1 - z0, i, x, F - .06, (z0 + z1) / 2); for (let i = 0, z = pz + .25; z < z0; z += .5, i++) { const k = clamp((z - pz) / 3, 0, 1); plank(pw * 2, .12, .47, i, px, F * k - .05, z, k < 1 ? -Math.atan(F / 3) : 0); }
    for (let x = x0 + 1; x <= x1; x += 6.2) for (const z of [z0 + .4, z1 - .4]) Cy(.2, .2, 2.4, WH, x, -.85, z, pg, 10); for (const e of [-1, 1]) for (const z of [pz + 3.4, z0 - 3]) Cy(.16, .16, 2, WH, px + e * (pw - .3), -.65, z, pg, 10);
    const rail = (xa, za, xb, zb) => { const n = Math.max(1, Math.round(Math.hypot(xb - xa, zb - za) / 2.4)); for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n, z = za + (zb - za) * i / n; Cy(.07, .07, 1, WH, x, F + .48, z, pg, 8); Sp(.12, mat(c1), x, F + 1.02, z, pg, 10); } const l = Math.hypot(xb - xa, zb - za); for (const h of [.45, .88]) { const m = mesh(new THREE.BoxGeometry(xa === xb ? .07 : l, .08, xa === xb ? l : .07), WH, (xa + xb) / 2, F + h, (za + zb) / 2, pg); m.castShadow = false; } addBox((xa + xb) / 2, (za + zb) / 2, Math.abs(xb - xa) + .16, Math.abs(zb - za) + .16); };
    for (const e of [-1, 1]) rail(px + e * (pw - .1), pz + 3, px + e * (pw - .1), z0 + .2); rail(x0 + .1, z0 + .2, px - pw + .1, z0 + .2); rail(px + pw - .1, z0 + .2, x1 - .1, z0 + .2); rail(x0 + .1, z0 + .2, x0 + .1, z1 - .3); rail(x1 - .1, z0 + .2, x1 - .1, z1 - .3); batchStatic(pg);
    const under = Z.deckY; Z.deckY = (x, z) => x > x0 && x < x1 && z > z0 && z < z1 + 1 ? F : x > px - pw && x < px + pw && z > pz && z <= z0 ? F * clamp((z - pz) / 3, .01, 1) : under ? under(x, z) : 0; // (under: a bridge the map has of its own)
    Z.paths.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, ry: 0, y: null, kind: 'deck', col: '#f3c9a0' }, { x: px, z: (pz + z0) / 2, w: pw * 2, d: z0 - pz, ry: 0, y: null, kind: 'deck', col: '#f3c9a0' }); }
  { const st = new THREE.Group(); g0.add(st); const w = 26; rbox(w, .2, 3.3, .08, mat('#e6dcff'), 0, F ? F - .22 : -.12, -8, st); // under the train
    rbox(w, 1.15, .3, .12, mat(c2), 0, F, -10.9, st); rbox(w + .2, .16, .5, .07, WH, 0, F + 1.12, -10.9, st);
    for (const u of [-46, -39, -29, -22]) for (const v of [6.55, 10.9]) { const [x, z] = L(u, v); mesh(new THREE.CylinderGeometry(.15, .17, 4.75, 12), post, x, F + 2.37, z, st); Sp(.24, mat(T.acc2), x, F + 4.7, z, st, 12); }
    for (const e of [-1, 1]) { const r = mesh(new THREE.PlaneGeometry(w + 1.4, 3.75), roofM, 0, F + 5.35, -8.72 + e * 1.72, st); r.rotation.set(-PI / 2 + e * .32, 0, 0); r.receiveShadow = false; } const ridge = Cy(.2, .2, w + 1.6, mat(T.acc2), 0, F + 5.95, -8.72, st, 12); ridge.rotation.z = PI / 2;
    for (let i = 0; i < 19; i++) for (const z of [-5.18, -12.27]) { const s = mesh(new THREE.CircleGeometry(.74, 14, PI, PI), i % 2 ? WH : mat(T.acc), (i - 9) * 1.48, F + 4.82, z, st); s.castShadow = false; if (z < -9) s.rotation.y = PI; s.scale.y = .62; }
    // little gates, one for each row
    for (let i = 0; i <= CARS; i++) { const [x, z] = L(-34 + (i - CARS / 2) * PITCH, 6.55); Cy(.07, .07, 1, WH, x, F + .5, z, st, 8); Sp(.12, mat(c1), x, F + 1.05, z, st, 10); if (i < CARS) { const X = x + sg * PITCH / 2; for (const h of [.4, .84]) rbox(PITCH - .3, .1, .08, .04, mat(T.acc2), X, F + h, z, st); const hrt = Sp(.2, WH, X, F + .66, z, st, 14); hrt.scale.z = .45; for (const e of [-1, 1]) { const er = Co(.09, .17, WH, X + e * .11, F + .86, z, st, 8); er.scale.z = .5; } } } for (const [a, b] of [[-49.8, -42], [-26, -17.2]]) { const [x, z] = L((a + b) / 2, 6.55); for (const h of [.42, .86]) rbox(b - a, .09, .09, .04, WH, x, F + h, z, st); for (let u = a; u <= b + .01; u += (b - a) / 3) { const [X, Zz] = L(u, 6.55); Cy(.07, .07, 1, WH, X, F + .5, Zz, st, 8); Sp(.12, mat(c1), X, F + 1.05, Zz, st, 10); } }
    // the name over the front, with ears
    { const s = new THREE.Group(); s.position.set(0, F + 6.35, -5.5); s.rotation.x = -.06; st.add(s); rbox(14.6, 2.5, .4, .3, WH, 0, 0, 0, s); const bm = M('#ffffff', { map: TX(bannerTex(COASTER.toUpperCase(), ...SIGN[id], false)), roughness: .5 }); const f = mesh(new THREE.PlaneGeometry(13.8, 2.15), bm, 0, 1.25, .21, s); f.castShadow = false; const f2 = mesh(new THREE.PlaneGeometry(13.8, 2.15), bm, 0, 1.25, -.21, s); f2.rotation.y = PI; f2.castShadow = false; MT.bm = bm;
      for (const e of [-1, 1]) { const a = Co(1.5, 1.9, WH, e * 5.3, 3.1, 0, s, 4); a.rotation.y = PI / 4; a.scale.z = .28; const b = Co(.9, 1.2, mat('#ffb3cf'), e * 5.3, 2.98, .22, s, 4); b.rotation.y = PI / 4; b.scale.z = .24; for (const q of [-1, 0, 1]) { const h = Cy(.05, .05, 2.1, WH, e * 8.2, 1.2 + q * .42, .05, s, 6); h.rotation.z = PI / 2 + e * q * .16; } } for (const e of [-1, 1]) Cy(.16, .16, 1.6, WH, e * 5, -.5, -.1, s, 10); }
    // where to join in: a round pad with a paw
    { const [x, z] = L(-34, 3.7); Cy(1.7, 1.8, .1, mat('#fff1f6'), x, FL + .04, z, st, 36); const r = mesh(new THREE.TorusGeometry(1.7, .08, 8, 40), mat(T.acc), x, FL + .1, z, st); r.rotation.x = PI / 2; const pw = mat('#ff8fbc'), dot = (a, b, rx, rz) => { const m = Cy(1, 1, .03, pw, x + a, FL + .1, z + b, st, 20); m.scale.set(rx, 1, rz); }; dot(0, .28, .62, .5); for (const [a, b] of [[-.72, -.25], [-.27, -.66], [.27, -.66], [.72, -.25]]) dot(a, b, .22, .28); }
    batchStatic(st); }
  for (const u of [-46, -39, -29, -22]) { const [x, z] = W(u, 6.55); addCirc(x, z, .3); }
  if (!F) { for (const u of [-46.5, -21.5]) bench(...W(u, 1.7), face); for (const u of [-49, -18]) lamp(...W(u, 1)); } else for (const u of [-49, -18]) lamp(...W(u, 5.6));
  { const [x, z] = W(-34, 3.7); Z.spots.push({ kind: 'coaster', x, z, cx: x, cz: z, r: 1.7, ry: Math.atan2(-S.o[0], -S.o[1]), nm: COASTER }); }
  // the board: when the next train leaves and who is riding
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 320; const sg2 = sc.getContext('2d'), sT = TX(sc), board = new THREE.Group(); { const [x, z] = L(-19.4, 5.4); board.position.set(x, F, z); g0.add(board); const s = new THREE.Group(); board.add(s); Cy(.09, .12, 1.7, WH, 0, .85, -.06, s, 10); rbox(3.1, 2.05, .22, .14, mat(T.acc), 0, 1.6, 0, s); for (const e of [-1, 1]) { const a = Co(.4, .55, mat(T.acc), e * 1.05, 3.8, 0, s, 4); a.rotation.y = PI / 4; a.scale.z = .3; } batchStatic(s); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.75), new THREE.MeshBasicMaterial({ map: sT, toneMapped: false })); f.position.set(0, 2.62, .125); board.add(f); const [wx, wz] = W(-19.4, 5.4); addCirc(wx, wz, .4); }
  put(g0, ...W(-34, 5), 20);
  for (const m of [...Object.values(MT), post, roofM]) { if (!m.emissive.getHex()) { m.emissive.set('#ffffff').multiply(m.color); if (m.map) m.emissiveMap = m.map; m.emissiveIntensity = 0; } lit.push([m, 0, m === MT.bm ? .85 : .3]); }

  /* ---------- lights that run round the track after dark ---------- */
  const NL = Math.floor(P.len / (LO ? 5 : 3)) * 2, lp = new Float32Array(NL * 3), lc = new Float32Array(NL * 3), lg = new THREE.BufferGeometry(); for (let i = 0; i < NL; i++) lp.set(dirV(P.at((i >> 1) / (NL / 2) * P.len, Q), i % 2 ? .78 : -.78, 0), i * 3); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3).setUsage(THREE.DynamicDrawUsage)); lg.computeBoundingSphere();
  const lm = new THREE.PointsMaterial({ map: CTX.DOT, size: .95, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), lights = new THREE.Points(lg, lm); lights.layers.set(1); lights.visible = false; lm.userData.keep = false; G.add(lights); const hue = new THREE.Color();

  /* ---------- the trains ---------- */
  const bar = (() => { const g = new THREE.Group(), y = M('#ffd35a'), s = rbox(2.02, .13, .13, .06, y, 0, 0, 0, g); s.position.set(0, .3, .62); for (const e of [-1, 0, 1]) { const r = Cy(.045, .045, .72, y, e * .98, .15, .3, g, 8); r.rotation.x = 1.16; } return fuse(g); })();
  const trains = TRAIN.map((c, j) => { const geos = [0, 1, 2].map(k => carGeo(k, c)); return { j, st: {}, up: 0, sx: [], cars: Array.from({ length: CARS }, (_, i) => { const g = new THREE.Group(), m = new THREE.Mesh(geos[i === 0 ? 0 : i === CARS - 1 ? 2 : 1], pm), b = new THREE.Mesh(bar, pm); m.castShadow = m.receiveShadow = true; b.position.set(0, FLOOR + .36, .28); b.castShadow = !LO; g.add(m, b); g.userData.noSnow = true; G.add(g); return { g, b, q: {} }; }) }; });
  const mtx = new THREE.Matrix4(), ax = new V3(), ay = new V3(), az = new V3(), wv = new V3(), wq = new THREE.Quaternion(), wb = new THREE.Box3();
  const carS = i => ((CARS - 1) / 2 - i) * PITCH, seatX = s => (s % 2 ? -1 : 1) * SX; // seats 0, 1: the front row
  const side = -(S.o[0] * P.at(0, Q).sx + S.o[1] * Q.sz) > 0 ? 1 : -1; // which side of the train the platform is on
  // where a kitty waits for its row, from the middle of its car
  const gate = s => [side * 2.72, FL - P.base, s % 2 ? -.56 : .56], inner = s => seatX(s) * side < 0; // inner: the seat away from the platform
  // the ride a kitty belongs to: one still sitting in the train after its ride keeps its seat in the next one, so nobody is put on its lap
  const rideOf = o => o.c[0] + (now - o.c[0] * GAP >= RIDE ? 2 : 0);

  /* ---------- the kitties on it ---------- */
  const RID = new Map(); let made = 0; const cast = (() => { const r = mkRng(id.length * 131 + id.charCodeAt(0)), n = LO ? 1 : 3; return [0, 1].map(j => Array.from({ length: n }, (_, i) => ({ key: `~${j}${i}`, look: randomLook(r), j, i, npc: 1 }))); })();
  function kitty(o) { if (made) return null; made = 1; const av = makeAvatar(o.look || {}, o.me ? { shells: 16, lowShells: 8 } : { shells: 0, lowShells: 6 }); av.g.scale.setScalar(KS); if (!o.me && av.simple) av.simple(true, true); if (LO) av.g.traverse(m => { m.castShadow = false; }); av.g.userData.noSnow = true; const r = { key: o.key, av, tag: o.npc || o.me ? null : nameTag(o.name, T.acc), k: 0, h: 0, npc: o.npc, me: o.me, ph: Math.random() * 6, y0: 0 }; if (r.tag) { r.tag.visible = false; G.add(r.tag); av.g.updateMatrixWorld(true); av.head.getWorldPosition(wv); r.top = clamp(wb.setFromObject(av.head).max.y - wv.y, .8, 1.9) + .04; /* clear of tall hats and crowns */ } RID.set(o.key, r); return r; }
  function lose(key) { const r = RID.get(key); if (!r) return; RID.delete(key); r.av.g.removeFromParent(); dispose(r.av.g); if (r.tag) { G.remove(r.tag); dispose(r.tag); } }
  // everyone works the seats out the same way, so two kitties who pick the same one never sit on top of each other
  function seats(list) { const by = new Map(); for (const o of list) { const n = rideOf(o); (by.get(n) || by.set(n, []).get(n)).push(o); } for (const l of by.values()) { const t = new Set(); l.sort((a, b) => a.c[0] - b.c[0] || (a.key < b.key ? -1 : 1)); l.length = Math.min(l.length, SEATS + 6); for (const o of l) { let s = o.c[1]; for (let i = 0; i < SEATS && t.has(s); i++) s = (s + 1) % SEATS; o.seat = t.has(s) ? -1 : s; t.add(s); } } return by; }
  function sit(r, seat, tr, dt, t, dist, up, wait) {
    const car = tr && tr.cars[seat >> 1], av = r.av, gp = gate(seat); r.tr = tr; r.seat = seat;
    if (car && !wait) { const same = av.g.parent === car.g, sx = seatX(seat); if (!same) car.g.add(av.g); const T0 = tr.st.t, late = T0 > -1.2 || T0 < -STAY; let by = null; for (const q of RID.values()) if (q !== r && q.tr === tr && q.seat === (seat ^ 1) && q.av.g.parent === car.g) by = q;
      // the one on the far seat gets on first; if the near seat is taken already, it is a big hop over the neighbour
      if (r.k === 0) r.over = inner(seat) && !!by && by.k > .3; const hold = !inner(seat) && by && by.k < .75; r.k = late || r.npc ? 1 : hold ? 0 : Math.min(1, r.k + dt / (r.over ? 1 : .75)); const k = ease(r.k);
      if (!same || r.k < 1 || r.px == null) { r.px = sx; r.hop = 0; } else if (Math.abs(sx - r.px) > .01) { r.px += clamp(sx - r.px, -dt * 3, dt * 3); r.hop = Math.sin(clamp(Math.abs(sx - r.px) / (2 * SX), 0, 1) * PI) * .8; } else { r.px = sx; r.hop = 0; }
      av.g.position.set(gp[0] + (r.px - gp[0]) * k, gp[1] + (FLOOR + SY - gp[1]) * k + (r.over ? Math.pow(Math.sin(k * PI), .6) * 2.7 : Math.sin(k * PI) * .75) + r.hop, gp[2] + (SZ - gp[2]) * k); av.g.rotation.set(0, -side * PI / 2 * (1 - k), 0); av.seated = r.k > .55; if (r.k >= 1) av.seatK = 1; }
    else { if (av.g.parent !== G) G.add(av.g); const q = P.at(carS(seat >> 1), Q); av.g.position.set(q.x + q.sx * gp[0] + q.tx * gp[2], FL, q.z + q.sz * gp[0] + q.tz * gp[2]); av.g.rotation.set(0, face, 0); r.k = 0; av.seated = false; av.seatK = 0; }
    r.h += ((up && r.k >= 1 ? 1 : 0) - r.h) * Math.min(1, dt * 7); if (dist > (LO ? 60 : 110) && !r.me) return; av.anim(0, dt, r.k > 0); if (r.k < .9) { if (up) { av.armR.rotation.x = -2.7; av.armR.rotation.z = -.3 - Math.sin(t * 6 + r.ph) * .35; } return; }
    const q = car.q, h = r.h, v = tr.v, lean = clamp((q.kh || 0) * v * v / 9.8 * .12, -.3, .3), w = Math.sin(t * 7 + r.ph) * .16 * h; av.armL.rotation.set(-1.3 - 1.5 * h, 0, .1 + .28 * h + w); av.armR.rotation.set(-1.3 - 1.5 * h, 0, -.1 - .28 * h + w); av.legL.rotation.x = av.legR.rotation.x = -1.4; av.head.rotation.set(clamp(-q.ty * .25, -.2, .2), 0, -lean + Math.sin(t * 23 + r.ph) * .012 * Math.min(1, v / 14));
  }
  let visT = 9, brdT = 9, brd = '', ps = [-99, -99], now = rideNow(), me = null, NEAR = false; const topS = (() => { let b = 0; for (let i = 0; i < P.n; i++) if (P.Y[i] > P.Y[b]) b = i; return ((b * P.st - P.s0) % P.len + P.len) % P.len; })(), one = [];
  function pose(tr) { trainAt(tr.j, now, tr.st); const T0 = tr.st.t; tr.s = T0 <= 0 ? 0 : P.sAt(T0); tr.v = T0 <= 0 ? 0 : P.vAt(T0); }
  function drawBoard() {
    const n = Math.ceil(now / GAP), left = Math.max(0, Math.ceil(n * GAP - now)), on = trains.some(q => q.st.n === n && q.st.t < 0), names = [...RID.values()].filter(r => r.tag || r.me).map(r => r.me ? 'You' : r.name).slice(0, 4), key = [left, on, names.join()].join('|'); if (key === brd) return; brd = key; const g = sg2; g.fillStyle = '#fff5fa'; g.fillRect(0, 0, 512, 320); g.fillStyle = T.acc; g.fillRect(0, 0, 512, 66); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 40px Fredoka, Nunito, sans-serif'; g.fillText(COASTER, 256, 36, 480);
    g.fillStyle = '#9b6f8c'; g.font = '800 27px Nunito, sans-serif'; g.fillText(on ? 'Get on now! Leaves in' : 'Next train leaves in', 256, 100, 480); g.fillStyle = '#ff5c96'; g.font = '700 92px Fredoka, Nunito, sans-serif'; g.fillText(left + ' s', 256, 168, 480); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(18, 226, 476, 78, 22); g.fill(); g.fillStyle = '#5b3550'; g.font = '800 27px Nunito, sans-serif'; g.fillText(names.length ? 'Riding: ' + names.join(', ') : '45 seconds of wheee!', 256, 266, 450); sT.needsUpdate = true;
  }
  // list: players riding, from the network: { key, name, look, c: [ride number, seat, paws up] }. own: you are on it, and the clock was already read for this frame
  function update(dt, t, cam, list, loud) {
    if (!me) now = rideNow(); made = 0; const [cu, cv] = P.uv(cam.x, cam.z), far = Math.max(0, Math.abs(cu) - 68, 6 - cv, cv - 106); NEAR = !!me || far < (LO ? 60 : 140);
    if ((visT += dt) > .4) { visT = 0; const lim = LO ? 170 : 330; for (const [g, x, z, r] of parts) g.visible = Math.hypot(x - cam.x, z - cam.z) - r < lim; }
    const nk = Z.wx ? Math.max(0, Z.wx.lampK) : 0; lights.visible = nk > .03 && far < (LO ? 90 : 220); for (let i = 0; i < rings.length; i++) { const lv = trains.some(q => q.st.t > 0 && q.st.t < 7) ? 1 : 0; rings[i].emissiveIntensity = .25 + (.35 + .6 * nk) * (.5 + .5 * Math.sin(t * (lv ? 14 : 3) - i * 1.05)); }
    for (const tr of trains) { pose(tr); const vis = far < (LO ? 140 : 300) || !!me, open = tr.st.t < -1 ? 1 : 0; tr.up += (open - tr.up) * Math.min(1, dt * 5);
      for (let i = 0; i < CARS; i++) { const c = tr.cars[i]; c.g.visible = vis; const q = P.at(tr.s + carS(i), c.q); q.kh = P.KH[P.ix(Math.round((tr.s + carS(i) + P.s0) / P.st))]; if (!vis) continue; ax.set(q.sx, q.sy, q.sz); ay.set(q.ux, q.uy, q.uz); az.set(q.tx, q.ty, q.tz); c.g.position.set(q.x, q.y, q.z); c.g.quaternion.setFromRotationMatrix(mtx.makeBasis(ax, ay, az)); c.b.rotation.x = -tr.up * 1.15; }
      if (loud && (NEAR || far < 40)) { const q = tr.cars[2].q, d = Math.hypot(q.x - cam.x, q.y - cam.y, q.z - cam.z), v = clamp(1 - d / 95, 0, 1) * (me ? 1 : .55), s = tr.s, p = tr.ls ?? s, hit = x => p < x && s >= x && s - p < 30; if (v > .03) { if (hit(P.l0)) sfx.coGo(v); if (hit(topS + 6)) sfx.coWhee(v, tr.j); if (hit(topS + 150)) sfx.coWhee(v * .7, tr.j + 1); if (hit(P.brake + 4)) sfx.coBrake(v); } } tr.ls = tr.s; }
    if (lights.visible) { const f = trains.map(q => q.s / P.len); for (let i = 0; i < NL; i++) { const w = (i >> 1) / (NL / 2); let k = .3 + .3 * Math.sin(w * 90 - t * 5); for (const x of f) { let d = Math.abs(w - x); d = Math.min(d, 1 - d); if (d < .05) k += 1.1 * (1 - d / .05); } hue.setHSL((w * 14 - t * .12) % 1 + 1, .85, .62); k *= nk; lc[i * 3] = hue.r * k; lc[i * 3 + 1] = hue.g * k; lc[i * 3 + 2] = hue.b * k; } lg.attributes.color.needsUpdate = true; }
    // who is where
    const all = one; all.length = 0; if (NEAR) for (const o of list) { const a = now - o.c[0] * GAP; if (a > -CYCLEMAX && a < RIDE + STAY - 3) all.push(o); } if (me) all.push(me); const by = seats(all), on = new Set();
    for (const o of all) { if (o.seat < 0) continue; let r = RID.get(o.key); if (r && !o.me && (r.lk !== o.lk || r.name !== o.name)) { /* only for new clothes or a new name: news from their phone comes all the time */ lose(o.key); r = null; } on.add(o.key); if (!r) { r = kitty(o); if (r) { r.lk = o.lk; r.name = o.name; } } if (!r) continue; const tr = trains[o.c[0] & 1], wait = o.c[0] > tr.st.n || (o.c[0] === tr.st.n && tr.st.t < -STAY + .5), d = Math.hypot(tr.cars[2].q.x - cam.x, tr.cars[2].q.z - cam.z); sit(r, o.seat, tr, dt, t, wait ? 0 : d, o.c[2], wait); r.av.g.visible = !(o.me && o.hide) && (o.me || d < (LO ? 110 : 190) || wait);
      if (r.tag) { r.av.g.getWorldPosition(wv); const e = Math.hypot(wv.x - cam.x, wv.y - cam.y, wv.z - cam.z), z = clamp(e / 14, .55, 3); r.tag.visible = r.av.g.visible && e < 130 && e > 2.2; r.av.head.getWorldPosition(wv); r.av.g.getWorldQuaternion(wq); r.tag.position.set(0, r.top + z * .3, 0).applyQuaternion(wq).add(wv); /* fixed to the head: it leans with the train, so it never swings away */ r.tag.scale.set(2.3 * z, .575 * z, 1); } }
    if (NEAR) for (const tr of trains) { const l = by.get(tr.st.n) || [], tk = new Set(l.map(o => o.seat)); let s = SEATS - 1; for (const o of cast[tr.j]) { while (s >= 0 && tk.has(s)) s--; if (s < 0) break; const d = Math.hypot(tr.cars[4].q.x - cam.x, tr.cars[4].q.z - cam.z); if (d > (LO ? 80 : 150)) { const r = RID.get(o.key); if (r) { r.av.g.visible = false; on.add(o.key); } s -= 1 + (o.i + tr.st.n) % 2; continue; } on.add(o.key); let r = RID.get(o.key); if (!r) r = kitty(o); if (r) { r.av.g.visible = true; const q = tr.cars[s >> 1].q; sit(r, s, tr, dt, t, d, tr.st.t > 0 && (q.ty < -.3 || (tr.s > P.l0 && tr.s < P.l1)), false); } s -= 1 + (o.i + tr.st.n) % 2; } }
    for (const k of [...RID.keys()]) if (!on.has(k)) lose(k);
    if (NEAR && (brdT += dt) > .25) { brdT = 0; const [x, z] = W(-19, 5); if (Math.hypot(x - cam.x, z - cam.z) < 80) drawBoard(); }
  }
  const CYCLEMAX = 70; setClockOnce();
  return { P, S, G, front: (x, z) => P.uv(x, z)[1] > DECK_V - .2, trains, RID, cast, update, face, side, gate, carS, seatX, FL, lights, seats, topS, get now() { return now; }, tick() { now = rideNow(); return now; }, get me() { return me; }, set me(v) { me = v; }, clear() { for (const k of [...RID.keys()]) lose(k); }, inner, busy: (n, list) => { const l = list.filter(o => rideOf(o) === n && now - o.c[0] * GAP < RIDE + STAY - 3); seats(l); return l; } };
}
let clocked = 0; function setClockOnce() { if (clocked++) return; setClock(); }
