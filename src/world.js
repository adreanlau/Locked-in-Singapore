// Open world: six stylised Singapore places, avatars, walking NPCs.
import { addVenues } from './venues.js';
import { sunSetup } from './shadow.js';
import { THREE, CTX, PI, V3, TX, M, mesh, box, cyl, sph, grp, plane, fx, glowSprite, mkRng, clamp, goldFish, softTex } from './core.js';
import * as P from './tex.js';
import * as A from './art.js';
import { MISSIONS, DIFF } from './rooms.js';
import { initWeather } from './weather.js';
import { dressTown, batchStatic } from './town.js';
import { layDown, groundY } from './snow.js';
import { leafyTree, palmTree } from './trees.js';
import { dressSea } from './seaside.js';
import { dressChangi } from './changi.js';
import { addCars, carBlocks } from './cars.js';
import { rbox } from './props.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addTrack, clearTrack, low, offTrack } from './track.js';
import { addCoaster, clearCoaster, coasterCap } from './coaster.js';
import { addEdge, deckBoxes } from './edge.js';
import { buildPoppiloo, kit, paint, paintSnow, RAINBOW } from './poppiloo.js';
import { led, strip, archPts } from './led.js';
import { setFall } from './audio.js';

export const ZONES = {
  gardens: { name: 'Gardens by the Bay', sub: 'Marina South · starry evening', song: 'gardens', amb: 'night', map: [72, 64] },
  punggol: { name: 'Punggol', sub: 'Waterway · candy sunset', song: 'punggol', amb: 'city', map: [80, 20] },
  amk: { name: 'Ang Mo Kio Hub', sub: 'Town centre · sunny afternoon', song: 'amk', amb: 'city', map: [56, 32] },
  ecp: { name: 'East Coast Park', sub: 'Beach · bubblegum day', song: 'ecp', amb: 'beach', map: [86, 56] },
  changi: { name: 'Changi Airport', sub: 'Terminal · peachy dusk', song: 'changi', amb: 'airport', map: [104, 40] },
  poppiloo: { name: 'Poppiloo', sub: 'Koi river · kitty wheel', song: 'poppiloo', amb: 'beach', map: [110, 11] }
};
export let Z = null;
// roads between the places: ride (or walk) through a gate at the edge of one to arrive at the next
export const ROADS = [['gardens', 'ecp'], ['gardens', 'amk'], ['amk', 'punggol'], ['punggol', 'changi'], ['ecp', 'changi'], ['punggol', 'poppiloo']];
export const neighbours = id => ROADS.filter(r => r.includes(id)).map(r => r[0] === id ? r[1] : r[0]);
// shortest list of places to pass through to get from a to b (both ends included)
export function routeTo(a, b) { const prev = { [a]: null }, q = [a]; while (q.length) { const c = q.shift(); if (c === b) break; for (const n of neighbours(c)) if (!(n in prev)) { prev[n] = c; q.push(n); } } if (!(b in prev)) return null; const r = []; for (let c = b; c; c = prev[c]) r.unshift(c); return r; }
let RND = Math.random; const ri = n => Math.floor(RND() * n), pick = a => a[ri(a.length)];

/* ================= avatars (see avatar.js) ================= */
import { makeAvatar, randomLook, SHIRTS } from './avatar.js';
import { makeBirds } from './birds.js';
import { angN } from './ang.js';
export { makeAvatar, randomLook, SHIRTS };

/* ================= cute style ================= */
// PT: a pastel version of any painted texture. OV: ground overlays (paths, plazas) each win the depth test
// against what is under them, so roads and paving never flicker where they cross.
const PT = (c, rx, ry) => TX(c.__art ? c : P.pastel(c, .24), rx, ry);
// a surface is either a painted canvas or (Blender art) a function (repeatX, repeatY) -> material
const GRASS = tint => Object.assign(rx => A.grassMat(tint, rx * 1.7), { kind: 'grass' });
const PAVE = (a, b, grout = '#f4f0ec', n = 8, soft = 0) => Object.assign((rx, ry) => A.paverMat(a, b, grout, rx * n / 8, ry * n / 8, soft), { kind: 'path', col: a });
const PAVING = (a, b, n = 8) => PAVE(a, b, '#8a8278', n);
const SAND = Object.assign((rx, ry) => A.sandMat(rx * 3, ry * 2.5), { kind: 'sand' });
// what a surface is, for the maps: road, path (paving), sand, deck (planks), grass
const deck = c => { c.__deck = true; return c; };
const KIND = c => c.kind || (c.__art ? 'road' : c.__deck ? 'deck' : 'path');
const SURF = (c, rx, ry, o = {}) => typeof c === 'function' ? c(rx, ry) : M(o.col || '#fff', { map: PT(c, rx, ry), roughness: o.rough ?? .9 });
// Paths and plazas are stacked by HEIGHT (a few millimetres each). The depth offset must stay tiny: its factor is the number of
// screen pixels the floor paints over whatever stands on it, so a big one eats the feet of everything seen from far away.
let ovN = 0; const layY = () => .03 + ovN * .006, OV = m => { m.material.polygonOffset = true; m.material.polygonOffsetFactor = -1; m.material.polygonOffsetUnits = -2 - ovN; ovN++; m.renderOrder = ovN; return m; };
// soften every plain colour in the zone into a pastel toy palette
function cutify(root) {
  const seen = new Set(), hsl = {};
  root.traverse(o => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
    if (!m || seen.has(m) || !m.isMeshStandardMaterial || m.userData.keep) continue; seen.add(m);
    if (m.metalness > .7 && !m.map) { m.metalness = .55; m.roughness = Math.max(m.roughness, .3); continue; }
    if (!m.map) { m.color.getHSL(hsl); const gray = hsl.s < .08; hsl.l = hsl.l + (Math.max(hsl.l, .72) - hsl.l) * .45; hsl.s = gray ? .16 : Math.min(.82, hsl.s * .85 + .15); if (gray) hsl.h = .8; m.color.setHSL(hsl.h, hsl.s, hsl.l); }
    m.roughness = Math.max(m.roughness, .5); m.metalness = Math.min(m.metalness, .2);
  } });
}
const CANDY = ['#ffb3cf', '#bfe3ff', '#c9f2c9', '#fff1a8', '#e2d0ff', '#ffd2b0'];
function clouds(n, col = '#ffffff', hi = [60, 110]) {
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 1, emissive: col, emissiveIntensity: .35, fog: false }); m.userData.keep = true;
  const all = [];
  for (let i = 0; i < n; i++) {
    const a = RND() * PI * 2, d = 170 + RND() * 160, c = grp(Math.cos(a) * d, hi[0] + RND() * (hi[1] - hi[0]), Math.sin(a) * d); c.userData.cloud = true;
    const s = 7 + RND() * 9; for (let k = 0; k < 6; k++) { const b = sph(s * (.5 + RND() * .5), m, (k - 2.5) * s * .55, RND() * s * .3, (RND() - .5) * s * .6, c, 14, 10); b.castShadow = b.receiveShadow = false; b.scale.y = .7; }
    all.push({ c, sp: .6 + RND() * 1.2 });
  }
  Z.upd.push(dt => { for (const k of all) { k.c.position.x += k.sp * dt; if (k.c.position.x > 340) k.c.position.x = -340; } });
}
// a big strawberry on the lawn
function strawberry(x, z, s = 1, p) {
  const g = grp(x, 0, z, RND() * 6, p); const m = M('#fff', { map: TX(P.berry(), 1, 1), roughness: .6 }); m.userData.keep = true;
  const b = sph(1, m, 0, 1.05 * s, 0, g, 28, 20); b.scale.set(1 * s, 1.15 * s, 1 * s);
  const leaf = M('#7cc95a', { roughness: .8 }); leaf.userData.keep = true;
  for (let i = 0; i < 6; i++) { const l = sph(.5 * s, leaf, Math.cos(i) * .45 * s, 2.15 * s, Math.sin(i) * .45 * s, g, 10, 6); l.scale.set(1, .2, .55); l.rotation.y = -i; }
  cyl(.07 * s, .1 * s, .45 * s, leaf, 0, 2.15 * s, 0, g, 8);
  if (!p) { addCirc(x, z, 1 * s); if (s > .75) camCyl(x, z, .9 * s, 2.1 * s); }
  return g;
}
function mushroom(x, z, s = 1) {
  const g = grp(x, 0, z, RND() * 6); const cap = M(pick(['#ff7f8f', '#ffb3cf', '#c7a6ff']), { roughness: .7 }); cap.userData.keep = true; const st = M('#fff6ec', { roughness: .9 }); st.userData.keep = true;
  cyl(.28 * s, .38 * s, 1.1 * s, st, 0, 0, 0, g, 16); const c = sph(.9 * s, cap, 0, 1.05 * s, 0, g, 22, 12); c.scale.y = .6;
  for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .35 + (i % 3) * .2; sph(.12 * s, st, Math.cos(a) * r * s, (1.05 + .5 * Math.sqrt(1 - (r / .95) ** 2) * .95) * s, Math.sin(a) * r * s, g, 8, 6).scale.y = .4; }
  addCirc(x, z, .45 * s);
}
// paw prints along a path
function pawPath(x0, z0, x1, z1, n = 12, col = '#ffb3cf') {
  const t = TX(P.paw(col)), m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .3, roughness: .9, depthWrite: false }); m.userData.keep = true; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -40;
  const ang = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) { const k = i / (n - 1), side = i % 2 ? .3 : -.3; const x = x0 + (x1 - x0) * k + Math.cos(ang) * side, z = z0 + (z1 - z0) * k - Math.sin(ang) * side; const d = plane(.55, .55, m, x, .06, z); d.rotation.set(-PI / 2, 0, ang + PI); d.receiveShadow = true; d.renderOrder = 45; (Z.lay = Z.lay || []).push({ m: d, x, z, r: .4 }); }
}

