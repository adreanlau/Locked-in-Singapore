// Day, night and weather. Everything comes from the clock, so every player sees the same sky:
// a day lasts 24 real minutes, and the weather runs in a 90-minute cycle that starts with a
// 35-minute winter (snow, a white ground, the snowman) followed by tropical spells of sun or rain.
import { shootingStars } from './shooting.js';
import { THREE, CTX, clamp } from './core.js';
import * as P from './tex.js';
import { SNOWU, snowify, makePrints, makeTracks, updatePrints } from './snow.js';

const MIN = 60000, DAYLEN = 24 * MIN, CYCLE = 90 * MIN, WINTER = 35 * MIN, SLOT = 11 * MIN;
const hash = n => { let x = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); x ^= x >>> 15; x = Math.imul(x, 0x165667b1); return ((x ^ x >>> 13) >>> 0) / 4294967296; };
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// testing / showing off: ?wx=snow|rain|clear and ?tod=day|dusk|night
export const WX = { force: {} };
try { const q = new URLSearchParams(location.search); const w = q.get('wx'), t = q.get('tod'); if (['snow', 'rain', 'clear', 'rainbow'].includes(w)) WX.force.wx = w; if (['day', 'dusk', 'night'].includes(t)) WX.force.tod = t; } catch (e) { }

// light: 0 = night, .5 = sunset/sunrise, 1 = day
function lightAt(tod) {
  if (tod < .2 || tod >= .82) return 0;
  if (tod < .28) return (tod - .2) / .08;
  if (tod < .74) return 1;
  return 1 - (tod - .74) / .08;
}
export function condAt(now = Date.now()) {
  const tod = ((now / DAYLEN) + .45) % 1;
  let light = lightAt(tod);
  if (WX.force.tod) light = { day: 1, dusk: .5, night: 0 }[WX.force.tod];
  const c = ((now % CYCLE) + CYCLE) % CYCLE, cyc = Math.floor(now / CYCLE);
  let winter = c < WINTER, snow = 0, rain = 0, ground = 0;
  // snow falls the whole winter (heavier in waves), the ground whitens over 3 minutes and melts over 2 after
  if (winter) snow = sm(0, 40000, c) * sm(WINTER, WINTER - 40000, c) * (.65 + .35 * Math.sin(c / 50000));
  ground = winter ? sm(0, 3 * MIN, c) : sm(WINTER + 2 * MIN, WINTER, c);
  // a rainbow shows up as a shower clears (if the sun is out), and fades away over the next few minutes
  let bow = 0;
  if (!winter) { const k = c - WINTER, si = Math.floor(k / SLOT), u = k - si * SLOT, wet = j => j >= 0 && WINTER + (j + 1) * SLOT <= CYCLE && hash(cyc * 31 + j) < .45;
    if (wet(si)) { rain = sm(0, 30000, u) * sm(SLOT, SLOT - 30000, u); if (!wet(si + 1)) bow = sm(SLOT - 50000, SLOT - 5000, u); }
    else if (wet(si - 1)) bow = sm(5 * MIN, 2.5 * MIN, u); }
  if (WX.force.wx) { winter = WX.force.wx === 'snow'; snow = winter ? .9 : 0; ground = winter ? 1 : 0; rain = WX.force.wx === 'rain' ? 1 : 0; bow = WX.force.wx === 'rainbow' ? 1 : 0; }
  bow *= sm(.55, .95, light);
  const night = light < .35;
  const cond = winter ? 'snow' : rain > .3 ? 'rain' : night ? 'night' : 'day';
  const phase = light >= 1 ? 'day' : light <= 0 ? 'night' : (tod < .5 ? 'dawn' : 'dusk');
  return { tod, light, winter, snow, rain, ground, night, cond, phase, bow };
}
export const COND_NAME = { day: 'Sunny day', night: 'Night', rain: 'Rainy', snow: 'Winter' };
export function condLabel(c) { return (c.winter ? 'Winter' : c.rain > .3 ? 'Rain' : '') + (c.winter || c.rain > .3 ? ' · ' : '') + ({ day: 'Day', night: 'Night', dawn: 'Sunrise', dusk: 'Sunset' }[c.phase]); }

