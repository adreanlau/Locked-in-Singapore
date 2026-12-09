// Winter snow that settles ON things instead of a white sheet over them:
// - every lit material in the town gets a little shader patch that whitens surfaces facing up
//   (ground, paths, roofs, tree tops, benches), grows in patches as winter starts and sparkles;
// - paw prints follow everyone who walks in it and slowly fill back in.
import { THREE } from './core.js';

export const SNOWU = { uSnow: { value: 0 }, uSnowL: { value: 1 } };

const V_HEAD = 'varying vec3 vSnW; varying vec3 vSnN;\n';
const V_BODY = `
#ifdef USE_INSTANCING
  vec4 snw = modelMatrix * instanceMatrix * vec4(transformed, 1.);
#else
  vec4 snw = modelMatrix * vec4(transformed, 1.);
#endif
  vSnW = snw.xyz; vSnN = normalize((vec4(transformedNormal, 0.) * viewMatrix).xyz);`;
const F_HEAD = `uniform float uSnow, uSnowL, uSnowCov; varying vec3 vSnW; varying vec3 vSnN;
float snH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float snN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(snH(i), snH(i + vec2(1, 0)), f.x), mix(snH(i + vec2(0, 1)), snH(i + vec2(1, 1)), f.x), f.y); }
`;
const F_COVER = `
  float snK = 0.;
  if (uSnow > .001) {
    vec2 sp = vSnW.xz;
    float n1 = snN(sp * .16), n2 = snN(sp * .85 + 7.3), n3 = snN(sp * 3.1 + 1.7);
    float up = normalize(vSnN).y;
    float grow = clamp(uSnow * 1.4 - n1 * .4, 0., 1.);       // patches first, then a full blanket
    snK = smoothstep(.38, .66, up + (n2 - .5) * .22) * smoothstep(0., .35, grow) * uSnowCov;
    // wind-blown drifts: fake the slope of a soft height field and light it from one side
    float d0 = snN(sp * .23) * .7 + snN(sp * .61 + 3.1) * .3;
    float dx = snN((sp + vec2(.12, 0.)) * .23) * .7 + snN((sp + vec2(.12, 0.)) * .61 + 3.1) * .3;
    float dz = snN((sp + vec2(0., .12)) * .23) * .7 + snN((sp + vec2(0., .12)) * .61 + 3.1) * .3;
    float sh = clamp(((dx - d0) * .8 + (dz - d0) * .6) / .12 * 1.6, -1., 1.);
    float fine = (n3 - .5) * .05 + (snN(sp * 14.) - .5) * .035 * smoothstep(25., 6., length(vViewPosition));
    vec3 snC = vec3(.9, .92, .97) * (.86 + sh * .17 + fine * 1.4);
    snC = mix(snC, vec3(.64, .73, .94), smoothstep(.58, .12, d0) * .5);   // blue in the hollows
    snC = mix(snC, vec3(1.), smoothstep(.6, .9, d0) * .25);              // bright crests
    diffuseColor.rgb = mix(diffuseColor.rgb, snC, snK);
  }`;
const F_ROUGH = '\n  roughnessFactor = mix(roughnessFactor, .82, snK);';
const F_METAL = '\n  metalnessFactor = mix(metalnessFactor, 0., snK);';
const F_SPARK = `
  totalEmissiveRadiance += vec3(.5, .56, .85) * snK * .07 * clamp((1. - uSnowL) / .65, 0., 1.);  // snow glows a little under the moon
  if (snK > .01) {
    vec2 sq = vSnW.xz * 11.; vec2 cell = floor(sq); float h = snH(cell);
    float g = fract(h * 73.1 + dot(normalize(vViewPosition), vec3(5.3, 3.1, 4.7)) * 1.7);
    float sp = smoothstep(.955, 1., g) * step(.45, h) * smoothstep(.32, .05, length(fract(sq) - .5));
    sp *= smoothstep(28., 6., length(vViewPosition));
    totalEmissiveRadiance += vec3(.9, .95, 1.) * sp * snK * 2.2 * uSnowL;
  }`;

