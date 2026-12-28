// Building sand castles on the beach: pick one of six, pat it up in five steps, and it stands there, solid, for one minute.
// Then it crumbles back into the sand. Everybody in the area sees the same castle (it travels with your presence).
import { THREE, PI } from './core.js';
import { CASTLES, CASTLE_R, castleGeos, sandMat } from './beach.js';
import { CASTLE_PICS } from './castlepics.js';

export const STAY = 60, MINE_MAX = 3; const PATS = 5, FALL = 3.6, PACE = 1.05;
const ease = k => 1 - Math.pow(1 - k, 3), fin = v => typeof v === 'number' && Number.isFinite(v);

export function initCastles(H) {
  const C = { list: [], mine: [], n: Math.floor(Math.random() * 1e6), bld: null, picking: false };
  const sand = () => { const Z = H.Z(); return Z && Z.sand && Z.sand[0]; }; // [x0, x1, z0, z1, where it gets wet]
  const snowy = () => { const s = H.sit(); return !!s && s.ground > .35; };
  // standing on dry sand?
  C.on = (x, z) => { const s = sand(); return !!s && x > s[0] + 1 && x < s[1] - 1 && z > s[2] + .6 && z < s[4] - .8; };
  C.word = () => snowy() ? 'snow castle' : 'sand castle';

  /* ---------- where it fits ---------- */
  function fits(x, z) {
    const Z = H.Z(), s = sand(); if (!s || z < s[2] + 1.6 || z > s[4] - 1.1 || H.blocked(x, z, CASTLE_R + .12)) return false;
    const far = (l, r) => (l || []).every(o => Math.hypot(o.x - x, o.z - z) > r + (o.rad || 0));
    if (!far(Z.gates, 5.5) || !far(Z.missions, 5) || !far(Z.spots, CASTLE_R + 2) || !far(Z.seats, CASTLE_R + 1.2)) return false;
    return H.people().every(p => Math.hypot(p.x - x, p.z - z) > CASTLE_R + .5);
  }
  // in front of you, else a little to the side, else a step further
  const flat = (x, z) => { const h = H.Z().heapY; if (!h) return true; for (let i = 0; i < 7; i++) { const a = i / 6 * PI * 2, r = i < 6 ? .95 : 0; if (h(x + Math.cos(a) * r, z + Math.sin(a) * r) > .06) return false; } return true; }; // not on top of a heap of snow, if there is another spot
  function place() { const [px, pz, ry] = H.me(); for (const lv of [1, 0]) for (const d of [1.8, 2.1, 2.5]) for (const a of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, PI]) { const x = px + Math.sin(ry + a) * d, z = pz + Math.cos(ry + a) * d; if (fits(x, z) && (!lv || flat(x, z))) return [x, z, ry + a]; } return null; }

  /* ---------- the thing itself ---------- */
  function make(id, own, q) {
    const Z = H.Z(), g = new THREE.Group(); g.position.set(q.x, 0, q.z); g.rotation.y = q.ry; Z.group.add(g);
    const c = { ...q, id, own, Z, g, parts: castleGeos(q.kind).map(geo => { const m = new THREE.Mesh(geo, sandMat(0)); m.castShadow = m.receiveShadow = true; m.visible = false; m.frustumCulled = true; g.add(m); return { m, t: -1 }; }), shown: 0, born: H.now(), dust: 0, circ: { x: q.x, z: q.z, r: CASTLE_R } };
    Z.circs.push(c.circ); C.list.push(c); return c; // solid from the first pat
  }
  const free = c => { const i = c.Z.circs.indexOf(c.circ); if (i >= 0) c.Z.circs.splice(i, 1); };
  function drop(c) { free(c); c.g.removeFromParent(); const i = C.list.indexOf(c); if (i >= 0) C.list.splice(i, 1); }
  const near = c => { const p = H.me(); return Math.hypot(p[0] - c.x, p[1] - c.z); };
  function puffs(c, n, r = CASTLE_R) { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2; H.puff(c.x + Math.cos(a) * r * (.5 + Math.random() * .5), c.z + Math.sin(a) * r * (.5 + Math.random() * .5), 2); } }

  /* ---------- building ---------- */
  C.canBuild = () => !C.bld && C.mine.filter(m => H.now() < (m.done || Infinity) + STAY).length < MINE_MAX;
  C.pick = () => {
    if (!sand()) return; if (!C.canBuild()) return H.toast(`You have ${MINE_MAX} castles already. The first one goes back into the sand soon!`);
    if (!place()) return H.toast('Not enough room here. Find a more open patch of sand.');
    H.modal(`<div class="cstl"><h3>Build a ${C.word()}</h3><p class="sub">Which one? It stands for 1 minute, and nobody can walk through it.</p><div class="cgrid">${CASTLES.map(([n, s], i) => `<button data-cs="${i}"><img src="${CASTLE_PICS[i]}" alt="" width="120" height="120" draggable="false"><b>${n}</b><small>${s}</small></button>`).join('')}</div></div>`);
    H.each('[data-cs]', b => { b.onclick = () => { H.close(); C.start(+b.dataset.cs); }; });
  };
  C.start = kind => {
    if (!CASTLES[kind] || !C.canBuild() || !H.ok()) return false; const at = place(); if (!at) { H.toast('Not enough room here. Find a more open patch of sand.'); return false; }
    const Z = H.Z(), me = H.me(), n = ++C.n; H.face(at[2]);
    const q = { n, x: Math.round(at[0] * 100) / 100, z: Math.round(at[1] * 100) / 100, ry: Math.round((at[2] + PI) * 100) / 100, kind, pats: 0, done: 0 }; // it looks at you
    const m = { ...q, zone: H.zone() }; C.mine.push(m); const c = make('me:' + n, true, q); C.bld = { c, m, t: PACE * .45, x: me[0], z: me[1], beat: 0 };
    puffs(c, 8, .8); H.push(); return true;
  };
  // one pat with the paws: the next part pops up
  C.pat = () => {
    const b = C.bld; if (!b || b.beat > .8) return; b.t = PACE; b.beat = 1; b.m.pats++; b.c.pats = b.m.pats; H.sfx('crunch'); puffs(b.c, 7);
    if (b.m.pats >= PATS) { b.m.done = b.c.done = Math.round(H.now() * 10) / 10; C.bld = null; C.ta = 1.1; H.sfx('tada'); H.burst(b.c.x, 1.6, b.c.z); H.toast(`<b>${CASTLES[b.c.kind][0]}</b> is done! It stays for 1 minute.`, 4200); }
    H.push();
  };
  // what travels to the others: [number, area, x, z, turn, kind, pats, finished at]
  C.sig = () => C.mine.length ? C.mine.map(m => [m.n, m.zone, m.x, m.z, m.ry, m.kind, m.pats, m.done]) : 0;
  // news from another player
  C.peer = (key, sa) => {
    const seen = new Set(), now = H.now(), zone = H.zone(), Z = H.Z(); if (!Z || !H.town()) return;
    if (Array.isArray(sa)) for (const e of sa.slice(0, MINE_MAX)) {
      if (!Array.isArray(e) || e[1] !== zone || !Number.isInteger(e[0]) || ![2, 3, 4, 7].every(i => fin(e[i])) || !Number.isInteger(e[5]) || !CASTLES[e[5]]) continue;
      const pats = Math.max(0, Math.min(PATS, e[6] | 0)), done = pats >= PATS ? Math.min(e[7], now + 2) : 0, id = key + ':' + e[0]; if (!C.on(e[2], e[3]) || (pats >= PATS && now > done + STAY)) { seen.add(id); continue; }
      seen.add(id); const c = C.list.find(q => q.id === id && q.Z === Z); if (c) { if (pats > c.pats) { if (near(c) < 9) H.sfx('crunch'); puffs(c, 5); if (pats >= PATS && near(c) < 12) H.burst(c.x, 1.6, c.z); } c.pats = Math.max(c.pats, pats); if (done && !c.done) c.done = done; continue; }
      if (C.list.some(q => q.Z === Z && Math.hypot(q.x - e[2], q.z - e[3]) < 1.3)) continue; // two at the very same spot: the first one stays
      make(id, false, { n: e[0], x: e[2], z: e[3], ry: e[4], kind: e[5], pats, done });
    }
    for (const c of C.list) if (!c.own && c.id.startsWith(key + ':') && !c.done && !seen.has(c.id)) c.done = now - STAY; // they stopped halfway
  };
  C.gone = key => { for (const c of C.list) if (c.id.startsWith(key + ':') && !c.done) c.done = H.now() - STAY; }; // they left: a finished one stays its minute, a half-built one falls
  // who is patting right now (for the pose)
  C.patting = o => C.list.some(c => !c.own && !c.done && c.id.startsWith(o.key0 + ':') && Math.hypot(c.x - o.tgt.x, c.z - o.tgt.z) < 3.2);
  C.pose = (av, t, k = 1) => { if (!av.rig) return; av.idle.still = 0; av.idle.act = null; const b = Math.abs(Math.sin(t * 6)); av.rig.rotation.x = .34 * k; av.rig.position.y = -.05 * k; av.armL.rotation.set(-1.15 - b * .5, 0, .1); av.armR.rotation.set(-1.65 + b * .5, 0, -.1); av.legL.rotation.x = -.34 * k; av.legR.rotation.x = -.34 * k; av.head.rotation.x = -.12; };
  // a little hop of joy when it is done
  C.joy = av => { av.idle.still = 0; av.armL.rotation.set(-2.7, 0, -.85); av.armR.rotation.set(-2.7, 0, .85); };

  // a new area: the old things went away with the map; mine that still stand there come back
  C.zone = () => { C.list = []; C.bld = null; C.ta = 0; const now = H.now(); C.mine = C.mine.filter(m => { if (m.pats < PATS) return false; return now < m.done + STAY; }); for (const m of C.mine) if (m.zone === H.zone()) { const c = make('me:' + m.n, true, m); c.shown = PATS; for (const p of c.parts) { p.t = 1; p.m.visible = true; } } };

  C.tick = dt => {
    const now = H.now(), Z = H.Z(); C.ta = Math.max(0, (C.ta || 0) - dt); if (Z && Z.sand) sandMat(Math.max(0, Math.min(1, H.sit().ground || 0)));
    const b = C.bld; if (b) { const p = H.me(); b.beat = Math.max(0, b.beat - dt * 3.2); if (!H.town()) { b.c.done = now - STAY; C.mine = C.mine.filter(m => m !== b.m); C.bld = null; } else { b.t -= dt; if (b.t <= 0) C.pat(); if (C.bld && Math.hypot(p[0] - b.x, p[1] - b.z) > .5) b.away = true; } }
    let gone = false; for (const m of C.mine) if (m.done && now > m.done + STAY + 1) { m.x = null; gone = true; } if (gone) { C.mine = C.mine.filter(m => m.x != null); H.push(); }
    for (let i = C.list.length - 1; i >= 0; i--) {
      const c = C.list[i]; if (c.Z !== Z) { C.list.splice(i, 1); continue; }
      if (!c.own && !c.done && now - c.born > 40) c.done = now - STAY; // never finished
      while (c.shown < c.pats && c.shown < c.parts.length) { const q = c.parts[c.shown++]; q.m.visible = true; q.t = 0; }
      for (const q of c.parts) if (q.t >= 0 && q.t < 1) { q.t = Math.min(1, q.t + dt * 2.6); const k = q.t, s = ease(k), w = Math.sin(k * PI * 2.5) * (1 - k) * .16; q.m.scale.set(1 - w * .6, Math.max(.02, s + w), 1 - w * .6); }
      if (!c.done) continue; const left = c.done + STAY - now;
      if (left < 5 && left > 0 && (c.dust += dt) > .5) { c.dust = 0; if (near(c) < 30) puffs(c, 2); } // it starts to trickle
      if (left > 0) continue;
      if (!c.fall) { c.fall = .0001; free(c); if (near(c) < 14) H.sfx('pomf'); } // from now on you can walk here again
      c.fall += dt; const k = Math.min(1, c.fall / FALL), e = k * k * (3 - 2 * k); c.g.scale.set(1 + e * .3, Math.max(.01, 1 - e), 1 + e * .3); c.g.position.y = -.06 * e; c.g.rotation.z = Math.sin(now * 34) * .012 * (1 - k); if ((c.dust += dt) > .12 && k < .9 && near(c) < 40) { c.dust = 0; puffs(c, 2); }
      if (k >= 1) drop(c);
    }
  };
  return C;
}
