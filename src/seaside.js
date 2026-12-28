// East Coast Park sea life: big ships sailing along the horizon, sailboats and a tug further out, little
// boats with kitties paddling and putting about near the shore, plus a beach camp with a BBQ pit and a tent.
import { THREE, CTX, PI, M, mesh, box, cyl, sph, grp } from './core.js';
import { makeAvatar, randomLook } from './avatar.js';
import { rbox } from './props.js';
import { batchStatic } from './town.js';

const K = m => { m.userData.keep = true; return m; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, rx = 1, ry = 1) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
const WATER_Y = .16;

/* ---------- textures ---------- */
function windowsTex(rows, cols, wall, glass, lit = .15) {
  const [c, g] = cv(512, 128); g.fillStyle = wall; g.fillRect(0, 0, 512, 128); const rh = 128 / rows, cw = 512 / cols;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { g.fillStyle = Math.random() < lit ? '#ffe9a8' : glass; g.fillRect(k * cw + cw * .18, r * rh + rh * .28, cw * .64, rh * .44); }
  return c;
}
function containerTex() {
  const [c, g] = cv(64, 64); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
  for (let x = 0; x < 64; x += 4) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, 0, 1.5, 64); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 2, 0, 1, 64); }
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 64, 3); g.fillRect(0, 61, 64, 3); g.fillRect(0, 0, 3, 64); g.fillRect(61, 0, 3, 64);
  return c;
}
function wakeTex() {
  const [c, g] = cv(128, 256);
  for (let i = 0; i < 220; i++) { const t = Math.random(), y = t * 256, spread = 8 + t * 54, sd = Math.random() < .5 ? -1 : 1, x = 64 + sd * spread * (.75 + Math.random() * .3);
    g.fillStyle = `rgba(255,255,255,${(1 - t) * (.35 + Math.random() * .4)})`; g.beginPath(); g.ellipse(x, y, 2 + Math.random() * 5, 1.5 + Math.random() * 3, 0, 0, 7); g.fill(); }
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(56, 0, 16, 256);
  return c;
}
function smokeTex() {
  const [c, g] = cv(64, 64); const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(235,235,235,.7)'); gr.addColorStop(.6, 'rgba(220,220,220,.25)'); gr.addColorStop(1, 'rgba(220,220,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c;
}

/* ---------- hulls ---------- */
// top-view outline with a pointed bow at +x, extruded up into a hull; y=0 is the keel
export function hullGeo(L, W, H, bow = .22, stern = .06) {
  const s = new THREE.Shape(), b = L * bow, hw = W / 2;
  s.moveTo(-L / 2 + L * stern, -hw); s.lineTo(L / 2 - b, -hw); s.quadraticCurveTo(L / 2 - b * .25, -hw * .85, L / 2, 0); s.quadraticCurveTo(L / 2 - b * .25, hw * .85, L / 2 - b, hw);
  s.lineTo(-L / 2 + L * stern, hw); s.quadraticCurveTo(-L / 2, hw, -L / 2, hw * .6); s.lineTo(-L / 2, -hw * .6); s.quadraticCurveTo(-L / 2, -hw, -L / 2 + L * stern, -hw);
  const g = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-PI / 2);
  // narrow the bottom so the hull has a rounded belly instead of straight walls
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / H, k = .72 + .28 * Math.min(1, y * 1.6); p.setZ(i, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
function bigShip(kind, R) {
  const g = new THREE.Group(); const L = kind === 'cruise' ? 86 : 70 + R() * 18, W = L * .15, H = kind === 'cruise' ? 6.5 : 5.2;
  const hullCol = kind === 'cruise' ? '#f4f6fa' : ['#24457a', '#2c2f38', '#7a2a2a', '#2a5a4a'][(R() * 4) | 0];
  const hull = new THREE.Mesh(hullGeo(L, W, H), K(M(hullCol, { roughness: .55 }))); g.add(hull);
  const anti = new THREE.Mesh(hullGeo(L * 1.003, W * 1.01, H * .32), K(M('#a8342c', { roughness: .7 }))); anti.position.y = -.01; g.add(anti);
  const deck = H, white = K(M('#f2f2f0', { roughness: .6 }));
  if (kind === 'container') {
    const cols = ['#c8463a', '#2f6fb5', '#e8a63a', '#3f9a5a', '#8a8f96', '#d8d4c8', '#6a4aa8', '#e07a3a'], ct = K(new THREE.MeshStandardMaterial({ map: tex(containerTex()), roughness: .7 }));
    const nx = Math.floor(L * .55 / 3.4), nz = 5, ny = 3, im = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 1.3, 1.25), ct, nx * nz * ny); const m4 = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
    for (let i = 0; i < nx; i++) { const h = 1 + ((R() * ny) | 0); for (let k = 0; k < nz; k++) for (let j = 0; j < h; j++) { m4.makeTranslation(-L * .2 + i * 3.4, deck + .65 + j * 1.32, (k - (nz - 1) / 2) * 1.3); im.setMatrixAt(n, m4); im.setColorAt(n, col.set(cols[(R() * cols.length) | 0])); n++; } }
    im.count = n; g.add(im);
  } else if (kind === 'tanker') {
    const pm = K(M('#c9b04a', { roughness: .5, metalness: .3 })); for (let i = 0; i < 3; i++) cyl(.18, .18, L * .6, pm, 0, 0, 0, g, 6).rotation.z = PI / 2, g.children[g.children.length - 1].position.set(L * .05, deck + .4, (i - 1) * .8);
    for (let i = 0; i < 6; i++) cyl(.5, .5, .5, pm, -L * .2 + i * L * .1, deck, 0, g, 10);
  }
  if (kind === 'cruise') {
    const wt = tex(windowsTex(2, 24, '#f4f6fa', '#3a5a7a', .3), 3, 1), wm = K(M('#ffffff', { map: wt, roughness: .4 }));
    for (let i = 0; i < 4; i++) { const w = L * (.78 - i * .12), d = W * (.9 - i * .06); const b = box(w, 1.6, d, [wm, wm, white, white, wm, wm], -L * .04 - i * 1.5, deck + i * 1.6, 0, g); }
    const fn = cyl(1.4, 1.6, 3.2, K(M('#2f6fb5', { roughness: .5 })), -L * .2, deck + 6.4, 0, g, 16); fn.scale.z = .7;
    box(L * .7, .14, W * 1.01, K(M('#2f6fb5', { roughness: .5 })), -L * .03, deck - 1.6, 0, g);
  } else {
    // bridge house at the stern with a funnel
    const wt = tex(windowsTex(4, 6, '#f2f2f0', '#2a3a4a', .12), 1, 1), wm = K(M('#ffffff', { map: wt, roughness: .5 }));
    const bx = -L * .38; box(L * .1, 6.5, W * .9, [wm, wm, white, white, wm, wm], bx, deck, 0, g); box(L * .12, .3, W * 1.05, white, bx, deck + 6.5, 0, g);
    const fn = cyl(.9, 1.05, 3.4, K(M(['#e8a63a', '#c8463a', '#2f6fb5'][(R() * 3) | 0], { roughness: .5 })), bx - L * .05, deck + 5.4, 0, g, 12); fn.scale.z = .8;
    cyl(.06, .06, 3, K(M('#d0d0d0')), bx, deck + 6.8, 0, g, 5);
  }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return { g, L };
}
function sailboat(R) {
  const g = new THREE.Group(); const L = 5 + R() * 2;
  g.add(new THREE.Mesh(hullGeo(L, L * .3, .8, .35, .04), K(M(['#ffffff', '#f4e6d0', '#d8ecff'][(R() * 3) | 0], { roughness: .4 })))); g.children[0].position.y = -.35;
  box(L * .6, .06, L * .24, K(M('#b8875a', { roughness: .8 })), 0, .45, 0, g);
  const mast = cyl(.05, .06, L * 1.3, K(M('#e8e8e8', { metalness: .5, roughness: .3 })), L * .08, .45, 0, g, 6);
  const sm = K(new THREE.MeshStandardMaterial({ color: ['#ffffff', '#ffe0ec', '#fff5c8', '#dff0ff'][(R() * 4) | 0], side: THREE.DoubleSide, roughness: .8 }));
  const s1 = new THREE.Shape(); s1.moveTo(0, 0); s1.lineTo(0, L * 1.2); s1.quadraticCurveTo(-L * .25, L * .5, -L * .5, 0); s1.lineTo(0, 0);
  const sail = new THREE.Mesh(new THREE.ShapeGeometry(s1, 8), sm); sail.userData.live = true; sail.position.set(L * .08, .75, 0); g.add(sail);
  const s2 = new THREE.Shape(); s2.moveTo(0, 0); s2.lineTo(0, L * 1.05); s2.lineTo(L * .4, 0); s2.lineTo(0, 0);
  const jib = new THREE.Mesh(new THREE.ShapeGeometry(s2), sm); jib.userData.live = true; jib.position.set(L * .1, .75, 0); g.add(jib);
  return { g, L, sail, jib };
}
function tugboat() {
  const g = new THREE.Group(); const L = 10;
  const h = new THREE.Mesh(hullGeo(L, 3.6, 2, .3, .1), K(M('#c8463a', { roughness: .5 }))); h.position.y = -1.1; g.add(h);
  box(L * .9, .35, 3.7, K(M('#2c2f38', { roughness: .8 })), 0, .75, 0, g);
  const wt = tex(windowsTex(1, 5, '#f2f2f0', '#2a3a4a', 0)), wm = K(M('#ffffff', { map: wt }));
  box(3.4, 1.6, 2.6, [wm, wm, K(M('#f2f2f0')), K(M('#f2f2f0')), wm, wm], .6, .9, 0, g); box(2.2, 1.1, 2.2, [wm, wm, K(M('#f2f2f0')), K(M('#f2f2f0')), wm, wm], .9, 2.5, 0, g);
  cyl(.35, .4, 1.4, K(M('#e8a63a')), -.6, 2.5, 0, g, 10);
  for (let i = 0; i < 5; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.32, .14, 6, 12), K(M('#2a2a2a', { roughness: .9 }))); t.position.set(-3.5 + i * 1.6, .55, 1.9); g.add(t); const t2 = t.clone(); t2.position.z = -1.9; g.add(t2); }
  return { g, L };
}

