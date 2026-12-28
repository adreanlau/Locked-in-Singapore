// Beach things: boats with real rounded hulls, big sun beds you can lie on, blow-up floats you can sit in, and sand castles.
// Everything is drawn with the little shape kit of poppiloo.js (one mesh, coloured pieces).
import { THREE, PI, V3, M, mesh, TX, clamp, CTX } from './core.js';
import { kit as kit0, kittyHead, paintSnow } from './poppiloo.js';

// the shape kit with as few corners as each size needs: small round parts are cheap to draw on a phone
function kit() {
  const b = kit0(), ball = b.ball, cyl = b.cyl, cone = b.cone, torus = b.torus, few = (r, seg) => Math.max(6, Math.min(seg, r < .05 ? 7 : r < .1 ? 9 : r < .2 ? 12 : r < .4 ? 16 : seg));
  b.ball = (r, h, x, y, z, s, ro, seg = 16) => ball(r, h, x, y, z, s, ro, few(r, seg)); b.cone = (r, hh, h, x, y, z, ro, s, seg = 14) => cone(r, hh, h, x, y, z, ro, s, few(r, seg)); b.cyl = (r, hh, h, x, y, z, ro, seg = 14, r2 = r) => cyl(r, hh, h, x, y, z, ro, few(r, seg), r2);
  b.torus = (R, r, h, x, y, z, ro, arc, s, a = 8, q = 30) => torus(R, r, h, x, y, z, ro, arc, s, r < .01 ? 3 : r < .03 ? 5 : Math.min(a, 8), r < .01 ? 20 : Math.min(q, R < .2 ? 12 : R < .6 ? 24 : 34)); return b;
}
const K = m => { m.userData.keep = true; return m; };
const mix = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

/* ---------- a boat hull that is really round: planks, a thick rim, a hollow inside ----------
   along +x (bow). o: L, W, H (keel to rim in the middle), y (height of the keel), planks [colours from the keel up], rim, inside, floor (height of the
   deck above the keel), bow/stern (how much the rim rises), sharp (bow), blunt (stern). Returns { half(u), rimY(u), side(u, k) } to put things on it. */
export function hull(b, o) {
  const { L, W, H } = o, y0 = o.y || 0, N = o.n || 34, bow = o.bow ?? .3, stern = o.stern ?? .14, up = o.keel ?? .45, th = o.th ?? .05 * W, lap = o.lap ?? .018 * W, fl = o.floor ?? .2 * H, pb = o.sharp ?? 2, ps = o.blunt ?? 4;
  const half = u => W / 2 * (u >= 0 ? Math.pow(Math.max(0, 1 - Math.pow(u, pb)), .72) : Math.pow(Math.max(0, 1 - Math.pow(-u, ps)), .5));
  const rimY = u => y0 + H + (u >= 0 ? bow * Math.pow(u, 2.2) : stern * Math.pow(-u, 2.4)), keelY = u => y0 + up * H * (u >= 0 ? Math.pow(u, 3.2) : .55 * Math.pow(-u, 5));
  // one point of the shell: k 0 (keel) .. 1 (rim), e which side, t pushed in (+) or out (-)
  const at = (u, k, e, t = 0) => { const a = k * PI / 2, w = Math.max(0, half(u) - t), ky = keelY(u) + t * .8, ry = rimY(u), y = ky + (ry - ky) * (1 - Math.pow(Math.cos(a), .82)), x = L / 2 * u * (1 - (o.rake ?? .16) * Math.pow(1 - (y - ky) / (ry - ky || 1), 1.4) * Math.abs(u)) - Math.sign(u) * t * Math.pow(Math.abs(u), 6); return [x, y, e * w * Math.pow(Math.sin(a), .7)]; };
  const us = Array.from({ length: N + 1 }, (_, i) => -Math.cos(PI * i / N));
  const grid = (rows, f, flip) => { const pos = [], idx = []; for (const u of us) for (let j = 0; j <= rows; j++) pos.push(...f(u, j / rows, j)); for (let i = 0; i < N; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, q = a + rows + 1; if (flip) idx.push(a, a + 1, q, a + 1, q + 1, q); else idx.push(a, q, a + 1, a + 1, q, q + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const P = o.planks, n = P.length; // the lowest edge of each plank stands out a little over the one below
  P.forEach((c, i) => { const k0 = i / n, k1 = (i + 1) / n, m = 3; for (const e of [-1, 1]) b.add(grid(m, (u, v, j) => at(u, k0 + (k1 - k0) * Math.max(0, (j - 1) / (m - 1)), e, i && j ? -lap * (1 - (j - 1) / (m - 1)) * (1 - Math.pow(Math.abs(u), 6)) : 0), e < 0), c); });
  for (const e of [-1, 1]) b.add(grid(7, (u, v) => { const q = at(u, v, e, th); q[1] = Math.max(q[1], Math.min(y0 + fl, rimY(u) - .02)); return q; }, e > 0), o.inside || '#ffe9cf');
  { const line = []; for (const u of us) line.push(at(u, 1, 1, th * .5)); for (let i = N - 1; i > 0; i--) line.push(at(us[i], 1, -1, th * .5)); b.tube(line, o.rr ?? th * .95, o.rim || '#ffffff', 8, true, N * 2 + 16); }
  return { half, rimY, side: (u, k, e = 1) => at(u, k, e), floor: y0 + fl };
}
// a tube that gets thinner or thicker along the way: r = [first, ..., last]
export function taper(b, pts, r, h, seg0 = 14, n0 = 26, seg = Math.min(seg0, 11), n = Math.min(n0, 22)) { const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), g = new THREE.TubeGeometry(c, n, 1, seg, false), p = g.attributes.position, v = new V3(), o = new V3(); for (let i = 0; i <= n; i++) { const t = i / n; c.getPointAt(t, o); const f = t * (r.length - 1), k = Math.min(r.length - 2, Math.floor(f)), q = r[k] + (r[k + 1] - r[k]) * (f - k); for (let j = 0; j <= seg; j++) { const m = i * (seg + 1) + j; v.fromBufferAttribute(p, m).sub(o).multiplyScalar(q).add(o); p.setXYZ(m, v.x, v.y, v.z); } } g.computeVertexNormals(); b.add(g, h); }
const paw = (b, h, x, y, z, s, ry, flat = .3) => { const c = Math.cos(ry), n = Math.sin(ry), put = (q, w, r, sx = 1) => b.ball(r * s, h, x + q * s * c, y + w * s, z - q * s * n, [sx, 1, flat], [0, ry, 0], 12); put(0, -.1, .5, 1.15); for (const [q, w] of [[-.58, .36], [-.2, .66], [.2, .66], [.58, .36]]) put(q, w, .2); };
const heart = (b, h, x, y, z, s, ro = [0, 0, 0], flat = .4) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ro[0], ro[1], ro[2], 'YXZ')).setPosition(x, y, z), k = kit(); for (const e of [-1, 1]) k.ball(.52 * s, h, e * .36 * s, .2 * s, 0, [1, 1, flat], undefined, 14); k.cone(.83 * s, 1.08 * s, h, 0, -.44 * s, 0, [PI, 0, 0], [1, 1, flat], 18); const g = k.geo(); g.applyMatrix4(m); b.add(g, h); };

