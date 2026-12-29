// Player and NPC characters: chubby plush kitties in fruit hoods. A "look" is a small object of option indexes,
// so it can be saved to a profile, sent to other players, and checked cheaply. makeAvatar builds the 3D kitty.
import { castAll } from './shadow.js';
import { THREE, M, PI, CTX } from './core.js';
import { SLOT_KEYS, SIZES as WSIZES, ITEMS as WITEMS, dress, fxOf } from './wardrobe.js';
import { furify } from './fur.js';
import { HEAD } from './gen/kittyhead.js';
import { furDetail, irisImage } from './art.js';

import { vehPart } from './vehicles.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Join the parts of a kitty that move together (one piece for the head, one for each paw...), so a crowd costs a few draws each
// instead of a hundred. Plain-coloured parts go into one mesh with the colours in it; parts with a picture on them are left as they are.
// limbs: the groups that move. skip: parts that aren't shown in the simple version. tiny: small parts (eye sparkles, mouth, toe beans...),
// joined separately so they can be left out further away. Returns { low: the new pieces, fine: the small parts, src: what they replace }.
function joinParts(g, limbs, skip, tiny) {
  g.updateMatrixWorld(true); const by = new Map(), byT = new Map(), low = [], fine = [], src = [], inv = new THREE.Matrix4(), mx = new THREE.Matrix4(), c = new THREE.Color();
  const plainM = m => m && !Array.isArray(m) && (m.isMeshStandardMaterial || (m.isMeshBasicMaterial && m.blending === THREE.NormalBlending)) && !m.map && !m.alphaMap && !m.transparent && !m.vertexColors && !Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') && m.visible;
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || skip.has(o) || !plainM(o.material) || o.children.some(k => !skip.has(k) && !tiny.has(k))) return;
    for (let q = o; q && q !== g; q = q.parent) if (!q.visible) return;
    let l = o; while (l && !limbs.includes(l)) l = l.parent; if (!l || l === o) return;
    const B = tiny.has(o) ? byT : by; if (!B.has(l)) B.set(l, []); B.get(l).push(o);
  });
  for (const B of [by, byT]) for (const [l, os] of B) {
    if (os.length < 2 && B === by) continue; inv.copy(l.matrixWorld).invert(); let cast = false;
    const geos = os.map(o => {
      const s = o.geometry, n = s.attributes.position.count, q = new THREE.BufferGeometry(); q.setAttribute('position', s.attributes.position.clone()); if (s.attributes.normal) q.setAttribute('normal', s.attributes.normal.clone()); else { q.setIndex(s.index); q.computeVertexNormals(); }
      const ix = s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i); mx.multiplyMatrices(inv, o.matrixWorld); if (mx.determinant() < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
      q.setIndex(ix); q.applyMatrix4(mx); const m = o.material; c.copy(m.color); if (m.emissive) { const k = Math.min(1, m.emissiveIntensity) * .8; c.r += m.emissive.r * k; c.g += m.emissive.g * k; c.b += m.emissive.b * k; }
      const col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = Math.min(1, c.r); col[i * 3 + 1] = Math.min(1, c.g); col[i * 3 + 2] = Math.min(1, c.b); } q.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (o.castShadow) cast = true; return q;
    });
    const geo = mergeGeometries(geos, false); geos.forEach(q => q.dispose()); if (!geo) continue;
    const me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide })); me.castShadow = cast; me.receiveShadow = true; me.visible = false; l.add(me); if (B === by) { low.push(me); src.push(...os); } else { me.castShadow = false; fine.push(me); }
  }
  return { low, fine, src };
}

export const FURS = ['#f7b25c', '#f6e3c4', '#fbf6ee', '#b9bcc6', '#4a3f44', '#b07a52', '#ee8f4d', '#d9c2a3'];
export const PATTERNS = ['Tabby stripes', 'Plain', 'White socks', 'Calico patches', 'Spots', 'Tuxedo'];
export const HOODS = ['Strawberry', 'Peach', 'Watermelon', 'Lemon', 'Grape', 'Avocado', 'Bunny', 'Froggy', 'No hood'];
export const EYE_COLS = ['#2f6fe0', '#38a86a', '#e0a020', '#8a5a2e', '#8a5ae0', '#7b8c94'];
export const COLLAR_COLS = ['#e8343c', '#ff8fb8', '#ffb347', '#ffe066', '#7ed37f', '#5ac8e8', '#6f8ff0', '#b08cf0', '#ffffff', '#ff6f61', '#2fb3a6', '#5a4a6a'];
export const BLUSH_COLS = ['#ff9aae', '#ffb08a', '#ff7f9e', '#f4a6dc', '#ffc9c9', '#ffd59e'];
export const BEAN_COLS = ['#ff9db0', '#ffb7a0', '#ff7fa0', '#a7745a', '#3a3036', '#c7a6f0'];
export const TOP_COLS = COLLAR_COLS, SHIRTS = COLLAR_COLS, SKINS = FURS; // older code uses these names

// option lists for the character creator: [key, label, choices or colour list, 'swatch'|'chip']
export const OPTS = [
  ['sk', 'Fur colour', FURS, 'swatch'],
  ['hc', 'Fur pattern', PATTERNS, 'chip'],
  ['hs', 'Hood', HOODS, 'chip'],
  ['ey', 'Eyes', ['Sparkly', 'Happy', 'Extra big', 'Sleepy', 'Lashes'], 'chip'],
  ['ec', 'Eye colour', EYE_COLS, 'swatch'],
  ['no', 'Nose', ['Pink button', 'Heart', 'Tiny', 'Chocolate', 'Black'], 'chip'],
  ['mo', 'Mouth', ['Kitty :3', 'Smile', 'Big laugh', 'Blep', 'Surprised'], 'chip'],
  ['ea', 'Ears', ['Pointy', 'Round', 'Folded', 'Big', 'With a bow'], 'chip'],
  ['ts', 'Collar', ['Bell collar', 'Leaf collar', 'Bow tie', 'Scarf', 'Bandana', 'None'], 'chip'],
  ['tc', 'Collar colour', COLLAR_COLS, 'swatch'],
  ['bs', 'Tail', ['Long', 'Extra fluffy', 'Short bob'], 'chip'],
  ['bc', 'Blush', BLUSH_COLS, 'swatch'],
  ['fc', 'Paw beans', BEAN_COLS, 'swatch'],
];
const BASE_KEYS = ['sk', 'hs', 'hc', 'ey', 'ec', 'no', 'mo', 'ea', 'ts', 'tc', 'bs', 'bc', 'fc'];
// saved order: never change. Wonder Vault slots (0 = nothing, 1..10 = item) come after the basic options.
export const KEYS = [...BASE_KEYS, ...SLOT_KEYS];
const SIZE = Object.assign(Object.fromEntries(OPTS.map(o => [o[0], o[2].length])), WSIZES);
export const defaultLook = () => Object.assign({ sk: 0, hs: 0, hc: 0, ey: 0, ec: 0, no: 0, mo: 0, ea: 0, ts: 1, tc: 0, bs: 0, bc: 0, fc: 0 }, Object.fromEntries(SLOT_KEYS.map(k => [k, 0])));
// anything from storage or the network goes through here: unknown keys dropped, numbers clamped
export function cleanLook(v) {
  const l = defaultLook(); if (!v || typeof v !== 'object') return l;
  const arr = Array.isArray(v);
  KEYS.forEach((k, i) => { const n = Number(arr ? v[i] : v[k]); if (Number.isInteger(n) && n >= 0 && n < SIZE[k]) l[k] = n; });
  return l;
}
export const packLook = l => KEYS.map(k => l[k] | 0);
export function randomLook(r) {
  const l = {}; for (const k of BASE_KEYS) l[k] = Math.floor(r() * SIZE[k]);
  // townsfolk show off a Wonder Vault item or two
  for (const k of SLOT_KEYS) l[k] = 0; const nP = r() < .45 ? 1 + Math.floor(r() * 2) : 0; for (let i = 0; i < nP; i++) { const k = SLOT_KEYS[Math.floor(r() * SLOT_KEYS.length)]; const n = 1 + Math.floor(r() * WITEMS[k].length); l[k] = WITEMS[k][n - 1].gacha ? 1 + n % 23 : n; } // (gacha prizes are for players only)
  if (r() < .3) l.bag = ['#ff9db0', '#8fd3ff', '#ffe066', '#b08cf0'][Math.floor(r() * 4)];
  return l;
}