/* ---------- little boats with kitties ---------- */
function kitty(R, s = .75) { const f = CTX.fur; CTX.fur = false; const av = makeAvatar(randomLook(R), { shells: 0, lowShells: 0 }); CTX.fur = f; // far out on the water: no fur shells needed
  av.g.scale.setScalar(s); av.g.userData.noSnow = true; av.seated = true; av.ground = true; return av; }
export function rowboat(R) {
  const g = new THREE.Group(), col = ['#ff8fb8', '#8fd0ff', '#ffd84a', '#9be3a8', '#c7a6ff'][(R() * 5) | 0];
  const h = new THREE.Mesh(hullGeo(3, 1.25, .62, .32, .12), K(M(col, { roughness: .5 }))); h.position.y = -.3; g.add(h);
  const inner = new THREE.Mesh(hullGeo(2.6, 1.0, .1, .3, .12), K(M('#b8875a', { roughness: .85 }))); inner.position.y = .24; g.add(inner);
  const gun = K(M('#ffffff', { roughness: .5 })); const rim = new THREE.Mesh(hullGeo(3.05, 1.3, .08, .32, .12), gun); rim.position.y = .3; g.add(rim);
  box(.3, .06, 1.1, K(M('#c99a6a')), -.25, .3, 0, g);
  const oars = []; for (const sd of [-1, 1]) { const o = new THREE.Group(); o.userData.live = true; o.position.set(.05, .42, sd * .62); g.add(o); const sh = cyl(.025, .025, 1.6, K(M('#d8b07a')), 0, 0, 0, o, 5); sh.rotation.x = PI / 2 * sd; sh.position.set(0, 0, sd * .7); const bl = box(.14, .02, .4, K(M('#d8b07a')), 0, -.01, sd * 1.45, o); oars.push({ o, sd }); }
  return { g, L: 3, oars, seat: [-.25, .24] };
}
export function swanBoat(R) {
  const g = new THREE.Group(), w = K(M('#ffffff', { roughness: .45 })), pk = K(M('#ffb3cf', { roughness: .5 }));
  const b = sph(1, w, 0, .15, 0, g, 18, 12); b.scale.set(1.5, .55, 1); const sh = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, PI * 2, PI / 2, PI / 2), w); sh.position.y = .15; sh.scale.set(1.5, .5, 1); g.add(sh);
  const neck = new THREE.Mesh(new THREE.TorusGeometry(.6, .16, 8, 16, PI * 1.1), w); neck.position.set(1.1, .9, 0); neck.rotation.z = -.4; g.add(neck);
  sph(.3, w, 1.62, 1.45, 0, g, 12, 10); const bk = mesh(new THREE.ConeGeometry(.1, .35, 8), K(M('#ff9a3a')), 1.9, 1.4, 0, g); bk.rotation.z = -PI / 2;
  for (const sd of [-1, 1]) { sph(.05, K(M('#222')), 1.78, 1.53, sd * .2, g, 6, 5); const wing = sph(.7, pk, -.2, .55, sd * .78, g, 12, 8); wing.scale.set(1.2, .35, .3); wing.rotation.x = sd * .3; }
  box(.9, .08, 1.2, K(M('#ffd1e6')), -.3, .55, 0, g);
  return { g, L: 3, seat: [-.35, .55], swan: true };
}
function motorboat(R) {
  const g = new THREE.Group(), col = ['#ffffff', '#e8f4ff'][(R() * 2) | 0];
  const h = new THREE.Mesh(hullGeo(4.2, 1.7, .8, .38, .05), K(M(col, { roughness: .35 }))); h.position.y = -.35; g.add(h);
  const st = new THREE.Mesh(hullGeo(4.21, 1.71, .12, .38, .05), K(M(['#2f6fb5', '#e64a6a', '#2fb39a'][(R() * 3) | 0], { roughness: .4 }))); st.position.y = .18; g.add(st);
  box(2.4, .05, 1.3, K(M('#d8c8a8', { roughness: .8 })), -.3, .4, 0, g);
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .45), K(new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: .55, roughness: .05, side: THREE.DoubleSide }))); ws.position.set(.75, .7, 0); ws.rotation.set(0, PI / 2, .35); g.add(ws);
  box(.3, .5, .4, K(M('#3a3a42')), -2.05, .1, 0, g); // outboard engine
  return { g, L: 4.2, seat: [-.2, .4], motor: true };
}
function kayak(R) {
  const g = new THREE.Group(), col = ['#ffd84a', '#ff8a3a', '#e64a6a', '#3ab8e8'][(R() * 4) | 0];
  const h = sph(1, K(M(col, { roughness: .35 })), 0, .05, 0, g, 18, 10); h.scale.set(1.7, .22, .32);
  const ck = sph(1, K(M('#2a2a2a', { roughness: .8 })), 0, .2, 0, g, 12, 8); ck.scale.set(.45, .05, .24);
  const pad = new THREE.Group(); pad.userData.live = true; pad.position.set(.2, .75, 0); g.add(pad); cyl(.025, .025, 2.2, K(M('#cfcfcf', { metalness: .4 })), 0, -1.1, 0, pad, 5).rotation.x = 0; pad.children[0].rotation.x = PI / 2; pad.children[0].position.set(0, 0, 0);
  for (const sd of [-1, 1]) { const bl = box(.08, .02, .38, K(M('#ffffff')), 0, 0, sd * 1.15, pad); }
  return { g, L: 3.4, seat: [0, .12], pad };
}

