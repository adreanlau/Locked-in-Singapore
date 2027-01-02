// The view across the bay from the Gardens: a real shore with a stone quay, a promenade and trees, Marina Bay Sands with its
// garden ship on top, the lotus museum, the two theatre domes, a row of shophouses, the Flyer and the city behind them.
// Everything is merged into a few meshes. Windows are painted in metres, so they are never stretched, whatever the building's size.
import * as THREE from 'three';
import { M, TX, mesh, mkRng } from './core.js';
import { kit, paint, paintSnow } from './poppiloo.js';
const PI = Math.PI, V3 = THREE.Vector3, LH = 1.5, FL = 3, CW = 3, LIGHT = 1.42; // LIGHT: the park sees the shaded side of everything here, so it is painted brighter. LH: the land stands this high above the water. FL x CW: one window, in metres
const K = m => (m.userData.keep = true, m);
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };

/* ---------- window walls: 8 windows wide, 16 floors high, white so each tower brings its own colour ---------- */
const N = 8, R = 16, S = 32;
const glassG = (g, y, h, a, b) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
const WALL = {
  // rounded windows in a painted wall
  dots: [(g, x, y) => { g.fillStyle = 'rgba(120,90,140,.16)'; g.beginPath(); g.roundRect(x + 6, y + 7, 20, 21, 6); g.fill(); g.fillStyle = glassG(g, y + 6, 20, '#dff2ff', '#9cc4ee'); g.beginPath(); g.roundRect(x + 7, y + 6, 18, 19, 5); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 9, y + 8, 4, 13); }, (g, x, y) => { g.beginPath(); g.roundRect(x + 7, y + 6, 18, 19, 5); g.fill(); }],
  // long bands of glass
  bands: [(g, x, y) => { g.fillStyle = glassG(g, y + 8, 18, '#d6edff', '#8fb9ea'); g.fillRect(x, y + 8, 32, 18); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 15, y + 8, 2, 18); g.fillStyle = 'rgba(110,90,140,.18)'; g.fillRect(x, y + 26, 32, 2); }, (g, x, y) => g.fillRect(x + 1, y + 9, 13, 16)],
  // tall glass between white fins
  fins: [(g, x, y) => { g.fillStyle = glassG(g, y, 32, '#cfe8ff', '#a4c8f2'); g.fillRect(x + 5, y, 22, 32); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + 5, y + 28, 22, 4); g.fillStyle = 'rgba(110,90,140,.14)'; g.fillRect(x + 27, y, 2, 32); }, (g, x, y) => g.fillRect(x + 6, y + 4, 20, 21)],
  // hotel balconies with plants on the edge
  hotel: [(g, x, y, r) => { g.fillStyle = glassG(g, y + 4, 21, '#b9d6f4', '#8fb0dd'); g.fillRect(x + 2, y + 4, 28, 21); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x + 15, y + 4, 2, 21); g.fillStyle = '#ffffff'; g.fillRect(x, y + 24, 32, 5); g.fillStyle = 'rgba(110,90,140,.2)'; g.fillRect(x, y + 29, 32, 3); if (r() < .62) { g.fillStyle = r() < .8 ? '#8fd69a' : '#ffb3cf'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + 4 + i * 6, y + 23, 3.4 + r() * 1.2, 0, 7); g.fill(); } } }, (g, x, y) => { g.fillRect(x + 3, y + 5, 12, 16); g.fillRect(x + 17, y + 5, 12, 16); }]
};
function wallMat(Z, kind, lit, seed) {
  const [day, on] = WALL[kind], a = cv(N * S, R * S, (g, w, h) => { const r = mkRng(seed); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 0; y < R; y++) for (let x = 0; x < N; x++) day(g, x * S, y * S, r); });
  const b = cv(N * S, R * S, (g, w, h) => { const r = mkRng(seed + 9); g.fillStyle = '#1b1530'; g.fillRect(0, 0, w, h); for (let y = 0; y < R; y++) for (let x = 0; x < N; x++) if (r() < lit) { const q = r(); g.fillStyle = q < .62 ? '#ffd993' : q < .86 ? '#fff1cf' : '#ffbfdc'; on(g, x * S, y * S); } });
  const m = K(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, map: TX(a), roughness: .62, emissive: '#ffffff', emissiveMap: TX(b), emissiveIntensity: 0 })); m.color.setScalar(LIGHT * .96); (Z.nightWin = Z.nightWin || []).push(m); return m;
}

