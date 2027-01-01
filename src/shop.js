// The Wonder Vault: a shop in every zone where golden fish buy premium outfits.
// main.js passes in a small ctx (balance, ownership, wearing, saving) so this file only does UI.
import { THREE, PI, dispose, esc, CTX } from './core.js';
import { ICON } from './icons.js';
import { PLAY, playPays, playPrice } from './android.js';
import { makeAvatar, cleanLook } from './avatar.js';
import { SLOTS, SLOT_KEYS, ITEMS, FX_NAMES, PRICE, itemId, itemOf, SEASONS, seasonOpen, SETS, setOf, setLook } from './wardrobe.js';
import { Particles, trail, T } from './sparkle.js';
import { makeScooter, SCOOTER_SVG, scooterSvg, DECK } from './scooter.js';

// cash top-ups through Stripe Checkout (supabase/functions/create-checkout + stripe-webhook, supabase/payments.sql).
// Turned on by window.LOCKEDIN_CONFIG.payments = true. The functions hold the real prices: keep them in step with these.
// 500 fish for S$1.98 is the base rate; bigger packs get a small bonus on top.
// first: extra % the very first time an account buys that pack (the webhook adds fish + firstFish(p)).
// Later buys of the same pack give the normal amount.
export const PACKS = [
  { id: 'f500', fish: 500, price: 'S$1.98', art: 1, first: 10 },
  { id: 'f1350', fish: 1350, price: 'S$4.98', art: 2, tag: '+7% bonus', first: 20 },
  { id: 'f2800', fish: 2800, price: 'S$9.98', art: 3, tag: 'Popular', first: 30 },
  { id: 'f5800', fish: 5800, price: 'S$19.98', art: 4, first: 50 },
  { id: 'f12000', fish: 12000, price: 'S$34.98', art: 5, tag: 'Mega', first: 10 },
  { id: 'f25000', fish: 25000, price: 'S$59.98', art: 6, tag: 'Super', first: 10 },
  { id: 'f50000', fish: 50000, price: 'S$99.98', art: 7, tag: 'Best value', first: 10 },
];
export const firstFish = p => Math.round(p.fish * p.first / 100);
const $ = s => document.querySelector(s);
const SLOT_ICON = ICON;
// camera framing for thumbnails and the preview zoom: [look-at y, distance]
const FRAME = { pc: [1.42, 2.3], pe: [1.32, 1.7], pm: [1.2, 1.7], pr: [1.2, 2.1], pn: [1.0, 2.3], pt: [.82, 3.1], pp: [.55, 3.1], pb: [.8, 3.2], ps: [.22, 2.1], rs: [.6, 3.6] };
const FX_EMOJI = { hearts: '💗', sparkle: '✨', stars: '⭐', petals: '🌸', bubbles: '🫧', rainbow: '🌈', fish: '🐟', puffs: '☁️', snow: '❄️', sakura: '🌸', sunflower: '🌻', ufo: '🛸', firework: '🎆', galaxy: '🌌', disco: '🪩', phoenix: '🔥', dragon: '🐉', moon: '🌙', ice: '🧊', thunder: '⚡', butterfly: '🦋', candy: '🍭', neon: '🤖' };

const V = { open: false, ctx: null, tab: 'set', sel: null, arm: 0, gift: null, rend: null, scene: null, cam: null, av: null, ps: null, pa: null, yaw: .4, drag: null, raf: 0, last: 0, thumbs: new Map(), tq: [], trend: null, tscene: null, tcam: null, zoom: false, burstT: 0 };

export function openVault(ctx) {
  V.ctx = ctx; V.open = true; V.sel = null; V.arm = 0; V.gift = null;
  $('#wv').hidden = false; ctx.onOpen && ctx.onOpen(); V.openT = performance.now();
  // paint the shop first, then build the 3D preview: the vault opens at once instead of freezing for a moment
  V.ready = false; $('#wv').classList.add('warming'); tabs(); setTab(V.tab); balance(); detail();
  cancelAnimationFrame(V.raf); V.last = performance.now();
  requestAnimationFrame(() => setTimeout(() => { if (!V.open) return; initPreview(); V.ready = true; buildPreview(); $('#wv').classList.remove('warming'); V.last = performance.now(); V.raf = requestAnimationFrame(loop); }, 30));
  $('#wvClose').focus();
}
export function closeVault() {
  if (!V.open) return; V.open = false; $('#wv').hidden = true; cancelAnimationFrame(V.raf); V.tq = [];
  // the preview renderer and kitty stay ready for next time (rebuilding them is what made opening slow)
  if (V.sc) { V.scene.remove(V.sc.g); V.sc.dispose(); V.sc = null; }
  if (V.trend) { V.trend.dispose(); V.trend.forceContextLoss(); V.trend = null; V.tscene = null; }
  V.ctx && V.ctx.onClose && V.ctx.onClose();
}
export const vaultOpen = () => V.open;

