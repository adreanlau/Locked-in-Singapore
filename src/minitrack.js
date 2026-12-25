// The live mini track beside the Kitty Kart garage: a little model of this area's track on a table. Whoever is racing
// right now drives round it as a tiny kart, with their name on top, so everybody on the map can watch.
import { THREE, PI, M, mesh, TX, clamp } from './core.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kartPath } from './path.js';
import { THEME } from './course.js';
import { KCOL } from './kart.js';
import { rbox } from './props.js';
import { batchStatic } from './town.js';

const MAX = 8;
// one tiny kart with a kitty in it, all in one mesh; the white parts take the racer's colour
function kartGeo() {
  const gs = [], add = (g, c, x, y, z, s, r) => { g = g.index ? g.toNonIndexed() : g; if (s) g.scale(...s); if (r) g.rotateZ(r); g.translate(x, y, z); const n = g.attributes.position.count, col = new Float32Array(n * 3), q = new THREE.Color(c); for (let i = 0; i < n; i++) q.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); gs.push(g); }, S = (r, a = 12, b = 8) => new THREE.SphereGeometry(r, a, b);
  add(S(.5), '#ffffff', 0, .3, .05, [.8, .5, 1.25]); for (const e of [-1, 1]) { add(new THREE.ConeGeometry(.12, .24, 6), '#ffffff', e * .2, .52, .42); for (const z of [-.42, .45]) { const w = new THREE.CylinderGeometry(.19, .19, .16, 10); w.rotateZ(PI / 2); add(w, '#4d3a55', e * .42, .19, z); } }
  add(S(.24), '#fff3e2', 0, .62, -.12); add(S(.33, 14, 10), '#fff3e2', 0, 1.05, -.1, [1.08, .95, .95]); for (const e of [-1, 1]) { add(new THREE.ConeGeometry(.13, .26, 6), '#fff3e2', e * .2, 1.4, -.1, null, -e * .2); add(S(.05, 6, 5), '#3a2438', e * .12, 1.08, .2); add(S(.06, 6, 5), '#ffb0c8', e * .22, .98, .17, [1, .6, .5]); }
  return mergeGeometries(gs);
}
export function miniTrack(Z, zone, G, y0, W, D) {
  const P = kartPath(zone), T = THEME[zone]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < P.n; i++) { x0 = Math.min(x0, P.X[i]); x1 = Math.max(x1, P.X[i]); z0 = Math.min(z0, P.Z[i]); z1 = Math.max(z1, P.Z[i]); }
  const k = Math.min((W - .6) / (x1 - x0), (D - .6) / (z1 - z0)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, up = k * 1.5, half = .17, st = new THREE.Group(); G.add(st);
  const at = (s, d, o) => { P.at(s, o); return [(o.x - cx) * k - o.tz * d, y0 + .07 + o.y * up, (o.z - cz) * k + o.tx * d]; };
  // the road on its little hills: a ribbon with soft sides down to the table
  const N = 220, q = {}, strip = (cols, m) => { const p = [], ix = [], w = cols.length; for (let i = 0; i <= N; i++) for (const [d, low] of cols) { const a = at(P.len * i / N, d, q); p.push(a[0], low ? y0 : a[1] + (Math.abs(d) < half ? .004 : 0), a[2]); } for (let i = 0; i < N; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; ix.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; st.add(me); return me; };
  const mat = (c, o) => { const m = M(c, Object.assign({ roughness: .6, side: THREE.DoubleSide }, o)); m.userData.keep = true; return m; };
  strip([[-half - .05, 0], [-half + .012, 0]], mat(T.kerb[0])); strip([[half - .012, 0], [half + .05, 0]], mat(T.kerb[0])); strip([[-half + .012, 0], [half - .012, 0]], mat(T.road)); strip([[-half - .12, 1], [-half - .05, 0]], mat(T.sand ? '#f4dfae' : '#a9e2ae')); strip([[half + .05, 0], [half + .12, 1]], mat(T.sand ? '#f4dfae' : '#a9e2ae'));
  { const a = at(0, 0, q), g = new THREE.Group(); g.position.set(...a); g.rotation.y = q.ang; st.add(g); const w = mat('#ffffff'); for (const e of [-1, 1]) mesh(new THREE.CylinderGeometry(.022, .028, .5, 8), w, e * .27, .22, 0, g); rbox(.64, .13, .05, .025, mat(T.acc), 0, .43, 0, g); for (const e of [-1, 1]) mesh(new THREE.ConeGeometry(.05, .1, 4), mat('#ffb3cf'), e * .2, .6, 0, g); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { const s = mesh(new THREE.BoxGeometry(.054, .004, .04), mat((i + j) % 2 ? '#ffffff' : '#6e3b55'), -.135 + i * .054, .012, (j - .5) * .04, g); s.castShadow = false; } }
  batchStatic(st);
  // the tiny karts
  const im = new THREE.InstancedMesh(kartGeo(), M('#ffffff', { vertexColors: true, roughness: .5, emissive: '#7a6478', emissiveIntensity: .16 }), MAX), mx = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), sc = new THREE.Vector3(); for (let i = 0; i < MAX; i++) im.setColorAt(i, new THREE.Color(KCOL[i % KCOL.length][0])); im.castShadow = true; im.frustumCulled = false; im.material.userData.keep = im.material.userData.noShine = true; G.add(im);
  // the screen behind it: who is racing, and on which lap
  const c = document.createElement('canvas'); c.width = 768; c.height = 256; const g = c.getContext('2d'), tx = TX(c), sm = new THREE.MeshStandardMaterial({ map: tx, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .55, roughness: .5 }); sm.userData.keep = true;
  const S = new THREE.Mesh(new THREE.PlaneGeometry(2.7, .9), sm); let key = '';
  const paint = rs => { const j = JSON.stringify(rs.map(r => [r.name, r.lap])); if (j === key) return; key = j; g.fillStyle = '#fff5fa'; g.fillRect(0, 0, 768, 256); g.fillStyle = T.acc; g.fillRect(0, 0, 768, 70); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 44px Fredoka, Nunito, sans-serif'; g.fillText(rs.length ? 'LIVE RACE' : 'LIVE TRACK', 384, 38);
    if (!rs.length) { g.fillStyle = '#b0457a'; g.font = '700 46px Fredoka, Nunito, sans-serif'; g.fillText('Nobody is racing now', 384, 128); g.fillStyle = '#9b6f8c'; g.font = '800 34px Nunito, sans-serif'; g.fillText('Start a race and show up here!', 384, 194); }
    const one = rs.length <= 3, w = one ? 740 : 364; rs.slice(0, 6).forEach((r, i) => { const x = 14 + (one ? 0 : i % 2) * 376, y = 104 + (one ? i : Math.floor(i / 2)) * 58; g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x, y - 25, w, 50, 24); g.fill(); g.fillStyle = KCOL[r.i % KCOL.length][0]; g.beginPath(); g.arc(x + 28, y, 13, 0, 7); g.fill(); g.textAlign = 'left'; g.fillStyle = '#5b3550'; g.font = `800 ${one ? 42 : 33}px Nunito, sans-serif`; g.fillText(r.name, x + 52, y + 2, w - 170); g.textAlign = 'right'; g.fillStyle = '#ff5c96'; g.font = `700 ${one ? 38 : 29}px Fredoka, Nunito, sans-serif`; g.fillText(r.lap, x + w - 16, y + 2, one ? 200 : 104); }); tx.needsUpdate = true; };
  paint([]); const wp = new THREE.Vector3(), pos = new Map(); let bt = 0;
  // list: [{ key, name, ph (0 at the start line, 1 racing, 2 finished), p (laps done), v (laps a second), age }]
  return { screen: S, tags: [], update(dt, list) {
    const rs = list.slice(0, MAX), out = []; this.tags.length = 0;
    for (let i = 0; i < MAX; i++) { const r = rs[i]; let s, d; if (r) { const want = r.ph === 1 ? Math.min(3, r.p + r.v * Math.min(r.age, 40)) : 0; let a = pos.get(r.key); if (a == null || r.ph !== 1) a = want; else a += r.v * dt + (want - a - r.v * dt) * (1 - Math.exp(-1.2 * dt)); pos.set(r.key, a); s = r.ph === 1 ? a * P.len - 3 : -18 - i * 20; d = r.ph === 1 ? ((i % 3) - 1) * .075 : (i % 2 ? .075 : -.075); out.push({ name: r.name, i, lap: r.ph === 2 ? 'Finished' : r.ph ? 'Lap ' + clamp(Math.floor(a) + 1, 1, 3) : 'Ready' }); }
      else if (!rs.length && i < 3) { s = -18 - i * 20; d = i % 2 ? .075 : -.075; } else { im.setMatrixAt(i, mx.compose(v.set(0, y0 - 1, 0), qt, sc.setScalar(.0001))); continue; }
      const A = at(s, d, q), a = q.ang, h = P.at(s + 5, {}).y - P.at(s - 5, {}).y; eu.set(-Math.atan2(h * up, 10 * k), a, 0); im.setMatrixAt(i, mx.compose(v.set(A[0], A[1] + .012, A[2]), qt.setFromEuler(eu), sc.setScalar(.36))); if (r) { wp.set(A[0], A[1] + .62, A[2]); G.localToWorld(wp); this.tags.push([r.key, r.name, wp.x, wp.y, wp.z]); } }
    im.instanceMatrix.needsUpdate = true; for (const q of pos.keys()) if (!rs.some(r => r.key === q)) pos.delete(q); if ((bt += dt) > .5) { bt = 0; paint(out); }
  } };
}
