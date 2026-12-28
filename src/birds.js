// Birds for the open world: flocks wheeling over the map, pigeons pecking on the ground that scatter when you
// walk up, and a sea eagle soaring over East Coast. Wings have an inner and outer joint so the flap bends like
// a real wing; birds flap in bursts, glide in between, bank into turns and pitch with climbs.
import * as THREE from 'three';
import { angN } from './ang.js';

const PI = Math.PI, V3 = THREE.Vector3;

// species: body colours, size (world units, body length), flap speed (Hz), wing reach
const SPECIES = {
  pigeon: { body: '#8d929c', back: '#9aa0aa', wing: '#a3a9b3', tip: '#3d4048', head: '#6e7684', neck: '#5f8f86', beak: '#3a3536', tail: '#5d626c', s: .5, hz: 6.5, span: 1 },
  myna: { body: '#4a3a30', back: '#3d2f27', wing: '#3a2c24', tip: '#1e1714', head: '#151214', neck: '#151214', beak: '#f2c230', tail: '#1e1714', s: .42, hz: 7.5, span: .95, patch: '#f4f1ea' },
  egret: { body: '#f6f6f2', back: '#f2f2ee', wing: '#f8f8f4', tip: '#ecece6', head: '#fafaf6', neck: '#fafaf6', beak: '#e8b630', tail: '#f2f2ee', s: .8, hz: 3, span: 1.35, neckLen: 1 },
  gull: { body: '#f4f5f6', back: '#b9c2cb', wing: '#bcc5ce', tip: '#2b2d31', head: '#fbfbfb', neck: '#fbfbfb', beak: '#f0c23a', tail: '#f0f1f2', s: .62, hz: 4, span: 1.3 },
  eagle: { body: '#f2f1ec', back: '#6f7277', wing: '#6a6d73', tip: '#26272b', head: '#f6f5f0', neck: '#f6f5f0', beak: '#8a8f96', tail: '#f2f1ec', s: 1.5, hz: 2, span: 1.5 },
  swallow: { body: '#f1ebe3', back: '#1f2b4f', wing: '#1c2747', tip: '#121a33', head: '#22305a', neck: '#b8563a', beak: '#1a1a1a', tail: '#1c2747', s: .34, hz: 9, span: 1.15, fork: 1 }
};
const ZONE_BIRDS = {
  gardens: { flocks: [['egret', 4], ['myna', 6], ['pigeon', 7]], ground: 'myna' },
  punggol: { flocks: [['myna', 7], ['pigeon', 8], ['egret', 3]], ground: 'pigeon' },
  amk: { flocks: [['pigeon', 9], ['myna', 6], ['swallow', 6]], ground: 'pigeon' },
  ecp: { flocks: [['gull', 6], ['gull', 5], ['myna', 5]], ground: 'myna', eagle: 1 },
  poppiloo: { flocks: [['gull', 6], ['swallow', 7], ['egret', 4]], ground: 'myna' },
  changi: { flocks: [['swallow', 7], ['pigeon', 7], ['myna', 5]], ground: 'pigeon' }
};

function wingShape(pts) { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]); const g = new THREE.ShapeGeometry(s); g.rotateX(PI / 2); return g; } // shape y = forward (+z)