// three skies: night, sunset, day (top, middle, horizon, hemisphere sky/ground/intensity, sun colour/intensity, fog, exposure, stars)
const PAL = {
  n: { top: '#101640', mid: '#2c2c70', hor: '#62509a', hs: '#8a90e0', hg: '#40305e', hi: .58, sc: '#b4c4ff', si: .45, fog: '#2a2858', exp: .68, st: 1 },
  s: { top: '#6a70d0', mid: '#e8a0cc', hor: '#ffd0b0', hs: '#ffd8e8', hg: '#c8a0c0', hi: .7, sc: '#ffb890', si: 1.3, fog: '#e8b8cc', exp: .8, st: .15 },
  d: { top: '#5ea6f0', mid: '#a6d4fa', hor: '#eef8ff', hs: '#eaf4ff', hg: '#f6dce6', hi: .8, sc: '#fff4e0', si: 1.8, fog: '#dceaf8', exp: .85, st: 0 }
};
const C = h => new THREE.Color(h), tmp = new THREE.Color();
const PC = {}; for (const k in PAL) { PC[k] = {}; for (const f in PAL[k]) PC[k][f] = typeof PAL[k][f] === 'string' ? C(PAL[k][f]) : PAL[k][f]; }
function palAt(light, f) { const a = light < .5 ? PC.n : PC.s, b = light < .5 ? PC.s : PC.d, t = light < .5 ? light * 2 : (light - .5) * 2; const x = a[f], y = b[f]; return x.isColor ? tmp.copy(x).lerp(y, t).clone() : x + (y - x) * t; }
const GREY = C('#8e96aa'), GREYN = C('#3c4058'), SNOWC = C('#dfe6f2'), SNOWN = C('#55608a');

