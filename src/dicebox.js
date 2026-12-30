// The dice machine: press Roll a few times, every number is one digit of the pin. Reset starts again with the same numbers.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PI, M, TX, mesh, cyl, plane } from './core.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rr = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
// a rounded slab lying flat: w along x, d along z, its underside on y
const slab = (w, d, h, r, b, mat, x, y, z, p) => { const m = mesh(new THREE.ExtrudeGeometry(rr(w - b * 2, d - b * 2, r), { depth: h - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 12 }), mat, x, y + b, z, p); m.rotation.x = -PI / 2; return m; };
const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.25, x, y - s * .4); g.bezierCurveTo(x + s * .8, y - s * 1.25, x + s * 1.7, y - s * .2, x, y + s * .9); g.fill(); };
function face(v, bg, dot) {
  const c = canvas(256, 256), g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = dot; if (v === 1) { heart(g, 128, 130, 50); return c; }
  const a = 66, m = 128, z = 190; ({ 2: [[a, a], [z, z]], 3: [[a, a], [m, m], [z, z]], 4: [[a, a], [z, a], [a, z], [z, z]], 5: [[a, a], [z, a], [m, m], [a, z], [z, z]], 6: [[a, a], [a, m], [a, z], [z, a], [z, m], [z, z]] })[v].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 25, 0, 7); g.fill(); }); return c;
}
const SIDES = [2, 5, 1, 6, 3, 4]; // the numbers on +x -x +y -y +z -z: opposite sides add up to 7
const NRM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(a => new THREE.Vector3(...a)), UP = new THREE.Vector3(0, 1, 0);

