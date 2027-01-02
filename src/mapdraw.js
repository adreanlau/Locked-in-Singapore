// The maps (corner minimap and the big map): a real street map of the zone — grass, water, sand, footpaths,
// roads with lane lines, buildings — and a route that follows the paths to where you want to go.
// Drawing functions work in world metres: the caller sets the canvas transform (k = pixels per metre).
import { blockedW } from './world.js';
import { carBlocks } from './cars.js';

export const MC = {
  grass: '#c4e8b0', tarmac: '#c9c6cf', plaza: '#f6e6d6', water: '#8fd0f2', waterEdge: '#6cb8e4', sand: '#f4e2b4',
  path: '#fbf3e6', pathEdge: '#e3d3bd', deck: '#dcb98f', road: '#8d919c', roadEdge: '#ffffff', roadLine: '#ffe27a',
  bld: '#f6bcd0', bldEdge: '#d88aa8', route: '#ff9d1f', routeEdge: '#ffffff'
};

function rectPath(g, p) { g.save(); g.translate(p.x, p.z); g.rotate(-(p.ry || 0)); g.beginPath(); g.rect(-p.w / 2, -p.d / 2, p.w, p.d); g.restore(); }

export function drawLayers(g, Z, k) {
  const b = Z.bounds, px = 1 / k; // px = one screen pixel in metres
  g.fillStyle = Z.groundKind === 'tarmac' ? MC.tarmac : Z.groundKind === 'path' ? MC.plaza : MC.grass;
  g.fillRect(b[0] - 400, b[2] - 400, b[1] - b[0] + 800, b[3] - b[2] + 800);
  // water with a darker shore line
  for (const w of Z.wet || []) { g.fillStyle = MC.water; g.fillRect(w[0], w[2], w[1] - w[0], w[3] - w[2]); g.strokeStyle = MC.waterEdge; g.lineWidth = 2 * px; g.strokeRect(w[0], w[2], w[1] - w[0], w[3] - w[2]); }
  const outline = s => { g.beginPath(); s.pts.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath(); }; for (const s of Z.shapes || []) { outline(s); g.fillStyle = s.kind === 'water' ? MC.water : '#dcc4f2'; g.fill(); g.strokeStyle = s.kind === 'water' ? MC.waterEdge : '#b79ae0'; g.lineWidth = 1.8 * px; g.stroke(); }
  const P = Z.paths || [], D = Z.discs || [];
  for (const p of P) if (p.kind === 'sand' || p.kind === 'grass') { g.fillStyle = p.kind === 'sand' ? MC.sand : MC.grass; rectPath(g, p); g.fill(); }
  // footpaths and plazas: light paving with a soft edge
  g.lineWidth = 1.6 * px; g.strokeStyle = MC.pathEdge;
  for (const d of D) if (d.kind !== 'road') { g.fillStyle = MC.path; g.beginPath(); g.arc(d.x, d.z, d.r, 0, 7); g.fill(); g.stroke(); }
  for (const p of P) if (p.kind === 'path') { g.fillStyle = MC.path; rectPath(g, p); g.fill(); g.stroke(); }
  for (const p of P) if (p.kind === 'deck') { g.fillStyle = MC.deck; rectPath(g, p); g.fill(); }
  // roads: white kerbs, grey tarmac, a dashed yellow centre line
  for (const p of P) if (p.kind === 'lot') { g.fillStyle = MC.road; rectPath(g, p); g.fill(); }
  const roads = P.filter(p => p.kind === 'road');
  for (const p of roads) { g.fillStyle = MC.roadEdge; g.save(); g.translate(p.x, p.z); g.rotate(-(p.ry || 0)); g.fillRect(-p.w / 2 - 2.5 * px, -p.d / 2, p.w + 5 * px, p.d); g.restore(); }
  for (const p of roads) { g.fillStyle = MC.road; rectPath(g, p); g.fill(); }
  g.strokeStyle = MC.roadLine; g.lineWidth = Math.max(.35, 1.6 * px); g.setLineDash([3, 3]);
  for (const p of roads) { g.save(); g.translate(p.x, p.z); g.rotate(-(p.ry || 0)); g.beginPath(); if (p.d >= p.w) { g.moveTo(0, -p.d / 2); g.lineTo(0, p.d / 2); } else { g.moveTo(-p.w / 2, 0); g.lineTo(p.w / 2, 0); } g.stroke(); g.restore(); }
  g.setLineDash([]);
  // buildings and walls
  g.fillStyle = MC.bld; g.strokeStyle = MC.bldEdge; g.lineWidth = 1.5 * px;
  for (const q of Z.boxes) {
    if (q.x1 - q.x0 > 90 || q.z1 - q.z0 > 90) continue;
    g.beginPath();
    if (q.o) { const o = q.o; g.save(); g.translate(o.x, o.z); g.transform(o.c, -o.s, o.s, o.c, 0, 0); g.rect(-o.hw, -o.hd, o.hw * 2, o.hd * 2); g.restore(); }
    else g.rect(q.x0, q.z0, q.x1 - q.x0, q.z1 - q.z0);
    g.fill(); g.stroke();
  }
  for (const c of Z.circs) { if (c.r < 1.5) continue; g.beginPath(); g.arc(c.x, c.z, c.r, 0, 7); g.fill(); g.stroke(); }
}

