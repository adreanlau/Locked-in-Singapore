// The edge of every map, drawn. Kitties can only walk inside the map, so wherever they have to stop there is something to see:
// a white fence with cat ears on open ground, striped barriers across a road, a rope with floats in the sea, a railing along the river.
import { THREE, PI, M } from './core.js';

const COL = { gardens: ['#ff8fbf', '#c9a8ff'], punggol: ['#4fc3d9', '#ffb08a'], amk: ['#ff8a8f', '#ffd04a'], ecp: ['#ff8fbf', '#5fd0c4'], changi: ['#8fa8ff', '#ffc46a'], poppiloo: ['#ff8fc4', '#a6b8ff'] };
// many coloured boxes, balls and flat shapes in one mesh
function kit() {
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Vector3();
  const add = (g, h, x, y, z, ry = 0, rx = 0) => { c.set(h); const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z), p = g.attributes.position, n = g.attributes.normal, o = pos.length / 3; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); q.fromBufferAttribute(n, i).transformDirection(m); pos.push(v.x, v.y, v.z); nor.push(q.x, q.y, q.z); col.push(c.r, c.g, c.b); } if (g.index) for (const i of g.index.array) idx.push(o + i); else for (let i = 0; i < p.count; i++) idx.push(o + i); };
  return { add, get n() { return pos.length; }, mesh(m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; pos.length = nor.length = col.length = idx.length = 0; return o; } };
}
const flat = (pts, d) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
const paint = () => M('#ffffff', { vertexColors: true, roughness: .6 });

// H: { Z, id, onRoad(x, z), skip(x, z): something solid already stands on this bit of the edge }
export function addEdge(H) {
  const { Z, id } = H, [c1, c2] = COL[id], mat = paint(), B = Z.bounds, G = new THREE.Group(); Z.group.add(G); (Z.venLit = Z.venLit || []);
  // one fence panel (3 m): two rails and five pickets, two of them with a pair of ears
  const PK = .26, picket = flat([[-PK / 2, .06], [PK / 2, .06], [PK / 2, .84], [0, .98], [-PK / 2, .84]], .07), ear = flat([[-.21, .06], [.21, .06], [.21, .92], [.17, 1.14], [.06, .99], [-.06, .99], [-.17, 1.14], [-.21, .92]], .08), post = new THREE.CylinderGeometry(.085, .1, 1.12, 8), knob = new THREE.SphereGeometry(.15, 10, 7), dot = new THREE.CircleGeometry(.052, 8), pad = new THREE.CircleGeometry(.085, 10);
  const line = (x0, z0, x1, z1, ry) => { // ry: the fence looks at the map
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), s = L / n, ux = (x1 - x0) / L, uz = (z1 - z0) / L, ox = Math.sin(ry), oz = Math.cos(ry), ra = Math.atan2(-uz, ux); let k = kit();
    const rail = new THREE.BoxGeometry(s, .1, .055), flush = () => { if (k.n) G.add(k.mesh(mat)); };
    for (let i = 0; i <= n; i++) { const x = x0 + ux * s * i, z = z0 + uz * s * i; k.add(post, i % 2 ? c1 : c2, x, .56, z); k.add(knob, '#ffffff', x, 1.2, z); if (i === n) break;
      const mx = x + ux * s / 2, mz = z + uz * s / 2; for (const h of [.3, .7]) k.add(rail, '#fff6fb', mx - ox * .05, h, mz - oz * .05, ra);
      const m = Math.max(3, Math.round(s / .56) - 1 | 1); for (let j = 0; j < m; j++) { const e = (j + 1) / (m + 1) * s, X = x + ux * e, Zz = z + uz * e, mid = j === (m >> 1); k.add(mid ? ear : picket, '#ffffff', X + ox * .02, 0, Zz + oz * .02, ry);
        if (mid) for (const f of [1, -1]) { const ax = X + ox * (.02 + f * .046), az = Zz + oz * (.02 + f * .046), a = f > 0 ? ry : ry + PI; k.add(pad, i % 2 ? c2 : c1, ax, .66, az, a); for (const [dx, dy] of [[-.105, .77], [-.036, .815], [.036, .815], [.105, .77]]) k.add(dot, i % 2 ? c2 : c1, ax + ux * dx, dy, az + uz * dx, a); } }
      if (i % 12 === 11) { flush(); k = kit(); } }
    flush(); };
  const bar = new THREE.BoxGeometry(1, 1, 1);
  const road = (x0, z0, x1, z1, ry) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.6)), s = L / n, ux = (x1 - x0) / L, uz = (z1 - z0) / L, ra = Math.atan2(-uz, ux), k = kit(), bx = (w, h, d, c, x, y, z) => { const g = bar.clone().scale(w, h, d); g.computeVertexNormals(); k.add(g, c, x, y, z, ra); };
    for (let i = 0; i < n; i++) { const cx = x0 + ux * s * (i + .5), cz = z0 + uz * s * (i + .5), w = s - .25, q = 6; for (let j = 0; j < q; j++) { const e = ((j + .5) / q - .5) * w; for (const h of [.86, .46]) bx(w / q, .26, .12, (j + (h > .6 ? 0 : 1)) % 2 ? '#ffffff' : '#ff6f86', cx + ux * e, h, cz + uz * e); } for (const e of [-1, 1]) { const px = cx + ux * e * (w / 2 - .3), pz = cz + uz * e * (w / 2 - .3); bx(.14, 1.02, .14, '#fff6fb', px, .53, pz); bx(.24, .1, .8, '#fff6fb', px, .06, pz); k.add(new THREE.SphereGeometry(.13, 10, 7), '#ffc24a', px, 1.16, pz); } } G.add(k.mesh(mat)); };
  const sea = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)), k = kit(), b = new THREE.SphereGeometry(.24, 12, 8), sm = new THREE.SphereGeometry(.15, 8, 6), ra = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i <= n; i++) { const f = i / n; k.add(i % 2 ? sm : b, i % 2 ? '#ffffff' : i % 4 ? c1 : c2, x0 + (x1 - x0) * f, .2, z0 + (z1 - z0) * f); if (i < n) k.add(new THREE.BoxGeometry(L / n, .05, .05), '#ffffff', x0 + (x1 - x0) * (f + .5 / n), .2, z0 + (z1 - z0) * (f + .5 / n), ra); } const o = k.mesh(mat); o.castShadow = false; G.add(o); };

  /* ---------- walk along every side of the map, the race track deck and the coaster platform ---------- */
  const R = [B, Z.apron, Z.apron2].filter(Boolean), inside = (x, z, me) => R.some(r => r !== me && x > r[0] - .01 && x < r[1] + .01 && z > r[2] - .01 && z < r[3] + .01), OUT = .14, ST = .25;
  for (const r of R) for (const [ax, az, bx, bz, nx, nz] of [[r[0], r[2], r[1], r[2], 0, -1], [r[0], r[3], r[1], r[3], 0, 1], [r[0], r[2], r[0], r[3], -1, 0], [r[1], r[2], r[1], r[3], 1, 0]]) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, ry = Math.atan2(-nx, -nz); let run = null; const end = () => { if (run && run.b - run.a > .5) { const p = [ax + ux * run.a + nx * OUT, az + uz * run.a + nz * OUT, ax + ux * run.b + nx * OUT, az + uz * run.b + nz * OUT, ry]; ({ fence: line, road, sea })[run.k](...p); } run = null; };
    for (let s = 0; s <= L + .001; s += ST) { const x = ax + ux * s, z = az + uz * s, k = inside(x + nx * .2, z + nz * .2, r) || (H.skip && H.skip(x, z, nx, nz, r)) ? '' : (H.sea && H.sea(x, z)) ? 'sea' : H.onRoad(x, z) ? 'road' : 'fence'; if (run && run.k !== k) { run.b = s; end(); } if (k && !run) run = { k, a: s, b: s }; if (run) run.b = s; } end(); }

  /* ---------- a railing along both banks of the river ---------- */
  for (const [x, z0, z1, side] of H.rails || []) { const k = kit(), L = z1 - z0, n = Math.round(L / 2.5), s = L / n, p = new THREE.CylinderGeometry(.06, .075, 1.0, 8), kb = new THREE.SphereGeometry(.12, 10, 7), rl = new THREE.BoxGeometry(.1, .09, L), th = new THREE.BoxGeometry(.05, .05, L), hd = flat([[-.2, .3], [.2, .3], [.24, .52], [.2, .8], [.1, .66], [-.1, .66], [-.2, .8], [-.24, .52]], .05);
    for (let i = 0; i <= n; i++) { const z = z0 + s * i; k.add(p, '#ffffff', x, .5, z); k.add(kb, i % 2 ? c1 : c2, x, 1.06, z); if (i < n && i % 2 === 0) k.add(hd, i % 4 ? c1 : c2, x, 0, z + s / 2, side * PI / 2); } k.add(rl, c1, x, .94, (z0 + z1) / 2); for (const h of [.25, .6]) k.add(th, '#ffffff', x, h, (z0 + z1) / 2); G.add(k.mesh(mat)); }
  return G;
}

