// Wonder Vault premium wardrobe: 10 items in each of 9 slots. Each item is a small 3D build that dresses a kitty
// from makeAvatar. Items with an effect (fx) cost 1,900 golden fish and leave a trail (hearts, stars...) as you walk;
// the rest cost 1,250; scooters 5,000. A look stores the equipped item per slot as 1..10 (0 = nothing), under the slot keys below.
import { DESIGNS } from './scooter.js';
import { THREE, M, PI, CTX, goldFish } from './core.js';

export const SLOTS = [
  { k: 'pc', name: 'Caps', icon: '🎩' }, { k: 'pe', name: 'Eyewear', icon: '🕶️' }, { k: 'pm', name: 'Mouth', icon: '🍭' },
  { k: 'pb', name: 'Bolsters', icon: '🛏️' }, { k: 'ps', name: 'Shoes', icon: '👟' }, { k: 'pt', name: 'Tops', icon: '👕' },
  { k: 'pp', name: 'Bottoms', icon: '🩳' }, { k: 'pn', name: 'Necklaces', icon: '📿' }, { k: 'pr', name: 'Earrings', icon: '💎' }
];
export const SLOT_KEYS = SLOTS.map(s => s.k);
export const FX_NAMES = { hearts: 'Floating hearts', sparkle: 'Sparkles', stars: 'Twinkling stars', petals: 'Flower petals', bubbles: 'Bubbles', rainbow: 'Rainbow trail', fish: 'Golden fish', puffs: 'Cloud puffs' };
export const PRICE = { plain: 1250, fx: 1900 };

/* ---------- small helpers ---------- */
const S = (r, w = 16, h = 12) => new THREE.SphereGeometry(r, w, h);
const Cyl = (rt, rb, h, s = 24, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
const Tor = (r, t, arc = PI * 2, rs = 8, ts = 28) => new THREE.TorusGeometry(r, t, rs, ts, arc);
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const Cone = (r, h, s = 16) => new THREE.ConeGeometry(r, h, s);
const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .6 }, o));
const soft = (c, map) => { const o = { color: map ? '#ffffff' : c, map: map || null, roughness: .9 }; return CTX.q === 'high' ? new THREE.MeshPhysicalMaterial(Object.assign(o, { sheen: .8, sheenRoughness: .6, sheenColor: new THREE.Color(c || '#fff') })) : new THREE.MeshStandardMaterial(o); };
const gold = () => std('#f2c14e', { metalness: .65, roughness: .28, emissive: '#6a4a08', emissiveIntensity: .35 });
const silver = () => std('#e3e8ef', { metalness: .7, roughness: .22 });
const rose = () => std('#f0b8a0', { metalness: .6, roughness: .3, emissive: '#5a2a20', emissiveIntensity: .2 });
const glass = (c, o = .55) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: .08, metalness: .15, depthWrite: false });
const glow = (c, k = .7) => std(c, { emissive: c, emissiveIntensity: k, roughness: .35 });
const shapeGeo = (pts, depth = .02, bevel = .006) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 }); g.center(); return g; };
function heartGeo(sz, depth = .02) { const s = new THREE.Shape(), k = sz; s.moveTo(0, -k * .9); s.bezierCurveTo(-k * 1.2, -k * .1, -k * .9, k * .95, 0, k * .4); s.bezierCurveTo(k * .9, k * .95, k * 1.2, -k * .1, 0, -k * .9); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * .4, bevelSize: depth * .4, bevelSegments: 2, curveSegments: 12 }); g.center(); return g; }
function starGeo(r, depth = .02, n = 5, inner = .45) { const pts = []; for (let i = 0; i < n * 2; i++) { const a = PI / 2 + i * PI / n, rr = i % 2 ? r * inner : r; pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return shapeGeo(pts, depth, depth * .3); }
function moonGeo(r, depth = .02) { const s = new THREE.Shape(); s.absarc(0, 0, r, PI * .3, PI * 1.7, false); s.absarc(r * .45, 0, r * .78, PI * 1.62, PI * .38, true); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * .3, bevelSize: depth * .3, bevelSegments: 2, curveSegments: 16 }); g.center(); return g; }