/* ---------- walls with windows, many towers in one mesh ---------- */
function wallKit() {
  const pos = [], nor = [], uv = [], col = [], idx = [], c = new THREE.Color(), W = {
    // ring: [x, z, nx, nz, s] round the building (s = metres along the wall); y1 may be a number or a function of x and z
    ring(ring, y0, y1, h, sh = 0) { c.set(h); const o = pos.length / 3, len = ring[ring.length - 1][4], cols = Math.max(2, Math.round(len / CW)), top = typeof y1 === 'function' ? y1 : () => y1;
      for (const [x, z, nx, nz, s] of ring) { const t = top(x, z); for (const y of [y0, t]) { pos.push(x, y, z); nor.push(nx, 0, nz); uv.push((s / len * cols + sh) / N, ((y - y0) / FL + sh * 3) / R); col.push(c.r, c.g, c.b); } }
      for (let i = 0; i < ring.length - 1; i++) { const a = o + i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } return W; },
    // a wall that leans: rows of [y, z] and a width, looking along +z (or -z)
    lean(x, w, rows, h, dir = 1, sh = 0) { c.set(h); const o = pos.length / 3; rows.forEach(([y, z], i) => { const p = rows[Math.max(0, i - 1)], q = rows[Math.min(rows.length - 1, i + 1)], n = new V3(0, -(q[1] - p[1]), q[0] - p[0]).normalize(); for (const e of [-1, 1]) { pos.push(x + e * w / 2, y, z); nor.push(0, n.y * dir, n.z * dir); uv.push((Math.round(w / CW) * (e + 1) / 2 + sh) / N, y / FL / R); col.push(c.r, c.g, c.b); } });
      for (let i = 0; i < rows.length - 1; i++) { const a = o + i * 2; if (dir > 0) idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); else idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); } return W; },
    turn(from, x, y, z, ry) { const s = Math.sin(ry), k = Math.cos(ry); for (let i = from * 3; i < pos.length; i += 3) { const a = pos[i], b = pos[i + 2]; pos[i] = a * k + b * s + x; pos[i + 1] += y; pos[i + 2] = -a * s + b * k + z; const p = nor[i], q = nor[i + 2]; nor[i] = p * k + q * s; nor[i + 2] = -p * s + q * k; } return W; },
    get n() { return pos.length / 3; },
    mesh(m, g) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setIndex(idx); const o = mesh(q, m, 0, 0, 0, g); o.castShadow = false; return o; }
  }; return W;
}
// the outline of a building: a box with round corners (r), or a circle when r is half its size
function outline(w, d, r, seg = 5) {
  const p = [], a = w / 2 - r, b = d / 2 - r; for (const [cx, cz, t0] of [[a, b, 0], [-a, b, PI / 2], [-a, -b, PI], [a, -b, PI * 1.5]]) for (let i = 0; i <= seg; i++) { const t = t0 + i / seg * PI / 2; p.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r, Math.cos(t), Math.sin(t)]); }
  p.push(p[0].slice()); let s = 0; p.forEach((q, i) => { if (i) s += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); q.push(s); }); return p.reverse().map(q => (q[4] = s - q[4], q));
}
const plate = (ring, h) => { const s = new THREE.Shape(ring.slice(0, -1).map(q => new THREE.Vector2(q[0], -q[1]))), g = h ? new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }) : new THREE.ShapeGeometry(s); g.rotateX(-PI / 2); return g; };

// the far shore, from left to right: [x, z]
const SHORE = [[-330, -116], [-250, -120], [-190, -112], [-140, -108], [-96, -104], [-58, -110], [-30, -118], [-4, -121], [24, -113], [52, -106], [86, -107], [124, -116], [170, -119], [220, -112], [270, -117], [330, -114]];

