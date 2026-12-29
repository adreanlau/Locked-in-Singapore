// Town life: the things that make each area feel lived in. A fountain plaza, a playground with swings
// you can sit on, treat carts, community cats you can pet, bushes, planters, bunting, butterflies,
// picnic mats, vending machines and postboxes, plus a few extras per area (kites, kayaks, bikes, trolleys).
// Static pieces are merged by material afterwards (batchStatic) so phones draw them in a handful of calls.
import { leafyTree } from './trees.js';
import { THREE, CTX, PI, M, mesh, box, cyl, sph, grp, plane, clamp } from './core.js';
import { putCastle } from './beach.js';
import { vehMesh, deeper } from './vehicles.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as P from './tex.js';
import { marketStall, picnicMat, setUpd, rbox } from './props.js';
import { makeAvatar, randomLook } from './avatar.js';

/* ---------- one step further: plain-coloured parts share one mesh, their colours painted into it (fewer things to draw) ---------- */
// maps: also take parts with a small picture on them (seen from far away, plain is fine)
export function bakeColors(root, { maps = false, rough = .6 } = {}) {
  root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), groups = new Map(), m4 = new THREE.Matrix4();
  root.traverse(o => { const m = o.material; if (!o.isMesh || o.isInstancedMesh || o === root || Array.isArray(m) || !m.isMeshStandardMaterial || (m.map && !maps) || m.normalMap || m.transparent || m.vertexColors || m.side === THREE.DoubleSide || m.emissive.getHex() && m.emissiveIntensity > .2) return; const k = (o.castShadow ? 1 : 0) + (o.receiveShadow ? 2 : 0); (groups.get(k) || groups.set(k, []).get(k)).push(o); });
  for (const [k, l] of groups) { if (l.length < 2) continue;
    const gs = l.map(o => { let g = o.geometry.clone(); g.applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); if (g.index) g = g.toNonIndexed(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a); g.morphAttributes = {}; const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) o.material.color.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; });
    const all = mergeGeometries(gs, false); if (!all) continue; const m = new THREE.Mesh(all, new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: rough })); m.castShadow = !!(k & 1); m.receiveShadow = !!(k & 2); for (const o of l) { o.parent.remove(o); o.geometry.dispose(); } root.add(m); }
}
/* ---------- merge static meshes by material ---------- */
export function batchStatic(root) {
  if (!root) return; root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), groups = new Map(), kill = [], mtx = new THREE.Matrix4();
  const walk = o => {
    if (o.userData.live) return;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.geometry.attributes.position) {
      const key = o.material.uuid + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0); let g = groups.get(key);
      if (!g) groups.set(key, g = { mat: o.material, cs: o.castShadow, rs: o.receiveShadow, geos: [] });
      const geo = o.geometry.clone(); geo.applyMatrix4(mtx.multiplyMatrices(inv, o.matrixWorld)); g.geos.push(geo); kill.push(o);
    }
    for (const c of [...o.children]) walk(c);
  };
  for (const c of [...root.children]) walk(c);
  for (const o of kill) { o.parent.remove(o); }
  for (const g of groups.values()) {
    let gs = g.geos; if (gs.some(x => !x.index)) gs = gs.map(x => x.index ? x.toNonIndexed() : x);
    for (const x of gs) { for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); if (!x.attributes.uv) x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2)); if (!x.attributes.normal) x.computeVertexNormals(); x.morphAttributes = {}; }
    const merged = gs.length === 1 ? gs[0] : mergeGeometries(gs, false); if (!merged) continue;
    const m = new THREE.Mesh(merged, g.mat); m.castShadow = g.cs; m.receiveShadow = g.rs; root.add(m);
  }
}

const K = m => { m.userData.keep = true; return m; };
const MAT = {}; const mat = (c, o = {}) => MAT[c + JSON.stringify(o)] || (MAT[c + JSON.stringify(o)] = K(M(c, Object.assign({ roughness: .7 }, o))));
const PASTEL = ['#ffb3cf', '#bfe3ff', '#c9f2c9', '#fff1a8', '#e2d0ff', '#ffd2b0', '#a8e8e0'];

