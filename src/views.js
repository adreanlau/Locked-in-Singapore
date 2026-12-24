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
const LIFT = { sea: 2.8, hdb: 4.5 }; // rooms whose windows are high up: raise the picture so the water shows, not only sky
export const viewUrl = (key, cond) => `tex/views/${key}_${key === 'screen' ? 'day' : cond}.webp?v=${VER}`;
const WARM = new Map(); // fetched ahead (when the mission card opens), so the picture is there when the door shuts behind you
export function preloadView(key, cond) { if (!key) return; const u = viewUrl(key, cond); if (WARM.has(u)) return; const i = new Image(); i.src = u; WARM.set(u, i); if (WARM.size > 2) WARM.delete(WARM.keys().next().value); }
export function viewScreen(key, cond = 'day') {
  // straight sky or ground above and below the picture (its edge colours carry on)
  const N = 60, pos = [], uv = [], ix = [], rows = [[UP + 1.1, 1], [UP, 1], [DOWN, 0], [DOWN - .9, 0]];
  for (const [t, v] of rows) for (let i = 0; i <= N; i++) { const a = (i / N - .5) * SPAN * PI / 180; pos.push(Math.sin(a) * RAD, EYE + (LIFT[key] || 0) + t * RAD, -Math.cos(a) * RAD); uv.push(i / N, v); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const [c, g] = canvas(4, 64); g.fillStyle = key === 'screen' ? '#2a1428' : grad(g, 0, 64, SKY[cond] || SKY.day); g.fillRect(0, 0, 4, 64); // until the picture arrives: plain sky
  const t = new THREE.Texture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: t, fog: false, toneMapped: false }), m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData.noRay = 1;
  let gone = false; mat.addEventListener('dispose', () => { gone = true; });
  const load = n => { const img = new Image(); img.src = viewUrl(key, cond) + (n ? '&r=' + n : ''); (img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; })).then(() => { if (gone) return; t.dispose(); t.image = img; t.needsUpdate = true; }).catch(() => { if (!gone && n < 3) setTimeout(() => load(n + 1), 1500); }); };
  load(0); return m;
}
const CACHE = {};
const soft = (g, x, y, rad, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.45, `rgba(255,255,255,${a * .8})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill(); };
// streaks (rain) or soft flakes (snow) that slide down behind the glass
export function fallTex(kind) {
  const id = 'fall' + kind; if (CACHE[id]) return CACHE[id];
  const [c, g] = canvas(512, 512); RNG = rng(77);
  const wrap = (x, y, f) => { for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) if (x + dx > -60 && x + dx < 572 && y + dy > -80 && y + dy < 592) f(x + dx, y + dy); }; // tiles without a seam
  if (kind === 'rain') for (let i = 0; i < 90; i++) { const l = r(40, 78), a = r(.18, .5), w = r(1.2, 2.4); wrap(r(0, 512), r(0, 512), (x, y) => { const gr = g.createLinearGradient(x, y, x - 7, y + l); gr.addColorStop(0, 'rgba(230,242,255,0)'); gr.addColorStop(1, `rgba(230,242,255,${a})`); g.strokeStyle = gr; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + l); g.stroke(); }); }
  else for (let i = 0; i < 70; i++) { const s = i < 8 ? r(9, 13) : r(3, 7), a = i < 8 ? .75 : r(.7, 1); wrap(r(0, 512), r(0, 512), (x, y) => soft(g, x, y, s, a)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (CACHE[id] = t);
}
// the pane itself: a soft diagonal shine; drops in the rain; frost creeping in from the corners in winter
export function paneTex(cond) {
  const id = 'pane' + cond; if (CACHE[id]) return CACHE[id];
  const [c, g] = canvas(512, 512); RNG = rng(31); const k = cond === 'night' ? .5 : 1;
  for (const [x, w, a] of [[90, 90, .2], [205, 26, .16], [390, 50, .1]]) { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, `rgba(255,255,255,${a * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x + 120, 0); g.lineTo(x + 120 + w, 0); g.lineTo(x - 60 + w, 512); g.lineTo(x - 60, 512); g.fill(); }
  if (cond === 'rain') for (let i = 0; i < 70; i++) { const x = r(8, 504), y = r(8, 490), s = r(2, 7);
    if (i % 7 === 0) { const gr = g.createLinearGradient(0, y - 90, 0, y); gr.addColorStop(0, 'rgba(235,245,255,0)'); gr.addColorStop(1, 'rgba(235,245,255,.3)'); g.fillStyle = gr; g.fillRect(x - s * .5, y - 90, s, 90); }
    g.fillStyle = 'rgba(70,90,120,.35)'; g.beginPath(); g.ellipse(x, y, s, s * 1.25, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(235,245,255,.55)'; g.beginPath(); g.ellipse(x, y + s * .3, s * .75, s * .8, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * .3, y - s * .5, s * .26, 0, 7); g.fill(); }
  if (cond === 'snow') { for (const [x, y] of [[0, 512], [512, 512], [0, 0], [512, 0]]) { const R = y ? 250 : 130, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(.4, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 9; i++) { const a = Math.atan2(256 - y, 256 - x) + r(-.75, .75), L = R * r(.4, .8); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); for (let q = .3; q < 1; q += .14) for (const sd of [-1, 1]) { const px = x + Math.cos(a) * L * q, py = y + Math.sin(a) * L * q, l = L * .16 * (1.1 - q); g.moveTo(px, py); g.lineTo(px + Math.cos(a + sd * .9) * l, py + Math.sin(a + sd * .9) * l); } g.stroke(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (CACHE[id] = t);
}
// the dome's glass roof: sky through a white steel grid
export function ceilTex(cond = 'day') {
  const id = 'ceil' + cond; if (CACHE[id]) return CACHE[id];
  const [c, g] = canvas(256, 256);
  g.fillStyle = grad(g, 0, 256, (SKY[cond] || SKY.day).slice(0, 2)); g.fillRect(0, 0, 256, 256);
  if (cond !== 'night') { g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(90, 120, 70, 26, 0, 0, 7); g.fill(); }
  g.strokeStyle = cond === 'night' ? '#8a90b0' : '#f8faf8'; g.lineWidth = 10; g.strokeRect(0, 0, 256, 256); g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 256); g.moveTo(256, 0); g.lineTo(0, 256); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (CACHE[id] = t);
}
