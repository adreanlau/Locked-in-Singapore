// Little models shared by the premium clothes (wardrobe2.js) and rides: phoenix, dragon, moon rabbit, fireworks, galaxies, mirror balls.
// A model is built from many small coloured shapes joined into one mesh, so even a busy hat costs only a few draws.
import { THREE, PI } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V3 = THREE.Vector3, C0 = new THREE.Color(), C1 = new THREE.Color(), EU = new THREE.Euler(), QU = new THREE.Quaternion(), MX = new THREE.Matrix4();
export const V = (x, y, z) => new V3(x, y, z);
// ---------- one mesh out of many coloured shapes ----------
export class Bits {
  constructor(q = 1) { this.l = []; this.q = q; } // q < 1: fewer triangles, for tiny models
  // c = a colour, or [from, to] for a blend up the shape (before it is turned)
  geo(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
    if (Array.isArray(c)) { let a = 1e9, b = -1e9; for (let i = 0; i < n; i++) { a = Math.min(a, p.getY(i)); b = Math.max(b, p.getY(i)); } const st = c.map(q => new THREE.Color(q)); for (let i = 0; i < n; i++) { const k = (p.getY(i) - a) / (b - a || 1) * (st.length - 1), j = Math.min(st.length - 2, Math.floor(k)); C0.copy(st[j]).lerp(st[j + 1], k - j).toArray(col, i * 3); } }
    else { C1.set(c); for (let i = 0; i < n; i++) C1.toArray(col, i * 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', p.clone()); q.setAttribute('normal', g.attributes.normal.clone()); q.setAttribute('color', new THREE.BufferAttribute(col, 3));
    q.setIndex(g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i)); g.dispose();
    q.applyMatrix4(MX.compose(V(x, y, z), QU.setFromEuler(EU.set(rx, ry, rz)), V(sx, sy, sz))); this.l.push(q); return this;
  }
  ball(r, c, x, y, z, sx, sy, sz, rx, ry, rz, d = 12) { d = Math.max(5, Math.round(d * this.q)); return this.geo(new THREE.SphereGeometry(r, d, Math.max(6, d * .7 | 0)), c, x, y, z, rx, ry, rz, sx, sy, sz); }
  cone(r, h, c, x, y, z, rx, ry, rz, d = 10, sx, sy, sz) { return this.geo(new THREE.ConeGeometry(r, h, d), c, x, y, z, rx, ry, rz, sx, sy, sz); }
  cyl(a, b, h, c, x, y, z, rx, ry, rz, d = 14) { return this.geo(new THREE.CylinderGeometry(a, b, h, d), c, x, y, z, rx, ry, rz); }
  box(w, h, d, c, x, y, z, rx, ry, rz) { return this.geo(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz); }
  tor(r, t, c, x, y, z, rx, ry, rz, arc = PI * 2, a = 7, b = 28) { return this.geo(new THREE.TorusGeometry(r, t, a, b, arc), c, x, y, z, rx, ry, rz); }
  // a bent bar through the points; r(k) = its thickness along the way (k 0..1), or one number. closed = a ring
  tube(pts, r, c, seg = 24, rs = 7, closed = false) {
    seg = Math.max(4, Math.round(seg * this.q)); rs = Math.max(4, Math.round(rs * this.q)); const cv = new THREE.CatmullRomCurve3(pts.map(p => Array.isArray(p) ? V(...p) : p), closed), g = new THREE.TubeGeometry(cv, seg, 1, rs, closed), p = g.attributes.position, f = typeof r === 'function' ? r : () => r, q = V(0, 0, 0), a = V(0, 0, 0);
    const col = Array.isArray(c) ? c.map(h => new THREE.Color(h)) : null, arr = col && [];
    for (let i = 0; i <= seg; i++) { const k = i / seg; cv.getPointAt(closed ? k % 1 : k, a); const rr = f(k); for (let j = 0; j <= rs; j++) { const v = i * (rs + 1) + j; q.fromBufferAttribute(p, v).sub(a).multiplyScalar(rr).add(a); p.setXYZ(v, q.x, q.y, q.z); if (col) { const m = k * (col.length - 1), w = Math.min(col.length - 2, Math.floor(m)); C0.copy(col[w]).lerp(col[w + 1], m - w); arr.push(C0.r, C0.g, C0.b); } } }
    this.geo(g, col ? '#ffffff' : c); if (col) this.l[this.l.length - 1].setAttribute('color', new THREE.BufferAttribute(new Float32Array(arr), 3)); return this;
  }
  // a flat feather or petal growing up from its root, a little curved; c = colours from root to tip
  leaf(L, w, c, x, y, z, rx, ry, rz, bend = .12) {
    const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, L * .45, 0, L); s.quadraticCurveTo(-w, L * .45, 0, 0); const g = new THREE.ShapeGeometry(s, 7), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = p.getY(i) / L; p.setZ(i, -bend * L * k * k - Math.abs(p.getX(i)) * .25); } g.computeVertexNormals(); return this.geo(g, c, x, y, z, rx, ry, rz);
  }
  flat(pts, depth, c, x, y, z, rx, ry, rz) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * .3, bevelSize: depth * .3, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return this.geo(g, c, x, y, z, rx, ry, rz); }
  star(r, c, x, y, z, rx, ry, rz, depth = r * .3, inner = .48, n = 5) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i * PI / n, q = i % 2 ? r * inner : r; pts.push([Math.cos(a) * q, Math.sin(a) * q]); } return this.flat(pts, depth, c, x, y, z, rx, ry, rz); }
  mesh(parent, m) { const g = mergeGeometries(this.l, false); this.l.forEach(q => q.dispose()); this.l = []; const o = new THREE.Mesh(g, m); if (m.transparent || m.isMeshBasicMaterial) o.userData.noSnow = true; parent.add(o); return o; }
}
export const bits = q => new Bits(q);
// materials for joined shapes: matt or shiny, metal, and glowing (also at night)
export const mat = (o = {}) => new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }, o));
export const metal = (o = {}) => mat(Object.assign({ metalness: .22, roughness: .3, emissive: '#c8780a', emissiveIntensity: .26 }, o));
export const lit = (o = {}) => new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }, o));
export const fade = (o = {}) => lit(Object.assign({ transparent: true, depthWrite: false }, o));

