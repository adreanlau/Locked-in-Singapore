// "What changed?": the picture puzzle on the door of a safe or cabinet.
// The camera moves up to the real door in the room and the picture sits exactly on its screen: look for 5 seconds, the curtain
// closes, it opens again with a few things changed, and those have to be tapped from memory.
import * as THREE from 'three';
import { PICS, picById } from './mempics.js';
import { sfx, playSong, setHeat } from './audio.js';

const LOOK = 5, LIFE = 3, N = { 1: 2, 2: 3, 3: 4, 4: 5 }, INK = '#6e3b55', wait = s => new Promise(r => setTimeout(r, s * 1000)), ease = k => k * k * (3 - 2 * k);
const HEART = on => `<svg viewBox="-17 -15 34 28" aria-hidden="true"><path d="M0 9C-15-1-9-12 0-5C9-12 15-1 0 9Z" fill="${on ? '#ff5c96' : '#ead3de'}" stroke="${on ? INK : '#d3b0c1'}" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
const PAW = on => `<svg viewBox="-13 -13 26 26" aria-hidden="true"><circle r="11.500" fill="${on ? '#1fae6b' : '#ffe3ee'}" stroke="${on ? INK : '#e3a9c1'}" stroke-width="2"/><g fill="${on ? '#fff' : '#e3a9c1'}"><ellipse cy="3.200" rx="4.800" ry="4"/><circle cx="-5.600" cy="-2.400" r="2.100"/><circle cx="-2.100" cy="-5.600" r="2.200"/><circle cx="2.100" cy="-5.600" r="2.200"/><circle cx="5.600" cy="-2.400" r="2.100"/></g></svg>`;
const svgOf = (pic, m, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 320" ${extra}>${pic.bg()}${pic.things.map((q, i) => `<g data-i="${i}" transform="translate(${q[1]} ${q[2]})">${q[4 + (m[i] || 0)]}</g>`).join('')}</svg>`;

/* ---------- the screen on the door in the room ---------- */
const CW = 540, CH = 480, SKIN = { safe: ['#ff8fbc', '#ff7bb0', '#ffa6ca', '#ffb9d5'], cabinet: ['#8fd0c0', '#7cc2b1', '#a5dccf', '#ffd9b0'] };
function drawCurtain(cv, type) {
  const g = cv.getContext('2d'), [a, b, c] = SKIN[type] || SKIN.safe; g.clearRect(0, 0, CW, CH);
  const half = x0 => { for (let x = 0; x < CW / 2; x += 51) { g.fillStyle = a; g.fillRect(x0 + x, 0, 21, CH); g.fillStyle = b; g.fillRect(x0 + x + 21, 0, 12, CH); g.fillStyle = c; g.fillRect(x0 + x + 33, 0, 18, CH); } };
  g.save(); g.beginPath(); g.rect(0, 0, CW / 2, CH); g.clip(); half(0); g.restore(); g.save(); g.beginPath(); g.rect(CW / 2, 0, CW / 2, CH); g.clip(); half(CW / 2); g.restore();
  g.fillStyle = INK; g.fillRect(CW / 2 - 4, 0, 8, CH);
}
function drawBadge(cv) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#ff5c96'; g.beginPath(); g.ellipse(128, 160, 54, 45, 0, 0, 7); g.fill(); for (const [x, y] of [[62, 102], [104, 66], [152, 66], [194, 102]]) { g.beginPath(); g.ellipse(x, y, 20, 25, 0, 0, 7); g.fill(); }
}
function rounded(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
// a kitty-eared frame with a curtain screen; (x, y, z) = middle of the screen on the door, w = its width
export function doorScreen(parent, type, x, y, z, w, upd) {
  const h = w * 320 / 360, g = new THREE.Group(), skin = SKIN[type] || SKIN.safe, m = w * .045; g.position.set(x, y, z); parent.add(g);
  const pink = new THREE.MeshStandardMaterial({ color: type === 'cabinet' ? '#ffcf9a' : '#ff9cc4', emissive: type === 'cabinet' ? '#ffb870' : '#ff6fa8', emissiveIntensity: .32, roughness: .5 }), deep = new THREE.MeshStandardMaterial({ color: type === 'cabinet' ? '#c98a5a' : '#e0628f', roughness: .6 });
  const ex = (sh, d, mat, z0) => { const q = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 6 }), mat); q.position.z = z0; q.castShadow = false; g.add(q); return q; };
  ex(rounded(w + m * 2.6, h + m * 2.6, m * 1.6), .008, deep, 0); ex(rounded(w + m * 1.9, h + m * 1.9, m * 1.3), .013, pink, 0);
  for (const s of [-1, 1]) { const e = new THREE.Shape(), a = w * .11; e.moveTo(-a, 0); e.quadraticCurveTo(-a * .9, a * 1.15, -a * .55, a * 1.2); e.quadraticCurveTo(-a * .1, a * 1.1, a, 0); const q = ex(e, .012, pink, 0); q.position.set(s * w * .36, h / 2 + m * .5, 0); q.scale.x = s; q.material = pink.clone(); q.material.side = THREE.DoubleSide; }
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; drawCurtain(cv, type); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, fog: false })); scr.position.z = .0145; g.add(scr);
  const bc = document.createElement('canvas'); bc.width = bc.height = 256; drawBadge(bc); const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(w * .34, w * .34), new THREE.MeshBasicMaterial({ map: bt, transparent: true, toneMapped: false, fog: false })); badge.position.z = .018; g.add(badge);
  const D = { g, scr, badge, cv, tx, w, h, type, play: false }; upd.push((dt, t) => { badge.visible = !D.play; badge.scale.setScalar(1 + Math.sin(t * 3.4) * .07); badge.rotation.z = Math.sin(t * 1.7) * .1; });
  return D;
}
// the finished picture stays on the door (made ready while the player is still looking for the changes)
function ready(pic, m) { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgOf(pic, m, 'width="720" height="640"')); return im; }
function paint(D, im) { const f = () => { if (!im.naturalWidth) return; D.cv.getContext('2d').drawImage(im, 0, 0, CW, CH); D.tx.needsUpdate = true; }; im.complete ? f() : im.onload = f; }

