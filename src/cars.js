// Kitty cars: chubby sports cars with cat ears, a smiling kitty face on the bumper, paw prints,
// a paw spoiler and a glowing underglow. They drive on the left (like Singapore) along the long
// roads, U-turn at the far ends, keep a gap from the car in front, stop for kitties and scooters
// in their lane, and take turns at crossings with traffic lights. Each car is solid (blockedW).
import { THREE, PI, softTex } from './core.js';
import { vehMesh, deeper } from './vehicles.js';

export const CAR_LIVERIES = [
  { body: '#ff8fc0', trim: '#ffd6e8', glow: '#ff4fb8' },   // pink
  { body: '#6fb0ff', trim: '#d6ecff', glow: '#4fd8ff' },   // blue
  { body: '#9a2a45', trim: '#f3c6d2', glow: '#ff4a6a' },   // maroon
  { body: '#f7f4fb', trim: '#ffd6e8', glow: '#c08aff', stripe: '#c3b2ea' },   // white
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

/* ---------- one car: a single model from Blender (see vehicles.js), four turning wheels and the glow under it ---------- */
const UNDER = new Map(); let GLOWT = null, SIGN = null;
const under = c => { if (!UNDER.has(c)) { GLOWT = GLOWT || softTex(128, [[0, 255, 255, 255, 1], [.55, 255, 255, 255, .45], [1, 255, 255, 255, 0]], { r0: 4 }); const m = new THREE.MeshBasicMaterial({ map: GLOWT, color: c, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending }); m.userData.keep = true; UNDER.set(c, m); } return UNDER.get(c); };
export function makeKittyCar(L) {
  const g = new THREE.Group(), skin = { paint: L.body, rose: L.stripe || deeper(L.body, .82), glow: L.glow }; g.userData.noCull = true; vehMesh([['car']], skin, g);
  const un = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5), under(L.glow)); un.rotation.x = -PI / 2; un.position.y = .04; un.renderOrder = 3; g.add(un);
  const rims = []; for (const [x, z] of [[-.86, 1.32], [.86, 1.32], [-.86, -1.32], [.86, -1.32]]) { const w = vehMesh([['wheel', 0, 0, 0, Math.sign(x) * .42, .38, .38]], skin, g); w.position.set(x, .38, z); rims.push(w); }
  if (L.taxi) { // the lit roof sign, between the ears
    if (!SIGN) { SIGN = new THREE.MeshBasicMaterial({ map: taxiTex() }); SIGN.userData.keep = true; }
    vehMesh([['taxisign']], skin, g); for (const e of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.7, .26), SIGN); p.position.set(0, 2.03, -.36 + e * .125); if (e < 0) p.rotation.y = PI; g.add(p); }
  }
  g.scale.setScalar(1.12); return { g, rims };
}

/* ---------- traffic ---------- */
// roads: Z.paths entries with kind 'road' at least 100 m long. Each becomes a loop: keep-left lane out,
// a U-turn, the other lane back. Where two such roads cross, traffic lights take turns.
const SIGSKIN = { paint: '#54467a', rose: '#cbb4ea' };  // the kitty traffic lights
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
      vehMesh([['signal']], SIGSKIN, pg);
      const ls = ['#ff3a3a', '#ffc83a', '#3aff7a'].map((col, k) => { const m = new THREE.MeshBasicMaterial({ color: col }); const l = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), m); l.position.set(0, 3.7 - k * .3, .16); pg.add(l); const l2 = l.clone(); l2.position.z = -.16; pg.add(l2); return m; });
      c.lamps.push({ ls, road: (sx * sz > 0) ? 0 : 1, base: ls.map(m => m.color.clone()) });
    }
  }
  // zebra crossings with traffic lights on each long road (cars stop on red, kitties cross on the green man)
  const P = [], white = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const bulbG = new THREE.SphereGeometry(.1, 10, 8), pedG = new THREE.CylinderGeometry(.078, .078, .54, 14).rotateZ(PI / 2);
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
        vehMesh([['signal2']], SIGSKIN, g);
        const ls = ['#ff3a3a', '#ffc83a', '#3aff7a'].map((col, i) => { const m = new THREE.MeshBasicMaterial({ color: col }); for (const fz of [.16, -.16]) { const l = new THREE.Mesh(bulbG, m); l.position.set(0, 3.7 - i * .3, fz); g.add(l); } return m; });
        c.lamps.push({ ls, base: ls.map(m => m.color.clone()) });
        // the kitty signal faces across the road: red kitty on top, green kitty below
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
    for (const c of P) { const ph = (t + c.off) % 27.5; c.go = ph < 17.5 ? 0 : -1; c.amb = ph >= 15 && ph < 17.5; const walk = ph >= 18 && ph < 27; c.ok = ph >= 18 && ph < 24.5; const blink = walk && ph > 24.5 && (ph * 3 % 1) < .5;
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
        for (const r of c.rims) r.rotation.x += c.v * dt / .43;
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