const TEX = {};
export function paint(key, w, h, f, rep) { if (TEX[key]) return TEX[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return TEX[key] = t; }
export const rngOf = s => { let a = s * 7919 + 13; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
export { grp };
const cyc = (t, T, k) => (((t - 2) / T + k) % 1 + 1) % 1; // where a repeating show is; every still picture is taken at t = 2

/* ---------- fireworks ---------- */
export const NYE = ['#ff4a6e', '#ffd23a', '#ffffff'], NYE2 = ['#3fb8ff', '#8a6cff', '#ffe36a'], NYE3 = ['#4be08a', '#ffd23a', '#ff7fd0'], GALX = ['#ff7ad8', '#8a7bff', '#5ce0ff'];
function burstMesh(parent, cols, r, n) {
  const b = bits(), up = V(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 2, a = i * 2.39996, s = Math.sqrt(1 - y * y), d = V(Math.cos(a) * s, y, Math.sin(a) * s), R = r * (i % 3 ? 1 : .68), c = cols[i % cols.length]; e.setFromQuaternion(q.setFromUnitVectors(up, d));
    b.cone(r * .03, R * .62, c, d.x * R * .62, d.y * R * .62, d.z * R * .62, e.x + 0, e.y, e.z, 4); b.ball(r * .05, i % 2 ? c : '#fffbe0', d.x * R, d.y * R, d.z * R, 1, 1, 1, 0, 0, 0, 5); }
  return b.mesh(parent, fade());
}
// a rocket that climbs from `from` to `to` and bursts, over and over. k = where in the show a still picture is taken (.45 = fully open)
export function firework(P, parent, o) {
  const { from, to, r = .2, cols = NYE, T = 3.2, k = .45, n = 30, seen } = o, a = V(...from), z = V(...to), B = burstMesh(parent, cols, r, n), q = bits();
  q.cyl(r * .06, r * .06, r * .3, cols[0], 0, 0, 0, 0, 0, 0, 7).cone(r * .1, r * .16, '#ffffff', 0, r * .22, 0, 0, 0, 0, 7).cone(r * .07, r * .5, ['#ffef9a', '#ff8a2a'], 0, -r * .4, 0, PI, 0, 0, 6); const R = q.mesh(parent, lit()); B.castShadow = R.castShadow = false;
  P.upd(t => { const u = cyc(t, T, k), up = u < .2; R.visible = up; B.visible = !up && u < .78; if (up) { const f = u / .2; R.position.lerpVectors(a, z, 1 - (1 - f) * (1 - f)); } else if (B.visible) { const e = (u - .2) / .58; B.scale.setScalar(.12 + .88 * (1 - Math.pow(1 - Math.min(1, e * 1.5), 3))); B.position.copy(z); B.position.y -= e * e * r * .35; B.rotation.y = t * .3; B.material.opacity = e < .55 ? 1 : 1 - (e - .55) / .45; } seen && seen(u); });
  return B;
}
// fizzing sparks round a point (a sparkler, a burning fuse)
export function sparkler(P, parent, r, x, y, z, cols = ['#fff3a0', '#ffd23a', '#ff9a3a']) {
  const g = grp(parent, x, y, z), a = burstMesh(g, cols, r, 18), b = burstMesh(g, ['#ffffff', cols[0]], r * .65, 14); a.castShadow = b.castShadow = false;
  P.upd(t => { a.rotation.set(t * 7, t * 9, 0); b.rotation.set(-t * 8, t * 5, t * 6); a.scale.setScalar(.75 + Math.abs(Math.sin(t * 23)) * .35); b.scale.setScalar(.7 + Math.abs(Math.sin(t * 31 + 1)) * .5); }); return g;
}
// a glowing sign (both sides can be read)
export function sign(P, parent, key, lines, w, h, cols = ['#fff27a', '#ff9a3a', '#ff4a9a']) {
  const t = paint('sg' + key, 512, Math.round(512 * h / w), (g, W, H) => { const n = lines.length, F = q => `700 ${q}px Fredoka, "Arial Rounded MT Bold", sans-serif`; g.font = F(100); const fs = Math.min(H / n * .8, W * 100 / (Math.max(...lines.map(l => g.measureText(l).width)) + 34)); g.font = F(fs); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    lines.forEach((l, i) => { const y = H * (i + .5) / n + fs * .04; g.lineWidth = fs * .3; g.strokeStyle = '#3a1a5a'; g.strokeText(l, W / 2, y); g.lineWidth = fs * .16; g.strokeStyle = '#ffffff'; g.strokeText(l, W / 2, y); const gr = g.createLinearGradient(0, y - fs * .5, 0, y + fs * .5); cols.forEach((c, j) => gr.addColorStop(j / (cols.length - 1), c)); g.fillStyle = gr; g.fillText(l, W / 2, y); }); });
  const o = grp(parent), m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }), geo = new THREE.PlaneGeometry(w, h); for (const s of [0, 1]) { const q = new THREE.Mesh(geo, m); q.rotation.y = s * PI; q.position.z = s ? -.002 : .002; q.renderOrder = 9; o.add(q); } o.userData.m = m; return o;
}

