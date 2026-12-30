// The things that lock in the escape rooms: a cupboard, a safe, a treasure chest, a locker and a desk, all drawn as sleepy kitties,
// and the little lock on their door, which shows what kind of puzzle opens it. Everything of one colour is one mesh, so they stay light.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, M, TX, V3, grp } from './core.js';
import * as P from './tex.js';

const INK = '#6e3b55', cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const MX = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), PO = new V3(), SC = new V3();

/* ---------- building blocks ---------- */
// collects shapes per colour, then makes one mesh of each colour
function kit(p) {
  const by = new Map();
  const add = (m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { if (g.index) { const q = g.toNonIndexed(); g.dispose(); g = q; } g.applyMatrix4(MX.compose(PO.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz)), SC.set(sx, sy, sz))); if (sx * sy * sz < 0) { const a = g.attributes; for (const k in a) { const t = a[k], n = t.itemSize; for (let i = 0; i < t.count; i += 3) for (let j = 0; j < n; j++) { const u = t.array[(i + 1) * n + j]; t.array[(i + 1) * n + j] = t.array[(i + 2) * n + j]; t.array[(i + 2) * n + j] = u; } } } if (!by.has(m)) by.set(m, []); by.get(m).push(g); };
  return {
    add,
    // a soft-edged board, standing on y
    rb: (m, w, h, d, x, y, z, r = .018, seg = 2) => add(m, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), x, y + h / 2, z),
    ball: (m, x, y, z, sx, sy = sx, sz = sx) => add(m, new THREE.SphereGeometry(1, Math.max(sx, sz) > .05 ? 16 : 10, Math.max(sx, sz) > .05 ? 10 : 7), x, y, z, 0, 0, 0, sx, sy, sz),
    shape: (m, s, d, x, y, z, k = 1, b = .004, flip = 1) => add(m, new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 6 }), x, y, z, 0, 0, 0, k * flip, k, 1),
    done() { for (const [m, a] of by) { const g = a.length > 1 ? mergeGeometries(a, false) : a[0]; if (a.length > 1) a.forEach(q => q.dispose()); const q = new THREE.Mesh(g, m); q.castShadow = q.receiveShadow = true; p.add(q); } }
  };
}
const EAR = (() => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.bezierCurveTo(-1.02, .55, -.8, 1.25, -.5, 1.32); s.bezierCurveTo(-.2, 1.36, .62, .62, 1, 0); s.lineTo(-1, 0); return s; })();
const HEART = (() => { const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(-1.75, .15, -.95, 1.35, 0, .5); s.bezierCurveTo(.95, 1.35, 1.75, .15, 0, -1); return s; })();
const scale = (s, k) => new THREE.Shape(s.getPoints(10).map(p => p.clone().multiplyScalar(k)));
// a pair of cat ears, x apart, a = half an ear's width
function ears(K, out, inn, x, y, z, a, d = .035) { for (const s of [-1, 1]) { K.shape(out, scale(EAR, a), d, s * x, y, z, 1, .006, s); K.shape(inn, scale(EAR, a * .56), .004, s * (x - a * .06), y + a * .14, z + d + .004, 1, .003, s); } }
// a kitty paw to stand on
function paw(K, m, x, z, s = 1) { K.ball(m, x, .048 * s, z, .062 * s, .05 * s, .07 * s); for (const k of [-1, 0, 1]) K.ball(m, x + k * .03 * s, .03 * s, z + (.055 - Math.abs(k) * .008) * s, .023 * s, .03 * s, .026 * s); }
function knob(K, gold, x, y, z, s = 1) { K.add(gold, new THREE.CylinderGeometry(.013 * s, .017 * s, .03 * s, 10), x, y, z + .012 * s, PI / 2); K.shape(gold, scale(HEART, .026 * s), .012 * s, x, y, z + .026 * s, 1, .0035 * s); }

