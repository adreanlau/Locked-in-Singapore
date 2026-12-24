// The kitten guide: shows the way to a place you picked on the map.
//  - glowing paw prints on the ground walk along the real route
//  - a kitten badge over your head with one big arrow, always tilted towards you so it reads from any angle
//  - a bouncing kitty pin in a pillar of soft light over the place itself
import { THREE, PI, fx } from './core.js';
import { groundY } from './snow.js';

const N = 13, STEP = 1.15, INK = '#8c2456';
const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const basic = o => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, ...o }); m.userData.keep = true; return m; };

// a paw print, toes up: rose rim, white edge, pink pads (reads on snow, sand, grass and paving, day or night)
function pawTex() {
  return canvas(256, 256, g => {
    const pads = [[128, 168, 58, 46, 0], [52, 112, 23, 30, -.35], [98, 66, 24, 32, -.1], [158, 66, 24, 32, .1], [204, 112, 23, 30, .35]];
    for (const [grow, col] of [[17, INK], [12, '#ffffff'], [0, '#ff5fa0']]) { g.fillStyle = col; for (const [x, y, a, b, r] of pads) { g.beginPath(); g.ellipse(x, y, a + grow, b + grow, r, 0, 7); g.fill(); } }
    g.fillStyle = 'rgba(255,255,255,.5)'; for (const [x, y, a, b, r] of pads) { g.beginPath(); g.ellipse(x - a * .25, y - b * .4, a * .4, b * .22, r - .3, 0, 7); g.fill(); }
  });
}
// the arrow that circles the kitten's face: points up in the picture
function arrowTex() {
  return canvas(512, 512, g => {
    // one long tip, two small barbs, and a round seat for the face: only one corner can be 'the front'
    const P = () => { g.beginPath(); g.moveTo(256, 42); g.lineTo(346, 196); g.quadraticCurveTo(352, 212, 334, 212); g.lineTo(306, 210); g.lineTo(306, 260); g.arc(256, 352, 104, -1.07, PI + 1.07); g.lineTo(206, 210); g.lineTo(178, 212); g.quadraticCurveTo(160, 212, 166, 196); g.closePath(); };
    g.lineJoin = 'round'; g.lineCap = 'round'; P(); g.strokeStyle = INK; g.lineWidth = 56; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 38; g.stroke();
    const gr = g.createLinearGradient(0, 30, 0, 450); gr.addColorStop(0, '#ffe04a'); gr.addColorStop(.42, '#ffb52e'); gr.addColorStop(.62, '#ff8fbd'); gr.addColorStop(1, '#ff5f9f'); g.fillStyle = gr; g.fill(); g.strokeStyle = gr; g.lineWidth = 8; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 13; g.beginPath(); g.moveTo(243, 92); g.lineTo(196, 174); g.stroke();
  });
}
// a kitten's face, white and pink. mood: 'look' (big eyes) or 'happy' (you are facing the right way)
export function drawKitten(g, cx, cy, s, mood = 'look') {
  g.save(); g.translate(cx, cy); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  const shape = () => { g.beginPath(); g.moveTo(-86, -18); g.lineTo(-84, -96); g.quadraticCurveTo(-80, -108, -68, -100); g.lineTo(-30, -70); g.quadraticCurveTo(0, -78, 30, -70); g.lineTo(68, -100); g.quadraticCurveTo(80, -108, 84, -96); g.lineTo(86, -18); g.bezierCurveTo(112, 58, 50, 84, 0, 84); g.bezierCurveTo(-50, 84, -112, 58, -86, -18); g.closePath(); };
  shape(); g.strokeStyle = INK; g.lineWidth = 15; g.stroke(); g.fillStyle = '#fffaf6'; g.fill();
  g.fillStyle = '#ffa9cb'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 72, -84); g.lineTo(k * 72, -42); g.lineTo(k * 42, -64); g.closePath(); g.fill(); }
  g.fillStyle = '#ffc98a'; g.beginPath(); g.moveTo(-16, -73); g.quadraticCurveTo(0, -77, 16, -73); g.lineTo(0, -34); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,140,180,.6)'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 62, 32, 17, 11, 0, 0, 7); g.fill(); }
  g.strokeStyle = g.fillStyle = '#4a2438';
  for (const k of [-1, 1]) if (mood === 'happy') { g.lineWidth = 10; g.beginPath(); g.arc(k * 40, 12, 15, PI * 1.1, PI * 1.9); g.stroke(); } else { g.fillStyle = '#4a2438'; g.beginPath(); g.ellipse(k * 40, 4, 15, 19, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(k * 40 - 5, -4, 6.5, 0, 7); g.arc(k * 40 + 5, 10, 3, 0, 7); g.fill(); }
  g.fillStyle = '#ff6f9f'; g.beginPath(); g.ellipse(0, 26, 8, 6, 0, 0, 7); g.fill();
  g.lineWidth = 6; g.beginPath(); g.arc(-10, 36, 10, .1, PI - .3); g.stroke(); g.beginPath(); g.arc(10, 36, 10, .3, PI - .1); g.stroke();
  g.restore();
}
const faceTex = mood => canvas(256, 256, g => drawKitten(g, 128, 136, 1.02, mood));
const pinTex = () => canvas(256, 340, g => {
  const P = () => { g.beginPath(); g.arc(128, 128, 104, PI * .8, PI * .2); g.quadraticCurveTo(176, 250, 128, 316); g.quadraticCurveTo(80, 250, 44, 189); g.closePath(); };
  g.lineJoin = 'round'; P(); g.strokeStyle = INK; g.lineWidth = 40; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 26; g.stroke(); const gr = g.createLinearGradient(0, 20, 0, 316); gr.addColorStop(0, '#ff9cc8'); gr.addColorStop(1, '#ff4f90'); g.fillStyle = gr; g.fill(); drawKitten(g, 128, 134, .78, 'happy');
});
const beamTex = () => canvas(8, 256, g => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,190,220,0)'); gr.addColorStop(.55, 'rgba(255,170,210,.32)'); gr.addColorStop(1, 'rgba(255,214,110,.75)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 256); });
const ringTex = () => canvas(256, 256, g => { g.lineWidth = 22; g.strokeStyle = '#fff'; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke(); g.lineWidth = 12; g.strokeStyle = '#ff5fa0'; g.stroke(); });

