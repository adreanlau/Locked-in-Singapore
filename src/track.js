// The real kart track, full size, as part of every map. It lies right beside the edge kitties can walk to: there is a
// viewing deck by the fence with benches, a big screen, and stands on the other side. Whoever is racing drives round it
// in a real kart, and everybody on the map can watch. When nobody races, a few kitties are out practising.
import { THREE, PI, M, mesh, TX, CTX, clamp, dispose, softTex } from './core.js';
import { buildCourse, bannerTex } from './course.js';
import { PLACE, kartPath } from './path.js';
import { makeKart, blob, KCOL, headlights } from './kart.js';
import { makeAvatar } from './avatar.js';
import { vert, newK, makeBot, botCast, nameTag, nth } from './race.js';
import { batchStatic, bakeColors } from './town.js';
import { rbox } from './props.js';
import { kit, paintSnow, paint, kittyHead, RAINBOW } from './poppiloo.js';
import { led, strip, archPts } from './led.js';
import { makeBoard } from './kartboard.js';
import * as P from './tex.js';

const checker = () => { const c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d'); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#6e4a66'; g.fillRect(i * 16, j * 16, 16, 16); } return c; };
// lay a big flat piece of ground really low, so it can never show through the road above it
export const low = m => { m.material.polygonOffsetFactor = -1; m.material.polygonOffsetUnits = -2; m.renderOrder = 0; };
// the trees outside the old edge that stand where the road, the deck or the stands will be go (called before the trees are joined into one mesh)
export function clearTrack(Z, id, town) {
  const B = Z.bounds, L = PLACE[id], path = kartPath(id); for (const g of [Z.treeG, Z.flowerG]) if (g) for (const o of [...g.children]) { const { x, z } = o.position; if ((!x && !z) || (x > B[0] && x < B[1] && z > B[2] && z < B[3])) continue; const u = (x - L.at[0]) * L.m[0] + (z - L.at[1]) * L.m[2], v = (x - L.at[0]) * L.n[0] + (z - L.at[1]) * L.n[1]; if ((u > L.deck[0] - 14 && u < L.deck[1] + 14 && v > -32 && v < 32) || path.find(x, z).dist < 20) g.remove(o); }
  // no tree right in front of the leaderboard
  const ED = Math.abs((L.n[0] ? L.at[0] : L.at[1]) - L.edge), hides = (x, z) => { const u = (x - L.at[0]) * L.m[0] + (z - L.at[1]) * L.m[2], v = (x - L.at[0]) * L.n[0] + (z - L.at[1]) * L.n[1]; return Math.abs(u - L.brd) < 6.5 && v > 12 && v < ED + 9; };
  for (const g of [Z.treeG, town]) if (g) for (const o of [...g.children]) { const { x, z } = o.position; if (!o.userData.leafy || !hides(x, z)) continue; g.remove(o); for (const k of ['circs', 'canopy']) { const l = Z[k] || [], i = l.findIndex(c => Math.hypot((c.x ?? c[0]) - x, (c.z ?? c[1]) - z) < .05); if (i >= 0) l.splice(i, 1); } }
}
// cars turn round well before the fence
export const offTrack = id => { const p = kartPath(id); return (x, z) => p.find(x, z).dist < 28; };
export function addTrack(H) {
  const { Z, id, addBox, addCirc, lamp, bench, patch, paving, onRoad } = H, L = PLACE[id], [ax, az] = L.at, [nx, nz] = L.n, LO = CTX.q === 'fast' || CTX.q === 'lite', B = Z.bounds;
  // u: metres along the start straight (the way the karts go), v: metres from the middle of the road towards the map
  const ux = L.m[0], uz = L.m[2], at = (u, v) => [ax + ux * u + nx * v, az + uz * u + nz * v], uv = (x, z) => [(x - ax) * ux + (z - az) * uz, (x - ax) * nx + (z - az) * nz];
  const side = ux * nz - uz * nx > 0 ? 1 : -1, [d0, d1] = L.deck, mid = (d0 + d1) / 2, ju = L.join ?? mid, gu = L.gate ?? ju, su = L.scr ?? ju, ED = Math.abs((nx ? ax : az) - L.edge), FE = 13.1, SL = L.stand || 21; // side: is the map on the right of the road? ED: from the road to the old edge of the map
  const inDeck = (x, z, r) => { const [u, v] = uv(x, z); return u > d0 - r && u < d1 + r && v > 12.5 && v < ED + 4; }, inStand = (x, z, r) => { const [u, v] = uv(x, z); return Math.abs(u - su) < 12 + SL + r && v < -12.5 && v > -26 - r; };
  const flat = (x, z, r) => (x > B[0] - r && x < B[1] + r && z > B[2] - r && z < B[3] + r) || inDeck(x, z, r) || inStand(x, z, r) || onRoad(x, z, r) || (Z.trackKeep || []).some(q => x > q[0] - r && x < q[1] + r && z > q[2] - r && z < q[3] + r);
  const C = buildCourse('kart', id, { world: { side, flat, cap: H.cap, mid: su, stand: SL, tint: L.tint } }), path = C.path, G = C.group; G.userData.noCull = true; Z.group.add(G);
  if (L.more) { const [w, d, x, z] = L.more, m = H.ground(L.tint), p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -PI / 2; p.position.set(x, -1.2, z); G.add(p); }

  /* ---------- the viewing deck ---------- */
  Z.apron = (([a, b], [c, d]) => [Math.min(a, c), Math.max(a, c), Math.min(b, d), Math.max(b, d)])(at(d0, FE), at(d1, ED + 3));
  { const [x, z] = at(mid, (FE - .4 + ED + 1) / 2), w = d1 - d0 + 1, d = ED + 1.4 - FE; const fl = patch(paving, x, z, nx ? d : w, nx ? w : d, nx ? [d / 5, w / 5] : [w / 5, d / 5]); fl.position.y = Z.paths[Z.paths.length - 1].y = .039; low(fl); }
  const face = Math.atan2(-nx, -nz), away = Math.atan2(nx, nz), g0 = new THREE.Group(); Z.group.add(g0); const T = C.T, MT = {}, mat = (c, o = {}) => MT[c] || (MT[c] = M(c, { roughness: .55, ...o })), W = mat('#ffffff');
  const cy = (a, b, h, m, x, y, z, p, s = 14) => mesh(new THREE.CylinderGeometry(a, b, h, s), m, x, y + h / 2, z, p), co = (r, h, m, x, y, z, p, s = 12) => mesh(new THREE.ConeGeometry(r, h, s), m, x, y + h / 2, z, p);
  for (let u = d0 + 6; u < d1 - 4; u += 7.5) if (Math.abs(u - ju) > 6.6) bench(...at(u, FE + 2.2), face); // (kitties can sit here and watch)
  for (let u = d0 + 2; u <= d1 - 1; u += 13) lamp(...at(Math.abs(u - gu) < 5.2 ? gu + (u < gu ? -5.2 : 5.2) : u, ED - 1)); for (const u of [d0 + 9, d1 - 7]) if (Math.abs(u - ju) > 5.5) lamp(...at(u, FE + .5));
  // the way in, with a banner
  { const [x, z] = at(gu, ED + .2), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = away; g0.add(g); const post = M('#ffffff', { map: TX(P.stripes(T.acc, '#ffffff', 8), 1, 6), roughness: .5 }); for (const e of [-1, 1]) { cy(.2, .24, 4.6, post, e * 3.6, 0, 0, g); mesh(new THREE.SphereGeometry(.34, 16, 12), mat(T.acc2), e * 3.6, 4.7, 0, g); const [px, pz] = at(gu + e * 3.6, ED + .2); addCirc(px, pz, .35); }
    rbox(7.2, 1.3, .3, .14, W, 0, 3.1, 0, g); const bm = M('#ffffff', { map: TX(bannerTex('RACE TRACK', T.acc, T.acc2, false)), roughness: .5 }); C.lit.push([bm, .75]); for (const e of [1, -1]) { const f = mesh(new THREE.PlaneGeometry(6.9, 1.06), bm, 0, 3.75, e * .165, g); if (e < 0) f.rotation.y = PI; f.castShadow = false; }
    for (const e of [-1, 1]) { const a = co(.62, .95, W, e * 2.3, 4.35, 0, g, 4); a.rotation.y = PI / 4; a.scale.z = .45; const b = co(.36, .6, mat('#ffb3cf'), e * 2.3, 4.38, .1, g, 4); b.rotation.y = PI / 4; b.scale.z = .4; } batchStatic(g); }
  // the way to the race: a carpet with arrows from the banner to a little start house. You walk in between a ticket counter
  // with a kitty behind it and a kart on show, under arches of light, and join on the shining ring at the end
  { const [x, z] = at(ju, FE + 3.5), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = away; g0.add(g); const ca = Math.cos(away), sa = Math.sin(away), loc = (X, Zz) => [x + X * ca + Zz * sa, z - X * sa + Zz * ca];
    const PS = paintSnow(.5), GL = paint(.4), b = kit(), l = kit(), Wh = '#fffafc', A1 = T.acc, A2 = T.acc2, dk = '#5b4460', half = (r, seg = 26) => new THREE.SphereGeometry(r, seg, 9, 0, PI * 2, 0, PI / 2); C.lit.push([PS, .42], [GL, 1.1]);
    for (const e of [-1, 1]) { const X = e * 3.05; // two round roofs on posts, with ears and a scalloped edge
      b.cyl(1.2, .1, '#ffe9f2', X, .05, 0, undefined, 36); for (const zz of [-1.75, 1.75]) { b.cyl(.1, 2.85, Wh, e * 2.05, 1.45, zz, undefined, 12); b.cyl(.1, 2.85, Wh, e * 4.05, 1.45, zz, undefined, 12); }
      b.add(half(1), A1, X, 2.86, 0, [0, 0, 0], [1.5, .82, 2.3]); b.add(half(1), '#fff1f6', X, 2.86, 0, [PI, 0, 0], [1.46, .1, 2.26]); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; b.ball(.2, i % 2 ? Wh : A2, X + Math.cos(a) * 1.46, 2.84, Math.sin(a) * 2.26, [1, .85, 1], undefined, 10); }
      for (const q of [-1, 1]) { b.cone(.36, .7, A1, X + q * .72, 3.68, .1, [0, 0, -q * .35], [1, 1, .5], 18); b.cone(.21, .44, '#ffb3cf', X + q * .715, 3.65, .22, [0, 0, -q * .35], [1, 1, .4], 14); } l.ball(.17, '#ffe08a', X, 3.78, 0, undefined, undefined, 16);
      b.box(.12, .95, 3.4, Wh, e * 4.05, .55, 0); for (let i = 0; i < 5; i++) b.ball(.13, RAINBOW[i], e * 4.12, .6, -1.3 + i * .65, [.4, 1, 1], undefined, 12); }
    // left: the ticket counter
    { const X = -3.05; b.box(1.86, .95, .62, A2, X, .5, 1.5); b.box(2.06, .12, .84, Wh, X, 1.03, 1.5); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) b.box(.155, .13, .02, (i + j) % 2 ? Wh : dk, X - .853 + i * .155, .2 + j * .13, 1.82); for (const [q, y] of [[-.13, .64], [.13, .64]]) b.ball(.17, '#ff8fb8', X + q, y + .04, 1.83, [1, 1, .3], undefined, 14); b.cone(.262, .32, '#ff8fb8', X, .52, 1.835, [PI, 0, 0], [1, 1, .22], 18);
      b.ball(.5, '#ffe3c4', X, 1.02, .55, [1, 1.05, .85], undefined, 22); kittyHead(b, X, 1.78, .55, .44, '#ffe3c4'); b.add(half(.5, 22), A1, X, 1.93, .53, [-.12, 0, 0], [1.08, .72, .95]); b.torus(.5, .05, Wh, X, 1.95, .53, [PI / 2 - .12, 0, 0], undefined, [1.08, .95, 1], 8, 30); b.box(.14, .06, .5, Wh, X, 2.27, .5, [-.12, 0, 0]); // the kitty in a racing cap
      for (const e of [-1, 1]) b.ball(.14, '#fff3e4', X + e * .4, 1.12, 1.1, [1, .8, 1.2], undefined, 14); b.box(.42, .02, .26, '#ffe08a', X + .62, 1.1, 1.62, [0, .3, 0]); b.box(.42, .02, .26, '#ff9fc4', X + .6, 1.115, 1.6, [0, -.1, 0]); l.ball(.12, '#fff0bd', X - .78, 1.32, 1.5, undefined, undefined, 14); b.cyl(.03, .2, '#ffd24a', X - .78, 1.15, 1.5, undefined, 8); }
    // the arches over the passage, white with a rainbow of light running round; the last posts carry the start lights
    for (const zz of [-1.75, 0, 1.75]) b.tube(archPts(1.95, 1.62, zz), .11, Wh, 10, false, 48); const RL = led(Z, { rain: 1, n: 1.6, s: .35 }); for (const zz of [-1.75, 0, 1.75]) { strip(archPts(1.95, 1.62, zz + .11), .05, RL, g, { seg: 60 }); if (zz < 0) strip(archPts(1.95, 1.62, zz - .11), .05, RL, g, { seg: 60 }); }
    b.box(.3, .96, .2, dk, 2.05, 2.15, 1.98); for (const [y, c] of [[2.45, '#ff5c6c'], [2.15, '#ffc93a'], [1.85, '#4fe08a']]) l.ball(.12, c, 2.05, y, 2.08, [1, 1, .6], undefined, 14);
    b.mesh(PS, g).userData.live = true; l.mesh(GL, g).userData.live = true;
    // the sign over it, readable from both sides
    rbox(5.7, 1.3, .3, .14, W, 0, 3.92, 1.95, g); for (const [t, e] of [['RACE HERE', 1], ['KITTY KART', -1]]) { const m = M('#ffffff', { map: TX(bannerTex(t, T.acc, T.acc2)), roughness: .5 }), f = mesh(new THREE.PlaneGeometry(5.4, 1.06), m, 0, 4.57, 1.95 + e * .165, g); if (e < 0) f.rotation.y = PI; f.castShadow = false; C.lit.push([m, .85]); }
    // flags, the chequered floor and the ring to stand on
    const fm = M('#ffffff', { map: TX(checker()), side: THREE.DoubleSide, roughness: .7 }); for (const e of [-1, 1]) { cy(.045, .055, 2.6, W, e * 4.05, 2.7, 1.75, g, 10); mesh(new THREE.SphereGeometry(.1, 12, 8), mat(T.acc2), e * 4.05, 5.32, 1.75, g); mesh(new THREE.PlaneGeometry(1.1, .74), fm, e * 4.63, 4.9, 1.75, g); }
    const flat2 = (w, d, m, y, zz, ro) => { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6; const f = mesh(new THREE.PlaneGeometry(w, d), m, 0, y, zz, g); f.rotation.x = -PI / 2; f.castShadow = false; f.renderOrder = ro; return f; };
    const kt = TX(checker()); kt.repeat.set(1, 2); flat2(3.5, 4.7, M('#ffffff', { map: kt, roughness: .75 }), .065, 0, 1); batchStatic(g);
    const rg = Array.from({ length: 36 }, (_, i) => [Math.cos(i / 36 * PI * 2) * 1.3, .09, -.5 + Math.sin(i / 36 * PI * 2) * 1.3]); strip(rg, .055, RL, g, { closed: true, seg: 72 });
    { const pl = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshBasicMaterial({ map: softTex(64, [[0, 255, 214, 236, .8], [.45, 255, 200, 226, .4], [1, 255, 190, 220, 0]], { r0: 2 }), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); pl.rotation.x = -PI / 2; pl.position.set(0, .1, 1.4); pl.renderOrder = 3; pl.visible = false; g.add(pl); (Z.venGlow = Z.venGlow || []).push(pl); }
    // right: a kart on show
    { const v = makeKart(id.length % KCOL.length); for (const w of v.wh) bakeColors(w.sp, { maps: true }); bakeColors(v.body, { rough: .4 }); v.g.position.set(3.05, .1, -.1); v.g.rotation.y = .5; v.g.scale.setScalar(.86); v.g.userData.noSnow = true; v.g.userData.live = true; g.add(v.g); }
    addBox(...loc(-3.05, 0), 2.2, 3.8, away); addBox(...loc(3.05, 0), 2.2, 3.8, away); const [sx, sz] = loc(0, -.5); Z.spots.push({ kind: 'kart', x: sx, z: sz, cx: sx, cz: sz, r: 1.7, ry: away, nm: 'Race track' });
    // the carpet
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const q = c.getContext('2d'); q.fillStyle = '#fff6fb'; q.fillRect(0, 0, 256, 256); q.fillStyle = A2; q.fillRect(14, 0, 228, 256); q.fillStyle = A1; q.fillRect(30, 0, 196, 256); q.strokeStyle = '#ffffff'; q.lineWidth = 30; q.lineCap = q.lineJoin = 'round'; for (const y of [70, 198]) { q.beginPath(); q.moveTo(80, y + 34); q.lineTo(128, y - 18); q.lineTo(176, y + 34); q.stroke(); }
    const cm = M('#ffffff', { map: TX(c), roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 }); C.lit.push([cm, .3]); const cv = new THREE.CubicBezierCurve3(...[[gu, ED + .6], [gu, 19.2], [ju, 26.6], [ju, 18.8]].map(p => { const [a, d] = at(...p); return new THREE.Vector3(a, 0, d); }));
    const n = 90, len = cv.getLength(), P0 = [], U0 = [], I0 = []; for (let i = 0; i <= n; i++) { const p = cv.getPointAt(i / n), t = cv.getTangentAt(i / n), k = (n - i) / n * len / 3; for (let e = -2; e <= 2; e++) { P0.push(p.x - t.z * e * .75, .058, p.z + t.x * e * .75); U0.push((e + 2) / 4, -k); } if (i < n) for (let e = 0; e < 4; e++) { const a = i * 5 + e; I0.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(U0, 2)); cg.setIndex(I0); cg.computeVertexNormals(); if (cg.attributes.normal.getY(0) < 0) { cg.setIndex(I0.map((v, i) => I0[i - i % 3 + 2 - i % 3])); cg.computeVertexNormals(); } const cr = new THREE.Mesh(cg, cm); cr.receiveShadow = true; cr.renderOrder = 1; cr.userData.live = true; g0.add(cr); }

  // the leaderboard: the fastest players of this track, next to the way in
  const board = (([x, z]) => makeBoard({ Z, x, z, ry: away, acc: T.acc, acc2: T.acc2, track: C.name, lit: C.lit, parent: g0, addBox }))(at(L.brd, ED - 4.6));
  // a town road that used to run on: striped barriers and cones close it off
  if (L.stop) { const [u, v, wd] = L.stop, [x, z] = at(u, v), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = away; g0.add(g); const sm = M('#ffffff', { map: TX(P.stripes(T.acc, '#ffffff', 10)), roughness: .55 }), n = Math.round(wd / 3.3), bw = wd / n;
    for (let i = 0; i < n; i++) { const X = (i + .5) * bw - wd / 2; rbox(bw - .35, .55, .16, .07, sm, X, .62, 0, g); for (const e of [-1, 1]) { rbox(.16, 1.2, .16, .05, W, X + e * (bw / 2 - .45), 0, 0, g); rbox(.2, .1, .9, .04, W, X + e * (bw / 2 - .45), 0, 0, g); } mesh(new THREE.SphereGeometry(.13, 12, 8), mat(T.acc2), X, 1.28, 0, g); }
    for (const X of [-wd / 2 + .5, -wd / 6, wd / 6, wd / 2 - .5]) { co(.26, .72, mat('#ff8a4c'), X, .06, 1.7, g); cy(.36, .36, .07, mat('#ff8a4c'), X, 0, 1.7, g); cy(.13, .18, .14, W, X, .3, 1.7, g); } batchStatic(g); }

  /* ---------- the stands and the big screen on the other side ---------- */
  const st = new THREE.Group(); G.add(st); const aw = M('#ffffff', { map: TX(P.stripes(T.acc, '#ffffff', 14)), roughness: .65, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const [x, z] = at(su + s * (9 + SL / 2), -14.15), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = away; st.add(g); // (faces the road)
    rbox(SL, .45, 1.3, .1, mat('#fff1f6'), 0, 0, -1.1, g); rbox(SL, 2.4, .3, .1, mat(T.acc2), 0, 0, -2.4, g); for (const e of [-1, 0, 1]) cy(.12, .14, 5, W, e * (SL / 2 - .7), 0, -2.2, g, 10);
    const r = mesh(new THREE.PlaneGeometry(SL + .6, 4.6), aw, 0, 5.05, -.7, g); r.rotation.x = -PI / 2 + .16; rbox(SL + .6, .3, .14, .06, W, 0, 5.25, 1.55, g); for (let i = 0; i < SL / 1.8 | 0; i++) { const c = mesh(new THREE.SphereGeometry(.12, 8, 6), mat(['#ff7fb0', '#ffd84a', '#7ed8a0', '#6fc4ff', '#b893f5'][i % 5]), -SL / 2 + .9 + i * 1.8, 5.1, 1.6, g); c.castShadow = false; } }
  for (const m of Object.values(MT)) C.lit.push([m, .22]); C.lit.push([aw, .3]);
  const sc = document.createElement('canvas'); sc.width = 640; sc.height = 400; const sg = sc.getContext('2d'), sT = TX(sc), scr = new THREE.MeshBasicMaterial({ map: sT, toneMapped: false });
  { const [x, z] = at(su, -17), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = away; G.add(g); const s2 = new THREE.Group(); g.add(s2); for (const e of [-1, 1]) { cy(.3, .4, 4.4, W, e * 4.2, 0, -.2, s2); const a = co(1.4, 2.2, mat(T.acc), e * 3.9, 11, 0, s2, 4); a.rotation.y = PI / 4; a.scale.z = .4; const b = co(.8, 1.3, mat('#ffb3cf'), e * 3.9, 11, .22, s2, 4); b.rotation.y = PI / 4; b.scale.z = .3; } rbox(12, 7.8, .6, .35, mat(T.acc), 0, 3.6, 0, s2); batchStatic(s2); const f = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 7), scr); f.position.set(0, 7.5, .33); g.add(f); }
  batchStatic(st); batchStatic(g0);
  // tall lights round the track
  { const heads = [], pole = new THREE.CylinderGeometry(.13, .2, 9, 8), arm = new THREE.BoxGeometry(.5, .3, 1.7), N = Math.round(path.len / 58), pm = mat('#ffffff'), hm = new THREE.MeshStandardMaterial({ color: '#fffdf4', emissive: '#ffe9b8', emissiveIntensity: 0 }), g = new THREE.Group(), hg = new THREE.Group(); G.add(g, hg); C.lit.push([hm, 2.2]);
    for (let i = 0; i < N; i++) { const s = (i + .5) / N * path.len, sd = i % 2 ? 1 : -1, o = path.side(s, sd * (path.half + 6.2)), q = path.at(s); if (C.near(o.x, o.z) < path.half + 5.6 || inDeck(o.x, o.z, 1)) continue; const y = Math.min(q.y, C.groundY(o.x, o.z)) - .5, p = new THREE.Mesh(pole, pm); p.position.set(o.x, y + 4.5, o.z); g.add(p); const h = new THREE.Mesh(arm, hm); h.position.set(o.x + q.tz * sd * .7, y + 9, o.z - q.tx * sd * .7); h.rotation.set(0, q.ang + PI / 2, 0); hg.add(h); heads.push(h); } batchStatic(g); batchStatic(hg); hg.traverse(o => { o.castShadow = false; }); }
  // after dark the whole track is lit up, so you can always see the road
  for (const [m, n] of C.lit) { if (!m.emissive) continue; m.userData.keep = false; if (!m.emissive.getHex()) { m.emissive.set('#ffffff').multiply(m.color); if (m.map) m.emissiveMap = m.map; m.emissiveIntensity = 0; m.needsUpdate = true; } (Z.venLit = Z.venLit || []).push([m, m.emissiveIntensity, Math.max(m.emissiveIntensity, n)]); }

  /* ---------- the big screen ---------- */
  let shown = '';
  const tb = [1e9, -1e9, 1e9, -1e9]; for (let i = 0; i < path.n; i++) { const [u, v] = uv(path.X[i], path.Z[i]); tb[0] = Math.min(tb[0], u); tb[1] = Math.max(tb[1], u); tb[2] = Math.min(tb[2], v); tb[3] = Math.max(tb[3], v); }
  function screen(title, rows, foot = '') {
    const key = JSON.stringify([title, rows, foot]); if (key === shown) return; shown = key; const g = sg; g.fillStyle = '#fff5fa'; g.fillRect(0, 0, 640, 400); g.fillStyle = T.acc; g.fillRect(0, 0, 640, 74); g.fillStyle = '#fff'; g.font = '700 44px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 320, 40, 600);
    rows.slice(0, 6).forEach((r, i) => { const y = 102 + i * 50; g.fillStyle = r.me ? '#fff0b8' : '#ffffff'; g.beginPath(); g.roundRect(16, y - 22, 608, 44, 20); g.fill(); g.textAlign = 'left'; g.fillStyle = ['#ffb400', '#9aa6bd', '#d18a4e'][i] || '#c79ab6'; g.font = '700 32px Fredoka, Nunito, sans-serif'; g.fillText(nth(i + 1), 32, y + 2); g.fillStyle = r.col; g.beginPath(); g.arc(126, y, 13, 0, 7); g.fill(); g.fillStyle = '#5b3550'; g.font = '800 30px Nunito, sans-serif'; g.fillText(r.name, 154, y + 2, 300); g.textAlign = 'right'; g.fillStyle = '#9b6f8c'; g.fillText(r.t || '', 608, y + 2, 150); });
    if (!rows.length) { // nobody races: the shape of the track, and what to do
      const k = Math.min(560 / (tb[1] - tb[0]), 236 / (tb[3] - tb[2])), px = u => 320 + (u - (tb[0] + tb[1]) / 2) * k, py = v => 208 - (v - (tb[2] + tb[3]) / 2) * k; g.lineJoin = 'round'; for (const [w, c] of [[24, '#ffffff'], [16, T.acc2], [2, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < path.n; i += 4) { const [u, v] = uv(path.X[i], path.Z[i]); i ? g.lineTo(px(u), py(v)) : g.moveTo(px(u), py(v)); } g.closePath(); g.stroke(); }
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#6e4a66'; g.fillRect(px(0) - 6 + (i % 2) * 6, py(0) - 14 + (i >> 1) * 7, 6, 7); g.fillStyle = i % 2 ? '#6e4a66' : '#fff'; g.fillRect(px(0) - (i % 2) * 6, py(0) - 14 + (i >> 1) * 7, 6, 7); } }
    if (foot) { g.textAlign = 'center'; g.fillStyle = '#ff5c96'; g.font = '700 34px Fredoka, Nunito, sans-serif'; g.fillText(foot, 320, 366, 600); } sT.needsUpdate = true;
  }
  C.screen = screen; screen(C.name, [], '3 laps · Come and race!');

  /* ---------- the karts you see from the map ---------- */
  const KARTS = new Map(), LEN = path.len, MAX = LO ? 6 : 9; let own = false, scT = 9, made = 0;
  function add(key, name, look, ci, prog, d) { if (made || KARTS.size >= MAX) return null; made = 1; const g = new THREE.Group(); g.rotation.order = 'YXZ'; const veh = makeKart(ci), av = makeAvatar(look || {}, { shells: 0, lowShells: 6 }); for (const w of veh.wh) bakeColors(w.sp, { maps: true }); bakeColors(veh.body, { rough: .4 }); g.add(veh.g); av.seated = true; av.seatK = 1; av.g.position.copy(veh.seat); av.g.scale.setScalar(.94); veh.body.add(av.g); if (av.simple) av.simple(true, true);
    const sh = blob(1.45, .24), tg = nameTag(name, KCOL[ci % KCOL.length][0]); G.add(g, sh, tg); const k = newK(path, prog, d), r = { key, name, ci, g, veh, av, sh, tg, k, col: KCOL[ci % KCOL.length][0], tp: { p: prog, d, v: 0, f: 0, at: 0 }, pit: 0 }; if (LO) g.traverse(o => { o.castShadow = false; }); g.userData.noSnow = true; KARTS.set(key, r); return r; }
  function drop(key) { const r = KARTS.get(key); if (!r) return; KARTS.delete(key); G.remove(r.g, r.sh, r.tg); dispose(r.g); dispose(r.tg); dispose(r.sh); }
  function move(r, dt, t, cam) {
    const k = r.k, now = performance.now(), age = Math.min(3, (now - r.tp.at) / 1000), want = r.tp.p + r.tp.v * age, er = want - k.prog, od = k.d; k.v = r.tp.v; k.prog += Math.abs(er) > 60 ? er : (age < 3 ? r.tp.v : 0) * dt + er * (1 - Math.exp(-2.6 * dt)); k.d += (r.tp.d - k.d) * (1 - Math.exp(-3 * dt)); k.boost = r.tp.f & 1; k.dr = r.tp.f & 2 ? (r.tp.f & 4 ? 1 : -1) : 0;
    k.s = path.norm(k.prog); const q = path.side(k.s, k.d, k.o || (k.o = {})); k.x = q.x; k.z = q.z; const hh = path.h(k.s, k.d); if (Math.abs(k.y - hh) > 2.5) { k.y = hh; k.air = false; k.gv = 0; } vert(k, hh, dt); const lat = clamp((k.d - od) / Math.max(dt, .004) / Math.max(4, k.v), -.6, .6); k.rel = (k.rel || 0) + (-lat - (k.rel || 0)) * Math.min(1, dt * 6); k.a = q.ang + k.rel; k.st = clamp(lat * 2 - q.k * 9, -1, 1);
    const dist = Math.hypot(k.x - cam.x, k.z - cam.z), see = dist < (LO ? (r.bot ? 95 : 150) : r.bot ? 170 : 260); r.g.visible = r.sh.visible = see; r.tg.visible = see && !r.bot && dist < 120; if (!see) return;
    const slope = (path.at(k.s + 1.2, r.q1 || (r.q1 = {})).y - path.at(k.s - 1.2, r.q2 || (r.q2 = {})).y) / 2.4; r.pit += ((k.air ? clamp(-k.vy * .035, -.3, .3) : -Math.atan(slope) * Math.cos(k.rel)) - r.pit) * Math.min(1, dt * 12); r.slip = (r.slip || 0) + ((k.dr ? -k.dr * .5 : 0) - (r.slip || 0)) * Math.min(1, dt * 7); r.g.position.set(k.x, k.y, k.z); r.g.rotation.set(r.pit, k.a + r.slip, 0);
    const h = path.h(k.s, k.d); r.sh.position.set(k.x, h + .07, k.z); r.sh.rotation.set(-PI / 2 - Math.atan(slope), k.a, 0); if (dist < 90) { const av = r.av; av.anim(0, dt, true); av.armL.rotation.set(-1.32 + k.st * .22, 0, .1); av.armR.rotation.set(-1.32 - k.st * .22, 0, -.1); av.legL.rotation.x = av.legR.rotation.x = -1.35; av.head.rotation.set(0, -k.st * .32, -k.st * .1); if (k.v < .5) { av.armR.rotation.x = -2.7; av.armR.rotation.z = .3 + Math.sin(t * 6 + r.ci) * .35; } r.veh.anim(dt, k.v, k.st, k.boost, k.dr, t + r.ci); }
    if (r.tg.visible) { const z = clamp(dist / 15, 1, 3.2); r.tg.position.set(k.x, k.y + 2.7 + z * .2, k.z); r.tg.scale.set(2.5 * z, .625 * z, 1); }
  }
  // kitties out practising: worked out from the clock, so everyone sees the same
  const PR = botCast(id.length * 7 + 3, 3).slice(0, LO ? 2 : 3).map((b, i) => { const ai = makeBot(C, i + 1, 3, id.length * 7 + 3, false), tab = [0]; let p = 0; while (p < LEN) { p += ai.sp(path.norm(p)) * .86 * .25; tab.push(p); } return { ...b, ai, tab, lap: (tab.length - 1) * .25, ph: i * 1.1 }; });
  const prAt = (b, now) => { const t = now / 1000 - b.ph * 2, n = Math.floor(t / b.lap), f = (t - n * b.lap) * 4, i = Math.min(b.tab.length - 2, Math.floor(f)); return [(n % 1000) * LEN + b.tab[i] + (b.tab[i + 1] - b.tab[i]) * (f - i), (b.tab[i + 1] - b.tab[i]) * 4]; };
  const parts = []; for (const g of [...G.children, ...C.stat.children]) if (g !== C.stat && g !== C.small) { const b = new THREE.Box3().setFromObject(g), s = new THREE.Sphere(); if (b.isEmpty()) continue; b.getBoundingSphere(s); parts.push([g, s.center.x, s.center.z, s.radius]); }
  let visT = 9;
  // list: who is racing now, from the network: { key, name, look, k: [phase, progress, side, speed, flags, colour, seed, how many players, then for each CPU kitty: progress, side], at }
  function update(dt, t, cam, list, racing) {
    headlights(Z.wx ? Math.max(0, Z.wx.lampK) : 0);
    made = 0; if ((visT += dt) > .4) { visT = 0; const far = LO ? 175 : 330; for (const [g, x, z, r] of parts) g.visible = Math.hypot(x - cam.x, z - cam.z) - r < far; }
    const [cu, cv] = uv(cam.x, cam.z), near = racing || (cv < ED + (LO ? 60 : 90) && cv > -300); if (near) C.update(dt, t, cam); C.small.visible = near && (racing || (cv < ED + (LO ? 26 : 60) && cu > d0 - 150 && cu < d1 + 150));
    if (racing) { if (!own) { own = true; for (const k of [...KARTS.keys()]) drop(k); } return; } if (own) { own = false; scT = 9; }
    const on = new Set(), live = near ? list : []; let bots = 0;
    for (const o of live) { const k = o.k; let r = KARTS.get(o.key); if (!r) r = add(o.key, o.name, o.look, k[5], k[1], k[2]); on.add(o.key); if (!r) continue; r.ph = k[0]; if (r.src !== o.at) { r.src = o.at; r.tp = { p: k[1], d: k[2], v: k[3], f: k[4], at: o.at }; }
      if (k[6] && !bots) { bots = 1; const cast = botCast(k[6], (k.length - 8) / 2); cast.forEach((b, i) => { const key = o.key + '~' + i, p = k[8 + i * 2], d = k[9 + i * 2]; let q = KARTS.get(key); if (!q) q = add(key, b.name, b.look, b.ci + Math.max(1, k[7]), p, d); on.add(key); if (!q) return; q.bot = 1; q.ph = k[0]; if (q.src !== o.at) { q.src = o.at; q.ai = q.ai || makeBot(C, i, cast.length, k[6], false); q.tp = { p, d, v: k[0] ? q.ai.sp(path.norm(p)) : 0, f: 0, at: o.at }; } }); } }
    if (near && !live.length) { const now = Date.now(), pn = performance.now(); PR.forEach((b, i) => { const key = 'pr' + i, [p, v] = prAt(b, now); let r = KARTS.get(key); if (!r) r = add(key, b.name, b.look, i + 1, p, 0); on.add(key); if (!r) return; r.bot = 1; r.ph = 1; r.tp = { p, d: b.ai.dAt(path.norm(p)), v, f: 0, at: pn }; }); }
    for (const k of [...KARTS.keys()]) if (!on.has(k)) drop(k);
    for (const r of KARTS.values()) move(r, dt, t, cam);
    if ((scT += dt) > .8 && near) { scT = 0; if (!live.length) screen(C.name, [], '3 laps · Come and race!'); else { const l = [...KARTS.values()].sort((a, b) => b.k.prog - a.k.prog); screen(l.some(r => r.ph === 1) ? 'LIVE RACE' : l.some(r => r.ph === 2) ? 'FINISH!' : 'GET READY', l.map(r => ({ name: r.name, col: r.col, t: r.ph === 0 ? 'Ready' : r.k.prog >= LEN * 3 ? 'Finished' : 'Lap ' + clamp(Math.floor(r.k.prog / LEN) + 1, 1, 3) }))); } }
  }
  return { C, board, front: (x, z) => uv(x, z)[1] < FE + 1, ground: C.groundY, update, screen, karts: KARTS, mid, join: ju, gate: gu, scr: su, at, deck: [d0, d1], ED, FE, uv, clear() { for (const k of [...KARTS.keys()]) drop(k); } };
}
