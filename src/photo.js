// Photo mode: take a picture of the view or of your kitty with friends, choose a frame, save it to the phone.
import { PI } from './core.js';
import { ICON } from './icons.js';

export const POSES = [['', 'Normal'], ['wave', 'Wave'], ['yay', 'Yay!'], ['shy', 'Shy'], ['love', 'Love'], ['roar', 'Rawr'], ['sit', 'Sit']];
const FRAMES = [['none', 'No frame'], ['pola', 'Polaroid'], ['cute', 'Kawaii'], ['stick', 'Stickers']];
const TIMES = [0, 3, 10], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const poseOk = v => POSES.some(p => p[0] && p[0] === v) ? v : '';

// put a kitty in a pose (after its normal movement was worked out for this frame)
export function posePhoto(av, k, t) {
  av.idle.still = 0; av.idle.act = null; if (!k || !av.rig) return; const L = av.armL.rotation, R = av.armR.rotation, s = Math.sin(t * 7);
  if (k === 'wave') { R.set(-2.6, 0, 1.0 + s * .26); av.head.rotation.z = -.12; }
  else if (k === 'yay') { L.set(-2.7, 0, -.85 + s * .08); R.set(-2.7, 0, .85 - s * .08); av.rig.position.y += Math.abs(Math.sin(t * 5)) * .1; }
  else if (k === 'shy') { L.set(-2.05, 0, .42); R.set(-2.05, 0, -.42); av.head.rotation.z = .16 + Math.sin(t * 1.6) * .04; av.head.rotation.x = .1; av.legL.rotation.z = -.06; av.legR.rotation.z = .06; }
  else if (k === 'love') { L.set(-2.9, 0, .5); R.set(-2.9, 0, -.5); av.head.rotation.z = Math.sin(t * 2) * .08; }
  else if (k === 'roar') { L.set(-2.0, 0, -.5 + s * .05); R.set(-2.0, 0, .5 + s * .05); av.rig.rotation.x = .1; av.head.rotation.x = -.08; }
}

