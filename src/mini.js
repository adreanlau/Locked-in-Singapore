// The three games out in the areas: Shoot the Fish, Kitty Kart and Kitty Ski. This file opens their cards, runs the waiting
// room and invites for friends, starts a game in place of the world, and puts you back in front of the stall afterwards.
import { esc } from './core.js';
import { makeRace, clock } from './race.js';
import { dispose } from './core.js';
import { buildCourse } from './course.js';
import { makeShoot } from './shoot.js';
import { makeRide } from './ride.js';
import { COASTER } from './coastpath.js';
import { KART, SKI } from './path.js';
import { joinRace, newPartyId } from './social.js';
import { cleanLook, packLook } from './avatar.js';
import { sfx, setMotor } from './audio.js';

export const GAMES = { fish: 'Shoot the Fish', kart: 'Kitty Kart', ski: 'Kitty Ski', coaster: COASTER }, FULL_FISH = 5, RACE_MAX = 4;
const CYC = 90 * 60000;
const ART = {
  coaster: '<svg viewBox="-8 -15 136 96" aria-hidden="true"><path d="M-8 66q34-8 68 0t68 0v18H-8z" fill="#bfeecb"/><g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M22 74V50M40 74V30M60 74V24M80 74V44M100 74V58"/></g><path d="M-4 66C14 66 22 20 48 20S78 60 124 54" fill="none" stroke="#b18cf5" stroke-width="8"/><path d="M-4 60C14 60 22 14 48 14S78 54 124 48" fill="none" stroke="#ff6fae" stroke-width="4"/><g transform="rotate(24 66 24)" stroke="#6e3b55" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"><path d="M34 14h42q9 1 9 9t-9 9H34q-4 0-4-9t4-9z" fill="#ff86b8"/><path d="M66 15l1-12 8 6h5l8-6 1 12q2 16-11 16T66 15z" fill="#fff4e4"/><path d="M38 13l1-9 6 5h4l6-5 1 9q1 9-9 9t-9-9z" fill="#ffd9a0"/><path d="M40 9l-6-9M54 9l5-9" fill="none"/></g><g transform="rotate(24 66 24)"><circle cx="73" cy="16" r="2" fill="#4a2c40"/><circle cx="83" cy="16" r="2" fill="#4a2c40"/><path d="M76 20q2 3 5 0" fill="none" stroke="#4a2c40" stroke-width="1.800" stroke-linecap="round"/><circle cx="43.500" cy="13" r="1.500" fill="#4a2c40"/><circle cx="51.500" cy="13" r="1.500" fill="#4a2c40"/></g><path d="M8 20h14M4 30h12" stroke="#8fd0ff" stroke-width="4" stroke-linecap="round"/></svg>',
  fish: '<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M0 58q10-9 20 0t20 0 20 0 20 0 20 0 20 0v26H0z" fill="#6fcdf0"/><path d="M0 68q10-8 20 0t20 0 20 0 20 0 20 0 20 0v16H0z" fill="#43b2e8"/><g stroke="#6e3b55" stroke-width="2.4" stroke-linejoin="round"><path d="M34 38 18 26q-3 12 0 24z" fill="#ff9cc4"/><ellipse cx="50" cy="38" rx="21" ry="16" fill="#ff7fb0"/><path d="M50 23q6-9 13-5-1 5-4 7z" fill="#ff9cc4"/></g><circle cx="58" cy="34" r="3.6" fill="#4a2c40"/><circle cx="59.300" cy="32.700" r="1.300" fill="#fff"/><path d="M61 42q3 3 6 0" fill="none" stroke="#4a2c40" stroke-width="2.200" stroke-linecap="round"/><circle cx="86" cy="26" r="14" fill="#c8f0ff" fill-opacity=".8" stroke="#7cc8ee" stroke-width="2.400"/><path d="M79 22q2-5 7-5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="106" cy="46" r="6.500" fill="#c8f0ff" stroke="#7cc8ee" stroke-width="2"/></svg>',
  kart: '<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M4 74q56-14 112 0" fill="none" stroke="#ffd6e6" stroke-width="9" stroke-linecap="round"/><g stroke="#6e3b55" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"><path d="M44 26l3-13 9 7h8l9-7 3 13q3 17-16 17T44 26z" fill="#fff4e4"/><path d="M20 58q0-14 16-15h12l8-8 8 8h20q17 1 17 15 0 8-8 8H28q-8 0-8-8z" fill="#ff8fbc"/><circle cx="36" cy="64" r="11" fill="#5b4460"/><circle cx="85" cy="64" r="11" fill="#5b4460"/></g><circle cx="36" cy="64" r="4.600" fill="#ffd84a"/><circle cx="85" cy="64" r="4.600" fill="#ffd84a"/><circle cx="54" cy="27" r="2.300" fill="#4a2c40"/><circle cx="66" cy="27" r="2.300" fill="#4a2c40"/><path d="M57 32q3 3 6 0" fill="none" stroke="#4a2c40" stroke-width="2" stroke-linecap="round"/><path d="M4 44h11M2 54h9" stroke="#8fd0ff" stroke-width="4" stroke-linecap="round"/><path d="M104 44V12" stroke="#6e3b55" stroke-width="2.600" stroke-linecap="round"/><path d="M104 12h-20v13h20z" fill="#fff" stroke="#6e3b55" stroke-width="2.200"/><path d="M84 12h5v4.300h-5zM94 12h5v4.300h-5zM89 16.300h5v4.400h-5zM99 16.300h5v4.400h-5zM84 20.700h5V25h-5zM94 20.700h5V25h-5z" fill="#6e3b55"/></svg>',
  ski: '<svg viewBox="0 0 120 84" aria-hidden="true"><path d="M0 40 26 14l16 17L66 6l30 30 24-12v60H0z" fill="#d4e6ff"/><path d="M26 14l16 17-8 4-8-5-9 6zM66 6l16 16-9 6-8-6-9 8z" fill="#fff"/><path d="M0 60 120 78v6H0z" fill="#fff"/><g stroke="#6e3b55" stroke-width="2.400" stroke-linejoin="round" stroke-linecap="round"><path d="M28 71l58 9q7 1 8-4" fill="none" stroke="#ff5c96" stroke-width="5"/><path d="M48 68q-4-16 8-20 14-2 14 12l-2 12z" fill="#7fb8f5"/><path d="M46 35l1-12 9 6h8l9-6 1 12q2 16-14 16T46 35z" fill="#fff4e4"/><path d="M80 78 72 48M40 74l6-22" fill="none"/></g><circle cx="55" cy="36" r="2.300" fill="#4a2c40"/><circle cx="66" cy="36" r="2.300" fill="#4a2c40"/><path d="M58 41q3 3 6 0" fill="none" stroke="#4a2c40" stroke-width="2" stroke-linecap="round"/><g fill="#fff"><circle cx="14" cy="24" r="2.600"/><circle cx="100" cy="14" r="2.600"/><circle cx="106" cy="46" r="2.200"/><circle cx="24" cy="50" r="2.200"/></g></svg>'
};

