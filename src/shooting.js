// Shooting stars over every map after dark: a plump little star with a long candy trail, now and then a small shower of them.
import { THREE, PI, clamp } from './core.js';

const N = 6, D = 380, SEG = 14, COL = ['#fff3b8', '#ffc2dd', '#b9e4ff', '#d9c8ff', '#c4f5d2', '#ffe0b0'], O = new THREE.Vector3(), F = new THREE.Vector3(), H = new THREE.Vector3(), T = new THREE.Vector3(), U = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();
let tex = null; const starTex = () => { if (tex) return tex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); const q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgb(150,150,150)'); q.addColorStop(.4, 'rgb(52,52,52)'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  g.beginPath(); for (let i = 0; i <= 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 15 : 33; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = g.fillStyle = '#fff'; g.fill(); g.stroke(); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex; };
function make(Z) {
  const G = new THREE.Group(); G.userData.noCull = true; G.userData.noSnow = true; Z.group.add(G); const list = [];
  for (let i = 0; i < N; i++) { const g = new THREE.BufferGeometry(), n = (SEG + 1) * 2, ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (let k = 0; k < SEG; k++) { const a = k * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const o = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false }, tail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ ...o, vertexColors: true, side: THREE.DoubleSide })), head = new THREE.Sprite(new THREE.SpriteMaterial({ ...o, map: starTex() }));
    for (const q of [tail, head]) { q.frustumCulled = false; q.visible = false; q.renderOrder = 1; q.castShadow = q.receiveShadow = false; q.material.userData.keep = true; G.add(q); } list.push({ tail, head, t: -1, from: new THREE.Vector3(), to: new THREE.Vector3() }); }
  return { G, list, next: 1.5 + Math.random() * 3, burst: 0 };
}
// one new star, mostly where you are looking: it falls slantwise across the upper sky
function launch(S, cam) {
  const s = S.list.find(q => q.t < 0); if (!s) return; cam.getWorldDirection(F); const yaw = Math.atan2(F.x, F.z) + (Math.random() - .5) * 1.5, dir = Math.random() < .5 ? -1 : 1, fv = cam.fov * PI / 180, e0 = clamp(Math.asin(clamp(F.y, -1, 1)) + fv * (.44 - Math.random() * .3), .2, .95), // it starts near the top of what you see, wherever you look
     sp = .36 + Math.random() * .3;
  const at = (v, a, e) => v.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); at(s.from, yaw - dir * sp * .5, e0); at(s.to, yaw + dir * sp * .5, e0 - .14 - Math.random() * .14); s.t = 0; s.dur = 1.15 + Math.random() * .7; s.c = COL[Math.floor(Math.random() * COL.length)]; s.k = .8 + Math.random() * .6; s.spin = dir * (2 + Math.random() * 2);
}
// night: 0 by day .. 1 when the stars are fully out
export function shootingStars(Z, dt, cam, night) {
  if (night < .25) { if (Z.shoot) for (const s of Z.shoot.list) if (s.t >= 0) { s.t = -1; s.head.visible = s.tail.visible = false; } return; }
  const S = Z.shoot || (Z.shoot = make(Z)); S.next -= dt; if (S.next < 0) { launch(S, cam); if (S.burst > 0) { S.burst--; S.next = .25 + Math.random() * .6; } else { S.next = 2.6 + Math.random() * 4.4; if (Math.random() < .25) { S.burst = 3 + Math.floor(Math.random() * 3); S.next = .4; } } }
  S.G.position.copy(cam.position);
  for (const s of S.list) { if (s.t < 0) continue; s.t += dt / s.dur; if (s.t >= 1) { s.t = -1; s.head.visible = s.tail.visible = false; continue; }
    const p = s.t, a = clamp(p / .16, 0, 1) * clamp((1 - p) / .38, 0, 1) * clamp((night - .2) / .5, 0, 1), len = .3 * s.k; H.copy(s.from).lerp(s.to, p).normalize(); T.copy(s.to).sub(s.from).normalize(); U.crossVectors(H, T).normalize();
    s.head.visible = s.tail.visible = true; s.head.position.copy(H).multiplyScalar(D); const z = 28 * s.k * (.9 + .12 * Math.sin(p * 40)); s.head.scale.set(z, z, 1); s.head.material.rotation += s.spin * dt; s.head.material.color.set(s.c).multiplyScalar(a);
    const P = s.tail.geometry.attributes.position, K = s.tail.geometry.attributes.color; for (let i = 0; i <= SEG; i++) { const u = i / SEG, back = Math.min(u * len, p * s.from.distanceTo(s.to) * 1.02), w = 3.4 * s.k * (1 - u) ** .8 + .1; O.copy(H).addScaledVector(T, -back).normalize().multiplyScalar(D + 1); P.setXYZ(i * 2, O.x + U.x * w, O.y + U.y * w, O.z + U.z * w); P.setXYZ(i * 2 + 1, O.x - U.x * w, O.y - U.y * w, O.z - U.z * w);
      C.set(s.c).lerp(C2.set(COL[(COL.indexOf(s.c) + 1 + Math.floor(u * 3)) % COL.length]), u * .8).multiplyScalar(a * (1 - u) ** 1.6 * .75); K.setXYZ(i * 2, C.r, C.g, C.b); K.setXYZ(i * 2 + 1, C.r, C.g, C.b); } P.needsUpdate = K.needsUpdate = true; }
}