export function dressTown(H) {
  const { Z, RND, lotClear, addBox, addCirc, flowers, id } = H; for (const k in MAT) delete MAT[k];
  const pick = a => a[Math.floor(RND() * a.length)];
  const [sx, sz] = Z.hub || Z.spawn, B = Z.bounds;
  const stat = new THREE.Group(); Z.group.add(stat); const prevG = CTX.g; CTX.g = stat;
  const live = (x, z, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.userData.live = true; stat.add(g); return g; };
  // narrow ground strips (roads, boardwalks, paths) stay clear; plazas and sand are fine
  const onPath = (x, z, r) => (Z.paths || []).some(p => { const c = Math.cos(-p.ry), s = Math.sin(-p.ry), dx = x - p.x, dz = z - p.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.min(p.w, p.d) < 16 && Math.abs(lx) < p.w / 2 + r && Math.abs(lz) < p.d / 2 + r; });
  const inB = (x, z, m = 5) => x > B[0] + m && x < B[1] - m && z > B[2] + m && z < B[3] - m;
  const lot = (r, near, opt = {}) => {
    for (let k = 0; k < 400; k++) {
      let x, z;
      if (near) { const a = RND() * PI * 2, d = near[0] + RND() * (near[1] - near[0]); x = sx + Math.cos(a) * d; z = sz + Math.sin(a) * d; }
      else { x = B[0] + 6 + RND() * (B[1] - B[0] - 12); z = B[2] + 6 + RND() * (B[3] - B[2] - 12); }
      if (opt.zr && (z < opt.zr[0] || z > opt.zr[1])) continue;
      if (inB(x, z) && lotClear(x, z, r) && (opt.path || !onPath(x, z, r))) return [x, z];
    }
    return null;
  };
  // small street things (bins, the postbox) stand right beside a lamp and off the path, never alone in the open where you walk into them
  const usedLamp = new Set(), byLamp = (p, r) => {
    const L = (Z.lamps || []).map((l, i) => [Math.hypot(l.x - p[0], l.z - p[1]), i, l]).sort((a, b) => a[0] - b[0]);
    for (const [, i, l] of L) { if (usedLamp.has(i)) continue; for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2, x = l.x + Math.cos(a) * (r + .14), z = l.z + Math.sin(a) * (r + .14);
      if (!inB(x, z, 3) || onPath(x, z, r + .25) || Z.circs.some(c => Math.hypot(c.x - l.x, c.z - l.z) > .05 && Math.hypot(c.x - x, c.z - z) < c.r + r + 1.3) || Z.boxes.some(b => x > b.x0 - r - 1.3 && x < b.x1 + r + 1.3 && z > b.z0 - r - 1.3 && z < b.z1 + r + 1.3) || spots.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 1.2) || Z.missions.some(m => Math.hypot(m.x - x, m.z - z) < 4)) continue;
      usedLamp.add(i); return [x, z]; } }
    return p; };
  const face = (x, z) => Math.atan2(sx - x, sz - z); // turn a thing to face the spawn point
  const spots = Z.spots; setUpd(Z.upd);

  /* ---------- fountain plaza ---------- */
  {
    const p = lot(3.4, [10, 18]) || lot(3.4, [18, 34]);
    if (p) {
      const [x, z] = p, g = grp(x, 0, z, 0);
      const stone = mat('#fff4f8', { roughness: .6 }), trim = mat('#ffb3cf', { roughness: .5 }), water = K(new THREE.MeshStandardMaterial({ color: '#8fd8ff', roughness: .08, metalness: .1, transparent: true, opacity: .82 }));
      const prof = (pts) => new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), 40);
      mesh(prof([[2.75, .05], [3.05, .05], [3.1, .6], [2.95, .7], [2.78, .62]]), stone, 0, 0, 0, g);
      mesh(new THREE.TorusGeometry(2.98, .08, 8, 48), trim, 0, .7, 0, g).rotation.x = PI / 2;
      const wa = mesh(new THREE.CircleGeometry(2.8, 40), water, 0, .5, 0, g); wa.rotation.x = -PI / 2; wa.receiveShadow = false;
      cyl(.32, .45, 1.6, stone, 0, 0, 0, g, 20); mesh(prof([[.05, 1.55], [1.2, 1.7], [1.25, 1.85], [1.1, 1.85], [.3, 1.72]]), stone, 0, 0, 0, g);
      const wt = mesh(new THREE.CircleGeometry(1.12, 30), water, 0, 1.8, 0, g); wt.rotation.x = -PI / 2;
      cyl(.12, .16, .5, trim, 0, 1.8, 0, g, 12); sph(.2, trim, 0, 2.4, 0, g, 14, 10);
      // water jets: droplets arc out of the top and fall into the basin
      const n = CTX.q === 'high' ? 220 : 120, pos = new Float32Array(n * 3), st = []; for (let i = 0; i < n; i++) st.push({ a: Math.random() * PI * 2, v: 1.4 + Math.random() * .9, t: Math.random() * 1.2 });
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(pg, new THREE.PointsMaterial({ size: .13, map: CTX.DOT, color: '#e6f8ff', transparent: true, depthWrite: false, opacity: .9 })); pts.position.set(x, 0, z); pts.frustumCulled = false; Z.group.add(pts);
      Z.upd.push(dt => { for (let i = 0; i < n; i++) { const s = st[i]; s.t += dt; if (s.t > 1.15) { s.t = 0; s.a = Math.random() * PI * 2; s.v = 1.4 + Math.random() * .9; } const r = s.v * s.t, y = 2.45 + 3.2 * s.t - 4.9 * s.t * s.t; pos[i * 3] = Math.cos(s.a) * r; pos[i * 3 + 1] = Math.max(.5, y); pos[i * 3 + 2] = Math.sin(s.a) * r; } pg.attributes.position.needsUpdate = true; });
      // LED rings: on the rim, round the upper bowl and along the base. Soft white twinkle when idle; after a wish
      // a rainbow chases round them, the pool and the jets glow in the same colours, then it fades back
      const rings = [[3.03, .8, 84], [1.27, 1.9, 36], [3.13, .14, 72]], nL = rings.reduce((a, r) => a + r[2], 0), lp = new Float32Array(nL * 3), lc = new Float32Array(nL * 3), la = new Float32Array(nL); let li = 0;
      for (const [rad, y, cnt] of rings) for (let i = 0; i < cnt; i++) { const a = i / cnt * PI * 2; lp.set([Math.cos(a) * rad, y, Math.sin(a) * rad], li * 3); la[li++] = a; }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.BufferAttribute(lc, 3).setUsage(THREE.DynamicDrawUsage));
      const leds = new THREE.Points(lg, new THREE.PointsMaterial({ size: .26, map: CTX.DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); leds.frustumCulled = false; leds.layers.set(1); g.add(leds);
      const bead = K(new THREE.MeshBasicMaterial({ color: '#fff6fb' })), beadG = new THREE.SphereGeometry(.035, 6, 4); // the little LED bulbs themselves
      { const im = new THREE.InstancedMesh(beadG, bead, nL), m4 = new THREE.Matrix4(); for (let i = 0; i < nL; i++) { m4.makeTranslation(lp[i * 3], lp[i * 3 + 1], lp[i * 3 + 2]); im.setMatrixAt(i, m4); } im.castShadow = false; g.add(im); }
      const wEm = new THREE.Color(), dropC = new THREE.Color('#e6f8ff'), hc = new THREE.Color(); let showT = 0, showL = 7;
      Z.upd.push((dt, t) => {
        showT = Math.max(0, showT - dt); const on = showT > 0, el = showL - showT, k = on ? Math.min(1, el / .5) * Math.min(1, showT / 1.2) : 0; // ramps in and out
        for (let i = 0; i < nL; i++) {
          const a = la[i]; let r, gg, b;
          const idle = .22 + .1 * Math.sin(t * 2.3 + i * 1.7);
          if (k > 0) { const sweep = el < .9 ? (a / (PI * 2) < el / .9 ? 1 : 0) : 1; hc.setHSL((a / (PI * 2) + t * .45) % 1, 1, .5 + .1 * Math.sin(t * 9 - a * 6)); const kk = k * sweep; r = idle * (1 - kk) + hc.r * kk * 1.3; gg = idle * (1 - kk) + hc.g * kk * 1.3; b = idle * (1 - kk) + hc.b * kk * 1.3; }
          else { r = idle; gg = idle * .97; b = idle * .95; }
          lc[i * 3] = r; lc[i * 3 + 1] = gg; lc[i * 3 + 2] = b;
        }
        lg.attributes.color.needsUpdate = true; leds.material.size = .26 + .16 * k;
        if (k > 0) { wEm.setHSL((t * .45) % 1, 1, .55); water.emissive.copy(wEm); water.emissiveIntensity = .55 * k; pts.material.color.copy(dropC).lerp(hc.setHSL((t * .45 + .5) % 1, 1, .65), k * .8); }
        else if (water.emissiveIntensity) { water.emissiveIntensity = 0; pts.material.color.copy(dropC); }
      });
      addCirc(x, z, 3.15); spots.push({ kind: 'wish', x, z, cx: x, cz: z, r: 3.2, rad: 2.9, cool: 0, show: (d = 7) => { showL = d; showT = d; } });
      // winter: the basin freezes into pale ice and the jets stop
      const wBlue = new THREE.Color('#8fd8ff'), wIce = new THREE.Color('#e4f4ff');
      (Z.winter = Z.winter || []).push(k => { const f = Math.min(1, k * 1.4); water.color.lerpColors(wBlue, wIce, f); water.roughness = .08 + f * .25; water.opacity = .82 + f * .15; pts.visible = f < .6; });
      // planters around the plaza
      for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + .4, px = x + Math.cos(a) * 6.2, pz = z + Math.sin(a) * 6.2; if (lotClear(px, pz, .9)) planter(px, pz); }
    }
  }
  function planter(x, z) {
    const g = grp(x, 0, z, RND() * 6); cyl(.85, .7, .55, mat(pick(['#fff4f8', '#f4eefc', '#eef8f4'])), 0, 0, 0, g, 18); mesh(new THREE.TorusGeometry(.85, .06, 6, 24), mat('#ffffff'), 0, .55, 0, g).rotation.x = PI / 2;
    const leaf = sph(.72, mat(pick(['#8fd69a', '#9fe0a8', '#7fcf8f']), { roughness: .85 }), 0, .62, 0, g, 14, 10); leaf.scale.y = .55;
    const fc = pick(['#ff8fb8', '#ffe066', '#c7a6ff', '#ffffff', '#ffb38a']); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .25 + (i % 3) * .17; sph(.09, mat(fc, { roughness: .6 }), Math.cos(a) * r, .78 + (1 - r) * .12, Math.sin(a) * r, g, 8, 6); }
    addCirc(x, z, .85);
  }

  /* ---------- playground: slide, swings (sit on them), see-saw, spring duck ---------- */
  {
    const p = lot(5.2, [16, 34]) || lot(5.2, [30, 60]);
    if (p) {
      const [x, z] = p, ry = face(x, z), g = grp(x, 0, z, ry);
      Z.playground = { x, z, ry };
      const mm = K(new THREE.MeshStandardMaterial({ color: '#ffc6dc', roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20 })), disc0 = { x, z, r: 6.2, y: .05 };
      (Z.discs = Z.discs || []).push(disc0);
      const mat0 = mesh(new THREE.CircleGeometry(6.2, 40), mm, 0, .045, 0, g); mat0.rotation.x = -PI / 2; mat0.castShadow = false; mat0.renderOrder = 40; (Z.lay = Z.lay || []).push({ m: mat0, x, z, r: 6.2, disc: disc0 });
      const post = mat('#8fd0ff'), plat = mat('#fff1a8'), red = mat('#ff8fa8'), yel = mat('#ffd84a', { roughness: .4 });
      // a big slide on the left: a chunky play tower with real stairs at the back, solid railings with round windows,
      // a striped roof, and a deep curved chute whose LED strips light up and chase the kitty all the way down.
      // Press E at the foot of the stairs: the kitty walks up, sits and slides down (main.js follows Z.slide.h exactly).
      const TX = -3.2, TZ = -2.0, H = 1.7, D = 1.3, RB = H + 2.5, sl = grp(TX, 0, TZ, 0, g), Z0 = D, Z1 = D + 4.2, HE = .3;
      const NS = 6, rise = H / (NS + 1), tread = .38, run = NS * tread, zb = -D - run, SW = 1.24;
      const sh = zl => { if (zl <= Z0 + .25) return H; if (zl >= Z1 - .7) return HE; const u = (zl - Z0 - .25) / (Z1 - .7 - Z0 - .25), e = u * u * (3 - 2 * u); return H + (HE - H) * e; };
      const mint = mat('#9fe3c8', { roughness: .5 }), pinkP = mat('#ffb3cf', { roughness: .5 }), wht = mat('#fff8fb', { roughness: .45 }), rail = mat('#ffd84a', { roughness: .35, metalness: .1 });
      // a rounded panel with a round window, standing up (w along local x, h up), centred on x
      const panel = (w, h, m, x, y, z, ry2, hole = true) => {
        const r = Math.min(.12, w / 4, h / 4), s = new THREE.Shape(); s.moveTo(-w / 2 + r, 0); s.lineTo(w / 2 - r, 0); s.quadraticCurveTo(w / 2, 0, w / 2, r); s.lineTo(w / 2, h - r); s.quadraticCurveTo(w / 2, h, w / 2 - r, h); s.lineTo(-w / 2 + r, h); s.quadraticCurveTo(-w / 2, h, -w / 2, h - r); s.lineTo(-w / 2, r); s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
        if (hole && w > .5) { const hr = Math.min(w, h) * .3, hp = new THREE.Path(); hp.absarc(0, h / 2, hr, 0, PI * 2, true); s.holes.push(hp); }
        const ge = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 16 }); ge.translate(0, 0, -.035);
        const me = mesh(ge, m, x, y, z, sl); me.rotation.y = ry2; return me;
      };
      // four chunky posts with white feet, and the deck
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cyl(.12, .12, RB, post, a * (D - .1), 0, b * (D - .1), sl, 14); sph(.17, wht, a * (D - .1), .02, b * (D - .1), sl, 14, 8).scale.y = .45; }
      rbox(D * 2 + .2, .2, D * 2 + .2, .06, plat, 0, H - .2, 0, sl);
      // under the deck: panels with portholes on the left and right so it looks like a little play house
      for (const sx of [-1, 1]) panel(D * 2 - .3, H - .45, sx < 0 ? mint : pinkP, sx * (D - .1), .2, 0, PI / 2);
      // railings round the deck: solid panels with round windows and a yellow top rail (openings for the stairs and the chute)
      const RH = .82;
      for (const sx of [-1, 1]) { panel(D * 2 - .3, RH, sx < 0 ? pinkP : mint, sx * (D - .1), H, 0, PI / 2); const tr = mesh(new THREE.CylinderGeometry(.05, .05, D * 2 - .2, 10), rail, sx * (D - .1), H + RH + .03, 0, sl); tr.rotation.x = PI / 2; }
      const pw = D - .1 - SW / 2 - .02;
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) { const cx = sx * (SW / 2 + .02 + pw / 2); panel(pw, RH, sz < 0 ? mint : pinkP, cx, H, sz * (D - .1), 0, false); const tr = mesh(new THREE.CylinderGeometry(.05, .05, pw, 10), rail, cx, H + RH + .03, sz * (D - .1), sl); tr.rotation.z = PI / 2; }
      // grab handles either side of the chute entrance
      for (const sx of [-1, 1]) { const hd = mesh(new THREE.TorusGeometry(.26, .045, 8, 18, PI), rail, sx * (SW / 2 + .03), H + .2, D - .1, sl); hd.rotation.y = PI / 2; }
      // striped roof with a white rim and a yellow ball on top
      const rt = new THREE.CanvasTexture(P.stripes('#ff8fb8', '#ffffff', 8)); rt.colorSpace = THREE.SRGBColorSpace;
      const roofM = K(new THREE.MeshStandardMaterial({ map: rt, roughness: .55 }));
      const rf = mesh(new THREE.ConeGeometry(D * 1.78, 1.25, 4, 1), roofM, 0, RB + .16 + .625, 0, sl); rf.rotation.y = PI / 4;
      const rim = mesh(new THREE.CylinderGeometry(D * 1.8, D * 1.8, .16, 4, 1), wht, 0, RB + .08, 0, sl); rim.rotation.y = PI / 4;
      sph(.16, yel, 0, RB + 1.5, 0, sl, 16, 12);
      // stairs up the back: solid steps (pink and white), side boards, and handrails on both sides
      for (let k = 0; k < NS; k++) { const z0 = zb + k * tread, dep = -D - z0; rbox(SW, (k + 1) * rise, dep, .04, k % 2 ? wht : pinkP, 0, 0, z0 + dep / 2, sl); }
      { const s = new THREE.Shape(); s.moveTo(zb - .06, 0); s.lineTo(-D, 0); s.lineTo(-D, H); s.lineTo(zb + tread - .06, rise + .12); s.lineTo(zb - .06, rise + .12); s.closePath();
        const ge = new THREE.ExtrudeGeometry(s, { depth: .08, bevelEnabled: false }); for (const sx of [-1, 1]) { const me = mesh(ge, post, sx > 0 ? SW / 2 + .08 : -SW / 2, 0, 0, sl); me.rotation.y = -PI / 2; } }
      const slope = z => rise + (H - rise) * (z - zb - tread) / (-D - zb - tread);
      for (const sx of [-1, 1]) {
        const x = sx * (SW / 2 + .04), pts = [[zb - .02, rise + .15], [zb + .1, rise + .85], ...[.3, .55, .8].map(f => { const z = zb + tread + (-D - zb - tread) * f; return [z, slope(z) + .85]; }), [-D, H + .85], [-D + .3, H + RH + .03]];
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([z, y]) => new THREE.Vector3(x, y, z))), 40, .05, 8), rail, 0, 0, 0, sl);
        for (const f of [.15, .55]) { const z = zb + tread + (-D - zb - tread) * f, y0 = slope(z); cyl(.035, .035, .85, rail, x, y0, z, sl, 8); }
      }
      // the chute: a deep U-shaped trough swept along the slide's profile, with rolled top edges
      const CW = .7, CD = .5;
      { const N = 56, Mn = 16, pos = [], idx = []; for (let i = 0; i <= N; i++) { const zl = Z0 + (Z1 - Z0) * i / N, y = sh(zl); for (let j = 0; j <= Mn; j++) { const a = j / Mn * PI; pos.push(CW * Math.cos(a), y + CD - CD * Math.sin(a), zl); } }
        for (let i = 0; i < N; i++) for (let j = 0; j < Mn; j++) { const q = i * (Mn + 1) + j; idx.push(q, q + Mn + 1, q + 1, q + 1, q + Mn + 1, q + Mn + 2); }
        const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(idx); cg.computeVertexNormals();
        mesh(cg, mat('#ffd84a', { roughness: .28, side: THREE.DoubleSide }), 0, 0, 0, sl);
        const cg2 = cg.clone(); cg2.translate(0, -.06, 0); mesh(cg2, mat('#f0b830', { roughness: .5, side: THREE.DoubleSide }), 0, 0, 0, sl);
        for (const sx of [-1, 1]) { const pts = []; for (let i = 0; i <= 30; i++) { const zl = Z0 + (Z1 - Z0) * i / 30; pts.push(new THREE.Vector3(sx * (CW + .02), sh(zl) + CD + .02, zl)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .07, 10), mat('#ff8fa8', { roughness: .4 }), 0, 0, 0, sl); }
        // a thick rolled lip round both open ends of the trough, and round caps on the rails, so no thin edge is left sticking out
        for (const [zl, y] of [[Z0, H], [Z1, HE]]) { const pts = []; for (let j = 0; j <= 20; j++) { const a = j / 20 * PI; pts.push(new THREE.Vector3((CW + .01) * Math.cos(a), y + CD - (CD + .02) * Math.sin(a), zl)); }
          mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .055, 10), mat('#ffc94a', { roughness: .35 }), 0, 0, 0, sl); for (const sx of [-1, 1]) sph(.095, mat('#ff8fa8', { roughness: .4 }), sx * (CW + .02), y + CD + .02, zl, sl, 14, 10); }
        // sturdy legs with a cross bar under the chute
        for (const zl of [D + 1.4, D + 2.7]) { for (const sx of [-1, 1]) cyl(.07, .07, sh(zl), post, sx * .5, 0, zl, sl, 10); const cb = mesh(new THREE.CylinderGeometry(.05, .05, 1.0, 8), post, 0, sh(zl) * .45, zl, sl); cb.rotation.z = PI / 2; }
      }
      // LED strips along both rolled edges: one smooth line of light each (separate bulbs turned into jagged dots from far away),
      // a soft rainbow that drifts, and a bright chase that follows anyone sliding down
      const LN = 44, RS = 7, ledM = K(new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
      const LZ = [], lc = new THREE.Color(), WHT = new THREE.Color('#ffffff'), strips = [];
      for (let i = 0; i < LN; i++) LZ.push(Z0 + .12 + (Z1 - Z0 - .24) * i / (LN - 1));
      for (const s of [-1, 1]) { // rings of the strip sit exactly on the LZ rows, so row i is one colour
        const pos = [], col = new Float32Array(LN * RS * 3).fill(1), idx = []; for (let i = 0; i < LN; i++) { const zl = LZ[i], sl0 = (sh(zl + .02) - sh(zl - .02)) / .04, n = Math.hypot(1, sl0), ny = 1 / n, nz = -sl0 / n; for (let j = 0; j < RS; j++) { const a = j / (RS - 1) * PI, u = Math.cos(a) * .042, v = Math.sin(a) * .034 + .06; pos.push(s * (CW + .02) + u, sh(zl) + CD + .02 + ny * v, zl + nz * v); if (i < LN - 1 && j < RS - 1) { const q = i * RS + j; idx.push(q, q + RS, q + 1, q + 1, q + RS, q + RS + 1); } } }
        const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.setAttribute('color', new THREE.BufferAttribute(col, 3)); lg.setIndex(idx); lg.computeVertexNormals(); const lm = mesh(lg, ledM, 0, 0, 0, sl); lm.userData.live = true; lm.castShadow = false; strips.push(lg.attributes.color); }
      const glows = [-1, 1].map(s => { const sp = new THREE.Sprite(K(new THREE.SpriteMaterial({ map: CTX.DOT, color: '#ff7ad0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }))); sp.scale.setScalar(1.1); sp.userData.live = true; sp.userData.s = s; sl.add(sp); return sp; });
      const riders = [];
      Z.upd.push((dt, t) => {
        for (let i = 0; i < LN; i++) { let k = 0; for (const r of riders) { const d = LZ[i] - r; if (d > -1.8 && d < .5) k = Math.max(k, d > 0 ? 1 - d / .5 : 1 + d / 1.8); }
          lc.setHSL((i / LN * .9 - t * .06 + 9e3) % 1, .95, .72 + .04 * Math.sin(t * 2.2 - i * .35)); if (k > 0) lc.lerp(WHT, k * .75).multiplyScalar(1 + k * .5);
          for (const c of strips) for (let j = 0; j < RS; j++) c.setXYZ(i * RS + j, lc.r, lc.g, lc.b); }
        for (const c of strips) c.needsUpdate = true;
        const r = riders[0]; for (const sp of glows) { sp.material.opacity += ((r != null ? .9 : 0) - sp.material.opacity) * Math.min(1, dt * 8); if (r != null) { const zl = clamp(r, Z0, Z1); sp.position.set(sp.userData.s * (CW + .03), sh(zl) + CD + .1, zl); sp.material.color.setHSL((t * .6) % 1, .9, .6); } }
      });
      const W = (lx, lz) => rot(x, z, ry, TX + lx, TZ + lz);
      const L = (wx, wz) => { const dx = wx - x, dz = wz - z, gx = dx * Math.cos(ry) - dz * Math.sin(ry), gz = dx * Math.sin(ry) + dz * Math.cos(ry); return [gx - TX, gz - TZ]; };
      { const [ax, az] = W(0, 0); addBox(ax, az, D * 2 + .25, D * 2 + .25, ry); const [cx, cz] = W(0, (Z0 + Z1) / 2 + .1); addBox(cx, cz, CW * 2 + .2, Z1 - Z0 - .4, ry); const [sx2, sz2] = W(0, zb / 2 - D / 2); addBox(sx2, sz2, SW + .3, run, ry); }
      const [lx0, lz0] = W(0, zb - .7);
      Z.slide = { W, L, ry, H, D, Z0, Z1, h: sh, zb, tread, rise, NS, riders, CW };
      spots.push({ kind: 'slide', x: lx0, z: lz0, cx: lx0, cz: lz0, r: 1.2, rad: .2 });
      // swing set on the right: a proper A-frame, chains of little links and curved rubber seats
      const sw = grp(2.4, 0, -1, 0, g), fr = mat('#b99af0', { roughness: .35, metalness: .25 }), cap = mat('#ffffff', { roughness: .3 });
      for (const sx2 of [-1.9, 1.9]) {
        for (const s of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(.065, .075, 2.95, 12), fr, sx2, 1.375, s * .5, sw); l.rotation.x = -s * .349; sph(.11, cap, sx2, .02, s * 1.0, sw, 10, 6).scale.y = .4; }
        const br = mesh(new THREE.CylinderGeometry(.04, .04, 1.36, 8), fr, sx2, .9, 0, sw); br.rotation.x = PI / 2;          // brace
        sph(.1, cap, sx2, 2.76, 0, sw, 12, 8);
        const [c1x, c1z] = rot(x, z, ry, 2.4 + sx2, -2), [c2x, c2z] = rot(x, z, ry, 2.4 + sx2, 0); addCirc(c1x, c1z, .22); addCirc(c2x, c2z, .22);
      }
      const bar = mesh(new THREE.CylinderGeometry(.08, .08, 3.9, 14), fr, 0, 2.75, 0, sw); bar.rotation.z = PI / 2;
      // one chain geometry (links alternate 90°) shared by all four chains
      const CH = (() => { const parts = []; for (let k = 0; k < 40; k++) { const t = new THREE.TorusGeometry(.022, .006, 4, 8); t.scale(1, 1.6, 1); if (k % 2) t.rotateY(PI / 2); t.translate(0, -k * .054, 0); parts.push(t.toNonIndexed()); } return mergeGeometries(parts); })();
      const chainM = mat('#c8ccd6', { metalness: .85, roughness: .3 });
      const seatG = (() => { const gg = new THREE.BoxGeometry(.6, .045, .26, 12, 1, 2), pp = gg.attributes.position; for (let k = 0; k < pp.count; k++) { const u = pp.getX(k) / .3; pp.setY(k, pp.getY(k) + u * u * .07); } gg.computeVertexNormals(); return gg; })();
      for (const off of [-.85, .85]) {
        const pv = new THREE.Group(); pv.position.set(off, 2.7, 0); pv.userData.live = true; sw.add(pv);
        for (const s of [-1, 1]) { mesh(CH, chainM, s * .26, -.03, 0, pv).castShadow = false; const hk = mesh(new THREE.TorusGeometry(.04, .012, 6, 12), chainM, s * .26, .03, 0, pv); hk.rotation.y = PI / 2; }
        mesh(seatG, mat(pick(['#ff8fb8', '#7fc4f2', '#7ed39a']), { roughness: .55 }), 0, -2.18, 0, pv);
        const seatObj = new THREE.Object3D(); seatObj.position.set(0, -2.14, .02); pv.add(seatObj);
        const [wx, wz] = rot(x, z, ry, 2.4 + off, -1);
        const seat = { x: wx, z: wz, ry, fx: Math.sin(ry), fz: Math.cos(ry), who: null, obj: seatObj, swing: pv, amp: .04, ph: RND() * 6 };
        seat.tilt = () => pv.rotation.x; Z.seats.push(seat);
        Z.upd.push((dt, t) => { const want = seat.who ? .55 : .05; seat.amp += (want - seat.amp) * Math.min(1, dt * .8); pv.rotation.x = Math.sin(t * 2.3 + seat.ph) * seat.amp; });
      }
      // see-saw in front, big enough for two kitties: a sturdy stand, a long plank with padded seats and handles.
      // Two players sit facing each other and play the tap game (main.js); when nobody's on it, it rocks gently.
      const ss = grp(0, 0, 2.6, PI / 2, g), stand = mat('#ffc94a', { roughness: .4, metalness: .15 }), SL2 = 2.25, AX = .62;
      rbox(.9, .1, .7, .04, stand, 0, 0, 0, ss);
      for (const s of [-1, 1]) { const pl2 = mesh(new THREE.CylinderGeometry(.42, .42, .08, 3), stand, 0, .34, s * .2, ss); pl2.rotation.x = -PI / 2; }
      const axle = mesh(new THREE.CylinderGeometry(.06, .06, .52, 12), mat('#c8ccd6', { metalness: .8, roughness: .3 }), 0, AX, 0, ss); axle.rotation.x = PI / 2;
      const pl = new THREE.Group(); pl.position.y = AX; pl.userData.live = true; ss.add(pl);
      rbox(SL2 * 2, .09, .42, .04, mat('#ff8fb8', { roughness: .5 }), 0, -.02, 0, pl);
      const hm2 = mat('#7fc4f2', { metalness: .3, roughness: .35 }), seatM = mat('#ffffff', { roughness: .8 });
      const sObjs = [];
      for (const s of [1, -1]) {
        rbox(.62, .1, .5, .05, seatM, s * 1.85, .07, 0, pl);                                                                  // padded seat
        rbox(.1, .4, .46, .05, seatM, s * 2.2, .07, 0, pl);                                                                    // little back rest
        mesh(new THREE.CylinderGeometry(.03, .03, .5, 8), hm2, s * 1.3, .32, 0, pl);
        const hb = mesh(new THREE.CylinderGeometry(.028, .028, .46, 8), hm2, s * 1.3, .57, 0, pl); hb.rotation.x = PI / 2;
        for (const e of [-1, 1]) sph(.045, mat('#ffffff'), s * 1.3, .57, e * .23, pl, 8, 6);
        const bump = sph(.11, mat('#555060', { roughness: .9 }), s * (SL2 - .15), -.1, 0, pl, 10, 6); bump.scale.y = .5;       // rubber stopper
        const so = new THREE.Object3D(); so.position.set(s * 1.85, .27, 0); pl.add(so); sObjs.push(so);
      }
      const SS = { pl, ang: 0, tgt: 0, ctl: null, AMP: .23, seats: [] };
      const [scx, scz] = rot(x, z, ry, 0, 2.6);
      sObjs.forEach((so, i) => {
        const [sx3, sz3] = rot(x, z, ry, 0, 2.6 - (i ? -1.85 : 1.85)), sry = Math.atan2(scx - sx3, scz - sz3), sg = i ? -1 : 1;
        const seat = { x: sx3, z: sz3, ry: sry, fx: Math.cos(ry), fz: -Math.sin(ry), who: null, obj: so, seesaw: SS, idx: i, label: 'Sit on the see-saw', tilt: () => sg * pl.rotation.z };
        SS.seats.push(seat); Z.seats.push(seat);
      });
      Z.seesaw = SS;
      Z.upd.push((dt, t) => { pl.rotation.z = SS.ctl != null ? SS.ctl : Math.sin(t * 1.3) * .12; });
      const [qx, qz] = rot(x, z, ry, 0, 2.6); addBox(qx, qz, .6, SL2 * 2 + .1, ry);
      // spring duck
      const dk = new THREE.Group(); dk.userData.live = true; const dp = rot(x, z, ry, 2.0, 2.6); dk.position.set(2.0, 0, 2.6); g.add(dk);
      for (let i = 0; i < 4; i++) mesh(new THREE.TorusGeometry(.12, .025, 6, 14), mat('#9aa0b0', { metalness: .5, roughness: .4 }), 0, .1 + i * .09, 0, dk).rotation.x = PI / 2;
      const dd = new THREE.Group(); dd.position.y = .45; dk.add(dd); const by = sph(.38, yel, 0, .2, 0, dd, 16, 12); by.scale.set(1.25, .85, .9); sph(.24, yel, .32, .55, 0, dd, 14, 10);
      const bk = mesh(new THREE.ConeGeometry(.08, .22, 10), mat('#ff9a3a'), .58, .52, 0, dd); bk.rotation.z = -PI / 2; for (const s of [-1, 1]) sph(.035, mat('#2a2230'), .45, .62, s * .14, dd, 8, 6);
      Z.upd.push((dt, t) => { dd.rotation.z = Math.sin(t * 2.6) * .12; dd.position.y = .45 + Math.abs(Math.sin(t * 2.6)) * .04; });
      addCirc(dp[0], dp[1], .5);
      // hopscotch drawn next to it
      const hc = document.createElement('canvas'); hc.width = 128; hc.height = 512; const hx = hc.getContext('2d'); hx.strokeStyle = '#ffffff'; hx.lineWidth = 6; hx.fillStyle = '#ffffff'; hx.font = 'bold 34px sans-serif'; hx.textAlign = 'center';
      [[0, 1], [1, 1], [2, 2], [3, 1], [4, 2], [5, 1]].forEach(([r, k], i) => { const y = 512 - (r + 1) * 82; for (let j = 0; j < k; j++) { const w = 128 / k; hx.strokeRect(j * w + 6, y + 4, w - 12, 74); hx.fillText(String(i * 1 + j + 1 + (i > 2 ? 1 : 0) + (i > 4 ? 1 : 0)), j * w + w / 2, y + 54); } });
      const ht = new THREE.CanvasTexture(hc); ht.colorSpace = THREE.SRGBColorSpace; const hm = K(new THREE.MeshStandardMaterial({ map: ht, transparent: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40, depthWrite: false }));
      const hp = plane(1.2, 4.6, hm, 0, .05, 0, 0, g); hp.rotation.set(-PI / 2, 0, 0); hp.position.set(-1.2, .05, 4.6 + 2.2); hp.renderOrder = 41; Z.lay.push({ m: hp, r: 2 }); hp.userData.live = true;
    }
  }
  function rot(x, z, ry, lx, lz) { return [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)]; }

  /* ---------- treat carts with balloons ---------- */
  const carts = [{ k: 'icecream', name: 'ICE CREAM', c: '#ff8fb8', u: ['#ff8fb8', '#ffffff'] }, { k: 'boba', name: 'BUBBLE TEA', c: '#8fd0ff', u: ['#8fd0ff', '#fff1a8'] }];
  for (const c of carts) {
    const p = lot(1.8, [9, 26]) || lot(1.8, [20, 50]); if (!p) continue;
    const [x, z] = p, ry = face(x, z), g = grp(x, 0, z, ry);
    vehMesh([['treatcart'], [c.k === 'boba' ? 'cups' : 'scoops'], ...[-1, 1].map(e => ['wheel', e * .56, .26, .4, .3, .26, .26, -PI / 2]), ...[-1, 1].map(e => ['wheel', e * .56, .26, -.4, .3, .26, .26, PI / 2])], { paint: c.c, rose: deeper(c.c, .86), ...(c.k === 'boba' ? {} : { bagD: '#e8b070' }) }, g); // the cart itself: a Blender model (vehicles.js)
    const sgT = new THREE.CanvasTexture(P.cuteSign(c.name, c.c, '#ffffff', 512, 128, 64)); sgT.colorSpace = THREE.SRGBColorSpace; // (lit a little, so it reads at night too)
    const sg = plane(1.5, .38, K(new THREE.MeshStandardMaterial({ map: sgT, emissive: '#ffffff', emissiveMap: sgT, emissiveIntensity: .22, roughness: .6, transparent: true })), 0, .8, .486, 0, g);
    // a big treat on top of the cart
    const top = new THREE.Group(); top.position.set(-.35, 1.28, 0); g.add(top); treatModel(c.k, top, 2.3);
    // balloons tied to the cart, bobbing
    const bl = new THREE.Group(); bl.position.set(-.8, 1.25, -.35); bl.userData.live = true; g.add(bl);
    const bs = []; ['#ff6f9f', '#ffd84a', '#7fc8ff'].forEach((col, i) => { const b = new THREE.Group(); b.userData.live = true; bl.add(b); const s = sph(.28, K(new THREE.MeshStandardMaterial({ color: col, roughness: .25, emissive: col, emissiveIntensity: .12 })), 0, 2.0 + i * .25, 0, b, 16, 12); s.scale.y = 1.15; cyl(.006, .006, 2.0 + i * .25, mat('#ffffff'), 0, 0, 0, b, 4); b.rotation.z = (i - 1) * .22; bs.push(b); });
    Z.upd.push((dt, t) => { bs.forEach((b, i) => { b.rotation.z = (i - 1) * .22 + Math.sin(t * 1.4 + i) * .06; b.rotation.x = Math.sin(t * 1.1 + i * 2) * .05; }); });
    addBox(x, z, 1.9, 1.1, ry); const [fx, fz] = rot(x, z, ry, 0, 1.2); spots.push({ kind: 'treat', item: c.k, x: fx, z: fz, cx: x, cz: z, r: 1.6 });
  }

  /* ---------- community cats napping around town ---------- */
  const CATN = ['Oyen', 'Mimi', 'Kopi', 'Milo', 'Tofu', 'Snowy', 'Ah Huat', 'Momo', 'Lucky', 'Bao', 'Mochi', 'Kaya'];
  const furs = [['#f4a259', '#ffffff'], ['#ffffff', '#ffd2b0'], ['#3a3440', '#5a5260'], ['#b0b0bc', '#ffffff'], ['#ffffff', 'calico'], ['#e8d2b0', '#7a5a3a']];
  const usedN = new Set();
  for (let i = 0; i < 5; i++) {
    const p = lot(.7, i < 3 ? [7, 30] : null); if (!p) continue;
    const [x, z] = p, f = furs[(i * 2 + Math.floor(RND() * 3)) % furs.length]; let nm; do nm = pick(CATN); while (usedN.has(nm) && usedN.size < CATN.length); usedN.add(nm);
    const cat = catModel(f, x, z, RND() * PI * 2); addCirc(x, z, .45);
    spots.push({ kind: 'cat', x, z, cx: x, cz: z, r: .8, rad: .2, name: nm, cat });
  }
  // the redrawn town cats: asleep on their paws (Blender: nap… in tools/blender/vehicles.py)
  function napCat([c1, c2], x, z, ry) {
    const g = live(x, z, ry), cal = c2 === 'calico', w = cal ? '#ffffff' : c2, F = (c, r = .85) => [c, r, 0, 0], str = c1 === '#ffffff' ? '#f3dcc6' : c1 === '#3a3440' ? '#2a2530' : deeper(c1, .74); g.userData.noSnow = true;
    const skin = { paint: F(c1), cream: F(w), rose: F(str), inner: F('#ffb3c8'), blush: F('#ff9ab5'), bagA: F('#f4a259'), bagB: F('#3a3440') }, hs = Object.assign({}, skin, { rose: F('#ff8fa8', .4) });
    const body = new THREE.Group(); g.add(body); const b = vehMesh(cal ? [['nap'], ['napcal']] : [['nap'], ['napstr']], skin, body);
    const head = new THREE.Group(); head.position.set(0, .3, .32); body.add(head); vehMesh([['naphead']], hs, head); if (!cal) vehMesh([['naphstr']], skin, head);
    const tail = new THREE.Group(); tail.position.set(0, .08, -.42); body.add(tail); vehMesh([['naptail']], skin, tail);
    const st = { t: RND() * 10, pet: 0 };
    Z.upd.push((dt, t) => { b.scale.y = 1 + Math.sin(t * 1.6 + st.t) * .025; tail.rotation.y = Math.sin(t * .7 + st.t) * .05; head.rotation.z = Math.sin(t * .4 + st.t) * .05; head.rotation.x = 0; body.position.y = 0;
      if (st.pet > 0) { st.pet = Math.max(0, st.pet - dt); head.rotation.x = -Math.sin(st.pet * 9) * .12; body.position.y = Math.abs(Math.sin(st.pet * 7)) * .05; tail.rotation.y += Math.sin(t * 12) * .12; } });
    return st;
  }
  function catModel([c1, c2], x, z, ry) {
    if (CTX.newCat) return napCat([c1, c2], x, z, ry);
    const g = live(x, z, ry); g.userData.noSnow = true; const fur = mat(c1, { roughness: .9 }), pink = mat('#ffb3c8'), dark = mat('#2a2230');
    const body = new THREE.Group(); g.add(body);
    const b = sph(.32, fur, 0, .2, 0, body, 18, 12); b.scale.set(.85, .62, 1.25);
    const head = new THREE.Group(); head.position.set(0, .36, .3); body.add(head);
    sph(.2, fur, 0, 0, 0, head, 16, 12); for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.07, .13, 4), fur, s * .11, .17, -.02, head); e.rotation.z = -s * .3; const ei = mesh(new THREE.ConeGeometry(.04, .08, 4), pink, s * .11, .16, .01, head); ei.rotation.z = -s * .3; }
    for (const s of [-1, 1]) { const ey = box(.06, .012, .01, dark, s * .075, .02, .19, head); ey.rotation.z = s * .25; }
    sph(.022, pink, 0, -.03, .2, head, 8, 6); const muz = sph(.07, mat(c2 === 'calico' ? '#ffffff' : c2), 0, -.06, .15, head, 10, 8); muz.scale.set(1.2, .7, .8);
    if (c2 === 'calico') for (const [px, py, pz, col] of [[.15, .32, -.1, '#f4a259'], [-.12, .3, .15, '#3a3440'], [.05, .38, .25, '#f4a259']]) { const sp = sph(.13, mat(col, { roughness: .9 }), px, py, pz, body, 10, 8); sp.scale.set(1, .5, 1); }
    else { const bel = sph(.2, mat(c2, { roughness: .9 }), 0, .14, .12, body, 12, 10); bel.scale.set(.9, .5, 1); }
    for (const s of [-1, 1]) { const pw = sph(.07, mat(c2 === 'calico' ? '#ffffff' : c2), s * .1, .05, .42, body, 10, 8); pw.scale.set(1, .6, 1.3); }
    const tail = new THREE.Group(); tail.position.set(0, .08, -.35); body.add(tail); const tl = mesh(new THREE.TorusGeometry(.26, .045, 8, 16, PI * .9), fur, 0, 0, 0, tail); tl.rotation.x = PI / 2; tl.rotation.z = PI * .55;
    const st = { t: RND() * 10, pet: 0 };
    Z.upd.push((dt, t) => { b.scale.y = .62 + Math.sin(t * 1.6 + st.t) * .015; tail.rotation.y = Math.sin(t * .9 + st.t) * .35; head.rotation.z = Math.sin(t * .4 + st.t) * .08;
      if (st.pet > 0) { st.pet = Math.max(0, st.pet - dt); head.rotation.x = -Math.sin(st.pet * 9) * .12; body.position.y = Math.abs(Math.sin(st.pet * 7)) * .05; tail.rotation.y += Math.sin(t * 12) * .4; } });
    return st;
  }

  /* ---------- bushes (one instanced mesh) ---------- */
  {
    const clusters = []; for (let i = 0; i < 34; i++) { const p = lot(1.4, i < 12 ? [8, 40] : null); if (!p || (id === 'poppiloo' && p[1] > 8)) continue; if (id === 'changi') planter(p[0], p[1]); else { clusters.push(p); addCirc(p[0], p[1], .95); } }
    const n = clusters.length * 3; if (n) {
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), K(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .85 })), n); im.material.userData.fade = true; const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
      const greens = ['#8fd69a', '#9fe0a8', '#7fcf8f', '#a8e8b8', '#b8e6a0'], blooms = ['#ffc1d9', '#d9c8ff', '#ffd1b0'];
      let k = 0; for (const [x, z] of clusters) { const bloom = RND() < .3; for (let j = 0; j < 3; j++) { const a = j * 2.1 + RND(), d = j ? .55 : 0, s = .55 + RND() * .35; mtx.compose(new THREE.Vector3(x + Math.cos(a) * d, s * .55, z + Math.sin(a) * d), q, new THREE.Vector3(s, s * .8, s)); im.setMatrixAt(k, mtx); im.setColorAt(k, col.set(bloom && j === 0 ? pick(blooms) : pick(greens))); k++; } }
      im.castShadow = true; im.receiveShadow = true; Z.group.add(im);
    }
  }

  /* ---------- picnic mats, vending machines, postbox, bins ---------- */
  for (let i = 0; i < 3; i++) {
    const p = lot(1.6, [10, 45]); if (!p) continue; const [x, z] = p, ry = RND() * PI * 2;
    picnicMat(x, z, ry, RND, stat);
    (Z.discs = Z.discs || []).push({ x, z, r: 1.1, y: .11 }); if (id === 'poppiloo') (Z.noLot = Z.noLot || []).push([x, z, 1.8]); // nothing may be built on top of the mat
    const [bx, bz] = rot(x, z, ry, .72, -.5); addCirc(bx, bz, .32);                   // the basket
    for (const sx of [-.55, .55]) { const [wx, wz] = rot(x, z, ry, sx, .45); Z.seats.push({ x: wx, z: wz, ry, fx: Math.sin(ry), fz: Math.cos(ry), who: null, y: .09, label: 'Sit on the picnic mat' }); }
  }
  for (let i = 0; i < 2; i++) {
    const p = lot(1, [8, 30]); if (!p) continue; const [x, z] = p, ry = face(x, z), g = grp(x, 0, z, ry);
    { const gc = pick(['#ff8fb8', '#8fd0ff', '#c7a6ff']); vehMesh([['gacha']], { paint: gc, rose: deeper(gc, .8), bagA: '#ff7fa8', bagB: '#ffd84a', bagC: '#7fdca0', bagD: '#8fc4ff' }, g); }
    const vc = document.createElement('canvas'); vc.width = 128; vc.height = 32; const vx = vc.getContext('2d'); vx.fillStyle = '#6e3b55'; vx.beginPath(); vx.roundRect(2, 2, 124, 28, 13); vx.fill(); vx.fillStyle = '#ffe27a'; vx.font = '700 19px Fredoka, Nunito, sans-serif'; vx.textAlign = 'center'; vx.textBaseline = 'middle'; vx.fillText('100 FISH', 64, 17);
    const vt = new THREE.CanvasTexture(vc); vt.colorSpace = THREE.SRGBColorSpace; plane(.46, .115, K(new THREE.MeshStandardMaterial({ map: vt, emissive: '#ffffff', emissiveMap: vt, emissiveIntensity: .45, roughness: .3, transparent: true })), 0, .54, .402, 0, g);
    // a glowing GACHA sign on top: these are the Kitty Gacha machines
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64; const sx2 = sc.getContext('2d'); sx2.fillStyle = '#ff5fa2'; sx2.beginPath(); sx2.roundRect(4, 4, 248, 56, 26); sx2.fill();
    sx2.fillStyle = '#fff'; sx2.font = 'bold 38px sans-serif'; sx2.textAlign = 'center'; sx2.textBaseline = 'middle'; sx2.fillText('★ GACHA ★', 128, 34);
    const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace; plane(.8, .2, K(new THREE.MeshStandardMaterial({ map: st, emissive: '#ffffff', emissiveMap: st, emissiveIntensity: .7, roughness: .4, transparent: true })), 0, 1.9, .43, 0, g);
    { const cb = box(1, 2.4, .8, K(new THREE.MeshBasicMaterial({ visible: false })), 0, 0, 0, g); Z.camBlock.push(cb); } // the camera stays in front of it too
    addBox(x, z, 1, .8, ry); const [fx, fz] = rot(x, z, ry, 0, 1.05); spots.push({ kind: 'gacha', x: fx, z: fz, cx: x, cz: z, r: 1.4, ry });
  }
  {
    const p = lot(.6, [8, 30]); if (p) { const [x, z] = byLamp(p, .4), ry = face(x, z), g = grp(x, 0, z, ry); const red = mat('#e8384f', { roughness: .45 }); box(.55, .95, .45, red, 0, 0, 0, g); const tp = mesh(new THREE.CylinderGeometry(.275, .275, .45, 18, 1, false, 0, PI), red, 0, .95, 0, g); tp.rotation.z = PI / 2; tp.rotation.y = PI / 2; box(.32, .04, .05, mat('#2a2230'), 0, .72, .23, g); addCirc(x, z, .4); }
  }
  for (let i = 0; i < 3; i++) { let p = lot(.5, [6, 40]); if (!p) continue; p = byLamp(p, .3); const g = grp(p[0], 0, p[1], 0); cyl(.26, .22, .8, mat('#7fcf8f', { roughness: .5 }), 0, 0, 0, g, 14); cyl(.29, .29, .08, mat('#5ab06a'), 0, .8, 0, g, 14); addCirc(p[0], p[1], .3); }

  /* ---------- bunting between neighbouring lamps ---------- */
  {
    const L = Z.lamps || [], pos = [], col = [], rope = [], used = new Set(), cols = ['#ff8fb8', '#ffd84a', '#8fd0ff', '#9be3a8', '#c7a6ff', '#ffb38a'].map(c => new THREE.Color(c));
    for (let i = 0; i < L.length; i++) {
      if (used.has(i)) continue; let best = -1, bd = 1e9;
      for (let j = 0; j < L.length; j++) { if (j === i || used.has(j)) continue; const d = Math.hypot(L[i].x - L[j].x, L[i].z - L[j].z); if (d > 5 && d < 16 && d < bd && (Math.abs(L[i].x - L[j].x) < .6 || Math.abs(L[i].z - L[j].z) < .6)) { bd = d; best = j; } }
      if (best < 0) continue; used.add(i); used.add(best);
      const a = L[i], b = L[best], y0 = Math.min(a.h, b.h) - .15, N = Math.round(bd / .55), dx = (b.x - a.x) / bd, dz = (b.z - a.z) / bd;
      if (Z.missions.some(m => { const s = Math.sin(m.ry), c = Math.cos(m.ry); for (let k = 0; k <= 8; k++) { const x = a.x + (b.x - a.x) * k / 8 - m.x, z = a.z + (b.z - a.z) * k / 8 - m.z, f = x * s + z * c; if (f > -2 && f < 24 && Math.abs(x * c - z * s) < 3.4 + f * .12) return true; } return false; })) continue; // no flags across an escape room's door and signs
      const yAt = u => y0 - Math.sin(u * PI) * .9;
      for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N; rope.push(a.x + (b.x - a.x) * u0, yAt(u0), a.z + (b.z - a.z) * u0, a.x + (b.x - a.x) * u1, yAt(u1), a.z + (b.z - a.z) * u1); }
      for (let k = 1; k < N; k++) { const u = k / N, cx = a.x + (b.x - a.x) * u, cz = a.z + (b.z - a.z) * u, cy = yAt(u), c = cols[k % cols.length];
        pos.push(cx - dx * .17, cy, cz - dz * .17, cx + dx * .17, cy, cz + dz * .17, cx, cy - .36, cz); for (let v = 0; v < 3; v++) col.push(c.r, c.g, c.b); }
    }
    if (pos.length) {
      const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); fg.computeVertexNormals();
      const fm = new THREE.Mesh(fg, K(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .6 }))); fm.castShadow = false; Z.group.add(fm);
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rope, 3)); Z.group.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7 })));
    }
  }

  /* ---------- butterflies around the flowers ---------- */
  {
    const cs = (Z.flw || []).slice(); while (cs.length < 8) { const p = lot(.5, [6, 40]); if (!p) break; cs.push(p); }
    const n = CTX.q === 'high' ? 40 : 24, aC = new Float32Array(n * 3), aP = new Float32Array(n), aCol = new Float32Array(n * 3), cols = ['#ff8fb8', '#ffd84a', '#8fd0ff', '#ffffff', '#c7a6ff', '#ffb38a'].map(c => new THREE.Color(c));
    for (let i = 0; i < n; i++) { const c = cs[i % cs.length]; aC[i * 3] = c[0] + (Math.random() - .5) * 2; aC[i * 3 + 1] = .9 + Math.random() * .8; aC[i * 3 + 2] = c[1] + (Math.random() - .5) * 2; aP[i] = Math.random() * 100; const k = cols[i % cols.length]; aCol[i * 3] = k.r; aCol[i * 3 + 1] = k.g; aCol[i * 3 + 2] = k.b; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(aC, 3)); g.setAttribute('aP', new THREE.BufferAttribute(aP, 1)); g.setAttribute('aCol', new THREE.BufferAttribute(aCol, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uPx: { value: 1 } },
      vertexShader: `uniform float uT, uPx; attribute float aP; attribute vec3 aCol; varying vec3 vC; varying float vF;
        void main(){ float t = uT * .5 + aP; vec3 p = position + vec3(sin(t * .9) * 1.6 + sin(t * 2.3) * .3, sin(t * 1.7) * .35 + sin(t * 5.) * .08, cos(t * .7) * 1.6);
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = .34 * uPx / max(1., -mv.z); vC = aCol; vF = abs(sin(uT * 14. + aP * 3.)); }`,
      fragmentShader: `varying vec3 vC; varying float vF;
        void main(){ vec2 q = gl_PointCoord - .5; q.x /= max(.2, vF); float w = length(vec2(abs(q.x) - .2, (q.y + .05) * 1.1)) - .2; float lw = length(vec2(abs(q.x) - .13, (q.y - .22) * 1.6)) - .12;
          float a = 1. - smoothstep(-.02, .02, min(w, lw)); float body = (1. - smoothstep(.02, .05, abs(gl_PointCoord.x - .5))) * step(abs(q.y), .3);
          vec3 c = mix(vC, vec3(.35, .2, .3), body); a = max(a, body); if (a < .05) discard; gl_FragColor = vec4(c, a); }` });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; Z.group.add(pts);
    const v2 = new THREE.Vector2(); Z.upd.push((dt, t) => { m.uniforms.uT.value = t; if (CTX.renderer) { CTX.renderer.getDrawingBufferSize(v2); m.uniforms.uPx.value = v2.y / 1.27; } });
  }

  /* ---------- a little market street with fairy lights ---------- */
  {
    const NS = 5, W = NS * 3.1, p = lot(W / 2 + .5, [16, 40]) || lot(W / 2 + .5, [30, 70]) || lot(5, [14, 60]);
    if (p) {
      const n = p === null ? 0 : (lotClear(p[0], p[1], W / 2 + .5) ? NS : 3), w = n * 3.1, [x, z] = p, ry = face(x, z), g = grp(x, 0, z, ry);
      const names = ['KOPI', 'KUEH', ...['SATAY', 'TOYS', 'FLOWERS', 'BOOKS', 'FRUITS', 'SNACKS'].sort(() => RND() - .5).slice(0, 3)].sort(() => RND() - .5);
      const lights = []; Z.market = { x, z, ry, w };
      for (let i = 0; i < n; i++) { const lx = -w / 2 + 1.55 + i * 3.1; marketStall(names[i % names.length], i, RND, g, lx, names[i % names.length]); lights.push(lx); }
      { const [cx, cz] = rot(x, z, ry, 0, -.07); addBox(cx, cz, w + .3, 2.4, ry); }
      // fairy lights strung along the front
      const lp = [], N = Math.round(w / .4);
      for (let k = 0; k <= N; k++) { const u = k / N, lx = -w / 2 + u * w, ly = 2.75 - Math.sin(u * PI * n) * .18 * 0 - Math.abs(Math.sin(u * PI * n)) * .25, [wx, wz] = rot(x, z, ry, lx, 1.12); lp.push(wx, ly - .6, wz); }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const lm = new THREE.PointsMaterial({ size: .32, map: CTX.DOT, color: '#ffe6a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const fl = new THREE.Points(lg, lm); fl.frustumCulled = false; Z.group.add(fl);
      Z.upd.push((dt, t) => { lm.size = .28 + Math.sin(t * 3) * .05; });
    }
  }

  /* ---------- more trees and flower beds to fill the open ground ---------- */
  for (let i = 0; i < 6; i++) { const p = lot(2.2, [10, 45]); if (p && flowers) flowers(p[0], p[1], 1.8, 14); }
  // keep the first view clear: no tree in a cone in front of the spawn (or just behind it, where the camera sits)
  const yaw = Z.spawn[2] || 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  const inView = (x, z) => { const dx = x - sx, dz = z - sz, d = Math.hypot(dx, dz), f = (dx * fx + dz * fz) / (d || 1); return d < 18 || (d < 34 && f > .72); };
  if (id !== 'changi') for (let i = 0, n = 0; i < 60 && n < 22; i++) { const p = lot(2.4, n < 8 ? [14, 45] : null); if (p && !inView(p[0], p[1]) && !(id === 'poppiloo' && p[1] > 8)) { townTree(p[0], p[1], .8 + RND() * .45); n++; } }
  function townTree(x, z, s) {
    const u = RND(); leafyTree(x, z, s, RND, { kind: u < .45 ? 'round' : u < .7 ? 'tall' : 'rain', leaf: pick(['green', 'green', 'lime', 'lime', 'pink', 'gold']) });
    addCirc(x, z, .4 * s); (Z.canopy = Z.canopy || []).push([x, z, 2.4 * s]);
  }

  /* ---------- extras per area ---------- */
  if (id === 'ecp' || id === 'poppiloo') {
    // kites over the beach, each flown by a kitty standing on the sand: the string runs from its raised paw up to the
    // kite with a gentle sag, the kite faces its flyer and bobs on the breeze, and the kitty gives it a little tug now and then
    const kc = [['#ff6f9f', '#ffd84a'], ['#7fc8ff', '#ffffff'], ['#9be36a', '#ff9a3a'], ['#c7a6ff', '#ff8fb8']];
    kc.forEach(([a, b], i) => {
      let fp = null; for (let k = 0; k < 300 && !fp; k++) { const fx = -50 + i * 33 + (RND() - .5) * 16, fz = 25 + RND() * 9; if (inB(fx, fz) && lotClear(fx, fz, 1.2) && !onPath(fx, fz, 1.2)) fp = [fx, fz]; }
      if (!fp) return; const [fx, fz] = fp; addCirc(fx, fz, .45);
      const x = fx + (RND() - .5) * 6, kz = fz + 13 + RND() * 4, ky = 13 + RND() * 5, kg = live(x, kz, 0); kg.position.y = ky;
      const sh = new THREE.Shape(); sh.moveTo(0, 1); sh.lineTo(.7, 0); sh.lineTo(0, -1.3); sh.lineTo(-.7, 0); sh.closePath();
      const km = mesh(new THREE.ShapeGeometry(sh), K(new THREE.MeshStandardMaterial({ color: a, side: THREE.DoubleSide, roughness: .5, emissive: a, emissiveIntensity: .15 })), 0, 0, 0, kg); km.castShadow = false;
      const cr = box(.04, 2.3, .02, mat(b), 0, -1.3, .01, kg); cr.castShadow = false; const cr2 = box(1.4, .04, .02, mat(b), 0, -.02, .01, kg); cr2.castShadow = false;
      for (let k = 0; k < 5; k++) { const bw = mesh(new THREE.ConeGeometry(.1, .2, 3), mat(k % 2 ? a : b), 0, -1.6 - k * .35, 0, kg); bw.rotation.z = PI / 2; bw.castShadow = false; }
      const bridle = new THREE.Object3D(); bridle.position.set(0, -.25, .02); kg.add(bridle);
      // the string: 24 points, rebuilt every frame between the paw and the kite
      const NP = 24, sp = new Float32Array(NP * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      const line = new THREE.Line(lg, K(new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 }))); line.frustumCulled = false; line.userData.live = true;
      const look = randomLook(RND); delete look.bag; let av = null, paw = null; const A = new THREE.Vector3(), Bv = new THREE.Vector3();
      Z.upd.push((dt, t) => {
        // made on the first frame, after the zone's static batching, like the walking kitties
        if (!av) { av = makeAvatar(look, { shells: 12, lowShells: 8 }); av.g.position.set(fx, 0, fz); av.g.userData.live = true; Z.group.add(av.g); paw = new THREE.Object3D(); paw.position.set(0, -.3, .02); av.armR.add(paw); Z.group.add(line);
          // a little kite reel in the paws: a spool with string wound on it and two grips
          const reel = new THREE.Group(); reel.position.set(-.1, -.27, .06); reel.rotation.z = PI / 2; av.armR.add(reel);
          const rm = new THREE.Mesh(new THREE.CylinderGeometry(.075, .075, .2, 16), mat(b)); reel.add(rm);
          for (const e of [-1, 1]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .025, 18), mat(a)); d.position.y = e * .11; reel.add(d); }
          const grip = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .42, 8), mat('#ffffff')); reel.add(grip); }
        const kx = x + Math.sin(t * .35 + i) * 1.5, kyy = ky + Math.sin(t * .6 + i * 2) * .8, tug = Math.max(0, Math.sin(t * .9 + i * 1.7)) ** 6;
        kg.position.set(kx, kyy + tug * .6, kz); kg.rotation.set(-.3, Math.atan2(fx - kx, fz - kz), Math.sin(t * .8 + i) * .25, 'YXZ');
        av.g.rotation.y = Math.atan2(kx - fx, kz - fz); av.anim(0, dt);
        av.armR.rotation.set(-1.95 + tug * .3, 0, .32); av.armL.rotation.set(-1.95 + tug * .3, 0, -.32); if (av.head) av.head.rotation.x = -.3;
        av.g.updateMatrixWorld(true); paw.getWorldPosition(A); bridle.getWorldPosition(Bv);
        const len = A.distanceTo(Bv), sag = len * (.05 - tug * .03);
        for (let k = 0; k < NP; k++) { const u = k / (NP - 1); sp[k * 3] = A.x + (Bv.x - A.x) * u; sp[k * 3 + 1] = A.y + (Bv.y - A.y) * u - 4 * u * (1 - u) * sag; sp[k * 3 + 2] = A.z + (Bv.z - A.z) * u; }
        lg.attributes.position.needsUpdate = true;
      });
    });
    for (let i = 0; i < 3; i++) { const p = lot(1.7, null, { zr: [22, 40] }); if (!p) continue; sandcastle(p[0], p[1]); }
    for (let i = 0; i < 4; i++) { const p = lot(1.2, null, { zr: [22, 46] }); if (!p) continue; const g = grp(p[0], 0, p[1], RND() * PI); const tt = new THREE.CanvasTexture(P.stripes(pick(['#ff8fb8', '#8fd0ff', '#ffd84a']), '#ffffff', 6)); tt.colorSpace = THREE.SRGBColorSpace; const tw = plane(1.0, 1.9, K(new THREE.MeshStandardMaterial({ map: tt, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20 })), 0, .055, 0, 0, g); tw.rotation.x = -PI / 2; tw.userData.live = true; tw.renderOrder = 42; (Z.lay = Z.lay || []).push({ m: tw, r: 1 }); }
  }
  function sandcastle(x, z) { putCastle(stat, x, z, face(x, z) + (RND() - .5) * .5, (Z.sandN = (Z.sandN ?? 2) + 1) % 6, addCirc); }
  if (id === 'punggol') {
    // kayaks paddling along the waterway
    for (let i = 0; i < 3; i++) {
      const lane = (i - 1) * 4.5, z0 = i % 2 ? 35 : -95, kg = live(lane, z0, 0);
      const hull = sph(.5, mat(['#ff9a3a', '#ffd84a', '#ff6f9f'][i], { roughness: .4 }), 0, .12, 0, kg, 16, 8); hull.scale.set(.75, .35, 4.2);
      const av = sph(.22, mat(PASTEL[i + 2]), 0, .45, 0, kg, 12, 10); sph(.17, mat('#ffe0c8'), 0, .78, 0, kg, 12, 10); cyl(.18, .18, .12, mat('#ff8fb8'), 0, .88, 0, kg, 12);
      const pd = new THREE.Group(); pd.position.set(0, .55, 0); kg.add(pd); const ps = cyl(.025, .025, 2.4, mat('#6e3b55'), 0, -1.2, 0, pd, 6); ps.rotation.z = PI / 2; ps.position.set(0, 0, 0); for (const s of [-1, 1]) { const bl = box(.08, .3, .18, mat('#8fd0ff'), s * 1.2, -.15, 0, pd); }
      const spd = 1.4 + i * .3, len = i % 2 ? 43 : 55, base = z0; // (between the bridge and the south bank)
      Z.upd.push((dt, t) => { const u = (t * spd / len + i * .3) % 2, k = u < 1 ? u : 2 - u; kg.position.z = base + k * len; kg.rotation.y = u < 1 ? 0 : PI; pd.rotation.z = Math.sin(t * 3 + i) * .45; pd.rotation.y = Math.sin(t * 3 + i) * .2; kg.position.y = Math.sin(t * 2 + i) * .03; });
    }
    for (let i = 0; i < 4; i++) { const p = lot(1.1, [8, 40]); if (p) bike(p[0], p[1], RND() * PI); }
  }
  function bike(x, z, ry) {
    const g = grp(x, 0, z, ry), fr = mat(pick(['#ff6f9f', '#7fc8ff', '#9be36a', '#ffd84a']), { roughness: .4 }), tyre = mat('#3a3440');
    for (const s of [-1, 1]) { const w = mesh(new THREE.TorusGeometry(.33, .04, 8, 20), tyre, 0, .37, s * .55, g); w.rotation.y = PI / 2; }
    const a = cyl(.03, .03, 1.1, fr, 0, 0, 0, g, 6); a.position.set(0, .62, 0); a.rotation.x = PI / 2; const b = cyl(.03, .03, .6, fr, 0, 0, 0, g, 6); b.position.set(0, .55, -.25); b.rotation.x = .5;
    box(.08, .05, .26, mat('#3a3440'), 0, .92, -.25, g); const hb = cyl(.025, .025, .5, mat('#c8ccd8', { metalness: .5 }), 0, 0, 0, g, 6); hb.position.set(0, .98, .45); hb.rotation.z = PI / 2;
    box(.3, .2, .22, mat('#ffffff'), 0, .75, .62, g); addCirc(x, z, .5);
  }
  if (id === 'changi') {
    for (let i = 0; i < 3; i++) { const p = lot(1, [8, 40]); if (!p) continue; const g = grp(p[0], 0, p[1], RND() * PI), st = mat('#c8ccd8', { metalness: .5, roughness: .35 });
      box(.8, .06, 1.1, st, 0, .2, 0, g); box(.8, .9, .05, st, 0, .2, -.55, g); for (const [a, b] of [[-.35, -.45], [.35, -.45], [-.35, .45], [.35, .45]]) sph(.07, mat('#3a3440'), a, .07, b, g, 8, 6);
      box(.7, .45, .9, mat(pick(PASTEL)), 0, .26, 0, g); box(.55, .3, .6, mat(pick(PASTEL)), 0, .71, -.1, g); addCirc(p[0], p[1], .6); }
  }

  /* ---------- winter extras: soft drifts and a little snow family (they grow in as snow settles) ---------- */
  {
    const spots2 = []; for (let i = 0; i < 46; i++) { const p = lot(1.2, i < 20 ? [6, 36] : null, { path: false }); if (p) spots2.push(p); }
    const sm = K(new THREE.MeshStandardMaterial({ color: '#f6f9ff', roughness: .85, emissive: '#c8d6ff', emissiveIntensity: .08 }));
    const geo = new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI / 2);
    const im = new THREE.InstancedMesh(geo, sm, spots2.length * 2), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const heaps = []; let k = 0; for (const [x, z] of spots2) for (let j = 0; j < 2; j++) { const s = .5 + RND() * .9, a = RND() * PI * 2; e.set(0, a, 0); q.setFromEuler(e);
      mtx.compose(new THREE.Vector3(x + (j ? Math.cos(a) * s * .8 : 0), 0, z + (j ? Math.sin(a) * s * .8 : 0)), q, new THREE.Vector3(s * 1.5, s * (.22 + RND() * .12), s)); im.setMatrixAt(k++, mtx); const E = mtx.elements; heaps.push([E[12], E[14], Math.cos(a), Math.sin(a), s * 1.5, E[5], s]); }
    // how high the snow is heaped at x, z (shadows lie on top of it)
    Z.heapY = (x, z) => { if (!im.visible) return 0; let y = 0; for (const [hx, hz, c, n, a, h, b] of heaps) { const dx = x - hx, dz = z - hz; if (dx * dx + dz * dz > a * a) continue; const u = (dx * c - dz * n) / a, v = (dx * n + dz * c) / b, r = 1 - u * u - v * v; if (r > 0) y = Math.max(y, h * Math.sqrt(r) * im.scale.y); } return y; };
    im.count = k; im.receiveShadow = true; im.userData.noSnow = true; im.visible = false; Z.group.add(im);
    const fam = []; for (let i = 0; i < 3; i++) { const p = lot(.9, [8, 26]); if (p) fam.push(miniSnowman(p[0], p[1], .38 + i * .08)); }
    (Z.winter = Z.winter || []).push(v => { im.visible = v > .02; im.scale.y = Math.min(1, v * 1.2); const f = Math.max(0, Math.min(1, (v - .55) / .35)); for (const g of fam) { g.visible = f > .01; g.scale.setScalar(g.userData.s * (.2 + .8 * f)); } });
  }
  function miniSnowman(x, z, s) {
    const g = live(x, z, face(x, z)); g.userData.noSnow = true; g.userData.s = s; g.visible = false;
    const sn = mat('#f8fbff', { roughness: .9 }), coal = mat('#2a2230', { roughness: .4 }), sc = mat(pick(['#ff7aa8', '#7fc8ff', '#9be36a', '#c8a0ff']), { roughness: .8 });
    sph(.75, sn, 0, .65, 0, g, 18, 14); sph(.52, sn, 0, 1.55, 0, g, 16, 12); sph(.38, sn, 0, 2.2, 0, g, 16, 12);
    for (const d of [-1, 1]) sph(.055, coal, d * .13, 2.3, .33, g, 8, 6);
    const nose = mesh(new THREE.ConeGeometry(.06, .3, 8), mat('#ff9a3a'), 0, 2.22, .45, g); nose.rotation.x = PI / 2;
    const scarf = mesh(new THREE.TorusGeometry(.4, .09, 8, 20), sc, 0, 1.92, 0, g); scarf.rotation.x = PI / 2;
    for (const d of [-1, 1]) { const arm = cyl(.03, .04, .8, mat('#7a5232', { roughness: .9 }), 0, 0, 0, g, 5); arm.position.set(d * .75, 1.7, 0); arm.rotation.z = d * -1.1; }
    return g;
  }

  CTX.g = prevG;
  return stat;
}