/* ---------- frames, drawn on the finished picture ---------- */
const INK = '#8a4a66';
function heart(g, x, y, s, c, r = 0) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.beginPath(); g.moveTo(0, .9); g.bezierCurveTo(-1.5, -.1, -1, -1.1, -.45, -1.1); g.bezierCurveTo(-.15, -1.1, 0, -.8, 0, -.62); g.bezierCurveTo(0, -.8, .15, -1.1, .45, -1.1); g.bezierCurveTo(1, -1.1, 1.5, -.1, 0, .9); g.closePath(); sticker(g, c, .22); g.restore(); }
function star(g, x, y, s, c, r = 0) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? .5 : 1; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.lineJoin = 'round'; sticker(g, c, .26); g.restore(); }
function sticker(g, c, w) { g.save(); g.shadowColor = 'rgba(120,50,90,.3)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = w * 2; g.stroke(); g.restore(); g.fillStyle = c; g.fill(); }
function paw(g, x, y, s, c, r = 0) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.fillStyle = c; const e = (a, b, p, q) => { g.beginPath(); g.ellipse(a, b, p, q, 0, 0, PI * 2); g.fill(); }; e(0, .35, .6, .48); e(-.72, -.18, .22, .3); e(-.27, -.56, .23, .32); e(.27, -.56, .23, .32); e(.72, -.18, .22, .3); g.restore(); }
function fish(g, x, y, s, r = 0) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.beginPath(); g.moveTo(-.55, 0); g.quadraticCurveTo(-1.2, -.7, -1.5, -.62); g.quadraticCurveTo(-1.25, 0, -1.5, .62); g.quadraticCurveTo(-1.2, .7, -.55, 0); g.quadraticCurveTo(-.1, -.85, .6, -.62); g.quadraticCurveTo(1.25, -.4, 1.25, 0); g.quadraticCurveTo(1.25, .4, .6, .62); g.quadraticCurveTo(-.1, .85, -.55, 0); g.closePath(); sticker(g, '#ffcf4d', .2); g.fillStyle = '#fff'; g.beginPath(); g.arc(.72, -.12, .19, 0, PI * 2); g.fill(); g.fillStyle = '#5b3550'; g.beginPath(); g.arc(.76, -.11, .11, 0, PI * 2); g.fill(); g.fillStyle = '#ff9fb8'; g.beginPath(); g.ellipse(.6, .2, .15, .09, 0, 0, PI * 2); g.fill(); g.restore(); }
function cloud(g, x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.arc(-.7, .1, .42, PI * .5, PI * 1.5); g.arc(-.15, -.28, .5, PI * 1.05, PI * 1.9); g.arc(.55, -.05, .42, PI * 1.4, PI * .5); g.closePath(); sticker(g, '#f3f9ff', .16); g.restore(); }
const font = (w, s, hand) => `${w} ${Math.round(s)}px ${hand ? 'Caveat,cursive' : 'Fredoka,Nunito,"Arial Rounded MT Bold",system-ui,sans-serif'}`;
function fitText(g, txt, w, size, wt, hand) { let s = size; g.font = font(wt, s, hand); const m = g.measureText(txt).width; if (m > w) g.font = font(wt, s = s * w / m, hand); return s; }
export function framed(src, kind, place, date) {
  const W = src.width, H = src.height, u = Math.min(W, H) / 100, c = document.createElement('canvas'), g = c.getContext('2d');
  if (kind === 'pola') { const b = 5 * u, f = 19 * u; c.width = Math.round(W + b * 2); c.height = Math.round(H + b + f); g.fillStyle = '#fffdf9'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, b, b); g.strokeStyle = 'rgba(90,50,70,.16)'; g.lineWidth = Math.max(1, u * .25); g.strokeRect(b, b, W, H);
    const y = b + H + f * .5; g.textBaseline = 'middle'; g.fillStyle = INK; g.textAlign = 'left'; fitText(g, place, W * .56, 9.5 * u, 700, true); g.fillText(place, b + 6.6 * u, y); paw(g, b + 2.4 * u, y, 2.4 * u, '#ff9fc4', -.25); g.textAlign = 'right'; g.fillStyle = '#b98aa4'; fitText(g, date, W * .3, 6 * u, 600, true); g.fillText(date, b + W, y - 3.3 * u); g.fillStyle = '#ff7fae'; fitText(g, 'lockedinsg.com', W * .34, 4.2 * u, 600); g.fillText('lockedinsg.com', b + W, y + 3.6 * u); return c; }
  c.width = W; c.height = H; g.drawImage(src, 0, 0); if (kind === 'none') return c;
  if (kind === 'cute') { const b = 4.6 * u, n = 5.2 * u, path = new Path2D(); // a pink border with a scalloped edge
    path.rect(0, 0, W, H); const x0 = b, y0 = b, x1 = W - b, y1 = H - b, nx = Math.round((x1 - x0) / n), ny = Math.round((y1 - y0) / n), sx = (x1 - x0) / nx, sy = (y1 - y0) / ny; const q = new Path2D(); q.moveTo(x0, y0); for (let i = 0; i < nx; i++) q.quadraticCurveTo(x0 + (i + .5) * sx, y0 + sx * .7, x0 + (i + 1) * sx, y0); for (let i = 0; i < ny; i++) q.quadraticCurveTo(x1 - sy * .7, y0 + (i + .5) * sy, x1, y0 + (i + 1) * sy); for (let i = nx; i > 0; i--) q.quadraticCurveTo(x0 + (i - .5) * sx, y1 - sx * .7, x0 + (i - 1) * sx, y1); for (let i = ny; i > 0; i--) q.quadraticCurveTo(x0 + sy * .7, y0 + (i - .5) * sy, x0, y0 + (i - 1) * sy); q.closePath(); path.addPath(q);
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#ffc2da'); gr.addColorStop(.5, '#ffd9ea'); gr.addColorStop(1, '#ffb6d3'); g.save(); g.shadowColor = 'rgba(160,60,110,.35)'; g.shadowBlur = 1.4 * u; g.fillStyle = gr; g.fill(path, 'evenodd'); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = .7 * u; g.stroke(q);
    heart(g, b * 1.5, b * 1.5, 3.6 * u, '#ff7fae', -.25); heart(g, W - b * 1.5, b * 1.5, 3.6 * u, '#ff7fae', .25); label(g, W, H, u, place, date); return c; }
  // stickers in the corners
  cloud(g, 13 * u, 9 * u, 6.4 * u); star(g, 24 * u, 15 * u, 3.4 * u, '#ffd75e', .2); heart(g, W - 10 * u, 11 * u, 5 * u, '#ff86b2', .25); heart(g, W - 20 * u, 7.5 * u, 2.6 * u, '#ffb3d0', -.2); star(g, W - 9 * u, 23 * u, 2.6 * u, '#a9dcff', .3);
  fish(g, 13 * u, H - 11 * u, 5.4 * u, -.18); star(g, 8 * u, H - 22 * u, 2.7 * u, '#ffc2e0', -.2); g.save(); g.shadowColor = '#fff'; g.shadowBlur = u; paw(g, W - 9 * u, H - 10 * u, 4.4 * u, '#ff9fc4', .3); paw(g, W - 18.5 * u, H - 7 * u, 3 * u, '#ffc3da', -.15); g.restore(); label(g, W, H, u, place, date); return c;
}
function label(g, W, H, u, place, date) { // a ribbon with the place, the day and the address of the game
  const a = `${place} · ${date}`, w = Math.min(W * .52, 62 * u), h = 10.4 * u, x = (W - w) / 2, y = H - h - 2.6 * u, r = h / 2; g.save(); g.shadowColor = 'rgba(150,60,110,.35)'; g.shadowBlur = 1.2 * u; g.shadowOffsetY = .4 * u; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; fitText(g, a, w - 7 * u, 4 * u, 600); g.fillText(a, W / 2, y + h * .35); g.fillStyle = '#ff7fae'; fitText(g, 'lockedinsg.com', w - 9 * u, 3.1 * u, 600); g.fillText('lockedinsg.com', W / 2, y + h * .73);
}

