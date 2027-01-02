// What you see out of an escape room's windows: a wrap-around picture of the real place the room is in, taken in the
// game's own world for that time and weather (tools/pano.js; the cinema hall is a Blender render), on a big curved
// screen round the room. Plus what is on and behind the glass: rain, drops, falling snow, frost and reflections.
import { THREE } from './core.js';

const PI = Math.PI;
let RNG = Math.random;
const rng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const r = (a, b) => a + RNG() * (b - a);
function grad(g, y0, y1, stops) { const gr = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); return gr; }
const SKY = { day: ['#7cc4f4', '#bfe3fb', '#eef8ff'], night: ['#18214d', '#33407a', '#5c5c92'], rain: ['#7d8899', '#a3adbb', '#c9d0da'], snow: ['#b9c6d8', '#dbe3ee', '#f3f6fa'] };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

const SPAN = 240, UP = .8, DOWN = -.62, RAD = 30, EYE = 1.35, VER = 2; // must match tools/pano.js; EYE = the height the horizon sits at
const LIFT = { sea: 2.8, hdb: 4.5, koiriver: 2.4, bay: 1.6 }; // rooms whose windows are high up: raise the picture so the water shows, not only sky
const NEWER = { cloudforest: 3, cloudroof: 3, supertrees: 3 }; // pictures drawn again later than the others
export const viewUrl = (key, cond) => `tex/views/${key}_${key === 'screen' ? 'day' : cond}.webp?v=${NEWER[key] || VER}`;
const WARM = new Map(); // fetched ahead (when the mission card opens), so the picture is there when the door shuts behind you
export function preloadView(key, cond) { if (!key) return; if (key === 'cloudforest') preloadView('cloudroof', cond); const u = viewUrl(key, cond); if (WARM.has(u)) return; const i = new Image(); i.src = u; WARM.set(u, i); if (WARM.size > 4) WARM.delete(WARM.keys().next().value); }
export function viewScreen(key, cond = 'day') {
  // straight sky or ground above and below the picture (its edge colours carry on)
  const N = 60, pos = [], uv = [], ix = [], rows = [[UP + 1.1, 1], [UP, 1], [DOWN, 0], [DOWN - .9, 0]];
  for (const [t, v] of rows) for (let i = 0; i <= N; i++) { const a = (i / N - .5) * SPAN * PI / 180; pos.push(Math.sin(a) * RAD, EYE + (LIFT[key] || 0) + t * RAD, -Math.cos(a) * RAD); uv.push(i / N, v); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const [c, g] = canvas(4, 64); g.fillStyle = key === 'screen' ? '#2a1428' : grad(g, 0, 64, SKY[cond] || SKY.day); g.fillRect(0, 0, 4, 64); // until the picture arrives: plain sky
  const t = new THREE.Texture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false }), m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData.noRay = 1;
  picture(t, mat, () => viewUrl(key, cond)); if (key === 'cloudforest') m.add(fallsMoving(cond)); return m;
}
// swap a stand-in for its picture once that has arrived (three more tries if the connection drops)
function picture(t, mat, url) {
  let gone = false; mat.addEventListener('dispose', () => { gone = true; t.dispose(); });
  const load = n => { const img = new Image(); img.src = url() + (n ? '&r=' + n : ''); (img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; })).then(() => { if (gone) return; t.dispose(); t.image = img; t.needsUpdate = true; }).catch(() => { if (!gone && n < 3) setTimeout(() => load(n + 1), 1500); }); };
  load(0);
}
const CACHE = {};
const soft = (g, x, y, rad, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.45, `rgba(255,255,255,${a * .8})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
// See-through drawings are kept as a solid grey picture that says how see-through each spot is (an alphaMap), with the
// colour beside it. A canvas that is itself see-through comes out with coloured dots on iPhones: Safari adds a little
// noise to canvases, and that noise grows where the paint is thin.
const maskCanvas = (w, h) => { const [c, g] = canvas(w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return [c, g]; };
const maskTexture = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// streaks (rain) or soft flakes (snow) that slide down behind the glass
export const fallColor = kind => kind === 'rain' ? '#e6f2ff' : '#ffffff';
export function fallTex(kind) {
  const id = 'fall' + kind; if (CACHE[id]) return CACHE[id];
  const [c, g] = maskCanvas(512, 512); RNG = rng(77);
  const wrap = (x, y, f) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) if (x + dx > -60 && x + dx < 572 && y + dy > -80 && y + dy < 592) f(x + dx, y + dy); }; // tiles without a seam
  if (kind === 'rain') for (let i = 0; i < 90; i++) { const l = r(40, 78), a = r(.18, .5), w = r(1.2, 2.4); wrap(r(0, 512), r(0, 512), (x, y) => { const gr = g.createLinearGradient(x, y, x - 7, y + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(255,255,255,${a})`); g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + l); g.stroke(); }); }
  else for (let i = 0; i < 70; i++) { const s = i < 8 ? r(9, 13) : r(3, 7), a = i < 8 ? .75 : r(.7, 1); wrap(r(0, 512), r(0, 512), (x, y) => soft(g, x, y, s, a)); }
  return (CACHE[id] = maskTexture(c));
}
// the pane itself: a soft diagonal shine; drops in the rain; frost creeping in from the corners in winter (a picture,
// tools/frost.py). Gives the parts of a material: colours and how see-through they are.
export function paneMaps(cond) {
  const id = 'pane' + cond; if (CACHE[id]) return CACHE[id];
  const k = cond === 'night' ? .5 : 1, drops = cond === 'rain';
  const draw = (g, mask) => { // the same drawing twice: how see-through (mask), and which colour
    const paint = (rgb, a) => mask ? `rgba(255,255,255,${a})` : `rgb(${rgb})`; RNG = rng(31);
    if (mask) for (const [x, w, a] of [[90, 90, .2], [205, 26, .16], [390, 50, .1]]) { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, `rgba(255,255,255,${a * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x + 120, 0); g.lineTo(x + 120 + w, 0); g.lineTo(x - 60 + w, 512); g.lineTo(x - 60, 512); g.fill(); }
    if (drops) for (let i = 0; i < 70; i++) { const x = r(8, 504), y = r(8, 490), s = r(2, 7);
      if (i % 7 === 0) { const gr = g.createLinearGradient(0, y - 90, 0, y); gr.addColorStop(0, paint('235,245,255', 0)); gr.addColorStop(1, paint('235,245,255', .3)); g.fillStyle = gr; g.fillRect(x - s * .5, y - 90, s, 90); }
      g.fillStyle = paint('70,90,120', .35); g.beginPath(); g.ellipse(x, y, s, s * 1.25, 0, 0, 7); g.fill(); g.fillStyle = paint('235,245,255', .55); g.beginPath(); g.ellipse(x, y + s * .3, s * .75, s * .8, 0, 0, 7); g.fill(); g.fillStyle = paint('255,255,255', 1); g.beginPath(); g.arc(x - s * .3, y - s * .5, s * .26, 0, 7); g.fill(); }
  };
  const [c, g] = maskCanvas(512, 512); draw(g, true); const out = { color: '#ffffff', alphaMap: new THREE.CanvasTexture(c) };
  if (cond === 'snow') { const i = new Image(), t = out.alphaMap; i.onload = () => { t.dispose(); t.image = i; t.needsUpdate = true; }; i.src = 'tex/views/frost.webp?v=1'; }
  if (drops) { const [c2, g2] = canvas(512, 512); g2.fillStyle = '#fff'; g2.fillRect(0, 0, 512, 512); draw(g2, false); out.map = new THREE.CanvasTexture(c2); out.map.colorSpace = THREE.SRGBColorSpace; }
  return (CACHE[id] = out);
}
// the Cloud Forest's waterfalls: light streaks running down over the still picture, only where the water is (falls.webp)
const FALLS = { u0: .4, u1: .64 }; // the part of the picture with water in it: must match tools/cloudforest-falls.py
function fallsMoving(cond) {
  const N = 16, pos = [], uv = [], ix = [], R = RAD - .3; for (const [t, v] of [[UP, 1], [DOWN, 0]]) for (let i = 0; i <= N; i++) { const a = (FALLS.u0 + (FALLS.u1 - FALLS.u0) * i / N - .5) * SPAN * PI / 180; pos.push(Math.sin(a) * R, EYE + t * R, -Math.cos(a) * R); uv.push(i / N, v); }
  for (let i = 0; i < N; i++) ix.push(i, i + N + 1, i + 1, i + 1, i + N + 1, i + N + 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  if (!CACHE.run) { const [c, g] = maskCanvas(512, 512); RNG = rng(9); for (let i = 0; i < 420; i++) { const x = r(0, 512), y = r(0, 512), l = r(60, 190), a = r(.12, .5), w = r(1, 2.6); for (const dy of [0, -512]) { const gr = g.createLinearGradient(0, y + dy, 0, y + dy + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.7, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y + dy, w, l); } } CACHE.run = maskTexture(c); }
  const t = CACHE.run.clone(), [mc] = maskCanvas(4, 4), mask = new THREE.Texture(mc); t.repeat.set(3, 1.6); t.needsUpdate = true; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: t, alphaMap: mask, color: { night: '#3f4f78', rain: '#525c66' }[cond] || '#5a6a74', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }), m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData.noRay = 1; m.renderOrder = -1;
  mat.addEventListener('dispose', () => t.dispose()); picture(mask, mat, () => 'tex/views/falls.webp?v=1'); m.onBeforeRender = () => { t.offset.y = performance.now() / 1000 * .55 % 1; };
  return m;
}
// the dome's glass roof: the big dome and the sky above it (a picture looking straight up, from the same drawing as the view)
export function roofMat(cond, w, d) {
  const [c, g] = canvas(4, 64); g.fillStyle = grad(g, 0, 64, (SKY[cond] || SKY.day).slice(0, 2)); g.fillRect(0, 0, 4, 64);
  const t = new THREE.Texture(c); t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(w / 9, d / 7.74); t.offset.set((1 - w / 9) / 2, (1 - d / 7.74) / 2); t.needsUpdate = true; // the picture covers 9 x 7.74 m, the largest room
  const mat = new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false }); picture(t, mat, () => viewUrl('cloudroof', cond)); return mat;
}