function makeGeo() {
  // teardrop body: full chest, tapering to the tail (lathe around the length axis)
  const prof = [[0, -.56], [.07, -.48], [.15, -.34], [.22, -.16], [.25, 0], [.245, .14], [.21, .27], [.14, .38], [.06, .44], [0, .46]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(prof, 16); body.rotateX(PI / 2); body.scale(1, .9, 1);
  const ball = new THREE.SphereGeometry(.5, 12, 8);
  const head = new THREE.SphereGeometry(.13, 12, 9);
  const beak = new THREE.ConeGeometry(.038, .15, 6); beak.rotateX(PI / 2);
  const eye = new THREE.SphereGeometry(.022, 6, 4);
  // inner wing: shoulder (x 0) to wrist (x .55); leading edge forward, trailing edge back
  const inner = wingShape([[0, .14], [.3, .13], [.56, .08], [.56, -.2], [.3, -.26], [0, -.24]]);
  // outer wing (hand): wrist to pointed tip, primaries swept back
  const outer = wingShape([[0, .08], [.25, .06], [.52, -.04], [.66, -.18], [.5, -.22], [.3, -.24], [0, -.2]]);
  const patch = wingShape([[.08, -.05], [.3, -.07], [.3, -.16], [.08, -.15]]);
  const tail = wingShape([[-.09, 0], [.09, 0], [.16, -.36], [0, -.32], [-.16, -.36]]);
  const fork = wingShape([[-.07, 0], [.07, 0], [.2, -.5], [.06, -.3], [0, -.33], [-.06, -.3], [-.2, -.5]]);
  const leg = new THREE.CylinderGeometry(.018, .018, .2, 4);
  return { body, ball, head, beak, eye, inner, outer, patch, tail, fork, leg };
}

function makeBird(G, sp) {
  const P = SPECIES[sp], mat = c => new THREE.MeshStandardMaterial({ color: c, roughness: .85, side: THREE.DoubleSide });
  G.mats = G.mats || {}; const M = G.mats[sp] = G.mats[sp] || { body: mat(P.body), back: mat(P.back), wing: mat(P.wing), tip: mat(P.tip), head: mat(P.head), neck: mat(P.neck), beak: new THREE.MeshStandardMaterial({ color: P.beak, roughness: .5 }), tail: mat(P.tail), eye: new THREE.MeshStandardMaterial({ color: '#111', roughness: .2 }), leg: new THREE.MeshStandardMaterial({ color: sp === 'pigeon' ? '#c9606a' : sp === 'myna' ? '#e8c040' : '#3a3a3a', roughness: .7 }), patch: new THREE.MeshStandardMaterial({ color: P.patch || '#fff', side: THREE.DoubleSide, roughness: .8 }) };
  const g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const add = (geo, m, x, y, z, p = rig) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = false; p.add(o); return o; };
  add(G.body, M.body, 0, 0, 0);
  const back = add(G.body, M.back, 0, .03, -.02); back.scale.set(.94, .8, .96);
  const neckL = P.neckLen ? .3 : 0;
  const headG = new THREE.Group(); headG.position.set(0, .1 + neckL * .6, .4 + neckL * .3); rig.add(headG);
  if (P.neckLen) { const nk = add(G.ball, M.neck, 0, -.14, -.1, headG); nk.scale.set(.16, .44, .16); nk.rotation.x = .5; }
  const hd = add(G.head, M.head, 0, 0, 0, headG); hd.scale.set(.92, .95, 1.12);
  add(G.beak, M.beak, 0, -.015, .18 + (P.neckLen ? .06 : 0), headG).scale.set(1, 1, P.neckLen ? 1.8 : 1);
  for (const s of [-1, 1]) add(G.eye, M.eye, s * .095, .035, .06, headG);
  if (!P.neckLen && sp === 'pigeon') { const nk = add(G.ball, M.neck, 0, .05, .3); nk.scale.set(.36, .32, .26); }
  const tail = new THREE.Group(); tail.position.set(0, .03, -.44); rig.add(tail); add(P.fork ? G.fork : G.tail, M.tail, 0, 0, 0, tail);
  const legs = []; for (const s of [-1, 1]) { const l = add(G.leg, M.beak, s * .07, -.28, .02); l.material = M.leg; legs.push(l); }
  // wings: shoulder groups, right one mirrored for the left; inner joint + outer (hand) joint
  const wings = [];
  for (const s of [1, -1]) {
    // the mirror lives on an outer group so both wings take identical joint angles
    const mir = new THREE.Group(); mir.position.set(s * .2, .1, .1); mir.scale.set(s * P.span, 1, 1); rig.add(mir);
    const sh = new THREE.Group(); mir.add(sh);
    add(G.inner, M.wing, 0, 0, 0, sh);
    const wr = new THREE.Group(); wr.position.set(.55, 0, 0); sh.add(wr); add(G.outer, M.tip, 0, 0, 0, wr);
    if (P.patch) { const pm = new THREE.Mesh(G.patch, M.patch); pm.position.y = .003; wr.add(pm); }
    wings.push({ sh, wr });
  }
  g.scale.setScalar(P.s);
  return { g, rig, headG, tail, wings, legs, P, sp, ph: Math.random() * 6, flapT: Math.random() * 2, gliding: false };
}