/* ---------- beach camp: BBQ pit, tent, chairs ---------- */
function bbqPit(x, z, ry, Z, addBox) {
  const g = grp(x, 0, z, ry), conc = K(M('#b8b2a6', { roughness: .95 })), brick = K(M('#a8583a', { roughness: .9 })), iron = K(M('#2a2a2c', { metalness: .6, roughness: .45 }));
  rbox(1.9, .62, 1.05, .06, conc, 0, 0, 0, g); rbox(1.7, .12, .85, .03, brick, 0, .62, 0, g);
  const coalM = K(new THREE.MeshStandardMaterial({ color: '#3a1a10', emissive: '#ff5a1a', emissiveIntensity: 1.3, roughness: .9 })); coalM.userData.noSnow = true;
  for (let i = 0; i < 26; i++) { const c = sph(.07 + Math.random() * .04, coalM, (Math.random() - .5) * 1.4, .72, (Math.random() - .5) * .6, g, 6, 5); c.scale.y = .6; c.castShadow = false; }
  for (let i = 0; i < 11; i++) { const bar = cyl(.012, .012, 1.6, iron, 0, 0, 0, g, 4); bar.rotation.z = PI / 2; bar.position.set(0, .86, -.38 + i * .076); }
  // satay sticks and wings on the grill
  const sat = K(M('#a85a2a', { roughness: .7 })), stick = K(M('#e8d0a0'));
  for (let i = 0; i < 7; i++) { const sg = new THREE.Group(); sg.position.set(-.5 + i * .12, .9, -.1); sg.rotation.y = .08 * (i % 2 ? 1 : -1); g.add(sg); { const st = cyl(.008, .008, .6, stick, 0, 0, 0, sg, 4); st.rotation.x = PI / 2; st.position.set(0, 0, 0); } for (let k = 0; k < 4; k++) { const m = sph(.04, sat, 0, 0, -.12 + k * .075, sg, 7, 5); m.scale.set(1, .8, 1.2); } }
  for (let i = 0; i < 4; i++) { const w = sph(.08, K(M('#c87a3a', { roughness: .5 })), .35 + (i % 2) * .2, .92, -.2 + (i >> 1) * .22, g, 8, 6); w.scale.set(1.4, .7, 1); }
  // smoke
  const sm = K(new THREE.SpriteMaterial({ map: tex(smokeTex()), transparent: true, depthWrite: false, opacity: .5 })), puffs = [];
  for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(sm.clone()); s.position.set(0, 1, 0); g.add(s); puffs.push({ s, t: i / 7 }); }
  const glow = new THREE.Sprite(K(new THREE.SpriteMaterial({ map: CTX.DOT, color: '#ff8a3a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 }))); glow.scale.set(2.6, 1.4, 1); glow.position.y = .85; g.add(glow);
  Z.upd.push((dt, t) => { coalM.emissiveIntensity = 1.1 + Math.sin(t * 7) * .15 + Math.sin(t * 13.1) * .1; glow.material.opacity = .45 + Math.sin(t * 5.3) * .08;
    for (const p of puffs) { p.t = (p.t + dt * .22) % 1; const k = p.t; p.s.position.set(Math.sin(k * 5 + p.t * 9) * .25 + k * .6, 1 + k * 3.2, Math.cos(k * 4) * .15); p.s.scale.setScalar(.4 + k * 1.6); p.s.material.opacity = Math.sin(k * PI) * .42; } });
  addBox(x, z, 2, 1.15, ry);
  return g;
}
function tentTex(col) {
  const [c, g] = cv(512, 128); const base = new THREE.Color(col), lite = base.clone().lerp(new THREE.Color('#ffffff'), .35).getStyle(), dark = base.clone().multiplyScalar(.78).getStyle();
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? col : lite; g.fillRect(i * 64, 0, 64, 128); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(i * 64 - 1, 0, 3, 128); }
  g.fillStyle = dark; g.fillRect(0, 108, 512, 20);                                          // bathtub floor band
  // door (front, +z) and a mesh window at the back
  const arch = (cx, w, h, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(cx - w / 2, 128); g.lineTo(cx - w / 2, 128 - h * .6); g.quadraticCurveTo(cx - w / 2, 128 - h, cx, 128 - h); g.quadraticCurveTo(cx + w / 2, 128 - h, cx + w / 2, 128 - h * .6); g.lineTo(cx + w / 2, 128); g.fill(); };
  arch(128, 120, 100, '#2a2026'); arch(128, 120, 100, 'rgba(0,0,0,0)'); g.strokeStyle = '#d8d8d8'; g.lineWidth = 3; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(128, 30); g.lineTo(128, 128); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(40,40,50,.55)'; g.fillRect(360, 40, 56, 34); g.strokeStyle = 'rgba(0,0,0,.4)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(360 + i * 8, 40); g.lineTo(360 + i * 8, 74); g.stroke(); }
  // a rolled-up door flap above the doorway
  g.fillStyle = dark; g.beginPath(); g.ellipse(128, 26, 46, 7, 0, 0, 7); g.fill();
  return c;
}
function tent(x, z, ry, Z, addCirc) {
  const g = grp(x, 0, z, ry); const col = ['#ff9a6a', '#4ab8a8', '#f2c23a', '#9a86e0'][(Math.random() * 4) | 0];
  const ny = K(new THREE.MeshStandardMaterial({ map: tex(tentTex(col)), roughness: .75, side: THREE.DoubleSide }));
  const geo = new THREE.SphereGeometry(1.25, 32, 12, 0, PI * 2, 0, PI / 2);
  // fabric hangs between the poles: pull each panel in a little between the four pole lines, and flare the foot
  const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Zz = p.getZ(i), a = Math.atan2(Zz, X), h = Y / 1.25; const k = (1 - .07 * Math.sin(a * 2) ** 2 * Math.sin(h * PI)) * (1 + .06 * (1 - h) ** 3); p.setX(i, X * k * 1.15); p.setZ(i, Zz * k); p.setY(i, Y * .8); }
  geo.computeVertexNormals(); const dome = new THREE.Mesh(geo, ny); dome.castShadow = dome.receiveShadow = true; g.add(dome);
  // two crossing poles that follow the fabric along the diagonals
  const pole = K(M('#3a3a42', { metalness: .4, roughness: .4 }));
  for (const sg of [1, -1]) { const pts = []; for (let i = 0; i <= 16; i++) { const th = i / 16 * PI, r = Math.cos(th) * 1.25 * 1.02, y = Math.sin(th) * 1.25 * .8 * 1.02; pts.push(new THREE.Vector3(r * .707 * 1.15, y, r * .707 * sg)); }
    const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .02, 5), pole); g.add(tb); }
  // front vestibule awning on two little poles
  const aw = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .9), K(new THREE.MeshStandardMaterial({ color: col, roughness: .8, side: THREE.DoubleSide }))); aw.position.set(0, .82, 1.45); aw.rotation.x = -1.0; aw.castShadow = true; g.add(aw);
  for (const sx of [-.62, .62]) cyl(.015, .015, .7, pole, sx, 0, 1.78, g, 4);
  const rope = K(M('#e8e0d0')); for (const sx of [-.62, .62]) { const r = cyl(.006, .006, .7, rope, 0, 0, 0, g, 3); r.position.set(sx * 1.3, .38, 2.0); r.rotation.set(.9, 0, -Math.sign(sx) * .5); }
  const sheet = mesh(new THREE.PlaneGeometry(2.4, 0.9), K(M('#6a8ab8', { roughness: 1 })), 0, .035, 2.3, g); sheet.rotation.x = -PI / 2;
  cyl(.07, .08, .22, K(new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffd27a', emissiveIntensity: 1.2 })), .9, 0, 2.2, g, 10);
  addCirc(x, z, 1.5);
  return g;
}
function campChair(x, z, ry, Z, col) {
  const g = grp(x, 0, z, ry), fr = K(M('#3a3a42', { metalness: .4, roughness: .4 })), cl = K(new THREE.MeshStandardMaterial({ color: col, roughness: .85, side: THREE.DoubleSide }));
  for (const sx of [-.24, .24]) for (const sz of [-.2, .2]) { const l = cyl(.015, .015, .5, fr, sx, 0, sz, g, 4); l.rotation.x = sz > 0 ? -.25 : .25; }
  const seat = mesh(new THREE.PlaneGeometry(.5, .45, 1, 4), cl, 0, .4, 0, g); seat.rotation.x = -PI / 2; const sp = seat.geometry.attributes.position; for (let i = 0; i < sp.count; i++) sp.setZ(i, -Math.cos(sp.getY(i) / .45 * PI) * .03 - .03); seat.geometry.computeVertexNormals();
  const back = mesh(new THREE.PlaneGeometry(.5, .45), cl, 0, .65, -.24, g); back.rotation.x = -.25;
  for (const sx of [-.27, .27]) box(.04, .03, .4, fr, sx, .58, 0, g);
  const c = Math.cos(ry), s = Math.sin(ry); Z.seats.push({ x: x + .04 * s, z: z + .04 * c, ry, fx: s, fz: c, who: null, label: 'Sit in the camping chair' });
}

/* ---------- put it all together ---------- */
export function dressSea(Z, R, { addBox, addCirc, lotClear, big = true }) {
  const movers = [];
  // big ships far out, crossing slowly in both directions (they loop round past the horizon)
  const kinds = ['container', 'tanker', 'container', 'cruise', 'container'];
  if (big) kinds.forEach((k, i) => { const s = bigShip(k, R); const dir = i % 2 ? -1 : 1; s.g.position.set(-380 + i * 170 + R() * 40, WATER_Y - 1.6, 200 + i * 22 + R() * 10); s.g.rotation.y = dir > 0 ? 0 : PI; batchStatic(s.g); Z.group.add(s.g); movers.push({ ...s, dir, v: 2.2 + R() * 1.8, ph: R() * 6, big: true }); });
  if (big) { const t = tugboat(); t.g.position.set(-60, WATER_Y, 190); batchStatic(t.g); Z.group.add(t.g); movers.push({ ...t, dir: 1, v: 3.4, ph: 1, mid: true }); }
  for (let i = 0; i < 4; i++) { const s = sailboat(R); const dir = i % 2 ? -1 : 1; s.g.position.set(-200 + i * 110, WATER_Y, 167 + R() * 16); s.g.rotation.y = dir > 0 ? 0 : PI; batchStatic(s.g); Z.group.add(s.g); movers.push({ ...s, dir, v: 1.6 + R() * 1.2, ph: R() * 6, sailing: true }); }
  // kitty boats near the shore, each going round its own lazy loop
  const makers = [rowboat, swanBoat, motorboat, kayak, rowboat, swanBoat];
  makers.forEach((mk, i) => { const b = mk(R); const av = kitty(R); av.g.position.set(b.seat[0], b.seat[1], 0); av.g.rotation.y = PI / 2; b.g.add(av.g);
    av.anim(0, 1); av.anim(0, 1); batchStatic(b.g); Z.group.add(b.g); // pose the kitty once, then merge boat + rider into a few meshes
    const loop = { cx: (i % 2 ? -102 : -73) + R() * 5, cz: 74 + (i >> 1) * 21 + R() * 5, a: 8 + R() * 5, b: 4 + R() * 4, // (the sea in front of the beach belongs to the roller coaster)
      w: (b.motor ? .11 : .05 + R() * .03) * (R() < .5 ? -1 : 1), th: R() * 6 };
    let wake = null; if (b.motor || b.oars || b.pad) { wake = new THREE.Mesh(new THREE.PlaneGeometry(b.motor ? 3.4 : 2.2, b.motor ? 9 : 5), K(new THREE.MeshBasicMaterial({ map: tex(wakeTex()), transparent: true, depthWrite: false, opacity: b.motor ? .75 : .45 }))); wake.rotation.x = -PI / 2; wake.renderOrder = 3; Z.group.add(wake); }
    movers.push({ ...b, av, loop, wake, small: true }); });
  Z.boats = movers;
  const fwd = new THREE.Vector3();
  Z.upd.push((dt, t) => {
    for (const m of movers) {
      const p = m.g.position;
      if (m.small) {
        const L = m.loop; L.th += L.w * dt; const x = L.cx + Math.cos(L.th) * L.a, z = L.cz + Math.sin(L.th) * L.b;
        const tx = -Math.sin(L.th) * L.a * Math.sign(L.w), tz = Math.cos(L.th) * L.b * Math.sign(L.w); p.set(x, WATER_Y + Math.sin(t * 1.7 + L.cx) * .05, z);
        m.g.rotation.set(Math.sin(t * 1.3 + L.cz) * .04, Math.atan2(-tz, tx), Math.sin(t * 1.9 + L.cx) * .035);
        if (m.oars) for (const o of m.oars) { const s = t * 2.4 + L.cx; o.o.rotation.set(Math.sin(s) * .25 * o.sd, Math.cos(s) * .55 * o.sd, 0); }
        if (m.pad) m.pad.rotation.set(Math.sin(t * 2.2) * .7, 0, Math.cos(t * 2.2) * .25);
        if (m.wake) { fwd.set(tx, 0, tz).normalize(); m.wake.position.set(x - fwd.x * (m.L * .5 + m.wake.geometry.parameters.height * .5 - .3), WATER_Y + .16, z - fwd.z * (m.L * .5 + m.wake.geometry.parameters.height * .5 - .3)); m.wake.rotation.set(-PI / 2, Math.atan2(-fwd.x, -fwd.z), 0, 'YXZ'); }
      } else {
        p.x += m.dir * m.v * dt; const lim = m.big ? 480 : 260; if (p.x > lim) p.x = -lim; if (p.x < -lim) p.x = lim;
        m.g.rotation.x = Math.sin(t * .5 + m.ph) * (m.big ? .006 : .03); m.g.rotation.z = Math.sin(t * .37 + m.ph) * (m.big ? .004 : .02) + (m.sailing ? -.12 * m.dir : 0);
        p.y = (m.big ? WATER_Y - 1.6 : WATER_Y) + Math.sin(t * .8 + m.ph) * (m.big ? .08 : .12);
        if (m.sailing) { m.sail.scale.x = 1 + Math.sin(t * 1.1 + m.ph) * .05; m.jib.scale.x = 1 + Math.sin(t * 1.3 + m.ph) * .06; }
      }
    }
  });
  // beach camp on the sand, wherever there is room
  const spots = [[-30, 34], [-52, 36], [42, 36], [-70, 34], [62, 34], [-20, 40]];
  for (const [x, z] of spots) if (lotClear(x, z, 4.2)) {
    const camp = new THREE.Group(), pg = CTX.g; Z.group.add(camp); CTX.g = camp;
    bbqPit(x, z, 0, Z, addBox); tent(x + 4.2, z + 1.5, -.5, Z, addCirc);
    campChair(x - 1.1, z - 1.7, 0, Z, '#2f6fb5'); campChair(x + 1.1, z - 1.7, 0, Z, '#e64a6a'); campChair(x - 2.2, z + .3, PI / 2, Z, '#2fb39a');
    // cooler box
    const cool = grp(x + 2.2, 0, z - 1.2, .3); rbox(.6, .42, .4, .05, K(M('#3ab8e8', { roughness: .4 })), 0, 0, 0, cool); rbox(.62, .08, .42, .04, K(M('#ffffff', { roughness: .4 })), 0, .42, 0, cool);
    CTX.g = pg; batchStatic(camp); Z.camp = { x, z }; break;
  }
}
