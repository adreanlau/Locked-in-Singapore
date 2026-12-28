
// Light streamers behind the special rides: a smooth, soft-edged band of colour that follows a wing tip (or lies low
// behind the deck), thins out towards its end, keeps its colours on bright snow, and clears away in front of the camera.
import { THREE } from './core.js';

const TN = 46, SUB = 4, NP = (TN - 1) * SUB + 1;
const VS = `attribute vec3 aT; attribute vec4 aC; attribute vec2 aS; uniform float uFlat; varying vec4 vC; varying float vS, vD;
void main() { vec3 p = (modelMatrix * vec4(position, 1.)).xyz, e = cameraPosition - p, s = mix(cross(aT, normalize(e)), vec3(aT.z, 0., -aT.x), uFlat); float l = length(s);
  p += s / max(l, .15) * aS.x * aS.y; vC = aC; vS = aS.x; vD = length(e); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const FS = `uniform float uFlat; varying vec4 vC; varying float vS, vD;
void main() { float d = abs(vS), soft = 1. - smoothstep(.15, 1., d), core = (1. - smoothstep(0., .38, d)) * (1. - uFlat), a = vC.a * soft * smoothstep(1.4, 4.2, vD); if (a < .004) discard;
  gl_FragColor = vec4(mix(vC.rgb, vec3(1.), core * .45), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * .8); }`; // (colour laid over the picture with a little glow: pure glow turns white on snow)

// o: { hw: half width, wave: how much it ripples, flat: lies level like a carpet of light, life: seconds, colour(i, t, out) }
export function streamer({ hw, wave = 0, flat = false, life = 1.3, op = .9, colour }) {
  const pos = new Float32Array(NP * 6), tan = new Float32Array(NP * 6), col = new Float32Array(NP * 8), sd = new Float32Array(NP * 4), idx = [];
  for (let i = 0; i < NP - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const geo = new THREE.BufferGeometry(), at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; };
  const A = [at('position', pos, 3), at('aT', tan, 3), at('aC', col, 4), at('aS', sd, 2)]; geo.setIndex(idx); geo.setDrawRange(0, 0);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uFlat: { value: flat ? 1 : 0 } }, transparent: true, depthWrite: false, polygonOffset: flat, polygonOffsetFactor: -3, polygonOffsetUnits: -6, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
  mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.userData.noSnow = true; mesh.castShadow = mesh.receiveShadow = false;
  const H = [], cs = Array.from({ length: TN + 1 }, () => new THREE.Color());
  const cr = (a, b, c, d, f) => .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); // a curve through the points, so no corners
  return { mesh, step(p, dt, t) {
    for (const h of H) h.age += dt;
    if (H.length && (H[0].x - p.x) ** 2 + (H[0].y - p.y) ** 2 + (H[0].z - p.z) ** 2 > 25) H.length = 0; // carried somewhere else: start afresh
    // the first point rides on the wing tip itself; a new one is left behind every little way
    const q = H[1] || H[0]; if (!q || H.length < 2 || (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2 > .0225) H.unshift({ x: p.x, y: p.y, z: p.z, age: 0 }); else { H[0].x = p.x; H[0].y = p.y; H[0].z = p.z; H[0].age = 0; }
    while (H.length > TN || (H.length > 1 && H[H.length - 1].age > life)) H.pop();
    const n = H.length; if (n < 3) { geo.setDrawRange(0, 0); return; }
    for (let i = 0; i < n; i++) colour(i, t, cs[i]);
    let k = 0; const last = (n - 1) * SUB;
    for (let j = 0; j <= last; j++, k++) {
      const i = Math.min(n - 2, j / SUB | 0), f = j / SUB - i, b = H[i], c = H[i + 1], a = H[Math.max(0, i - 1)], d = H[Math.min(n - 1, i + 2)], age = b.age + (c.age - b.age) * f, u = (i + f) / (TN - 1), z = Math.max(0, 1 - age / life);
      const y = cr(a.y, b.y, c.y, d.y, f) + Math.sin(age * 7 + (i + f) * .45) * wave * Math.min(1, (i + f) / 4), fade = z * Math.sqrt(z) * (1 - u) * Math.min(1, (flat ? 0 : .25) + (i + f) / 3) * op, w = hw * (.2 + .8 * Math.min(1, z * 1.6)) * (1 - u * .5), x = cr(a.x, b.x, c.x, d.x, f), zz = cr(a.z, b.z, c.z, d.z, f);
      for (let e = 0; e < 2; e++) { const v = (k * 2 + e) * 3, m = (k * 2 + e) * 4, s = (k * 2 + e) * 2; pos[v] = x; pos[v + 1] = y; pos[v + 2] = zz; col[m] = cs[i].r + (cs[i + 1].r - cs[i].r) * f; col[m + 1] = cs[i].g + (cs[i + 1].g - cs[i].g) * f; col[m + 2] = cs[i].b + (cs[i + 1].b - cs[i].b) * f; col[m + 3] = fade; sd[s] = e ? 1 : -1; sd[s + 1] = w; }
    }
    for (let j = 0; j < k; j++) { const a = Math.max(0, j - 1) * 6, b = Math.min(k - 1, j + 1) * 6; let x = pos[b] - pos[a], y = pos[b + 1] - pos[a + 1], z = pos[b + 2] - pos[a + 2]; const l = Math.hypot(x, y, z) || 1; for (let e = 0; e < 6; e += 3) { tan[j * 6 + e] = x / l; tan[j * 6 + e + 1] = y / l; tan[j * 6 + e + 2] = z / l; } }
    for (const q of A) q.needsUpdate = true; geo.setDrawRange(0, (k - 1) * 6);
  } };
}
