// Detailed street props for the town: market stalls with real-looking goods (kopi, kueh, satay,
// fruit, flowers, toys, books, snacks) and picnic mats you can sit on. Everything is built from
// soft rounded shapes with painted textures so it sits nicely next to the fluffy kitties.
import { THREE, CTX, PI, M, mesh, grp } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as P from './tex.js';

const K = m => { m.userData.keep = true; return m; };
let UPD = null; export const setUpd = a => { UPD = a; }; // the zone's per-frame update list
const MC = {}; const mat = (c, o = {}) => { const k = c + JSON.stringify(o); return MC[k] || (MC[k] = K(M(c, Object.assign({ roughness: .7 }, o)))); };
const TC = {}; const tex = (k, f, rx = 1, ry = 1) => { if (!TC[k]) { const t = new THREE.CanvasTexture(f()); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; TC[k] = t; } return TC[k]; };
const tmat = (k, f, o = {}, rx, ry) => MC['t:' + k] || (MC['t:' + k] = K(new THREE.MeshStandardMaterial(Object.assign({ map: tex(k, f, rx, ry), roughness: .7 }, o))));
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// bottom-aligned rounded box, like core's box()
export const rbox = (w, h, d, r, m, x, y, z, p) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * .999), m, x, y + h / 2, z, p);
const ball = (r, m, x, y, z, p, sx = 1, sy = 1, sz = 1, seg = 14) => { const s = mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * .7 | 0)), m, x, y, z, p); s.scale.set(sx, sy, sz); return s; };
const tube = (rt, rb, h, m, x, y, z, p, seg = 12) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y + h / 2, z, p);
const lathe = (pts, m, x, y, z, p, seg = 20) => mesh(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), m, x, y, z, p);

/* ---------- painted textures ---------- */
const paintedWood = col => tmat('pw' + col, () => P.wood(col, 8, 1, 256, 256, 7), { roughness: .62 });
const natWood = () => tmat('nw', () => P.wood('#c89262', 6, 2, 256, 256, 3), { roughness: .6 });
const weave = col => tmat('wv' + col, () => { const [c, g] = cv(128, 128); g.fillStyle = col; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const lit = (x + y) % 2; g.fillStyle = lit ? 'rgba(255,240,200,.28)' : 'rgba(80,40,10,.22)'; g.beginPath(); g.ellipse(x * 16 + 8, y * 16 + 8, lit ? 7 : 3.5, lit ? 3.5 : 7, 0, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(70,35,10,.25)'; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(128, i * 16); g.stroke(); } return c; }, { roughness: .9 }, 2, 1);
const speckle = (k, base, dots, n = 160, rmax = 2.2) => tmat(k, () => { const [c, g] = cv(128, 128); g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, .6 + Math.random() * rmax, .5 + Math.random() * rmax * .6, Math.random() * 3, 0, 7); g.fill(); } return c; }, { roughness: .8 });
const stripeTex = (a, b, n = 10, k = '') => tex('st' + a + b + n + k, () => { const [c, g] = cv(256, 64); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 256 / n, 0, 256 / n + 1, 64); } return c; });
// scalloped valance: stripes with a wavy bottom edge (alpha)
const valanceMat = (a, b) => MC['val' + a + b] || (MC['val' + a + b] = K(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, alphaTest: .5, roughness: .75, map: tex('val' + a + b, () => {
  const [c, g] = cv(512, 64); const n = 10, w = 512 / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w + w, 0); g.lineTo(i * w + w, 34); g.arc(i * w + w / 2, 34, w / 2, 0, PI); g.closePath(); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 0, 512, 6); return c; }) })));