/* ================= world helpers ================= */
// boxes keep their real rotation: o = { cos, sin, half width, half depth } tested in the box's own frame
function addBox(x, z, w, d, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry), q = Math.abs(s) < 1e-3 || Math.abs(c) < 1e-3;
  if (q) { if (Math.abs(s) > .7) [w, d] = [d, w]; Z.boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 }); return; }
  const ex = Math.abs(c) * w / 2 + Math.abs(s) * d / 2, ez = Math.abs(s) * w / 2 + Math.abs(c) * d / 2;
  Z.boxes.push({ x0: x - ex, x1: x + ex, z0: z - ez, z1: z + ez, o: { x, z, c, s, hw: w / 2, hd: d / 2 } });
}
function addCirc(x, z, r) { Z.circs.push({ x, z, r }); }
// walls the camera can't go through: an unseen shape the size of the building (every solid building needs one,
// or the camera ends up inside it when you stand with your back to it, e.g. right after leaving an escape room)
const camM = new THREE.MeshBasicMaterial({ visible: false }); camM.userData.keep = true;
function camWall(geo, x, y, z, ry = 0) { const b = new THREE.Mesh(geo, camM); b.position.set(x, y, z); b.rotation.y = ry; Z.group.add(b); Z.camBlock.push(b); }
const camBox = (x, z, w, h, d, ry = 0, y = 0) => camWall(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry);
const camCyl = (x, z, rad, h, y = 0) => camWall(new THREE.CylinderGeometry(rad, rad, h, 24), x, y + h / 2, z);
export function blockedW(x, z, r = .35, noCars = false) {
  const b = Z.bounds, on = e => e && x > e[0] + r && x < e[1] - r && z > e[2] + r && z < e[3] - r; if ((x < b[0] + r || x > b[1] - r || z < b[2] + r || z > b[3] - r) && !on(Z.apron) && !on(Z.apron2)) return true; // aprons: the viewing deck beside the race track, the platform of the roller coaster
  for (const c of Z.boxes) {
    if (x < c.x0 - r || x > c.x1 + r || z < c.z0 - r || z > c.z1 + r) continue;
    if (c.o) { const o = c.o, dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, qx = clamp(lx, -o.hw, o.hw), qz = clamp(lz, -o.hd, o.hd); if ((lx - qx) ** 2 + (lz - qz) ** 2 < r * r) return true; continue; }
    const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1); if ((x - cx) ** 2 + (z - cz) ** 2 < r * r) return true;
  }
  for (const c of Z.circs) if ((x - c.x) ** 2 + (z - c.z) ** 2 < (c.r + r) ** 2) return true;
  // ring walls (the Jewel's glass and garden banks) with a doorway: blocked between r0 and r1 unless inside the doorway corridor
  if (Z.rings) for (const g of Z.rings) { const dx = x - g.x, dz = z - g.z, d = Math.hypot(dx, dz); if (d + r < g.r0 || d - r > g.r1) continue;
    const side = -dx * Math.sin(g.th) + dz * Math.cos(g.th), along = dx * Math.cos(g.th) + dz * Math.sin(g.th); if (along > 0 && Math.abs(side) < (g.k && d + r < g.rb ? Math.max(g.hw - r, d * g.k - r * 1.05) : g.hw - r)) continue; return true; }
  if (Z.solid && Z.solid(x, z, r)) return true; // rivers and cliffs with a wavy edge (Poppiloo)
  if (!noCars && Z.cars && carBlocks(Z, x, z, r)) return true;
  return false;
}
function ground(canvas, rep, col = '#fff', size = 600) { ovN = 0; Z.groundKind = KIND(canvas) === 'road' ? 'tarmac' : KIND(canvas); Z.groundCol = canvas.col; const g = plane(size, size, SURF(canvas, rep, rep, { col, rough: .95 }), 0, 0, 0); g.rotation.x = -PI / 2; g.receiveShadow = true; return g; }
function patch(canvas, x, z, w, d, rep = [1, 1], y = .02, ry = 0, rough = .9) { (Z.paths = Z.paths || []).push({ x, z, w, d, ry, y: layY(), kind: KIND(canvas), col: canvas.col }); const p = plane(w, d, SURF(canvas, rep[0], rep[1], { rough }), x, layY(), z); p.rotation.set(-PI / 2, 0, ry); p.receiveShadow = true; return OV(p); }
function disc(canvas, x, z, r, rep = 4, y = .03) { (Z.discs = Z.discs || []).push({ x, z, r, y: layY(), kind: KIND(canvas), col: canvas.col }); const p = mesh(new THREE.CircleGeometry(r, 48), SURF(canvas, rep, rep), x, layY(), z); p.rotation.x = -PI / 2; p.castShadow = false; p.receiveShadow = true; return OV(p); }
// Water sits just above the ground plane (it used to be under it, so grass covered every sea and river).
// Waves are moved on the GPU: they only rise from the base level and calm down near the edges, so the
// ground never shows through a trough and the shoreline stays put.
function water(x, z, w, d, col = '#1d4b63', amp = .12) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,255,255,${.05 + Math.random() * .1})`; g.lineWidth = 1 + Math.random() * 2; const yy = Math.random() * 256, xx = Math.random() * 256; g.beginPath(); g.moveTo(xx, yy); g.quadraticCurveTo(xx + 10, yy - 3, xx + 22, yy); g.stroke(); }
  const t = TX(P.pastel(c, .18), w / 12, d / 12);
  const nm = A.artTex('water_n.jpg', w / 16, d / 16, { srgb: false, stand: '#8080ff' }); // Blender-rendered ripples
  const mat = M('#fff', { map: t, normalMap: nm, normalScale: new THREE.Vector2(.55, .55), roughness: .08, metalness: .2, envMapIntensity: 1.3 }); mat.userData.keep = true;
  const U = { uT: { value: 0 }, uA: { value: amp }, uH: { value: new THREE.Vector2(w / 2, d / 2) } };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform float uT; uniform float uA; uniform vec2 uH;\n' +
      'float wv(vec2 p) { float s = sin(p.x * .21 + uT * 1.4) * .5 + sin(p.y * .33 - uT * 1.9) * .45 + sin((p.x * .6 + p.y) * .13 + uT * .8) * .35;' +
      ' float f = smoothstep(0., 5., uH.x - abs(p.x)) * smoothstep(0., 5., uH.y - abs(p.y)); return uA * (s + 1.3) * .385 * f; }\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'float e = .6; float hx = wv(position.xy + vec2(e, 0.)) - wv(position.xy - vec2(e, 0.)); float hy = wv(position.xy + vec2(0., e)) - wv(position.xy - vec2(0., e));\nvec3 objectNormal = normalize(vec3(-hx / (2. * e), -hy / (2. * e), 1.));')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(position); transformed.z += wv(position.xy);');
  };
  const sx = Math.min(240, Math.ceil(w / 2.5)), sz = Math.min(160, Math.ceil(d / 2.5));
  const m = mesh(new THREE.PlaneGeometry(w, d, sx, sz), mat, x, .05, z); m.rotation.x = -PI / 2; m.castShadow = false; m.receiveShadow = false;
  (Z.wet = Z.wet || []).push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);
  Z.upd.push((dt, tt) => { U.uT.value = tt; t.offset.x = tt * .012; t.offset.y = Math.sin(tt * .2) * .02; nm.offset.set(tt * .018, tt * .011); });
  return m;
}
// Foamy waves washing up a beach along x at shoreline z (sea towards +z): two soft white bands that slide in and fade.
function foam(x, z, w) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.45, 'rgba(255,255,255,.95)'); gr.addColorStop(.6, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, 64); for (let i = 0; i <= 512; i += 16) g.lineTo(i, 14 + Math.sin(i * .09) * 8 + Math.sin(i * .031) * 6); g.lineTo(512, 64); g.fill();
  const bands = [0, 1].map(k => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(w / 30, 1); t.offset.x = k * .37;
    const mt = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }); mt.userData.keep = true;
    const m = mesh(new THREE.PlaneGeometry(w, 3.2), mt, x, Math.max(.075, layY() + .01) + k * .004, z); m.rotation.x = -PI / 2; m.castShadow = m.receiveShadow = false; return { m, mt, t, k }; });
  Z.upd.push((dt, tt) => { for (const b of bands) { const ph = ((tt * .16 + b.k * .5) % 1); const e = Math.sin(ph * PI); b.m.position.z = z + 3.2 - ph * 6.5; b.mt.opacity = e * .9; b.t.offset.x += dt * .004 * (b.k ? -1 : 1); } });
}
function sky(stops, stars = false, sun = null, cloud = 14, cloudCol = '#ffffff') {
  const t = TX(P.skyGrad(stops)); if (cloud) clouds(cloud, cloudCol); const s = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); s.renderOrder = -10; Z.group.add(s); Z.sky = s;
  // every zone gets stars: the day/night clock (weather.js) fades them in at night
  // (round little points in soft pastel colours; a picture wrapped over the sky pulled them into dashes)
  { const n = 1100, p = new Float32Array(n * 3), c = new Float32Array(n * 3), C = new THREE.Color(), pal = ['#ffffff', '#ffffff', '#fff3c4', '#ffd6ea', '#cfe6ff', '#e2d6ff']; let h = 7; const R = () => (h = (h * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const a = R() * PI * 2, y = .03 + R() * .97, q = Math.sqrt(1 - y * y), k = .16 + .84 * R() ** 3.2; p.set([Math.cos(a) * q * 470, y * 470, Math.sin(a) * q * 470], i * 3); C.set(pal[Math.floor(R() * pal.length)]).multiplyScalar(k); c.set([C.r, C.g, C.b], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const st = new THREE.Points(g, new THREE.PointsMaterial({ map: CTX.DOT, size: 4.6, vertexColors: true, transparent: true, opacity: stars ? 1 : 0, fog: false, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })); st.frustumCulled = false; st.userData.noCull = true; st.renderOrder = -8; Z.group.add(st); Z.stars = st; }
  if (sun) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: CTX.DOT, color: sun.col, fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.set(sun.size, sun.size, 1); sp.position.copy(new V3(...sun.dir).normalize().multiplyScalar(440)); sp.renderOrder = -7; Z.group.add(sp); Z.sunSpr = sp; }
}
function lights({ hemi, sun, amb = 0 }) {
  Z.hemi = new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]); Z.group.add(Z.hemi);
  if (amb) Z.group.add(new THREE.AmbientLight('#ffffff', amb));
  const d = new THREE.DirectionalLight(sun.col, sun.int); Z.sunDir = new V3(...sun.dir).normalize();
  sunSetup(d);
  Z.group.add(d); Z.group.add(d.target); Z.sun = d;
}
function building(o) {
  const { x, z, w, d, h, ry = 0, face, emis, roof = '#8a8a8a', base = null, colide = true, rep = [1, 1], tint = '#fff' } = o;
  const g = grp(x, 0, z, ry);
  const fm = M(tint, { map: TX(face, rep[0], rep[1]), roughness: .7 }); if (emis) { fm.emissive = new THREE.Color('#fff'); fm.emissiveMap = TX(emis, rep[0], rep[1]); fm.emissiveIntensity = o.ei || 1.1; }
  const rm = M(roof, { roughness: .8 });
  const b = box(w, h, d, [fm, fm, rm, rm, fm, fm], 0, 0, 0, g); Z.camBlock.push(b);
  if (base) box(w + .3, 1.2, d + .3, M(base, { roughness: .8 }), 0, 0, 0, g);
  if (colide) addBox(x, z, w + .2, d + .2, ry);
  return g;
}
function hdb(x, z, ry, col, floors = 14, night = false, s = 1) {
  const w = 30, d = 10, h = floors * 2.8;
  const g = grp(x, 0, z, ry);
  const t = TX(P.cuteFacade(new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .62).getStyle(), '#ffffff', '#bfe6ff', 4, 12, s), 4, floors / 12);
  const fm = M('#fff', { map: t, roughness: .8 }); if (night) { fm.emissive = new THREE.Color('#fff'); fm.emissiveMap = PT(P.hdbFace(col, s, .35, true), 4, floors / 12); fm.emissiveIntensity = .35; }
  else { if (!Z.litT) Z.litT = TX(P.emissiveWindows({ cols: 4, rows: 12, lit: .45, s: 7 }), 1, 1); const e = Z.litT.clone(); e.needsUpdate = true; e.repeat.copy(t.repeat); e.offset.set((s % 4) * .25, (s % 5) / 12); fm.emissive = new THREE.Color('#ffd9a0'); fm.emissiveMap = e; fm.emissiveIntensity = 0; (Z.nightWin = Z.nightWin || []).push(fm); } // people switch their lights on after dark (weather.js)
  const side = M('#fff6f0', { roughness: .85 }), roofM = M(col, { roughness: .7 });
  const b = box(w, h - 3, d, [side, side, roofM, side, fm, fm], 0, 3, 0, g); Z.camBlock.push(b);
  box(w + .6, .6, d + .6, roofM, 0, h, 0, g);
  const pinkM = M('#ffb3cf'); pinkM.userData.keep = true; for (const sx of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(4.2, 6.5, 4), roofM, sx * (w / 2 - 4), h + 3.6, 0, g); e.rotation.set(0, PI / 4, -sx * .22); e.scale.z = .45; const pe = mesh(new THREE.ConeGeometry(2.4, 4, 4), pinkM, sx * (w / 2 - 4), h + 3.2, d * .17, g); pe.rotation.set(0, PI / 4, -sx * .22); pe.scale.z = .2; }
  // void deck pillars
  for (let i = -3; i <= 3; i++) for (const zz of [-d / 2 + .6, d / 2 - .6]) box(.6, 3, .6, side, i * 4.6, 0, zz, g);
  box(w - 2, 3, .3, M('#d9d2c3'), 0, 0, 0, g);
  g.add(deckBoxes(w, d, col)); // flower boxes between the pillars: nobody can walk under the block
  const tx = TX(P.sign(`BLK ${100 + (s * 37) % 600}`, col, '#fff', 256, 96, 48)); plane(3, 1.1, M('#fff', { map: tx }), w / 2 - 3, h - 2, d / 2 + .02, 0, g);
  camBox(x, z, w, 3.1, d, ry); // the void deck: its pillars and centre wall
  addBox(x, z, w, d, ry);
  return g;
}
// trees go into one group that is merged by material at the end of the build (see trees.js)
const treeG = () => { if (!Z.treeG) { Z.treeG = new THREE.Group(); Z.group.add(Z.treeG); } return Z.treeG; };
function rainTree(x, z, s = 1) {
  const u = RND(), leaf = u < .14 ? 'pink' : u < .22 ? 'gold' : u < .55 ? 'lime' : 'green';
  leafyTree(x, z, s, RND, { kind: RND() < .6 ? 'rain' : 'round', leaf }, treeG());
  addCirc(x, z, .5 * s); (Z.canopy = Z.canopy || []).push([x, z, 3.4 * s]);
}
function palm(x, z, s = 1) { palmTree(x, z, s, RND, treeG()); addCirc(x, z, .3 * s); }
function lamp(x, z, col = '#ffe2a8', h = 4.2) { // candy-striped lamp with a kitty-ear shade
  (Z.lamps = Z.lamps || []).push({ x, z, h });
  const st = TX(P.stripes(pick(['#ff9ec4', '#8fd0ff', '#9be3a8', '#c7a6ff']), '#ffffff', 8), 1, h * 1.5); st.rotation = .5; const pm = M('#fff', { map: st, roughness: .5 }); pm.userData.keep = true;
  cyl(.08, .11, h, pm, x, 0, z, null, 12); const b = sph(.3, new THREE.MeshStandardMaterial({ color: '#fff', emissive: col, emissiveIntensity: 1.8 }), x, h + .25, z, null, 16, 12); b.castShadow = false; b.material.userData.keep = true;
  const em = M('#ffffff', { roughness: .6 }); em.userData.keep = true; for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.12, .22, 4), em, x + s * .17, h + .55, z); e.rotation.z = -s * .4; e.castShadow = false; }
  const gs = glowSprite(col, 2.4, x, h + .25, z); (Z.lampFx = Z.lampFx || []).push({ bulb: b.material, glow: gs }); // bright after dark, by the clock (weather.js)
  b.material.emissiveIntensity = Z.night ? 1.8 : .5; addCirc(x, z, .15);
}
// a big plump candy bench for two: a padded seat, a heart-topped back with kitty ears, paw armrests and round feet
const BENCH = new Map(); function benchGeo(c) { if (BENCH.has(c)) return BENCH.get(c);
  const b = kit(), W = '#fffafc', col = new THREE.Color(c), dk = '#' + col.clone().offsetHSL(0, .06, -.13).getHexString(), lt = '#' + col.clone().lerp(new THREE.Color('#ffffff'), .5).getHexString(), rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
  b.add(rb(2.7, .2, .92, .1), W, 0, .32, .04); for (const e of [-1, 1]) b.add(rb(1.24, .16, .82, .075), lt, e * .635, .45, .05); // frame and two cushions
  const tilt = [-.13, 0, 0]; b.add(rb(2.7, .86, .17, .085), c, 0, .94, -.42, tilt); b.add(rb(2.42, .58, .06, .03), lt, 0, .94, -.335, tilt); // the back
  for (const e of [-1, 1]) { b.cone(.24, .42, c, e * 1.02, 1.52, -.5, [0, 0, -e * .22], [1, 1, .5], 18); b.cone(.13, .26, '#ff9fc4', e * 1.015, 1.5, -.44, [0, 0, -e * .22], [1, 1, .4], 14); // ears
    b.add(rb(.2, .2, .92, .095), c, e * 1.36, .76, .02); b.ball(.17, W, e * 1.36, .77, .47, [1, .95, .8], undefined, 16); b.ball(.07, '#ff9fc4', e * 1.36, .745, .6, [1.15, .9, .4], undefined, 10); for (const k of [-1, 0, 1]) b.ball(.032, '#ff9fc4', e * 1.36 + k * .075, .845 + (k ? -.01 : .02), .585, [1, 1, .6], undefined, 8); // armrests that end in a paw
    b.cyl(.08, .42, dk, e * 1.36, .53, .34, undefined, 12); for (const z of [-.3, .34]) { b.cyl(.11, .26, W, e * 1.1, .14, z, undefined, 14, .085); b.ball(.14, dk, e * 1.1, .06, z, [1, .5, 1], undefined, 14); } }
  for (const e of [-1, 1]) b.ball(.15, '#ff8fb8', e * .1, 1.0, -.3, [1, 1, .35], [-.13, 0, 0], 16); b.cone(.232, .3, '#ff8fb8', 0, .81, -.283, [PI - .13, 0, 0], [1, 1, .27], 20); // a heart
  for (const e of [-1, 1]) { const x = e * .8; b.ball(.09, W, x, .9, -.3, [1.15, .9, .35], undefined, 12); for (const [q, y] of [[-.1, .99], [-.035, 1.035], [.035, 1.035], [.1, .99]]) b.ball(.034, W, x + q, y, -.312, [1, 1, .4], undefined, 8); }
  const g = b.geo(); BENCH.set(c, g); return g; }
function bench(x, z, ry = 0) { if (!Z.benchM) { Z.benchM = paintSnow(.6); (Z.venLit = Z.venLit || []).push([Z.benchM, 0, .2]); }
  const m = mesh(benchGeo(pick(CANDY)), Z.benchM, x, 0, z); m.rotation.y = ry; m.userData.live = true; addBox(x, z, 2.96, .9, ry); // live: never joined with other things (the join would lose its colours)
  // two seats a kitty can sit on (facing away from the backrest, +z of the bench)
  const c = Math.cos(ry), sn = Math.sin(ry); for (const sx of [-.64, .64]) Z.seats.push({ x: x + sx * c + .12 * sn, z: z - sx * sn + .12 * c, ry, fx: sn, fz: c, who: null }); }
const FLW = {}; function flowers(x, z, r, n = 30) { // little daisies and tulips
  (Z.flw = Z.flw || []).push([x, z]); if (!Z.flowerG) { Z.flowerG = new THREE.Group(); Z.group.add(Z.flowerG); } const prevG = CTX.g; CTX.g = Z.flowerG; // merged into a few meshes later
  const cols = ['#ff8fb8', '#ffe066', '#ffffff', '#c7a6ff', '#ffb38a']; for (const c of cols) if (!FLW[c]) { FLW[c] = M(c, { roughness: .7 }); FLW[c].userData.keep = true; }
  const stem = M('#7cc95a'); stem.userData.keep = true; const mid = M('#ffc94a'); mid.userData.keep = true;
  for (let i = 0; i < n; i++) { const a = RND() * 6.28, d = Math.sqrt(RND()) * r, fx0 = x + Math.cos(a) * d, fz = z + Math.sin(a) * d, h = .25 + RND() * .25, c = pick(cols);
    const st = cyl(.02, .02, h, stem, fx0, 0, fz, null, 5); st.castShadow = false;
    if (i % 3) { for (let k = 0; k < 5; k++) { const q = k / 5 * 6.28; const pt = sph(.07, FLW[c], fx0 + Math.cos(q) * .08, h, fz + Math.sin(q) * .08, null, 6, 4); pt.scale.y = .4; pt.castShadow = false; } sph(.05, mid, fx0, h + .02, fz, null, 6, 4).castShadow = false; }
    else { const t = sph(.1, FLW[c], fx0, h + .05, fz, null, 8, 6); t.scale.y = 1.4; t.castShadow = false; } }
  for (const c of cols) delete FLW[c];
  CTX.g = prevG;
}
// A proper sign: a rounded (or arrow-shaped) board with thickness and a white rim, a rich colour face with crisp
// text sized to fit (never squashed), readable from both sides, glowing softly at night. opt.arrow = -1 points left.
const SIGN_BG = { '#0f3b2e': '#7fd3a0' };
function signShape(w, h, arrow = 0) {
  const s = new THREE.Shape(), r = Math.min(h * .42, w * .5), a = arrow ? h * .5 : 0, x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
  if (arrow < 0) { s.moveTo(x0, 0); s.lineTo(x0 + a, y1); s.lineTo(x1 - r, y1); s.quadraticCurveTo(x1, y1, x1, y1 - r); s.lineTo(x1, y0 + r); s.quadraticCurveTo(x1, y0, x1 - r, y0); s.lineTo(x0 + a, y0); s.closePath(); }
  else if (arrow > 0) { s.moveTo(x1, 0); s.lineTo(x1 - a, y0); s.lineTo(x0 + r, y0); s.quadraticCurveTo(x0, y0, x0, y0 + r); s.lineTo(x0, y1 - r); s.quadraticCurveTo(x0, y1, x0 + r, y1); s.lineTo(x1 - a, y1); s.closePath(); }
  else { s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); }
  return s;
}
function signBoard(text, x, y, z, ry, w = 6, h = 1.4, bg = '#ff8fb8', fg = '#fff', glow = .6, p, opt = {}) {
  bg = SIGN_BG[bg] || bg;
  const c = new THREE.Color(bg), hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, Math.max(.6, Math.min(.88, hsl.s)), Math.max(.4, Math.min(.5, hsl.l))); // rich, never washed out
  const base = '#' + c.getHexString(), lite = '#' + c.clone().offsetHSL(0, -.05, .1).getHexString(), deep = '#' + c.clone().offsetHSL(0, .05, -.14).getHexString();
  const fgc = new THREE.Color(fg); fgc.getHSL(hsl); const txt = hsl.l > .6 ? (fg.toLowerCase() === '#fff' || fg.toLowerCase() === '#ffffff' ? '#ffffff' : fg) : '#ffffff';
  const arrow = opt.arrow || 0, g = grp(x, y, z, ry, p); g.userData.sign = text; const b = Math.min(.09, h * .08), d = Math.max(.06, Math.min(.22, h * .1));
  // white rim slab
  const rimM = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .35, emissive: '#ffffff', emissiveIntensity: .08 * glow }); rimM.userData.keep = true;
  const rg = new THREE.ExtrudeGeometry(signShape(w, h, arrow), { depth: d, bevelEnabled: true, bevelSize: Math.min(.04, b * .5), bevelThickness: Math.min(.04, b * .5), bevelSegments: 2, curveSegments: 10 }); rg.translate(0, 0, -d / 2);
  mesh(rg, rimM, 0, 0, 0, g);
  // the face, drawn crisp at ~220 px per metre
  const fw = w - b * 2, fh = h - b * 2, PX = Math.min(2048, Math.max(256, Math.round(fw * 220))), PY = Math.max(64, Math.round(PX * fh / fw));
  const cv = document.createElement('canvas'); cv.width = PX; cv.height = PY; const q = cv.getContext('2d');
  const gr = q.createLinearGradient(0, 0, 0, PY); gr.addColorStop(0, lite); gr.addColorStop(.55, base); gr.addColorStop(1, deep); q.fillStyle = gr; q.fillRect(0, 0, PX, PY);
  q.fillStyle = 'rgba(255,255,255,.16)'; q.fillRect(0, 0, PX, PY * .42); // gloss
  const tipPx = arrow ? (fh * .5) / fw * PX : 0, lx = arrow < 0 ? tipPx * .85 : PY * .2, rx = PX - (arrow > 0 ? tipPx * .85 : PY * .2);
  // an inset pinstripe like an enamel sign
  q.strokeStyle = 'rgba(255,255,255,.55)'; q.lineWidth = Math.max(2, PY * .035); const ins = PY * .12, rr = Math.max(2, PY * .5 - ins);
  q.beginPath(); q.moveTo(lx + rr * .6, ins); q.lineTo(rx - rr, ins); q.arc(rx - rr, PY / 2, rr, -Math.PI / 2, Math.PI / 2); q.lineTo(lx + rr * .6, PY - ins); if (arrow < 0) { q.lineTo(lx - tipPx * .55, PY / 2); q.closePath(); } else { q.arc(lx + rr * .6, PY / 2, rr, Math.PI / 2, Math.PI * 1.5); } q.stroke();
  // paws at the ends when there's room, a chevron at the arrow's tip
  const paw = (cx, cy, s2) => { q.fillStyle = 'rgba(255,255,255,.9)'; q.beginPath(); q.ellipse(cx, cy + s2 * .15, s2 * .36, s2 * .3, 0, 0, 7); q.fill(); for (const [dx, dy] of [[-.36, -.26], [-.12, -.46], [.12, -.46], [.36, -.26]]) { q.beginPath(); q.arc(cx + dx * s2, cy + dy * s2, s2 * .13, 0, 7); q.fill(); } };
  let fs = Math.round(PY * .52); q.textAlign = 'center'; q.textBaseline = 'middle';
  const avail = (rx - lx) - PY * .25, iconW = PY * .62;
  const fit = room => { fs = Math.round(PY * .52); q.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; while (q.measureText(text).width > room && fs > 8) { fs -= 2; q.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; } };
  fit(avail - iconW * 2); const icons = fs >= PY * .4; if (!icons) fit(avail);
  const cxT = (lx + rx) / 2 + (arrow < 0 ? iconW * .2 : 0);
  if (icons) { if (arrow < 0) { q.fillStyle = 'rgba(255,255,255,.95)'; q.beginPath(); const ax = lx + iconW * .2; q.moveTo(ax, PY / 2); q.lineTo(ax + iconW * .55, PY * .22); q.lineTo(ax + iconW * .55, PY * .78); q.closePath(); q.fill(); } else paw(lx + iconW * .6, PY / 2, PY * .34); paw(rx - iconW * .6, PY / 2, PY * .34); }
  q.fillStyle = 'rgba(0,0,0,.22)'; q.fillText(text, cxT + fs * .04, PY / 2 + fs * .09); // drop shadow
  q.lineJoin = 'round'; q.lineWidth = Math.max(2, fs * .12); q.strokeStyle = deep; q.strokeText(text, cxT, PY / 2 + fs * .04);
  q.fillStyle = txt; q.fillText(text, cxT, PY / 2 + fs * .04);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const faceM = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(.9 + glow * .08) }); faceM.userData.keep = true; // a light-box face: true colours by day, glowing by night
  const fg2 = new THREE.ShapeGeometry(signShape(fw, fh, arrow), 10), uv = fg2.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + fw / 2) / fw, (uv.getY(i) + fh / 2) / fh);
  const front = mesh(fg2, faceM, 0, 0, d / 2 + .045, g); front.castShadow = false;
  // the back reads the right way round too (same shape, mirrored texture)
  const bg2 = fg2.clone(), ub = bg2.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setX(i, 1 - ub.getX(i));
  const backM = faceM.clone(); backM.side = THREE.BackSide; backM.userData.keep = true; const back = mesh(bg2, backM, 0, 0, -d / 2 - .045, g); back.castShadow = false;
  return g; }

// a mission entrance: door on a wall + floating golden fish marker + beam
// how hard a room is, on a sign everybody can read: the word and one to four paws
function diffBadge(d, n, x, y, z, p) {
  const w = d.name.length > 5 ? 4.1 : 3.3, h = .78, g = grp(x, y, z, 0, p), slab = new THREE.MeshStandardMaterial({ color: d.color, roughness: .4, emissive: d.color, emissiveIntensity: .25 }); slab.userData.keep = slab.userData.noSnow = true; (Z.venLit = Z.venLit || []).push([slab, .25, .8]);
  const sg = new THREE.ExtrudeGeometry(signShape(w, h), { depth: .12, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 12 }); sg.translate(0, 0, -.06); mesh(sg, slab, 0, 0, 0, g);
  const PX = 768, PY = Math.round(PX * (h - .13) / (w - .13)), cv = document.createElement('canvas'); cv.width = PX; cv.height = PY; const q = cv.getContext('2d'); q.fillStyle = '#fffafc'; q.fillRect(0, 0, PX, PY);
  const dk = '#' + new THREE.Color(d.color).offsetHSL(0, .05, -.1).getHexString(), paw = (cx, cy, s, on) => { q.fillStyle = on ? d.color : '#d8c5d6'; q.beginPath(); q.ellipse(cx, cy + s * .2, s * .42, s * .34, 0, 0, 7); q.fill(); for (const [a, b2] of [[-.46, -.18], [-.17, -.44], [.17, -.44], [.46, -.18]]) { q.beginPath(); q.ellipse(cx + a * s, cy + b2 * s, s * .15, s * .19, a * .6, 0, 7); q.fill(); } };
  const word = d.name.toUpperCase(); let fs = PY * .74; const ps = PY * .5, gap = PY * .6, pw = gap * 3 + ps; do { q.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; fs -= 2; } while (q.measureText(word).width > PX - pw - PY * .95); const tw = q.measureText(word).width, x0 = (PX - tw - pw - PY * .35) / 2;
  q.textBaseline = 'middle'; q.textAlign = 'left'; q.fillStyle = dk; q.fillText(word, x0, PY * .54); for (let i = 0; i < 4; i++) paw(x0 + tw + PY * .35 + ps / 2 + i * gap, PY * .5, ps, i < n);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const fw = w - .13, fh = h - .13, fg = new THREE.ShapeGeometry(signShape(fw, fh), 12), uv = fg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + fw / 2) / fw, (uv.getY(i) + fh / 2) / fh);
  const fm = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }); fm.userData.keep = true; mesh(fg, fm, 0, 0, .1, g).castShadow = false; return g; }
function missionDoor(id, x, z, ry, doorCol = '#5b3a22', signZ = .16, tokY = 6.15, tokZ = .9) {
  const g = grp(x, 0, z, ry); const m = MISSIONS[id], D = DIFF[m.diff], col = D.color, lit = Z.venLit = Z.venLit || [], glows = Z.venGlow = Z.venGlow || [];
  // painted parts shine softly after dark (P), lamps and windows brightly (L): the door can be seen from far away at night
  if (!Z.doorM) { Z.doorM = [paint(.5), paint(.4)]; lit.push([Z.doorM[0], .04, .5], [Z.doorM[1], .3, 1.15]); } const [P, L] = Z.doorM, b = kit(), l = kit(), W = '#fff7fb', PK = '#ff9fc4';
  const dc = new THREE.Color(doorCol), hsl = {}; dc.getHSL(hsl); const tone = q => '#' + new THREE.Color().setHSL(hsl.h, Math.min(.75, hsl.s + .3), q).getHexString(), cD = tone(.74), cL = tone(.84), cK = tone(.6);
  const arch = (w, h, y0 = 0) => { const s = new THREE.Shape(); s.moveTo(-w, y0); s.lineTo(w, y0); s.lineTo(w, h); s.absarc(0, h, w, 0, PI); s.lineTo(-w, y0); return s; }, ex = (s, d, bv = .03) => { const q = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelSegments: 2, curveSegments: 22 }); q.translate(0, 0, -d / 2); return q; };
  const fr = arch(1.06, 2.22); fr.holes.push(new THREE.Path(arch(.74, 2.22, .02).getPoints(22))); b.add(ex(fr, .42), W, 0, 0, .08); // the frame
  b.add(ex(arch(.76, 2.2), .24, .01), cD, 0, 0, .03); b.add(ex(arch(.6, 2.2, .16), .05, .02), cL, 0, 0, .17); b.box(1.12, .06, .06, cK, 0, 1.02, .215); for (const e of [-1, 1]) b.add(new RoundedBoxGeometry(.44, .62, .07, 2, .03), cD, e * .275, .6, .21); // the leaf and its panels
  // a round shining window with a paw in it
  b.torus(.4, .06, W, 0, 1.78, .23, undefined, undefined, undefined, 10, 32); l.cyl(.39, .05, '#ffe9a8', 0, 1.78, .21, [PI / 2, 0, 0], 32); b.ball(.15, PK, 0, 1.7, .25, [1.12, .88, .3], undefined, 16); for (const [q, y] of [[-.19, 1.82], [-.07, 1.93], [.07, 1.93], [.19, 1.82]]) b.ball(.062, PK, q, y, .25, [1, 1.15, .4], undefined, 10);
  b.ball(.085, '#ffd24a', .47, 1.18, .28, undefined, undefined, 14); b.torus(.075, .018, '#ffd24a', .47, 1.06, .28, undefined, undefined, undefined, 6, 18);
  for (const e of [-1, 1]) { b.cone(.4, .78, W, e * .72, 3.36, .04, [0, 0, -e * .42], [1, 1, .5], 20); b.cone(.24, .5, PK, e * .71, 3.33, .15, [0, 0, -e * .42], [1, 1, .4], 16); // ears on the arch, a lamp on either side
    b.cyl(.035, .34, '#ffd24a', e * 1.24, 2.12, .1, [0, 0, PI / 2], 8); b.cone(.2, .2, PK, e * 1.4, 2.12, .14, undefined, undefined, 16); l.ball(.17, '#fff0bd', e * 1.4, 1.92, .14, undefined, undefined, 18); const s = glowSprite('#ffe2a8', 1.9, e * 1.4, 1.92, .2, g); s.visible = false; s.material.opacity = 0; glows.push(s); }
  b.mesh(P, g).userData.live = true; l.mesh(L, g).userData.live = true; const LM = led(Z, { col, n: 5, s: .6 }); strip(archPts(.9, 2.22, .33), .045, LM, g, { seg: 60 });
  signBoard(m.name.toUpperCase(), 0, 4.12, signZ, 0, Math.min(5.5, 1.2 + m.name.length * .17), .7, col, '#fff', .9, g); diffBadge(D, m.diff, 0, 4.95, signZ, g);
  // the welcome pad in front: solid, so it shows from far away and in snow, ringed with light
  const pg = new THREE.Group(); pg.position.set(0, .05, 1.55); g.add(pg); { const k = kit(), pale = '#' + new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .62).getHexString(); k.cyl(1.45, .05, W, 0, -.005, 0, undefined, 48, 1.4); k.cyl(1.18, .03, pale, 0, .012, 0, undefined, 44); k.ball(.36, W, 0, .02, .16, [1.15, .06, .9], undefined, 20); for (const [q, w] of [[-.46, -.16], [-.17, -.4], [.17, -.4], [.46, -.16]]) k.ball(.15, W, q, .02, w, [1, .12, 1.15], undefined, 14); k.mesh(P, pg).userData.live = true; }
  const rp = Array.from({ length: 40 }, (_, i) => [Math.cos(i / 40 * PI * 2) * 1.32, .035, Math.sin(i / 40 * PI * 2) * 1.32]); strip(rp, .05, led(Z, { col, n: 6, s: .5 }), pg, { closed: true, seg: 80 });
  // a curtain of light round the pad that fades out upwards, and a ring that keeps rising through it
  const cg = new THREE.CylinderGeometry(1.36, 1.32, 1.5, 40, 1, true), cc = new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .25), ca = new Float32Array(cg.attributes.position.count * 4); for (let i = 0; i < ca.length / 4; i++) ca.set([cc.r, cc.g, cc.b, cg.attributes.position.getY(i) > 0 ? 0 : .8], i * 4); cg.setAttribute('color', new THREE.BufferAttribute(ca, 4));
  const cur = mesh(cg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), 0, .78, 0, pg), rise = mesh(new THREE.TorusGeometry(1.34, .022, 6, 48), new THREE.MeshBasicMaterial({ color: cc, transparent: true, opacity: .6, depthWrite: false, toneMapped: false }), 0, .1, 0, pg); rise.rotation.x = PI / 2; fx(cur); fx(rise); cur.renderOrder = rise.renderOrder = 6;
  const pool = mesh(new THREE.PlaneGeometry(7.4, 7.4), new THREE.MeshBasicMaterial({ map: softTex(64, [[0, cc.r * 255, cc.g * 255, cc.b * 255, .75], [.4, cc.r * 255, cc.g * 255, cc.b * 255, .4], [1, cc.r * 255, cc.g * 255, cc.b * 255, 0]]), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 0, .045, 0, pg); pool.rotation.x = -PI / 2; pool.renderOrder = 3; pool.castShadow = pool.receiveShadow = false; pool.visible = false; glows.push(pool);
  pg.traverse(o => { o.userData.noSnow = true; }); (Z.lay = Z.lay || []).push({ m: pg, r: 1.3 });
  // the golden fish: floats clear above the signs, with a light beam you can see across the whole map
  const tok = new THREE.Group(); tok.position.set(0, tokY, tokZ); g.add(tok);
  const fish = goldFish(.42, tok); const coin = fish.g;
  const bub = new THREE.MeshStandardMaterial({ color: '#e8f8ff', transparent: true, opacity: .35, roughness: .1, emissive: '#bfe8ff', emissiveIntensity: .4 }); bub.userData.keep = true; for (let k = 0; k < 3; k++) sph(.07 + k * .03, bub, .75 + k * .12, .35 + k * .3, 0, tok, 10, 8);
  glowSprite(col, 3, 0, 0, 0, tok); tok.userData.noSnow = true; tok.traverse(o => { o.castShadow = false; const q = o.material; if (q && q.isMeshStandardMaterial && !q.transparent && q.emissive.getHex()) lit.push([q, q.emissiveIntensity, q.emissiveIntensity * 2.4]); });
  const beam = mesh(new THREE.CylinderGeometry(.35, .6, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .12, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), 0, 31, 0, tok); fx(beam);
  const wp = new V3(0, 0, 1.6).applyAxisAngle(new V3(0, 1, 0), ry); camBox(x, z, 2.2, 5.2, .32, ry); // the door frame and its signs
  Z.missions.push({ id, x: x + wp.x, z: z + wp.z, ry, tok, coin });
  Z.upd.push((dt, t) => { tok.rotation.y = t * 1.6; tok.position.y = tokY + Math.sin(t * 2) * .15; fish.tail.rotation.y = Math.sin(t * 9) * .45; fish.g.rotation.z = Math.sin(t * 2) * .12; cur.material.opacity = .62 + Math.sin(t * 2.2) * .16; const u = (t * .45) % 1; rise.position.y = .08 + u * 1.35; rise.material.opacity = .75 * (1 - u) * Math.min(1, u * 8); });
}

/* ================= zone builders ================= */
const BUILD = {
  gardens() {
    Z.bounds = [-90, 90, -62, 90]; Z.spawn = [0, 34, 0]; Z.night = true;
    sky([[0, '#3a2a78'], [.36, '#8a6ad0'], [.47, '#f2a6d8'], [.5, '#ffd6e8'], [.56, '#b89ad8'], [1, '#6a5a9a']], true, { col: '#fff4d8', size: 34, dir: [-.4, .5, -.6] }, 10, '#ffe0f0');
    lights({ hemi: ['#d8c8ff', '#ffc8e0', .9], sun: { col: '#ffe0f0', int: 1.1, dir: [-.4, .8, -.5] }, amb: .15 });
    Z.fog = ['#c8b0e8', 80, 430];
    ground(GRASS('#7fcf8f'), 120);
    disc(PAVE('#ffc6dc', '#fff1f6'), 0, -12, 34, 14);
    patch(PAVE('#d8c8ff', '#fff6fb'), 0, 54, 6, 72, [1, 12]); // (all the way to the race track's viewing deck)
    patch(PAVE('#d8c8ff', '#fff6fb'), -30, 22, 60, 5, [10, 1], .021);
    pawPath(0, 76, 0, 22, 22, '#ff9ec4');
    water(0, -150, 600, 170, '#3a9fe0', .18); box(600, .6, 1, M('#4a4a52'), 0, 0, -63);
    // Supertrees with a light show
    const trees = [[0, -18, 30], [16, -6, 25], [-17, -8, 27], [10, -30, 22], [-12, -32, 24], [24, -24, 18], [-26, -22, 19], [4, 4, 17], [-6, -46, 21]];
    const pts = [];
    trees.forEach(([x, z, h], i) => {
      const lat = PT(P.lattice(['#ff7fb8', '#9a7aff', '#5ac8e8'][i % 3]), 3, h / 6);
      const tm = M('#fff', { map: lat, roughness: .7, emissive: '#3a1a40', emissiveIntensity: .35 });
      mesh(new THREE.CylinderGeometry(1.0, 2.2, h, 14, 1, true), tm, x, h / 2, z);
      const cm = new THREE.MeshStandardMaterial({ color: '#ffd6ec', map: TX(P.lattice('#ff9ed8'), 8, 1), emissive: '#ff8fd8', emissiveIntensity: 1, side: THREE.DoubleSide, transparent: true, opacity: .95 }); cm.userData.keep = true;
      const can = mesh(new THREE.CylinderGeometry(h * .27, 1.0, 4, 20, 1, true), cm, x, h + 2, z); can.castShadow = true;
      for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2; pts.push(x + Math.cos(a) * h * .27, h + 4, z + Math.sin(a) * h * .27); }
      for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; pts.push(x + Math.cos(a) * 1.4, h * .55, z + Math.sin(a) * 1.4); }
      addCirc(x, z, 2.3); camCyl(x, z, 2.05, 9); Z.st = Z.st || []; Z.st.push({ cm, i });
    });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const pm = new THREE.PointsMaterial({ size: .7, map: CTX.DOT, color: '#ffe6ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const pp = new THREE.Points(pg, pm); Z.group.add(pp);
    Z.upd.push((dt, t) => { Z.st.forEach(({ cm, i }) => { const h = (t * .05 + i * .11) % 1; cm.emissive.setHSL(h, .8, .7); cm.emissiveIntensity = 1 + Math.sin(t * 2 + i) * .4; }); pm.size = .6 + Math.sin(t * 5) * .15; });
    // skyway between the two tallest
    const a = new V3(0, 20, -18), b = new V3(-17, 20, -8); const cur = new THREE.CatmullRomCurve3([a, new V3((a.x + b.x) / 2, 19, (a.z + b.z) / 2), b]);
    mesh(new THREE.TubeGeometry(cur, 30, .5, 8), M('#c9ccd6', { metalness: .6, roughness: .4, emissive: '#5a5aff', emissiveIntensity: .3 }), 0, 0, 0);
    // domes
    const dome = (x, z, r, sy, inner) => {
      const gm = new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: .22, roughness: .05, metalness: .3, side: THREE.DoubleSide, depthWrite: false });
      const d = mesh(new THREE.SphereGeometry(r, 40, 20, 0, PI * 2, 0, PI / 2), gm, x, 0, z); d.scale.y = sy; d.castShadow = false;
      const wf = mesh(new THREE.SphereGeometry(r * 1.002, 24, 10, 0, PI * 2, 0, PI / 2), new THREE.MeshBasicMaterial({ color: '#9fb8d0', wireframe: true, transparent: true, opacity: .35 }), x, 0, z); wf.scale.y = sy;
      for (let i = 0; i < 12; i++) { const s = sph(1.5 + RND() * 2.5, M('#2f6e3a', { roughness: .9, emissive: '#0a3a1a', emissiveIntensity: .4 }), x + (RND() - .5) * r, 1.5, z + (RND() - .5) * r, null, 8, 6); s.scale.y = 1.4; }
      if (inner) { cyl(1, r * .35, r * sy * .8, M('#3a5a3a', { roughness: .9, emissive: '#0a2a1a', emissiveIntensity: .5 }), x, 0, z, null, 12); const wfall = plane(2.5, r * sy * .7, new THREE.MeshBasicMaterial({ color: '#cfefff', transparent: true, opacity: .6 }), x, r * sy * .35, z + r * .2); fx(wfall); }
      const l = new THREE.PointLight('#9fe8c8', 30, r * 1.5, 1.5); l.position.set(x, r * .3, z); Z.group.add(l);
      addCirc(x, z, r);
    };
    dome(-55, 22, 22, .55, false); dome(-28, 62, 17, .9, true);
    missionDoor('dome', -28 + 17.4, 58, PI / 2, '#2f5d8a');
    // maintenance hut
    const hut = grp(20, 0, 8, -.6); const wall = M('#fff4e8', { roughness: .85 }); wall.userData.keep = true; cyl(2.9, 3.1, 3, wall, 0, 0, 0, hut, 28);
    const roof = M('#fff', { map: TX(P.berry(10), 2, 1), roughness: .6 }); roof.userData.keep = true; const rf = mesh(new THREE.SphereGeometry(3.6, 32, 18, 0, PI * 2, 0, PI / 2), roof, 0, 3, 0, hut); rf.scale.y = 1.05; { const uM = M('#ffdfe6', { roughness: .9 }); uM.userData.keep = true; const u = mesh(new THREE.CircleGeometry(3.58, 32), uM, 0, 3.01, 0, hut); u.rotation.x = PI / 2; u.castShadow = false; } // closed underneath, so no sky shows through under the roof
    const lf = M('#7cc95a', { roughness: .8 }); lf.userData.keep = true; for (let i = 0; i < 7; i++) { const l = sph(1.3, lf, Math.cos(i * .9) * 1.1, 6.6, Math.sin(i * .9) * 1.1, hut, 12, 8); l.scale.set(1, .22, .5); l.rotation.y = -i * .9; } cyl(.15, .2, 1, lf, 0, 6.6, 0, hut, 8);
    for (const a of [.9, 2.4, 4]) { const w = mesh(new THREE.CircleGeometry(.45, 20), M('#bfe6ff', { roughness: .2 }), Math.sin(a) * 3.02, 1.7, Math.cos(a) * 3.02, hut); w.rotation.y = a; }
    addCirc(20, 8, 3.3); camCyl(20, 8, 3.1, 3); camCyl(20, 8, 3.6, 3.8, 3); strawberry(26, 3, .8); strawberry(14.5, 13.5, .55); mushroom(24, 14, 1.1); mushroom(11, 4, .8);
    missionDoor('hut', 20 + Math.sin(-.6) * 3.15, 8 + Math.cos(-.6) * 3.15, -.6, '#ff8fb8', .62); // the round roof bulges out: the sign floats in front of it
    // Marina Bay skyline
    const mbs = grp(70, 0, -120, -.25); const twr = ['#ffd6e6', '#e2d6ff', '#d6f0ff'];
    for (let i = 0; i < 3; i++) { const t = box(11, 70, 18, M('#fff', { map: TX(P.cuteFacade(twr[i], '#ffffff', '#fff1c0', 6, 24, i + 3), 1, 1), emissive: '#fff', emissiveMap: TX(P.emissiveWindows({ cols: 6, rows: 24, lit: .25, s: i + 3 })), emissiveIntensity: .35, roughness: .7 }), -26 + i * 26, 0, 0, mbs); t.rotation.z = (i - 1) * .02; t.material.userData.keep = true; }
    const deck = M('#ffffff', { roughness: .6 }); deck.userData.keep = true; const sb = mesh(new THREE.CapsuleGeometry(4, 92, 8, 16), deck, 8, 72, 0, mbs); sb.rotation.z = PI / 2; sb.scale.z = 1.6;
    const city = ['#ffd6e6', '#e2d6ff', '#d6f0ff', '#d8f5d8', '#fff0c8'];
    for (let i = 0; i < 16; i++) { const h = 30 + RND() * 60, c = city[i % 5]; const b = box(12 + RND() * 10, h, 12, M('#fff', { map: TX(P.cuteFacade(c, '#ffffff', '#fff1c0', 4, Math.round(h / 4), 20 + i), 1, 1), roughness: .8 }), -160 + i * 20, 0, -175 - RND() * 30); b.material.userData.keep = true; const top = sph(7, M(c), b.position.x, h, b.position.z, null, 16, 8); top.scale.y = .5; }
    // Singapore Flyer: twin rims on a hub, spokes hub-to-rim only, pastel capsules outside the rim, A-frame legs, terminal
    {
      const fl = grp(-90, 0, -120, .35), HY = 36, RR = 26; const keep = m => (m.userData.keep = true, m);
      const steel = keep(M('#f4f1f8', { metalness: .3, roughness: .45 })), rimM = keep(new THREE.MeshStandardMaterial({ color: '#eef6ff', emissive: '#7fd8ff', emissiveIntensity: .9, roughness: .4 }));
      const wheel = grp(0, HY, 0, 0, fl);
      for (const z of [-1.3, 1.3]) mesh(new THREE.TorusGeometry(RR, .42, 8, 90), rimM, 0, 0, z, wheel);
      const hub = mesh(new THREE.CylinderGeometry(1.7, 1.7, 3.6, 20), steel, 0, 0, 0, wheel); hub.rotation.x = PI / 2;
      const NS = 28;
      for (let i = 0; i < NS; i++) { const a = i / NS * PI * 2; for (const z of [-1.3, 1.3]) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, RR - 1.6, 4), steel); sp.position.set(Math.cos(a) * (RR / 2 + .8), Math.sin(a) * (RR / 2 + .8), z * .8); sp.rotation.z = a - PI / 2; wheel.add(sp); } }
      for (let i = 0; i < NS; i++) { const a = i / NS * PI * 2; const tie = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, 2.6), steel); tie.position.set(Math.cos(a) * RR, Math.sin(a) * RR, 0); wheel.add(tie); }
      const pods = ['#ffd6e6', '#e2d6ff', '#d6f0ff', '#d8f5d8', '#fff0c8'], glass = keep(new THREE.MeshStandardMaterial({ color: '#c8ecff', emissive: '#bfe8ff', emissiveIntensity: .55, roughness: .15, metalness: .1 }));
      for (let i = 0; i < NS; i++) { const a = (i + .5) / NS * PI * 2, r = RR + 1.55; const pod = new THREE.Group(); pod.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); wheel.add(pod);
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 2.2, 6, 14), keep(M(pods[i % 5], { roughness: .5 }))); body.rotation.x = PI / 2; pod.add(body);
        const win = new THREE.Mesh(new THREE.CapsuleGeometry(1.08, 1.9, 6, 14), glass); win.rotation.x = PI / 2; pod.add(win);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(.18, 1.3, .18), steel); arm.position.set(-Math.cos(a) * .9, -Math.sin(a) * .9, 0); arm.rotation.z = a - PI / 2; pod.add(arm); }
      // A-frame legs from the ground up to the hub, two each side
      const leg = (x0, z0, z1) => { const a = new V3(x0, 0, z0), b = new V3(0, HY, z1), d = b.clone().sub(a), L = d.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(.55, .8, L, 12), steel); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); fl.add(m); };
      for (const s of [-1, 1]) { leg(-11, s * 6, s * 2.4); leg(11, s * 6, s * 2.4); }
      const axle = mesh(new THREE.CylinderGeometry(.6, .6, 7, 12), steel, 0, HY, 0, fl); axle.rotation.x = PI / 2;
      // terminal building with a soft pastel roof
      const term = box(34, 6, 14, keep(M('#fff7fb', { roughness: .7 })), 0, 0, 2, fl); const roofT = mesh(new THREE.CapsuleGeometry(7, 22, 6, 16), keep(M('#ffc2da', { roughness: .6 })), 0, 6, 2, fl); roofT.rotation.z = PI / 2; roofT.scale.set(.32, 1, 1);
      Z.upd.push(dt => { wheel.rotation.z -= dt * .02; });
    }
    // lamps, benches, flowers
    for (let i = 0; i < 8; i++) lamp(-3.5, 24 + i * 8, '#ffd9a8'), lamp(3.5, 20 + i * 8, '#ffd9a8');
    for (let i = 0; i < 6; i++) bench(-6, 26 + i * 9, PI / 2);
    for (let i = 0; i < 14; i++) flowers(-60 + RND() * 120, 10 + RND() * 70, 3, 22);
    for (let i = 0; i < 6; i++) { const x = (RND() < .5 ? -1 : 1) * (10 + RND() * 30), z = 30 + RND() * 45; if (Math.abs(x) > 7) (i % 2 ? mushroom : strawberry)(x, z, .7 + RND() * .6); }
    for (let i = 0; i < 14; i++) { const x = (RND() < .5 ? -1 : 1) * (40 + RND() * 40), z = -40 + RND() * 120; if (Math.hypot(x + 55, z - 22) > 26 && Math.hypot(x + 28, z - 62) > 21) rainTree(x, z, 1 + RND() * .4); }
  },
  punggol() {
    Z.bounds = [-80, 80, -80, 80]; Z.spawn = [20, 40, 0];
    sky([[0, '#8a9ae8'], [.32, '#e8a6d8'], [.46, '#ffc0b0'], [.5, '#ffe6c0'], [1, '#c8a0b8']], false, { col: '#fff0c8', size: 70, dir: [-1, .12, .1] }, 16, '#fff0f6');
    lights({ hemi: ['#ffe0ec', '#c8a8b8', .8], sun: { col: '#ffd0b0', int: 1.7, dir: [-1, .45, .15] } });
    Z.fog = ['#f0c8d4', 90, 430];
    ground(GRASS('#8fd69a'), 120);
    // waterway along z with bridges
    water(0, -9, 18, 182, '#45b2e6', .07); patch(deck(P.planks('#9a7a52')), -10.5, -9, 3, 182, [1, 36.4], .03); patch(deck(P.planks('#9a7a52')), 10.5, -9, 3, 182, [1, 36.4], .03); // (it ends in a straight bank just behind the south fence, before the race track)
    for (const z of [-30, 30]) { box(18, .5, 4, M('#d8d0c0', { roughness: .7 }), 0, 0, z); for (const s of [-1.9, 1.9]) box(18, 1.1, .12, M('#ff7a2a'), 0, .5, z + s); }
    addBox(0, -60, 18, 56); addBox(0, 0, 18, 56); addBox(0, 60, 18, 56);
    const cols = ['#5ac8b8', '#ffb347', '#ff7fa8', '#7f9cf5', '#9ed36a', '#c38cf0'];
    for (let i = 0; i < 8; i++) (i % 2 ? mushroom : strawberry)(-24 - RND() * 8, -40 + i * 11, .7 + RND() * .4);
    [[-40, -50, 0], [-45, -10, PI / 2], [-40, 35, 0], [45, -45, 0], [50, -5, PI / 2], [38, 62, 0]].forEach(([x, z, ry], i) => hdb(x, z, ry, cols[i], 12 + ri(6), false, i + 3));
    // LRT viaduct + train
    for (let x = -78; x <= 78; x += 12) { box(1.4, 8, 1.4, M('#c9c4b8'), x, 0, -66); addCirc(x, -66, 1); camBox(x, -66, 1.4, 8, 1.4); }
    box(160, .8, 4, M('#d8d2c4'), 0, 8, -66);
    const tr = grp(-70, 8.8, -66); box(14, 3, 2.8, M('#f4f4f4', { roughness: .4 }), 0, 0, 0, tr); box(14, 1, 2.85, M('#2fb3a6'), 0, .6, 0, tr); box(13, .9, 2.9, M('#1a2a3a', { roughness: .2, metalness: .5 }), 0, 1.6, 0, tr);
    Z.upd.push((dt, t) => { const k = (t * .06) % 2, u = k < 1 ? k : 2 - k; tr.position.x = -70 + u * 140; });
    // boathouse (easy) + storeroom door at block (mid)
    const bh = grp(17, 0, 14, -PI / 2); box(7, 3.2, 5, M('#fff', { map: PT(P.planks('#4f6170'), 2, 1), roughness: .8 }), 0, 0, 0, bh); box(7.6, .4, 5.6, M('#2a3a48'), 0, 3.2, 0, bh); addBox(17, 14, 5.4, 7.4); camBox(17, 14, 7.2, 3.6, 5.2, -PI / 2);
    missionDoor('boat', 17 + 2.6, 14, PI / 2, '#3c4a55');
    missionDoor('store', -39.7, -4, PI / 2, '#7a8a96');
    for (let i = 0; i < 12; i++) lamp(-12.5, -70 + i * 13, '#ffe0b0'), lamp(12.5, -64 + i * 13, '#ffe0b0');
    for (let i = 0; i < 16; i++) { const x = (RND() < .5 ? -1 : 1) * (18 + RND() * 12), z = -55 + RND() * 120; rainTree(x, z, .9 + RND() * .3); }
    for (let i = 0; i < 6; i++) bench(-14.2, -50 + i * 20, PI / 2);
    pawPath(20, 40, 20, 18, 14, '#ffb3cf');
  },
  amk() {
    Z.bounds = [-80, 80, -75, 75]; Z.spawn = [-11, 34, 0]; // on the pavement beside the main road, not in the traffic
    sky([[0, '#6aaef0'], [.42, '#a8d4fa'], [.5, '#e8f4ff'], [1, '#c8d8e8']], false, { col: '#fff6d8', size: 50, dir: [.3, .9, .4] }, 18);
    lights({ hemi: ['#e6f2ff', '#f0d8e0', .75], sun: { col: '#fff4e0', int: 1.8, dir: [.4, .9, .5] } });
    Z.fog = ['#dcecf8', 90, 430];
    ground(PAVE('#ffe2c8', '#fff8ee', '#ffffff', 12), 60);
    patch(A.asphaltCanvas(), 0, 37, 12, 126, [1, 7.6], .025); /* the main road ends in a T-junction in front of AMK Hub */ patch(A.asphaltCanvas(), -20, 0, 12, 240, [1, 14], .026, PI / 2); // the cross road carries on out of town to the east
    Z.gatePref = { punggol: [73, 15, 1, 0] }; Z.standAt = [[-16, 27.5], [-15.5, 25], [-17, 23.5], [-16, 30], [-19, 27], [-14, 22]]; // welcome stand on the pavement just ahead of where you arrive // the Punggol gate stands beside the road where it leaves town
    // AMK Hub mall
    const mall = building({ x: 0, z: -45, w: 64, d: 32, h: 18, face: P.cuteFacade('#ffd6e6', '#ffffff', '#c6e8ff', 10, 4, 7), rep: [3, 1], roof: '#ffb3cf' });
    { const fm = mall.children[0].material[4], e = TX(P.emissiveWindows({ cols: 10, rows: 4, lit: .6, s: 5 }), 3, 1); fm.emissive = new THREE.Color('#ffd9a0'); fm.emissiveMap = e; fm.emissiveIntensity = 0; (Z.nightWin = Z.nightWin || []).push(fm); }
    signBoard('AMK HUB', 0, 19.6, -28.9, 0, 14, 3, '#ff6f9f', '#fff', 1);
    box(66, .4, 6, M('#d0cdc6'), 0, 5.4, -27); for (const x of [-30, -15, 0, 15, 30]) cyl(.25, .25, 5.4, M('#aaa'), x, 0, -24.5, null, 10), addCirc(x, -24.5, .3);
    missionDoor('cinema', 26, -29.1, 0, '#3a1420', .16, 6.3, 6.4); // its fish swims in front of the mall's canopy, not hidden on top of it
    // bus interchange
    busPark(48, -13.5);
    // hawker centre
    const hc = grp(-38, 0, 22); box(24, .5, 16, M('#c95a3a', { roughness: .7 }), 0, 6, 0, hc); const rf = mesh(new THREE.ConeGeometry(15, 3, 4), M('#b04a2e', { roughness: .7 }), 0, 7.9, 0, hc); rf.rotation.y = PI / 4; rf.scale.set(1.15, 1, .78);
    for (const x of [-11, -3.5, 3.5, 11]) for (const z of [-7.5, 7.5]) { cyl(.3, .3, 6, M('#d8d0c0'), x, 0, z, hc, 10); addCirc(-38 + x, 22 + z, .35); }
    for (let i = 0; i < 6; i++) { const tx = -46 + (i % 3) * 8, tz = 18 + Math.floor(i / 3) * 8; cyl(.9, .9, .06, M('#e9e3d6'), tx, .75, tz, null, 16); cyl(.1, .1, .75, M('#888'), tx, 0, tz, null, 8); for (let k = 0; k < 4; k++) { const a = k * PI / 2; cyl(.2, .2, .45, M('#d84a3a'), tx + Math.cos(a) * 1.3, 0, tz + Math.sin(a) * 1.3, null, 10); } addCirc(tx, tz, 1.1); }
    box(22, 4.7, 2, M('#e2ddd2'), -38, 0, 14 - 1); addBox(-38, 13, 22, 2); camBox(-38, 13, 22, 4.7, 2); // stall wall: stall signs on the front, the back-kitchen door and its sign on the back
    for (let i = 0; i < 5; i++) signBoard(['CHICKEN RICE', 'CHAR KWAY TEOW', 'LAKSA', 'KOPI · TEH', 'SATAY'][i], -46 + i * 4, 2.9, 14.06, 0, 3.6, .7, ['#c8322b', '#1f4f8f', '#e07a1a', '#3a2a1a', '#2f6b3a'][i], '#fff', .8);
    // paper lanterns over the tables, lit after dark
    ['#ff9ec4', '#ffd98a', '#9fdcf0', '#c9b2ff', '#9be3a8', '#ffb38a'].forEach((c, i) => { const x = -46 + (i % 3) * 8, z = 18 + Math.floor(i / 3) * 8, lm = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .5, roughness: .7 }); lm.userData.keep = true;
      cyl(.015, .015, 1.1, M('#6a5a60'), x, 4.9, z, null, 5); const b = sph(.42, lm, x, 4.6, z, null, 18, 12); b.scale.y = .85; b.castShadow = false; for (const dy of [.34, -.36]) cyl(.17, .17, .07, M('#c2503a'), x, 4.6 + dy, z, null, 12);
      (Z.lamps = Z.lamps || []).push({ x, z, h: 4.6 }); (Z.lampFx = Z.lampFx || []).push({ bulb: lm, glow: glowSprite('#ffd9a0', 2.6, x, 4.6, z) }); });
    signBoard('HAWKER CENTRE', -38, 6.9, 30.1, PI, 8, 1.2, '#7a2a1a', '#ffe9b0');
    missionDoor('kitchen', -38, 12.0 + 0, PI, '#8a8f94');
    // HDB around
    const cols = ['#d86a3a', '#3a8ad8', '#d8b83a', '#6ab83a'];
    [[-55, -45, PI / 2], [65, -50, PI / 2], [60, 50, 0], [-60, 60, 0]].forEach(([x, z, ry], i) => hdb(x, z, ry, cols[i], 12 + ri(5), false, i + 11));
    for (let i = 0; i < 14; i++) { const x = (RND() - .5) * 140, z = 35 + RND() * 30; if (Math.abs(x) > 8 && Math.hypot(x + 11, z - 34) > 6) rainTree(x, z, 1 + RND() * .3); }
    for (let i = 0; i < 8; i++) { const x = (RND() < .5 ? -1 : 1) * (12 + RND() * 14), z = 30 + RND() * 30; if (Math.hypot(x + 11, z - 34) < 5) continue; (i % 2 ? mushroom : strawberry)(x, z, .7 + RND() * .4); flowers(x + 2, z + 2, 2, 14); }
    pawPath(-11, 62, -11, 37, 14, '#ffb3cf');
    for (let i = 0; i < 10; i++) lamp(-7.5, -60 + i * 13), lamp(7.5, -60 + i * 13);
  },
  ecp() {
    Z.bounds = [-90, 90, -50, 58]; Z.spawn = [0, -12, PI];
    sky([[0, '#5aa8f0'], [.42, '#9ad4fa'], [.5, '#e8f8ff'], [1, '#bfe0ee']], false, { col: '#fffbe8', size: 60, dir: [-.2, .8, .6] }, 20);
    lights({ hemi: ['#e8f6ff', '#ffe8c8', .75], sun: { col: '#fff6e4', int: 1.8, dir: [-.25, .85, .5] } });
    Z.fog = ['#dcf0fa', 90, 470];
    ground(GRASS('#94da8e'), 120);
    patch(SAND, 0, 32, 600, 40, [50, 4], .02); Z.sand = [[-300, 300, 12, 52, 47]]; // footprints on the beach (damp past z 47)
    water(0, 202, 800, 300, '#2f9be6', .3); foam(0, 52.5, 600);
    patch(A.asphaltCanvas(), 0, 4, 5, 300, [1, 30], .03, PI / 2); patch(PAVING('#c9b48a', '#b8a378', 4), 0, -4, 300, 3, [60, 1], .031);
    for (let i = 0; i < 30; i++) palm(-85 + i * 6 + RND() * 3, 16 + RND() * 8, .9 + RND() * .4);
    for (let i = 0; i < 14; i++) rainTree(-85 + i * 13 + RND() * 4, -30 - RND() * 14, 1 + RND() * .3);
    dressSea(Z, RND, { addBox, addCirc, lotClear });
    for (let i = 0; i < 5; i++) { const x = -70 + i * 35; const um = grp(x, 0, 36); cyl(.05, .05, 2.4, M('#eee'), 0, 0, 0, um, 6); mesh(new THREE.ConeGeometry(1.6, .7, 10), M(pick(['#e64a3b', '#2f7ae5', '#f2b632', '#2fb36a'])), 0, 2.5, 0, um); }
    // lifeguard tower
    const lt = grp(18, 0, 34); for (const x of [-1.6, 1.6]) for (const z of [-1.6, 1.6]) box(.25, 3, .25, M('#b08a5a'), x, 0, z, lt);
    box(4.2, 2.6, 4.2, M('#fff', { map: PT(P.planks('#e04a3a'), 2, 1) }), 0, 3, 0, lt); box(3.2, 2.6, 3.2, M('#fff', { map: PT(P.planks('#f4f4f4'), 2, 1) }), 0, 0, 0, lt); const rf = mesh(new THREE.ConeGeometry(3.5, 1.2, 4), M('#f4f4f4'), 0, 6.2, 0, lt); rf.rotation.y = PI / 4;
    signBoard('LIFEGUARD', 18, 6.0, 31.85, PI, 3.2, .7, '#c8322b', '#fff');
    addBox(18, 34, 4, 4); camBox(18, 34, 3.2, 3, 3.2); camBox(18, 34, 4.3, 4, 4.3, 0, 2.6);
    missionDoor('tower', 18, 32.3, PI, '#e04a3a', .66, 7.7); // its name sign sits on the front of the hut, not hidden inside it
    // bunker in the dunes
    const bk = grp(-42, 0, -18); const bm = mesh(new THREE.SphereGeometry(9, 24, 10, 0, PI * 2, 0, PI / 2), M('#6f8a4a', { roughness: 1 }), 0, 0, 0, bk); bm.scale.y = .45; box(7, 3.4, 3, M('#fff', { map: PT(P.concrete('#8a877e'), 2, 1) }), 0, 0, 7.2, bk); addCirc(-42, -18, 8.6); camBox(-42, -10.8, 7, 3.4, 3); camCyl(-42, -18, 8.4, 1.6); camCyl(-42, -18, 7, 1.2, 1.6);
    missionDoor('bunker', -42, -18 + 8.75, 0, '#4a4a42');

    for (let i = 0; i < 9; i++) bench(-60 + i * 15, -8, 0);
    for (let i = 0; i < 8; i++) { const x = -75 + i * 20 + RND() * 6; (i % 2 ? mushroom : strawberry)(x, -18 - RND() * 6, .7 + RND() * .5); }
    for (let i = 0; i < 12; i++) lamp(-80 + i * 15, -1);
  },
  changi() {
    Z.bounds = [-85, 85, -60, 58]; Z.spawn = [0, 28, 0]; Z.night = true; // the runway (z 66-82) is behind the airside fence
    Z.gatePref = { ecp: [-79, 24, -1, 0], punggol: [-78.5, -11, -1, 0] }; // Punggol: out at the west end of the terminal forecourt, in the open // the East Coast Park gate stands on the west side, between the Jewel and the jets
    sky([[0, '#5a4aa8'], [.36, '#b08ad8'], [.46, '#ffa8b8'], [.5, '#ffd8b0'], [.53, '#d8a8c8'], [1, '#7a6a9a']], true, { col: '#ffc8a0', size: 60, dir: [1, .08, .3] }, 12, '#ffe8f0');
    lights({ hemi: ['#f0d0ff', '#d8b0c8', .9], sun: { col: '#ffc0a0', int: 1.6, dir: [1, .35, .3] }, amb: .1 });
    Z.fog = ['#d8b8d8', 90, 460];
    ground(Object.assign(PAVE('#e3daf6', '#f7e2ee', '#b7a8d6', 6, .85), { kind: 'tarmac' }), 60); // the apron: big pastel slabs, lilac and pink
    patch(PAVE('#ffe9d6', '#fff6ea', '#e2c4b4', 10, .8), 0, -13, 200, 26, [20, 3], .02);
    patch(A.asphaltCanvas(true), 0, -22.6, 170, 6, [17, 1], .025);
    dressChangi({ Z, RND, addBox, addCirc, signBoard, lamp, palm, bench });
    missionDoor('baggage', -30, -34.1, 0, '#7a8a96');
    missionDoor('control', 48, 11.2, 0, '#5a6a7a', .16, 7.8);
    for (const fx0 of [-62, -38, 46, 66]) flowers(fx0, -14, 2.2, 14);
    pawPath(0, 22, 0, -20, 14, '#ffb3cf');
    airfield();
  },
  poppiloo() {
    Z.bounds = [-96, 84, -50, 58]; Z.spawn = [-83.4, -14, -PI / 2]; Z.hub = [-37, -14, -PI / 2]; // the hub: shops, fountain and stalls gather round this square, not round the portal
    sky([[0, '#6ab4f4'], [.42, '#b4defc'], [.5, '#fbeffa'], [1, '#cfe6f4']], false, { col: '#fff4e4', size: 60, dir: [-.2, .8, .6] }, 22);
    lights({ hemi: ['#f0f4ff', '#ffe0ec', .8], sun: { col: '#fff4e4', int: 1.8, dir: [-.35, .85, .5] } });
    Z.fog = ['#e4effa', 130, 760];
    const tree = (x, z, s, leaf, solid = true) => { leafyTree(x, z, s, RND, { kind: RND() < .3 ? 'rain' : 'round', leaf }, treeG()); if (solid) { addCirc(x, z, .5 * s); (Z.canopy = Z.canopy || []).push([x, z, 3 * s]); } return treeG().children[treeG().children.length - 1]; };
    buildPoppiloo({ Z, RND, addBox, addCirc, camBox, camCyl, camWall, signBoard, lamp, bench, palm, flowers, patch, disc, deck: c => deck(P.planks(c)), PAVE, GRASS, SAND, tree, missionDoor, mushroom, strawberry, dressSea, lotClear, water, foam, ground, setFall });
  }
};
// Changi, past where kitties can walk: grass round the apron and the runway, trees, hangars and the sea, so the
// view over the fence (and from the control tower's windows) is a real airfield
function airfield() {
  const GR = GRASS('#8fd69a');
  for (const q of [patch(GR, 0, 117, 600, 66, [60, 7]), ...[-1, 1].map(s => patch(GR, s * 200, -2, 196, 120, [20, 12])), patch(GR, 0, -182, 600, 236, [60, 24])]) { q.position.y = .027; low(q); }
  water(0, 300, 640, 300, '#3a9fe0', .2);
  const far = grp(0, 0, 0), wall = M('#f6f1fb', { roughness: .7 }), dark = M('#7d8bb8', { roughness: .5 }), yl = M('#ffd23a', { roughness: .8 }); for (const m of [wall, dark, yl]) m.userData.keep = true;
  const pal = ['#ffb3d0', '#c9b2ff', '#9fdcf0', '#ffd98a'], prev = CTX.g;
  [[-118, 128], [-84, 128], [-50, 128], [64, 130], [98, 130]].forEach(([x, z], i) => { const rm = M(pal[i % 4], { roughness: .6 }); rm.userData.keep = true; // hangars with round roofs, doors to the runway
    box(26, 7, 18, wall, x, 0, z, far); const rf = mesh(new THREE.CylinderGeometry(13, 13, 18.6, 28, 1, false, -PI / 2, PI), rm, x, 7, z, far); rf.rotation.x = -PI / 2; rf.scale.z = .42; box(18, 6, .3, dark, x, 0, z - 9.1, far); for (const d of [-4.5, 0, 4.5]) box(.25, 6, .1, wall, x + d, 0, z - 9.3, far);
    signBoard('HANGAR ' + (i + 1), x, 7.6, z - 9.35, PI, 6, 1.3, pal[i % 4], '#fff', .5, far); });
  CTX.g = far; for (const [x, z, w, d] of [[-18, 52, .3, 14], [25, 54, .3, 10], [-60, 55, .3, 8]]) box(w, .02, d, yl, x, .05, z); CTX.g = prev; // lead-in lines from the stands
  CTX.g = Z.group; for (let i = 0; i < 16; i++) { const x = -150 + i * 20 + RND() * 8; if (x > -30 && x < 50) rainTree(x, 118 + RND() * 24, 1.3 + RND() * .5); } for (let i = 0; i < 10; i++) rainTree(-135 + i * 30 + RND() * 12, -72 - RND() * 14, 1.4 + RND() * .5); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) rainTree(s * (106 + RND() * 30), -20 + i * 18 + RND() * 8, 1.2 + RND() * .4); CTX.g = prev;
}

/* ================= NPCs ================= */
const NAMES = ['Uncle Tan', 'Auntie Mei', 'Ravi', 'Siti', 'Jun Hao', 'Priya', 'Ah Boy', 'Mr Lim', 'Nurul', 'Wei Ling', 'Kumar', 'Farah', 'Marcus', 'Jia Hui', 'Ah Ma', 'Darren', 'Aisyah', 'Mr Goh'];
const GEN = ["Wah, so hot today sia. Need bubble tea.", "You tried the escape rooms? Easy one only 1 or 2 rooms lah.", "My friend did a Hard one. Four rooms, got countdown some more!", "The Extreme one at Changi, every room got FOUR locks. Four! Siao liao.", "Don't anyhow press the codes ah. Hard locks jam if you keep guessing.", "Shiok! Just finished my chicken rice.", "Can lah, sure can one. Just bring your notebook.", "Eh, if you finish faster than expected, they give you extra golden fish leh.", "Every time you go back in, the codes change. Cannot memorise one.", "I heard the Mid ones have two or three rooms.", "Look at the glowing coins. That's where the rooms are.", "Use the notebook leh. Write everything down.", "Hints got limit one. Hard only four, Extreme five for the whole thing!", "Walao, my rank still New Recruit. Ten golden fish then Lock Picker.", "Got hidden lucky golden fish inside the rooms. Drag things around.", "Weather very nice today, right?", "Later I go makan. Want to come?", "Sometimes the clue is under the rug one. Check properly."];
const LOCAL = {
  gardens: ["The Supertrees light up every night, very nice one.", "The hut under the big Supertree got a golden fish on top. Go see.", "The dome archive is Mid level. Two or three rooms.", "Walk along the bay, can see the whole skyline."],
  punggol: ["The LRT come very fast one.", "Cycling along the waterway damn shiok.", "Block 268 storeroom ah? The town council lock everything.", "The boathouse one quite easy. Good for start."],
  amk: ["Hawker centre got the best char kway teow.", "Waiting for my bus so long already.", "The cinema upstairs? Hard one. Four, five rooms with timer.", "Uncle at the back kitchen always lock up early."],
  ecp: ["Later go eat satay by the lagoon.", "People say the old bunker got four rooms inside. And a timer!", "The lifeguard tower one is easy. Try that first.", "Wah the sea breeze very nice."],
  poppiloo: ["Wah, the kitty wheel so tall! From the top can see Changi Airport.", "I come here every day to feed the koi. They know my face already.", "The waterfall at the entrance very shiok, right?", "You see the pirate ship on the beach? Captain Whiskers lock people inside one!", "Sunset at Poppiloo, then shooting stars. So nice."],
  changi: ["Flight delayed again. Never mind, can explore.", "The indoor waterfall very nice ah.", "Control Tower Lockdown is Extreme. Must be fast to get the bonus.", "Baggage Hall B got four or five rooms. Don't play play."]
};
function freePoint(r = .6) { for (let k = 0; k < 60; k++) { const b = Z.bounds; const x = b[0] + 4 + RND() * (b[1] - b[0] - 8), z = b[2] + 4 + RND() * (b[3] - b[2] - 8); if (Z.hub && x < Z.spawn[0] + 9) continue; if (!blockedW(x, z, r + .4)) return [x, z]; } return [Z.spawn[0], Z.spawn[1]]; }
function makeNPCs(id, n = 10) {
  for (let i = 0; i < n; i++) {
    const look = randomLook(RND); const av = makeAvatar(look, { shells: 12, lowShells: 8 }); const [x, z] = freePoint(); av.g.position.set(x, 0, z); Z.group.add(av.g);
    Z.npcs.push({ av, name: NAMES[(i * 7 + id.length) % NAMES.length], lines: [...GEN, ...LOCAL[id], ...LOCAL[id]], tgt: null, wait: RND() * 4, speed: 1.1 + RND() * .5, ry: RND() * 6, talkT: 8 + RND() * 20, bubble: null, bubbleT: 0, look });
  }
}
export function updateNPCs(dt, t, px, pz) {
  for (const n of Z.npcs) {
    const p = n.av.g.position; let sp = 0; if (Z.deckY) p.y = Z.deckY(p.x, p.z); // (over the bridge)
    const dP = Math.hypot(px - p.x, pz - p.z);
    if (n.face && t < n.face) { n.ry = Math.atan2(px - p.x, pz - p.z); }
    else if (n.wait > 0) n.wait -= dt;
    else {
      if (!n.tgt) { const [x, z] = freePoint(); const d = Math.hypot(x - p.x, z - p.z); n.tgt = d > 45 ? [p.x + (x - p.x) * 45 / d, p.z + (z - p.z) * 45 / d] : [x, z]; }
      const dx = n.tgt[0] - p.x, dz = n.tgt[1] - p.z, d = Math.hypot(dx, dz);
      if (d < .6 || dP < 1.2) { if (d < .6) { n.tgt = null; n.wait = 2 + RND() * 6; } }
      else { const nx = p.x + dx / d * n.speed * dt, nz = p.z + dz / d * n.speed * dt; if (blockedW(nx, nz, .35)) { n.tgt = null; n.wait = .5; } else { p.x = nx; p.z = nz; sp = n.speed; } n.ry = Math.atan2(dx, dz); }
    }
    let dr = angN(n.ry - n.av.g.rotation.y); n.av.g.rotation.y += dr * Math.min(1, dt * 6);
    n.av.anim(sp, dt);
    n.talkT -= dt; if (n.talkT < 0) { n.talkT = 14 + RND() * 25; if (dP < 22) { n.bubble = pick(n.lines); n.bubbleT = t + 5; } }
    if (n.bubble && t > n.bubbleT) n.bubble = null;
  }
}
export function npcTalk(n, t) { n.bubble = pick(n.lines); n.bubbleT = t + 6; n.face = t + 4; n.wait = Math.max(n.wait, 4); return n.bubble; }

/* ================= Wonder Vault + fireworks launcher (one of each per zone) ================= */
const KEEP = m => { m.userData.keep = true; return m; };
// local (lx, lz) of a group at (x, z) turned by ry -> world
const toW = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
function onRoad(x, z, m = 0) {
  for (const p of Z.paths || []) { if (p.kind !== 'road' && p.kind !== 'deck' && p.kind !== 'lot') continue; const c = Math.cos(-p.ry), s = Math.sin(-p.ry), dx = x - p.x, dz = z - p.z; if (Math.abs(dx * c - dz * s) < p.w / 2 + m && Math.abs(dx * s + dz * c) < p.d / 2 + m) return true; }
  return false;
}
function lotClear(x, z, r) {
  for (const rr of [0, r * .5, r, r + 1, r + 2.5]) for (let a = 0; a < 16; a++) if (blockedW(x + Math.cos(a / 16 * PI * 2) * rr, z + Math.sin(a / 16 * PI * 2) * rr, .3)) return false;
  for (const c of Z.canopy || []) if (Math.hypot(c[0] - x, c[1] - z) < c[2] + r) return false; // keep out from under big trees
  for (const w of Z.wet || []) if (x > w[0] - r - 1 && x < w[1] + r + 1 && z > w[2] - r - 1 && z < w[3] + r + 1) return false;
  for (const m of Z.missions) if (Math.hypot(m.x - x, m.z - z) < r + 8) return false;
  for (const s of Z.spots) if (Math.hypot(s.cx - x, s.cz - z) < r + s.r + 3) return false;
  for (const c of Z.noLot || []) if (Math.hypot(c[0] - x, c[1] - z) < c[2] + r) return false;
  if (onRoad(x, z, r + .6)) return false; // never on a road, a boardwalk or the bus park
  return Math.hypot(Z.spawn[0] - x, Z.spawn[1] - z) > r + 3;
}
// try spots around the spawn (side, forward in metres, as the player first looks), further out each round
// a gate at the edge of the zone for each road, on the side the neighbour lies (by the Singapore map)
// The gate to the next zone: a rounded kitty arch (pastel with a white rim, ears on top and a paw badge), filled with a
// softly swirling pastel portal, sparkles drifting up through it, a glow on the ground and a little signpost beside it.
const PORTAL_V = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const PORTAL_F = `uniform float uT, uO; uniform vec3 uA, uB, uC; varying vec2 vP;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec2 q = vP - vec2(0., 2.55); float r = length(q * vec2(1., .82)), a = atan(q.y, q.x);
  float sw = sin(a * 3. + r * 3.2 - uT * 1.6) * .5 + .5, sw2 = sin(a * 2. - r * 4.5 + uT * 1.1) * .5 + .5;
  vec3 col = mix(uA, uB, sw); col = mix(col, uC, sw2 * .45);
  col = mix(col, vec3(1.), smoothstep(1.4, 0., r) * .55);                       // a bright heart in the middle
  vec2 g = floor(vP * 9.), f = fract(vP * 9.) - .5; float tw = step(.97, h(g)) * (.5 + .5 * sin(uT * 4. + h(g + 3.) * 30.)) * smoothstep(.22, .0, length(f)); col += tw * .8; // round twinkles
  gl_FragColor = vec4(col, .86 * uO); }`;
function portalGate(g, name) {
  const W = 2.2, Hs = 2.55, T = .42; // opening half-width, straight height, frame thickness
  const arch = w => { const sh = new THREE.Shape(); sh.moveTo(-w, 0); sh.lineTo(-w, Hs); sh.absarc(0, Hs, w, PI, 0, true); sh.lineTo(w, 0); sh.closePath(); return sh; };
  // an upside-down U: outer edge up and over, then back along the inner edge
  const band = (wo, wi) => { const sh = new THREE.Shape(); sh.moveTo(-wo, 0); sh.lineTo(-wo, Hs); sh.absarc(0, Hs, wo, PI, 0, true); sh.lineTo(wo, 0); sh.lineTo(wi, 0); sh.lineTo(wi, Hs); sh.absarc(0, Hs, wi, 0, PI, false); sh.lineTo(-wi, 0); sh.closePath(); return sh; };
  const col = pick(['#ff9fc8', '#9fd4ff', '#a8e6b8', '#c9b0ff']);
  const frameM = KEEP(M(col, { roughness: .45 })), rimM = KEEP(M('#ffffff', { roughness: .35, metalness: .1 })), innerM = KEEP(M('#ffd6e8', { roughness: .6 }));
  // frame: the arch outline with the opening cut out, bevelled, plus a thin white rim on both faces
  const fg = new THREE.ExtrudeGeometry(band(W + T, W), { depth: .5, bevelEnabled: true, bevelSize: .07, bevelThickness: .07, bevelSegments: 3, curveSegments: 40 }); fg.translate(0, 0, -.25);
  mesh(fg, frameM, 0, 0, 0, g);
  for (const zz of [-.33, .33]) mesh(new THREE.ShapeGeometry(band(W + .1, W - .02), 40), rimM, 0, 0, zz, g).castShadow = false;
  // white plinths under the feet
  for (const s of [-1, 1]) box(1.05, .3, .85, rimM, s * (W + T / 2), 0, 0, g);
  // kitty ears on top, with pink insides, and a paw badge on both faces
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.42, .72, 4), frameM, s * 1.25, Hs + W + T + .12, 0, g); e.rotation.set(0, PI / 4, -s * .38); const ei = mesh(new THREE.ConeGeometry(.24, .42, 4), innerM, s * 1.23, Hs + W + T + .06, .2, g); ei.rotation.set(0, PI / 4, -s * .38); ei.scale.z = .4; }
  const pc = document.createElement('canvas'); pc.width = pc.height = 128; { const q = pc.getContext('2d'); q.fillStyle = '#fff'; q.beginPath(); q.arc(64, 64, 62, 0, 7); q.fill(); q.fillStyle = '#ff7fae'; q.beginPath(); q.ellipse(64, 76, 24, 20, 0, 0, 7); q.fill(); for (const [px, py] of [[-30, -10], [-12, -32], [12, -32], [30, -10]]) { q.beginPath(); q.ellipse(64 + px, 64 + py, 10, 12, 0, 0, 7); q.fill(); } }
  const pt = new THREE.CanvasTexture(pc); pt.colorSpace = THREE.SRGBColorSpace; const bm = new THREE.MeshBasicMaterial({ map: pt, transparent: true });
  for (const s of [-1, 1]) { const b = mesh(new THREE.CircleGeometry(.36, 28), bm, 0, Hs + W + T / 2, s * .34, g); b.rotation.y = s > 0 ? 0 : PI; b.castShadow = false; }
  // the portal: fills the opening exactly, swirling pastel
  const pm = new THREE.ShaderMaterial({ vertexShader: PORTAL_V, fragmentShader: PORTAL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uO: { value: 1 }, uA: { value: new THREE.Color('#ffb8dc') }, uB: { value: new THREE.Color('#b9c8ff') }, uC: { value: new THREE.Color('#bff0ff') } } });
  const surf = mesh(new THREE.ShapeGeometry(arch(W - .01), 40), pm, 0, 0, 0, g); surf.castShadow = surf.receiveShadow = false; surf.renderOrder = 2;
  // sparkles drifting up through the opening
  const N = 26, sp = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random() * 2 - 1, Math.random(), Math.random() * .5 + .4]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage));
  const spk = new THREE.Points(sg, new THREE.PointsMaterial({ map: CTX.DOT, size: .22, color: '#fff4fb', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); spk.frustumCulled = false; g.add(spk); fx(spk);
  // a soft glow on the ground in front and behind
  const gc = softTex(64, [[0, 255, 190, 230, .8], [1, 190, 200, 255, 0]], { r0: 2 });
  const glow = mesh(new THREE.PlaneGeometry(6, 4), new THREE.MeshBasicMaterial({ map: gc, transparent: true, depthWrite: false }), 0, .05, 0, g); glow.rotation.x = -PI / 2; glow.castShadow = glow.receiveShadow = false;
  // signpost beside the right foot, facing into the zone
  { const sw = Math.min(4.6, 1.5 + name.length * .2), tip = W + T + .45, px = tip + sw - .4; // the post stands behind the round end of the board
    cyl(.075, .075, 2.75, rimM, px, 0, -.1, g, 10); sph(.11, rimM, px, 2.78, -.1, g, 12, 8);
    signBoard(name.toUpperCase(), tip + sw / 2, 2.2, .1, 0, sw, .72, '#5ac8e8', '#fff', .9, g, { arrow: -1 }); }
  Z.upd.push((dt, t) => { pm.uniforms.uT.value = t; for (let i = 0; i < N; i++) { const [sx, s0, v] = seed[i], y = ((s0 + t * v * .25) % 1) * (Hs + W - .3) + .1, xr = W * Math.sqrt(Math.max(0, 1 - Math.max(0, y - Hs) ** 2 / (W * W))) * .9; sp.set([sx * xr + Math.sin(t * 1.5 + i) * .08, y, Math.sin(i * 7.3) * .12], i * 3); } sg.attributes.position.needsUpdate = true; });
  return pm.uniforms.uO; // how solid the film is (see main.js: it clears when it stands between you and your kitty)
}
// The welcome stand of each zone: a pedestal with a 45° glass-topped LED display (like a museum or park info stand):
// the place's name, a little about it, the escape rooms here and where the roads go, framed by colour-cycling LEDs.
const ZONE_INFO = {
  gardens: { col: '#7fd3a0', tag: 'Marina South', lines: ['18 Supertrees, from 25 to 50 metres tall', 'Garden Rhapsody light show every night', 'Cloud Forest: a misty mountain under glass'] },
  punggol: { col: '#5ac8e8', tag: 'Waterway town', lines: ['Punggol Waterway runs 4.2 km through the town', 'Boardwalks, bridges and candy sunsets', 'Kayaks and boathouses along the water'] },
  amk: { col: '#ff8fb8', tag: 'Town centre', lines: ['AMK Hub mall, cinema and bus interchange', 'Hawker centre: the best char kway teow', 'Busy, friendly and always something on'] },
  ecp: { col: '#5ac8e8', tag: 'Beach park', lines: ['About 15 km of coast along the east', 'Cycling, BBQ pits, satay and sea breeze', 'Ships waiting out at sea all day'] },
  changi: { col: '#b08cf0', tag: 'Airport', lines: ['Jewel: the Rain Vortex falls 40 metres', 'Kitty jets take off over the runway', 'Kinetic Rain and the Sunflower Garden'] },
  poppiloo: { col: '#ff8fc4', tag: 'Seaside', lines: ['The kitty wheel is 60 metres tall: ride with a friend', 'Feed the koi from the candy bridge', 'Waterfalls, a beach and Captain Whiskers\' ship'] }
};
function infoStand(x, z, id) {
  const I = ZONE_INFO[id]; if (!I) return;
  const ry = Math.atan2(Z.spawn[0] - x, Z.spawn[1] - z), g = grp(x, 0, z, ry), base = new THREE.Color(I.col);
  const body = KEEP(M(I.col, { roughness: .4, metalness: .05 })), white = KEEP(M('#fdfbff', { roughness: .35 })), dark = KEEP(M('#2a2440', { roughness: .3, metalness: .3 }));
  // plinth and the wedge body (front edge 0.85 m high, back 2.35 m: a 45° top)
  box(3.8, .14, 2.1, white, 0, 0, 0, g);
  const sh = new THREE.Shape(); sh.moveTo(.75, 0); sh.lineTo(.75, .85); sh.lineTo(-.75, 2.35); sh.lineTo(-.75, 0); sh.closePath();
  const wg = new THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3 }); wg.rotateY(-PI / 2); wg.translate(1.7, .14, 0);
  mesh(wg, body, 0, 0, 0, g);
  // the display: a dark screen panel on the slope, the printed face, a glass cover
  const tilt = o => { o.rotation.x = -PI / 4; return o; };
  const L = 2.12, cy = .14 + 1.6, n = .045; // slope length, centre height, lift off the slope
  tilt(mesh(new THREE.BoxGeometry(3.3, L - .04, .05), dark, 0, cy + n * .5, n * .5, g));
  const cw = 1024, chh = 640, c = document.createElement('canvas'); c.width = cw; c.height = chh; const q = c.getContext('2d');
  const rq = (x0, y0, w, h, r) => { q.moveTo(x0 + r, y0); q.arcTo(x0 + w, y0, x0 + w, y0 + h, r); q.arcTo(x0 + w, y0 + h, x0, y0 + h, r); q.arcTo(x0, y0 + h, x0, y0, r); q.arcTo(x0, y0, x0 + w, y0, r); q.closePath(); };
  { const gr = q.createLinearGradient(0, 0, 0, chh); gr.addColorStop(0, '#2f2652'); gr.addColorStop(1, '#1c1838'); q.fillStyle = gr; q.fillRect(0, 0, cw, chh);
    q.fillStyle = I.col; q.globalAlpha = .18; q.beginPath(); q.arc(cw - 90, 90, 220, 0, 7); q.fill(); q.globalAlpha = 1;
    // paw logo + tag
    q.fillStyle = I.col; q.beginPath(); q.ellipse(78, 92, 30, 25, 0, 0, 7); q.fill(); for (const [px, py] of [[-34, -30], [-12, -52], [12, -52], [34, -30]]) { q.beginPath(); q.ellipse(78 + px, 92 + py, 11, 13, 0, 0, 7); q.fill(); }
    q.font = '700 34px Nunito, sans-serif'; q.fillStyle = I.col; q.textBaseline = 'middle'; q.fillText(I.tag.toUpperCase() + '  ·  WELCOME TO', 140, 60);
    const name = ZONES[id].name; let fs = 96; q.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; while (q.measureText(name).width > cw - 180 && fs > 50) { fs -= 4; q.font = `700 ${fs}px Fredoka, Nunito, sans-serif`; }
    q.fillStyle = '#ffffff'; q.fillText(name, 140, 128);
    q.fillStyle = I.col; q.fillRect(60, 188, cw - 120, 5);
    q.font = '600 36px Nunito, sans-serif'; q.fillStyle = '#e9e4ff'; I.lines.forEach((t, i) => { q.fillStyle = I.col; q.beginPath(); q.arc(78, 230 + i * 46, 8, 0, 7); q.fill(); q.fillStyle = '#efeaff'; q.fillText(t, 104, 231 + i * 46); });
    q.font = '800 30px Nunito, sans-serif'; q.fillStyle = '#ffe08a'; q.fillText('PLAY HERE:', 60, 376); q.font = '700 29px Nunito, sans-serif'; q.fillStyle = '#fff'; q.fillText('Shoot the Fish  ·  Kitty Kart  ·  Kitty Ski (in snow)', 250, 376);
    // escape rooms here, with their difficulty colour
    q.font = '800 30px Nunito, sans-serif'; q.fillStyle = '#ffd6ea'; q.fillText('ESCAPE ROOMS HERE', 60, 420);
    let xx = 60, yy = 446; for (const [mid, m] of Object.entries(MISSIONS).filter(([, m]) => m.zone === id)) { const d = DIFF[m.diff]; q.font = '700 27px Nunito, sans-serif'; const w = q.measureText(m.name).width + 142;
      if (xx > 60 && xx + w > cw - 50) { xx = 60; yy += 62; }
      q.fillStyle = 'rgba(255,255,255,.1)'; q.beginPath(); rq(xx, yy, w, 54, 27); q.fill(); q.fillStyle = d.color; q.beginPath(); rq(xx + 8, yy + 8, 100, 38, 19); q.fill();
      q.fillStyle = '#fff'; q.font = `800 ${d.name.length > 6 ? 18 : 21}px Nunito, sans-serif`; q.textAlign = 'center'; q.fillText(d.name.toUpperCase(), xx + 58, yy + 28); q.textAlign = 'left'; q.font = '700 27px Nunito, sans-serif'; q.fillText(m.name, xx + 120, yy + 28); xx += w + 14; }
    // roads
    q.font = '700 30px Nunito, sans-serif'; q.fillStyle = '#bfe8ff'; q.fillText('Roads:  ' + neighbours(id).map(n => '→ ' + ZONES[n].name).join('     '), 60, Math.max(572, yy + 100)); }
  const ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const face = tilt(mesh(new THREE.PlaneGeometry(3.12, 1.95), new THREE.MeshBasicMaterial({ map: ft, toneMapped: false }), 0, cy + n * 1.1, n * 1.1, g)); face.castShadow = false; face.receiveShadow = false;
  const gl = tilt(mesh(new THREE.PlaneGeometry(3.3, L - .04), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .1, roughness: .05, metalness: .6, depthWrite: false }), 0, cy + n * 1.5, n * 1.5, g)); gl.castShadow = false;
  // LED frame round the display, and a strip along the front foot: colours drift round the zone's colour
  const ledM = new THREE.MeshBasicMaterial({ color: I.col, toneMapped: false }), led2 = new THREE.MeshBasicMaterial({ color: I.col, toneMapped: false });
  const bars = new THREE.Group(); bars.position.set(0, cy + n * 1.3, n * 1.3); bars.rotation.x = -PI / 4; g.add(bars);
  for (const [w, h, bx, by] of [[3.4, .05, 0, L / 2], [3.4, .05, 0, -L / 2], [.05, L, -1.7, 0], [.05, L, 1.7, 0]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .04), ledM); b.position.set(bx, by, 0); bars.add(b); }
  fx(bars); const foot = box(3.4, .04, .04, led2, 0, .2, .82, g); fx(foot);
  // a soft glow on the ground in front
  const gc = softTex(64, [[0, 255, 255, 255, .7], [1, 255, 255, 255, 0]], { r0: 2 });
  const glow = mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshBasicMaterial({ map: gc, color: I.col, transparent: true, opacity: .55, depthWrite: false }), 0, .03, 1.6, g); glow.rotation.x = -PI / 2; glow.castShadow = glow.receiveShadow = false;
  const hsl = {}; base.getHSL(hsl);
  Z.upd.push((dt, t) => { ledM.color.setHSL((hsl.h + Math.sin(t * .6) * .08 + 1) % 1, .85, .66 + Math.sin(t * 2.2) * .06); led2.color.setHSL((hsl.h - Math.sin(t * .6) * .08 + 1) % 1, .85, .64); });
  addBox(x, z, 3.8, 2.1, ry);
}
// a paved footpath out of the gate to the nearest road or path; with nothing close (or something in the way),
// a short path that ends in a little round plaza instead of a road that stops in the grass
const PATHC = { gardens: ['#d8c8ff', '#fff6fb'], amk: ['#ffb8d4', '#fff1f7'], punggol: ['#ffd2a8', '#fff6ea'], ecp: ['#f6d49a', '#fff8ea'], changi: ['#d9c8ee', '#fbf6ff'], poppiloo: ['#ffd0e2', '#fff6fb'] };
function gatePath(id, x, z, dx, dz) {
  const [a, b] = PATHC[id] || PATHC.amk, pc = PAVE(a, b), ry0 = Math.atan2(-dx, -dz);
  const fx0 = x - dx * 5, fz0 = z - dz * 5;
  const clearLine = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0)); for (let i = 1; i < n; i++) { const k = i / n, px = x0 + (x1 - x0) * k, pz = z0 + (z1 - z0) * k; if (blockedW(px, pz, .9)) return false; for (const w of Z.wet || []) if (px > w[0] - 1 && px < w[1] + 1 && pz > w[2] - 1 && pz < w[3] + 1) return false; } return true; };
  let best = null;
  for (const p of Z.paths || []) {
    if (p.kind === 'sand' || p.kind === 'lot') continue;
    const c = Math.cos(-p.ry), s = Math.sin(-p.ry), ddx = fx0 - p.x, ddz = fz0 - p.z, e = p.kind === 'road' ? .05 : -.4;
    const lx = clamp(ddx * c - ddz * s, -p.w / 2 + e, p.w / 2 - e), lz = clamp(ddx * s + ddz * c, -p.d / 2 + e, p.d / 2 - e);
    const wx = p.x + lx * c + lz * s, wz = p.z - lx * s + lz * c, d = Math.hypot(wx - fx0, wz - fz0);
    if (Math.abs(wx) > 400 || Math.abs(wz) > 400) continue;
    if (!best || d < best.d) best = { x: wx, z: wz, d };
  }
  if (best && best.d < 1.5) return; // the gate already opens onto a path or the pavement
  if (best && best.d < 75 && clearLine(x, z, fx0, fz0) && clearLine(fx0, fz0, best.x, best.z)) {
    patch(pc, x - dx * 2.5, z - dz * 2.5, 3.2, 5.4, [1, 1.7], .03, ry0); // straight out of the arch first
    if (best.d > 1.2) { const L = best.d, ux = (best.x - fx0) / L, uz = (best.z - fz0) / L; disc(pc, fx0, fz0, 1.6, 1); patch(pc, fx0 + ux * L / 2, fz0 + uz * L / 2, 3.2, L, [1, L / 3.2], .03, Math.atan2(ux, uz)); }
    return;
  }
  patch(pc, x - dx * 6.5, z - dz * 6.5, 3.2, 13, [1, 4], .03, ry0); disc(pc, x - dx * 13.5, z - dz * 13.5, 2.6, 2);
}
// a cute city bus: rounded body, kitty face on the front, ears on the roof and a curly tail at the back
const BUSTEX = {};
function busTex(col, part) {
  const k = col + part; if (BUSTEX[k]) return BUSTEX[k];
  const c = document.createElement('canvas'), q = c.getContext('2d'), base = new THREE.Color(col), dk = '#' + base.clone().multiplyScalar(.62).getHexString(), rr = (x, y, w, h, r) => { q.beginPath(); if (q.roundRect) q.roundRect(x, y, w, h, r); else q.rect(x, y, w, h); };
  if (part === 'side') {
    c.width = 1280; c.height = 256; q.fillStyle = col; q.fillRect(0, 0, 1280, 256);
    q.fillStyle = '#ffffff'; q.fillRect(0, 196, 1280, 60); q.fillStyle = dk; q.fillRect(0, 190, 1280, 6);
    const glass = (x, w, h = 116) => { const g = q.createLinearGradient(0, 22, 0, 22 + h); g.addColorStop(0, '#5f7fae'); g.addColorStop(1, '#26324d'); q.fillStyle = g; rr(x, 22, w, h, 22); q.fill(); q.strokeStyle = '#ffffff'; q.lineWidth = 7; q.stroke(); q.save(); rr(x, 22, w, h, 22); q.clip(); q.fillStyle = 'rgba(255,255,255,.22)'; q.beginPath(); q.moveTo(x + w * .15, 22); q.lineTo(x + w * .42, 22); q.lineTo(x + w * .2, 22 + h); q.lineTo(x - w * .07, 22 + h); q.fill(); q.restore(); };
    [[40, 230], [290, 220], [770, 220], [1010, 230]].forEach(([x, w]) => glass(x, w));
    glass(540, 190, 164); q.fillStyle = '#ffffff'; q.fillRect(632, 26, 6, 158); // the middle door
    q.font = '800 34px Fredoka, Nunito, sans-serif'; q.fillStyle = dk; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('AMK  ⇄  PUNGGOL', 300, 226); q.fillText('KITTY  BUS  ♥', 980, 226);
    const paw = (x, y, s) => { q.fillStyle = 'rgba(255,255,255,.9)'; q.beginPath(); q.ellipse(x, y, 14 * s, 12 * s, 0, 0, 7); q.fill(); for (const [ox, oy] of [[-15, -16], [-5, -24], [6, -24], [16, -16]]) { q.beginPath(); q.ellipse(x + ox * s, y + oy * s, 5 * s, 6 * s, 0, 0, 7); q.fill(); } };
    paw(640, 226, .8); paw(30, 165, .6); paw(1250, 165, .6);
  } else if (part === 'front') {
    c.width = 512; c.height = 600; q.fillStyle = col; q.fillRect(0, 0, 512, 600);
    q.fillStyle = '#2a2230'; rr(56, 14, 400, 64, 18); q.fill(); q.fillStyle = '#ffb347'; q.font = '800 40px Nunito, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('AMK INT ♥', 256, 47); // LED destination sign
    const g = q.createLinearGradient(0, 96, 0, 330); g.addColorStop(0, '#6f8fbe'); g.addColorStop(1, '#25304a'); q.fillStyle = g; rr(30, 96, 452, 236, 60); q.fill(); q.strokeStyle = '#ffffff'; q.lineWidth = 9; q.stroke();
    for (const ex of [170, 342]) { q.fillStyle = '#ffffff'; q.beginPath(); q.ellipse(ex, 222, 56, 62, 0, 0, 7); q.fill(); q.fillStyle = '#2b2035'; q.beginPath(); q.ellipse(ex + 4, 230, 38, 46, 0, 0, 7); q.fill(); q.fillStyle = '#ffffff'; q.beginPath(); q.arc(ex + 18, 208, 14, 0, 7); q.fill(); q.beginPath(); q.arc(ex - 10, 252, 7, 0, 7); q.fill(); }
    q.fillStyle = 'rgba(255,120,160,.55)'; for (const bx of [92, 420]) { q.beginPath(); q.ellipse(bx, 392, 44, 24, 0, 0, 7); q.fill(); }
    q.fillStyle = '#ff6f9f'; q.beginPath(); q.moveTo(232, 372); q.lineTo(280, 372); q.lineTo(256, 400); q.closePath(); q.fill();
    q.strokeStyle = '#5a3346'; q.lineWidth = 8; q.lineCap = 'round'; q.beginPath(); q.arc(234, 404, 22, .15, PI - .15); q.stroke(); q.beginPath(); q.arc(278, 404, 22, .15, PI - .15); q.stroke();
    q.lineWidth = 5; for (const sd of [-1, 1]) for (const k of [-1, 0, 1]) { q.beginPath(); q.moveTo(256 + sd * 70, 400 + k * 14); q.lineTo(256 + sd * 150, 392 + k * 26); q.stroke(); }
    q.fillStyle = '#ffffff'; q.fillRect(0, 480, 512, 120); q.fillStyle = dk; q.fillRect(0, 474, 512, 6);
    for (const hx of [70, 442]) { q.fillStyle = '#fff6c8'; q.beginPath(); q.arc(hx, 530, 30, 0, 7); q.fill(); q.strokeStyle = '#d8c8a0'; q.lineWidth = 5; q.stroke(); }
    q.fillStyle = '#2a2230'; rr(186, 508, 140, 46, 8); q.fill(); q.fillStyle = '#fff'; q.font = '800 30px Nunito, sans-serif'; q.fillText('MEOW 88', 256, 532);
  } else {
    c.width = 512; c.height = 600; q.fillStyle = col; q.fillRect(0, 0, 512, 600);
    const g = q.createLinearGradient(0, 60, 0, 260); g.addColorStop(0, '#6f8fbe'); g.addColorStop(1, '#25304a'); q.fillStyle = g; rr(70, 60, 372, 200, 40); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 8; q.stroke();
    q.fillStyle = '#ffffff'; q.fillRect(0, 480, 512, 120); q.fillStyle = dk; q.fillRect(0, 474, 512, 6);
    for (const hx of [60, 452]) { q.fillStyle = '#ff4a6a'; rr(hx - 34, 330, 68, 110, 30); q.fill(); q.fillStyle = '#ffc04a'; rr(hx - 24, 444, 48, 22, 10); q.fill(); }
    q.fillStyle = '#ffffff'; q.font = '800 52px Fredoka, Nunito, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('♥ 88 ♥', 256, 370);
    q.fillStyle = '#2a2230'; rr(186, 508, 140, 46, 8); q.fill(); q.fillStyle = '#fff'; q.font = '800 30px Nunito, sans-serif'; q.fillText('MEOW 88', 256, 532);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return BUSTEX[k] = t;
}
function kittyBus(x, z, ry, col) {
  const g = grp(x, 0, z, ry), body = KEEP(M(col, { roughness: .42 })), white = KEEP(M('#ffffff', { roughness: .5 })), dark = KEEP(M('#2a2a33', { roughness: .7 }));
  const L = 11, Wb = 2.6, H = 2.9, y0 = .42;
  rbox(Wb, H, L, .45, body, 0, y0, 0, g);
  rbox(2.2, .34, 8.6, .15, white, 0, y0 + H - .12, -.4, g); // roof pod (air-con)
  const face = (part, w, h) => KEEP(new THREE.MeshStandardMaterial({ map: busTex(col, part), roughness: .45, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  for (const sd of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(L - .95, H - .9), face('side'), sd * (Wb / 2 + .004), y0 + H / 2, 0, g); p.rotation.y = sd * PI / 2; p.castShadow = false; }
  { const p = mesh(new THREE.PlaneGeometry(Wb - .9, H - .9), face('front'), 0, y0 + H / 2, L / 2 + .004, g); p.castShadow = false; }
  { const p = mesh(new THREE.PlaneGeometry(Wb - .9, H - .9), face('back'), 0, y0 + H / 2, -L / 2 - .004, g); p.rotation.y = PI; p.castShadow = false; }
  // ears on the roof, over the windscreen
  const earG = new THREE.ConeGeometry(.42, .78, 20), inG = new THREE.ConeGeometry(.24, .5, 16), pink = KEEP(M('#ff9ec4', { roughness: .6 }));
  for (const sd of [-1, 1]) { const e = mesh(earG, body, sd * .78, y0 + H + .28, L / 2 - 1.1, g); e.rotation.z = -sd * .28; const i = mesh(inG, pink, sd * .74, y0 + H + .22, L / 2 - .78, g); i.rotation.z = -sd * .28; i.castShadow = false; }
  // a curly tail
  const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(0, y0 + H - .5, -L / 2 + .1), new THREE.Vector3(0, y0 + H - .3, -L / 2 - .45), new THREE.Vector3(0, y0 + H + .35, -L / 2 - .65), new THREE.Vector3(0, y0 + H + .8, -L / 2 - .3), new THREE.Vector3(0, y0 + H + .62, -L / 2 + .02)]);
  mesh(new THREE.TubeGeometry(tail, 24, .14, 10), body, 0, 0, 0, g); sph(.17, body, 0, y0 + H + .62, -L / 2 + .02, g, 12, 8);
  // wheels with pastel hub caps
  const wG = new THREE.CylinderGeometry(.5, .5, .34, 20), hG = new THREE.CylinderGeometry(.24, .24, .36, 16), hub = KEEP(M('#fff2f8', { roughness: .4, metalness: .3 }));
  for (const wz of [-3.4, 3.6]) for (const sd of [-1, 1]) { const w = mesh(wG, dark, sd * (Wb / 2 - .12), .5, wz, g); w.rotation.z = PI / 2; const h = mesh(hG, hub, sd * (Wb / 2 - .12), .5, wz, g); h.rotation.z = PI / 2; }
  addBox(x, z, Wb + .2, L + .4, ry);
  return g;
}
// AMK bus interchange: a bus park off the road with marked bays, a queue shelter with benches, and kitty buses waiting
function busPark(cx, cz) {
  const W = 28, D = 15;
  const c = document.createElement('canvas'); c.width = 1120; c.height = 600; const q = c.getContext('2d'), s = 40;
  q.fillStyle = '#56565e'; q.fillRect(0, 0, 1120, 600);
  for (let i = 0; i < 9000; i++) { const v = 70 + Math.random() * 40 | 0; q.fillStyle = `rgba(${v},${v},${v + 6},.5)`; q.fillRect(Math.random() * 1120, Math.random() * 600, 2, 2); }
  q.strokeStyle = '#ffd84a'; q.lineWidth = 8; q.strokeRect(6, 6, 1108, 588);
  q.strokeStyle = '#f4f4f0'; q.lineWidth = 7;
  for (let i = 0; i <= 4; i++) { const x = (2 + i * 6) * s; q.beginPath(); q.moveTo(x, 10); q.lineTo(x, 11.5 * s); q.stroke(); }
  q.fillStyle = '#ffd84a'; q.font = '800 46px Nunito, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
  for (let i = 0; i < 4; i++) { const x = (5 + i * 6) * s; q.fillText('BUS', x, 12.9 * s); q.fillStyle = '#f4f4f0'; q.font = '800 34px Nunito, sans-serif'; q.fillText('B' + (i + 1), x, 1.2 * s); q.fillStyle = '#ffd84a'; q.font = '800 46px Nunito, sans-serif'; }
  c.kind = 'lot'; patch(c, cx, cz, W, D, [1, 1], .03);
  // queue shelter along the back, with benches facing the buses
  const sz = cz - D / 2 - 2.4, roof = KEEP(M('#ffb3cf', { roughness: .5 })), post = KEEP(M('#f4eef2', { roughness: .4, metalness: .2 }));
  patch(PAVE('#ffd6e6', '#fff6fb'), cx, sz, W, 4.4, [9, 1.4], .03);
  rbox(W - .6, .28, 4, .12, roof, cx, 3.25, sz, null);
  for (let i = 0; i < 5; i++) { const px = cx - W / 2 + 1.6 + i * (W - 3.2) / 4; for (const pz of [sz - 1.7, sz + 1.7]) { cyl(.11, .11, 3.25, post, px, 0, pz, null, 10); addCirc(px, pz, .2); } }
  for (let i = 0; i < 4; i++) bench(cx - W / 2 + 4.4 + i * 6.4, sz - .6, 0);
  signBoard('AMK BUS INTERCHANGE', cx, 3.92, sz + 1.95, 0, 9.5, .9, '#4fb98a', '#fff', .9);
  // three kitty buses parked nose-out in bays 1, 2 and 4
  [['#ffb3cf', 0], ['#9fe3c8', 1], ['#c9b3ff', 3]].forEach(([col, b]) => { kittyBus(cx - W / 2 + 5 + b * 6, cz - .9, 0, col); camBox(cx - W / 2 + 5 + b * 6, cz - .9, 2.7, 3.5, 11.2); });
  (Z.noLot = Z.noLot || []).push([cx, cz - 2, 17]);
}
function roadGates(id) {
  Z.gates = []; const [sx, sz] = Z.spawn, b = Z.bounds, me = ZONES[id].map;
  for (const nb of neighbours(id)) {
    const o = ZONES[nb].map; let dx = o[0] - me[0], dz = o[1] - me[1]; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
    const tx = dx > 0 ? (b[1] - sx) / dx : dx < 0 ? (b[0] - sx) / dx : 1e9, tz = dz > 0 ? (b[3] - sz) / dz : dz < 0 ? (b[2] - sz) / dz : 1e9, t = Math.min(tx, tz) - 7;
    let ex = sx + dx * t, ez = sz + dz * t; const pref = Z.gatePref && Z.gatePref[nb]; if (pref) { [ex, ez, dx, dz] = pref; }
    const px = -dz, pz = dx; let at = pref && pref[4] ? [ex, ez] : null; // (true: it stands exactly there)
    // slide along the edge (and then inward) until there is room for the gate and its road
    for (let k = 0; k < 40 && !at; k++) { const side = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 3.5, inn = Math.floor(k / 14) * 6; const x = ex + px * side - dx * inn, z = ez + pz * side - dz * inn;
      if (lotClear(x, z, 3.2) && lotClear(x - dx * 6, z - dz * 6, 2.5) && !Z.gates.some(g => Math.hypot(g.x - x, g.z - z) < 12)) at = [x, z]; }
    if (!at) at = [ex, ez];
    const [x, z] = at, ry = Math.atan2(-dx, -dz), g = grp(x, 0, z, ry);
    const film = portalGate(g, ZONES[nb].name);
    for (const s of [-2.55, 2.55]) addCirc(x + Math.cos(ry) * s, z - Math.sin(ry) * s, .5);
    gatePath(id, x, z, dx, dz);
    Z.gates.push({ to: nb, x, z, dx, dz, inX: x - dx * 4.5, inZ: z - dz * 4.5, yawIn: Math.atan2(dx, dz), film });
  }
}
function findLot(r, prefs) {
  const [sx, sz, yaw] = Z.hub || Z.spawn, fx_ = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  for (let k = 0; k < 9; k++) for (const [sd, fw] of prefs) { const s = 1 + k * .2, x = sx + rx * sd * s + fx_ * fw * s, z = sz + rz * sd * s + fz * fw * s; if (lotClear(x, z, r)) return [x, z]; }
  for (let k = 0; k < 400; k++) { const a = RND() * PI * 2, d = 10 + RND() * 45, x = sx + Math.cos(a) * d, z = sz + Math.sin(a) * d; if (lotClear(x, z, r)) return [x, z]; }
  return null;
}
function wonderVault(x, z) {
  const S0 = Z.hub || Z.spawn, ry = Math.atan2(S0[0] - x, S0[1] - z), g = grp(x, 0, z, ry), L = (lx, lz) => toW(x, z, ry, lx, lz);
  const marble = KEEP(M('#fff4f8', { roughness: .45 })), pink = KEEP(M('#ffb8d6', { roughness: .5 })), gold = KEEP(M('#ffc94a', { metalness: .85, roughness: .25 })), dome = KEEP(M('#ffd6ea', { roughness: .3, metalness: .1 }));
  cyl(4.1, 4.3, .35, marble, 0, 0, 0, g, 48);
  cyl(3.3, 3.3, 4.2, pink, 0, .35, 0, g, 48);
  for (const y of [.62, 4.45]) { const t = mesh(new THREE.TorusGeometry(3.33, .13, 10, 64), gold, 0, y, 0, g); t.rotation.x = PI / 2; }
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + PI / 12; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .8) continue; const b = box(.36, 3.7, .2, marble, Math.sin(a) * 3.36, .62, Math.cos(a) * 3.36, g); b.rotation.y = a; }
  mesh(new THREE.SphereGeometry(3.45, 48, 24, 0, PI * 2, 0, PI / 2), dome, 0, 4.55, 0, g);
  for (let i = 0; i < 8; i++) { const r = mesh(new THREE.TorusGeometry(3.47, .075, 6, 40, PI / 2), gold, 0, 4.55, 0, g); r.rotation.y = i / 8 * PI * 2; }
  sph(.4, gold, 0, 8.05, 0, g);
  const gemM = KEEP(new THREE.MeshStandardMaterial({ color: '#ff8fc8', emissive: '#ff4fa0', emissiveIntensity: .9, metalness: .3, roughness: .15 }));
  const gem = mesh(new THREE.OctahedronGeometry(.7), gemM, 0, 9.1, 0, g); gem.scale.y = 1.4;
  glowSprite('#ffd36a', 6, 0, 9.1, 0, g);
  // the entrance: a marble portal with a round gold vault door swung wide open
  box(4.6, 4.0, 1.6, marble, 0, .35, 3.1, g);
  const arch = mesh(new THREE.CylinderGeometry(2.3, 2.3, 1.6, 40, 1, false, -PI / 2, PI), marble, 0, 4.35, 3.1, g); arch.rotation.x = PI / 2;
  const ring = mesh(new THREE.TorusGeometry(1.62, .22, 12, 48), gold, 0, 2.25, 3.93, g);
  const glowM = KEEP(new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffb020', emissiveIntensity: 1.2, roughness: .6 }));
  const hole = mesh(new THREE.CircleGeometry(1.45, 40), glowM, 0, 2.25, 3.91, g); hole.castShadow = false;
  // treasure peeking out: little gold coin stacks and a pink gem inside the glow
  for (const [cx, n] of [[-.7, 5], [-.2, 8], [.45, 6], [.85, 3]]) for (let k = 0; k < n; k++) cyl(.22, .22, .05, gold, cx + (k % 2) * .02, .95 + k * .055, 3.75, g, 18);
  const hinge = grp(1.7, 2.25, 4.0, 0, g); hinge.rotation.y = 1.95;
  const dr = mesh(new THREE.CylinderGeometry(1.5, 1.5, .4, 48), gold, -1.55, 0, 0, hinge); dr.rotation.x = PI / 2;
  for (const rr of [1.15, .75]) { const t = mesh(new THREE.TorusGeometry(rr, .05, 6, 40), KEEP(M('#e0a020', { metalness: .9, roughness: .3 })), -1.55, 0, .21, hinge); }
  const wheel = grp(-1.55, 0, .3, 0, hinge); mesh(new THREE.TorusGeometry(.45, .06, 8, 28), marble, 0, 0, 0, wheel); for (let i = 0; i < 3; i++) { const b = mesh(new THREE.BoxGeometry(1.1, .08, .08), marble, 0, 0, 0, wheel); b.rotation.z = i * PI / 3; } sph(.12, marble, 0, 0, .04, wheel);
  for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; sph(.07, marble, -1.55 + Math.cos(a) * 1.35, Math.sin(a) * 1.35, .21, hinge); }
  box(3.4, .16, 1.1, marble, 0, 0, 4.4, g); box(2.8, .16, .8, marble, 0, .16, 4.3, g);
  signBoard('WONDER VAULT', 0, 4.95, 3.92, 0, 4.2, .85, '#ff5c96', '#fff', 1.1, g);
  // golden fish swimming around the dome
  const fishes = []; for (let i = 0; i < 4; i++) { const t = new THREE.Group(); g.add(t); const f = goldFish(.38, t); fishes.push({ t, f, a: i / 4 * PI * 2 }); }
  Z.upd.push((dt, t) => {
    gem.rotation.y = t * 1.2; gem.position.y = 9.1 + Math.sin(t * 1.7) * .15; gemM.emissiveIntensity = .7 + Math.sin(t * 3) * .3; glowM.emissiveIntensity = 1.05 + Math.sin(t * 2.2) * .2;
    for (const o of fishes) { const a = o.a + t * .45; o.t.position.set(Math.sin(a) * 4.3, 6.2 + Math.sin(t * 1.3 + o.a) * .5, Math.cos(a) * 4.3); o.t.rotation.y = a + PI / 2; o.f.tail.rotation.y = Math.sin(t * 9 + o.a) * .45; }
    wheel.rotation.z = Math.sin(t * .6) * .4;
  });
  camCyl(x, z, 3.5, 8); { const [ex, ez] = L(0, 3.2); camBox(ex, ez, 4.7, 6.2, 1.9, ry); }
  addCirc(x, z, 4.3); const [px, pz] = L(0, 3.3); addCirc(px, pz, 2.05);
  // display pedestals for the showroom kitties (dressed after the zone is styled)
  const peds = [];
  for (const sd of [-1, 1]) { const lx = sd * 3.4, lz = 5.4; cyl(.62, .7, .45, marble, lx, 0, lz, g, 32); const top = cyl(.64, .64, .06, gold, lx, .45, lz, g, 32); const [wx, wz] = L(lx, lz); addCirc(wx, wz, .75); peds.push({ x: wx, z: wz, ry }); }
  const [sx, sz] = L(0, 6.3);
  Z.spots.push({ kind: 'vault', x: sx, z: sz, cx: x, cz: z, r: 4.6, peds });
}
function fireworksLauncher(x, z) {
  const S0 = Z.hub || Z.spawn, ry = Math.atan2(S0[0] - x, S0[1] - z), g = grp(x, 0, z, ry), L = (lx, lz) => toW(x, z, ry, lx, lz);
  cyl(2.3, 2.5, .3, KEEP(M('#8a6ad8', { roughness: .5 })), 0, 0, 0, g, 40);
  cyl(2.1, 2.1, .06, KEEP(M('#3a2a5a', { roughness: .8 })), 0, .3, 0, g, 40);
  const cols = ['#ff5c96', '#ffd84a', '#7fd3ff', '#9be58a', '#c9a6f7', '#ff9f5a', '#ff8fbc'];
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; const b = box(.5, .12, .2, KEEP(M(i % 2 ? '#ffd84a' : '#ff5c96', { roughness: .5 })), Math.sin(a) * 2.42, .1, Math.cos(a) * 2.42, g); b.rotation.y = a + PI / 2; }
  const gold = KEEP(M('#ffc94a', { metalness: .8, roughness: .3 })), dark = KEEP(M('#2a1a3a', { roughness: .9 }));
  const tops = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 6 * PI * 2, r = i === 6 ? 0 : 1.15, px = Math.sin(a) * r, pz = Math.cos(a) * r - .2, h = i === 6 ? 1.6 : 1.1 + (i % 3) * .15;
    const tg = grp(px, .36, pz, 0, g); tg.rotation.set(Math.cos(a) * .14 * (r ? 1 : 0), 0, -Math.sin(a) * .14 * (r ? 1 : 0));
    cyl(.27, .3, h, KEEP(M(cols[i], { roughness: .45 })), 0, 0, 0, tg, 20);
    for (const y of [.2, h - .25]) { const t = mesh(new THREE.TorusGeometry(.29, .035, 6, 24), gold, 0, y, 0, tg); t.rotation.x = PI / 2; }
    const lip = mesh(new THREE.TorusGeometry(.25, .05, 8, 24), gold, 0, h, 0, tg); lip.rotation.x = PI / 2;
    const hole = mesh(new THREE.CircleGeometry(.24, 20), dark, 0, h - .02, 0, tg); hole.rotation.x = -PI / 2;
    const top = new THREE.Object3D(); top.position.set(0, h, 0); tg.add(top); tops.push(top);
  }
  // control podium with a big pink button
  const podM = KEEP(M('#ffffff', { roughness: .5 }));
  box(1.0, .95, .75, podM, 0, 0, 3.4, g); const plate = box(1.1, .1, .85, KEEP(M('#ffd84a', { roughness: .4 })), 0, .95, 3.4, g); plate.rotation.x = -.2;
  const btnM = KEEP(new THREE.MeshStandardMaterial({ color: '#ff3f7f', emissive: '#ff2f6f', emissiveIntensity: .8, roughness: .25 }));
  const btn = sph(.27, btnM, 0, 1.08, 3.42, g, 24, 16); btn.scale.set(1, .55, 1);
  const guard = mesh(new THREE.TorusGeometry(.32, .05, 8, 28), gold, 0, 1.06, 3.42, g); guard.rotation.x = PI / 2 - .2;
  for (const sd of [-1, 1]) { cyl(.07, .07, 2.9, podM, sd * 1.5, 0, 3.5, g, 10); sph(.14, gold, sd * 1.5, 2.95, 3.5, g); const [wx, wz] = L(sd * 1.5, 3.5); addCirc(wx, wz, .15); }
  signBoard('FIREWORKS!', 0, 2.65, 3.56, 0, 3.0, .75, '#8a6ad8', '#fff', 1.1, g);
  const glow = glowSprite('#ff6fae', 1.4, 0, 1.15, 3.42, g);
  addCirc(x, z, 2.5); const [bx, bz] = L(0, 3.4); addCirc(bx, bz, .65);
  g.updateMatrixWorld(true);
  const tubes = tops.map(o => o.getWorldPosition(new V3()));
  const [sx, sz] = L(0, 4.5);
  const spot = { kind: 'fw', x: sx, z: sz, cx: x, cz: z, r: 2.8, tubes, cool: 0 };
  Z.spots.push(spot);
  Z.upd.push((dt, t) => { const ready = !spot.cool; btnM.emissiveIntensity = ready ? .7 + Math.sin(t * 4) * .35 : .15; glow.visible = ready; btn.position.y = 1.08 - (spot.press > 0 ? .06 : 0); if (spot.press > 0) spot.press -= dt; });
}
// the vault's showroom kitties: townsfolk-style looks dressed in Wonder Vault pieces, slowly turning
const SHOWCASE = [{ pc: 4, pt: 10, pp: 9, pn: 3 }, { pc: 5, pe: 2, pb: 9, ps: 8 }, { pe: 3, pt: 8, pp: 8, pr: 4 }, { pc: 6, pm: 4, pt: 9, ps: 9 }, { pc: 2, pn: 2, pp: 10, pb: 6 }, { pe: 7, pt: 5, ps: 7, pr: 10 }];
// the winter snowman: hidden until the weather turns to winter, then it pops up and hands out quests
function snowman(x, z) {
  const g = grp(x, 0, z, 0); const sx = x - Z.spawn[0], sz = z - Z.spawn[1]; g.rotation.y = Math.atan2(-sx, -sz); // faces the spawn point
  const snow = M('#f8fbff', { roughness: .9, emissive: '#c8d8ff', emissiveIntensity: .12 }), coal = M('#2a2230', { roughness: .4 }), pink = M('#ff7aa8', { roughness: .7 }), hatM = M('#5a3a78', { roughness: .6 });
  for (const m of [snow, coal, pink, hatM]) m.userData.keep = true;
  const body = new THREE.Group(); g.add(body);
  const b1 = sph(.78, snow, 0, .7, 0, body, 28, 20); b1.scale.y = .92; const b2 = sph(.56, snow, 0, 1.62, 0, body, 26, 18); const hd = sph(.44, snow, 0, 2.35, 0, body, 26, 18);
  for (const [yy, zz] of [[1.78, .52], [1.55, .55], [.95, .74]]) sph(.06, coal, 0, yy, zz, body, 10, 8);
  for (const s of [-1, 1]) {
    sph(.075, coal, s * .15, 2.45, .38, body, 12, 10); sph(.025, M('#ffffff'), s * .15 + .02, 2.48, .45, body, 8, 6);
    const bl = sph(.07, pink, s * .27, 2.3, .33, body, 10, 8); bl.scale.set(1, .55, .4); bl.material.userData.keep = true;
    const arm = cyl(.025, .035, .9, M('#7a5232', { roughness: .9 }), 0, 0, 0, body, 6); arm.position.set(s * .85, 1.75, 0); arm.rotation.z = s * -1.05;
    for (const t of [-1, 1]) { const f = cyl(.015, .02, .22, arm.material, 0, 0, 0, arm, 5); f.position.set(0, .38, 0); f.rotation.z = t * .6; }
  }
  for (const a of [-.5, -.25, 0, .25, .5]) sph(.025, coal, Math.sin(a) * .2, 2.22 - Math.cos(a * 2) * .04, .4, body, 8, 6);
  const nose = mesh(new THREE.ConeGeometry(.07, .38, 14), M('#ff8a2a', { roughness: .6 }), 0, 2.36, .55, body); nose.rotation.x = PI / 2; nose.material.userData.keep = true;
  const sc = mesh(new THREE.TorusGeometry(.42, .09, 12, 28), pink, 0, 2.0, 0, body); sc.rotation.x = PI / 2; sc.scale.set(1, 1, .9); box(.2, .55, .06, pink, .2, 1.45, .48, body).rotation.z = .15;
  cyl(.5, .5, .05, hatM, 0, 2.7, 0, body, 28); cyl(.32, .34, .5, hatM, 0, 2.72, 0, body, 28); cyl(.345, .345, .1, pink, 0, 2.76, 0, body, 28);
  // a golden fish floats above while the snowman has something for you
  const mark = goldFish(.2, g); mark.g.position.set(0, 3.75, 0);
  const circ = { x, z, r: .85 }, spot = { kind: 'snowman', x: x + Math.sin(g.rotation.y) * 1.1, z: z + Math.cos(g.rotation.y) * 1.1, cx: x, cz: z, r: 1.4, off: true };
  Z.spots.push(spot);
  let k = 0; g.visible = false; g.scale.setScalar(.001);
  Z.snowman = { g, mark, spot, x, z, show(on, dt) {
    const was = k > 0; k = clamp(k + (on ? dt : -dt) * 1.2, 0, 1);
    const e = k < 1 ? 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 : 1; // soft overshoot as it pops up
    g.visible = k > 0; g.scale.setScalar(Math.max(.001, e)); spot.off = k < .9;
    const i = Z.circs.indexOf(circ); if (k > .3 && i < 0) Z.circs.push(circ); else if (k <= .3 && i >= 0) Z.circs.splice(i, 1);
    if (g.visible) { const t = performance.now() / 1000; mark.g.position.y = 3.75 + Math.sin(t * 2) * .12; mark.g.rotation.y = t * 1.5; mark.tail.rotation.y = Math.sin(t * 8) * .4; body.rotation.z = Math.sin(t * 1.3) * .02; }
    return was !== k > 0;
  } };
}
function dressShowroom() {
  const v = Z.spots.find(s => s.kind === 'vault'); Z.showroom = []; if (!v) return;
  const zi = Object.keys(ZONES).indexOf(Z.id);
  v.peds.forEach((p, i) => {
    const look = Object.assign(randomLook(RND), SHOWCASE[(zi * 2 + i) % SHOWCASE.length]); delete look.bag;
    const av = makeAvatar(look, { shells: 14, lowShells: 10 }); av.g.position.set(p.x, .51, p.z); av.g.rotation.y = p.ry; Z.group.add(av.g); Z.showroom.push(av);
    const ph = i * PI; Z.upd.push((dt, t) => { av.g.rotation.y = p.ry + Math.sin(t * .5 + ph) * 1.1; av.anim(0, dt); });
  });
}

/* ================= build / dispose ================= */
export function buildZone(id) {
  RND = mkRng(id.length * 9173 + id.charCodeAt(0) * 31);
  Z = { id, group: new THREE.Group(), boxes: [], circs: [], upd: [], missions: [], npcs: [], spots: [], seats: [], showroom: [], wet: [], camBlock: [], bounds: [-80, 80, -80, 80], spawn: [0, 0, 0] };
  CTX.g = Z.group;
  BUILD[id](); const AT = Z.at || {}; // (places the map chose itself)
  const vl = AT.vault || findLot(4.8, [[-10, 15], [-13, 10], [10, 15], [-15, 19], [13, 10], [0, 21], [-7, 24]]); if (vl) wonderVault(vl[0], vl[1]);
  const fl = AT.fw || findLot(3, [[10, 13], [13, 9], [-10, 13], [15, 17], [0, 17], [8, 21], [-13, 5], [16, 2], [4, 26]]); if (fl) fireworksLauncher(fl[0], fl[1]);
  const sl = AT.snow || findLot(1.7, [[7, 9], [-7, 9], [5, 18], [-5, 18], [11, 6], [-11, 6], [0, 12], [9, 25], [-9, 25]]); if (sl) snowman(sl[0], sl[1]);
  const il = (Z.standAt || []).find(q => lotClear(q[0], q[1], 2.2)) || findLot(2.2, [[4.5, 7.5], [-4.5, 7.5], [6, 11], [-6, 11], [3.5, 14], [-8, 6], [8, 6], [0, 9]]); if (il) infoStand(il[0], il[1], id);
  roadGates(id);
  const town = dressTown({ Z, RND, lotClear, addBox, addCirc, flowers, id });
  cutify(Z.group);
  addVenues({ Z, lotClear, addBox, addCirc, blockedW, onRoad, town, id });
  clearTrack(Z, id); clearCoaster(Z, id);
  // no tree stands in front of an escape room's door (its trunk's collider goes with it)
  for (const g of [Z.treeG, Z.group]) if (g) for (const o of [...g.children]) { if (g === Z.group && !o.userData.tree) continue; const { x, z } = o.position; if (!x && !z) continue;
    if (!Z.missions.some(m => { const s = Math.sin(m.ry), c = Math.cos(m.ry), dx = x - m.x, dz = z - m.z, f = dx * s + dz * c, w = Math.abs(dx * c - dz * s); return f > -1.6 && f < 15 && w < 3.2 + f * .16; })) continue;
    g.remove(o); for (let i = Z.circs.length - 1; i >= 0; i--) if (Math.hypot(Z.circs[i].x - x, Z.circs[i].z - z) < .05) Z.circs.splice(i, 1); if (Z.canopy) Z.canopy = Z.canopy.filter(q => Math.hypot(q[0] - x, q[1] - z) > .05); (Z.cutTrees = Z.cutTrees || []).push([x, z]); }
  // how big and where every tree crown and bush is, so the camera never sits inside the leaves
  Z.crowns = Z.crowns || []; { const bb = new THREE.Box3(); for (const g of [Z.treeG, Z.flowerG]) if (g) { g.updateMatrixWorld(true); for (const o of g.children) { bb.setFromObject(o); const w = Math.min(bb.max.x - bb.min.x, bb.max.z - bb.min.z), h = bb.max.y - bb.min.y; if (!(w > .9 && w < 14 && h > .7)) continue; const r = Math.min(w, h) * .47; Z.crowns.push([(bb.min.x + bb.max.x) / 2, bb.max.y - r, (bb.min.z + bb.max.z) / 2, r + .25]); } } }
  layDown(Z); if (Z.flowerG) for (const o of [...Z.flowerG.children]) if (groundY(Z, o.position.x, o.position.z) > 0) { Z.flowerG.remove(o); if (o.geometry) o.geometry.dispose(); } // no flowers through a path, a plaza or the playground mat
  batchStatic(Z.flowerG); batchStatic(Z.treeG); batchStatic(town);
  dressShowroom();
  makeNPCs(id, CTX.q === 'high' ? 15 : 12);
  addCars(Z, { start: id.length, keepOff: offTrack(id) });
  makeBirds(Z, id, RND, freePoint);
  Z.track = addTrack({ Z, id, addBox, addCirc, lamp, bench, patch, paving: PAVE('#ffe6f0', '#fff8fb', '#eebfd4', 14, .85), onRoad, ground: t => GRASS(t)(120, 120), cap: coasterCap(id) });
  Z.coaster = addCoaster({ Z, id, addBox, addCirc, lamp, bench, patch, low, lawn: GRASS, paving: PAVE('#f1ebff', '#ffffff', '#cfc2f0', 14, .85) });
  // whatever stops a kitty can be seen: a fence round the map, barriers on the roads, floats in the sea, a railing on the river
  const isRoad = (x, z) => (Z.paths || []).some(p => { if (p.kind !== 'road') return false; const c = Math.cos(-p.ry), s = Math.sin(-p.ry), dx = x - p.x, dz = z - p.z; return Math.abs(dx * c - dz * s) < p.w / 2 + .2 && Math.abs(dx * s + dz * c) < p.d / 2 + .2; });
  addEdge({ Z, id, onRoad: isRoad, sea: id === 'ecp' || id === 'poppiloo' ? (x, z) => z > 50 : null, rails: id === 'punggol' ? [-1, 1].flatMap(e => [[e * 9.06, -80, -32, e], [e * 9.06, -28, 28, e], [e * 9.06, 32, 80, e]]) : [],
    skip: (x, z, nx, nz, r) => (r === Z.apron && Z.track && Z.track.front(x, z)) || (r === Z.apron2 && (id === 'ecp' || id === 'poppiloo' || Z.coaster.front(x, z))) || (id === 'punggol' && Math.abs(x) < 9.2 && nz) || (id === 'changi' && nz > 0 && r === Z.bounds) || (Z.solid && r === Z.bounds && Z.solid(x - nx * .5, z - nz * .5, .1)) });
  initWeather(Z);
  return Z;
}