/* ---------- the picture maps: each zone drawn from above in the game's own world (tools/mapshot.js) ---------- */
export const MAP_PAD = 60; // metres shown past the zone's bounds on every side (must match the tool)
const PICS = {}, VER = 3;
// kind 'map' leans buildings back so you see their fronts (big map); 'top' is straight down (the turning minimap)
export function mapPic(zone, kind = 'map') {
  const k = kind + '_' + zone; let p = PICS[k];
  if (!p) { p = PICS[k] = { ok: false, img: new Image() }; p.img.onload = () => { p.ok = true; }; p.img.onerror = () => { setTimeout(() => { delete PICS[k]; }, 4000); }; p.img.src = `tex/maps/${k}.webp?v=${VER}`; }
  return p.ok ? p.img : null;
}
// paints the picture in world metres; false while it is still loading (the caller draws the plain street map instead)
export function drawPic(g, Z, kind) {
  const im = mapPic(Z.id, kind); if (!im) return false; const b = Z.bounds, P = MAP_PAD;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, b[0] - P, b[2] - P, b[1] - b[0] + P * 2, b[3] - b[2] + P * 2); return true;
}

/* ---------- pins: little pictures in round badges, with a tail to the exact spot ---------- */
const INK = '#6e3b55', O = `stroke="${INK}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"`;
const GLYPH = {
  vault: `<path d="M4 12a8 7.5 0 0 1 16 0z" fill="#ffb3d0" ${O}/><path d="M5 12h14v8H5z" fill="#fff4e0" ${O}/><path d="M9.5 20v-4a2.5 2.5 0 0 1 5 0v4z" fill="#ff8fb8" ${O}/><path d="M12 1.2l1.8 2.2L12 5.8l-1.8-2.4z" fill="#ffd84a" ${O}/>`,
  fw: `<path d="M12 21v-6" fill="none" ${O}/><g fill="none" stroke-width="2.1" stroke-linecap="round"><path d="M12 9V3M12 9l4.5-4.5M12 9L7.5 4.5" stroke="#ff7ab0"/><path d="M12 9h6.5M12 9H5.5" stroke="#5ab8f0"/><path d="M12 9l4 4M12 9l-4 4" stroke="#f5b400"/></g><circle cx="12" cy="9" r="1.7" fill="#fff" ${O}/>`,
  wish: `<path d="M3 15h18l-2.2 5H5.2z" fill="#dfe8f5" ${O}/><path d="M4.5 15h15" stroke="#5ab8f0" stroke-width="2.4" stroke-linecap="round"/><path d="M12 14V6.5M12 6.5C9 3.5 6.5 6 6.5 9.5M12 6.5c3-3 5.5-.5 5.5 3" fill="none" stroke="#4fb4ee" stroke-width="2" stroke-linecap="round"/>`,
  treat: `<path d="M8 11.5L12 22l4-10.5z" fill="#ffcf8a" ${O}/><path d="M6.6 10.5a5.4 5.6 0 0 1 10.8 0q-1.4 2-2.8.4q-1.3 2-2.6 0q-1.3 2-2.6 0q-1.4 1.6-2.8-.4z" fill="#ff9cc4" ${O}/><circle cx="12" cy="3.8" r="1.6" fill="#ff4f6a" ${O}/>`,
  snowman: `<circle cx="12" cy="16" r="5.6" fill="#fff" ${O}/><circle cx="12" cy="7.4" r="4" fill="#fff" ${O}/><circle cx="10.6" cy="6.8" r=".7" fill="${INK}"/><circle cx="13.4" cy="6.8" r=".7" fill="${INK}"/><path d="M12 8l2.6.8L12 9.4z" fill="#ff9a3d"/><path d="M8.2 11.4q3.8 1.8 7.6 0" stroke="#ff5f8a" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  gacha: `<circle cx="12" cy="9.5" r="7.2" fill="#dff2ff" ${O}/><circle cx="9.4" cy="11.6" r="2.1" fill="#ff8fb8"/><circle cx="13.6" cy="12.4" r="2.1" fill="#ffd84a"/><circle cx="13.2" cy="8" r="2" fill="#9b7af0"/><path d="M6.5 15.5h11l1 6h-13z" fill="#ff6f9f" ${O}/><circle cx="12" cy="18.6" r="1.4" fill="#fff"/>`,
  slide: `<path d="M5 21V7h5v14M5 11h5M5 15h5" fill="none" stroke="#9b7af0" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 8c4 .5 4 10 10.500 11" fill="none" stroke="#ff7ab0" stroke-width="3" stroke-linecap="round"/>`,
  fish: `<path d="M8.5 12.5L2.500 7.500v10z" fill="#ff9cc4" ${O}/><ellipse cx="13.500" cy="12.500" rx="7.800" ry="6" fill="#ff7fb0" ${O}/><circle cx="16.800" cy="11" r="1.350" fill="${INK}"/><path d="M17 14.500q1.300 1 2.400 0" fill="none" ${O}/><circle cx="19.500" cy="4.200" r="2.500" fill="#c8f0ff" stroke="#5ab8f0" stroke-width="1.200"/>`,
  coaster: `<path d="M1.500 19C6 19 6 6.500 10.500 6.500S15 15 22.500 14" fill="none" stroke="#b18cf5" stroke-width="3.200" stroke-linecap="round"/><path d="M6 20v-4M11 20v-9M16 20v-4" fill="none" ${O}/><path d="M10 4.500l.4-3 2.300 1.500h1.800l2.300-1.500.4 3q.3 4.800-3.600 4.800T10 4.500z" fill="#fff4e4" ${O}/><circle cx="12.300" cy="5" r=".7" fill="#4a2c40"/><circle cx="15" cy="5" r=".7" fill="#4a2c40"/>`,
  wheel: `<path d="M8 21l4-9 4 9" fill="none" stroke="#b98ae0" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="11" r="7.200" fill="#fff0f7" stroke="#ff7fb0" stroke-width="1.800"/><path d="M12 4v14M5 11h14M7 6l10 10M17 6L7 16" stroke="#ffb0cc" stroke-width="1"/><circle cx="12" cy="3.600" r="2.200" fill="#ffd86a" ${O}/><circle cx="19.300" cy="11" r="2.200" fill="#8fd6f6" ${O}/><circle cx="4.700" cy="11" r="2.200" fill="#a6e8b4" ${O}/><circle cx="12" cy="11" r="2.600" fill="#ff8fbc" ${O}/>`,
  koi: `<path d="M3 12q6-7 13-1l5-4q-1.500 5 0 10l-5-4q-7 6-13-1z" fill="#ff9a5c" ${O}/><path d="M8 8.700q3-1 5 .6l-2 2.500q-2.500-.5-3-3.100z" fill="#fff"/><circle cx="6.500" cy="11.500" r="1" fill="#5b3550"/>`,
  kart: `<path d="M2.500 15.500q0-3.500 4-3.800h3l2.500-3h3.500l1.500 3q4.500.3 4.500 3.800v2h-19z" fill="#ff8fbc" ${O}/><circle cx="7" cy="17.800" r="3" fill="#5b4460" ${O}/><circle cx="17" cy="17.800" r="3" fill="#5b4460" ${O}/><circle cx="7" cy="17.800" r="1.100" fill="#ffd84a"/><circle cx="17" cy="17.800" r="1.100" fill="#ffd84a"/><path d="M10 5.500l-.4-3 2.200 1.300h1.900l2.200-1.300-.4 3q.6 3.700-2.800 3.700T10 5.500z" fill="#fff4e4" ${O}/>`,
  ski: `<path d="M1.500 20.500L9 7l4 6 2.500-3.500 7 11z" fill="#bcd6ff" ${O}/><path d="M9 7l2.700 4.100-1.500 1.200-1.400-1-1.900 1.500-.7-1.700z" fill="#fff"/><path d="M5 3.500l14 15.500q1.600 1.400 2.600-.6M19 3.500L5 19q-1.600 1.400-2.600-.6" fill="none" stroke="#ff5c96" stroke-width="2.200" stroke-linecap="round"/>`,
  lock: `<path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="${INK}" stroke-width="2.2"/><rect x="5" y="10.500" width="14" height="10.500" rx="3" fill="#ffe08a" ${O}/><circle cx="12" cy="14.800" r="1.700" fill="${INK}"/><path d="M12 15v3" stroke="${INK}" stroke-width="1.700" stroke-linecap="round"/>`,
  done: `<rect x="4" y="4" width="16" height="16" rx="8" fill="#8fe0a8" ${O}/><path d="M8 12.400l2.800 2.800L16.200 9.600" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`,
  gate: `<path d="M4.500 21V11a7.500 7.500 0 0 1 15 0v10h-4V11.500a3.500 3.500 0 0 0-7 0V21z" fill="#b9a3ff" ${O}/><path d="M8.500 21v-9.500a3.500 3.500 0 0 1 7 0V21z" fill="#c8f2ff"/>`
};
const GI = {}; const glyph = k => { if (!GI[k]) { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="72" height="72">${GLYPH[k]}</svg>`); GI[k] = i; } return GI[k]; };
for (const k in GLYPH) if (typeof Image !== 'undefined') glyph(k);
// a small round badge (mini map)
export function drawBadge(g, k, x, y, r) { g.fillStyle = '#fff'; g.strokeStyle = '#ff9cc4'; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); const im = glyph(k), q = r * .8; if (im.complete && im.naturalWidth) g.drawImage(im, x - q, y - q, q * 2, q * 2); }
// pins: [{ x, y (screen), icon, col, t (name), sub, pri }]. Badges are nudged apart, then names are placed wherever
// there is room next to their badge; a name that fits nowhere is left out until you zoom in. Fills in px, py.
export function drawPins(g, pins, W, H, block = []) {
  const R = 15, UP = 25;
  for (const p of pins) { p.px = p.x; p.py = p.y - UP; }
  for (let it = 0; it < 24; it++) for (let i = 0; i < pins.length; i++) { const a = pins[i];
    for (let j = i + 1; j < pins.length; j++) { const b = pins[j]; let dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy); if (d >= R * 2 + 3) continue; if (d < .01) { dx = 1; dy = .3; d = 1; } const m = (R * 2 + 3 - d) / 2; a.px -= dx / d * m; a.py -= dy / d * m; b.px += dx / d * m; b.py += dy / d * m; }
    a.px += (a.x - a.px) * .04; a.py += (a.y - UP - a.py) * .04; }
  const seen = pins.filter(p => p.px > -R && p.py > -R && p.px < W + R && p.py < H + R + UP);
  const boxes = [...block, ...seen.map(p => [p.px - R - 1, p.py - R - 1, p.px + R + 1, p.py + R + 1])];
  g.lineJoin = 'round';
  for (const p of [...seen].sort((a, b) => a.py - b.py)) {
    g.save(); g.shadowColor = 'rgba(70,30,60,.35)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = '#fff';
    const a = Math.atan2(p.y - p.py, p.x - p.px), l = Math.hypot(p.y - p.py, p.x - p.px), w = 6; // the tail
    if (l > R - 2) { g.beginPath(); g.moveTo(p.px + Math.cos(a + 1.57) * w, p.py + Math.sin(a + 1.57) * w); g.lineTo(p.x, p.y); g.lineTo(p.px + Math.cos(a - 1.57) * w, p.py + Math.sin(a - 1.57) * w); g.closePath(); g.fill(); }
    g.beginPath(); g.arc(p.px, p.py, R, 0, 7); g.fill(); g.restore();
    g.strokeStyle = p.col; g.lineWidth = 3; g.beginPath(); g.arc(p.px, p.py, R - 2, 0, 7); g.stroke();
    const im = glyph(p.icon); if (im.complete && im.naturalWidth) g.drawImage(im, p.px - 9, p.py - 9, 18, 18);
  }
  const hit = r => r[0] < 3 || r[2] > W - 3 || r[1] < 3 || r[3] > H - 3 || boxes.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  g.textBaseline = 'middle';
  for (const p of [...seen].sort((a, b) => a.pri - b.pri)) {
    if (!p.t) continue; g.font = '800 11.5px Nunito,sans-serif'; const w1 = g.measureText(p.t).width; g.font = '800 10px Nunito,sans-serif'; const w2 = p.sub ? g.measureText(p.sub).width + 11 : 0, w = Math.max(w1, w2) + 14, h = p.sub ? 31 : 19;
    let best = null; for (const [dx, dy] of [[0, -R - 4 - h / 2], [R + 4 + w / 2, 0], [-R - 4 - w / 2, 0], [0, R + 5 + h / 2 + UP * .4], [w * .32, -R - 4 - h / 2], [-w * .32, -R - 4 - h / 2], [R + w / 2, -h * .8], [-R - w / 2, -h * .8], [R + w / 2, h * .8], [-R - w / 2, h * .8]]) { const cx = p.px + dx, cy = p.py + dy, r = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; if (!hit(r)) { best = r; break; } }
    // missions always get their name: slide it along the edge, then try further above and below
    if (!best && p.pri === 0 && p.px > -8 && p.px < W + 8 && p.py > 0 && p.py < H) for (const dy of [-R - 4 - h / 2, UP + 8 + h / 2, -R - 8 - h * 1.5, UP + 12 + h * 1.5, -R - 12 - h * 2.5, UP + 16 + h * 2.5]) { const cx = Math.max(w / 2 + 5, Math.min(W - w / 2 - 5, p.px)), cy = p.py + dy, r = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; if (!hit(r)) { best = r; break; } }
    if (!best) continue; boxes.push(best); const [x0, y0] = best, cx = x0 + w / 2;
    { const nx = Math.max(x0, Math.min(x0 + w, p.px)), ny = Math.max(y0, Math.min(y0 + h, p.py)), l = Math.hypot(nx - p.px, ny - p.py); if (l > R + 14) { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.px + (nx - p.px) / l * (R + 1), p.py + (ny - p.py) / l * (R + 1)); g.lineTo(nx, ny); g.stroke(); } } // a name that had to move away stays tied to its pin
    g.save(); g.shadowColor = 'rgba(70,30,60,.28)'; g.shadowBlur = 4; g.shadowOffsetY = 1.5; g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.roundRect(x0, y0, w, h, 9); g.fill(); g.restore();
    g.textAlign = 'center'; g.font = '800 11.5px Nunito,sans-serif'; g.fillStyle = '#5b3550'; g.fillText(p.t, cx, y0 + (p.sub ? 10 : h / 2 + .5));
    if (p.sub) { g.font = '800 10px Nunito,sans-serif'; const tw = g.measureText(p.sub).width; g.fillStyle = p.col; g.beginPath(); g.arc(cx - tw / 2 - 2, y0 + 22, 3.2, 0, 7); g.fill(); g.fillStyle = '#8a6a80'; g.fillText(p.sub, cx + 5, y0 + 22.5); }
  }
  g.textBaseline = 'alphabetic';
}

// the route line: white casing, orange line, little chevrons pointing the way
export function drawRoute(g, pts, k, t = 0) {
  if (!pts || pts.length < 2) return; const px = 1 / k;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]);
  g.strokeStyle = MC.routeEdge; g.lineWidth = 9 * px; g.stroke(); g.strokeStyle = MC.route; g.lineWidth = 5.5 * px; g.stroke();
  // chevrons every ~26 px, sliding along so the direction reads at a glance
  const step = 26 * px; let acc = -((t * 30 * px) % step) + step;
  g.strokeStyle = '#fff'; g.lineWidth = 2 * px;
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = Math.hypot(x1 - x0, z1 - z0); if (!L) continue; const ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    while (acc < L) { const cx = x0 + ux * acc, cz = z0 + uz * acc, s = 2.6 * px; g.beginPath(); g.moveTo(cx - ux * s - uz * s, cz - uz * s + ux * s); g.lineTo(cx, cz); g.lineTo(cx - ux * s + uz * s, cz - uz * s - ux * s); g.stroke(); acc += step; }
    acc -= L;
  }
}

/* ---------- route finding on a 1 m grid: walk around buildings, prefer paths and pavements, cross the road at a zebra ---------- */
const CELL = 1, CLEAR = .45;
function grid(Z) {
  if (Z._nav) return Z._nav;
  const b = Z.bounds.slice(); for (const e of [Z.apron, Z.apron2]) if (e) { b[0] = Math.min(b[0], e[0]); b[1] = Math.max(b[1], e[1]); b[2] = Math.min(b[2], e[2]); b[3] = Math.max(b[3], e[3]); } // (with the race deck and the coaster platform)
  const W = Math.ceil((b[1] - b[0]) / CELL), H = Math.ceil((b[3] - b[2]) / CELL), block = new Uint8Array(W * H), cost = new Float32Array(W * H).fill(1);
  // the paths first, painted straight into the grid
  for (const p of Z.paths || []) { if (p.kind !== 'road' && p.kind !== 'path' && p.kind !== 'deck') continue; const c = Math.cos(p.ry || 0), s = Math.sin(p.ry || 0), ex = (Math.abs(c) * p.w + Math.abs(s) * p.d) / 2, ez = (Math.abs(s) * p.w + Math.abs(c) * p.d) / 2;
    for (let j = Math.max(0, Math.floor((p.z - ez - b[2]) / CELL)); j < H && b[2] + j * CELL < p.z + ez; j++) for (let i = Math.max(0, Math.floor((p.x - ex - b[0]) / CELL)); i < W && b[0] + i * CELL < p.x + ex; i++) { const dx = b[0] + (i + .5) * CELL - p.x, dz = b[2] + (j + .5) * CELL - p.z; if (Math.abs(dx * c - dz * s) <= p.w / 2 && Math.abs(dx * s + dz * c) <= p.d / 2) cost[j * W + i] = .55; } }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = b[0] + (i + .5) * CELL, z = b[2] + (j + .5) * CELL, n = j * W + i;
    if (blockedW(x, z, CLEAR, true)) { block[n] = 1; continue; } // (cars drive on: they are not walls)
    if (cost[n] === 1) for (const d of Z.discs || []) if ((x - d.x) ** 2 + (z - d.z) ** 2 < d.r * d.r) { cost[n] = .55; break; }
    // where the cars drive: only to get across, and best at a zebra crossing
    for (const R of Z.carRoads || []) { const dx = x - R.p.x, dz = z - R.p.z, a = dx * R.ux + dz * R.uz; if (Math.abs(dx * R.lx + dz * R.lz) > R.o + 2 || a < R.a0 - R.o - 3.5 || a > R.a1 + R.o + 3.5) continue; cost[n] = R.cross.some(k => k.c.ped && Math.abs(k.s - a) < k.c.half) ? .55 : 3; break; }
  }
  // a little room beside walls looks more natural than brushing along them
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const n = j * W + i; if (!block[n] && (block[n - 1] || block[n + 1] || block[n - W] || block[n + W])) cost[n] += .3; }
  return (Z._nav = { W, H, block, cost, b });
}
// something is standing at (x, z) that the grid doesn't know about: go round it from now on
export function routeBlock(Z, x, z) { const G = grid(Z), [i, j] = cellOf(G, x, z); G.block[j * G.W + i] = 1; }
const cellOf = (G, x, z) => [Math.max(0, Math.min(G.W - 1, Math.floor((x - G.b[0]) / CELL))), Math.max(0, Math.min(G.H - 1, Math.floor((z - G.b[2]) / CELL)))];
// the open cell nearest to (x, z); from the player it must also be one you can step to (not the other side of a fence)
function nearestFree(G, x, z, reach) {
  const [i, j] = cellOf(G, x, z); if (!G.block[j * G.W + i]) return [i, j]; let best = [i, j], bd = 1e9;
  for (let r = 1; r < 14 && (r - 1) * CELL < bd; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= G.W || c >= G.H || G.block[c * G.W + a]) continue;
    const cx = G.b[0] + (a + .5) * CELL, cz = G.b[2] + (c + .5) * CELL; let d = Math.hypot(cx - x, cz - z); if (d >= bd) continue; if (reach) for (let q = 1; q < 8; q++) if (blockedW(x + (cx - x) * q / 8, z + (cz - z) * q / 8, .3, true)) { d += 6; break; } if (d < bd) { bd = d; best = [a, c]; } }
  return best;
}

// cars: also go round the cars standing about right now
export function findRoute(Z, fx, fz, tx, tz, cars) {
  const G0 = grid(Z); if (cars && Z.cars) { const block = G0.block.slice(); for (const c of Z.cars) { const o = c.box; if (!o || Math.hypot(o.x - fx, o.z - fz) > 14) continue; const [i, j] = cellOf(G0, o.x, o.z); for (let y = Math.max(0, j - 4); y <= Math.min(G0.H - 1, j + 4); y++) for (let x = Math.max(0, i - 4); x <= Math.min(G0.W - 1, i + 4); x++) if (carBlocks(Z, G0.b[0] + (x + .5) * CELL, G0.b[2] + (y + .5) * CELL, CLEAR)) block[y * G0.W + x] = 1; } return search(Z, { ...G0, block }, fx, fz, tx, tz); }
  return search(Z, G0, fx, fz, tx, tz);
}
function search(Z, G, fx, fz, tx, tz) {
  const W = G.W, [si, sj] = nearestFree(G, fx, fz, true), [ti, tj] = nearestFree(G, tx, tz);
  const N = W * G.H, gS = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = [], push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  const s = sj * W + si, goal = tj * W + ti, h = n => Math.hypot(n % W - ti, (n / W | 0) - tj) * .55;
  gS[s] = 0; push(s, h(s)); let found = false, near = s, nd = h(s);
  while (heap.length) {
    const n = pop(); if (closed[n]) continue; closed[n] = 1; if (n === goal) { found = true; break; } { const q = h(n); if (q < nd) { nd = q; near = n; } }
    const i = n % W, j = n / W | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= W || c >= G.H) continue; const m = c * W + a; if (G.block[m] || closed[m]) continue;
      if (di && dj && (G.block[j * W + a] || G.block[c * W + i])) continue; // no cutting corners of buildings
      const ng = gS[n] + (di && dj ? 1.414 : 1) * (G.cost[n] + G.cost[m]) / 2; if (ng < gS[m]) { gS[m] = ng; from[m] = n; push(m, ng + h(m)); }
    }
  }
  // no way right up to it: as near as you can get
  const cells = []; for (let n = found ? goal : near; n !== -1; n = from[n]) cells.push(n); cells.reverse();
  // straight lines instead of staircases, where that is just as good
  const line = (p, q) => { const x0 = p % W, y0 = p / W | 0, x1 = q % W, y1 = q / W | 0, L = Math.hypot(x1 - x0, y1 - y0), k = Math.ceil(L * 3); let c = 0; for (let e = 0; e <= k; e++) { const m = Math.round(y0 + (y1 - y0) * e / k) * W + Math.round(x0 + (x1 - x0) * e / k); if (G.block[m]) return 1e9; c += G.cost[m]; } return c / (k + 1) * L; };
  const at = n => [G.b[0] + (n % W + .5) * CELL, G.b[2] + ((n / W | 0) + .5) * CELL], pts = [[fx, fz]];
  let q = 0; while (q < cells.length - 1) { let k = q + 1; for (let e = Math.min(cells.length - 1, q + 45); e > q + 1; e -= e - q > 12 ? 3 : 1) if (line(cells[q], cells[e]) <= (gS[cells[e]] - gS[cells[q]]) * 1.04 + .05) { k = e; break; } q = k; pts.push(at(cells[q])); }
  if (!found) { pts.far = Math.hypot(pts[pts.length - 1][0] - tx, pts[pts.length - 1][1] - tz); if (pts.length < 2) pts.push(at(near)); return pts; }
  { const [x, z] = pts[pts.length - 1]; for (let e = 1; e <= 12; e++) if (blockedW(x + (tx - x) * e / 12, z + (tz - z) * e / 12, .36, true)) { pts.cut = true; break; } } // (the place itself is solid, like a fountain: you stop beside it)
  pts.push([tx, tz]); return pts;
}

/* ---------- all of Singapore: a landmark picture for each place ---------- */
const L1 = 'stroke="#6e3b55" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
const tree = (x, y, h, c, t) => `<path d="M${x - 2.4} ${y}q1.600 ${-h * .5} -.6 ${-h}h6q-2.200 ${h * .5} -.6 ${h}z" fill="${t}" ${L1}/><path d="M${x - 9} ${y - h - 5}q9.500 -5 19 0l-6 7h-7z" fill="${c}" ${L1}/>`;
const LANDMARK = {
  gardens: `<path d="M4 54a15 13 0 0 1 28 0z" fill="#c9f3ea" ${L1}/><path d="M11 54q2-11 7-13q5 2 7 13M6.500 47.500h23" fill="none" stroke="#8fcfc4" stroke-width="1.300"/>${tree(27, 54, 27, '#ff9fd0', '#b98af0')}${tree(48, 54, 22, '#ffd98a', '#9b7af0')}${tree(38, 55, 38, '#c9a8ff', '#a06ee8')}`,
  punggol: `<rect x="8" y="16" width="18" height="38" rx="2" fill="#fff3dd" ${L1}/><path d="M6 17l3-7 4 4h8l4-4 3 7z" fill="#ff9cc4" ${L1}/><rect x="35" y="24" width="18" height="30" rx="2" fill="#e6f1ff" ${L1}/><path d="M33 25l3-7 4 4h8l4-4 3 7z" fill="#7cc6f0" ${L1}/><g fill="#8ab4e8"><path d="M12 21h4v4h-4zM19 21h4v4h-4zM12 29h4v4h-4zM19 29h4v4h-4zM12 37h4v4h-4zM19 37h4v4h-4zM39 29h4v4h-4zM46 29h4v4h-4zM39 37h4v4h-4zM46 37h4v4h-4z"/></g><path d="M3 52q7-5 14 0t14 0t14 0t14 0v7H3z" fill="#6cc3f2" ${L1}/>`,
  amk: `<rect x="7" y="28" width="50" height="27" rx="3" fill="#ffe3ee" ${L1}/><path d="M5 29l5-12h44l5 12z" fill="#ff7f8f" ${L1}/><path d="M5 29a5.400 5 0 0 0 10.800 0a5.400 5 0 0 0 10.800 0a5.400 5 0 0 0 10.800 0a5.400 5 0 0 0 10.800 0a5.400 5 0 0 0 10.800 0z" fill="#fff" ${L1}/><path d="M22 43h20c0 6-4 9-10 9s-10-3-10-9z" fill="#ffd36a" ${L1}/><path d="M26 39q-2-2.500 0-5M32 39q-2-2.500 0-5M38 39q-2-2.500 0-5" fill="none" stroke="#e59ab8" stroke-width="1.800" stroke-linecap="round"/>`,
  ecp: `<path d="M3 52q29-13 58 0v5H3z" fill="#ffe6ae" ${L1}/><path d="M22 49q-3-16 4-28" fill="none" stroke="#6e3b55" stroke-width="6" stroke-linecap="round"/><path d="M22 49q-3-16 4-28" fill="none" stroke="#c98f5a" stroke-width="3.200" stroke-linecap="round"/><path d="M26 21q-12-9-18 3q10-5 18-3zM26 21q-6-14-16-9q10 1 16 9zM26 21q2-14 13-10q-9 1-13 10zM26 21q12-6 16 6q-8-7-16-6z" fill="#69c96f" ${L1}/><path d="M46 51V31" stroke="#6e3b55" stroke-width="2.200"/><path d="M34 36a12.500 11 0 0 1 25 0z" fill="#ff8fb8" ${L1}/><path d="M42 36a4.800 11 0 0 1 9 0z" fill="#fff" ${L1}/>`,
  poppiloo: `<path d="M22 56L34 28L46 56" fill="none" stroke="#6e3b55" stroke-width="5.500" stroke-linejoin="round" stroke-linecap="round"/><path d="M22 56L34 28L46 56" fill="none" stroke="#fff" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/><circle cx="34" cy="27" r="19" fill="none" stroke="#6e3b55" stroke-width="5"/><circle cx="34" cy="27" r="19" fill="none" stroke="#ff8fbc" stroke-width="2.600"/><path d="M34 8v38M15 27h38M20.500 13.500l27 27M47.500 13.500l-27 27" stroke="#c98aa8" stroke-width="1.300"/><g ${L1}><circle cx="34" cy="8" r="4.600" fill="#ffd36a"/><circle cx="53" cy="27" r="4.600" fill="#9fd8ff"/><circle cx="15" cy="27" r="4.600" fill="#a6e8b4"/><circle cx="34" cy="46" r="4.600" fill="#ff9fc4"/><circle cx="47.500" cy="13.500" r="4.600" fill="#c9b2ff"/><circle cx="20.500" cy="13.500" r="4.600" fill="#ffb98a"/><circle cx="47.500" cy="40.500" r="4.600" fill="#ffb98a"/><circle cx="20.500" cy="40.500" r="4.600" fill="#c9b2ff"/><path d="M28 23l1-7 4 3.500h2l4-3.500 1 7q1 9-6 9t-6-9z" fill="#fff"/></g><path d="M31 26v1M37 26v1" ${L1}/><path d="M3 55q7-5 14 0t14 0t14 0t14 0v7H3z" fill="#6cc3f2" ${L1}/>`,
  changi: `<path d="M44 55l2-27h8l2 27z" fill="#efe6ff" ${L1}/><path d="M40 20h20l-3 9H43z" fill="#8ed8f5" ${L1}/><path d="M42 20q8-9 16 0z" fill="#b98af0" ${L1}/><path d="M50 14V8" ${L1}/><g transform="rotate(-18 24 34)"><path d="M6 25l3 9H4z" fill="#ff5f9a" ${L1}/><path d="M4 35q3-6 22-6q14 0 17 6q-3 5-17 5q-19 0-22-5z" fill="#ffa9cd" ${L1}/><path d="M20 35l-7 12h6l12-12z" fill="#ff7ab0" ${L1}/><path d="M35 32.500q4 .5 5.500 2.500h-6z" fill="#dff6ff"/><circle cx="16" cy="33.500" r="1.300" fill="#fff"/><circle cx="21" cy="33.500" r="1.300" fill="#fff"/><circle cx="26" cy="33.500" r="1.300" fill="#fff"/></g>`
};
const LI = {}; for (const k in LANDMARK) if (typeof Image !== 'undefined') { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256">${LANDMARK[k]}</svg>`); LI[k] = i; }
export const landmark = id => LI[id] && LI[id].complete && LI[id].naturalWidth ? LI[id] : null;
