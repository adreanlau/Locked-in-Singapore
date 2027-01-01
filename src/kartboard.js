// The kart leaderboard: a big kitty-eared board by the way in to every track. It shows the fastest players of that track
// with their own kitty's face, their first lap, best lap and whole race. Real players only, never the CPU kitties.
import { THREE, PI, M, mesh, TX } from './core.js';
import { rbox } from './props.js';
import { batchStatic } from './town.js';
import { led, strip } from './led.js';
import { clock } from './race.js';

/* ---------- the times: { map: [race, best lap, first lap] }, in seconds, 0 = not known yet ---------- */
const MAPS = ['gardens', 'punggol', 'amk', 'ecp', 'changi', 'poppiloo'], sec = (v, a, b) => typeof v === 'number' && v >= a && v <= b ? +v.toFixed(2) : 0;
export function cleanKr(o) { const r = {}; if (o && typeof o === 'object') for (const z of MAPS) { const a = o[z]; if (!Array.isArray(a)) continue; const t = sec(a[0], 40, 3600); if (t) r[z] = [t, sec(a[1], 12, 1800), sec(a[2], 12, 1800)]; } return r; }
const lo = (a, b) => a && b ? Math.min(a, b) : a || b || 0;
// the best of both, number by number
export function bestKr(a, b) { const r = cleanKr(a), q = cleanKr(b); for (const z in q) r[z] = r[z] ? r[z].map((v, i) => lo(v, q[z][i])) : q[z]; return r; }