const SKY_V = `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const SKY_F = `uniform vec3 uTop, uMid, uHor; uniform float uA; varying vec3 vP;
void main(){ float h = normalize(vP).y; vec3 c = mix(uHor, mix(uMid, uTop, smoothstep(.22, .75, h)), smoothstep(0., .22, h)); if (h < 0.) c = uHor * .94; gl_FragColor = vec4(c, uA); }`;
const PR_V = `uniform float uT, uSpd, uH, uR, uSize, uSnow; uniform vec3 uC; uniform vec4 uDry; attribute float aR; varying float vA;
void main(){
  vec3 p = position * vec3(2. * uR, uH, 2. * uR);
  p.y = mod(p.y - uT * uSpd * (.8 + .4 * aR), uH) + uC.y - uH * .45;
  p.x += uSnow * sin(uT * (.6 + aR) + aR * 40.) * .8; p.z += uSnow * cos(uT * (.5 + aR) + aR * 30.) * .8;
  p.xz = mod(p.xz - uC.xz + uR, 2. * uR) - uR + uC.xz;
  vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (.6 + .6 * aR) * 300. / max(1., -mv.z);
  vA = smoothstep(uR, uR * .6, length(p.xz - uC.xz));
  if (uDry.z > 0. && p.y < uDry.w && length(p.xz - uDry.xy) < uDry.z) vA = 0.; // under a roof (the Jewel)
}`;
const PR_F = `uniform float uA, uSnow; uniform vec3 uCol; varying float vA;
void main(){ vec2 q = gl_PointCoord - .5; float a;
  if (uSnow > .5) a = smoothstep(.5, .15, length(q));
  else a = smoothstep(.09, .0, abs(q.x)) * smoothstep(.5, .05, abs(q.y));
  a *= uA * vA; if (a < .01) discard; gl_FragColor = vec4(uCol, a); }`;

// Rainbow: drawn on a big sphere around the camera. Each pixel works out its angle from the point
// opposite the sun; the primary bow sits at 40.5-42.5 degrees (violet inside, red outside), a fainter
// secondary at 50-53 degrees with the colours reversed, the sky inside the bow a little brighter, and
// it all thins out toward the horizon. The sun used is a low virtual one so the arc stands up nicely.
const BOW_V = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BOW_F = `uniform vec3 uA; uniform float uK; varying vec3 vW;
vec3 spec(float t) { // 0 = violet .. 1 = red, slightly softened like real bands that overlap
  float h = .78 * (1. - t); vec3 c = clamp(abs(mod(h * 6. + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.);
  return mix(c, vec3(1.), .1);
}
void main(){
  vec3 d = normalize(vW - cameraPosition); float th = degrees(acos(clamp(dot(d, uA), -1., 1.)));
  float p = (th - 40.4) / 2.2, s = (th - 50.2) / 3.2;
  float a1 = smoothstep(-.12, .14, p) * smoothstep(1.14, .86, p) * .8, a2 = smoothstep(-.1, .16, s) * smoothstep(1.12, .84, s) * .3;
  float g = smoothstep(24., 40.4, th) * step(th, 40.6) * .08;                       // brighter sky inside the bow
  float a = a1 + a2 + g; if (a < .002) discard;
  vec3 col = (spec(clamp(p, 0., 1.)) * a1 + spec(clamp(1. - s, 0., 1.)) * a2 + vec3(1.) * g) / a;
  float h = smoothstep(-.01, .16, d.y) * (.55 + .45 * smoothstep(.0, .35, d.y));
  gl_FragColor = vec4(col, min(1., a) * uK * h);
}`;
function rainbow() {
  const m = new THREE.ShaderMaterial({ vertexShader: BOW_V, fragmentShader: BOW_F, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false,
    uniforms: { uA: { value: new THREE.Vector3(0, -.14, 1).normalize() }, uK: { value: 0 } } });
  const b = new THREE.Mesh(new THREE.SphereGeometry(455, 48, 24, 0, Math.PI * 2, 0, Math.PI * .56), m); b.renderOrder = -6; b.visible = false; b.frustumCulled = false; return b;
}
function precip(n, snow) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = Math.random() - .5; pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.random() - .5; r[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({ vertexShader: PR_V, fragmentShader: PR_F, transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uSpd: { value: snow ? 1.6 : 22 }, uH: { value: snow ? 22 : 26 }, uR: { value: snow ? 26 : 22 }, uSize: { value: snow ? .32 : .8 }, uSnow: { value: snow ? 1 : 0 }, uC: { value: new THREE.Vector3() }, uDry: { value: new THREE.Vector4() }, uA: { value: 0 }, uCol: { value: C(snow ? '#ffffff' : '#e4eeff') } } });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 20; p.visible = false; return p;
}
// Z.sky (zone sky), Z.stars, Z.hemi, Z.sun, Z.sunSpr come from world.js
export function initWeather(Z) {
  const hi = CTX.q === 'high';
  const ov = new THREE.Mesh(new THREE.SphereGeometry(476, 32, 16), new THREE.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { uTop: { value: C('#fff') }, uMid: { value: C('#fff') }, uHor: { value: C('#fff') }, uA: { value: .9 } } }));
  ov.renderOrder = -9; Z.group.add(ov);
  const bow = rainbow(); Z.group.add(bow);
  { const sd = Z.sunDir || new THREE.Vector3(0, .8, .6), az = Math.atan2(-sd.x, -sd.z), e = -.14; bow.material.uniforms.uA.value.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)); }
  const rain = precip(hi ? 2600 : 1300, false), snow = precip(hi ? 2400 : 1200, true); Z.group.add(rain, snow);
  if (Z.dry) for (const p of [rain, snow]) p.material.uniforms.uDry.value.set(...Z.dry);
  // snow settles on the town's own surfaces (avatars, cats and the snowman are left alone)
  for (const n of Z.npcs) n.av.g.userData.noSnow = true; for (const a of Z.showroom || []) a.g.userData.noSnow = true; if (Z.snowman) Z.snowman.g.userData.noSnow = true;
  snowify(Z.group); Z.prints = makePrints(Z, hi ? 520 : 360); if (Z.sand) Z.sandPrints = makePrints(Z, hi ? 420 : 280, 'sand');
  Z.tracks = makeTracks(Z, hi ? 2400 : 1500); if (Z.sand) Z.sandTracks = makeTracks(Z, hi ? 1500 : 1000, 'sand');
  // these follow you around: they never count as "far away things" that can be left out
  for (const p of [rain, snow]) p.userData.noCull = true; for (const p of [Z.prints, Z.sandPrints, Z.tracks, Z.sandTracks]) if (p) for (const m of [p, ...Object.values(p)]) if (m && m.isObject3D) m.userData.noCull = true;
  const base = { hemi: Z.hemi ? Z.hemi.intensity : .8, sun: Z.sun ? Z.sun.intensity : 1.6 };
  // street lamps: a warm pool of light on the ground under each one, faded in after dark (one instanced mesh)
  let pools = null;
  if ((Z.lamps || []).length) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.7)'); g.addColorStop(.8, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128);
    const m = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: '#ffcf8a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -40 });
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    pools = new THREE.InstancedMesh(geo, m, Z.lamps.length); const m4 = new THREE.Matrix4(), top = Math.max(.05, ...[...(Z.paths || []), ...(Z.discs || [])].map(p => p.y || 0)) + .012; // above every path and plaza
    Z.lamps.forEach((l, i) => { const s = 5 + l.h * .9; m4.makeScale(s, 1, s).setPosition(l.x, top, l.z); pools.setMatrixAt(i, m4); });
    pools.frustumCulled = false; pools.renderOrder = 2; pools.castShadow = pools.receiveShadow = false; pools.userData.noSnow = true; m.userData.keep = true; pools.visible = false; pools.userData.noCull = true; Z.group.add(pools);
  }
  Z.wx = { ov, bow, rain, snow, base, bowK: 0, t: 0, c: null, k: null, fogFar: Z.fog[2], pools, lampK: -1 };
  return Z.wx;
}

// smoothly follow the clock; returns the condition and the tone-mapping exposure to use
export function updateWeather(Z, dt, cam) {
  const W = Z.wx; if (!W) return null;
  const c = condAt(); W.c = c; W.t += dt;
  const L = c.light, f = Math.min(1, dt * 1.5);
  const want = { top: palAt(L, 'top'), mid: palAt(L, 'mid'), hor: palAt(L, 'hor'), hs: palAt(L, 'hs'), hg: palAt(L, 'hg'), hi: palAt(L, 'hi'), sc: palAt(L, 'sc'), si: palAt(L, 'si'), fog: palAt(L, 'fog'), exp: palAt(L, 'exp'), st: palAt(L, 'st') };
  // rain greys it all out, snow whitens it
  const gr = tmp.copy(GREYN).lerp(GREY, L).clone(), sw = tmp.copy(SNOWN).lerp(SNOWC, L).clone();
  for (const k of ['top', 'mid', 'hor', 'fog']) { want[k].lerp(gr, c.rain * (k === 'top' ? .55 : .7)); want[k].lerp(sw, c.snow * (k === 'top' ? .35 : .55)); }
  want.si *= 1 - .6 * c.rain - .35 * c.snow; want.hi *= 1 - .15 * c.rain + .1 * c.snow; want.exp *= 1 - .12 * c.rain; want.st *= 1 - Math.max(c.rain, c.snow * .7);
  const far = W.fogFar * (1 - .5 * c.rain - .45 * c.snow);
  if (!W.k) W.k = { ...want, top: want.top.clone(), mid: want.mid.clone(), hor: want.hor.clone(), hs: want.hs.clone(), hg: want.hg.clone(), sc: want.sc.clone(), fog: want.fog.clone(), far };
  const K = W.k;
  for (const k of ['top', 'mid', 'hor', 'hs', 'hg', 'sc', 'fog']) K[k].lerp(want[k], f);
  for (const k of ['hi', 'si', 'exp', 'st']) K[k] += (want[k] - K[k]) * f;
  K.far += (far - K.far) * f;
  const u = W.ov.material.uniforms; u.uTop.value.copy(K.top); u.uMid.value.copy(K.mid); u.uHor.value.copy(K.hor);
  W.ov.position.set(cam.position.x, 0, cam.position.z);
  if (Z.hemi) { Z.hemi.color.copy(K.hs); Z.hemi.groundColor.copy(K.hg); Z.hemi.intensity = K.hi; }
  if (Z.sun) { Z.sun.color.copy(K.sc); Z.sun.intensity = K.si; }
  if (Z.sunSpr) { Z.sunSpr.material.color.copy(K.sc); Z.sunSpr.material.opacity = Math.max(.25, 1 - c.rain - c.snow * .6); }
  if (Z.stars) { Z.stars.material.opacity = K.st; Z.stars.visible = K.st > .02; Z.stars.position.set(cam.position.x, 0, cam.position.z); }
  shootingStars(Z, dt, cam, K.st);
  if (Z.fogObj) { Z.fogObj.color.copy(K.fog); Z.fogObj.far = K.far; Z.fogObj.near = Math.min(Z.fog[1], K.far * .3); }
  // lamps: dim by day, glowing with a light pool at dusk and night (and a little in heavy rain)
  { const want = clamp(1 - L * 1.7 + c.rain * .35, 0, 1), k = W.lampK < 0 ? want : W.lampK + (want - W.lampK) * f;
    if (Math.abs(k - W.lampK) > .002) { W.lampK = k;
      for (const o of Z.lampFx || []) { o.bulb.emissiveIntensity = .5 + 2.6 * k; o.glow.visible = k > .03; o.glow.material.opacity = k; const s = 2.4 + 1.8 * k; o.glow.scale.set(s, s, 1); }
      for (const m of Z.nightWin || []) m.emissiveIntensity = 1.15 * k;
      for (const [m, d, n] of Z.venLit || []) m.emissiveIntensity = d + (n - d) * k; for (const p of Z.venGlow || []) { p.visible = k > .03; p.material.opacity = .5 * k; }
      if (W.pools) { W.pools.visible = k > .03; W.pools.material.opacity = .85 * k; } } }
  W.bowK += (c.bow - W.bowK) * Math.min(1, dt * .5);
  W.bow.visible = W.bowK > .01; if (W.bow.visible) { W.bow.position.set(cam.position.x, 0, cam.position.z); W.bow.material.uniforms.uK.value = W.bowK; }
  // rain and snow fall around the camera
  for (const [p, a] of [[W.rain, c.rain], [W.snow, c.snow]]) {
    p.visible = a > .01; if (!p.visible) continue;
    const pu = p.material.uniforms; pu.uT.value = W.t; pu.uC.value.copy(cam.position); pu.uA.value = a * (p === W.rain ? .85 : .95) * (p === W.snow ? (L < .3 ? .75 : 1) : 1);
  }
  SNOWU.uSnow.value += (c.ground - SNOWU.uSnow.value) * Math.min(1, dt * 2); SNOWU.uSnowL.value = .35 + .65 * L;
  for (const w of Z.winter || []) w(SNOWU.uSnow.value, dt);
  updatePrints(Z, dt, L, c.snow);
  if (Z.ski) Z.ski.show(c.winter);
  if (Z.snowman) Z.snowman.show(c.winter && c.ground > .2, dt);
  return { c, exp: K.exp };
}