/* ---------- the camera screen ---------- */
export function initPhoto(H) {
  const { $ } = H, P = { on: false, mode: 'me', dist: 3.4, zoom: 1, pose: '', timer: 0, face: true, count: 0, call: 0, shot: null, frame: 'none', busy: false, fovK: 1 }, el = $('#photo'), pad = $('#phPad'), pts = new Map(); let pinch = 0, dragged = 0;
  const seg = (box, list, cur, set) => { box.innerHTML = list.map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur()}">${l}</button>`).join(''); box.onclick = e => { const b = e.target.closest('button'); if (!b) return; H.sfx('click'); set(b.dataset.k); ui(); }; };
  function ui() {
    for (const [box, cur] of [['#phMode', P.mode], ['#phPose', P.pose], ['#phFrame', P.frame]]) for (const b of $(box).children) b.setAttribute('aria-pressed', b.dataset.k === cur);
    $('#phPose').hidden = P.mode !== 'me'; $('#phTurn').hidden = P.mode !== 'me' || H.seated(); $('#phTurn').setAttribute('aria-pressed', P.face); $('#phTime').innerHTML = `${ICON.timer}<span>${P.timer ? P.timer + ' s' : 'Off'}</span>`; $('#phTime').setAttribute('aria-label', P.timer ? `Timer ${P.timer} seconds` : 'Timer off');
    for (const b of $('#phPose').children) if (b.dataset.k === 'sit') b.hidden = H.seated();
  }
  seg($('#phMode'), [['me', 'With me'], ['view', 'Scenery']], () => P.mode, k => { if (P.mode === k) return; P.mode = k; P.zoom = 1; H.view(k, P); P.fresh = true; });
  seg($('#phPose'), POSES, () => P.pose, k => { P.pose = k; H.push(); });
  seg($('#phFrame'), FRAMES, () => P.frame, k => { P.frame = k; draw(); });
  $('#phTurn').onclick = () => { H.sfx('click'); P.face = !P.face; ui(); };
  $('#phTime').onclick = () => { H.sfx('click'); P.timer = TIMES[(TIMES.indexOf(P.timer) + 1) % TIMES.length]; ui(); };
  $('#phX').onclick = () => P.close(); $('#phGo').onclick = () => P.press(); $('#phAgain').onclick = () => { H.sfx('click'); back(); };

  P.open = () => { if (P.on || !H.can()) return false; P.on = true; P.mode = 'me'; P.pose = ''; P.zoom = 1; P.dist = 3.4; P.face = !H.seated(); P.count = 0; H.enter(P); document.body.classList.add('photo'); el.hidden = false; $('#phRes').hidden = true; $('#phCam').hidden = false; ui(); $('#phGo').focus({ preventScroll: true }); H.push(); return true; };
  P.close = () => { if (!P.on) return; P.on = false; P.count = 0; P.call = 0; pts.clear(); wipe(); document.body.classList.remove('photo'); el.hidden = true; H.leave(P); H.push(); };
  P.key = e => { if (e.key === 'Escape') { if (P.shot) back(); else if (P.count) stop(); else P.close(); } else if ((e.code === 'Space' || e.code === 'Enter') && !P.shot && e.target.tagName !== 'BUTTON') P.press(); else return; e.preventDefault(); };

  // one finger looks around, two fingers zoom; the mouse wheel zooms too
  const zoomBy = k => { if (P.mode === 'me') { const d = P.dist * k; P.dist = clamp(d, 1.7, 11); } else P.zoom = clamp(P.zoom / k, 1, 4); };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; });
  pad.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; if (pts.size === 1) H.look(dx, dy, P); else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch && d > 10) zoomBy(pinch / d); pinch = d; } });
  const up = e => { pts.delete(e.pointerId); pinch = 0; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, up);
  pad.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(clamp(e.deltaY, -120, 120) * .0016)); }, { passive: false });
  $('#phIn').onclick = () => zoomBy(.8); $('#phOut').onclick = () => zoomBy(1.25);

  /* the shutter */
  const stop = () => { P.count = 0; P.call = 0; $('#phCount').hidden = true; $('#phGo').classList.remove('run'); H.push(); };
  P.press = () => { if (!P.on || P.shot || P.busy) return; if (P.count) return stop(); H.audio(); if (!P.timer) { P.busy = true; return; } P.count = P.timer; P.end = performance.now() + P.timer * 1000; P.call = Date.now(); $('#phGo').classList.add('run'); H.push(); };
  // after the picture of this frame is worked out: count down, and take the photo when it is time
  P.tick = () => { if (!P.on) return; if (P.count) { const a = Math.ceil(P.count); P.count = Math.min(P.count, (P.end - performance.now()) / 1000); const b = Math.ceil(P.count), c = $('#phCount'); if (P.count <= 0) { P.count = 0; stop(); P.busy = true; } else { if (c.hidden || a !== b) { c.textContent = b; c.hidden = false; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; H.sfx('tick'); } } } if (P.busy) { P.busy = false; take(); } };
  function take() {
    let c = null; try { c = H.grab(); } catch (e) { c = null; } H.sfx('shutter'); const f = $('#phFlash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    if (!c) { H.toast('The photo did not work this time. Please try again.'); return; } P.shot = c; P.at = new Date(); $('#phCam').hidden = true; $('#phRes').hidden = false; ui(); draw(); $('#phSave').focus({ preventScroll: true });
  }
  function wipe() { if (P.url) URL.revokeObjectURL(P.url); P.url = null; P.file = null; if (P.shot) P.shot.width = P.shot.height = 1; P.shot = null; $('#phImg').removeAttribute('src'); } // phones have little room for big pictures: let go of them at once
  function back() { wipe(); $('#phRes').hidden = true; $('#phCam').hidden = false; ui(); }
  let job = 0;
  async function draw() {
    if (!P.shot) return; const n = ++job, sv = $('#phSave'), sh = $('#phShare'); sv.disabled = sh.disabled = true; try { await Promise.race([Promise.all([document.fonts.load('700 40px Caveat'), document.fonts.load('600 40px Fredoka')]), new Promise(r => setTimeout(r, 1200))]); } catch (e) { } if (n !== job || !P.shot) return;
    const d = P.at, date = d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric' }), c = framed(P.shot, P.frame, H.place(), date), blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .93)); c.width = c.height = 1; if (n !== job || !P.shot) return; if (!blob) { H.toast('The photo could not be made on this device.'); return; }
    const z = v => String(v).padStart(2, '0'), name = `lockedin-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.jpg`; if (P.url) URL.revokeObjectURL(P.url); P.url = URL.createObjectURL(blob); P.file = new File([blob], name, { type: 'image/jpeg' }); $('#phImg').src = P.url; sv.disabled = false; sh.disabled = false; sh.hidden = !can();
  }
  const can = () => { try { return !!(P.file && navigator.canShare && navigator.canShare({ files: [P.file] })); } catch (e) { return false; } };
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  $('#phTip').textContent = ios ? 'Tap Save to phone, then "Save Image". Or hold the picture and choose "Save to Photos".' : matchMedia('(pointer: coarse)').matches ? 'Tap Save to phone. You can also hold the picture to save it.' : 'The picture goes to your Downloads folder.';
  $('#phSave').innerHTML = `${ICON.save}${ios || matchMedia('(pointer: coarse)').matches ? 'Save to phone' : 'Save picture'}`;
  const load = () => { const a = document.createElement('a'); a.href = P.url; a.download = P.file.name; document.body.appendChild(a); a.click(); a.remove(); H.toast('Photo saved!', 3000); };
  // on iPhone a web page may only reach the Photos app through the share sheet ("Save Image")
  $('#phSave').onclick = async () => { if (!P.file) return; H.sfx('click'); if (ios && can()) { try { await navigator.share({ files: [P.file] }); } catch (e) { if (!e || e.name !== 'AbortError') H.toast('Hold the picture and choose "Save to Photos".', 6000); } return; } load(); };
  $('#phShare').onclick = async () => { if (!P.file) return; H.sfx('click'); try { await navigator.share({ files: [P.file], text: `My kitty at ${H.place()} in Locked In: Singapore 🐱📸 https://lockedinsg.com` }); } catch (e) { if (!e || e.name !== 'AbortError') H.toast('Sharing did not work here. Save the picture first.', 5000); } };
  return P;
}