/* ---------- drawings ---------- */
const FACE = {};
// a sleepy tabby face on see-through ground: closed eyes, a nose, whiskers and pink cheeks
function faceCv(kind) {
  if (FACE[kind]) return FACE[kind]; const [c, g] = cv(800, 300); g.lineCap = g.lineJoin = 'round';
  if (kind !== 'wide') { g.fillStyle = '#e9a669'; for (const [x, l, w] of [[-52, 62, 24], [0, 84, 28], [52, 62, 24]]) { g.beginPath(); g.moveTo(400 + x - w / 2, 0); g.lineTo(400 + x + w / 2, 0); g.quadraticCurveTo(400 + x * .92 + w / 2, l * .7, 400 + x * .86, l); g.quadraticCurveTo(400 + x * .92 - w / 2, l * .7, 400 + x - w / 2, 0); g.fill(); } }
  const X = kind === 'wide' ? 232 : 150; for (const s of [-1, 1]) {
    g.fillStyle = '#ff9fb8'; g.globalAlpha = .75; g.beginPath(); g.ellipse(400 + s * (X + (kind === 'wide' ? 14 : 52)), kind === 'wide' ? 232 : 216, 42, 25, 0, 0, 7); g.fill(); g.globalAlpha = 1;
    g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.arc(400 + s * X, 138, 40, .25, PI - .25); g.stroke(); for (const a of [.35, .78]) { const t = s > 0 ? a : PI - a; g.lineWidth = 10; g.beginPath(); g.moveTo(400 + s * X + Math.cos(t) * 42, 138 + Math.sin(t) * 42); g.lineTo(400 + s * X + Math.cos(t) * 62, 138 + Math.sin(t) * 58); g.stroke(); }
    g.lineWidth = 9; if (kind !== 'wide') for (const [a, b] of [[-14, -20], [18, 14]]) { g.beginPath(); g.moveTo(400 + s * (X + 122), 190 + a); g.quadraticCurveTo(400 + s * (X + 165), 186 + a + b * .3, 400 + s * (X + 212 > 384 ? 384 : X + 212), 190 + a + b); g.stroke(); }
  }
  if (kind !== 'wide') { g.fillStyle = '#ff7fa6'; g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(372, 176); g.quadraticCurveTo(400, 164, 428, 176); g.quadraticCurveTo(424, 200, 400, 208); g.quadraticCurveTo(376, 200, 372, 176); g.fill(); g.stroke(); g.lineWidth = 11; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(400, 210); g.quadraticCurveTo(400 + s * 6, 248, 400 + s * 44, 238); g.stroke(); } }
  return FACE[kind] = c;
}
function face(p, w, x, y, z, kind = '') { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 300 / 800), M('#ffffff', { map: TX(faceCv(kind)), transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.position.set(x, y, z); m.receiveShadow = true; p.add(m); return m; }
// little hearts and paws for the inside, like wallpaper
let PAPER; const paper = (a, b) => { const k = a + b; PAPER = PAPER || {}; if (PAPER[k]) return PAPER[k]; const [c, g] = cv(256, 256); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 32 + i * 64, y = 32 + j * 64; if ((i + j) % 2) { g.beginPath(); g.moveTo(x, y + 11); g.bezierCurveTo(x - 19, y - 3, x - 10, y - 16, x, y - 5); g.bezierCurveTo(x + 10, y - 16, x + 19, y - 3, x, y + 11); g.fill(); } else { g.beginPath(); g.ellipse(x, y + 4, 8, 6.500, 0, 0, 7); g.fill(); for (const [u, v] of [[-9, -3], [-3.500, -8], [3.500, -8], [9, -3]]) { g.beginPath(); g.arc(x + u, y + v, 3.200, 0, 7); g.fill(); } } } return PAPER[k] = c; };
const gold = () => M('#ffc95c', { metalness: .35, roughness: .32, emissive: '#c98a1e', emissiveIntensity: .18 }), paint = (c, r = .42) => M(c, { roughness: r, emissive: c, emissiveIntensity: .12 }), honey = () => M('#ffffff', { map: TX(P.wood('#dca26a', 1, 1, 256, 256, 9)), roughness: .5 });