/* ---------- stall shell ---------- */
const AW = [['#ff8fb8', '#fff6fa'], ['#7fc4f2', '#f4fbff'], ['#ffc94a', '#fffaf0'], ['#7ed39a', '#f4fff6'], ['#b99af0', '#fbf6ff'], ['#ff9f7a', '#fff7f2']];
const BODY = ['#ffc8dc', '#cde8ff', '#fff0b8', '#d4f4d8', '#e6d8ff', '#ffdcc8'];
// one stall, 2.9 wide, customers in front (+z). Returns the group.
export function marketStall(kind, i, R, parent, x, sign) {
  const st = grp(x, 0, 0, 0, parent), [a, b] = AW[i % AW.length], body = paintedWood(BODY[i % BODY.length]), wood = natWood();
  // counter with a darker kick plate and a natural wood top
  rbox(2.5, .86, .9, .05, body, 0, 0, .35, st); rbox(2.46, .1, .86, .03, mat('#8a6a5a', { roughness: .8 }), 0, 0, .37, st);
  rbox(2.64, .07, 1.02, .03, wood, 0, .86, .35, st);
  // posts, back wall and a shelf for more goods
  for (const px of [-1.24, 1.24]) { tube(.05, .055, 2.35, wood, px, 0, .85, st, 10); tube(.05, .055, 2.7, wood, px, 0, -1.12, st, 10); }
  rbox(2.5, 1.7, .06, .02, body, 0, 0, -1.12, st); rbox(2.4, .05, .3, .02, wood, 0, 1.38, -.95, st); rbox(2.4, .05, .3, .02, wood, 0, .9, -.95, st);
  // canvas awning: a striped sheet that sags a little between the posts, with a scalloped edge
  const aw = new THREE.PlaneGeometry(2.86, 2.25, 16, 10), ap = aw.attributes.position;
  for (let k = 0; k < ap.count; k++) { const u = ap.getX(k), v = (ap.getY(k) + 1.125) / 2.25; ap.setXYZ(k, u, 2.7 - v * .42 - Math.sin(v * PI) * .05 - (1 - Math.cos(u / 1.43 * PI)) * .0 + Math.cos(u * 2.2) * .02 * v, -1.2 + v * 2.25); }
  aw.computeVertexNormals();
  const am = MC['aw' + a] || (MC['aw' + a] = K(new THREE.MeshStandardMaterial({ map: stripeTex(a, b, 10), side: THREE.DoubleSide, roughness: .75 })));
  mesh(aw, am, 0, 0, 0, st);
  const vl = mesh(new THREE.PlaneGeometry(2.86, .3), valanceMat(a, b), 0, 2.13, 1.06, st); vl.castShadow = false;
  // hanging wooden sign under the awning
  rbox(1.5, .36, .05, .04, wood, 0, 1.68, .9, st);
  const sm = MC['sg' + sign + i] || (MC['sg' + sign + i] = K(new THREE.MeshStandardMaterial({ map: (() => { const t = new THREE.CanvasTexture(P.cuteSign(sign, a, '#ffffff', 512, 128, 70)); t.colorSpace = THREE.SRGBColorSpace; return t; })(), roughness: .6 })));
  const sp = mesh(new THREE.PlaneGeometry(1.4, .3), sm, 0, 1.86, .93, st); sp.castShadow = false;
  for (const sx of [-.6, .6]) tube(.006, .006, .22, mat('#ffffff'), sx, 2.04, .9, st, 4);
  const top = .93, G = GOODS[kind]; if (G) G(st, top, R);
  return st;
}