/* ---------- galaxies ---------- */
const spiralTex = () => paint('spiral', 256, 256, (g, W) => { const R = rngOf(5), h = W / 2; const c = g.createRadialGradient(h, h, 0, h, h, h * .95); c.addColorStop(0, 'rgba(255,250,220,1)'); c.addColorStop(.16, 'rgba(255,205,235,.95)'); c.addColorStop(.45, 'rgba(150,95,255,.62)'); c.addColorStop(.8, 'rgba(70,120,255,.25)'); c.addColorStop(1, 'rgba(60,120,255,0)'); g.fillStyle = c; g.fillRect(0, 0, W, W);
  for (let i = 0; i < 1500; i++) { const k = Math.pow(R(), .7), arm = i % 3, a = arm * PI * 2 / 3 + k * 5.2 + (R() - .5) * .7, r = k * h * .92; g.fillStyle = ['#ffffff', '#ffd0f4', '#b7a4ff', '#8fe4ff'][i % 4]; g.globalAlpha = .9 - k * .4; g.beginPath(); g.arc(h + Math.cos(a) * r, h + Math.sin(a) * r, R() * 2.6 + .7, 0, 7); g.fill(); } g.globalAlpha = 1; });
export function galaxy(P, parent, r, sp = .8) { const g = grp(parent), m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map: spiralTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.userData.noSnow = true; g.add(m); const b = bits().ball(r * .13, '#fff6d0', 0, 0, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * (.45 + (i % 4) * .17); b.ball(r * .035, i % 2 ? '#ffffff' : '#ffe36a', Math.cos(a) * q, Math.sin(a) * q, (i % 3 - 1) * r * .08, 1, 1, 1, 0, 0, 0, 6); } const s = b.mesh(g, lit()); s.castShadow = false; P.upd(t => { m.rotation.z = -t * sp; s.rotation.z = -t * sp * .7; }); return g; }
// planets going round: list of [distance, size, colour, speed, ring?]
export function orbit(P, parent, list, tilt = .35) { const g = grp(parent); g.rotation.z = tilt; for (const [i, [R, r, c, sp, ring]] of list.entries()) { const a = grp(g), b = bits().ball(r, c, R, 0, 0, 1, 1, 1, 0, 0, 0, 12); if (ring) b.tor(r * 1.7, r * .2, ring, R, 0, 0, PI / 2 - .4, 0, .3, PI * 2, 5, 20); b.mesh(a, mat({ roughness: .35, emissive: c, emissiveIntensity: .25 })); P.upd(t => { a.rotation.y = (t - 2) * sp + i * 2.3 - .6; }); } return g; }
export const spaceTex = () => paint('space', 256, 256, (g, W) => { const R = rngOf(9); g.fillStyle = '#221a56'; g.fillRect(0, 0, W, W); for (let i = 0; i < 12; i++) { const x = R() * W, y = R() * W; for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { const c = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, 70); c.addColorStop(0, ['#c04ad8', '#3a7ae8', '#ff6ab0', '#6a4af0'][i % 4]); c.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = .6; g.fillStyle = c; g.fillRect(0, 0, W, W); } } g.globalAlpha = 1; for (let i = 0; i < 150; i++) { g.fillStyle = i % 5 ? '#ffffff' : '#ffe99a'; g.beginPath(); g.arc(R() * W, R() * W, R() * 1.7 + .5, 0, 7); g.fill(); } }, true);
// own = a copy of its own, for cloth whose stars drift
export const tiled = (t, rx, ry, own) => { const k = rx + '|' + ry, m = t.userData.m || (t.userData.m = {}); if (!own && m[k]) return m[k]; const c = t.clone(); c.userData = {}; c.needsUpdate = true; c.repeat.set(rx, ry); if (!own) m[k] = c; return c; };
export const space = (rx = 1, ry = 1, k = .45, own = false) => { const t = tiled(spaceTex(), rx, ry, own); return new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: k, roughness: .5, side: THREE.DoubleSide }); };

