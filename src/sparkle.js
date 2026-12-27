// GPU point particles: one draw call per blend mode, a painted sprite atlas,
// used by Wonder Vault effect trails and the fireworks.
import { THREE } from './core.js';

// atlas tiles
export const T = { dot: 0, heart: 1, star: 2, sparkle: 3, petal: 4, bubble: 5, fish: 6, puff: 7, ring: 8, note: 9, glow: 10, snow: 11, sakura: 12, blossom: 13, sunflower: 14, ufo: 15, firework: 16, galaxy: 17, disco: 18, feather: 19, cloud: 20, coin: 21, moon: 22, lantern: 23, crystal: 24, bolt: 25, butterfly: 26, candy: 27, lolly: 28, chip: 29 };
const N = 6, TS = 64; // 6x6 tiles of 64px
let ATLAS = null;
function atlas() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas'); c.width = c.height = N * TS; const g = c.getContext('2d');
  const tile = (i, f) => { g.save(); g.translate((i % N) * TS + TS / 2, Math.floor(i / N) * TS + TS / 2); f(); g.restore(); };
  const rad = (r, stops) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
  // soft dot
  tile(T.dot, () => { g.fillStyle = rad(30, [[0, '#fff'], [.35, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-32, -32, 64, 64); });
  // heart
  tile(T.heart, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 20); g.bezierCurveTo(-30, 0, -22, -24, 0, -10); g.bezierCurveTo(22, -24, 30, 0, 0, 20); g.fill(); g.fillStyle = 'rgba(255,255,255,.0)'; });
  // star
  tile(T.star, () => { g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 11 : 26; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
  // 4-point sparkle with glow
  tile(T.sparkle, () => { g.fillStyle = rad(14, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-32, -32, 64, 64); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(3, -3, 30, 0); g.quadraticCurveTo(3, 3, 0, 30); g.quadraticCurveTo(-3, 3, -30, 0); g.quadraticCurveTo(-3, -3, 0, -30); g.fill(); });
  // petal
  tile(T.petal, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -24); g.bezierCurveTo(20, -14, 16, 14, 0, 24); g.bezierCurveTo(-16, 14, -20, -14, 0, -24); g.fill(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -16); g.lineTo(0, 18); g.stroke(); });
  // bubble
  tile(T.bubble, () => { g.fillStyle = rad(26, [[0, 'rgba(255,255,255,.08)'], [.8, 'rgba(255,255,255,.35)'], [.95, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]); g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-9, -10, 6, 3.5, -.7, 0, Math.PI * 2); g.fill(); });
  // little fish
  tile(T.fish, () => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(4, 0, 18, 11, 0, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(-10, 0); g.lineTo(-26, -12); g.lineTo(-24, 0); g.lineTo(-26, 12); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(13, -3, 2.6, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, -1, 1); g.stroke(); });
  // cloud puff
  tile(T.puff, () => { g.fillStyle = rad(30, [[0, 'rgba(255,255,255,1)'], [.6, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); for (const [x, y, r] of [[-10, 4, 16], [10, 4, 16], [0, -6, 18]]) { g.save(); g.translate(x, y); g.scale(r / 30, r / 30); g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill(); g.restore(); } });
  // ring
  tile(T.ring, () => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 22, 0, Math.PI * 2); g.stroke(); });
  // music note
  tile(T.note, () => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-6, 14, 10, 7, -.4, 0, Math.PI * 2); g.fill(); g.fillRect(2, -22, 4, 36); g.beginPath(); g.moveTo(6, -22); g.quadraticCurveTo(20, -14, 16, 0); g.quadraticCurveTo(14, -10, 6, -12); g.fill(); });
  // big glow for flashes
  tile(T.glow, () => { g.fillStyle = rad(32, [[0, 'rgba(255,255,255,1)'], [.2, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-32, -32, 64, 64); });
  // snowflake: six branched arms
  tile(T.snow, () => { g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 4.5; for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.moveTo(0, -12); g.lineTo(-8, -19); g.moveTo(0, -12); g.lineTo(8, -19); g.moveTo(0, -20); g.lineTo(-5, -25); g.moveTo(0, -20); g.lineTo(5, -25); g.stroke(); g.restore(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 5, 0, Math.PI * 2); g.fill(); });
  // one sakura petal with the little notch at its tip (tinted by colour)
  const sakP = (s2, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 22 * s2); g.bezierCurveTo(-22 * s2, 8 * s2, -18 * s2, -18 * s2, -7 * s2, -24 * s2); g.lineTo(0, -17 * s2); g.lineTo(7 * s2, -24 * s2); g.bezierCurveTo(18 * s2, -18 * s2, 22 * s2, 8 * s2, 0, 22 * s2); g.fill(); };
  tile(T.sakura, () => { sakP(1.1, '#fff'); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(-1, -14, 2, 30); });
  // a whole cherry blossom, painted pink
  tile(T.blossom, () => { for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * Math.PI * 2 / 5); g.translate(0, -13); g.scale(.62, .62); sakP(1, k % 2 ? '#ffc2dc' : '#ffd1e6'); g.restore(); } g.fillStyle = '#ff6fa5'; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill(); g.fillStyle = '#ffe36a'; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + .6; g.beginPath(); g.arc(Math.cos(a) * 8, Math.sin(a) * 8, 2, 0, Math.PI * 2); g.fill(); } });
  // a little sunflower, painted
  tile(T.sunflower, () => { for (let k = 0; k < 14; k++) { g.save(); g.rotate(k / 14 * Math.PI * 2); g.fillStyle = k % 2 ? '#ffc21a' : '#ffe14a'; g.beginPath(); g.ellipse(0, -18, 5.5, 11, 0, 0, Math.PI * 2); g.fill(); g.restore(); } g.fillStyle = '#6a3a1a'; g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill(); g.fillStyle = '#3a1e0c'; for (let k = 0; k < 12; k++) { const a = k * 2.4, r = Math.sqrt(k) * 2.8; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 1.4, 0, Math.PI * 2); g.fill(); } });
  // a tiny flying saucer, painted
  tile(T.ufo, () => { g.fillStyle = 'rgba(122,240,192,.35)'; g.beginPath(); g.moveTo(-8, 6); g.lineTo(8, 6); g.lineTo(18, 30); g.lineTo(-18, 30); g.fill(); g.fillStyle = '#bfffe8'; g.beginPath(); g.ellipse(0, -4, 11, 10, 0, Math.PI, 0); g.fill(); g.fillStyle = '#d8deea'; g.beginPath(); g.ellipse(0, 2, 28, 9, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#9aa6bc'; g.fillRect(-28, 2, 56, 2); for (const x of [-18, -6, 6, 18]) { g.fillStyle = '#7af0c0'; g.beginPath(); g.arc(x, 3, 2.6, 0, Math.PI * 2); g.fill(); } });
  // painted ones for the January 2027 pieces: a firework, a galaxy, a mirror ball, a phoenix feather, a lucky cloud, a gold coin, a moon with a rabbit, a lantern
  const circ = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  tile(T.firework, () => { const cs = ['#ff4a6e', '#ffd23a', '#3fb8ff', '#8aff9a', '#ff8ae0']; g.lineCap = 'round'; for (let k = 0; k < 15; k++) { const a = k / 15 * Math.PI * 2, R = k % 2 ? 26 : 19; g.strokeStyle = cs[k % 5]; g.lineWidth = 3.4; g.beginPath(); g.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke(); circ(Math.cos(a) * R, Math.sin(a) * R, 2.8, k % 2 ? '#fff6c0' : cs[k % 5]); } circ(0, 0, 4, '#fffbe0'); });
  tile(T.galaxy, () => { g.rotate(-.4); g.scale(1, .62); g.fillStyle = rad(30, [[0, '#fff6d0'], [.2, 'rgba(255,170,225,.95)'], [.6, 'rgba(140,100,255,.6)'], [1, 'rgba(90,150,255,0)']]); g.fillRect(-32, -32, 64, 64); for (let k = 0; k < 90; k++) { const u = k / 90, a = (k % 2) * Math.PI + u * 5.4; circ(Math.cos(a) * u * 28, Math.sin(a) * u * 28, 1.9 - u, k % 3 ? '#ffffff' : '#bfe8ff'); } });
  tile(T.disco, () => { const cs = ['#ffffff', '#dfe8ff', '#b9c6e8', '#ff9ad8', '#9ae4ff', '#ffe58a']; g.save(); g.beginPath(); g.arc(0, 0, 23, 0, 7); g.clip(); for (let y = -3; y < 3; y++) for (let x = -3; x < 3; x++) { g.fillStyle = cs[(x * 7 + y * 5 + 60) % 6]; g.fillRect(x * 8, y * 8, 7, 7); } g.fillStyle = rad(24, [[.4, 'rgba(90,60,150,0)'], [1, 'rgba(90,60,150,.55)']]); g.fillRect(-32, -32, 64, 64); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-9, -22); g.quadraticCurveTo(-8, -13, 1, -12); g.quadraticCurveTo(-8, -11, -9, -2); g.quadraticCurveTo(-10, -11, -19, -12); g.quadraticCurveTo(-10, -13, -9, -22); g.fill(); });
  tile(T.feather, () => { g.rotate(.5); const gr = g.createLinearGradient(0, 28, 0, -28); gr.addColorStop(0, '#ffe27a'); gr.addColorStop(.5, '#ff9a1a'); gr.addColorStop(1, '#ff3a5a'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 28); g.quadraticCurveTo(-17, 2, 0, -29); g.quadraticCurveTo(17, 2, 0, 28); g.fill(); g.strokeStyle = 'rgba(255,250,210,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -20); g.stroke(); });
  tile(T.cloud, () => { for (const [x, y, r] of [[-15, 6, 11], [15, 6, 11], [0, -3, 15], [0, 9, 10]]) circ(x, y, r, '#ffffff'); g.strokeStyle = '#ffb52a'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(1, -1, 7, .4, 5.4); g.stroke(); for (const x of [-15, 15]) { g.beginPath(); g.arc(x, 7, 4.5, .4, 5); g.stroke(); } });
  tile(T.coin, () => { circ(0, 0, 24, '#e8961a'); circ(0, 0, 21, '#ffd23a'); g.strokeStyle = '#fff0a8'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.stroke(); g.fillStyle = '#e8961a'; g.beginPath(); g.ellipse(2, 0, 9, 6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-5, 0); g.lineTo(-13, -6); g.lineTo(-13, 6); g.fill(); });
  tile(T.moon, () => { circ(0, 0, 25, '#ffe9a0'); circ(0, 0, 22, '#fff6cc'); g.fillStyle = '#ffffff'; g.strokeStyle = '#e8c88a'; g.lineWidth = 1.5; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * 5, -10, 3.6, 10, e * .18, 0, 7); g.fill(); g.stroke(); } g.beginPath(); g.ellipse(0, 6, 12, 10, 0, 0, 7); g.fill(); g.stroke(); circ(-4.5, 4, 1.7, '#4a3a4a'); circ(4.5, 4, 1.7, '#4a3a4a'); circ(0, 8, 1.6, '#ff8fb0'); });
  tile(T.lantern, () => { const gr = g.createLinearGradient(-18, 0, 18, 0); gr.addColorStop(0, '#ff4a4a'); gr.addColorStop(.5, '#ffc06a'); gr.addColorStop(1, '#ff4a4a'); g.fillStyle = gr; g.beginPath(); g.ellipse(0, -2, 19, 16, 0, 0, 7); g.fill(); g.fillStyle = '#ffd23a'; g.fillRect(-9, -21, 18, 5); g.fillRect(-9, 12, 18, 5); g.fillRect(-1.5, 17, 3, 12); g.fillRect(-5, 20, 2, 8); g.fillRect(3, 20, 2, 8); g.fillRect(-1, -28, 2, 8); g.strokeStyle = 'rgba(180,30,30,.5)'; g.lineWidth = 1.5; for (const x of [7, 14]) { g.beginPath(); g.ellipse(0, -2, x, 16, 0, 0, 7); g.stroke(); } });
  // and for the premium sets: an ice crystal, a lightning bolt, a butterfly, a wrapped sweet, a lollipop, a neon chip
  tile(T.crystal, () => { for (const [a, L] of [[0, 28], [-.6, 20], [.6, 20]]) { g.save(); g.translate(0, 16); g.rotate(a); const w = L * .28; g.fillStyle = '#e8fbff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-w, -L * .7); g.lineTo(0, -L * 1.4); g.fill(); g.fillStyle = '#7fd0ff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, -L * .7); g.lineTo(0, -L * 1.4); g.fill(); g.restore(); } });
  tile(T.bolt, () => { g.fillStyle = '#ffd21a'; g.strokeStyle = '#fff8c8'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(6, -28); g.lineTo(-15, 4); g.lineTo(-2, 4); g.lineTo(-7, 28); g.lineTo(16, -7); g.lineTo(2, -7); g.closePath(); g.fill(); g.stroke(); });
  tile(T.butterfly, () => { for (const e of [-1, 1]) { g.save(); g.scale(e, 1); const gr = g.createLinearGradient(0, -20, 26, 20); gr.addColorStop(0, '#ff9ae0'); gr.addColorStop(1, '#7ab8ff'); g.fillStyle = gr; g.beginPath(); g.moveTo(1, 0); g.bezierCurveTo(6, -30, 32, -26, 27, -8); g.bezierCurveTo(25, 0, 12, 2, 1, 2); g.fill(); g.beginPath(); g.moveTo(1, 2); g.bezierCurveTo(16, 2, 26, 12, 17, 23); g.bezierCurveTo(9, 28, 3, 14, 1, 4); g.fill(); circ(18, -12, 4, '#fff6c0'); circ(13, 14, 3, '#fff6c0'); g.restore(); } g.fillStyle = '#5a3a8a'; g.beginPath(); g.ellipse(0, 2, 2.6, 12, 0, 0, 7); g.fill(); });
  tile(T.candy, () => { g.rotate(-.4); g.fillStyle = '#ff8ac0'; for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 12, 0); g.lineTo(e * 28, -12); g.lineTo(e * 24, 0); g.lineTo(e * 28, 12); g.fill(); } circ(0, 0, 15, '#ff5c9a'); g.save(); g.beginPath(); g.arc(0, 0, 15, 0, 7); g.clip(); g.strokeStyle = '#ffffff'; g.lineWidth = 5; for (let x = -24; x < 30; x += 11) { g.beginPath(); g.moveTo(x, -16); g.quadraticCurveTo(x + 8, 0, x, 16); g.stroke(); } g.restore(); });
  tile(T.lolly, () => { g.fillStyle = '#ffffff'; g.fillRect(-1.8, 4, 3.6, 26); circ(0, -8, 18, '#7ae0ff'); g.strokeStyle = '#ff6ab0'; g.lineWidth = 5; g.beginPath(); for (let k = 0; k < 40; k++) { const a = k * .36, r = k * .42; g.lineTo(Math.cos(a) * r, -8 + Math.sin(a) * r); } g.stroke(); });
  tile(T.chip, () => { g.strokeStyle = '#4af0ff'; g.lineWidth = 3; g.fillStyle = '#ff4ad8'; g.beginPath(); g.roundRect(-13, -13, 26, 26, 5); g.stroke(); g.fillRect(-6, -6, 12, 12); for (const q of [-7, 0, 7]) { g.beginPath(); g.moveTo(q, -13); g.lineTo(q, -22); g.moveTo(q, 13); g.lineTo(q, 22); g.moveTo(-13, q); g.lineTo(-22, q); g.moveTo(13, q); g.lineTo(22, q); g.stroke(); } });
  ATLAS = new THREE.CanvasTexture(c); ATLAS.colorSpace = THREE.SRGBColorSpace; ATLAS.generateMipmaps = true; ATLAS.minFilter = THREE.LinearMipmapLinearFilter;
  return ATLAS;
}

const VS = `
attribute float size; attribute float alpha; attribute float tile; attribute float rot; attribute vec3 col;
uniform float uScale;
varying vec3 vC; varying float vA; varying float vT; varying float vR;
void main() {
  vC = col; vA = alpha; vT = tile; vR = rot;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = size * uScale / max(.1, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
uniform sampler2D uMap; varying vec3 vC; varying float vA; varying float vT; varying float vR;
void main() {
  if (vA < .004) discard;
  vec2 p = gl_PointCoord - .5; float c = cos(vR), s = sin(vR); p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + .5;
  if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) discard;
  vec2 uv = (vec2(mod(vT, 6.), floor(vT / 6. + .01)) + vec2(p.x, p.y)) / 6.; uv.y = 1. - uv.y;
  vec4 t = texture2D(uMap, uv);
  gl_FragColor = vec4(vC * t.rgb, t.a * vA);
  #include <colorspace_fragment>
}`;

export class Particles {
  constructor(max = 2000, additive = false) {
    this.max = max; this.n = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max); this.tile = new Float32Array(max); this.rot = new Float32Array(max);
    const A = (name, arr, k) => { const a = new THREE.BufferAttribute(arr, k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.aPos = A('position', this.pos, 3); this.aCol = A('col', this.col, 3); this.aSize = A('size', this.size, 1); this.aAlpha = A('alpha', this.alpha, 1); this.aTile = A('tile', this.tile, 1); this.aRot = A('rot', this.rot, 1);
    g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    // per particle simulation state
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.age = new Float32Array(max); this.s0 = new Float32Array(max); this.a0 = new Float32Array(max);
    this.grav = new Float32Array(max); this.drag = new Float32Array(max); this.spin = new Float32Array(max); this.grow = new Float32Array(max); this.flick = new Float32Array(max); this.sway = new Float32Array(max); this.fadeIn = new Float32Array(max);
    this.c0 = new Float32Array(max * 3); this.c1 = new Float32Array(max * 3);
    this.mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: atlas() }, uScale: { value: 400 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = additive ? 12 : 11;
    this.geo = g; this.t = 0; this.onBurst = null;
  }
  setScale(cam, h) { this.mat.uniforms.uScale.value = h / (2 * Math.tan(cam.fov * Math.PI / 360)); }
  // o: {x,y,z, vx,vy,vz, life, size, color:[r,g,b] or THREE.Color, to:[r,g,b] (colour at death), tile, g (gravity), drag, spin, rot, grow (size mult at death), alpha, flicker, sway, fadeIn}
  emit(o) {
    if (this.n >= this.max) return -1;
    const i = this.n++, i3 = i * 3;
    this.pos[i3] = o.x; this.pos[i3 + 1] = o.y; this.pos[i3 + 2] = o.z;
    this.vel[i3] = o.vx || 0; this.vel[i3 + 1] = o.vy || 0; this.vel[i3 + 2] = o.vz || 0;
    const c = o.color || [1, 1, 1], r = c.r !== undefined ? c.r : c[0], gg = c.g !== undefined ? c.g : c[1], b = c.b !== undefined ? c.b : c[2];
    this.c0[i3] = r; this.c0[i3 + 1] = gg; this.c0[i3 + 2] = b;
    const t = o.to || [r, gg, b]; this.c1[i3] = t.r !== undefined ? t.r : t[0]; this.c1[i3 + 1] = t.g !== undefined ? t.g : t[1]; this.c1[i3 + 2] = t.b !== undefined ? t.b : t[2];
    this.col[i3] = r; this.col[i3 + 1] = gg; this.col[i3 + 2] = b;
    this.life[i] = o.life || 1; this.age[i] = 0; this.s0[i] = o.size || .2; this.size[i] = o.fadeIn ? 0 : this.s0[i]; this.a0[i] = o.alpha === undefined ? 1 : o.alpha; this.alpha[i] = o.fadeIn ? 0 : this.a0[i];
    this.tile[i] = o.tile || 0; this.rot[i] = o.rot || 0; this.grav[i] = o.g || 0; this.drag[i] = o.drag || 0; this.spin[i] = o.spin || 0; this.grow[i] = o.grow === undefined ? 1 : o.grow; this.flick[i] = o.flicker || 0; this.sway[i] = o.sway || 0; this.fadeIn[i] = o.fadeIn || 0;
    return i;
  }
  kill(i) { // move the last live particle into slot i
    const j = --this.n; if (i === j) return;
    const c3 = (a, k) => { a[i * k] = a[j * k]; if (k === 3) { a[i * 3 + 1] = a[j * 3 + 1]; a[i * 3 + 2] = a[j * 3 + 2]; } };
    for (const a of [this.pos, this.vel, this.col, this.c0, this.c1]) c3(a, 3);
    for (const a of [this.size, this.alpha, this.tile, this.rot, this.life, this.age, this.s0, this.a0, this.grav, this.drag, this.spin, this.grow, this.flick, this.sway, this.fadeIn]) a[i] = a[j];
  }
  update(dt) {
    this.t += dt; const P = this.pos, V = this.vel;
    for (let i = 0; i < this.n; i++) {
      const a = (this.age[i] += dt), L = this.life[i];
      if (a >= L) { this.kill(i); i--; continue; }
      const k = a / L, i3 = i * 3, d = this.drag[i] ? Math.exp(-this.drag[i] * dt) : 1;
      V[i3] *= d; V[i3 + 1] = V[i3 + 1] * d - this.grav[i] * dt; V[i3 + 2] *= d;
      let sx = 0, sz = 0; if (this.sway[i]) { const w = Math.sin(a * 2.4 + i) * this.sway[i]; sx = w * dt; sz = Math.cos(a * 1.9 + i * 1.7) * this.sway[i] * dt; }
      P[i3] += V[i3] * dt + sx; P[i3 + 1] += V[i3 + 1] * dt; P[i3 + 2] += V[i3 + 2] * dt + sz;
      this.rot[i] += this.spin[i] * dt;
      const fi = this.fadeIn[i] ? Math.min(1, a / this.fadeIn[i]) : 1;
      this.size[i] = this.s0[i] * (1 + (this.grow[i] - 1) * k) * (this.fadeIn[i] ? .4 + .6 * fi : 1);
      let al = this.a0[i] * fi * (k > .6 ? 1 - (k - .6) / .4 : 1);
      if (this.flick[i]) al *= 1 - this.flick[i] * (Math.sin(a * 37 + i * 3.1) * .5 + .5);
      this.alpha[i] = al;
      for (let c = 0; c < 3; c++) this.col[i3 + c] = this.c0[i3 + c] + (this.c1[i3 + c] - this.c0[i3 + c]) * k;
    }
    this.geo.setDrawRange(0, this.n);
    for (const a of [this.aPos, this.aCol, this.aSize, this.aAlpha, this.aTile, this.aRot]) { a.needsUpdate = true; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); }
  }
  clear() { this.n = 0; this.geo.setDrawRange(0, 0); }
  dispose() { this.geo.dispose(); this.mat.dispose(); }
}

/* ---------- Wonder Vault effect trails ---------- */
const C = h => new THREE.Color(h);
const PINKS = ['#ff5c96', '#ff8fbc', '#ff3f7f', '#ffb3cf'].map(C), GOLD = ['#ffd84a', '#ffe98a', '#fff3b0', '#ffc23a'].map(C);
const PETAL = ['#ffc2d6', '#ffd6e6', '#ff9fc0', '#ffffff'].map(C), RAIN = ['#ff8fa3', '#ffd07a', '#fff07a', '#9be58a', '#8fd0ff', '#b9a0ff'].map(C);
const pick = (a, r) => a[Math.floor(r * a.length) % a.length];
// fx kinds: hearts, sparkle, stars, petals, bubbles, rainbow, fish, puffs
// rates are particles per second [idle, moving]
const KINDS = {
  hearts: { rate: [2.2, 5], soft: 1 }, sparkle: { rate: [5, 9], add: 1 }, stars: { rate: [2.5, 6], add: 1 }, petals: { rate: [2.5, 7], soft: 1 },
  bubbles: { rate: [2, 4], soft: 1 }, rainbow: { rate: [1, 26], soft: 1 }, fish: { rate: [1.2, 3], soft: 1 }, puffs: { rate: [.6, 12], soft: 1 }, snow: { rate: [4, 9], soft: 1 },
  // premium sets: big, busy and easy to see
  sakura: { rate: [12, 22], soft: 1 }, sunflower: { rate: [10, 18], soft: 1 }, ufo: { rate: [4, 8], soft: 1 },
  // January 2027: [painted pieces, how they fly, colours of the sparkles between them]
  firework: { rate: [5, 9] }, galaxy: { rate: [5, 9] }, disco: { rate: [6, 10] }, phoenix: { rate: [7, 13] }, dragon: { rate: [6, 10] }, moon: { rate: [5, 9] },
  ice: { rate: [7, 13] }, thunder: { rate: [6, 11] }, butterfly: { rate: [4, 8] }, candy: { rate: [5, 9] }, neon: { rate: [6, 11] },
};
const SAKP = ['#ffb3d1', '#ff8fbc', '#ffd6e8', '#ff6fa5'].map(C), WHITE = C('#ffffff'), SUNP = ['#ffd21a', '#ffe680', '#ffb31a'].map(C), UFOG = ['#7af0c0', '#9ff0ff', '#c8ff7a', '#ffffff'].map(C);
const hex = a => a.map(C);
// fall = drifts down, rise = floats up, pop = appears and opens on the spot, fly = flits around the kitty
const NEW = {
  firework: { t: ['firework'], way: 'pop', size: [.34, .22], glit: hex(['#ffd23a', '#ff7a9a', '#7ad0ff', '#ffffff']) },
  galaxy: { t: ['galaxy', 'galaxy', 'star'], way: 'rise', size: [.3, .16], glit: hex(['#ff9ae8', '#a08aff', '#8ae8ff', '#ffffff']), tint: hex(['#ffe36a']) },
  disco: { t: ['note', 'note', 'disco'], way: 'rise', size: [.22, .1], glit: hex(['#ff7ad0', '#7ad8ff', '#ffe36a', '#b08aff']), tint: hex(['#ff4fb0', '#2fb8ff', '#ffb81a', '#9a5cff']) },
  phoenix: { t: ['feather'], way: 'fall', size: [.24, .12], glit: hex(['#ffd23a', '#ff8a2a', '#ff5a5a']) },
  dragon: { t: ['cloud', 'coin'], way: 'rise', size: [.26, .1], glit: hex(['#ffd23a', '#fff0a8', '#ff8a5a']) },
  moon: { t: ['moon', 'lantern', 'blossom'], way: 'rise', size: [.24, .08], glit: hex(['#fff0b0', '#c8d6ff', '#ffffff']) },
  ice: { t: ['crystal', 'snow'], way: 'fall', size: [.2, .1], glit: hex(['#bfeaff', '#ffffff', '#8fd8ff']) },
  thunder: { t: ['bolt', 'puff'], way: 'pop', size: [.26, .1], glit: hex(['#ffe36a', '#ffffff', '#a0b8ff']), tint: hex(['#c8d0f0', '#ffffff']) },
  butterfly: { t: ['butterfly'], way: 'fly', size: [.26, .12], glit: hex(['#ffc2f0', '#c2e0ff', '#fff6c0']) },
  candy: { t: ['candy', 'lolly', 'heart'], way: 'fall', size: [.22, .1], glit: hex(['#ff9ad0', '#8ae8ff', '#ffe36a']), tint: hex(['#ff8ac0', '#8ad8ff']) },
  neon: { t: ['chip', 'ring'], way: 'rise', size: [.2, .1], glit: hex(['#4af0ff', '#ff4ad8', '#b6ff4a']), tint: hex(['#4af0ff', '#ff4ad8']) },
};
const PAINTED = new Set(['firework', 'galaxy', 'disco', 'feather', 'cloud', 'coin', 'moon', 'lantern', 'blossom', 'crystal', 'bolt', 'butterfly', 'candy', 'lolly', 'chip']);
function newTrail(N, soft, add, p, ox, oz, bx, bz, s, r) {
  const t = N.t[Math.floor(r() * N.t.length)], size = (N.size[0] + r() * N.size[1]) * s, color = PAINTED.has(t) ? WHITE : pick(N.tint || N.glit, r()), o = { x: p.x + ox * 1.6, z: p.z + oz * 1.6, size, color, tile: T[t] };
  if (N.way === 'fall') soft.emit(Object.assign(o, { y: p.y + (1.5 + r()) * s, vx: bx * .25 + (r() - .5) * .2, vy: -.32 * s, vz: bz * .25, life: 3, spin: (r() - .5) * 2.4, rot: r() * 6, sway: .6 * s, fadeIn: .25 }));
  else if (N.way === 'pop') { const a = r() * 6.28, R = (.7 + r() * .4) * s; soft.emit(Object.assign(o, { x: p.x + Math.cos(a) * R, z: p.z + Math.sin(a) * R, y: p.y + (.8 + r() * 1.3) * s, vy: .1 * s, life: 1.1, spin: (r() - .5) * .8, fadeIn: .3, grow: 1.5 })); }
  else if (N.way === 'fly') { const a = r() * 6.28, R = (.65 + r() * .4) * s; soft.emit(Object.assign(o, { x: p.x + Math.cos(a) * R, z: p.z + Math.sin(a) * R, y: p.y + (.5 + r() * 1.2) * s, vx: -Math.sin(a) * .7, vy: .28 * s, vz: Math.cos(a) * .7, life: 2.8, rot: (r() - .5) * .8, spin: (r() - .5) * .5, sway: .8 * s, fadeIn: .25 })); }
  else soft.emit(Object.assign(o, { y: p.y + (.4 + r() * 1.4) * s, vx: bx * .1, vy: .34 * s, vz: bz * .1, life: 2.5, rot: (r() - .5) * .5, spin: (r() - .5) * .5, sway: .4 * s, fadeIn: .25, grow: .7 }));
  add.emit({ x: p.x + (r() - .5) * 1.3 * s, y: p.y + (.2 + r() * 1.9) * s, z: p.z + (r() - .5) * 1.3 * s, vy: .15 * s, life: .7 + r() * .5, size: (.1 + r() * .1) * s, color: pick(N.glit, r()), tile: T.sparkle, spin: 2, fadeIn: .1, flicker: .4, grow: .3 });
}
// av: avatar {g, fx, speed}; soft / add: Particles; dt
export function trail(av, soft, add, dt, scale = 1) {
  if (!av.fx || !av.fx.length || !av.g.visible) return;
  const g = av.g, p = g.position, mv = (av.speed || 0) > .6, ry = g.rotation.y, bx = -Math.sin(ry), bz = -Math.cos(ry); // behind the kitty
  av.fxAcc = av.fxAcc || {};
  for (const k of av.fx) {
    const K = KINDS[k]; if (!K) continue;
    av.fxAcc[k] = (av.fxAcc[k] || 0) + dt * K.rate[mv ? 1 : 0];
    while (av.fxAcc[k] >= 1) {
      av.fxAcc[k] -= 1; const r = Math.random, s = scale;
      const ox = (r() - .5) * .9 * s, oz = (r() - .5) * .9 * s;
      if (NEW[k]) { newTrail(NEW[k], soft, add, p, ox, oz, bx, bz, s, r); continue; }
      switch (k) {
        case 'hearts': soft.emit({ x: p.x + ox + bx * .3 * s, y: p.y + (1 + r() * 1.1) * s, z: p.z + oz + bz * .3 * s, vy: .45 * s, life: 2.2, size: (.16 + r() * .14) * s, color: pick(PINKS, r()), tile: T.heart, sway: .35 * s, fadeIn: .25, grow: 1.2 }); break;
        case 'sparkle': add.emit({ x: p.x + ox * 1.4, y: p.y + (.2 + r() * 1.9) * s, z: p.z + oz * 1.4, vy: .15 * s, life: .7 + r() * .6, size: (.12 + r() * .16) * s, color: pick(GOLD, r()), tile: T.sparkle, spin: 2, fadeIn: .12, flicker: .4, grow: .3 }); break;
        case 'stars': add.emit({ x: p.x + ox * 1.2, y: p.y + (.6 + r() * 1.5) * s, z: p.z + oz * 1.2, vy: .3 * s, life: 1.6, size: (.14 + r() * .12) * s, color: pick(GOLD, r()), tile: T.star, spin: 1.2 * (r() < .5 ? -1 : 1), fadeIn: .2, flicker: .25, grow: .6 }); break;
        case 'petals': soft.emit({ x: p.x + ox + bx * .4 * s, y: p.y + (1.2 + r() * .9) * s, z: p.z + oz + bz * .4 * s, vx: bx * .2, vy: -.25 * s, vz: bz * .2, life: 2.6, size: (.13 + r() * .08) * s, color: pick(PETAL, r()), tile: T.petal, spin: (r() - .5) * 4, rot: r() * 6, sway: .6 * s }); break;
        case 'bubbles': soft.emit({ x: p.x + ox, y: p.y + (.8 + r() * 1) * s, z: p.z + oz, vy: .5 * s, life: 2.4, size: (.12 + r() * .16) * s, color: C(r() < .5 ? '#cfe9ff' : '#ffd6f0'), tile: T.bubble, sway: .4 * s, fadeIn: .2, alpha: .9 }); break;
        case 'rainbow': { const h = (performance.now() / 1000 * 1.4) % 1, col = new THREE.Color().setHSL(h, .85, .72); soft.emit({ x: p.x + bx * .35 * s + (r() - .5) * .25 * s, y: p.y + (.15 + r() * .25) * s, z: p.z + bz * .35 * s + (r() - .5) * .25 * s, vy: .05, life: 1.6, size: (.2 + r() * .1) * s, color: col, tile: T.dot, grow: .4, alpha: .95 }); break; }
        case 'fish': soft.emit({ x: p.x + ox * 1.6, y: p.y + (.7 + r() * 1.2) * s, z: p.z + oz * 1.6, vx: (r() - .5) * .6, vy: .35 * s, life: 2.4, size: (.2 + r() * .1) * s, color: pick(GOLD, r()), tile: T.fish, spin: (r() - .5) * 1.2, sway: .5 * s, fadeIn: .25 }); break;
        case 'snow': soft.emit({ x: p.x + ox * 1.5, y: p.y + (1.7 + r() * .7) * s, z: p.z + oz * 1.5, vx: bx * .15, vy: -.32 * s, vz: bz * .15, life: 2.8, size: (.12 + r() * .1) * s, color: C(r() < .7 ? '#ffffff' : '#cfeaff'), tile: T.snow, spin: (r() - .5) * 2, sway: .3 * s, fadeIn: .3 });
          if (r() < .3) add.emit({ x: p.x + ox * 1.3, y: p.y + (.3 + r() * 1.6) * s, z: p.z + oz * 1.3, vy: .12 * s, life: .8 + r() * .5, size: (.1 + r() * .1) * s, color: C(pick(['#ff4a5a', '#4ade80', '#ffd84a'], r())), tile: T.sparkle, spin: 2, fadeIn: .1, flicker: .4, grow: .3 });
          break;
        case 'sakura': { const big = r() < .3; soft.emit({ x: p.x + ox * 1.7, y: p.y + (1.6 + r() * 1) * s, z: p.z + oz * 1.7, vx: bx * .25 + (r() - .5) * .2, vy: -.3 * s, vz: bz * .25, life: 3.2, size: (big ? .26 + r() * .1 : .15 + r() * .08) * s, color: big ? WHITE : pick(SAKP, r()), tile: big ? T.blossom : T.sakura, spin: (r() - .5) * 3, rot: r() * 6, sway: .7 * s, fadeIn: .25 });
          if (r() < .25) add.emit({ x: p.x + ox * 1.2, y: p.y + (.3 + r() * 1.6) * s, z: p.z + oz * 1.2, vy: .12 * s, life: .8, size: (.1 + r() * .08) * s, color: pick(PINKS, r()), tile: T.sparkle, spin: 2, fadeIn: .1, flicker: .4, grow: .3 });
          break; }
        case 'sunflower': { const big = r() < .3; soft.emit({ x: p.x + ox * 1.7, y: p.y + (1.6 + r() * 1) * s, z: p.z + oz * 1.7, vx: bx * .25 + (r() - .5) * .2, vy: -.3 * s, vz: bz * .25, life: 3, size: (big ? .28 + r() * .1 : .15 + r() * .08) * s, color: big ? WHITE : pick(SUNP, r()), tile: big ? T.sunflower : T.petal, spin: (r() - .5) * 3, rot: r() * 6, sway: .6 * s, fadeIn: .25 });
          if (r() < .3) add.emit({ x: p.x + ox * 1.2, y: p.y + (.3 + r() * 1.6) * s, z: p.z + oz * 1.2, vy: .12 * s, life: .8, size: (.1 + r() * .1) * s, color: pick(GOLD, r()), tile: T.sparkle, spin: 2, fadeIn: .1, flicker: .4, grow: .3 });
          break; }
        case 'ufo': { const a = r() * Math.PI * 2, R0 = .7 + r() * .4; soft.emit({ x: p.x + Math.cos(a) * R0 * s, y: p.y + (.9 + r() * 1.1) * s, z: p.z + Math.sin(a) * R0 * s, vx: -Math.sin(a) * .5, vy: .18 * s, vz: Math.cos(a) * .5, life: 2.4, size: (.24 + r() * .1) * s, color: WHITE, tile: T.ufo, sway: .3 * s, fadeIn: .25, grow: .2 });
          for (let q = 0; q < 2; q++) add.emit({ x: p.x + ox * 1.3, y: p.y + (.2 + r() * 1.8) * s, z: p.z + oz * 1.3, vy: .2 * s, life: .9, size: (.1 + r() * .1) * s, color: pick(UFOG, r()), tile: T.sparkle, spin: 2, fadeIn: .1, flicker: .5, grow: .3 });
          break; }
        case 'puffs': soft.emit({ x: p.x + ox * .7 + bx * .2, y: p.y + .1 * s, z: p.z + oz * .7 + bz * .2, vx: (r() - .5) * .5, vy: .25, vz: (r() - .5) * .5, life: 1.2, size: (.28 + r() * .15) * s, color: C('#ffffff'), tile: T.puff, grow: 1.8, alpha: .9, drag: 1.5 }); break;
      }
    }
  }
}