/* ---------- preview ---------- */
function initPreview() {
  if (V.rend) return;
  const old = $('#wvCv'), cv = old.cloneNode(false); cv.removeAttribute('width'); cv.removeAttribute('height'); old.replaceWith(cv); V.sz = ''; // fresh camera: size it on the first frame
  try { V.rend = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { V.rend = null; return; }
  V.rend.outputColorSpace = THREE.SRGBColorSpace; V.rend.toneMapping = THREE.NeutralToneMapping; V.rend.shadowMap.enabled = true;
  V.scene = new THREE.Scene(); V.cam = new THREE.PerspectiveCamera(30, 1, .05, 60);
  V.scene.add(new THREE.HemisphereLight('#fff6f0', '#d8b8d0', 1.9));
  const d = new THREE.DirectionalLight('#ffffff', 2.4); d.position.set(2, 4, 3); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); { const c = d.shadow.camera; c.left = c.bottom = -2.4; c.right = c.top = 2.4; c.near = 1; c.far = 12; } d.shadow.bias = -.0006; d.shadow.normalBias = .02; V.scene.add(d);
  const f = new THREE.DirectionalLight('#ffd9a0', 1); f.position.set(-3, 2, -2); V.scene.add(f);
  // golden pedestal
  const gold = new THREE.MeshStandardMaterial({ color: '#f2c04a', metalness: .8, roughness: .3 });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(.75, .82, .14, 48), gold); ped.position.y = -.07; ped.receiveShadow = true; V.scene.add(ped);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, .02, 48), new THREE.MeshStandardMaterial({ color: '#ffd6e6', roughness: .8 })); top.position.y = .005; top.receiveShadow = true; V.scene.add(top);
  V.ps = new Particles(800, false); V.pa = new Particles(1200, true); V.scene.add(V.ps.points, V.pa.points);
  cv.addEventListener('pointerdown', e => { V.drag = { x: e.clientX, id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!V.drag || e.pointerId !== V.drag.id) return; V.yaw += (e.clientX - V.drag.x) * .01; V.drag.x = e.clientX; });
  const up = () => { V.drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
// what the preview kitty wears: your outfit, plus whatever you are looking at
function tryLook() {
  const l = cleanLook(V.ctx.look());
  if (V.sel && V.sel.set) return cleanLook(setLook(l, V.sel));
  if (V.sel) l[V.sel.k] = V.sel.i;
  return l;
}
function buildPreview() {
  if (!V.scene || !V.ready) return;
  const key = JSON.stringify(tryLook());
  if (!V.av || V.avKey !== key) {
    if (V.av) { V.scene.remove(V.av.g); dispose(V.av.g); }
    V.av = makeAvatar(tryLook(), { shells: 18, lowShells: 16 }); V.avKey = key; V.av.g.traverse(o => { if (o.isMesh && !o.userData.fur) o.castShadow = true; }); V.scene.add(V.av.g);
  }
  // the Rides tab: the kitty stands on the scooter
  if (V.sc) { V.scene.remove(V.sc.g); V.sc.dispose(); V.sc = null; }
  if (V.tab === 'rs') { V.sc = makeScooter(V.sel && V.sel.ride ? V.sel.i : 1); V.scene.add(V.sc.g); V.av.g.position.set(0, DECK, -.08); } else V.av.g.position.set(0, 0, 0);
}
function loop(now) {
  if (!V.open) return; V.raf = requestAnimationFrame(loop);
  const dt = Math.min(.05, (now - V.last) / 1000); V.last = now; if (!V.rend) return;
  const cv = V.rend.domElement, w = cv.clientWidth, h = cv.clientHeight;
  const sz = `${w}x${h}x${devicePixelRatio}`;
  if (sz !== V.sz) { V.sz = sz; V.rend.setPixelRatio(Math.min(2, devicePixelRatio)); V.rend.setSize(w, h, false); V.cam.aspect = w / Math.max(1, h); V.cam.updateProjectionMatrix(); }
  if (!V.drag) V.yaw += dt * .35;
  const k = V.sel && V.zoom && !V.sel.set ? V.sel.k : null, F = k ? itemOf(V.sel.id)?.cam || FRAME[k] : V.sel && !V.sel.set && V.sel.cam ? [1.2, 5.7] : [.95, 4.6]; // (tall crowns and big rides need more room)
  const ty = k ? F[0] * .85 + .15 : F[0], dist = (k ? F[1] * 1.55 : F[1]) * (V.cam.aspect < .8 ? 1.25 : 1);
  V.camY = V.camY === undefined ? ty : V.camY + (ty - V.camY) * Math.min(1, dt * 5); V.camD = V.camD === undefined ? dist : V.camD + (dist - V.camD) * Math.min(1, dt * 5);
  V.cam.position.set(Math.sin(V.yaw) * V.camD, V.camY + .25, Math.cos(V.yaw) * V.camD); V.cam.lookAt(0, V.camY, 0);
  if (V.av) { V.av.anim(0, dt, true); trail(V.av, V.ps, V.pa, dt); if (V.sc) { V.av.armL.rotation.x = V.av.armR.rotation.x = -1.35; } }
  if (V.sc) { const c = V.sc.update(dt, now / 1000, 0); if (Math.random() < dt * 14) V.pa.emit({ x: (Math.random() - .5) * .5, y: .1, z: (Math.random() - .5) * 1.1, vx: (Math.random() - .5) * .4, vy: .5 + Math.random() * .6, vz: (Math.random() - .5) * .4, g: .4, life: .9, size: .05 + Math.random() * .04, color: c.clone(), tile: T.sparkle, spin: 3, flicker: .4 }); } // busy: no idle licking/yawning, so the face stays put for trying things on
  if (V.burstT > 0) V.burstT -= dt;
  V.ps.setScale(V.cam, cv.height); V.pa.setScale(V.cam, cv.height); V.ps.update(dt); V.pa.update(dt);
  V.rend.render(V.scene, V.cam);
  // thumbnails trickle in (every other frame, once the shop has settled) so opening stays smooth
  if (V.tq.length && now - V.openT > 700 && (V.tick = (V.tick | 0) + 1) % 2 === 0) thumbNext();
}
function celebrate() {
  const cols = ['#ff5c96', '#ffd84a', '#8fd0ff', '#9be58a', '#c9a6f7'].map(c => new THREE.Color(c));
  for (let i = 0; i < 90; i++) { const a = Math.random() * PI * 2, u = Math.random() * 2 - 1, s = 1.2 + Math.random() * 1.6, r = Math.sqrt(1 - u * u); V.pa.emit({ x: 0, y: 1.2, z: 0, vx: Math.cos(a) * r * s, vy: u * s + 1.2, vz: Math.sin(a) * r * s, g: 2.5, drag: 1.2, life: 1.4 + Math.random() * .6, size: .1 + Math.random() * .1, color: cols[i % 5], tile: i % 3 ? T.sparkle : T.star, spin: 3, flicker: .3 }); }
  for (let i = 0; i < 16; i++) V.ps.emit({ x: (Math.random() - .5) * 1.2, y: .4 + Math.random() * 1.4, z: (Math.random() - .5) * 1.2, vy: .6, life: 1.8, size: .14 + Math.random() * .1, color: new THREE.Color('#ffc23a'), tile: T.fish, sway: .5, fadeIn: .2 });
}

/* ---------- thumbnails ---------- */
function thumbScene() {
  if (V.trend) return true;
  const c = document.createElement('canvas'); c.width = c.height = 200;
  try { V.trend = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); } catch (e) { return false; }
  V.trend.outputColorSpace = THREE.SRGBColorSpace; V.trend.toneMapping = THREE.NeutralToneMapping; V.trend.setSize(200, 200, false);
  V.tscene = new THREE.Scene(); V.tscene.add(new THREE.HemisphereLight('#ffffff', '#d8b8d0', 2.1)); const d = new THREE.DirectionalLight('#fff', 2.2); d.position.set(2, 3, 4); V.tscene.add(d);
  V.tcam = new THREE.PerspectiveCamera(30, 1, .05, 30); return true;
}
function thumbNext() {
  const id = V.tq.shift(); if (!id || V.thumbs.has(id) || !thumbScene()) return;
  const st = setOf(id); let it = st || itemOf(id), l = cleanLook(V.ctx.look());
  if (st) l = cleanLook(setLook(l, st)); else { for (const k of SLOT_KEYS) l[k] = 0; l[it.k] = it.i; }
  if (!st && it.k !== 'pc' && l.hs < 8) l.hs = 8; // plain head so the item stands out
  const av = makeAvatar(l, { shells: 10, lowShells: 10 }); CTX.pose = 2; av.anim(0, .016); CTX.pose = null; av.g.rotation.y = it.k === 'pb' ? .35 : it.k === 'pr' ? -.55 : -.3; V.tscene.add(av.g);
  const [y, d] = st ? [.98, 4.5] : it.cam || FRAME[it.k]; V.tcam.position.set(0, y + (it.k === 'ps' ? .55 : .12), d); V.tcam.lookAt(0, y, 0);
  V.trend.render(V.tscene, V.tcam); const url = V.trend.domElement.toDataURL('image/png');
  V.tscene.remove(av.g); dispose(av.g); V.thumbs.set(id, url);
  document.querySelectorAll(`#wv [data-id="${id}"] img`).forEach(im => { im.src = url; im.classList.add('in'); });
}

