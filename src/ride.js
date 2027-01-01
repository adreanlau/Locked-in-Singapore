// Riding Whisker Whoosh yourself: wait on the platform, hop in, 45 seconds of wheee, then once more or off you go.
// The train belongs to the map (coaster.js); this file is your own seat, the camera and the buttons.
import { THREE, clamp, ease, esc } from './core.js';
import { COASTER, RIDE, STAY, GAP, SEATS } from './coastpath.js';

const VIEWS = ['Behind', 'My eyes', 'From outside'], V3 = THREE.Vector3;
// H: { camera, el, sfx, motor, sun, calm, touch, paused(), onExit() }   o: { coaster, me: { key, name, look }, list() }
export function makeRide(H, o) {
  const C = o.coaster, P = C.P, cam = H.camera, me = { ...o.me, me: 1, c: [0, 0, 0], seat: 0, hide: false }; let view = 0, up = 0, phase = '', from = null, bl = 1, n = 0, last = performance.now(), txt = '', gone = false, yaw = 0, pit = 0, drag = null, fov = 65;
  const el = document.createElement('div'); el.id = 'ride'; el.innerHTML = `<div class="co-rt"><b></b><span></span></div><div class="co-big" aria-live="polite"></div><div class="co-end" hidden><h3>Wheee! Again?</h3><p></p><div class="acts"><button class="ghost" type="button" data-a="off">Get off</button><button class="pri" type="button" data-a="on">Ride again</button></div></div><div class="co-bar"><button type="button" data-a="view" aria-label="Change the view"><i>View</i><b></b></button><button type="button" data-a="up" class="co-up" aria-pressed="false">Paws up!</button><button type="button" data-a="off">Get off</button></div>`; H.el.append(el);
  const $ = s => el.querySelector(s), big = $('.co-big'), end = $('.co-end'); let bigS = '';
  const shout = s => { if (s === bigS) return; bigS = s; big.textContent = s; big.classList.remove('go'); if (s) { void big.offsetWidth; big.classList.add('go'); } };
  // the front row first (the far seat first, so the next one does not have to climb over), but next to a friend if one is already on this ride. Riding again: the same seat
  const order = Array.from({ length: SEATS / 2 }, (_, i) => C.inner(i * 2) ? [i * 2, i * 2 + 1] : [i * 2 + 1, i * 2]).flat();
  function choose(keep) { const now = C.tick(); n = Math.ceil((now + 3.4) / GAP); const l = C.busy(n, o.list()).filter(q => q.key !== me.key), tk = new Set(l.map(q => q.seat)); let s = keep && !tk.has(me.c[1]) ? me.c[1] : -1; if (s < 0) for (const q of l) if (q.seat >= 0 && !tk.has(q.seat ^ 1)) { s = q.seat ^ 1; break; } for (const i of order) if (s < 0 && !tk.has(i)) s = i; if (s < 0) { n++; s = order[0]; } me.c = [n, s, 0]; up = 0; end.hidden = true; set('wait'); press(); }
  function set(p) { if (p === phase) return; if (p !== 'end') { from = phase ? { p: cam.position.clone(), q: cam.quaternion.clone() } : null; bl = phase ? 0 : 1; } phase = p; el.dataset.p = p; }
  function press() { me.c = [me.c[0], me.c[1], up]; const b = $('.co-up'); b.classList.toggle('on', !!up); b.setAttribute('aria-pressed', !!up); b.textContent = up ? 'Hold on' : 'Paws up!'; $('[data-a=view] b').textContent = VIEWS[view]; me.hide = view === 1 && phase === 'ride'; }
  function act(a) { if (gone) return; if (a === 'off') { leave(); } else if (a === 'on') { H.sfx.click(); choose(C.now - n * GAP < RIDE + STAY - 3.4); } else if (a === 'view') { H.sfx.click(); view = (view + 1) % VIEWS.length; yaw = pit = 0; press(); } else if (a === 'up') { up = up ? 0 : 1; H.sfx.click(); press(); if (up && phase === 'ride') H.sfx.coWhee(.8, 2); } }
  function leave() { if (gone) return; gone = true; H.sfx.click(); H.onExit(); }
  el.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { act(b.dataset.a); b.blur(); } });
  // drag to look around; it swings back by itself
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,.co-end')) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (_) { } });
  el.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId) return; yaw = clamp(yaw - (e.clientX - drag.x) * .006, -2.6, 2.6); pit = clamp(pit - (e.clientY - drag.y) * .004, -.7, .7); drag.x = e.clientX; drag.y = e.clientY; }); const stop = e => { if (drag && drag.id === e.pointerId) drag = null; }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, stop);
  el.addEventListener('touchstart', e => { if (!e.target.closest('button,.co-end')) e.preventDefault(); }, { passive: false });
  const keyd = e => { if (e.repeat || H.paused() || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (e.code === 'Space') { e.preventDefault(); act('up'); } else if (e.code === 'KeyV') act('view'); }; addEventListener('keydown', keyd);

  const q = {}, q2 = {}, eye = new V3(), look = new V3(), upv = new V3(), wup = new V3(0, 1, 0), t0 = new V3(), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), Y = new V3(), X = new V3();
  function camAt(t, s, v) { // where the camera goes for this moment
    const seat = me.seat < 0 ? me.c[1] : me.seat, cs = s + C.carS(seat >> 1), calm = H.calm;
    if (phase === 'wait') { // on the platform behind your kitty, looking along the train
      const a = P.at(C.carS(seat >> 1), q), sx = a.sx * C.side, sz = a.sz * C.side; t0.set(a.x + sx * 2.72, C.FL, a.z + sz * 2.72); const up2 = cam.aspect < .8; eye.set(t0.x + sx * (up2 ? 3 : 2.6) + a.tx * (up2 ? 4.6 : 4), C.FL + 2.5, t0.z + sz * (up2 ? 3 : 2.6) + a.tz * (up2 ? 4.6 : 4)); look.set(t0.x - sx * 1.6 - a.tx * 2.5, C.FL + 1.25, t0.z - sz * 1.6 - a.tz * 2.5); upv.copy(wup); return; }
    const r = calm ? 0 : .72; P.at(cs, q);
    if (view === 1) { const x = C.seatX(seat) * .8; eye.set(q.x + q.sx * x + q.ux * 1.92 + q.tx * .12, q.y + q.sy * x + q.uy * 1.92 + q.ty * .12, q.z + q.sz * x + q.uz * 1.92 + q.tz * .12); P.at(cs + 9, q2); look.set(q2.x + q2.ux * 1.35, q2.y + q2.uy * 1.35, q2.z + q2.uz * 1.35); upv.set(q.ux, q.uy, q.uz).multiplyScalar(calm ? 0 : .9).addScaledVector(wup, calm ? 1 : .1).normalize(); }
    else if (view === 0) { const back = cam.aspect < .8 ? 4.9 : 4.3, h = 3.15; P.at(cs - back, q2); eye.set(q2.x + q2.ux * h, q2.y + q2.uy * h, q2.z + q2.uz * h); P.at(cs + 7, q2); look.set(q2.x + q2.ux * .9, q2.y + q2.uy * .9, q2.z + q2.uz * .9); upv.set(q.ux, q.uy, q.uz).multiplyScalar(r).addScaledVector(wup, 1 - r).normalize(); }
    else { const l = Math.hypot(q.tx, q.tz) || 1, sx = q.tz / l * -C.side, sz = -q.tx / l * -C.side, d = cam.aspect < .8 ? 13 : 10.5; P.at(s + C.carS(seat >> 1) * .8, q2); eye.set(q2.x + sx * d + q2.tx * 5, Math.max(q2.y + 3.4, C.FL + 2.2), q2.z + sz * d + q2.tz * 5); look.set(q2.x, q2.y + 1, q2.z); upv.copy(wup); }
  }
  function update() {
    const pn = performance.now(), dt = Math.min(.05, (pn - last) / 1000); last = pn; const now = C.tick(), a = now - n * GAP; C.me = me; if (me.seat >= 0 && me.seat !== me.c[1] && phase !== 'end') me.c[1] = me.seat; /* two picked the same seat: this is mine now */
    if (gone) { H.motor(0); } else if (phase === 'wait' && a > -STAY + 1.35) { set('ride'); press(); H.sfx.coBar(); }
    if (!gone && a >= RIDE + 1 && phase !== 'end') { set('end'); up = 0; press(); end.hidden = false; H.sfx.tada(); const w = o.list().filter(k => k.c[0] === n).filter(k => k.key !== me.key && k.name).map(k => k.name); $('.co-end p').innerHTML = w.length ? 'You rode with ' + esc(w.slice(0, 3).join(', ')) + '.' : `One ride on ${COASTER} done.`; }
    if (phase === 'end' && a > RIDE + STAY - 3.6) leave();
    const s = a <= 0 ? 0 : P.sAt(a), v = a <= 0 || a >= RIDE ? 0 : P.vAt(a);
    // the words on the screen
    let T = '', sub = ''; if (phase === 'wait') { T = a < -STAY ? `Next train in ${Math.ceil(-STAY - a)} s` : 'Here it comes!'; sub = 'You get on by yourself'; shout(''); } else if (phase === 'ride') { if (a < 0) { T = `Leaving in ${Math.ceil(-a)}`; sub = 'Bars down, tails in!'; const k = Math.ceil(-a); shout(k <= 3 ? String(k) : ''); } else { T = Math.max(0, Math.ceil(RIDE - a)) + ' s'; sub = Math.round(v * 3.6) + ' km/h'; shout(a < 1.6 ? 'Whoosh!' : ''); } } else shout('');
    const key = T + '|' + sub; if (key !== txt) { txt = key; $('.co-rt b').textContent = T; $('.co-rt span').textContent = sub; }
    camAt(a, s, v); if (!drag) { const k = Math.exp(-2.4 * dt); yaw *= k; pit *= k; } m4.lookAt(eye, look, upv); qa.setFromRotationMatrix(m4);
    if (view !== 2 || phase === 'wait') { if (yaw || pit) { Y.copy(wup); qa.premultiply(q3.setFromAxisAngle(Y, yaw)); X.set(1, 0, 0).applyQuaternion(qa); qa.premultiply(q3.setFromAxisAngle(X, pit)); } }
    if (bl < 1 && from) { bl = Math.min(1, bl + dt / 1.1); const k = ease(bl); eye.lerpVectors(from.p, eye, k); qa.slerpQuaternions(from.q, qa, k); }
    cam.position.copy(eye); cam.quaternion.copy(qa); const wide = cam.aspect < .8 ? 72 : 62, f = wide + (H.calm || view === 2 ? 0 : clamp(v - 10, 0, 22) * .62); fov += (f - fov) * Math.min(1, dt * 4); if (Math.abs(cam.fov - fov) > .02) { cam.fov = fov; cam.updateProjectionMatrix(); }
    P.at(s, q); H.sun(q.x, q.y, q.z); H.motor(v > .5 && !H.paused() ? clamp(v / 34, .04, 1) : 0, true);
  }
  const q3 = new THREE.Quaternion(); choose();
  return { kind: 'coaster', get phase() { return phase; }, get ride() { return n; }, get seat() { return me.seat; }, el, act, update, live: () => gone ? 0 : [me.c[0], me.c[1], me.c[2]],
    dispose() { gone = true; removeEventListener('keydown', keyd); el.remove(); H.motor(0); if (C.me === me) C.me = null; } };
}