/* ---------- painted textures (cached: many kitties share them) ---------- */
const TEX = new Map();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function hex2(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
const mix = (h, k) => { const [r, g, b] = hex2(h); const f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(r)},${f(g)},${f(b)})`; };
function tex(key, paint) {
  let t = TEX.get(key); if (t) return t;
  const c = paint(); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.paint = paint; TEX.set(key, t); return t;
}
// Blender pictures (fine hair, iris) arrive after the first kitties are built: repaint those textures in place
let FUR_IMG = null, IRIS_IMG = null;
const repaint = pre => { for (const [k, t] of TEX) if (k.startsWith(pre) && t.userData.paint) { const c = t.userData.paint(); if (c !== t.image) { t.dispose(); t.image = c; } t.needsUpdate = true; } };
furDetail(img => { FUR_IMG = img; repaint('fur'); });
irisImage(img => { IRIS_IMG = img; repaint('iris'); });

/* ---------- the head shape sculpted in Blender (tools/blender/kitty.py) ---------- */
let HEAD_R = null;
function headRadii() {
  if (!HEAD_R) { const b = atob(HEAD.data), n = b.length / 2; HEAD_R = new Float32Array(n); for (let i = 0; i < n; i++) HEAD_R[i] = (b.charCodeAt(i * 2) | b.charCodeAt(i * 2 + 1) << 8) / 32768; }
  return HEAD_R;
}
function headGeo() {
  const g = new THREE.SphereGeometry(HEAD.r, HEAD.w, HEAD.h), p = g.attributes.position, r = headRadii();
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * r[i], p.getY(i) * r[i], p.getZ(i) * r[i]);
  g.computeVertexNormals();
  // the seam and the poles are split points: give each pair one shared normal so no line shows
  const nr = g.attributes.normal, W = HEAD.w, v = new THREE.Vector3(), u = new THREE.Vector3();
  for (let iy = 0; iy <= HEAD.h; iy++) { const a = iy * (W + 1), b = a + W; v.fromBufferAttribute(nr, a).add(u.fromBufferAttribute(nr, b)).normalize(); nr.setXYZ(a, v.x, v.y, v.z); nr.setXYZ(b, v.x, v.y, v.z); }
  for (const iy of [0, HEAD.h]) for (let ix = 0; ix <= W; ix++) nr.setXYZ(iy * (W + 1) + ix, 0, iy ? -1 : 1, 0);
  return g;
}
// how far the sculpted surface sits out from the plain sphere in a direction (head-group space, before the 1.12/.95 squash)
function headScale(x, y, z) {
  const r = headRadii(), W = HEAD.w, H = HEAD.h, l = Math.hypot(x, y, z) || 1;
  const th = Math.acos(Math.max(-1, Math.min(1, y / l))), phi = Math.atan2(z, -x);
  const u = ((phi / (2 * PI)) % 1 + 1) % 1 * W, v = th / PI * H, i0 = Math.min(W - 1, Math.floor(u)), j0 = Math.min(H - 1, Math.floor(v)), fu = u - i0, fv = v - j0;
  const at = (i, j) => r[j * (W + 1) + i];
  return (at(i0, j0) * (1 - fu) + at(i0 + 1, j0) * fu) * (1 - fv) + (at(i0, j0 + 1) * (1 - fu) + at(i0 + 1, j0 + 1) * fu) * fv;
}
// move a face feature out with the sculpted cheeks so nothing sinks into them
function onFace(o) { const p = o.position, f = headScale(p.x / 1.12, p.y / .95, p.z); p.multiplyScalar(f); }
let sd = 1; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
function fluff(g, w, h, base, n = 2600) { for (let i = 0; i < n; i++) { g.strokeStyle = mix(base, (rnd() - .5) * .16); g.lineWidth = 1; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 3, y + 2 + rnd() * 4); g.stroke(); } }
function blob(g, x, y, rx, ry, col, soft = .55) { const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry)); gr.addColorStop(0, col); gr.addColorStop(soft, col); gr.addColorStop(1, col.replace('rgb(', 'rgba(').replace(')', ',0)')); g.save(); g.translate(x, y); g.scale(rx / Math.max(rx, ry), ry / Math.max(rx, ry)); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, Math.max(rx, ry), 0, 7); g.fill(); g.restore(); }
// glossy eyes: deep at the top, glowing lighter at the bottom like a glass marble
function irisTex(col) {
  return tex('iris' + col, () => {
    if (!IRIS_IMG) { const [c, g] = canvas(8, 128), gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, mix(col, -.62)); gr.addColorStop(.38, mix(col, -.25)); gr.addColorStop(.62, col); gr.addColorStop(.86, mix(col, .45)); gr.addColorStop(1, mix(col, .2));
      g.fillStyle = gr; g.fillRect(0, 0, 8, 128); return c; }
    const S2 = 256, [c, g] = canvas(S2, S2);
    g.fillStyle = col; g.fillRect(0, 0, S2, S2);
    g.globalCompositeOperation = 'multiply'; g.drawImage(IRIS_IMG, 0, 0, S2, S2);
    g.globalCompositeOperation = 'color-dodge'; g.fillStyle = 'rgba(70,70,70,1)'; g.fillRect(0, 0, S2, S2); // back up to a rich, bright colour
    g.globalCompositeOperation = 'screen'; const lo = g.createLinearGradient(0, 0, 0, S2); lo.addColorStop(0, 'rgba(0,0,0,0)'); lo.addColorStop(.55, 'rgba(0,0,0,0)'); lo.addColorStop(1, mix(col, .35)); g.fillStyle = lo; g.fillRect(0, 0, S2, S2);
    g.globalCompositeOperation = 'source-over'; const hi = g.createLinearGradient(0, 0, 0, S2); hi.addColorStop(0, 'rgba(10,8,20,.42)'); hi.addColorStop(.4, 'rgba(10,8,20,0)'); g.fillStyle = hi; g.fillRect(0, 0, S2, S2);
    return c;
  });
}
// flat-on picture coordinates for a squashed sphere seen from the front (iris and cornea)
function frontUV(geo) { const p = geo.attributes.position, uv = geo.attributes.uv; geo.computeBoundingSphere(); const r = geo.boundingSphere.radius; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / r * .5 + .5, p.getY(i) / r * .5 + .5); return geo; }
// sphere UV: u=0.25 faces forward (+z), 0.75 backward; canvas top is the top of the head
function furTex(base, pat, part) {
  const NEW = !!CTX.newCat;
  return tex(`fur${base}${pat}${part}${NEW ? 'n' : ''}`, () => {
    sd = 7 + pat * 13 + (part === 'head' ? 1 : 2); const W = 512, H = 256, K2 = NEW && part === 'head' && CTX.q === 'high' ? 2 : 1, [c, g] = canvas(W * K2, H * K2); g.scale(K2, K2);
    const tux = pat === 5, fur = tux ? '#3e3640' : base, light = tux ? 'rgb(250,246,240)' : mix(base, .6), dark = mix(base, base === '#fbf6ee' || base === '#f6e3c4' ? -.18 : -.3);
    g.fillStyle = fur; g.fillRect(0, 0, W, H); fluff(g, W, H, fur); if (K2 > 1) { const k = sd; fluff(g, W, H, fur); sd = k; } // (the same patches and spots as before)
    const stroke = (x, y, len, ang, wid) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = dark; g.beginPath(); g.ellipse(0, 0, wid, len, 0, 0, 7); g.fill(); g.restore(); };
    if (pat === 3) for (let i = 0; i < 9; i++) blob(g, rnd() * W, H * (.15 + rnd() * .7), 30 + rnd() * 40, 24 + rnd() * 30, i % 2 ? 'rgb(240,150,70)' : 'rgb(80,64,70)', .8);
    if (pat === 4) for (let i = 0; i < 26; i++) { const x = rnd() * W; if (Math.abs(x - W * .25) < 50) continue; blob(g, x, H * (.2 + rnd() * .65), 7 + rnd() * 8, 6 + rnd() * 7, dark.replace('rgb', 'rgb'), .85); }
    if (part === 'head') {
      if (pat === 0 && NEW) { const F = W * .25, B = W * .75; band(g, F, H * .24, F, H * .44, 0, 4.6, dark); for (const s of [-1, 1]) { band(g, F + s * 9, H * .25, F + s * 21, H * .42, -s * 5, 4.4, dark); band(g, F + s * 24, H * .27, F + s * 40, H * .38, -s * 5, 3.4, dark); // the little M on the forehead
          band(g, F + s * 128, H * .47, F + s * 82, H * .53, s * 5, 4, dark); band(g, F + s * 128, H * .58, F + s * 78, H * .605, s * 4, 4, dark); // cheeks
          for (let i = 0; i < 3; i++) band(g, B + s * 10, H * (.26 + i * .13), B + s * (66 - i * 6), H * (.33 + i * .13), -s * 6, 5.4, dark); } band(g, B, H * .1, B, H * .7, 0, 5, dark); }
      else if (pat === 0) { for (const dx of [-16, 0, 16]) stroke(W * .25 + dx, H * .4, 15 - Math.abs(dx) * .3, dx * .01, 4.5); for (const s of [-1, 1]) for (const dy of [0, 12]) stroke(W * .25 + s * 104, H * .5 + dy, 12, PI / 2 + s * .15, 3.4); for (let i = 0; i < 7; i++) stroke(W * .75 + (i - 3) * 20, H * .4, 22, (i - 3) * .05, 5); }
      blob(g, W * .25, H * .63, 46, 26, light, .5); // soft muzzle
    } else {
      if (pat === 0 && NEW) { const B = W * .75; g.fillStyle = dark; band(g, B, H * .1, B, H * .92, 0, 6, dark); for (const s of [-1, 1]) for (let r = 0; r < 5; r++) band(g, B + s * 12, H * (.2 + r * .135), B + s * (118 - (r % 2) * 22 - r * 4), H * (.275 + r * .135), -s * 9, 7 - r * .4, dark); }
      else if (pat === 0) for (let r = 0; r < 5; r++) for (let x = 0; x < W; x += 30) { if (Math.abs(x - W * .25) < 70) continue; stroke(x + (r % 2) * 14, H * (.22 + r * .13), 7, PI / 2 + Math.sin(x) * .2, 4); }
      blob(g, W * .25, H * .55, 78, 70, light, .6); // belly
    }
    if (FUR_IMG) { g.globalCompositeOperation = 'soft-light'; { const D = 128 / K2; for (let y = 0; y < H; y += D) for (let x = 0; x < W; x += D) g.drawImage(FUR_IMG, x, y, D, D); } g.globalCompositeOperation = 'source-over'; }
    return c;
  });
}
// the redrawn tabby: rings along the tail
function tailTex(base) { return tex('fur-tail' + base, () => { const [c, g] = canvas(256, 16); g.fillStyle = base; g.fillRect(0, 0, 256, 16); fluff(g, 256, 16, base, 500); const dark = mix(base, base === '#fbf6ee' || base === '#f6e3c4' ? -.18 : -.3);
  for (let i = 0; i < 5; i++) { const x = 66 + i * 40, gr = g.createLinearGradient(x, 0, x + 22, 0); gr.addColorStop(0, dark.replace('rgb', 'rgba').replace(')', ',0)')); gr.addColorStop(.25, dark); gr.addColorStop(.75, dark); gr.addColorStop(1, dark.replace('rgb', 'rgba').replace(')', ',0)')); g.fillStyle = gr; g.fillRect(x, 0, 22, 16); } return c; }); }
// a tabby stripe: thick in the middle, thin at both ends, bending a little
function band(g, x0, y0, x1, y1, bend, wid, col) { const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1, mx = (x0 + x1) / 2 + nx / l * bend, my = (y0 + y1) / 2 + ny / l * bend; g.fillStyle = col; g.beginPath(); for (const s of [1, -1]) for (let i = 0; i <= 14; i++) { const t = s > 0 ? i / 14 : 1 - i / 14, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, w = wid * Math.pow(Math.sin(Math.PI * Math.min(1, t * .9 + .1)), .75) * s; g.lineTo(a * x0 + b * mx + c * x1 + nx / l * w, a * y0 + b * my + c * y1 + ny / l * w); } g.fill(); }
const CORNEA = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .06, roughness: .02, metalness: 0, envMapIntensity: 2.2, depthWrite: false });
const HOOD_COL = ['#ef3b4a', '#ffb08f', '#59b85c', '#ffe25a', '#9a6ad6', '#79b04c', '#fffaf5', '#86d46d', null];
function hoodTex(kind) {
  return tex('hood' + kind, () => {
    sd = 31 + kind; const W = 512, H = 256, [c, g] = canvas(W, H), base = HOOD_COL[kind];
    g.fillStyle = base; g.fillRect(0, 0, W, H); fluff(g, W, H, base, 3000);
    if (kind === 0) for (let r = 1; r < 9; r++) { const y = r * H / 9 + 6, n = Math.round(4 + 20 * Math.sin(y / H * PI * .6)); for (let i = 0; i < n; i++) { const x = (i + (r % 2) * .5) * W / n; g.fillStyle = '#ffd86b'; g.beginPath(); g.ellipse(x, y, 5, 8, 0, 0, 7); g.fill(); g.fillStyle = '#fff3b8'; g.beginPath(); g.ellipse(x - 1.5, y - 2.5, 1.8, 3, 0, 0, 7); g.fill(); } }
    if (kind === 1) { for (const x of [W * .25, W * .75]) blob(g, x, H * .5, 70, 140, 'rgb(255,140,140)', .2); g.strokeStyle = 'rgba(200,90,80,.45)'; g.lineWidth = 5; for (const x of [W * .25, W * .75]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }
    if (kind === 2) { g.fillStyle = '#2e8a40'; for (let i = 0; i < 10; i++) { const x0 = i * W / 10; g.beginPath(); g.moveTo(x0, 0); for (let y = 0; y <= H; y += 8) g.lineTo(x0 + Math.sin(y * .09 + i) * 7 - 9, y); for (let y = H; y >= 0; y -= 8) g.lineTo(x0 + Math.sin(y * .09 + i) * 7 + 9, y); g.fill(); } }
    if (kind === 3) for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(rnd() * W, rnd() * H, 1.5 + rnd() * 2, 0, 7); g.fill(); }
    if (kind === 4) for (let y = 14; y < H; y += 26) for (let x = (y / 26 % 2) * 16; x < W; x += 32) { const gr = g.createRadialGradient(x - 4, y - 5, 2, x, y, 15); gr.addColorStop(0, '#c9a6f7'); gr.addColorStop(1, '#7a4cbc'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); }
    if (kind === 5) for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(70,110,40,.5)'; g.beginPath(); g.arc(rnd() * W, rnd() * H, 2 + rnd() * 3, 0, 7); g.fill(); }
    if (kind === 7) for (let i = 0; i < 16; i++) blob(g, rnd() * W, H * (.2 + rnd() * .7), 10 + rnd() * 9, 9 + rnd() * 8, 'rgb(95,175,80)', .8);
    return c;
  });
}

// soft felt look: a plush sheen on good quality, plain matte otherwise
function bandanaTex(col) {
  return tex('bandana' + col, () => {
    const W = 256, H = 160, [c, g] = canvas(W, H); const tri = () => { g.beginPath(); g.moveTo(4, 6); g.lineTo(W - 4, 6); g.quadraticCurveTo(W * .62, H * .55, W / 2 + 6, H - 8); g.quadraticCurveTo(W / 2, H, W / 2 - 6, H - 8); g.quadraticCurveTo(W * .38, H * .55, 4, 6); g.closePath(); };
    g.fillStyle = col; tri(); g.fill(); g.save(); tri(); g.clip();
    g.fillStyle = 'rgba(255,255,255,.85)'; for (let y = 12; y < H; y += 22) for (let x = (y / 22 % 2) * 13 + 6; x < W; x += 26) { g.beginPath(); g.arc(x, y, 4.2, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, W, 14);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.setLineDash([7, 6]); g.beginPath(); g.moveTo(16, 18); g.quadraticCurveTo(W * .4, H * .55, W / 2, H - 20); g.quadraticCurveTo(W * .6, H * .55, W - 16, 18); g.stroke(); g.restore();
    return c;
  });
}
function plush(col, map) {
  const o = { color: map ? '#ffffff' : col, map: map || null, roughness: .92, metalness: 0 };
  if (CTX.q === 'high') return new THREE.MeshPhysicalMaterial(Object.assign(o, { sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color('#ffffff').lerp(new THREE.Color(col || '#fff'), .4) }));
  return new THREE.MeshStandardMaterial(o);
}

export function makeAvatar(look = {}, opt = {}) {
  const L = Object.assign(cleanLook(look), { bag: look.bag });
  const HS = L.pc ? 8 : L.hs, TS = L.pn ? 5 : L.ts; // a Wonder Vault cap replaces the hood, a necklace the collar
  const g = new THREE.Group();
  // fast graphics: only kitties that ask for it (yours, friends', previews) get a lighter coat
  const shells = CTX.q === 'high' ? opt.shells : opt.lowShells;
  const fur = FURS[L.sk], pat = L.hc, tux = pat === 5, furC = tux ? '#3e3640' : fur;
  const headM = plush(furC, furTex(fur, pat, 'head')), bodyM = plush(furC, furTex(fur, pat, 'body'));
  const pawC = pat === 2 || tux ? '#fbf7f2' : mix(fur, .25), pawM = plush(pawC.startsWith('#') ? pawC : '#fbf7f2'); if (!pawC.startsWith('#')) pawM.color.set(pawC);
  let ringM = null; const plainFur = plush(furC), dark = M('#2a2230', { roughness: .35 }), white = M('#ffffff', { roughness: .2 }), bean = M(BEAN_COLS[L.fc], { roughness: .6 }), pink = M('#ff8fa6', { roughness: .5 });
  const add = (geo, mat, x, y, z, p = g, shadow = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; p.add(m); return m; };
  const S = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);

  // round body with a cream belly (painted into the texture), stubby legs
  const body = add(S(.42, 28, 20), bodyM, 0, .62, 0, g, true); body.scale.set(1, 1.02, .92); body.rotation.y = 0;
  const NEW = !!CTX.newCat, step = NEW && !L.ps; // the redrawn cat (Blender: tools/blender/vehicles.py)
  const leg = x => { const p = new THREE.Group(); p.position.set(x, .27, .02); g.add(p); if (step) { add(vehPart('catfoot', 'body'), pawM, 0, 0, 0, p, true); add(vehPart('catfoot', 'bean'), bean, 0, 0, 0, p); return p; } add(new THREE.CapsuleGeometry(.12, .07, 6, 12), pawM, 0, -.13, .02, p, true); return p; };
  const legL = leg(-.17), legR = leg(.17);
  // little arms held up in front, toe beans facing out
  const arm = s => {
    const p = new THREE.Group(); p.position.set(s * .27, .84, .2); p.rotation.set(-1.05, 0, s * .18); g.add(p);
    if (NEW) { add(vehPart('cathand', 'body'), pawM, 0, 0, 0, p, true); const b = add(vehPart('cathand', 'bean'), bean, 0, 0, 0, p); b.userData.pads = true; return p; }
    add(new THREE.CapsuleGeometry(.095, .12, 6, 12), pawM, 0, -.12, 0, p, true);
    const bg = new THREE.Group(); bg.position.set(0, -.18, 0); bg.rotation.x = 1.05; p.add(bg); // toe beans face forward
    add(S(.036, 12, 8), bean, 0, -.012, .09, bg).scale.set(1.25, 1, .4);
    for (const [bx, by] of [[-.042, .036], [0, .05], [.042, .036]]) add(S(.016, 10, 6), bean, bx, by, .084, bg).scale.set(1, 1, .45);
    return p;
  };
  const armL = arm(-1), armR = arm(1);
  // tail
  const tail = new THREE.Group(); tail.position.set(0, .42, -.33); g.add(tail);
  if (L.bs === 2) { const pom = add(S(.12, 16, 12), plainFur, 0, .03, -.06, tail); pom.scale.set(1, .9, .8); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; add(S(.06, 10, 8), plainFur, Math.cos(a) * .07, .03 + Math.sin(a) * .07, -.1, tail); } }
  else {
    const fluffy = L.bs === 1, curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, .05, -.16), new THREE.Vector3(.03, .22, -.27), new THREE.Vector3(.07, .44, -.25), new THREE.Vector3(.13, .58, -.14)]);
    const tipM = pat === 0 ? plush(mix(fur, -.25).replace(/rgb\((\d+),(\d+),(\d+)\)/, (m, r, g2, b) => '#' + [r, g2, b].map(v => (+v).toString(16).padStart(2, '0')).join(''))) : plainFur;
    // one smooth tube whose thickness follows a profile along its length
    const seg = 40, rad = 16, geo = new THREE.TubeGeometry(curve, seg, 1, rad, false), pos = geo.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    const prof = t => fluffy ? .045 + .105 * Math.pow(Math.sin(PI * (t * .82 + .06)), .7) : .052 * (1 - t * .4);
    for (let i = 0; i <= seg; i++) { const t = i / seg; curve.getPointAt(t, c); for (let k = 0; k <= rad; k++) { const idx = i * (rad + 1) + k; v.fromBufferAttribute(pos, idx).sub(c); const a = k / rad * PI * 2, tuft = fluffy ? 1 + .09 * Math.sin(a * 6 + t * 26) : 1; v.multiplyScalar(prof(t) * tuft); v.add(c); pos.setXYZ(idx, v.x, v.y, v.z); } }
    geo.computeVertexNormals(); if (CTX.newCat && pat === 0) ringM = plush('#ffffff', tailTex(fur)); add(geo, ringM || plainFur, 0, 0, 0, tail, true);
    const end = curve.getPointAt(1), r1 = prof(1); const cap = add(S(r1, 16, 12), tipM, end.x, end.y, end.z, tail); if (fluffy) cap.scale.set(1.05, 1.15, 1.05);
    add(S(prof(0), 12, 8), plainFur, 0, 0, 0, tail);
  }

  // head
  const head = new THREE.Group(); head.position.set(0, 1.3, .02); g.add(head);
  const skull = add(headGeo(), headM, 0, 0, 0, head, true); skull.scale.set(1.12, .95, 1);

  // eyes: big glossy eyes with sparkles
  const eyeM = M('#ffffff', { map: irisTex(EYE_COLS[L.ec]), roughness: .08, emissive: EYE_COLS[L.ec], emissiveIntensity: .1 }), eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .162, -.02, .345); e.rotation.y = s * .38; head.add(e); if (L.ey === 2) e.scale.setScalar(1.2); e.userData.sy = e.scale.y; eyes.push(e);
    if (L.ey === 1) { add(new THREE.TorusGeometry(.06, .016, 8, 18, PI), dark, 0, -.015, .02, e); continue; }
    const o = add(S(.112, 22, 16), dark, 0, 0, 0, e); o.scale.set(.84, 1, .42);
    const ir = add(frontUV(S(.094, 22, 16)), eyeM, 0, -.01, .012, e); ir.scale.set(.82, .95, .42);
    const up = CTX.newCat ? .011 : 0, pu = add(S(.05, 16, 10), dark, 0, -.008, .022 + up * 1.15, e); pu.scale.set(.85, 1, .42);
    add(S(up ? .034 : .032, 12, 8), white, .026, .038, .036 + up, e).scale.set(1, 1.1, .5);
    add(S(up ? .0165 : .014, 8, 6), white, -.026, -.045, .036 + up, e).scale.set(1, 1, .5);
    if (L.ey === 3) { const lid = add(new THREE.SphereGeometry(.116, 18, 10, 0, PI * 2, 0, PI / 2), plainFur, 0, -.005, .006, e); lid.scale.set(.86, .95, .5); lid.rotation.x = .35; }
    if (L.ey === 4) for (const k of [0, 1, 2]) { const l = add(new THREE.BoxGeometry(.012, .05, .01), dark, s * (.055 + k * .012), .06 - k * .022, .03, e); l.rotation.z = -s * (.6 + k * .35); }
  }
  if (NEW) { // soft whisker pads and three whiskers on each side
    const padM = plush(tux ? '#faf6f0' : '#ffffff'); if (!tux) padM.color.set(mix(fur, .62)); const wh = [], lite = fur === '#fbf6ee' || fur === '#f6e3c4' || fur === '#b9bcc6';
    for (const s of [-1, 1]) { add(S(.058, 16, 12), padM, s * .042, -.158, .335, head).scale.set(1.08, .8, .6);
      for (const [dy, l, up] of [[.012, .25, .055], [-.008, .27, .0], [-.028, .24, -.05]]) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(s * .075, -.152 + dy, .37), new THREE.Vector3(s * (.075 + l * .55), -.145 + dy + up * .75, .385), new THREE.Vector3(s * (.075 + l), -.16 + dy + up, .29)), t = new THREE.TubeGeometry(c, 8, .0052, 5, false), p = t.attributes.position, v = new THREE.Vector3(); for (let i = 0; i <= 8; i++) { c.getPoint(i / 8, v); for (let k = 0; k <= 5; k++) { const q = i * 6 + k, f = 1 - i / 8 * .85; p.setXYZ(q, v.x + (p.getX(q) - v.x) * f, v.y + (p.getY(q) - v.y) * f, v.z + (p.getZ(q) - v.z) * f); } } wh.push(t); } }
    const w = add(mergeGeometries(wh, false), M(lite ? '#8d7f86' : '#fffaf4', { roughness: .5, emissive: lite ? '#000000' : '#ffffff', emissiveIntensity: .25 }), 0, 0, 0, head); w.userData.whisk = true; wh.forEach(t => t.dispose());
  }
  // blush
  const blushM = new THREE.MeshBasicMaterial({ color: BLUSH_COLS[L.bc], transparent: true, opacity: .6, depthWrite: false });
  for (const s of [-1, 1]) { const b = add(S(.07, 14, 8), blushM, s * .262, -.11, .3, head); b.scale.set(1.25, .7, .22); b.rotation.y = s * .62; }
  // nose
  const noseC = ['#ff8fa6', '#ff7fa0', '#ff9db0', '#8a5a40', '#2a2230'][L.no], noseM = M(noseC, { roughness: .35 });
  if (L.no === 1) { for (const s of [-1, 1]) add(S(.019, 10, 8), noseM, s * .016, -.105, .382, head).scale.set(1, 1, .6); const c = add(new THREE.ConeGeometry(.031, .04, 12), noseM, 0, -.128, .379, head); c.rotation.z = PI; c.scale.z = .6; }
  else { const n = add(S(L.no === 2 ? .02 : .03, 12, 8), noseM, 0, -.115, .383, head); n.scale.set(1.3, .78, .6); }
  // mouth
  const mouthM = M('#5a3a3a', { roughness: .5 }), my = -.165, mz = .358;
  const w = () => { for (const s of [-1, 1]) { const a = add(new THREE.TorusGeometry(.026, .0065, 6, 14, PI), mouthM, s * .026, my, mz, head); a.rotation.set(-.35, 0, PI); } };
  if (L.mo === 0) w();
  else if (L.mo === 1) { const a = add(new THREE.TorusGeometry(.05, .0065, 6, 18, PI), mouthM, 0, my + .02, mz - .004, head); a.rotation.set(-.35, 0, PI); }
  else if (L.mo === 2) { const m = add(S(.05, 16, 10, 0), dark, 0, my - .005, mz - .01, head); m.scale.set(1.05, .75, .35); add(S(.026, 12, 8), pink, 0, my - .022, mz + .004, head).scale.set(1.1, .6, .5); }
  else if (L.mo === 3) { w(); const t = add(S(.022, 14, 10), pink, 0, my - .024, mz - .006, head); t.scale.set(1.15, 1.15, .5); const cr = add(new THREE.BoxGeometry(.0035, .018, .004), M('#e0607e', { roughness: .5 }), 0, my - .026, mz + .005, head); cr.rotation.x = -.35; }
  else { const o = add(new THREE.TorusGeometry(.022, .008, 8, 16), mouthM, 0, my - .01, mz, head); o.rotation.x = -.35; }

  // a clear glossy cornea over each eye: catches the sky like a real eye
  for (const e of eyes) if (L.ey !== 1) { const cn = add(S(.104, 22, 14), CORNEA, 0, -.006, .02, e); cn.scale.set(.86, .98, .46); cn.renderOrder = 2; }
  for (const o of head.children) if (o !== skull && !o.userData.whisk) onFace(o); // sit eyes, nose, mouth and blush on the Blender-sculpted face
  // ears (hidden under the bunny and froggy hoods)
  const earsOn = HS !== 6 && HS !== 7, earGs = [], earM = NEW ? plush(furC) : plainFur, earIn = M('#ffb0c2', { roughness: .8 }); earM.side = earIn.side = NEW ? THREE.DoubleSide : THREE.FrontSide;
  if (earsOn) for (const s of [-1, 1]) {
    const hooded = HS < 8, e = new THREE.Group(); earGs.push({ g: e, s }); e.position.set(s * (hooded ? .29 : .25), hooded ? .37 : .25, hooded ? -.04 : -.02); e.rotation.set(L.ea === 2 ? .7 : 0, 0, -s * (hooded ? .42 : .48)); head.add(e); const big = (L.ea === 3 ? 1.35 : 1.12) * (hooded ? 1 : .95);
    if (NEW) { const n = L.ea === 1 ? 'catearR' : L.ea === 2 ? 'catearF' : 'catear', k = (L.ea === 3 ? 1.3 : 1.06) * (hooded ? .98 : 1); if (L.ea === 2) e.rotation.x = 0; const q = new THREE.Group(); q.scale.setScalar(k); q.position.y = -.012; q.rotation.y = s * .3; e.add(q);
      add(vehPart(n, 'bodyW'), earM, 0, 0, 0, q, true); add(vehPart(n, 'inW'), earIn, 0, 0, 0, q); }
    else if (L.ea === 1) { const r = add(S(.11, 14, 10), plainFur, 0, .06, 0, e, true); r.scale.set(1, .95, .55); add(S(.07, 12, 8), pink, 0, .05, .04, e).scale.set(1, .9, .4); }
    else { const c = add(new THREE.ConeGeometry(.12 * big, .22 * big, 4), plainFur, 0, .1 * big, 0, e, true); c.rotation.y = PI / 4; c.scale.z = .55; const i = add(new THREE.ConeGeometry(.075 * big, .15 * big, 4), pink, 0, .085 * big, .03, e); i.rotation.y = PI / 4; i.scale.z = .35; }
    if (L.ea === 4 && s === 1) { const bowM = M(COLLAR_COLS[L.tc], { roughness: .6 }); if (NEW) { const bw = new THREE.Group(); bw.position.set(-.012, hooded ? .125 : .092, hooded ? .15 : .085); bw.rotation.set(-.12, .1, .3); bw.scale.setScalar(1.25); e.add(bw); for (const k of [-1, 1]) { const b = add(S(.045, 14, 10), bowM, k * .048, 0, 0, bw, true); b.scale.set(1.05, .85, .5); b.rotation.z = k * .22; } add(S(.024, 12, 8), bowM, 0, 0, .012, bw); }
      else { for (const k of [-1, 1]) { const b = add(new THREE.ConeGeometry(.05, .09, 8), bowM, k * .045, .04, .05, e); b.rotation.z = k * PI / 2; } add(S(.022, 8, 6), bowM, 0, .04, .05, e); } }
  }

  // hood: a felt cap that frames the face, tilted back like a real hood
  if (HS < 8) {
    const hd = new THREE.Group(); hd.position.set(0, .04, -.02); hd.rotation.x = -.55; head.add(hd);
    const hm = plush(HOOD_COL[L.hs], hoodTex(L.hs)); hm.side = THREE.DoubleSide;
    const cap = add(new THREE.SphereGeometry(.5, 36, 20, 0, PI * 2, 0, PI * .6), hm, 0, 0, 0, hd, true); cap.scale.set(1.06, 1, 1.02);
    const rimR = .5 * Math.sin(PI * .6), rimY = .5 * Math.cos(PI * .6);
    const rim = add(new THREE.TorusGeometry(rimR, .045, 10, 40), plush(HOOD_COL[L.hs], hoodTex(L.hs)), 0, rimY, 0, hd); rim.rotation.x = PI / 2; rim.scale.set(1.06, 1.02, 1);
    const leafM = plush('#7cc24f'), stemM = M('#6a8a3a', { roughness: .8 });
    const leaves = (n, len, tilt) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2; const l = new THREE.Group(); l.position.set(0, .485, 0); l.rotation.set(0, a, 0); hd.add(l); const m = add(S(.1, 12, 8), leafM, 0, 0, len * .5, l); m.scale.set(.55, .16, len / .2); m.rotation.x = tilt; } };
    if (L.hs === 0) { leaves(5, .26, .28); add(new THREE.CylinderGeometry(.02, .028, .1, 8), stemM, 0, .55, 0, hd); }
    else if (L.hs === 1) { leaves(2, .3, -.1); add(new THREE.CylinderGeometry(.02, .02, .07, 8), stemM, 0, .52, 0, hd); }
    else if (L.hs === 2) { const c = add(new THREE.TorusGeometry(.04, .012, 6, 12, PI * 1.5), stemM, 0, .53, 0, hd); c.rotation.y = PI / 2; }
    else if (L.hs === 3) { add(S(.05, 10, 8), plush(HOOD_COL[3]), 0, .5, .03, hd).scale.set(1, 1.3, 1); leaves(1, .22, -.2); }
    else if (L.hs === 4) { add(new THREE.CylinderGeometry(.018, .018, .12, 8), stemM, 0, .54, 0, hd); leaves(1, .3, -.15); }
    else if (L.hs === 5) { add(S(.075, 12, 10), M('#8a5a30', { roughness: .7 }), 0, .5, 0, hd); }
    else if (L.hs === 6) for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .16, .44, .05); e.rotation.set(-.15, 0, -s * .22); hd.add(e); add(new THREE.CapsuleGeometry(.075, .32, 6, 12), hm, 0, .22, 0, e, true).scale.z = .5; add(new THREE.CapsuleGeometry(.04, .26, 6, 10), pink, 0, .22, .03, e).scale.z = .35; }
    else if (L.hs === 7) for (const s of [-1, 1]) { const e = add(S(.11, 16, 12), hm, s * .2, .4, .22, hd, true); add(S(.07, 14, 10), white, s * .2, .42, .31, hd); add(S(.035, 10, 8), dark, s * .2, .42, .37, hd); }
  }

  // collar
  const cc = COLLAR_COLS[L.tc], cm = plush(cc), gold = M('#f6c84e', { metalness: .45, roughness: .3, emissive: '#7a5a10', emissiveIntensity: .35 });
  const bell = () => { add(S(.055, 14, 10), gold, 0, .935, .37); add(new THREE.BoxGeometry(.06, .008, .01), M('#6a4a10'), 0, .925, .425); };
  if (TS === 0 || TS === 1) {
    const band = add(new THREE.TorusGeometry(.33, .045, 10, 32), TS === 1 ? plush(cc) : cm, 0, 1.0, .02); band.rotation.x = PI / 2; band.scale.set(1, .95, 1);
    if (TS === 1) { const leafM = plush('#8cc95a'); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; const l = add(S(.11, 12, 8), leafM, Math.sin(a) * .36, .985, Math.cos(a) * .34 + .02); l.rotation.set(0, a, 0); l.scale.set(.62, .14, 1); l.rotateX(.35); } }
    bell();
  } else if (TS === 2) { for (const k of [-1, 1]) { const b = add(new THREE.ConeGeometry(.07, .12, 10), cm, k * .065, .96, .39); b.rotation.z = k * PI / 2; } add(S(.03, 10, 8), cm, 0, .96, .4); }
  else if (TS === 3) { const sc = add(new THREE.TorusGeometry(.32, .07, 10, 28), cm, 0, 1.0, .02); sc.rotation.x = PI / 2; const t = add(new THREE.BoxGeometry(.12, .3, .05), cm, .14, .82, .38 + (shells || CTX.q === 'high' && CTX.fur !== false ? .1 : 0)); t.rotation.z = .2; t.rotation.x = shells || CTX.q === 'high' && CTX.fur !== false ? -.18 : 0; }
  else if (TS === 4) {
    const bm = new THREE.MeshStandardMaterial({ map: bandanaTex(COLLAR_COLS[L.tc]), transparent: true, alphaTest: .5, side: THREE.DoubleSide, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const cloth = add(new THREE.SphereGeometry(.438, 28, 16, PI / 2 - .95, 1.9, .42, 1.05), bm, 0, .62, 0, g, true); cloth.scale.set(1, 1.02, .93);
    const band = add(new THREE.TorusGeometry(.31, .035, 8, 32), cm, 0, 1.0, .0); band.rotation.x = PI / 2 + .12;
    for (const k of [-1, 1]) { const e = add(S(.055, 10, 8), cm, k * .05, .98, -.3); e.scale.set(1.3, .7, .6); e.rotation.z = k * .5; }
    add(S(.035, 10, 8), cm, 0, .98, -.32);
  }
  // Wonder Vault items
  const wearUps = dress({ head, body: g, legs: [legL, legR], ears: earGs, add }, L);
  if (L.bag) { const bg = add(new THREE.CapsuleGeometry(.16, .12, 6, 12), M(L.bag, { roughness: .8 }), 0, .7, -.42); bg.scale.z = .6; }

  // fluffy fur on good quality: kept flat under clothes, hats and glasses so nothing pokes through
  if (CTX.fur !== false && (CTX.q === 'high' || shells)) {
    const isFur = m => m && (m === headM || m === bodyM || m === pawM || m === plainFur || m === earM || m === ringM), parts = [], cov = [], C = .43;
    for (const o of g.children) {
      if (!o.isMesh || isFur(o.material) || !o.geometry) continue;
      const gp = o.geometry.parameters || {};
      if (o.geometry.type === 'SphereGeometry' && gp.radius >= C && Math.abs(o.position.y - .62) < .02) cov.push([gp.thetaStart, gp.thetaStart + gp.thetaLength]);
      else if (o.geometry.type === 'LatheGeometry') { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, th = y => Math.acos(Math.max(-1, Math.min(1, (y + o.position.y - .62) / C))); cov.push([th(b.max.y), th(b.min.y)]); }
    }
    cov.push([-.5, .82]); // the neck sits under the head and collar: no fur poking through them
    parts.push({ mesh: body, len: .1, cov, order: -4 });
    if (HS >= 8) parts.push({ mesh: skull, len: .07, face: true, fine: NEW, order: -2, soft: L.pc ? .72 : 1, cov: [L.pc ? [-.5, 1.1] : null, L.pe ? [1.4, 1.76] : null] });
    for (const a of [armL, armR]) a.traverse(o => { if (o.isMesh && o.material === pawM) parts.push({ mesh: o, len: .045, order: -3 }); else if (o.isMesh && o.material === bean) { if (o.userData.pads) o.position.set(0, -.034 * Math.sin(1.05), .034 * Math.cos(1.05)); else o.position.z += .034; } });
    for (const l of [legL, legR]) if (l.children.length === (step ? 2 : 1)) l.traverse(o => { if (o.isMesh && o.material === pawM) parts.push({ mesh: o, len: .055, order: -4 }); });
    tail.traverse(o => { if (o.isMesh && isFur(o.material) || (o.isMesh && o.parent === tail && o.material && o.material.sheen)) parts.push({ mesh: o, len: .085, order: -4 }); });
    for (const e of earGs) e.g.traverse(o => { if (o.isMesh && isFur(o.material)) parts.push({ mesh: o, len: .022, order: -1 }); });
    furify(parts, shells);
  }

  // a pink tongue for grooming and yawning, hidden most of the time
  const tongue = add(S(.032, 12, 8), pink, 0, -.192, .366, head); tongue.scale.set(1.1, .8, .6); tongue.visible = false;
  // far away the fur and the tiny bits (toe beans, eye sparkles, mouth...) can't be seen: skip drawing them (lod)
  const lodFur = [], lodTiny = [];
  g.traverse(o => { if (!o.isMesh || o === tongue) return; if (o.userData.fur) { lodFur.push(o); return; }
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const sc = o.scale; if (o.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z) < .045) lodTiny.push(o); });
  // everything sits in a rig so idle poses can lean, sit and spin without touching the avatar's world transform
  const rig = new THREE.Group(); while (g.children.length) rig.add(g.children[0]); g.add(rig);
  const DUR = { lick: 3.4, scratch: 2.6, stretch: 2.8, sit: 5, wash: 3.2, chase: 2.4, tilt: 2.6, bat: 2.4 }, ACTS = Object.keys(DUR);
  const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const av = {
    lod(d) { const f = d < 16, k = d < 26; if (f !== av._lf) { av._lf = f; for (const o of lodFur) o.visible = f; } if (k !== av._lk) { av._lk = k; for (const o of lodTiny) o.visible = k; } },
    // simple version for a crowd: the parts of each limb joined into one piece, no fur and no tiny bits
    plain: false, hasPlain: false,
    simple(on, near) {
      if (on !== av.plain) {
        av.plain = on; if (!on && !av.hasPlain) return;
        if (on && !av.hasPlain) { av.lod(5); av.hasPlain = true; av._pl = joinParts(g, [head, armL, armR, legL, legR, tail, body, rig], new Set([...lodFur, tongue]), new Set(lodTiny)); }
        if (on) av.lod(99); for (const o of av._pl.low) o.visible = on; for (const o of av._pl.src) o.visible = !on; av._pf = null;
      }
      if (av.hasPlain && av._pf !== (on && near)) { av._pf = on && near; for (const o of av._pl.fine) o.visible = av._pf; }
    },
    g, rig, eyes, head, armL, armR, legL, legR, fx: fxOf(L), phase: Math.random() * 6, idle: { still: 0, next: 1.5 + Math.random() * 3, act: null, u: 0, last: '' },
    anim(speed, dt, busy) {
      av.phase += dt * (4 + speed * 2) * (speed > .05 ? 1 : 0); const t = performance.now() / 1000; av.speed = speed;
      for (const f of wearUps) f(CTX.pose ?? t); // (pose: shop pictures are all taken at the same moment of the show)
      const k = Math.min(1, speed / 3), s = Math.sin(av.phase) * .65 * k;
      legL.rotation.set(s, 0, 0); legR.rotation.set(-s, 0, 0); armL.rotation.set(-1.05 - s * .5, 0, -.18); armR.rotation.set(-1.05 + s * .5, 0, .18);
      const hop = Math.abs(Math.cos(av.phase)) * .06 * k; body.position.y = .62 + hop; head.position.y = 1.3 + hop * 1.2;
      head.rotation.set(0, 0, Math.sin(t * 1.3 + av.phase) * .05); tail.rotation.set(0, Math.sin(t * 1.7) * .2, Math.sin(t * 3) * .25);
      body.scale.y = 1.02 + Math.sin(t * 2.2) * .012 * (1 - k); // breathing
      rig.rotation.set(0, 0, 0); rig.position.set(0, 0, 0); tongue.visible = false; for (const e of eyes) e.scale.y = e.userData.sy;
      // sitting on a bench: feet out in front, swinging, paws in the lap, looking around
      // (blends in and out over a moment so sitting down and getting up look smooth)
      av.seatK = (av.seatK || 0) + ((av.seated ? 1 : 0) - (av.seatK || 0)) * Math.min(1, dt * 6);
      const sk = sm(av.seatK);
      if (sk > .002) {
        const L2 = (a, b) => a + (b - a) * sk, gnd = av.ground, sw = gnd ? Math.sin(t * 1.1) * .04 : Math.sin(t * 2.2) * .14;
        rig.position.y = L2(0, gnd ? -.12 : -.1); rig.rotation.x = L2(0, gnd ? -.16 : -.08);
        legL.rotation.x = L2(legL.rotation.x, -1.45 + sw); legR.rotation.x = L2(legR.rotation.x, -1.45 - sw);
        if (gnd) { legL.rotation.z = L2(0, .12); legR.rotation.z = L2(0, -.12); armL.rotation.x = L2(armL.rotation.x, .35); armR.rotation.x = L2(armR.rotation.x, .35); armL.rotation.z = L2(-.18, -.45); armR.rotation.z = L2(.18, .45); }
        else { armL.rotation.x = L2(armL.rotation.x, -.55); armR.rotation.x = L2(armR.rotation.x, -.55); }
        head.rotation.y = Math.sin(t * .45) * .4 * sk;
        tail.rotation.y = L2(tail.rotation.y, 1.78 + Math.sin(t * 1.7) * .08); tail.rotation.z = L2(tail.rotation.z, Math.sin(t * 2.2) * .07); // the tail curls round to the side, not through the backrest
        // lying on a sun bed: leaning far back, legs out, paws on the tummy, now and then a little nap in the sun
        av.lieK = (av.lieK || 0) + ((av.lie && av.seated ? 1 : 0) - (av.lieK || 0)) * Math.min(1, dt * 5); const lk = sm(av.lieK) * sk;
        if (lk > .002) { const Q = (a, b) => a + (b - a) * lk, br = Math.sin(t * 1.5) * .012, nap = sm((Math.sin(t * .33 + 1) + .35) * 2.2) * lk;
          rig.rotation.x = Q(rig.rotation.x, -.85); rig.position.y = Q(rig.position.y, .05 + br); rig.position.z = .45 * lk; legL.rotation.x = Q(legL.rotation.x, -.78 + sw * .8); legR.rotation.x = Q(legR.rotation.x, -.78 - sw * .8);
          armL.rotation.set(Q(armL.rotation.x, -.95), 0, Q(armL.rotation.z, .3)); armR.rotation.set(Q(armR.rotation.x, -.95), 0, Q(armR.rotation.z, -.3)); head.rotation.set(.3 * lk, head.rotation.y * (1 - nap * .8), head.rotation.z + Math.sin(t * .6) * .06 * nap); if (!CTX.photo) for (const e of eyes) e.scale.y = e.userData.sy * (1 - .92 * nap); } else rig.position.z = 0;
        if (av.seated) { av.idle.still = 0; av.idle.act = null; return; }
      }
      // idle: stand still for a moment and the kitty starts doing cat things
      const I = av.idle;
      if (speed > .05 || busy) { I.still = 0; I.act = null; return; }
      I.still += dt;
      if (!I.act && I.still > I.next) { let a; do a = ACTS[Math.floor(Math.random() * ACTS.length)]; while (a === I.last); I.act = I.last = a; I.u = 0; }
      if (!I.act) return;
      I.u += dt; const D = DUR[I.act], u = I.u;
      if (u >= D) { I.act = null; I.still = 0; I.next = 2.5 + Math.random() * 5; return; }
      const w = sm(Math.min(u / .45, (D - u) / .45)), shut = c => { for (const e of eyes) e.scale.y = e.userData.sy * (1 - c * w); };
      switch (I.act) {
        case 'lick': // raise a paw to the mouth and lick it
          armR.rotation.x = -1.05 - (1.35 + Math.sin(u * 14) * .12) * w; armR.rotation.z = .18 - .75 * w;
          head.rotation.x = (.22 + Math.sin(u * 14) * .06) * w; head.rotation.y = .3 * w; shut(.85);
          if (w > .6) { tongue.visible = true; tongue.scale.y = .8 + Math.max(0, Math.sin(u * 14)) * .5; }
          break;
        case 'scratch': // hind leg kicks at the ear, head tilted into it
          rig.rotation.z = -.16 * w; legL.rotation.z = (-1.2 + Math.sin(u * 28) * .2) * w; legL.rotation.x = -.35 * w;
          head.rotation.z += .38 * w; head.rotation.y = -.2 * w; armL.rotation.z = -.18 - .35 * w; shut(.8);
          break;
        case 'stretch': // big stretch and a yawn
          armL.rotation.x = armR.rotation.x = -1.05 - .95 * w; rig.rotation.x = .28 * w; head.rotation.x = -.45 * w; tail.rotation.x = -.5 * w; shut(.9);
          if (w > .7 && u > D * .3 && u < D * .75) { tongue.visible = true; tongue.scale.set(1.5, 1.3, .6); } else tongue.scale.set(1.1, .8, .6);
          break;
        case 'sit': // sit down, look around, swish the tail
          rig.position.y = -.1 * w; rig.rotation.x = -.12 * w; legL.rotation.x = legR.rotation.x = -1.3 * w;
          head.rotation.y = Math.sin(u * 1.2) * .55 * w; tail.rotation.y += Math.sin(u * 4) * .6 * w;
          if (u > D * .55 && u < D * .7) shut(.95);
          break;
        case 'wash': // both paws rub the face
          armL.rotation.x = -1.05 - (1.15 + Math.sin(u * 9) * .25) * w; armR.rotation.x = -1.05 - (1.15 + Math.sin(u * 9 + PI) * .25) * w;
          armL.rotation.z = -.18 + .62 * w; armR.rotation.z = .18 - .62 * w; head.rotation.x = (.12 + Math.sin(u * 9) * .05) * w; shut(.9);
          break;
        case 'chase': // spin round after the tail
          rig.rotation.y = sm(u / D) * PI * 2; rig.position.y = Math.abs(Math.sin(u * 9)) * .05 * w; head.rotation.y = -.6 * w;
          legL.rotation.x = Math.sin(u * 16) * .45 * w; legR.rotation.x = -Math.sin(u * 16) * .45 * w; tail.rotation.y += Math.sin(u * 12) * .5 * w;
          break;
        case 'tilt': // curious head tilt, one side then the other
          head.rotation.z += (u < D / 2 ? .4 : -.4) * w; head.rotation.x = -.12 * w; for (const e of eyes) e.scale.y = e.userData.sy * (1 + .12 * w);
          break;
        case 'bat': // bat at something in the air
          armR.rotation.x = -1.05 - (.9 + Math.max(0, Math.sin(u * 10)) * .5) * w; armR.rotation.z = .18 - .3 * w; head.rotation.x = -.25 * w; rig.rotation.x = .08 * w;
          break;
      }
    }
  };
  castAll(g); // hat, clothes and wings throw a shadow too
  return av;
}