// a bigger picture of one item for the Kitty Gacha card (scooters on their own, clothes on a plain kitty)
export function itemThumb(id, look, size = 360, view = null) { // view: { y, d, ry } for a closer or different angle
  const it = itemOf(id); if (!it || !thumbScene()) return null;
  let obj, y, d;
  try {
    V.trend.setSize(size, size, false);
    if (it.ride) { const sc = makeScooter(it.i); for (let i = 0; i < 40; i++) sc.update(.033, 2 - (39 - i) * .033, 0); obj = sc.g; obj.position.set(0, 0, 0); obj.rotation.set(0, -.75, 0); [y, d] = it.cam || [.6, 3.4]; if (view) { y = view.y; d = view.d; obj.rotation.y = view.ry; } }
    else {
      const l = cleanLook(look); for (const k of SLOT_KEYS) l[k] = 0; l[it.k] = it.i; if (it.k !== 'pc' && l.hs < 8) l.hs = 8;
      const av = makeAvatar(l, { shells: 14, lowShells: 14 }); CTX.pose = 2; av.anim(0, .016); CTX.pose = null; obj = av.g; obj.rotation.y = it.cam && it.cam[2] !== undefined ? it.cam[2] : it.k === 'pb' ? .35 : it.k === 'pr' ? -.55 : -.3; [y, d] = it.cam || FRAME[it.k]; if (view) { y = view.y; d = view.d; obj.rotation.y = view.ry; }
    }
    V.tscene.add(obj); V.tcam.position.set(0, y + (it.k === 'ps' ? .55 : .12), d); V.tcam.lookAt(0, y, 0);
    V.trend.render(V.tscene, V.tcam); return V.trend.domElement.toDataURL('image/png');
  } catch (e) { console.warn('gacha picture', e); return null; }
  finally { if (obj) { V.tscene.remove(obj); dispose(obj); } if (V.trend) V.trend.setSize(200, 200, false); }
}
// a head-and-shoulders picture of any player's kitty (their look as saved on their profile), for the leaderboard
export function faceThumb(look, size = 128, all = false) { // all: a step back, with the ears and the whole hat
  if (!thumbScene()) return null; let obj;
  try {
    V.trend.setSize(size, size, false);
    const av = makeAvatar(cleanLook(look), { shells: 12, lowShells: 12 }); CTX.pose = 2; av.anim(0, .016); CTX.pose = null; obj = av.g; obj.rotation.y = -.22;
    V.tscene.add(obj); const y = FACE[0] + (all ? .16 : 0); V.tcam.position.set(0, y + .1, FACE[1] * (all ? 1.42 : 1)); V.tcam.lookAt(0, y, 0);
    V.trend.render(V.tscene, V.tcam); return V.trend.domElement.toDataURL('image/png');
  } catch (e) { console.warn('face picture', e); return null; }
  finally { if (obj) { V.tscene.remove(obj); dispose(obj); } if (V.trend) V.trend.setSize(200, 200, false); }
}
const FACE = [1.2, 2.05];
// let the picture renderer go when the shop isn't using it
export function thumbFree() { if (V.open || !V.trend) return; V.trend.dispose(); V.trend.forceContextLoss(); V.trend = null; V.tscene = null; }