export function addBayView(Z, { grass }) {
  const root = new THREE.Group(); root.userData.noCull = true; Z.group.add(root); const nw = Z.nightWin = Z.nightWin || [], rnd = mkRng(77), b = kit(), pm = paintSnow(.7); pm.color.setScalar(LIGHT); nw.push({ set emissiveIntensity(v) { pm.emissiveIntensity = v * .12; } });
  const still = o => (o.castShadow = false, o);
  const lampM = K(new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd58a', emissiveIntensity: 0, roughness: .5 })); lampM.color.multiplyScalar(LIGHT); nw.push({ set emissiveIntensity(v) { lampM.emissiveIntensity = v * 1.5; } }); const lb = kit();
  const neon = K(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: .5, emissive: '#ffffff', emissiveIntensity: 0 })); neon.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;'); }; neon.customProgramCacheKey = () => 'baylight'; nw.push({ set emissiveIntensity(v) { neon.emissiveIntensity = v * 1.1; } }); const nb = kit();
  const shop = K(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: .35, emissive: '#ffc978', emissiveIntensity: 0 })); shop.color.setScalar(LIGHT); nw.push({ set emissiveIntensity(v) { shop.emissiveIntensity = v * .75; } }); const sh = kit(); // shop windows, warm after dark

  /* ---------- the land ---------- */
  const line = new THREE.CatmullRomCurve3(SHORE.map(([x, z]) => new V3(x, 0, z))).getSpacedPoints(180).map(p => [p.x, p.z]), zAt = x => { let i = 1; while (i < line.length - 1 && line[i][0] < x) i++; const [a, c] = [line[i - 1], line[i]]; return a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0]); };
  const nrm = line.map((p, i) => { const a = line[Math.max(0, i - 1)], c = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; });
  const ribbon = (v0, y0, v1, y1, h) => { const p = [], n = [], ix = []; line.forEach(([x, z], i) => { const [nx, nz] = nrm[i]; p.push(x + nx * v0, y0, z + nz * v0, x + nx * v1, y1, z + nz * v1); const dy = y1 - y0, dv = v1 - v0, l = Math.hypot(dy, dv); for (let k = 0; k < 2; k++) n.push(nx * dy / l, -dv / l, nz * dy / l); if (i) { const a = i * 2; ix.push(a - 2, a, a - 1, a, a + 1, a - 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); b.add(g, h); };
  ribbon(.5, -.3, .5, .55, '#c3b3d6'); ribbon(.5, .55, .42, LH + .25, '#f6e6f2'); ribbon(.42, LH + .25, -.5, LH + .25, '#ffffff'); ribbon(-.5, LH + .25, -.5, LH, '#f0dcec'); // stone wall with a dark tide line and a white edge
  for (const [v0, v1, h] of [[-.5, -3.2, '#ffe3ee'], [-3.2, -4.2, '#ffc4da'], [-4.2, -7, '#ffe3ee'], [-7, -7.6, '#ffffff']]) ribbon(v0, LH + .03, v1, LH + .03, h); // the promenade
  { const s = new THREE.Shape(); line.forEach(([x, z], i) => { const X = x - nrm[i][0] * 7.3, Y = -(z - nrm[i][1] * 7.3); i ? s.lineTo(X, Y) : s.moveTo(X, Y); }); s.lineTo(330, 420); s.lineTo(-330, 420); const g = new THREE.ShapeGeometry(s), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .34, u.getY(i) * .34); g.rotateX(-PI / 2); still(mesh(g, grass, 0, LH, 0, root)).receiveShadow = false; }
  for (let x = -286; x <= 290; x += 12) { const z = zAt(x) - 1.6; b.cyl(.13, 4, '#f4e4f6', x, LH + 2, z, undefined, 6); lb.ball(.5, '#fff3d6', x, LH + 4.3, z, undefined, undefined, 10); }

  /* ---------- trees ---------- */
  const GR = ['#8fdc9a', '#a4e39a', '#7fd0a0', '#8fdc9a', '#ffb9d3', '#a4e39a'], tree = (x, z, s, far) => { const c = GR[Math.floor(rnd() * 6)], t = rnd() * 6; b.cyl(.34 * s, 2.6 * s, '#cfa287', x, LH + 1.3 * s, z, undefined, 6, .26 * s); b.ball(2 * s, c, x, LH + 3.9 * s, z, [1.1, .9, 1.1], undefined, far ? 8 : 10); for (let i = 0; i < (far ? 2 : 3); i++) { const a = t + i * 2.1; b.ball(1.3 * s, c, x + Math.cos(a) * 1.5 * s, LH + (3.3 + .3 * i) * s, z + Math.sin(a) * 1.5 * s, [1, .85, 1], undefined, far ? 6 : 8); } };
  const palm = (x, z, h, y = LH, s = 1) => { b.cyl(.2 * s, h, '#d8b090', x, y + h / 2, z, undefined, 6, .15 * s); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; b.ball(1, i % 2 ? '#86d492' : '#a0e09c', x + Math.cos(a) * 1.05 * s, y + h - .1 * s, z + Math.sin(a) * 1.05 * s, [1.25 * s, .16 * s, .42 * s], [0, -a, -.38], 8); } };
  const FREE = []; const free = (x, z, r) => FREE.every(([a, c, q]) => Math.hypot(a - x, c - z) > q + r);

  /* ---------- Marina Bay Sands ---------- */
  const mat = { hotel: wallMat(Z, 'hotel', .42, 3), dots: wallMat(Z, 'dots', .4, 5), bands: wallMat(Z, 'bands', .36, 7), fins: wallMat(Z, 'fins', .34, 11) }, W = { hotel: wallKit(), dots: wallKit(), bands: wallKit(), fins: wallKit() };
  { const X = 60, ZZ = -168, RY = -.26, H = 51, w = 18, g = new THREE.Matrix4().makeRotationY(RY).setPosition(X, LH, ZZ), n0 = W.hotel.n; FREE.push([X, ZZ, 50]);
    b.at(g); lb.at(g); nb.at(g); sh.at(g);
    const rows = f => Array.from({ length: 18 }, (_, i) => { const y = i / 17 * H; return [y, f(y)]; }), bell = y => 3.1 + 7.5 * Math.pow(Math.max(0, 1 - y / (H * .8)), 2.1), A = rows(bell), A2 = rows(y => bell(y) - 3.1), B2 = rows(y => .2 - 1.4 * Math.max(0, 1 - y / H)), B1 = rows(y => -3.1 - 1.4 * Math.max(0, 1 - y / H));
    // the white end walls of the two slabs, and the glass hall where they part at the bottom
    const side = (x, e, f, k, h) => { const p = [], n = [], ix = []; f.forEach(([y, z], i) => { p.push(x, y, z, x, y, k[i][1]); n.push(e, 0, 0, e, 0, 0); if (i) { const a = i * 2; if (e > 0) ix.push(a - 2, a - 1, a, a, a - 1, a + 1); else ix.push(a - 2, a, a - 1, a, a + 1, a - 1); } }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix); b.add(q, h); };
    for (const k of [-1, 0, 1]) { const x = k * 28, tint = ['#fff0f6', '#f6efff', '#eef6ff'][k + 1];
      W.hotel.lean(x, w, A, tint, 1, k + 1); W.hotel.lean(x, w, B1, tint, -1, k + 3); for (const e of [-1, 1]) { side(x + e * w / 2, e, A, A2, '#ffffff'); side(x + e * w / 2, e, B2, B1, '#ffffff'); side(x + e * (w / 2 - .5), e, A2, B2, '#b5d3f2'); }
      for (const e of [-1, 1]) { b.tube(A.filter((_, i) => i % 3 === 0 || i === 17).map(([y, z]) => [x + e * w / 2, y, z + .05]), .34, '#ffffff', 6); } // a white frame round each face
      b.box(w - 2, 3.4, 5, '#a9c8ec', x, H + 1.5, -.1); b.box(w + .6, .7, 7, '#ffffff', x, H + .2, -.1); }
    W.hotel.turn(n0, X, LH, ZZ, RY);
    // the garden ship on top: a hull with a pointed bow, a wooden deck, a pool, palms and parasols
    const Y = H + 6.2, x0 = -43, x1 = 54, NX = 56, NS = 12, half = x => { const u = (x - x0) / (x1 - x0); return 6.4 * Math.pow(Math.min(1, u / .16), .5) * Math.pow(Math.min(1, (1 - u) / .42), .72); }, mid = x => -3.2 * ((x - 4) / 50) ** 2, deep = x => { const u = (x - x0) / (x1 - x0); return 3.3 * Math.min(1, u / .1 + .35) * Math.min(1, (1 - u) / .3 + .18); }, lift = x => Math.max(0, (x - 26) / 28) ** 2 * 1.5;
    { const p = [], n = [], ix = []; for (let i = 0; i <= NX; i++) { const x = x0 + (x1 - x0) * i / NX, h = Math.max(.02, half(x)), d = deep(x); for (let j = 0; j <= NS; j++) { const t = j / NS * PI, c = Math.cos(t), s = Math.sin(t); p.push(x, Y + lift(x) - d * Math.pow(s, .75), mid(x) + h * c); const v = new V3(0, -s / d, c / h).normalize(); n.push(0, v.y, v.z); } }
      for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, c = a + NS + 1; ix.push(a, a + 1, c, c, a + 1, c + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix); b.add(q, '#fff4fa'); }
    const deck = (k0, k1, y, h, a = x0, c = x1) => { const p = [], n = [], ix = []; for (let i = 0; i <= NX; i++) { const x = a + (c - a) * i / NX, q = half(x); p.push(x, Y + lift(x) + y, mid(x) + q * k1, x, Y + lift(x) + y, mid(x) + q * k0); n.push(0, 1, 0, 0, 1, 0); if (i) { const o = i * 2; ix.push(o - 2, o, o - 1, o, o + 1, o - 1); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setIndex(ix); b.add(q, h); };
    deck(-1, 1, .02, '#f2d9c2'); deck(-.9, -.35, .1, '#7fdcf2', -34, 14); deck(-.2, .2, .1, '#9fe0a0', -36, 34);
    for (const e of [-1, 1]) { const rim = k => Array.from({ length: 24 }, (_, i) => { const x = x0 + .2 + (x1 - x0 - .4) * i / 23; return [x, Y + lift(x) + k, mid(x) + e * half(x)]; }); nb.tube(rim(-.25), .3, '#ff9fd0', 6, false, 90); b.tube(rim(.95), .12, '#ffffff', 5, false, 90); for (const [x, y, z] of rim(.5)) b.box(.12, .9, .12, '#ffffff', x, y, z); }
    for (let i = 0; i < 15; i++) { const x = -38 + i * 5.4, k = i % 3; if (k === 2) { b.ball(1.5, GR[i % 4], x, Y + lift(x) + 1.5, mid(x), [1.2, 1, 1], undefined, 10); b.ball(1, GR[(i + 1) % 4], x + 1.3, Y + lift(x) + 1.2, mid(x) + .5, undefined, undefined, 8); } else palm(x, mid(x) + (k ? .9 : -.9), 3.6 + (i % 2) * .8, Y + lift(x), 1.25); }
    for (let i = 0; i < 9; i++) { const x = -35 + i * 7.6, z = mid(x) + half(x) * .66; b.cyl(.08, 2, '#ffffff', x, Y + lift(x) + 1, z, undefined, 5); b.cone(1.25, .8, ['#ff9fc4', '#ffe08a', '#a6d8ff'][i % 3], x, Y + lift(x) + 2.2, z, undefined, undefined, 10); }
    b.cyl(3.2, 2.2, '#cfe6fb', 30, Y + lift(30) + 1.1, mid(30), undefined, 18); b.cyl(3.7, .5, '#ffffff', 30, Y + lift(30) + 2.4, mid(30), undefined, 18); // the lookout at the bow
    for (let i = 0; i < 16; i++) { const x = -36 + i * 5; lb.ball(.32, '#fff3d6', x, Y + lift(x) - deep(x) * .82, mid(x) + half(x) * .62, undefined, undefined, 8); }
    // the mall at its feet: a long hall with an arched glass roof
    b.box(92, 5, 9, '#fff6fb', 0, 2.5, 19); for (let i = 0; i < 22; i++) sh.box(3, 3.4, .3, i % 2 ? '#bfe0fb' : '#a9d2f6', -43 + i * 4.1, 2.3, 23.6); b.box(94, .6, 10.4, '#ffc4da', 0, 5.1, 19);
    { const q = new THREE.CylinderGeometry(4.6, 4.6, 88, 20, 1, false, 0, PI); q.rotateZ(PI / 2); sh.add(q, '#c4e4fb', 0, 5.2, 19, [0, 0, 0], [1, .75, 1]); for (let i = 0; i <= 11; i++) b.torus(4.7, .2, '#ffffff', -44 + i * 8, 5.2, 19, [0, PI / 2, 0], PI, [1, .75, 1], 5, 14); }
    b.at(null); lb.at(null); nb.at(null); sh.at(null); }

  /* ---------- the lotus museum on the waterfront ---------- */
  { const x = 20, z = -128; FREE.push([x, z, 13]); b.cyl(9.5, .5, '#ffffff', x, LH + .25, z, undefined, 30); b.cyl(8.8, .5, '#8fdcee', x, LH + .4, z, undefined, 30); b.cyl(2.4, 4, '#fff1f7', x, LH + 2.4, z, undefined, 18, 4.2);
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + .2, l = [8.2, 6.6, 7.4, 6, 7.8][i % 5], t = .62 - l * .01; b.ball(1, i % 2 ? '#ffffff' : '#fff2f8', x + Math.cos(a) * l * .62, LH + 3.6 + l * .46, z + Math.sin(a) * l * .62, [l * .78, 1.25, 1.9], [0, -a, t], 16); const c = Math.cos(t), s = Math.sin(t), e = l * 1.26; b.ball(.9, '#a9d2f6', x + Math.cos(a) * (l * .62 + l * .7 * c), LH + 3.6 + l * .46 + l * .7 * s, z + Math.sin(a) * (l * .62 + l * .7 * c), [.62, .62, .9], [0, -a, t], 10); } }

  /* ---------- the two spiky theatre domes ---------- */
  for (const [x, z, r] of [[-26, -137, 10], [-48, -131, 8.4]]) { FREE.push([x, z, r + 4]); b.cyl(r * 1.16, 1.6, '#ffffff', x, LH + .8, z, undefined, 30); b.ball(r, '#fbeed8', x, LH + 1.2, z, [1.12, .74, 1], undefined, 30);
    for (let j = 0; j < 6; j++) { const t = j / 6 * PI / 2 * .96 + .06, n = Math.round(22 * Math.cos(t)) + 2; for (let i = 0; i < n; i++) { const a = (i + (j % 2) / 2) / n * PI * 2, cx = Math.cos(a) * Math.cos(t), cy = Math.sin(t), cz = Math.sin(a) * Math.cos(t); b.cone(r * .105, r * .15, j % 2 ? '#fffaf0' : '#ffefd0', x + cx * r * 1.14, LH + 1.2 + cy * r * .77, z + cz * r * 1.02, [0, -a, t - PI / 2], undefined, 4); } } }

  /* ---------- shophouses along the promenade ---------- */
  const SH = ['#ffc4da', '#bfe3ff', '#fff0b0', '#c9f2d0', '#e2d0ff', '#ffd2b4'], ROOF = ['#ff9a86', '#ff8fb0', '#f2a07a'], gable = new THREE.ExtrudeGeometry(new THREE.Shape([[-5.2, -.2], [5.2, -.2], [0, 2.8]].map(q => new THREE.Vector2(...q))), { depth: 6.2, bevelEnabled: false }); gable.translate(0, 0, -3.1); gable.rotateY(PI / 2);
  for (const [xa, n] of [[108, 12], [-172, 9]]) for (let i = 0; i < n; i++) { const x = xa + i * 6.2, z = zAt(x) - 15, h = 7 + (i % 3) * .9, c = SH[(i * 5 + 2) % 6]; FREE.push([x, z, 5.5]); b.box(6, h, 9, c, x, LH + h / 2, z); b.add(gable, ROOF[i % 3], x, LH + h, z); b.box(6.3, .35, .5, '#ffffff', x, LH + h + 2.75, z); b.box(.3, 1.2, 9.4, '#ffffff', x - 3.1, LH + h + .3, z); b.box(6.2, .4, 1.4, '#ffffff', x, LH + 3.2, z + 4.9);
    for (const e of [-1, 0, 1]) { b.box(1.1, 2, .2, '#ffffff', x + e * 1.75, LH + 5.1, z + 4.52); ((i * 3 + e) % 4 ? sh : b).box(.8, 1.7, .24, '#9cc8ee', x + e * 1.75, LH + 5.1, z + 4.55); } sh.box(4.6, 2.3, .2, '#b9a6d6', x, LH + 1.2, z + 4.52); lb.ball(.28, '#fff3d6', x, LH + 2.7, z + 5.3, undefined, undefined, 8); }

  /* ---------- the city ---------- */
  const PAL = ['#ffd3e2', '#dccfff', '#cfe6ff', '#d2f3d8', '#fff0c4', '#ffdcc8', '#d5f2f0'];
  // [x, z, width, depth, floors, shape, windows, crown]
  const CITY = [
    [-268, -214, 18, 14, 12, 'box', 'dots', 'garden'], [-246, -236, 16, 16, 17, 'round', 'bands', 'dome'], [-222, -206, 18, 13, 10, 'box', 'bands', 'garden'], [-204, -240, 15, 15, 20, 'step', 'fins', 'spire'], [-182, -212, 17, 14, 13, 'slant', 'dots', ''], [-162, -238, 16, 14, 19, 'box', 'bands', 'ears'],
    [-140, -208, 15, 15, 14, 'round', 'fins', 'ring'], [-121, -236, 18, 15, 22, 'slant', 'fins', ''], [-98, -214, 16, 14, 12, 'box', 'dots', 'garden'], [-79, -240, 15, 15, 24, 'step', 'bands', 'spire'], [-60, -210, 16, 14, 16, 'box', 'fins', 'ears'], [-41, -238, 17, 17, 21, 'round', 'dots', 'dome'],
    [-22, -206, 15, 14, 14, 'slant', 'bands', ''], [-3, -234, 17, 15, 23, 'step', 'fins', 'spire'], [15, -214, 15, 13, 12, 'box', 'dots', 'garden'], [36, -246, 15, 15, 13, 'round', 'bands', 'dome'], [60, -250, 18, 14, 11, 'box', 'fins', 'garden'], [84, -248, 15, 15, 12, 'box', 'dots', 'garden'],
    [110, -226, 16, 14, 16, 'box', 'bands', 'ears'], [128, -206, 15, 15, 12, 'round', 'dots', 'ring'], [146, -238, 17, 15, 22, 'step', 'dots', 'spire'], [165, -210, 17, 13, 14, 'slant', 'fins', ''], [185, -236, 15, 15, 19, 'round', 'bands', 'dome'], [206, -208, 18, 14, 11, 'box', 'dots', 'garden'], [228, -238, 16, 15, 20, 'box', 'fins', 'ears'], [250, -212, 17, 14, 13, 'slant', 'bands', ''], [274, -232, 16, 16, 16, 'round', 'dots', 'dome']];
  CITY.forEach(([x, z, w, d, n, shape, win, crown], i) => { const k = W[win], h = n * FL, c = PAL[(i * 3 + 1) % 7], ry = (i % 3 - 1) * .12 - x * .0011, n0 = k.n, g = new THREE.Matrix4().makeRotationY(ry).setPosition(x, LH, z); FREE.push([x, z, Math.max(w, d) * .75]); b.at(g); nb.at(g);
    const wht = '#ffffff', cap = (o, y, t = .9, col = wht) => b.add(plate(o, t), col, 0, y, 0); let top = h, tw = w, td = d;
    b.add(plate(outline(w + 3, d + 3, shape === 'round' ? (Math.min(w, d) + 3) / 2 - .01 : 3), 4), '#fff4f9'); b.add(plate(outline(w + 3.8, d + 3.8, shape === 'round' ? (Math.min(w, d) + 3.8) / 2 - .01 : 3.2), .6), c, 0, 4, 0); // a low white base with a coloured edge
    if (shape === 'step') { const a = Math.round(n * .5) * FL, e = Math.round(n * .8) * FL; for (const [q, y0, y1] of [[1, 0, a], [.78, a, e], [.56, e, h]]) { const o = outline(w * q, d * q, 2.2); k.ring(o, y0, y1, c, i); cap(outline(w * q + .9, d * q + .9, 2.6), y1); tw = w * q; td = d * q; } }
    else if (shape === 'slant') { const o = outline(w, d, 1.6), f = X => h - (X + w / 2) / w * 9; k.ring(o, 0, f, c, i); const q = plate(outline(w + .8, d + .8, 2), .9), p = q.attributes.position; for (let j = 0; j < p.count; j++) p.setY(j, p.getY(j) + f(p.getX(j))); q.computeVertexNormals(); b.add(q, wht); top = h; }
    else { const o = outline(w, d, shape === 'round' ? Math.min(w, d) / 2 - .01 : 2.4, shape === 'round' ? 8 : 5); k.ring(o, 0, h, c, i); cap(outline(w + .9, d + .9, shape === 'round' ? (Math.min(w, d) + .9) / 2 - .01 : 2.8, shape === 'round' ? 8 : 5), h); }
    k.turn(n0, x, LH, z, ry); top += .9;
    if (crown === 'dome') { b.ball(Math.min(w, d) * .4, c, 0, top, 0, [1, .7, 1], undefined, 20); b.ball(.8, '#ffe08a', 0, top + Math.min(w, d) * .3, 0, undefined, undefined, 10); }
    if (crown === 'spire') { b.cyl(1.6, 3, wht, 0, top + 1.5, 0, undefined, 12, 1); b.cyl(.35, 9, wht, 0, top + 6, 0, undefined, 6, .12); nb.ball(.6, '#ffb0d0', 0, top + 10.6, 0, undefined, undefined, 10); }
    if (crown === 'ears') for (const e of [-1, 1]) { b.cone(3.2, 5.6, c, e * (w / 2 - 3.4), top + 2.6, 0, [0, 0, -e * .14], [1, 1, .6], 16); b.cone(1.9, 3.6, '#ff9fc4', e * (w / 2 - 3.4), top + 2.2, .95, [0, 0, -e * .14], [1, 1, .5], 14); }
    if (crown === 'ring') { nb.torus(Math.min(w, d) * .44, .35, '#9fd8ff', 0, top + 1.4, 0, [PI / 2, 0, 0], undefined, undefined, 6, 30); b.cyl(Math.min(w, d) * .3, 2, '#fff4f9', 0, top + 1, 0, undefined, 18); }
    if (crown === 'garden') for (let j = 0; j < 4; j++) b.ball(1.5, GR[(i + j) % 4], (j - 1.5) * w * .2, top + .8, (j % 2 - .5) * d * .3, [1.1, .9, 1], undefined, 8);
    b.at(null); nb.at(null); });

  /* ---------- the big wheel ---------- */
  const wheel = new THREE.Group(), fl = new THREE.Group(); { const HY = 35, RR = 26, NS = 28, x = -94, z = -138; fl.position.set(x, LH, z); fl.rotation.y = .4; root.add(fl); wheel.position.y = HY; fl.add(wheel); FREE.push([x, z, 24]);
    const wb = kit(), rb = kit(), sb = kit(), qb = kit(), st = '#f8f2ff'; for (const e of [-1.3, 1.3]) { rb.torus(RR, .42, '#a8e2ff', 0, 0, e, undefined, undefined, undefined, 8, 90); rb.torus(RR - 2.2, .16, '#ffb3d6', 0, 0, e, undefined, undefined, undefined, 5, 72); }
    wb.cyl(1.9, 3.8, '#ffffff', 0, 0, 0, [PI / 2, 0, 0], 20); wb.cyl(1.2, 4.3, '#ff9fc4', 0, 0, 0, [PI / 2, 0, 0], 16);
    for (let i = 0; i < NS; i++) { const a = i / NS * PI * 2, c = Math.cos(a), s = Math.sin(a), q = RR / 2 + .8; for (const e of [-1.3, 1.3]) wb.cyl(.09, RR - 1.6, st, c * q, s * q, e * .8, [0, 0, a - PI / 2], 4); wb.box(.24, .24, 2.6, st, c * RR, s * RR, 0);
      const t = (i + .5) / NS * PI * 2, r = RR + 1.7, px = Math.cos(t) * r, py = Math.sin(t) * r; wb.ball(1.25, PAL[i % 7], px, py, 0, [1, 1, 1.9], undefined, 12); wb.ball(1.1, '#c8ecff', px, py, 0, [1.2, .62, 1.72], undefined, 12); }
    const leg = (x0, z0, z1) => { const a = new V3(x0, 0, z0), d = new V3(0, HY, z1).sub(a), L = d.length(), q = new THREE.CylinderGeometry(.55, .85, L, 12); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize())); q.translate(a.x + d.x / 2, a.y + d.y / 2, a.z + d.z / 2); sb.add(q, st); }; for (const e of [-1, 1]) { leg(-12, e * 6.5, e * 2.6); leg(12, e * 6.5, e * 2.6); } sb.cyl(.7, 7.4, st, 0, HY, 0, [PI / 2, 0, 0], 12);
    sb.box(36, 5.4, 13, '#fff6fb', 0, 2.7, 0); for (let i = 0; i < 10; i++) qb.box(2.7, 3.2, .3, i % 2 ? '#bfe0fb' : '#a9d2f6', -15.3 + i * 3.4, 2.6, 6.5); sb.box(38, .7, 15, '#ffc4da', 0, 5.7, 0); sb.ball(1, '#ffe3ee', 0, 6, 0, [16, 2.2, 6.4], undefined, 24);
    still(wb.mesh(pm, wheel)); still(rb.mesh(neon, wheel)); still(sb.mesh(pm, fl)); still(qb.mesh(shop, fl)); Z.upd.push(dt => { wheel.rotation.z -= dt * .02; }); }

  /* ---------- green everywhere else ---------- */
  for (let x = -284; x < 288; x += 8.5) { const q = x + rnd() * 3, z = zAt(q) - 10.5 - rnd() * 2; if (free(q, z, 3)) { if (rnd() < .2) palm(q, z, 6 + rnd() * 2, LH, 1.9); else tree(q, z, .95 + rnd() * .4); FREE.push([q, z, 2.5]); } }
  for (let i = 0, n = 0; i < 500 && n < 74; i++) { const x = -285 + rnd() * 570, z = -135 - rnd() * 62; if (!free(x, z, 3.4) || z > zAt(x) - 12) continue; tree(x, z, 1.1 + rnd() * .6, z < -150); FREE.push([x, z, 3]); n++; }
  still(b.mesh(pm, root)); still(lb.mesh(lampM, root)); still(nb.mesh(neon, root)); still(sh.mesh(shop, root)); for (const k in W) W[k].mesh(mat[k], root);

  /* ---------- after dark the lights shine on the water ---------- */
  { const p = [], c = [], ix = [], C = new THREE.Color(), t = ['#ffb04a', '#ff7fb8', '#ffc766', '#ffa35c', '#c79bff']; for (let x = -250; x < 250; x += 6.5) { const X = x + rnd() * 4, z = zAt(X) + 1, w = .8 + rnd() * 1.6, l = 22 + rnd() * 24, o = p.length / 3; C.set(t[Math.floor(rnd() * 5)]); for (let i = 0; i <= 3; i++) for (const e of [-1, 0, 1]) { p.push(X + e * w, .42, z + l * i / 3); const f = e ? 0 : [.75, .5, .2, 0][i]; c.push(C.r, C.g, C.b, f); } for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const a = o + i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); const m = K(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })), o = new THREE.Mesh(g, m); o.visible = false; o.renderOrder = 3; root.add(o); nw.push({ set emissiveIntensity(v) { m.opacity = Math.min(.8, v * .7); o.visible = v > .04; } }); }
  return root;
}