/* ---------- painted fabric textures (cached) ---------- */
const TEX = new Map();
function pat(kind, a, b, c) {
  const key = kind + a + b + c; let t = TEX.get(key); if (t) return t;
  const W = 256, cv = document.createElement('canvas'); cv.width = cv.height = W; const g = cv.getContext('2d');
  let sd = 3; for (const ch of key) sd = (sd * 31 + ch.charCodeAt(0)) % 100003; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = a; g.fillRect(0, 0, W, W);
  const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const heart = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s * .8); g.bezierCurveTo(x - s * 1.2, y, x - s * .7, y - s * .9, x, y - s * .3); g.bezierCurveTo(x + s * .7, y - s * .9, x + s * 1.2, y, x, y + s * .8); g.fill(); };
  const star = (x, y, s, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const an = -PI / 2 + i * PI / 5, r = i % 2 ? s * .45 : s; g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } g.fill(); };
  const flower = (x, y, s, col, mid) => { for (let i = 0; i < 5; i++) { const an = i / 5 * PI * 2; dot(x + Math.cos(an) * s * .55, y + Math.sin(an) * s * .55, s * .5, col); } dot(x, y, s * .35, mid); };
  if (kind === 'stripes') for (let y = 0; y < W; y += 32) { g.fillStyle = b; g.fillRect(0, y, W, 16); }
  if (kind === 'vstripes') for (let x = 0; x < W; x += 32) { g.fillStyle = b; g.fillRect(x, 0, 16, W); }
  if (kind === 'dots') for (let y = 16; y < W; y += 32) for (let x = (y / 32 % 2) * 16 + 8; x < W; x += 32) dot(x, y, 7, b);
  if (kind === 'check') for (let y = 0; y < W; y += 32) for (let x = 0; x < W; x += 32) { if ((x + y) / 32 % 2) { g.fillStyle = b; g.fillRect(x, y, 32, 32); } }
  if (kind === 'plaid') { g.globalAlpha = .55; for (let i = 0; i < W; i += 64) { g.fillStyle = b; g.fillRect(i, 0, 22, W); g.fillRect(0, i, W, 22); g.fillStyle = c; g.fillRect(i + 40, 0, 4, W); g.fillRect(0, i + 40, W, 4); } g.globalAlpha = 1; }
  if (kind === 'hearts') for (let y = 20; y < W; y += 42) for (let x = (y / 42 % 2) * 21 + 12; x < W; x += 42) heart(x, y, 10, b);
  if (kind === 'stars') for (let i = 0; i < 26; i++) star(R() * W, R() * W, 5 + R() * 9, i % 3 ? b : c || b);
  if (kind === 'flowers') for (let i = 0; i < 16; i++) flower(R() * W, R() * W, 14 + R() * 10, i % 2 ? b : c, '#ffe36a');
  if (kind === 'knit') { for (let y = 0; y < W; y += 12) for (let x = 0; x < W; x += 12) { g.strokeStyle = b; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + 10); g.lineTo(x + 12, y); g.stroke(); } if (c) for (let y = 40; y < W; y += 96) { g.fillStyle = c; g.fillRect(0, y, W, 14); } }
  if (kind === 'denim') { for (let i = 0; i < 2400; i++) { g.fillStyle = R() < .5 ? b : c; g.fillRect(R() * W, R() * W, 2, 1); } g.strokeStyle = '#f2b04a'; g.setLineDash([6, 5]); g.lineWidth = 2; g.strokeRect(10, 10, W - 20, W - 20); g.setLineDash([]); }
  if (kind === 'galaxy') { for (let i = 0; i < 9; i++) { const gr = g.createRadialGradient(R() * W, R() * W, 0, R() * W, R() * W, 90); gr.addColorStop(0, i % 2 ? b : c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); } for (let i = 0; i < 140; i++) dot(R() * W, R() * W, R() * 1.8 + .4, '#ffffff'); }
  if (kind === 'batik') { for (let i = 0; i < 10; i++) { const x = R() * W, y = R() * W; g.strokeStyle = b; g.lineWidth = 4; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x, y, 22, 9, k / 6 * PI, 0, 7); g.stroke(); } dot(x, y, 6, c); } for (let y = 0; y < W; y += 64) { g.fillStyle = c; g.fillRect(0, y, W, 5); } }
  if (kind === 'weave') for (let y = 0; y < W; y += 10) for (let x = 0; x < W; x += 20) { g.fillStyle = (x / 20 + y / 10) % 2 ? b : a; g.fillRect(x + ((y / 10) % 2) * 10, y, 18, 8); }
  if (kind === 'rainbow') { const cs = ['#ff8fa3', '#ffbf75', '#ffe57a', '#9be58a', '#8fd0ff', '#b9a0ff']; for (let i = 0; i < 12; i++) { g.fillStyle = cs[i % 6]; g.fillRect(0, i * W / 12, W, W / 12 + 1); } }
  if (kind === 'swirl') { g.lineWidth = 16; const cs = [b, c, '#ffffff']; for (let i = 0; i < 14; i++) { g.strokeStyle = cs[i % 3]; g.beginPath(); g.arc(W / 2, W / 2, 8 + i * 9, i, i + PI * 1.3); g.stroke(); } }
  if (kind === 'sequin') for (let y = 6; y < W; y += 12) for (let x = (y / 12 % 2) * 6 + 3; x < W; x += 12) { const gr = g.createRadialGradient(x - 2, y - 2, 0, x, y, 6); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, b); gr.addColorStop(1, c); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); }
  if (kind === 'ribbed') for (let x = 0; x < W; x += 8) { g.fillStyle = b; g.fillRect(x, 0, 3, W); }
  if (kind === 'flecks') for (let i = 0; i < 500; i++) { g.fillStyle = b; g.fillRect(R() * W, R() * W, 3, 2); }
  if (kind === 'layers') { const cs = [a, b, c]; for (let i = 0; i < 12; i++) { g.fillStyle = cs[i % 3]; g.fillRect(0, i * W / 12, W, W / 12 + 1); } }
  if (kind === 'kaya') { g.fillStyle = b; g.fillRect(0, W * .42, W, W * .16); g.fillStyle = c; g.fillRect(0, W * .47, W, W * .06); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(150,100,50,.25)'; g.fillRect(R() * W, R() * W, 2, 2); } }
  if (kind === 'durian') { for (let y = 0; y < W; y += 24) for (let x = (y / 24 % 2) * 12; x < W; x += 24) { g.fillStyle = b; g.beginPath(); g.moveTo(x, y + 20); g.lineTo(x + 10, y); g.lineTo(x + 20, y + 20); g.fill(); } }
  if (kind === 'mask') { g.fillStyle = b; for (let y = 50; y < W; y += 50) g.fillRect(0, y, W, 4); dot(W * .25, W * .55, 14, c); dot(W * .25 - 14, W * .55 - 16, 6, c); dot(W * .25, W * .55 - 22, 6, c); dot(W * .25 + 14, W * .55 - 16, 6, c); }
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; TEX.set(key, t); return t;
}
const cloth = (kind, a, b, c, rx = 1, ry = 1) => { const t = pat(kind, a, b, c).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return soft(a, t); };

/* ---------- the parts every builder works with ----------
   P.head  : head group (face forward +z; eyes at y -.02, mouth at y -.165, z .36; top of skull y .38)
   P.body  : the kitty root (body centre y .62, neck ring y 1.0)
   P.legs  : [left, right] leg groups (foot bottom at leg-local y -.285)
   P.ears  : [{ g, s }] ear groups (s = -1 left, 1 right) or none under bunny/froggy hoods
   P.add(geo, mat, x, y, z, parent) -> mesh
   P.upd(fn) registers fn(t) for animated bits */

// lens frame helper for eyewear: returns a group per eye placed over the kitty's eyes
function eyePair(P, make, z = .405, spread = .165, y = -.02) {
  const gs = []; for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * spread, y, z); g.rotation.y = s * .3; P.head.add(g); make(g, s); gs.push(g); } return gs;
}
// a proper frame for a pair of lenses made by eyePair: a curved bridge from one inner rim to the other,
// and arms from each outer rim that wrap back along the side of the head. r = lens half-width.
function frame(P, m, r, o = {}) {
  const { y = -.02, z = .405, spread = .165, t = .011, arch = .022, arms = true } = o, c = Math.cos(.3), sn = Math.sin(.3), V = (a, b, d) => new THREE.Vector3(a, b, d);
  const inner = s => V(s * (spread - r * c), y, z + r * sn), outer = s => V(s * (spread + r * c), y, z - r * sn);
  const a = inner(-1), b = inner(1);
  P.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, V(0, y + arch, z + r * sn + .012), b), 12, t, 6), m, 0, 0, 0, P.head);
  if (arms) for (const s of [-1, 1]) {
    const o0 = outer(s), curve = new THREE.CatmullRomCurve3([o0, V(s * (o0.x * s + .07), y + .005, o0.z - .07), V(s * .425, y + .012, .17), V(s * .462, y + .02, -.01)]);
    P.add(new THREE.TubeGeometry(curve, 24, t * .9, 6), m, 0, 0, 0, P.head);
  }
}
// earring anchor that hangs straight down from each ear (or from the side of the head with no ears)
function earAnchors(P) {
  const out = [];
  // hang from the sides of the head, just under the cheeks, so they read clearly from the front
  for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .4, -.08, .09); a.scale.setScalar(1.6); P.head.add(a); out.push({ a, s }); }
  return out;
}
// clothing shells hugging the round body
const shell = (P, m, t0, tl, r = .437) => { const s = P.add(new THREE.SphereGeometry(r, 36, 18, 0, PI * 2, t0, tl), m, 0, .62, 0, P.body); s.scale.set(1, 1.02, .93); m.side = THREE.DoubleSide; return s; };
const lathe = (pts, seg = 36) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const skirt = (P, m, top = .64, bot = .27, rt = .43, rb = .56, wav = 0) => { const pts = []; for (let i = 0; i <= 6; i++) { const k = i / 6; pts.push([rt + (rb - rt) * Math.pow(k, .8), top - (top - bot) * k]); } const g = lathe(pts, 48); if (wav) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(z, x), k = (top - y) / (top - bot), f = 1 + wav * Math.sin(a * 16) * k; p.setX(i, x * f); p.setZ(i, z * f); } g.computeVertexNormals(); } m.side = THREE.DoubleSide; const s = P.add(g, m, 0, 0, 0, P.body); s.scale.z = .94; return s; };
const legTubes = (P, m, h = .13, r = .135) => { for (const l of P.legs) P.add(Cyl(r, r * 1.04, h, 20, true), m, 0, -.03, .02, l).material.side = THREE.DoubleSide; };
// a point on a V-shaped chain that dips down the chest (a=0 is the front)
const neckPt = (a, dip = .15) => { const f = Math.max(0, Math.cos(a)); return [Math.sin(a) * (.31 + .05 * f), .97 - dip * f * f, Math.cos(a) * (.31 + .04 * f) + .02]; };
const necklaceRing = (P, m, r, t = .009) => { const pts = []; for (let i = 0; i < 48; i++) pts.push(new THREE.Vector3(...neckPt(i / 48 * PI * 2))); return P.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, t, 6, true), m, 0, 0, 0, P.body); };
const pendantAt = (P, o, y, z) => { o.position.set(0, .785, .39); o.scale.multiplyScalar(1.5); P.body.add(o); return o; };
// shoe base on both feet; extra(g, s) adds per-shoe details
function shoes(P, upper, sole, extra, opt = {}) {
  for (const [i, l] of P.legs.entries()) {
    const g = new THREE.Group(); g.position.set(0, -.2, .035); l.add(g); const s = i ? 1 : -1;
    const u = P.add(S(.14, 22, 14), upper, 0, 0, 0, g); u.scale.set(1, opt.h || .62, 1.3);
    if (sole) { const so = P.add(Cyl(.14, .14, .04, 24), sole, 0, -.065, 0, g); so.scale.z = 1.3; }
    if (opt.shaft) P.add(Cyl(.135, .14, opt.shaft, 24), upper, 0, opt.shaft / 2 - .01, -.02, g);
    extra && extra(g, s);
  }
}
// bolster: a long hug pillow held diagonally across the chest
function bolster(P, mat, endM, opts = {}) {
  const g = new THREE.Group(); g.position.set(.02, .78, .38); g.rotation.set(.2, 0, -.62); P.body.add(g);
  const r = opts.r || .105, len = opts.len || .5;
  const b = P.add(new THREE.CapsuleGeometry(r, len, 8, 20), mat, 0, 0, 0, g);
  if (endM) for (const s of [-1, 1]) { const e = P.add(Tor(r * .82, r * .16, PI * 2, 8, 24), endM, 0, s * (len / 2 + r * .25), 0, g); e.rotation.x = PI / 2; }
  opts.extra && opts.extra(g, r, len);
  return g;
}