/* ---------- the furniture: { piv, panel: [parent, x, y, z, size], spot, top } like before ---------- */
export const BOXES = {
  // a kitty cupboard: mint, with a cream door and a caramel top
  cabinet(g) {
    const z0 = .27, K = kit(g), mint = paint('#93d6c3'), cream = paint('#fff0d9'), car = paint('#e9a669'), pink = paint('#ffb0c8', .55), pap = M('#fff', { map: TX(paper('#fff6e8', '#ffd9e4'), 2, 2), roughness: .8 });
    K.rb(mint, .9, .045, .5, 0, .13, z0); for (const s of [-1, 1]) K.rb(mint, .045, 1.12, .5, s * .4275, .14, z0); K.rb(mint, .88, 1.1, .02, 0, .15, z0 - .24, .008); K.rb(cream, .84, .024, .44, 0, .697, z0, .01);
    K.rb(car, .94, .05, .54, 0, 1.24, z0, .022, 3); K.add(pap, new THREE.PlaneGeometry(.8, 1.05), 0, .7, z0 - .228);
    ears(K, mint, pink, .353, 1.284, z0 + .205, .098); for (const s of [-1, 1]) { paw(K, cream, s * .33, z0 + .16, 1.3); K.ball(cream, s * .33, .06, z0 - .16, .06, .075, .06); } K.done();
    const piv = grp(-.45, .15, z0 + .25, 0, g), D = kit(piv), au = gold(); D.rb(cream, .9, 1.085, .036, .45, .005, .018, .017, 3); D.rb(mint, .78, .135, .012, .45, .055, .034, .006); D.rb(cream, .74, .1, .012, .45, .0725, .039, .006); knob(D, au, .45, .124, .05, 1.15);
    for (const y of [.25, .85]) D.add(au, new THREE.CylinderGeometry(.009, .009, .07, 12), .004, y, .03); D.done(); face(piv, .66, .45, .955, .0375);
    return { piv, panel: [piv, .45, .55, .037, .34], spot: new V3(0, .724, z0), top: { y: 1.29, d: .45, off: z0 } };
  },
  // a pink kitty safe with a golden wheel
  safe(g) {
    const z0 = .35, K = kit(g), pk = paint('#ff93bd', .34), lt = paint('#ffc2da', .4), inn = paint('#ffd9e6', .6), au = gold(), pap = M('#fff', { map: TX(paper('#fff1f6', '#ffc6da')), roughness: .8 });
    K.rb(pk, .66, .045, .55, 0, .028, z0, .02); K.rb(pk, .66, .045, .55, 0, .615, z0, .02); for (const s of [-1, 1]) K.rb(pk, .045, .625, .55, s * .3075, .032, z0, .02); K.rb(pk, .64, .61, .03, 0, .04, z0 - .255, .01); K.add(pap, new THREE.PlaneGeometry(.58, .56), 0, .345, z0 - .239);
    ears(K, pk, lt, .245, .655, z0 + .215, .074); for (const x of [-.25, .25]) for (const z of [-.19, .19]) K.ball(au, x, .025, z0 + z, .042, .028, .042); K.done();
    const piv = grp(-.31, .04, z0 + .26, 0, g), D = kit(piv); D.rb(lt, .62, .585, .042, .31, 0, 0, .02, 3); D.rb(inn, .53, .495, .01, .31, .045, -.024, .004); for (const y of [.12, .46]) D.add(au, new THREE.CylinderGeometry(.014, .014, .1, 14), .006, y, .016); D.done();
    const wh = grp(.5, .29, .022, 0, piv), W = kit(wh); W.add(au, new THREE.CylinderGeometry(.014, .018, .03, 16), 0, 0, .014, PI / 2); W.add(au, new THREE.TorusGeometry(.05, .0085, 10, 30), 0, 0, .03); for (let i = 0; i < 3; i++) W.add(au, new THREE.CylinderGeometry(.006, .006, .1, 10), 0, 0, .03, 0, 0, i * PI / 3); W.shape(paint('#ff5c96', .35), scale(HEART, .019), .01, 0, 0, .032, 1, .005); W.done();
    return { piv, knob: wh, panel: [piv, .24, .285, .021, .3], spot: new V3(0, .075, z0 + .05), top: { y: .66, d: .5, off: z0 } };
  },
  // a treasure chest of honey wood, pink straps, a soft cushion inside
  chest(g) {
    const z0 = .38, K = kit(g), wd = honey(), pk = paint('#ff93bd', .4), au = gold(), cu = paint('#ff94ba', .85), pl = paint('#ffe9bf', .4);
    K.rb(wd, .88, .405, .53, 0, .045, z0, .03, 3); K.rb(pl, .9, .05, .55, 0, .03, z0, .02); K.rb(pl, .9, .03, .55, 0, .418, z0, .012); K.rb(cu, .82, .03, .47, 0, .425, z0, .014, 3);
    for (const s of [-1, 1]) { K.rb(pk, .07, .4, .55, s * .335, .045, z0, .012); for (const y of [.12, .34]) K.ball(au, s * .335, y, z0 + .272, .014, .014, .01); K.ball(au, s * .39, .02, z0 + .2, .04, .025, .04); K.ball(au, s * .39, .02, z0 - .2, .04, .025, .04); } K.done();
    const piv = grp(0, .45, z0 - .275, 0, g), D = kit(piv), dome = k => { const s = new THREE.Shape(), r = .272 * k, h = .165 * k; s.moveTo(-r, 0); s.bezierCurveTo(-r, h * .75, -r * .62, h, 0, h); s.bezierCurveTo(r * .62, h, r, h * .75, r, 0); s.lineTo(-r, 0); return s; };
    D.add(wd, new THREE.ExtrudeGeometry(dome(1), { depth: .84, bevelEnabled: true, bevelSize: .008, bevelThickness: .02, bevelSegments: 3, curveSegments: 14 }), -.42, .006, .275, 0, PI / 2); D.rb(pl, .9, .032, .552, 0, 0, .275, .012);
    for (const s of [-1, 1]) D.add(pk, new THREE.ExtrudeGeometry(dome(1.035), { depth: .05, bevelEnabled: true, bevelSize: .004, bevelThickness: .008, bevelSegments: 2, curveSegments: 14 }), s * .335 - .025, .006, .275, 0, PI / 2);
    ears(D, wd, pk, .195, .148, .335, .075); D.done(); face(g, .62, 0, .215, z0 + .2665, 'wide');
    return { piv, panel: [g, 0, .352, z0 + .279, .2], spot: new V3(0, .458, z0), top: null };
  },
  // a tall lilac locker, whiskers for air holes
  locker(g) {
    const z0 = .27, K = kit(g), li = paint('#b7a8ee', .36), lt = paint('#d8cffb', .4), pk = paint('#ffb0c8', .5), pap = M('#fff', { map: TX(paper('#f6f2ff', '#d9cdfb'), 1, 3), roughness: .8 }), au = gold();
    K.rb(li, .6, .05, .5, 0, 0, z0); K.rb(li, .62, .05, .52, 0, 1.79, z0, .022, 3); for (const s of [-1, 1]) K.rb(li, .04, 1.82, .5, s * .28, .01, z0); K.rb(li, .58, 1.8, .02, 0, .02, z0 - .24, .008); K.rb(lt, .53, .024, .45, 0, 1.147, z0, .01); K.add(pap, new THREE.PlaneGeometry(.53, 1.74), 0, .91, z0 - .228);
    ears(K, li, pk, .2, 1.834, z0 + .19, .08); K.done();
    const piv = grp(-.3, .04, z0 + .25, 0, g), D = kit(piv); D.rb(lt, .6, 1.745, .036, .3, .004, .018, .017, 3); for (let i = 0; i < 3; i++) D.rb(li, .26 - i * .05, .016, .01, .3, 1.27 + i * .036, .033, .005); // the air holes, like a stripy forehead turned round
    for (const [x, y, s, m] of [[.13, .34, .034, pk], [.46, .47, .026, pk], [.4, .2, .03, au]]) D.shape(m, scale(HEART, s), .004, x, y, .036, 1, .003); knob(D, au, .53, .94, .036, 1.3); for (const y of [.25, .9, 1.5]) D.add(au, new THREE.CylinderGeometry(.009, .009, .08, 12), .004, y, .03); D.done(); face(piv, .5, .3, 1.53, .0375);
    return { piv, panel: [piv, .28, .92, .037, .3], spot: new V3(0, 1.172, z0), top: null };
  },
  // a honey wood desk with candy drawers; the middle one is locked
  desk(g) {
    const z0 = .45, K = kit(g), wd = honey(), cream = paint('#fff0d9'), pk = paint('#ff9cc4', .4), mint = paint('#a5dccf', .45), ye = paint('#ffdf8e', .45), li = paint('#cfc3f8', .45), au = gold(), lt = paint('#ffe6ef', .6);
    K.rb(wd, 1.64, .05, .82, 0, .73, z0, .022, 3);
    for (const s of [-1, 1]) { K.rb(cream, .45, .7, .72, s * .56, .035, z0, .025); [[.05, .21, s < 0 ? ye : li], [.275, .21, mint], [.5, .2, s < 0 ? li : ye]].forEach(([y, h, m]) => { K.rb(m, .39, h, .022, s * .56, y, z0 + .362, .01); knob(K, au, s * .56, y + h / 2, z0 + .372, .95); }); for (const x of [-.17, .17]) for (const z of [-.28, .28]) K.ball(wd, s * .56 + x, .022, z0 + z, .045, .026, .045); }
    K.rb(cream, .7, .3, .02, 0, .42, z0 - .34, .008); K.done();
    const dr = grp(0, .56, z0, 0, g), D = kit(dr); D.rb(lt, .62, .02, .66, 0, 0, 0, .008); for (const s of [-1, 1]) D.rb(lt, .02, .12, .66, s * .3, 0, 0, .008); D.rb(lt, .62, .12, .02, 0, 0, -.32, .008); D.rb(pk, .66, .162, .036, 0, 0, .345, .016, 3);
    // the handle is a little cat head
    D.ball(cream, -.16, .078, .378, .042, .034, .016); for (const s of [-1, 1]) D.shape(cream, scale(EAR, .015), .006, -.16 + s * .026, .1, .372, 1, .003, s); D.done(); const f = face(dr, .068, -.16, .08, .3955); f.scale.y = 1.05;
    return { piv: dr, panel: [dr, .14, .081, .3635, .125], spot: new V3(0, .58, z0 + .05), top: { y: .78, d: .7, off: z0 }, slide: z0 };
  }
};

