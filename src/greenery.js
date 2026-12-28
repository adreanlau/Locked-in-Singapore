// Potted plants with real leaves and petals for the Cloud Dome rooms: every plant is one mesh with its colours in it.
// They use dice of their own (a seed), so the room's puzzles never change because of them.
import { THREE, mkRng, mesh, M } from './core.js';

const PI = Math.PI, V = THREE.Vector3, UPV = new V(0, 1, 0), C = h => new THREE.Color(h);
class Leaves {
  constructor(seed) { this.p = []; this.c = []; this.i = []; this.R = mkRng(seed); }
  r(a, b) { return a + this.R() * (b - a); }
  // a curved leaf or petal: from base along d, L long and w wide, bending down by droop; lighter along the middle and the tip
  leaf(base, d, up, L, w, droop, col, seg = 5, cup = .2, tip = null) {
    d = d.clone().normalize(); const side = d.clone().cross(up).normalize(), u = side.clone().cross(d).normalize(), k = this.p.length / 3, a = C(col), b = tip ? C(tip) : a.clone().lerp(C('#e8ffc8'), .07);
    for (let j = 0; j <= seg; j++) { const t = j / seg, ww = w * Math.pow(Math.sin(PI * Math.min(1, t * .93 + .05)), .75) * (1 - t * .2), c = base.clone().addScaledVector(d, L * t * (1 - droop * t * .35)).addScaledVector(u, L * (.35 * t - droop * t * t)), q = a.clone().lerp(b, t);
      for (const s of [-1, 0, 1]) { const v = c.clone().addScaledVector(side, s * ww).addScaledVector(u, s ? ww * cup : 0), m = s ? q : q.clone().lerp(C('#ffffff'), .035); this.p.push(v.x, v.y, v.z); this.c.push(m.r, m.g, m.b); } }
    for (let j = 0; j < seg; j++) { const n = k + j * 3; this.i.push(n, n + 1, n + 4, n, n + 4, n + 3, n + 1, n + 2, n + 5, n + 1, n + 5, n + 4); }
  }
  add(geo, col, x = 0, y = 0, z = 0) { const k = this.p.length / 3, a = geo.attributes.position, q = C(col); for (let i = 0; i < a.count; i++) { this.p.push(a.getX(i) + x, a.getY(i) + y, a.getZ(i) + z); this.c.push(q.r, q.g, q.b); } const ix = geo.index.array; for (let i = 0; i < ix.length; i++) this.i.push(ix[i] + k); geo.dispose(); }
  stem(pts, rad, col) { this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, rad, 6), col); }
  ball(v, rad, col) { this.add(new THREE.SphereGeometry(rad, 10, 8), col, v.x, v.y, v.z); }
  pot(rad, h, col, soil = '#6a4a3a') { this.add(new THREE.LatheGeometry([[0, 0], [rad * .72, 0], [rad * .78, h * .06], [rad * .96, h * .74], [rad * 1.08, h * .78], [rad * 1.1, h * .96], [rad * 1.02, h], [rad * .94, h * .9]].map(q => new THREE.Vector2(...q)), 28), col); this.add(new THREE.CircleGeometry(rad * .96, 24).rotateX(-PI / 2), soil, 0, h * .9, 0); }
  make(p, x, y, z, s = 1, ry = 0) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals();
    const m = mesh(g, M('#d2dccb', { vertexColors: true, roughness: .95, side: THREE.DoubleSide }), x, y, z, p); m.scale.setScalar(s); m.rotation.y = ry; m.userData.noRay = 1; return m;
  }
}
const around = (a, e) => new V(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
// an orchid: glossy leaves, two arching sprays of five-petal flowers and little buds
export function orchidPlant(p, x, y, z, s, col, seed) {
  const L = new Leaves(seed), H = .16; L.pot(.095, H, '#fdf6f0');
  for (let i = 0; i < 7; i++) L.leaf(new V(0, H * .9, 0), around(i * 2.4 + L.r(-.2, .2), .75), UPV, L.r(.17, .24), .034, .95, i % 2 ? '#2f8246' : '#3f9650');
  for (const q of [0, 1]) {
    const a = (q ? 2.6 : .4) + L.r(-.25, .25), hgt = q ? .4 : .5, P = t => new V(Math.cos(a) * .2 * t * t, H * .9 + hgt * (1.25 * t - .3 * t ** 3), Math.sin(a) * .2 * t * t); L.stem([0, .2, .4, .6, .8, 1].map(P), .0042, '#6f9f58');
    for (let k = 0; k < 5; k++) {
      const t = .52 + k * .1, sd = k % 2 ? 1 : -1, f = new V(Math.cos(a) * .55 - Math.sin(a) * sd * .5, .12, Math.sin(a) * .55 + Math.cos(a) * sd * .5).normalize(), c = P(t).addScaledVector(f, .028), sx = f.clone().cross(UPV).normalize(), sy = sx.clone().cross(f);
      if (k === 4) { L.ball(P(1), .011, '#b8d890'); L.ball(P(.95).addScaledVector(f, .012), .013, col); continue; }
      const z0 = 1 - k * .1; for (let n = 0; n < 5; n++) { const w = PI / 2 + n * PI * 2 / 5, wide = n === 1 || n === 4; L.leaf(c, sx.clone().multiplyScalar(Math.cos(w)).addScaledVector(sy, Math.sin(w)).addScaledVector(f, .12), f, .052 * z0, (wide ? .026 : .017) * z0, .12, col, 4, .12, '#fff6fb'); }
      L.leaf(c.clone().addScaledVector(f, .004), sy.clone().multiplyScalar(-.7).addScaledVector(f, .7), f, .026 * z0, .012 * z0, .3, '#e8488a', 3, .5, '#ffd36a'); L.ball(c.clone().addScaledVector(f, .008), .0055, '#ffd36a');
    }
  }
  return L.make(p, x, y, z, s, seed % 6);
}
// a fern: arching fronds with a row of leaflets on both sides
export function fernPlant(p, x, y, z, s, seed, pot = '#f7c6d6', h = .3) {
  const L = new Leaves(seed); if (pot) L.pot(.17, h, pot); else h = 0;
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4 + L.r(-.2, .2), len = L.r(.5, .72), e = .55 + .75 * i / 17, F = t => new V(Math.cos(a) * len * t * Math.cos(e * (1 - t * .5)), h * .9 + len * (Math.sin(e) * t * 1.15 - .72 * t * t), Math.sin(a) * len * t * Math.cos(e * (1 - t * .5))), col = ['#2f8040', '#459a48', '#267046'][i % 3]; L.stem([0, .33, .66, 1].map(F), .0045, '#5c9048');
    for (let j = 2; j < 15; j++) { const t = j / 15, c = F(t), d = F(t + .03).sub(c).normalize(), sd = d.clone().cross(UPV).normalize(), w = .125 * Math.pow(Math.sin(PI * (t * .88 + .1)), .8); for (const q of [-1, 1]) L.leaf(c, sd.clone().multiplyScalar(q).addScaledVector(d, .5), UPV, w, .015, .4, col, 2, .15); }
  }
  return L.make(p, x, y, z, s, seed % 6);
}
// a leafy plant with broad pointed leaves; a second colour gives a pink-tipped one
export function leafPlant(p, x, y, z, s, seed, col = '#4fa362', tip = null) {
  const L = new Leaves(seed); for (let i = 0; i < 15; i++) L.leaf(new V(0, 0, 0), around(i * 2.4 + L.r(-.2, .2), .3 + 1.05 * i / 15), UPV, L.r(.24, .34), .055, .7, i % 3 ? col : C(col).lerp(C('#a6dc82'), .35).getStyle(), 5, .2, tip); return L.make(p, x, y, z, s, seed % 6);
}
