// Changi Airport, dressed up: the Jewel glass dome with its rain vortex and forest valley, a glass terminal under a
// wavy roof on tree columns, a departures board that flips, a proper control tower, cute jets on the apron, the runway
// with its lights, a kinetic rain sculpture, a sunflower garden with butterflies and orchid planters.
// Static parts go into one group that is merged into a few meshes; moving parts stay on their own.
import { THREE, CTX, PI, M, mesh, box, cyl, sph, grp, glowSprite } from './core.js';
import { batchStatic } from './town.js';
import { cones } from './edge.js';
import { sfx, setFall } from './audio.js';

const K = m => { m.userData.keep = true; return m; };
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

export function dressChangi(H) {
  const { Z, RND, addBox, addCirc, signBoard } = H;
  const outer = CTX.g, st = grp(0, 0, 0, 0, outer); CTX.g = st; // static: merged at the end
  const live = grp(0, 0, 0, 0, outer); // moving bits

  /* ---------- the terminal: glass curtain wall, warm inside, wavy white roof on tree columns ---------- */
  const glassC = canvas(512, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fd2f0'); gr.addColorStop(.55, '#ffe2bc'); gr.addColorStop(1, '#ffd0a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(i * 96 - 40, h); g.lineTo(i * 96 + 30, 0); g.lineTo(i * 96 + 60, 0); g.lineTo(i * 96 - 10, h); g.fill(); }
    g.fillStyle = 'rgba(255,170,200,.5)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(30 + i * 58, h * .78, 9, 0, 7); g.fill(); } // little lights inside
    g.fillStyle = '#f4f6fa'; for (let x = 0; x <= w; x += 32) g.fillRect(x - 2, 0, 4, h); g.fillRect(0, h * .5 - 3, w, 6); g.fillRect(0, 0, w, 8); g.fillRect(0, h - 10, w, 10);
  });
  const glassT = tex(glassC, 18, 2), glassM = K(new THREE.MeshStandardMaterial({ map: glassT, emissive: '#ffffff', emissiveMap: glassT, emissiveIntensity: .45, roughness: .15, metalness: .2 }));
  const wallM = K(M('#f2eefa', { roughness: .7 }));
  { const b = box(150, 13, 22, [wallM, wallM, wallM, wallM, glassM, wallM], 0, 0, -45); Z.camBlock.push(b); addBox(0, -45, 150.2, 22.2); }
  // wavy roof: overhangs the front as a canopy, white underneath, lilac on top, with glowing skylight strips
  { const W = 164, D = 34, geo = new THREE.PlaneGeometry(W, D, 82, 6); geo.rotateX(-PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * .075) * 1.1 + Math.sin(x * .021 + 1) * .6 + (z > 0 ? z * .05 : 0)); } geo.computeVertexNormals();
    const roof = mesh(geo, K(M('#ffffff', { roughness: .55, side: THREE.DoubleSide })), 0, 14.4, -42); roof.castShadow = true;
    const top = mesh(geo.clone(), K(M('#d9c8ff', { roughness: .6 })), 0, 14.65, -42); top.castShadow = false;
    const sky = K(new THREE.MeshBasicMaterial({ color: '#fff3d6' }));
    for (let x = -72; x <= 72; x += 12) { const y = Math.sin(x * .075) * 1.1 + Math.sin(x * .021 + 1) * .6; box(1.1, .1, 24, sky, x, 14.4 + y - .12, -44); }
    // edge fascia along the front
    const fpts = []; for (let i = 0; i <= 82; i++) { const x = -W / 2 + i * W / 82; fpts.push(new THREE.Vector3(x, 14.4 + Math.sin(x * .075) * 1.1 + Math.sin(x * .021 + 1) * .6 + D / 2 * .05, -42 + D / 2)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fpts), 160, .28, 6), K(M('#ffffff', { roughness: .4 })), 0, 0, 0); }
  // tree columns holding up the canopy (four branches each)
  const colM = K(M('#f6f4fb', { roughness: .45, metalness: .2 }));
  for (let x = -66; x <= 66; x += 22) { const z = -28.5, yTop = 14.4 + Math.sin(x * .075) * 1.1 + Math.sin(x * .021 + 1) * .6 + 13.5 * .05;
    cyl(.34, .42, 9, colM, x, 0, z, null, 12); addCirc(x, z, .55);
    for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + PI / 4, br = cyl(.14, .2, 1, colM, 0, 0, 0, null, 8); const tx = x + Math.cos(a) * 3.2, tz = z + Math.sin(a) * 2.2, from = new THREE.Vector3(x, 9, z), to = new THREE.Vector3(tx, yTop - .2, tz);
      br.position.copy(from).lerp(to, .5); br.scale.y = from.distanceTo(to); br.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); }
    sph(.55, colM, x, 9, z, null, 12, 8); }
  // the big name sign stands level on the wavy roof, on its own posts, clear above the roof's rise and dip
  { const roofY = x => 14.65 + Math.sin(x * .075) * 1.1 + Math.sin(x * .021 + 1) * .6 + 17 * .05, by = 17.55, sz = -26.2, postM = K(M('#f6f4fb', { roughness: .4, metalness: .3 }));
    for (const px of [-11, -3.7, 3.7, 11]) { const y0 = roofY(px) - .4, hh = by + .3 - y0; cyl(.12, .12, hh, postM, px, y0, sz - .25, outer, 10); }
    box(25, .16, .16, postM, 0, by + .2, sz - .25, outer);
    signBoard('CHANGI AIRPORT', 0, by + 1.6, sz, 0, 26, 3.2, '#b08cf0', '#fff', 1.1, outer); }
  signBoard('DEPARTURES', -12, 10.4, -33.7, 0, 9, 1.4, '#5ac8e8', '#fff', .9, outer);
  signBoard('ARRIVALS', 33, 10.4, -33.7, 0, 8, 1.4, '#ff8fb8', '#fff', .9, outer);
  // the front pavement, kerb and drop-off lane with a zebra crossing
  { const kerbM = K(M('#e8e2ee', { roughness: .8 }));
    box(150, .14, .5, kerbM, 0, 0, -26.2);
    const dash = K(M('#ffe066', { roughness: .8 })); for (let x = -70; x <= 70; x += 6) if (Math.abs(x) > 8) box(2.6, .025, .16, dash, x, .03, -20.9); }
  // (the taxis are kitty cars now, driving with the traffic; the crossing in front of the doors gets traffic lights)
  Z.pedAt = [[-2.75, -22.6]]; Z.taxis = true;

  /* ---------- departures board on the glass: flips to the next flights every few seconds ---------- */
  { const FL = [['LI 001', 'TOKYO', 'B4'], ['LI 012', 'SEOUL', 'C12'], ['LI 023', 'BANGKOK', 'A2'], ['LI 034', 'SYDNEY', 'D7'], ['LI 045', 'LONDON', 'E5'], ['LI 056', 'BALI', 'B9'], ['LI 067', 'PARIS', 'C3'], ['LI 078', 'TAIPEI', 'A11'], ['LI 089', 'MELBOURNE', 'D1'], ['LI 090', 'HONG KONG', 'B2'], ['LI 101', 'OSAKA', 'C8'], ['LI 112', 'KUALA LUMPUR', 'A6'], ['LI 123', 'AUCKLAND', 'E2'], ['LI 134', 'MALDIVES', 'D4']];
    const STAT = ['On time', 'Boarding', 'Gate open', 'On time', 'Last call', 'Departed'];
    const c = document.createElement('canvas'); c.width = 1024; c.height = 460; const g = c.getContext('2d'), t = tex(c); let off = 0;
    const draw = () => { g.fillStyle = '#1f1a3a'; g.fillRect(0, 0, 1024, 460); rr(g, 8, 8, 1008, 444, 26); g.strokeStyle = '#c8a6ff'; g.lineWidth = 10; g.stroke();
      g.fillStyle = '#ffb3d9'; g.font = '800 46px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText('✈ DEPARTURES', 40, 52);
      g.font = '700 26px system-ui,sans-serif'; g.fillStyle = '#9d8ccf'; ['TIME', 'FLIGHT', 'DESTINATION', 'GATE', 'STATUS'].forEach((h, i) => g.fillText(h, [40, 170, 340, 690, 800][i], 108));
      for (let r = 0; r < 6; r++) { const f = FL[(off + r) % FL.length], y = 160 + r * 50, hh = 8 + Math.floor((off + r) / 2) % 14, mm = ((off + r) * 25) % 60, s = STAT[(off + r * 3) % STAT.length];
        g.fillStyle = r % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.09)'; g.fillRect(24, y - 23, 976, 46);
        g.font = '700 32px ui-monospace,Menlo,monospace'; g.fillStyle = '#ffe9a8'; g.fillText(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`, 40, y); g.fillText(f[0], 170, y); g.fillText(f[1], 340, y); g.fillText(f[2], 690, y);
        g.fillStyle = s === 'Boarding' || s === 'Last call' ? '#7dffb4' : s === 'Departed' ? '#b8b0d8' : '#8fd8ff'; g.fillText(s, 800, y); }
      t.needsUpdate = true; };
    draw(); const bm = K(new THREE.MeshBasicMaterial({ map: t })), board = mesh(new THREE.PlaneGeometry(14, 6.3), bm, 22, 7.2, -33.82, live); board.castShadow = false;
    box(14.8, 7.1, .3, K(M('#e8e0f8', { roughness: .5 })), 22, 3.65, -34, live).castShadow = false;
    let acc = 0; Z.upd.push(dt => { if ((acc += dt) > 5) { acc = 0; off = (off + 1) % FL.length; draw(); } }); }

  /* ---------- the Jewel: a glass doughnut dome you can walk into: a garden walk round the pool, the rain vortex in the middle ---------- */
  const jx = -45, jz = 6, JR = 19, TH = Math.atan2(28 - jz, 0 - jx), DW = 2.6; // the doorway faces the plaza; DW = half its width
  const gapAt = r => Math.asin(Math.min(1, (DW + .35) / r)), toPhi = th => PI / 2 - th; // half-angle of the doorway at radius r; LatheGeometry angle
  const cosT = Math.cos(TH), sinT = Math.sin(TH), at = (r, a = TH) => [jx + Math.cos(a) * r, jz + Math.sin(a) * r];
  const jin = grp(0, 0, 0, 0, outer); jin.userData.noSnow = true; // inside: no snow settles here
  { const lat = canvas(256, 256, (g, w, h) => { g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); g.lineWidth = 7; g.strokeRect(0, 0, w, h); });
    const latT = (rx, ry) => { const t = new THREE.CanvasTexture(lat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
    const glass = map => K(new THREE.MeshStandardMaterial({ color: '#e6f6ff', alphaMap: map, transparent: true, opacity: .9, roughness: .08, metalness: .45, side: THREE.DoubleSide, depthWrite: false, emissive: '#a8d8ff', emissiveIntensity: .12 }));
    const prof = [[JR - .6, 0], [JR + .7, 2.4], [JR + 1, 5], [JR + .3, 7.8], [JR - 2, 10.4], [JR - 6, 12.4], [JR - 10.5, 13.3], [7, 13.4], [4.6, 13], [3.4, 12.3]].map(([r, y]) => new THREE.Vector2(r, y));
    // the dome: a lower band with the doorway cut out, and the full upper part
    const gD = gapAt(JR), frac = 1 - gD / PI;
    const low = mesh(new THREE.LatheGeometry(prof.slice(0, 3), Math.round(72 * frac), toPhi(TH) + gD, PI * 2 - 2 * gD), glass(latT(56 * frac, 2)), jx, 0, jz, live);
    const up = mesh(new THREE.LatheGeometry(prof.slice(2), 72), glass(latT(56, 7)), jx, 0, jz, live);
    for (const d of [low, up]) { d.castShadow = d.receiveShadow = false; d.renderOrder = 3; }
    // steel rings at the base (open at the door) and at the oculus
    const steel = K(M('#eef0f6', { metalness: .6, roughness: .3 }));
    const gR = gapAt(JR - .5), r1 = mesh(new THREE.TorusGeometry(JR - .5, .25, 8, 72, PI * 2 - 2 * gR), steel, jx, .25, jz); r1.rotation.set(PI / 2, 0, TH + gR);
    const r2 = mesh(new THREE.TorusGeometry(3.4, .3, 8, 36), steel, jx, 12.3, jz); r2.rotation.x = PI / 2;
    // the doorway: two steel posts, a lintel with the sign, a little glass canopy and a welcome mat
    for (const s of [-1, 1]) { const a = TH + s * gD, [x, z] = at(JR + .45, a); cyl(.22, .22, 5.2, steel, x, 0, z, null, 12); }
    { const [x, z] = at(JR + .5); const l = box(2 * JR * Math.sin(gD) + .6, .45, .5, steel, x, 5, z); l.rotation.y = PI / 2 - TH;
      const [cx, cz] = at(JR + 2.6); const cn = box(7.4, .18, 4, K(new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: .55, roughness: .1, metalness: .4, depthWrite: false })), cx, 4.3, cz); cn.rotation.y = PI / 2 - TH; cn.castShadow = false;
      for (const s of [-1, 1]) { const [px, pz] = [cx + cosT * 1.7 - sinT * s * 3.4, cz + sinT * 1.7 + cosT * s * 3.4]; cyl(.1, .1, 4.3, steel, px, 0, pz, null, 10); H.addCirc(px, pz, .25); }
      const [mx, mz] = at(JR + 1.6); const mat = box(4.6, .03, 2, K(M('#ff9fc4', { roughness: .95 })), mx, .02, mz); mat.rotation.y = PI / 2 - TH;
      const [sx2, sz2] = at(JR + 1.05); signBoard('JEWEL', sx2, 5.55, sz2, PI / 2 - TH, 4.6, 1.1, '#7fd0a0', '#fff', .9, outer); }
    // inside: paving round the pool, a path in from the door, flower beds, benches facing the waterfall
    CTX.g = jin;
    const pave = K(M('#f3ebe2', { roughness: .85 })), grass = K(M('#7cc95a', { roughness: .95 })), stone = K(M('#e8e0d6', { roughness: .7 }));
    const walk = mesh(new THREE.RingGeometry(5.8, 13.2, 72), pave, jx, .035, jz); walk.rotation.x = -PI / 2; walk.castShadow = false;
    { const [x, z] = at(16.2); const p = box(2 * DW + .6, .02, 7.4, pave, x, .03, z); p.rotation.y = PI / 2 - TH; p.castShadow = false; }
    mesh(new THREE.LatheGeometry([[5.3, 0], [5.3, .5], [5.95, .5], [5.95, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 64), stone, jx, 0, jz);
    H.addCirc(jx, jz, 6.05);
    // garden banks stepping up to the glass, open where the path comes in, with trees on every terrace
    const tp = [[13, 0], [13, .7], [14.2, .7], [14.2, 1.9], [15.4, 1.9], [15.4, 3.1], [16.6, 3.1], [16.6, 4.3], [17.6, 4.3], [18.2, 1.2], [18.4, 0]];
    const gB = gapAt(13), bankM = K(M('#7cc95a', { roughness: .95, side: THREE.DoubleSide }));
    mesh(new THREE.LatheGeometry(tp.map(([r, y]) => new THREE.Vector2(r, y)), 64, toPhi(TH) + gB, PI * 2 - 2 * gB), bankM, jx, 0, jz);
    const capS = new THREE.Shape(tp.map(([r, y]) => new THREE.Vector2(r, y)));
    for (const s of [-1, 1]) { const c = mesh(new THREE.ShapeGeometry(capS), bankM, jx, 0, jz); c.rotation.y = -(TH + s * gB); }
    const leaf = ['#4fae5a', '#69c46a', '#3e9a52', '#8bd47a'].map(c => K(M(c, { roughness: .9 }))), trunk = K(M('#8a6a4a', { roughness: .9 }));
    const dA = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    for (const [r, y, n] of [[13.6, .7, 16], [14.8, 1.9, 18], [16, 3.1, 20], [17.1, 4.3, 22]]) for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r; if (dA(a, TH) < gapAt(r) + .14) continue; const [x, z] = at(r, a), s = .7 + RND() * .6;
      if (i % 3 === 0) { cyl(.12 * s, .16 * s, 1.6 * s, trunk, x, y, z, null, 6); sph(1 * s, leaf[i % 4], x, y + 1.9 * s, z, null, 10, 8); } else { const b = sph(.75 * s, leaf[(i + 1) % 4], x, y + .45 * s, z, null, 10, 7); b.scale.y = .75; } }
    // round flower beds on the walk, between the benches
    const fl = ['#ff8fc8', '#ffd84a', '#c7a6ff', '#ffffff', '#ff7a7a'].map(c => K(M(c, { roughness: .6 })));
    for (let k = 0; k < 6; k++) { const a = TH + (k + .5) * PI / 3, [x, z] = at(10.6, a);
      cyl(1.35, 1.4, .42, stone, x, 0, z, null, 20); cyl(1.22, 1.22, .44, grass, x, 0, z, null, 20); H.addCirc(x, z, 1.5);
      if (k % 2 === 0) { cyl(.12, .16, 1.5, trunk, x, .44, z, null, 6); sph(1.05, leaf[k % 4], x, 2.4, z, null, 12, 9); }
      else for (let f = 0; f < 9; f++) { const fa = f / 9 * PI * 2, fr = .3 + (f % 3) * .28; sph(.16, fl[(f + k) % 5], x + Math.cos(fa) * fr, .62, z + Math.sin(fa) * fr, null, 8, 6); } }
    for (let k = 1; k < 6; k++) { const a = TH + k * PI / 3, [x, z] = at(7.7, a); H.bench(x, z, Math.atan2(-Math.cos(a), -Math.sin(a))); }
    CTX.g = st;
    // the pool, the falling water and its mist
    const pool = mesh(new THREE.CircleGeometry(5.3, 40), K(M('#4aa8d0', { roughness: .08, metalness: .5, emissive: '#2a6a9a', emissiveIntensity: .3 })), jx, .3, jz, live); pool.rotation.x = -PI / 2;
    const streak = canvas(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 46; i++) { const x = Math.random() * w, y = Math.random() * h, l = 30 + Math.random() * 90, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + Math.random() * 3, l); } });
    const wt = new THREE.CanvasTexture(streak); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(6, 2); const wt2 = wt.clone(); wt2.repeat.set(9, 3); wt2.needsUpdate = true;
    const wm = K(new THREE.MeshBasicMaterial({ color: '#cfeeff', map: wt, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const wm2 = K(new THREE.MeshBasicMaterial({ color: '#ffffff', map: wt2, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const core = K(new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: .35, depthWrite: false }));
    const fall = mesh(new THREE.CylinderGeometry(3.2, 2.3, 12.2, 32, 1, true), wm, jx, 6.2, jz, live), fall2 = mesh(new THREE.CylinderGeometry(2.8, 2, 12.2, 28, 1, true), wm2, jx, 6.2, jz, live), fc = mesh(new THREE.CylinderGeometry(2.5, 1.9, 12.2, 24, 1, true), core, jx, 6.2, jz, live);
    for (const o of [fall, fall2, fc]) { o.castShadow = o.receiveShadow = false; o.renderOrder = 4; }
    const mist = []; for (let i = 0; i < 6; i++) { const s = glowSprite('#e8f6ff', 4 + i, jx + Math.cos(i) * 1.5, .8 + i * .25, jz + Math.sin(i) * 1.5, live); s.material.opacity = .35; mist.push(s); }
    const wl = new THREE.PointLight('#a8e0ff', 40, 30, 1.4); wl.position.set(jx, 9, jz); live.add(wl); const halo = glowSprite('#bfe8ff', 12, jx, 12.6, jz, live);
    const hc = new THREE.Color();
    Z.upd.push((dt, t) => { wt.offset.y += dt * 1.1; wt2.offset.y += dt * 1.6; fall.rotation.y += dt * .05;
      hc.setHSL((t * .03) % 1, .7, .85); wm.color.copy(hc); wl.color.setHSL((t * .03) % 1, .6, .75); halo.material.color.copy(hc);
      for (const [i, s] of mist.entries()) { s.material.opacity = .25 + Math.sin(t * 1.3 + i) * .1; s.position.y = .8 + i * .25 + Math.sin(t * .8 + i) * .2; } });
    // walls: the glass and the garden banks are solid, except the way in; nothing gets built inside or in front of the door
    (Z.rings = Z.rings || []).push({ x: jx, z: jz, r0: 12.9, r1: 19.6, th: TH, hw: DW, rb: 18.2, k: (DW + .35) / 13 }); // rb, k: inside the glass the garden banks fan out from the path
    (Z.noLot = Z.noLot || []).push([jx, jz, 21], [...at(25), 5]);
    Z.dry = [jx, jz, 20.6, 14];
    // the roar of the waterfall grows as you walk in (softer outside the glass)
    Z.upd.push(() => { if (Z.px == null) return; const d = Math.hypot(Z.px - jx, Z.pz - jz); setFall(d < 34 ? Math.pow(1 - d / 34, 1.4) * (d < 19 ? 1 : .45) : 0); });
  }
  batchStatic(jin);

  /* ---------- control tower: a slim shaft with a flared glass cab ---------- */
  { const tx = 48, tz = 6, ct = grp(tx, 0, tz), white = K(M('#f4f4f8', { roughness: .45 })), lilac = K(M('#c9b2ff', { roughness: .5 }));
    cyl(1.9, 2.6, 38, white, 0, 0, 0, ct, 24);
    for (let i = 0; i < 6; i++) cyl(1.95 - i * .01, 1.95 - i * .01, .5, lilac, 0, 6 + i * 5.5, 0, ct, 24);
    const cab = [[1.9, 37.5], [4.6, 40], [6.4, 41.8], [6.6, 42.4]]; mesh(new THREE.LatheGeometry(cab.map(([r, y]) => new THREE.Vector2(r, y)), 32), white, 0, 0, 0, ct);
    const glassM2 = K(new THREE.MeshStandardMaterial({ color: '#7fd8ff', emissive: '#3aa8e8', emissiveIntensity: .7, roughness: .1, metalness: .5 }));
    mesh(new THREE.LatheGeometry([[6.6, 42.4], [7.4, 45.6], [6.4, 46.4]].map(([r, y]) => new THREE.Vector2(r, y)), 32), glassM2, 0, 0, 0, ct);
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, m = box(.14, 3.4, .14, white, Math.cos(a) * 7, 42.5, Math.sin(a) * 7, ct); m.rotation.y = -a; m.rotation.z = Math.cos(a) * -.2; m.rotation.x = Math.sin(a) * .2; }
    mesh(new THREE.LatheGeometry([[6.4, 46.4], [5, 47.4], [2, 48], [.2, 48.2]].map(([r, y]) => new THREE.Vector2(r, y)), 32), lilac, 0, 0, 0, ct);
    cyl(.12, .16, 5, white, 0, 48, 0, ct, 8); cyl(.6, .6, .4, white, 0, 49.6, 0, ct, 12);
    const radar = grp(0, 50.2, 0, 0, live); radar.position.set(tx, 50.2, tz); const dish = mesh(new THREE.BoxGeometry(3.2, .7, .2), K(M('#ffffff', { roughness: .4 })), 0, .35, 0, radar); dish.castShadow = false;
    const beacon = sph(.5, K(new THREE.MeshBasicMaterial({ color: '#ff3030' })), tx, 53.3, tz, live); cyl(.06, .06, 3, white, 0, 50.2, 0, ct, 6);
    const bgl = glowSprite('#ff4040', 7, tx, 53.3, tz, live);
    Z.upd.push((dt, t) => { radar.rotation.y += dt * .9; const on = (t % 1.4) < .2; beacon.visible = bgl.visible = on; });
    box(14, 5, 10, K(M('#e6e2f0', { roughness: .6 })), 0, 0, 0, ct); box(14.4, .5, 10.4, lilac, 0, 5, 0, ct);
    Z.camBlock.push(box(14, 5, 10, K(new THREE.MeshBasicMaterial({ visible: false })), tx, 0, tz, outer)); addBox(tx, tz, 14.4, 10.4);
    signBoard('CONTROL TOWER', tx, 6.4, tz + 5.25, 0, 7, 1.1, '#5ac8e8', '#fff', .9, outer); }

  /* ---------- kitty jets on the apron: a chubby cat plane with a happy face, ears, paw prints and a curly tail ---------- */
  const pawC = canvas(128, 128, (c, w) => { c.clearRect(0, 0, w, w); c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(64, 82, 32, 26, 0, 0, 7); c.fill(); for (const [px, py, r] of [[24, 46, 0], [48, 26, 0], [80, 26, 0], [104, 46, 0]]) { c.beginPath(); c.ellipse(px, py, 13, 16, (px - 64) * .008, 0, 7); c.fill(); } });
  const faceC = canvas(512, 384, (g) => {
    g.clearRect(0, 0, 512, 384); g.fillStyle = '#fffafc'; g.beginPath(); g.ellipse(256, 300, 250, 150, 0, 0, 7); g.fill(); // white muzzle and chin
    g.fillStyle = 'rgba(255,120,150,.5)'; for (const x of [112, 400]) { g.beginPath(); g.ellipse(x, 258, 44, 26, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#3a2433'; g.lineCap = 'round'; g.lineWidth = 15; for (const x of [168, 344]) { g.beginPath(); g.arc(x, 176, 40, PI * 1.12, PI * 1.88); g.stroke(); } // happy closed eyes
    g.fillStyle = '#ff6f9a'; g.beginPath(); g.moveTo(236, 214); g.quadraticCurveTo(256, 206, 276, 214); g.quadraticCurveTo(268, 236, 256, 238); g.quadraticCurveTo(244, 236, 236, 214); g.fill(); // nose
    g.fillStyle = '#8a1f3a'; g.beginPath(); g.moveTo(206, 250); g.quadraticCurveTo(256, 262, 306, 250); g.quadraticCurveTo(300, 318, 256, 322); g.quadraticCurveTo(212, 318, 206, 250); g.fill(); // open smile
    g.fillStyle = '#ff8fae'; g.beginPath(); g.ellipse(256, 300, 30, 18, 0, 0, 7); g.fill();
    g.strokeStyle = '#3a2433'; g.lineWidth = 8; g.beginPath(); g.moveTo(256, 238); g.lineTo(256, 252); g.stroke();
    g.lineWidth = 5; for (const s of [-1, 1]) for (const [dy, ey] of [[-10, -26], [6, 4], [22, 34]]) { g.beginPath(); g.moveTo(256 + s * 150, 262 + dy); g.lineTo(256 + s * 246, 262 + ey); g.stroke(); } });
  // door texture: canvas x runs from the top of the door (0) to the sill (256), canvas y runs across it
  const doorC = canvas(256, 128, (c) => { c.clearRect(0, 0, 256, 128); const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    c.fillStyle = '#fdfbff'; rr(8, 4, 240, 120, 26); c.fill(); const gr = c.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#3a2a4a'); gr.addColorStop(1, '#5a3a5a'); c.fillStyle = gr; rr(20, 16, 216, 96, 18); c.fill();
    c.fillStyle = 'rgba(255,200,230,.55)'; c.beginPath(); c.ellipse(70, 64, 20, 26, 0, 0, 7); c.fill(); c.fillStyle = '#ff8fb8'; c.fillRect(220, 16, 16, 96); });
  const pawT = tex(pawC), faceT = tex(faceC), doorT = tex(doorC), DZ = 4.1;
  const stepM = K(M('#d6dae4', { metalness: .55, roughness: .35 })), cabM = K(M("#6a90c8", { roughness: .1, metalness: .4 }));
  const jet = (x, z, ry, liv, s = 1, p = st, stairs = false) => {
    const g = grp(x, 0, z, ry, p); g.scale.setScalar(s); const Y = 4.4;
    const col = K(M(liv, { roughness: .28, metalness: .12 })), colD = K(M(liv, { roughness: .28, metalness: .12, side: THREE.DoubleSide })), white = K(M('#fdfbff', { roughness: .3 })), dark = K(M('#2e3550', { roughness: .2, metalness: .4 })), silver = K(M('#e2e6ee', { metalness: .75, roughness: .22 }));
    const glassW = K(M('#5a7ab8', { roughness: .08, metalness: .5, emissive: '#bfe0ff', emissiveIntensity: .25 })), inner = K(M('#ff9fbe', { roughness: .85 }));
    const pawM = K(new THREE.MeshBasicMaterial({ map: pawT, transparent: true, depthWrite: false })), faceM = K(new THREE.MeshStandardMaterial({ map: faceT, transparent: true, roughness: .35, depthWrite: false }));
    // chubby body (lathe along y, laid along +z), white belly, and the big round head
    const fp = [[0, -13.2], [1.3, -12.8], [2.2, -11.2], [2.8, -8], [3.05, -4], [3.05, 4.5]], rAt = zz => { for (let i = 1; i < fp.length; i++) if (zz <= fp[i][1]) { const [r0, y0] = fp[i - 1], [r1, y1] = fp[i]; return r0 + (r1 - r0) * (zz - y0) / (y1 - y0); } return 3.05; };
    const L = (pts, a0, al) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 32, a0, al);
    const f = mesh(L(fp), col, 0, Y, 0, g); f.rotation.x = PI / 2;
    const bl = mesh(L(fp.map(([r, y]) => [r * 1.012, y]), -1, 2), white, 0, Y, 0, g); bl.rotation.x = PI / 2;
    const head = mesh(new THREE.SphereGeometry(3.3, 32, 20), col, 0, Y + .15, 6.4, g); head.scale.set(1, .96, 1.06);
    const face = mesh(new THREE.SphereGeometry(3.33, 32, 20, PI / 2 - 1.15, 2.3, .62, 1.75), faceM, 0, Y + .15, 6.4, g); face.scale.set(1, .96, 1.06); face.castShadow = false; face.renderOrder = 2;
    for (const sx of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(1.25, 2.4, 14), col, sx * 1.75, Y + 3.5, 6.1, g); e.scale.z = .55; e.rotation.z = -sx * .32;
      const ei = mesh(new THREE.ConeGeometry(.8, 1.6, 12), inner, sx * 1.72, Y + 3.3, 6.55, g); ei.scale.z = .3; ei.rotation.z = -sx * .32; }
    // round windows with silver rims, and a paw on each side
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const wz = 2.4 - i * 2.3, r = rAt(wz); const ring = mesh(new THREE.TorusGeometry(.56, .13, 6, 18), silver, sx * r, Y + .7, wz, g); ring.rotation.y = PI / 2; const gl = mesh(new THREE.CircleGeometry(.5, 18), glassW, sx * (r + .02), Y + .7, wz, g); gl.rotation.y = sx * PI / 2; gl.castShadow = false; }
      const pz = -8.4, pw = mesh(new THREE.PlaneGeometry(2.1, 2.1), pawM, sx * (rAt(pz) + .05), Y + .2, pz, g); pw.rotation.y = sx * PI / 2; pw.castShadow = false; }
    // stubby rounded wings, low on the body, each with a chubby engine (paw on the cowling)
    const wing = sx => { const sh = new THREE.Shape(), P2 = (a, b) => [sx * a, b]; sh.moveTo(...P2(1.8, 2.2)); sh.lineTo(...P2(9.6, -1.1)); sh.quadraticCurveTo(...P2(11.8, -1.8), ...P2(10.9, -3.4)); sh.lineTo(...P2(1.8, -3.8)); sh.closePath();
      const w = mesh(new THREE.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: true, bevelSize: .35, bevelThickness: .35, bevelSegments: 4, curveSegments: 10 }), col, 0, Y - .9, 0, g); w.rotation.x = PI / 2;
      const ex = sx * 6, ey = Y - 2.65, ez = .4; const cw = mesh(new THREE.CylinderGeometry(1.3, 1.1, 3.6, 22, 1, true), colD, ex, ey, ez, g); cw.rotation.x = PI / 2; const cin = mesh(new THREE.CylinderGeometry(1.14, 1, 3.5, 22, 1, true), dark, ex, ey, ez, g); cin.rotation.x = PI / 2; cin.material.side = THREE.BackSide; const exh = mesh(new THREE.ConeGeometry(.75, 1, 18), silver, ex, ey, ez - 2.2, g); exh.rotation.x = -PI / 2;
      const lip = mesh(new THREE.TorusGeometry(1.2, .2, 8, 22), silver, ex, ey, ez + 1.8, g); lip.castShadow = false;
      const fan = mesh(new THREE.CircleGeometry(1.12, 22), dark, ex, ey, ez + 1.2, g); for (let k = 0; k < 8; k++) { const bl = box(.12, .95, .05, silver, 0, 0, 0, g); bl.position.set(ex + Math.sin(k / 8 * PI * 2) * .55, ey + Math.cos(k / 8 * PI * 2) * .55, ez + 1.25); bl.rotation.set(0, .5, -k / 8 * PI * 2); } fan.castShadow = false; const cone = mesh(new THREE.ConeGeometry(.35, .6, 12), silver, ex, ey, ez + 1.5, g); cone.rotation.x = PI / 2;
      box(.4, 1, 1.6, col, ex, ey + .7, ez - .2, g);
      const ep = mesh(new THREE.PlaneGeometry(1.3, 1.3), pawM, ex + sx * 1.24, ey, ez - .4, g); ep.rotation.y = sx * PI / 2; ep.castShadow = false; };
    wing(-1); wing(1);
    // rounded tail fin with a paw, little tailplanes, and a curly kitty tail
    { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(5.4, 0); sh.quadraticCurveTo(6, 4.8, 4.6, 5.9); sh.quadraticCurveTo(3.2, 6.6, 2.5, 5.2); sh.closePath();
      const fin = mesh(new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 2, curveSegments: 10 }), col, -.25, Y + 1.6, -6.4, g); fin.rotation.y = PI / 2;
      for (const sx of [-1, 1]) { const pw = mesh(new THREE.PlaneGeometry(2.2, 2.2), pawM, sx * .45, Y + 4.4, -9.9, g); pw.rotation.y = sx * PI / 2; pw.castShadow = false; }
      for (const sx of [-1, 1]) { const tp = new THREE.Shape(), P2 = (a, b) => [sx * a, b]; tp.moveTo(...P2(1, .6)); tp.lineTo(...P2(4.4, -.8)); tp.quadraticCurveTo(...P2(5.4, -1.2), ...P2(4.8, -2.2)); tp.lineTo(...P2(1, -2.2)); tp.closePath();
        const t2 = mesh(new THREE.ExtrudeGeometry(tp, { depth: .3, bevelEnabled: true, bevelSize: .12, bevelThickness: .1, bevelSegments: 2, curveSegments: 8 }), col, 0, Y + .3, -9.6, g); t2.rotation.x = PI / 2; }
      const curl = new THREE.CatmullRomCurve3([[0, .4, -12.4], [0, 1.2, -14.4], [0, 3.2, -15.6], [0, 5.4, -15.2], [0, 6.4, -13.8], [0, 5.8, -12.9]].map(([a, b, c]) => new THREE.Vector3(a, Y + b, c)));
      mesh(new THREE.TubeGeometry(curl, 40, .62, 12), col, 0, 0, 0, g); sph(.62, col, 0, Y + 5.8, -12.9, g, 14, 10); }
    // an open front door on the left, and (parked jets only) proper air stairs right up against it
    { const dm = K(new THREE.MeshStandardMaterial({ map: doorT, transparent: true, roughness: .4, depthWrite: false, side: THREE.DoubleSide })), d = mesh(new THREE.CylinderGeometry(3.07, 3.07, 1.3, 12, 1, true, 4.25, .74), dm, 0, Y, DZ, g); d.rotation.x = PI / 2; d.castShadow = false; d.renderOrder = 2; }
    if (stairs) {
      const sg = grp(0, 0, DZ, 0, g), sill = Y - .78, X0 = -Math.sqrt(3.05 * 3.05 - .78 * .78) - .02, N = 12, rise = sill / N, run = .42, X1 = X0 - 1.2, XE = X1 - N * run;
      box(1.3, .1, 1.7, stepM, X0 - .62, sill - .1, 0, sg); // top landing, touching the body under the door
      for (let i = 1; i < N; i++) box(run + .04, .08, 1.5, stepM, X1 - (i - .5) * run, sill - i * rise - .08, 0, sg);
      const L = Math.hypot(XE - X1, sill), ang = Math.atan2(sill, X1 - XE);
      for (const zz of [-.8, .8]) { const sr = box(L + .3, .32, .09, yM, 0, 0, 0, sg); sr.position.set((X1 + XE) / 2, sill / 2 - .05, zz); sr.rotation.z = ang;
        const hr = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[XE + .1, 1.05, zz], [X1, sill + 1.05, zz], [X0 - .05, sill + 1.05, zz]].map(q => new THREE.Vector3(...q))), 24, .055, 6); mesh(hr, wM, 0, 0, 0, sg);
        for (let k = 0; k <= 4; k++) { const px = XE + .1 + (X1 - XE - .1) * k / 4, py = (px - XE) * Math.tan(ang); cyl(.035, .035, 1.05, wM, px, py, zz, sg, 6); }
        cyl(.035, .035, 1.05, wM, X0 - .6, sill, zz, sg, 6); }
      // the stair truck underneath: chassis, wheels, and legs holding up the landing
      const c0 = XE + 1.7, c1 = X0 - .5; box(c1 - c0, .45, 1.9, wM, (c0 + c1) / 2, .35, 0, sg); box(1.5, .7, 1.84, yM, X0 - 1.4, .8, 0, sg); box(1.3, .5, 1.9, cabM, X0 - 1.4, 1.07, 0, sg);
      for (const wx of [c0 + .5, X0 - 2.6]) for (const zz of [-.95, .95]) { const w = mesh(new THREE.CylinderGeometry(.38, .38, .25, 14), dark, wx, .38, zz, sg); w.rotation.x = PI / 2; }
      for (const zz of [-.7, .7]) box(.18, sill - 1.6, .18, yM, X0 - .9, 1.5, zz, sg);
    }
    // landing gear
    for (const [gx, gz] of [[0, 7.2], [-2.3, -1], [2.3, -1]]) { cyl(.14, .14, 2.2, silver, gx, 0, gz, g, 8); for (const o of [-.28, .28]) { const w = mesh(new THREE.CylinderGeometry(.55, .55, .45, 16), dark, gx + o, .55, gz, g); w.rotation.z = PI / 2; } }
    return g;
  };
  const LIV = ['#ff7eb6', '#6fb0ff', '#9a2a45'], coneM = K(M('#ff7a3a', { roughness: .6 })), wM = K(M('#ffffff', { roughness: .5 })), yM = K(M('#ffd23a', { roughness: .6 }));
  const local = (x, z, ry, lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz];
  for (const [x, z, ry, liv] of [[-18, 40, .3, LIV[0]], [25, 44, -.4, LIV[1]], [-60, 47, .5, LIV[2]]]) { jet(x, z, ry, liv, 1, st, true);
    // only what really is down there is solid: the low belly, the engines and the wheels. The wings and the tail are high enough to walk under (the camera ducks under the wing too)
    addBox(...local(x, z, ry, 0, -1), 4.2, 20, ry); for (const e of [-1, 1]) { addBox(...local(x, z, ry, e * 6, .1), 2.7, 4.6, ry); addCirc(...local(x, z, ry, e * 2.3, -1), .7); }
    { const wg = grp(x, 0, z, ry); Z.camBlock.push(box(23, 1.3, 5.6, K(new THREE.MeshBasicMaterial({ visible: false })), 0, 2.5, -1, wg)); }
    addBox(...local(x, z, ry, -6.375, DZ), 5.75, 2, ry); // the air stairs: ends at the bottom step
    outer.add(cones([[2.1, 9.1], [0, 9.3], [-2.1, 9.1], [2.2, 7.2], [2.2, 5.2], [-2.2, 7.2], [2.2, 3.2], [-2.2, 3.2], [2.2, 1.2], [-2.2, 1.2], [2.2, -1], [-2.2, -1], [2.2, -3.2], [-2.2, -3.2], [2.2, -5.4], [-2.2, -5.4], [-2.2, 5.8], [2.2, -6.8], [-2.2, -6.8], [2.2, -9.6], [-2.2, -9.6], [2.1, -8.2], [2.1, -11], [0, -11.2], [-2.1, -11], [-2.1, -8.2], [7.4, 2.5], [4.7, 2.5], [-7.4, 2.5], [-4.7, 2.5], [7.4, -2.3], [4.7, -2.3], [-7.4, -2.3], [-4.7, -2.3]].map(([a, b]) => local(x, z, ry, a, b)))); // cones round everything a kitty can't walk through
    for (let k = 0; k < 4; k++) { const [cx, cz] = local(x, z, ry, 3.5, -17.5 + k * 1.4); cyl(.02, .28, .7, coneM, cx, 0, cz, null, 10); cyl(.18, .23, .12, wM, cx, .3, cz, null, 10); } }
  // a kitty jet: taxis to the end of the runway, waits while the edge lights sweep down the runway like a slide, then rolls and takes off
  const RW = { x: -210, lit: 0, sweep: -1, roll: false };
  { const fly = jet(0, 0, PI / 2, LIV[2], .9, live); batchStatic(fly); let prev = 0;
    Z.upd.push((dt, t) => { const tt = t % 64; let x, lit = 0, sweep = -1;
      if (tt < 10) { const u = tt / 10; x = -210 + 115 * (1 - (1 - u) * (1 - u)); }
      else if (tt < 17) { x = -95; if (tt >= 11 && tt < 16.4) { const u = (tt - 11) % 1.8; sweep = u < 1.5 ? -95 + u / 1.5 * 270 : -1; } lit = Math.min(1, Math.max(0, (tt - 11) / 5)); }
      else { const s = tt - 17; x = -95 + 2 * s * s; lit = tt < 30 ? 1 : Math.max(0, 1 - (tt - 30) / 4); }
      const lift = Math.max(0, x - 10); fly.position.set(x, lift * lift * .0032 + lift * .05, 74); fly.rotation.set(0, PI / 2, 0); fly.rotateX(-Math.min(.24, lift * .006));
      fly.visible = tt < 34 && x < 430; RW.x = x; RW.lit = lit; RW.sweep = sweep; RW.roll = tt >= 17 && tt < 30;
      if (prev < 17 && tt >= 17 && Z.pz != null && Z.pz > 0) sfx.jet(Math.max(.2, 1 - Math.abs(Z.pz - 74) / 90)); prev = tt; }); }
  // a little baggage train looping between the parked jets and the runway
  { const train = grp(0, 0, 0, 0, live), tug = K(M('#ffd23a', { roughness: .5 })), cart = K(M('#8fb8ff', { roughness: .6 })), bag = ['#ff8fb8', '#ffe066', '#9be58a', '#c7a6ff'].map(c => K(M(c, { roughness: .6 })));
    const tyreM = K(M('#2a2632')), parts = []; for (let i = 0; i < 4; i++) { const g = grp(0, 0, 0, 0, train); if (!i) { box(1.4, .8, 2, tug, 0, .3, 0, g); box(1.2, .7, .9, cart, 0, 1.1, -.3, g); } else { box(1.3, .15, 1.8, cart, 0, .45, 0, g); for (let b = 0; b < 3; b++) box(.5, .45, .6, bag[(i + b) % 4], -.35 + (b % 2) * .7, .6, -.5 + b * .5, g); }
      for (const [wx, wz] of [[-.6, .6], [.6, .6], [-.6, -.6], [.6, -.6]]) { const w = mesh(new THREE.CylinderGeometry(.2, .2, .15, 10), tyreM, wx, .2, wz, g); w.rotation.z = PI / 2; } batchStatic(g); parts.push(g); }
    const path = new THREE.CatmullRomCurve3([[-74, 61], [0, 61], [74, 61], [79, 63], [74, 65], [0, 65], [-74, 65], [-79, 63]].map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), len = path.getLength();
    Z.upd.push((dt, t) => { for (const [i, g] of parts.entries()) { const u = ((t * 5 - i * 2.6) / len % 1 + 1) % 1; path.getPointAt(u, a); path.getPointAt((u + .002) % 1, b); g.position.copy(a); g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); } }); }

  /* ---------- runway and apron markings, with sequenced lights ---------- */
  { const rw = K(M('#4a4652', { roughness: .95 })), wh = K(M('#ffffff', { roughness: .8 })), yl = K(M('#ffd23a', { roughness: .8 }));
    box(320, .04, 16, rw, 0, .015, 74); for (let x = -150; x <= 150; x += 10) box(5, .02, .5, wh, x, .05, 74); for (const s of [-1, 1]) box(320, .02, .35, wh, 0, .05, 74 + s * 7.4);
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) box(1, .02, 5, wh, -140 + k * 1.6, .05, 74 + s * 4); // threshold piano keys
    box(150, .02, .3, yl, 0, .05, 59); box(150, .02, .3, yl, 0, .05, 67);
    const N = 64, pos = new Float32Array(N * 3), cols = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const s = i % 2 ? 1 : -1, x = -158 + Math.floor(i / 2) * 10; pos.set([x, .3, 74 + s * 8.2], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(cols, 3).setUsage(THREE.DynamicDrawUsage));
    const pts = new THREE.Points(geo, K(new THREE.PointsMaterial({ map: CTX.DOT, size: 1.6, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); pts.frustumCulled = false; pts.layers.set(1); live.add(pts);
    Z.upd.push((dt, t) => { for (let i = 0; i < N; i++) { const j = Math.floor(i / 2), x = -158 + j * 10; let k = 0, p = 0;
        if (RW.sweep >= 0) { const d = RW.sweep - x; if (d >= 0 && d < 34) k = 1 - d / 34; }          // the slide: a bright run of lights racing down the runway
        if (RW.roll) { const d = x - RW.x; if (d > 0 && d < 60) p = .5 + .5 * Math.sin(t * 16 - x * .35); } // and a chase just ahead of the rolling jet
        const L = RW.lit; cols[i * 3] = .4 + L * .5 + k * .6 + p * .3; cols[i * 3 + 1] = .33 + L * .45 + k * .35 + p * .25; cols[i * 3 + 2] = .2 + L * .3 + k * .7 + p * .4; }
      geo.attributes.color.needsUpdate = true; }); }

  /* ---------- airside fence: kitties stay on the apron side, the runway is for planes ---------- */
  { const fz = 58.7, glassF = K(new THREE.MeshStandardMaterial({ color: '#dff2ff', transparent: true, opacity: .32, roughness: .1, metalness: .3, depthWrite: false, side: THREE.DoubleSide })), railM = K(M('#ffb8d6', { roughness: .5 })), postM = K(M('#ffffff', { roughness: .4, metalness: .2 }));
    box(172, .45, .35, postM, 0, 0, fz); const gl = box(172, 1.3, .06, glassF, 0, .45, fz); gl.castShadow = false; box(172, .12, .2, railM, 0, 1.75, fz);
    for (let x = -86; x <= 86; x += 4) { cyl(.07, .07, 1.85, postM, x, 0, fz, null, 8); sph(.11, railM, x, 1.9, fz, null, 8, 6); }
    signBoard('AIRSIDE · PLANES ONLY', 0, 2.2, fz - .2, PI, 5.6, .7, '#ff8fb8', '#fff', .7, outer); }

  /* ---------- kinetic rain: a grid of golden droplets rising and falling in waves under a canopy ---------- */
  { const kx = 26, kz = -12, n = 9, sp = .75, roof = K(M('#f6f0ff', { roughness: .5 })), post = K(M('#ffffff', { roughness: .4, metalness: .2 }));
    for (const [px, pz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { cyl(.16, .2, 6.6, post, kx + px, 0, kz + pz, null, 10); addCirc(kx + px, kz + pz, .35); }
    box(9.4, .35, 9.4, roof, kx, 6.6, kz); box(8.4, .1, 8.4, K(M('#fff1c8', { emissive: '#ffd89a', emissiveIntensity: .5 })), kx, 6.55, kz);
    const dg = new THREE.SphereGeometry(.17, 12, 10); { const p = dg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { p.setX(i, p.getX(i) * (1 - y / .17 * .8)); p.setZ(i, p.getZ(i) * (1 - y / .17 * .8)); p.setY(i, y * 1.9); } } dg.computeVertexNormals(); }
    const dm = K(M('#ffc94a', { metalness: .75, roughness: .22, emissive: '#b07a10', emissiveIntensity: .35 })), drops = new THREE.InstancedMesh(dg, dm, n * n); drops.castShadow = true; live.add(drops);
    const wg = new THREE.BufferGeometry(), wp = new Float32Array(n * n * 6); wg.setAttribute('position', new THREE.BufferAttribute(wp, 3).setUsage(THREE.DynamicDrawUsage));
    const wires = new THREE.LineSegments(wg, K(new THREE.LineBasicMaterial({ color: '#d8d0e8', transparent: true, opacity: .5 }))); wires.frustumCulled = false; live.add(wires);
    const m4 = new THREE.Matrix4();
    Z.upd.push((dt, t) => { let k = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = kx + (i - (n - 1) / 2) * sp, z = kz + (j - (n - 1) / 2) * sp, ph = (t * .5) % 3;
      const y = 3.6 + Math.sin(t * .9 + i * .55 + Math.sin(t * .3) * j * .4) * 1.2 * (ph < 1 ? 1 : ph < 2 ? Math.cos((ph - 1) * PI) : 1) + Math.cos(t * .7 + j * .5) * .5;
      m4.makeTranslation(x, y, z); drops.setMatrixAt(k, m4); wp.set([x, 6.5, z, x, y + .3, z], k * 6); k++; }
      drops.instanceMatrix.needsUpdate = true; wg.attributes.position.needsUpdate = true; });
    signBoard('KINETIC RAIN', kx, 7.5, kz + 4.75, 0, 6, 1, '#ffb020', '#fff', .9, outer); }

  /* ---------- sunflower garden with butterflies, and orchid planters along the kerb ---------- */
  { const sx = -14, sz = -12, R = 5.2, rim = K(M('#e8d8c8', { roughness: .8 })), soil = K(M('#8a6a4a', { roughness: 1 }));
    cyl(R + .3, R + .3, .5, rim, sx, 0, sz, null, 32); cyl(R, R, .52, soil, sx, 0, sz, null, 32); addCirc(sx, sz, R + .4);
    const sfC = canvas(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#ffcc1a'; for (let i = 0; i < 18; i++) { g.save(); g.translate(64, 64); g.rotate(i / 18 * PI * 2); g.beginPath(); g.ellipse(0, -38, 9, 22, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#ffe066'; for (let i = 0; i < 18; i++) { g.save(); g.translate(64, 64); g.rotate((i + .5) / 18 * PI * 2); g.beginPath(); g.ellipse(0, -34, 6, 16, 0, 0, 7); g.fill(); g.restore(); } const gr = g.createRadialGradient(64, 64, 2, 64, 64, 24); gr.addColorStop(0, '#5a3a1a'); gr.addColorStop(1, '#8a5a2a'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 24, 0, 7); g.fill(); });
    const sfM = K(new THREE.MeshStandardMaterial({ map: tex(sfC), transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .7 })), stem = K(M('#5aa840', { roughness: .8 })), lf = K(M('#6ab84a', { roughness: .8, side: THREE.DoubleSide }));
    for (let i = 0; i < 34; i++) { const a = RND() * PI * 2, d = Math.sqrt(RND()) * (R - .6), x = sx + Math.cos(a) * d, z = sz + Math.sin(a) * d, h = 1.4 + RND() * 1.3;
      cyl(.045, .06, h, stem, x, .5, z, null, 6); const head = mesh(new THREE.PlaneGeometry(1, 1), sfM, x, .5 + h + .1, z); head.lookAt(x + (x - sx) * .3 + 3, .5 + h + 1.2, z + (z - sz) * .3 + 6); head.castShadow = false;
      const l = mesh(new THREE.CircleGeometry(.22, 8), lf, x + .15, .5 + h * .5, z); l.rotation.set(-1, a, .4); l.scale.y = 1.8; }
    signBoard('SUNFLOWER GARDEN', sx, 1.2, sz + R + .5, 0, 5.4, .9, '#ffb020', '#fff', .8, outer);
    // butterflies: two wings that flap, wandering over the flowers
    const bfC = canvas(64, 64, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(36, 22, 24, 18, -.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(34, 46, 16, 13, .4, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(40, 22, 6, 0, 7); g.fill(); });
    const bft = tex(bfC), bfs = [];
    for (let i = 0; i < 9; i++) { const g = grp(0, 0, 0, 0, live), m = K(new THREE.MeshBasicMaterial({ map: bft, color: ['#ff8fd0', '#8fd8ff', '#ffd84a', '#c7a6ff', '#9be58a'][i % 5], transparent: true, alphaTest: .3, side: THREE.DoubleSide }));
      const ws = [-1, 1].map(s => { const pv = new THREE.Group(); g.add(pv); const w = new THREE.Mesh(new THREE.PlaneGeometry(.34, .34), m); w.position.x = s * .17; w.scale.x = s; pv.add(w); return pv; });
      bfs.push({ g, ws, ph: RND() * 9, r: 1.5 + RND() * 3.5, cx: i < 6 ? sx : 26, cz: i < 6 ? sz : -18, sp: .3 + RND() * .3 }); }
    Z.upd.push((dt, t) => { for (const b of bfs) { const a = t * b.sp + b.ph; b.g.position.set(b.cx + Math.cos(a) * b.r + Math.sin(a * 2.3) * .6, 2.6 + Math.sin(a * 3) * .5, b.cz + Math.sin(a * 1.3) * b.r); b.g.rotation.y = -a + PI / 2; const f = Math.sin(t * 18 + b.ph) * .9; b.ws[0].rotation.y = f; b.ws[1].rotation.y = -f; } });
    // orchid planters between the tree columns (purple and pink sprays on arching stems)
    const pot = K(M('#ffffff', { roughness: .5 })), orch = ['#c45ad6', '#ff8fd0', '#e8a8ff', '#ffffff'].map(c => K(M(c, { roughness: .5 }))), ost = K(M('#4a8a30', { roughness: .8 }));
    for (let x = -55; x <= 55; x += 22) { const z = -28.5; cyl(.9, .7, .8, pot, x, 0, z, null, 14); sph(.75, K(M('#5aa840', { roughness: .9 })), x, .8, z, null, 10, 6).scale.y = .45; addCirc(x, z, 1);
      for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 + x, pts = []; for (let s = 0; s <= 6; s++) { const u = s / 6; pts.push(new THREE.Vector3(x + Math.cos(a) * u * .8, .9 + Math.sin(u * PI * .8) * 1.1, z + Math.sin(a) * u * .8)); }
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .025, 4), ost, 0, 0, 0);
        for (let f = 2; f <= 6; f++) { const p = pts[f]; const b = sph(.12, orch[(k + f) % 4], p.x, p.y - .08, p.z, null, 8, 6); b.scale.set(1.2, .7, 1.2); } } } }

  // lamps and palms along the plaza edges, a few flower beds
  // street lights stand on the kerb on both sides of the terminal road (z -25.6 to -19.6), never in the lanes
  for (let i = 0; i < 8; i++) H.lamp(-63 + i * 18, -18.7, '#ffe0b0', 6);
  for (let i = 0; i < 7; i++) H.lamp(-66 + i * 22, -26.5, '#ffe0b0', 6); // between the orchid planters
  for (let i = 0; i < 6; i++) H.palm(-68 + i * 27, -18.5 + (i % 2) * 1.5, 1);

  CTX.g = outer;
  batchStatic(st);
}
