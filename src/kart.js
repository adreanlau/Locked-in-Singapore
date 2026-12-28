// The things kitties race on: a little kart with a cat's face, and a pair of skis with poles.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { THREE, PI, M, mesh, TX } from './core.js';
import { batchStatic } from './town.js';
import { rbox } from './props.js';

export const KCOL = [['#ff7fb0', '#ffe0ec'], ['#5cb8f5', '#dcf2ff'], ['#ffb83d', '#fff0c8'], ['#6fcf8f', '#ddf7e4'], ['#a78bfa', '#ebe4ff'], ['#ff8a5c', '#ffe4d6']];
let hubT = null, blobT = null;
const hub = () => { if (hubT) return hubT; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff8fb'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ff8fbc'; g.beginPath(); g.ellipse(64, 78, 26, 21, 0, 0, 7); g.fill(); for (const [x, y] of [[32, 50], [52, 32], [76, 32], [96, 50]]) { g.beginPath(); g.ellipse(x, y, 10, 13, 0, 0, 7); g.fill(); } hubT = TX(c); return hubT; };
// a soft round shadow, for the lighter graphics settings
export function blob(r = 1.2, k = .34) {
  if (!blobT) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(70,30,80,1)'); gr.addColorStop(.55, 'rgba(70,30,80,.6)'); gr.addColorStop(1, 'rgba(70,30,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); blobT = TX(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -10 })); m.rotation.x = -PI / 2; m.rotation.order = 'YXZ'; m.renderOrder = 1; return m;
}
const S = (r, m, x, y, z, p, s = 14) => mesh(new THREE.SphereGeometry(r, s, Math.round(s * .7)), m, x, y, z, p);
const C = (a, b, h, m, x, y, z, p, s = 14) => mesh(new THREE.CylinderGeometry(a, b, h, s), m, x, y, z, p);

// headlights for driving after dark: two lamps on the nose and their light on the road (one material for all karts, so one call dims them all)
let beamG = null, lampG = null; const beamM = new THREE.MeshBasicMaterial({ color: '#ffe2a6', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -40 }), lampM = new THREE.MeshBasicMaterial({ color: '#fff6d8' }); let beamK = 0;
export function headlights(k) { beamK = k; beamM.opacity = .5 * k; }
function beams() {
  if (!beamG) { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const q = c.getContext('2d'), im = q.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const f = 1 - y / 127, w = .3 + f * .7, u = Math.abs(x / 31.5 - 1) / w, a = u < 1 ? (1 - u * u) ** 1.5 * Math.min(1, f * 9) * (1 - f) ** 1.25 : 0, i = (y * 64 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } q.putImageData(im, 0, 0); beamM.map = new THREE.CanvasTexture(c); beamM.map.userData = { keep: true };
    beamG = new THREE.PlaneGeometry(6.4, 12).rotateX(-PI / 2).rotateY(PI).translate(0, .1, 7.3); lampG = mergeGeometries([-1, 1].map(e => new THREE.SphereGeometry(.1, 10, 8).scale(1, 1, .6).translate(e * .5, .4, 1.5))); }
  const g = new THREE.Group(), b = new THREE.Mesh(beamG, beamM), l = new THREE.Mesh(lampG, lampM); b.renderOrder = 3; g.add(b, l); g.visible = false; g.userData.noSnow = true; for (const m of [beamM, lampM]) m.userData.keep = true; return g;
}

