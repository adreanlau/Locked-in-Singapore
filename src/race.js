// Kitty Kart (3 laps, drift, jumps, boost) and Kitty Ski (down the slope: hold left or right to turn).
// The course comes from course.js, the vehicles from kart.js. main.js gives us the scene, the inputs and (with friends) a connection.
//   phases: 'lobby' (friends gather on the start line) -> 'wait' (friends are still arriving) -> 'count' (3, 2, 1) -> 'race' -> 'done' (you crossed the line)
import { THREE, PI, V3, clamp, esc, mkRng, dispose, TX, CTX, mesh, M } from './core.js';
import { buildCourse, bannerTex } from './course.js';
import { makeKart, makeSkis, blob, KCOL } from './kart.js';
import { makeAvatar, randomLook } from './world.js';
import { T as PT } from './sparkle.js';
import { shadowState } from './shadow.js';
import { rbox } from './props.js';
import { angN } from './ang.js';

const wrap = a => angN(a), G = 20, HILL = .4; // HILL: uphill is a little slower, downhill a little faster
export const nth = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
export const clock = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return m + ':' + (s - m * 60).toFixed(1).padStart(4, '0'); };
const BOTS = ['Mochi', 'Boba', 'Kaya', 'Pandan', 'Milo', 'Tofu', 'Cookie', 'Peanut', 'Dumpling', 'Sesame', 'Latte', 'Biscuit'];
const SQ = new THREE.Quaternion(), SE = new THREE.Euler();
const TOP = 22, BTOP = 31, B2TOP = 39, STEP = 1 / 60;
const SEND = 420; // ms between messages in a race with friends (the free server counts every message)

/* ---------- driving ---------- */
// ground, hills and jumps are the same for everyone, so they live in one place
export function vert(k, h, dt) {
  if (k.air) { k.vy -= G * dt; k.y += k.vy * dt; k.airT += dt; if (k.y <= h) { k.y = h; k.air = false; k.land = Math.min(1, k.airT * 1.6); k.gv = 0; } return; }
  const gv = (h - k.y) / Math.max(dt, .001), go = clamp(k.gv || 0, 0, 7.6);
  if (h < k.y + go * dt - G * dt * dt * .5 - .1 && k.v > 7) { k.air = true; k.airT = 0; k.vy = go; k.y += go * dt; return; }
  k.y = h; k.gv = (k.gv || 0) + (clamp(gv, -9, 7.6) - (k.gv || 0)) * Math.min(1, dt * 14);
}
export const newK = (path, prog, d) => { const o = path.side(prog, d); return { x: o.x, z: o.z, y: o.y, a: o.ang, va: o.ang, v: 0, s: path.norm(prog), d, prog, vy: 0, gv: 0, air: false, airT: 0, land: 0, turbo: 0, e: .4, dr: 0, ch: 0, st: 0, rel: 0, boost: 0, spin: 0, safe: 0, ev: [] }; };
function follow(k, C) { // where on the course are we now?
  const P = C.path, f = P.find(k.x, k.z, k.s); let ds = f.s - k.s; if (P.closed) { if (ds > P.len / 2) ds -= P.len; else if (ds < -P.len / 2) ds += P.len; } k.prog += ds; k.s = f.s; k.d = f.d;
  const o = P.at(k.s, k.o || (k.o = {})), L = C.limit; k.rel = wrap(k.va - o.ang);
  if (Math.abs(k.d) > L) { // the padded fence: slide along it, never stick
    const e = Math.sign(k.d), into = Math.sin(k.rel) * -e; k.d = e * L; k.x = o.x - o.tz * k.d; k.z = o.z + o.tx * k.d;
    if (into > 0) { if (into > .28 && k.v > 9) k.ev.push(['bump', into]); k.v *= 1 - Math.min(.2, into * .3); k.a += wrap(o.ang + e * .1 - k.a) * .5; k.va += wrap(o.ang + e * .07 - k.va) * .6; k.dr = 0; k.ch = 0; }
  }
  const lim = 1.15; k.rel = wrap(k.a - o.ang); if (Math.abs(k.rel) > lim) { k.a = o.ang + Math.sign(k.rel) * lim; k.rel = Math.sign(k.rel) * lim; } if (Math.abs(wrap(k.va - o.ang)) > lim) k.va = o.ang + Math.sign(wrap(k.va - o.ang)) * lim;
}
function pickups(k, C) {
  const P = C.path, gap = (a, b) => { let q = a - b; if (P.closed) { if (q > P.len / 2) q -= P.len; if (q < -P.len / 2) q += P.len; } return q; };
  for (const p of C.pads) { const q = gap(k.s, p.s); if (!k.air && q > -.8 && q < p.len + .8 && Math.abs(k.d - p.d) < p.w / 2 + .7) { if (k.turbo < .7) k.ev.push(['pad']); k.turbo = Math.max(k.turbo, 1.05); } }
  for (const s of C.stars) if (s.off <= 0 && Math.abs(gap(k.s, s.s)) < 1.5 && Math.abs(k.d - s.d) < 1.35 && k.y - P.h(s.s, s.d) < 1.7) { s.off = 6; k.ev.push(['star', s]); if (C.kind === 'ski') k.turbo = Math.max(k.turbo, .55); else k.e = Math.min(1, k.e + .22); }
}
export function stepKart(k, I, dt, C) {
  const st = clamp(I.steer || 0, -1, 1); k.st += (st - k.st) * Math.min(1, dt * 9); const s = k.st, brake = !!I.brake && !k.air;
  // drift: hold the brake in a bend. Let go for a turbo; the longer the drift, the longer the turbo
  if (!k.dr && brake && Math.abs(st) > .3 && k.v > 12) { k.dr = Math.sign(st); k.ch = 0; k.ev.push(['drift']); }
  if (k.dr && (!I.brake || k.v < 8 || st * k.dr < -.55)) { if (k.ch > .55) { k.turbo = Math.max(k.turbo, Math.min(1.7, k.ch * .8)); k.e = Math.min(1, k.e + Math.min(.34, k.ch * .16)); k.ev.push(['turbo', k.ch]); } k.dr = 0; k.ch = 0; }
  if (k.dr && !k.air) k.ch = Math.min(2.4, k.ch + dt * (.65 + .45 * Math.abs(s)));
  // two kinds of boost that add up: the turbo you get (floor arrows, a drift, a super start) and the one from your own button. Both at once is faster still, and the turbo lasts twice as long
  if (!I.boost || k.e > .1) k.dry = false; else if (k.e <= .015) k.dry = true; // empty: let it fill up a little first (no stuttering)
  const using = !!I.boost && !k.dry && !k.dr; k.turbo = Math.max(0, k.turbo - dt * (using ? .5 : 1)); if (using) k.e = Math.max(0, k.e - dt / 1.9); else k.e = Math.min(1, k.e + dt * .028);
  k.boost = (using ? 1 : 0) + (k.turbo > 0 ? 1 : 0); if (!k.turbo) k.dbl = false; else if (k.boost === 2 && !k.dbl) { k.dbl = true; k.v += 2.5; k.ev.push(['double']); } // (a push you can feel, once for each turbo)
  const off = Math.abs(k.d) > C.path.half + .3, o = C.path.at(k.s, k.o || (k.o = {})), slope = (C.path.at(k.s + 1.5, k.q || (k.q = {})).y - C.path.at(k.s - 1.5, k.q2 || (k.q2 = {})).y) / 3;
  let top = (k.boost > 1 ? B2TOP : k.boost ? BTOP : TOP) * (off && !k.boost ? .62 : off ? .8 : 1) * (k.dr ? .95 : 1) * (1 - .06 * Math.abs(s)) * (1 - clamp(slope, -.3, .3) * HILL);
  if (brake && !k.dr) k.v = Math.max(0, k.v - 25 * dt); else if (k.v < top) k.v += (k.boost > 1 ? 32 : k.boost ? 20 : 11.5) * Math.max(.12, 1 - k.v / top * .8) * dt; else k.v += (top - k.v) * Math.min(1, dt * 1.7);
  if (!k.air) k.v = Math.max(0, k.v - slope * 5 * dt);
  const grip = Math.min(1, k.v / 9), rate = k.dr ? k.dr * (1.02 + .85 * s * k.dr) : s * 1.5; if (!k.air) k.a -= rate * grip * dt; else k.a -= rate * .35 * dt;
  k.a += o.k * k.v * dt * (k.dr ? .35 : .6); k.a += wrap(o.ang - k.a) * dt * 1.5 * (1 - Math.min(1, Math.abs(s) * 1.4));     // the kart helps you round bends, so it's fun on a phone
  if (!k.air) k.va += wrap(k.a - k.va) * (1 - Math.exp(-(k.dr ? 3.6 : 10) * dt));
  k.x += Math.sin(k.va) * k.v * dt; k.z += Math.cos(k.va) * k.v * dt; follow(k, C); vert(k, C.path.h(k.s, k.d), dt); pickups(k, C);
}
export function stepSki(k, I, dt, C) {
  // I.st: -1 left, 1 right. I.brk: both buttons, slow down. Going straight for a moment, the kitty crouches by itself and speeds up
  const lean = clamp(I.st || 0, -1, 1), brk = !!I.brk; k.str = Math.abs(lean) > .15 || brk || k.air ? 0 : (k.str || 0) + dt; const tuck = k.str > .22;
  k.st += (lean - k.st) * Math.min(1, dt * 7); k.tuck = (k.tuck || 0) + ((tuck ? 1 : brk ? -1 : 0) - (k.tuck || 0)) * Math.min(1, dt * 7);
  k.turbo = Math.max(0, k.turbo - dt); k.safe = Math.max(0, k.safe - dt); k.spin = Math.max(0, k.spin - dt); k.boost = k.turbo > 0 ? 1 : 0;
  const off = Math.abs(k.d) > C.path.half + .3, o = C.path.at(k.s, k.o || (k.o = {})), slope = (C.path.at(k.s - 2, k.q || (k.q = {})).y - C.path.at(k.s + 2, k.q2 || (k.q2 = {})).y) / 4;
  let top = (11.5 + slope * 26 + (tuck ? 5.5 : 0) + (k.boost ? 6 : 0)) * (off ? .66 : 1) * (1 - .1 * Math.abs(k.st)); if (brk) top = 5; if (I.stop) top = 0;
  if (k.v < top) k.v += (k.boost ? 14 : 6.5) * dt * Math.max(.15, 1.15 - k.v / top); else k.v += (top - k.v) * Math.min(1, dt * (brk || I.stop ? 2.2 : 1.1));
  k.a -= k.st * 1.35 * (k.air ? .4 : 1) * Math.min(1, k.v / 6) * dt; k.a += o.k * k.v * dt * .5; k.a += wrap(o.ang - k.a) * dt * 1.25 * (1 - Math.min(1, Math.abs(k.st) * 1.4));
  if (!k.air) k.va += wrap(k.a - k.va) * (1 - Math.exp(-6.5 * dt));
  k.x += Math.sin(k.va) * k.v * dt; k.z += Math.cos(k.va) * k.v * dt; const s0 = k.s; follow(k, C); vert(k, C.path.h(k.s, k.d), dt); pickups(k, C);
  for (const g of C.gates) if (s0 < g.s && k.s >= g.s && Math.abs(k.d - g.d) < g.w / 2 + .3) { k.combo = (k.combo || 0) + 1; k.turbo = Math.max(k.turbo, 1.5 + Math.min(4, k.combo) * .3); k.ev.push(['gate', k.combo]); } else if (s0 < g.s && k.s >= g.s) k.combo = 0;
  if (!k.safe) for (const b of C.obst) if (Math.abs(b.s - k.s) < 3 && Math.hypot(b.x - k.x, b.z - k.z) < b.r + .42 && k.y - C.path.h(b.s, b.d) < b.h) { if (b.pole != null) C.gates.hit(b.pole, k.va); k.v *= .3; k.spin = .8; k.safe = 1.5; const e = k.d >= b.d ? 1 : -1; k.d += e * .9; const q = C.path.side(k.s, k.d); k.x = q.x; k.z = q.z; k.a = k.va = o.ang - e * .5; k.combo = 0; k.ev.push(['crash']); break; }
}
/* ---------- the computer's kitties ---------- */
// how far along they are depends only on the race clock, so everyone in a race with friends sees the same thing
export function makeBot(C, i, n, seed, ski) {
  const R = mkRng(seed * 31 + i * 977 + 5), P = C.path, base = ski ? [22.8, 21.5, 20.4, 19.3, 18.2][i % 5] : [23.3, 22.2, 21.2, 20.3, 19.4][i % 5], ph = R() * 6, ph2 = R() * 6, lane = ski ? (((i * 2 + seed) % n + .5) / n * 2 - 1) * 4.6 + (R() - .5) * .8 : (R() * 2 - 1) * 3.2; // (on the slope everyone has a lane of their own)
  const sp = s => { const k = Math.abs(P.at(s).k); return base * (1 - Math.min(.16, k * (ski ? 2 : 1.7))) * (1 + .055 * Math.sin(s * .021 + ph) + .03 * Math.sin(s * .057 + ph2)) * (ski ? .62 + .38 * Math.min(1, (P.at(s - 2).y - P.at(s + 2).y) / 4 * 5) : 1 - clamp((P.at(s + 2).y - P.at(s - 2).y) / 4, -.3, .3) * HILL); };
  const line = s => { let d = lane + Math.sin(s * .017 + ph) * 1.6 - clamp(P.at(s - 6).k * 60, -2.2, 2.2); for (const g of C.gates) { const q = Math.abs(g.s - s); if (q < 25) { const w = 1 - q / 25; d += (g.d + clamp(lane * .36, -1.65, 1.65) - d) * w * w * (3 - 2 * w); } } return clamp(d, -P.half + 1.2, P.half - 1.2); };
  const dodge = C.obst.filter(o => !o.gate).map(o => { const d = line(o.s), e = Math.abs(d - o.d) < .01 ? (o.d > 0 ? -1 : 1) : Math.sign(d - o.d); return { s: o.s, add: e * Math.max(0, 2.2 - Math.abs(d - o.d)) }; }); // (which way round is settled once, at the thing itself)
  const dAt = s => { let d = line(s); for (const o of dodge) { const q = Math.abs(o.s - s); if (q < 18 && o.add) { const w = 1 - q / 18; d += o.add * w * w * (3 - 2 * w); } } return clamp(d, -P.half + .6, P.half - .6); };
  return { sp, dAt, v: 0 };
}