/* ---------- the catalogue ---------- */
const it = (name, desc, fx, build) => ({ name, desc, fx: fx || null, build });
export const ITEMS = {
  pc: [
    it('Merlion Cap', 'A sporty cap with a little Merlion badge.', null, P => { const h = P.head, wm = soft('#ffffff'); const d = P.add(new THREE.SphereGeometry(.31, 28, 12, 0, PI * 2, 0, PI / 2), wm, 0, .24, -.01, h); d.scale.set(1.04, .78, 1.08); const br = P.add(Cyl(.2, .2, .022, 28), soft('#2f7ae5'), 0, .27, .27, h); br.scale.set(1.15, 1, 1.1); br.rotation.x = .18; P.add(S(.035), soft('#2f7ae5'), 0, .48, 0, h); const bd = P.add(Cyl(.06, .06, .012, 20), soft('#2f7ae5'), 0, .35, .27, h); bd.rotation.x = PI / 2 - .5; P.add(S(.025), std('#ffffff'), 0, .353, .283, h); }),
    it('Artsy Beret', 'Very French. Very Tiong Bahru café.', null, P => { const h = P.head, m = soft('#d9344a'); const b = P.add(S(.31, 28, 16), m, .03, .33, -.02, h); b.scale.set(1.05, .3, 1.05); b.rotation.z = .22; P.add(Cyl(.012, .02, .06, 8), m, .05, .43, -.01, h).rotation.z = .2; }),
    it('Hawker Bucket Hat', 'Checked bucket hat for long queues in the sun.', null, P => { const h = P.head, m = cloth('check', '#f4e1b8', '#c79a5a', '', 3, 1); P.add(Cyl(.24, .27, .17, 28), m, 0, .37, 0, h); P.add(Cyl(.24, .24, .02, 28), m, 0, .455, 0, h); P.add(Cyl(.27, .42, .07, 32, true), m, 0, .26, 0, h).material.side = THREE.DoubleSide; }),
    it('Royal Crown', 'Gold crown with real-looking jewels. Royalty sparkles.', 'sparkle', P => { const h = P.head, gm = gold(); P.add(Cyl(.2, .2, .1, 28, true), gm, 0, .38, 0, h).material.side = THREE.DoubleSide; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; P.add(Cone(.045, .12, 6), gm, Math.sin(a) * .2, .48, Math.cos(a) * .2, h); P.add(S(.016), gm, Math.sin(a) * .2, .55, Math.cos(a) * .2, h); P.add(S(.024), glow(i % 2 ? '#e8344a' : '#3a7af0', .5), Math.sin(a + PI / 6) * .205, .38, Math.cos(a + PI / 6) * .205, h); } }),
    it('Orchid Crown', 'A ring of Singapore orchids. Petals drift wherever you go.', 'petals', P => { const h = P.head; const v = P.add(Tor(.25, .028), soft('#5aa84a'), 0, .33, 0, h); v.rotation.x = PI / 2; const pm = soft('#c45ad6'), pm2 = soft('#f2a6e8'); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; const f = new THREE.Group(); f.position.set(Math.sin(a) * .25, .35, Math.cos(a) * .25); f.rotation.y = a; f.rotation.x = -.6; h.add(f); for (let k = 0; k < 5; k++) { const an = k / 5 * PI * 2; const p = P.add(S(.04, 10, 8), k % 2 ? pm : pm2, Math.cos(an) * .04, Math.sin(an) * .04, 0, f); p.scale.set(1, .6, .3); p.rotation.z = an; } P.add(S(.018), std('#ffe36a'), 0, 0, .012, f); } }),
    it('Magic Top Hat', 'Tap it twice and... stars! Stars follow you around.', 'stars', P => { const g = new THREE.Group(); g.position.set(.03, .3, -.02); g.rotation.z = .12; P.head.add(g); const m = soft('#2a2230'); P.add(Cyl(.3, .3, .02, 32), m, 0, 0, 0, g); P.add(Cyl(.19, .2, .34, 28), m, 0, .17, 0, g); P.add(Cyl(.203, .205, .06, 28), soft('#8a5ae0'), 0, .05, 0, g); const st = P.add(starGeo(.045, .015), glow('#ffd84a', .8), 0, .06, .2, g); st.rotation.y = 0; }),
    it('Party Cone', 'Every day is a party day.', null, P => { const g = new THREE.Group(); g.position.set(.06, .52, 0); g.rotation.z = -.22; P.head.add(g); const c = P.add(Cone(.15, .4, 24), cloth('stripes', '#ff8fbc', '#ffe066', '', 1, 3), 0, 0, 0, g); P.add(S(.05), soft('#7fd3ff'), 0, .22, 0, g); P.add(Tor(.15, .018), soft('#ffffff'), 0, -.19, 0, g).rotation.x = PI / 2; }),
    it('Beach Sun Hat', 'A wide straw hat for East Coast afternoons.', null, P => { const h = P.head, m = cloth('weave', '#f3d58f', '#e0b860', '', 3, 3); const c = P.add(new THREE.SphereGeometry(.24, 24, 12, 0, PI * 2, 0, PI / 2), m, 0, .28, 0, h); c.scale.y = .9; const b = P.add(Cyl(.5, .5, .014, 40), m, 0, .3, 0, h); b.rotation.x = .1; const bd = P.add(Cyl(.243, .243, .05, 28, true), soft('#ff8fbc'), 0, .31, 0, h); bd.material.side = THREE.DoubleSide; for (let k = 0; k < 5; k++) { const an = k / 5 * PI * 2; const p = P.add(S(.035, 10, 8), soft('#ffffff'), .2 + Math.cos(an) * .03, .33 + Math.sin(an) * .03, .13, h); p.scale.set(1, 1, .5); } P.add(S(.016), std('#ffd84a'), .2, .33, .15, h); }),
    it('Kopitiam Chef Hat', 'For the uncle who makes the best kaya toast.', null, P => { const h = P.head, m = soft('#ffffff'); P.add(Cyl(.21, .21, .11, 28), m, 0, .36, 0, h); for (const [x, z, r] of [[0, 0, .15], [.1, .06, .12], [-.1, .06, .12], [.08, -.08, .12], [-.08, -.08, .12]]) P.add(S(r, 16, 12), m, x, .5, z, h); }),
    it('Cosy Beanie', 'Knitted beanie with a pom-pom. For aircon-too-cold days.', null, P => { const h = P.head, m = cloth('knit', '#8fd6b8', '#7cc4a6', '', 4, 2); const d = P.add(new THREE.SphereGeometry(.3, 28, 14, 0, PI * 2, 0, PI / 2), m, 0, .17, -.01, h); d.scale.set(1.08, 1.08, 1.05); const cf = P.add(Tor(.31, .05, PI * 2, 10, 32), cloth('ribbed', '#7cc4a6', '#6ab594', '', 6, 1), 0, .18, -.01, h); cf.rotation.x = PI / 2; cf.scale.set(1.07, 1.04, 1); P.add(S(.09, 16, 12), soft('#ffffff'), 0, .52, -.01, h); }),
  ],
  pe: [
    it('Bookworm Specs', 'Round tortoiseshell glasses for clever kitties.', null, P => { const m = std('#7a4a2a', { roughness: .4 }); eyePair(P, g => { P.add(Tor(.09, .012, PI * 2, 8, 32), m, 0, 0, 0, g); P.add(new THREE.CircleGeometry(.088, 24), glass('#dff3ff', .2), 0, 0, 0, g); }); frame(P, m, .1); }),
    it('Heart Shades', 'Pink heart sunglasses. Little hearts float after you.', 'hearts', P => { const m = std('#ff5c96', { roughness: .35 }); eyePair(P, g => { const fr = P.add(heartGeo(.1, .012), m, 0, 0, -.004, g); fr.scale.set(1.08, 1.08, 1); P.add(heartGeo(.088, .008), glass('#ff3d7f', .72), 0, 0, .008, g); }); frame(P, m, .1, { arch: .03 }); }),
    it('Star Shades', 'Star-shaped shades. Little stars twinkle around you.', 'stars', P => { const m = std('#f2b632', { roughness: .35, metalness: .3 }); eyePair(P, g => { P.add(starGeo(.115, .012, 5, .55), m, 0, 0, -.004, g); P.add(starGeo(.1, .008, 5, .55), glass('#ff8a2a', .7), 0, 0, .008, g); }); frame(P, m, .1, { arch: .03 }); }),
    it('Pilot Shades', 'Changi-ready aviators. Cleared for take-off.', null, P => { const m = gold(); eyePair(P, g => { const l = P.add(S(.1, 20, 14), glass('#3a4a5a', .85), 0, -.01, 0, g); l.scale.set(.95, .82, .18); const r = P.add(Tor(.1, .007, PI * 2, 6, 32), m, 0, -.01, 0, g); r.scale.set(.95, .82, 1); }); frame(P, m, .095, { y: -.0, t: .008, arch: .012 }); }),
    it('Fancy Monocle', 'One lens, one gold chain, all the class.', null, P => { const m = gold(); const g = new THREE.Group(); g.position.set(.165, -.02, .41); g.rotation.y = .3; P.head.add(g); P.add(Tor(.095, .012, PI * 2, 8, 32), m, 0, 0, 0, g); P.add(new THREE.CircleGeometry(.092, 24), glass('#eef8ff', .25), 0, 0, 0, g); const c = new THREE.CatmullRomCurve3([new THREE.Vector3(.25, -.08, .37), new THREE.Vector3(.33, -.25, .3), new THREE.Vector3(.3, -.42, .22)]); P.add(new THREE.TubeGeometry(c, 20, .006, 6), m, 0, 0, 0, P.head); }),
    it('Swim Goggles', 'Ready for a dip at the pool.', null, P => { const m = std('#2fb3d6', { roughness: .3 }); eyePair(P, g => { const c = P.add(Cyl(.085, .09, .05, 24), m, 0, 0, 0, g); c.rotation.x = PI / 2; P.add(new THREE.CircleGeometry(.075, 24), glass('#7fe0ff', .6), 0, 0, .027, g); }, .4); frame(P, m, .09, { z: .4, t: .014, arms: false }); const s = P.add(Tor(.455, .016, PI * 2, 6, 48), std('#1a8aa6'), 0, -.01, 0, P.head); s.rotation.x = PI / 2; s.scale.set(1.0, .92, 1); }),
    it('Cyber Visor', 'A glowing future visor. Leaves a rainbow trail.', 'rainbow', P => { const v = P.add(new THREE.CylinderGeometry(.46, .46, .13, 40, 1, true, -1.1, 2.2), new THREE.MeshStandardMaterial({ color: '#b48cff', emissive: '#7a5cff', emissiveIntensity: .7, transparent: true, opacity: .78, roughness: .1, side: THREE.DoubleSide, depthWrite: false }), 0, -.01, -.02, P.head); v.scale.set(1.0, 1, .93); const e = P.add(new THREE.CylinderGeometry(.465, .465, .02, 40, 1, true, -1.1, 2.2), glow('#7fe8ff', 1), 0, .06, -.02, P.head); e.material.side = THREE.DoubleSide; e.scale.z = .93; }),
    it('Cat-eye Glasses', 'Retro flicked frames. Purr-fect.', null, P => { const m = std('#e0344c', { roughness: .35 }); eyePair(P, (g, s) => { const r = P.add(Tor(.09, .016, PI * 2, 8, 32), m, 0, 0, 0, g); r.scale.set(1.1, .85, 1); P.add(new THREE.CircleGeometry(.088, 24), glass('#ffeef2', .2), 0, 0, 0, g).scale.set(1.1, .85, 1); const w = P.add(Cone(.03, .09, 4), m, s * .09, .06, 0, g); w.rotation.z = -s * 1.0; }); frame(P, m, .099, { t: .013 }); }),
    it('Pirate Patch', 'Arr! One eye on the treasure.', null, P => { const m = std('#1e1a22', { roughness: .7 }); const g = new THREE.Group(); g.position.set(-.165, -.02, .405); g.rotation.y = -.3; P.head.add(g); const p = P.add(S(.11, 20, 14), m, 0, 0, 0, g); p.scale.set(1, .9, .2); const s = P.add(Tor(.455, .012, PI * 2, 6, 48), m, 0, .05, 0, P.head); s.rotation.set(PI / 2, -.45, 0); }),
    it('Cinema 3D Glasses', 'Red and blue lenses for the Old Cinema.', null, P => { const m = std('#ffffff', { roughness: .4 }); eyePair(P, (g, s) => { P.add(Box(.2, .14, .02), m, 0, 0, -.006, g); P.add(Box(.16, .1, .01), glass(s < 0 ? '#ff3a3a' : '#3a8aff', .75), 0, 0, .008, g); }); frame(P, m, .1, { t: .012, arch: .01 }); }),
  ],
  pm: [
    it('Swirl Lollipop', 'A giant swirl lollipop. Sweet!', null, P => { const d = new THREE.Vector3(.55, -.2, .8).normalize(), L = .26; const st = P.add(Cyl(.009, .009, L, 8), std('#ffffff'), .03 + d.x * L / 2, -.17 + d.y * L / 2, .36 + d.z * L / 2, P.head); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); const c = P.add(Cyl(.085, .085, .024, 32), soft('#ffffff', pat('swirl', '#ffffff', '#ff6fa8', '#7fd3ff')), .03 + d.x * (L + .07), -.17 + d.y * (L + .07), .36 + d.z * (L + .07), P.head); c.rotation.set(PI / 2, 0, 0); }),
    it('Baby Dummy', 'Shh... baby kitty is sleeping.', null, P => { const g = new THREE.Group(); g.position.set(0, -.17, .39); g.rotation.x = -.3; P.head.add(g); const gd = P.add(S(.06, 20, 12), soft('#9fd8ff'), 0, 0, 0, g); gd.scale.set(1.25, .8, .3); P.add(Tor(.04, .01), soft('#ffffff'), 0, 0, .03, g); }),
    it('Gentle Moustache', 'Very distinguished. Twirl it while thinking.', null, P => { const m = std('#4a3428', { roughness: .8 }); for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -.128, .385), new THREE.Vector3(s * .05, -.14, .38), new THREE.Vector3(s * .1, -.12, .36), new THREE.Vector3(s * .12, -.095, .345)]); P.add(new THREE.TubeGeometry(c, 16, .016, 8), m, 0, 0, 0, P.head); P.add(S(.016), m, s * .12, -.095, .345, P.head); } }),
    it('Bubble Gum', 'Blow it big... and POP! Bubbles float around you.', 'bubbles', P => { const b = P.add(S(.09, 22, 16), new THREE.MeshStandardMaterial({ color: '#ff8fc8', transparent: true, opacity: .82, roughness: .15 }), 0, -.17, .44, P.head); P.upd(t => { const k = (t % 3.2) / 3.2, s = k < .85 ? .6 + k * 1.1 : .25; b.scale.setScalar(s); b.position.z = .37 + s * .08; }); }),
    it('Golden Fish Snack', 'Your favourite snack. Golden fish swim around you.', 'fish', P => { const f = goldFish(.032, P.head); f.g.position.set(0, -.18, .4); f.g.rotation.set(0, 0, 0); P.upd(t => { f.tail.rotation.y = Math.sin(t * 10) * .4; }); }),
    it('Cute Face Mask', 'Kitty paw mask. Stay healthy!', null, P => { const m = soft('#ffffff', pat('mask', '#ffffff', '#ffd6e6', '#ff8fbc')); m.side = THREE.DoubleSide; const k = P.add(new THREE.SphereGeometry(.41, 30, 14, PI * .2, PI * .6, PI * .6, PI * .24), m, 0, 0, .0, P.head); k.scale.set(1.12, .95, 1.02); for (const s of [-1, 1]) { const l = P.add(Tor(.12, .007, PI, 6, 16), std('#ffffff'), s * .36, -.12, .12, P.head); l.rotation.set(0, PI / 2, PI / 2 * s); } }),
    it('Kissy Lips', 'Mwah! Hearts float everywhere you walk.', 'hearts', P => { const m = std('#e8344c', { roughness: .25 }); for (const s of [-1, 1]) { const l = P.add(S(.03, 14, 10), m, 0, -.17 + s * .016, .372, P.head); l.scale.set(1.5, .6, .6); } }),
    it('Little Fangs', 'Two tiny vampire fangs. Rawr.', null, P => { const m = std('#ffffff', { roughness: .2 }); for (const s of [-1, 1]) { const f = P.add(Cone(.017, .055, 10), m, s * .03, -.19, .372, P.head); f.rotation.x = PI + .25; } }),
    it('Rose Stem', 'A red rose held in your teeth. Romantic!', null, P => { const g = new THREE.Group(); g.position.set(0, -.18, .38); g.rotation.set(0, 0, .1); P.head.add(g); const st = P.add(Cyl(.008, .008, .4, 8), std('#3e8a3a'), 0, 0, 0, g); st.rotation.z = PI / 2; const r = new THREE.Group(); r.position.set(.21, .02, 0); g.add(r); const rm = soft('#d8243c'); P.add(S(.04, 14, 10), rm, 0, 0, 0, r); for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; const p = P.add(S(.035, 10, 8), rm, Math.cos(a) * .03, Math.sin(a) * .03, 0, r); p.scale.set(1, 1, .5); } const lf = P.add(S(.04, 10, 6), std('#4aa040'), -.08, .02, 0, g); lf.scale.set(1, .35, .5); }),
    it('Party Blower', 'Toot toot! Curly party blower.', null, P => { const m = soft('#ffffff', pat('stripes', '#ffe066', '#ff6fa8')); const g = new THREE.Group(); g.position.set(0, -.18, .38); P.head.add(g); const t = P.add(Cyl(.018, .018, .12, 12), m, 0, 0, .06, g); t.rotation.x = PI / 2; const c = P.add(Tor(.05, .018, PI * 1.6, 8, 24), m, 0, -.05, .12, g); c.rotation.y = PI / 2; }),
  ],
  pb: [
    it('Classic Stripe Bolster', 'Blue stripes, like the one at Ah Ma\'s house.', null, P => bolster(P, cloth('stripes', '#ffffff', '#6f9ff0', '', 2, 3), soft('#6f9ff0'))),
    it('Polka Pink Bolster', 'Soft pink with white dots.', null, P => bolster(P, cloth('dots', '#ff9ec4', '#ffffff', '', 3, 3), soft('#ffffff'))),
    it('Kaya Toast Bolster', 'Looks good enough to eat with kopi.', null, P => bolster(P, cloth('kaya', '#f7e2b0', '#8fbf4a', '#f6f0d8', 1, 1), soft('#b5743a'), { extra: (g, r, len) => { for (const s of [-1, 1]) { const c = P.add(S(r * 1.02, 20, 12), soft('#b5743a'), 0, s * len / 2, 0, g); c.scale.y = .6; } } })),
    it('Durian Bolster', 'The king of fruits. Spiky but huggable.', null, P => bolster(P, cloth('durian', '#9cc24a', '#7aa035', '', 3, 3), null, { r: .12, extra: (g, r, len) => { const m = soft('#8ab23e'); for (let i = 0; i < 28; i++) { const y = ((i * .37) % 1 - .5) * len, a = i * 2.4; const c = P.add(Cone(.022, .05, 6), m, Math.cos(a) * r, y, Math.sin(a) * r, g); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); } } })),
    it('Ondeh Ondeh Bolster', 'Pandan green with coconut flakes. Gula melaka inside!', null, P => bolster(P, cloth('flecks', '#5fb86a', '#ffffff', '', 2, 2), soft('#8a4a22'))),
    it('Pastel Rainbow Bolster', 'Every colour of the rainbow. Leaves a rainbow trail.', 'rainbow', P => bolster(P, cloth('rainbow', '#ff8fa3', '', '', 1, 1), soft('#ffffff'))),
    it('Starry Night Bolster', 'Dreamy navy with glowing stars. Stars follow you.', 'stars', P => { const m = cloth('stars', '#24305e', '#ffe36a', '#ffffff', 2, 2); m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = .35; bolster(P, m, soft('#ffe36a')); }),
    it('Cloud Bolster', 'Puffy like a cloud. Hug it and float away.', null, P => bolster(P, soft('#ffffff'), null, { extra: (g, r, len) => { const m = soft('#ffffff'); for (let i = 0; i < 7; i++) P.add(S(r * (1.05 + (i % 2) * .2), 16, 12), m, (i % 2 ? .03 : -.03), -len / 2 + i * len / 6, 0, g); } })),
    it('Love Bolster', 'Covered in hearts. Hearts float around you.', 'hearts', P => bolster(P, cloth('hearts', '#ffd6e2', '#ff4f7f', '', 2, 2), soft('#ff4f7f'), { extra: (g, r, len) => { for (const s of [-1, 1]) { const h = P.add(heartGeo(.06, .03), soft('#ff4f7f'), 0, s * (len / 2 + r + .03), 0, g); } } })),
    it('Kueh Lapis Bolster', 'Layer after layer of pink, white and green.', null, P => bolster(P, cloth('layers', '#ff9fb8', '#ffffff', '#86cf8a', 1, 1), soft('#ff9fb8'))),
  ],
  ps: [
    it('Kampong Sneakers', 'White kicks with a red stripe.', null, P => shoes(P, soft('#ffffff'), std('#e8343c'), g => { for (let i = 0; i < 3; i++) P.add(Box(.08, .008, .015), std('#e8343c'), 0, .075 - i * .004, .08 - i * .035, g); })),
    it('Rainy Day Boots', 'Bright yellow boots for monsoon puddles.', null, P => shoes(P, std('#ffd23a', { roughness: .25 }), std('#5a4a3a'), null, { shaft: .17 })),
    it('Ballet Flats', 'Satin slippers with a little bow.', null, P => shoes(P, std('#ffc2d6', { roughness: .3, metalness: .1 }), null, (g) => { for (const k of [-1, 1]) { const b = P.add(Cone(.025, .045, 8), soft('#ff7fae'), k * .024, .07, .12, g); b.rotation.z = k * PI / 2; } }, { h: .45 })),
    it('Beach Slippers', 'The true Singapore footwear.', null, P => { for (const l of P.legs) { const g = new THREE.Group(); g.position.set(0, -.265, .04); l.add(g); const so = P.add(Cyl(.14, .14, .035, 24), std('#3a9ae8'), 0, 0, 0, g); so.scale.z = 1.45; for (const s of [-1, 1]) { const st = P.add(Tor(.09, .016, PI, 6, 14), std('#ffffff'), s * .05, .02, .04, g); st.rotation.set(0, s * .7, 0); } } }),
    it('Hi-top Kicks', 'Street style high tops with a star.', null, P => shoes(P, soft('#2a2a33'), std('#ffffff'), (g, s) => { const st = P.add(starGeo(.035, .01), glow('#ffd84a', .3), s * .14, .03, 0, g); st.rotation.y = s * PI / 2; }, { shaft: .12 })),
    it('Bunny Slippers', 'Fluffy bunnies on your feet.', null, P => shoes(P, soft('#ffffff'), null, (g) => { for (const k of [-1, 1]) { const e = P.add(new THREE.CapsuleGeometry(.025, .09, 4, 8), soft('#ffffff'), k * .04, .13, .06, g); e.rotation.set(-.4, 0, k * .3); } for (const k of [-1, 1]) P.add(S(.013), std('#2a2230'), k * .04, .05, .17, g); P.add(S(.015), std('#ff8fb8'), 0, .03, .185, g); }, { h: .75 })),
    it('Roller Skates', 'Glide around the park. Leaves a rainbow trail.', 'rainbow', P => shoes(P, soft('#ffffff'), std('#ff8fbc'), (g) => { const wm = std('#7fd3ff', { roughness: .3 }); for (const z of [-.1, .1]) for (const x of [-.07, .07]) { const w = P.add(Cyl(.035, .035, .03, 16), wm, x, -.1, z, g); w.rotation.z = PI / 2; } }, { shaft: .1 })),
    it('Cloud Walkers', 'Walk on clouds. Little cloud puffs follow you.', 'puffs', P => { for (const l of P.legs) { const g = new THREE.Group(); g.position.set(0, -.22, .04); l.add(g); const m = soft('#ffffff'); for (const [x, y, z, r] of [[0, 0, 0, .12], [.08, -.02, .08, .08], [-.08, -.02, .08, .08], [0, -.02, .14, .08], [.07, -.03, -.08, .08], [-.07, -.03, -.08, .08]]) P.add(S(r, 14, 10), m, x, y, z, g); } }),
    it('Rocket Boots', 'Silver boots with a glowing jet. Sparkles fly out.', 'sparkle', P => shoes(P, std('#d7dee8', { metalness: .7, roughness: .25 }), std('#e8343c'), (g, s) => { P.add(Cyl(.05, .07, .06, 16), glow('#ff8a2a', 1.2), 0, 0, -.19, g).rotation.x = PI / 2; const f = P.add(Box(.01, .09, .08), std('#e8343c'), s * .12, .02, -.08, g); }, { shaft: .1 })),
    it('Cowboy Boots', 'Yeehaw! Pointy toes and a shiny spur.', null, P => shoes(P, soft('#8a5232'), std('#4a2a18'), (g) => { const st = P.add(starGeo(.03, .008), silver(), 0, -.02, -.18, g); st.rotation.y = PI / 2; P.add(Cone(.06, .1, 12), soft('#8a5232'), 0, -.01, .2, g).rotation.x = PI / 2; }, { shaft: .16 })),
  ],
  pt: [
    it('Striped Tee', 'Navy and white stripes. A classic.', null, P => shell(P, cloth('stripes', '#ffffff', '#2f4a8a', '', 1, 5), .5, 1.25)),
    it('Hawaiian Shirt', 'Teal shirt with big flowers. Holiday mode on.', null, P => { shell(P, cloth('flowers', '#2fb3a6', '#ffffff', '#ff8fbc', 3, 2), .5, 1.25); for (const s of [-1, 1]) { const c = P.add(Cone(.08, .14, 3), soft('#ffffff'), s * .07, .98, .29, P.body); c.rotation.set(PI + .4, 0, s * .6); c.scale.z = .3; } for (let i = 0; i < 3; i++) P.add(S(.014), std('#ffffff'), 0, .88 - i * .1, .395 - i * .008, P.body); }),
    it('Cosy Knit Sweater', 'Mustard knit with a cream band.', null, P => { shell(P, cloth('knit', '#f2b632', '#e0a020', '#fff3d6', 6, 3), .5, 1.3); const h = P.add(Tor(.41, .035, PI * 2, 8, 40), cloth('ribbed', '#e0a020', '#d09018', '', 8, 1), 0, .5, 0, P.body); h.rotation.x = PI / 2; h.scale.set(1, .93, 1); }),
    it('Kopitiam Singlet', 'The classic uncle singlet. Shiok.', null, P => { shell(P, cloth('ribbed', '#ffffff', '#ecece6', '', 12, 1), .75, 1.05); for (const s of [-1, 1]) P.add(Box(.05, .18, .02), soft('#ffffff'), s * .13, .95, .33, P.body).rotation.x = -.35; }),
    it('Denim Jacket', 'Classic blue jacket with golden stitching.', null, P => { shell(P, cloth('denim', '#4a72b0', '#3a5a90', '#5a82c0', 2, 2), .5, 1.3); for (const s of [-1, 1]) { const c = P.add(Cone(.09, .16, 3), cloth('denim', '#4a72b0', '#3a5a90', '#5a82c0'), s * .08, .98, .29, P.body); c.rotation.set(PI + .4, 0, s * .6); c.scale.z = .3; } P.add(Box(.012, .36, .012), std('#2a4070'), 0, .77, .41, P.body).rotation.x = -.12; for (let i = 0; i < 3; i++) P.add(S(.016), gold(), .03, .9 - i * .1, .4 - i * .01, P.body); }),
    it('Kebaya Blouse', 'Peranakan kebaya with embroidered flowers and brooches.', null, P => { const m = cloth('flowers', '#fff0f4', '#ff8fbc', '#8fd3a0', 3, 2); m.transparent = true; m.opacity = .93; shell(P, m, .5, 1.35); for (let i = 0; i < 3; i++) { const b = P.add(S(.028, 14, 10), gold(), 0, .9 - i * .11, .4 - i * .012, P.body); b.scale.z = .5; } }),
    it('Sailor Top', 'White top with a navy collar and red bow.', null, P => { shell(P, soft('#ffffff'), .5, 1.25); const c = P.add(new THREE.SphereGeometry(.45, 30, 8, PI * .1, PI * 1.8, .45, .35), soft('#2f4a8a'), 0, .62, 0, P.body); c.scale.set(1, 1.02, .94); c.rotation.y = PI; c.material.side = THREE.DoubleSide; for (const k of [-1, 1]) { const b = P.add(Cone(.045, .08, 8), soft('#e8343c'), k * .04, .93, .36, P.body); b.rotation.z = k * PI / 2; } }),
    it('Star Jersey', 'Team kitty jersey with a big star. Stars follow you.', 'stars', P => { shell(P, cloth('vstripes', '#3a7af0', '#5a90ff', '', 4, 1), .5, 1.25); const s = P.add(starGeo(.1, .015), glow('#ffd84a', .5), 0, .74, .395, P.body); s.rotation.x = -.15; }),
    it('Love Sweater', 'Pink knit covered in hearts. Hearts float after you.', 'hearts', P => { shell(P, cloth('hearts', '#ffb8cf', '#ff4f7f', '', 3, 2), .5, 1.3); const h = P.add(Tor(.41, .035, PI * 2, 8, 40), soft('#ff7fa6'), 0, .5, 0, P.body); h.rotation.x = PI / 2; h.scale.set(1, .93, 1); }),
    it('Galaxy Hoodie', 'Swirling galaxy print. Sparkles everywhere.', 'sparkle', P => { const m = cloth('galaxy', '#2a2060', '#8a5ae0', '#3a8ae0', 1, 1); m.emissive = new THREE.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = .25; shell(P, m, .45, 1.35); const hd = P.add(Tor(.25, .08, PI, 10, 20), m, 0, 1.0, -.2, P.body); hd.rotation.set(-.3, 0, 0); const pk = P.add(Box(.22, .1, .02), m, 0, .58, .39, P.body); pk.rotation.x = .25; }),
  ],
  pp: [
    it('Denim Shorts', 'Everyday denim shorts with turn-ups.', null, P => { const m = cloth('denim', '#4a72b0', '#3a5a90', '#5a82c0', 2, 1); shell(P, m, 1.55, 1.0); legTubes(P, m); for (const l of P.legs) { const c = P.add(Tor(.138, .02, PI * 2, 6, 24), soft('#7a9ad0'), 0, -.09, .02, l); c.rotation.x = PI / 2; } }),
    it('Tutu Skirt', 'Three layers of pink tulle. Twirl!', null, P => { for (let i = 0; i < 3; i++) { const m = new THREE.MeshStandardMaterial({ color: ['#ffb8d6', '#ffc8e0', '#ffd8ea'][i], transparent: true, opacity: .8, roughness: .7, side: THREE.DoubleSide }); skirt(P, m, .6 - i * .03, .42 - i * .05, .43, .62 - i * .02, .06); } }),
    it('Plaid Skirt', 'Red tartan skirt. Very preppy.', null, P => skirt(P, cloth('plaid', '#c8283c', '#1e2a5a', '#ffe066', 3, 1), .62, .3, .43, .56)),
    it('Batik Sarong', 'Hand-drawn batik wrap, tied at the side.', null, P => { skirt(P, cloth('batik', '#2a6a8a', '#ffd06a', '#e86a3a', 3, 1), .62, .12, .43, .5); P.add(S(.05, 12, 10), soft('#2a6a8a'), .38, .52, .14, P.body); }),
    it('Cargo Shorts', 'So many pockets for snacks.', null, P => { const m = soft('#b9a272'); shell(P, m, 1.55, 1.0); legTubes(P, m, .15); for (const [i, l] of P.legs.entries()) P.add(Box(.08, .07, .03), soft('#a38c60'), (i ? 1 : -1) * .1, -.03, .08, l); }),
    it('Polka Bloomers', 'Puffy bloomers with frills.', null, P => { const m = cloth('dots', '#ffffff', '#ff5c7c', '', 3, 2); shell(P, m, 1.5, 1.1, .45); for (const l of P.legs) { const f = P.add(Tor(.14, .03, PI * 2, 8, 24), soft('#ffffff'), 0, -.07, .02, l); f.rotation.x = PI / 2; } }),
    it('School Pleated Skirt', 'Navy pleats, ready for class.', null, P => skirt(P, soft('#2a3a6a'), .62, .3, .43, .55, .05)),
    it('Rainbow Tutu', 'Layers of rainbow tulle. Leaves a rainbow trail.', 'rainbow', P => { const cs = ['#ff8fa3', '#ffd07a', '#9be58a', '#8fd0ff', '#b9a0ff']; cs.forEach((c, i) => skirt(P, new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: .82, roughness: .7, side: THREE.DoubleSide }), .6 - i * .015, .44 - i * .03, .43, .64 - i * .015, .07)); }),
    it('Sparkle Skirt', 'Shimmering sequins. Sparkles everywhere you go.', 'sparkle', P => { const m = std('#ffffff', { map: pat('sequin', '#f0c0e8', '#ff8fd0', '#b070c0'), metalness: .6, roughness: .25 }); m.map.repeat.set(4, 2); skirt(P, m, .62, .32, .43, .56); }),
    it('Petal Skirt', 'A skirt of soft petals. Petals drift behind you.', 'petals', P => { const cs = ['#ffc2d6', '#ffd6e6', '#ff9fc0']; for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) { const a = (i + row * .5) / 12 * PI * 2, r = .45 + row * .04; const p = P.add(S(.11, 14, 10), soft(cs[(i + row) % 3]), Math.sin(a) * r * .95, .5 - row * .1, Math.cos(a) * r * .88, P.body); p.scale.set(.6, 1, .18); p.rotation.set(-.3, a, 0); } }),
  ],
  pn: [
    it('Pearl Necklace', 'A string of creamy pearls.', null, P => { const m = std('#fff8ee', { roughness: .15, metalness: .2 }); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2, [x, y, z] = neckPt(a); P.add(S(.026, 10, 8), m, x, y, z, P.body); } }),
    it('Golden Fish Pendant', 'Your lucky fish on a gold chain. Fish swim around you.', 'fish', P => { necklaceRing(P, gold()); const f = goldFish(.04); f.g.rotation.y = PI / 2; pendantAt(P, f.g, .85, .35); }),
    it('Heart Locket', 'A golden heart locket. Hearts float after you.', 'hearts', P => { necklaceRing(P, gold()); pendantAt(P, new THREE.Mesh(heartGeo(.05, .025), std('#ff6f9c', { metalness: .5, roughness: .25 })), .84, .35); }),
    it('Star Pendant', 'A bright star on a silver chain.', null, P => { necklaceRing(P, silver()); pendantAt(P, new THREE.Mesh(starGeo(.055, .015), glow('#ffd84a', .45)), .84, .35); }),
    it('Gold Medal', 'Champion of the escape rooms!', null, P => { for (const s of [-1, 1]) { const r = P.add(Box(.05, .2, .01), soft(s < 0 ? '#3a7af0' : '#e8343c'), s * .045, .93, .34, P.body); r.rotation.set(-.35, 0, s * .35); } const d = P.add(Cyl(.06, .06, .015, 28), gold(), 0, .82, .37, P.body); d.rotation.x = PI / 2 - .2; P.add(starGeo(.03, .006), std('#fff3b0', { metalness: .4 }), 0, .82, .382, P.body).rotation.x = -.2; }),
    it('Seashell Necklace', 'Shells collected from East Coast beach.', null, P => { necklaceRing(P, std('#c9a57a', { roughness: .8 }), .31, .006); const cs = ['#fff0e0', '#ffd8d0', '#f8e6c8']; for (let i = -2; i <= 2; i++) { const a = i * .3, [x, y, z] = neckPt(a), sh = P.add(Cone(.045, .07, 10), soft(cs[(i + 2) % 3]), x, y - .03, z + .01, P.body); sh.rotation.set(PI, 0, -a * .6); sh.scale.z = .5; } }),
    it('Flower Lei', 'A ring of tropical flowers. Petals drift behind you.', 'petals', P => { const cs = ['#ff6f91', '#ffd23a', '#ff9f5a', '#ffffff', '#c45ad6']; for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2, [x, y, z] = neckPt(a, .1); const f = new THREE.Group(); f.position.set(x, y, z); f.lookAt(x * 3, y, z * 3); P.body.add(f); for (let k = 0; k < 5; k++) { const an = k / 5 * PI * 2; const p = P.add(S(.03, 8, 6), soft(cs[i % 5]), Math.cos(an) * .03, Math.sin(an) * .03, 0, f); p.scale.set(1, 1, .4); } P.add(S(.014, 8, 6), std('#ffe36a'), 0, 0, .01, f); } }),
    it('Candy Necklace', 'Stretchy necklace of sweets. Nom.', null, P => { const cs = ['#ff8fbc', '#7fd3ff', '#ffe066', '#9be58a', '#c9a6f7']; for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, [x, y, z] = neckPt(a); const c = P.add(Cyl(.02, .02, .025, 12), soft(cs[i % 5]), x, y, z, P.body); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, -Math.sin(a))); } }),
    it('Moon Charm', 'A glowing crescent moon on a silver chain.', null, P => { necklaceRing(P, silver()); pendantAt(P, new THREE.Mesh(moonGeo(.05, .015), glow('#fff3a8', .6)), .84, .35); }),
    it('Paw Charm', 'A rose gold paw print. Very kitty.', null, P => { const m = rose(); necklaceRing(P, m); const g = new THREE.Group(); pendantAt(P, g, .84, .35); const b = P.add(S(.03, 14, 10), m, 0, -.01, 0, g); b.scale.set(1.2, 1, .5); for (const [x, y] of [[-.035, .03], [-.012, .045], [.012, .045], [.035, .03]]) P.add(S(.013, 10, 8), m, x, y, 0, g).scale.z = .5; }),
  ],
  pr: [
    it('Gold Hoops', 'Big shiny gold hoops.', null, P => { for (const { a } of earAnchors(P)) { const h = P.add(Tor(.05, .008, PI * 2, 8, 28), gold(), 0, -.05, 0, a); h.rotation.y = PI / 2; } }),
    it('Pearl Drops', 'Tiny gold studs with pearl drops.', null, P => { for (const { a } of earAnchors(P)) { P.add(S(.012), gold(), 0, 0, 0, a); P.add(Cyl(.003, .003, .04, 6), gold(), 0, -.02, 0, a); P.add(S(.024, 14, 10), std('#fff8ee', { roughness: .15 }), 0, -.055, 0, a); } }),
    it('Cherry Earrings', 'A pair of red cherries on each ear.', null, P => { for (const { a } of earAnchors(P)) { P.add(Cyl(.004, .004, .06, 6), std('#4a8a30'), 0, -.03, 0, a); for (const k of [-1, 1]) P.add(S(.025, 14, 10), std('#e8243c', { roughness: .2 }), k * .022, -.07, 0, a); } }),
    it('Star Dangles', 'Dangling gold stars. Stars twinkle around you.', 'stars', P => { for (const { a, s } of earAnchors(P)) { P.add(Cyl(.003, .003, .05, 6), gold(), 0, -.025, 0, a); const st = P.add(starGeo(.035, .01), glow('#ffd84a', .5), 0, -.075, 0, a); st.rotation.y = s * PI / 2; } }),
    it('Heart Dangles', 'Pink heart earrings. Hearts float after you.', 'hearts', P => { for (const { a, s } of earAnchors(P)) { P.add(Cyl(.003, .003, .05, 6), gold(), 0, -.025, 0, a); const h = P.add(heartGeo(.03, .014), std('#ff5c96', { roughness: .25 }), 0, -.075, 0, a); h.rotation.y = s * PI / 2; } }),
    it('Tiny Bells', 'Ring-a-ding little bells.', null, P => { for (const { a } of earAnchors(P)) { P.add(S(.03, 14, 10), gold(), 0, -.045, 0, a); P.add(Box(.04, .004, .01), std('#6a4a10'), 0, -.055, .02, a); } }),
    it('Moon Studs', 'Little silver crescent moons.', null, P => { for (const { a, s } of earAnchors(P)) { const m = P.add(moonGeo(.03, .01), silver(), 0, -.02, 0, a); m.rotation.y = s * PI / 2; } }),
    it('Feather Earrings', 'Long teal feathers that sway.', null, P => { for (const { a, s } of earAnchors(P)) { P.add(Cyl(.003, .003, .03, 6), silver(), 0, -.015, 0, a); const f = P.add(S(.03, 12, 10), soft('#2fb3a6'), 0, -.1, 0, a); f.scale.set(.25, 2.4, 1); const t = P.add(S(.02, 10, 8), soft('#ffd84a'), 0, -.16, 0, a); t.scale.set(.3, 1.4, .8); } }),
    it('Fishy Earrings', 'A tiny golden fish on each ear.', null, P => { for (const { a, s } of earAnchors(P)) { const f = goldFish(.016, a); f.g.position.set(0, -.05, 0); f.g.rotation.z = -PI / 2; } }),
    it('Crystal Drops', 'Clear crystal drops. Sparkles follow you.', 'sparkle', P => { for (const { a } of earAnchors(P)) { P.add(S(.01), silver(), 0, 0, 0, a); const c = P.add(new THREE.OctahedronGeometry(.035), new THREE.MeshStandardMaterial({ color: '#cfefff', transparent: true, opacity: .8, roughness: .02, metalness: .3, emissive: '#8fd8ff', emissiveIntensity: .4 }), 0, -.06, 0, a); c.scale.y = 1.6; } }),
  ],
  // rides are not worn: they live in the Rides tab of the Wonder Vault and you hop on them in the world
  rs: DESIGNS.map(d => ({ name: d.name, desc: d.desc + ' Ride it anywhere, and down the roads between all of Singapore.', vibe: d.vibe, tag: d.tag, fx: null, ride: true, gacha: !!d.gacha, price: 5000, build: null })),
};
export const RIDE_ID = 'rs1';
export const RIDE_IDS = ITEMS.rs.map((_, i) => 'rs' + (i + 1));
export const SIZES = Object.fromEntries(SLOT_KEYS.map(k => [k, ITEMS[k].length + 1]));
export const itemId = (k, i) => k + i; // i is 1-based
export const itemOf = id => { const k = String(id).slice(0, 2), i = parseInt(String(id).slice(2), 10); const L = ITEMS[k]; return L && i >= 1 && i <= L.length ? Object.assign({ id: k + i, k, i }, L[i - 1], { price: L[i - 1].price || (L[i - 1].fx ? PRICE.fx : PRICE.plain) }) : null; };
export const fxOf = L => { const out = []; for (const k of SLOT_KEYS) { const i = L[k] | 0; if (i && ITEMS[k][i - 1] && ITEMS[k][i - 1].fx && !out.includes(ITEMS[k][i - 1].fx)) out.push(ITEMS[k][i - 1].fx); } return out.slice(0, 2); };

// dress a kitty with every premium item in its look; returns animation updaters
export function dress(P, L) {
  const ups = []; P.upd = f => ups.push(f);
  for (const k of SLOT_KEYS) { const i = L[k] | 0; const item = i && ITEMS[k][i - 1]; if (!item) continue; try { item.build(P); } catch (e) { console.error('wardrobe', k, i, e); } }
  return ups;
}
