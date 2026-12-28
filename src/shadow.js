// Shadows out in the town.
//  - the sun / moon: a real shadow map that follows you, on phones too (sunSetup, sunFollow)
//  - street lamps after dark: every kitty near you (scooter included) throws a shadow away from each lamp close by.
//    A lamp's-eye silhouette is drawn into a small picture, then laid on the ground: sharp at the feet, softer further out.
//  - a soft contact shadow right under paws and wheels, so nobody floats, whatever the weather
import { THREE, PI, CTX, clamp } from './core.js';
import { groundY, onWater } from './snow.js';

// the sun's shadow fades out at the edge of the area it covers instead of stopping at a line
{ const k = 'return mix( 1.0, shadow, shadowIntensity );', c = THREE.ShaderChunk.shadowmap_pars_fragment;
  THREE.ShaderChunk.shadowmap_pars_fragment = c.replace(k, 'vec2 shE = min( shadowCoord.xy, 1.0 - shadowCoord.xy );\n\t\tshadow = mix( 1.0, shadow, clamp( min( shE.x, shE.y ) * 14.0, 0.0, 1.0 ) );\n\t\t' + k); }

/* ---------- which parts throw a shadow ---------- */
const solid = m => m && m.visible !== false && !(m.transparent && !m.alphaTest && m.opacity < .75) && m.blending !== THREE.AdditiveBlending;
const partR = o => { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const e = o.matrixWorld.elements; return g.boundingSphere.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])); };
const casts = o => o.isMesh && !o.userData.fur && !Array.isArray(o.material) && solid(o.material);
// a kitty's hat, clothes and wings throw a shadow with the rest of it, and shade falls on fur and clothes
export function castAll(g, min = .07) { g.updateMatrixWorld(true); g.traverse(o => { if (casts(o)) { o.castShadow = partR(o) > min || o.isInstancedMesh; o.receiveShadow = true; } else if (o.userData.fur) o.receiveShadow = true; }); return g; }

/* ---------- sun and moon ---------- */
const half = () => CTX.q === 'high' ? 23 : 19;
export function sunSetup(d) {
  const hi = CTX.q === 'high', n = hi ? 2048 : 1536, s = d.shadow, c = s.camera; d.castShadow = !SH.lite;
  if (s.mapSize.x !== n && s.map) { s.map.dispose(); s.map = null; } s.mapSize.set(n, n);
  c.left = c.bottom = -half(); c.right = c.top = half(); c.near = 1; c.far = 200; c.updateProjectionMatrix(); s.bias = -.0005; s.normalBias = .035;
}
const sm = new THREE.Matrix4(), sq = new THREE.Quaternion(), sv = new THREE.Vector3(), O0 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// keep the covered area mostly ahead of the camera, moving in whole shadow pixels so edges don't crawl as you walk
export function sunFollow(Z, pos, cam) {
  const d = Z.sun; if (!d) return; const e = cam.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1;
  const ah = half() * .48; sv.set(pos.x - e[8] / l * ah, pos.y || 0, pos.z - e[10] / l * ah);
  sq.setFromRotationMatrix(sm.lookAt(Z.sunDir, O0, UP)); const px = half() * 2 / d.shadow.mapSize.x;
  sv.applyQuaternion(sq.invert()); sv.x = Math.round(sv.x / px) * px; sv.y = Math.round(sv.y / px) * px; sv.applyQuaternion(sq.invert());
  d.target.position.copy(sv); d.position.copy(sv).addScaledVector(Z.sunDir, 110);
}

// phones: small things only throw a sun shadow when they are close enough for anyone to notice (called a few times a second)
const THIN = { z: null, list: [], t: 0 };
export function thinCasters(Z, pos) {
  if (CTX.q === 'high') { if (THIN.z) { Z.group.traverse(o => { if (o.userData.thin) o.castShadow = true; }); THIN.z = null; THIN.list = []; } return; }
  if (THIN.z !== Z || THIN.t++ > 24) { THIN.z = Z; THIN.t = 0; const list = [];
    Z.group.traverse(o => { if (o.isMesh && (o.castShadow || o.userData.thin) && !o.isInstancedMesh && o.geometry) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); o.userData.thin = 1; list.push({ o, r: partR(o) }); } }); THIN.list = list; }
  for (const { o, r } of THIN.list) { if (r > .9) continue; const c = sv.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld), d = Math.hypot(c.x - pos.x, c.z - pos.z); o.castShadow = r > .1 && d < 2 + r * 24; }
}