// the names and looks of the computer's kitties, the same on every phone (seed)
export const botCast = (seed, n) => { const R0 = mkRng(seed || 1), names = BOTS.map(q => [R0(), q]).sort((a, b) => a[0] - b[0]).map(a => a[1]); return Array.from({ length: n }, (_, i) => ({ name: names[i], look: randomLook(mkRng((seed || 1) * 17 + i * 101)), ci: i })); };

/* ================= a race ================= */
const CSS = `#race{position:absolute;inset:0;z-index:14;pointer-events:none;font-family:Nunito,sans-serif;color:#5b3550;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}#race *{box-sizing:border-box}
#race .rb{position:absolute;left:max(12px,env(safe-area-inset-left));top:max(12px,var(--st));width:186px;background:#fff8fbec;border:2px solid #ffd6e6;border-radius:18px;padding:7px 8px 8px;box-shadow:0 4px 0 #f6c9dbcc}
#race .rb h4{margin:0 0 5px 4px;font:600 14px Fredoka,Nunito,sans-serif;color:#ff5c96;display:flex;justify-content:space-between}#race .rb h4 span{color:#9b6f8c;font-size:12px}
#race .rl{position:relative}#race .rw{position:absolute;left:0;right:0;height:26px;display:flex;align-items:center;gap:6px;padding:0 7px;border-radius:12px;font-weight:800;font-size:13px;transition:transform .35s cubic-bezier(.3,1.4,.5,1);background:#fff}
#race .rw.me{background:#fff0b8;box-shadow:inset 0 0 0 2px #ffd35a}#race .rw b{width:28px;font:600 13px Fredoka,Nunito,sans-serif;color:#b0457a}#race .rw i{width:11px;height:11px;border-radius:50%;flex:none}#race .rw u{flex:1;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#race .rw em{font-style:normal;font-size:11.5px;color:#9b6f8c;font-variant-numeric:tabular-nums}
#race .rt{position:absolute;left:50%;transform:translateX(-50%);top:max(12px,var(--st));display:flex;gap:8px;align-items:center;background:#fff8fbec;border:2px solid #ffd6e6;border-radius:999px;padding:5px 16px;box-shadow:0 4px 0 #f6c9dbcc;font:600 18px Fredoka,Nunito,sans-serif;white-space:nowrap}#race .rt b{color:#ff5c96;font-size:22px}#race .rt span{font-variant-numeric:tabular-nums;color:#7a4a68}
#race .rm{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(max(12px,var(--st)) + 52px);width:124px;height:124px;background:#fff8fbd9;border:2px solid #ffd6e6;border-radius:18px;box-shadow:0 4px 0 #f6c9dbcc}
#race button{pointer-events:auto;touch-action:none}#race .rx{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(12px,var(--st));min-height:42px;padding:6px 16px;font:800 15px Nunito,sans-serif;border-radius:999px;background:#fff;color:#b0457a;border:2px solid #f6c3d8;box-shadow:0 3px 0 #f6c3d8}
#race .big{position:absolute;left:0;right:0;top:30%;text-align:center;font:700 clamp(54px,15vh,120px) Fredoka,Nunito,sans-serif;color:#fff;-webkit-text-stroke:10px #ff5c96;paint-order:stroke fill;opacity:0}#race .big.go{animation:rgo .95s ease-out}#race .big.sm{font-size:clamp(30px,8vh,56px);-webkit-text-stroke-width:8px}
@keyframes rgo{0%{opacity:0;transform:scale(1.7)}18%{opacity:1;transform:scale(1)}70%{opacity:1}100%{opacity:0;transform:scale(.92)}}
#race .bt{position:absolute;border-radius:50%;display:grid;place-items:center;font:700 16px Fredoka,Nunito,sans-serif;border:0;color:#fff;padding:0;-webkit-tap-highlight-color:transparent}
#race .bo{right:max(18px,env(safe-area-inset-right));bottom:calc(max(18px,env(safe-area-inset-bottom)) + 92px);width:104px;height:104px;background:conic-gradient(#ffc83d calc(var(--e,.4)*360deg),#ffffffa8 0);box-shadow:0 4px 0 #e0709caa}#race .bo span{width:80px;height:80px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(#ff9cc4,#ff5c96);border:3px solid #fff;text-shadow:0 1px 0 #d9407a}#race .bo.on span,#race .bk.on{transform:scale(.93);filter:brightness(1.08)}#race .bo.full{animation:rfull 1s infinite}@keyframes rfull{50%{filter:brightness(1.18)}}
#race .bk{right:calc(max(18px,env(safe-area-inset-right)) + 104px);bottom:max(18px,env(safe-area-inset-bottom));width:88px;height:88px;background:linear-gradient(#a9d6ff,#5aa8f0);border:3px solid #fff;box-shadow:0 4px 0 #3d86cf;line-height:1.05;font-size:15px}
#race .lr{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 10px);width:126px;height:112px;border-radius:44px;border:4px solid #fff;background:linear-gradient(#ffb0d0,#ff6fa6);box-shadow:0 5px 0 #dd5f92,0 10px 18px #7a3a6033}#race .lr svg{width:62px;height:62px;pointer-events:none}#race .lr:before,#race .lr:after{content:'';position:absolute;top:-15px;width:30px;height:26px;background:#ffb0d0;border:4px solid #fff;border-bottom:0;border-radius:16px 16px 0 0;z-index:-1}#race .lr:before{left:15px;transform:rotate(-14deg)}#race .lr:after{right:15px;transform:rotate(14deg)}#race .lr.l{left:max(18px,env(safe-area-inset-left))}#race .lr.r{right:max(18px,env(safe-area-inset-right));background:linear-gradient(#b5dcff,#64aef2);box-shadow:0 5px 0 #4a8fd4,0 10px 18px #3a4a7033}#race .lr.r:before,#race .lr.r:after{background:#b5dcff}#race .lr.on{transform:translateY(4px) scale(.96);filter:brightness(1.07)}
#race .tip{position:absolute;left:50%;transform:translateX(-50%);bottom:max(20px,env(safe-area-inset-bottom));max-width:min(560px,calc(100% - 330px));background:#fff8fbec;border:2px solid #ffd6e6;border-radius:16px;padding:8px 14px;font-weight:700;font-size:14px;text-align:center;transition:opacity .5s}
#race .res{position:absolute;inset:0;display:grid;place-items:center;background:#6b2a5240;pointer-events:auto;padding:12px}#race .rc{width:min(430px,100%);max-height:100%;overflow:auto;background:#fff;border:3px solid #ffe0ec;border-top:6px solid #ffc2d8;border-radius:26px;box-shadow:0 8px 0 #f7c9db;padding:14px 18px 18px;text-align:center}#race .rc h3{margin:0 0 2px;font:700 27px Fredoka,Nunito,sans-serif;color:#ff5c96}#race .rc p{margin:0 0 9px;color:#9b6f8c;font-weight:700}#race .rc .rl{text-align:left}#race .rc .rw{position:relative;transform:none!important;margin-bottom:5px;height:32px;font-size:15px;background:#fff5f9}#race .rc .rw.me{background:#fff0b8}#race .rc .rw em{font-size:14px}#race .rc .ac{display:flex;gap:10px;justify-content:center;margin-top:12px;flex-wrap:wrap}#race .rc .ac button{touch-action:manipulation}
@media(max-width:620px) and (orientation:portrait){#race .rb{width:142px;padding:5px 6px 6px}#race .rw{padding:0 5px;gap:5px;font-size:12px}#race .rw b{width:24px;font-size:12px}#race .rw em{font-size:10.5px}#race .rt{top:calc(max(12px,var(--st)) + 52px);left:auto;right:max(12px,env(safe-area-inset-right));transform:none;font-size:15px;padding:3px 11px}#race .rt b{font-size:18px}#race .rm{top:calc(max(12px,var(--st)) + 94px);width:100px;height:100px}#race .tip{bottom:calc(max(20px,env(safe-area-inset-bottom)) + 226px);max-width:calc(100% - 40px);width:max-content}#race.ski .tip{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 156px)}#race .bo{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 100px)}#race .bk{right:calc(max(18px,env(safe-area-inset-right)) + 80px)}}
@media(max-height:440px){#race .rb{padding:4px 7px 5px}#race .rb h4{margin-bottom:2px}#race .rm{width:100px;height:100px}#race .rc .rw{height:26px;margin-bottom:3px;font-size:13.5px}#race .rc h3{font-size:22px}#race .rc{padding:8px 14px 12px}#race .rc .ac{margin-top:7px}#race .bo{width:96px;height:96px}#race .bo span{width:74px;height:74px}}
@media(max-width:720px) and (orientation:landscape){#race .tip{font-size:12.5px;padding:6px 10px}#race:not(.ski) .tip{left:calc(50% - 38px);max-width:calc(100% - 390px)}#race .rb{width:160px}}
@media(max-height:350px) and (orientation:landscape){#race .rb{transform:scale(.79);transform-origin:0 0}}
@media(max-height:374px) and (orientation:landscape){#race .rm{top:max(10px,env(safe-area-inset-top));right:calc(max(12px,env(safe-area-inset-right)) + 92px);width:88px;height:88px}#race .bo{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 84px)}#race .rt{left:calc(50% - 8px);font-size:15px;padding:4px 11px}#race .rt b{font-size:18px}}
#race.lob>:not(.lobp):not(.big){display:none}#race .lobp{position:absolute;pointer-events:auto;touch-action:pan-y;background:#fff8fbf2;border:3px solid #ffd6e6;border-radius:24px;box-shadow:0 6px 0 #f6c9dbcc;padding:12px 14px 14px;overflow:auto;right:max(12px,env(safe-area-inset-right));top:max(12px,var(--st));bottom:max(12px,env(safe-area-inset-bottom));width:min(340px,46vw);text-align:center}#race .lobp button{touch-action:manipulation}#race .lobp .mgslots{grid-template-columns:1fr 1fr;margin:8px 0}#race .lobp .mgp{padding:6px 4px}#race .lobp #mgL .acts{background:none;padding:2px 0 6px;position:static}#race .lobp .acts button{min-height:46px;padding:6px 14px}#race .lobp .mgsub{margin:2px 0}#race .lobp h4{margin:8px 0 0;font-size:15px}#race .lobp .mginv{max-height:none}#race .lobp h3{padding:0;margin:0;font:700 21px Fredoka,Nunito,sans-serif;color:#ff5c96}
@media(orientation:portrait){#race .lobp{left:max(12px,env(safe-area-inset-left));top:auto;width:auto;max-height:52%}}
@media(prefers-reduced-motion:reduce){#race .bo.full{animation:none}}`;

