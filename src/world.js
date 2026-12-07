// Open world: five stylised Singapore places, avatars, walking NPCs.
import { THREE, CTX, PI, V3, TX, M, mesh, box, cyl, sph, grp, plane, fx, glowSprite, mkRng, clamp } from './core.js';
import * as P from './tex.js';
import { MISSIONS, DIFF } from './rooms.js';

export const ZONES = {
  gardens: { name: 'Gardens by the Bay', sub: 'Marina South · night', song: 'gardens', amb: 'night', map: [72, 64] },
  punggol: { name: 'Punggol', sub: 'Waterway · sunset', song: 'punggol', amb: 'city', map: [80, 20] },
  amk: { name: 'Ang Mo Kio Hub', sub: 'Town centre · afternoon', song: 'amk', amb: 'city', map: [56, 32] },
  ecp: { name: 'East Coast Park', sub: 'Beach · sunny day', song: 'ecp', amb: 'beach', map: [86, 56] },
  changi: { name: 'Changi Airport', sub: 'Terminal · dusk', song: 'changi', amb: 'airport', map: [104, 40] }
};
export let Z = null;
let RND = Math.random; const ri = n => Math.floor(RND() * n), pick = a => a[ri(a.length)];

/* ================= avatars ================= */
export const SHIRTS = ['#e64a3b', '#2f7ae5', '#2fb36a', '#f2b632', '#9b59d0', '#ff7aa8', '#1fb5b5', '#f4f4f4', '#333a44', '#ff8a2a'];
const SKINS = ['#f1c9a5', '#e0ac7e', '#c68a5c', '#8d5a3b', '#f6d7bd'];
const HAIRS = ['#1d1612', '#3b2a1f', '#6b4a2a', '#9a9a9a', '#c9a15a', '#2a2a2a'];
const PANTS = ['#2b3442', '#1f2a44', '#5a4a3a', '#3a3a3a', '#6b7a8a', '#c9b48a'];
export function makeAvatar(o = {}) {
  const g = new THREE.Group();
  const sk = M(o.skin || SKINS[0], { roughness: .7 }), sh = M(o.shirt || SHIRTS[0], { roughness: .8 }), pa = M(o.pants || PANTS[0], { roughness: .85 }), hr = M(o.hair || HAIRS[0], { roughness: .9 }), sho = M('#222', { roughness: .6 });
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const torso = add(new THREE.CapsuleGeometry(.2, .36, 4, 10), sh, 0, 1.26, 0); torso.scale.set(1.15, 1, .75);
  const head = new THREE.Group(); head.position.set(0, 1.72, 0); g.add(head);
  add(new THREE.SphereGeometry(.16, 18, 14), sk, 0, 0, 0, head);
  const hair = add(new THREE.SphereGeometry(.17, 18, 10, 0, PI * 2, 0, PI * .55), hr, 0, .02, -.01, head); hair.rotation.x = -.25;
  if (o.hat) { add(new THREE.CylinderGeometry(.17, .18, .1, 16), M(o.hat), 0, .12, 0, head); const b = add(new THREE.BoxGeometry(.2, .02, .16), M(o.hat), 0, .08, .16, head); }
  for (const x of [-.06, .06]) add(new THREE.SphereGeometry(.018, 8, 6), M('#1a1a1a'), x, .02, .145, head);
  add(new THREE.CylinderGeometry(.06, .07, .08, 10), sk, 0, 1.56, 0);
  const limb = (x, y, len, r, mat, hand) => { const p = new THREE.Group(); p.position.set(x, y, 0); g.add(p); add(new THREE.CapsuleGeometry(r, len, 4, 8), mat, 0, -len / 2 - r, 0, p); if (hand) add(new THREE.SphereGeometry(r * 1.1, 8, 6), sk, 0, -len - r * 2, 0, p); return p; };
  const armL = limb(-.29, 1.48, .42, .055, sh, 1), armR = limb(.29, 1.48, .42, .055, sh, 1);
  const legL = limb(-.11, .96, .62, .075, pa), legR = limb(.11, .96, .62, .075, pa);
  for (const l of [legL, legR]) add(new THREE.BoxGeometry(.13, .08, .24), sho, 0, -.86, .04, l);
  if (o.bag) add(new THREE.BoxGeometry(.3, .38, .14), M(o.bag, { roughness: .7 }), 0, 1.25, -.2);
  const av = { g, head, armL, armR, legL, legR, phase: Math.random() * 6, anim(speed, dt) {
    av.phase += dt * (3 + speed * 1.7) * (speed > .05 ? 1 : 0);
    const k = Math.min(1, speed / 3), s = Math.sin(av.phase) * .7 * k;
    legL.rotation.x = s; legR.rotation.x = -s; armL.rotation.x = -s * .8; armR.rotation.x = s * .8;
    if (speed < .05) { legL.rotation.x *= .8; legR.rotation.x *= .8; }
    torso.position.y = 1.26 + Math.abs(Math.cos(av.phase)) * .04 * k;
  } };
  return av;
}
export const randomLook = r => ({ shirt: SHIRTS[Math.floor(r() * SHIRTS.length)], skin: SKINS[Math.floor(r() * SKINS.length)], hair: HAIRS[Math.floor(r() * HAIRS.length)], pants: PANTS[Math.floor(r() * PANTS.length)], hat: r() < .25 ? ['#c8322b', '#1f4f8f', '#f4f4f4', '#2f6b3a'][Math.floor(r() * 4)] : null, bag: r() < .3 ? ['#3a3a3a', '#7a2531', '#1f4f8f'][Math.floor(r() * 3)] : null });