/* ---------- boats ---------- */
const SOFT = [['#ff9fc4', '#ffd3e4'], ['#8fd0ff', '#d3ecff'], ['#ffd35a', '#fff0b8'], ['#9be3a8', '#d8f7dd'], ['#c7a6ff', '#e9dcff'], ['#ffb38a', '#ffe0cd']];
// a kitty rowing boat: the bow is a kitty face, the tail curls up behind, two benches, two oars with paw blades. y 0 is the waterline
export function kittyBoat(b, i = 0, oars = b) {
  const [c, lt] = SOFT[i % SOFT.length], dk = mix(c, '#7a3a6a', .22), h = hull(b, { L: 3.5, W: 1.72, H: .74, y: -.28, bow: .34, stern: .2, planks: ['#fffaf4', c, lt, c], rim: '#ffffff', inside: '#ffe6c8', floor: .5, rr: .062, sharp: 2.6 });
  for (let k = -2; k <= 2; k++) b.box(2.3 - Math.abs(k) * .32, .02, .2, k % 2 ? '#f3c795' : '#f9d9ae', -.08, h.floor + .012, k * .215); // floor boards
  for (const [x, w] of [[-.42, 1.36], [.62, 1.2]]) { const g = new THREE.CapsuleGeometry(.17, w - .34, 5, 12); b.add(g, '#fffaf4', x, .2, 0, [PI / 2, 0, 0], [1, 1, .38]); b.add(g, lt, x, .245, 0, [PI / 2, 0, 0], [.8, .9, .3]); } // benches with a cushion
  { const f = kit(); kittyHead(f, 0, 0, 0, .37, '#ffffff', { ear: c, tabby: c }); b.add(f.geo(), '#fff', 1.56, .76, 0, [0, PI / 2, 0]); }
  taper(b, [[-1.62, .5, 0], [-1.98, .72, .02], [-2.08, 1.08, .06], [-1.86, 1.34, .1], [-1.64, 1.26, .1]], [.13, .12, .11, .1, .07], c); b.ball(.12, '#ffffff', -1.63, 1.25, .1, undefined, undefined, 14);
  for (const e of [-1, 1]) { const [x, y, z] = h.side(-.16, .74, e); heart(b, '#ffffff', x, y + .02, z + e * .03, .2, [e * -.12, e > 0 ? 0 : PI, 0], .3); for (const u of [-.52, .24]) { const q = h.side(u, .74, e); b.ball(.055, '#ffffff', q[0], q[1] + .02, q[2] + e * .03, [1, 1, .5], undefined, 10); }
    b.cyl(.035, .16, '#ffd35a', .1, .55, e * .86, undefined, 10); b.torus(.06, .02, '#ffd35a', .1, .66, e * .86, undefined, PI * 2, undefined, 6, 14); } // oarlocks
  return h;
}
export function oarGeo(e, c = '#ff9fc4') { const b = kit(); b.cyl(.032, 1.9, '#f0c795', 0, 0, e * .52, [PI / 2, 0, 0], 10); b.ball(.05, '#ffffff', 0, 0, e * -.44, undefined, undefined, 10); b.ball(.17, c, 0, 0, e * 1.52, [.9, .22, 1.35], undefined, 14); for (const q of [-1, 0, 1]) b.ball(.062, '#ffffff', q * .09, .012, e * (1.68 - Math.abs(q) * .05), [1, .5, 1], undefined, 8); return b.geo(); }
export function kittyMotorboat(b, i = 0) {
  const [c, lt] = SOFT[i % SOFT.length], h = hull(b, { L: 4.6, W: 2, H: .92, y: -.36, bow: .3, stern: .06, planks: ['#fffaf4', '#fffaf4', c, lt], rim: '#ffffff', inside: '#fff1e2', floor: .5, rr: .075, sharp: 2.4, blunt: 7 });
  { const s = new THREE.Shape(), n = 16; s.moveTo(L2(0, 0), 0); for (let k = 0; k <= n; k++) { const u = .22 + .74 * k / n; s.lineTo(2.3 * u, Math.max(0, h.half(u) - .06)); } for (let k = n; k >= 0; k--) { const u = .22 + .74 * k / n; s.lineTo(2.3 * u, -Math.max(0, h.half(u) - .06)); } const g = new THREE.ExtrudeGeometry(s, { depth: .07, bevelEnabled: false }); g.rotateX(-PI / 2); b.add(g, lt, 0, .5, 0, [0, 0, .05]); } // front deck
  { const f = kit(); kittyHead(f, 0, 0, 0, .42, '#ffffff', { ear: c, tabby: c }); b.add(f.geo(), '#fff', 2.02, .86, 0, [0, PI / 2, 0]); }
  const g = new THREE.TorusGeometry(.78, .05, 8, 26, PI * .84); b.add(g, '#ffffff', .52, .55, 0, [0, PI / 2, 0]); b.tube([[.52, .58, -.76], [.5, .98, -.55], [.46, 1.16, 0], [.5, .98, .55], [.52, .58, .76]], .035, '#ffffff', 8);
  for (const [x, w] of [[-.3, 1.3], [-1.4, 1.4]]) { const s = new THREE.CapsuleGeometry(.2, w - .4, 5, 12); b.add(s, '#ffffff', x, .24, 0, [PI / 2, 0, 0], [1.2, 1, .6]); b.add(s, c, x, .34, 0, [PI / 2, 0, 0], [1, .95, .5]); b.add(s, c, x - .26, .58, 0, [PI / 2, 0, 0], [.42, 1, 1]); }
  b.ball(.34, '#ffffff', -2.3, .52, 0, [.8, 1.05, .8], undefined, 18); for (const e of [-1, 1]) b.cone(.1, .2, c, -2.3, .92, e * .14, [e * .25, 0, 0], undefined, 10); b.box(.1, .6, .16, '#d8c8e0', -2.34, .05, 0); // the engine has ears too
  for (const e of [-1, 1]) { const [x, y, z] = h.side(-.2, .82, e); paw(b, '#ffffff', x, y, z + e * .01, .16, e > 0 ? 0 : PI); }
  return h;
}
const L2 = () => .5;
export function kittyKayak(b, i = 0) {
  const [c, lt] = SOFT[i % SOFT.length], h = hull(b, { L: 3.9, W: .92, H: .36, y: -.14, bow: .12, stern: .12, planks: ['#fffaf4', c], rim: '#ffffff', inside: lt, floor: .3, rr: .035, sharp: 2.2, blunt: 2.2, th: .03 });
  b.ball(1, lt, 0, .2, 0, [1.78, .13, .4], undefined, 24); b.ball(1, '#6b4a66', -.05, .28, 0, [.5, .07, .27], undefined, 18); b.torus(.4, .045, '#ffffff', -.05, .325, 0, [PI / 2, 0, 0], PI * 2, [1.26, .7, 1]);
  { const f = kit(); kittyHead(f, 0, 0, 0, .23, '#ffffff', { ear: c, tabby: c }); b.add(f.geo(), '#fff', 1.72, .4, 0, [0, PI / 2, 0]); } taper(b, [[-1.75, .24, 0], [-2, .42, 0], [-1.98, .68, .04], [-1.8, .74, .05]], [.07, .065, .055, .04], c, 10, 16);
  heart(b, '#ffffff', .95, .325, 0, .13, [-PI / 2, 0, -PI / 2]);
  return h;
}