/* ---------- UI ---------- */
const fishSvg = () => V.ctx.coin('#ffd76a', 'fish');
// days left on a daily-reward item you are borrowing (0 = you own it for good, or not at all)
const tmpDays = id => (V.ctx.temp && V.ctx.temp(id)) || 0;
const tmpTxt = d => `${d} day${d > 1 ? 's' : ''} left`;
function balance() { const t = V.ctx.tokens(); $('#wvBal').innerHTML = `${fishSvg()}<b>${t === Infinity ? '∞' : t.toLocaleString()}</b>${V.ctx.tester && V.ctx.tester() ? '<i class="wvtest">Tester</i>' : ''}`; }
function tabs() {
  $('#wvTabs').innerHTML = `<button role="tab" class="sets" data-tab="set" aria-selected="${V.tab === 'set'}"><span aria-hidden="true">${ICON.set}</span>Sets</button>` + SLOTS.map(s => `<button role="tab" data-tab="${s.k}" aria-selected="${V.tab === s.k}"><span aria-hidden="true">${SLOT_ICON[s.k]}</span>${esc(s.name)}</button>`).join('') + `<button role="tab" class="ride" data-tab="rs" aria-selected="${V.tab === 'rs'}"><span aria-hidden="true">${SCOOTER_SVG}</span>Rides</button><button role="tab" class="getf" data-tab="fish" aria-selected="${V.tab === 'fish'}"><span aria-hidden="true">${fishSvg()}</span>Get Fish</button>`;
  $('#wvTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) setTab(b.dataset.tab); };
}
// what is on the shelf: your gacha prizes first (they are never sold, so nobody else sees them here), then the new arrivals, then the rest
const shelf = t => { const L = ITEMS[t], w = i => L[i].gacha ? 0 : L[i].fresh ? 1 : 2; return L.map((_, i) => i).filter(i => !L[i].gacha || V.ctx.owns(itemId(t, i + 1))).sort((a, b) => w(a) - w(b) || a - b); };
const newB = it => it.gacha ? '<i class="nwb g">Gacha</i> ' : it.fresh ? '<i class="nwb">New</i> ' : '';
function setTab(t) {
  if (t !== V.tab) listTop(); V.tab = t; V.arm = 0; V.gift = null;
  document.querySelectorAll('#wvTabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  if (t === 'fish') { V.sel = null; packs(); buildPreview(); detail(); return; }
  if (t === 'rs') { rides(); return; }
  if (t === 'set') { sets(); return; }
  const look = V.ctx.look();
  // jump to what you are wearing in this slot, else the first item
  const cur = look[t] | 0, list = shelf(t); V.sel = itemOf(itemId(t, cur || list[0] + 1));
  $('#wvGrid').className = 'wvgrid';
  $('#wvGrid').innerHTML = list.map(i => { const it = ITEMS[t][i];
    const id = itemId(t, i + 1), own = V.ctx.owns(id), wear = cur === i + 1, price = itemOf(id).price, pm = itemOf(id).premium, th = V.thumbs.get(id);
    return `<button class="wvc${it.fx ? ' fx' : ''}${pm ? ' prem' : ''}" data-id="${id}" aria-pressed="${V.sel && V.sel.id === id}">
      <span class="th"><img alt="" ${th ? `src="${th}" class="in"` : ''}>${it.fx ? `<i class="fxb${pm ? ' prem' : ''}" title="${esc(FX_NAMES[it.fx])}">${FX_EMOJI[it.fx]} ${pm ? 'Premium' : 'Effect'}</i>` : ''}${ssB(it)}${wear ? '<i class="st wear">Wearing</i>' : own ? `<i class="st own">${tmpDays(id) ? 'Borrowed' : 'Owned'}</i>` : ''}</span>
      <b>${newB(it)}${esc(it.name)}</b>${own ? (tmpDays(id) ? `<small class="ok tmp">${tmpTxt(tmpDays(id))}</small>` : '<small class="ok">In your wardrobe</small>') : prOr(it, price)}</button>`;
  }).join('');
  $('#wvGrid').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; select(b.dataset.id); };
  V.tq = list.map(i => itemId(t, i + 1)).filter(id => !V.thumbs.has(id));
  buildPreview(); detail();
}
function select(id) {
  $('#wvDet').classList.remove('more');
  V.sel = itemOf(id); V.arm = 0; V.gift = null; V.zoom = true;
  document.querySelectorAll('#wvGrid [data-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id));
  buildPreview(); detail(); V.ctx.sfx('pick');
}
// phones: the kitty stays at the top and the buttons at the bottom while the list scrolls; a new tab starts from its first item
const phone = () => getComputedStyle($('.wvw')).display === 'flex';
$('#wvDet').addEventListener('click', e => { if (e.target.closest('#wvDet>p')) $('#wvDet').classList.toggle('more'); }); // tap the short text to read all of it
function listTop() { const w = $('#wv'), h = $('.wvh').offsetHeight; if (phone() && w.scrollTop > h) w.scrollTop = h; }
/* ---------- Sets: a whole outfit of one series, to wear in one tap ---------- */
// what of a set you have, what you are wearing, and what the rest costs
function setInfo(st) {
  const look = V.ctx.look(), its = st.ids.map(itemOf), have = its.filter(it => V.ctx.owns(it.id)), miss = its.filter(it => !V.ctx.owns(it.id));
  return { its, have, miss, full: !miss.length, on: have.length > 0 && have.every(it => (look[it.k] | 0) === it.i), cost: miss.reduce((a, it) => a + it.price, 0), shut: miss.some(it => !seasonOpen(it)) };
}
function sets() {
  const cur = V.sel && V.sel.set ? V.sel.id : (SETS.find(s => { const q = setInfo(s); return q.full && q.on; }) || SETS[0]).id;
  V.sel = setOf(cur); V.zoom = false; $('#wvGrid').className = 'wvgrid sets';
  $('#wvGrid').innerHTML = SETS.map(s => {
    const q = setInfo(s), th = V.thumbs.get(s.id);
    return `<button class="wvc setc${s.premium ? ' fx prem' : ''}" data-id="${s.id}" aria-pressed="${s.id === cur}"><span class="th"><img alt="" ${th ? `src="${th}" class="in"` : ''}>${s.premium ? '<i class="fxb prem">✨ Premium</i>' : ''}${ssB(s)}${q.full && q.on ? '<i class="st wear">Wearing</i>' : q.full ? '<i class="st own">Complete</i>' : ''}</span>
      <b>${newB(s)}${s.icon} ${esc(s.name)}</b><small class="${q.full ? 'ok' : 'cnt'}">${q.full ? 'You have the whole set' : `${q.have.length} of ${q.its.length} pieces`}</small></button>`;
  }).join('');
  $('#wvGrid').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; V.sel = setOf(b.dataset.id); V.arm = 0; setMark(); V.ctx.sfx('pick'); };
  setMark();
}
function setMark() {
  document.querySelectorAll('#wvGrid [data-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === V.sel.id));
  // the pieces of the set you are looking at first, then the other sets
  V.tq = [...V.sel.ids, V.sel.id, ...SETS.map(s => s.id)].filter((id, i, a) => !V.thumbs.has(id) && a.indexOf(id) === i);
  buildPreview(); detail();
}
function setDetail(st) {
  const el = $('#wvDet'), q = setInfo(st), bal = V.ctx.tokens(), short = q.cost - bal, n = q.miss.length, look = V.ctx.look();
  const wearB = !q.have.length ? '' : q.on ? '<button class="ghost light" id="wvOff">Take it off</button>' : `<button class="pri" id="wvWear">${q.full ? 'Wear the set' : `Wear my ${q.have.length} piece${q.have.length > 1 ? 's' : ''}`}</button>`;
  const what = q.have.length ? `the other ${n}` : 'the whole set', price = `${fishSvg()}${q.cost.toLocaleString()}`;
  const buyB = !n ? '' : q.shut ? `<button class="pri" disabled>${esc(SEASONS[st.season].back)}</button>` : short > 0 ? `<button class="pri" disabled>${price}</button><button class="ghost light" id="wvMore">Need ${short.toLocaleString()} more fish</button>`
    : `<button class="pri" id="wvBuy">${V.arm ? `Spend ${q.cost.toLocaleString()} fish?` : `Get ${what} ${price}`}</button>${V.arm ? '<button class="ghost light" id="wvNo">Not yet</button>' : ''}`;
  const rd = st.goes && itemOf(st.goes);
  el.innerHTML = `<div class="dh"><h3>${st.icon} ${esc(st.name)}</h3><span class="fxtag${q.full ? '' : ' plain'}">${q.full ? 'Complete!' : `${q.have.length} of ${q.its.length}`}</span></div><p>${esc(st.desc)}</p>${seasonNote(st)}<div class="acts sa">${wearB}${buyB}</div>
    <div class="wvset" role="group" aria-label="Pieces in this set">${q.its.map(it => { const own = V.ctx.owns(it.id), on = (look[it.k] | 0) === it.i, th = V.thumbs.get(it.id); return `<button data-id="${it.id}" class="${own ? 'own' : ''}" aria-label="${esc(it.name)}, ${own ? on ? 'wearing' : 'yours' : it.price + ' fish'}"><span class="th"><img alt="" ${th ? `src="${th}" class="in"` : ''}>${own ? `<i>${on ? '★' : '✓'}</i>` : ''}</span><b>${esc(it.name)}</b></button>`; }).join('')}</div>
    ${rd ? `<button class="wvridel" id="wvRd"><span aria-hidden="true">${scooterSvg(rd.i)}</span><span>Goes with the <b>${esc(rd.name)}</b> ride${V.ctx.owns(rd.id) ? ' (yours!)' : ''}</span></button>` : ''}
    <p class="wvnote">Tap a piece to see it on its own${n && !q.shut ? ', or to buy just that one' : ''}.</p>`;
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  el.querySelectorAll('.wvset [data-id]').forEach(b => { b.onclick = () => { const it = itemOf(b.dataset.id); setTab(it.k); select(it.id); const c = document.querySelector(`#wvTabs [data-tab="${it.k}"]`); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); }; });
  on('#wvRd', () => { V.sel = rd; setTab('rs'); const c = document.querySelector('#wvTabs [data-tab="rs"]'); if (c) c.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  // the full set replaces everything you have on; a few pieces go on over your own clothes
  const put = () => { const p = {}; if (setInfo(st).full) for (const k of SLOT_KEYS) p[k] = 0; for (const it of setInfo(st).have) p[it.k] = it.i; V.ctx.wearAll(p); };
  on('#wvWear', () => { put(); V.ctx.sfx('pop'); if (q.full) celebrate(); refresh(); });
  on('#wvOff', () => { const p = {}; for (const it of q.have) p[it.k] = 0; V.ctx.wearAll(p); V.ctx.sfx('drop'); refresh(); });
  on('#wvMore', () => setTab('fish'));
  on('#wvNo', () => { V.arm = 0; detail(); });
  on('#wvBuy', () => {
    if (!V.arm) { V.arm = 1; detail(); $('#wvBuy') && $('#wvBuy').focus(); return; }
    V.arm = 0; for (const it of q.miss) { const r = V.ctx.buy(it); if (!r.ok) { V.ctx.toast(esc(r.msg || 'Could not buy that.')); refresh(); return; } }
    put(); V.ctx.sfx('buy'); celebrate(); refresh();
    V.ctx.toast(`<b>${esc(st.name)}</b> is complete! You are wearing the whole set now.`);
  });
}
function rides() {
  // keep the scooter you were looking at; else the one you ride, else the first
  let cur = V.sel && V.sel.ride ? V.sel.id : (V.ctx.riding && V.ctx.riding()) || 'rs1'; if (!itemOf(cur) || itemOf(cur).gacha) cur = 'rs1'; if (!(V.sel && V.sel.ride) && !(V.ctx.riding && V.ctx.riding())) cur = itemId('rs', shelf('rs')[0] + 1); // gacha-only rides aren't sold here
  V.sel = itemOf(cur); V.zoom = false; $('#wvGrid').className = 'wvgrid';
  $('#wvGrid').innerHTML = shelf('rs').map(i => { const it = ITEMS.rs[i]; if (it.gacha) return ''; const id = itemId('rs', i + 1), own = V.ctx.owns(id); return `<button class="wvc fx ridec${it.premium ? ' prem' : ''}" data-id="${id}" aria-pressed="${id === cur}"><span class="th">${scooterSvg(i + 1)}${it.season ? '' : `<i class="fxb${it.premium ? ' prem' : ''}">${it.premium ? '✨ ' : ''}${esc(it.vibe)}</i>`}${ssB(it)}${own ? `<i class="st own">${tmpDays(id) ? 'Borrowed' : 'Owned'}</i>` : ''}</span><b>${newB(it)}${esc(it.name)}</b>${own ? (tmpDays(id) ? `<small class="ok tmp">${tmpTxt(tmpDays(id))}</small>` : '<small class="ok">In your garage</small>') : prOr(it, it.price)}</button>`; }).join('');
  $('#wvGrid').onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; select(b.dataset.id); V.zoom = false; };
  V.tq = []; buildPreview(); detail();
}
function rideDetail(it) {
  const el = $('#wvDet'), own = V.ctx.owns(it.id), bal = V.ctx.tokens(), short = it.price - bal, riding = V.ctx.riding && V.ctx.riding(), td = tmpDays(it.id);
  let acts;
  const shut = !own && !seasonOpen(it);
  if (shut) acts = offB(it);
  else if (own) acts = (riding === it.id ? `<button class="ghost light" id="wvOff">Hop off</button>` : `<button class="pri" id="wvRide">${riding ? 'Switch to this one' : 'Ride it now'}</button>`) + (td ? keepB(it, short) : '');
  else if (short > 0) acts = `<button class="pri" disabled>${fishSvg()}${it.price.toLocaleString()}</button><button class="ghost light" id="wvMore">Need ${short.toLocaleString()} more fish</button>`;
  else acts = `<button class="pri" id="wvBuy">${V.arm ? `Spend ${it.price.toLocaleString()} fish?` : `Buy ${fishSvg()}${it.price.toLocaleString()}`}</button>${V.arm ? '<button class="ghost light" id="wvNo">Not yet</button>' : ''}`;
  const giftB = V.arm || td || shut ? '' : own ? `<button class="ghost light" id="wvGift">${ICON.gift}Give it away</button>` : short > 0 || !seasonOpen(it) ? '' : `<button class="ghost light" id="wvGift">${ICON.gift}Buy as a gift</button>`;
  el.innerHTML = `<div class="dh"><h3>${esc(it.name)}</h3><span class="fxtag">${esc(it.tag)} · RGB lights and fireworks</span></div><p>${esc(it.desc)}</p>${seasonNote(it)}
    <p class="wvnote">${td ? `${tmpNote(td)} ` : ''}${own ? 'Tap the scooter button (or press R) in the world to hop on and off. Ride to the edge of the map and follow the road signs to reach the next part of Singapore, or open the big map and pick where to drive.' : 'More than three times faster than walking. Everyone in the world sees which scooter you ride.'}</p>
    <div class="acts">${acts}${giftB}</div>`;
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('#wvRide', () => { V.ctx.ride(true, it.id); closeVault(); });
  on('#wvOff', () => { V.ctx.ride(false); detail(); });
  on('#wvMore', () => setTab('fish'));
  on('#wvNo', () => { V.arm = 0; detail(); });
  on('#wvGift', () => { if (!V.ctx.signedIn()) { if (V.ctx.bind) V.ctx.bind('gift'); else V.ctx.toast('Sign in to send gifts to other players.'); return; } const G = V.gift = { buy: !own, to: null, busy: false, msg: '' }; detail(); if (V.ctx.refreshFriends) Promise.resolve(V.ctx.refreshFriends()).then(() => { if (V.gift === G && !G.to && !G.busy) detail(); }); });
  on('#wvBuy', () => {
    if (!V.arm) { V.arm = 1; detail(); $('#wvBuy') && $('#wvBuy').focus(); return; }
    V.arm = 0; const r = V.ctx.buy(it); if (!r.ok) { V.ctx.toast(esc(r.msg || 'Could not buy that.')); detail(); return; }
    V.ctx.sfx('buy'); celebrate(); balance(); rides();
    V.ctx.toast(td ? `<b>${esc(it.name)}</b> is yours forever now!` : `<b>${esc(it.name)}</b> is yours! Tap <b>Ride it now</b>, or the scooter button any time.`);
  });
}
// Christmas-only (seasonal) items: a badge on the card; out of season they can't be bought or gift-bought
const ssB = it => it.season && SEASONS[it.season] ? `<i class="ssb">${esc(SEASONS[it.season].badge)}</i>` : '';
const prOr = (it, price) => it.season && !seasonOpen(it) ? `<small class="pr off">${esc(SEASONS[it.season].back)}</small>` : `<small class="pr">${fishSvg()}${price.toLocaleString()}</small>`;
const seasonNote = it => !it.season || !SEASONS[it.season] ? '' : seasonOpen(it) ? `<p class="wvnote ss">${esc(SEASONS[it.season].badge)}: on sale now, until the end of December. Grab it before it goes!</p>` : `<p class="wvnote ss">${esc(SEASONS[it.season].badge)}. ${esc(SEASONS[it.season].back)}!</p>`;
const offB = it => `<button class="pri" disabled>${esc(SEASONS[it.season].back)}</button>`;
// borrowed from the daily reward: buy it to keep it after the 30 days
const tmpNote = d => `From the daily reward: it goes back in ${tmpTxt(d).replace(' left', '')}.`;
const keepB = (it, short) => short > 0 ? `<button class="ghost light" disabled>Keep forever: ${fishSvg()}${it.price.toLocaleString()}</button>` : `<button class="ghost light" id="wvBuy">${V.arm ? `Spend ${it.price.toLocaleString()} fish?` : `Keep forever ${fishSvg()}${it.price.toLocaleString()}`}</button>${V.arm ? '<button class="ghost light" id="wvNo">Not yet</button>' : ''}`;
function detail() {
  const el = $('#wvDet');
  if (V.sel && V.sel.set) return setDetail(V.sel);
  if (V.sel && V.sel.ride && !V.gift) return rideDetail(V.sel);
  if (!V.sel) { el.innerHTML = V.tab === 'fish' ? `<h3>Top up golden fish</h3><p>Fish from escape rooms and fish you buy here spend the same way. Your rank only counts fish you earned in missions.</p>` : ''; return; }
  const it = V.sel, own = V.ctx.owns(it.id), wear = (V.ctx.look()[it.k] | 0) === it.i, bal = V.ctx.tokens(), short = it.price - bal, td = tmpDays(it.id);
  if (V.gift) return giftPanel(it);
  const shut = !own && !seasonOpen(it);
  const giftB = td ? '' : own ? `<button class="ghost light" id="wvGift">${ICON.gift}Give it away</button>` : short > 0 || shut ? '' : `<button class="ghost light" id="wvGift">${ICON.gift}Buy as a gift</button>`;
  let acts;
  if (shut) acts = offB(it);
  else if (wear) acts = `<button class="ghost light" id="wvOff">Take it off</button>` + (td ? keepB(it, short) : '');
  else if (own) acts = `<button class="pri" id="wvWear">Wear it</button>` + (td ? keepB(it, short) : '');
  else if (short > 0) acts = `<button class="pri" disabled>${fishSvg()}${it.price.toLocaleString()}</button><button class="ghost light" id="wvMore">Need ${short.toLocaleString()} more fish</button>`;
  else acts = `<button class="pri" id="wvBuy">${V.arm ? `Spend ${it.price.toLocaleString()} fish?` : `Buy ${fishSvg()}${it.price.toLocaleString()}`}</button>${V.arm ? '<button class="ghost light" id="wvNo">Not yet</button>' : ''}`;
  el.innerHTML = `<div class="dh"><h3>${esc(it.name)}</h3>${it.fx ? `<span class="fxtag">${FX_EMOJI[it.fx]} ${esc(FX_NAMES[it.fx])} follow you</span>` : `<span class="fxtag plain">${esc(SLOTS.find(s => s.k === it.k).name)}</span>`}</div>
    <p>${esc(it.desc)}</p>${seasonNote(it)}<p class="wvnote">${td ? `${tmpNote(td)} ` : ''}${own ? (wear ? 'You are wearing this. Everyone in the world can see it.' : (td ? 'Put it on any time until then.' : 'You own this. Put it on any time.')) : `Try it on: the kitty here is wearing it. ${it.premium ? 'Premium items have their own big effect and are ' + PRICE.premium : it.fx ? 'Effect items are ' + PRICE.fx : 'Clothes are ' + PRICE.plain} golden fish.`}</p>
    <div class="acts">${acts}${V.arm ? '' : giftB}</div>`;
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('#wvGift', () => { if (!V.ctx.signedIn()) { if (V.ctx.bind) V.ctx.bind('gift'); else V.ctx.toast('Sign in to send gifts to other players.'); return; } const G = V.gift = { buy: !own, to: null, busy: false, msg: '' }; detail(); if (V.ctx.refreshFriends) Promise.resolve(V.ctx.refreshFriends()).then(() => { if (V.gift === G && !G.to && !G.busy) detail(); }); });
  on('#wvWear', () => { V.ctx.wear(it.k, it.i); V.ctx.sfx('pop'); refresh(); });
  on('#wvOff', () => { V.ctx.wear(it.k, 0); V.ctx.sfx('drop'); refresh(); });
  on('#wvMore', () => setTab('fish'));
  on('#wvNo', () => { V.arm = 0; detail(); });
  on('#wvBuy', () => {
    if (!V.arm) { V.arm = 1; detail(); $('#wvBuy') && $('#wvBuy').focus(); return; }
    V.arm = 0; const r = V.ctx.buy(it); if (!r.ok) { V.ctx.toast(esc(r.msg || 'Could not buy that.')); detail(); return; }
    V.ctx.wear(it.k, it.i); V.ctx.sfx('buy'); celebrate(); refresh();
    V.ctx.toast(td ? `<b>${esc(it.name)}</b> is yours forever now!` : `<b>${esc(it.name)}</b> is yours! You are wearing it now.`);
  });
}
/* gift flow: pick a friend (or type a name), confirm, send */
function giftPanel(it) {
  const el = $('#wvDet'), G = V.gift, fr = (V.ctx.friends ? V.ctx.friends() : []).sort((a, b) => (b.on - a.on) || a.ign.localeCompare(b.ign));
  const what = G.buy ? `Buy <b>${esc(it.name)}</b> for ${fishSvg()}${it.price.toLocaleString()} and send it` : `Give your <b>${esc(it.name)}</b> away`;
  if (G.to) {
    el.innerHTML = `<div class="dh"><h3>${ICON.gift}Send a gift</h3></div><p>${what} to <b>${esc(G.to.ign)}</b>?</p>
      <p class="wvnote">${it.ride ? (G.buy ? 'You pay, they get it. It shows up in their garage next time they play.' : 'It leaves your garage and goes into theirs. You can buy it again later.') : (G.buy ? 'You pay, they get it. It shows up in their wardrobe next time they play.' : 'It leaves your wardrobe and goes into theirs. You can buy it again later.')}</p>
      ${G.msg ? `<p class="wvmsg">${esc(G.msg)}</p>` : ''}
      <div class="acts"><button class="pri" id="wvSend" ${G.busy ? 'disabled' : ''}>${G.busy ? 'Sending…' : `Send to ${esc(G.to.ign)}`}</button><button class="ghost light" id="wvBack">Back</button></div>`;
  } else {
    el.innerHTML = `<div class="dh"><h3>${ICON.gift}Who is it for?</h3></div><p>${what} to…</p>
      ${fr.length ? `<div class="wvfr">${fr.map((f, i) => `<button data-f="${i}"><i class="${f.on ? 'on' : ''}"></i>${esc(f.ign)}</button>`).join('')}</div>` : '<p class="wvnote">No friends yet. Type their in-game name instead.</p>'}
      <form class="wvname" id="wvName"><input id="wvIgn" maxlength="16" placeholder="Or type a player's name" autocomplete="off" aria-label="Player name"><button class="pri" ${G.busy ? 'disabled' : ''}>Next</button></form>
      ${G.msg ? `<p class="wvmsg">${esc(G.msg)}</p>` : ''}
      <div class="acts"><button class="ghost light" id="wvBack">Cancel</button></div>`;
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const f = fr[+b.dataset.f]; G.to = { uid: f.uid, ign: f.ign }; G.msg = ''; detail(); });
    $('#wvName').onsubmit = async e => {
      e.preventDefault(); const n = $('#wvIgn').value.trim(); if (!n || G.busy) return;
      G.busy = true; G.msg = ''; detail();
      const r = await V.ctx.findPlayer(n); if (V.gift !== G) return;
      G.busy = false;
      if (r.error) G.msg = r.error; else if (r.uid === V.ctx.uid()) G.msg = "That's you! Pick someone else."; else G.to = r;
      detail();
    };
  }
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('#wvBack', () => { if (G.to) { G.to = null; G.msg = ''; } else V.gift = null; detail(); });
  on('#wvSend', async () => {
    if (G.busy) return; G.busy = true; G.msg = ''; detail();
    const r = await V.ctx.sendGift(it, G.to, G.buy); if (V.gift !== G) return;
    G.busy = false;
    if (!r.ok) { G.msg = r.msg || 'The gift could not be sent.'; detail(); return; }
    V.gift = null; V.ctx.sfx('buy'); celebrate(); refresh();
    V.ctx.toast(`${ICON.gift} <b>${esc(it.name)}</b> is on its way to <b>${esc(G.to.ign)}</b>!`);
  });
}
function refresh() { balance(); if (V.tab === 'rs') { rides(); return; } if (V.tab === 'set') { V.arm = 0; sets(); return; } const keep = V.sel; setTab(V.tab); if (keep) { V.sel = keep; document.querySelectorAll('#wvGrid [data-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === keep.id)); buildPreview(); detail(); } }
// fish packs (and going ad-free), shared by the Wonder Vault's Fish tab and the quick shop on the fish counter
export function packsHtml(ctx) {
  if (PLAY && !playPays()) return '<p class="wvnote full">Fish packs aren\'t in the app yet. Escape rooms, races and the daily gift are the ways to get golden fish!</p>'; // no hint of another way to pay: Google Play's rule
  const cfg = !!(window.LOCKEDIN_CONFIG && window.LOCKEDIN_CONFIG.payments), signed = ctx.signedIn();
  const had = (ctx.packsBought && ctx.packsBought()) || [], fish = () => ctx.coin('#ffd76a', 'fish'), free = ctx.adFree && ctx.adFree();
  return PACKS.map(p => { const fb = !had.includes(p.id) ? firstFish(p) : 0; return `<div class="pack${fb ? ' fb' : ''}">${p.tag ? `<i class="ptag">${esc(p.tag)}</i>` : ''}${fb ? `<i class="pfirst">First buy +${p.first}%</i>` : ''}<div class="pile">${Array.from({ length: Math.min(9, 1 + p.art * 2) }, (_, i) => `<span style="--i:${i}">${fish()}</span>`).join('')}</div>
    <b>${(p.fish + fb).toLocaleString()} fish</b>${fb ? `<em class="pbonus"><s>${p.fish.toLocaleString()}</s> + ${fb.toLocaleString()} bonus</em>` : ''}<small>${(n => n ? `enough for ${n} outfit piece${n === 1 ? '' : 's'}` : 'a head start on your next outfit')(Math.floor((p.fish + fb) / PRICE.plain))}</small><button class="pri" data-pack="${p.id}">${cfg && !signed ? '🔒 ' : ''}${esc(PLAY ? playPrice(p.id) || 'Buy' : p.price)}</button></div>`; }).join('') +
    (ctx.adsOn && ctx.adsOn() ? `<div class="pack adfree${free ? ' own' : ''}"><div class="pile">${ICON.noads}</div><b>Ad-free</b><small>No ads, and ×2 fish after every escape is instant. Forever.</small><button class="pri" data-adfree ${free ? 'disabled' : ''}>${free ? 'You have it ✓' : ADFREE_PRICE}</button></div>` : '') +
    `<p class="wvnote full">${!cfg ? 'Cash top-ups are coming soon. Until then, escape rooms are the way to earn golden fish!' : signed ? (PLAY ? 'You pay with Google Play.' : 'Payments open in a secure Stripe checkout page.') + ' Fish arrive in your account once the payment goes through. By buying you agree to our <a href="legal.html#terms" target="_blank" rel="noopener">Terms</a> and <a href="legal.html#refunds" target="_blank" rel="noopener">Refund Policy</a>. Under 18? Ask a parent first.' : '🔒 <b>Guests can\'t buy fish.</b> <button class="linkb" data-bind>Bind your account</button> first (free, and everything you have now comes with you), so what you buy is never lost.'}</p>`;
}
export function packsClick(ctx, e) {
  if (e.target.closest('[data-bind]')) { if (ctx.bind) ctx.bind('buy'); return; }
  const b = e.target.closest('[data-pack],[data-adfree]'); if (!b || b.disabled) return;
  if (b.hasAttribute('data-adfree')) { ctx.buyAdFree(); return; }
  const cfg = !!(window.LOCKEDIN_CONFIG && window.LOCKEDIN_CONFIG.payments);
  if (!cfg) { ctx.toast('Cash top-ups are coming soon. Keep escaping rooms to earn golden fish!'); return; }
  if (!ctx.signedIn()) { if (ctx.bind) ctx.bind('buy'); else ctx.toast('Sign in first so the fish go to your account.'); return; }
  b.disabled = true; const t = b.textContent; b.textContent = 'Opening…';
  ctx.buyPack(b.dataset.pack).finally(() => { b.disabled = false; b.textContent = t; });
}
export const ADFREE_PRICE = 'S$2.00';
function packs() {
  $('#wvGrid').className = 'wvgrid packs';
  $('#wvGrid').innerHTML = packsHtml(V.ctx);
  $('#wvGrid').onclick = e => packsClick(V.ctx, e);
}
