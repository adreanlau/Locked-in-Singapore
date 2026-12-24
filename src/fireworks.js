// Fireworks shows. A show is fully decided by its seed, so every player who gets the same
// (id, start time) sees the same rockets, colours and shapes at the same moment.
import { THREE, mkRng } from './core.js';
import { T } from './sparkle.js';

export const SHOW_LEN = 16, COOLDOWN = 25;
const PAL = [
  ['#ff5c96', '#ffd0e4'], ['#ffd84a', '#fff6c0'], ['#7fd3ff', '#e6f7ff'], ['#9be58a', '#eaffd8'], ['#c9a6f7', '#f2e8ff'],
  ['#ff9f5a', '#ffe0c0'], ['#ff4f6f', '#ffd84a'], ['#5aa0ff', '#ff8fbc'], ['#ffffff', '#ffd84a'],
].map(p => p.map(c => new THREE.Color(c).multiplyScalar(1.6))); // over-bright so bloom catches them
const KINDS = ['peony', 'peony', 'ring', 'heart', 'willow', 'crackle', 'kitty', 'star', 'peony', 'ring'];
const col = c => new THREE.Color(c).multiplyScalar(1.6);
/* ---------- holidays: the show spells a message and uses the holiday's colours and shapes ---------- */
// Chinese New Year moves each year
const CNY = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11] };
const HOL = {
  newyear: { name: 'New Year', lines: y => ['HAPPY', 'NEW YEAR', String(y)], kinds: ['peony', 'ring', 'crackle', 'willow', 'star', 'peony'], pal: [['#ffd84a', '#ffffff'], ['#ff5c96', '#ffd84a'], ['#7fd3ff', '#ffffff'], ['#c9a6f7', '#ffd84a']] },
  xmas: { name: 'Christmas', lines: () => ['MERRY', 'CHRISTMAS'], kinds: ['tree', 'snow', 'star', 'peony', 'tree', 'snow', 'ring'], pal: [['#ff3a3a', '#ffffff'], ['#3ad46a', '#ffd84a'], ['#ffffff', '#bfe4ff'], ['#ffd84a', '#ff3a3a']] },
  cny: { name: 'Chinese New Year', lines: () => ['GONG XI', 'FA CAI', 'HUAT AH!'], kinds: ['peony', 'crackle', 'willow', 'ring', 'peony'], pal: [['#ff3030', '#ffd84a'], ['#ffd84a', '#ff3030'], ['#ff5a2a', '#ffe9a0']] },
  valentine: { name: "Valentine's", lines: () => ['HAPPY', "VALENTINE'S"], kinds: ['heart', 'heart', 'peony', 'ring', 'heart'], pal: [['#ff5c96', '#ffd0e4'], ['#ff3a6a', '#ffffff'], ['#ffb3cf', '#ff5c96']] },
  ndp: { name: 'National Day', lines: () => ['HAPPY', 'BIRTHDAY', 'SINGAPORE'], kinds: ['moon', 'star', 'peony', 'ring', 'crackle'], pal: [['#ff2a3a', '#ffffff'], ['#ffffff', '#ff2a3a']] },
  halloween: { name: 'Halloween', lines: () => ['HAPPY', 'HALLOWEEN'], kinds: ['kitty', 'crackle', 'willow', 'peony', 'kitty'], pal: [['#ff8a1a', '#8a3ad8'], ['#9b5af0', '#ff8a1a'], ['#7cff5a', '#ff8a1a']] },
};
for (const h of Object.values(HOL)) h.pal = h.pal.map(p => p.map(col));
// which holiday a show belongs to: decided from the moment it was launched, so everyone sees the same one.
// ?fw=xmas (or newyear, cny, valentine, ndp, halloween) in the address previews a holiday show on any day.
export function holidayAt(ms) {
  const q = (location.search.match(/[?&]fw=([a-z]+)/) || [])[1], d = new Date(ms), y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  let id = q && HOL[q] ? q : null;
  if (!id) {
    const c = CNY[y], cnyDiff = c ? (Date.UTC(y, m - 1, day) - Date.UTC(y, c[0] - 1, c[1])) / 864e5 : 99;
    if ((m === 12 && day === 31) || (m === 1 && day <= 2)) id = 'newyear';
    else if (m === 12 && day >= 20 && day <= 26) id = 'xmas';
    else if (cnyDiff >= -1 && cnyDiff <= 2) id = 'cny';
    else if (m === 2 && (day === 13 || day === 14)) id = 'valentine';
    else if (m === 8 && day >= 8 && day <= 10) id = 'ndp';
    else if (m === 10 && day >= 30) id = 'halloween';
  }
  if (!id) return null;
  const h = HOL[id]; return Object.assign({ id, text: h.lines(m === 12 ? y + 1 : y) }, h);
}
// the message letters as points (height 1, centred), sampled from text drawn on a small canvas
const TXT = new Map();
function textPts(str) {
  if (TXT.has(str)) return TXT.get(str);
  const H = 80, c = document.createElement('canvas'), g = c.getContext('2d'); g.font = `900 ${H}px Nunito, Fredoka, sans-serif`;
  const w = Math.ceil(g.measureText(str).width) + 20; c.width = w; c.height = H + 20; g.font = `900 ${H}px Nunito, Fredoka, sans-serif`; g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(str, 10, c.height / 2);
  const d = g.getImageData(0, 0, w, c.height).data, pts = [], step = Math.max(3, Math.round(Math.sqrt(w * c.height / 1500)));
  for (let y = 0; y < c.height; y += step) for (let x = 0; x < w; x += step) if (d[(y * w + x) * 4 + 3] > 140) pts.push([(x - w / 2) / H, -(y - c.height / 2) / H]);
  TXT.set(str, pts); return pts;
}