/* ---------- disco ---------- */
export function mirror(P, parent, r, sp = .9) {
  const g = new THREE.SphereGeometry(r, 16, 11).toNonIndexed(), n = g.attributes.position.count, col = new Float32Array(n * 3), R = rngOf(3), pal = ['#ffffff', '#dfe8ff', '#b9c6e8', '#ff9ad8', '#9ae4ff', '#ffe58a', '#c9a8ff'];
  for (let i = 0; i < n; i += 6) { C0.set(pal[R() < .62 ? Math.floor(R() * 3) : 3 + Math.floor(R() * 4)]); for (let j = 0; j < 6 && i + j < n; j++) C0.toArray(col, (i + j) * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, metalness: .35, roughness: .15, emissive: '#a89ad8', emissiveIntensity: .55 })); parent.add(o); P.upd(t => { o.rotation.y = t * sp; }); return o;
}
// coloured beams of light sweeping round
export function beams(P, parent, L, n = 6, cols = ['#ff5ab8', '#ffd23a', '#4ae0ff', '#8aff9a', '#b07aff'], sp = .8, op = .3) { const b = bits(); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, y = i % 2 ? .35 : -.12, d = V(Math.cos(a), y, Math.sin(a)).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d)); const g = new THREE.ConeGeometry(L * .13, L, 10, 1, true); b.geo(g, cols[i % cols.length], d.x * L / 2, d.y * L / 2, d.z * L / 2, e.x, e.y, e.z); } const m = b.mesh(parent, fade({ opacity: op })); m.castShadow = false; P.upd(t => { m.rotation.y = t * sp; m.material.opacity = op * (.75 + Math.sin(t * 6) * .25); }); return m; }
export function note(b, c, x, y, z, s = 1, rz = 0) { return b.ball(.03 * s, c, x, y, z, 1.25, .85, .6, 0, 0, .3 + rz, 8).box(.009 * s, .1 * s, .009 * s, c, x + .03 * s, y + .05 * s, z).box(.05 * s, .016 * s, .009 * s, c, x + .052 * s, y + .094 * s, z, 0, 0, -.4); }
// music notes drifting up and round
export function notes(P, parent, R, h, n = 3, s = 1, cols = ['#ff5ab8', '#4ac8ff', '#ffc82a', '#9a6cff']) { for (let i = 0; i < n; i++) { const m = note(bits(), cols[i % 4], 0, 0, 0, s).mesh(parent, lit({ transparent: true })); m.castShadow = false; P.upd(t => { const u = cyc(t, 3, .35 + i / n), a = i * 2.3 + t * .7; m.position.set(Math.cos(a) * R, u * h, Math.sin(a) * R); m.rotation.z = Math.sin(t * 4 + i) * .3; m.material.opacity = Math.min(1, (1 - u) * 3, u * 6); }); } }