/* ---------- lamp silhouettes ---------- */
const SH = { lite: false, off: false, slots: null }, TILE = 256, COLS = 4;
export const shadowState = SH;
const FAR = 24, SUN_D = 14;
const silMat = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending,
  vertexShader: 'varying float vD; void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\n p = instanceMatrix * p;\n#endif\n vec4 v = modelViewMatrix * p; vD = length(v.xyz); gl_Position = projectionMatrix * v; }',
  fragmentShader: `varying float vD; void main(){ gl_FragColor = vec4(vD / ${FAR.toFixed(1)}, 0., 0., 1.); }` });
const decalMat = () => new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60, // over the lamp's pool of light
  uniforms: { uT: { value: null }, uM: { value: new THREE.Matrix4() }, uTile: { value: new THREE.Vector4() }, uL: { value: new THREE.Vector3() }, uA: { value: 0 }, uF: { value: 1 }, uR: { value: new THREE.Vector3() }, uC: { value: new THREE.Color('#0a0820') } },
  vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
  // uR: size of the light, where the light starts to fade, where it is gone
  fragmentShader: `uniform sampler2D uT; uniform mat4 uM; uniform vec4 uTile; uniform vec3 uL, uR, uC; uniform float uA, uF; varying vec3 vW;
vec2 at(vec2 u, float lod){ vec2 k = step(vec2(.004), u) * step(u, vec2(.996)); return textureLod(uT, uTile.xy + clamp(u, .004, .996) * uTile.zw, lod).ra * k.x * k.y; }
void main(){
  vec4 c = uM * vec4(vW, 1.); if (c.w <= 0.) discard; vec2 u = c.xy / c.w * .5 + .5; if (min(u.x, u.y) < -.05 || max(u.x, u.y) > 1.05) discard;
  float dg = distance(vW, uL); vec2 b = at(u, 1.) * 2.; const float G = 2.399963;
  for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472; b += at(u + vec2(cos(a), sin(a)) * .045, 3.); }
  if (b.y < .01) discard; float db = b.x / b.y * ${FAR.toFixed(1)};
  float w = clamp(uR.x * max(0., dg - db) / max(.5, db) * uF * .5 / dg, .004, .07); // half-shadow: wider the further the ground is behind the kitty
  float s = 0., lod = max(0., log2(w * 150.)); for (int i = 0; i < 14; i++) { float r = sqrt((float(i) + .5) / 14.) * w, a = float(i) * G; s += at(u + vec2(cos(a), sin(a)) * r, lod).y; } s /= 14.;
  float a = s * uA * (1. - smoothstep(uR.y, uR.z, length(vW.xz - uL.xz))); if (a < .004) discard;
  gl_FragColor = vec4(uC, a);
}` });
const floorY = (Z, x, z) => Math.max(groundY(Z, x, z), Z.heapY ? Z.heapY(x, z) : 0); // paths, plazas and heaped snow
const flat = (Z, x, z, r) => Math.max(floorY(Z, x, z), floorY(Z, x + r, z), floorY(Z, x - r, z), floorY(Z, x, z + r), floorY(Z, x, z - r)); // the highest floor a flat shadow lies over
const PROX = new WeakMap();
// stand-ins for a kitty or a scooter: the same shapes, plain, sharing the real parts' geometry and place
function proxies(g, now) {
  let P = PROX.get(g); if (P && now - P.t < 1.2) return P;
  if (!P) PROX.set(g, P = { list: [], t: 0, r: 1, top: 1.8 }); P.t = now + Math.random() * .4; const list = []; let r = .6, top = .5; const gp = g.getWorldPosition(new THREE.Vector3());
  const walk = o => { if (!o.visible || o.userData.fur) return; if (casts(o)) { const s = partR(o); if (s > .05 && s < 4 && (o.count === undefined || o.count > 0)) list.push([s, o]); } for (const k of o.children) walk(k); };
  walk(g); list.sort((a, b) => b[0] - a[0]); list.length = Math.min(list.length, CTX.q === 'high' ? 46 : 30);
  const old = new Map(P.list.map(q => [q.o, q])); P.list = list.map(([s, o]) => {
    sv.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).sub(gp); r = Math.max(r, Math.hypot(sv.x, sv.z) + s * .85); top = Math.max(top, sv.y + s * .9);
    const q = old.get(o); if (q && q.geo === o.geometry) return q;
    let m; if (o.isInstancedMesh) { m = new THREE.InstancedMesh(o.geometry, SH.sil, 0); m.instanceMatrix = o.instanceMatrix; } else m = new THREE.Mesh(o.geometry, SH.sil);
    m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return { o, m, geo: o.geometry }; });
  P.r = Math.min(r, 1.9); P.top = Math.min(top, 2.7); return P;
}
const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };

function make(scene) {
  const hi = CTX.q === 'high'; SH.n = hi ? 12 : 8; SH.sil = SH.sil || silMat(); SH.cam = new THREE.PerspectiveCamera(40, 1, .1, 60); SH.stage = new THREE.Scene(); SH.stage.matrixWorldAutoUpdate = false;
  const rows = Math.ceil(SH.n / COLS); SH.rt = new THREE.WebGLRenderTarget(TILE * COLS, TILE * rows, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  SH.root = new THREE.Group(); SH.slots = [];
  for (let i = 0; i < SH.n; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3)); geo.setIndex([0, 1, 2, 2, 1, 3]);
    const m = new THREE.Mesh(geo, decalMat()); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; const x = i % COLS, y = i / COLS | 0; m.material.uniforms.uT.value = SH.rt.texture; m.material.uniforms.uTile.value.set(x / COLS, y / rows, 1 / COLS, 1 / rows); SH.root.add(m); SH.slots.push({ m, x: x * TILE, y: y * TILE }); }
  // contact shadows
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.75)'); gr.addColorStop(.7, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-PI / 2); SH.cn = 40; SH.con = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#0c0a1c', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -60 }), SH.cn);
  SH.con.instanceMatrix.setUsage(THREE.DynamicDrawUsage); SH.con.frustumCulled = false; SH.con.renderOrder = 3; SH.root.add(SH.con); SH.hi = hi; scene.add(SH.root);
}
function drop() { if (!SH.slots) return; SH.root.removeFromParent(); for (const s of SH.slots) { s.m.geometry.dispose(); s.m.material.dispose(); } SH.con.geometry.dispose(); SH.con.material.map.dispose(); SH.con.material.dispose(); SH.rt.dispose(); SH.slots = null; }
export function hideShadows() { if (SH.root) SH.root.visible = false; }