/* ================= world helpers ================= */
function addBox(x, z, w, d, ry = 0) { if (Math.abs(Math.sin(ry)) > .7) [w, d] = [d, w]; Z.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); }
function addCirc(x, z, r) { Z.circs.push({ x, z, r }); }
export function blockedW(x, z, r = .35) {
  const b = Z.bounds; if (x < b[0] + r || x > b[1] - r || z < b[2] + r || z > b[3] - r) return true;
  for (const c of Z.boxes) { const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true; }
  for (const c of Z.circs) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) ** 2) return true;
  return false;
}
function ground(canvas, rep, col = '#fff', size = 600) { const t = TX(canvas, rep, rep); const g = plane(size, size, M(col, { map: t, roughness: .95 }), 0, 0, 0); g.rotation.x = -PI / 2; g.receiveShadow = true; return g; }
function patch(canvas, x, z, w, d, rep = [1, 1], y = .02, ry = 0, rough = .9) { const t = TX(canvas, rep[0], rep[1]); const p = plane(w, d, M('#fff', { map: t, roughness: rough }), x, y, z); p.rotation.set(-PI / 2, 0, ry); p.receiveShadow = true; return p; }
function disc(canvas, x, z, r, rep = 4, y = .03) { const t = TX(canvas, rep, rep); const p = mesh(new THREE.CircleGeometry(r, 48), M('#fff', { map: t, roughness: .9 }), x, y, z); p.rotation.x = -PI / 2; p.castShadow = false; p.receiveShadow = true; return p; }
function water(x, z, w, d, col = '#1d4b63', y = -.15) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,255,255,${.04 + Math.random() * .08})`; g.lineWidth = 1 + Math.random() * 2; const yy = Math.random() * 256, xx = Math.random() * 256; g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 10, yy - 3, xx + 22, yy); g.stroke(); }
  const t = TX(c, w / 12, d / 12); const m = plane(w, d, M('#fff', { map: t, roughness: .12, metalness: .55, envMapIntensity: 1.2 }), x, y, z); m.rotation.x = -PI / 2; m.castShadow = false;
  Z.upd.push((dt, tt) => { t.offset.x = tt * .01; t.offset.y = Math.sin(tt * .2) * .02; });
  return m;
}
function sky(stops, stars = false, sun = null) {
  const t = TX(P.skyGrad(stops)); const s = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); s.renderOrder = -10; Z.group.add(s); Z.sky = s;
  if (stars) { const st = new THREE.Mesh(new THREE.SphereGeometry(470, 32, 16, 0, PI * 2, 0, PI * .5), new THREE.MeshBasicMaterial({ map: TX(P.starfield(), 3, 1), side: THREE.BackSide, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })); Z.group.add(st); }
  if (sun) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: CTX.DOT, color: sun.col, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(sun.size, sun.size, 1); sp.position.copy(new V3(...sun.dir).normalize().multiplyScalar(440)); Z.group.add(sp); }
}
function lights({ hemi, sun, amb = 0 }) {
  Z.group.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  if (amb) Z.group.add(new THREE.AmbientLight('#ffffff', amb));
  const d = new THREE.DirectionalLight(sun.col, sun.int); Z.sunDir = new V3(...sun.dir).normalize();
  if (CTX.q === 'high') { d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = c.bottom = -45; c.right = c.top = 45; c.near = 1; c.far = 260; d.shadow.bias = -.0004; d.shadow.normalBias = .04; }
  Z.group.add(d); Z.group.add(d.target); Z.sun = d;
}
function building(o) {
  const { x, z, w, d, h, ry = 0, face, emis, roof = '#8a8a8a', base = null, colide = true, rep = [1, 1], tint = '#fff' } = o;
  const g = grp(x, 0, z, ry);
  const fm = M(tint, { map: TX(face, rep[0], rep[1]), roughness: .7 }); if (emis) { fm.emissive = new THREE.Color('#fff'); fm.emissiveMap = TX(emis, rep[0], rep[1]); fm.emissiveIntensity = o.ei || 1.1; }
  const rm = M(roof, { roughness: .8 });
  const b = box(w, h, d, [fm, fm, rm, rm, fm, fm], 0, 0, 0, g); Z.camBlock.push(b);
  if (base) box(w + .3, 1.2, d + .3, M(base, { roughness: .8 }), 0, 0, 0, g);
  if (colide) addBox(x, z, w + .2, d + .2, ry);
  return g;
}
function hdb(x, z, ry, col, floors = 14, night = false, s = 1) {
  const w = 30, d = 10, h = floors * 2.8;
  const g = grp(x, 0, z, ry);
  const t = TX(P.hdbFace(col, s, .35, night), 4, floors / 12);
  const fm = M('#fff', { map: t, roughness: .8 }); if (night) { fm.emissive = new THREE.Color('#fff'); fm.emissiveMap = TX(P.hdbFace(col, s, .35, true), 4, floors / 12); fm.emissiveIntensity = .35; }
  const side = M('#efeae0', { roughness: .85 }), roofM = M(col, { roughness: .7 });
  const b = box(w, h - 3, d, [side, side, roofM, side, fm, fm], 0, 3, 0, g); Z.camBlock.push(b);
  box(w + .6, .6, d + .6, roofM, 0, h, 0, g);
  // void deck pillars
  for (let i = -3; i <= 3; i++) for (const zz of [-d / 2 + .6, d / 2 - .6]) box(.6, 3, .6, side, i * 4.6, 0, zz, g);
  box(w - 2, 3, .3, M('#d9d2c3'), 0, 0, 0, g);
  const tx = TX(P.sign(`BLK ${100 + (s * 37) % 600}`, col, '#fff', 256, 96, 48)); plane(3, 1.1, M('#fff', { map: tx }), w / 2 - 3, h - 2, d / 2 + .02, 0, g);
  addBox(x, z, w, d, ry);
  return g;
}
function rainTree(x, z, s = 1) { cyl(.25 * s, .4 * s, 3.5 * s, M('#5a4632', { roughness: 1 }), x, 0, z); const m = M(pick(['#3f6e32', '#4a7a36', '#35612c']), { roughness: .9 }); for (let i = 0; i < 4; i++) { const b = sph((2.2 + RND()) * s, m, x + (RND() - .5) * 3 * s, (4.2 + RND()) * s, z + (RND() - .5) * 3 * s, null, 10, 8); b.scale.y = .6; } addCirc(x, z, .5 * s); }
function palm(x, z, s = 1) {
  const lean = (RND() - .5) * .3; const g = grp(x, 0, z, RND() * 6); const tr = cyl(.14 * s, .22 * s, 7 * s, M('#8a6a48', { roughness: 1 }), 0, 0, 0, g, 8); tr.rotation.z = lean;
  const top = new V3(-Math.sin(lean) * 3.5 * s, 7 * s, 0); const lm = M('#3d7a33', { roughness: .8, side: THREE.DoubleSide });
  for (let i = 0; i < 8; i++) { const l = mesh(new THREE.PlaneGeometry(.7 * s, 3.4 * s), lm, top.x, top.y, top.z, g); l.rotation.set(-1.1, i / 8 * PI * 2, 0, 'YXZ'); l.geometry.translate(0, 1.6 * s, 0); }
  addCirc(x, z, .35 * s);
}
function lamp(x, z, col = '#ffe2a8', h = 4.2) { cyl(.06, .09, h, M('#3a3f44', { metalness: .6, roughness: .4 }), x, 0, z, null, 8); const b = sph(.18, new THREE.MeshStandardMaterial({ color: '#fff', emissive: col, emissiveIntensity: 2.2 }), x, h + .1, z, null, 10, 8); b.castShadow = false; glowSprite(col, 2.2, x, h + .1, z); addCirc(x, z, .15); }
function bench(x, z, ry = 0) { const g = grp(x, 0, z, ry); const w = M('#8a5a3a', { roughness: .8 }); box(1.6, .06, .45, w, 0, .45, 0, g); box(1.6, .4, .05, w, 0, .55, -.2, g); for (const xx of [-.7, .7]) box(.06, .45, .45, M('#333'), xx, 0, 0, g); addBox(x, z, 1.6, .5, ry); }
function flowers(x, z, r, n = 30) { const cols = ['#ff5d8f', '#ffd21f', '#ff7a2a', '#c05cff', '#ffffff']; for (let i = 0; i < n; i++) { const a = RND() * 6.28, d = Math.sqrt(RND()) * r; const f = sph(.12 + RND() * .08, M(pick(cols), { roughness: .7 }), x + Math.cos(a) * d, .15, z + Math.sin(a) * d, null, 6, 5); f.castShadow = false; } }
function signBoard(text, x, y, z, ry, w = 6, h = 1.4, bg = '#0f3b2e', fg = '#fff', glow = .6, p) { const ph = Math.max(48, Math.round(512 * h / w)); const t = TX(P.sign(text, bg, fg, 512, ph, Math.min(Math.round(ph * .55), Math.round(900 / Math.max(4, text.length))))); const m = plane(w, h, new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: glow }), x, y, z, ry, p); return m; }

// a mission entrance: door on a wall + floating token marker + beam
function missionDoor(id, x, z, ry, doorCol = '#5b3a22') {
  const g = grp(x, 0, z, ry); const m = MISSIONS[id], col = DIFF[m.diff].color;
  box(1.5, 2.5, .2, M('#2a2420'), 0, 0, 0, g); box(1.2, 2.2, .12, M(doorCol, { roughness: .6 }), 0, 0, .1, g);
  sph(.06, M('#c9952f', { metalness: .9, roughness: .3 }), .45, 1.1, .2, g);
  signBoard(m.name.toUpperCase(), 0, 2.95, .13, 0, Math.min(5.5, .9 + m.name.length * .17), .55, '#14181c', col, .9, g);
  const tok = new THREE.Group(); tok.position.set(0, 3.9, 1.2); g.add(tok);
  const coin = mesh(new THREE.CylinderGeometry(.42, .42, .08, 32), new THREE.MeshStandardMaterial({ color: '#f2c04a', metalness: .9, roughness: .25, emissive: '#c08a10', emissiveIntensity: .8 }), 0, 0, 0, tok); coin.rotation.x = PI / 2;
  const ring = mesh(new THREE.TorusGeometry(.42, .04, 8, 32), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.5 }), 0, 0, 0, tok);
  glowSprite(col, 3, 0, 0, 0, tok);
  const beam = mesh(new THREE.CylinderGeometry(.35, .6, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, 30, 0, tok); fx(beam);
  const pad = mesh(new THREE.RingGeometry(.9, 1.3, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .55, depthWrite: false }), 0, .05, 1.4, g); pad.rotation.x = -PI / 2;
  const wp = new V3(0, 0, 1.6).applyAxisAngle(new V3(0, 1, 0), ry);
  Z.missions.push({ id, x: x + wp.x, z: z + wp.z, ry, tok, coin });
  Z.upd.push((dt, t) => { tok.rotation.y = t * 1.6; tok.position.y = 3.9 + Math.sin(t * 2) * .15; pad.material.opacity = .35 + Math.sin(t * 3) * .2; });
}

/* ================= zone builders ================= */
const BUILD = {
  gardens() {
    Z.bounds = [-90, 90, -62, 90]; Z.spawn = [0, 34, 0]; Z.night = true;
    sky([[0, '#05081c'], [.42, '#141a44'], [.5, '#3a2a5e'], [.56, '#1a1630'], [1, '#0a0a14']], true, { col: '#e8eeff', size: 26, dir: [-.4, .5, -.6] });
    lights({ hemi: ['#7080c8', '#1a1420', .5], sun: { col: '#aab8ff', int: .55, dir: [-.4, .8, -.5] }, amb: .08 });
    Z.fog = ['#141432', 70, 420];
    ground(P.grass('#2f5a2a'), 120);
    disc(P.paving('#8d8a96', '#7a7784'), 0, -12, 34, 14);
    patch(P.paving('#8d8a96', '#7a7784'), 0, 48, 6, 60, [1, 10]);
    patch(P.paving('#8d8a96', '#7a7784'), -30, 22, 60, 5, [10, 1], .021);
    water(0, -150, 600, 170, '#0e2236', -.2); box(600, .6, 1, M('#4a4a52'), 0, 0, -63);
    // Supertrees with a light show
    const trees = [[0, -18, 30], [16, -6, 25], [-17, -8, 27], [10, -30, 22], [-12, -32, 24], [24, -24, 18], [-26, -22, 19], [4, 4, 17], [-6, -46, 21]];
    const pts = [];
    trees.forEach(([x, z, h], i) => {
      const lat = TX(P.lattice(['#8c4b8f', '#5b4fa8', '#a84b6a'][i % 3]), 3, h / 6);
      const tm = M('#fff', { map: lat, roughness: .7, emissive: '#3a1a40', emissiveIntensity: .35 });
      mesh(new THREE.CylinderGeometry(1.0, 2.2, h, 14, 1, true), tm, x, h / 2, z);
      const cm = new THREE.MeshStandardMaterial({ color: '#2a1030', map: TX(P.lattice('#ff7ad9'), 8, 1), emissive: '#ff4fd8', emissiveIntensity: 1.2, side: THREE.DoubleSide, transparent: true, opacity: .92 });
      const can = mesh(new THREE.CylinderGeometry(h * .27, 1.0, 4, 20, 1, true), cm, x, h + 2, z); can.castShadow = true;
      for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2; pts.push(x + Math.cos(a) * h * .27, h + 4, z + Math.sin(a) * h * .27); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; pts.push(x + Math.cos(a) * 1.4, h * .55, z + Math.sin(a) * 1.4); }
      addCirc(x, z, 2.3); Z.st = Z.st || []; Z.st.push({ cm, i });
    });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const pm = new THREE.PointsMaterial({ size: .7, map: CTX.DOT, color: '#ffe6ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const pp = new THREE.Points(pg, pm); Z.group.add(pp);
    Z.upd.push((dt, t) => { Z.st.forEach(({ cm, i }) => { const h = (t * .05 + i * .11) % 1; cm.emissive.setHSL(h, .9, .55); cm.emissiveIntensity = 1 + Math.sin(t * 2 + i) * .4; }); pm.size = .6 + Math.sin(t * 5) * .15; });
    // skyway between the two tallest
    const a = new V3(0, 20, -18), b = new V3(-17, 20, -8); const cur = new THREE.CatmullRomCurve3([a, new V3((a.x + b.x) / 2, 19, (a.z + b.z) / 2), b]);
    mesh(new THREE.TubeGeometry(cur, 30, .5, 8), M('#c9ccd6', { metalness: .6, roughness: .4, emissive: '#5a5aff', emissiveIntensity: .3 }), 0, 0, 0);
    // domes
    const dome = (x, z, r, sy, inner) => {
      const gm = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: .22, roughness: .05, metalness: .3, side: THREE.DoubleSide, depthWrite: false });
      const d = mesh(new THREE.SphereGeometry(r, 40, 20, 0, PI * 2, 0, PI / 2), gm, x, 0, z); d.scale.y = sy; d.castShadow = false;
      const wf = mesh(new THREE.SphereGeometry(r * 1.002, 24, 10, 0, PI * 2, 0, PI / 2), new THREE.MeshBasicMaterial({ color: '#9fb8d0', wireframe: true, transparent: true, opacity: .35 }), x, 0, z); wf.scale.y = sy;
      for (let i = 0; i < 12; i++) { const s = sph(1.5 + RND() * 2.5, M('#2f6e3a', { roughness: .9, emissive: '#0a3a1a', emissiveIntensity: .4 }), x + (RND() - .5) * r, 1.5, z + (RND() - .5) * r, null, 8, 6); s.scale.y = 1.4; }
      if (inner) { cyl(1, r * .35, r * sy * .8, M('#3a5a3a', { roughness: .9, emissive: '#0a2a1a', emissiveIntensity: .5 }), x, 0, z, null, 12); const wfall = plane(2.5, r * sy * .7, new THREE.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: .6 }), x, r * sy * .35, z + r * .2); fx(wfall); }
      const l = new THREE.PointLight('#9fe8c8', 30, r * 1.5, 1.5); l.position.set(x, r * .3, z); Z.group.add(l);
      addCirc(x, z, r);
    };
    dome(-55, 22, 22, .55, false); dome(-28, 62, 17, .9, true);
    missionDoor('dome', -28 + 17.4, 58, PI / 2, '#2f5d8a');
    // maintenance hut
    const hut = grp(20, 0, 8, -.6); box(6, 3, 4.5, M('#fff', { map: TX(P.planks('#6b4a2e'), 2, 1), roughness: .8 }), 0, 0, 0, hut); const rf = mesh(new THREE.ConeGeometry(4.6, 1.8, 4), M('#6b2a22', { roughness: .8 }), 0, 3.9, 0, hut); rf.rotation.y = PI / 4; rf.scale.set(1, 1, .8); addCirc(20, 8, 3.3);
    missionDoor('hut', 20 + Math.sin(-.6) * 2.3, 8 + Math.cos(-.6) * 2.3, -.6, '#5b3a22');
    // Marina Bay skyline
    const mbs = grp(70, 0, -120, -.25);
    for (let i = 0; i < 3; i++) { const t = box(11, 70, 18, M('#fff', { map: TX(P.facade({ base: '#cfd6dc', win: '#2a3440', cols: 8, rows: 30, glass: true, s: i + 3 }), 1, 1), emissive: '#fff', emissiveMap: TX(P.emissiveWindows({ cols: 8, rows: 30, lit: .5, glass: true, s: i + 3 })), emissiveIntensity: .9, roughness: .3 }), -26 + i * 26, 0, 0, mbs); t.rotation.z = (i - 1) * .02; }
    box(100, 3, 14, M('#c9ccd6', { roughness: .4, emissive: '#4a4a6a', emissiveIntensity: .4 }), 8, 70, 0, mbs);
    for (let i = 0; i < 16; i++) { const h = 30 + RND() * 70; box(12 + RND() * 10, h, 12, M('#fff', { map: TX(P.facade({ base: '#3a4250', win: '#1a2028', cols: 6, rows: 18, glass: true, s: 20 + i })), emissive: '#fff', emissiveMap: TX(P.emissiveWindows({ cols: 6, rows: 18, lit: .45, glass: true, s: 20 + i })), emissiveIntensity: .85, roughness: .4 }), -160 + i * 20, 0, -175 - RND() * 30); }
    const fl = grp(-90, 0, -120); mesh(new THREE.TorusGeometry(26, .5, 8, 60), new THREE.MeshStandardMaterial({ color: '#ddd', emissive: '#7fd8ff', emissiveIntensity: 1.2 }), 0, 32, 0, fl); for (let i = 0; i < 12; i++) { const s = box(.3, 52, .3, M('#bbb'), 0, 6, 0, fl); s.rotation.z = i / 12 * PI; s.position.y = 32; s.position.x = 0; s.geometry.translate(0, -26, 0); }
    // lamps, benches, flowers
    for (let i = 0; i < 8; i++) lamp(-3.5, 24 + i * 8, '#ffd9a8'), lamp(3.5, 20 + i * 8, '#ffd9a8');
    for (let i = 0; i < 6; i++) bench(-6, 26 + i * 9, PI / 2);
    for (let i = 0; i < 10; i++) flowers(-60 + RND() * 120, 10 + RND() * 70, 3, 20);
    for (let i = 0; i < 14; i++) { const x = (RND() < .5 ? -1 : 1) * (40 + RND() * 40), z = -40 + RND() * 120; if (Math.hypot(x + 55, z - 22) > 26 && Math.hypot(x + 28, z - 62) > 21) rainTree(x, z, 1 + RND() * .4); }
    signBoard('GARDENS BY THE BAY', 0, 3, 78, PI, 9, 1.5, '#123b2a', '#e9ffd8');
    box(9.5, 3.6, .4, M('#2a3a30'), 0, 0, 78.3);
    addBox(0, 78.3, 9.5, .6);
  },
  punggol() {
    Z.bounds = [-80, 80, -80, 80]; Z.spawn = [20, 40, 0];
    sky([[0, '#2a3a78'], [.32, '#a45a8a'], [.46, '#ff9a5a'], [.5, '#ffd08a'], [1, '#3a2a30']], false, { col: '#ffcf8a', size: 70, dir: [-1, .12, .1] });
    lights({ hemi: ['#ffb8a0', '#3a2a30', .7], sun: { col: '#ffb070', int: 2.2, dir: [-1, .35, .15] } });
    Z.fog = ['#d89a8a', 90, 420];
    ground(P.grass('#4f7d3a'), 120);
    // waterway along z with bridges
    water(0, 0, 18, 200, '#2a5a70', -.4); patch(P.planks('#9a7a52'), -10.5, 0, 3, 200, [1, 40], .03); patch(P.planks('#9a7a52'), 10.5, 0, 3, 200, [1, 40], .03);
    for (const z of [-30, 30]) { box(18, .5, 4, M('#d8d0c0', { roughness: .7 }), 0, 0, z); for (const s of [-1.9, 1.9]) box(18, 1.1, .12, M('#ff7a2a'), 0, .5, z + s); }
    addBox(0, -60, 18, 56); addBox(0, 0, 18, 56); addBox(0, 60, 18, 56);
    const cols = ['#2fb3a6', '#f2a03a', '#e2557a', '#5b7fe0', '#8ac43f', '#c066d6'];
    [[-40, -50, 0], [-45, -10, PI / 2], [-40, 35, 0], [45, -45, 0], [50, -5, PI / 2], [38, 62, 0]].forEach(([x, z, ry], i) => hdb(x, z, ry, cols[i], 12 + ri(6), false, i + 3));
    // LRT viaduct + train
    for (let x = -78; x <= 78; x += 12) { box(1.4, 8, 1.4, M('#c9c4b8'), x, 0, -66); addCirc(x, -66, 1); }
    box(160, .8, 4, M('#d8d2c4'), 0, 8, -66);
    const tr = grp(-70, 8.8, -66); box(14, 3, 2.8, M('#f4f4f4', { roughness: .4 }), 0, 0, 0, tr); box(14, 1, 2.85, M('#2fb3a6'), 0, .6, 0, tr); box(13, .9, 2.9, M('#1a2a3a', { roughness: .2, metalness: .5 }), 0, 1.6, 0, tr);
    Z.upd.push((dt, t) => { const k = (t * .06) % 2, u = k < 1 ? k : 2 - k; tr.position.x = -70 + u * 140; });
    // boathouse (easy) + storeroom door at block (mid)
    const bh = grp(17, 0, 14, -PI / 2); box(7, 3.2, 5, M('#fff', { map: TX(P.planks('#4f6170'), 2, 1), roughness: .8 }), 0, 0, 0, bh); box(7.6, .4, 5.6, M('#2a3a48'), 0, 3.2, 0, bh); addBox(17, 14, 5.4, 7.4);
    missionDoor('boat', 17 + 2.6, 14, PI / 2, '#3c4a55');
    missionDoor('store', -39.7, -4, PI / 2, '#7a8a96');
    for (let i = 0; i < 12; i++) lamp(-12.5, -70 + i * 13, '#ffe0b0'), lamp(12.5, -64 + i * 13, '#ffe0b0');
    for (let i = 0; i < 16; i++) { const x = (RND() < .5 ? -1 : 1) * (18 + RND() * 12), z = -55 + RND() * 120; rainTree(x, z, .9 + RND() * .3); }
    for (let i = 0; i < 6; i++) bench(-14.2, -50 + i * 20, PI / 2);
    signBoard('PUNGGOL WATERWAY', 22, 2.8, 30, -PI / 2, 7, 1.3, '#1f4f6f', '#fff');
  },
  amk() {
    Z.bounds = [-80, 80, -75, 75]; Z.spawn = [0, 30, 0];
    sky([[0, '#3a78c8'], [.42, '#7ab0e8'], [.5, '#cfe4f4'], [1, '#9aa8b0']], false, { col: '#fff6d8', size: 50, dir: [.3, .9, .4] });
    lights({ hemi: ['#cfe6ff', '#5a5040', .9], sun: { col: '#fff1d6', int: 2.6, dir: [.4, .9, .5] } });
    Z.fog = ['#c4d6e4', 90, 420];
    ground(P.paving('#c7bfb0', '#b5ad9e', 12), 60);
    patch(P.asphalt(), 0, 0, 12, 200, [1, 12], .025); patch(P.asphalt(), -40, 0, 12, 200, [1, 12], .026, PI / 2);
    // AMK Hub mall
    const mall = building({ x: 0, z: -45, w: 64, d: 32, h: 18, face: P.facade({ base: '#e8e4dc', win: '#5a7a90', cols: 10, rows: 4, glass: true, s: 7 }), rep: [3, 1], roof: '#bcb6aa' });
    signBoard('AMK HUB', 0, 19.6, -28.9, 0, 14, 3, '#c8102e', '#fff', 1);
    box(66, .4, 6, M('#d0cdc6'), 0, 5.4, -27); for (const x of [-30, -15, 0, 15, 30]) cyl(.25, .25, 5.4, M('#aaa'), x, 0, -24.5, null, 10), addCirc(x, -24.5, .3);
    signBoard('CINEMA', 26, 3.4, -28.85, 0, 5, 1.1, '#1b1b3a', '#ffcf5a', 1);
    missionDoor('cinema', 26, -29.1, 0, '#3a1420');
    // bus interchange
    const bi = grp(45, 0, 0); box(26, .4, 12, M('#e2e2e2'), 0, 4.5, 0, bi); for (const x of [-12, -4, 4, 12]) for (const z of [-5, 5]) { cyl(.2, .2, 4.5, M('#888'), x, 0, z, bi, 8); addCirc(45 + x, z, .3); }
    for (let i = 0; i < 2; i++) { const b = grp(40 + i * 10, 0, -2 + i * 3, PI / 2); box(2.5, 3, 11, M('#f2f2f2', { roughness: .4 }), 0, .4, 0, b); box(2.55, 1, 10, M('#1a2a3a', { roughness: .2, metalness: .5 }), 0, 1.9, 0, b); box(2.6, .5, 11, M('#7a3a9a'), 0, 1.2, 0, b); for (const zz of [-3.5, 3.5]) for (const xx of [-1.2, 1.2]) { const w = cyl(.45, .45, .3, M('#111'), xx, .45, zz, b, 12); w.rotation.z = PI / 2; } addBox(40 + i * 10, -2 + i * 3, 11, 2.6); }
    signBoard('BUS INTERCHANGE', 45, 5.6, 6.1, 0, 8, 1.1, '#00704a', '#fff');
    // hawker centre
    const hc = grp(-38, 0, 22); box(24, .5, 16, M('#c95a3a', { roughness: .7 }), 0, 6, 0, hc); const rf = mesh(new THREE.ConeGeometry(15, 3, 4), M('#b04a2e', { roughness: .7 }), 0, 7.9, 0, hc); rf.rotation.y = PI / 4; rf.scale.set(1.15, 1, .78);
    for (const x of [-11, -3.5, 3.5, 11]) for (const z of [-7.5, 7.5]) { cyl(.3, .3, 6, M('#d8d0c0'), x, 0, z, hc, 10); addCirc(-38 + x, 22 + z, .35); }
    for (let i = 0; i < 6; i++) { const tx = -46 + (i % 3) * 8, tz = 18 + Math.floor(i / 3) * 8; cyl(.9, .9, .06, M('#e9e3d6'), tx, .75, tz, null, 16); cyl(.1, .1, .75, M('#888'), tx, 0, tz, null, 8); for (let k = 0; k < 4; k++) { const a = k * PI / 2; cyl(.2, .2, .45, M('#d84a3a'), tx + Math.cos(a) * 1.3, 0, tz + Math.sin(a) * 1.3, null, 10); } addCirc(tx, tz, 1.1); }
    box(22, 2.6, 2, M('#e2ddd2'), -38, 0, 14 - 1); addBox(-38, 13, 22, 2);
    for (let i = 0; i < 5; i++) signBoard(['CHICKEN RICE', 'CHAR KWAY TEOW', 'LAKSA', 'KOPI · TEH', 'SATAY'][i], -46 + i * 4, 2.9, 14.06, 0, 3.6, .7, ['#c8322b', '#1f4f8f', '#e07a1a', '#3a2a1a', '#2f6b3a'][i], '#fff', .8);
    signBoard('HAWKER CENTRE', -38, 6.9, 30.1, PI, 8, 1.2, '#7a2a1a', '#ffe9b0');
    missionDoor('kitchen', -38, 12.0 + 0, PI, '#8a8f94');
    // HDB around
    const cols = ['#d86a3a', '#3a8ad8', '#d8b83a', '#6ab83a'];
    [[-55, -45, PI / 2], [65, -50, PI / 2], [60, 50, 0], [-60, 60, 0]].forEach(([x, z, ry], i) => hdb(x, z, ry, cols[i], 12 + ri(5), false, i + 11));
    for (let i = 0; i < 14; i++) { const x = (RND() - .5) * 140, z = 35 + RND() * 30; if (Math.abs(x) > 8) rainTree(x, z, 1 + RND() * .3); }
    for (let i = 0; i < 10; i++) lamp(-7.5, -60 + i * 13), lamp(7.5, -60 + i * 13);
  },
  ecp() {
    Z.bounds = [-90, 90, -50, 58]; Z.spawn = [0, -12, PI];
    sky([[0, '#2a78d8'], [.42, '#6ab4f0'], [.5, '#d8eefc'], [1, '#8ab0c0']], false, { col: '#fffbe8', size: 60, dir: [-.2, .8, .6] });
    lights({ hemi: ['#d8f0ff', '#c8b080', 1.0], sun: { col: '#fff4dc', int: 2.8, dir: [-.25, .85, .5] } });
    Z.fog = ['#cfe8f6', 90, 460];
    ground(P.grass('#5a8f3a'), 120);
    patch(P.sand(), 0, 32, 600, 40, [50, 4], .02);
    water(0, 200, 800, 300, '#2f8fb0', -.1); box(600, .3, 1, M('#d8c690'), 0, -.2, 52);
    patch(P.asphalt(), 0, 4, 5, 300, [1, 30], .03, PI / 2); patch(P.paving('#c9b48a', '#b8a378', 4), 0, -4, 300, 3, [60, 1], .031);
    for (let i = 0; i < 30; i++) palm(-85 + i * 6 + RND() * 3, 16 + RND() * 8, .9 + RND() * .4);
    for (let i = 0; i < 14; i++) rainTree(-85 + i * 13 + RND() * 4, -30 - RND() * 14, 1 + RND() * .3);
    for (let i = 0; i < 4; i++) { const sx = -150 + i * 100; const s = grp(sx, 0, 230); box(40, 6, 8, M('#3a3a42'), 0, 0, 0, s); box(16, 6, 7, M('#e8e8e8'), 8, 6, 0, s); }
    for (let i = 0; i < 5; i++) { const x = -70 + i * 35; const um = grp(x, 0, 36); cyl(.05, .05, 2.4, M('#eee'), 0, 0, 0, um, 6); mesh(new THREE.ConeGeometry(1.6, .7, 10), M(pick(['#e64a3b', '#2f7ae5', '#f2b632', '#2fb36a'])), 0, 2.5, 0, um); }
    // lifeguard tower
    const lt = grp(18, 0, 34); for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) box(.25, 3, .25, M('#b08a5a'), x, 0, z, lt);
    box(4.2, 2.6, 4.2, M('#fff', { map: TX(P.planks('#e04a3a'), 2, 1) }), 0, 3, 0, lt); box(3.2, 2.6, 3.2, M('#fff', { map: TX(P.planks('#f4f4f4'), 2, 1) }), 0, 0, 0, lt); const rf = mesh(new THREE.ConeGeometry(3.5, 1.2, 4), M('#f4f4f4'), 0, 6.2, 0, lt); rf.rotation.y = PI / 4;
    signBoard('LIFEGUARD', 18, 6.0, 31.85, PI, 3.2, .7, '#c8322b', '#fff');
    addBox(18, 34, 4, 4);
    missionDoor('tower', 18, 32.3, PI, '#e04a3a');
    // bunker in the dunes
    const bk = grp(-42, 0, -18); const bm = mesh(new THREE.SphereGeometry(9, 24, 10, 0, PI * 2, 0, PI / 2), M('#6f8a4a', { roughness: 1 }), 0, 0, 0, bk); bm.scale.y = .45; box(7, 3.4, 3, M('#fff', { map: TX(P.concrete('#8a877e'), 2, 1) }), 0, 0, 7.2, bk); addCirc(-42, -18, 8.6);
    missionDoor('bunker', -42, -18 + 8.75, 0, '#4a4a42');
    signBoard('EAST COAST PARK', 0, 2.8, -45, 0, 9, 1.4, '#1a6a8a', '#fff'); box(9.5, 3.4, .4, M('#2a3a30'), 0, 0, -45.3); addBox(0, -45.3, 9.5, .6);
    for (let i = 0; i < 9; i++) bench(-60 + i * 15, -8, 0);
    for (let i = 0; i < 12; i++) lamp(-80 + i * 15, -1);
  },
  changi() {
    Z.bounds = [-85, 85, -60, 85]; Z.spawn = [0, 28, 0]; Z.night = true;
    sky([[0, '#1a1a48'], [.36, '#5a3a78'], [.46, '#e8706a'], [.5, '#ffb87a'], [.53, '#3a2a40'], [1, '#141420']], true, { col: '#ff9a6a', size: 60, dir: [1, .08, .3] });
    lights({ hemi: ['#b88ab8', '#2a2030', .65], sun: { col: '#ff9a70', int: 1.5, dir: [1, .3, .3] } });
    Z.fog = ['#5a3a5a', 80, 420];
    ground(P.asphalt(false), 80, '#9a9a9a');
    patch(P.paving('#b8b2a8', '#a8a298', 10), 0, -18, 200, 30, [20, 3], .02);
    for (let i = 0; i < 40; i++) { const s = glowSprite(i % 2 ? '#7fd0ff' : '#ffd27a', .8, -100 + i * 5, .3, 70); }
    patch(P.asphalt(true), 0, 70, 8, 260, [1, 20], .025, PI / 2);
    // terminal
    building({ x: 0, z: -45, w: 150, d: 22, h: 14, face: P.facade({ base: '#cfd6dc', win: '#3a4a5a', cols: 12, rows: 3, glass: true, s: 41 }), emis: P.emissiveWindows({ cols: 12, rows: 3, lit: .8, glass: true, s: 41 }), rep: [6, 1], roof: '#a8b0b8', ei: .7 });
    signBoard('TERMINAL 5', 0, 15.6, -33.9, 0, 18, 2.4, '#5a2a6a', '#fff', 1.1);
    signBoard('BAGGAGE HALL B', -30, 3.4, -33.85, 0, 6, .9, '#14181c', '#ffd27a', 1);
    missionDoor('baggage', -30, -34.1, 0, '#7a8a96');
    // glass dome with indoor waterfall
    const dx = -45, dz = 8; const gm = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: .2, roughness: .05, metalness: .4, side: THREE.DoubleSide, depthWrite: false });
    const dm = mesh(new THREE.SphereGeometry(18, 36, 18, 0, PI * 2, 0, PI / 2), gm, dx, 0, dz); dm.scale.y = .62;
    const wfm = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: .55, side: THREE.DoubleSide }); const wfall = mesh(new THREE.CylinderGeometry(1.6, .8, 11, 20, 1, true), wfm, dx, 0, dz); fx(wfall);
    const wpool = mesh(new THREE.CircleGeometry(5, 30), M('#2f8fb0', { roughness: .1, metalness: .6 }), dx, .05, dz); wpool.rotation.x = -PI / 2;
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; const s = sph(2, M('#2f6e3a', { roughness: .9, emissive: '#0a3a1a', emissiveIntensity: .4 }), dx + Math.cos(a) * 10, 2 + (i % 3) * 2, dz + Math.sin(a) * 10, null, 8, 6); s.scale.y = 1.3; }
    const wl = new THREE.PointLight('#a8e0ff', 50, 30, 1.4); wl.position.set(dx, 8, dz); Z.group.add(wl); glowSprite('#bfe8ff', 14, dx, 11, dz);
    addCirc(dx, dz, 18);
    // control tower
    const ct = grp(48, 0, 6); cyl(2.2, 3, 42, M('#e8e8e8', { roughness: .5 }), 0, 0, 0, ct, 20); cyl(7, 4, 4, M('#2a3a4a', { roughness: .15, metalness: .6, emissive: '#3a8aff', emissiveIntensity: .6 }), 0, 42, 0, ct, 24); cyl(7.5, 7.5, .8, M('#e8e8e8'), 0, 46, 0, ct, 24);
    const beacon = sph(.6, new THREE.MeshBasicMaterial({ color: '#ff3030' }), 0, 48, 0, ct); const bg = glowSprite('#ff4040', 8, 0, 48, 0, ct);
    Z.upd.push((dt, t) => { const on = (t % 1.4) < .2; beacon.visible = bg.visible = on; });
    box(14, 5, 10, M('#d8dce0', { roughness: .6 }), 0, 0, 0, ct); Z.camBlock.push(ct.children[ct.children.length - 1]); addBox(48, 6, 14.4, 10.4);
    missionDoor('control', 48, 11.2, 0, '#5a6a7a');
    // planes
    const plane3 = (x, z, ry, s = 1) => { const p = grp(x, 0, z, ry); const wm = M('#f4f4f4', { roughness: .4, metalness: .2 }); const f = cyl(2 * s, 2 * s, 36 * s, wm, 0, 3.4 * s, 0, p, 20); f.rotation.x = PI / 2; f.position.set(0, 3.4 * s, 0); const nose = sph(2 * s, wm, 0, 3.4 * s, 18 * s, p, 16, 10); nose.scale.z = 1.6; box(36 * s, .5 * s, 6 * s, wm, 0, 2.6 * s, 1 * s, p); box(.6 * s, 7 * s, 5 * s, M('#5a2a6a'), 0, 4 * s, -16 * s, p); box(12 * s, .4 * s, 3 * s, wm, 0, 5 * s, -16 * s, p); for (const xx of [-7, 7]) { const e = cyl(1 * s, 1 * s, 4 * s, M('#bbb', { metalness: .6 }), xx * s, 1.3 * s, 3 * s, p, 14); e.rotation.x = PI / 2; e.position.y = 1.6 * s; } return p; };
    plane3(-20, 40, .3); addBox(-20, 40, 14, 34, .3); addBox(-20, 40, 36, 6, .3); plane3(25, 45, -.4); addBox(25, 45, 14, 34, -.4); addBox(25, 45, 36, 6, -.4);
    const fly = plane3(-300, 120, PI / 2, .9); Z.upd.push((dt, t) => { const k = (t * .02) % 1; fly.position.set(-260 + k * 600, Math.max(0, (k - .45) * 200), 78); fly.rotation.z = 0; fly.rotation.x = -Math.min(.25, Math.max(0, (k - .45) * 1.5)); });
    for (let i = 0; i < 10; i++) lamp(-60 + i * 13, -22, '#ffe0b0', 6);
    for (let i = 0; i < 8; i++) palm(-70 + i * 18, -26 + (i % 2) * 2, 1);
  }
};

/* ================= NPCs ================= */
const NAMES = ['Uncle Tan', 'Auntie Mei', 'Ravi', 'Siti', 'Jun Hao', 'Priya', 'Ah Boy', 'Mr Lim', 'Nurul', 'Wei Ling', 'Kumar', 'Farah', 'Marcus', 'Jia Hui', 'Ah Ma', 'Darren', 'Aisyah', 'Mr Goh'];
const GEN = ["Wah, so hot today sia. Need bubble tea.", "You tried the escape rooms? Easy one only 1 or 2 rooms lah.", "My friend did a Hard one. Four rooms, got countdown some more!", "The Extreme one at Changi got TEN rooms. Ten! Siao liao.", "Don't anyhow press the codes ah. Hard locks jam if you keep guessing.", "Shiok! Just finished my chicken rice.", "Can lah, sure can one. Just bring your notebook.", "Eh, if you finish faster than expected, they give you extra tokens leh.", "Every time you go back in, the codes change. Cannot memorise one.", "I heard the Mid ones have two or three rooms.", "Look at the glowing coins. That's where the rooms are.", "Use the notebook leh. Write everything down.", "Hints got limit one. Hard only four, Extreme five for the whole thing!", "Walao, my rank still New Recruit. Ten tokens then Lock Picker.", "Got hidden lucky coins inside the rooms. Drag things around.", "Weather very nice today, right?", "Later I go makan. Want to come?", "Sometimes the clue is under the rug one. Check properly."];
const LOCAL = {
  gardens: ["The Supertrees light up every night, very nice one.", "The hut under the big Supertree got a token on top. Go see.", "The dome archive is Mid level. Two or three rooms.", "Walk along the bay, can see the whole skyline."],
  punggol: ["The LRT come very fast one.", "Cycling along the waterway damn shiok.", "Block 268 storeroom ah? The town council lock everything.", "The boathouse one quite easy. Good for start."],
  amk: ["Hawker centre got the best char kway teow.", "Waiting for my bus so long already.", "The cinema upstairs? Hard one. Four, five rooms with timer.", "Uncle at the back kitchen always lock up early."],
  ecp: ["Later go eat satay by the lagoon.", "People say the old bunker got four rooms inside. And a timer!", "The lifeguard tower one is easy. Try that first.", "Wah the sea breeze very nice."],
  changi: ["Flight delayed again. Never mind, can explore.", "The indoor waterfall very nice ah.", "Control Tower Lockdown is Extreme. Must be fast to get the bonus.", "Baggage Hall B got four or five rooms. Don't play play."]
};
function freePoint(r = .6) { for (let k = 0; k < 60; k++) { const b = Z.bounds; const x = b[0] + 4 + RND() * (b[1] - b[0] - 8), z = b[2] + 4 + RND() * (b[3] - b[2] - 8); if (!blockedW(x, z, r + .4)) return [x, z]; } return [Z.spawn[0], Z.spawn[1]]; }
function makeNPCs(id, n = 10) {
  for (let i = 0; i < n; i++) {
    const look = randomLook(RND); const av = makeAvatar(look); const [x, z] = freePoint(); av.g.position.set(x, 0, z); Z.group.add(av.g);
    Z.npcs.push({ av, name: NAMES[(i * 7 + id.length) % NAMES.length], lines: [...GEN, ...LOCAL[id], ...LOCAL[id]], tgt: null, wait: RND() * 4, speed: 1.1 + RND() * .5, ry: RND() * 6, talkT: 8 + RND() * 20, bubble: null, bubbleT: 0, look });
  }
}
export function updateNPCs(dt, t, px, pz) {
  for (const n of Z.npcs) {
    const p = n.av.g.position; let sp = 0;
    const dP = Math.hypot(px - p.x, pz - p.z);
    if (n.face && t < n.face) { n.ry = Math.atan2(px - p.x, pz - p.z); }
    else if (n.wait > 0) n.wait -= dt;
    else {
      if (!n.tgt) { const [x, z] = freePoint(); const d = Math.hypot(x - p.x, z - p.z); n.tgt = d > 45 ? [p.x + (x - p.x) * 45 / d, p.z + (z - p.z) * 45 / d] : [x, z]; }
      const dx = n.tgt[0] - p.x, dz = n.tgt[1] - p.z, d = Math.hypot(dx, dz);
      if (d < .6 || dP < 1.2) { if (d < .6) { n.tgt = null; n.wait = 2 + RND() * 6; } }
      else { const nx = p.x + dx / d * n.speed * dt, nz = p.z + dz / d * n.speed * dt; if (blockedW(nx, nz, .35)) { n.tgt = null; n.wait = .5; } else { p.x = nx; p.z = nz; sp = n.speed; } n.ry = Math.atan2(dx, dz); }
    }
    let dr = ((n.ry - n.av.g.rotation.y + PI * 3) % (PI * 2)) - PI; n.av.g.rotation.y += dr * Math.min(1, dt * 6);
    n.av.anim(sp, dt);
    n.talkT -= dt; if (n.talkT < 0) { n.talkT = 14 + RND() * 25; if (dP < 22) { n.bubble = pick(n.lines); n.bubbleT = t + 5; } }
    if (n.bubble && t > n.bubbleT) n.bubble = null;
  }
}
export function npcTalk(n, t) { n.bubble = pick(n.lines); n.bubbleT = t + 6; n.face = t + 4; n.wait = Math.max(n.wait, 4); return n.bubble; }

/* ================= build / dispose ================= */
export function buildZone(id) {
  RND = mkRng(id.length * 9173 + id.charCodeAt(0) * 31);
  Z = { id, group: new THREE.Group(), boxes: [], circs: [], upd: [], missions: [], npcs: [], camBlock: [], bounds: [-80, 80, -80, 80], spawn: [0, 0, 0] };
  CTX.g = Z.group;
  BUILD[id]();
  makeNPCs(id, 11);
  return Z;
}
