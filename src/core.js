// Shared 3D helpers. CTX.g is the group new meshes go into; CTX.R is the current escape-room runtime.
import * as THREE from 'three';
export { THREE };
export const CTX = { g: null, R: null, renderer: null, DOT: null, q: 'high' };
export const api = {}; // UI functions main.js provides (say, lock, inspect, give, take, jot, roomCleared, ...)
export const PI = Math.PI, V3 = THREE.Vector3;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function mkRng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const TX = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = CTX.renderer ? Math.min(8, CTX.renderer.capabilities.getMaxAnisotropy()) : 4; return t; };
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
