// Winter snow that settles ON things instead of a white sheet over them:
// - every lit material in the town gets a little shader patch that whitens surfaces facing up
//   (ground, paths, roofs, tree tops, benches), grows in patches as winter starts and sparkles;
// - paw prints follow everyone who walks in it and slowly fill back in.
import { THREE } from './core.js';

export const SNOWU = { uSnow: { value: 0 }, uSnowL: { value: 1 } };

// trees, bushes and parasols (userData.fade): whatever hangs right in front of the camera, or between it and your kitty,
// turns see-through. The camera itself stays where you put it.
export const FADEU = { uEye: { value: new THREE.Vector3() }, uFade: { value: 0 } };
const F_FADE = `
  if (uFade > .5) {
    vec3 fa = uEye - cameraPosition, fb = vSnW - cameraPosition; float fl = dot(fa, fa), ft = dot(fb, fa) / max(fl, .01);
    float fd = length(fb - fa * clamp(ft, 0., 1.)), fr = mix(1.8, .8, clamp(ft, 0., 1.));
    float fk = max(smoothstep(fr * .62, fr, fd), smoothstep(.8, .95, ft));
    if (fk < .996 && fk <= fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))))) discard;
  }`;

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
// always on: break up ground textures with big soft colour patches (so tiling never shows) and darken
// the foot of every wall a little where it meets the ground, like real contact shadow
const F_REAL = `
  {
    float upR = normalize(vSnN).y;
    if (upR > .75 && vSnW.y < .45) {
      float mc = snN(vSnW.xz * .035) * .6 + snN(vSnW.xz * .11 + 4.7) * .4;
      diffuseColor.rgb *= .88 + mc * .22;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.07, 1.03, .88), smoothstep(.55, .85, mc) * .5);
    } else if (abs(upR) < .5) {
      diffuseColor.rgb *= mix(.74, 1., smoothstep(0., .9, vSnW.y));
    }
  }`;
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
  if (OWN(m) && !m.userData.pre) return false;                 // water, fur… already custom (Blender ground keeps its own step)
  if (m.transparent && m.opacity < .95) return false;           // glass, domes
  if (m.emissiveMap || (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) * (m.emissiveIntensity ?? 1) > .15)) return false; // glowing signs, lamps
  return true;
}
function patch(m, cov) {
  m.userData.snowy = true; const pre = m.userData.pre, fade = !!m.userData.fade, key = 'snow2' + (fade ? 'f' : '') + (m.userData.preKey || '');
  m.onBeforeCompile = sh => {
    if (pre) pre(sh);
    sh.uniforms.uSnow = SNOWU.uSnow; sh.uniforms.uSnowL = SNOWU.uSnowL; sh.uniforms.uSnowCov = { value: cov }; if (fade) Object.assign(sh.uniforms, FADEU);
    sh.vertexShader = V_HEAD + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>' + V_BODY);
    sh.fragmentShader = F_HEAD + (fade ? 'uniform vec3 uEye; uniform float uFade;\n' : '') + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>' + (fade ? F_FADE : '') + F_REAL + F_COVER)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + F_ROUGH)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + F_METAL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + F_SPARK);
  };
  m.customProgramCacheKey = () => key;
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
// SAND: the same print pressed into dry beach sand: warm brown dips, a pale crumbly rim
const PAL = { snow: ['rgba(255,255,255,.45)', 'rgba(132,146,178,.7)', 'rgba(196,206,228,.55)', 'rgba(92,104,140,.45)'], sand: ['rgba(255,248,228,.7)', 'rgba(150,108,62,.85)', 'rgba(186,148,98,.7)', 'rgba(98,68,36,.7)'] };
function pawTex(kind = 'snow') {
  const [cLip, cDip, cFloor, cWall] = PAL[kind];
  // a real cat print pressed into snow: soft grey-blue dips with uneven edges, a little lighter on the
  // floor of each dip, a shadow on the far wall and a faint bright lip where snow got pushed up
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const pads = [[64, 44, 24, 20], [33, 84, 10, 12.5], [52, 97, 10, 12.5], [76, 97, 10, 12.5], [95, 84, 10, 12.5]];
  const blob = (x, y, rx, ry, rough) => { g.beginPath(); for (let k = 0; k <= 28; k++) { const a = k / 28 * PI2, w = 1 + (Math.sin(a * 3 + x) * .5 + Math.sin(a * 5 + y) * .5) * rough; g.lineTo(x + Math.cos(a) * rx * w, y + Math.sin(a) * ry * w); } g.closePath(); };
  for (const [x, y, rx, ry] of pads) { blob(x, y - 3, rx * 1.35, ry * 1.35, .06); g.fillStyle = cLip; g.fill(); }        // pushed-up lip
  for (const [x, y, rx, ry] of pads) { blob(x, y, rx, ry, .08); g.fillStyle = cDip; g.fill(); }                          // the dip
  for (const [x, y, rx, ry] of pads) { blob(x, y + ry * .2, rx * .62, ry * .55, .05); g.fillStyle = cFloor; g.fill(); }    // packed floor, catching light
  for (const [x, y, rx, ry] of pads) { g.save(); blob(x, y, rx, ry, .08); g.clip(); g.fillStyle = cWall; g.fillRect(x - rx * 1.5, y - ry * 1.6, rx * 3, ry * .8); g.restore(); } // shadowed far wall
  // soften every edge (scale down and back up: works on every browser, unlike canvas filters)
  const s2 = document.createElement('canvas'); s2.width = s2.height = 52; const g2 = s2.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, 52, 52);
  g.clearRect(0, 0, 128, 128); g.imageSmoothingQuality = 'high'; g.drawImage(s2, 0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const PI2 = Math.PI * 2;
// prints stay crisp for a few seconds, then blur, shrink and fade as snow fills them in (faster while it snows hard)
const PV = `attribute float aT; uniform float uT, uSnow, uLife; varying vec2 vUv; varying float vA, vB;
void main(){ float age = max(0., uT - aT), k = clamp(age / uLife, 0., 1.);
  vA = (1. - smoothstep(.2, 1., k)) * smoothstep(0., .1, uT - aT) * smoothstep(.25, .6, uSnow); vB = k * 2.;
  vUv = (uv - .5) * (1. + k * .25) + .5;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;
const PF = `uniform sampler2D uMap; uniform float uL; varying vec2 vUv; varying float vA, vB;
void main(){ vec4 t = texture2D(uMap, vUv, vB); float a = t.a * vA * smoothstep(.5, .36, length(vUv - .5)); if (a < .01) discard; gl_FragColor = vec4(t.rgb * mix(vec3(1.25, 1.4, 2.2) * uL, vec3(1.), uL * uL), a); }`; // moonlit blue at night, not black

// kind 'snow': prints in settled snow; 'sand': prints on a beach (they fade as snow covers the sand)
export function makePrints(Z, n = 420, kind = 'snow') {
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const aT = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(-999), 1); aT.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', aT);
  const mat = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { uMap: { value: pawTex(kind) }, uT: { value: 0 }, uSnow: kind === 'sand' ? { value: 1 } : SNOWU.uSnow, uL: { value: 1 }, uLife: { value: 25 } } });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.renderOrder = 2; im.userData.noSnow = true;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, zero);
  Z.group.add(im);
  return { kind, im, aT, mat, n, i: 0, t: 0, who: new Map(), m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
}
// height of the ground overlay (paths, plazas) at x,z so a print sits on top of it
export function groundY(Z, x, z) {
  let y = 0;
  for (const p of Z.paths || []) { if (p.y == null) continue; const c = Math.cos(-p.ry), s = Math.sin(-p.ry), dx = x - p.x, dz = z - p.z, lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < p.w / 2 && Math.abs(lz) < p.d / 2) y = Math.max(y, p.y); }
  for (const d of Z.discs || []) if (Math.hypot(x - d.x, z - d.z) < d.r) y = Math.max(y, d.y);
  return Z.deckY ? Math.max(y, Z.deckY(x, z)) : y;
}
// things that lie flat on the ground (mats, towels, chalk drawings, paw prints): just above whatever floor is under them.
// Z.lay: [{ m, x, z, r, disc }], in the order they are stacked; disc: the floor entry the thing itself made
export function layDown(Z) {
  for (const L of Z.lay || []) { L.m.updateWorldMatrix(true, false); const w = new THREE.Vector3().setFromMatrixPosition(L.m.matrixWorld), x = L.x ?? w.x, z = L.z ?? w.z; let y = 0; if (L.disc) L.disc.y = 0;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 10) y = Math.max(y, groundY(Z, x + i / 3 * L.r, z + j / 3 * L.r));
    y = Math.max(y + .008, .03); L.m.position.y += y - w.y; if (L.disc) L.disc.y = y; }
}
export const onWater = (Z, x, z) => !(Z.deckY && Z.deckY(x, z)) && (Z.wet || []).some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
// Z.sand: beach rectangles [x0, x1, z0, z1, wetZ]: past wetZ the sand is damp and the sea washes prints away sooner
const onSand = (Z, x, z) => (Z.sand || []).find(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
// call every frame for each walker; drops alternating prints every stride.
// Returns 'snow' or 'sand' when it leaves a new print (so the caller can kick up a puff), else false.
export function trackFeet(Z, key, x, z, ry, grounded, size = .24) {
  if (Z.dry && Math.hypot(x - Z.dry[0], z - Z.dry[1]) < Z.dry[2]) return false; // indoors: no prints
  const snowy = SNOWU.uSnow.value >= .3, sand = !snowy && onSand(Z, x, z);
  const P = snowy ? Z.prints : sand ? Z.sandPrints : null; if (!P) return false;
  let w = P.who.get(key); if (!w) { w = { x, z, side: 1 }; P.who.set(key, w); return false; }
  const d = Math.hypot(x - w.x, z - w.z);
  if (!grounded || d > 3) { w.x = x; w.z = z; return false; }
  if (d < size * 1.9) return false;
  const hx = (x - w.x) / d, hz = (z - w.z) / d; w.x = x; w.z = z; w.side = -w.side;
  if (onWater(Z, x, z)) return false;
  const yaw = Math.atan2(hx, hz), px = x + hz * w.side * size * .48, pz = z - hx * w.side * size * .48;
  P.q.setFromAxisAngle(P.up, yaw); P.v.set(px, groundY(Z, px, pz) + .006, pz); const k = sand ? 1.3 : 1; P.s.set(size * k, 1, size * 1.12 * k);
  // damp sand by the water: the waves smooth the prints out about twice as fast
  P.im.setMatrixAt(P.i, P.m4.compose(P.v, P.q, P.s)); P.aT.array[P.i] = P.t - (sand && sand[4] != null && z > sand[4] ? P.mat.uniforms.uLife.value * .45 : 0);
  P.im.instanceMatrix.addUpdateRange(P.i * 16, 16); P.aT.addUpdateRange(P.i, 1);
  P.im.instanceMatrix.needsUpdate = true; P.aT.needsUpdate = true;
  P.i = (P.i + 1) % P.n;
  return P.kind;
}
/* ---------------- scooter tracks ---------------- */
// one picture, two halves: left = a tyre groove with tread bars, right = the smooth thin groove of a sleigh runner.
// It tiles along its length, so the strips laid end to end join up into one long unbroken track.
function trackTex(kind = 'snow') {
  const [cLip, , cFloor, cWall] = PAL[kind], W = 128, H = 128, cDip = kind === 'sand' ? 'rgba(160,118,70,.75)' : 'rgba(138,152,188,.72)';
  const c = document.createElement('canvas'); c.width = W; c.height = H * 3; const g = c.getContext('2d');   // drawn 3 tall and the middle kept, so the blur wraps cleanly
  const wob = (y, k) => Math.sin(y * .09 + k) * 1.2 + Math.sin(y * .23 + k * 2) * .7;                        // edges are never ruler-straight
  const band = (cx, hw, col, k) => { g.beginPath(); for (let y = 0; y <= H * 3; y += 4) g.lineTo(cx - hw + wob(y, k), y); for (let y = H * 3; y >= 0; y -= 4) g.lineTo(cx + hw + wob(y, k + 3), y); g.closePath(); g.fillStyle = col; g.fill(); };
  // tyre: pushed-up lips, the dip, a shadowed wall, then the tread blocks pressed into the floor
  band(32, 25, cLip, 0); band(32, 17, cDip, 1);
  g.save(); band(32, 17, '#0000', 1); g.clip(); g.fillStyle = cWall; g.fillRect(14, 0, 8, H * 3); g.restore();
  g.fillStyle = cFloor; for (let y = 0; y < H * 3; y += 16) { g.beginPath(); g.moveTo(19, y); g.lineTo(32, y + 6); g.lineTo(45, y); g.lineTo(45, y + 5); g.lineTo(32, y + 11); g.lineTo(19, y + 5); g.closePath(); g.fill(); }
  // runner: a narrow, smooth, polished groove with a thin bright line where the metal packed the snow
  band(96, 15, cLip, 5); band(96, 9, cDip, 6);
  g.save(); band(96, 9, '#0000', 6); g.clip(); g.fillStyle = cWall; g.fillRect(86, 0, 5, H * 3); g.restore();
  g.fillStyle = cFloor; g.fillRect(96, 0, 3, H * 3);
  const s2 = document.createElement('canvas'); s2.width = 52; s2.height = 156; const g2 = s2.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(c, 0, 0, 52, 156);
  const o = document.createElement('canvas'); o.width = W; o.height = H; const go = o.getContext('2d'); go.imageSmoothingQuality = 'high'; go.drawImage(s2, 0, 52, 52, 52, 0, 0, W, H);
  const t = new THREE.CanvasTexture(o); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const TV = `attribute float aT, aK; uniform float uT, uSnow, uLife; varying vec2 vUv; varying float vA, vB;
void main(){ float age = max(0., uT - aT), k = clamp(age / uLife, 0., 1.);
  vA = (1. - smoothstep(.25, 1., k)) * smoothstep(0., .05, uT - aT) * smoothstep(.25, .6, uSnow); vB = k * 2.;
  vUv = vec2(.5 + (uv.x - .5) * (1. + k * .3), uv.y) * vec2(.5, 1.) + vec2(aK * .5, 0.);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`;
const TF = `uniform sampler2D uMap; uniform float uL; varying vec2 vUv; varying float vA, vB;
void main(){ vec4 t = texture2D(uMap, vUv, vB); float a = t.a * vA; if (a < .01) discard; gl_FragColor = vec4(t.rgb * mix(vec3(1.25, 1.4, 2.2) * uL, vec3(1.), uL * uL), a); }`; // moonlit blue at night, not black
export function makeTracks(Z, n = 1000, kind = 'snow') {
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  const aT = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(-999), 1), aK = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
  aT.setUsage(THREE.DynamicDrawUsage); aK.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aT', aT); geo.setAttribute('aK', aK);
  const mat = new THREE.ShaderMaterial({ vertexShader: TV, fragmentShader: TF, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    uniforms: { uMap: { value: trackTex(kind) }, uT: { value: 0 }, uSnow: kind === 'sand' ? { value: 1 } : SNOWU.uSnow, uL: { value: 1 }, uLife: { value: 25 } } });
  const im = new THREE.InstancedMesh(geo, mat, n); im.frustumCulled = false; im.renderOrder = 2; im.userData.noSnow = true;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) im.setMatrixAt(i, zero);
  Z.group.add(im);
  return { kind, im, aT, aK, mat, n, i: 0, t: 0, who: new Map(), m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) };
}
// where each ride touches the ground, in its own space (x across, z forward): two wheels in a line
// (the back wheel cuts inside the front one on a turn, like a real scooter), a sleigh's two runners,
// or the one wide smooth groove that floating rides (saucer, jellyfish) blow into the snow
const CONTACT = { wheel: [[0, .5, 0, .15], [0, -.48, 0, .15]], runner: [[-.2, -.05, 1, .075], [.2, -.05, 1, .075]], glide: [[0, 0, 1, .3]] };
// call every frame for each rider. marks: 'wheel' | 'runner' | 'glide'.
// Returns 'snow' or 'sand' when it lays a new piece of track (for a little spray), else false.
export function trackRide(Z, key, x, z, ry, marks, grounded) {
  const pts = CONTACT[marks]; if (!pts) return false;
  if (Z.dry && Math.hypot(x - Z.dry[0], z - Z.dry[1]) < Z.dry[2]) return false;
  const snowy = SNOWU.uSnow.value >= .3, sand = !snowy && onSand(Z, x, z);
  const P = snowy ? Z.tracks : sand ? Z.sandTracks : null; if (!P) return false;
  const fx = Math.sin(ry), fz = Math.cos(ry); let out = false;
  let W = P.who.get(key); if (!W || W.marks !== marks) { W = { marks, at: pts.map(() => null) }; P.who.set(key, W); }
  for (let j = 0; j < pts.length; j++) {
    const [ox, oz, k, wd] = pts[j], px = x + fz * ox + fx * oz, pz = z - fx * ox + fz * oz, L = W.at[j];
    if (!L) { W.at[j] = { x: px, z: pz }; continue; }
    const dx = px - L.x, dz = pz - L.z, d = Math.hypot(dx, dz);
    if (!grounded || d > 3 || onWater(Z, px, pz)) { L.x = px; L.z = pz; continue; }
    if (d < .22) continue;
    const cx = (px + L.x) / 2, cz = (pz + L.z) / 2; L.x = px; L.z = pz;
    P.q.setFromAxisAngle(P.up, Math.atan2(dx, dz)); P.v.set(cx, groundY(Z, cx, cz) + .007, cz); P.s.set(wd * (sand ? 1.15 : 1), 1, d + .02);
    P.im.setMatrixAt(P.i, P.m4.compose(P.v, P.q, P.s)); P.aK.array[P.i] = k;
    P.aT.array[P.i] = P.t - (sand && sand[4] != null && cz > sand[4] ? P.mat.uniforms.uLife.value * .45 : 0);
    P.im.instanceMatrix.addUpdateRange(P.i * 16, 16); P.aT.addUpdateRange(P.i, 1); P.aK.addUpdateRange(P.i, 1);
    P.im.instanceMatrix.needsUpdate = true; P.aT.needsUpdate = true; P.aK.needsUpdate = true;
    P.i = (P.i + 1) % P.n; out = P.kind;
  }
  return out;
}
export function updatePrints(Z, dt, light, snowing = 0) {
  for (const [T, sn] of [[Z.tracks, 1], [Z.sandTracks, 0]]) if (T) { T.t += dt; T.mat.uniforms.uT.value = T.t; T.mat.uniforms.uLife.value = sn ? 30 - snowing * 12 : 32; T.mat.uniforms.uL.value = (sn ? .22 : .3) + (sn ? .78 : .7) * light;
    if (sn) T.im.visible = SNOWU.uSnow.value > .25; else { T.mat.uniforms.uSnow.value = 1 - SNOWU.uSnow.value; T.im.visible = SNOWU.uSnow.value < .7; } }
  const P = Z.prints; if (P) { P.t += dt; P.mat.uniforms.uT.value = P.t; P.mat.uniforms.uLife.value = 28 - snowing * 12; P.mat.uniforms.uL.value = .22 + .78 * light;
  P.im.visible = SNOWU.uSnow.value > .25; }
  // beach prints last about half a minute, and disappear under settling snow
  const Q = Z.sandPrints; if (Q) { Q.t += dt; Q.mat.uniforms.uT.value = Q.t; Q.mat.uniforms.uLife.value = 32; Q.mat.uniforms.uL.value = .3 + .7 * light; Q.mat.uniforms.uSnow.value = 1 - SNOWU.uSnow.value; Q.im.visible = SNOWU.uSnow.value < .7; }
}
