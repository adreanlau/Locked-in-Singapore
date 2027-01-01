// Realistic trees: bark-textured trunks and limbs, canopies built from many leaf cards (painted leaf
// clusters with see-through edges, lit as one soft round mass), and coconut palms with curved trunks and
// arching, V-folded fronds. Every tree shares a few materials so the zone can merge them into a handful of
// draw calls (batchStatic) afterwards.
import { THREE, CTX, PI, M, mkRng } from './core.js';

const C = {};
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = CTX.renderer ? Math.min(8, CTX.renderer.capabilities.getMaxAnisotropy()) : 4; return t; };
const keep = m => { m.userData.keep = m.userData.fade = true; return m; }; // (fade: see-through when it hangs in front of the camera, snow.js)
let s0 = 11; const r = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
const mix = (a, b, k) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.substr(1 + i, 2), 16) * (1 - k) + parseInt(b.substr(1 + i, 2), 16) * k).toString(16).padStart(2, '0')).join('');

/* ---------- painted textures ---------- */
function barkCanvas() {
  s0 = 21; const [c, g] = cv(256, 512); g.fillStyle = '#7a6552'; g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '40,28,18' : '170,150,128'},${.08 + r() * .12})`; g.fillRect(r() * 256, r() * 512, 2 + r() * 5, 6 + r() * 26); }
  // long vertical fissures with lit edges
  for (let i = 0; i < 34; i++) { let x = r() * 256; const y0 = r() * 512, len = 80 + r() * 260; g.lineWidth = 2 + r() * 3.5;
    g.strokeStyle = 'rgba(35,24,15,.55)'; g.beginPath(); g.moveTo(x, y0); for (let y = y0; y < y0 + len; y += 14) { x += (r() - .5) * 7; g.lineTo(x, y); } g.stroke();
    g.strokeStyle = 'rgba(205,188,165,.25)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 3, y0); g.lineTo(x + 3 + (r() - .5) * 6, y0 + len); g.stroke(); }
  // pale lichen patches
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${170 + r() * 40},${185 + r() * 30},${150 + r() * 30},${.18 + r() * .2})`; g.beginPath(); g.ellipse(r() * 256, r() * 512, 4 + r() * 12, 3 + r() * 9, r() * 3, 0, 7); g.fill(); }
  return c;
}
function palmTrunkCanvas() {
  s0 = 31; const [c, g] = cv(128, 256); const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, '#8a7458'); gr.addColorStop(.5, '#a8916f'); gr.addColorStop(1, '#8a7458'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 16) { // leaf-scar rings: a dark groove with a pale lip above it
    g.fillStyle = 'rgba(60,44,28,.55)'; g.fillRect(0, y + 11, 128, 3); g.fillStyle = 'rgba(220,200,170,.35)'; g.fillRect(0, y + 9, 128, 2);
    for (let x = (y / 16 % 2) * 16; x < 128; x += 32) { g.fillStyle = 'rgba(70,52,34,.3)'; g.beginPath(); g.moveTo(x, y + 11); g.lineTo(x + 16, y + 2); g.lineTo(x + 32, y + 11); g.fill(); } }
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${r() < .5 ? '50,36,22' : '200,180,150'},${.1 + r() * .12})`; g.fillRect(r() * 128, r() * 256, 1 + r() * 2, 1 + r() * 3); }
  return c;
}
// one palm frond seen from above: the base is at the bottom (v=0), the tip at the top
function frondCanvas(dry) {
  s0 = dry ? 43 : 41; const [c, g] = cv(128, 512); const W = 128, H = 512;
  const cols = dry ? ['#b59a5e', '#a1874f', '#c9b277', '#8f7a48'] : ['#3d7d2c', '#4e9334', '#62a83e', '#357026', '#7bbd4f'];
  for (let i = 0; i < 64; i++) { const t = i / 64, y = H - 30 - t * (H - 50), env = Math.sin(Math.min(1, t * 1.15 + .05) * PI) ** .55 * (1 - t * .25), L = 58 * env;
    for (const sd of [-1, 1]) { const ln = L * (.85 + r() * .25), droop = 8 + t * 18; g.fillStyle = cols[(r() * cols.length) | 0];
      g.beginPath(); g.moveTo(W / 2, y + 3); g.quadraticCurveTo(W / 2 + sd * ln * .55, y - droop * .45 - 3, W / 2 + sd * ln, y - droop); g.quadraticCurveTo(W / 2 + sd * ln * .5, y - droop * .45 + 4, W / 2, y + 7); g.fill();
      g.strokeStyle = 'rgba(255,255,220,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(W / 2, y + 4); g.quadraticCurveTo(W / 2 + sd * ln * .55, y - droop * .45, W / 2 + sd * ln * .95, y - droop); g.stroke(); } }
  g.strokeStyle = dry ? '#d8c08a' : '#c9cf7a'; g.lineWidth = 5; g.beginPath(); g.moveTo(W / 2, H); g.lineTo(W / 2, 14); g.stroke();
  g.strokeStyle = dry ? '#e8d6a8' : '#e2e6a0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 - 1, H); g.lineTo(W / 2 - 1, 14); g.stroke();
  return c;
}
// a round cluster of small leaves (and blossoms) with ragged see-through edges
function leafCanvas(pal, seed, bg) {
  s0 = seed; const [c, g] = cv(256, 256); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 256, 256); }
  for (let i = 0; i < 420; i++) {
    const a = r() * PI * 2, d = Math.sqrt(r()) * (bg ? 160 : 108), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .92, k = d / 108;
    const col = pal[(r() * pal.length) | 0], dark = .32 * k * r() + (y > 150 ? .12 : 0);
    g.save(); g.translate(x, y); g.rotate(r() * PI * 2); const L = 9 + r() * 9, w = L * (.38 + r() * .16);
    g.fillStyle = mix(col, '#10200a', dark); g.beginPath(); g.ellipse(0, 0, L, w, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,230,.16)'; g.beginPath(); g.ellipse(-L * .2, -w * .25, L * .55, w * .35, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,40,10,.25)'; g.lineWidth = .8; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore();
  }
  return c;
}
function mats() {
  if (C.bark) return C;
  C.bark = keep(M('#ffffff', { map: tex(barkCanvas(), 2, 2), roughness: .95 }));
  C.ptrunk = keep(M('#ffffff', { map: tex(palmTrunkCanvas(), 1, 6), roughness: .9 }));
  const fm = c => keep(new THREE.MeshStandardMaterial({ map: tex(c), alphaTest: .42, side: THREE.DoubleSide, roughness: .62 }));
  C.frond = fm(frondCanvas(false)); C.dry = fm(frondCanvas(true));
  C.nut = keep(M('#6f5a2a', { roughness: .6 })); C.nutG = keep(M('#7c8a2e', { roughness: .55 }));
  C.husk = keep(M('#8c7448', { roughness: 1 }));
  const lm = (pal, seed) => keep(new THREE.MeshStandardMaterial({ map: tex(leafCanvas(pal, seed)), alphaTest: .4, roughness: .78 }));
  C.leaf = {
    green: lm(['#3f7d2a', '#4f8f32', '#66a83c', '#7fbd4a', '#2f6a24', '#93c95c'], 51),
    lime: lm(['#5f9e2e', '#79b83c', '#93cc4a', '#a8d660', '#4c8a28'], 52),
    pink: lm(['#f7a8c8', '#f48fb8', '#fbc6dc', '#e877a8', '#fde2ee', '#6fa83c'], 53),
    gold: lm(['#f4cf3a', '#f7dc6f', '#e8b828', '#fff0a0', '#6aa23a'], 54)
  };
  // the dense inside of a crown: the same leaves painted edge to edge on a shadowy background, a bit darker
  const cm = (pal, seed, bg) => { const t = tex(leafCanvas(pal, seed, bg), 3, 2); return keep(M('#c8d0c0', { map: t, roughness: .9 })); };
  C.core = { green: cm(['#3f7d2a', '#4f8f32', '#66a83c', '#2f6a24'], 61, '#24461a'), lime: cm(['#5f9e2e', '#79b83c', '#93cc4a'], 62, '#33581c'),
    pink: cm(['#f7a8c8', '#f48fb8', '#e877a8', '#6fa83c'], 63, '#9a4a6c'), gold: cm(['#f4cf3a', '#e8b828', '#6aa23a'], 64, '#8a6a1a') };
  return C;
}

/* ---------- geometry helpers ---------- */
const UP = new THREE.Vector3(0, 1, 0);
function limb(p, a, b, r0, r1, m) { // a tapered branch from a to b
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const geo = new THREE.CylinderGeometry(r1, r0, L, 7, 1, false); geo.translate(0, L / 2, 0);
  const o = new THREE.Mesh(geo, m); o.position.copy(a); o.quaternion.setFromUnitVectors(UP, d.normalize()); o.castShadow = o.receiveShadow = true; p.add(o); return o;
}
// crossed leaf cards around a canopy; normals point away from the canopy centre so the whole crown is
// lit like one soft ball, and both windings are emitted so the cards look solid from every side
function canopy(p, cx, cy, cz, rx, ry, rz, n, size, R, m) {
  const pos = [], nor = [], uv = [], idx = []; const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), nn = new THREE.Vector3();
  const corners = [[-.5, -.5, 0, 0], [.5, -.5, 1, 0], [.5, .5, 1, 1], [-.5, .5, 0, 1]];
  for (let i = 0; i < n; i++) {
    const u = R(), th = R() * PI * 2, ph = Math.acos(1 - 1.6 * u), d = .45 + R() * .55;
    const lx = Math.sin(ph) * Math.cos(th) * rx * d, ly = Math.cos(ph) * ry * d, lz = Math.sin(ph) * Math.sin(th) * rz * d, sz = size * (.75 + R() * .5);
    for (let k = 0; k < 2; k++) {
      e.set(R() * PI, R() * PI, R() * PI); q.setFromEuler(e); const b = pos.length / 3;
      for (const [a, c, s, t] of corners) { v.set(a * sz, c * sz, 0).applyQuaternion(q); const x = lx + v.x, y = ly + v.y, z = lz + v.z; pos.push(cx + x, cy + y, cz + z);
        nn.set(x / rx, y / ry * 1.2 + .25, z / rz).normalize(); nor.push(nn.x, nn.y, nn.z); uv.push(s, t); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; p.add(o); return o;
}

/* ---------- trees ---------- */
// kind: 'rain' (wide umbrella rain tree), 'round' (compact shade tree), 'tall' (slim column)
// leaf: 'green' | 'lime' | 'pink' (trumpet tree in bloom) | 'gold' (yellow flame)
export function leafyTree(x, z, s = 1, R = Math.random, o = {}, parent) {
  const K = mats(), kind = o.kind || 'round', leaf = o.leaf || 'green';
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * PI * 2; g.userData.leafy = true; (parent || CTX.g).add(g);
  const H = (kind === 'rain' ? 2.6 : kind === 'tall' ? 3.6 : 2.3) * s, tr = (kind === 'rain' ? .34 : .26) * s;
  const lean = new THREE.Vector3((R() - .5) * .3 * s, H, (R() - .5) * .3 * s);
  // flared base + trunk
  const base = new THREE.Mesh(new THREE.CylinderGeometry(tr * 1.05, tr * 1.6, .5 * s, 9), K.bark); base.position.y = .25 * s; base.castShadow = base.receiveShadow = true; g.add(base);
  limb(g, new THREE.Vector3(0, .3 * s, 0), lean, tr * 1.05, tr * .78, K.bark);
  // canopy shape
  const spread = kind === 'rain' ? 3.6 : kind === 'tall' ? 1.7 : 2.4, ry = kind === 'rain' ? 1.35 : kind === 'tall' ? 2.6 : 1.8, cy = H + ry * (kind === 'rain' ? .75 : .7) * s;
  // main limbs out to the crown
  const nb = kind === 'tall' ? 3 : 4 + (R() * 2 | 0);
  for (let i = 0; i < nb; i++) { const a = i / nb * PI * 2 + R() * .6, rr = spread * (.45 + R() * .25) * s; const end = new THREE.Vector3(lean.x + Math.cos(a) * rr, cy - ry * s * (.15 + R() * .3), lean.z + Math.sin(a) * rr);
    const mid = new THREE.Vector3().lerpVectors(lean, end, .5); mid.y += .25 * s; limb(g, lean, mid, tr * .7, tr * .42, K.bark); limb(g, mid, end, tr * .42, tr * .16, K.bark); }
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), K.core[leaf]); core.position.set(lean.x, cy, lean.z); core.scale.set(spread * .62 * s, ry * .62 * s, spread * .62 * s); core.castShadow = true; g.add(core);
  const n = Math.round((kind === 'rain' ? 44 : kind === 'tall' ? 32 : 30) * (CTX.q === 'high' ? 1 : .8));
  canopy(g, lean.x, cy, lean.z, spread * s, ry * s, spread * s, n, 2.1 * s, mkRng(R() * 1e9), K.leaf[leaf]); // its own dice: the leaf count depends on the graphics setting, and the rest of the town must not
  return g;
}
export function palmTree(x, z, s = 1, R = Math.random, parent) {
  const K = mats(); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = R() * PI * 2; (parent || CTX.g).add(g);
  const H = (6.2 + R() * 1.6) * s, lean = (.12 + R() * .3) * H, rb = .2 * s, rt = .14 * s;
  // trunk: an open cylinder bent into a gentle curve, a little swollen at the foot
  const tg = new THREE.CylinderGeometry(rt, rb, H, 10, 14, true); const pa = tg.attributes.position;
  for (let i = 0; i < pa.count; i++) { const t = (pa.getY(i) + H / 2) / H, sw = 1 + Math.max(0, .14 - t) * 4; pa.setX(i, pa.getX(i) * sw + lean * t * t); pa.setZ(i, pa.getZ(i) * sw); pa.setY(i, t * H); }
  tg.computeVertexNormals(); const trunk = new THREE.Mesh(tg, K.ptrunk); trunk.castShadow = trunk.receiveShadow = true; g.add(trunk);
  const top = new THREE.Vector3(lean, H, 0);
  const husk = new THREE.Mesh(new THREE.SphereGeometry(rt * 1.9, 10, 8), K.husk); husk.position.copy(top); husk.scale.y = 1.3; g.add(husk);
  for (let i = 0; i < 4 + (R() * 3 | 0); i++) { const a = R() * PI * 2; const nut = new THREE.Mesh(new THREE.SphereGeometry(.13 * s, 9, 7), R() < .5 ? K.nut : K.nutG); nut.position.set(top.x + Math.cos(a) * .2 * s, top.y - .22 * s - R() * .12 * s, Math.sin(a) * .2 * s); nut.scale.y = 1.15; nut.castShadow = true; g.add(nut); }
  // fronds: arching ribbons, folded into a shallow V along the midrib, drooping more toward the tip
  const nf = 12 + (R() * 4 | 0);
  for (let f = 0; f < nf; f++) {
    const dry = f >= nf - 2, yaw = f / nf * PI * 2 + R() * .35, L = (dry ? 2.6 : 3.2 + R() * .7) * s, W = 1.25 * s, e0 = dry ? -.5 : .75 - (f % 3) * .32 + R() * .2, bend = dry ? 1.1 : 1.3 + R() * .5;
    const seg = 9, pos = [], uv = [], idx = []; let px = 0, py = 0;
    for (let i = 0; i <= seg; i++) { const t = i / seg, ang = e0 - bend * t * t, w = W * (.35 + .65 * Math.sin(Math.min(1, t * 1.2) * PI * .5)) * (1 - t * .35), fold = w * .28;
      if (i) { px += Math.cos(ang) * L / seg; py += Math.sin(ang) * L / seg; }
      pos.push(px, py - fold, -w / 2, px, py, 0, px, py - fold, w / 2); uv.push(0, t, .5, t, 1, t);
      if (i) { const b = (i - 1) * 3; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
    const fr = new THREE.Mesh(fg, dry ? K.dry : K.frond); fr.position.copy(top); fr.position.y -= .05 * s; fr.rotation.y = yaw; fr.castShadow = true; fr.receiveShadow = true; g.add(fr);
  }
  return g;
}