/* ---------- blow-up floats: a fat ring to sit in ---------- */
// kind 0 swan, 1 flamingo, 2 duck, 3 donut kitty, 4 unicorn. +x is the way it looks; you sit in the middle at y .4
export const FLOATS = ['Swan', 'Flamingo', 'Duck', 'Donut', 'Unicorn'];
export function floatGeo(kind = 0) {
  const b = kit(), D = '#5b4460', C = ['#ffffff', '#ff9fc0', '#ffd95a', '#f7c995', '#fdf4ff'][kind], S = ['#eef2ff', '#ff86ae', '#ffc83a', '#ff9fc4', '#f0dcff'][kind], R = 1.12, r = .43;
  const ring = new THREE.TorusGeometry(R, r, 14, 36); b.add(ring, C, 0, r, 0, [PI / 2, 0, 0], [1.14, 1, .96]); b.cyl(1.06, .24, S, 0, .16, 0, undefined, 30, 1.02); b.ball(.98, mix(S, '#ffffff', .45), 0, .24, 0, [1.12, .13, 1], undefined, 26); // ring, floor and the soft seat
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; b.torus(r * 1.002, .008, mix(C, kind === 0 ? '#c9b8e8' : D, .3), Math.cos(a) * R * 1.14, r, Math.sin(a) * R, [0, -a, 0], PI * 2, [1, .96, 1], 4, 30); } // seams
  if (kind === 3) { // a donut: icing with drips, sprinkles and ears
    const n = 90, m = 12, pos = [], ix = [], q0 = a => .02 + .2 * Math.max(0, Math.sin(a * 9)) + .16 * Math.max(0, Math.sin(a * 5 + 1)), q1 = a => .02 + .16 * Math.max(0, Math.sin(a * 6 + 2)); // the icing hugs the top and runs down in round drips
    for (let i = 0; i <= n; i++) { const a = i / n * PI * 2, lo = -q0(a) * 1.7, hi = PI + q1(a) * 1.7; for (let k = 0; k <= m; k++) { const f = lo + (hi - lo) * k / m, w = r * (1 + .075 * Math.pow(Math.sin(PI * k / m), .3)); pos.push(Math.cos(a) * (R + Math.cos(f) * w) * 1.14, Math.sin(f) * w, Math.sin(a) * (R + Math.cos(f) * w) * .96); if (i < n && k < m) { const o = i * (m + 1) + k; ix.push(o, o + 1, o + m + 1, o + 1, o + m + 2, o + m + 1); } } }
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setIndex(ix); t.computeVertexNormals(); b.add(t, '#ff9fc4', 0, r, 0);
    const SP = ['#ffffff', '#8fd6f6', '#ffe08a', '#c9b2ff', '#a6e8b4'], cap = new THREE.CapsuleGeometry(.032, .11, 1, 5); for (let i = 0; i < 46; i++) { const a = i * 2.4, u = .35 + ((i * 7) % 11) / 11 * 2.4, x = Math.cos(a) * (R + Math.cos(u) * r * 1.07) * 1.14, z = Math.sin(a) * (R + Math.cos(u) * r * 1.07), y = r + Math.sin(u) * r * 1.04; b.add(cap, SP[i % 5], x, y, z, [PI / 2 - Math.cos(u) * Math.sin(a), i * 1.7, 0]); }
    const f = kit(); kittyHead(f, 0, 0, 0, .36, '#ffffff', { ear: '#ffb38a', tabby: '#ffb38a' }); b.add(f.geo(), '#fff', 1.52, .92, 0, [0, PI / 2, 0]);
  } else {
    const long = kind !== 2, neck = long ? [[1.2, .6, 0], [1.72, .95, 0], [1.72, 1.5, 0], [1.42, 1.96, 0], [1.46, 2.24, 0]] : [[1.2, .6, 0], [1.42, .92, 0], [1.4, 1.24, 0]], hx = long ? 1.54 : 1.46, hy = long ? 2.34 : 1.56, hr = long ? .36 : .5;
    if (kind !== 4) { taper(b, neck, long ? [.4, .34, .26, .23, .25] : [.42, .36, .34], C, 18, 30); b.ball(hr, C, hx, hy, 0, [1.08, 1, .98], undefined, 26); }
    else { taper(b, [[1.15, .6, 0], [1.45, 1.05, 0], [1.42, 1.62, 0]], [.46, .38, .36], C, 18, 26); b.ball(.44, C, 1.46, 1.78, 0, [1.02, 1, .92], undefined, 26); b.ball(.3, '#ffd3e4', 1.84, 1.62, 0, [1, .82, .9], undefined, 20); }
    const ex = kind === 4 ? 1.72 : hx + hr * .62, ey = kind === 4 ? 1.86 : hy + hr * .16, ez = kind === 4 ? .33 : hr * .74;
    for (const e of [-1, 1]) { b.ball(.075, D, ex, ey, e * ez, [.8, 1.25, .6], [0, e * -.9, 0], 14); b.ball(.028, '#ffffff', ex + .045, ey + .035, e * (ez + .032), undefined, undefined, 8); b.ball(.08, '#ff9fc0', ex + .03, ey - .16, e * (ez + .0), [.9, .6, .5], [0, e * -.9, 0], 10); }
    if (kind === 0 || kind === 1) { b.cone(.13, .34, kind ? '#fff3e6' : '#ffa24a', hx + hr + .1, hy - .05, 0, [0, 0, -PI / 2 - .12], [1, 1, 1.1], 16); if (kind) b.ball(.085, D, hx + hr + .25, hy - .085, 0, [1.1, .8, .8], undefined, 12); }
    if (kind === 2) { b.ball(.2, '#ff9a3a', hx + hr + .04, hy - .08, 0, [1.15, .42, 1.25], undefined, 18); b.ball(.17, '#ffb45e', hx + hr + .03, hy - .02, 0, [1.1, .3, 1.15], undefined, 16); taper(b, [[hx - .1, hy + .42, 0], [hx - .16, hy + .62, 0], [hx - .34, hy + .7, 0]], [.09, .07, .03], S, 8, 12); }
    if (kind === 4) { b.cone(.12, .62, '#ffd35a', 1.56, 2.4, 0, [0, 0, -.28], undefined, 14); for (let i = 0; i < 3; i++) b.torus(.095 - i * .024, .018, '#fff3b8', 1.53 + i * .035, 2.26 + i * .14, 0, [PI / 2 - 0, 0, -.28], PI * 2, undefined, 6, 14); for (const e of [-1, 1]) b.cone(.12, .28, C, 1.34, 2.24, e * .24, [e * .3, 0, 0], [.7, 1, 1], 12); ['#ffb3cf', '#ffe08a', '#a6e8b4', '#9fd8ff', '#c9b2ff'].forEach((c, i) => b.ball(.2, c, 1.12 - i * .03 + (i > 2 ? .1 : 0), 2.12 - i * .3, 0, [1, 1, .95], undefined, 14)); }
    // little crown for the swan, wings on both sides, a tail that is also the back rest
    if (kind === 0) { b.cyl(.15, .1, '#ffd35a', hx - .02, hy + .38, 0, [0, 0, .06], 18, .17); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; b.cone(.05, .14, '#ffd35a', hx - .02 + Math.cos(a) * .13, hy + .47, Math.sin(a) * .13, undefined, undefined, 8); b.ball(.028, '#ff7fb0', hx - .02 + Math.cos(a) * .13, hy + .55, Math.sin(a) * .13, undefined, undefined, 8); } }
    if (kind !== 4) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) b.ball(.6 - i * .1, i === 1 ? S : C, .02 - i * .4, .66 + i * .1, e * (1.3 + i * .04), [1.3, .62, .42], [e * .3, e * -.1, -.2 - i * .1], 20);
    else for (const e of [-1, 1]) heart(b, '#ffb3cf', -.1, .86, e * 1.44, .26, [0, e > 0 ? 0 : PI, 0]);
    const TC = kind === 4 ? ['#ffb3cf', '#9fd8ff', '#c9b2ff'] : [C, S, C]; for (const q of [-1, 0, 1]) b.ball(.4, TC[q + 1], -1.42, .98 + (q ? 0 : .16), q * .36, [.62, 1.12, .8], [0, 0, .42], 18);
  }
  return b.geo();
}