const L3 = new THREE.Vector3(), C3 = new THREE.Vector3(), mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), s3 = new THREE.Vector3(), cc = new THREE.Color();
// who: [{ g, ride, me }] kitties in this place (ride: their scooter's group). light: the lamp that shines on your kitty.
// racing: the lamp rides along above your kart, so you, your kart and whoever is next to you can be seen after dark
export function kartLight(Z, light, x, y, z, dt) { if (!light) return; const k = Z.wx ? Math.max(0, Z.wx.lampK) : 0; light.distance = 24; light.color.set('#ffe0b8'); light.position.set(x, y, z); light.intensity += (15 * k - light.intensity) * Math.min(1, dt * 5); }
export function updateShadows(renderer, scene, cam, Z, who, light, now, dt) {
  if (SH.slots && SH.hi !== (CTX.q === 'high')) drop(); if (!SH.slots) make(scene); SH.root.visible = true;
  const e = cam.matrixWorld.elements, cx = e[12], cz = e[14], k = Z.wx ? Math.max(0, Z.wx.lampK) : 0, lamps = Z.lamps || [], near = [];
  for (const w of who) { const p = w.g.position, d = Math.hypot(p.x - cx, p.z - cz); if (d > 45 || !w.g.visible) continue; if (!w.me && d > 3 && (p.x - cx) * e[8] + (p.z - cz) * e[10] > 3) continue; near.push({ w, d: w.me ? -1 : d, p }); }
  near.sort((a, b) => a.d - b.d);

  /* contact shadows */
  let n = 0; const sun = clamp(1 - k, 0, 1);
  for (const { w, p, d } of near) { if (n >= SH.cn) break; if (onWater(Z, p.x, p.z)) continue; const gy = floorY(Z, p.x, p.z), h = Math.max(0, p.y - (w.ride ? .15 : 0) - gy), f = clamp(1 - h / 1.3, 0, 1) * clamp((45 - d) / 10, 0, 1); if (f < .05) continue;
    qq.setFromAxisAngle(UP, w.g.rotation.y); C3.set(p.x, flat(Z, p.x, p.z, .45) + .02, p.z); s3.set((w.ride ? .72 : 1.12) * f, 1, (w.ride ? 1.95 : 1.05) * f); SH.con.setMatrixAt(n++, mm.compose(C3, qq, s3)); }
  SH.con.count = n; SH.con.instanceMatrix.needsUpdate = true; SH.con.material.opacity = .5;

  /* pick who gets a shadow from which light */
  const jobs = [], lit = d => 1 / (1 + (d / 3.6) ** 2);
  if (SH.off) near.length = 0; // Fast graphics: just the soft spot under the paws
  if (SH.lite && sun > .1) for (const { w, p, d } of near) if (jobs.length < SH.n && d < 22) jobs.push({ w, p, sun: 1, a: .42 * sun * clamp((22 - d) / 5, 0, 1) });
  if (k > .05) near.forEach(({ w, p, d }, i) => { if (d > 17 || onWater(Z, p.x, p.z)) return; const top = w.me ? (SH.hi ? 3 : 2) : 1;
    const by = lamps.map(l => ({ l, d: Math.hypot(l.x - p.x, l.z - p.z) })).filter(q => q.d < 11).sort((a, b) => a.d - b.d); let sum = .3; for (const q of by) sum += lit(q.d);
    const cut = by[top] ? by[top].d : 99; for (const q of by.slice(0, top)) { if (jobs.length >= SH.n) break; const a = k * lit(q.d) / sum * clamp((cut - q.d) / 1.3, 0, 1) * clamp((10.5 - q.d) / 3, 0, 1) * clamp((17 - d) / 4, 0, 1); if (a > .02) jobs.push({ w, p, l: q.l, a: Math.min(.8, a * 1.15) }); } });

  /* draw each one's outline as that light sees it, then lay it on the ground */
  if (jobs.length) {
    const rt0 = renderer.getRenderTarget(), ac = renderer.autoClear, sa = renderer.shadowMap.autoUpdate; renderer.getClearColor(cc); const ca = renderer.getClearAlpha();
    renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0); renderer.setRenderTarget(SH.rt); SH.rt.scissorTest = false; SH.rt.viewport.set(0, 0, SH.rt.width, SH.rt.height); renderer.setRenderTarget(SH.rt); renderer.clear(); renderer.autoClear = false; SH.rt.scissorTest = true;
    jobs.forEach((j, i) => { const s = SH.slots[i], U = s.m.material.uniforms, gs = [j.w.g]; if (j.w.ride && j.w.ride.visible) gs.push(j.w.ride);
      let r = .6, top = .5; SH.stage.children.length = 0;
      for (const g of gs) { if (j.w.fresh !== now) g.updateMatrixWorld(true); const P = proxies(g, now), up = g.position.y - j.p.y; r = Math.max(r, P.r); top = Math.max(top, P.top + up); for (const q of P.list) if (seen(q.o)) { q.m.matrixWorld.copy(q.o.matrixWorld); if (q.o.isInstancedMesh) q.m.count = q.o.count; q.m.parent = SH.stage; SH.stage.children.push(q.m); } } j.w.fresh = now;
      const gy = floorY(Z, j.p.x, j.p.z) + .02, base = j.p.y - gy; C3.set(j.p.x, j.p.y + top / 2, j.p.z);
      if (j.sun) L3.copy(C3).addScaledVector(Z.sunDir, SUN_D); else L3.set(j.l.x, gy + j.l.h + .25, j.l.z);
      const D = Math.max(.5, L3.distanceTo(C3)), R = Math.hypot(r, top / 2) * 1.03, c = SH.cam; c.fov = clamp(Math.atan(R / Math.sqrt(Math.max(.15, D * D - R * R))) * 360 / PI, 6, 128); c.near = Math.max(.05, D - R * 1.6); c.far = D + R * 2;
      c.position.copy(L3); c.up.set(0, 1, 0); if (Math.hypot(L3.x - C3.x, L3.z - C3.z) < .2) c.up.set(0, 0, 1); c.lookAt(C3); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      SH.rt.viewport.set(s.x, s.y, TILE, TILE); SH.rt.scissor.set(s.x, s.y, TILE, TILE); renderer.setRenderTarget(SH.rt); renderer.render(SH.stage, c);
      // the patch of ground the shadow can reach
      let dx = j.p.x - L3.x, dz = j.p.z - L3.z; const d = Math.hypot(dx, dz) || 1e-4; dx /= d; dz /= d; const H = L3.y - gy, ht = Math.min(H - .7, base + top), m = H / (H - ht), x0 = Math.max(-1.5 * r, d - r * 1.3) - d, x1 = Math.min(j.sun ? 7 : 9, (d + r) * m - d + .4), wd = r * m * 1.12 + .2, a = s.m.geometry.attributes.position.array;
      [[x0, -1], [x1, -1], [x0, 1], [x1, 1]].forEach(([u, v], q) => { a[q * 3] = j.p.x + dx * u - dz * wd * v; a[q * 3 + 2] = j.p.z + dz * u + dx * wd * v; });
      let top2 = gy; for (let q = 0; q < 4; q++) top2 = Math.max(top2, floorY(Z, a[q * 3], a[q * 3 + 2]) + .02); for (let q = 0; q < 6; q++) { const u = x0 + (x1 - x0) * q / 5; top2 = Math.max(top2, floorY(Z, j.p.x + dx * u, j.p.z + dz * u) + .02); } for (let q = 0; q < 4; q++) a[q * 3 + 1] = Math.min(top2, gy + .12); // over the edge of the next path too
       s.m.geometry.attributes.position.needsUpdate = true;
      U.uM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.uL.value.copy(L3); U.uF.value = c.projectionMatrix.elements[5]; U.uA.value = j.a; if (j.sun) U.uR.value.set(.25, 90, 99); else U.uR.value.set(.34, 5.5, 13); s.m.visible = true; });
    SH.stage.children.length = 0; renderer.setRenderTarget(rt0); renderer.setClearColor(cc, ca); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sa;
  }
  for (let i = jobs.length; i < SH.slots.length; i++) SH.slots[i].m.visible = false;

  /* the nearest lamp really shines on your kitty (this is the fireworks' light, free between shows) */
  const me = who.find(w => w.me);
  if (light && me) { let a = null, b = null; for (const l of lamps) { const d = Math.hypot(l.x - me.g.position.x, l.z - me.g.position.z); if (!a || d < a.d) { b = a; a = { l, d }; } else if (!b || d < b.d) b = { l, d }; }
    const f = a ? k * clamp((9 - a.d) / 4, 0, 1) * clamp((b ? b.d - a.d : 9) / 1.2, 0, 1) : 0; light.distance = 13; light.color.set('#ffd6a0'); if (f > 0) light.position.set(a.l.x, a.l.h + .1, a.l.z); light.intensity += (6.5 * f - light.intensity) * Math.min(1, dt * 5); }
}

/* ---------- a phone that can't keep up drops the sun's shadow map and gets the light version instead ---------- */
const FPS = { t: 0, n: 0, bad: 0 };
export function watchSpeed(raw, Z) {
  if (SH.lite || CTX.q === 'high' || !Z || !Z.sun) return; if (raw > .5) { FPS.t = FPS.n = 0; return; } // the tab was away
  FPS.t += raw; FPS.n++; if (FPS.t < 6) return; const fps = FPS.n / FPS.t; FPS.t = FPS.n = 0; FPS.bad = fps < 22 ? FPS.bad + 1 : 0;
  if (FPS.bad >= 2) { SH.lite = true; Z.sun.castShadow = false; }
}
