// Kitty cars: chubby sports cars with cat ears, a smiling kitty face on the bumper, paw prints,
// a paw spoiler and a glowing underglow. They drive on the left (like Singapore) along the long
// roads, U-turn at the far ends, keep a gap from the car in front, stop for kitties and scooters
// in their lane, and take turns at crossings with traffic lights. Each car is solid (blockedW).
import { THREE, PI } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const CAR_LIVERIES = [
  { body: '#ff8fc0', trim: '#ffd6e8', glow: '#ff4fb8' },   // pink
  { body: '#6fb0ff', trim: '#d6ecff', glow: '#4fd8ff' },   // blue
  { body: '#9a2a45', trim: '#f3c6d2', glow: '#ff4a6a' },   // maroon
  { body: '#f7f4fb', trim: '#ffd6e8', glow: '#c08aff' },   // white
];
// kitty taxis (Changi): Singapore taxi blue and yellow, with a glowing TAXI sign on the roof
export const TAXI_LIVERIES = [
  { body: '#3f8cff', trim: '#d9ebff', glow: '#5fd0ff', taxi: true },
  { body: '#ffcc33', trim: '#fff3c4', glow: '#ffb03a', taxi: true },
];
let TAXI_TX = null;
function taxiTex() {
  if (TAXI_TX) return TAXI_TX; const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
  g.fillStyle = '#fff6d6'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#ff6f9a'; g.font = '900 64px Nunito, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 128, 52);
  TAXI_TX = new THREE.CanvasTexture(c); TAXI_TX.colorSpace = THREE.SRGBColorSpace; return TAXI_TX;
}

/* ---------- shared textures (drawn once) ---------- */
let TX = null;
function textures() {
  if (TX) return TX;
  const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 512; const g = atlas.getContext('2d');
  // left half: the kitty face for the front bumper (transparent around it)
  g.clearRect(0, 0, 1024, 512);
  g.fillStyle = '#fffafc'; g.beginPath(); g.ellipse(256, 300, 240, 170, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,120,160,.45)'; for (const x of [96, 416]) { g.beginPath(); g.ellipse(x, 300, 50, 30, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#3a2433'; g.lineCap = 'round'; g.lineWidth = 16; for (const x of [160, 352]) { g.beginPath(); g.arc(x, 236, 46, PI * 1.12, PI * 1.88); g.stroke(); }
  g.fillStyle = '#ff6f9a'; g.beginPath(); g.moveTo(232, 262); g.quadraticCurveTo(256, 252, 280, 262); g.quadraticCurveTo(270, 288, 256, 290); g.quadraticCurveTo(242, 288, 232, 262); g.fill();
  g.fillStyle = '#8a1f3a'; g.beginPath(); g.moveTo(200, 304); g.quadraticCurveTo(256, 318, 312, 304); g.quadraticCurveTo(306, 384, 256, 390); g.quadraticCurveTo(206, 384, 200, 304); g.fill();
  g.fillStyle = '#ff8fae'; g.beginPath(); g.ellipse(256, 366, 34, 20, 0, 0, 7); g.fill();
  g.strokeStyle = '#3a2433'; g.lineWidth = 8; g.beginPath(); g.moveTo(256, 290); g.lineTo(256, 304); g.stroke();
  g.lineWidth = 6; for (const s of [-1, 1]) for (const [dy, ey] of [[-8, -24], [8, 6], [24, 36]]) { g.beginPath(); g.moveTo(256 + s * 130, 312 + dy); g.lineTo(256 + s * 230, 312 + ey); g.stroke(); }
  // right half: a white paw print
  const paw = (cx, cy, s) => { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, cy + 40 * s, 70 * s, 58 * s, 0, 0, 7); g.fill(); for (const [px, py] of [[-78, -30], [-30, -78], [30, -78], [78, -30]]) { g.beginPath(); g.ellipse(cx + px * s, cy + py * s, 28 * s, 36 * s, px * .006, 0, 7); g.fill(); } };
  paw(768, 270, 1.7);
  const at = new THREE.CanvasTexture(atlas); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 4;
  // wheel rim: five spokes and a paw hub, tinted per car
  const rim = document.createElement('canvas'); rim.width = rim.height = 256; const r = rim.getContext('2d');
  r.fillStyle = '#ffffff'; r.beginPath(); r.arc(128, 128, 124, 0, 7); r.fill(); r.fillStyle = '#3a3448'; r.beginPath(); r.arc(128, 128, 100, 0, 7); r.fill();
  r.fillStyle = '#ffffff'; for (let k = 0; k < 6; k++) { r.save(); r.translate(128, 128); r.rotate(k / 6 * PI * 2); r.beginPath(); r.moveTo(-14, -40); r.lineTo(14, -40); r.lineTo(9, -104); r.lineTo(-9, -104); r.fill(); r.restore(); }
  r.beginPath(); r.arc(128, 128, 44, 0, 7); r.fill(); r.fillStyle = '#ff6f9a'; r.beginPath(); r.ellipse(128, 138, 15, 12, 0, 0, 7); r.fill(); for (const [px, py] of [[-17, -6], [-6, -18], [6, -18], [17, -6]]) { r.beginPath(); r.arc(128 + px, 128 + py, 6, 0, 7); r.fill(); }
  const rt = new THREE.CanvasTexture(rim); rt.colorSpace = THREE.SRGBColorSpace;
  // underglow: a soft oval
  const gl = document.createElement('canvas'); gl.width = gl.height = 128; const q = gl.getContext('2d'); const gr = q.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.55, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = gr; q.fillRect(0, 0, 128, 128);
  const gt = new THREE.CanvasTexture(gl);
  TX = { atlas: at, rim: rt, glow: gt }; return TX;
}