// dice = 1 or 2. Stands on y = 0, its front is +z
export function diceBox(p, { dice, n }) {
  const S = dice > 1 ? .07 : .086, g = new THREE.Group(); p.add(g); const pink = M('#ff9cc4', { roughness: .4 }), deep = M('#ff7fae', { roughness: .42 }), cream = M('#fff6ec', { roughness: .5 }), mint = M('#a9e4cf', { roughness: .85 });
  slab(.36, .42, .05, .06, .014, pink, 0, 0, 0, g); slab(.33, .39, .012, .05, .004, cream, 0, .045, 0, g);
  // the round tray, its rim and the glass dome
  const T = [0, .057, -.035]; cyl(.139, .144, .012, deep, T[0], .05, T[2], g, 48); cyl(.125, .125, .004, mint, T[0], .0605, T[2], g, 48); const rim = mesh(new THREE.TorusGeometry(.133, .0085, 14, 56), pink, T[0], .064, T[2], g); rim.rotation.x = PI / 2;
  const dome = mesh(new THREE.SphereGeometry(.131, 40, 18, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#eaf6ff', transparent: true, opacity: .13, roughness: .05, metalness: 0, depthWrite: false }), T[0], .064, T[2], g); dome.castShadow = dome.receiveShadow = false; dome.scale.y = 1.05; dome.userData.noHL = true;
  // the sign at the back, with ears
  const sg = new THREE.Group(); sg.position.set(0, .05, -.185); sg.rotation.x = -.38; g.add(sg); const ps = mesh(new THREE.ExtrudeGeometry(rr(.31, .125, .035), { depth: .014, bevelEnabled: true, bevelSize: .008, bevelThickness: .008, bevelSegments: 4, curveSegments: 12 }), pink, 0, .085, 0, sg); ps.name = 'sign';
  for (const e of [-1, 1]) for (const [k, mt, z] of [[1, pink, 0], [.56, M('#ffd3e4', { roughness: .6 }), .0165]]) { const s = new THREE.Shape(); s.moveTo(-.04, -.012); s.quadraticCurveTo(-.032, .045, -.012, .05); s.quadraticCurveTo(.01, .05, .04, -.012); const m = mesh(new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 3 }), k === 1 ? mt.clone() : mt, e * .1, .157, z * .5, sg); m.material.side = 2; m.scale.set(e * k, k, 1); }
  const cv = canvas(720, 300), tx = TX(cv); tx.anisotropy = 8; const sc = plane(.295, .123, new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, transparent: true }), 0, .085, .0235, 0, sg); sc.receiveShadow = false;
  // two real buttons at the front
  const btn = (w, x, col, txt, ink, k) => { const b = new THREE.Group(); b.position.set(x, .056, .152); b.userData.k = k; g.add(b); slab(w, .062, .024, .0225, .007, M(col, { roughness: .35 }), 0, 0, 0, b); const c = canvas(Math.round(w * 2400), 140), q = c.getContext('2d'); q.font = `700 ${w > .15 ? 84 : 62}px Fredoka, Nunito, sans-serif`; q.textAlign = 'center'; q.fillStyle = ink; q.fillText(txt, c.width / 2, w > .15 ? 100 : 92); const l = plane(w * .94, .055, M('#fff', { map: TX(c), transparent: true, roughness: .5 }), 0, .0246, 0, 0, b); l.rotation.x = -PI / 2; l.receiveShadow = false; slab(w + .014, .076, .006, .03, .002, deep, x, .053, .152, g); return b; };
  const bR = btn(.17, -.065, '#ff5c96', 'ROLL', '#ffffff', 'roll'), bZ = btn(.115, .1, '#ffffff', 'RESET', '#b03a72', 'reset');
  const cols = [['#fffaf2', '#ff5c96'], ['#8fd8f0', '#ffffff']], dies = []; for (let i = 0; i < dice; i++) { const [bg, dot] = cols[i], d = mesh(new RoundedBoxGeometry(S, S, S, 5, .011), SIDES.map(v => { const t = TX(face(v, bg, dot)); return M('#dddddd', { map: t, roughness: .32, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .24 }); }), 0, 0, 0, g); d.userData.v = i ? 6 : 1; dies.push({ m: d, x: dice > 1 ? (i ? .052 : -.052) : 0, z: i ? -.012 : .008, tq: new THREE.Quaternion(), ax: new THREE.Vector3(1, 0, 0), t: 9, dur: 1.15 }); }
  const m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), pos = d => { m4.makeRotationFromQuaternion(d.m.quaternion); const e = m4.elements; return (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * S / 2; };
  const self = {
    g, hit: [bR, bZ], busy: false, done: 0, awake: true,
    draw(text) { // text: [big line, small line]
      const c = cv.getContext('2d'); c.fillStyle = self.awake ? '#3a2f5e' : '#2c2546'; c.clearRect(0, 0, 720, 300); c.beginPath(); c.roundRect(0, 0, 720, 300, 62); c.fill(); c.textAlign = 'center'; c.fillStyle = self.awake ? '#ffe9a8' : '#8f82bd'; let f = 96; do { c.font = `700 ${f}px Fredoka, Nunito, sans-serif`; f -= 4; } while (c.measureText(text[0]).width > 660); c.fillText(text[0], 360, text[1] ? 122 : 142);
      if (text[1]) { c.fillStyle = '#ffd0e4'; f = 50; do { c.font = `800 ${f}px Nunito, sans-serif`; f -= 2; } while (c.measureText(text[1]).width > 670); c.fillText(text[1], 360, 190); }
      if (self.awake) for (let i = 0; i < n; i++) { const x = 360 + (i - (n - 1) / 2) * 62; c.fillStyle = i < self.done ? '#7df0b0' : '#5b4f86'; c.beginPath(); c.arc(x, 250, 19, 0, 7); c.fill(); } tx.needsUpdate = true;
    },
    // throw the dice so that they land on these numbers
    roll(vals, then) { self.busy = true; self.then = then; dies.forEach((d, i) => { const f = SIDES.indexOf(vals[i]); d.tq.setFromUnitVectors(NRM[f], UP).premultiply(q1.setFromAxisAngle(UP, (Math.random() - .5) * .9)); d.ax.set(Math.random() - .5, (Math.random() - .5) * .5, Math.random() < .5 ? 1 : -1).normalize(); (d.pq = d.pq || new THREE.Quaternion()).copy(d.m.quaternion); d.x0 = d.m.position.x; d.z0 = d.m.position.z; d.x1 = d.x + (Math.random() - .5) * (dice > 1 ? .014 : .05); d.z1 = T[2] + d.z + (Math.random() - .5) * .04; d.t = -i * .07; d.hits = 0; d.dur = 1.15; }); },
    press(b) { b.userData.p = .18; },
    set(vals) { dies.forEach((d, i) => { d.m.quaternion.setFromUnitVectors(NRM[SIDES.indexOf(vals[i])], UP).premultiply(q1.setFromAxisAngle(UP, i ? -.3 : .35)); d.m.position.set(d.x, .0645 + S / 2, T[2] + d.z); }); },
    upd(dt, knock) {
      for (const b of [bR, bZ]) if (b.userData.p > 0) { b.userData.p = Math.max(0, b.userData.p - dt); b.position.y = .056 - Math.sin(Math.min(1, b.userData.p / .18) * PI) * .011; }
      if (!self.busy) return; let all = true;
      for (const d of dies) { d.t += dt; const k = Math.min(1, Math.max(0, d.t / d.dur)); if (k < 1) all = false; const e = 1 - (1 - k) ** 2.2; d.m.quaternion.copy(d.tq).multiply(q1.setFromAxisAngle(d.ax, (1 - e) * PI * 5)); if (k < .14) d.m.quaternion.slerpQuaternions(d.pq, q1.copy(d.m.quaternion), k / .14); // three hops, each one lower
        const hop = [[0, .46, .07], [.46, .78, .03], [.78, .95, .009]].find(h => k >= h[0] && k < h[1]), u = hop ? (k - hop[0]) / (hop[1] - hop[0]) : 0, nh = k < .46 ? 0 : k < .78 ? 1 : k < .95 ? 2 : 3; if (nh > d.hits) { d.hits = nh; knock(1 / nh); }
        const y = .0645 + pos(d) + (hop ? 4 * u * (1 - u) * hop[2] * (1 - .25 * (dice - 1)) : 0); d.m.position.set(d.x0 + (d.x1 - d.x0) * e, y, d.z0 + (d.z1 - d.z0) * e); }
      if (all) { self.busy = false; const f = self.then; self.then = null; if (f) f(); }
    },
    bR, bZ, dies
  };
  self.set([1, 6]); return self;
}