/* ---------- fire and clouds ---------- */
export const FIRE = ['#fff2a0', '#ffc02a', '#ff6a2a', '#ff3a6a'];
// a ring (or a tuft: R = 0) of dancing flames
export function flames(P, parent, R, n, h, x = 0, y = 0, z = 0, cols = FIRE) { const g = grp(parent, x, y, z), ms = [0, 1].map(j => { const b = bits(); for (let i = R ? j : 0; i < (R ? n : 1); i += 2) { const a = i / n * PI * 2 + (R ? 0 : j * 1.6); b.leaf(h * (1 + (i % 3) * .2), h * .4, cols, Math.sin(a) * R, 0, Math.cos(a) * R, R ? -.15 : 0, a, 0, R ? .1 : 0); if (!R) b.leaf(h * .8, h * .36, cols, 0, 0, 0, .25, a + 1.2 , 0); } const m = b.mesh(g, lit()); m.castShadow = false; return m; }); P.upd(t => ms.forEach((m, j) => { m.scale.y = .8 + Math.sin(t * 11 + j * 2.1) * .18 + Math.sin(t * 17 + j) * .1; })); return g; }
// a curly lucky cloud
export const cloud = (b, x, y, z, s, c = '#ffffff', c2 = '#ffe9c0') => b.ball(.06 * s, c, x, y, z, 1.3, .8, .8, 0, 0, 0, 10).ball(.045 * s, c, x - .06 * s, y - .008 * s, z, 1.2, .8, .8, 0, 0, 0, 9).ball(.045 * s, c, x + .062 * s, y - .006 * s, z, 1.2, .8, .8, 0, 0, 0, 9).ball(.04 * s, c, x + .012 * s, y + .035 * s, z, 1, 1, .8, 0, 0, 0, 9).tor(.02 * s, .006 * s, c2, x + .01 * s, y + .012 * s, z + .048 * s, 0, 0, .5, 5, 5, 14);

