// The Kitty Wheel of Poppiloo: 60 metres tall, sixteen round kitty cabins with four seats each. It turns by the same clock
// for everybody, so friends sit in the same cabin at the same place in the sky, and from the top you see the other islands.
import { THREE, CTX, PI, V3, mesh, clamp, glowSprite } from './core.js';
import { kit, paint, kittyHead, RAINBOW } from './poppiloo.js';
import { rideNow } from './coastpath.js';

export const WHEEL = 'Kitty Wheel', TURN = 110, CABINS = 16, PER = 4;
const R = 28, HY = 32.2, HANG = 3.42, FLOOR = -3.2, K = m => { m.userData.keep = true; return m; };

export function buildWheel(H, cx, cz) {
  const { Z, addBox, addCirc, camBox, signBoard, lamp } = H, HI = CTX.q === 'high', LO = CTX.q !== 'high' && CTX.q !== 'mid', lit = Z.venLit = Z.venLit || [];
  const G = new THREE.Group(); G.position.set(cx, 0, cz); G.userData.noCull = true; G.userData.noSnow = true; Z.group.add(G);
  const PM = paint(.45), GL = paint(.35), CM = paint(.45); lit.push([PM, 0, .22], [GL, .05, .75], [CM, .3, .42]);
  const X = PI / 2; // turned so that a cylinder lies along x

  /* ---------- what stands still: legs, kitty faces, platform ---------- */
  { const b = kit();
    for (const e of [-1, 1]) { const top = [e * 3.7, HY, 0];
      for (const f of [-1, 1]) { const foot = [e * 7.2, .3, f * 11.5]; b.tube([foot, [e * 5.45, HY / 2, f * 5.75], top], .52, '#ffffff', 12, false, 10); for (let i = 1; i < 12; i++) { const u = i / 12, r = .56; b.torus(r, .1, RAINBOW[i % 6], foot[0] + (top[0] - foot[0]) * u, foot[1] + (top[1] - foot[1]) * u, foot[2] + (top[2] - foot[2]) * u, [X - f * Math.atan2(11.5, HY), 0, 0], PI * 2, undefined, 6, 18); }
        for (const [q, w, r] of [[0, 0, 1.5], [1.1, .7, .95], [-1.1, .5, 1], [.2, -1.1, .9], [-.2, 1.2, .85]]) b.ball(r, '#ffffff', foot[0] + q, .25, foot[2] + w, [1, .8, 1], undefined, 14);
        addCirc(cx + foot[0], cz + foot[2], 2); }
      for (const u of [.3, .56]) { const z = 11.5 * (1 - u), x = e * (7.2 - 3.5 * u), y = HY * u; b.cyl(.26, z * 2, '#ffd0e2', x, y, 0, [X, 0, 0], 10); }
    }
    b.cyl(1.15, 8.2, '#ffc4dc', 0, HY, 0, [0, 0, X], 24);
    // the platform and a low fence with paw posts all round
    b.box(6.4, .24, 9.4, '#ffd9e8', 0, .12, 0); b.box(5.7, .06, 8.7, '#fff6fb', 0, .26, 0); for (let i = -4; i <= 4; i++) b.box(5.7, .02, .34, RAINBOW[(i + 6) % 6], 0, .295, i);
    const W = 3.9, D = 13.2, post = (x, z) => { b.cyl(.09, .95, '#ffffff', x, .48, z, undefined, 8); b.ball(.17, RAINBOW[Math.abs(Math.round(x + z)) % 6], x, 1, z, undefined, undefined, 10); };
    const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i <= n; i++) post(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); for (const y of [.36, .78]) b.box(x0 === x1 ? .09 : l, .11, x0 === x1 ? l : .09, y > .5 ? '#ff9fc4' : '#ffffff', (x0 + x1) / 2, y, (z0 + z1) / 2); addBox(cx + (x0 + x1) / 2, cz + (z0 + z1) / 2, Math.max(.3, x1 - x0), Math.max(.3, z1 - z0)); };
    rail(-W, -D, -W, -1.5); rail(-W, 1.5, -W, D); rail(W, -D, W, D); rail(-W, -D, W, -D); rail(-W, D, W, D); addBox(cx - W + .2, cz, .5, 3.2);
    // the gate: a heart-topped arch
    for (const e of [-1, 1]) { b.cyl(.22, 3.5, '#ffffff', -W, 1.75, e * 1.75, undefined, 12); for (let i = 0; i < 4; i++) b.torus(.23, .07, RAINBOW[i], -W, .5 + i * .85, e * 1.75, [X, 0, 0], PI * 2, undefined, 6, 16); b.ball(.34, '#ffd76a', -W, 3.62, e * 1.75, undefined, undefined, 14); }
    b.box(.1, .12, 3.2, '#ff9fc4', -W, .82, 0); b.box(.1, .12, 3.2, '#ffffff', -W, .42, 0);
    const base = b.mesh(PM, G); base.castShadow = true; base.receiveShadow = true;
    for (const e of [-1, 1]) { const f = kit(); f.cyl(4.3, .5, '#ff9fc4', 0, 0, -1.1, [X, 0, 0], 40); f.torus(4.3, .34, '#fff0a8', 0, 0, -1, undefined, PI * 2, undefined, 8, 48); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; f.ball(.52, i % 2 ? '#ffffff' : '#ffd0e2', Math.cos(a) * 4.3, Math.sin(a) * 4.3, -.9, undefined, undefined, 12); } kittyHead(f, 0, -.35, .5, 2.75, '#ffffff', { bow: e < 0 ? '#ff6f9f' : '#8f9cf5' }); const o = f.mesh(GL, G, e * 4.7, HY, 0, e * X); o.castShadow = false; } }
  signBoard(WHEEL, cx - 3.95, 3.95, cz, -X, 4.4, 1, '#ff8fc4', '#fff', .7);
  for (const e of [-1, 1]) camBox(cx, cz + e * 9, 7.6, 2.4, 8);

  /* ---------- the big ring ---------- */
  const rim = new THREE.Group(); rim.position.y = HY; G.add(rim); const RX = 2.05;
  { const b = kit(), P = (a, r, x) => [x, -Math.cos(a) * r, Math.sin(a) * r], bar = (p, q, r, c, n = 6) => { const d = new V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n, 1); const o = new THREE.Object3D(); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); g.applyQuaternion(o.quaternion); b.add(g, c, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); };
    for (const e of [-1, 1]) { b.torus(R - .55, .27, '#ff9fc4', e * RX, 0, 0, [0, X, 0], PI * 2, undefined, 8, LO ? 72 : 112); b.torus(R - 5.4, .17, '#ffffff', e * RX, 0, 0, [0, X, 0], PI * 2, undefined, 6, LO ? 56 : 88); b.torus(9, .15, '#fff0a8', e * RX * 1.2, 0, 0, [0, X, 0], PI * 2, undefined, 6, 48);
      for (let i = 0; i < CABINS; i++) { const a = i / CABINS * PI * 2, h = PI / CABINS; bar(P(a, 1, e * 2.9), P(a, R - .4, e * RX), .15, RAINBOW[i % 6]); bar(P(a, R - 5.4, e * RX), P(a + h, R - .55, e * RX), .085, '#ffffff', 5); bar(P(a + 2 * h, R - 5.4, e * RX), P(a + h, R - .55, e * RX), .085, '#ffffff', 5);
        // a flower where the braces meet (it looks right whichever way up it is)
        const [hx, hy, hz] = P(a + h, R - .55, e * (RX + .25)), T = new THREE.Matrix4().makeTranslation(hx, hy, hz).multiply(new THREE.Matrix4().makeRotationX(-(a + h) + PI)); b.at(T); for (let q = 0; q < 5; q++) { const w = q * PI * .4; b.ball(.4, i % 2 ? '#ff8fbc' : '#ffffff', 0, Math.cos(w) * .5, Math.sin(w) * .5, [.4, 1, 1], undefined, 10); } b.ball(.32, '#ffd76a', e * .1, 0, 0, [.7, 1, 1], undefined, 10); b.at(null); } }
    for (let i = 0; i < CABINS; i++) { const a = i / CABINS * PI * 2; bar(P(a, R, -RX - .1), P(a, R, RX + .1), .16, '#ffffff', 8); for (const e of [-1, 1]) { bar(P(a, R - .7, e * RX), P(a, R + .1, e * RX), .2, '#ffffff'); b.ball(.42, '#ffd76a', ...P(a, R, e * (RX + .15)), undefined, undefined, 12); } bar(P(a, R - 5.4, -RX), P(a, R - 5.4, RX), .1, '#ffffff', 5); }
    const o = b.mesh(PM, rim); o.castShadow = false; }

  /* ---------- RGB light strips: neon tubes on both big rings, the hub ring, all sixteen spokes and the legs. The graphics chip works out
     the colours, so the shows are smooth and cost nothing: a rainbow running round, rings of colour bursting outwards, comets chasing, ... ---------- */
  const LU = { uT: { value: 0 }, uM: { value: 0 }, uN: { value: 0 }, uX: { value: 0 }, uK: { value: 0 } };
  const show = `uniform float uT, uM, uN, uX, uK; varying vec3 vL; varying float vS;
vec3 hue(float h) { return clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.); }
vec3 one(float m) { float a = vL.x, r = vL.y, s = vL.z; // a: how far round (0..1), r: how far out (0..1), s: which strip
  if (m < .5) return hue(a - uT * .12 + r * .15);
  if (m < 1.5) return hue(r * .9 - uT * .35) * (.55 + .45 * smoothstep(.2, .8, .5 + .5 * sin(r * 14. - uT * 5.)));
  if (m < 2.5) { float c = pow(fract(a * 3. - uT * .45 + r * .35), 3.); return mix(hue(uT * .07 + .62) * .45, hue(uT * .07 + floor(mod(a * 3. - uT * .45 + r * .35, 3.)) / 3.) + .25, c); }
  if (m < 3.5) { float q = mod(floor(a * 16. + .5) + floor(uT * 1.6), 3.); vec3 k = q < .5 ? vec3(1., .12, .3) : q < 1.5 ? vec3(.1, 1., .45) : vec3(.2, .4, 1.); return k * (.6 + .4 * smoothstep(-.3, .5, sin(uT * 10.05 + r * 6.))); } // red, green, blue in turn
  float w = .5 + .5 * sin(a * 25.13 + r * 9. - uT * 3.); return mix(vec3(1., .25, .62), vec3(.35, .55, 1.), w) * (.7 + .3 * sin(uT * 2. + r * 5.)); }
vec3 colour() { return mix(one(uM), one(uN), uX); }`;
  const vsh = (extra = '') => `attribute vec3 aL; attribute float aS; varying vec3 vL; varying float vS; void main() { vL = aL; vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); ${extra} }`;
  const neon = K(new THREE.ShaderMaterial({ uniforms: LU, toneMapped: false, fog: false, vertexShader: vsh(), fragmentShader: show + `
void main() { vec3 c = colour(); float l = max(c.r, max(c.g, c.b)); c = mix(c, vec3(1.), .16 + .2 * uK * l); gl_FragColor = vec4(c * (.86 + .3 * uK), 1.);\n#include <colorspace_fragment>\n }` }));
  const aura = K(new THREE.ShaderMaterial({ uniforms: LU, toneMapped: false, fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: vsh(), fragmentShader: show + `
void main() { float f = 1. - abs(vS); gl_FragColor = vec4(colour() * f * f * (.1 + .62 * uK), 1.); }` }));
  // parts: [geometry, (x, y, z) => [round, out, strip], (vertex number) => side of a glow ribbon]
  const strips = (parts, m, p) => { const P = [], L = [], S = [], I = []; let n = 0; for (const [g, f, side] of parts) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); P.push(x, y, z); L.push(...f(x, y, z, i)); S.push(side ? side(i) : 0); } for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + n); n += q.count; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = false; o.frustumCulled = false; o.userData.noSnow = true; o.userData.noCull = true; p.add(o); return o; };
  { const round = (x, y, z) => { const a = Math.atan2(z, -y) / (PI * 2); return a < 0 ? a + 1 : a; }, tube = [], glow = [], seg = LO ? 96 : 160;
    // (a ring needs its first and last point twice, or the colours would run backwards through the seam)
    const ringAt = (r, t, x) => { const g = new THREE.TorusGeometry(r, t, LO ? 5 : 7, seg); g.rotateY(X); g.translate(x, 0, 0); const k = seg + 1; return [g, (px, py, pz, i) => [(i % k) / seg, r / R, 0]]; };
    const ribbon = (r, w, x) => { const p = [], ix = []; for (let i = 0; i <= seg; i++) { const a = i / seg * PI * 2; for (const e of [-1, 0, 1]) p.push(x, Math.sin(a) * (r + e * w), -Math.cos(a) * (r + e * w)); if (i < seg) { const q = i * 3; ix.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return [g, (px, py, pz, i) => [Math.floor(i / 3) / seg, r / R, 0], i => i % 3 - 1]; };
    for (const e of [-1, 1]) { for (const [r, t, w] of [[R - .55, .2, 1.7], [R - 5.4, .13, 1.1], [9, .14, 1]]) { const x = e * (r === 9 ? RX * 1.2 + .16 : RX + (r > 25 ? .24 : .13)); tube.push(ringAt(r, t, x)); glow.push(ribbon(r, w, x + e * .06)); }
      for (let i = 0; i < CABINS; i++) { const a = i / CABINS * PI * 2, r0 = 4.7, r1 = R - 1, x0 = e * (2.9 - .85 * r0 / R + .24), x1 = e * (RX + .2), n = 12, c = -Math.cos(a), s = Math.sin(a), g = new THREE.TubeGeometry(new THREE.LineCurve3(new V3(x0, c * r0, s * r0), new V3(x1, c * r1, s * r1)), n, .11, 5); tube.push([g, (x, y, z) => [i / CABINS, Math.hypot(y, z) / R, 1]]);
        const p = [], ix = []; for (let j = 0; j <= n; j++) { const u = j / n, r = r0 + (r1 - r0) * u, xx = x0 + (x1 - x0) * u + e * .05; for (const q of [-1, 0, 1]) p.push(xx, c * r - s * q * .8, s * r + c * q * .8); if (j < n) { const q = j * 3; ix.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5); } } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setIndex(ix); glow.push([gg, (x, y, z) => [i / CABINS, Math.hypot(y, z) / R, 1], k => k % 3 - 1]); } }
    strips(tube, neon, rim); const o = strips(glow, aura, rim); o.renderOrder = 5;
    // the legs, and a ring round each kitty face
    const still = []; for (const e of [-1, 1]) { for (const f of [-1, 1]) { const g = new THREE.TubeGeometry(new THREE.LineCurve3(new V3(e * 7.82, 1.6, f * 11), new V3(e * 4.33, HY - 2.3, f * .85)), 24, .12, 6); still.push([g, (x, y) => [.25 + f * .25, y / HY, 2]]); }
      const g = new THREE.TorusGeometry(4.78, .13, 7, 72); g.rotateY(X); g.translate(e * 5.75, HY, 0); still.push([g, (x, y, z, i) => [(i % 73) / 72, .2, 3]]); }
    strips(still, neon, G); }
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffff'); q.addColorStop(.22, '#ffffff'); q.addColorStop(.36, 'rgb(120,120,120)'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const halo = glowSprite('#ff9fd0', 46, .5); halo.position.set(0, HY, 0); halo.renderOrder = 4; G.add(halo);

  /* ---------- a round kitty cabin, hanging from its own axle ---------- */
  const tint = kit(), fine = kit();
  { const pr = [[.01, FLOOR - .22], [.9, FLOOR - .2], [1.38, FLOOR], [1.6, FLOOR + .36], [1.63, FLOOR + .72], [1.55, FLOOR + .74], [1.5, FLOOR + .36], [1.34, FLOOR + .06], [.01, FLOOR + .05]].map(p => new THREE.Vector2(...p)); tint.add(new THREE.LatheGeometry(pr, HI ? 40 : 28), '#ffffff');
    tint.add(new THREE.SphereGeometry(1, HI ? 32 : 22, 9, 0, PI * 2, 0, PI / 2), '#ffffff', 0, -.72, 0, [0, 0, 0], [1.74, .74, 1.74]);
    for (const f of [-1, 1]) for (const e of [-1, 1]) { tint.cone(.52, 1.05, '#ffffff', f * .5, .12, e * .92, [e * .34, 0, 0], [.55, 1, 1], 16); fine.cone(.33, .72, '#ffb0cc', f * .6, .08, e * .92, [e * .34, 0, 0], [.55, 1, 1], 14); }
    const W = '#ffffff', D = '#5b4460'; fine.cyl(1.73, .07, '#fff6fb', 0, -.74, 0, undefined, 28); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; fine.ball(.2, i % 2 ? W : '#ffe9f3', Math.cos(a) * 1.7, -.76, Math.sin(a) * 1.7, [1, .8, 1], undefined, 8); }
    for (const e of [-1, 1]) for (const f of [-1, 1]) fine.cyl(.06, 1.78, W, e * 1.12, FLOOR + 1.6, f * 1.12, undefined, 8);
    fine.torus(1.6, .075, W, 0, FLOOR + .76, 0, [X, 0, 0], PI * 2, undefined, 8, 36); fine.cyl(1.36, .06, '#fff0dc', 0, FLOOR + .08, 0, undefined, 26);
    for (const e of [-1, 1]) { fine.box(.62, .34, 1.7, '#ffc4dc', e * .84, FLOOR + .27, 0); fine.box(.6, .1, 1.72, '#fff6fb', e * .82, FLOOR + .47, 0); } // two padded benches, face to face
    for (const f of [-1, 1]) { const x = f * 1.63, y = FLOOR + .34; for (const e of [-1, 1]) { fine.ball(.15, D, x * .955, y + .06, e * .46, [.5, 1.15, .85], undefined, 12); fine.ball(.055, W, x * 1.0, y + .12, e * .46 + .04, undefined, undefined, 8); fine.ball(.13, '#ff9fc0', x * .9, y - .1, e * .72, [.5, .6, 1.1], undefined, 10); fine.torus(.075, .022, D, x * .995, y - .06, e * .073, [0, X, PI], PI, undefined, 6, 10); } fine.ball(.055, '#ff7fa8', x * 1.0, y + .02, 0, [.7, .8, 1.2], undefined, 8); }
    for (const e of [-1, 1]) fine.cyl(.09, .9, W, e * 1.2, -.3, 0, [0, 0, e * .45], 8); fine.cyl(.13, 3.1, '#ffe08a', 0, 0, 0, [0, 0, X], 10); fine.ball(.3, '#ff7fb0', 0, .28, 0, [1, 1, 1], undefined, 12); }
  const tm = K(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .4 })), cT = new THREE.InstancedMesh(tint.geo(), tm, CABINS), cF = new THREE.InstancedMesh(fine.geo(), CM, CABINS); cT.geometry.deleteAttribute('color'); const col = new THREE.Color();
  for (const o of [cT, cF]) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.userData.noCull = true; o.userData.noSnow = true; G.add(o); } for (let i = 0; i < CABINS; i++) cT.setColorAt(i, col.set(['#ff9fc4', '#ffc08a', '#ffe28a', '#a8e8b6', '#9fd8ff', '#cbb4ff'][i % 6 === 4 && i > 12 ? 1 : i % 6]));
  // a warm little light in every cabin at night
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CABINS * 3), 3)); const cm = K(new THREE.PointsMaterial({ map: dot, size: 7, color: '#ffc98a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })), cp = new THREE.Points(cg, cm); cp.frustumCulled = false; cp.renderOrder = 5; G.add(cp);

  /* ---------- turning ---------- */
  let now = rideNow(), A = 0, T = 0; const m = new THREE.Matrix4(), th = i => A + i / CABINS * PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), swing = i => Math.sin(now * 1.1 + i * 2.3) * .022;
  const put = (i, v) => { const a = th(i); return v.set(cx, HY - Math.cos(a) * R, cz + Math.sin(a) * R); }, tick = () => { now = rideNow(); A = (now / TURN % 1) * PI * 2; };
  // four seats a cabin: 0 and 1 look west to east, 2 and 3 look back at them
  const gate = [cx - 5.1, cz], seat = (c, s) => { const e = s < 2 ? -1 : 1, f = s % 2 ? 1 : -1; return { x: gate[0], z: gate[1], fx: -1, fz: 0, ry: e < 0 ? X : -X, fe: [c, s], who: null, tilt: () => 0,
    obj: { getWorldPosition(v) { put(c, v); const w = swing(c), y = FLOOR + .61, z = f * .42; v.x += e * .8; v.y += y * Math.cos(w) - z * Math.sin(w); v.z += z * Math.cos(w) + y * Math.sin(w); return v; } } }; };
  const W = Z.wheel = { cx, cz, R, HY, gate, seats: Array.from({ length: CABINS }, (_, c) => Array.from({ length: PER }, (_, s) => seat(c, s))), off: c => wrap(th(c)), eye(c, v) { put(c, v); v.y += FLOOR + 1.72; return v; }, height: c => R - Math.cos(th(c)) * R, tick,
    // the cabin at the platform right now (or -1 while the next one is still coming)
    atGate(w = .125) { tick(); for (let i = 0; i < CABINS; i++) if (Math.abs(wrap(th(i))) < w) return i; return -1; } };
  const Q = new THREE.Quaternion(), E = new THREE.Euler(), P1 = new V3(), S1 = new V3(1, 1, 1);
  const turn = () => { tick(); rim.rotation.x = -A; const cpA = cg.attributes.position; for (let i = 0; i < CABINS; i++) { put(i, P1); P1.x -= cx; P1.z -= cz; cpA.setXYZ(i, P1.x, P1.y - 1.9, P1.z); m.compose(P1, Q.setFromEuler(E.set(swing(i), 0, 0)), S1); cT.setMatrixAt(i, m); cF.setMatrixAt(i, m); } cT.instanceMatrix.needsUpdate = cF.instanceMatrix.needsUpdate = cpA.needsUpdate = true; };
  turn(); Z.upd.push((dt, t) => { turn(); T += dt; { const e = Z.eyeUp; for (const s of Z.isles || []) if (s.visible = !!e && e.y > 9) { s.position.copy(e).lerp(s.userData.at, .3); s.scale.set(25, 6.25, 1); } } const k = Z.wx ? Math.max(0, Z.wx.lampK) : 0; LU.uT.value = T; LU.uK.value = k; { const u = T / 9, i = Math.floor(u); LU.uM.value = i % 5; LU.uN.value = (i + 1) % 5; LU.uX.value = clamp((u - i - .86) / .14, 0, 1); } cm.opacity = .55 * k; halo.visible = k > .03; halo.material.opacity = .3 * k; tm.emissive.set('#ff9fc4'); tm.emissiveIntensity = .14 * k; });
  Z.spots.push({ kind: 'wheel', x: gate[0], z: gate[1], cx: cx, cz: cz, r: 1 });
  return W;
}
