// The kart, cars, taxis, buses and planes: real models made in Blender (tools/blender/vehicles.py), painted here.
// One shared material draws them all. Every point knows its colour, how shiny it is, whether it is metal and whether it is lit up,
// so glossy paint, chrome, rubber, cloth, glass and lamps are one single thing to draw. Light from behind gives them a soft bright edge.
import { THREE } from './core.js';
import { VEH } from './gen/vehicles.js';
import { VEH as STAR } from './gen/star.js';
Object.assign(VEH, STAR);

// how each surface looks: colour, roughness, metal, own light
const SKIN = {
  paint: ['#ff8fc0', .2, 0, 0], cream: ['#fff6ee', .38, 0, 0], rose: ['#ff6f9f', .3, 0, 0], dark: ['#3b2a3a', .12, 0, 0], tyre: ['#4b4152', .92, 0, 0], gold: ['#ffd05a', .22, .35, 0], inner: ['#ffc2d6', .7, 0, 0], blush: ['#ff86ab', .75, 0, 0], white: ['#ffffff', .15, 0, .55],
  lamp: ['#fff3cf', .2, 0, .85], tail: ['#ff3f62', .2, 0, .6], glass: ['#3d4a74', .05, .25, 0], shine: ['#c9dcff', .08, 0, .25], glow: ['#ff7fc8', .4, 0, 1], pad: ['#fff1e2', .82, 0, 0], bagA: ['#ff8fb8', .6, 0, 0], bagB: ['#ffe066', .6, 0, 0], bagC: ['#9be58a', .6, 0, 0], bagD: ['#c7a6ff', .6, 0, 0], metal: ['#dfe5ef', .25, .85, 0],
};
const SHADE = new THREE.Color('#8a5f86'), GEO = new Map(), RAW = new Map(), WHITE = new THREE.Color('#ffffff'); let MAT = null;
// after dark they shine a little in their own colours, so nobody loses a car (or a kart) in the night: k = 0 by day, 1 at night
const NIGHT = { value: 0 }; export const vehNight = k => { NIGHT.value = k * .1; };
export function vehMat() {
  if (MAT) return MAT; const m = MAT = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 1, metalness: 1, shadowSide: THREE.DoubleSide });
  const pre = s => { s.uniforms.uVehN = NIGHT;
    s.vertexShader = 'attribute vec3 surf;\nvarying vec3 vSurf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSurf = surf;');
    s.fragmentShader = 'varying vec3 vSurf;\nuniform float uVehN;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= vSurf.x;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor *= vSurf.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance = (totalEmissiveRadiance + uVehN + vSurf.z) * vColor.rgb;')
      // the backlight: a soft bright rim where the surface turns away from you, as bright as the sky is right now
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n { float rim = 1. - saturate(dot(normal, normalize(vViewPosition))); rim = rim * rim * rim; vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); rim *= .35 + .65 * saturate(dot(normal, up) * .6 + .5); reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * rim * mix(vec3(1., .97, 1.), diffuseColor.rgb, .35) * (1. - vSurf.x * .6) * .85; }');
  };
  m.userData.keep = m.userData.noShine = true; m.userData.pre = pre; m.userData.preKey = 'veh'; m.onBeforeCompile = pre; m.customProgramCacheKey = () => 'veh'; return m;
}
function raw(name) {
  if (RAW.has(name)) return RAW.get(name); const out = [];
  for (const [part, q] of Object.entries(VEH[name])) { // packed by tools/blender/pack_vehicles.py: numbers as letters, each one the difference to a guess
    const s = q.d, n = q.n, m = q.m, idx = new Uint16Array(m * 3), V = [0, 1, 2, 3, 4, 5].map(() => new Int32Array(n)), G = [], pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ao = new Uint8Array(n); let p = 0, hw = 0;
    const get = () => { let v = 0, sh = 0; for (;;) { let c = s.charCodeAt(p++); c -= c > 92 ? 36 : 35; if (c < 75) return v | c << sh; v |= c - 75 << sh; sh += 4; } };
    // the triangles first, noting for every new point which points its guess comes from
    for (let t = 0; t < m; t++) for (let a = 0; a < 3; a++) { const w = t * 3 + a, u = get(); if (u) { idx[w] = hw - u; continue; } idx[w] = hw;
      const x = a > 0 ? idx[w - a] : -1, y = a > 1 ? idx[w - 1] : -1; let z = -1; if (a === 2 && t) { const o = t * 3 - 3, l = [idx[o], idx[o + 1], idx[o + 2]]; if (l.includes(x) && l.includes(y)) z = l.find(v => v !== x && v !== y); } G.push([x, y, z]); hw++; }
    for (let d = 0; d < 6; d++) { const A = V[d]; for (let i = 0; i < n; i++) { const u = get(), e = u & 1 ? -(u + 1 >> 1) : u >> 1, [x, y, z] = G[i]; A[i] = e + (x < 0 ? (i ? A[i - 1] : 0) : y < 0 ? A[x] : z >= 0 && d < 3 ? A[x] + A[y] - A[z] : A[x] + A[y] >> 1); } }
    for (let i = 0; i < n; i++) { pos[i * 3] = V[0][i]; pos[i * 3 + 1] = V[1][i]; pos[i * 3 + 2] = V[2][i]; ao[i] = Math.round(V[5][i] * 6.375);
      let x = V[3][i] / 100, y = V[4][i] / 100; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = x; x = (1 - Math.abs(y)) * (x < 0 ? -1 : 1); y = (1 - Math.abs(a)) * (y < 0 ? -1 : 1); } nor[i * 3] = x; nor[i * 3 + 1] = y; nor[i * 3 + 2] = z; }
    out.push({ part, n, half: q.h, runs: q.s, k: q.k / q.q, pos, nor, ao, idx }); }
  RAW.set(name, out); return out;
}
// one group of a model as a plain shape without colours (the grown-up cat's ears, paws and feet: avatar.js)
const PART = new Map();
export function vehPart(name, part) {
  const id = name + ' ' + part; if (PART.has(id)) return PART.get(id); const q = raw(name).find(o => o.part === part), n = q.n, H = q.half ? 2 : 1, P = new Float32Array(n * 3 * H), R = new Float32Array(n * 3 * H), X = new Uint16Array(q.idx.length * H);
  for (let h = 0; h < H; h++) { const e = h ? -1 : 1; for (let i = 0; i < n; i++) { const o = (h * n + i) * 3, l = Math.hypot(q.nor[i * 3], q.nor[i * 3 + 1], q.nor[i * 3 + 2]) || 1; P[o] = q.pos[i * 3] * q.k * e; P[o + 1] = q.pos[i * 3 + 1] * q.k; P[o + 2] = q.pos[i * 3 + 2] * q.k; R[o] = q.nor[i * 3] / l * e; R[o + 1] = q.nor[i * 3 + 1] / l; R[o + 2] = q.nor[i * 3 + 2] / l; }
    for (let i = 0; i < q.idx.length; i += 3) { const o = h * q.idx.length + i; X[o] = h * n + q.idx[i]; X[o + 1] = h * n + q.idx[i + (h ? 2 : 1)]; X[o + 2] = h * n + q.idx[i + (h ? 1 : 2)]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(R, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2 * H), 2)); g.setIndex(new THREE.BufferAttribute(X, 1)); g.computeBoundingSphere(); g.userData.keep = true; PART.set(id, g); return g;
}
// one light mesh for a model in these colours: skin = { paint: '#…', … }. parts: [[model, x, y, z, stretch x, y, z, turn y], …]
export function vehGeo(parts, skin = {}, key = '') {
  const id = JSON.stringify([parts, skin]) + key; if (GEO.has(id)) return GEO.get(id);
  let N = 0, I = 0; for (const [m] of parts) for (const q of raw(m)) { N += q.n * (q.half ? 2 : 1); I += q.idx.length * (q.half ? 2 : 1); }
  const P = new Float32Array(N * 3), R = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N * 3), X = new Uint32Array(I), c = new THREE.Color(), v = new THREE.Vector3(); let o = 0, w = 0;
  for (const [m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, ry = 0] of parts) { const cs = Math.cos(ry), sn = Math.sin(ry);
    for (const q of raw(m)) for (let h = 0; h < (q.half ? 2 : 1); h++) { const e = h ? -1 : 1, flip = e * sx * sy * sz < 0, b = o; let r = 0, left = 0, sk = null;
      for (let i = 0; i < q.n; i++, o++) { if (!left) { const [slot, cnt] = q.runs[r++]; left = cnt; const nm = SLOT[slot], own = skin[nm]; sk = SKIN[nm]; if (Array.isArray(own)) sk = own; c.set(own && !Array.isArray(own) ? own : sk[0]); } left--;
        const a = q.pos[i * 3] * q.k * e * sx, d = q.pos[i * 3 + 1] * q.k * sy, f = q.pos[i * 3 + 2] * q.k * sz; P[o * 3] = x + a * cs + f * sn; P[o * 3 + 1] = y + d; P[o * 3 + 2] = z - a * sn + f * cs;
        v.set(q.nor[i * 3] * e / sx, q.nor[i * 3 + 1] / sy, q.nor[i * 3 + 2] / sz).normalize(); R[o * 3] = v.x * cs + v.z * sn; R[o * 3 + 1] = v.y; R[o * 3 + 2] = v.z * cs - v.x * sn;
        const k = sk[3] > .3 ? 1 : Math.min(1, q.ao[i] / 255 * 1.12), t = k * k * .35 + k * .65; C[o * 3] = c.r * (SHADE.r * .55 + (1 - SHADE.r * .55) * t); C[o * 3 + 1] = c.g * (SHADE.g * .55 + (1 - SHADE.g * .55) * t); C[o * 3 + 2] = c.b * (SHADE.b * .55 + (1 - SHADE.b * .55) * t); S[o * 3] = sk[1]; S[o * 3 + 1] = sk[2]; S[o * 3 + 2] = sk[3]; }
      const ix = q.idx; for (let i = 0; i < ix.length; i += 3) { X[w++] = b + ix[i]; X[w++] = b + ix[i + (flip ? 2 : 1)]; X[w++] = b + ix[i + (flip ? 1 : 2)]; } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(R, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('surf', new THREE.BufferAttribute(S, 3)); g.setIndex(new THREE.BufferAttribute(N > 65535 ? X : new Uint16Array(X), 1)); g.computeBoundingSphere(); g.userData.keep = true; GEO.set(id, g); return g;
}
const SLOT = ['paint', 'cream', 'rose', 'dark', 'tyre', 'gold', 'inner', 'blush', 'white', 'lamp', 'tail', 'glass', 'shine', 'glow', 'pad', 'bagA', 'bagB', 'bagC', 'bagD', 'metal'];
// how far away a model may be before its very light twin takes over (nobody can see the difference from there)
const FAR = { kart: 10, car: 20, bus: 34, jet: 70, wheel: 13, signal: 16, signal2: 16, treatcart: 20, gacha: 16 };
export function vehMesh(parts, skin, p) {
  const one = l => { const m = new THREE.Mesh(vehGeo(l, skin), vehMat()); m.castShadow = m.receiveShadow = true; m.userData.live = true; return m; }, d = FAR[parts[0][0]];
  if (!d) { const m = one(parts); if (p) p.add(m); return m; }
  const o = new THREE.LOD(); o.addLevel(one(parts), 0); o.addLevel(one(parts.map(([n, ...q]) => [VEH[n + '~'] ? n + '~' : n, ...q])), d, .08); o.userData.live = true; if (p) p.add(o); return o;
}
// the same colour a bit deeper: stripes and paws that match the paint
export const deeper = (h, k = .8) => { const c = new THREE.Color(h), q = {}; c.getHSL(q); c.setHSL(q.h, q.s * .8, q.l * (k + .03)); return '#' + c.getHexString(); };