/* ---------- the golden phoenix: faces +z, about 1 unit from beak to tail before s ---------- */
const PG = ['#fff0a0', '#ffc62a', '#ff8a1a', '#ff4a4a'], PT = ['#ffd84a', '#ff9a1a', '#ff4a5a', '#d83aa8'];
export function wing(b, s, L = .5, n = 7, cols = PG, w = .085) { for (let i = 0; i < n; i++) { const k = i / (n - 1), l = L * (.55 + Math.sin(k * PI * .85 + .35) * .5); b.leaf(l, w, cols, s * k * .03, .0, -.012 * i, -.12, 0, -s * (.35 + k * 1.55), .1); if (i % 2 === 0) b.leaf(l * .5, w * .85, ['#fffbe0', '#ffe27a', '#ffb52a'], s * k * .03, 0, .02 - .012 * i, -.1, 0, -s * (.4 + k * 1.45), .1); } return b; }
export function phoenix(P, parent, s = 1, o = {}) {
  const g = grp(parent), q = grp(g); q.scale.setScalar(s); const b = bits();
  b.ball(.15, ['#ff9a1a', '#ffd23a', '#fff0a8'], 0, 0, 0, .9, .95, 1.25, -.25, 0, 0, 16).ball(.08, '#ffd84a', 0, .11, .12, .9, 1.3, .9, .4, 0, 0, 12).ball(.115, ['#ffc62a', '#ffe88a'], 0, .24, .17, 1, .96, .98, 0, 0, 0, 16)
    .cone(.034, .085, '#ff7a1a', 0, .22, .3, PI / 2 + .25, 0, 0, 8).ball(.018, '#ff9a4a', -.075, .2, .25, 1, .7, .5, 0, 0, 0, 8).ball(.018, '#ff9a4a', .075, .2, .25, 1, .7, .5, 0, 0, 0, 8);
  for (const e of [-1, 1]) b.ball(.027, '#2a1420', e * .056, .258, .262, .85, 1.15, .6, 0, 0, 0, 10).ball(.01, '#ffffff', e * .056 + .009, .27, .28, 1, 1, .5, 0, 0, 0, 6).cone(.012, .05, '#ff8a1a', e * .05, -.14, .03, 0, 0, 0, 6);
  for (let i = 0; i < 5; i++) { const L = .2 - Math.abs(i - 2) * .035, a = (i - 2) * .34, x = -Math.sin(a) * L, y = .33 + Math.cos(a) * L * .84; b.leaf(L, .03, PT, 0, .33, .14, -.45, 0, a, .15); b.ball(.017, '#4ae0d0', x, y, .14 - L * .5, 1, 1, .6, 0, 0, 0, 7).ball(.023, '#ffe27a', x, y, .135 - L * .5, 1, 1, .5, 0, 0, 0, 8); } // crest
  for (let i = 0; i < 7; i++) b.leaf(.12, .045, ['#fffbe0', '#ffe27a', '#ffa02a'], (i - 3) * .03, .08 - Math.abs(i - 3) * .008, .17 - Math.abs(i - 3) * .014, PI + .25, 0, (i - 3) * .17, -.1); // chest
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.leaf(.1, .035, ['#ffb52a', '#ff7a1a', '#ff4a5a'], e * .1, .2 + i * .02, .13 - i * .02, -.5, 0, -e * (1.9 - i * .3), .2); // cheek feathers
  b.mesh(q, o.mat || mat({ roughness: .38, emissive: '#ff8a1a', emissiveIntensity: .3 }));
  const tl = grp(q, 0, -.03, -.14), tb = bits(); for (let i = 0; i < 7; i++) { const k = i - 3, L = (o.tail || .5) * (1 - Math.abs(k) * .09); tb.leaf(L, .06, PT, 0, 0, 0, -1.95, k * .2, 0, -.28); const a = k * .2, e = L * .9; if (i % 2 === 1) { tb.ball(.028, '#4ae0d0', -Math.sin(a) * e * .95, -.0 + L * .02, -Math.cos(a) * e * .95, 1, .4, 1, 0, 0, 0, 8); } } tb.mesh(tl, o.mat || lit());
  const W = o.wings === false ? [] : [-1, 1].map(e => { const w = grp(q, e * .1, .05, 0); wing(bits(), e, .52).mesh(w, o.mat || lit()); return w; });
  P.upd(t => { const f = Math.sin(t * (o.flap || 5) + .6); W.forEach((w, i) => { const e = i ? 1 : -1; w.rotation.z = e * f * .42; w.rotation.y = e * (.25 + f * .12); }); q.position.y = -f * .03 * s; tl.rotation.x = Math.sin(t * 3) * .12 - (o.droop || 0); tl.rotation.y = Math.sin(t * 2.1) * .15; });
  return g;
}

