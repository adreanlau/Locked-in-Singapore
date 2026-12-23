// The maps (corner minimap and the big map): a real street map of the zone — grass, water, sand, footpaths,
// roads with lane lines, buildings — and a route that follows the paths to where you want to go.
// Drawing functions work in world metres: the caller sets the canvas transform (k = pixels per metre).
import { blockedW } from './world.js';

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
  const P = Z.paths || [], D = Z.discs || [];
  for (const p of P) if (p.kind === 'sand') { g.fillStyle = MC.sand; rectPath(g, p); g.fill(); }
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

/* ---------- route finding on a 2 m grid: walk around buildings, prefer roads and paths ---------- */
const CELL = 2;
function grid(Z) {
  if (Z._nav) return Z._nav;
  const b = Z.bounds, W = Math.ceil((b[1] - b[0]) / CELL), H = Math.ceil((b[3] - b[2]) / CELL), block = new Uint8Array(W * H), cost = new Float32Array(W * H).fill(1);
  const onRect = (p, x, z) => { const c = Math.cos(p.ry || 0), s = Math.sin(p.ry || 0), dx = x - p.x, dz = z - p.z, lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) <= p.w / 2 && Math.abs(lz) <= p.d / 2; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = b[0] + (i + .5) * CELL, z = b[2] + (j + .5) * CELL, n = j * W + i;
    if (blockedW(x, z, .7)) { block[n] = 1; continue; }
    for (const p of Z.paths || []) if ((p.kind === 'road' || p.kind === 'path' || p.kind === 'deck') && onRect(p, x, z)) { cost[n] = .55; break; }
    if (cost[n] === 1) for (const d of Z.discs || []) if ((x - d.x) ** 2 + (z - d.z) ** 2 < d.r * d.r) { cost[n] = .55; break; }
  }
  return (Z._nav = { W, H, block, cost, b });
}
const cellOf = (G, x, z) => [Math.max(0, Math.min(G.W - 1, Math.floor((x - G.b[0]) / CELL))), Math.max(0, Math.min(G.H - 1, Math.floor((z - G.b[2]) / CELL)))];
function nearestFree(G, i, j) { if (!G.block[j * G.W + i]) return [i, j]; for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const a = i + di, c = j + dj; if (a >= 0 && c >= 0 && a < G.W && c < G.H && !G.block[c * G.W + a]) return [a, c]; } return [i, j]; }

export function findRoute(Z, fx, fz, tx, tz) {
  const G = grid(Z), W = G.W, [si, sj] = nearestFree(G, ...cellOf(G, fx, fz)), [ti, tj] = nearestFree(G, ...cellOf(G, tx, tz));
  const N = W * G.H, gS = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = [], push = (n, f) => { heap.push([f, n]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top[1]; };
  const s = sj * W + si, goal = tj * W + ti, h = n => Math.hypot(n % W - ti, (n / W | 0) - tj) * .55;
  gS[s] = 0; push(s, h(s)); let found = false, guard = 0;
  while (heap.length && guard++ < 40000) {
    const n = pop(); if (closed[n]) continue; closed[n] = 1; if (n === goal) { found = true; break; }
    const i = n % W, j = n / W | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const a = i + di, c = j + dj; if (a < 0 || c < 0 || a >= W || c >= G.H) continue; const m = c * W + a; if (G.block[m] || closed[m]) continue;
      if (di && dj && (G.block[j * W + a] || G.block[c * W + i])) continue; // no cutting corners of buildings
      const ng = gS[n] + (di && dj ? 1.414 : 1) * (G.cost[n] + G.cost[m]) / 2; if (ng < gS[m]) { gS[m] = ng; from[m] = n; push(m, ng + h(m)); }
    }
  }
  if (!found) return [[fx, fz], [tx, tz]];
  const cells = []; for (let n = goal; n !== -1; n = from[n]) cells.push(n); cells.reverse();
  const pts = [[fx, fz]]; let pd = null;
  for (let q = 1; q < cells.length - 1; q++) { const n = cells[q], m = cells[q + 1], d = (m % W - n % W) + ',' + ((m / W | 0) - (n / W | 0)); if (d !== pd) { pts.push([G.b[0] + (n % W + .5) * CELL, G.b[2] + ((n / W | 0) + .5) * CELL]); pd = d; } }
  pts.push([tx, tz]); return pts;
}