function plan(seed, hol) {
  const r = mkRng(seed), rockets = [];
  let t = .3;
  // opening, main act, then a finale barrage
  while (t < 10.5) { const n = r() < .3 ? 2 : 1; for (let i = 0; i < n; i++) rockets.push(rocket(r, t + i * .15)); t += .55 + r() * .75; }
  for (let i = 0; i < 14; i++) rockets.push(rocket(r, 11 + i * .2 + r() * .15, i > 9 ? 'peony' : null));
  if (hol) {
    for (const k of rockets) { k.kind = hol.kinds[Math.floor(r() * hol.kinds.length)]; k.cp = hol.pal[Math.floor(r() * hol.pal.length)]; k.cp2 = hol.pal[Math.floor(r() * hol.pal.length)]; }
    // the message, one line at a time, high in the middle of the show; nothing else bursts right next to it
    hol.text.forEach((line, i) => { const t = 1.6 + i * 3.4; for (const k of rockets) if (Math.abs(k.t + k.rise - (t + 1.5)) < .9) k.h = Math.min(k.h, 18); rockets.push({ t, kind: 'text', text: line, tube: 3, h: 36, rise: 1.5, out: 16, side: 0, size: 1, rr: .5, cp: hol.pal[i % hol.pal.length], cp2: hol.pal[(i + 1) % hol.pal.length], pal: 0, pal2: 0 }); });
    rockets.sort((a, b) => a.t - b.t);
  }
  return rockets;
}
function rocket(r, t, kind) {
  return { t, kind: kind || KINDS[Math.floor(r() * KINDS.length)], tube: Math.floor(r() * 7), h: 20 + r() * 16, rise: 1.2 + r() * .5, out: 12 + r() * 14, side: (r() - .5) * 22, pal: Math.floor(r() * PAL.length), pal2: Math.floor(r() * PAL.length), size: .85 + r() * .4, rr: r() };
}