/* ---------- the golden dragon ---------- */
const DG = '#ffc83a', DR = '#f0394a';
// its head, looking along +z, about .3 wide before s
export function dragonHead(b, x, y, z, s, ry = 0, rx = 0) {
  const p = bits(s < .36 ? .6 : 1); p.ball(.12, ['#ffb82a', '#ffe07a'], 0, 0, 0, 1.05, .92, 1, 0, 0, 0, 14).ball(.085, '#ffe9a0', 0, -.035, .1, 1.05, .72, 1, 0, 0, 0, 12).ball(.02, '#ff7a5a', -.035, -.002, .175, 1, .7, .7, 0, 0, 0, 8).ball(.02, '#ff7a5a', .035, -.002, .175, 1, .7, .7, 0, 0, 0, 8).tube([[-.05, -.055, .165], [0, -.07, .185], [.05, -.055, .165]], .007, '#a8203a', 8, 5);
  for (const e of [-1, 1]) { p.ball(.036, '#ffffff', e * .062, .045, .085, .9, 1.1, .7, 0, 0, 0, 10).ball(.026, '#241a2a', e * .062, .045, .104, .9, 1.15, .6, 0, 0, 0, 10).ball(.009, '#ffffff', e * .062 + .009, .058, .12, 1, 1, .5, 0, 0, 0, 6)
      .tube([[e * .05, .1, -.01], [e * .075, .17, -.03], [e * .13, .2, -.06], [e * .15, .27, -.07]], k => .017 * (1 - k * .75), ['#fff3c8', '#e88a2a'], 10, 6).tube([[e * .1, .15, -.04], [e * .06, .22, -.05]], k => .011 * (1 - k * .7), '#fff3c8', 5, 5)
      .tube([[e * .07, -.02, .15], [e * .16, -.04, .19], [e * .23, .01, .14], [e * .29, .07, .15]], k => .008 * (1 - k * .8), DR, 14, 5).leaf(.13, .045, ['#ff9a2a', DR], e * .1, .0, -.03, -.3, 0, -e * 1.2, .2).leaf(.11, .04, ['#ff9a2a', DR], e * .09, -.05, -.02, -.3, 0, -e * 1.8, .2).ball(.02, '#ff9a8a', e * .085, -.012, .1, 1, .7, .4, 0, e * .5, 0, 8); }
  for (let i = 0; i < 5; i++) p.leaf(.12, .04, [DR, '#ff9a2a', '#ffe07a'], (i - 2) * .025, .07, -.06, -1.1, 0, (i - 2) * .35, .3);
  const M = MX.clone().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), V(s, s, s)); for (const q of p.l) { q.applyMatrix4(M); b.l.push(q); } return b;
}
// a dragon along the points, tail first, head last (it looks along the last bit). r = body thickness
export function dragon(P, parent, pts, r, o = {}) {
  const g = grp(parent), b = bits(), n = o.seg || 48, cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), f = k => r * Math.min(1, .16 + k * 2.4) * (k > .9 ? 1.05 : 1), a = V(0, 0, 0), d = V(0, 0, 0), up = V(0, 1, 0);
  b.tube(pts, f, o.mat ? '#8a8a8a' : ['#ff8a1a', '#ffc02a', '#ffdc6a', '#ffc02a', '#ffd84a'], n, 8);
  const F = Math.min(64, Math.round(cv.getLength() / r / 1.25)); for (let i = 1; i < F; i++) { const k = i / F; cv.getPointAt(k, a); cv.getTangentAt(k, d); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d)), R = f(k), u = up.clone().addScaledVector(d, -d.dot(up)).normalize(), h = o.fin ? V(...o.fin).multiplyScalar(1) : u; b.ball(R * .62, i % 2 ? DR : '#ff8a2a', a.x + u.x * R * .95, a.y + u.y * R * .95, a.z + u.z * R * .95, .3, 1, 1, e.x, e.y, e.z, 6); if (i % 2 && !o.plain) b.ball(R * .9, '#fff0b8', a.x - u.x * R * .28, a.y - u.y * R * .28, a.z - u.z * R * .28, .8, .85, .7, e.x, e.y, e.z, 7); }
  cv.getPointAt(0, a); cv.getTangentAt(0, d); const te = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().negate())); for (const w of [-.5, 0, .5]) b.leaf(r * 3.2, r * 1.1, [DR, '#ff9a2a', '#ffe07a'], a.x, a.y, a.z, te.x, te.y, te.z + w, .1);
  for (const k of o.legs || [.42, .72]) { cv.getPointAt(k, a); cv.getTangentAt(k, d); const sd = V(-d.z, 0, d.x).normalize(); for (const e of [-1, 1]) { const x = a.x + sd.x * e * r * 1.3, y = a.y - r * .7, z = a.z + sd.z * e * r * 1.3; b.ball(r * .5, DG, x, y, z, 1, 1.4, 1, 0, 0, 0, 8); for (const c of [-1, 0, 1]) b.cone(r * .13, r * .5, '#fff6dc', x + sd.x * e * r * .3 + d.x * c * r * .3, y - r * .55, z + sd.z * e * r * .3 + d.z * c * r * .3, PI, 0, 0, 5); } }
  cv.getPointAt(1, a); cv.getTangentAt(1, d); const ry = o.ry ?? Math.atan2(d.x, d.z); if (!o.noHead) dragonHead(b, a.x + Math.sin(ry) * r * .8, a.y + r * .5, a.z + Math.cos(ry) * r * .8, r * (o.head || 11.5), ry, o.rx ?? 0);
  const m = b.mesh(g, o.mat || metal({ metalness: .22, roughness: .34, emissive: '#c8780a', emissiveIntensity: .24 })); g.userData.mesh = m; return g;
}
// points of a spiral: from angle a0 to a1, radius r0 to r1, height y0 to y1 (angle 0 = front, +z)
export const spiral = (a0, a1, r0, r1, y0, y1, n = 14, wave = 0) => Array.from({ length: n }, (_, i) => { const k = i / (n - 1), a = a0 + (a1 - a0) * k, r = r0 + (r1 - r0) * k; return [Math.sin(a) * r, y0 + (y1 - y0) * k + Math.sin(k * PI * 5) * wave, Math.cos(a) * r]; });
// the glowing pearl a dragon chases
export function pearl(P, parent, r, x = 0, y = 0, z = 0) { const g = grp(parent, x, y, z); const c = bits().ball(r, ['#3fe0b0', '#d8fff0'], 0, 0, 0, 1, 1, 1, 0, 0, 0, 16).mesh(g, mat({ roughness: .12, emissive: '#3ff0c0', emissiveIntensity: .55 })); const f = flames(P, g, r * .75, 6, r * 1.5, 0, -r * .3, 0, ['#fff2a0', '#ffc02a', '#ff5a3a']); f.scale.setScalar(.9); P.upd(t => { f.rotation.y = t * 1.4; c.scale.setScalar(1 + Math.sin(t * 4) * .05); }); return g; }