/* ---------- the board itself ---------- */
const W = 1024, H = 860, PINK = '#ff5c96', INK = '#5b3550', MED = [['#ffc83a', '#a86a00'], ['#cfd8e6', '#5f6c83'], ['#eda76a', '#7d4516']], F1 = 'Fredoka, Nunito, sans-serif', F2 = 'Nunito, sans-serif', COL = [560, 716, 896];
const fit = (g, t, w, s, f, wt = 700) => { do { g.font = `${wt} ${s}px ${f}`; } while (g.measureText(t).width > w && (s -= 2) > 20); };
function blank(g, x, y, r, c) { // a sleeping kitty until the real face is drawn
  g.fillStyle = c; g.beginPath(); g.arc(x, y + 4, r * .66, 0, 7); g.fill(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(x + e * r * .62, y - r * .1); g.lineTo(x + e * r * .56, y - r * .72); g.lineTo(x + e * r * .1, y - r * .5); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; for (const e of [-1, 1]) { g.beginPath(); g.arc(x + e * r * .28, y, r * .13, .2, PI - .2); g.stroke(); }
}
// rows: [{ name, face (a picture, or nothing yet), t: [race, best lap, first lap], me }], foot: the line at the bottom
export function paintBoard(cv, o) {
  const g = cv.getContext('2d'), A = o.acc; g.clearRect(0, 0, W, H); g.fillStyle = '#fff3f9'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; g.textAlign = 'center';
  g.fillStyle = A; g.fillRect(0, 0, W, 128); g.fillStyle = '#ffffff30'; for (let i = 0; i < 12; i++) { const x = i * 94 + 20, y = i % 2 ? 30 : 100; g.beginPath(); g.ellipse(x, y + 6, 13, 10, 0, 0, 7); g.fill(); for (const [a, b] of [[-16, -5], [-6, -13], [6, -13], [16, -5]]) { g.beginPath(); g.arc(x + a, y + b, 4.5, 0, 7); g.fill(); } }
  g.lineJoin = 'round'; g.font = `700 68px ${F1}`; g.lineWidth = 12; g.strokeStyle = '#00000022'; g.strokeText('FASTEST KITTIES', W / 2, 52); g.fillStyle = '#fff'; g.fillText('FASTEST KITTIES', W / 2, 50); g.font = `800 32px ${F2}`; g.fillText(o.track, W / 2, 102);
  g.font = `800 29px ${F2}`; g.fillStyle = '#a06a8a'; g.fillText('1st lap', COL[0], 157); g.fillText('Best lap', COL[1], 157); g.fillText('Race', COL[2], 157); g.font = `800 23px ${F2}`;
  for (let i = 0; i < 5; i++) {
    const r = o.rows[i], y = 238 + i * 115, m = MED[i]; g.fillStyle = r ? r.me ? '#fff0b0' : '#ffffff' : '#ffffff80'; g.beginPath(); g.roundRect(22, y - 52, W - 44, 105, 36); g.fill(); g.lineWidth = 4; g.strokeStyle = r ? r.me ? '#ffc83a' : '#ffd3e5' : '#ffd9e8'; if (!r) g.setLineDash([14, 12]); g.stroke(); g.setLineDash([]);
    g.fillStyle = m ? m[0] : '#ffe1ee'; g.beginPath(); g.arc(78, y, 33, 0, 7); g.fill(); g.fillStyle = m ? m[1] : '#b0688f'; g.font = `700 42px ${F1}`; g.fillText(i + 1, 78, y + 3);
    if (!r) { blank(g, 172, y, 40, '#f6d5e4'); g.textAlign = 'left'; g.fillStyle = '#c79ab6'; g.font = `800 34px ${F2}`; g.fillText(o.wait ? '…' : 'Your kitty here?', 238, y + 2); g.textAlign = 'center'; continue; }
    g.save(); g.beginPath(); g.arc(172, y, 46, 0, 7); g.fillStyle = ['#ffe2ee', '#e2f0ff', '#e6f8e9', '#fff0d2', '#eee5ff'][i]; g.fill(); g.clip(); if (r.face) g.drawImage(r.face, 123, y - 49, 98, 98); else blank(g, 172, y, 44, '#e6a9c6'); g.restore(); g.lineWidth = 5; g.strokeStyle = m ? m[0] : '#ffb9d6'; g.beginPath(); g.arc(172, y, 46, 0, 7); g.stroke();
    g.textAlign = 'left'; g.fillStyle = INK; fit(g, r.name, 262, 40, F2, 900); g.fillText(r.name, 236, y + 2); g.textAlign = 'center'; const [t, b, f] = r.t; g.font = `800 35px ${F2}`; g.fillStyle = '#7d5a74'; g.fillText(f ? clock(f) : '–', COL[0], y + 2); g.fillText(b ? clock(b) : '–', COL[1], y + 2); g.fillStyle = PINK; g.font = `700 46px ${F1}`; g.fillText(clock(t), COL[2], y + 3);
  }
  g.fillStyle = '#ffe1ee'; g.fillRect(0, H - 74, W, 74); g.fillStyle = '#c2307a'; fit(g, o.foot, W - 50, 35, F1); g.fillText(o.foot, W / 2, H - 36);
}
// H: { Z, x, z, ry (it faces this way), acc, acc2, track, lit, addBox }
export function makeBoard(o) {
  const { Z, acc, acc2 } = o, G = new THREE.Group(); G.position.set(o.x, 0, o.z); G.rotation.y = o.ry; G.userData.live = true; o.parent.add(G);
  const st = new THREE.Group(); G.add(st); const mt = (c, n = .22) => { const m = M(c, { roughness: .5 }); o.lit.push([m, n]); return m; }, A = mt(acc), Wh = mt('#ffffff'), P = mt('#ffb3cf'), Y = mt('#ffcf4a', .35), pw = 6.1, ph = pw * H / W, y0 = 1.3, dk = mt('#d99a1e', .3);
  const cy = (a, b, h, m, x, y, z, s = 20) => mesh(new THREE.CylinderGeometry(a, b, h, s), m, x, y + h / 2, z, st), ball = (r, m, x, y, z, k) => { const q = mesh(new THREE.SphereGeometry(r, 20, 14), m, x, y, z, st); if (k) q.scale.set(...k); return q; };
  for (const e of [-1, 1]) { cy(.15, .19, y0 + 1, Wh, e * 2.35, 0, 0); cy(.5, .56, .16, A, e * 2.35, 0, 0, 28); cy(.34, .4, .1, Wh, e * 2.35, .16, 0, 28); }
  rbox(pw + .5, ph + .5, .42, .3, A, 0, y0 - .25, 0, st); for (const e of [1, -1]) { const w = rbox(pw + .2, ph + .2, .05, .18, Wh, 0, y0 - .1, e * .2, st); w.castShadow = false; }
  // ears and a golden cup on top
  const top = y0 + ph + .25; for (const e of [-1, 1]) for (const [k, m, z] of [[1, A, 0], [.56, P, .17], [.56, P, -.17]]) { const s = new THREE.Shape(); s.moveTo(-.85, -.34); s.quadraticCurveTo(-.62, .8, -.18, 1.02); s.quadraticCurveTo(0, 1.1, .18, 1.02); s.quadraticCurveTo(.62, .8, .85, -.34); const d = k === 1 ? .3 : .06, q = mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 4, curveSegments: 16 }), m, e * 2.2, top, z - d / 2, st); q.scale.set(k, k, 1); q.rotation.z = -e * .16; }
  { cy(.42, .5, .2, dk, 0, top - .03, 0, 28); cy(.12, .24, .34, Y, 0, top + .16, 0, 22); const cup = mesh(new THREE.LatheGeometry([[.02, 0], [.24, .03], [.46, .22], [.56, .5], [.58, .78], [.62, .82], [.54, .84], [.5, .8]].map(p => new THREE.Vector2(...p)), 32), Y, 0, top + .46, 0, st); cup.material.side = 2; for (const e of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.2, .05, 10, 26, PI * 1.25), Y, e * .6, top + .95, 0, st); h.rotation.z = e > 0 ? -PI * .62 : PI * .37; } for (const z of [1, -1]) { ball(.15, P, 0, top + .86, z * .5, [1.1, .9, .35]); for (const [x, y] of [[-.19, 1.0], [-.07, 1.1], [.07, 1.1], [.19, 1.0]]) ball(.062, P, x, top + y, z * (.53 - Math.abs(x) * .16), [1, 1.1, .4]); } }
  batchStatic(st);
  const a = pw / 2 + .2, b0 = y0 - .17, b1 = y0 + ph + .17, c = .24, pts = []; for (const [x, y, q] of [[a - c, b1 - c, 0], [-a + c, b1 - c, 1], [-a + c, b0 + c, 2], [a - c, b0 + c, 3]]) for (let i = 0; i <= 3; i++) { const t = (q + i / 3) * PI / 2; pts.push([x + Math.cos(t) * c, y + Math.sin(t) * c, .235]); }
  const RL = led(Z, { rain: 1, n: 2.2, s: .25 }); strip(pts, .04, RL, G, { closed: true, seg: 150, k: .1 });
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const tx = TX(cv), m = new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }); for (const e of [1, -1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), m); f.position.set(0, y0 + ph / 2, e * .229); if (e < 0) f.rotation.y = PI; f.userData.noSnow = true; G.add(f); }
  o.addBox(o.x, o.z, 5.6, .8, o.ry); let last = ''; const d = { rows: [], foot: '3 laps. Come and race!', wait: false };
  const api = { G, x: o.x, z: o.z, ry: o.ry, set(n) { Object.assign(d, n); const k = JSON.stringify([d.rows.map(r => [r.name, r.t, r.me, r.face ? r.face.src.length : 0]), d.foot, d.wait]); if (k === last) return; last = k; paintBoard(cv, { ...d, acc, track: o.track }); tx.needsUpdate = true; }, redraw() { last = ''; api.set({}); } };
  api.set({}); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => api.redraw()); return api;
}
