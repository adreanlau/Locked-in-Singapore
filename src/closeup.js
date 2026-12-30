// Going up close to something in a room and using it with taps (the piano and the dice machine).
// The camera glides to the object, a small card with buttons shows, and whatever stands in between steps aside.
import * as THREE from 'three';
import { PI } from './core.js';
import { sfx } from './audio.js';

export function closeUp(env) {
  const { $, RM, PL, getR, timer, freeLock, back } = env, el = document.createElement('div'); el.id = 'cu'; el.className = 'cu'; el.hidden = true; el.setAttribute('role', 'dialog');
  el.innerHTML = '<div class="mmT"><div class="mmH"><h3></h3><span class="mmC"></span></div><p class="mmS" aria-live="polite"></p></div><div class="mmB"><div class="mmX"></div></div>'; $('#game').append(el);
  const q = s => el.querySelector(s), G = { on: false, view: false, k: 0, o: null, hid: [], r: null }, tgt = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, v = new THREE.Vector3(), n = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(), tl = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), ray = new THREE.Raycaster(), down = new Map();
  const ui = { msg: s => { q('.mmS').textContent = s; }, btn: id => q(`[data-b="${id}"]`) };
  function layout() {
    const W = innerWidth, H = innerHeight, o = G.o, side = H < 520 && W > H * 1.25, asp = o.w / o.h, w = Math.round(side ? Math.min((H - 24) * asp, W * .6) : Math.min(W - 16, (H - 250) * asp, o.max || 820)), h = Math.round(w / asp), pw = side ? Math.min(310, W - w - 56) : Math.min(W - 24, Math.max(340, Math.min(520, w))); G.r = side ? { x: Math.max(16, (W - w - pw - 24) / 2), y: (H - h) / 2, w, h } : { x: (W - w) / 2, y: (H - h) / 2 + 14, w, h };
    el.classList.toggle('mm-side', side); const cx = side ? G.r.x + w + 22 : (W - pw) / 2; for (const c of ['.mmT', '.mmB']) Object.assign(q(c).style, { left: cx + 'px', width: pw + 'px' }); q('.mmB').style.top = side ? '' : Math.min(H - 84, G.r.y + h + 6) + 'px'; q('.mmT').style.bottom = side ? '' : Math.min(H - 118, H - G.r.y + 4) + 'px';
  }
  // the camera looks down on the object by o.tilt, and o.w x o.h metres around o.c fill the frame
  function aim() {
    const o = G.o; o.g.updateWorldMatrix(true, false); v.set(...o.c).applyMatrix4(o.g.matrixWorld); o.g.getWorldQuaternion(tgt.q).multiply(tl.setFromAxisAngle(X, -o.tilt)); n.set(0, 0, 1).applyQuaternion(tgt.q); rt.set(1, 0, 0).applyQuaternion(tgt.q); up.set(0, 1, 0).applyQuaternion(tgt.q);
    const wpp = o.w / G.r.w, d = wpp * innerHeight / (2 * Math.tan(env.camera.fov * PI / 360)); tgt.p.copy(v).addScaledVector(n, d); G.ox = G.r.x + G.r.w / 2 - innerWidth / 2; G.oy = G.r.y + G.r.h / 2 - innerHeight / 2; // straight in front; the picture itself moves aside for the card, so nothing looks tilted
  }
  function clearView() {
    const R = getR(), o = G.o, mine = o.g; mine.updateWorldMatrix(true, true); const c = new THREE.Vector3(...o.c).applyMatrix4(mine.matrixWorld), isMine = b => { for (let u = b; u; u = u.parent) if (u === mine) return true; return false; };
    for (let pass = 0; pass < 4; pass++) { let more = false; for (const a of [-.48, -.25, 0, .25, .48]) for (const b of [-.46, -.2, 0, .2, .46]) { v.copy(c).addScaledVector(rt, a * o.w).addScaledVector(up, b * o.h); const L = v.distanceTo(tgt.p); ray.set(tgt.p, n.copy(v).sub(tgt.p).normalize()); ray.far = L - .04; ray.near = .02;
      for (const hit of ray.intersectObject(R.group, true)) { let u = hit.object; if (isMine(u) || u.userData.floor) continue; while (u.parent && u.parent !== R.group && !u.userData.it && u.parent !== mine.parent && u.parent.children.length < 40) u = u.parent; if (u.visible && u !== mine.parent) { u.visible = false; G.hid.push(u); more = true; } } } if (!more) break; }
  }
  const at = e => { ray.near = 0; ray.far = 50; ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, env.camera); const h = ray.intersectObjects(G.o.hit, true)[0]; for (let u = h && h.object; u; u = u.parent) if (u.userData.k != null) return u.userData.k; return null; };
  el.addEventListener('pointerdown', e => { if (!G.on || e.button > 0 || e.target.closest('button,.mmT')) return; e.preventDefault(); const k = at(e); if (k == null) return; down.set(e.pointerId, k); try { el.setPointerCapture(e.pointerId); } catch (_) { } G.o.tap(k); });
  el.addEventListener('pointermove', e => { if (!G.on || !G.o.slide || !down.has(e.pointerId)) return; const k = at(e); if (k != null && k !== down.get(e.pointerId)) { down.set(e.pointerId, k); G.o.tap(k); } });
  for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => down.delete(e.pointerId));
  // o: { R, g, w, h, c: [x, y, z], tilt, hit: [objects with userData.k], title, btns: [[id, label, main?]], tap(k), btn(id), key(e), start(ui), end() }
  function open(o) {
    if (G.on || G.view) return; freeLock(); G.o = o; G.on = G.view = true; G.k = 0; G.at = performance.now(); down.clear(); q('h3').textContent = o.title; el.setAttribute('aria-label', o.title);
    q('.mmX').innerHTML = '<button class="ghost" data-b="back">Step back</button>' + o.btns.map(([id, l, p]) => `<button class="${p ? 'pri' : 'ghost'}" data-b="${id}">${l}</button>`).join(''); layout(); aim(); clearView(); document.body.classList.add('memo'); o.start(ui);
    o.g.getWorldPosition(v); PL.yaw = Math.atan2(PL.pos.x - v.x, PL.pos.z - v.z); PL.pitch = Math.max(-.7, Math.atan2(v.y + o.c[1] - 1.62, Math.hypot(PL.pos.x - v.x, PL.pos.z - v.z))); PL.goto = null; sfx.whoosh(); q('.mmC').textContent = timer();
  }
  function end() { G.view = false; env.camera.clearViewOffset(); document.body.classList.remove('memo'); for (const u of G.hid) u.visible = true; G.hid = []; }
  function leave() { if (!G.on) return; G.on = false; down.clear(); el.classList.remove('mm-in'); setTimeout(() => { if (!G.on) el.hidden = true; }, 220); sfx.whoosh(); if (G.o.end) G.o.end(); if (G.k <= 0) end(); back(); }
  function kill() { if (G.on) { G.on = false; el.classList.remove('mm-in'); el.hidden = true; if (G.o.end) G.o.end(); } if (G.view) end(); G.o = null; G.k = 0; }
  function cam(dt) {
    if (!G.view || !G.o) return; if (G.on) { aim(); const t = timer(); if (q('.mmC').textContent !== t) q('.mmC').textContent = t; } const now = performance.now(), ds = Math.min(.25, Math.max(dt, (now - (G.at || 0)) / 1000)); G.at = now; G.k = RM ? (G.on ? 1 : 0) : Math.min(1, Math.max(0, G.k + (G.on ? ds / .55 : -ds / .8))); if (G.k <= 0) { if (!G.on) end(); return; }
    const e = G.k * G.k * (3 - 2 * G.k); env.camera.position.lerp(tgt.p, e); env.camera.quaternion.slerp(tgt.q, e); env.camera.setViewOffset(innerWidth, innerHeight, -G.ox * e, -G.oy * e, innerWidth, innerHeight); if (G.on && G.k === 1 && el.hidden) { el.hidden = false; void el.offsetWidth; el.classList.add('mm-in'); }
  }
  q('.mmX').onclick = e => { const b = e.target.closest('[data-b]'); if (!b || !G.on || b.disabled) return; if (b.dataset.b === 'back') { sfx.click(); leave(); } else G.o.btn(b.dataset.b); };
  addEventListener('resize', () => { if (G.on) layout(); });
  return { G, open, close: leave, kill, cam, key: e => { if (G.o && G.o.key) G.o.key(e); }, hides: p => G.view && p.distanceTo(v.set(tgt.p.x, p.y, tgt.p.z)) < 1.1, get busy() { return G.on || G.view; }, get on() { return G.on; } };
}