// G: what the main game lends us (see main.js)
export function initMini(G) {
  const $ = G.$, S = () => G.S(); let run = null, lob = null, net = null, kind = '', zone = '', back = null, leaving = false, look = null, party = null;
  const meta = () => ({ u: G.uid(), n: G.name().slice(0, 16), l: packLook(G.look()) }), clean = m => ({ id: m.u, name: G.safe(m.n, 16) || 'Kitty', look: cleanLook(m.l), j: +m.j || 0 });
  const courseName = (k, z) => ((k === 'ski' ? SKI : KART)[z] || {}).name || '', open = () => G.winter();
  const best = (k, z) => ((S().race || {})[k + '2-' + z]) || 0; // the 2: times on the bigger tracks (3.29)
  const wait = () => { const c = Date.now() % CYC; return Math.max(1, Math.ceil((CYC - c) / 60000)); };

  /* ---------- the ski slope is made ready while you read the card, so the race opens at once ---------- */
  let PRE = null, keepC = false;
  const lose = () => { if (PRE) { const p = PRE; PRE = null; clearTimeout(p.tm); p.ready.then(() => dispose(p.C.group)); } };
  function hold(C, z, ready) { lose(); PRE = { C, z, q: G.q(), ready }; PRE.tm = setTimeout(lose, 120000); }
  function prep(z) { if (PRE && PRE.z === z && PRE.q === G.q()) { clearTimeout(PRE.tm); PRE.tm = setTimeout(lose, 120000); return; } setTimeout(() => { if (run || S().zone !== z || !$('#mgGo') || PRE && PRE.z === z && PRE.q === G.q()) return; try { const C = buildCourse('ski', z); hold(C, z, G.warm(C)); } catch (e) { console.error(e); } }, 260); }
  async function take(k, z) { if (k !== 'ski' || !PRE) return null; const p = PRE; if (p.z !== z || p.q !== G.q()) { lose(); return null; } PRE = null; clearTimeout(p.tm); await p.ready; return p.C; }

  /* ---------- the card at each place ---------- */
  function card(k) {
    kind = k; zone = S().zone; sfx.click(); const b = best(k, zone), shut = k === 'ski' && !open();
    const H = { fish: ['Shoot bubbles at the fish swimming past. Every fish is <b>5 points</b>, but a rubber duck costs you 5.', `<b>Full marks</b> (all 20 fish) wins <b>${FULL_FISH} golden fish</b>!`],
      kart: ['<b>3 laps</b> of the big track at the edge of the map (everyone here can watch you), up and down the hills. Drift round the bends for a turbo, and grab the <b>milk teas</b> to fill your Boost.', G.touch ? 'Left stick: steer. Right side: <b>Boost</b> and <b>Brake</b>.' : '<b>A</b> <b>D</b> steer, <b>Space</b> boost, <b>S</b> brake and drift.'],
      ski: ['Race down the mountain, over the jumps and round the trees. Every <b>gate</b> you ski through gives you a boost. Flags, trees and snowmen are solid, so mind your nose!', G.touch ? 'Hold <b>left</b> or <b>right</b> to turn, let go to speed up.' : '<b>A</b> <b>D</b> or <b>←</b> <b>→</b> to turn, let go to speed up.'],
      coaster: ['Our own kitty roller coaster: a <b>whooshing launch</b>, a hill as high as a block of flats, then swoops and hops all the way home.', '<b>45 seconds</b>, 12 seats, free for kitties. Everyone here can see you ride!'] }[k];
    G.modal(`<div class="mgame"><div class="mgart ${k}">${ART[k]}</div><h3>${GAMES[k]}</h3>${k === 'fish' || k === 'coaster' ? '' : `<p class="mgsub">${esc(courseName(k, zone))}</p>`}<p>${H[0]}</p><p>${H[1]}</p>${b ? `<p class="mgbest">Your best time: <b>${clock(b)}</b></p>` : ''}
    ${shut ? `<p class="mgshut">❄️ The slope opens when it snows. Next snow in about <b>${wait()} minutes</b>.</p><div class="acts"><button class="pri" data-close>OK</button></div>`
      : `<div class="acts">${k === 'fish' || k === 'coaster' ? `<button class="ghost" data-close>Not now</button><button class="pri" id="mgGo">${k === 'fish' ? 'Play' : 'Get on'}</button>` : `<button class="ghost" id="mgFr">${G.online() ? 'Race with friends' : 'Race with friends (sign in)'}</button><button class="pri" id="mgGo">Race the kitties</button>`}</div>`}</div>`);
    if (k === 'ski' && !shut) prep(zone); const go = $('#mgGo'), fr = $('#mgFr'); if (go) go.onclick = () => { G.closeModal(); k === 'fish' ? shoot() : k === 'coaster' ? coaster() : race(null); }; if (fr) fr.onclick = () => { if (!G.online()) { G.closeModal(); return G.signIn(); } lobby(k); };
  }

  /* ---------- in and out ---------- */
  function enter(title, sub, build) { back = back || [G.WP.pos.x, G.WP.pos.z, G.WP.yaw]; leaving = false; G.transition(title, sub, async () => { const c = drop(keepC), z = zone; if (c) hold(c, z, Promise.resolve()); keepC = false; try { await build(); } catch (e) { console.error(e); G.toast('That game could not start. Please try again.'); run = { update() { }, dispose() { }, fake: 1 }; exit(); } }); }
  function drop(keep) { closeLobby(); if (run) { const r = run; run = null; return r.dispose(keep); } }
  function exit(then) {
    if (leaving) return; leaving = true; closeLobby(); if (net) { net.close(); net = null; } const at = back, z = zone; back = null; setMotor(0);
    G.closeModal(); G.goBack(z, at, () => { drop(); look = null; }, () => { leaving = false; if (then) then(); });
  }
  const askLeave = () => { if (leaving) return; if (!run || run.kind === undefined || run.phase !== 'race') return exit(); G.modal(`<h3>Leave the race?</h3><p>${net ? 'Your friends will carry on without you.' : 'This race will not count.'}</p><div class="acts"><button class="ghost" id="mgQ">Leave</button><button class="pri" data-close>Keep racing</button></div>`); $('#mgQ').onclick = () => exit(); };
  const paused = () => G.busy();
  function coaster() { const z = zone; enter(COASTER, 'Paws in, tails in!', () => { const c = G.coaster(); if (!c || S().zone !== z) throw new Error('no coaster here'); G.stage('coaster'); run = makeRide(H(null, () => exit()), { coaster: c, me: { key: G.myKey(), name: G.name(), look: G.look() }, list: G.riders }); }); }
  function shoot() {
    enter(GAMES.fish, 'Get every fish for ' + FULL_FISH + ' golden fish', () => { G.stage('fish'); start(); });
    function start() { run = makeShoot({ scene: G.scene, camera: G.camera, canvas: G.canvas, el: G.el, PS: G.PS, sfx, paused, fishIcon: G.coin(), onExit: () => exit(), onAgain: () => { drop(); G.canvas.focus({ preventScroll: true }); start(); }, onFull: () => { G.addFish(FULL_FISH); return FULL_FISH; } }, { zone, look: G.look() }); }
  }
  function H(onAgain, onExit) { return { scene: G.scene, camera: G.camera, el: G.el, PS: G.PS, sfx, motor: setMotor, sun: G.sun, joy: G.joy, keys: G.keys, touch: G.touch, q: G.q(), calm: G.calm, paused, onExit, onAgain }; }
  const record = (k, z) => (place, time, laps) => { if (k === 'kart' && G.kartTime) G.kartTime(z, time, laps); const s = S(), r = run; setTimeout(() => { if (run === r) $('#joy').hidden = true; }, 2200); s.race = s.race || {}; const q = k + '2-' + z; if (!s.race[q] || time < s.race[q]) { if (s.race[q]) setTimeout(() => G.toast(`New best time on <b>${esc(courseName(k, z))}</b>: <b>${clock(time)}</b>!`, [], 6000), 2600); s.race[q] = +time.toFixed(2); G.save(); } };
  function race() {
    const k = kind, z = zone, go = async (first, pre) => { G.stage(k); const r = run = makeRace(H(() => { const c = drop(true); G.canvas.focus({ preventScroll: true }); go(false, c); }, fin => fin ? exit() : askLeave()), { kind: k, zone: z, pre, track: k === 'kart' ? G.track() : null, me: { id: 'me', name: G.name(), look: G.look() }, bots: 5, seed: (Math.random() * 1e6) | 0, onFinish: record(k, z) }); if (k !== 'kart') { G.fog(r.C.fog); await G.ready(); } if (run === r) r.start(first ? 3.5 : 3.4); }; // (the countdown starts when the phone has everything ready)
    enter(courseName(k, z), k === 'kart' ? '3 laps · ready?' : 'Ready? Skis on!', async () => go(true, await take(k, z)));
  }

  /* ---------- a race with friends ----------
     Everyone goes to the track first and gathers on the start line, so all the phones have loaded it before the race
     begins. When the leader taps Start they join the race's own channel, compare clocks (quick there-and-back
     messages, keeping the fastest), and the first in the list gives one moment for GO that every phone counts down to. */
  const now = () => performance.now();
  let fr = 0, frL = 0; // smooth frames in a row: only then is this phone really ready
  function link(mp) {
    const me = G.uid(); mp.here = new Map(); mp.t0 = now(); mp.at = 0; mp.gone = {}; mp.seen = {}; mp.ok = {}; mp.clk = {}; fr = 0; party = mp;
    net = joinRace('r-' + mp.id, me, { ...meta(), ok: 0 }, {
      list(l) { mp.here = new Map(l.map(m => [m.u, m])); const n = now(); for (const p of mp.ps) if (p.id !== me) { if (mp.here.has(p.id)) { mp.gone[p.id] = 0; if (mp.here.get(p.id).ok) mp.ok[p.id] = 1; if (run && run.back) run.back(p.id); } else if (mp.seen[p.id] && !mp.gone[p.id]) mp.gone[p.id] = n; } for (const u of mp.here.keys()) mp.seen[u] = 1; if (mp.at && host(mp)) tell(mp); }, // someone arrived late: tell them when we started
      ev(p) {
        if (party !== mp || !run || !run.msg) return;
        if (p.k === 't') { if (p.to === me && typeof p.i === 'string') net.send({ k: 'u', to: p.i, h: me, a: p.a, b: now() }); }
        else if (p.k === 'u') { if (p.to === me && typeof p.h === 'string' && Number.isFinite(p.a) && Number.isFinite(p.b)) { const n = now(), rtt = n - p.a, c = mp.clk[p.h]; if (rtt >= 0 && rtt < 4000) { const q = mp.clk[p.h] = { n: ((c && c.n) || 0) + 1, rtt: c ? c.rtt : 1e9, off: c ? c.off : 0 }; if (rtt < q.rtt) { q.rtt = rtt; q.off = p.b + rtt / 2 - n; } } } }
        else if (p.k === 'ok') { if (typeof p.i === 'string') mp.ok[p.i] = 1; }
        else if (p.k === 'q') { if (mp.at && host(mp)) tell(mp); }
        else if (p.k === 's') { if (Number.isFinite(p.at) && Number.isFinite(p.b) && typeof p.h === 'string' && mp.ps.some(q => q.id === p.h)) { const c = mp.clk[p.h], at = c ? p.at - c.off : now() - 60 + (p.at - p.b); go1(mp, at); } }
        else if (typeof p.i === 'string') { run.msg(p); if (!mp.at && now() - (mp.ask || 0) > 1000) { mp.ask = now(); net.send({ k: 'q' }); } } // they are racing already: when did it start?
      }
    });
  }
  const host = mp => { const f = mp.ps.find(p => mp.here.has(p.id)); return !!f && f.id === G.uid(); };
  const tell = mp => net && net.send({ k: 's', h: G.uid(), at: mp.at, b: now() });
  function go1(mp, at) { const n = now(); if (!run || !run.startAt) return; at = Math.max(n - 600000, Math.min(n + 12000, at)); if (!mp.at || run.phase === 'count') { mp.at = at; run.startAt(at); } }
  function tickNet() {
    const mp = party, me = G.uid(); if (!net || !mp || !run || !run.msg || run.phase === 'lobby') return; const n = now(), dt = n - frL; frL = n;
    if (!mp.at) {
      fr = dt < 260 ? fr + 1 : Math.max(0, fr - 3); const w = (n - mp.t0) / 1000, h = mp.ps.find(p => mp.here.has(p.id)), mine = h && h.id === me, ck = h && mp.clk[h.id];
      if (!mp.ok[me] && net.up() && (fr > 10 || w > 7) && (mine || (ck && ck.n >= 3) || w > 7)) { mp.ok[me] = 1; net.track({ ok: 1 }); }
      if (n - (mp.pt || 0) > 420 && net.up()) { mp.pt = n; if (h && !mine && !(ck && ck.n > 7)) net.send({ k: 't', i: me, to: h.id, a: now() }); if (mp.ok[me] && n - (mp.okT || 0) > 1200) { mp.okT = n; net.send({ k: 'ok', i: me }); } }
      const miss = mp.ps.filter(p => !mp.ok[p.id] && p.id !== me), txt = miss.map(p => esc(p.name)).join(', '); if (txt !== mp.txt) { mp.txt = txt; run.wait(txt ? `Waiting for <b>${txt}</b>…` : 'Everyone is here. Get ready!'); }
      // only the first in the list says GO; the others wait for it (if they are all gone, race on alone)
      if ((mine && mp.ok[me] && (!miss.length || w > 20)) || (w > 34 && mp.ok[me])) { go1(mp, n + 4600); tell(mp); mp.rep = 0; for (const p of miss) run.left(p.id); }
    } else if (host(mp) && (mp.rep || 0) < 4 && n - (mp.repT || 0) > 700) { mp.repT = n; mp.rep = (mp.rep || 0) + 1; tell(mp); }
    for (const p of mp.ps) if (mp.gone[p.id] && n - mp.gone[p.id] > 4000 && mp.gone[p.id] !== 1) { mp.gone[p.id] = 1; run.left(p.id); }
  }

  /* ---------- the waiting room is the start line itself ---------- */
  function lobby(k) {
    kind = k; const z = zone = S().zone; if (k === 'ski' && !open()) return card(k); if (net) { net.close(); net = null; } G.closeModal();
    enter(courseName(k, z), 'Race with friends', async () => {
      const pre = await take(k, z); G.stage(k); const me = { id: G.uid(), name: G.name(), look: G.look() }; $('#joy').hidden = true;
      const r = run = makeRace(H(() => { keepC = true; lobby(k); }, fin => fin ? exit() : askLeave()), { kind: k, zone: z, pre, track: k === 'kart' ? G.track() : null, me, lobby: true, seed: 1, send: m => net && net.send(m), onFinish: record(k, z) }); if (k !== 'kart') { G.fog(r.C.fog); await G.ready(); if (run !== r) return; }
      const d = document.createElement('div'); d.className = 'lobp mgame'; d.innerHTML = `<h3>Race with friends</h3><p class="mgsub">${GAMES[k]} · ${esc(courseName(k, z))}</p><div id="mgL"></div>`; run.el.append(d); room(k, z);
    });
  }
  function room(k, z) {
    const j = Date.now(), L = lob = { k, z, list: [], sent: {}, h: '', ok: 0, f: 0, t: 0 };
    L.c = joinRace([S().world, k, z].join('-'), G.uid() + '~' + G.tab, { ...meta(), j, ok: 0 }, {
      list(l) { if (lob !== L) return; const by = new Map(); for (const m of l) if (!by.has(m.u)) by.set(m.u, { ...clean(m), ok: !!m.ok }); L.list = [...by.values()].sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1)); L.got = 1; gather(L); draw(); },
      ev(p) { if (lob !== L || p.k !== 'go' || !Array.isArray(p.ps) || typeof p.id !== 'string' || !/^[a-z0-9]{6,20}$/.test(p.id) || !Number.isInteger(p.seed)) return; if (!L.list[0] || p.by !== L.list[0].id) return; const ps = p.ps.slice(0, RACE_MAX).filter(m => m && typeof m.u === 'string' && m.u.length <= 64).map(clean); if (ps.length < 2) return; if (!ps.some(q => q.id === G.uid())) return G.toast('This race is full. You are in the next one!'); go(L, { id: p.id, seed: p.seed, ps }); }
    }); draw();
  }
  // show whoever is here on the track (you are always there, also when five people are waiting)
  function gather(L) { const me = G.uid(); let ps = L.list.slice(0, RACE_MAX); if (!ps.some(p => p.id === me)) ps = [...ps.slice(0, RACE_MAX - 1), { id: me }]; const key = JSON.stringify(ps.map(p => [p.id, p.name, p.look])); if (key === L.key || !run || !run.gather) return; L.key = key; run.gather(ps); }
  function go(L, mp) { if (lob !== L) return; lob = null; L.c.close(); const p = run && run.el.querySelector('.lobp'); if (!p || run.phase !== 'lobby') return; p.remove(); if (kind === 'kart') $('#joy').hidden = !G.touch; run.ready(mp.ps, Math.max(0, RACE_MAX - mp.ps.length), mp.seed); run.wait('Getting ready…'); G.canvas.focus({ preventScroll: true }); link(mp); }
  function closeLobby() { if (lob) { lob.c.close(); lob = null; } }
  function draw() {
    const L = lob, box = $('#mgL'); if (!L || !box) return; const me = G.uid(), l = L.list, h = l[0], mine = h && h.id === me, inIt = new Set(l.map(p => p.id));
    const inv = G.friends().filter(f => !inIt.has(f.id)).slice(0, 12);
    const html = `<div class="mgslots">${Array.from({ length: RACE_MAX }, (_, i) => { const p = l[i]; return p ? `<div class="mgp${p.id === me ? ' me' : ''}"><b>${esc(p.id === me ? 'You' : p.name)}</b><small>${!p.ok ? 'Loading…' : i ? 'Ready!' : 'Starts the race'}</small></div>` : `<div class="mgp no"><b>Free spot</b><small>A kitty fills it</small></div>`; }).join('')}</div>
    ${l.length > RACE_MAX ? `<p class="mgsub">${l.length - RACE_MAX} more waiting for the next race</p>` : ''}
    <div class="acts"><button class="ghost" id="mgX">Leave</button>${!L.got ? '<button class="pri" disabled>Connecting…</button>' : mine ? (l.length > 1 ? `<button class="pri" id="mgS">Start (${Math.min(RACE_MAX, l.length)})</button>` : '<button class="pri" disabled>Waiting for a friend…</button>') : `<button class="pri" disabled>${h ? esc(h.name) : 'Someone'} starts</button>`}</div>
    <h4>Invite someone who is online</h4>${inv.length ? `<div class="mginv">${inv.map(f => `<div class="frow"><i class="dot on"></i><span><b>${esc(f.name)}</b><small>${f.where}</small></span><button class="pri sm" data-u="${esc(f.id)}" ${L.sent[f.id] ? 'disabled' : ''}>${L.sent[f.id] ? 'Invited' : 'Invite'}</button></div>`).join('')}</div>` : '<p class="mgsub">Nobody else is online right now. Friends can also walk up to the garage and tap “Race with friends”.</p>'}`;
    if (html === L.h) return; L.h = html; box.innerHTML = html;
    box.onclick = e => { if (e.target.closest('#mgX')) return exit(); const b = e.target.closest('[data-u]'); if (b && !L.sent[b.dataset.u]) { L.sent[b.dataset.u] = 1; G.dm(b.dataset.u, { k: 'race_inv', n: G.name(), w: S().world, z: L.z, g: L.k }); draw(); return; }
      if (e.target.closest('#mgS')) { const ps = L.list.slice(0, RACE_MAX); if (ps.length < 2 || L.go) return; const mp = { id: newPartyId(), seed: (Math.random() * 1e6) | 0, ps }, m = { k: 'go', by: me, id: mp.id, seed: mp.seed, ps: ps.map(p => ({ u: p.id, n: p.name, l: packLook(p.look), j: p.j })) }; if (!L.c.send(m)) return G.toast('Still connecting. Try again in a moment.'); L.go = 1; e.target.disabled = true; setTimeout(() => L.c.send(m), 180); setTimeout(() => go(L, mp), 420); } };
  }
  let inT = 0;
  return {
    card, lobby, exit, askLeave, get kind() { return kind; }, get run() { return run; }, get net() { return net; }, get lob() { return lob; }, get party() { return party; },
    name: () => GAMES[kind] || '',
    // the kart track is a real place on the map: the city goes on around you, and people there see your kart (see track.js)
    town: () => !!run && (kind === 'kart' ? !!run.racers : run.kind === 'coaster'), ride: () => run && run.kind === 'coaster' ? run.live() : 0, live: () => run && run.live && run.kind === 'kart' ? run.live() : 0,
    // an invite from a friend: go to their world and area, then open the waiting room there
    join(k, w, z) { G.travel(w, z, k, () => lobby(k)); },
    update(t) { if (run) run.update(t); if (net) tickNet(); },
    tick() { if (!lob) return; if (!run || !run.gather) return closeLobby(); const n = now(), dt = n - lob.t; lob.t = n; if (!lob.ok) { lob.f = dt < 260 ? lob.f + 1 : 0; if (lob.f > 10 && lob.got) { lob.ok = 1; lob.c.track({ ok: 1 }); } } // (loaded and running smoothly)
      if (n - inT > 2500) { inT = n; draw(); } }
  };
}