// faces +z; the seat is at the origin; about 2.7 m long
export function makeKart(i = 0) {
  const [a, b] = KCOL[i % KCOL.length], g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const A = M(a, { roughness: .32 }), B = M(b, { roughness: .4 }), W = M('#ffffff', { roughness: .35 }), D = M('#5b4460', { roughness: .7 }), P = M('#ffb0c8', { roughness: .5 }), G = M('#ffd35a', { roughness: .3, metalness: .15 });
  const st = new THREE.Group(); body.add(st);
  rbox(1.25, .24, 2.35, .11, B, 0, .2, .02, st);                                       // floor
  { const n = S(.62, A, 0, .52, 1.02, st, 24); n.scale.set(1.12, .68, .95); }          // round nose: the cat's face
  for (const e of [-1, 1]) {
    { const s = S(.36, A, e * .74, .42, -.05, st, 18); s.scale.set(.66, .72, 1.75); }  // cheeks along the sides
    { const s = S(.2, W, e * .8, .48, .3, st, 12); s.scale.set(.5, .6, 1.1); }
    { const er = mesh(new THREE.ConeGeometry(.2, .36, 14), A, e * .4, .98, .86, st); er.rotation.z = -e * .28; er.scale.z = .6; const i2 = mesh(new THREE.ConeGeometry(.11, .22, 12), P, e * .405, .97, .935, st); i2.rotation.z = -e * .28; i2.scale.z = .5; }
    { const ey = S(.088, D, e * .27, .62, 1.52, st, 12); ey.scale.z = .5; S(.032, W, e * .27 + .025, .655, 1.57, st, 8); }
    { const ck = S(.085, P, e * .43, .5, 1.46, st, 10); ck.scale.set(1, .6, .5); }
    for (const q of [-1, 1]) { const w = C(.012, .012, .42, W, e * .56, .49 + q * .045, 1.44, st, 6); w.rotation.z = PI / 2 + e * q * .16; w.rotation.y = e * .5; }
    { const ex = C(.085, .105, .34, G, e * .3, .42, -1.24, st, 14); ex.rotation.x = PI / 2; const ho = C(.062, .062, .02, D, e * .3, .42, -1.415, st, 12); ho.rotation.x = PI / 2; } // exhaust
    C(.03, .03, .42, W, e * .36, .78, -1.02, st, 8);
  }
  { const n = S(.055, P, 0, .55, 1.6, st, 10); n.scale.set(1.3, .8, .7); }
  { const bk = rbox(.95, .78, .22, .11, A, 0, .34, -.72, st); bk.rotation.x = -.14; const pd = rbox(.72, .56, .08, .04, W, 0, .44, -.6, st); pd.rotation.x = -.14; } // seat back
  { const sp = rbox(1.42, .1, .36, .05, W, 0, .96, -1.06, st); for (const e of [-1, 1]) S(.13, A, e * .7, 1.01, -1.06, st, 12); }                                // tail wing
  { const sh = C(.028, .028, .5, D, 0, .72, .5, st, 8); sh.rotation.x = -.85; }
  C(.012, .012, .7, W, .5, 1.3, -1.06, st, 6); const star = S(.07, G, .5, 1.67, -1.06, st, 10);
  batchStatic(st);
  const wheel = new THREE.Group(); wheel.position.set(0, .86, .34); wheel.rotation.x = -.75; body.add(wheel); { const t = new THREE.Group(); wheel.add(t); mesh(new THREE.TorusGeometry(.17, .035, 8, 22), D, 0, 0, 0, t); const h = C(.055, .055, .04, P, 0, 0, 0, t, 12); h.rotation.x = PI / 2; batchStatic(t); }
  // four chunky wheels with paw-print caps
  const hm = M('#ffffff', { map: hub(), roughness: .5 }), wh = [];
  for (const [x, z, r] of [[-.76, .82, .33], [.76, .82, .33], [-.8, -.82, .39], [.8, -.82, .39]]) {
    const st2 = new THREE.Group(), sp = new THREE.Group(); st2.position.set(x, r, z); st2.add(sp); g.add(st2);
    const ty = mesh(new THREE.TorusGeometry(r * .68, r * .33, 10, 22), D, 0, 0, 0, sp); ty.rotation.y = PI / 2; ty.scale.z = 1.15;
    for (const e of [-1, 1]) { const c = mesh(new THREE.CircleGeometry(r * .6, 20), hm, e * r * .27, 0, 0, sp); c.rotation.y = e * PI / 2; } { const c = C(r * .62, r * .62, r * .5, W, 0, 0, 0, sp, 18); c.rotation.z = PI / 2; }
    batchStatic(sp); wh.push({ st: st2, sp, front: z > 0, r });
  }
  // boost flames: little hearts of fire behind the exhausts
  const fm = new THREE.MeshBasicMaterial({ color: '#ffb03a', transparent: true, opacity: .92, depthWrite: false }), f2 = new THREE.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: .95, depthWrite: false }), fl = [];
  for (const e of [-1, 1]) for (const [m, r, l] of [[fm, .13, .8], [f2, .07, .5]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(r, l, 12), m); c.geometry.translate(0, l / 2, 0); c.rotation.x = -PI / 2; c.position.set(e * .3, .42, -1.4); c.visible = false; body.add(c); fl.push(c); }
  const beam = beams(); g.add(beam);
  return { g, body, wheel, wh, fl, star, beam, seat: new THREE.Vector3(0, .3, -.28),
    anim(dt, v, steer, boost, slip, t) {
      beam.visible = beamK > .05;
      for (const w of wh) { w.sp.rotation.x += v * dt / w.r; if (w.front) w.st.rotation.y = -steer * .42; }
      wheel.rotation.z = steer * .9; body.rotation.z = steer * .05 + slip * .07; body.rotation.x = 0; body.position.y = Math.sin(t * 31 + i) * .006 * Math.min(1, v / 8);
      for (const c of fl) { c.visible = boost > 0; if (boost) { const b = v > 33 ? 1.5 : 1; c.scale.set(b, (.75 + Math.random() * .6) * b, b); } } }
  };
}