/* ---------- one car: parts merged by material so a car costs about 8 draw calls ---------- */
const MATS = new Map();
function mats(L) {
  if (MATS.has(L.body)) return MATS.get(L.body);
  const T = textures();
  const m = {
    solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .12 }),
    lit: new THREE.MeshBasicMaterial({ vertexColors: true }),
    decal: new THREE.MeshStandardMaterial({ map: T.atlas, transparent: true, roughness: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    rim: new THREE.MeshStandardMaterial({ map: T.rim, color: L.trim, roughness: .3, metalness: .3 }),
    under: new THREE.MeshBasicMaterial({ map: T.glow, color: L.glow, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  for (const k in m) m[k].userData.keep = true;
  MATS.set(L.body, m); return m;
}
const tint = (geo, col) => { const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; };
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); geo.applyMatrix4(o.matrix); return geo; };
const uvHalf = (geo, right) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * .5 + (right ? .5 : 0)); return geo; };

export function makeKittyCar(L) {
  const M = mats(L), solid = [], lit = [], decal = [];
  const S = (geo, col, ...p) => solid.push(tint(at(geo, ...p), col)), Lt = (geo, col, ...p) => lit.push(tint(at(geo, ...p), col));
  // body: a rounded side profile, extruded across the width
  const sh = new THREE.Shape(); const P = [[-2.05, .3], [-2.12, .86], [-1.55, .98], [1.15, .94], [1.95, .7], [2.12, .5], [2.05, .3], [1.85, .2], [-1.85, .2]];
  sh.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) sh.lineTo(P[i][0], P[i][1]); sh.closePath();
  const body = new THREE.ExtrudeGeometry(sh, { depth: 1.56, bevelEnabled: true, bevelSize: .14, bevelThickness: .14, bevelSegments: 4, curveSegments: 6 });
  S(body, L.body, .78, 0, 0, 0, -PI / 2, 0);
  // cabin: glass bubble with a body-coloured roof
  const cs = new THREE.Shape(); cs.moveTo(-1.45, .92); cs.lineTo(-.75, 1.36); cs.lineTo(.35, 1.36); cs.lineTo(1.12, .92); cs.closePath();
  S(new THREE.ExtrudeGeometry(cs, { depth: 1.28, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 3 }), '#3a3458', .64, 0, 0, 0, -PI / 2, 0);
  S(new THREE.BoxGeometry(1.36, .07, 1.2), L.body, 0, 1.43, -.2);
  for (const x of [-.7, .7]) S(new THREE.BoxGeometry(.07, .5, .1), L.body, x, 1.18, -.27, -.5, 0, 0);
  // cat ears on the roof, with pink insides
  for (const s of [-1, 1]) { S(new THREE.ConeGeometry(.24, .46, 14), L.body, s * .42, 1.68, -.2, 0, 0, -s * .28, 1, 1, .5); S(new THREE.ConeGeometry(.15, .3, 12), '#ff9fbe', s * .41, 1.64, -.13, 0, 0, -s * .28, 1, 1, .3); }
  // dark grille and side skirts, mirrors, spoiler
  S(new THREE.BoxGeometry(1.3, .14, .1), '#2a2433', 0, .3, 2.13);
  for (const s of [-1, 1]) { S(new THREE.BoxGeometry(.08, .1, 2.6), L.trim, s * .93, .24, 0); S(new THREE.SphereGeometry(.1, 10, 8), L.body, s * .95, 1.0, .85, 0, 0, 0, 1.4, .8, 1); }
  for (const s of [-1, 1]) S(new THREE.BoxGeometry(.06, .3, .12), L.body, s * .55, 1.08, -1.85);
  S(new THREE.BoxGeometry(1.7, .06, .36), L.body, 0, 1.24, -1.9); for (const s of [-1, 1]) S(new THREE.BoxGeometry(.06, .3, .42), L.body, s * .86, 1.18, -1.9);
  // tyres (the rims spin separately)
  const W = [[-.86, 1.32], [.86, 1.32], [-.86, -1.32], [.86, -1.32]];
  for (const [x, z] of W) S(new THREE.CylinderGeometry(.38, .38, .3, 20), '#2a2632', x, .38, z, 0, 0, PI / 2);
  // headlights, tail lights and glowing sill strips
  for (const s of [-1, 1]) { Lt(new THREE.BoxGeometry(.46, .07, .08), '#ffffff', s * .56, .74, 1.98, 0, -s * .35, -s * .12); Lt(new THREE.BoxGeometry(.4, .08, .06), '#ff3a5a', s * .58, .8, -2.2); Lt(new THREE.BoxGeometry(.04, .04, 2.4), L.glow, s * .97, .19, 0); }
  // decals: kitty face on the front, paws on the doors and spoiler end plates
  decal.push(uvHalf(at(new THREE.PlaneGeometry(1.62, .98), 0, 1.0, 1.62, -PI / 2 + .3, 0, 0), false));
  for (const s of [-1, 1]) { decal.push(uvHalf(at(new THREE.PlaneGeometry(.55, .55), s * .95, .62, -.25, 0, s * PI / 2, 0), true)); decal.push(uvHalf(at(new THREE.PlaneGeometry(.3, .3), s * .9, 1.2, -1.9, 0, s * PI / 2, 0), true)); }
  const g = new THREE.Group(); g.userData.noCull = true;
  const add = (list, m, shadow) => { const geo = mergeGeometries(list.map(x => (x.index ? x.toNonIndexed() : x)), false); const me = new THREE.Mesh(geo, m); me.castShadow = !!shadow; g.add(me); return me; };
  add(solid, M.solid, true); add(lit, M.lit); add(decal.map(x => { x.deleteAttribute('color'); return x; }), M.decal);
  const un = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5), M.under); un.rotation.x = -PI / 2; un.position.y = .04; un.renderOrder = 3; g.add(un);
  const rims = []; for (const [x, z] of W) { const r = new THREE.Mesh(new THREE.CircleGeometry(.3, 20), M.rim); r.position.set(x + Math.sign(x) * .16, .38, z); r.rotation.y = Math.sign(x) * PI / 2; g.add(r); rims.push(r); }
  if (L.taxi) { // roof sign, behind the ears
    const sm = new THREE.MeshBasicMaterial({ map: taxiTex() }); sm.userData.keep = true; const bm = new THREE.MeshStandardMaterial({ color: L.trim, roughness: .4 }); bm.userData.keep = true;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(.62, .24, .26), [bm, bm, bm, bm, sm, sm]); sign.position.set(0, 1.58, -.66); g.add(sign);
  }
  g.scale.setScalar(1.12);
  return { g, rims };
}