const OWN = m => Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile');
function okMat(m) {
  if (!m || m.userData.noSnow || m.userData.snowy) return false;
  if (!(m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return false;
  if (OWN(m)) return false;                                     // water, fur… already custom
  if (m.transparent && m.opacity < .95) return false;           // glass, domes
  if (m.emissiveMap || (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) * (m.emissiveIntensity ?? 1) > .15)) return false; // glowing signs, lamps
  return true;
}
function patch(m, cov) {
  m.userData.snowy = true;
  m.onBeforeCompile = sh => {
    sh.uniforms.uSnow = SNOWU.uSnow; sh.uniforms.uSnowL = SNOWU.uSnowL; sh.uniforms.uSnowCov = { value: cov };
    sh.vertexShader = V_HEAD + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + V_BODY);
    sh.fragmentShader = F_HEAD + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>' + F_COVER)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + F_ROUGH)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + F_METAL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + F_SPARK);
  };
  m.customProgramCacheKey = () => 'snow1';
  m.needsUpdate = true;
}
// skip: objects (and everything under them) flagged userData.noSnow — avatars, cats, the snowman…
export function snowify(root) {
  const walk = o => {
    if (o.userData.noSnow) return;
    if (o.isMesh || o.isInstancedMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (okMat(m)) patch(m, o.userData.snowCov ?? 1);
    for (const c of o.children) walk(c);
  };
  walk(root);
}

/* ---------------- paw prints ---------------- */
function pawTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  // toes at the bottom of the canvas = the walking direction once laid flat
  const pads = [[64, 46, 26, 22], [30, 82, 11, 14], [50, 96, 11, 14], [78, 96, 11, 14], [98, 82, 11, 14]];
  for (const [x, y, rx, ry] of pads) {     // bright rim where the snow got pushed up
    g.save(); g.translate(x, y - 3); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, rx * .7, 0, 0, rx * 1.45);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx * 1.45, 0, 7); g.fill(); g.restore();
  }
  for (const [x, y, rx, ry] of pads) {     // the pressed-in dip: blue shade, darkest on the far wall
    g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, rx * .25, 0, 0, 0, rx);
    gr.addColorStop(0, 'rgba(140,160,212,.9)'); gr.addColorStop(.6, 'rgba(104,126,188,.95)'); gr.addColorStop(1, 'rgba(130,150,206,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const PV = `attribute float aT; uniform float uT, uSnow; varying vec2 vUv; varying float vA;
void main(){ vUv = uv; float age = uT - aT; vA = clamp(1. - age / 50., 0., 1.) * smoothstep(-.01, .12, age) * smoothstep(.25, .6, uSnow);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;
const PF = `uniform sampler2D uMap; uniform float uL; varying vec2 vUv; varying float vA;
void main(){ vec4 t = texture2D(uMap, vUv); float a = t.a * vA; if (a < .01) discard; gl_FragColor = vec4(t.rgb * uL, a); }`;

export function makePrints(Z, n = 420) {
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const aT = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(-999), 1); aT.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', aT);
  const mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { uMap: { value: pawTex() }, uT: { value: 0 }, uSnow: SNOWU.uSnow, uL: { value: 1 } } });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.renderOrder = 2; im.userData.noSnow = true;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, zero);
  Z.group.add(im);
  return { im, aT, mat, n, i: 0, t: 0, who: new Map(), m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
}
// height of the ground overlay (paths, plazas) at x,z so a print sits on top of it
function groundY(Z, x, z) {
  let y = 0;
  for (const p of Z.paths || []) { if (p.y == null) continue; const c = Math.cos(-p.ry), s = Math.sin(-p.ry), dx = x - p.x, dz = z - p.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < p.w / 2 && Math.abs(lz) < p.d / 2) y = Math.max(y, p.y); }
  for (const d of Z.discs || []) if (Math.hypot(x - d.x, z - d.z) < d.r) y = Math.max(y, d.y);
  return y;
}
const onWater = (Z, x, z) => (Z.wet || []).some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
// call every frame for each walker; drops alternating prints every stride. Returns true on a new print.
export function trackFeet(Z, key, x, z, ry, grounded, size = .24) {
  const P = Z.prints; if (!P || SNOWU.uSnow.value < .3) return false;
  let w = P.who.get(key); if (!w) { w = { x, z, side: 1 }; P.who.set(key, w); return false; }
  const d = Math.hypot(x - w.x, z - w.z);
  if (!grounded || d > 3) { w.x = x; w.z = z; return false; }
  if (d < size * 1.9) return false;
  const hx = (x - w.x) / d, hz = (z - w.z) / d; w.x = x; w.z = z; w.side = -w.side;
  if (onWater(Z, x, z)) return false;
  const yaw = Math.atan2(hx, hz), px = x + hz * w.side * size * .48, pz = z - hx * w.side * size * .48;
  P.q.setFromAxisAngle(P.up, yaw); P.v.set(px, groundY(Z, px, pz) + .006, pz); P.s.set(size, 1, size * 1.12);
  P.im.setMatrixAt(P.i, P.m4.compose(P.v, P.q, P.s)); P.aT.array[P.i] = P.t;
  P.im.instanceMatrix.addUpdateRange(P.i * 16, 16); P.aT.addUpdateRange(P.i, 1);
  P.im.instanceMatrix.needsUpdate = true; P.aT.needsUpdate = true;
  P.i = (P.i + 1) % P.n;
  return true;
}
export function updatePrints(Z, dt, light) {
  const P = Z.prints; if (!P) return; P.t += dt; P.mat.uniforms.uT.value = P.t; P.mat.uniforms.uL.value = .22 + .78 * light;
  P.im.visible = SNOWU.uSnow.value > .25;
}