/* ---------- a big sun bed: fat soft rolls, a kitty head rest. You lie along +z (feet at +z). y .5 is the top of the mattress ---------- */
export const BED = { W: 1.5, up: .72 }; // up: how steep the back is
export function bedGeo(c, lt) {
  const b = kit(), W = '#fffafc', w = BED.W, roll = new THREE.CapsuleGeometry(.17, w - .42, 4, 12), dk = mix(c, '#7a3a6a', .2);
  for (const e of [-1, 1]) { b.tube([[e * (w / 2 - .04), .24, -.42], [e * (w / 2 - .04), .24, .7], [e * (w / 2 - .04), .24, 1.58]], .085, W, 10); b.tube([[e * (w / 2 - .04), .26, -.34], [e * (w / 2 - .04), .26 + .75 * Math.sin(BED.up), -.34 - .75 * Math.cos(BED.up)], [e * (w / 2 - .04), .26 + 1.48 * Math.sin(BED.up), -.34 - 1.48 * Math.cos(BED.up)]], .085, W, 10); // frame
    for (const z of [-.5, 1.42]) { b.cyl(.09, .26, W, e * (w / 2 - .06), .13, z, undefined, 14, .075); b.ball(.12, dk, e * (w / 2 - .06), .05, z, [1, .5, 1], undefined, 14); } b.ball(.14, W, e * (w / 2 - .04), .25, 1.64, [1, .9, .8], undefined, 14); for (const q of [-1, 0, 1]) b.ball(.032, '#ff9fc4', e * (w / 2 - .04) + q * .06, .29 + (q ? 0 : .025), 1.745, undefined, undefined, 8); // paws at the foot end
    b.cyl(.06, .9, W, e * (w / 2 - .06), .42, -1.12, [-.12, 0, 0], 12); }
  for (let i = 0; i < 6; i++) b.add(roll, i % 2 ? lt : c, 0, .34, -.16 + i * .31, [0, 0, PI / 2], [1.02, 1, 1.12]); // the seat
  for (let i = 0; i < 5; i++) { const d = .17 + i * .3; b.add(roll, i % 2 ? c : lt, 0, .36 + d * Math.sin(BED.up), -.3 - d * Math.cos(BED.up), [0, 0, PI / 2], [1.02, 1, 1.12]); } // the back
  { const f = kit(); f.ball(.33, W, 0, 0, 0, [1.5, .78, .62], undefined, 22); for (const e of [-1, 1]) { f.cone(.17, .3, W, e * .32, .28, 0, [0, 0, -e * .35], [1, 1, .55], 14); f.cone(.1, .18, '#ff9fc4', e * .315, .27, .06, [0, 0, -e * .35], [1, 1, .4], 12); } const d = 1.62; b.add(f.geo(), W, 0, .44 + d * Math.sin(BED.up), -.28 - d * Math.cos(BED.up), [-(PI / 2 - BED.up), 0, 0]); }
  return b.geo();
}
const stripes = (a, c, n) => { const q = document.createElement('canvas'); q.width = 384; q.height = 32; const g = q.getContext('2d'); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? c : a; g.fillRect(i * 384 / n, 0, 384 / n + 1, 32); } return TX(q); };
// two sun beds under a big umbrella, a small table with coconut drinks between them. ry: the way the feet point
export function sunSpot(Z, G, pm, x, z, ry, i, { addBox, addCirc }) {
  const c = Math.cos(ry), s = Math.sin(ry), W = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], [a, lt] = SOFT[i % SOFT.length], g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g);
  const b = kit(); b.cyl(.065, 3.5, '#ffffff', 0, 1.75, -.2, undefined, 14); b.cyl(.34, .1, '#ffffff', 0, .05, -.2, undefined, 20); b.ball(.12, '#ffd35a', 0, 3.62, -.2, undefined, undefined, 14); for (let k = 0; k < 7; k++) { const u = k / 6 * 3.2; b.torus(.068, .02, a, 0, .2 + u, -.2, [PI / 2 + .3, 0, 0], PI * 2, undefined, 5, 14); }
  for (const e of [-1, 1]) { b.cone(.3, .5, '#ffffff', e * .72, 3.36, -.2, [0, 0, -e * .34], [1, 1, .5], 16); b.cone(.17, .3, '#ff9fc4', e * .72, 3.34, -.12, [0, 0, -e * .34], [1, 1, .4], 14); }
  b.cyl(.46, .07, '#ffffff', 0, .62, .72, undefined, 26); b.torus(.46, .045, a, 0, .62, .72, [PI / 2, 0, 0], PI * 2, undefined, 8, 34); b.cyl(.07, .6, '#ffffff', 0, .3, .72, undefined, 12); b.cyl(.26, .06, '#ffffff', 0, .03, .72, undefined, 20); // table
  for (const e of [-1, 1]) { const k = e * .19, q = .72 + e * .06; b.ball(.125, '#9be3a8', k, .77, q, [1, .95, 1], undefined, 18); b.cyl(.085, .02, '#fffdf4', k, .885, q, undefined, 16); b.cyl(.012, .26, '#ff8fb8', k + .03, .98, q, [0, 0, -.25], 6); b.cone(.09, .06, e > 0 ? '#ffd35a' : '#ff9fc4', k - .06, 1.01, q, [0, 0, .3], undefined, 10); b.cyl(.006, .14, '#ffffff', k - .045, .94, q, [0, 0, .3], 5); }
  for (const e of [-1, 1]) b.add(bedGeo(e > 0 ? a : lt, e > 0 ? lt : a), '#fff', e * 1.42, 0, 0);
  const m = b.mesh(pm, g); m.userData.live = true;
  const um = mesh(new THREE.SphereGeometry(2.5, 36, 10, 0, PI * 2, 0, PI * .4), K(new THREE.MeshStandardMaterial({ map: stripes(a, '#ffffff', 12), roughness: .7, side: THREE.DoubleSide })), 0, 1.75, -.2, g); um.scale.y = .72; um.material.userData.fade = true; um.userData.live = true;
  { const p = um.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const d = Math.hypot(p.getX(k), p.getZ(k)); if (d > 1.9) p.setY(k, p.getY(k) - (.05 + .09 * Math.abs(Math.sin(Math.atan2(p.getZ(k), p.getX(k)) * 6))) * (d - 1.9) / .5); } um.geometry.computeVertexNormals(); } // scalloped edge
  addCirc(...W(0, -.2), .2); addCirc(...W(0, .72), .44);
  for (const e of [-1, 1]) { const [bx, bz] = W(e * 1.42, .02); addBox(bx, bz, BED.W + .06, 3.2, ry); const [sx, sz] = W(e * 1.42, -.12), ox = Math.cos(ry) * e, oz = -Math.sin(ry) * e; Z.seats.push({ x: sx, z: sz, ry, fx: s, fz: c, who: null, y: .49, lie: 1, rad: 1, off: [[ox * 1.25 + s * .5, oz * 1.25 + c * .5], [s * 2.3, c * 2.3], [ox * 1.25 - s * .4, oz * 1.25 - c * .4]], label: 'Lie on the sun bed' }); }
}
// a float lying on the sand
export function putFloat(Z, G, pm, x, z, ry, kind, { addCirc }) {
  const o = mesh(floatGeo(kind), pm, x, 0, z, G); o.rotation.y = ry; o.userData.live = true; addCirc(x, z, 1.42); const f = ry + PI / 2, s = Math.sin(f), c = Math.cos(f);
  Z.seats.push({ x: x - s * .16, z: z - c * .16, ry: f, fx: s, fz: c, who: null, y: .36, rad: 1.1, off: [[c * 2, -s * 2], [-c * 2, s * 2], [-s * 2.1, -c * 2.1], [s * 2.5, c * 2.5]], label: `Sit in the ${FLOATS[kind].toLowerCase()} float` });
}
// a rowing boat pulled up on the sand: you can sit on its bench
export function putBoat(Z, G, pm, x, z, ry, i, { addBox }) {
  const b = kit(); kittyBoat(b, i); for (const e of [-1, 1]) b.add(oarGeo(e, SOFT[(i + 1) % SOFT.length][0]), '#fff', .1, .66, e * .86, [e * .33, e * .42, 0]);
  const o = b.mesh(pm, G, x, .25, z, ry); o.rotation.set(.05, ry, .035, 'YXZ'); o.userData.live = true; const q = kit(); for (let k = 0; k < 7; k++) q.ball(1, k % 2 ? '#ecd29c' : '#e6c98f', -1.3 + k * .42, -.02, (k % 2 ? .5 : -.5) * (1 - Math.abs(k - 3) * .12), [.62, .2 + (k % 3) * .04, .42], undefined, 12); const sd = q.mesh(pm, G, x, 0, z, ry); sd.userData.live = true;
  addBox(x, z, 3.7, 1.9, ry); const f = ry + PI / 2, s = Math.sin(f), c = Math.cos(f); Z.seats.push({ x: x - s * .42, z: z - c * .42, ry: f, fx: s, fz: c, who: null, y: .5, rad: 1, off: [[c * 1.75, -s * 1.75], [-c * 1.75, s * 1.75], [-s * 2.2, -c * 2.2], [s * 2.9, c * 2.9]], label: 'Sit in the boat' });
}