/* ---------- traffic ---------- */
// roads: Z.paths entries with kind 'road' at least 100 m long. Each becomes a loop: keep-left lane out,
// a U-turn, the other lane back. Where two such roads cross, traffic lights take turns.
export function addCars(Z, opt = {}) {
  const long = (Z.paths || []).filter(p => p.kind === 'road' && Math.max(p.w, p.d) >= 100);
  if (!long.length) return;
  const b = Z.bounds, roads = [];
  for (const p of long) {
    const along = p.d >= p.w, ry = p.ry || 0, ux = along ? Math.sin(ry) : Math.cos(ry), uz = along ? Math.cos(ry) : -Math.sin(ry);
    const L = Math.max(p.w, p.d), Wd = Math.min(p.w, p.d), o = Math.max(1.25, Wd / 4);
    // keep the loop inside the zone
    let a0 = -L / 2 + o + 2, a1 = L / 2 - o - 2; const inB = s => { const x = p.x + ux * s, z = p.z + uz * s; return !(opt.keepOff && opt.keepOff(x, z)) && x > b[0] + o + 2.5 && x < b[1] - o - 2.5 && z > b[2] + o + 2.5 && z < b[3] - o - 2.5; }; // (they turn round before the barriers at the edge)
    while (a1 > a0 && !inB(a1)) a1 -= 2; while (a0 < a1 && !inB(a0)) a0 += 2;
    const len = a1 - a0; if (len < 40) continue;
    roads.push({ p, ux, uz, lx: uz, lz: -ux, o, a0, a1, len, loop: 2 * len + 2 * PI * o, cars: [], cross: [] });
  }
  // crossings between roads: centre-line intersections inside both
  const X = [];
  for (let i = 0; i < roads.length; i++) for (let j = i + 1; j < roads.length; j++) {
    const A = roads[i], B = roads[j], den = A.ux * B.uz - A.uz * B.ux; if (Math.abs(den) < .3) continue;
    const dx = B.p.x - A.p.x, dz = B.p.z - A.p.z, sa = (dx * B.uz - dz * B.ux) / den, sb = (dx * A.uz - dz * A.ux) / den;
    if (sa < A.a0 || sa > A.a1 || sb < B.a0 || sb > B.a1) continue;
    const half = Math.max(Math.min(A.p.w, A.p.d), Math.min(B.p.w, B.p.d)) / 2 + 1;
    const c = { x: A.p.x + A.ux * sa, z: A.p.z + A.uz * sa, half, roads: [A, B], phase: 0 };
    A.cross.push({ s: sa, c, me: 0 }); B.cross.push({ s: sb, c, me: 1 }); X.push(c);
  }
  // traffic lights at each crossing (one pole per corner)
  for (const c of X) {
    c.lamps = [];
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const pg = new THREE.Group(); pg.position.set(c.x + sx * (c.half + .6), 0, c.z + sz * (c.half + .6)); Z.group.add(pg);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 3.2, 10), new THREE.MeshStandardMaterial({ color: '#5a5f70', roughness: .5, metalness: .4 })); pole.position.y = 1.6; pg.add(pole);
      const hd = new THREE.Mesh(new THREE.BoxGeometry(.36, .95, .3), new THREE.MeshStandardMaterial({ color: '#2a2a33', roughness: .5 })); hd.position.y = 3.4; pg.add(hd);
      const ls = ['#ff3a3a', '#ffc83a', '#3aff7a'].map((col, k) => { const m = new THREE.MeshBasicMaterial({ color: col }); const l = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), m); l.position.set(0, 3.7 - k * .3, .16); pg.add(l); const l2 = l.clone(); l2.position.z = -.16; pg.add(l2); return m; });
      c.lamps.push({ ls, road: (sx * sz > 0) ? 0 : 1, base: ls.map(m => m.color.clone()) });
    }
  }
  // zebra crossings with traffic lights on each long road (cars stop on red, kitties cross on the green man)
  const P = [], white = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const poleM = new THREE.MeshStandardMaterial({ color: '#5a5f70', roughness: .5, metalness: .4 }), headM = new THREE.MeshStandardMaterial({ color: '#2a2a33', roughness: .5 });
  const poleG = new THREE.CylinderGeometry(.08, .1, 3.2, 10), headG = new THREE.BoxGeometry(.36, .95, .3), bulbG = new THREE.SphereGeometry(.1, 10, 8), pedG = new THREE.BoxGeometry(.3, .2, .2), pedHG = new THREE.BoxGeometry(.34, .5, .24);
  let pi = 0;
  for (const R of roads) {
    const { p, ux, uz, lx, lz } = R, Wd = Math.min(p.w, p.d), y = (p.y || .03) + .003, ry = Math.atan2(ux, uz);
    const n = Math.max(1, Math.min(2, Math.floor(R.len / 70))), want = [];
    for (const [x, z] of Z.pedAt || []) { const dx = x - p.x, dz = z - p.z, a = dx * ux + dz * uz; if (Math.abs(dx * lx + dz * lz) < Wd / 2 + 1 && a > R.a0 + 12 && a < R.a1 - 12) want.push(a); }
    for (let k = 0; k < n; k++) want.push(R.a0 + R.len * (k + 1) / (n + 1));
    for (const s of want) {
      if (R.cross.some(c => Math.abs(c.s - s) < 18)) continue;
      const cx = p.x + ux * s, cz = p.z + uz * s, half = 1.7;
      const c = { x: cx, z: cz, half, gap: 1.75, go: 0, amb: false, ped: true, off: (pi++ * 7.3) % 28, lamps: [], walk: [], wait: [] };
      // stripes (run along the road), and a stop line in front of each lane
      const bars = Math.max(3, Math.floor(Wd / 1.05));
      for (let b = 0; b < bars; b++) { const o = (b + .5) * Wd / bars - Wd / 2; const m = new THREE.Mesh(new THREE.PlaneGeometry(.55, half * 2), white); m.rotation.set(-PI / 2, 0, ry); m.position.set(cx + lx * o, y, cz + lz * o); m.receiveShadow = true; Z.group.add(m); }
      for (const d of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(Wd / 2 - .15, .4), white); m.rotation.set(-PI / 2, 0, ry); const a = s - d * (half + 1.1), o = d * Wd / 4; m.position.set(p.x + ux * a + lx * o, y, p.z + uz * a + lz * o); Z.group.add(m); }
      // one signal pole on each kerb, just before the crossing for the cars that come on that side
      for (const d of [1, -1]) {
        const a = s - d * (half + .55), o = d * (Wd / 2 + .45), px = p.x + ux * a + lx * o, pz = p.z + uz * a + lz * o;
        const g = new THREE.Group(); g.position.set(px, 0, pz); g.rotation.y = ry; Z.group.add(g);
        const pole = new THREE.Mesh(poleG, poleM); pole.position.y = 1.6; pole.castShadow = true; g.add(pole);
        const hd = new THREE.Mesh(headG, headM); hd.position.y = 3.4; g.add(hd);
        const ls = ['#ff3a3a', '#ffc83a', '#3aff7a'].map((col, i) => { const m = new THREE.MeshBasicMaterial({ color: col }); for (const fz of [.16, -.16]) { const l = new THREE.Mesh(bulbG, m); l.position.set(0, 3.7 - i * .3, fz); g.add(l); } return m; });
        c.lamps.push({ ls, base: ls.map(m => m.color.clone()) });
        // the kitty signal faces across the road: red kitty on top, green kitty below
        const ph = new THREE.Mesh(pedHG, headM); ph.position.y = 2.35; g.add(ph);
        const rm = new THREE.MeshBasicMaterial({ color: '#ff4040' }), gm = new THREE.MeshBasicMaterial({ color: '#40ff80' });
        const r1 = new THREE.Mesh(pedG, rm); r1.position.y = 2.47; g.add(r1); const g1 = new THREE.Mesh(pedG, gm); g1.position.y = 2.23; g.add(g1);
        c.wait.push({ m: rm, b: rm.color.clone() }); c.walk.push({ m: gm, b: gm.color.clone() });
        (Z.circs || (Z.circs = [])).push({ x: px, z: pz, r: .14 });
      }
      R.cross.push({ s, c, me: 0 }); P.push(c);
    }
  }
  Z.peds = P;
  // cars spread around each loop, liveries taking turns
  let li = opt.start || 0;
  const LIV = Z.taxis ? [TAXI_LIVERIES[0], CAR_LIVERIES[0], TAXI_LIVERIES[1], CAR_LIVERIES[3], TAXI_LIVERIES[0], CAR_LIVERIES[1], TAXI_LIVERIES[1]] : CAR_LIVERIES; if (Z.taxis) li = 0;
  for (const R of roads) { const n = Math.max(2, Math.min(5, Math.round(R.loop / 70))); for (let k = 0; k < n; k++) { const c = makeKittyCar(LIV[li++ % LIV.length]); Z.group.add(c.g); R.cars.push({ ...c, s: (k + .3) / n * R.loop, v: 0, R, box: null }); } }
  const all = roads.flatMap(R => R.cars); Z.cars = all; Z.carRoads = roads;
  // position on the loop: s -> point, heading, and how far along the road (for lights)
  const place = (R, s) => {
    s = ((s % R.loop) + R.loop) % R.loop; const { p, ux, uz, lx, lz, o, a0, len } = R;
    if (s < len) { const a = a0 + s; return { x: p.x + ux * a + lx * o, z: p.z + uz * a + lz * o, hx: ux, hz: uz, a, dir: 1 }; }
    s -= len; const arc = PI * o;
    if (s < arc) { const th = s / o, a = R.a1; const cx = p.x + ux * a, cz = p.z + uz * a; const x = cx + ux * Math.sin(th) * o + lx * Math.cos(th) * o, z = cz + uz * Math.sin(th) * o + lz * Math.cos(th) * o; return { x, z, hx: ux * Math.cos(th) - lx * Math.sin(th), hz: uz * Math.cos(th) - lz * Math.sin(th), a: null, dir: 0 }; }
    s -= arc;
    if (s < len) { const a = R.a1 - s; return { x: p.x + ux * a - lx * o, z: p.z + uz * a - lz * o, hx: -ux, hz: -uz, a, dir: -1 }; }
    s -= len; const th = s / o, a = a0, cx = p.x + ux * a, cz = p.z + uz * a; return { x: cx - ux * Math.sin(th) * o - lx * Math.cos(th) * o, z: cz - uz * Math.sin(th) * o - lz * Math.cos(th) * o, hx: -ux * Math.cos(th) + lx * Math.sin(th), hz: -uz * Math.cos(th) + lz * Math.sin(th), a: null, dir: 0 };
  };
  for (const c of all) { const q = place(c.R, c.s); c.q = q; c.g.position.set(q.x, 0, q.z); c.g.rotation.y = Math.atan2(q.hx, q.hz); c.jt = 0; c.hornAt = 0; c.pj = false; c.why = ''; }
  let beepAt = 0;
  const HW = 1.0 * 1.12, HD = 2.25 * 1.12, VMAX = opt.speed || 7.5;
  // people: everyone the cars stop for; the first nP of them are players (only players get honked at)
  Z.carTick = (dt, t, people, nP = people.length) => {
    // lights: 9 s green each way, 3 s all red between
    for (const c of X) { const ph = t % 24; c.go = ph < 9 ? 0 : ph < 12 ? -1 : ph < 21 ? 1 : -1; c.amber = (ph > 7.5 && ph < 9) ? 0 : (ph > 19.5 && ph < 21) ? 1 : -1;
      for (const l of c.lamps) { const green = c.go === l.road, amber = c.amber === l.road; l.ls[0].color.copy(l.base[0]).multiplyScalar(!green ? 1 : .15); l.ls[1].color.copy(l.base[1]).multiplyScalar(amber ? 1 : .15); l.ls[2].color.copy(l.base[2]).multiplyScalar(green && !amber ? 1 : .15); } }
    // zebra crossings: cars green 15 s, amber 2.5 s, red 10 s (the green kitty for walkers, blinking at the end)
    for (const c of P) { const ph = (t + c.off) % 27.5; c.go = ph < 17.5 ? 0 : -1; c.amb = ph >= 15 && ph < 17.5; const walk = ph >= 18 && ph < 27, blink = walk && ph > 24.5 && (ph * 3 % 1) < .5;
      for (const l of c.lamps) { const green = c.go === 0 && !c.amb; l.ls[0].color.copy(l.base[0]).multiplyScalar(c.go !== 0 ? 1 : .15); l.ls[1].color.copy(l.base[1]).multiplyScalar(c.amb ? 1 : .15); l.ls[2].color.copy(l.base[2]).multiplyScalar(green ? 1 : .15); }
      for (const w of c.walk) w.m.color.copy(w.b).multiplyScalar(walk && !blink ? 1 : .12); for (const w of c.wait) w.m.color.copy(w.b).multiplyScalar(walk ? .12 : 1);
      // the tick-tock of a crossing when it's your turn to walk (faster near the end), only when you're close by
      if (walk && Z.onBeep && t > beepAt && Z.px != null) { const d = Math.hypot(Z.px - c.x, Z.pz - c.z); if (d < 14) { Z.onBeep(1 - d / 14); beepAt = t + (ph > 24.5 ? .22 : .6); } } }
    for (const R of roads) {
      const cs = R.cars.slice().sort((a, b) => a.s - b.s);
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i], nx = cs[(i + 1) % cs.length]; let free = cs.length > 1 ? ((nx.s - c.s) % R.loop + R.loop) % R.loop : 1e9;
        let want = VMAX, why = ''; const q = c.q, lim = (v, w) => { if (v < want) { want = v; why = w; } };
        // keep a gap from the car in front
        if (free < 16) lim(Math.max(0, (free - 7) * 1.2), 'car');
        // people (kitties, scooters, other players) in the lane ahead
        let seen = false;
        for (let j = 0; j < people.length; j++) { const pp = people[j], dx = pp.x - q.x, dz = pp.z - q.z, ahead = dx * q.hx + dz * q.hz, side = Math.abs(dx * q.hz - dz * q.hx); if (ahead > -1 && ahead < 12 && side < 1.9) { if (j >= nP && ahead < HD && (side > HW + .1 || c.still > 4)) continue; // a town kitty right beside the car: drive on, or they wait for each other for ever
          lim(Math.max(0, (ahead - 3.6) * 1.1), j < nP ? 'p' : 'npc'); if (ahead > 2 && j < nP) seen = true; } }
        // red light: stop before the crossing (on amber, only if there's room to stop)
        if (q.a != null) for (const k of R.cross) { const toLine = (k.s - q.a) * q.dir - k.c.half - HD - (k.c.gap || .3); if ((k.c.go !== k.me || (k.c.amb && toLine > 5)) && toLine > -.5 && toLine < 14) lim(Math.max(0, toLine * 1.1), 'red');
          // keep the crossing clear: don't drive onto it unless there's room to get all the way past it
          else if (toLine > -.5 && toLine < 14 && cs.length > 1 && nx !== c && nx.v < 2.5) { const clear = (k.s - q.a) * q.dir + k.c.half + HD + .5; if (free - 6.5 < clear) lim(Math.max(0, toLine * 1.1), 'car'); } }
        // horns: a quick toot when someone steps out in front, then honking while they block the road
        // (cars stuck behind that car join in now and then; nobody honks at a red light)
        c.pj = why === 'p' || (why === 'car' && nx.pj && c.v < 1);
        c.jt = c.pj && c.v < .6 ? c.jt + dt : 0;
        if (Z.onHorn && t > c.hornAt) {
          if (seen && c.v > 3.5 && why === 'p') { Z.onHorn(c.g.position, 0); c.hornAt = t + 3 + Math.random() * 2; }
          else if (c.jt > (why === 'p' ? 1.5 : 3.5)) { Z.onHorn(c.g.position, why === 'p' ? 1 : 2); c.hornAt = t + (why === 'p' ? 2.2 + Math.random() * 2.5 : 4 + Math.random() * 5); }
        }
        c.v += (want - c.v) * Math.min(1, dt * (want < c.v ? 5 : 1.4)); if (c.v < .02) c.v = 0; c.still = c.v ? 0 : (c.still || 0) + dt;
        c.s = (c.s + c.v * dt) % R.loop; const n = place(R, c.s); c.q = n;
        c.g.position.set(n.x, 0, n.z); const ry = Math.atan2(n.hx, n.hz); c.g.rotation.y = ry;
        c.box = { x: n.x, z: n.z, c: Math.cos(ry), s: Math.sin(ry), hw: HW, hd: HD };
        for (const r of c.rims) r.rotation.x -= c.v * dt / .34;
      }
    }
  };
}
// a car bumped into someone at (p.x, p.z): slide them out to the side of the car (never leave them stuck inside it).
// free(x, z) says whether a spot is clear of walls and other things. Returns true if they were moved.
export function carPush(Z, p, r, free) {
  if (!Z.cars) return false; let moved = false;
  for (const c of Z.cars) {
    const o = c.box; if (!o) continue; const dx = p.x - o.x, dz = p.z - o.z; if (dx * dx + dz * dz > 16) continue;
    const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz)), d2 = (lx - qx) ** 2 + (lz - qz) ** 2;
    if (d2 >= r * r) continue;
    const toW = (ax, az) => [o.x + ax * o.c + az * o.s, o.z - ax * o.s + az * o.c];
    const tries = [];
    const sx = lx >= 0 ? 1 : -1, sz = lz >= 0 ? 1 : -1, m = r + .06;
    if (d2 > 1e-6 && (lx !== qx || lz !== qz)) { const d = Math.sqrt(d2), nx = (lx - qx) / d, nz = (lz - qz) / d; tries.push([qx + nx * m, qz + nz * m]); }
    tries.push([sx * (o.hw + m), lz], [-sx * (o.hw + m), lz], [lx, sz * (o.hd + m)], [lx, -sz * (o.hd + m)]);
    for (let e = .5; e <= 3; e += .5) for (const [ax, az] of [[sx, 0], [-sx, 0], [0, sz], [0, -sz], [sx, sz], [-sx, sz], [sx, -sz], [-sx, -sz]]) tries.push([ax ? ax * (o.hw + m + e) : lx, az ? az * (o.hd + m + e) : lz]);
    let done = false;
    for (const [ax, az] of tries) { const [wx, wz] = toW(ax, az); if (free(wx, wz) && !carBlocks(Z, wx, wz, r * .98)) { p.x = wx; p.z = wz; done = true; break; } }
    if (!done) { const [wx, wz] = toW(sx * (o.hw + m), lz); p.x = wx; p.z = wz; }
    moved = true;
  }
  return moved;
}
// is (x, z) inside any car (plus radius r)?
export function carBlocks(Z, x, z, r) {
  if (!Z.cars) return false;
  for (const c of Z.cars) { const o = c.box; if (!o) continue; const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 16) continue; const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, qx = Math.max(-o.hw, Math.min(o.hw, lx)), qz = Math.max(-o.hd, Math.min(o.hd, lz)); if ((lx - qx) ** 2 + (lz - qz) ** 2 < r * r) return true; }
  return false;
}
