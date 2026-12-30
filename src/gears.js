// The gears: a wall machine with real, meshing gears. Slide any gear and they all turn. Bring the thing a note asks for
// (a planet, a zodiac animal, a dish, a sea friend: src/gearsets.js) under the pink marker, then pull the lever. The 3D machine is built here, and so is the close-up where you play it.
import * as THREE from 'three';
import { PI, M, mesh, box, cyl, sph, BRASS, glowSprite } from './core.js';
import { sfx } from './audio.js';

export const PLANETS = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
const INK = '#4a3a6a';

/* ---------- drawings ---------- */
// one planet with a little face, the same on the poster and on the gear
export function drawPlanet(g, i, x, y, r, face = true) {
  g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round';
  const ring = back => { g.save(); g.rotate(i === 6 ? 1.3 : -.32); g.lineWidth = r * (i === 6 ? .09 : .27); g.strokeStyle = i === 6 ? '#e9fbff' : '#f3dca6'; g.beginPath(); g.ellipse(0, 0, r * (i === 6 ? 1.36 : 1.62), r * (i === 6 ? .3 : .46), 0, back ? PI : 0, back ? PI * 2 : PI); g.stroke(); if (i === 5) { g.lineWidth = r * .05; g.strokeStyle = '#c79a55'; g.beginPath(); g.ellipse(0, 0, r * 1.62, r * .46, 0, back ? PI : 0, back ? PI * 2 : PI); g.stroke(); } g.restore(); };
  if (i === 5 || i === 6) ring(true);
  const C = [['#d3d0d8', '#a5a1b0'], ['#ffe7a8', '#eeb65e'], ['#7ccbff', '#3d8fe0'], ['#ff9a78', '#dc5a44'], ['#ffdcb8', '#e0a273'], ['#ffe6a6', '#dfb062'], ['#bff3f2', '#76cfd6'], ['#7f9dff', '#4460d8']][i];
  g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); const gr = g.createRadialGradient(-r * .4, -r * .45, r * .1, 0, 0, r * 1.15); gr.addColorStop(0, C[0]); gr.addColorStop(1, C[1]); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
  const el = (a, b, w, h, c, ro = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(a * r, b * r, w * r, h * r, ro, 0, 7); g.fill(); };
  if (i === 0) for (const [a, b, w] of [[-.55, -.5, .2], [.5, -.62, .16], [.68, .28, .19], [-.72, .3, .13], [-.2, .74, .2], [.12, -.72, .09]]) { el(a, b, w, w * .9, '#9a96a6'); el(a + .02, b + .035, w * .78, w * .7, '#bdb9c6'); }
  if (i === 1) { g.lineWidth = r * .16; g.strokeStyle = '#fff3cc'; for (const [y0, k] of [[-.62, 1], [.66, -1]]) { g.beginPath(); g.moveTo(-r, y0 * r); g.bezierCurveTo(-r * .4, (y0 - .22 * k) * r, r * .3, (y0 + .28 * k) * r, r, y0 * r); g.stroke(); } }
  if (i === 2) { for (const [a, b, w, h, q] of [[-.6, -.5, .42, .27, -.5], [-.35, .72, .3, .26, .3], [.66, -.34, .34, .3, .5], [.72, .5, .24, .2, 0]]) el(a, b, w, h, '#6fd08a', q); el(0, -.98, .5, .16, '#ffffff'); el(.1, -.62, .3, .07, 'rgba(255,255,255,.85)'); el(-.7, .22, .26, .06, 'rgba(255,255,255,.85)'); }
  if (i === 3) { el(0, -.98, .46, .2, '#fff1ea'); el(-.6, .55, .34, .14, '#c74a38', .3); el(.62, -.38, .3, .12, '#c74a38', -.3); el(.45, .74, .24, .1, '#c74a38'); }
  if (i === 4) { for (const [b, h, c] of [[-.78, .13, '#d58a5c'], [-.42, .1, '#fff0dc'], [.5, .13, '#cf8458'], [.82, .1, '#fff0dc']]) { g.fillStyle = c; g.fillRect(-r, (b - h) * r, r * 2, h * 2 * r); } el(.56, .5, .27, .17, '#e8604a'); el(.56, .5, .16, .09, '#ff8a70'); }
  if (i === 5) for (const [b, c] of [[-.62, '#f9f0cc'], [.62, '#d09c4e']]) { g.fillStyle = c; g.fillRect(-r, (b - .09) * r, r * 2, .18 * r); }
  if (i === 6) el(0, -.86, .8, .2, '#e2fffd');
  if (i === 7) { el(-.45, -.56, .3, .11, '#2f48b8', -.2); g.lineWidth = r * .08; g.strokeStyle = '#d3deff'; for (const [a, b] of [[.2, -.68], [-.5, .66], [.3, .74]]) { g.beginPath(); g.moveTo((a - .2) * r, b * r); g.lineTo((a + .25) * r, b * r); g.stroke(); } }
  el(-.42, -.5, .2, .12, 'rgba(255,255,255,.5)', -.6); g.restore();
  if (i === 5 || i === 6) ring(false);
  g.strokeStyle = INK; g.lineWidth = Math.max(1.5, r * .07); g.beginPath(); g.arc(0, 0, r, 0, 7); if (i !== 5) g.stroke(); else { g.save(); g.beginPath(); g.arc(0, 0, r, PI * .98, PI * 1.9); g.stroke(); g.restore(); }
  if (face) { const fy = i === 5 ? -.18 : .06; g.fillStyle = INK; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * .3 * r, fy * r, r * .085, r * .12, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; for (const e of [-1, 1]) { g.beginPath(); g.arc((e * .3 + .03) * r, (fy - .045) * r, r * .035, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,110,150,.6)'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * .52 * r, (fy + .17) * r, r * .12, r * .075, 0, 0, 7); g.fill(); } g.strokeStyle = INK; g.lineWidth = Math.max(1.2, r * .055); g.beginPath(); g.arc(0, (fy + .1) * r, r * .11, .25, PI - .25); g.stroke(); }
  g.restore();
}
export function drawSun(g, x, y, r) {
  g.save(); g.translate(x, y); g.fillStyle = '#ffb84a'; for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * PI / 6); g.beginPath(); g.moveTo(r * .9, -r * .2); g.quadraticCurveTo(r * 1.36, 0, r * .9, r * .2); g.fill(); g.restore(); }
  const q = g.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r); q.addColorStop(0, '#fff2a8'); q.addColorStop(1, '#ffc83e'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#d98a1e'; g.lineWidth = r * .06; g.stroke();
  g.fillStyle = '#6a3a1a'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * .32 * r, -.02 * r, r * .09, r * .13, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; for (const e of [-1, 1]) { g.beginPath(); g.arc((e * .32 + .03) * r, -.07 * r, r * .035, 0, 7); g.fill(); } g.fillStyle = 'rgba(255,100,120,.55)'; for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * .56 * r, .17 * r, r * .13, r * .08, 0, 0, 7); g.fill(); } g.strokeStyle = '#6a3a1a'; g.lineWidth = r * .06; g.lineCap = 'round'; g.beginPath(); g.arc(0, .1 * r, r * .16, .2, PI - .2); g.stroke(); g.restore();
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const star = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, q = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); };
// the poster: the Sun and its eight planets in order, with their names
export function solarPoster() {
  const c = canvas(1200, 800), g = c.getContext('2d'), bg = g.createLinearGradient(0, 0, 1200, 800); bg.addColorStop(0, '#5b4f9e'); bg.addColorStop(.55, '#6a62b8'); bg.addColorStop(1, '#8b74c8'); g.fillStyle = '#ffd6e6'; g.fillRect(0, 0, 1200, 800); g.fillStyle = bg; g.beginPath(); g.roundRect(22, 22, 1156, 756, 34); g.fill();
  g.save(); g.beginPath(); g.roundRect(22, 22, 1156, 756, 34); g.clip(); for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(255,255,255,${.25 + (k * 37 % 60) / 100})`; g.beginPath(); g.arc((k * 263) % 1200, (k * 149 + k * k * 7) % 800, 1.5 + k % 3, 0, 7); g.fill(); } for (const [x, y, r] of [[1090, 150, 15], [330, 180, 12], [700, 700, 13], [1130, 640, 11], [420, 690, 10]]) star(g, x, y, r, '#ffe58a');
  const X = [246, 342, 450, 552, 680, 866, 1010, 1116], Rr = [25, 36, 39, 31, 74, 54, 42, 42], cy = 430, lb = [0, 1, 0, 1, 0, 1, 0, 1]; g.lineWidth = 3; g.setLineDash([3, 10]); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.55)'; for (const x of X) { g.beginPath(); g.ellipse(-60, cy, x + 60, (x + 60) * .62, 0, -1.2, 1.2); g.stroke(); } g.setLineDash([]);
  drawSun(g, 60, cy, 118); g.textAlign = 'center'; X.forEach((x, i) => { drawPlanet(g, i, x, cy, Rr[i]); const y = lb[i] ? cy + 128 : cy - 128, s = PLANETS[i]; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, cy + (lb[i] ? 1 : -1) * (Rr[i] + 6)); g.lineTo(x, y + (lb[i] ? -30 : 14)); g.stroke(); g.font = '800 33px Nunito, sans-serif'; const w = g.measureText(s).width + 28; const bx = Math.min(1168 - w / 2, x); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(bx - w / 2, y - 28, w, 44, 22); g.fill(); g.fillStyle = '#5b3f86'; g.fillText(s, bx, y + 5); });
  g.font = '700 74px Fredoka, Nunito, sans-serif'; g.fillStyle = '#fff'; g.fillText('The Sun and its planets', 600, 118); g.font = '700 32px Nunito, sans-serif'; g.fillStyle = '#ffe9f4'; g.fillText('closest to the Sun', 268, 728); g.fillText('furthest away', 1040, 728); g.strokeStyle = '#ffe9f4'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(440, 717); g.lineTo(890, 717); g.moveTo(868, 700); g.lineTo(890, 717); g.lineTo(868, 734); g.stroke(); g.restore(); return c;
}
// a numbered slip with its question
export function clueSlip(n, text) {
  const c = canvas(480, 360), g = c.getContext('2d'); g.fillStyle = '#fff7e6'; g.beginPath(); g.roundRect(6, 6, 468, 348, 26); g.fill(); g.strokeStyle = '#ffb9d3'; g.lineWidth = 8; g.stroke(); g.fillStyle = '#ff7fae'; g.beginPath(); g.arc(74, 76, 44, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 58px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(n, 74, 97); star(g, 405, 72, 25, '#ffd75a'); star(g, 352, 50, 13, '#cdbcff');
  g.fillStyle = '#5a3f6e'; let fs = 48, L; do { g.font = `800 ${fs}px Nunito, sans-serif`; L = ['']; for (const w of text.split(' ')) { const t = L[L.length - 1] ? L[L.length - 1] + ' ' + w : w; if (g.measureText(t).width > 410) L.push(w); else L[L.length - 1] = t; } fs -= 3; } while (L.length * fs * 1.2 > 205); L.forEach((s, i) => g.fillText(s, 240, 238 + (i - (L.length - 1) / 2) * fs * 1.24)); return c;
}

// a little light of its own, so the drawings and the metal stay clear in a dark room
export function lampLit(g, k) { g.traverse(o => { const m = o.material; if (!o.isMesh || !m || !m.isMeshStandardMaterial || o.userData.noHL || m.userData.lit) return; m.userData.lit = 1; if (m.map) m.emissiveMap = m.map; m.emissive.copy(m.color).multiplyScalar(m.metalness > .4 ? k * .8 : k); m.emissiveIntensity = 1; m.color.multiplyScalar(1 - k * .75); /* and not washed out in a bright one */ }); }
/* ---------- the machine ---------- */
const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const ex = (shape, d, bev, mat, x, y, z, p, seg = 10) => { const m = mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: seg }), mat, x, y, z, p); return m; };
// a gear with rounded, tapered teeth. The middle of the first tooth points along +x
function gearShape(N, r, m, hole, win = 0) {
  const s = new THREE.Shape(), pt = (a, q) => [Math.cos(a) * q, Math.sin(a) * q], T = 2 * PI / N, ro = r + m * .86, ri = r - m * 1.05;
  for (let i = 0; i < N; i++) { const a = i * T, b = T * .34, t = T * .19, tt = T * .1; if (!i) s.moveTo(...pt(a - b, ri)); else s.absarc(0, 0, ri, a - T + b, a - b, false); s.quadraticCurveTo(...pt(a - T * .27, r - m * .2), ...pt(a - t, ro - m * .22)); s.quadraticCurveTo(...pt(a - t * .92, ro), ...pt(a - tt, ro)); s.lineTo(...pt(a + tt, ro)); s.quadraticCurveTo(...pt(a + t * .92, ro), ...pt(a + t, ro - m * .22)); s.quadraticCurveTo(...pt(a + T * .27, r - m * .2), ...pt(a + b, ri)); }
  s.absarc(0, 0, ri, -T + T * .34, -T * .34, false); const h = new THREE.Path(); h.absarc(0, 0, hole, 0, PI * 2, true); s.holes.push(h);
  for (let k = 0; k < win; k++) { const a0 = k * 2 * PI / win + .22, a1 = (k + 1) * 2 * PI / win - .22, q0 = hole * 1.75, q1 = ri * .78, p = new THREE.Path(); p.absarc(0, 0, q1, a0, a1, false); p.absarc(0, 0, q0, a1, a0, true); p.closePath(); s.holes.push(p); } return s;
}
const MOD_ = .03, GEARS = [[24, null, 0], [12, 0, -.42], [10, 1, 1.13], [8, 2, .72]], W0 = 1.55, H0 = 1.14;
export function gearMachine(p, x, y, z, { set, order, n, gears = 3, upd }) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const STEP = 2 * PI / order.length, many = order.length > 8, RG = many ? .238 : .222, RM = many ? .057 : .082, S = { g, step1: STEP, set, a: 0, tgt: null, v: 0, drag: false, order, n, lit: 0, party: 0, lever: 0, pull: 0, w: W0, h: H0 }, tx = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const brass = M('#f2c25a', { metalness: .55, roughness: .32 }), pinkM = M('#ff8fbc', { roughness: .4, metalness: .1 }), cream = M('#fff6ec', { roughness: .6 });
  // the case: kitty ears, a pink rim and a cream back
  for (const e of [-1, 1]) { const s = new THREE.Shape(); s.moveTo(-.15, -.05); s.quadraticCurveTo(-.12, .13, -.05, .155); s.quadraticCurveTo(.02, .16, .15, -.05); const q = ex(s, .035, .012, pinkM, e * (W0 / 2 - .24), H0 / 2 + .02, 0, g); q.scale.x = e; const s2 = new THREE.Shape(); s2.moveTo(-.09, -.02); s2.quadraticCurveTo(-.07, .085, -.035, .1); s2.quadraticCurveTo(.02, .1, .085, -.02); const q2 = ex(s2, .004, .004, M('#ffd3e4', { roughness: .6 }), e * (W0 / 2 - .24), H0 / 2 + .02, .05, g); q2.scale.x = e; if (e < 0) for (const u of [q, q2]) u.material.side = THREE.DoubleSide; }
  ex(rr(W0, H0, .13), .03, .014, pinkM, 0, 0, 0, g); ex(rr(W0 - .1, H0 - .1, .095), .006, .005, cream, 0, 0, .043, g);
  const bk = canvas(1024, 800), q = bk.getContext('2d'); q.fillStyle = '#ffeef5'; q.fillRect(0, 0, 1024, 800); q.fillStyle = '#ffdfeb'; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const X = i * 128 + (j % 2) * 64, Y = j * 128 + 30; q.beginPath(); q.ellipse(X, Y + 9, 15, 12, 0, 0, 7); q.fill(); for (const [a, b] of [[-19, -5], [-7, -15], [7, -15], [19, -5]]) { q.beginPath(); q.arc(X + a, Y + b, 5.5, 0, 7); q.fill(); } }
  const pl = new THREE.Mesh(new THREE.ShapeGeometry(rr(W0 - .13, H0 - .13, .08), 8), M('#fff', { map: tx(bk), roughness: .75 })); { const u = pl.geometry.attributes.uv, P = pl.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, P.getX(i) / W0 + .5, P.getY(i) / H0 + .5); } pl.position.z = .0545; g.add(pl); pl.receiveShadow = true;
  // the gears
  const PAL = [['#f2c25a', '#f2c25a'], ['#ff9cc4', '#ff7fae'], ['#8fdcc4', '#5fc4a6'], ['#c3aef8', '#a68cf0']], big = [-.315, -.045], G = []; for (let i = 0; i < gears; i++) {
    const [N, pa, dir] = GEARS[i], r = N * MOD_ / 2, P = pa == null ? null : G[pa], gx = P ? P.x + Math.cos(dir) * (P.r + r) : big[0], gy = P ? P.y + Math.sin(dir) * (P.r + r) : big[1], o = new THREE.Group(); o.position.set(gx, gy, .062); g.add(o);
    const mat = M(PAL[i][0], { metalness: i ? .25 : .55, roughness: .34 }); ex(gearShape(N, r, MOD_, i ? .026 : .05, i === 1 ? 5 : i === 2 ? 4 : 0), .032, .005, mat, 0, 0, 0, o, 5);
    // the axle: a brass cap with a screw slot, so you can see it turn
    if (i) { cyl(.03, .034, .02, brass, 0, 0, 0, o, 20).rotation.x = PI / 2; o.children[1].position.z = .042; const sl = box(.036, .007, .004, M('#8a5a1e', { roughness: .5 }), 0, -.0035, .053, o); sl.castShadow = false; const dot = sph(.011, M('#fff', { roughness: .4 }), r - MOD_ * 1.75, 0, .037, o, 12, 8); dot.scale.z = .5; }
    G.push({ N, r, x: gx, y: gy, o, pa, dir, sign: i % 2 ? -1 : 1 });
  }
  // the planets ride on the big gear and always stay upright, like cabins on a big wheel
  const B = G[0], dk = canvas(512, 512), dq = dk.getContext('2d'); { const gr = dq.createRadialGradient(256, 256, 40, 256, 256, 256); gr.addColorStop(0, set.bg[0]); gr.addColorStop(1, set.bg[1]); dq.fillStyle = gr; dq.fillRect(0, 0, 512, 512); for (let k = 0; k < 60; k++) { dq.fillStyle = `rgba(255,255,255,${.3 + (k * 31 % 60) / 100})`; dq.beginPath(); dq.arc((k * 197) % 512, (k * 131 + k * k) % 512, 1.4 + k % 3 * .8, 0, 7); dq.fill(); } dq.strokeStyle = 'rgba(255,255,255,.4)'; dq.lineWidth = 3; dq.setLineDash([2, 12]); dq.lineCap = 'round'; dq.beginPath(); dq.arc(256, 256, 256 * RG / .312, 0, 7); dq.stroke(); }
  const face = mesh(new THREE.CircleGeometry(.312, 56), M('#fff', { map: tx(dk), roughness: .6 }), 0, 0, .0385, B.o); face.castShadow = false; mesh(new THREE.TorusGeometry(.312, .007, 8, 64), brass, 0, 0, .039, B.o);
  const med = order.map((pi, k) => { const c = canvas(256, 256); set.draw(c.getContext('2d'), pi, 128, 128, set.id !== 'planets' ? 121 : pi === 5 ? 62 : pi === 6 ? 72 : 88); const m = mesh(new THREE.CircleGeometry(RM, 28), M('#fff', { map: tx(c), transparent: true, alphaTest: .35, roughness: .55 }), Math.cos(PI / 2 - k * STEP) * RG, Math.sin(PI / 2 - k * STEP) * RG, .0455, B.o); m.castShadow = false; return m; });
  const sc = canvas(256, 256); set.center(sc.getContext('2d'), 128, 128, set.id === 'planets' ? 84 : 118); const sun = mesh(new THREE.CircleGeometry(.105, 36), M('#fff', { map: tx(sc), transparent: true, alphaTest: .35, roughness: .5 }), 0, 0, .046, B.o); sun.castShadow = false;
  // the marker: a ring that waits at the top of the big gear, with a pink arrow
  const mx = big[0], my = big[1] + RG; mesh(new THREE.TorusGeometry(RM + .003, .008, 10, 40), pinkM, mx, my, .118, g); { const s = new THREE.Shape(); s.moveTo(0, -.075); s.quadraticCurveTo(.018, -.05, .062, .012); s.quadraticCurveTo(.066, .045, .03, .047); s.lineTo(-.03, .047); s.quadraticCurveTo(-.066, .045, -.062, .012); s.quadraticCurveTo(-.018, -.05, 0, -.075); ex(s, .016, .006, pinkM, mx, my + RM + .07, .108, g); for (const [a, b, r] of [[0, .006, .014], [-.021, .024, .0075], [-.0075, .033, .0075], [.0075, .033, .0075], [.021, .024, .0075]]) { const d = sph(r, cream, mx + a, my + RM + .07 + b, .131, g, 10, 8); d.scale.z = .35; } } box(.05, .05, .07, pinkM, mx, my + RM + .083, .078, g).castShadow = false;
  // the lamps, one for every planet asked for
  const lamps = []; for (let i = 0; i < n; i++) { const lx = .6 - (n - 1 - i) * .118, ly = .425; cyl(.043, .046, .016, brass, lx, ly, 0, g, 24).rotation.x = PI / 2; g.children[g.children.length - 1].position.set(lx, ly, .062); const m = new THREE.Mesh(new THREE.SphereGeometry(.034, 18, 12), new THREE.MeshStandardMaterial({ color: '#cfc4d6', emissive: '#000', roughness: .25 })); m.position.set(lx, ly, .072); m.scale.z = .7; m.userData.noHL = 1; g.add(m); const gl = glowSprite('#4dff9a', .15, lx, ly, .1, g); gl.material.opacity = .4; gl.visible = false; lamps.push([m, gl]); }
  // the lever on the right
  const lx = .625, ly = -.2; ex(rr(.115, .42, .05), .014, .005, M('#fffaf4', { roughness: .5 }), lx, ly, .054, g); ex(rr(.03, .32, .014), .003, 0, M('#7a5a78', { roughness: .8 }), lx, ly, .0725, g); const lev = new THREE.Group(); lev.position.set(lx, ly, .03); g.add(lev); const rod = cyl(.0125, .0125, .17, M('#e8dfee', { metalness: .6, roughness: .3 }), 0, 0, 0, lev, 12); rod.position.set(0, 0, .11); rod.rotation.x = PI / 2; const kn = sph(.044, M('#ff5c96', { roughness: .25 }), 0, 0, .2, lev, 22, 16); kn.castShadow = false; S.lev = [lx, ly];
  lampLit(g, .4); S.gears = G; S.place = () => { B.o.rotation.z = S.a; for (let i = 1; i < G.length; i++) { const c = G[i], P2 = G[c.pa], th = P2.o.rotation.z; c.o.rotation.z = c.dir + PI - PI / c.N + (c.dir - th) * P2.N / c.N; } for (const m of med) m.rotation.z = -S.a; sun.rotation.z = -S.a; const e = Math.sin(Math.min(1, S.pull) * PI); lev.rotation.x = -.62 + e * 1.24; };
  S.light = k => { S.lit = k; lamps.forEach(([m, gl], i) => { const on = i < k; m.material.color.set(on ? '#4fdc8c' : '#cfc4d6'); m.material.emissive.set(on ? '#2fc974' : '#000'); gl.visible = on; }); };
  S.at = () => order[((Math.round(S.a / STEP) % order.length) + order.length) % order.length]; S.where = pi => order.indexOf(pi) * STEP;
  S.to = k => { S.tgt = k * STEP; }; let tooth = 0;
  S.step = dt => { if (S.party > 0) { S.party -= dt; S.a += dt * 5 * Math.min(1, S.party); if (S.party <= 0) S.to(Math.round(S.a / STEP)); } else if (!S.drag && S.tgt != null) { const d = S.tgt - S.a; S.a += d * (1 - Math.exp(-dt * 13)); if (Math.abs(d) < .0015) { S.a = S.tgt; S.tgt = null; } } if (S.pull > 0) { S.pull += dt * 2.1; if (S.pull >= 1) S.pull = 0; } const t = Math.floor(S.a / (2 * PI / 24)); if (t !== tooth) { tooth = t; if (S.near) sfx.gear(); } S.place(); };
  S.a = Math.floor(1 + (order[0] * 3 + order[1]) % (order.length - 1)) * STEP; tooth = Math.floor(S.a / (2 * PI / 24)); S.light(0); S.place(); let pa = NaN, pp = NaN, cool = 0; upd.push(dt => { if (S.a !== pa || S.pull !== pp || S.tgt != null || S.party > 0 || S.drag) { S.step(Math.min(dt, .05)); pa = S.a; pp = S.pull; } }); return S;
}

/* ---------- playing it, close up ---------- */
export function gearPuzzle(env) {
  const { $, RM, PL, getR, pen, timer, freeLock, back } = env, el = document.createElement('div'); el.id = 'gearz'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'The gear machine');
  el.innerHTML = '<div class="mmT"><div class="mmH"><h3></h3><span class="mmC"></span></div><p class="mmS" aria-live="polite"></p></div><div class="mmB"><div class="mmX"><button class="ghost" id="gzQ">Step back</button><button class="pri" id="gzG">Pull the lever</button></div></div>';
  $('#game').append(el); const q = s => el.querySelector(s), G = { on: false, view: false, k: 0, o: null, hid: [], d: null, busy: false }, tgt = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, v = new THREE.Vector3(), n = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(), ray = new THREE.Raycaster(), inv = new THREE.Matrix4(), msg = s => { q('.mmS').textContent = s; };
  function layout() {
    const W = innerWidth, H = innerHeight, side = H < 520 && W > H * 1.25, asp = 1.6 / 1.36, w = Math.round(side ? Math.min((H - 24) * asp, W * .6) : Math.min(W - 16, (H - 250) * asp, 900)), h = Math.round(w / asp), pw = side ? Math.min(310, W - w - 56) : Math.min(W - 24, Math.max(340, w * .8)); G.r = side ? { x: Math.max(16, (W - w - pw - 24) / 2), y: (H - h) / 2, w, h } : { x: (W - w) / 2, y: (H - h) / 2 + 14, w, h };
    el.classList.toggle('mm-side', side); const cx = side ? G.r.x + w + 22 : (W - pw) / 2; for (const c of ['.mmT', '.mmB']) Object.assign(q(c).style, { left: cx + 'px', width: pw + 'px' }); q('.mmB').style.top = side ? '' : Math.min(H - 84, G.r.y + h + 6) + 'px'; q('.mmT').style.bottom = side ? '' : Math.min(H - 118, H - G.r.y + 4) + 'px';
  }
  function aim() {
    const g = G.o.m.g; g.updateWorldMatrix(true, false); g.getWorldPosition(v); g.getWorldQuaternion(tgt.q); n.set(0, 0, 1).applyQuaternion(tgt.q); rt.set(1, 0, 0).applyQuaternion(tgt.q); up.set(0, 1, 0).applyQuaternion(tgt.q); v.addScaledVector(up, .075).addScaledVector(n, .08);
    const wpp = 1.6 / G.r.w, d = wpp * innerHeight / (2 * Math.tan(env.camera.fov * PI / 360)); tgt.p.copy(v).addScaledVector(n, d).addScaledVector(rt, -(G.r.x + G.r.w / 2 - innerWidth / 2) * wpp).addScaledVector(up, (G.r.y + G.r.h / 2 - innerHeight / 2) * wpp);
  }
  // whatever stands between the camera and the machine steps aside while you play
  function clearView() {
    const R = getR(), mine = G.o.m.g; mine.updateWorldMatrix(true, true); const isMine = o => { for (let u = o; u; u = u.parent) if (u === mine) return true; return false; };
    for (let pass = 0; pass < 4; pass++) { let more = false; for (const a of [-.95, -.5, 0, .5, .95]) for (const b of [-.95, -.5, 0, .5, 1.1]) { v.set(a * W0 / 2, b * H0 / 2, .06).applyMatrix4(mine.matrixWorld); const L = v.distanceTo(tgt.p); ray.set(tgt.p, n.copy(v).sub(tgt.p).normalize()); ray.far = L - .02; ray.near = .02;
      for (const hit of ray.intersectObject(R.group, true)) { let o = hit.object; if (isMine(o) || o.userData.floor) continue; while (o.parent && o.parent !== R.group && !o.userData.it && o.parent !== mine.parent && o.parent.children.length < 40) o = o.parent; if (o.visible && o !== mine.parent) { o.visible = false; G.hid.push(o); more = true; } } } if (!more) break; }
  }
  const at = e => { const g = G.o.m.g, c = env.camera; ray.near = 0; ray.far = 50; ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, c); inv.copy(g.matrixWorld).invert(); v.copy(ray.ray.origin).applyMatrix4(inv); n.copy(ray.ray.direction).transformDirection(inv); const t = (.09 - v.z) / n.z; return [v.x + n.x * t, v.y + n.y * t]; };
  const ask = () => { const o = G.o; msg(`Lamp ${o.m.lit + 1} of ${o.seq.length}. Slide a gear until the ${o.m.set.one} on note ${o.m.lit + 1} is in the pink ring, then pull the lever.`); };
  function pull() {
    const o = G.o; if (!G.on || G.busy || !o || o.solved || o.m.pull) return; const m = o.m; if (G.d) end1(); m.pull = .001; sfx.lever(); G.busy = true; const id = G.run; const got = () => m.tgt != null ? m.order[((Math.round(m.tgt / m.step1) % m.set.N) + m.set.N) % m.set.N] : m.at();
    setTimeout(() => { if (G.run !== id || !G.on) { G.busy = false; return; } G.busy = false; const pi = got();
      if (pi === o.seq[m.lit]) { m.light(m.lit + 1); if (m.lit === o.seq.length) return win(); sfx.mYes(m.lit); msg(`Yes, that's ${m.set.name(pi)}! Lamp ${m.lit} is on. Now the ${m.set.one} on note ${m.lit + 1}.`); }
      else { const had = m.lit, p = o.diff >= 2 && (had || o.diff >= 3) ? pen() : 0; sfx.wrong(); if (o.diff >= 2 && had) m.light(0); msg((o.diff === 1 ? `Not that ${m.set.one}. Check the note and the poster, then try again.` : had ? 'Not that one, and the lamps went out. Start again from note 1.' : 'Not that one. Check the note and the poster.') + (p ? ` +${p}s.` : '')); }
    }, 330);
  }
  function win() { const o = G.o; o.solved = true; o.m.party = 1.5; sfx.tada(); msg(`Every lamp is on! The ${o.noun} is open.`); q('#gzG').disabled = true; const id = G.run; setTimeout(() => { if (getR() !== o.R) return; if (G.run === id) leave(true); setTimeout(() => { if (getR() === o.R) o.done(); }, RM ? 0 : 320); }, 1500); }
  const end1 = () => { const m = G.o && G.o.m; G.d = null; if (!m) return; m.drag = false; m.to(Math.round((m.a + Math.max(-.35, Math.min(.35, m.v * .07))) / m.step1)); };
  el.addEventListener('pointerdown', e => {
    if (!G.on || !e.isPrimary || e.button > 0 || e.target.closest('button,.mmT') || G.o.solved) return; const [x, y] = at(e), m = G.o.m; if (Math.abs(x - m.lev[0]) < .085 && Math.abs(y - m.lev[1]) < .25) return pull();
    let b = null, bd = 1e9; for (const c of m.gears) { const d = Math.hypot(x - c.x, y - c.y) - c.r; if (d < .05 && d / c.r < bd) { bd = d / c.r; b = c; } } if (!b) return; G.d = { c: b, id: e.pointerId, a: Math.atan2(y - b.y, x - b.x), t: performance.now() }; m.drag = true; m.tgt = null; m.v = 0; try { el.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault(); el.classList.add('gz-go');
  });
  el.addEventListener('pointermove', e => { const d = G.d; if (!d || e.pointerId !== d.id || !G.on) return; const [x, y] = at(e), m = G.o.m; if (Math.hypot(x - d.c.x, y - d.c.y) < .018) return; const a = Math.atan2(y - d.c.y, x - d.c.x); let da = a - d.a; da -= Math.round(da / (2 * PI)) * 2 * PI; d.a = a; const big = da * d.c.sign * d.c.N / 24, now = performance.now(), dt = Math.max(.004, (now - d.t) / 1000); d.t = now; m.a += big; m.v = m.v * .6 + big / dt * .4; });
  for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => { if (G.d && e.pointerId === G.d.id) { if (performance.now() - G.d.t > 90) G.o.m.v = 0; end1(); el.classList.remove('gz-go'); } });
  function open(o) { // { R, m, seq, diff, noun, done }
    if (G.on) return; freeLock(); G.o = o; G.run = (G.run || 0) + 1; G.on = G.view = true; G.k = 0; G.at = performance.now(); G.busy = false; o.m.near = true; q('#gzG').disabled = false; layout(); aim(); clearView(); document.body.classList.add('memo'); q('h3').textContent = o.m.set.title; ask();
    o.m.g.getWorldPosition(v); PL.yaw = Math.atan2(PL.pos.x - v.x, PL.pos.z - v.z); PL.pitch = Math.max(-.7, Math.atan2(v.y - 1.62, Math.hypot(PL.pos.x - v.x, PL.pos.z - v.z))); PL.goto = null; sfx.whoosh(); q('.mmC').textContent = timer();
  }
  function leave(won) { if (!G.on) return; if (G.d) end1(); G.on = false; G.run++; el.classList.remove('mm-in', 'gz-go'); setTimeout(() => { if (!G.on) el.hidden = true; }, 220); if (!won) sfx.whoosh(); if (G.k <= 0) end(); back(); }
  function end() { G.view = false; document.body.classList.remove('memo'); for (const o of G.hid) o.visible = true; G.hid = []; if (G.o) G.o.m.near = false; }
  function kill() { G.run = (G.run || 0) + 1; if (G.d) G.d = null; if (G.on) { G.on = false; el.classList.remove('mm-in'); el.hidden = true; document.body.classList.remove('memo'); } if (G.view) end(); G.o = null; G.k = 0; }
  function cam(dt) {
    if (!G.view || !G.o) return; if (G.on) { aim(); const t = timer(); if (q('.mmC').textContent !== t) q('.mmC').textContent = t; } const now = performance.now(), ds = Math.min(.25, Math.max(dt, (now - (G.at || 0)) / 1000)); G.at = now; G.k = RM ? (G.on ? 1 : 0) : Math.min(1, Math.max(0, G.k + (G.on ? ds / .55 : -ds / .8))); if (G.k <= 0) { if (!G.on) end(); return; }
    const e = G.k * G.k * (3 - 2 * G.k); env.camera.position.lerp(tgt.p, e); env.camera.quaternion.slerp(tgt.q, e); if (G.on && G.k === 1 && el.hidden) { el.hidden = false; void el.offsetWidth; el.classList.add('mm-in'); }
  }
  const key = e => { const m = G.o && G.o.m; if (!m || G.o.solved) return; const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); m.to(Math.round((m.tgt ?? m.a) / m.step1) + d); } else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); pull(); } };
  q('#gzQ').onclick = () => { sfx.click(); leave(false); }; q('#gzG').onclick = pull; addEventListener('resize', () => { if (G.on) layout(); });
  return { G, open, pull, close: () => leave(false), kill, cam, key, hides: p => G.view && p.distanceTo(v.set(tgt.p.x, p.y, tgt.p.z)) < 1.1, get busy() { return G.on || G.view; }, get on() { return G.on; } };
}