export const POLE = .92;
// skis sit under the paws; poles go in the paws (added to the arms by the pose, see race.js)
export function makeSkis(i = 0) {
  const [a, b] = KCOL[i % KCOL.length], g = new THREE.Group(), A = M(a, { roughness: .3 }), W = M('#ffffff', { roughness: .35 }), D = M('#5b4460', { roughness: .6 }), out = [];
  for (const e of [-1, 1]) { const k = new THREE.Group(); k.position.set(e * .22, 0, 0); g.add(k); rbox(.2, .05, 2.1, .025, A, 0, .02, .1, k); { const v = new THREE.CatmullRomCurve3([[.03, 1.1], [.045, 1.2], [.1, 1.32], [.2, 1.42], [.27, 1.45]].map(q => new THREE.Vector3(0, q[0] + .015, q[1]))), t = mesh(new THREE.TubeGeometry(v, 14, .1, 10), A, 0, 0, 0, k); t.geometry.scale(1, 1, 1); const q = t.geometry.attributes.position, nrm = v; for (let i = 0; i < q.count; i++) { const ring = Math.floor(i / 11), c = v.getPointAt(Math.min(1, ring / 14)), tn = v.getTangentAt(Math.min(1, ring / 14)), y = q.getY(i) - c.y, z = q.getZ(i) - c.z, up = y * tn.z - z * tn.y; q.setXYZ(i, q.getX(i), c.y + up * .28 * tn.z, c.z - up * .28 * tn.y); } t.geometry.computeVertexNormals(); } rbox(.1, .012, 1.7, .006, W, 0, .068, .05, k); rbox(.21, .1, .34, .04, D, 0, .06, -.02, k); batchStatic(k); out.push(k); }
  // a chunky candy-cane pole: a paw grip with a pompom and a strap, a twisted stripe, and a flower basket above the tip
  const Yl = M('#ffd76a', { roughness: .4 }), Pk = M('#ffb3cf', { roughness: .45 }), Bs = M(b, { roughness: .45 });
  const pole = e => { const p = new THREE.Group(), L = POLE, S = (r, m, x, y, z, k) => { const q = mesh(new THREE.SphereGeometry(r, 14, 10), m, x, y, z, p); if (k) q.scale.set(...k); return q; };
    C(.036, .03, L - .06, W, 0, -L / 2 + .03, 0, p, 12);
    { const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60, t = u * PI * 2 * 4.5, r = .034 - u * .004; pts.push(new THREE.Vector3(Math.cos(t) * r, -.13 - u * (L - .3), Math.sin(t) * r)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .0135, 6), A, 0, 0, 0, p); }
    C(.052, .046, .2, A, 0, .0, 0, p, 14); for (const y of [-.06, 0, .06]) { const r = mesh(new THREE.TorusGeometry(.05, .01, 6, 16), Bs, 0, y, 0, p); r.rotation.x = PI / 2; } S(.075, W, 0, .14, 0); for (const f of [-1, 1]) { S(.026, Pk, 0, .128, f * .066, [1.15, .9, .5]); for (const x of [-.03, 0, .03]) S(.0115, Pk, x, .162 - Math.abs(x) * .3, f * .062, [1, 1, .6]); }
    { const c = new THREE.CatmullRomCurve3([[0, .09, .03], [e * .07, .06, .07], [e * .1, -.03, .07], [e * .05, -.1, .05], [0, -.07, .03]].map(q => new THREE.Vector3(...q))); mesh(new THREE.TubeGeometry(c, 18, .011, 6), Pk, 0, 0, 0, p); }
    const y = -L + .13; for (let i = 0; i < 6; i++) { const t = i / 6 * PI * 2; S(.052, i % 2 ? W : A, Math.cos(t) * .078, y, Math.sin(t) * .078, [1, .38, 1]); } S(.05, Yl, 0, y, 0, [1, .55, 1]); const tip = mesh(new THREE.ConeGeometry(.03, .13, 12), M('#c9d2e6', { metalness: .6, roughness: .3 }), 0, -L - .004, 0, p); tip.rotation.x = PI; batchStatic(p); return p; };
  return { g, skis: out, poles: [pole(-1), pole(1)] };
}