/* ---------- the goods ---------- */
const white = () => mat('#fbf8f4', { roughness: .25 }), glass = () => K(MC.glass || (MC.glass = new THREE.MeshStandardMaterial({ color: '#e8f6ff', roughness: .05, metalness: .1, transparent: true, opacity: .32, depthWrite: false })));
function cup(p, x, y, z, coffee = '#6b3e1e') {
  const g = grp(x, y, z, Math.random() * 6, p);
  tube(.075, .07, .012, white(), 0, 0, 0, g, 18);                                                    // saucer
  lathe([[0, .012], [.032, .012], [.04, .02], [.05, .085], [.052, .09], [.046, .09], [.044, .085]], white(), 0, 0, 0, g, 18);
  tube(.044, .044, .002, mat(coffee, { roughness: .15 }), 0, .078, 0, g, 16);                           // the drink
  const h = mesh(new THREE.TorusGeometry(.022, .007, 6, 12), white(), .056, .055, 0, g); h.rotation.y = 0;
  const band = mesh(new THREE.TorusGeometry(.0485, .004, 4, 20), mat('#3fae7a'), 0, .074, 0, g); band.rotation.x = PI / 2;
  return g;
}
function kettle(p, x, y, z) {
  const g = grp(x, y, z, -.6, p), steel = mat('#d8dde4', { metalness: .85, roughness: .22 });
  lathe([[0, 0], [.13, 0], [.15, .04], [.14, .22], [.1, .28], [.06, .3], [0, .3]], steel, 0, 0, 0, g, 24);
  ball(.05, steel, 0, .31, 0, g, 1, .6, 1, 10); ball(.018, mat('#2a2a2a'), 0, .34, 0, g, 1, 1, 1, 8);
  const sp = mesh(new THREE.CylinderGeometry(.012, .025, .32, 10), steel, .2, .2, 0, g); sp.rotation.z = -1.0;   // long thin pouring spout
  const hd = mesh(new THREE.TorusGeometry(.09, .014, 8, 16, PI * 1.1), mat('#2a2a2a', { roughness: .5 }), -.14, .18, 0, g); hd.rotation.z = PI / 2 + .3;
  return g;
}
function jar(p, x, y, z, fill, n = 9, r = .07, h = .2) {
  const g = grp(x, y, z, 0, p); for (let k = 0; k < n; k++) { const a = k * 2.4, d = (k % 3) * .02; ball(r * .38, mat(fill[k % fill.length], { roughness: .35 }), Math.cos(a) * d, .03 + Math.floor(k / 3) * r * .6, Math.sin(a) * d, g, 1, .8, 1, 8); }
  const gj = tube(r, r, h, glass(), 0, 0, 0, g, 16); gj.castShadow = false; tube(r * 1.05, r * 1.05, .035, mat('#e85a7a', { roughness: .4 }), 0, h, 0, g, 16);
  return g;
}
function leaf(p, x, y, z, w, d, ry = 0) { const l = rbox(w, .006, d, .003, tmat('banana', () => { const [c, g] = cv(64, 128); g.fillStyle = '#3f9a4a'; g.fillRect(0, 0, 64, 128); g.strokeStyle = 'rgba(200,255,190,.35)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.moveTo(32, i * 8); g.lineTo(i % 2 ? 64 : 0, i * 8 + 10); g.stroke(); } g.fillStyle = 'rgba(230,255,220,.5)'; g.fillRect(30, 0, 4, 128); return c; }, { roughness: .5 }), x, y, z, p); l.rotation.y = ry; return l; }
function tray(p, x, y, z, r = .3) { const g = grp(x, y, z, 0, p); tube(r, r * .95, .03, weave('#c99a5a'), 0, 0, 0, g, 24); const rim = mesh(new THREE.TorusGeometry(r, .018, 6, 28), weave('#a8743a'), 0, .03, 0, g); rim.rotation.x = PI / 2; return g; }
function durian(p, x, y, z, s = 1) {
  const base = new THREE.IcosahedronGeometry(.13 * s, 1), pos = base.attributes.position, seen = new Set(), parts = [new THREE.SphereGeometry(.13 * s, 14, 10)];
  for (let k = 0; k < pos.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(pos, k), key = v.toArray().map(n => n.toFixed(3)).join(); if (seen.has(key)) continue; seen.add(key);
    const c = new THREE.ConeGeometry(.026 * s, .07 * s, 5); c.translate(0, .035 * s, 0); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize()); c.applyQuaternion(q); c.translate(v.x * .92, v.y * .92, v.z * .92); parts.push(c); }
  const geo = mergeGeometries(parts.map(gg => gg.index ? gg.toNonIndexed() : gg).map(gg => { for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k)) gg.deleteAttribute(k); return gg; }));
  const m = mesh(geo, mat('#8a9a3a', { roughness: .85 }), x, y + .12 * s, z, p); m.scale.set(1, .9, 1.15); m.rotation.y = Math.random() * 3; tube(.012, .016, .05, mat('#6a5a2a'), x, y + .23 * s, z, p, 6); return m;
}
function rambutan(p, x, y, z) {
  const parts = [new THREE.SphereGeometry(.04, 10, 8)]; for (let k = 0; k < 18; k++) { const v = new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); const c = new THREE.CylinderGeometry(.002, .005, .03, 3); c.translate(0, .015, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); c.translate(v.x * .036, v.y * .036, v.z * .036); parts.push(c); }
  return mergeGeometries(parts.map(gg => { gg = gg.index ? gg.toNonIndexed() : gg; for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k)) gg.deleteAttribute(k); return gg; }));
}
let RAMB = null;
function banana(p, x, y, z, ry) {
  const g = grp(x, y, z, ry, p), ym = mat('#ffd640', { roughness: .45 });
  for (let k = 0; k < 5; k++) { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, .02, 0), new THREE.Vector3(.12, .03 + k * .004, (k - 2) * .03), new THREE.Vector3(.2, .09, (k - 2) * .045));
    mesh(new THREE.TubeGeometry(curve, 10, .022, 7), ym, 0, 0, 0, g); ball(.012, mat('#5a4020'), .2, .09, (k - 2) * .045, g, 1, 1, 1, 6); }
  tube(.016, .02, .05, mat('#8a9a3a'), -.01, 0, 0, g, 6); return g;
}
function watermelon(p, x, y, z, ry) {
  const g = grp(x, y, z, ry, p); const w = mesh(new THREE.CylinderGeometry(.16, .16, .05, 18, 1, false, 0, PI * .55), speckle('wm', '#ff5a6a', ['#2a1a1a', '#ff7a8a'], 40, 2.2), 0, .14, 0, g); w.rotation.x = PI / 2; w.rotation.z = -PI / 2 + .3;
  const rind = mesh(new THREE.CylinderGeometry(.17, .17, .05, 18, 1, true, 0, PI * .55), mat('#3f8a3a', { side: THREE.DoubleSide, roughness: .5 }), 0, .14, 0, g); rind.rotation.copy(w.rotation); return g;
}
function bouquet(p, x, y, z, cols) {
  const g = grp(x, y, z, Math.random() * 6, p); const paper = mesh(new THREE.ConeGeometry(.09, .3, 12, 1, true), mat('#e8d2b0', { side: THREE.DoubleSide, roughness: .9 }), 0, .15, 0, g); paper.rotation.x = PI;
  for (let k = 0; k < 6; k++) { const a = k * 1.1, d = .025 + (k % 2) * .03, c = cols[k % cols.length];
    const fl = grp(Math.cos(a) * d, .32 + (k % 3) * .03, Math.sin(a) * d, 0, g); fl.rotation.set(Math.cos(a) * .3, 0, Math.sin(a) * .3);
    if (k % 3 === 2) { for (let pp = 0; pp < 6; pp++) { const pt = ball(.018, mat('#ffffff', { roughness: .6 }), Math.cos(pp) * .022, 0, Math.sin(pp) * .022, fl, 1, .35, 1, 6); } ball(.012, mat('#ffcf3a'), 0, .005, 0, fl, 1, .6, 1, 6); }
    else { lathe([[0, 0], [.02, .01], [.032, .045], [.028, .06]], mat(c, { roughness: .55, side: THREE.DoubleSide }), 0, -.02, 0, fl, 10); ball(.022, mat(c, { roughness: .55 }), 0, .02, 0, fl, 1, .8, 1, 8); } }
  return g;
}
function plush(p, x, y, z, col, bunny) {
  const g = grp(x, y, z, (Math.random() - .5) * .8, p), f = mat(col, { roughness: .95 }), w = mat('#fffaf6', { roughness: .95 });
  ball(.09, f, 0, .09, 0, g, 1, .95, .9, 14); ball(.075, f, 0, .22, .01, g, 1, .95, .95, 14); ball(.04, w, 0, .2, .065, g, 1, .7, .6, 10);
  for (const s of [-1, 1]) { ball(.03, mat('#2a2230', { roughness: .2 }), s * .03, .235, .065, g, .6, .8, .4, 8);
    if (bunny) { const e = ball(.025, f, s * .035, .33, 0, g, .7, 2.2, .5, 8); e.rotation.z = s * -.2; } else ball(.028, f, s * .055, .29, 0, g, 1, 1, .6, 8);
    ball(.032, f, s * .08, .12, .03, g, 1, 1.3, 1, 8); ball(.035, f, s * .05, .03, .06, g, 1, .8, 1.2, 8); }
  ball(.012, mat('#ff7aa0'), 0, .22, .08, g, 1, .8, .6, 6); return g;
}
function book(p, x, y, z, w, h, d, col, ry = 0) {
  const g = grp(x, y, z, ry, p), cv2 = mat(col, { roughness: .55 });
  rbox(w * .96, h * .78, d * .97, .004, mat('#fbf6ea', { roughness: .9 }), .01 * w, h * .11, 0, g);
  rbox(w, h * .14, d, .01, cv2, 0, 0, 0, g); rbox(w, h * .14, d, .01, cv2, 0, h * .86, 0, g); rbox(.03, h, d, .012, cv2, -w / 2 + .015, 0, 0, g);
  return g;
}
function pinwheel(p, x, y, z, R2) {
  const g = grp(x, y, z, 0, p); tube(.006, .006, .45, mat('#ffffff'), 0, 0, 0, g, 5);
  const hub = new THREE.Group(); hub.position.set(0, .45, .02); hub.userData.live = true; g.add(hub);
  ['#ff6f9f', '#ffd84a', '#5ac8e8', '#7ed39a'].forEach((c, k) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(.09, .02); s.quadraticCurveTo(.08, .09, 0, .1); s.lineTo(0, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), mat(c, { side: THREE.DoubleSide, roughness: .5 })); m.rotation.z = k * PI / 2; hub.add(m); });
  UPD && UPD.push(dt => { hub.rotation.z -= dt * (2.5 + R2); }); return g;
}
const GOODS = {
  KOPI(st, y, R) {
    kettle(st, -.85, y, .3); for (let k = 0; k < 5; k++) cup(st, -.45 + k * .24, y, .5 + (k % 2) * .12, k % 2 ? '#c98a5a' : '#5a3218');
    jar(st, .78, y, .22, ['#e8b878', '#d89858', '#f4d8a8'], 9); jar(st, .98, y, .38, ['#ff9ab8', '#fff1a8', '#9ad0ff'], 9);
    // tins and stacked cups on the shelves
    for (let k = 0; k < 6; k++) { const tx = -1 + k * .38; tube(.06, .06, .16, mat(['#3f8a5a', '#c84a3a', '#d8a83a'][k % 3], { roughness: .35, metalness: .3 }), tx, 1.43, -.95, st, 14); tube(.061, .061, .02, mat('#d8dde4', { metalness: .8, roughness: .3 }), tx, 1.59, -.95, st, 14); }
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) lathe([[0, 0], [.04, 0], [.05, .07], [.045, .075]], white(), -.6 + k * .4, .95 + j * .045, -.95, st, 14);
  },
  KUEH(st, y, R) {
    // kueh lapis: thin pink and white layers
    const t1 = tray(st, -.75, y, .4); for (let k = 0; k < 6; k++) { const px = -.12 + (k % 3) * .12, pz = -.06 + Math.floor(k / 3) * .13; for (let l = 0; l < 9; l++) rbox(.095, .011, .095, .003, mat(l % 2 ? '#fff2e0' : '#ef5f86', { roughness: .45 }), px, .03 + l * .011, pz, t1); }
    // ondeh-ondeh: pandan-green balls rolled in coconut, on a banana leaf
    const t2 = tray(st, 0, y, .42); leaf(t2, 0, .03, 0, .42, .32, .3); const ond = speckle('ondeh', '#5fb84a', ['#ffffff', '#f4fff0', '#e8f8e0'], 260, 1.6);
    for (let k = 0; k < 9; k++) ball(.038, ond, -.09 + (k % 3) * .09, .07, -.08 + Math.floor(k / 3) * .08, t2, 1, .92, 1, 12);
    // kueh salat: blue-speckled glutinous rice under green pandan custard
    const t3 = tray(st, .75, y, .4); const rice = speckle('salat', '#f6f2ff', ['#5a6ad8', '#8a94e8', '#ffffff'], 120, 3);
    for (let k = 0; k < 6; k++) { const px = -.12 + (k % 3) * .12, pz = -.06 + Math.floor(k / 3) * .13; rbox(.1, .04, .1, .01, rice, px, .03, pz, t3); rbox(.1, .045, .1, .012, mat('#8fcf5a', { roughness: .35 }), px, .07, pz, t3); }
    // ang ku kueh on the shelf: little red tortoise cakes on leaf squares
    for (let k = 0; k < 7; k++) { const kx = -.95 + k * .32; leaf(st, kx, 1.43, -.95, .12, .1); const a = ball(.05, mat('#e8384f', { roughness: .4 }), kx, 1.46, -.95, st, 1.1, .45, .85, 12); }
  },
  SATAY(st, y, R) {
    const g = grp(.0, y, .42, 0, st), dark = mat('#3a3436', { metalness: .6, roughness: .45 });
    rbox(1.7, .16, .36, .03, dark, 0, 0, 0, g); rbox(1.62, .02, .28, .01, mat('#1e1a1a'), 0, .15, 0, g);
    const coal = mat('#ff6a1a', { emissive: '#ff4a00', emissiveIntensity: 1.4, roughness: .9 }), ash = mat('#5a5050', { roughness: 1 });
    for (let k = 0; k < 40; k++) ball(.022, k % 3 ? coal : ash, -.76 + Math.random() * 1.52, .16, -.1 + Math.random() * .2, g, 1, .7, 1, 6);
    const meat = mat('#8a4422', { roughness: .45 }), stick = mat('#e8d2a8');
    for (let k = 0; k < 11; k++) { const sx = -.7 + k * .14, sk = grp(sx, .2, 0, 0, g); const s = tube(.004, .004, .55, stick, 0, 0, 0, sk, 4); s.rotation.x = PI / 2; s.position.set(0, 0, .08);
      for (let j = 0; j < 4; j++) { const ch = rbox(.034, .028, .038, .012, meat, 0, -.01, -.1 + j * .045, sk); ch.rotation.y = j * .7; } }
    // peanut sauce, cucumber and onion
    lathe([[0, 0], [.08, 0], [.1, .05], [.105, .055]], white(), .95, y, .2, st, 18); tube(.095, .095, .004, mat('#c0702a', { roughness: .3 }), .95, y + .045, .2, st, 16);
    for (let k = 0; k < 6; k++) { const c = tube(.025, .025, .008, speckle('cuc', '#e8f8d0', ['#3f8a3a'], 30, 1.4), -1 + (k % 3) * .06, y, .62 + Math.floor(k / 3) * .06, st, 12); }
    for (let k = 0; k < 4; k++) ball(.02, mat('#c86a9a', { roughness: .4 }), -.8 + k * .05, y + .015, .7, st, 1, .7, 1, 8);
    // smoke drifting up
    const sm = new THREE.SpriteMaterial({ map: CTX.DOT, color: '#ffffff', transparent: true, opacity: .25, depthWrite: false });
    const puffs = []; for (let k = 0; k < 5; k++) { const s = new THREE.Sprite(sm); s.userData.u = k / 5; st.add(s); puffs.push(s); }
    UPD && UPD.push(dt => { for (const s of puffs) { s.userData.u = (s.userData.u + dt * .18) % 1; const u = s.userData.u; s.position.set(Math.sin(u * 6 + s.id) * .2, y + .3 + u * 1.3, .42 - u * .3); s.scale.setScalar(.25 + u * .7); } sm.opacity = .22; });
  },
  FRUITS(st, y, R) {
    const b1 = grp(-.8, y, .4, 0, st); lathe([[0, 0], [.2, 0], [.25, .12], [.26, .13]], weave('#c99a5a'), 0, 0, 0, b1, 22);
    const mg = mat('#ffb02a', { roughness: .4 }); for (let k = 0; k < 7; k++) { const a = k * 1.3, d = k ? .12 : 0; const m = ball(.055, mg, Math.cos(a) * d, .13 + (k ? 0 : .03), Math.sin(a) * d, b1, 1.25, .9, .95, 12); m.rotation.y = a; }
    durian(st, -.2, y, .4); durian(st, .08, y, .55, .85);
    const b2 = grp(.55, y, .4, 0, st); lathe([[0, 0], [.17, 0], [.21, .1], [.22, .11]], weave('#b88a4a'), 0, 0, 0, b2, 20);
    if (!RAMB) RAMB = rambutan(); const rm = mat('#e8303a', { roughness: .6 }); for (let k = 0; k < 12; k++) { const a = k * 2.1, d = (k % 4) * .045; const r = mesh(RAMB, rm, Math.cos(a) * d, .11 + Math.floor(k / 6) * .04, Math.sin(a) * d, b2); r.rotation.set(a, a * 2, 0); }
    banana(st, .9, y, .55, -.4); watermelon(st, .98, y, .2, .4); watermelon(st, .78, y, .2, .9);
    for (let k = 0; k < 8; k++) ball(.06, mat(['#ff6a3a', '#ffcf3a', '#9be36a'][k % 3], { roughness: .4 }), -1 + k * .27, 1.49, -.95, st, 1, .95, 1, 12);
  },
  FLOWERS(st, y, R) {
    const sets = [['#ff6f9f', '#ffb3cf'], ['#ffd84a', '#ff9f3a'], ['#b99af0', '#e2d0ff'], ['#ff5a5a', '#ffffff'], ['#5ac8e8', '#ffffff']];
    for (let k = 0; k < 4; k++) { const bx = -.85 + k * .56, zinc = mat('#c8d0d8', { metalness: .6, roughness: .35 }); tube(.13, .11, .26, zinc, bx, y, .4, st, 18);
      for (let j = 0; j < 3; j++) bouquet(st, bx + (j - 1) * .07, y + .12, .4 + (j % 2) * .05, sets[(k + j) % sets.length]); }
    for (let k = 0; k < 5; k++) { const pot = tube(.08, .06, .12, mat('#d87a5a', { roughness: .8 }), -.9 + k * .45, 1.43, -.95, st, 14); ball(.1, mat(['#7ed39a', '#9be36a'][k % 2], { roughness: .8 }), -.9 + k * .45, 1.62, -.95, st, 1, .8, 1, 10); ball(.03, mat(sets[k][0]), -.9 + k * .45 + .04, 1.69, -.92, st, 1, 1, 1, 8); }
  },
  TOYS(st, y, R) {
    const cols = ['#ffc8dc', '#cde8ff', '#fff0b8', '#e6d8ff', '#ffdcc8'];
    for (let k = 0; k < 5; k++) plush(st, -.9 + k * .45, y, .45, cols[k], k % 2 === 0);
    for (let k = 0; k < 3; k++) pinwheel(st, -.7 + k * .7, y, .75, k);
    const bt = tex('ballst', () => { const [c, g] = cv(128, 64); ['#ff6f9f', '#ffffff', '#5ac8e8', '#ffffff', '#ffd84a', '#ffffff'].forEach((cc, i) => { g.fillStyle = cc; g.fillRect(i * 22, 0, 22, 64); }); return c; });
    const bm = MC.ball || (MC.ball = K(new THREE.MeshStandardMaterial({ map: bt, roughness: .3 })));
    for (let k = 0; k < 6; k++) ball(.08, bm, -1 + k * .4, 1.5, -.95, st, 1, 1, 1, 16);
    for (let k = 0; k < 4; k++) { const d = grp(-.9 + k * .6, .96, -.95, .4, st); ball(.06, mat('#ffd84a', { roughness: .3 }), 0, .06, 0, d, 1.2, .9, 1, 12); ball(.04, mat('#ffd84a', { roughness: .3 }), .05, .13, 0, d, 1, 1, 1, 10); const bk = mesh(new THREE.ConeGeometry(.02, .05, 8), mat('#ff8a2a'), .1, .12, 0, d); bk.rotation.z = -PI / 2; }
  },
  BOOKS(st, y, R) {
    const cols = ['#e85a7a', '#5a8ae8', '#3fae7a', '#e8a03a', '#9a6ae0', '#2a6a8a', '#c84a3a'];
    for (let s2 = 0; s2 < 4; s2++) { const sx = -.85 + s2 * .55; for (let k = 0; k < 3 + s2 % 2; k++) book(st, sx + (Math.random() - .5) * .03, y + k * .045, .4, .26, .045, .19, cols[(s2 * 3 + k) % cols.length], (Math.random() - .5) * .3); }
    // an open book lying in front
    const ob = grp(0, y, .72, .1, st); for (const s of [-1, 1]) { const pg = rbox(.17, .02, .22, .005, mat('#fbf6ea', { roughness: .9 }), s * .088, 0, 0, ob); pg.rotation.z = s * -.08; }
    for (const sh of [.95, 1.43]) for (let k = 0; k < 14; k++) { const bw = .04 + Math.random() * .03; const bk = rbox(bw, .26 + Math.random() * .08, .2, .008, mat(cols[k % cols.length], { roughness: .55 }), -1.1 + k * .16, sh, -.95, st); }
  },
  SNACKS(st, y, R) {
    const sweets = [['#ff6f9f', '#ffd84a', '#5ac8e8'], ['#ff9a3a', '#fff1a8'], ['#9be36a', '#ff6f9f', '#ffffff'], ['#b99af0', '#ffffff']];
    for (let k = 0; k < 4; k++) jar(st, -.85 + k * .56, y, .4, sweets[k], 12, .09, .24);
    // chip packets: puffy pillows with stripes
    const pk = c => MC['pk' + c] || (MC['pk' + c] = K(new THREE.MeshStandardMaterial({ map: stripeTex(c, '#ffffff', 6, 'pk'), roughness: .3, metalness: .2 })));
    for (let k = 0; k < 8; k++) { const px = -1 + k * .28, pkt = ball(.11, pk(['#ff6f9f', '#ffd84a', '#5ac8e8', '#7ed39a'][k % 4]), px, 1.5, -.95, st, .9, 1.25, .35, 12); }
    for (let k = 0; k < 5; k++) { const lp = grp(-.8 + k * .4, y, .72, 0, st); tube(.004, .004, .22, mat('#ffffff'), 0, 0, 0, lp, 4); const c = mesh(new THREE.CylinderGeometry(.06, .06, .02, 20), tmat('lolly', () => { const [c2, g] = cv(64, 64); for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ff6f9f' : '#ffffff'; g.beginPath(); g.moveTo(32, 32); g.arc(32, 32, 32, i * PI / 6, (i + 1) * PI / 6); g.fill(); } return c2; }, { roughness: .2 }), 0, .26, 0, lp); c.rotation.x = PI / 2; }
  },
  SATE() { }
};

/* ---------- picnic mat with food, a basket and two sitting spots ---------- */
export function picnicMat(x, z, ry, R, parent) {
  const g = grp(x, .07, z, ry, parent), col = ['#ff8fb8', '#7fc4f2', '#7ed39a', '#ffc94a'][Math.floor(R() * 4)];
  const gm = MC['ging' + col] || (MC['ging' + col] = K(new THREE.MeshStandardMaterial({ roughness: .95, side: THREE.DoubleSide, map: tex('ging' + col, () => {
    const [c, gx] = cv(256, 256); gx.fillStyle = '#ffffff'; gx.fillRect(0, 0, 256, 256); gx.globalAlpha = .5; gx.fillStyle = col; for (let j = 0; j < 8; j += 2) { gx.fillRect(j * 32, 0, 32, 256); gx.fillRect(0, j * 32, 256, 32); }
    gx.globalAlpha = .08; gx.fillStyle = '#000'; for (let i = 0; i < 2000; i++) gx.fillRect(Math.random() * 256, Math.random() * 256, 1, 1); return c; }, 2, 2) })));
  // the cloth lies with soft rumples and a little fringe
  const cg = new THREE.PlaneGeometry(2.3, 1.8, 24, 18), cp = cg.attributes.position;
  for (let k = 0; k < cp.count; k++) { const u = cp.getX(k), v = cp.getY(k); cp.setZ(k, Math.sin(u * 5.1 + v * 2) * .006 + Math.sin(v * 7.3) * .004 + (Math.abs(u) > 1.05 || Math.abs(v) > .8 ? -.008 : 0)); }
  cg.computeVertexNormals(); const cl = mesh(cg, gm, 0, .03, 0, g); cl.renderOrder = 42; cl.rotation.x = -PI / 2; cl.castShadow = false;
  for (const s of [-1, 1]) for (let k = 0; k < 22; k++) { const f = mesh(new THREE.BoxGeometry(.012, .002, .06), mat(col, { roughness: 1 }), -1.1 + k * .105, .031, s * .92, g); f.castShadow = false; }
  // wicker basket with a half-open lid, a baguette peeking out
  const bk = grp(.72, .03, -.5, -.3, g), wv = weave('#c99a5a');
  rbox(.5, .26, .34, .04, wv, 0, 0, 0, bk); const lid = rbox(.52, .04, .18, .02, wv, 0, .26, -.08, bk); lid.rotation.x = -.5; rbox(.52, .04, .18, .02, wv, 0, .26, .09, bk);
  const hd = mesh(new THREE.TorusGeometry(.16, .018, 8, 18, PI), weave('#a8743a'), 0, .3, 0, bk); const bg = ball(.04, mat('#d8a058', { roughness: .7 }), -.1, .3, -.05, bk, 1, 1, 3.2, 10); bg.rotation.set(.3, .4, .9);
  // plates with sandwiches, strawberries and onigiri, two cups and a teapot
  const plate = (px, pz) => tube(.15, .13, .015, white(), px, .03, pz, g, 24);
  plate(-.15, .05); for (let k = 0; k < 3; k++) { const s = new THREE.Shape(); s.moveTo(-.06, 0); s.lineTo(.06, 0); s.lineTo(0, .09); s.lineTo(-.06, 0);
    const sw = new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); const m = mesh(sw, mat('#fff2d8', { roughness: .8 }), -.2 + k * .05, .06, .05 - .015 + k * .01, g); m.rotation.set(-PI / 2, 0, k * 1.9); }
  plate(.25, .2); for (let k = 0; k < 6; k++) { const a = k * 1.05; ball(.03, mat('#ff3a4a', { roughness: .35 }), .25 + Math.cos(a) * .06, .065, .2 + Math.sin(a) * .06, g, 1, 1.25, 1, 10); }
  const oni = grp(-.55, .045, -.25, .5, g); for (let k = 0; k < 2; k++) { const o = grp(k * .12, 0, 0, 0, oni); const r2 = mesh(new THREE.CylinderGeometry(.01, .06, .08, 3), mat('#ffffff', { roughness: .9 }), 0, .045, 0, o); r2.scale.z = .5; rbox(.05, .045, .046, .005, mat('#1f3a2a', { roughness: .5 }), 0, 0, 0, o); }
  for (const [px, pz] of [[-.05, .38], [.12, .42]]) { lathe([[0, 0], [.03, 0], [.04, .07], [.042, .072]], mat('#ffffff', { roughness: .3 }), px, .03, pz, g, 14); tube(.035, .035, .002, mat('#e8a060', { roughness: .2 }), px, .095, pz, g, 12); }
  const tp = grp(.15, .03, -.35, 0, g); lathe([[0, 0], [.08, 0], [.11, .06], [.09, .13], [.03, .15], [0, .15]], mat(col, { roughness: .3 }), 0, 0, 0, tp, 18); ball(.025, mat('#ffffff', { roughness: .3 }), 0, .16, 0, tp, 1, 1, 1, 8);
  const sp = mesh(new THREE.CylinderGeometry(.01, .02, .12, 8), mat(col, { roughness: .3 }), .12, .09, 0, tp); sp.rotation.z = -1;
  // two soft cushions where kitties sit
  const cu = mat(['#ffd2e2', '#d4ecff', '#dff6dc', '#fff0c0'][Math.floor(R() * 4)], { roughness: .95 });
  for (const s of [-1, 1]) ball(.18, cu, s * .55, .05, .45, g, 1.1, .22, 1, 16);
  return g;
}