/* ---------- playing it ---------- */
export function memoryPuzzle(env) {
  const { $, S, save, RM, PL, getR, pen, timer, song, freeLock, back } = env;
  const el = document.createElement('div'); el.id = 'memo'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'What changed? A picture puzzle');
  el.innerHTML = '<div class="mmT"><div class="mmH"><h3>What changed?</h3><span class="mmC"></span></div><p class="mmS" aria-live="polite"></p></div><div class="mmP mm-shut"><div class="mmA"></div><div class="mm-cur mm-l"></div><div class="mm-cur mm-r"></div><div class="mm-mid"><b></b></div><div class="mmM"></div></div><div class="mmB"><div class="mmN"></div><div class="mmX"><button class="ghost" id="mmQ">Step back</button><button class="ghost" id="mmL">Look again</button><button class="pri" id="mmG">Start</button></div></div>';
  $('#game').append(el); const q = s => el.querySelector(s), pic$ = q('.mmP'), art = q('.mmA'), marks = q('.mmM'), M = { on: false, view: false, k: 0, ph: 'idle', ch: {}, found: new Set(), life: LIFE, used: 0, run: 0, last: '', o: null, pic: null, hid: [] };
  const tgt = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, v = new THREE.Vector3(), n = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3();
  const total = () => N[M.o.diff] || 3, msg = s => { q('.mmS').textContent = s; }, shut = (s, b = true) => { q('.mm-mid b').textContent = s; pic$.classList.toggle('mm-shut', b); };
  const heat = () => setHeat(M.ph === 'look' ? .55 : M.ph === 'find' ? .45 + (LIFE - M.life) * .22 + (total() - M.found.size === 1 ? .2 : 0) : M.ph === 'lost' ? .15 : .25);

  // where the picture goes on this screen: above the buttons on a phone or a normal window, beside them on a phone held sideways
  function layout() {
    const W = innerWidth, H = innerHeight, side = H < 520 && W > H * 1.25, w = Math.round(side ? Math.min((H - 74) * 1.125, W * .56) : Math.min(W - 44, (H - 272) / 1.12, 640)), h = Math.round(w * 320 / 360);
    const x = Math.round(side ? Math.max(26, (W - w - 300) / 2) : (W - w) / 2), y = Math.round(side ? (H - h) / 2 + 8 : (H - 256 - w * 1.119) / 2 + 118 + w * .17); M.r = { x, y, w, h, side };
    el.classList.toggle('mm-side', side); Object.assign(pic$.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
    const cw = side ? Math.min(320, W - x - w - 44) : Math.min(W - 24, Math.max(w, 340)), cx = side ? x + w + 26 : (W - cw) / 2; for (const c of ['.mmT', '.mmB']) Object.assign(q(c).style, { left: cx + 'px', width: cw + 'px' });
    q('.mmB').style.top = side ? '' : y + h + Math.round(w * .06) + 8 + 'px'; q('.mmT').style.bottom = side ? '' : H - y + Math.round(w * .17) + 'px';
  }
  // the camera pose that puts the screen on the door exactly under that rectangle
  function aim() {
    const D = M.o.door, s = D.scr; s.updateWorldMatrix(true, false); s.getWorldPosition(v); s.getWorldQuaternion(tgt.q); n.set(0, 0, 1).applyQuaternion(tgt.q); rt.set(1, 0, 0).applyQuaternion(tgt.q); up.set(0, 1, 0).applyQuaternion(tgt.q);
    const wpp = D.w / M.r.w, d = wpp * innerHeight / (2 * Math.tan(env.camera.fov * Math.PI / 360));
    tgt.p.copy(v).addScaledVector(n, d).addScaledVector(rt, -(M.r.x + M.r.w / 2 - innerWidth / 2) * wpp).addScaledVector(up, (M.r.y + M.r.h / 2 - innerHeight / 2) * wpp);
  }
  // things standing between the camera and the door step aside while you play
  const ray = new THREE.Raycaster();
  function clearView() {
    const R = getR(), D = M.o.door, mine = M.o.keep; D.scr.updateWorldMatrix(true, false);
    for (let pass = 0; pass < 4; pass++) { let more = false; for (const a of [-.62, -.3, 0, .3, .62]) for (const b of [-.62, -.3, 0, .3, .62]) {
      v.set(a * D.w, b * D.h, 0).applyMatrix4(D.scr.matrixWorld); const L = v.distanceTo(tgt.p); ray.set(tgt.p, n.copy(v).sub(tgt.p).normalize()); ray.far = L - .03; ray.near = .02;
      for (const hit of ray.intersectObject(R.group, true)) { let o = hit.object, own = false; for (let u = o; u; u = u.parent) if (u === mine) own = true; if (own || o.userData.floor) continue; while (o.parent && o.parent !== R.group && !o.userData.it && o.parent.children.length < 40) { if (o.parent === mine.parent) break; o = o.parent; } if (o.visible && o !== mine.parent) { o.visible = false; M.hid.push(o); more = true; } } }
      if (!more) break; }
  }
  const hides = p => M.view && p.distanceTo(v.set(tgt.p.x, p.y, tgt.p.z)) < 1.1;

  function panel(k) {
    q('.mmN').innerHTML = k != null ? `<b class="mm-sec">${Math.ceil(k)}</b><div class="mm-bar"><i style="transform:scaleX(${k / LOOK})"></i></div>` : `<span role="img" aria-label="${M.found.size} of ${total()} found">${Array.from({ length: total() }, (_, i) => PAW(i < M.found.size)).join('')}</span><span role="img" aria-label="${M.life} tries left">${Array.from({ length: LIFE }, (_, i) => HEART(i < M.life)).join('')}</span>`;
  }
  function btn() {
    const f = M.ph === 'find'; q('#mmL').hidden = !f; q('#mmL').disabled = !!M.used; q('#mmG').hidden = !(M.ph === 'idle' || M.ph === 'lost'); q('#mmG').textContent = M.ph === 'lost' ? 'Try again' : 'Start'; pic$.classList.toggle('mm-go', f); heat();
  }
  // what a thing covers on the board, whichever way it looks right now
  const boxes = {}; const box = (i, key) => { const g = art.querySelector(`[data-i="${i}"]`); if (!g) return; let b; try { b = g.getBBox(); } catch (e) { return; } if (!b.width && !b.height) return; const t = M.pic.things[i], c = [t[1] + b.x, t[2] + b.y, t[1] + b.x + b.width, t[2] + b.y + b.height], o = boxes[i]; boxes[i] = o && !key ? [Math.min(o[0], c[0]), Math.min(o[1], c[1]), Math.max(o[2], c[2]), Math.max(o[3], c[3])] : c; };
  const draw = m => { art.innerHTML = svgOf(M.pic, m, `role="img" aria-label="A cartoon picture of ${M.pic.name}"`); };
  function mark(i, k) { const t = M.pic.things[i], b = Array.isArray(t[3]), R = b ? [t[3][0] + 2, t[3][1] + 2] : [Math.min(46, t[3] + 6), Math.min(46, t[3] + 6)]; marks.insertAdjacentHTML('beforeend', `<div class="mm-ring ${b ? 'mm-bx ' : ''}${k}" style="left:${t[1] / 3.6}%;top:${t[2] / 3.2}%;width:${R[0] * 2 / 3.6}%;height:${R[1] * 2 / 3.2}%"></div>`); }
  function choose() {
    const T = M.pic.things, a = []; for (const skip of [M.last, '']) { a.length = 0; for (const i of T.map((_, i) => [Math.random(), i]).sort((x, y) => x[0] - y[0]).map(x => x[1])) if (a.length < total() && !skip.includes(',' + i + ',') && a.every(j => Math.hypot(T[i][1] - T[j][1], T[i][2] - T[j][2]) > 44)) a.push(i); if (a.length === total()) break; }
    M.last = M.o.door.last = ',' + a.join() + ','; M.ch = Object.fromEntries(a.map(i => [i, 1 + Math.floor(Math.random() * (T[i].length - 5))]));
  }
  async function show(id) {
    M.ph = 'look'; draw({}); for (const k in boxes) delete boxes[k]; marks.innerHTML = ''; shut('', false); sfx.mOpen(); btn(); for (const i in M.ch) box(i, 1);
    let left = LOOK, was = 0, t0 = performance.now(); // the clock stands still while the page is hidden
    while (M.run === id) { const now = performance.now(); if (!document.hidden) left -= Math.min(.4, (now - t0) / 1000); t0 = now; if (left <= 0) break; const c = Math.ceil(left); if (c !== was) { was = c; sfx.mTick(c <= 2 ? 1 : 0); } panel(left); await wait(.05); }
    if (M.run !== id) return; M.ph = 'busy'; shut('No peeking!'); msg('What did you see? Keep it in your head…'); sfx.mShut(); panel(); btn(); await wait(1.7); if (M.run !== id) return;
    draw(M.ch); M.im = ready(M.pic, M.ch); for (const i in M.ch) box(i); for (const i of M.found) mark(i, ''); shut('', false); sfx.mOpen(); M.ph = 'find'; const r = total() - M.found.size; msg(`${r} thing${r > 1 ? 's' : ''} changed. Tap what looks different.`); btn();
  }
  async function start() {
    if (!M.on || !(M.ph === 'idle' || M.ph === 'lost')) return; const id = ++M.run; M.ph = 'busy'; M.found = new Set(); M.life = LIFE; M.used = 0; marks.innerHTML = ''; choose(); btn(); panel(); shut('Ready?'); msg('Look at everything. The curtain closes in 5 seconds.'); sfx.click(); await wait(.9); if (M.run === id) show(id);
  }
  function lookAgain() { if (M.ph !== 'find' || M.used) return; M.used = 1; const id = ++M.run; M.ph = 'busy'; btn(); shut('One more look'); sfx.mShut(); msg('One more look at the first picture.'); setTimeout(() => M.run === id && show(id), 950); }
  function tap(e) {
    if (M.ph !== 'find' || !e.isPrimary || e.button > 0) return; const b = art.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 360, y = (e.clientY - b.top) / b.height * 320; let hit = -1, bd = 1e9; if (x < 0 || y < 0 || x > 360 || y > 320) return;
    for (const i in M.ch) { const t = M.pic.things[i], R = t[3], c = boxes[i], d = Array.isArray(R) ? Math.max(Math.abs(x - t[1]) / (R[0] + 6), Math.abs(y - t[2]) / (R[1] + 6)) : Math.hypot(x - t[1], y - t[2]) / (R + 7), inB = c && x > c[0] - 4 && x < c[2] + 4 && y > c[1] - 4 && y < c[3] + 4; if ((d <= 1 || inB) && d < bd) { bd = d; hit = +i; } }
    if (hit >= 0) { if (M.found.has(hit)) return; M.found.add(hit); mark(hit, ''); panel(); sfx.mYes(M.found.size); const left = total() - M.found.size, nm = M.pic.things[hit][0]; if (left) { msg(`Yes, ${nm}! ${left} more to find.`); heat(); } else win(nm); return; }
    M.life--; panel(); sfx.wrong(); marks.insertAdjacentHTML('beforeend', `<div class="mm-no" style="left:${x / 3.6}%;top:${y / 3.2}%">✕</div>`); const m = q('.mmN'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); heat();
    if (M.life) msg(`That one is the same as before. ${M.life} ${M.life > 1 ? 'tries' : 'try'} left.`); else lose();
  }
  async function win(nm) {
    const o = M.o; M.ph = 'busy'; btn(); msg(`Yes, ${nm}! That is all of them.`); paint(o.door, M.im); await wait(1); if (o.solved || getR() !== o.R) return; // stepping back in this second still counts
    o.solved = true; if (M.on && M.o && M.o.door === o.door) { M.o.solved = true; msg(`Click! The ${o.noun} is open.`); sfx.tada(); leave(true); } setTimeout(() => { if (getR() === o.R) o.done(); }, RM ? 0 : 320);
  }
  function lose() { M.ph = 'lost'; for (const i in M.ch) if (!M.found.has(+i)) mark(i, 'mm-miss'); const p = pen(); sfx.mLose(); msg(`No tries left. The dashed rings are what you missed.${p ? ` +${p}s.` : ''} Next time, other things change.`); btn(); }

  // the picture for this room that this player hasn't seen for the longest time
  function nextPic(list) { const seen = Array.isArray(S().mp) ? S().mp : [], ids = list.filter(picById), L = ids.length ? ids : PICS.map(p => p.id), fresh = L.filter(i => !seen.includes(i)); const id = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : L.reduce((a, b) => seen.lastIndexOf(b) < seen.lastIndexOf(a) ? b : a); S().mp = [...seen.filter(i => i !== id), id].slice(-40); save(); return picById(id); }

  function open(o) { // { R, door, keep, noun, type, diff, pics, done }
    if (M.on) return; freeLock(); if (!o.pic) o.pic = nextPic(o.pics); M.o = o; M.pic = o.pic; M.last = o.door.last || ''; // what changed last time, so it is never the same twice in a row
    M.on = M.view = true; M.k = 0; M.at = performance.now(); M.ph = 'idle'; M.run++; M.found = new Set(); M.life = LIFE; M.used = 0; M.ch = {};
    el.className = o.type === 'cabinet' ? 'mm-wood' : ''; layout(); aim(); clearView(); document.body.classList.add('memo'); marks.innerHTML = ''; draw({}); shut('Ready?'); panel(); btn(); msg(`Look at the picture for 5 seconds. The curtain closes, and ${total()} things change. Tap them to open the ${o.noun}.`);
    // look towards the door, so stepping back feels right
    o.door.scr.getWorldPosition(v); PL.yaw = Math.atan2(PL.pos.x - v.x, PL.pos.z - v.z); PL.pitch = Math.max(-.7, Math.atan2(v.y - 1.62, Math.hypot(PL.pos.x - v.x, PL.pos.z - v.z))); PL.goto = null;
    sfx.whoosh(); setHeat(.25); song(); tick();
  }
  function leave(won) {
    if (!M.on) return; M.on = false; M.run++; el.classList.remove('mm-in'); setTimeout(() => { if (!M.on) el.hidden = true; }, 220); if (!won) sfx.whoosh(); if (M.k <= 0) end(); song(); back();
  }
  function end() { M.view = false; document.body.classList.remove('memo'); for (const o of M.hid) o.visible = true; M.hid = []; if (M.o && !M.o.solved) M.o.door.play = false; }
  // gone at once: the room is being left
  function kill() { M.run++; if (M.on) { M.on = false; el.classList.remove('mm-in'); el.hidden = true; document.body.classList.remove('memo'); } if (M.view) end(); M.o = null; M.k = 0; }
  let clock = '';
  function tick() { const t = timer(); if (t !== clock) { clock = t; q('.mmC').textContent = t; } }
  // after the player's own camera has been placed
  function cam(dt) {
    if (!M.view || !M.o) return; if (M.on) { aim(); tick(); } const now = performance.now(), ds = Math.min(.25, Math.max(dt, (now - (M.at || 0)) / 1000)); M.at = now; /* real time, also when a slow phone draws few pictures a second */
    M.k = RM ? (M.on ? 1 : 0) : Math.min(1, Math.max(0, M.k + (M.on ? ds / .55 : -ds / .8)));
    if (M.k <= 0) { if (!M.on) end(); return; }
    const e = ease(M.k); env.camera.position.lerp(tgt.p, e); env.camera.quaternion.slerp(tgt.q, e);
    if (M.on && M.k === 1 && el.hidden) { el.hidden = false; void el.offsetWidth; el.classList.add('mm-in'); M.o.door.play = true; if (!$('#mmG').hidden) $('#mmG').focus({ preventScroll: true }); }
  }
  pic$.addEventListener('pointerdown', tap); q('#mmG').onclick = start; q('#mmL').onclick = lookAgain; q('#mmQ').onclick = () => { sfx.click(); leave(false); };
  addEventListener('resize', () => { if (M.on) layout(); });
  return { M, PICS, test(ch) { M.run++; M.ch = ch; M.found = new Set(); M.life = 9; marks.innerHTML = ''; draw({}); for (const i in ch) box(i, 1); draw(ch); for (const i in ch) box(i); M.ph = 'find'; }, open, close: () => leave(false),  kill, cam, hides, get busy() { return M.on || M.view; }, get on() { return M.on; } };
}
