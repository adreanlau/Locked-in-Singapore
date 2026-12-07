// Player and NPC characters. A "look" is a small object of option indexes, so it can be saved to a profile,
// sent to other players, and checked cheaply. makeAvatar builds the 3D person from it.
import { THREE, M, PI } from './core.js';

export const SKINS = ['#ffe3c8', '#f6cfa6', '#eab98e', '#d9a179', '#c2865c', '#a06844', '#7c4c30', '#553321'];
export const HAIR_COLS = ['#151515', '#3a2416', '#6b4426', '#8e3b1d', '#d7b257', '#ece2c4', '#9b9b9b', '#ff7ab0', '#3b78e0', '#7a3ad0'];
export const EYE_COLS = ['#3b2414', '#141414', '#3a78d8', '#3d8a48', '#7b8c94', '#8f6a2a'];
export const TOP_COLS = ['#e64a3b', '#2f7ae5', '#2fb36a', '#f2b632', '#9b59d0', '#ff7aa8', '#1fb5b5', '#f4f4f4', '#333a44', '#ff8a2a', '#7a2531', '#c8b48a'];
export const BOTTOM_COLS = ['#2a3550', '#1a1a1a', '#5a4a3a', '#7d8c9c', '#3a5a3a', '#c8b48a', '#8a2a3a', '#e8e8e8', '#4a6aa8'];
export const SHOE_COLS = ['#222222', '#f2f2f2', '#c8322b', '#2f5fb0', '#8a5a30', '#f2b632'];
export const SHIRTS = TOP_COLS; // older code calls the shirt colours this

// option lists for the character creator: [key, label, choices or colour list, 'swatch'|'chip']
export const OPTS = [
  ['sk', 'Skin', SKINS, 'swatch'],
  ['hs', 'Hair style', ['Short', 'Buzz cut', 'Long', 'Ponytail', 'Bun', 'Spiky', 'Curly', 'Bob', 'Bald'], 'chip'],
  ['hc', 'Hair colour', HAIR_COLS, 'swatch'],
  ['ey', 'Eyes', ['Round', 'Almond', 'Big', 'Sleepy', 'Lashes'], 'chip'],
  ['ec', 'Eye colour', EYE_COLS, 'swatch'],
  ['no', 'Nose', ['Button', 'Round', 'Long', 'Wide', 'Pointy'], 'chip'],
  ['mo', 'Mouth', ['Smile', 'Big grin', 'Neutral', 'Surprised', 'Smirk'], 'chip'],
  ['ea', 'Ears', ['Normal', 'Big', 'Small', 'Pointy', 'Earrings'], 'chip'],
  ['ts', 'Top', ['T-shirt', 'Hoodie', 'Jacket', 'Singlet', 'Polo', 'Dress'], 'chip'],
  ['tc', 'Top colour', TOP_COLS, 'swatch'],
  ['bs', 'Bottoms', ['Long pants', 'Shorts', 'Skirt'], 'chip'],
  ['bc', 'Bottoms colour', BOTTOM_COLS, 'swatch'],
  ['fc', 'Shoes', SHOE_COLS, 'swatch'],
];
export const KEYS = OPTS.map(o => o[0]);
const SIZE = Object.fromEntries(OPTS.map(o => [o[0], o[2].length]));
export const defaultLook = () => ({ sk: 2, hs: 0, hc: 0, ey: 0, ec: 0, no: 0, mo: 0, ea: 0, ts: 0, tc: 0, bs: 0, bc: 0, fc: 0 });
// anything from storage or the network goes through here: unknown keys dropped, numbers clamped
export function cleanLook(v) {
  const l = defaultLook(); if (!v || typeof v !== 'object') return l;
  const arr = Array.isArray(v);
  KEYS.forEach((k, i) => { const n = Number(arr ? v[i] : v[k]); if (Number.isInteger(n) && n >= 0 && n < SIZE[k]) l[k] = n; });
  return l;
}
export const packLook = l => KEYS.map(k => l[k] | 0);
export function randomLook(r) {
  const l = {}; for (const k of KEYS) l[k] = Math.floor(r() * SIZE[k]);
  if (r() < .25) l.hat = ['#c8322b', '#1f4f8f', '#f4f4f4', '#2f6b3a'][Math.floor(r() * 4)];
  if (r() < .3) l.bag = ['#3a3a3a', '#7a2531', '#1f4f8f'][Math.floor(r() * 3)];
  return l;
}

