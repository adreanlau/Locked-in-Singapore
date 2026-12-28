// LED strips: thin tubes of light that run along rails, arches and door frames. Rainbow colours flow along them, or one
// colour with soft light chasing through it. Bright after dark, still clear to see by day. One small shader for all of them.
import { THREE, PI } from './core.js';

const VS = 'varying float vU; void main() { vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FS = `uniform float uT, uK, uN, uS, uR; uniform vec3 uC; varying float vU;
void main() { float u = vU * uN - uT * uS; vec3 r = .5 + .5 * cos(6.2832 * (u + vec3(0., .33, .67)));
  vec3 c = mix(uC * (.72 + .4 * pow(.5 + .5 * cos(6.2832 * u), 3.)), r, uR);
  c = mix(c, vec3(1.), .1 + .16 * uK); gl_FragColor = vec4(c * (.82 + .3 * uK), 1.);
  #include <colorspace_fragment>
}`;
// o: rain (rainbow instead of one colour), col, n: how many times the pattern repeats along the strip, s: how fast it runs
export function led(Z, o = {}) {
  if (!Z.leds) { const t = Z.leds = { uT: { value: 0 }, uK: { value: 0 } }; Z.upd.push(dt => { t.uT.value = (t.uT.value + dt) % 1000; t.uK.value = Z.wx ? Math.max(0, Z.wx.lampK) : 0; }); }
  const m = new THREE.ShaderMaterial({ uniforms: { uT: Z.leds.uT, uK: Z.leds.uK, uN: { value: o.n || 1 }, uS: { value: o.s ?? .25 }, uR: { value: o.rain ? 1 : 0 }, uC: { value: new THREE.Color(o.col || '#ff8fc4') } }, vertexShader: VS, fragmentShader: FS, toneMapped: false, fog: false });
  m.userData.keep = m.userData.noSnow = true; return m;
}
// a strip through points [x, y, z]
export function strip(pts, r, m, p, o = {}) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q)), !!o.closed, 'catmullrom', o.k ?? .5), o.seg || pts.length * 6, r, o.rad || 6, !!o.closed), s = new THREE.Mesh(g, m); s.castShadow = s.receiveShadow = false; s.userData.noSnow = true; p.add(s); return s; }
// the outline of a doorway: up one side, round the top, down the other (w: half its width, h: where the round top starts)
export const archPts = (w, h, z = 0, n = 14, y0 = .06) => { const a = [[-w, y0, z], [-w, h * .33, z], [-w, h * .66, z]]; for (let i = 0; i <= n; i++) { const t = PI - i / n * PI; a.push([Math.cos(t) * w, h + Math.sin(t) * w, z]); } return a.concat([[w, h * .66, z], [w, h * .33, z], [w, y0, z]]); };