// pose the wings. k: 0 folded (on the ground) .. 1 spread. flap: phase. amp: flap strength
function wingPose(b, flap, amp, k) {
  for (const w of b.wings) {
    if (k < 1) { // folded along the body
      w.sh.rotation.set(-.15 * (1 - k), 1.48 * (1 - k), -.12 * (1 - k)); w.wr.rotation.set(0, .05 * (1 - k), 0);
    } else w.sh.rotation.set(0, 0, 0), w.wr.rotation.set(0, 0, 0);
    w.wr.scale.x = 1 - .7 * (1 - k);
    if (k > 0) {
      const down = Math.sin(flap), lag = Math.sin(flap - .7);
      w.sh.rotation.z += (amp * .95 * down + .12) * k; // dihedral when gliding
      w.wr.rotation.z = (amp * .7 * lag - (amp > .2 ? .05 : -.08)) * k; // hand trails the arm; tips flick up in a glide
      w.wr.rotation.y = (amp * .25 * Math.cos(flap)) * k; // sweep back on the upstroke
    }
  }
}

export function makeBirds(Z, id, rnd, freePoint) {
  const cfg = ZONE_BIRDS[id]; if (!cfg) return;
  const G = makeGeo(), all = [];
  const b = Z.bounds, cx = (b[0] + b[1]) / 2, cz = (b[2] + b[3]) / 2, rx = (b[1] - b[0]) / 2, rz = (b[3] - b[2]) / 2;
  const tmp = new V3(), tmp2 = new V3();
  // flocks follow a smooth wandering path (sum of slow sines) across the whole map; members trail the leader
  cfg.flocks.forEach(([sp, n], fi) => {
    const P = SPECIES[sp], big = sp === 'egret' || sp === 'gull';
    const path = { w1: .035 + rnd() * .03, w2: .03 + rnd() * .03, w3: .07 + rnd() * .05, a: rnd() * 6, c: rnd() * 6, d: rnd() * 6, h: (big ? 16 : 12) + rnd() * 10, sp: sp === 'swallow' ? 4 : big ? 2 : 3 };
    const at = (t, out) => { const T = t * path.sp; return out.set(cx + rx * .85 * Math.sin(T * path.w1 + path.a) + rx * .25 * Math.sin(T * path.w1 * 2.3 + path.c), path.h + 4 * Math.sin(T * path.w3 + path.d), cz + rz * .85 * Math.sin(T * path.w2 + path.c) + rz * .2 * Math.cos(T * path.w2 * 1.7 + path.a)); };
    for (let i = 0; i < n; i++) {
      const bd = makeBird(G, sp); Z.group.add(bd.g);
      bd.fly = { at, lag: i * (big ? .9 : .45) + rnd() * .3, off: new V3((rnd() - .5) * (big ? 5 : 3.5), (rnd() - .5) * 1.6, (rnd() - .5) * 2), wob: rnd() * 6, roll: 0 };
      bd.mode = 'flock'; all.push(bd);
    }
  });
  // sea eagle soaring in wide circles, rarely flapping
  if (cfg.eagle) { const bd = makeBird(G, 'eagle'); Z.group.add(bd.g); bd.mode = 'soar'; bd.soar = { cx: cx + 10, cz: b[3] + 22, r: 30, h: 26, w: .09 }; all.push(bd); }
  // a little group pecking on the ground near the spawn; they scatter when you get close and come back later
  const ground = [];
  const spot = () => { for (let k = 0; k < 20; k++) { const [x, z] = freePoint(1.2); if (Math.hypot(x - Z.spawn[0], z - Z.spawn[1]) < 40) return [x, z]; } return freePoint(1.2); };
  for (let gi = 0; gi < 2; gi++) {
    const [gx, gz] = spot();
    for (let i = 0; i < 4; i++) {
      const bd = makeBird(G, cfg.ground); Z.group.add(bd.g); bd.mode = 'ground';
      bd.gr = { home: [gx, gz], x: gx + (rnd() - .5) * 3, z: gz + (rnd() - .5) * 3, ry: rnd() * 6, walk: 0, peck: rnd() * 3, tgt: null, wait: rnd() * 2, flyU: 0, from: null, to: null, dur: 8, away: 0 };
      bd.g.position.set(bd.gr.x, 0, bd.gr.z); ground.push(bd); all.push(bd);
    }
  }
  Z.birds = all;
  const sy = s => .38 * SPECIES[s].s; // standing height of the body centre
  const prev = new V3(), up = new V3(0, 1, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), e = new THREE.Euler();

  // orient a flying bird along velocity v with roll, and flap/glide
  function flyPose(bd, pos, v, dt, wantFlap) {
    const sp = v.length(); if (sp < 1e-4) return;
    const yaw = Math.atan2(v.x, v.z), pitch = -Math.atan2(v.y, Math.hypot(v.x, v.z));
    let dy = yaw - (bd.yaw ?? yaw); dy = angN(dy); bd.yaw = yaw;
    const roll = THREE.MathUtils.clamp(dy / Math.max(dt, 1e-3) * .6, -.6, .6); bd.roll = (bd.roll || 0) + (roll - (bd.roll || 0)) * Math.min(1, dt * 3);
    bd.g.position.copy(pos); bd.g.rotation.set(0, 0, 0); e.set(pitch * .8, yaw, 0, 'YXZ'); bd.g.quaternion.setFromEuler(e); bd.rig.rotation.set(0, 0, bd.roll);
    // flap in bursts, glide between; climbing forces flapping
    bd.flapT -= dt; if (bd.flapT < 0) { bd.gliding = !bd.gliding; bd.flapT = bd.gliding ? .8 + Math.random() * 1.8 : .9 + Math.random() * 1.6; }
    const flapping = wantFlap || !bd.gliding || v.y > .8;
    bd.amp = (bd.amp ?? 0) + ((flapping ? .9 : .08) - (bd.amp ?? 0)) * Math.min(1, dt * 6);
    bd.ph += dt * bd.P.hz * PI * 2 * (flapping ? 1 : .25);
    wingPose(bd, bd.ph, bd.amp, 1);
    bd.headG.rotation.set(-pitch * .5, 0, -bd.roll * .3); bd.tail.rotation.set(-.05 + pitch * .3, 0, 0);
    for (const l of bd.legs) { l.rotation.x = 1.3; l.position.z = -.12; }
  }

  Z.upd.push((dt, t) => {
    dt = Math.min(dt, .05);
    const px = Z.px ?? 1e9, pz = Z.pz ?? 1e9;
    for (const bd of all) {
      if (bd.mode === 'flock') {
        const f = bd.fly, tt = t - f.lag; f.at(tt, tmp); f.at(tt - .05, prev);
        const w = f.wob + t * .3; tmp.x += f.off.x * Math.cos(w * .7) + Math.sin(w) * .6; tmp.y += f.off.y + Math.sin(w * 1.3) * .4; tmp.z += f.off.z * Math.sin(w * .5) + Math.cos(w * .9) * .6;
        tmp2.copy(tmp).sub(bd.last || tmp); bd.last = (bd.last || new V3()).copy(tmp);
        if (tmp2.lengthSq() > 0) flyPose(bd, tmp, tmp2.divideScalar(Math.max(dt, 1e-3)), dt, false);
      } else if (bd.mode === 'soar') {
        const s = bd.soar, a = t * s.w; tmp.set(s.cx + Math.cos(a) * s.r, s.h + Math.sin(t * .13) * 3, s.cz + Math.sin(a) * s.r * .8);
        tmp2.copy(tmp).sub(bd.last || tmp); bd.last = (bd.last || new V3()).copy(tmp);
        if (tmp2.lengthSq() > 0) { bd.gliding = true; bd.flapT = Math.max(bd.flapT, 1); flyPose(bd, tmp, tmp2.divideScalar(Math.max(dt, 1e-3)), dt, (t % 23) < 2.2); }
      } else { // ground bird
        const gr = bd.gr, near = Math.hypot(px - gr.x, pz - gr.z);
        if (bd.inAir) {
          gr.flyU += dt / gr.dur; const u = Math.min(1, gr.flyU);
          const ease = u < .5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          tmp.set(gr.from[0] + (gr.to[0] - gr.from[0]) * ease + Math.sin(u * PI * 2 + gr.ry) * 6 * Math.sin(u * PI), sy(bd.sp) + Math.sin(u * PI) * gr.h, gr.from[1] + (gr.to[1] - gr.from[1]) * ease + Math.cos(u * PI * 2 + gr.ry) * 6 * Math.sin(u * PI));
          tmp2.copy(tmp).sub(bd.last || tmp); bd.last = (bd.last || new V3()).copy(tmp);
          if (tmp2.lengthSq() > 0) { bd.gliding = false; flyPose(bd, tmp, tmp2.divideScalar(Math.max(dt, 1e-3)), dt, u < .35 || u > .85); }
          if (u >= 1) { bd.inAir = false; gr.x = gr.to[0]; gr.z = gr.to[1]; gr.home = [gr.x, gr.z]; gr.wait = 1 + Math.random() * 2; gr.tgt = null; bd.g.rotation.set(0, gr.ry, 0); bd.g.quaternion.setFromEuler(e.set(0, gr.ry, 0)); bd.rig.rotation.set(0, 0, 0); }
          continue;
        }
        // startle: everyone near you takes off at once, away from you, and lands back somewhere close a bit later
        if (near < 4.5) {
          const ax = gr.x - px, az = gr.z - pz, d = Math.hypot(ax, az) || 1; let to = spot(); if (Math.hypot(to[0] - px, to[1] - pz) < 15) to = [gr.x + ax / d * 22, gr.z + az / d * 22];
          to = [THREE.MathUtils.clamp(to[0], b[0] + 3, b[1] - 3), THREE.MathUtils.clamp(to[1], b[2] + 3, b[3] - 3)];
          bd.inAir = true; gr.flyU = 0; gr.from = [gr.x, gr.z]; gr.to = to; gr.dur = 6 + Math.random() * 5; gr.h = 7 + Math.random() * 7; gr.ry = Math.random() * 6; bd.last = null; bd.ph = Math.random() * 6; continue;
        }
        // wander a few steps, stop, peck, look around
        if (gr.wait > 0) gr.wait -= dt;
        else if (!gr.tgt) { const a = Math.random() * PI * 2, r = .5 + Math.random() * 1.5; gr.tgt = [gr.x + Math.cos(a) * r, gr.z + Math.sin(a) * r]; if (Math.hypot(gr.tgt[0] - gr.home[0], gr.tgt[1] - gr.home[1]) > 4) gr.tgt = [gr.home[0] + (Math.random() - .5) * 2, gr.home[1] + (Math.random() - .5) * 2]; }
        let walking = false;
        if (gr.tgt && gr.wait <= 0) { const dx = gr.tgt[0] - gr.x, dz = gr.tgt[1] - gr.z, d = Math.hypot(dx, dz); if (d < .05) { gr.tgt = null; gr.wait = .6 + Math.random() * 2.5; gr.peck = 0; } else { const s = Math.min(d, dt * .9); gr.x += dx / d * s; gr.z += dz / d * s; walking = true; let dr = Math.atan2(dx, dz) - gr.ry; dr = angN(dr); gr.ry += dr * Math.min(1, dt * 8); } }
        gr.walk += dt * (walking ? 9 : 0); gr.peck += dt;
        bd.g.position.set(gr.x, sy(bd.sp) + (walking ? Math.abs(Math.sin(gr.walk)) * .015 : 0), gr.z); bd.g.quaternion.setFromEuler(e.set(0, gr.ry, 0));
        bd.rig.rotation.set(-.12, 0, 0);
        wingPose(bd, 0, 0, 0);
        // pigeon head-bob while walking; quick pecks when stopped
        const pk = !walking && (gr.peck % 1.7) < .5 ? Math.sin((gr.peck % 1.7) / .5 * PI) : 0;
        bd.headG.rotation.set(pk * 1.1, walking ? 0 : Math.sin(gr.peck * .8) * .5 * (1 - pk), 0); bd.headG.position.z = .42 + (walking ? Math.sin(gr.walk) * .06 : 0);
        bd.tail.rotation.set(.25 + pk * .2, 0, 0);
        for (const [i, l] of bd.legs.entries()) { l.rotation.x = walking ? Math.sin(gr.walk + i * PI) * .5 : 0; l.position.z = .02; }
      }
    }
  });
}