let G = null;
function make() {
  const root = new THREE.Group(), flat = new THREE.PlaneGeometry(1, 1); flat.rotateX(-PI / 2); // toes towards -z
  const lay = { polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -80 }; // on top of every path and plaza patch
  const paws = new THREE.InstancedMesh(flat, basic({ map: pawTex(), ...lay }), N); paws.instanceMatrix.setUsage(THREE.DynamicDrawUsage); paws.frustumCulled = false; paws.renderOrder = 4;
  // the badge: never hidden behind a tree or a sign
  const top = o => basic({ depthTest: false, side: THREE.DoubleSide, ...o });
  const badge = new THREE.Group(), arrow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45).translate(0, .272, 0), top({ map: arrowTex() })); arrow.renderOrder = 60; badge.add(arrow);
  const spr = (map, order) => { const m = new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false }); m.userData.keep = true; const s = new THREE.Sprite(m); s.renderOrder = order; return s; };
  const tLook = faceTex('look'), tHappy = faceTex('happy'), face = spr(tLook, 61); face.scale.setScalar(.6); badge.add(face);
  const goal = new THREE.Group(), pin = spr(pinTex(), 58); pin.center.set(.5, 0); goal.add(pin);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7, 28, 1, true).translate(0, 3.5, 0), basic({ map: beamTex(), side: THREE.DoubleSide })); beam.renderOrder = 5; goal.add(beam);
  const ring = new THREE.Mesh(flat, basic({ map: ringTex(), ...lay })); ring.renderOrder = 4; goal.add(ring);
  root.add(paws, badge, goal); fx(root); root.traverse(o => { o.receiveShadow = false; });
  return { root, paws, badge, arrow, face, tLook, tHappy, goal, pin, beam, ring, ang: null, m4: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), X: new THREE.Vector3(), Y: new THREE.Vector3(), Zv: new THREE.Vector3(), R: new THREE.Vector3(), U: new THREE.Vector3(), B: new THREE.Vector3() };
}
export function hideGuide() { if (G) G.root.visible = false; }
// pts: the route from the player to the goal [[x, z], ...]; aim: the next corner to head for; at: { x, y, z } of the player.
// bar: how far down the screen (0..1) the route bar reaches where the badge would be; the badge stays below it.
// Returns the arrow's angle on screen (0 = straight ahead, + = to the right), for the little arrow in the route bar.
export function guide(scene, camera, Z, { pts, aim, at, t, dt, bar = 0 }) {
  if (!G) G = make(); if (G.root.parent !== scene) scene.add(G.root); G.root.visible = true;
  const end = pts[pts.length - 1], dGoal = Math.hypot(end[0] - at.x, end[1] - at.z);

  /* paw prints: spaced from the goal backwards, so they stay put on the ground while you walk over them */
  const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (l > .01) seg.push([L, l, pts[i - 1], pts[i]]); L += l; }
  let n = 0; const last = Math.floor(L / STEP);
  for (let k = last; k >= 1 && n < N; k--) {
    const d = L - k * STEP; if (d < .9) continue; const S = seg.find(q => d <= q[0] + q[1]) || seg[seg.length - 1]; if (!S) break;
    const [s0, l, a, b] = S, u = (d - s0) / l, dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l, side = k % 2 ? .24 : -.24, x = a[0] + (b[0] - a[0]) * u - dz * side, z = a[1] + (b[1] - a[1]) * u + dx * side;
    // a little hop runs along them, away from you
    const w = Math.max(0, Math.sin(t * 5 - d * .75)), fade = Math.min(1, (d - .9) / .7, (STEP * N + .9 - d) / 3), size = (.62 + .2 * w * w) * Math.max(.05, fade);
    G.q.setFromAxisAngle(G.up, Math.atan2(-dx, -dz)); G.v.set(x, groundY(Z, x, z) + .015 + .05 * w, z); G.s.set(size, 1, size); G.paws.setMatrixAt(n++, G.m4.compose(G.v, G.q, G.s));
  }
  G.paws.count = n; G.paws.instanceMatrix.needsUpdate = true;

  /* the badge: which way to go as you see it, on a card leaning back from the camera */
  const e = camera.matrixWorld.elements; G.R.set(e[0], e[1], e[2]); G.U.set(e[4], e[5], e[6]); G.B.set(e[8], e[9], e[10]);
  const rl = Math.hypot(e[0], e[2]) || 1, rx = e[0] / rl, rz = e[2] / rl, fx0 = aim.x - at.x, fz0 = aim.z - at.z, want = Math.atan2(fx0 * rx + fz0 * rz, fx0 * rz - fz0 * rx);
  if (G.ang == null) G.ang = want; let df = ((want - G.ang + PI * 3) % (PI * 2) + PI * 2) % (PI * 2) - PI; G.ang += df * Math.min(1, dt * 9); const a = G.ang, ahead = Math.cos(a) > .93;
  G.badge.position.set(at.x, at.y + 2.75 + Math.sin(t * 3) * .05, at.z);
  if (bar) { // small phones: slide the badge down the screen until all of it is clear of the route bar
    G.v.copy(G.badge.position).applyMatrix4(camera.matrixWorldInverse); const f = camera.projectionMatrix.elements[5] / -G.v.z, top = .8 * (.46 + .52 * Math.max(0, Math.cos(a)));
    const over = (G.v.y + top) * f - (1 - bar * 2); if (over > 0) G.badge.position.addScaledVector(G.U, -over / f);
  }
  const lean = .5; G.v.copy(G.U).multiplyScalar(Math.cos(lean)).addScaledVector(G.B, -Math.sin(lean)); // "up the card" = away from you
  G.Y.copy(G.R).multiplyScalar(Math.sin(a)).addScaledVector(G.v, Math.cos(a)); G.Zv.crossVectors(G.R, G.v); G.X.crossVectors(G.Y, G.Zv);
  G.arrow.quaternion.setFromRotationMatrix(G.m4.makeBasis(G.X, G.Y, G.Zv));
  const push = .05 + .05 * Math.sin(t * 6); G.arrow.position.copy(G.Y).multiplyScalar(push); G.badge.scale.setScalar(.8); G.arrow.scale.setScalar(ahead ? 1.04 + .04 * Math.sin(t * 6) : 1);
  const map = ahead ? G.tHappy : G.tLook; if (G.face.material.map !== map) G.face.material.map = map; G.face.material.rotation = -Math.sin(a) * .16;

  /* the goal */
  G.goal.position.set(end[0], groundY(Z, end[0], end[1]) + .02, end[1]);
  const dc = Math.hypot(end[0] - e[12], end[1] - e[14]), k = Math.min(4, Math.max(.9, dc / 11)); G.pin.scale.set(1.05 * k, 1.05 * k * 340 / 256, 1); G.pin.position.y = 2.5 + Math.abs(Math.sin(t * 2.6)) * .45; G.pin.visible = dGoal > 4.5;
  const p = (t * .7) % 1; G.ring.scale.set(1 + p * 2.4, 1, 1 + p * 2.4); G.ring.material.opacity = 1 - p; G.beam.material.opacity = .8 + .2 * Math.sin(t * 2.4);
  return a;
}
// the route bar's picture: the same kitten, with an arrow beside it that turns as you do
export const chipIcon = () => { const c = document.createElement('canvas'); c.width = c.height = 96; drawKitten(c.getContext('2d'), 48, 52, .4); return c; };