// flower boxes between the pillars of a void deck (w x d metres, pillars every 4.6 m)
export function deckBoxes(w, d, col) {
  const k = kit(), z = d / 2 - .33, box = (W, D, c, x, zz, y, h) => k.add(new THREE.BoxGeometry(W, h, D), c, x, y + h / 2, zz), bush = new THREE.SphereGeometry(.36, 10, 7), fl = new THREE.SphereGeometry(.085, 7, 5), F = ['#ff8fbf', '#fff3a8', '#ffffff', '#c9a8ff']; let n = 0;
  const one = (x, zz, L, along) => { const W = along ? L : .62, D = along ? .62 : L; box(W, D, '#fff6f0', x, zz, 0, .5); box(W + .08, D + .08, col, x, zz, .5, .09); const m = Math.round(L / .5); for (let i = 0; i < m; i++) { const e = ((i + .5) / m - .5) * (L - .3), X = x + (along ? e : 0), Zz = zz + (along ? 0 : e); k.add(bush, i % 2 ? '#7cc98a' : '#93d89c', X, .72, Zz); k.add(fl, F[n++ % 4], X + (along ? .1 : (i % 2 ? .3 : -.3)), 1.0 - (along ? 0 : .12), Zz + (along ? (i % 2 ? .26 : -.26) : .1)); } };
  for (const e of [-1, 1]) { for (let i = -3; i < 3; i++) one((i + .5) * 4.6, e * z, 3.7, true); for (const q of [-1, 1]) one(e * (w / 2 - .33), q * 2.35, 4.4, false); }
  return k.mesh(paint());
}
// little paw cones round something parked: list of [x, z]
export function cones(list) { const k = kit(), c = new THREE.ConeGeometry(.24, .66, 12), b = new THREE.BoxGeometry(.56, .06, .56), r = new THREE.CylinderGeometry(.115, .165, .14, 12); for (const [x, z] of list) { k.add(b, '#ff9a4a', x, .04, z); k.add(c, '#ff9a4a', x, .4, z); k.add(r, '#ffffff', x, .4, z); } return k.mesh(paint()); }