/* ---------- the lock on the door: it shows what opens it ---------- */
const note = (g, x, y, s, c, two) => { g.fillStyle = g.strokeStyle = c; g.lineWidth = s * .2; g.lineCap = 'round'; for (const d of two ? [0, s * 1.05] : [0]) { g.beginPath(); g.ellipse(x + d, y, s * .38, s * .29, -.35, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + d + s * .32, y); g.lineTo(x + d + s * .32, y - s * 1.35); g.stroke(); } g.lineWidth = s * .32; g.beginPath(); g.moveTo(x + s * .32, y - s * 1.35); if (two) g.lineTo(x + s * 1.37, y - s * 1.35); else g.quadraticCurveTo(x + s * .8, y - s * 1.2, x + s * .82, y - s * .7); g.stroke(); };
const pawAt = (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + s * .28, s * .5, s * .4, 0, 0, 7); g.fill(); for (const [u, v] of [[-.6, -.2], [-.22, -.56], [.22, -.56], [.6, -.2]]) { g.beginPath(); g.ellipse(x + u * s, y + v * s, s * .18, s * .23, 0, 0, 7); g.fill(); } };
const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.25, x, y - s * .4); g.bezierCurveTo(x + s * .8, y - s * 1.25, x + s * 1.7, y - s * .2, x, y + s * .9); };
const die = (g, x, y, s, r, n) => { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#fffaf2'; g.strokeStyle = INK; g.lineWidth = s * .11; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s * .22); g.fill(); g.stroke(); g.fillStyle = '#ff5c96'; for (const [a, b] of ({ 1: [[0, 0]], 3: [[-1, -1], [0, 0], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] })[n]) { g.beginPath(); g.arc(a * s * .25, b * s * .25, s * .1, 0, 7); g.fill(); } g.restore(); };
function cog(g, x, y, r, n, c, rot = 0) { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < n; i++) for (const [a, q] of [[-.3, .8], [-.17, 1], [.17, 1], [.3, .8]]) { const t = rot + (i + a) / n * PI * 2; g.lineTo(x + Math.cos(t) * r * q, y + Math.sin(t) * r * q); } g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff6ec'; g.beginPath(); g.arc(x, y, r * .36, 0, 7); g.fill(); g.stroke(); }
export function lockCv(kind, mod, n) {
  const [c, g] = cv(320, 320), bg = g.createLinearGradient(0, 0, 0, 320); bg.addColorStop(0, '#fff8f0'); bg.addColorStop(1, '#ffeaf1'); g.fillStyle = bg; g.fillRect(0, 0, 320, 320); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = g.lineCap = 'round';
  if (kind === 'd') {
    g.fillStyle = '#4a3a6a'; g.beginPath(); g.roundRect(22, 20, 276, 72, 22); g.fill(); const w = mod === 'roll' || mod === 'radio' ? 70 : 0; if (mod === 'roll') { die(g, 58, 56, 34, -.2, 5); die(g, 92, 58, 28, .25, 3); } if (mod === 'radio') note(g, 50, 72, 26, '#ffe58a', true);
    for (let i = 0; i < n; i++) { g.fillStyle = '#8ff5c0'; g.beginPath(); g.arc(160 + w / 2 + (i - (n - 1) / 2) * (w ? 36 : 44), 56, 10, 0, 7); g.fill(); }
    for (let i = 0; i < 9; i++) { const x = 66 + i % 3 * 94, y = 134 + (i / 3 | 0) * 66; g.fillStyle = '#e0628f'; g.beginPath(); g.roundRect(x - 40, y - 24, 80, 56, 20); g.fill(); g.fillStyle = ['#ff9cc4', '#ffc48f', '#a5dccf'][i / 3 | 0]; g.beginPath(); g.roundRect(x - 40, y - 28, 80, 52, 20); g.fill(); g.fillStyle = INK; g.font = '700 40px Fredoka, Nunito, sans-serif'; g.fillText(i + 1, x, y); }
  } else if (kind === 'a') {
    const w = Math.min(64, 276 / n), L = 'CATPURRMEOW'; g.fillStyle = '#e0628f'; g.beginPath(); g.roundRect(14, 66, 292, 188, 34); g.fill(); for (let i = 0; i < n; i++) { const x = 160 + (i - (n - 1) / 2) * w; g.save(); g.beginPath(); g.roundRect(x - w / 2 + 3, 82, w - 6, 156, 16); g.clip(); const q = g.createLinearGradient(0, 82, 0, 238); q.addColorStop(0, '#e9c9a4'); q.addColorStop(.3, '#fffaf0'); q.addColorStop(.7, '#fffaf0'); q.addColorStop(1, '#e9c9a4'); g.fillStyle = q; g.fillRect(x - w / 2, 82, w, 156); g.fillStyle = INK; g.font = `700 ${Math.min(58, w)}px Fredoka, Nunito, sans-serif`; g.fillText(L[(i * 3 + 1) % 11], x, 162); g.globalAlpha = .35; g.fillText(L[(i * 3 + 2) % 11], x, 100); g.fillText(L[i * 3 % 11], x, 224); g.restore(); }
    pawAt(g, 160, 32, 24, '#ff9cc4'); pawAt(g, 160, 286, 24, '#ff9cc4');
  } else if (kind === 'c') {
    [['#ff5d5d', 84, 84], ['#4d9dff', 236, 84], ['#45c37a', 84, 236], ['#ffd23f', 236, 236]].slice(0, 4).forEach(([q, x, y]) => { g.fillStyle = '#e0628f'; g.beginPath(); g.arc(x, y + 5, 62, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 62, 0, 7); g.fill(); g.fillStyle = q; g.beginPath(); g.arc(x, y, 47, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x - 16, y - 20, 14, 9, -.6, 0, 7); g.fill(); }); pawAt(g, 160, 160, 22, '#ff5c96');
  } else if (kind === 'k') {
    g.fillStyle = '#e8a53a'; heart(g, 160, 176, 128); g.fill(); g.fillStyle = '#ffd36e'; heart(g, 160, 168, 122); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(88, 110, 26, 15, -.7, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(160, 144, 29, 0, 7); g.fill(); g.beginPath(); g.moveTo(148, 152); g.lineTo(136, 222); g.quadraticCurveTo(160, 232, 184, 222); g.lineTo(172, 152); g.fill();
  } else if (mod === 'gears') { cog(g, 122, 132, 92, 12, '#ff9cc4', .1); cog(g, 230, 226, 66, 9, '#a5dccf', .32); for (const [x, y] of [[250, 66], [58, 266]]) { g.fillStyle = '#ffd36e'; g.beginPath(); g.arc(x, y, 17, 0, 7); g.fill(); } }
  else if (mod === 'xylo') { ['#ff8f8f', '#ffc48f', '#ffe58a', '#a5dccf', '#a9c6ff'].forEach((q, i) => { const h = 210 - i * 26; g.fillStyle = q; g.beginPath(); g.roundRect(30 + i * 54, 160 - h / 2 + 34, 44, h, 18); g.fill(); g.fillStyle = 'rgba(110,59,85,.35)'; for (const y of [194 - h / 2 + 20, 194 + h / 2 - 20]) { g.beginPath(); g.arc(52 + i * 54, y, 5, 0, 7); g.fill(); } }); note(g, 226, 78, 34, INK, true); }
  else if (mod === 'tiles') { for (let i = 0; i < 9; i++) { const x = 62 + i % 3 * 98, y = 62 + (i / 3 | 0) * 98, on = [0, 4, 5, 7].includes(i); g.fillStyle = on ? '#ff9cc4' : '#ffdce8'; g.beginPath(); g.roundRect(x - 43, y - 43, 86, 86, 20); g.fill(); pawAt(g, x, y, 29, on ? '#fff' : '#ffc3d8'); } }
  else if (mod === 'lamps') { for (let i = 0; i < 3; i++) { const x = 64 + i * 96, on = i !== 1; if (on) { const q = g.createRadialGradient(x, 128, 10, x, 128, 60); q.addColorStop(0, 'rgba(255,214,90,.9)'); q.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = q; g.fillRect(x - 60, 68, 120, 120); } g.strokeStyle = INK; g.lineWidth = 7; g.fillStyle = on ? '#ffe27a' : '#e9dff0'; g.beginPath(); g.arc(x, 128, 34, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#e0628f'; g.beginPath(); g.roundRect(x - 18, 160, 36, 30, 8); g.fill(); g.stroke(); } g.fillStyle = '#ff9cc4'; for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(32 + i * 96, 224, 64, 42, 16); g.fill(); } }
  else if (mod === 'pairs') { for (const [x, r, on] of [[112, -.16, 1], [208, .16, 0]]) { g.save(); g.translate(x, 164); g.rotate(r); g.fillStyle = on ? '#fffaf2' : '#ff9cc4'; g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.roundRect(-56, -86, 112, 172, 20); g.fill(); g.stroke(); if (on) { g.fillStyle = '#ff5c96'; heart(g, 0, 0, 34); g.fill(); } else pawAt(g, 0, 0, 36, '#fff'); g.restore(); } }
  else pawAt(g, 160, 160, 100, '#ff9cc4');
  return c;
}
function rounded(w, r) { const s = new THREE.Shape(), a = w / 2; s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a); s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a); return s; }
// w = the whole width, standing out from z; its picture is on +z
export function lockPlate(p, x, y, z, w, kind, mod, n, earsOn = true) {
  const g = grp(x, y, z, 0, p), K = kit(g), pk = paint('#ff8fbc', .4), dp = paint('#e0628f', .5), a = w * .86; K.shape(dp, rounded(w * .97, w * .2), w * .03, 0, 0, 0, 1, w * .012); K.shape(pk, rounded(w * .93, w * .18), w * .05, 0, 0, 0, 1, w * .014); if (earsOn) for (const s of [-1, 1]) K.shape(pk, scale(EAR, w * .13), w * .04, s * w * .31, w * .44, 0, 1, w * .012, s); K.done();
  const t = TX(lockCv(kind, mod, n)); t.anisotropy = 4; const sh = new THREE.ShapeGeometry(rounded(a, w * .13), 8), uv = sh.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / a + .5, uv.getY(i) / a + .5); const m = new THREE.Mesh(sh, M('#ffffff', { map: t, roughness: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .28 })); m.position.z = w * .068; m.receiveShadow = true; m.userData.noHL = true; g.add(m); return g;
}
