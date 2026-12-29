// Shooting stars over every map after dark, the way real ones look: a small burning rock (modelled in Blender, tools/blender/meteor.py),
// white-hot in front, with a thin bright trail that cools down behind it, sparks breaking off and a faint glow that stays in the sky for a moment.
import { THREE, PI, clamp, softTex } from './core.js';
import { vehGeo, vehMat } from './vehicles.js';

const N = 6, BITS = 9, D = 380, SEG = 24, O = new THREE.Vector3(), F = new THREE.Vector3(), H = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), C = new THREE.Color(), M = new THREE.Matrix4(), B = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), K3 = new THREE.Vector3(), Z1 = new THREE.Vector3(0, 0, 1), W = new THREE.Vector3();
// what burns gives the colour: [close to the head, further back, the cooling end]
const HOT = [['#d6f0ff', '#7fb8ff', '#5a5fd8'], ['#d9fff0', '#67e6b4', '#3f86c8'], ['#fff2d2', '#ffb45c', '#d8543c'], ['#f2f4ff', '#a9b8ff', '#7a5ac8']].map(l => l.map(c => new THREE.Color(c)));
const COOL = new THREE.Color('#ff6a24'); let tex = null, mat = null; const glowTex = () => tex = tex || softTex(128, [[0, 255, 255, 255, 1], [.05, 170, 170, 170, 1], [.14, 62, 62, 62, 1], [.36, 16, 16, 16, 1], [1, 0, 0, 0, 1]], { r0: 1, srgb: true });
const rockMat = () => { if (mat) return mat; const v = vehMat(); mat = v.clone(); mat.fog = false; mat.toneMapped = false; mat.userData = { ...v.userData }; mat.onBeforeCompile = v.onBeforeCompile; mat.customProgramCacheKey = () => 'vehrock'; return mat; };
const ROCK = { tyre: ['#b0552e', .95, 0, .8], dark: ['#6e3322', .8, .1, .6], tail: ['#ff5a18', .8, 0, 1.1], lamp: ['#ffb84a', .7, 0, 1.3], white: ['#fff0c0', .6, 0, 1.5] };
const TV = `attribute vec2 st; varying vec2 vS; void main(){ vS = st; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
// across the trail: a hair-thin white core inside a soft coloured sheath. along it: hot, then cooling, flickering a little
const TF = `varying vec2 vS; uniform vec3 a, b, c; uniform float k, seed, after;
float h(float x){ return fract(sin(x * 91.7 + seed) * 4375.5); } float n(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h(i), h(i + 1.), f); }
void main(){ float u = clamp(vS.x, 0., 1.), v = length(vec2(vS.y, max(0., .022 - u) / .022)), fl = .78 + .3 * n(u * 26.) + .12 * n(u * 71.), w = mix(.42, .24, smoothstep(0., .32, u)), core = exp(-v * v / (w * w * .16)), sheath = exp(-v * v * 7.) - .001;
 vec3 col = mix(mix(a, b, smoothstep(0., .3, u)), c, smoothstep(.3, .95, u)); float along = pow(1. - u, 1.5);
 vec3 o = vec3(1., .99, .96) * core * pow(1. - u, 2.6) * 1.25 + col * (core * .8 + sheath * .62) * along * fl; o = mix(o, col * sheath * fl * .3 * smoothstep(0., .12, u) * (1. - u), after); gl_FragColor = vec4(o * k, 1.); }`;
function make(Z) {
  const G = new THREE.Group(); G.userData.noCull = true; G.userData.noSnow = true; Z.group.add(G); const list = [], live = (q, o) => { q.frustumCulled = false; q.visible = false; q.renderOrder = o; q.castShadow = q.receiveShadow = false; q.userData.live = true; q.material.userData.keep = true; G.add(q); return q; }, add = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false };
  const bits = live(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ ...add, map: glowTex(), side: THREE.DoubleSide }), N * BITS), 3); bits.setColorAt(0, C.set('#ffffff'));
  for (let i = 0; i < N; i++) { const g = new THREE.BufferGeometry(), n = (SEG + 1) * 2, ix = [], st = new Float32Array(n * 2); for (let k = 0; k <= SEG; k++) { st[k * 4] = st[k * 4 + 2] = (k / SEG) ** 1.7; st[k * 4 + 1] = -1; st[k * 4 + 3] = 1; if (k < SEG) { const a = k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('st', new THREE.BufferAttribute(st, 2)); g.setIndex(ix);
    const tail = live(new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, vertexShader: TV, fragmentShader: TF, uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, k: { value: 0 }, seed: { value: i }, after: { value: 0 } } })), 2);
    list.push({ i, t: -1, tail, glow: live(new THREE.Sprite(new THREE.SpriteMaterial({ ...add, map: glowTex() })), 4), rock: live(new THREE.Mesh(vehGeo([['meteor']], ROCK), rockMat()), 1), from: new THREE.Vector3(), to: new THREE.Vector3(), bit: Array.from({ length: BITS }, () => ({})) }); }
  return { G, list, bits, next: 1.5 + Math.random() * 3, burst: 0, dir: 1, steep: .25 };
}
const hide = s => { s.t = -1; s.rock.visible = s.tail.visible = s.glow.visible = false; };
// one new shooting star, mostly where you are looking. The ones of a shower all come from the same corner of the sky
function launch(S, cam, more) {
  const s = S.list.find(q => q.t < 0); if (!s) return; cam.getWorldDirection(F); const yaw = Math.atan2(F.x, F.z) + (Math.random() - .5) * 1.4, dir = more ? S.dir : Math.random() < .5 ? -1 : 1, steep = more ? S.steep + (Math.random() - .5) * .06 : .14 + Math.random() * .34, fv = cam.fov * PI / 180, e0 = clamp(Math.asin(clamp(F.y, -1, 1)) + fv * (.46 - Math.random() * .26), .24, 1), big = Math.random() < .28; S.dir = dir; S.steep = steep;
  const sp = (big ? .5 : .3) + Math.random() * .25, at = (v, a, e) => v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); at(s.from, yaw - dir * sp * .5, e0); at(s.to, yaw + dir * sp * .5, Math.max(.06, e0 - sp * steep * 1.4)); light(s, big);
}
function light(s, big) {
  s.t = 0; s.dur = big ? 1.25 + Math.random() * .6 : .55 + Math.random() * .4; s.k = big ? 1.25 + Math.random() * .45 : .55 + Math.random() * .4; s.big = big; s.spin = Math.random() * 6; s.hot = HOT[Math.floor(Math.random() * HOT.length)]; const u = s.tail.material.uniforms; [u.a.value, u.b.value, u.c.value] = s.hot; u.seed.value = Math.random() * 9;
  s.bit.forEach((b, i) => { b.at = big || i < 3 ? .3 + Math.random() * .55 : 9; b.off = (Math.random() - .5) * 2; b.sz = .7 + Math.random() * 1.1; b.go = .25 + Math.random() * .5; });
}
// night: 0 by day .. 1 when the stars are fully out
export function shootingStars(Z, dt, cam, night) {
  if (night < .25) { if (Z.shoot) { Z.shoot.list.forEach(hide); Z.shoot.bits.visible = false; } return; }
  const S = Z.shoot || (Z.shoot = make(Z)); S.next -= dt; if (S.next < 0) { launch(S, cam, S.burst > 0); if (S.burst > 0) { S.burst--; S.next = .2 + Math.random() * .7; } else { S.next = 2.6 + Math.random() * 4.4; if (Math.random() < .25) { S.burst = 3 + Math.floor(Math.random() * 3); S.next = .4; } } }
  S.G.position.copy(cam.position); const day = clamp((night - .2) / .5, 0, 1), GO = 1.7; let any = false; // t: 0..1 it flies, 1..GO only the glow is left
  for (const s of S.list) {
    if (s.t >= 0) { s.t += dt / s.dur; if (s.t >= GO) hide(s); }
    if (s.t < 0) { for (let i = 0; i < BITS; i++) S.bits.setMatrixAt(s.i * BITS + i, M.makeScale(0, 0, 0)); continue; } any = true;
    const p = Math.min(1, s.t), gone = clamp((s.t - 1) / (GO - 1), 0, 1), way = s.from.distanceTo(s.to), flare = 1 + .7 * Math.exp(-(((p - .78) / .07) ** 2)), a = clamp(p / .25, 0, 1) ** 1.5 * clamp((1 - p) / .14, 0, 1) * day; H.copy(s.from).lerp(s.to, p).normalize(); T.copy(s.to).sub(s.from).normalize(); U.crossVectors(H, T).normalize();
    s.rock.visible = s.glow.visible = p < 1; s.tail.visible = true; const r = (s.big ? 1.25 : .7) * s.k * (1 - p * .45) * clamp(p / .1, .01, 1);
    s.rock.position.copy(H).multiplyScalar(D); W.copy(T).addScaledVector(H, -.35).normalize(); s.rock.quaternion.setFromUnitVectors(Z1, W).multiply(Q2.setFromAxisAngle(Z1, s.spin + s.t * s.dur * 5)); s.rock.scale.setScalar(Math.max(.001, r));
    s.glow.position.copy(H).addScaledVector(T, .0012 * s.k).multiplyScalar(D + 9); s.glow.scale.setScalar(44 * s.k * flare); s.glow.material.color.copy(s.hot[0]).multiplyScalar(a * .9);
    // while it flies the trail follows; afterwards the train stays where it was and fades
    const L = Math.min(s.big ? .62 : .36, p * way), u = s.tail.material.uniforms, P = s.tail.geometry.attributes.position; u.k.value = gone ? day * (1 - gone) ** 1.6 : clamp(p / .2, 0, 1) * day * (1 + (flare - 1) * .5); u.after.value = clamp((p - .86) / .14, 0, 1);
    for (let i = 0; i <= SEG; i++) { const q = (i / SEG) ** 1.7, w = (4.6 * (1 - q * .7) + gone * 3) * s.k * Math.min(1, .7 + Math.sqrt(q) * 1.6); O.copy(H).addScaledVector(T, .0105 * s.k * (1 - q) - q * L).normalize().multiplyScalar(D + 7); P.setXYZ(i * 2, O.x - U.x * w, O.y - U.y * w, O.z - U.z * w); P.setXYZ(i * 2 + 1, O.x + U.x * w, O.y + U.y * w, O.z + U.z * w); } P.needsUpdate = true;
    // sparks: broken-off grains that fall behind and burn out
    s.bit.forEach((b, i) => { const age = (s.t - b.at) * s.dur, on = age > 0 ? clamp(1 - age / .55, 0, 1) * day : 0; if (on) { O.copy(s.from).lerp(s.to, Math.min(1, b.at) + (1 - Math.exp(-age * 3)) * b.go * .3).addScaledVector(U, b.off * age * .035); O.y -= age * age * .05; O.normalize().multiplyScalar(D - 2); B.makeBasis(T, U, W.crossVectors(T, U)); Q.setFromRotationMatrix(B); const z = b.sz * s.k * 10; M.compose(O, Q, K3.set(z * (1.7 + 1.6 * on), z * .7, 1)); } else M.makeScale(0, 0, 0); S.bits.setMatrixAt(s.i * BITS + i, M); S.bits.setColorAt(s.i * BITS + i, C.set('#fff0c8').lerp(COOL, 1 - on).multiplyScalar(on)); });
  }
  S.bits.visible = any; S.bits.instanceMatrix.needsUpdate = true; S.bits.instanceColor.needsUpdate = true;
}
export const _light = light;