// opts: { tubes:[V3], away: unit V3 pointing from the button over the launcher, add, soft (Particles), cam (camera), sound(name, v, delay), light (PointLight), listener: () => V3 }
export class Show {
  constructor(seed, elapsed, opts) {
    this.o = opts; this.t = elapsed; this.list = plan(seed, opts.holiday); this.live = []; this.done = false;
    this.list = this.list.filter(k => k.t >= elapsed - .05); // rockets already gone when we joined are skipped
  }
  update(dt) {
    const o = this.o; this.t += dt;
    while (this.list.length && this.list[0].t <= this.t) this.launch(this.list.shift());
    for (let i = this.live.length - 1; i >= 0; i--) {
      const k = this.live[i]; k.age += dt; const f = Math.min(1, k.age / k.rise), e = 1 - (1 - f) * (1 - f);
      k.p.set(k.a.x + k.dx * e, k.a.y + (k.h) * e, k.a.z + k.dz * e);
      // sparkly tail
      for (let j = 0; j < 3; j++) o.add.emit({ x: k.p.x + (Math.random() - .5) * .2, y: k.p.y - j * .25, z: k.p.z + (Math.random() - .5) * .2, vx: (Math.random() - .5) * .8, vy: -1 - Math.random(), vz: (Math.random() - .5) * .8, g: 3, life: .45 + Math.random() * .35, size: .45, color: [1.6, 1.2, .6], to: [.8, .2, .05], flicker: .5, tile: T.dot });
      if (f >= 1) { this.burst(k); this.live.splice(i, 1); }
    }
    if (!this.list.length && !this.live.length && this.t > SHOW_LEN) this.done = true;
  }
  launch(k) {
    const a = this.o.tubes[k.tube % this.o.tubes.length];
    // rockets arc away from the button, so the person who pressed it can watch from there
    const w = this.o.away; k.dx = w.x * k.out - w.z * k.side; k.dz = w.z * k.out + w.x * k.side;
    k.a = a.clone(); k.p = a.clone(); k.age = 0; this.live.push(k);
    this.o.sound('fwLaunch', k.a, 0);
  }
  burst(k) {
    // at night sparks glow (additive + bloom); in daylight they are drawn as solid colour so they still pop against a bright sky
    const o = this.o, p = k.p, s = k.size, A = o.night ? o.add : o.soft, br = o.night ? 1 : .62, day = c => c.clone().multiplyScalar(br);
    const [c0, c1] = (k.cp || PAL[k.pal]).map(day), [d0, d1] = (k.cp2 || PAL[k.pal2]).map(day);
    const sph = (n, v, extra = {}) => { for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), sp = v * (.85 + Math.random() * .3); A.emit(Object.assign({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * r * sp, vy: u * sp, vz: Math.sin(a) * r * sp, g: 4, drag: 1.15, life: 2 + Math.random() * .7, size: 1.15 * s, color: c0, to: c1, flicker: .35, tile: T.dot }, extra)); } };
    // shapes drawn on a flat plane that faces the camera
    const cam = o.cam, right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), up = new THREE.Vector3(0, 1, 0);
    const shape = (pts, v, col, to, extra = {}) => { for (const [x, y] of pts) A.emit(Object.assign({ x: p.x, y: p.y, z: p.z, vx: (right.x * x + up.x * y) * v, vy: (right.y * x + up.y * y) * v, vz: (right.z * x + up.z * y) * v, g: 1.2, drag: 1.5, life: 2.3, size: 1.2 * s, color: col, to, flicker: .2, tile: T.dot }, extra)); };
    switch (k.kind) {
      case 'text': { // letters bloom out of the burst and hang in the sky for a few seconds
        const pts = textPts(k.text), big = 8.5, drag = 2.4;
        shape(pts, big * drag, c0, c1, { g: .2, drag, life: 4.2, size: 1.5, flicker: .12, fadeIn: .05 });
        sph(40, 6, { color: d0, to: d1, size: .7 }); break;
      }
      case 'tree': { const pts = []; // three stacked triangles and a trunk, with a star on top
        for (const [w, y0, y1] of [[1, -.4, .3], [.78, 0, .7], [.55, .4, 1.05]]) for (let i = 0; i <= 12; i++) { const f = i / 12; pts.push([-w + w * f, y0 + (y1 - y0) * f], [w - w * f, y0 + (y1 - y0) * f], [-w + 2 * w * f, y0]); }
        for (let i = 0; i < 6; i++) pts.push([(i % 2 - .5) * .2, -.45 - i * .06]);
        shape(pts, 15 * s, c0, c1); const st = []; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, rr = i % 4 < 2 ? .16 : .07; st.push([Math.cos(a) * rr, 1.2 + Math.sin(a) * rr]); } shape(st, 15 * s, col('#ffe066'), col('#ffffff'), { size: 1.4 * s }); break;
      }
      case 'snow': { const pts = []; for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2, cx = Math.cos(an), cy = Math.sin(an); for (let i = 1; i <= 12; i++) { const f = i / 12; pts.push([cx * f, cy * f]); if (i === 7 || i === 10) for (const sd of [-1, 1]) { const b = an + sd * .7; for (let j = 1; j <= 3; j++) pts.push([cx * f + Math.cos(b) * j * .07, cy * f + Math.sin(b) * j * .07]); } } }
        shape(pts, 16 * s, c0, c1, { size: 1.05 * s }); break;
      }
      case 'moon': { const pts = []; // crescent and five stars, like the flag
        for (let i = 0; i <= 40; i++) { const a = Math.PI * .5 + i / 40 * Math.PI; pts.push([Math.cos(a) * .7 - .2, Math.sin(a) * .7]); const b = Math.PI * .62 + i / 40 * Math.PI * .76; pts.push([Math.cos(b) * .55 - .02, Math.sin(b) * .55]); }
        for (let j = 0; j < 5; j++) { const a = Math.PI / 2 + j / 5 * Math.PI * 2, cx = .35 + Math.cos(a) * .3, cy = Math.sin(a) * .3; for (let i = 0; i < 6; i++) { const b = i / 6 * Math.PI * 2; pts.push([cx + Math.cos(b) * .06, cy + Math.sin(b) * .06]); } }
        shape(pts, 16 * s, c0, c1); break;
      }
      case 'peony': sph(160, 17 * s); sph(50, 8 * s, { color: d0, to: d1, size: .75 * s }); break;
      case 'ring': { const n = 90, tilt = k.rr * 1.2 - .6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a), y = Math.sin(a) * Math.cos(tilt); shape([[x, y]], 18 * s, c0, c1); } sph(30, 4 * s, { color: d0, to: d1, size: .7 * s }); break; }
      case 'heart': { const pts = []; for (let i = 0; i < 90; i++) { const t = i / 90 * Math.PI * 2; pts.push([16 * Math.sin(t) ** 3 / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); } shape(pts, 17 * s, day(new THREE.Color('#ff5c96').multiplyScalar(1.7)), day(new THREE.Color('#ffd0e4').multiplyScalar(1.5))); break; }
      case 'kitty': { // round face, two pointy ears, two eyes
        const pts = []; for (let i = 0; i < 70; i++) { const t = i / 70 * Math.PI * 2; pts.push([Math.cos(t), Math.sin(t) * .88]); }
        for (const sd of [-1, 1]) { const b0 = [sd * .4, .82], tip = [sd * .78, 1.45], b1 = [sd * .86, .45]; for (let i = 0; i <= 8; i++) { const k2 = i / 8; pts.push([b0[0] + (tip[0] - b0[0]) * k2, b0[1] + (tip[1] - b0[1]) * k2], [tip[0] + (b1[0] - tip[0]) * k2, tip[1] + (b1[1] - tip[1]) * k2]); } }
        shape(pts, 16 * s, c0, c1);
        const eyes = []; for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; eyes.push([sd * .38 + Math.cos(t) * .1, .12 + Math.sin(t) * .13]); }
        for (let i = 0; i < 9; i++) { const t = Math.PI + i / 8 * Math.PI; eyes.push([Math.cos(t) * .18 + (i < 5 ? -.09 : .09), -.28 + Math.sin(t) * .06]); } // little w mouth
        shape(eyes, 16 * s, d0, d1, { size: .85 * s }); break;
      }
      case 'star': { const pts = []; for (let i = 0; i < 100; i++) { const t = i / 100 * 5, k2 = t % 1, j = Math.floor(t), a0 = j / 5 * Math.PI * 2 + Math.PI / 2, a1 = (j + .5) / 5 * Math.PI * 2 + Math.PI / 2, a2 = (j + 1) / 5 * Math.PI * 2 + Math.PI / 2; const P0 = [Math.cos(a0), Math.sin(a0)], P1 = [Math.cos(a1) * .42, Math.sin(a1) * .42], P2 = [Math.cos(a2), Math.sin(a2)]; pts.push(k2 < .5 ? [P0[0] + (P1[0] - P0[0]) * k2 * 2, P0[1] + (P1[1] - P0[1]) * k2 * 2] : [P1[0] + (P2[0] - P1[0]) * (k2 - .5) * 2, P1[1] + (P2[1] - P1[1]) * (k2 - .5) * 2]); } shape(pts, 17 * s, day(new THREE.Color('#ffd84a').multiplyScalar(1.7)), day(new THREE.Color('#fff6c0').multiplyScalar(1.4))); break; }
      case 'willow': sph(150, 13 * s, { color: day(new THREE.Color('#ffc23a').multiplyScalar(1.6)), to: new THREE.Color('#a04a00'), g: 5.5, drag: 1.8, life: 3.4 + Math.random(), size: .7 * s, flicker: .55 }); break;
      case 'crackle': sph(130, 16 * s); for (let i = 0; i < 70; i++) { const d = 4 + Math.random() * 9 * s, a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u); A.emit({ x: p.x + Math.cos(a) * r * d, y: p.y + u * d - 2, z: p.z + Math.sin(a) * r * d, g: 1, life: .18, size: 1.1, color: [2, 2, 1.8], tile: T.sparkle, fadeIn: .6 + Math.random() * .9, spin: 6 }); } break;
    }
    // flash
    const fc = (k.cp || PAL[k.pal])[0];
    o.add.emit({ x: p.x, y: p.y, z: p.z, life: .35, size: 14 * s, color: fc, to: [0, 0, 0], tile: T.glow, alpha: .9 });
    if (o.light) { o.light.distance = 220; o.light.position.copy(p); o.light.color.copy(fc).multiplyScalar(.6); o.light.intensity = 900; }
    o.sound('fwBoom', p, 0); if (k.kind === 'crackle' || k.kind === 'willow') o.sound('fwCrackle', p, 0);
  }
}