// the treats from the carts: also what the kitty holds after buying one
export function treatModel(k, p, s = 1) {
  const g = new THREE.Group(); g.scale.setScalar(s); p.add(g); // userData.left(0..1): how much is still there
  if (k === 'icecream') { const c = mesh(new THREE.ConeGeometry(.06, .2, 14), K(M('#e8b070', { roughness: .8 })), 0, .1, 0, g); c.rotation.x = PI; const a = sph(.07, K(M('#ffb3cf', { roughness: .5 })), 0, .22, 0, g, 14, 10), b = sph(.06, K(M('#fff1c8', { roughness: .5 })), 0, .32, 0, g, 14, 10), h = sph(.018, K(M('#e8384f')), 0, .39, 0, g, 8, 6);
    g.userData.left = f => { h.visible = f > .9; b.visible = f > .4; b.scale.setScalar(f > .9 ? 1 : .82); b.position.y = f > .9 ? .32 : .305; a.scale.setScalar(f > .4 ? 1 : .86); a.position.y = f > .4 ? .22 : .208; }; }
  else { cyl(.07, .055, .2, K(new THREE.MeshStandardMaterial({ color: '#fff3ea', roughness: .15, transparent: true, opacity: .38, depthWrite: false })), 0, 0, 0, g, 16).renderOrder = 1; const tea = cyl(.0655, .052, .19, K(M('#e2b48c', { roughness: .4 })), 0, .003, 0, g, 16); for (let i = 0; i < 7; i++) sph(.0165, K(M('#3a2430', { roughness: .3 })), Math.cos(i * .9) * .049, .022 + (i % 2) * .022, Math.sin(i * .9) * .049, g, 6, 4); cyl(.071, .071, .015, K(M('#ffffff')), 0, .2, 0, g, 16); const st = cyl(.01, .01, .16, K(M('#ff6f9f')), .02, .2, 0, g, 8); st.rotation.z = -.2;
    g.userData.left = f => { const h = .08 + .92 * f; tea.scale.set(.86 + .14 * f, h, .86 + .14 * f); tea.position.y = .003 + .095 * h; }; }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