function holdBtn(el) { const o = { on: false }; let id = null; const set = v => { o.on = v; el.classList.toggle('on', v); }; el.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { el.setPointerCapture(id); } catch (_) { } set(true); }); const end = e => { if (e.pointerId === id) { id = null; set(false); } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, end); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); return o; }
export const nameTag = (name, col) => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = '800 32px Nunito, sans-serif'; const w = Math.min(240, g.measureText(name).width + 34); g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect(128 - w / 2, 8, w, 46, 23); g.fill(); g.lineWidth = 4; g.strokeStyle = col; g.stroke(); g.fillStyle = '#5b3550'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, 128, 32, 220); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX(c), depthWrite: false, transparent: true })); s.scale.set(2.5, .625, 1); s.renderOrder = 20; return s; };

// H: { scene, camera, el (where the buttons go), PS, sfx, motor, joy, keys, touch, q, paused(), onExit(), onAgain() }
// o: { kind, zone, me: { id, name, look }, friends: [{ id, name, look }], order: [ids], bots, seed, send(msg) }
export function makeRace(H, o) {
  const ski = o.kind === 'ski', TK = o.track, C = TK ? TK.C : o.pre || buildCourse(o.kind, o.zone), P = C.path, FIN = C.finish, group = new THREE.Group(), LO = H.q === 'fast' || H.q === 'lite', FR = !!o.lobby; if (!TK) group.add(C.group); else for (const s of C.stars) s.off = 0; H.scene.add(group);
  if (!document.getElementById('raceCss')) { const s = document.createElement('style'); s.id = 'raceCss'; s.textContent = CSS; document.head.append(s); }
  /* the racers */
  let racers = [], me, K, mp = false, botSeed = 0; const rows = new Map();
  // who is on the start line: ps = [{ id, name, look }] in starting order, then `bots` CPU kitties. Whoever keeps their place stays as they are
  function grid(ps, bots, seed) {
  botSeed = bots ? seed || 1 : 0; const cast = botCast(seed, bots), people = ps.map(p => p.id === o.me.id ? { ...o.me, me: true } : { ...p, net: true }), old = racers; mp = people.length > 1;
  const list = [...people]; for (let i = 0; i < bots; i++) list.push({ id: 'bot' + i, name: cast[i].name, look: cast[i].look, bot: i });
  const slots = FR ? list.map((_, i) => i) : [Math.min(3, list.length - 1), ...list.slice(1).map((_, i) => i < 3 ? i : i + 1)]; // on your own you start in the middle of the pack
  racers = list.map((p, i) => {
    const keep = old.find(r => r.i === i && r.id === p.id && p.bot == null && JSON.stringify(r.look) === JSON.stringify(p.look)); if (keep) { old.splice(old.indexOf(keep), 1); return keep; }
    const slot = slots[i], prog = ski ? 9 - Math.floor(slot / 3) * 3.4 : -4.5 - slot * 3.1, d = ski ? [0, -4, 4][slot % 3] : slot % 2 ? 2.5 : -2.5, k = newK(P, prog, d), col = KCOL[i % KCOL.length][0];
    const g = new THREE.Group(); g.rotation.order = 'YXZ'; group.add(g); const av = makeAvatar(p.look || {}, p.me ? { shells: H.q === 'high' ? 10 : 0, lowShells: LO ? 6 : 8 } : {}); let veh;
    if (ski) { veh = makeSkis(i); g.add(veh.g); g.add(av.g); av.g.position.y = .08; for (const [arm, pl] of [[av.armL, veh.poles[0]], [av.armR, veh.poles[1]]]) { pl.position.set(0, -.2, .03); arm.add(pl); } }
    else { veh = makeKart(i); g.add(veh.g); av.seated = true; av.seatK = 1; av.g.position.copy(veh.seat); av.g.scale.setScalar(.94); veh.body.add(av.g); }
    if (!p.me && av.simple) av.simple(true, true);
    const sh = blob(ski ? .85 : 1.45, shadowState.lite ? .36 : .2); group.add(sh); const tg = p.me ? null : nameTag(p.name, col); if (tg) group.add(tg);
    return { ...p, i, k, g, av, veh, sh, tg, col, fin: 0, rate: 1, bd: d, off: 0, lag: 0, hv: 99, ps: null, bt: 0, start: prog, ai: p.bot != null ? makeBot(C, p.bot, bots, seed || 1, ski) : null, tp: null, gone: false, slip: 0 };
  });
  for (const r of old) { group.remove(r.g, r.sh); if (r.tg) group.remove(r.tg); dispose(r.g); if (r.tg) dispose(r.tg); }
  me = racers.find(r => r.me); K = me.k; for (const r of racers) if (!r.me && !shadowState.lite && LO) r.g.traverse(m => { m.castShadow = false; });
  }
  grid([o.me], o.bots || 0, o.seed);
  /* the big screen beside the track */
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 384; const sg = sc.getContext('2d'), sT = TX(sc);
  const bb = new THREE.Group(); if (!TK) { const s = ski ? P.len - 44 : 24, ot = P.side(s, -(P.half + 7.5)); bb.position.set(ot.x, C.groundY(ot.x, ot.z), ot.z); const back = P.side(s - 34, 0); bb.rotation.y = Math.atan2(back.x - ot.x, back.z - ot.z); const w = M('#ffffff', { roughness: .5 }), a = M(C.T.acc, { roughness: .5 }), p = M('#ffb3cf', { roughness: .5 }); for (const e of [-1, 1]) { mesh(new THREE.CylinderGeometry(.2, .26, 4, 12), w, e * 2.6, 1.6, -.1, bb); const er = mesh(new THREE.ConeGeometry(.95, 1.5, 4), a, e * 2.35, 8.15, 0, bb); er.scale.z = .4; const ei = mesh(new THREE.ConeGeometry(.55, .9, 4), p, e * 2.35, 8.1, .2, bb); ei.scale.z = .3; } rbox(7.4, 5.3, .5, .3, a, 0, 2.6, 0, bb); const f = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.75), new THREE.MeshBasicMaterial({ map: sT, toneMapped: false })); f.position.set(0, 5.25, .27); bb.add(f); C.group.add(bb); }
  /* the buttons and the side board */
  const el = document.createElement('div'); el.id = 'race'; el.className = (ski ? 'ski' : '') + (FR ? ' lob' : ''); const T = H.touch;
  el.innerHTML = `<div class="rb"><h4>${ski ? 'Ski race' : 'Kart race'}<span></span></h4><div class="rl"></div></div><div class="rt"><b></b><span></span></div><canvas class="rm" width="248" height="248" aria-hidden="true"></canvas><button class="rx" type="button">Leave</button><div class="big" aria-live="assertive"></div><div class="tip"></div>`
    + (ski ? (T ? ['l', 'r'].map(q => `<button class="bt lr ${q}" type="button" aria-label="Turn ${q === 'l' ? 'left' : 'right'}"><svg viewBox="0 0 64 64" aria-hidden="true"${q === 'r' ? ' style="transform:scaleX(-1)"' : ''}><path d="M37 11 15 32l22 21" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 32h30" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg></button>`).join('') : '') : `<button class="bt bo" type="button" aria-label="Boost"><span>Boost</span></button><button class="bt bk" type="button" aria-label="Brake and drift">Brake<br>Drift</button>`);
  H.el.append(el); const $ = s => el.querySelector(s), BO = $('.bo') ? holdBtn($('.bo')) : { on: false }, BK = $('.bk') ? holdBtn($('.bk')) : { on: false }, SL = $('.lr.l') ? holdBtn($('.lr.l')) : { on: false }, SR = $('.lr.r') ? holdBtn($('.lr.r')) : { on: false }, big = $('.big'), tip = $('.tip');
  let dblT = -9999; const shout = (t, sm) => { big.textContent = t; big.className = 'big' + (sm ? ' sm' : ''); void big.offsetWidth; big.classList.add('go'); };
  tip.innerHTML = ski ? (T ? 'Hold <b>left</b> or <b>right</b> to turn. Let go to speed up. <b>Both together</b>: slow down. Ski through the gates for a boost!' : '<b>A</b> / <b>D</b> or <b>←</b> / <b>→</b> to turn. Let go to speed up. <b>S</b> or <b>↓</b>: slow down. Ski through the gates for a boost!')
    : (T ? 'The kart drives by itself. <b>Steer</b> with the left stick. Hold <b>Brake</b> in a bend to <b>drift</b>, let go for a turbo!' : '<b>A</b> / <b>D</b> steer, <b>Space</b> boost, <b>S</b> brake. Hold brake in a bend to <b>drift</b>, let go for a turbo!');
  const TIP = tip.innerHTML;
  $('.rx').onclick = () => H.onExit();
  const rl = $('.rl'), setRows = () => { rl.textContent = ''; rows.clear(); for (const r of racers) { const w = document.createElement('div'); w.className = 'rw' + (r.me ? ' me' : ''); w.innerHTML = `<b></b><i style="background:${r.col}"></i><u>${esc(r.me ? 'You' : r.name)}</u><em></em>`; rl.append(w); rows.set(r, w); } }; setRows();
  // the little map of the track
  const mc = $('.rm'), mg = mc.getContext('2d'); let mx0 = 1e9, mx1 = -1e9, mz0 = 1e9, mz1 = -1e9; for (let i = 0; i < P.n; i++) { mx0 = Math.min(mx0, P.X[i]); mx1 = Math.max(mx1, P.X[i]); mz0 = Math.min(mz0, P.Z[i]); mz1 = Math.max(mz1, P.Z[i]); } const ms = 206 / Math.max(mx1 - mx0, mz1 - mz0), mxy = (x, z) => [124 + (x - (mx0 + mx1) / 2) * ms, 124 + (z - (mz0 + mz1) / 2) * ms * (ski ? -1 : 1)];
  const base = document.createElement('canvas'); base.width = base.height = 248; { const g = base.getContext('2d'); g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[17, '#ffffff'], [11, C.T.acc]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < P.n; i += 3) { const [x, y] = mxy(P.X[i], P.Z[i]); i ? g.lineTo(x, y) : g.moveTo(x, y); } if (P.closed) g.closePath(); g.stroke(); } const q = P.at(ski ? FIN : 0), [x, y] = mxy(q.x, q.z); g.fillStyle = '#6e3b55'; g.fillRect(x - 3, y - 11, 6, 22); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) g.fillRect(x - 3 + (i % 2) * 3, y - 11 + i * 5.5, 3, 5.5); }
  /* the race itself */
  let ph = FR ? 'lobby' : 'wait', t0 = 0, lastN = performance.now(), cn = 9, lapN = 1, lapT = [], camA = P.at(K.s).ang, camY = 0, camI = 0, fov = 66, sendT = 0, boardT = 0, scT = 0, tipT = 0, dead = false, res = null, boostAt = 0, finT = 0, doneT = 0, shake = 0;
  const cam = H.camera, cp = new V3(), look = new V3(), pal = c => new THREE.Color(c), YEL = pal('#ffd84a'), PNK = pal('#ff9cc4'), WHT = pal('#ffffff'), S = H.sfx;
  const puff = (x, y, z, n, c, tile, sz = .3, sp = 2) => { const p = H.PS.soft; if (!p) return; for (let i = 0; i < n; i++) p.emit({ x: x + (Math.random() - .5) * .5, y: y + Math.random() * .2, z: z + (Math.random() - .5) * .5, vx: (Math.random() - .5) * sp, vy: .4 + Math.random() * sp * .5, vz: (Math.random() - .5) * sp, life: .45 + Math.random() * .4, size: sz * (.7 + Math.random() * .6), color: c, tile, grow: 1.8, alpha: .85, spin: 2, drag: 1.5 }); };
  const elapsed = () => (performance.now() - t0) / 1000;
  const raceProg = r => r.k.prog;
  const ranking = () => [...racers].filter(r => !r.gone || r.fin).sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : raceProg(b) - raceProg(a));
  function input() { // thumbs or keyboard
    const k = H.keys, ax = (a, b) => (k[a] ? 1 : 0) - (k[b] ? 1 : 0); if (H.paused()) return { steer: 0 };
    if (ski) { const l = SL.on || k.KeyA || k.ArrowLeft, r = SR.on || k.KeyD || k.ArrowRight; return { st: (r ? 1 : 0) - (l ? 1 : 0), brk: !!((l && r) || k.KeyS || k.ArrowDown) }; }
    return { steer: clamp(H.joy.x * 1.15 + (ax('KeyD', 'KeyA') || ax('ArrowRight', 'ArrowLeft')), -1, 1), boost: BO.on || !!(k.Space || k.KeyW || k.ArrowUp || k.ShiftLeft || k.ShiftRight), brake: BK.on || !!(k.KeyS || k.ArrowDown) };
  }
  function events() {
    for (const [e, v] of K.ev) {
      if (e === 'star') { if (!K.st1) { K.st1 = 1; tip.innerHTML = '<b>Milk tea!</b> Each cup fills up your <b>Boost</b>.'; tip.style.opacity = 1; tipT = 4; } S.xylo(K.combS = ((K.combS || 0) + 1) % 6); puff(v.x, v.y + .5, v.z, 8, PNK, PT.heart, .3, 4); }
      else if (e === 'double') { if (performance.now() - dblT > 2500) { dblT = performance.now(); shout('Double boost!', 1); } S.scootOn(); puff(K.x, K.y + .5, K.z, 14, YEL, PT.heart, .36, 5); } else if (e === 'pad') { S.gWhoosh(); puff(K.x, K.y + .3, K.z, 8, PNK, PT.heart, .3, 4); } else if (e === 'turbo') { S.scootOn(); puff(K.x, K.y + .3, K.z, 12, YEL, PT.sparkle, .35, 5); }
      else if (e === 'bump') { S.pomf(); shake = Math.min(.35, v * .4); puff(K.x, K.y + .6, K.z, 5, WHT, PT.puff, .4, 2); } else if (e === 'gate') { S.xylo(Math.min(5, v)); if (v > 2) shout(v + ' gates in a row!', 1); puff(K.x, K.y + 1, K.z, 7, YEL, PT.sparkle, .3, 4); }
      else if (e === 'crash') { S.pomf(); S.glass(); shake = .4; puff(K.x, K.y + .6, K.z, 18, WHT, PT.puff, .45, 5); }
    } K.ev.length = 0;
  }
  function stepMe(dt) {
    let I = ph === 'race' ? input() : { steer: 0, stop: true, brake: true }; if (ph === 'done') I = ski ? { stop: K.prog > FIN + 24 } : { steer: K.d * .12, brake: false };
    if (ph === 'race' || ph === 'done') { const n = Math.max(1, Math.ceil(dt / STEP)), h = dt / n; for (let i = 0; i < n; i++) { if (ph === 'done' && !ski) { K.v = Math.min(K.v, 13); } (ski ? stepSki : stepKart)(K, I, h, C); } }
    if (ph === 'race' && K.prog >= FIN) finish();
  }
  /* kitties are solid: nobody goes through anybody. BL, BW: how close two of them can get, nose to tail and side by side (an oval round each) */
  const BL = ski ? 1.95 : 2.7, BW = ski ? 1.15 : 1.85, gapS = (a, b) => { let q = P.norm(a) - P.norm(b); if (P.closed) { if (q > P.len / 2) q -= P.len; else if (q < -P.len / 2) q += P.len; } return q; }, clear = dd => { const a = Math.abs(dd) / BW; return a >= 1 ? 0 : BL * Math.sqrt(1 - a * a); };
  // the computer's kitties look ahead and go round whoever is slower; if there is no time for that, they stay behind
  function goRound(r, base, dt) {
    const k = r.k, need = BW + .3; let want = 0, best = 14;
    for (const o of racers) if (o !== r && !o.gone && Math.abs(o.k.y - k.y) < 1.6) { const g = gapS(o.k.prog, k.prog); if (g < -BL || g > best || (g > BL + 1 && k.v < o.k.v + .4) || (g < 0 && o.ai && r.i < o.i)) continue; const cur = k.d - o.k.d; if (Math.abs(cur) >= need && Math.abs(base - o.k.d) >= need && cur * (base - o.k.d) > 0) continue;
      let e = Math.sign(cur) || (r.i % 2 ? 1 : -1); if (g > BL && Math.abs(o.k.d + e * need) > P.half - .5) e = -e; if (e * (base - o.k.d) >= need) continue; want = o.k.d + e * need - base; best = g; }
    r.off += clamp(want - r.off, -(want ? 5 : 2.2) * dt, (want ? 5 : 2.2) * dt); let d = clamp(base + r.off, -P.half + .5, P.half - .5);
    for (const o of racers) if (o !== r && !o.gone && (o.ai ? r.i > o.i : true) && Math.abs(o.k.y - k.y) < 1.3) { const g = gapS(o.k.prog, k.prog) / BL; if (Math.abs(g) < 1) { const n = BW * Math.sqrt(1 - g * g), q = d - o.k.d; if (Math.abs(q) < n) d = o.k.d + (q >= 0 ? n : -n); } } // (never closer than shoulder to shoulder)
    if (r.off || d !== base) for (const b of C.obst) { const q = Math.abs(b.s - k.s); if (q < 9) { const n = (b.r + .55) * Math.sqrt(1 - q * q / 81); if (Math.abs(d - b.d) < n) d = b.d + (d >= b.d ? n : -n); } }
    return k.d + clamp(d - k.d, -9 * dt, 9 * dt);
  }
  function stayBehind(r, d, dt) { // how far this one has to hang back
    const k = r.k; let back = 0; for (const o of racers) if (o !== r && !o.gone && Math.abs(o.k.y - k.y) < 1.3) { const g = gapS(o.k.prog, k.prog), n = clear(d - o.k.d); if (n && g > (o.me ? -BL * .3 : 0) && g < n) { back = Math.max(back, n - g); r.hv = Math.min(r.hv, Math.max(1.5, o.k.v)); } } return Math.min(back, 4);
  }
  function solid(dt) {
    if (ph !== 'race' && ph !== 'done') return; const race = ph === 'race';
    for (const r of racers) { if (r.me || r.gone) continue; const k = r.k; if (r.bumpT > 0) r.bumpT -= dt; let ds = gapS(K.prog, k.prog); const dd = K.d - k.d, was = r.ps; r.ps = ds;
      if (Math.abs(ds) > 8 || Math.abs(K.y - k.y) > 1.3) continue; let sg = Math.sign(ds) || -1; const jumped = was != null && was * ds < 0 && Math.abs(was) < 8 && Math.abs(was) > BL * .6 && Math.abs(dd) < BW * .8; if (jumped) sg = Math.sign(was); // (between two pictures a fast one could skip right over)
      const n = clear(dd); if (!n || (!jumped && Math.abs(ds) >= n)) continue; const beside = !jumped && Math.abs(ds) < BL * .6 && Math.abs(dd) > BW * .45, rel = K.v - k.v;
      if (beside) { // shoulder to shoulder: you slide along each other
        const lat = BW * Math.sqrt(1 - (ds / BL) ** 2), e = Math.sign(dd), nd = clamp(k.d + e * lat, -C.limit, C.limit), left = lat - Math.abs(nd - k.d); if (left > .01) { if (r.ai) r.off -= e * left; else if (sg < 0) K.prog -= Math.min(.3, left); } K.d = nd; const oa = P.at(K.s).ang; if (Math.sin(K.va - oa) * -e < 0) { K.va += wrap(oa - K.va) * .5; K.a += wrap(oa - K.a) * .25; }
        if (race && !(r.bumpT > 0)) { r.bumpT = .7; K.v *= .96; S.pomf(); puff((K.x + k.x) / 2, K.y + .6, (K.z + k.z) / 2, 5, YEL, PT.star, .28, 3); }
      } else if (sg < 0) { // you ran into somebody
        K.prog += -n - ds; if (race && rel > (ski ? 3.5 : 6) && !K.safe) {
          if (ski) { K.v = Math.max(2, Math.min(K.v * .3, k.v * .6)); K.spin = .8; K.safe = 1.5; K.combo = 0; K.turbo = 0; K.ev.push(['crash']); if (r.ai) { k.spin = .8; r.hv = Math.min(r.hv, k.v * .75); } }
          else { K.v = Math.max(5, k.v - 4); K.turbo = Math.min(K.turbo, .15); K.dr = 0; K.ch = 0; K.ev.push(['bump', Math.min(.9, rel / 16)]); puff((K.x + k.x) / 2, K.y + .7, (K.z + k.z) / 2, 10, YEL, PT.star, .34, 4); } r.bumpT = .7; }
        else if (rel > 0) { K.v = Math.max(0, k.v * .98); if (race && rel > 1.2 && !(r.bumpT > 0)) { r.bumpT = .7; S.pomf(); puff((K.x + k.x) / 2, K.y + .6, (K.z + k.z) / 2, 4, YEL, PT.star, .28, 3); } }
      } else { // somebody ran into you: they stop, you get a little push
        if (k.prog - r.start > 1) { const q = Math.min(4, jumped ? n + Math.abs(ds) : n - ds); k.prog -= q; if (r.ai && mp) r.lag += q; k.s = P.norm(k.prog); const w = P.side(k.s, k.d); k.x = w.x; k.z = w.z; } if (r.ai) r.hv = Math.min(r.hv, Math.max(1.5, K.v)); if (race && -rel > 1.2 && !(r.bumpT > 0)) { r.bumpT = .7; K.v += Math.min(1.5, -rel * .15); S.pomf(); puff((K.x + k.x) / 2, K.y + .6, (K.z + k.z) / 2, 4, YEL, PT.star, .28, 3); } }
      K.s = P.norm(K.prog); const q = P.side(K.s, K.d); K.x = q.x; K.z = q.z; if (!K.air) K.y = Math.max(P.h(K.s, K.d), K.y - .3); r.ps = gapS(K.prog, k.prog); }
  }
  function stepOther(r, dt) {
    const k = r.k; k.spin = Math.max(0, k.spin - dt); let d1 = k.d; const run = ph === 'race' || ph === 'done';
    if (r.ai) { if (run) { if (!mp) r.rate = 1 + clamp((K.prog - k.prog) / 190, -.055, .05) * (ph === 'race' ? 1 : 0); let v = r.ai.sp(k.s) * r.rate * Math.min(1, elapsed() / 2.2); if (r.fin) v = Math.max(ski ? 0 : 11, k.v - 7 * dt); r.hv = Math.min(99, r.hv + 13 * dt); v = Math.min(v, r.hv); k.v = v; k.prog += v * dt; if (mp && !r.fin) { r.lag = Math.max(0, r.lag - 3.5 * dt); r.cp = botAt(r, elapsed()); k.prog = Math.max(k.prog - v * dt, r.cp - r.lag); } if (ski) k.prog = Math.min(k.prog, P.len - 8 - r.i * 3); } d1 = r.ai.dAt(P.norm(k.prog)); if (!run) d1 = r.bd; else if (elapsed() < 4) d1 = r.bd + (d1 - r.bd) * Math.min(1, dt * (.8 + elapsed() * .5)); /* (nobody moves on the start line) */ if (r.fin && !ski) d1 = r.bd; r.bd = d1; if (run) { k.s = P.norm(k.prog); d1 = goRound(r, d1, dt); const b = stayBehind(r, d1, dt); if (b) { k.prog -= b; if (mp) r.lag += b; } }
      if (!r.fin && (mp ? r.cp : k.prog) >= FIN) r.fin = Math.max(.1, elapsed()); }
    else if (r.tp) { const age = Math.min(2.5, (performance.now() - r.tp.at) / 1000), want = r.tp.p + r.tp.v * age; k.v = r.tp.v; const er = want - k.prog; k.prog += Math.abs(er) > 40 ? er : (r.tp.v * (age < 2.5 ? 1 : 0)) * dt + er * (1 - Math.exp(-3.5 * dt)); d1 = k.d + (r.tp.d - k.d) * (1 - Math.exp(-4.5 * dt)); k.boost = r.tp.f & 1; k.dr = r.tp.f & 2 ? (r.tp.f & 4 ? 1 : -1) : 0; }
    const od = k.d; k.d = d1; k.s = P.norm(k.prog); const q = P.side(k.s, k.d, k.o || (k.o = {})); k.x = q.x; k.z = q.z; vert(k, P.h(k.s, k.d), dt); const lat = clamp((k.d - od) / Math.max(dt, .004) / Math.max(4, k.v), -.6, .6); k.rel = (k.rel || 0) + (-lat - (k.rel || 0)) * Math.min(1, dt * 6); k.a = q.ang + k.rel; k.st = clamp(lat * 2 - q.k * 9, -1, 1);
  }
  // with friends the CPU kitties follow the race clock exactly (a table of where each one is, every 0.1 s)
  function botAt(r, t) { let b = r.tab; if (!b) { b = r.tab = [r.start]; let p = r.start; for (let i = 0; i < 3600 && p < FIN + 30; i++) { p += r.ai.sp(P.norm(p)) * Math.min(1, i * .1 / 2.2) * .1; b.push(p); } } const f = clamp(t * 10, 0, b.length - 1.001), i = Math.floor(f); return b[i] + (b[i + 1] - b[i]) * (f - i); }
  function pose(r, dt, t) {
    const k = r.k, g = r.g, up = P.at(k.s + 1.2, r.q1 || (r.q1 = {})), dn = P.at(k.s - 1.2, r.q2 || (r.q2 = {})); g.position.set(k.x, k.y, k.z); const pit = k.air ? clamp(-k.vy * .035, -.3, .3) : -Math.atan2(P.h(k.s + 1.1, k.d) > P.h(k.s - .9, k.d) + 1 ? up.y - dn.y : P.h(k.s + .9, k.d) - P.h(k.s - .9, k.d) < -.6 ? up.y - dn.y : (P.h(k.s + .9, k.d) - P.h(k.s - .9, k.d)) * 1.33, 2.4) * Math.cos(k.rel || 0);
    r.pit = (r.pit || 0) + (pit - (r.pit || 0)) * Math.min(1, dt * 12); r.slip = r.slip + ((k.dr ? -k.dr * .5 : 0) - r.slip) * Math.min(1, dt * 7); const spin = k.spin > 0 ? (1 - k.spin / .8) * PI * 2 : 0;
    g.rotation.set(r.pit, k.a + r.slip + spin, 0); k.land = Math.max(0, k.land - dt * 3.2); const sq = Math.sin(Math.min(1, k.land) * PI) * .16; g.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
    const av = r.av, hi = ph === 'lobby', win = (r.fin && ph === 'done') || hi;
    if (ski) { av.anim(0, dt, true); const tk = r.me ? clamp(k.tuck || 0, -1, 1) : k.v > 19 ? .8 : .1, st = k.st; const lean = -st * .3; av.g.rotation.set(.12 + Math.max(0, tk) * .38, -st * .12, -lean * -1); r.veh.g.rotation.z = lean * .5; const wd = tk < -.3 ? .3 : 0; r.veh.skis[0].rotation.y = wd * -tk; r.veh.skis[1].rotation.y = -wd * -tk; // the paws and poles: a double push while it is slow, tucked back when crouching, and the pole on the inside of a turn plants in the snow
      const run = ph === 'race' || (ph === 'done' && !r.fin), T0 = clamp(tk, 0, 1), slow = run ? clamp((13 - k.v) / 6, 0, 1) * (1 - Math.min(1, Math.abs(st) * 1.5)) : 0, pu = Math.sin(t * 7 + r.i * 1.3), wv = Math.sin(t * 2.2 + r.i);
      for (const [arm, pl, e] of [[av.armL, r.veh.poles[0], -1], [av.armR, r.veh.poles[1], 1]]) { const ins = clamp(st * e, 0, 1), ax = -.98 + .1 * T0 - ins * .38 + slow * pu * .5 + wv * .03, az = e * (.4 + Math.abs(st) * .1); arm.rotation.set(ax, 0, az); SQ.setFromEuler(SE.set(.5 + T0 * .62 - ins * .42 - slow * pu * .42 - av.g.rotation.x, 0, e * (.26 + T0 * .24 + ins * .14))); pl.quaternion.copy(arm.quaternion).invert().multiply(SQ); } av.legL.rotation.x = av.legR.rotation.x = -.12 - Math.max(0, tk) * .3; av.head.rotation.x = -Math.max(0, tk) * .3;
      if (win) { av.armL.rotation.x = hi ? -.9 : -2.5 + Math.sin(t * 10) * .25; av.armR.rotation.x = -2.5 + Math.sin(t * (hi ? 5 : 10) + r.i) * .25; } }
    else { const sl = av.seated; av.anim(0, dt, true); av.armL.rotation.set(-1.32 + k.st * .22, 0, .1); av.armR.rotation.set(-1.32 - k.st * .22, 0, -.1); av.legL.rotation.x = av.legR.rotation.x = -1.35; av.head.rotation.set(k.air ? -.18 : 0, -k.st * .32 - (k.dr ? k.dr * .25 : 0), -k.st * .1); if (hi) { av.armR.rotation.x = -2.7; av.armR.rotation.z = .3 + Math.sin(t * 6 + r.i * 2) * .35; av.head.rotation.z = Math.sin(t * 2 + r.i) * .08; } else if (k.air || win) { av.armL.rotation.x = av.armR.rotation.x = -2.6 + Math.sin(t * 12) * .2; av.armL.rotation.z = -.35; av.armR.rotation.z = .35; } r.veh.anim(dt, k.v, k.st, k.boost, k.dr ? k.dr : 0, t + r.i); }
    if (!r.me) { const q = Math.hypot(k.x - cam.position.x, k.z - cam.position.z); r.near = !hi && q < (ski ? 2.4 : 3.7); g.visible = r.sh.visible = !r.near; } // never fill the whole screen with a kart passing the camera
    // the soft shadow lies on the road, also when jumping
    const h = P.h(k.s, k.d); r.sh.position.set(k.x, h + .07, k.z); r.sh.rotation.set(-PI / 2 - Math.atan2(up.y - dn.y, 2.4), k.a, 0); const far = clamp(1 - (k.y - h) * .25, .35, 1); r.sh.scale.set(far, (ski ? 1.3 : 1.25) * far, 1);
    if (r.tg) { r.tg.position.set(k.x, k.y + (ski ? 2.35 : 2.6), k.z); const q = Math.hypot(k.x - cam.position.x, k.z - cam.position.z); r.tg.visible = q < 80 && q > 4.5 && !r.near; const z = clamp(q / 17, .34, 2.3); r.tg.scale.set(2.5 * z, .625 * z, 1); }
    // dust, sparks and snow
    if (k.v > 9 && !k.air && (r.me || !LO)) { r.fx = (r.fx || 0) + dt; const cx = k.x - Math.sin(k.a) * 1.1, cz = k.z - Math.cos(k.a) * 1.1; if (k.dr && r.fx > .035) { r.fx = 0; const c = k.ch > 1.25 ? YEL : k.ch > .55 ? PNK : WHT; for (const e of [-1, 1]) puff(cx + Math.cos(k.a) * e * .8, k.y + .12, cz - Math.sin(k.a) * e * .8, 1, c, k.ch > .55 ? PT.sparkle : PT.puff, .3, 2.4); } else if (ski && r.fx > .05) { r.fx = 0; puff(cx, k.y + .08, cz, Math.abs(k.st) > .5 ? 2 : 1, WHT, PT.puff, .24 + Math.abs(k.st) * .16, 1.6); } else if (k.boost && r.fx > .05) { r.fx = 0; puff(cx, k.y + .45, cz, 1, Math.random() < .5 ? PNK : YEL, PT.heart, .26, 1.4); } else if (Math.abs(k.d) > P.half + .3 && r.fx > .08) { r.fx = 0; puff(cx, k.y + .1, cz, 1, pal(C.T.sand ? '#ffe9bd' : '#c9f0c0'), PT.puff, .34, 1.4); } }
    if (k.land > .9 && !r.ld) { r.ld = 1; puff(k.x, k.y + .1, k.z, 8, WHT, PT.puff, .4, 3); if (r.me) { S.pomf(); if (k.airT > .5) { k.turbo = Math.max(k.turbo, .45); } } } else if (k.land < .1) r.ld = 0;
  }
  function camera(dt, t) {
    if (ph === 'lobby') { // from the front: everyone on the start line, waving. The panel covers the bottom (upright phone) or the right side
      const up = cam.aspect < 1, g0 = ski ? 7 : -7, D = up ? 15 : ski ? 15 : 13.5, hv = Math.tan((up ? 33 : 26) * PI / 180) * D, c = P.at(g0), f = P.side(g0 + D, up ? 0 : 1.5), fy = C.groundY(f.x, f.z), sx = up ? 0 : hv * cam.aspect * (ski ? .42 : .48), sy = up ? hv * .5 : 0;
      cam.position.set(f.x + c.tz * sx, Math.max(c.y, fy) + 3 + Math.sin(t * .5) * .08, f.z - c.tx * sx); look.set(c.x + c.tz * sx, c.y + .9 - sy, c.z - c.tx * sx); cam.lookAt(look); const f2 = up ? 66 : 52; if (Math.abs(cam.fov - f2) > .05) { cam.fov = fov = f2; cam.updateProjectionMatrix(); }
      if (TK) H.sun(c.x, c.y, c.z); else if (!shadowState.off) { C.sun.target.position.set(c.x, c.y, c.z); C.sun.position.set(c.x, c.y, c.z).addScaledVector(C.sunDir, 90); } return;
    }
    const o = P.at(K.s + (ski ? 6 : 4)), port = cam.aspect < 1, want = o.ang + wrap(K.a - o.ang) * .55; camA += wrap(want - camA) * (1 - Math.exp(-5.5 * dt)); let back = (ski ? 5.6 : 6.4) + (port ? 1.6 : 0), h = (ski ? 3 : 3) + (port ? .9 : 0), a = camA;
    if (ph === 'wait' || ph === 'count') { if (ph === 'count') camI = Math.min(1, camI + dt / 2.3); const e = 1 - (1 - camI) ** 3; back += (1 - e) * 3; h += (1 - e) * 1.8; } // straight behind you, gliding in: it never swings round
    else if (ph === 'done') { doneT += dt; a = camA + 2.7 * (1 - Math.exp(-doneT * .8)); }
    else camI = 1;
    camY += (K.y - camY) * (1 - Math.exp(-(Math.abs(K.y - camY) > 4 ? 30 : 9) * dt)); cp.set(K.x - Math.sin(a) * back, camY + h, K.z - Math.cos(a) * back); { const f = P.find(cp.x, cp.z, K.s - back), gy = C.groundY(cp.x, cp.z); cp.y = Math.max(cp.y, gy + 1.1, P.at(f.s).y + 1.6); }
    shake = Math.max(0, shake - dt); cam.position.copy(cp); if (shake && !H.calm) cam.position.y += Math.sin(t * 60) * shake * .16; const ah = P.at(K.s + 7); look.set(K.x + Math.sin(a) * 5, camY + 1.15 + (ph === 'race' ? clamp((ah.y - K.y) * .3, -1.4, 1.2) : 0), K.z + Math.cos(a) * 5); if (ph === 'done') look.set(K.x, camY + 1.1, K.z); cam.lookAt(look);
    const f = (port ? 78 : 64) + (H.calm ? 0 : clamp((K.v - TOP) / 9, 0, 1.7) * 9); fov += (f - fov) * Math.min(1, dt * 4); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    if (TK) H.sun(K.x, K.y, K.z); else if (!shadowState.off) { const px = C.sun.shadow.camera.right * 2 / C.sun.shadow.mapSize.x, tx = Math.round((K.x + Math.sin(a) * 8) / (px * 8)) * px * 8, tz = Math.round((K.z + Math.cos(a) * 8) / (px * 8)) * px * 8, ty = Math.round(K.y); C.sun.target.position.set(tx, ty, tz); C.sun.position.set(tx, ty, tz).addScaledVector(C.sunDir, 90); }
  }
  function board() {
    const rk = ranking(), n = rk.length, my = rk.indexOf(me) + 1, hh = innerHeight < 440 ? 24 : 28; rl.style.height = n * hh - 2 + 'px'; const t = ph === 'race' || ph === 'done' ? elapsed() : 0;
    for (const [r, w] of rows) { const i = rk.indexOf(r); w.hidden = i < 0; if (i < 0) continue; w.style.transform = `translateY(${i * hh}px)`; const q = w.children; q[0].textContent = nth(i + 1); q[3].textContent = r.fin ? clock(r.fin) : r.gone ? 'left' : ski ? Math.max(0, Math.min(100, Math.round((r.k.prog - 9) / (FIN - 9) * 100))) + '%' : 'Lap ' + clamp(Math.floor(r.k.prog / P.len) + 1, 1, 3); }
    $('.rb h4 span').textContent = ski ? '' : 'Lap ' + clamp(Math.floor(K.prog / P.len) + 1, 1, 3) + ' of 3'; $('.rt b').textContent = nth(my); $('.rt span').textContent = clock(me.fin || t);
    mg.clearRect(0, 0, 248, 248); mg.drawImage(base, 0, 0); for (const r of [...rk].reverse()) { const [x, y] = mxy(r.k.x, r.k.z), R1 = r.me ? 12 : 8.5; mg.fillStyle = r.col; mg.strokeStyle = r.me ? '#5b3550' : '#fff'; mg.lineWidth = 4; mg.beginPath(); mg.arc(x, y, R1, 0, 7); mg.fill(); mg.stroke(); }
    if ((scT += .12) > .9) { scT = 0; screen(rk); } if (res) results(rk);
  }
  function screen(rk) { if (TK) return TK.screen(ph === 'race' ? 'LIVE RACE' : ph === 'done' ? 'FINISH!' : 'GET READY', rk.map(r => ({ name: r.name, col: r.col, me: r.me, t: r.fin ? clock(r.fin) : r.gone ? 'left' : ph === 'race' || ph === 'done' ? 'Lap ' + clamp(Math.floor(r.k.prog / P.len) + 1, 1, 3) : 'Ready' }))); const g = sg; g.fillStyle = '#fff5fa'; g.fillRect(0, 0, 512, 384); g.fillStyle = C.T.acc; g.fillRect(0, 0, 512, 72); g.fillStyle = '#fff'; g.font = '700 42px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(C.name, 256, 39, 480); g.textAlign = 'left'; rk.slice(0, 6).forEach((r, i) => { const y = 98 + i * 49; g.fillStyle = r.me ? '#fff0b8' : '#ffffff'; g.beginPath(); g.roundRect(14, y - 21, 484, 43, 20); g.fill(); g.fillStyle = ['#ffb400', '#9aa6bd', '#d18a4e'][i] || '#c79ab6'; g.font = '700 30px Fredoka, Nunito, sans-serif'; g.fillText(nth(i + 1), 28, y + 2); g.fillStyle = r.col; g.beginPath(); g.arc(112, y, 12, 0, 7); g.fill(); g.fillStyle = '#5b3550'; g.font = '800 28px Nunito, sans-serif'; g.fillText(r.name, 136, y + 2, 240); g.textAlign = 'right'; g.fillStyle = '#9b6f8c'; g.fillText(r.fin ? clock(r.fin) : '', 486, y + 2); g.textAlign = 'left'; }); sT.needsUpdate = true; }
  function results(rk) { const h = rk.map((r, i) => `<div class="rw${r.me ? ' me' : ''}"><b>${nth(i + 1)}</b><i style="background:${r.col}"></i><u>${esc(r.me ? 'You' : r.name)}</u><em>${r.fin ? clock(r.fin) : r.gone ? 'left' : ski ? 'skiing…' : 'racing…'}</em></div>`).join(''); if (h !== res.h) { res.h = h; res.l.innerHTML = h; const p = rk.indexOf(me) + 1; res.t.textContent = p === 1 ? 'You won!' : 'You came ' + nth(p) + '!'; } }
  function finish() {
    me.fin = elapsed(); finT = performance.now(); ph = 'done'; doneT = 0; push(true); const p = ranking().indexOf(me) + 1; shout(p === 1 ? '1st place!' : nth(p) + ' place!'); p <= 3 ? S.win() : S.tada(); for (let i = 0; i < 5; i++) puff(K.x, K.y + 1.5, K.z, 9, [YEL, PNK, WHT, pal('#9ad8ff'), pal('#b9a3ff')][i], [PT.star, PT.heart, PT.sparkle, PT.fish, PT.note][i], .4, 9); if (o.onFinish) o.onFinish(p, me.fin, lapT.length === 2 ? [lapT[0], lapT[1] - lapT[0], me.fin - lapT[1]] : null);
    setTimeout(() => { if (dead) return; for (const s of ['.bo', '.bk', '.lr.l', '.lr.r', '.rx', '.tip']) if ($(s)) $(s).hidden = true, $(s).style.display = 'none'; const d = document.createElement('div'); d.className = 'res'; d.innerHTML = `<div class="rc" role="dialog" aria-label="Race results"><h3></h3><p>${esc(C.name)} · ${clock(me.fin)}${lapT.length === 2 ? `<br>Laps: ${[lapT[0], lapT[1] - lapT[0], me.fin - lapT[1]].map(clock).join(' · ')}` : ''}</p><div class="rl"></div><div class="ac"><button class="ghost" type="button">Back to the map</button><button class="pri" type="button">${mp ? 'Race friends again' : 'Race again'}</button></div></div>`; el.append(d); res = { l: d.querySelector('.rl'), t: d.querySelector('h3'), h: '' }; d.querySelector('.ghost').onclick = () => H.onExit(true); d.querySelector('.pri').onclick = () => H.onAgain(); results(ranking()); }, 2300);
  }
  function push(now) { if (!mp || !o.send) return; const n = performance.now(); if (!now && n - sendT < (me.fin ? 2500 : SEND)) return; if (me.fin && n - finT > 60000) return; sendT = n; o.send({ i: o.me.id, p: +K.prog.toFixed(1), d: +K.d.toFixed(1), v: +K.v.toFixed(1), f: (K.boost ? 1 : 0) | (K.dr ? 2 : 0) | (K.dr > 0 ? 4 : 0), t: me.fin ? +me.fin.toFixed(2) : 0, e: +elapsed().toFixed(2) }); }
  const api = {
    C, get racers() { return racers; }, get me() { return me; }, get K() { return K; }, group, el, get phase() { return ph; }, elapsed, ranking, input, kind: o.kind,
    // what people on the map need to draw this race: [0 start line / 1 racing / 2 finished, progress, side, speed, flags, colour, seed of the CPU kitties, then progress and side of each]. With friends only the first in the list tells about the CPU kitties
    live() { const lead = racers[0] === me && botSeed; return [ph === 'race' ? 1 : ph === 'done' ? 2 : 0, +K.prog.toFixed(1), +K.d.toFixed(1), ph === 'race' || ph === 'done' ? +K.v.toFixed(1) : 0, (K.boost ? 1 : 0) | (K.dr ? 2 : 0) | (K.dr > 0 ? 4 : 0), me.i, lead || 0, racers.filter(r => !r.ai).length, ...(lead ? racers.filter(r => r.ai).flatMap(r => [Math.round(r.k.prog * 2) / 2, +r.k.d.toFixed(1)]) : [])]; },
    start(delay = 3.4) { api.startAt(performance.now() + delay * 1000); },
    // the exact moment of GO on this phone's clock (a better estimate may still arrive while counting down)
    startAt(at) { if (ph === 'count') { t0 = at; return; } if (ph !== 'wait') return; tip.innerHTML = TIP; ph = 'count'; t0 = at; cn = 4; camI = 0; tipT = 0; K.v = 0; },
    // the start line with friends: people come and go until the race is on
    gather(ps) { if (ph !== 'lobby') return; const had = new Set(racers.map(r => r.id)); grid(ps, 0, 1); setRows(); camY = K.y; for (const r of racers) { pose(r, .016, 0); if (!had.has(r.id)) { S.pop(); puff(r.k.x, r.k.y + 1.2, r.k.z, 12, PNK, PT.heart, .35, 4); } } },
    ready(ps, bots, seed) { if (ph !== 'lobby') return; grid(ps, bots, seed); setRows(); ph = 'wait'; el.classList.remove('lob'); camA = P.at(K.s).ang; camY = K.y; camI = 0; for (const r of racers) pose(r, .016, 0); board(); screen(ranking()); },
    wait(t) { if (ph === 'wait') { tip.innerHTML = t; } },
    msg(m) { const r = racers.find(q => q.net && q.id === m.i); if (!r || ![m.p, m.d, m.v].every(Number.isFinite)) return; const p = clamp(m.p, -60, FIN + 60); r.gone = false; r.g.visible = true; r.tp = { p, d: clamp(m.d, -C.limit, C.limit), v: clamp(m.v, 0, 50), f: m.f | 0, at: performance.now() - (Number.isFinite(m.e) && ph !== 'wait' ? clamp(elapsed() - m.e, 0, 1.5) * 1000 : 0) }; if (m.t > 0 && !r.fin && p >= FIN - 20) r.fin = clamp(m.t, 1, 3600); },
    left(id) { const r = racers.find(q => q.net && q.id === id); if (r && !r.gone) { r.gone = true; if (!r.fin) { r.g.visible = r.sh.visible = false; if (r.tg) r.tg.visible = false; if (ph !== 'wait' && ph !== 'lobby') shout(r.name + ' left', 1); } } },
    back(id) { const r = racers.find(q => q.net && q.id === id); if (r && r.gone) { r.gone = false; r.g.visible = r.sh.visible = true; } },
    update(t) {
      if (dead) return; const n = performance.now(), dt = Math.min(.25, Math.max(.0005, (n - lastN) / 1000));
      // on your own the race waits for your phone: a long hiccup (or a phone call) stops the clock too
      if (!mp && !FR && (ph === 'count' || ph === 'race') && n - lastN > 900) t0 += n - lastN - 50; lastN = n;
      if (ph === 'count') { const l = (t0 - n) / 1000, c = Math.ceil(l); if (!ski && input().boost) boostAt = boostAt || n; else if (!ski) boostAt = 0; if (c < cn && c > 0 && c <= 3) { cn = c; shout(c); S.gTick(1 - c / 3); S.xylo(3 - c); } if (l <= 0) { ph = 'race'; shout('GO!'); S.scootOn(); S.horn(1, .5); if (boostAt && n - boostAt < 700) { K.turbo = 1.2; setTimeout(() => !dead && shout('Super start!', 1), 700); } tipT = 7; } }
      stepMe(dt); for (const r of racers) if (!r.me && !r.gone) stepOther(r, dt); solid(dt); events();
      if (!ski && ph === 'race') { const l = Math.floor(K.prog / P.len) + 1; if (l > lapN && l <= 3) { lapN = l; lapT.push(elapsed()); shout(l === 3 ? 'Final lap!' : 'Lap ' + l, 1); S.rank(); } }
      for (const r of racers) if (!r.gone || r.fin) pose(r, dt, t); camera(dt, t); if (!TK) C.update(dt, t, cam.position); push();
      H.motor(ph === 'race' || ph === 'done' ? K.v / BTOP : .08, ski, K.boost, K.dr ? 1 : 0);
      if (tipT > 0 && (tipT -= dt) <= 0) tip.style.opacity = 0; if ($('.bo')) { $('.bo').style.setProperty('--e', K.e.toFixed(3)); $('.bo').classList.toggle('full', K.e > .98); }
      if ((boardT += dt) > .12) { boardT = 0; board(); }
    },
    // keep: the slope itself stays, for another go
    dispose(keep) { dead = true; el.remove(); H.scene.remove(group); if (keep && !TK) { group.remove(C.group); C.group.remove(bb); dispose(bb); for (const s of C.stars) s.off = 0; } dispose(group); H.motor(0, ski, 0, 0); return keep && !TK ? C : null; }
  };
  if (!TK) C.sun.castShadow = !shadowState.lite; camY = K.y; for (const r of racers) pose(r, .016, 0); camera(.016, 0); board(); screen(ranking()); return api;
}
