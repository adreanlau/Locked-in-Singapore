// Shared 3D helpers. CTX.g is the group new meshes go into; CTX.R is the current escape-room runtime.
import * as THREE from 'three';
export { THREE };
export const CTX = { g: null, R: null, renderer: null, DOT: null, q: 'high', newCat: true };
export const api = {}; // UI functions main.js provides (say, lock, inspect, give, take, jot, roomCleared, ...)
export const PI = Math.PI, V3 = THREE.Vector3;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function mkRng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const TX = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = CTX.renderer ? Math.min(8, CTX.renderer.capabilities.getMaxAnisotropy()) : 4; if (c.__tx) c.__tx.push(t); return t; };
// a soft round glow, worked out number by number: iPhone Safari sprinkles colour noise over glows painted on a canvas (its
// protection against tracking), which showed up as rainbow confetti in the lamp light. stops: [how far out 0..1, red, green, blue, alpha 0..1]
export function softTex(n, stops, o = {}) { const d = new Uint8Array(n * n * 4), c = (n - 1) / 2, r0 = o.r0 || 0, R = o.r || n / 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const t = Math.max(0, Math.min(1, (Math.hypot(x - c, y - c) - r0) / (R - r0))); let i = 1; while (i < stops.length - 1 && t > stops[i][0]) i++; const a = stops[i - 1], b = stops[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), q = (y * n + x) * 4; for (let j = 0; j < 4; j++) d[q + j] = Math.round((a[j + 1] + (b[j + 1] - a[j + 1]) * k) * (j === 3 ? 255 : 1)); if (o.over) { const w = o.over(x - c, y - c); for (let j = 0; j < 4; j++) d[q + j] += (255 - d[q + j]) * w; } }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }
export const rep = (t, x, y) => { const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c; };
export const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .75, metalness: 0 }, o));
export const BRASS = () => M('#c9952f', { metalness: .9, roughness: .3 });
export const IRON = () => M('#2d2d2d', { metalness: .7, roughness: .5 });
export function mesh(geo, mat, x = 0, y = 0, z = 0, p) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (p || CTX.g).add(m); return m; }
export const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z, p);
export const cyl = (rt, rb, h, mat, x, y, z, p, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y + h / 2, z, p);
export const sph = (r, mat, x, y, z, p, ws = 20, hs = 14) => mesh(new THREE.SphereGeometry(r, ws, hs), mat, x, y, z, p);
export function grp(x = 0, y = 0, z = 0, ry = 0, p) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (p || CTX.g).add(g); return g; }
export function plane(w, h, mat, x, y, z, ry = 0, p) { const m = mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z, p); m.rotation.y = ry; m.castShadow = false; return m; }
export const fx = o => { o.traverse(m => { m.layers.set(1); m.castShadow = false; }); return o; };
export function glowSprite(col, size, x, y, z, p) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: CTX.DOT, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(size, size, 1); s.position.set(x, y, z); s.layers.set(1); (p || CTX.g).add(s); return s; }
export function dispose(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); }); if (o.dispose && o.isLight) o.dispose(); }); }
// a chubby golden fish (the game's reward), facing +x, about 2.6*s long. Returns { g, tail } so callers can wiggle the tail.
export function goldFish(s = 1, p) {
  const g = new THREE.Group(); (p || CTX.g).add(g);
  const gold = M('#ffc53a', { metalness: .35, roughness: .32, emissive: '#d07a00', emissiveIntensity: .45 }), fin = M('#ffe07a', { metalness: .2, roughness: .4, emissive: '#e09a10', emissiveIntensity: .4 });
  const white = M('#ffffff', { roughness: .3 }), black = M('#2a1e26', { roughness: .2 }), blush = M('#ff8fa8', { roughness: .6 });
  for (const m of [gold, fin, white, black, blush]) m.userData.keep = true;
  const body = sph(s, gold, 0, 0, 0, g, 28, 20); body.scale.set(1.25, .95, .62);
  const belly = sph(s * .8, fin, .1 * s, -.25 * s, 0, g, 20, 14); belly.scale.set(1.2, .6, .62);
  const tail = new THREE.Group(); tail.position.x = -1.1 * s; g.add(tail);
  for (const k of [-1, 1]) { const t = sph(s * .55, fin, -.4 * s, k * .32 * s, 0, tail, 16, 10); t.scale.set(1, .45, .18); t.rotation.z = k * .75; }
  const top = sph(s * .5, fin, -.15 * s, .85 * s, 0, g, 14, 10); top.scale.set(1.1, .5, .14); top.rotation.z = -.35;
  for (const k of [-1, 1]) {
    const sf = sph(s * .3, fin, 0, -.35 * s, k * .58 * s, g, 12, 8); sf.scale.set(1.2, .5, .25); sf.rotation.set(k * .5, 0, -.5);
    sph(s * .24, white, .62 * s, .22 * s, k * .46 * s, g, 14, 10);
    sph(s * .16, black, .7 * s, .22 * s, k * .55 * s, g, 12, 8);
    sph(s * .055, white, .76 * s, .3 * s, k * .64 * s, g, 8, 6);
    const b = sph(s * .12, blush, .72 * s, -.08 * s, k * .5 * s, g, 10, 6); b.scale.set(1, .55, .4);
  }
  const lip = sph(s * .12, blush, 1.22 * s, -.05 * s, 0, g, 10, 8); lip.scale.set(.6, .8, 1);
  return { g, tail };
}