/* ---------- the moon rabbit ---------- */
export function rabbit(b, x, y, z, s, ry = 0, o = {}) {
  const p = bits(s < .3 ? .7 : 1), w = o.c || '#ffffff', pk = '#ffc2d8'; p.ball(.1, w, 0, .09, 0, 1, 1, .95, 0, 0, 0, 14).ball(.095, w, 0, .235, .02, 1.08, .95, .98, 0, 0, 0, 14).ball(.035, w, 0, .07, -.1, 1, 1, 1, 0, 0, 0, 8).ball(.012, '#ff8fb0', 0, .225, .115, 1.2, .8, .6, 0, 0, 0, 7);
  for (const e of [-1, 1]) p.ball(.032, w, e * .042, .37, -.005, .85, 2.7, .55, -.12, 0, -e * .2, 10).ball(.019, pk, e * .043, .37, .011, .8, 2.7, .4, -.12, 0, -e * .2, 8).ball(.018, '#3a2430', e * .04, .25, .102, .85, 1.2, .6, 0, 0, 0, 8).ball(.006, '#ffffff', e * .04 + .006, .258, .113, 1, 1, .5, 0, 0, 0, 5).ball(.017, pk, e * .064, .215, .092, 1, .7, .4, 0, e * .6, 0, 7).ball(.032, w, e * .05, .015, .06, 1, .7, 1.4, 0, 0, 0, 8).ball(.026, w, e * .062, .12, .075, .9, 1.3, 1, -.6, 0, 0, 8);
  const M = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, ry, o.rz || 0)), V(s, s, s)); for (const q of p.l) { q.applyMatrix4(M); b.l.push(q); } return b;
}
// a full moon with its craters, or a crescent
export const moonTex = () => paint('moon', 256, 128, (g, W, H) => { g.fillStyle = '#fff3c0'; g.fillRect(0, 0, W, H); const R = rngOf(11); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? 'rgba(232,196,110,.45)' : 'rgba(255,255,240,.6)'; g.beginPath(); g.ellipse(R() * W, R() * H, 5 + R() * 13, 4 + R() * 8, 0, 0, 7); g.fill(); } });
export const moon = (parent, r, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ map: moonTex(), emissive: '#ffe9a0', emissiveMap: moonTex(), emissiveIntensity: .6, roughness: .7 })); m.position.set(x, y, z); parent.add(m); return m; };
export function crescent(r, d) { const s = new THREE.Shape(); s.absarc(0, 0, r, PI * .3, PI * 1.7, false); s.absarc(r * .3, 0, r * .859, PI * 2 - 1.229, 1.229, true); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: d * .35, bevelSize: d * .3, bevelSegments: 2, curveSegments: 18 }); g.translate(0, 0, -d / 2); return g; }
export const lantern = (b, x, y, z, s, c = '#ff5a4a') => b.ball(.05 * s, [c, '#ffd27a', c], x, y, z, 1.1, .95, 1.1, 0, 0, 0, 10).cyl(.026 * s, .026 * s, .014 * s, '#ffcf4a', x, y + .05 * s, z, 0, 0, 0, 8).cyl(.026 * s, .026 * s, .014 * s, '#ffcf4a', x, y - .05 * s, z, 0, 0, 0, 8).cone(.012 * s, .05 * s, '#ffcf4a', x, y - .082 * s, z, 0, 0, 0, 6).cyl(.003 * s, .003 * s, .05 * s, '#ffcf4a', x, y + .08 * s, z, 0, 0, 0, 4);
export { cyc };
