// The Kitty Wheel of Poppiloo: 60 metres tall, sixteen round kitty cabins with four seats each. It turns by the same clock
// for everybody, so friends sit in the same cabin at the same place in the sky, and from the top you see the other islands.
import { THREE, CTX, PI, V3, mesh, clamp, glowSprite } from './core.js';
import { kit, paint, kittyHead, RAINBOW } from './poppiloo.js';
import { rideNow } from './coastpath.js';

export const WHEEL = 'Kitty Wheel', TURN = 110, CABINS = 16, PER = 4;
const R = 28, HY = 32.2, HANG = 3.42, FLOOR = -3.2, K = m => { m.userData.keep = true; return m; };

export function buildWheel(H, cx, cz) {
  const { Z, addBox, addCirc, camBox, signBoard, lamp } = H, HI = CTX.q === 'high', LO = CTX.q !== 'high' && CTX.q !== 'mid', lit = Z.venLit = Z.venLit || [];
  const G = new THREE.Group(); G.position.set(cx, 0, cz); G.userData.noCull = true; G.userData.noSnow = true; Z.group.add(G);
  const PM = paint(.45), GL = paint(.35), CM = paint(.45); lit.push([PM, 0, .22], [GL, .05, .75], [CM, .3, .42]);
  const X = PI / 2; // turned so that a cylinder lies along x

  /* ---------- what stands still: legs, kitty faces, platform ---------- */
  { const b = kit();
    for (const e of [-1, 1]) { const top = [e * 3.7, HY, 0];
      for (const f of [-1, 1]) { const foot = [e * 7.2, .3, f * 11.5]; b.tube([foot, [e * 5.45, HY / 2, f * 5.75], top], .52, '#ffffff', 12, false, 10); for (let i = 1; i < 12; i++) { const u = i / 12, r = .56; b.torus(r, .1, RAINBOW[i % 6], foot[0] + (top[0] - foot[0]) * u, foot[1] + (top[1] - foot[1]) * u, foot[2] + (top[2] - foot[2]) * u, [X - f * Math.atan2(11.5, HY), 0, 0], PI * 2, undefined, 6, 18); }
        for (const [q, w, r] of [[0, 0, 1.5], [1.1, .7, .95], [-1.1, .5, 1], [.2, -1.1, .9], [-.2, 1.2, .85]]) b.ball(r, '#ffffff', foot[0] + q, .25, foot[2] + w, [1, .8, 1], undefined, 14);
        addCirc(cx + foot[0], cz + foot[2], 2); }
      for (const u of [.3, .56]) { const z = 11.5 * (1 - u), x = e * (7.2 - 3.5 * u), y = HY * u; b.cyl(.26, z * 2, '#ffd0e2', x, y, 0, [X, 0, 0], 10); }
    }
    b.cyl(1.15, 8.2, '#ffc4dc', 0, HY, 0, [0, 0, X], 24);
    // the platform and a low fence with paw posts all round
    b.box(6.4, .24, 9.4, '#ffd9e8', 0, .12, 0); b.box(5.7, .06, 8.7, '#fff6fb', 0, .26, 0); for (let i = -4; i <= 4; i++) b.box(5.7, .02, .34, RAINBOW[(i + 6) % 6], 0, .295, i);
    const W = 3.9, D = 13.2, post = (x, z) => { b.cyl(.09, .95, '#ffffff', x, .48, z, undefined, 8); b.ball(.17, RAINBOW[Math.abs(Math.round(x + z)) % 6], x, 1, z, undefined, undefined, 10); };
    const rail = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.5)); for (let i = 0; i <= n; i++) post(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); for (const y of [.36, .78]) b.box(x0 === x1 ? .09 : l, .11, x0 === x1 ? l : .09, y > .5 ? '#ff9fc4' : '#ffffff', (x0 + x1) / 2, y, (z0 + z1) / 2); addBox(cx + (x0 + x1) / 2, cz + (z0 + z1) / 2, Math.max(.3, x1 - x0), Math.max(.3, z1 - z0)); };
    rail(-W, -D, -W, -1.5); rail(-W, 1.5, -W, D); rail(W, -D, W, D); rail(-W, -D, W, -D); rail(-W, D, W, D); addBox(cx - W + .2, cz, .5, 3.2);
    // the gate: a heart-topped arch
    for (const e of [-1, 1]) { b.cyl(.22, 3.5, '#ffffff', -W, 1.75, e * 1.75, undefined, 12); for (let i = 0; i < 4; i++) b.torus(.23, .07, RAINBOW[i], -W, .5 + i * .85, e * 1.75, [X, 0, 0], PI * 2, undefined, 6, 16); b.ball(.34, '#ffd76a', -W, 3.62, e * 1.75, undefined, undefined, 14); }
    b.box(.1, .12, 3.2, '#ff9fc4', -W, .82, 0); b.box(.1, .12, 3.2, '#ffffff', -W, .42, 0);
    const base = b.mesh(PM, G); base.castShadow = true; base.receiveShadow = true;
    for (const e of [-1, 1]) { const f = kit(); f.cyl(4.3, .5, '#ff9fc4', 0, 0, -1.1, [X, 0, 0], 40); f.torus(4.3, .34, '#fff0a8', 0, 0, -1, undefined, PI * 2, undefined, 8, 48); for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; f.ball(.52, i % 2 ? '#ffffff' : '#ffd0e2', Math.cos(a) * 4.3, Math.sin(a) * 4.3, -.9, undefined, undefined, 12); } kittyHead(f, 0, -.35, .5, 2.75, '#ffffff', { bow: e < 0 ? '#ff6f9f' : '#8f9cf5' }); const o = f.mesh(GL, G, e * 4.7, HY, 0, e * X); o.castShadow = false; } }
  signBoard(WHEEL, cx - 3.95, 3.95, cz, -X, 4.4, 1, '#ff8fc4', '#fff', .7);
  for (const e of [-1, 1]) camBox(cx, cz + e * 9, 7.6, 2.4, 8);

  /* ---------- the big ring ---------- */
  const rim = new THREE.Group(); rim.position.y = HY; G.add(rim); const RX = 2.05;
  { const b = kit(), P = (a, r, x) => [x, -Math.cos(a) * r, Math.sin(a) * r], bar = (p, q, r, c, n = 6) => { const d = new V3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n, 1); const o = new THREE.Object3D(); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize()); g.applyQuaternion(o.quaternion); b.add(g, c, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); };
    for (const e of [-1, 1]) { b.torus(R - .55, .27, '#ff9fc4', e * RX, 0, 0, [0, X, 0], PI * 2, undefined, 8, LO ? 72 : 112); b.torus(R - 5.4, .17, '#ffffff', e * RX, 0, 0, [0, X, 0], PI * 2, undefined, 6, LO ? 56 : 88); b.torus(9, .15, '#fff0a8', e * RX * 1.2, 0, 0, [0, X, 0], PI * 2, undefined, 6, 48);
      for (let i = 0; i < CABINS; i++) { const a = i / CABINS * PI * 2, h = PI / CABINS; bar(P(a, 1, e * 2.9), P(a, R - .4, e * RX), .15, RAINBOW[i % 6]); bar(P(a, R - 5.4, e * RX), P(a + h, R - .55, e * RX), .085, '#ffffff', 5); bar(P(a + 2 * h, R - 5.4, e * RX), P(a + h, R - .55, e * RX), .085, '#ffffff', 5);
        // a flower where the braces meet (it looks right whichever way up it is)
        const [hx, hy, hz] = P(a + h, R - .55, e * (RX + .25)), T = new THREE.Matrix4().makeTranslation(hx, hy, hz).multiply(new THREE.Matrix4().makeRotationX(-(a + h) + PI)); b.at(T); for (let q = 0; q < 5; q++) { const w = q * PI * .4; b.ball(.4, i % 2 ? '#ff8fbc' : '#ffffff', 0, Math.cos(w) * .5, Math.sin(w) * .5, [.4, 1, 1], undefined, 10); } b.ball(.32, '#ffd76a', e * .1, 0, 0, [.7, 1, 1], undefined, 10); b.at(null); } }
    for (let i = 0; i < CABINS; i++) { const a = i / CABINS * PI * 2; bar(P(a, R, -RX - .1), P(a, R, RX + .1), .16, '#ffffff', 8); for (const e of [-1, 1]) { bar(P(a, R - .7, e * RX), P(a, R + .1, e * RX), .2, '#ffffff'); b.ball(.42, '#ffd76a', ...P(a, R, e * (RX + .15)), undefined, undefined, 12); } bar(P(a, R - 5.4, -RX), P(a, R - 5.4, RX), .1, '#ffffff', 5); }
    const o = b.mesh(PM, rim); o.castShadow = false; }

  /* ---------- LEDs that chase round the ring after dark (and twinkle softly by day) ---------- */
  const led = []; { const nR = LO ? 80 : 128; for (const e of [-1, 1]) { for (let i = 0; i < nR; i++) { const a = i / nR * PI * 2; led.push([e * (RX + .28), R - .55, a, 0]); } for (let i = 0; i < CABINS; i++) for (let j = 1; j <= (LO ? 4 : 7); j++) led.push([e * (RX + .28 + .5 * (1 - j / 8)), 4.6 + j * (LO ? 3.7 : 2.3), i / CABINS * PI * 2, 1]); } }
  const lg = new THREE.BufferGeometry(), lp = new Float32Array(led.length * 3), lc = new Float32Array(led.length * 3).fill(1); led.forEach(([x, r, a], i) => { lp[i * 3] = x; lp[i * 3 + 1] = -Math.cos(a) * r; lp[i * 3 + 2] = Math.sin(a) * r; }); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); const lcA = new THREE.BufferAttribute(lc, 3); lcA.setUsage(THREE.DynamicDrawUsage); lg.setAttribute('color', lcA);
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#ffffff'); q.addColorStop(.22, '#ffffff'); q.addColorStop(.36, 'rgb(120,120,120)'); q.addColorStop(1, '#000000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const lm = K(new THREE.PointsMaterial({ map: dot, size: 1.5, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, opacity: .3 })), pts = new THREE.Points(lg, lm); pts.frustumCulled = false; pts.renderOrder = 5; rim.add(pts);
  const halo = glowSprite('#ff9fd0', 46, .5); halo.position.set(0, HY, 0); halo.renderOrder = 4; G.add(halo);

  /* ---------- a round kitty cabin, hanging from its own axle ---------- */
  const tint = kit(), fine = kit();
  { const pr = [[.01, FLOOR - .22], [.9, FLOOR - .2], [1.38, FLOOR], [1.6, FLOOR + .36], [1.63, FLOOR + .72], [1.55, FLOOR + .74], [1.5, FLOOR + .36], [1.34, FLOOR + .06], [.01, FLOOR + .05]].map(p => new THREE.Vector2(...p)); tint.add(new THREE.LatheGeometry(pr, HI ? 40 : 28), '#ffffff');
    tint.add(new THREE.SphereGeometry(1, HI ? 32 : 22, 9, 0, PI * 2, 0, PI / 2), '#ffffff', 0, -.72, 0, [0, 0, 0], [1.74, .74, 1.74]);
    for (const f of [-1, 1]) for (const e of [-1, 1]) { tint.cone(.52, 1.05, '#ffffff', f * .5, .12, e * .92, [e * .34, 0, 0], [.55, 1, 1], 16); fine.cone(.33, .72, '#ffb0cc', f * .6, .08, e * .92, [e * .34, 0, 0], [.55, 1, 1], 14); }
    const W = '#ffffff', D = '#5b4460'; fine.cyl(1.73, .07, '#fff6fb', 0, -.74, 0, undefined, 28); for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; fine.ball(.2, i % 2 ? W : '#ffe9f3', Math.cos(a) * 1.7, -.76, Math.sin(a) * 1.7, [1, .8, 1], undefined, 8); }
    for (const e of [-1, 1]) for (const f of [-1, 1]) fine.cyl(.06, 1.78, W, e * 1.12, FLOOR + 1.6, f * 1.12, undefined, 8);
    fine.torus(1.6, .075, W, 0, FLOOR + .76, 0, [X, 0, 0], PI * 2, undefined, 8, 36); fine.cyl(1.36, .06, '#fff0dc', 0, FLOOR + .08, 0, undefined, 26);
    for (const e of [-1, 1]) { fine.box(.62, .34, 1.7, '#ffc4dc', e * .84, FLOOR + .27, 0); fine.box(.6, .1, 1.72, '#fff6fb', e * .82, FLOOR + .47, 0); } // two padded benches, face to face
    for (const f of [-1, 1]) { const x = f * 1.63, y = FLOOR + .34; for (const e of [-1, 1]) { fine.ball(.15, D, x * .955, y + .06, e * .46, [.5, 1.15, .85], undefined, 12); fine.ball(.055, W, x * 1.0, y + .12, e * .46 + .04, undefined, undefined, 8); fine.ball(.13, '#ff9fc0', x * .9, y - .1, e * .72, [.5, .6, 1.1], undefined, 10); fine.torus(.075, .022, D, x * .995, y - .06, e * .073, [0, X, PI], PI, undefined, 6, 10); } fine.ball(.055, '#ff7fa8', x * 1.0, y + .02, 0, [.7, .8, 1.2], undefined, 8); }
    for (const e of [-1, 1]) fine.cyl(.09, .9, W, e * 1.2, -.3, 0, [0, 0, e * .45], 8); fine.cyl(.13, 3.1, '#ffe08a', 0, 0, 0, [0, 0, X], 10); fine.ball(.3, '#ff7fb0', 0, .28, 0, [1, 1, 1], undefined, 12); }
  const tm = K(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .4 })), cT = new THREE.InstancedMesh(tint.geo(), tm, CABINS), cF = new THREE.InstancedMesh(fine.geo(), CM, CABINS); cT.geometry.deleteAttribute('color'); const col = new THREE.Color();
  for (const o of [cT, cF]) { o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.userData.noCull = true; o.userData.noSnow = true; G.add(o); } for (let i = 0; i < CABINS; i++) cT.setColorAt(i, col.set(['#ff9fc4', '#ffc08a', '#ffe28a', '#a8e8b6', '#9fd8ff', '#cbb4ff'][i % 6 === 4 && i > 12 ? 1 : i % 6]));
  // a warm little light in every cabin at night
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CABINS * 3), 3)); const cm = K(new THREE.PointsMaterial({ map: dot, size: 7, color: '#ffc98a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })), cp = new THREE.Points(cg, cm); cp.frustumCulled = false; cp.renderOrder = 5; G.add(cp);

  /* ---------- turning ---------- */
  let now = rideNow(), A = 0, T = 0; const m = new THREE.Matrix4(), th = i => A + i / CABINS * PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), swing = i => Math.sin(now * 1.1 + i * 2.3) * .022;
  const put = (i, v) => { const a = th(i); return v.set(cx, HY - Math.cos(a) * R, cz + Math.sin(a) * R); }, tick = () => { now = rideNow(); A = (now / TURN % 1) * PI * 2; };
  // four seats a cabin: 0 and 1 look west to east, 2 and 3 look back at them
  const gate = [cx - 5.1, cz], seat = (c, s) => { const e = s < 2 ? -1 : 1, f = s % 2 ? 1 : -1; return { x: gate[0], z: gate[1], fx: -1, fz: 0, ry: e < 0 ? X : -X, fe: [c, s], who: null, tilt: () => 0,
    obj: { getWorldPosition(v) { put(c, v); const w = swing(c), y = FLOOR + .61, z = f * .42; v.x += e * .8; v.y += y * Math.cos(w) - z * Math.sin(w); v.z += z * Math.cos(w) + y * Math.sin(w); return v; } } }; };
  const W = Z.wheel = { cx, cz, R, HY, gate, seats: Array.from({ length: CABINS }, (_, c) => Array.from({ length: PER }, (_, s) => seat(c, s))), off: c => wrap(th(c)), eye(c, v) { put(c, v); v.y += FLOOR + 1.72; return v; }, height: c => R - Math.cos(th(c)) * R, tick,
    // the cabin at the platform right now (or -1 while the next one is still coming)
    atGate(w = .125) { tick(); for (let i = 0; i < CABINS; i++) if (Math.abs(wrap(th(i))) < w) return i; return -1; } };
  let acc = 1; const Q = new THREE.Quaternion(), E = new THREE.Euler(), P1 = new V3(), S1 = new V3(1, 1, 1);
  const turn = () => { tick(); rim.rotation.x = -A; const cpA = cg.attributes.position; for (let i = 0; i < CABINS; i++) { put(i, P1); P1.x -= cx; P1.z -= cz; cpA.setXYZ(i, P1.x, P1.y - 1.9, P1.z); m.compose(P1, Q.setFromEuler(E.set(swing(i), 0, 0)), S1); cT.setMatrixAt(i, m); cF.setMatrixAt(i, m); } cT.instanceMatrix.needsUpdate = cF.instanceMatrix.needsUpdate = cpA.needsUpdate = true; };
  turn(); Z.upd.push((dt, t) => { turn(); T += dt; { const e = Z.eyeUp; for (const s of Z.isles || []) if (s.visible = !!e && e.y > 9) { s.position.copy(e).lerp(s.userData.at, .3); s.scale.set(25, 6.25, 1); } } const k = Z.wx ? Math.max(0, Z.wx.lampK) : 0; lm.opacity = .28 + .72 * k; lm.size = 1.1 + .7 * k; cm.opacity = .55 * k; halo.visible = k > .03; halo.material.opacity = .3 * k; tm.emissive.set('#ff9fc4'); tm.emissiveIntensity = .14 * k;
    acc += dt; if (acc < (LO ? .12 : .07)) return; acc = 0; const md = Math.floor(T / 9) % 4; // four light shows, nine seconds each
    led.forEach(([, r, a, sp], i) => { const u = a / (PI * 2); let h, l = .62, s = .95; if (md === 0) { h = u - t * .1; } else if (md === 1) { h = r / 26 - t * .22; l = .6; } else if (md === 2) { h = .92 + .06 * Math.sin(a * 2 + t); l = .45 + .35 * Math.max(0, Math.sin(a * 8 - t * 4)); } else { h = Math.floor(u * CABINS + .5) / 6; l = .4 + .35 * Math.max(0, Math.sin(t * 3 - r * .35)); } col.setHSL(((h % 1) + 1) % 1, s, l); lc[i * 3] = col.r; lc[i * 3 + 1] = col.g; lc[i * 3 + 2] = col.b; }); lcA.needsUpdate = true; });
  Z.spots.push({ kind: 'wheel', x: gate[0], z: gate[1], cx: cx, cz: cz, r: 1 });
  return W;
}