/* ---------- sand castles: six kinds, each made in five steps (one pat, one step) ---------- */
export const CASTLES = [['Royal Castle', 'Four towers and flags'], ['Kitty Castle', 'Meow, open the gate!'], ['Merlion', 'Our own lucky lion fish'], ['Golden Fish', 'The biggest catch'], ['Sea Turtle', 'Slow and steady'], ['Birthday Cake', 'Three layers of sand']];
export const CASTLE_R = 1.15;
const S1 = '#f2d49a', S2 = '#e6c283', S3 = '#fae3b4', S4 = '#c99c5e';
export function castleParts(kind) {
  const st = [kit(), kit(), kit(), kit(), kit()], [a, b, c, d, e] = st, wet = (q, r, h = .16) => { q.cyl(r, h, S2, 0, h / 2, 0, undefined, 32, r * .94); for (let i = 0; i < 16; i++) { const t = i / 16 * PI * 2; q.ball(.13 + (i % 3) * .03, i % 2 ? S1 : S2, Math.cos(t) * r * .97, .04, Math.sin(t) * r * .97, [1, .6, 1], undefined, 8); } };
  const flag = (q, x, y, z, col, s = 1) => { q.cyl(.014, .5 * s, '#ffffff', x, y + .25 * s, z, undefined, 6); q.cone(.1 * s, .24 * s, col, x + .12 * s, y + .42 * s, z, [0, 0, -PI / 2], [1, 1, .22], 4); };
  const crown = (q, x, y, z, r, n, w, h = .11) => { for (let i = 0; i < n; i++) { const t = i / n * PI * 2; q.box(w, h, w * .8, S3, x + Math.cos(t) * r, y + h / 2, z + Math.sin(t) * r, [0, -t + PI / 2, 0]); } };
  const shell = (q, x, y, z, s, col, ry = 0) => { for (let i = -2; i <= 2; i++) q.ball(.1 * s, i % 2 ? '#ffffff' : col, x + i * .05 * s * Math.cos(ry), y + (.07 - Math.abs(i) * .015) * s, z - i * .05 * s * Math.sin(ry), [.42, 1.1, .5], [0, ry, -i * .3], 8); };
  const star = (q, x, y, z, s, col, ry = 0) => { for (let i = 0; i < 5; i++) { const t = i / 5 * PI * 2; q.cone(.07 * s, .2 * s, col, x + Math.sin(t) * .1 * s * Math.cos(ry), y + Math.cos(t) * .1 * s, z - Math.sin(t) * .1 * s * Math.sin(ry), [0, ry, -t], [1, 1, .5], 8); } q.ball(.08 * s, col, x, y, z, [1, 1, .6], [0, ry, 0], 8); };
  const lines = (q, x, y, z, r, k, col = S4) => { for (let i = 0; i < k; i++) q.torus(r, .012, col, x, y + i * .17, z, [PI / 2, 0, 0], PI * 2, undefined, 4, 28); };
  if (kind === 0) {
    wet(a, 1.1); for (const t of [0, 1, 2, 3]) { const an = t * PI / 2, x = Math.cos(an) * .68, z = Math.sin(an) * .68; a.box(1.2, .42, .2, S1, x, .35, z, [0, -an + PI / 2, 0]); for (let k = -2; k <= 2; k++) a.box(.13, .1, .22, S3, x - Math.sin(an) * k * .25, .6, z + Math.cos(an) * k * .25, [0, -an + PI / 2, 0]); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { b.cyl(.27, .85, S1, x * .68, .55, z * .68, undefined, 22, .23); b.torus(.245, .035, S3, x * .68, .95, z * .68, [PI / 2, 0, 0], PI * 2, undefined, 7, 24); lines(b, x * .68, .42, z * .68, .262, 3); crown(b, x * .68, .97, z * .68, .2, 7, .1); }
    c.cyl(.48, .7, S1, 0, .5, 0, undefined, 26, .42); c.torus(.43, .045, S3, 0, .86, 0, [PI / 2, 0, 0], PI * 2, undefined, 8, 30); crown(c, 0, .87, 0, .38, 10, .12); lines(c, 0, .4, 0, .455, 3);
    c.box(.46, .56, .12, S3, 0, .42, .76); c.ball(.23, S3, 0, .7, .76, [1, 1, .28], undefined, 18); c.box(.28, .4, .14, S4, 0, .34, .77); c.ball(.14, S4, 0, .54, .77, [1, 1, .5], undefined, 14); for (const q of [-1, 0, 1]) c.box(.02, .44, .02, S2, q * .08, .38, .85);
    d.cyl(.29, .5, S1, 0, 1.12, 0, undefined, 22, .25); d.torus(.26, .035, S3, 0, 1.38, 0, [PI / 2, 0, 0], PI * 2, undefined, 7, 24); d.cone(.33, .52, S2, 0, 1.66, 0, undefined, undefined, 22); for (const q of [0, 1, 2, 3]) d.box(.09, .15, .05, S4, Math.sin(q * PI / 2) * .26, 1.14, Math.cos(q * PI / 2) * .26, [0, q * PI / 2, 0]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { e.cone(.27, .46, S2, x * .68, 1.28, z * .68, undefined, undefined, 20); flag(e, x * .68, 1.48, z * .68, ['#ff8fb8', '#8fd0ff', '#ffd35a', '#c7a6ff'][(x + 1) + (z + 1) / 2], .75); } flag(e, 0, 1.88, 0, '#ff6f9f', 1.1); shell(e, -.36, .16, 1.04, 1.1, '#ffb3cf'); shell(e, .38, .16, 1.02, 1, '#ffd2a8'); star(e, 0, .86, .85, .8, '#ff9f7a');
  } else if (kind === 1) { // our own chubby tabby, sitting behind the castle wall with a castle for a crown
    wet(a, 1.12); a.cyl(.98, .34, S1, 0, .3, 0, undefined, 36, .93); a.torus(.94, .05, S3, 0, .48, 0, [PI / 2, 0, 0], PI * 2, undefined, 8, 40); crown(a, 0, .48, 0, .93, 18, .15, .13); lines(a, 0, .26, 0, .985, 1);
    b.ball(.66, S1, 0, .72, -.12, [1, .98, .94], undefined, 30); b.ball(.46, S3, 0, .7, .14, [.92, 1, .82], undefined, 26); taper(b, [[.5, .5, -.5], [.95, .62, -.5], [1.06, .98, -.3], [.9, 1.3, -.2], [.72, 1.28, -.14]], [.15, .15, .14, .12, .07], S1, 14, 26); for (const [x, y, z, r] of [[.98, .7, -.47, .155], [1.055, .96, -.32, .148], [.97, 1.2, -.23, .132]]) b.ball(r, S4, x, y, z, [1.02, .42, 1.02], [0, 0, x > 1 ? 0 : -.5], 14); // body, cream tummy, ringed tail
    c.ball(.56, S1, 0, 1.4, .02, [1.24, .9, .98], undefined, 32); for (const x of [-1, 1]) { c.ball(.27, S1, x * .5, 1.26, .12, [1, .82, .9], undefined, 18); for (const q of [0, 1, 2]) c.cone(.085, .24, S3, x * (.7 + (q === 1 ? .05 : 0)), 1.36 - q * .11, .12, [0, 0, -x * (1.25 + q * .35)], [1, 1, .7], 10); c.ball(.2, S3, x * .12, 1.24, .46, [.95, .78, .62], undefined, 18); } // wide head, fluffy cheeks, muzzle
    for (const x of [-1, 1]) { d.cone(.21, .34, S1, x * .46, 1.86, 0, [0, 0, -x * .5], [1.1, 1, .7], 18); d.cone(.12, .2, S4, x * .455, 1.845, .085, [0, 0, -x * .5], [1.1, 1, .5], 14); d.ball(.17, S3, x * .3, .98, .5, [.85, .72, 1.1], undefined, 16); for (const q of [-1, 0, 1]) d.ball(.03, S4, x * .3 + q * .06, 1.0, .68, [1, 1.2, .6], undefined, 6); } // short round ears, paws up on the tummy
    for (const [x, l, r] of [[0, .24, 0], [-.15, .18, .22], [.15, .18, -.22]]) d.add(new THREE.CapsuleGeometry(.036, l, 4, 8), S4, x, 1.72 - Math.abs(x) * .3, .445 + Math.abs(x) * .2, [-.58, 0, r], [1, 1, .6]); for (const x of [-1, 1]) for (const q of [0, 1]) d.add(new THREE.CapsuleGeometry(.03, .16, 4, 8), S4, x * (.62 - q * .015), 1.5 - q * .13, .24, [0, x * .85, PI / 2 + x * .22], [1, 1, .6]); // tabby stripes
    for (const x of [-1, 1]) { e.torus(.092, .022, '#7a5a4a', x * .27, 1.385, .54, [-.1, x * .46, 0], PI, undefined, 8, 16); e.ball(.075, '#ffb9a6', x * .43, 1.27, .455, [1.1, .6, .4], [0, x * .6, 0], 10); } e.ball(.05, '#a8705a', 0, 1.33, .585, [1.35, .85, .7], undefined, 12); e.ball(.075, '#e8806e', 0, 1.185, .545, [.85, .8, .55], undefined, 12); // smiling eyes, brown nose, happy open mouth
    e.cyl(.25, .2, S3, 0, 1.96, 0, undefined, 22, .27); crown(e, 0, 2.05, 0, .235, 7, .11, .11); e.cyl(.15, .24, S1, 0, 2.14, 0, undefined, 16, .14); e.cone(.19, .28, S4, 0, 2.38, 0, undefined, undefined, 18); flag(e, 0, 2.48, 0, '#8fd0ff', .8); // the castle crown
    e.box(.34, .3, .1, S3, 0, .3, .98); e.ball(.17, S3, 0, .45, .98, [1, .85, .3], undefined, 16); e.box(.21, .24, .12, S4, 0, .27, 1.0); e.ball(.105, S4, 0, .39, 1.0, [1, 1, .55], undefined, 12); shell(e, -.52, .16, .98, 1, '#ffd2a8', -.4); star(e, .52, .2, .98, .8, '#ff9f7a', .45);
  } else if (kind === 2) {
    wet(a, 1.1); for (let i = 0; i < 9; i++) { const t = i / 9 * PI * 2; a.torus(.26, .09, i % 2 ? S3 : S1, Math.cos(t) * .74, .2, Math.sin(t) * .74, [0, -t + PI / 2, 0], PI, undefined, 8, 16); a.ball(.1, '#ffffff', Math.cos(t + .3) * .8, .44, Math.sin(t + .3) * .8, undefined, undefined, 8); }
    taper(b, [[0, .1, .1], [0, .55, .12], [0, 1.0, .02], [0, 1.3, -.02]], [.62, .58, .46, .4], S1, 22, 22); for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const t = (i + (r % 2) / 2) / 9 * PI * 2, q = .6 - r * .035; b.ball(.13, r % 2 ? S2 : S3, Math.cos(t) * q, .38 + r * .17, .11 + Math.sin(t) * q - r * .018, [.9, .85, .35], [0, -t + PI / 2, 0], 8); }
    taper(c, [[0, .3, -.4], [0, .5, -.82], [0, .95, -.95], [0, 1.25, -.82]], [.34, .26, .17, .1], S1, 16, 20); for (const x of [-1, 1]) c.ball(.26, S3, x * .2, 1.42, -.8, [.62, 1.15, .28], [0, 0, -x * .6], 14);
    d.ball(.5, S1, 0, 1.62, .06, [1, .95, .92], undefined, 28); for (let i = 0; i < 15; i++) { const t = i / 15 * PI * 2; d.ball(.18, i % 2 ? S2 : S3, Math.cos(t) * .5, 1.62 + Math.sin(t) * .5, -.06, [1, 1, .8], undefined, 12); if (i % 2) d.ball(.17, S2, Math.cos(t) * .42, 1.62 + Math.sin(t) * .42, -.28, undefined, undefined, 10); }
    for (const x of [-1, 1]) { e.ball(.075, '#7a5a4a', x * .2, 1.7, .5, [.9, 1.15, .5], undefined, 12); e.ball(.025, '#ffffff', x * .2 + .025, 1.74, .53, undefined, undefined, 6); e.ball(.09, '#ffb0c4', x * .33, 1.56, .45, [1.1, .6, .4], [0, x * .6, 0], 10); e.ball(.14, S3, x * .1, 1.5, .5, [1.05, .8, .7], undefined, 14); e.ball(.1, S1, x * .34, 2.04, .14, [1, 1, .6], undefined, 12); } e.ball(.06, '#a8705a', 0, 1.6, .6, [1.3, .8, .6], undefined, 10); e.ball(.075, '#a8705a', 0, 1.42, .55, [1, .8, .5], undefined, 10);
    taper(e, [[0, 1.42, .58], [0, 1.38, .86], [0, 1.0, 1.02], [0, .3, 1.06]], [.05, .06, .07, .1], '#a8e4fb', 10, 18); for (let i = 0; i < 6; i++) e.ball(.08, '#e8faff', Math.cos(i) * .16, .22 + (i % 2) * .05, 1.04 + Math.sin(i) * .1, undefined, undefined, 8); shell(e, -.5, .18, .96, 1, '#ffb3cf', -.4); shell(e, .52, .18, .95, 1, '#ffd2a8', .4);
  } else if (kind === 3) {
    wet(a, 1.1); for (let i = 0; i < 8; i++) { const t = i / 8 * PI * 2; a.ball(.24, i % 2 ? S3 : S1, Math.cos(t) * .62, .24, Math.sin(t) * .5, [1.3, .8, 1], undefined, 14); }
    b.ball(.78, S1, .1, .95, 0, [1.12, .92, .74], undefined, 32);
    for (const x of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - (r > 2); i++) { const px = -.5 + i * .23 + (r % 2) * .1, py = .52 + r * .26, k = Math.max(0, 1 - ((px - .1) / .87) ** 2 - ((py - .95) / .72) ** 2); if (k < .06) continue; c.ball(.135, (i + r) % 2 ? S3 : S2, px, py, x * .577 * Math.sqrt(k), [.95, .95, .32], [0, x * -(px - .1) * .7, 0], 10); }
    for (const q of [-1, 1]) for (let i = 0; i < 3; i++) d.ball(.34 - i * .05, i % 2 ? S2 : S3, -.92 - i * .13, .98 + q * (.2 + i * .14), 0, [1.1, .5, .36], [0, 0, q * -.65], 14); d.ball(.42, S3, 0, 1.68, 0, [1.15, .62, .22], [0, 0, .2], 18); for (const x of [-1, 1]) d.ball(.3, S3, .1, .62, x * .6, [1.1, .55, .24], [x * -.6, 0, -.4], 14); for (let i = 0; i < 4; i++) d.cyl(.018, .34, S4, -.18 + i * .13, 1.68, 0, [0, 0, .25], 5);
    for (const x of [-1, 1]) { e.ball(.14, '#ffffff', .66, 1.12, x * .42, [.8, 1, .55], [0, x * -.75, 0], 16); e.ball(.09, '#5b4460', .71, 1.12, x * .465, [.8, 1.1, .5], [0, x * -.75, 0], 14); e.ball(.03, '#ffffff', .75, 1.17, x * .48, undefined, undefined, 6); e.ball(.09, '#ffb0c4', .72, .9, x * .4, [1, .6, .5], [0, x * -.8, 0], 10); } e.ball(.11, '#ff9f7a', .96, .88, 0, [.7, .65, 1.3], undefined, 14); for (const [q, w, r] of [[1.12, 1.3, .07], [1.05, 1.55, .1], [1.2, 1.78, .05]]) e.ball(r, '#c4ecfb', q, w, .05, undefined, undefined, 12); flag(e, .2, 1.86, 0, '#ffd35a', .9); star(e, .5, .3, .86, 1, '#ff9f7a', .4); shell(e, -.4, .16, .96, 1.1, '#ffb3cf');
  } else if (kind === 4) {
    wet(a, 1.12, .12); a.ball(.86, S2, 0, .28, -.05, [1, .34, 1.06], undefined, 30);
    for (const x of [-1, 1]) { b.ball(.42, S1, x * .82, .24, .5, [1.05, .26, .52], [0, x * -.7, x * .1], 18); b.ball(.32, S1, x * .68, .2, -.72, [.9, .28, .6], [0, x * .8, 0], 16); for (let i = 0; i < 3; i++) b.ball(.07, S4, x * (.72 + i * .13), .34, .52 + i * .1, [1, .4, 1], undefined, 8); } b.cone(.14, .4, S1, 0, .24, -1.02, [-PI / 2, 0, 0], [1, 1, .6], 12);
    c.ball(.82, S1, 0, .36, -.08, [1, .92, 1.05], undefined, 32); c.torus(.83, .07, S3, 0, .36, -.08, [PI / 2, 0, 0], PI * 2, [1, 1.05, 1], 8, 40);
    const hex = new THREE.CylinderGeometry(1, 1.12, 1, 6); d.add(hex, '#b5dca0', 0, 1.09, -.08, [0, 0, 0], [.24, .07, .24]); for (let r = 0; r < 2; r++) for (let i = 0; i < (r ? 10 : 6); i++) { const n = r ? 10 : 6, t = (i + r / 2) / n * PI * 2, el = r ? .42 : .92, x = Math.cos(t) * Math.cos(el), z = Math.sin(t) * Math.cos(el), y = Math.sin(el); d.add(hex, [S3, '#b5dca0'][(i + r) % 2], x * .82, .36 + y * .755, -.08 + z * .86, [PI / 2 - el, Math.atan2(x, z), 0], [r ? .19 : .22, .07, r ? .19 : .22]); }
    e.ball(.36, S1, 0, .62, 1.0, [1, .95, 1], undefined, 26); taper(e, [[0, .4, .6], [0, .48, .85]], [.24, .24], S1, 14, 6); for (const x of [-1, 1]) { e.ball(.07, '#5b4460', x * .17, .7, 1.3, [.85, 1.15, .5], [0, x * .4, 0], 12); e.ball(.024, '#ffffff', x * .17 + .02, .735, 1.335, undefined, undefined, 6); e.ball(.075, '#ffb0c4', x * .26, .57, 1.25, [1.1, .6, .5], [0, x * .7, 0], 10); } e.torus(.06, .015, '#7a5a4a', 0, .57, 1.345, [0, 0, PI], PI, undefined, 5, 12); for (const q of [-1, 1]) e.ball(.075, '#ffd3e4', q * .075, .985, .98, [1, 1, .6], undefined, 10); for (const [q, w] of [[0, .075], [0, -.075]]) e.ball(.075, '#ffd3e4', q, .985 + w, .98, [1, 1, .6], undefined, 10); e.ball(.05, '#ffe08a', 0, .985, 1.02, undefined, undefined, 8); flag(e, 0, 1.1, -.1, '#8fd0ff', 1.1); shell(e, -.86, .12, .1, 1, '#ffd2a8', PI / 2);
  } else {
    const tier = (q, r, h, y, n) => { q.cyl(r, h, S1, 0, y + h / 2, 0, undefined, 36, r * .97); q.torus(r * .985, .055, S3, 0, y + h, 0, [PI / 2, 0, 0], PI * 2, undefined, 8, 44); q.cyl(r * .98, .05, S3, 0, y + h + .025, 0, undefined, 36); for (let i = 0; i < n; i++) { const t = i / n * PI * 2, l = .1 + (i % 3) * .06; q.add(new THREE.CapsuleGeometry(.062, l, 2, 7), S3, Math.cos(t) * r * .99, y + h - .04 - l / 2, Math.sin(t) * r * .99); } };
    wet(a, 1.12, .1); tier(b, .96, .46, .08, 22); tier(c, .68, .42, .58, 16); tier(d, .42, .38, 1.04, 11);
    for (const [r, y, n] of [[.99, .2, 12], [.71, .7, 9]]) for (let i = 0; i < n; i++) { const t = (i + .5) / n * PI * 2; (r > .8 ? c : d).ball(.055, ['#ff9fc4', '#8fd6f6', '#ffe08a', '#c9b2ff'][i % 4], Math.cos(t) * r, y, Math.sin(t) * r, undefined, undefined, 10); }
    for (let i = 0; i < 8; i++) { const t = i / 8 * PI * 2; e.ball(.085, '#ff5c7c', Math.cos(t) * .82, .64, Math.sin(t) * .82, undefined, undefined, 12); } for (let i = 0; i < 3; i++) { const t = i / 3 * PI * 2 + .5, x = Math.cos(t) * .2, z = Math.sin(t) * .2; e.cyl(.045, .3, ['#ff9fc4', '#8fd6f6', '#ffe08a'][i], x, 1.62, z, undefined, 10); e.ball(.05, '#ffb03a', x, 1.83, z, [.8, 1.5, .8], undefined, 10); e.ball(.026, '#fff6c8', x, 1.81, z, [.8, 1.5, .8], undefined, 8); }
    { const f = kit(); kittyHead(f, 0, 0, 0, .17, S3, { ear: S1, tabby: S4 }); e.add(f.geo(), '#fff', 0, .87, .74); } shell(e, -.5, .12, 1.02, 1, '#ffb3cf', -.4); star(e, .55, .2, .99, .9, '#ff9f7a', .45);
  }
  return st;
}
// sand: rough and grainy, no shine; uW turns it into snow in winter
const SW = { value: 0 }; let SM = null;
export function sandMat(snow = 0) {
  SW.value = snow; if (SM) return SM; SM = K(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1 })); SM.userData.noSnow = true;
  SM.onBeforeCompile = s => { s.uniforms.uW = SW; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSd = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSd; uniform float uW; float sdh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }').replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 c0 = diffuseColor.rgb; float sat = max(c0.r, max(c0.g, c0.b)) - min(c0.r, min(c0.g, c0.b)), sd = smoothstep(.0, .05, c0.r - c0.b) * smoothstep(-.02, .04, c0.r - c0.g) * smoothstep(-.02, .04, c0.g - c0.b) * step(c0.b, .56);
    float d = length(vViewPosition), g = sdh(floor(vSd * 95.)) * .6 + sdh(floor(vSd * 41. + 7.)) * .4; vec3 sn = mix(vec3(.80, .86, .98), vec3(1.), smoothstep(.2, .8, c0.g)); c0 = mix(c0, sn, uW * sd); diffuseColor.rgb = c0 * (1. + (g - .5) * .34 * sd * (1. - uW * .7) * (1. - smoothstep(6., 16., d))); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(vec3(.13), vec3(.11, .13, .2), uW);'); }; // (a soft glow of its own, so it never turns black in the shade or at night)
  SM.customProgramCacheKey = () => 'sandcastle'; return SM;
}
const GEO = new Map(); // each kind is worked out once
export const castleGeos = kind => { if (!GEO.has(kind)) GEO.set(kind, castleParts(kind).map(k => k.geo())); return GEO.get(kind); };
// a finished one as decoration
export function putCastle(G, x, z, ry, kind, addCirc) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; G.add(g); g.userData.live = true; for (const q of castleParts(kind)) q.mesh(sandMat(0), g); addCirc(x, z, CASTLE_R); return g; }
export { paintSnow };
