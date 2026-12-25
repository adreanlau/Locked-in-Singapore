// Eating and drinking: a bite of ice cream makes the kitty twirl once and jump, a sip of bubble tea makes it sway and
// wave its paws. The same moves are drawn for you and for the other players.
import { THREE, PI } from './core.js';
import { treatModel } from './town.js';
import { T as PT } from './sparkle.js';

export const BITES = 3, EAT_T = { icecream: 1.9, boba: 2.4 };
const ez = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), hump = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * PI);
// a treat in the paws; `side`: moved over when something else is carried too
export function holdTreat(av, k, side) { const g = new THREE.Group(), m = treatModel(k, g, 1.7); g.userData.x = side ? -.32 : 0; g.userData.m = m; g.position.set(g.userData.x, .7, .5); av.g.add(g); return g; }
export function setLeft(g, n) { const f = g && g.userData.m && g.userData.m.userData.left; if (f) f(n / BITES); }
/* Poses the kitty (right after av.anim) while it eats. E = { k, t (seconds since it began), n (bites left after this one) },
   still: sitting or riding, so no jumping. Returns [turn, lift] to add on top, and calls ev(name) at the fun moments. */
export function eatPose(av, tr, E, still, calm, ev) {
  const t = E.t, H = av.head, up = ez(t / .28) * (1 - ez((t - .62) / .25)); let turn = 0, lift = 0; // the treat goes up to the mouth and back down
  const at = (n, s) => { if (t >= s && !(E.done || (E.done = {}))[n]) { E.done[n] = 1; ev(n); } };
  if (tr) { tr.position.set(tr.userData.x * (1 - up), .7 + up * (E.k === 'boba' ? .16 : .1), .5 + up * .06); tr.rotation.x = E.k === 'boba' ? -up * .5 : -up * .25; }
  av.armL.rotation.x = -1.05 - up * .35; av.armR.rotation.x = -1.05 - up * .35; at('bite', .34); if (t > .5) at('bitten', .5);
  if (E.k === 'icecream') { // yum! crouch, twirl once in the air and land with a bounce
    H.rotation.x = -up * .1 + hump(t, .3, .62) * .14; const j = hump(t, .8, 1.42); if (!still) { lift = j * .75; turn = calm ? 0 : ez((t - .74) / .74) * PI * 2; const sq = hump(t, .66, .84) + hump(t, 1.42, 1.62); av.g.scale.set(1 + sq * .07, 1 - sq * .11, 1 + sq * .07); av.legL.rotation.x = -j * .5; av.legR.rotation.x = j * .5; }
    const w = ez((t - .74) / .15) * (1 - ez((t - 1.55) / .25)); av.armR.rotation.x = av.armR.rotation.x * (1 - w) - 2.75 * w; av.armR.rotation.z = .18 + w * .35; at('jump', .8); at('land', 1.42);
  } else { // slurp, then sway from side to side with happy paws
    H.rotation.x = -up * .3; const w = ez((t - .85) / .2) * (1 - ez((t - 2.1) / .25)), s = Math.sin((t - .85) * 9.2); av.g.rotation.z = s * .25 * w * (calm ? .4 : 1); H.rotation.z = -s * .24 * w; if (!still) lift = Math.abs(s) * .13 * w; av.armR.rotation.x += (-2.5 + s * .3 - av.armR.rotation.x) * w; av.armR.rotation.z = .18 + (.4 + s * .25) * w; av.legL.rotation.z = Math.max(0, s) * -.2 * w; av.legR.rotation.z = Math.max(0, -s) * .2 * w; at('aah', .9); at('note', 1.35); at('note2', 1.8);
  }
  return [turn, lift];
}
export function eatEnd(av, tr) { av.g.scale.set(1, 1, 1); av.legL.rotation.z = av.legR.rotation.z = 0; av.g.rotation.z = 0; av.head.rotation.set(0, 0, 0); if (tr) { tr.position.set(tr.userData.x, .7, .5); tr.rotation.x = 0; } }
// hearts and stars for ice cream, hearts and music notes for bubble tea
export function eatFx(ps, k, name, x, y, z, ry) {
  if (!ps) return; const fx = x + Math.sin(ry) * .5, fz = z + Math.cos(ry) * .5, C = c => new THREE.Color(c), go = (n, cols, tiles, up, sp, oy, s) => { for (let i = 0; i < n; i++) ps.emit({ x: (name === 'bite' ? fx : x) + (Math.random() - .5) * .3, y: y + oy, z: (name === 'bite' ? fz : z) + (Math.random() - .5) * .3, vx: (Math.random() - .5) * sp, vy: up * (.6 + Math.random() * .6), vz: (Math.random() - .5) * sp, life: .8 + Math.random() * .6, size: s * (.7 + Math.random() * .6), color: C(cols[i % cols.length]), tile: tiles[i % tiles.length], drag: 1.2, g: name === 'bite' ? 2 : .3, spin: 1 }); };
  if (name === 'bite') go(5, k === 'icecream' ? ['#ffb3cf', '#fff1c8'] : ['#c98a5a', '#fff1e0'], [PT.puff], .7, .9, 1, .11);
  else if (name === 'jump') go(9, ['#ff7fb0', '#ffd84a', '#ffffff'], [PT.star, PT.heart, PT.sparkle], 1.6, 2.4, .9, .26);
  else if (name === 'land') go(5, ['#ffffff'], [PT.puff], .4, 1.8, .12, .3);
  else if (name === 'aah') go(6, ['#ff7fb0', '#ff9cc4'], [PT.heart], 1.3, 1, 1.5, .27);
  else if (name === 'note' || name === 'note2') go(3, ['#9a6ff5', '#ff8fbc', '#5ab8f0'], [PT.note], 1.3, 1.3, 1.5, .28);
}