export function makeAvatar(look = {}) {
  const L = Object.assign(cleanLook(look), { hat: look.hat, bag: look.bag });
  const g = new THREE.Group();
  const skin = M(SKINS[L.sk], { roughness: .65 }), hairM = M(HAIR_COLS[L.hc], { roughness: .85 });
  const top = M(TOP_COLS[L.tc], { roughness: .8 }), bot = M(BOTTOM_COLS[L.bc], { roughness: .85 }), shoe = M(SHOE_COLS[L.fc], { roughness: .55 });
  const dark = M('#1a1212', { roughness: .5 }), white = M('#f8f6f2', { roughness: .35 });
  const add = (geo, mat, x, y, z, p = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  const dress = L.ts === 5;

  // torso and outfit
  const torso = add(new THREE.CapsuleGeometry(.2, .36, 4, 12), L.ts === 2 ? M('#f4f4f4', { roughness: .8 }) : top, 0, 1.26, 0); torso.scale.set(1.15, 1, .75);
  if (L.ts === 1) { // hoodie: hood + front pocket
    const hood = add(new THREE.TorusGeometry(.13, .05, 8, 16), top, 0, 1.55, -.07); hood.rotation.x = PI / 2.3;
    add(new THREE.BoxGeometry(.24, .1, .03), M(TOP_COLS[L.tc], { roughness: .9, color: new THREE.Color(TOP_COLS[L.tc]).multiplyScalar(.82) }), 0, 1.13, .14);
  }
  if (L.ts === 2) for (const s of [-1, 1]) { const p = add(new THREE.BoxGeometry(.13, .5, .05), top, s * .13, 1.27, .125); p.rotation.z = s * .05; } // open jacket panels
  if (L.ts === 4) for (const s of [-1, 1]) { const c = add(new THREE.BoxGeometry(.09, .03, .06), top, s * .06, 1.54, .1); c.rotation.z = s * .5; } // polo collar
  if (L.ts === 3) torso.scale.set(1.08, 1, .72);
  const skirtLen = dress ? .5 : .32;
  if (dress || L.bs === 2) add(new THREE.CylinderGeometry(.18, .31, skirtLen, 16, 1, true), dress ? top : bot, 0, 1.0 - skirtLen / 2 + .04, 0).material.side = THREE.DoubleSide;

  // neck and head
  add(new THREE.CylinderGeometry(.06, .07, .08, 10), skin, 0, 1.56, 0);
  const head = new THREE.Group(); head.position.set(0, 1.72, 0); g.add(head);
  add(new THREE.SphereGeometry(.16, 22, 16), skin, 0, 0, 0, head);

  // ears
  for (const s of [-1, 1]) {
    if (L.ea === 3) { const e = add(new THREE.ConeGeometry(.03, .11, 8), skin, s * .155, .02, -.01, head); e.rotation.z = -s * .9; continue; }
    const r = [.034, .046, .026, 0, .034][L.ea]; const e = add(new THREE.SphereGeometry(r, 10, 8), skin, s * .155, 0, -.005, head); e.scale.set(.5, 1, .8);
    if (L.ea === 4) add(new THREE.SphereGeometry(.012, 8, 6), M('#e8c050', { metalness: .9, roughness: .25 }), s * .16, -.04, 0, head);
  }

  // eyes, brows
  const ec = M(EYE_COLS[L.ec], { roughness: .3 });
  for (const s of [-1, 1]) {
    const big = L.ey === 2 ? 1.3 : 1, ex = s * .056, ey = .02;
    const w = add(new THREE.SphereGeometry(.026 * big, 12, 10), white, ex, ey, .137, head); w.scale.set(1, L.ey === 1 ? .62 : 1, .5);
    const ir = add(new THREE.SphereGeometry(.016 * big, 10, 8), ec, ex, ey - .002, .148, head); ir.scale.set(1, L.ey === 1 ? .75 : 1, .5);
    add(new THREE.SphereGeometry(.007 * big, 8, 6), dark, ex, ey - .002, .155, head);
    if (L.ey === 3) { const lid = add(new THREE.SphereGeometry(.028, 12, 8, 0, PI * 2, 0, PI / 2), skin, ex, ey + .002, .139, head); lid.scale.set(1.05, 1, .55); }
    if (L.ey === 4) for (const k of [-1, 0, 1]) { const ls = add(new THREE.BoxGeometry(.004, .016, .004), dark, ex + s * .02 + k * .009, ey + .03, .148, head); ls.rotation.z = -s * .4 - k * .2; }
    const br = add(new THREE.BoxGeometry(.05, .011, .012), hairM, ex, ey + .052, .145, head); br.rotation.z = s * (L.mo === 4 ? -.25 : .08) * (L.mo === 3 ? -1.5 : 1);
  }

  // nose
  const nz = .158;
  if (L.no === 0) add(new THREE.SphereGeometry(.017, 10, 8), skin, 0, -.025, nz, head);
  else if (L.no === 1) add(new THREE.SphereGeometry(.027, 12, 10), skin, 0, -.03, nz - .004, head);
  else if (L.no === 2) { const n = add(new THREE.ConeGeometry(.018, .07, 10), skin, 0, -.02, nz, head); n.rotation.x = PI * .62; }
  else if (L.no === 3) { const n = add(new THREE.SphereGeometry(.02, 12, 8), skin, 0, -.03, nz - .002, head); n.scale.set(1.7, .9, 1); }
  else { const n = add(new THREE.ConeGeometry(.014, .05, 8), skin, 0, -.022, nz + .01, head); n.rotation.x = PI / 2; }

  // mouth
  const lip = M('#8a2f2f', { roughness: .5 }), my = -.075, mz = .146;
  if (L.mo === 0) { const m = add(new THREE.TorusGeometry(.035, .007, 6, 14, PI), lip, 0, my + .02, mz, head); m.rotation.z = PI; }
  else if (L.mo === 1) { const m = add(new THREE.CircleGeometry(.04, 16, PI, PI), white, 0, my + .015, mz + .006, head); m.castShadow = false; const r = add(new THREE.TorusGeometry(.04, .006, 6, 16, PI), lip, 0, my + .015, mz + .004, head); r.rotation.z = PI; }
  else if (L.mo === 2) add(new THREE.BoxGeometry(.06, .009, .01), lip, 0, my, mz, head);
  else if (L.mo === 3) add(new THREE.TorusGeometry(.016, .007, 6, 14), lip, 0, my, mz, head);
  else { const m = add(new THREE.TorusGeometry(.03, .007, 6, 12, PI * .7), lip, .012, my + .016, mz, head); m.rotation.z = PI * 1.15; }

  // hair
  const cap = (scale = 1, cover = .55) => { const h = add(new THREE.SphereGeometry(.172 * scale, 20, 12, 0, PI * 2, 0, PI * cover), hairM, 0, .02, -.012, head); h.rotation.x = -.28; return h; };
  switch (L.hs) {
    case 0: cap(); break;
    case 1: cap(.985, .5).material = M(HAIR_COLS[L.hc], { roughness: 1, transparent: true, opacity: .85 }); break;
    case 2: { cap(); const b = add(new THREE.CapsuleGeometry(.13, .22, 4, 12), hairM, 0, -.13, -.07, head); b.scale.set(1.25, 1, .55); for (const s of [-1, 1]) { const sd = add(new THREE.BoxGeometry(.05, .24, .12), hairM, s * .15, -.08, -.02, head); sd.rotation.z = s * .08; } break; }
    case 3: { cap(); const p = add(new THREE.CapsuleGeometry(.045, .2, 4, 10), hairM, 0, -.08, -.2, head); p.rotation.x = .5; add(new THREE.SphereGeometry(.035, 10, 8), hairM, 0, .03, -.165, head); break; }
    case 4: { cap(); add(new THREE.SphereGeometry(.08, 14, 10), hairM, 0, .13, -.1, head); break; }
    case 5: { cap(1, .45); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; const c = add(new THREE.ConeGeometry(.035, .11, 6), hairM, Math.cos(a) * .08, .15, Math.sin(a) * .08 - .02, head); c.rotation.set(Math.sin(a) * .5, 0, -Math.cos(a) * .5); } break; }
    case 6: { const a = add(new THREE.SphereGeometry(.215, 18, 14), M(HAIR_COLS[L.hc], { roughness: 1 }), 0, .06, -.05, head); a.scale.set(1, .9, .95); for (let i = 0; i < 14; i++) { const t = i / 14 * PI * 2; add(new THREE.SphereGeometry(.06, 8, 6), hairM, Math.cos(t) * .19, .08 + Math.sin(t * 3) * .04, Math.sin(t) * .17 - .05, head); } break; }
    case 7: { cap(1, .6); const f = add(new THREE.BoxGeometry(.26, .06, .06), hairM, 0, .085, .12, head); f.rotation.x = -.35; for (const s of [-1, 1]) add(new THREE.BoxGeometry(.05, .2, .2), hairM, s * .155, -.03, -.02, head); break; }
    default: break; // bald
  }
  if (L.hat) { add(new THREE.CylinderGeometry(.17, .18, .1, 16), M(L.hat), 0, .12, 0, head); add(new THREE.BoxGeometry(.2, .02, .16), M(L.hat), 0, .08, .16, head); }

  // arms: sleeve length depends on the top
  const sleeve = { 0: .14, 1: .44, 2: .44, 3: 0, 4: .14, 5: .06 }[L.ts];
  const sleeveMat = top;
  const arm = x => {
    const p = new THREE.Group(); p.position.set(x, 1.48, 0); g.add(p); const len = .42, r = .055;
    add(new THREE.CapsuleGeometry(r, len, 4, 8), skin, 0, -len / 2 - r, 0, p);
    if (sleeve) { const sl = add(new THREE.CylinderGeometry(r * 1.25, r * 1.2, sleeve, 10), sleeveMat, 0, -sleeve / 2 + .01, 0, p); if (sleeve > .3) sl.scale.set(1, 1, 1); }
    add(new THREE.SphereGeometry(r * 1.1, 8, 6), skin, 0, -len - r * 2, 0, p); return p;
  };
  const armL = arm(-.29), armR = arm(.29);
  if (L.ts === 3) for (const s of [-1, 1]) add(new THREE.BoxGeometry(.04, .2, .14), top, s * .14, 1.42, 0); // singlet straps

  // legs: pants, shorts or bare under a skirt/dress
  const leg = x => {
    const p = new THREE.Group(); p.position.set(x, .96, 0); g.add(p); const len = .62, r = .075;
    const full = !dress && L.bs === 0;
    add(new THREE.CapsuleGeometry(r, len, 4, 8), full ? bot : skin, 0, -len / 2 - r, 0, p);
    if (!dress && L.bs === 1) add(new THREE.CylinderGeometry(r * 1.3, r * 1.25, .3, 10), bot, 0, -.12, 0, p);
    add(new THREE.BoxGeometry(.13, .08, .24), shoe, 0, -.86, .04, p); return p;
  };
  const legL = leg(-.11), legR = leg(.11);
  if (L.bag) add(new THREE.BoxGeometry(.3, .38, .14), M(L.bag, { roughness: .7 }), 0, 1.25, -.2);

  const av = {
    g, head, armL, armR, legL, legR, phase: Math.random() * 6, anim(speed, dt) {
      av.phase += dt * (3 + speed * 1.7) * (speed > .05 ? 1 : 0);
      const k = Math.min(1, speed / 3), s = Math.sin(av.phase) * .7 * k;
      legL.rotation.x = s; legR.rotation.x = -s; armL.rotation.x = -s * .8; armR.rotation.x = s * .8;
      if (speed < .05) { legL.rotation.x *= .8; legR.rotation.x *= .8; }
      torso.position.y = 1.26 + Math.abs(Math.cos(av.phase)) * .04 * k;
    }
  };
  return av;
}
