// The two Mythic crowns of the Kitty Gacha. A tall fan of pierced gold blades, a pair of openwork wings that wrap round a filigree
// band, gems and hanging chains, and a hologram that swims (dragon) or flies (phoenix) in a circle round the crown.
import { THREE, PI } from './core.js';
import { bits, metal, grp, dragon, phoenix } from './models.js';

const { sin, cos, abs, min, max } = Math;
/* ---------- polished gold: a painted ball of reflections, so it shines the same on every phone ---------- */
let GT = null; const goldTex = () => { if (GT) return GT; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), rad = (x, y, r, s, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); s.forEach(([k, h]) => q.addColorStop(k, h)); g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.globalAlpha = 1; };
  const l = g.createLinearGradient(0, 0, 0, 256); for (const [k, h] of [[0, '#fff0a8'], [.3, '#ffcf4a'], [.5, '#e79a1e'], [.58, '#a85e0c'], [.68, '#d98c1c'], [.85, '#ffc94e'], [1, '#c47a14']]) l.addColorStop(k, h); g.fillStyle = l; g.fillRect(0, 0, 256, 256);
  rad(88, 72, 78, [[0, '#ffffff'], [.35, 'rgba(255,248,205,.9)'], [1, 'rgba(255,240,170,0)']]); rad(182, 188, 52, [[0, 'rgba(255,238,170,.95)'], [1, 'rgba(255,220,120,0)']]); const e = g.createRadialGradient(128, 128, 92, 128, 128, 130); e.addColorStop(0, 'rgba(120,58,4,0)'); e.addColorStop(1, 'rgba(120,58,4,.75)'); g.fillStyle = e; g.fillRect(0, 0, 256, 256);
  GT = new THREE.CanvasTexture(c); GT.colorSpace = THREE.SRGBColorSpace; return GT; };
const gold = (o = {}) => { const m = new THREE.MeshMatcapMaterial(Object.assign({ matcap: goldTex(), side: THREE.DoubleSide }, o)); return m; };
const gem = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .42, roughness: .08, metalness: .1, flatShading: true });
// the filigree of the band: scrolls for the phoenix, scales for the dragon (see-through between the wires)
const FT = {}; const bandTex = kind => { if (FT[kind]) return FT[kind]; const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 11; const arc = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  if (kind === 'scale') for (let j = 0; j < 4; j++) for (let i = -1; i < 9; i++) arc(i * 64 + (j % 2) * 32 + 32, j * 34 - 4, 33, 0, PI);
  else for (let i = 0; i < 4; i++) for (const s of [0, 1]) { const x = i * 128 + s * 64 + 32, y = s ? 82 : 46, d = s ? -1 : 1; arc(x, y, 30, 0, PI * 2); g.beginPath(); for (let k = 0; k <= 20; k++) { const a = k / 20 * PI * 2.4, r = 24 * (1 - k / 24); g.lineTo(x + cos(a) * r * d, y + sin(a) * r); } g.stroke(); g.beginPath(); g.arc(x + 32, 64, 9, 0, 7); g.fillStyle = '#fff'; g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); t.anisotropy = 4; return FT[kind] = t; };

/* ---------- pierced gold plates ---------- */
const hole = (pts) => { const h = new THREE.Path(); h.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) h.quadraticCurveTo(...pts[i], ...pts[(i + 1) % pts.length]); return h; };
const drop = (x, y, w, l) => hole([[x, y - l], [x + w, y - l * .2], [x + w * .5, y + l * .5], [x + w * .1, y + l * .9], [x, y + l], [x - w * .1, y + l * .9], [x - w * .5, y + l * .5], [x - w, y - l * .2]].flatMap((p, i, a) => i ? [[(a[i - 1][0] + p[0]) / 2, (a[i - 1][1] + p[1]) / 2], p] : [p]).concat([[x - w * .5, y - l * .6]]));
const slot = (x, y, w, l, r = 0) => { const h = new THREE.Path(); h.absellipse(x, y, w, l, 0, PI * 2, false, r); return h; };
// a plate from half an outline (right side, bottom to top): bulged a little, so the light runs over it
function plate(half, holes, d = .012, steps = 3) {
  const s = new THREE.Shape(), f = half.map(p => new THREE.Vector2(...p)), b = half.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector2(-x, y)); s.moveTo(f[0].x, f[0].y); s.splineThru(f.slice(1)); s.splineThru(b); s.closePath(); s.holes = holes; return puff(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: d * .35, bevelSize: d * .35, bevelSegments: 1, curveSegments: steps }), d);
}
function puff(g, d) { g.translate(0, 0, -d / 2); g.computeBoundingBox(); const B = g.boundingBox, w = (B.max.x - B.min.x) / 2, h = B.max.y - B.min.y, mx = (B.max.x + B.min.x) / 2, p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const x = (p.getX(i) - mx) / w, y = (p.getY(i) - B.min.y) / h, z = n.getZ(i); if (abs(z) > .5) { v.set(x * .95 * Math.sign(z), (y - .45) * 1.1, Math.sign(z)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } } return g; }
// bend a flat piece round the head: x runs along a circle of radius R
function wrap(g, R) { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / R, r = R + p.getZ(i), x = n.getX(i), z = n.getZ(i); p.setXYZ(i, sin(a) * r, p.getY(i), cos(a) * r); n.setXYZ(i, x * cos(a) + z * sin(a), n.getY(i), z * cos(a) - x * sin(a)); } return g; }

// one blade of the fan, L tall. Dragon: a curling flame with claws at its sides. Phoenix: a tail feather with a moon-shaped eye
const flame = L => plate([[.016, 0], [.034, L * .16], [.03, L * .27], [.062, L * .36], [.045, L * .44], [.05, L * .54], [.078, L * .66], [.05, L * .7], [.042, L * .8], [.016, L * .92], [0, L * 1.02]], [drop(0, L * .24, .013, L * .09), drop(0, L * .5, .02, L * .1), drop(0, L * .76, .016, L * .08)]);
const plume = L => plate([[.013, 0], [.026, L * .12], [.022, L * .26], [.042, L * .33], [.032, L * .4], [.052, L * .48], [.04, L * .55], [.066, L * .64], [.078, L * .77], [.05, L * .9], [0, L * 1.03]], [slot(0, L * .17, .008, L * .055), slot(0, L * .33, .011, L * .06), slot(0, L * .49, .014, L * .06), (() => { const h = new THREE.Path(), y = L * .77, r = .043; h.absarc(0, y, r, -PI * .08, PI * 1.08, false); h.quadraticCurveTo(0, y + r * .15, r * cos(-PI * .08), y + r * sin(-PI * .08)); return h; })()]);

// openwork wings, one side (x > 0), to be wrapped round the band
function batWing() { const s = new THREE.Shape(); s.moveTo(.03, .0); s.quadraticCurveTo(.1, .2, .34, .3); s.quadraticCurveTo(.27, .2, .4, .17); s.quadraticCurveTo(.3, .1, .39, .035); s.quadraticCurveTo(.27, .03, .27, -.05); s.quadraticCurveTo(.16, .02, .03, 0);
  const inside = (x, y) => { const P = s.getPoints(10); let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].y > y) !== (P[j].y > y) && x < (P[j].x - P[i].x) * (y - P[i].y) / (P[j].y - P[i].y) + P[i].x) c = !c; return c; }, r = .0165;
  for (let j = 0; j < 12; j++) for (let i = 0; i < 13; i++) { const x = .05 + i * .041 + (j % 2) * .0205, y = -.03 + j * .0265; if ([[0, 1.75], [0, -1.75], [1.75, 0], [-1.75, 0], [1.3, 1.3], [-1.3, 1.3], [1.3, -1.3], [-1.3, -1.3]].every(([a, b]) => inside(x + a * r, y + b * r))) { const h = new THREE.Path(); h.moveTo(x - r, y); h.lineTo(x, y + r * .78); h.lineTo(x + r, y); h.lineTo(x, y - r * .78); h.closePath(); s.holes.push(h); } }
  return puff(new THREE.ExtrudeGeometry(s, { depth: .01, bevelEnabled: false, curveSegments: 7 }), .01); }

/* ---------- the hologram: coloured light with a bright rim, thin scan lines and a pulse of energy that runs along it ---------- */
function holo(a, b, hot, wave = 0) {
  const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, toneMapped: false, vertexColors: true, uniforms: { uT: { value: 0 }, uW: { value: wave }, uS: { value: wave ? 1 : 0 }, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uC: { value: new THREE.Color(hot) } },
    vertexShader: `uniform float uT, uW; varying vec3 vN, vV, vC, vO; varying float vA, vY;
      void main(){ vO = normal; vec3 p = position; float a = atan(p.x, p.z); vA = a; vC = color; p.y += sin(a * 3. - uT * 4.2) * uW; p.xz *= 1. + sin(a * 2. - uT * 3.1) * uW * .55; vec4 w = modelMatrix * vec4(p, 1.); vY = w.y; vec4 e = viewMatrix * w; vV = -e.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * e; }`,
    fragmentShader: `uniform float uT, uS; uniform vec3 uA, uB, uC; varying vec3 vN, vV, vC, vO; varying float vA, vY;
      void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float r = pow(f, 1.6), l = dot(vC, vec3(.3, .59, .11)), hot = clamp((vC.r - vC.g) * 1.7, 0., 1.);
        vec3 c = mix(mix(uA, uC, hot), uB, clamp(r * 1.05 + (l - .6) * .3, 0., 1.)) * (.62 + l * .55); float row = floor(vO.y * 3.2 + 8.), sc = smoothstep(.3, 0., abs(length(vec2(fract(vA * 17. + mod(row, 2.) * .5), (fract(vO.y * 3.2 + 8.) - .5) * 1.3)) - .78)); c = mix(c, uB, uS * (1. - hot) * (sc * .55 + smoothstep(.1, -.9, vO.y) * .45)); c += uB * pow(max(0., sin(vA - uT * 2.6)), 18.) * .55; c += pow(f, 5.) * .5;
        float s = .86 + .14 * sin(vY * 260. - uT * 9.), k = .95 + .05 * sin(uT * 23.) * sin(uT * 7.3); gl_FragColor = vec4(c * k, clamp(.7 + r * .4, 0., .97) * s * k);
        #include <colorspace_fragment>
      }` }); return m;
}
// the light that carries it: a ring where it flies, and a soft cone of light up from the band
function stage(P, h, R, y, c1, c2) {
  const mk = (geo, frag, side) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { uT: { value: 0 }, uA: { value: new THREE.Color(c1) }, uB: { value: new THREE.Color(c2) } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float uT; uniform vec3 uA, uB; varying vec2 vU; void main(){ ${frag}\n#include <colorspace_fragment>\n}` }), o = new THREE.Mesh(geo, m); o.castShadow = false; o.userData.noSnow = true; h.add(o); P.upd(t => { m.uniforms.uT.value = t; }); return o; };
  const cone = mk(new THREE.CylinderGeometry(R * .97, .3, y, 40, 1, true), 'float s = .5 + .5 * sin(vU.x * 150.8 + sin(uT) * 2.); float a = pow(1. - vU.y, 1.4) * (.16 + .2 * s * s); gl_FragColor = vec4(mix(uA, uB, s), a);'); cone.position.y = y / 2 + .02; cone.renderOrder = 2;
  const g = new THREE.TorusGeometry(R, .0055, 5, 72), ring = mk(g, 'float d = step(.38, fract(vU.x * 24. - uT * .5)); float p = pow(.5 + .5 * sin(vU.x * 6.2832 * 2. - uT * 3.), 3.); gl_FragColor = vec4(mix(uA, uB, p), (.3 + .6 * p) * d);'); ring.rotation.x = PI / 2; ring.position.y = y; ring.renderOrder = 2; return [cone, ring];
}
const chainTo = (b, pts, c = '#ffffff', tip) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n = Math.max(3, Math.round(cv.getLength() / .021)), a = new THREE.Vector3(); for (let i = 0; i < n; i++) { cv.getPointAt((i + .5) / n, a); b.tor(.0095, .0032, c, a.x, a.y, a.z, 0, i % 2 ? PI / 2 : 0, 0, PI * 2, 3, 7); } };

// a dragon's head looking along +z, about .3 wide before s: a long snout with nostrils, brows, tall antlers, whiskers, fangs and a flaming mane
function drake(b, s, x = 0, y = 0, z = 0, ry = 0, rx = 0, g = ['#ffc23a', '#ffe9a0', '#ff3a4e', '#fff4d0']) {
  const p = bits(), [G1, G2, RD, IV] = g; p.ball(.112, [G1, G2], 0, .01, -.02, 1.08, .92, 1, 0, 0, 0, 16).ball(.075, G2, 0, -.022, .085, 1.02, .72, 1.25, .12, 0, 0, 14).ball(.05, G2, 0, -.02, .155, 1.35, .74, .8, 0, 0, 0, 12).ball(.052, G1, 0, -.066, .1, 1.05, .42, 1.35, -.12, 0, 0, 10);
  p.tube([[0, .075, .02], [0, .05, .08], [0, .022, .15]], k => .02 * (1 - k * .4), G1, 8, 6);
  for (const e of [-1, 1]) { p.ball(.02, G2, e * .034, .006, .182, 1, .85, .8, 0, 0, 0, 9).ball(.0065, '#7a2a1a', e * .037, .007, .198, 1, .8, .5, 0, 0, 0, 7).cone(.0085, .032, '#ffffff', e * .038, -.062, .168, PI, 0, 0, 6);
    p.ball(.034, '#ffffff', e * .063, .046, .064, .85, 1.02, .62, 0, e * .35, 0, 12).ball(.0235, '#2a0f1c', e * .067, .045, .083, .8, 1.15, .5, 0, e * .35, 0, 10).ball(.0085, '#ffffff', e * .07 + .006, .056, .095, 1, 1, .5, 0, 0, 0, 6).tube([[e * .024, .074, .1], [e * .062, .096, .092], [e * .112, .088, .05]], k => .0125 * (1 - abs(k - .4) * .9), RD, 8, 6);
    p.tube([[e * .045, .1, -.03], [e * .07, .19, -.06], [e * .115, .25, -.08], [e * .12, .34, -.07]], k => .017 * (1 - k * .72), [IV, G1], 14, 7).tube([[e * .082, .205, -.066], [e * .06, .27, -.05]], k => .0115 * (1 - k * .75), IV, 6, 6).tube([[e * .115, .255, -.08], [e * .165, .3, -.09]], k => .0105 * (1 - k * .75), IV, 6, 6);
    p.tube([[e * .055, -.012, .175], [e * .13, .0, .21], [e * .19, .06, .17], [e * .25, .05, .13], [e * .285, .1, .12]], k => .0085 * (1 - k * .78), RD, 20, 6); p.leaf(.1, .035, [G1, IV], e * .1, .035, -.03, -.3, 0, -e * 1.15, .2); }
  for (let i = 0; i < 11; i++) { const a = (i - 5) * .47, L = .15 - abs(i - 5) * .006; p.leaf(L, .04, [G1, '#ff9a2a', RD], sin(a) * .085, cos(a) * .075, -.055, -.55, 0, -a, .22); }
  const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), new THREE.Vector3(s, s, s)); for (const q of p.l) { q.applyMatrix4(M); b.l.push(q); } return b;
}
// kind: 'dragon' | 'phoenix'
export function mythicCrown(P, kind) {
  const D = kind === 'dragon', h = grp(P.head, 0, .285, -.02), GM = gold({ vertexColors: true }), RED = '#ff2440', JADE = '#18d8a0', R = .285;
  const g1 = bits(), W = '#ffffff';
  // the band
  g1.tor(R, .013, W, 0, 0, 0, PI / 2, 0, 0, PI * 2, 8, 48).tor(R * 1.015, .011, W, 0, .082, 0, PI / 2, 0, 0, PI * 2, 8, 48); for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; g1.ball(.0105, W, sin(a) * R * 1.02, .1, cos(a) * R * 1.02, 1, 1, 1, 0, 0, 0, 6); }
  const band = P.add(new THREE.CylinderGeometry(R * 1.012, R, .082, 48, 1, true), gold({ alphaMap: bandTex(D ? 'scale' : 'scroll'), alphaTest: .45 }), 0, .041, 0, h); band.userData.noSnow = true;
  // the fan: a tall row in front and a lower one behind it, like rays round the emblem
  const fan = grp(h, 0, .06, R - .035); fan.rotation.x = -.2; const fb = bits(), blade = D ? flame : plume;
  for (const [n, L, spread, z, y] of [[7, .43, 1.12, 0, 0], [6, .3, .98, .026, .01]]) for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, a = k * spread, l = L * (1 - abs(k) * .24); const g = blade(l); g.rotateX(-.05 - abs(k) * .12); g.translate(0, .055, 0); g.rotateZ(-a); g.translate(0, y, z - abs(k) * .05); fb.geo(g, z ? W : (i % 2 ? '#fff4dc' : W)); }
  fb.ball(.12, W, 0, .045, .034, 1.35, .95, .16, 0, 0, 0, 20); for (let i = 0; i < 9; i++) { const a = (i - 4) * .4; fb.ball(.028, W, sin(a) * .155, .045 + cos(a) * .11, .036, 1, 1, .45, 0, 0, 0, 9); }
  fb.mesh(fan, GM);
  // gems on the tips of the front row
  const tips = bits(); for (let i = 0; i < 7; i++) { const k = i / 3 - 1, a = k * 1.12, l = .43 * (1 - abs(k) * .24) * (D ? 1.03 : 1.05) + .062; tips.geo(new THREE.OctahedronGeometry(.017, 0), i % 2 ? (D ? JADE : '#ffb02a') : RED, sin(a) * l, cos(a) * l, -abs(k) * .05 - l * .06, 0, 0, -a, .8, 1.35, .8); }
  tips.mesh(fan, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: .12, roughness: .1, flatShading: true }));
  // wings round the band
  for (const e of [-1, 1]) { const w = grp(h, 0, .05, 0), b = bits();
    if (D) { const g = batWing(); if (e < 0) { g.scale(-1, 1, 1); } wrap(g, R + .032); b.geo(g, W); const pt = (x, y, o = .012) => { const a = e * x / (R + .032), r = R + .032 + o; return [sin(a) * r, y, cos(a) * r]; };
      for (const l of [[[.03, 0], [.12, .19], [.35, .31]], [[.03, 0], [.18, .13], [.41, .175]], [[.03, 0], [.2, .06], [.4, .035]], [[.03, 0], [.16, .0], [.28, -.055]]]) { const q = []; for (let i = 0; i <= 10; i++) { const t = i / 10, u = 1 - t; q.push(pt(u * u * l[0][0] + 2 * u * t * l[1][0] + t * t * l[2][0], u * u * l[0][1] + 2 * u * t * l[1][1] + t * t * l[2][1])); } b.tube(q, k => .0125 * (1 - k * .7), W, 14, 6); b.cone(.011, .04, W, ...q[10].map((v, i) => v + (i === 1 ? .012 : 0)), 0, 0, -e * .5, 6); } }
    else for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) { const L = (.34 - i * .035) * (1 - j * .26), a = (.62 + i * .235 + j * .1), f = plate([[.007, 0], [.02, L * .3], [.026, L * .62], [.016, L * .88], [0, L]], [slot(0, L * .42, .0065, L * .2), slot(0, L * .74, .007, L * .06)], .007, 2); f.rotateZ(-e * a); f.translate(e * (.045 + i * .006), .015 - i * .012, 0); wrap(f, R + .022 + j * .014 + i * .002); b.geo(f, j ? '#fff6e0' : W); }
    b.mesh(w, GM); const br = e; P.upd(t => { w.rotation.y = br * sin(t * 1.7) * .018; }); }
  // the emblem in the middle
  const em = grp(h, 0, .1, R + .045), eb = bits(), gm = (r, c, x, y, z, sx = 1, sy = 1.3) => { const o = P.add(new THREE.IcosahedronGeometry(r, 1), gem(c), x, y, z, em); o.scale.set(sx, sy, .55); o.rotation.z = PI / 2; if (sx === 1) o.rotation.z = 0; return o; };
  if (D) { const db = bits(); drake(db, .92, 0, .062, .015, 0, .1); db.mesh(em, metal({ metalness: .3, roughness: .22, emissiveIntensity: .2 })); for (let i = 0; i < 5; i++) { const a = (i - 2) * .55; eb.leaf(.075, .03, W, sin(a) * .02, -.055 - cos(a) * .005, .035, PI + .1, 0, a, .1); } eb.tor(.034, .008, W, 0, -.072, .062, 0, 0, 0, PI * 2, 6, 20); gm(.031, RED, 0, -.072, .064, 1, 1.12); }
  else { phoenix(P, grp(em, 0, .02, -.015), .5, { wings: false, tail: .01 }); eb.tor(.034, .008, W, 0, -.05, .072, 0, 0, 0, PI * 2, 6, 20); for (const e of [-1, 1]) eb.leaf(.09, .034, W, e * .03, -.05, .055, 0, 0, -e * 1.9, .15).leaf(.07, .028, W, e * .028, -.045, .058, 0, 0, -e * 1.35, .15); gm(.031, RED, 0, -.05, .074, 1, 1.12); }
  eb.mesh(em, GM);
  // jewels along the band, and at the back a little crest
  const jb = bits(); for (let i = 0; i < 10; i++) { const a = PI * .36 + i / 9 * PI * 1.28, s = i % 2; jb.geo(new THREE.OctahedronGeometry(s ? .021 : .016, 0), s ? RED : (D ? JADE : '#ffb02a'), sin(a) * R * 1.035, .041, cos(a) * R * 1.035, 0, a, 0, .9, 1.25, .6); g1.tor(s ? .022 : .017, .004, W, sin(a) * R * 1.03, .041, cos(a) * R * 1.03, 0, a, 0, PI * 2, 5, 14); }
  for (let i = -2; i <= 2; i++) { const g = blade(.2 - abs(i) * .035); g.rotateZ(-i * .42); g.rotateX(.1); g.translate(sin(i * .42) * .03, cos(i * .42) * .03, -abs(i) * .008); g.rotateY(PI); fbBack(g1, g, R); } g1.ball(.034, W, 0, .1, -R - .012, 1, .8, .45, 0, 0, 0, 14); jewelBack();
  function jewelBack() { jb.geo(new THREE.OctahedronGeometry(.02, 0), D ? JADE : RED, 0, .1, -R - .03, 0, 0, 0, .9, 1.1, .6); }
  function fbBack(b, g, r) { g.translate(0, .085, -r); b.geo(g, W); }
  jb.mesh(h, new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff', emissiveIntensity: .1, roughness: .1, flatShading: true })); g1.mesh(h, GM);
  // chains that hang down the sides and the back of the head, each with a drop
  for (const [a, L] of [[1.02, .2], [1.32, .27], [2.3, .2], [2.72, .26], [PI, .2], [-2.72, .26], [-2.3, .2], [-1.32, .27], [-1.02, .2]]) { const c = grp(h, sin(a) * R, -.005, cos(a) * R), b = bits(), out = y => .02 + Math.sqrt(max(0, y)) * (abs(sin(a)) * .265 + .215), pt = y => [sin(a) * out(y), -y, cos(a) * out(y)], n = 6, l = Array.from({ length: n + 1 }, (_, i) => pt(L * i / n)); chainTo(b, l, '#ffffff'); const e = pt(L + .02); b.cone(.012, .02, W, e[0], e[1] + .012, e[2], 0, 0, 0, 8); b.mesh(c, GM).castShadow = false; const q = P.add(new THREE.OctahedronGeometry(.019, 0), gem(D ? JADE : RED), e[0] * 1.02, e[1] - .018, e[2] * 1.02, c); q.scale.set(.8, 1.4, .8); q.castShadow = false; P.upd(t => { c.rotation.z = sin(t * 2.1 + a) * .035 * abs(cos(a)); c.rotation.x = sin(t * 1.8 + a * 2) * .03 * abs(sin(a)); }); }

  /* ---------- the hologram ---------- */
  const RO = .6, Y = D ? .45 : .4, tilt = grp(h, 0, 0, 0), sp = grp(tilt, 0, Y, 0); stage(P, tilt, RO, Y, D ? '#19b8ff' : '#ff7a2a', D ? '#7dffe6' : '#ffe27a');
  const hm = D ? [holo('#0084ff', '#8dfdff', '#c637ff', .03)] : [holo('#ff5a00', '#fff2a0', '#ff1460', 0), holo('#ff5a00', '#ffe88a', '#f0128a', .03)];
  if (D) { const pts = Array.from({ length: 26 }, (_, i) => { const a = -PI * 1.72 + i / 25 * PI * 1.72; return [sin(a) * RO, 0, cos(a) * RO]; }); const d = dragon(P, sp, pts, .044, { seg: 96, head: 9.4, legs: [.3, .6, .82], mat: hm[0], noHead: true }); const hb = bits(); drake(hb, .98, .02, .035, RO, PI / 2 + .06, .08, ['#8a8a8a', '#c8c8c8', '#ff3a4e', '#ffffff']); const hd = hb.mesh(sp, hm[0]); hd.castShadow = false; hd.renderOrder = 3; d.userData.mesh.userData.noSnow = true; d.userData.mesh.castShadow = false; d.userData.mesh.renderOrder = 3;
    const a = .52, pb = bits(); pb.ball(.05, '#d8fff0', sin(a) * RO, .03, cos(a) * RO, 1, 1, 1, 0, 0, 0, 14); for (let i = 0; i < 5; i++) { const q = i / 5 * PI * 2; pb.leaf(.085, .03, '#ff5a7a', sin(a) * RO, .05, cos(a) * RO, -.35, q, 0, .1); } const o = pb.mesh(sp, hm[0]); o.castShadow = false; o.renderOrder = 3; }
  else { const b = grp(sp, 0, .03, RO); b.rotation.order = 'YXZ'; b.rotation.set(.42, PI / 2, 0); b.scale.set(.92, .9, 1.18); phoenix(P, b, .66, { tail: .01, flap: 6.5, mat: hm[0] }); b.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 3; o.userData.noSnow = true; } }); P.upd(t => { b.rotation.z = -.22 + sin(t * 2) * .05; });
    const tb = bits(); for (let i = 0; i < 5; i++) { const k = i - 2, len = PI * (1.32 - abs(k) * .16), y0 = .01 + abs(k) * -.012, p = Array.from({ length: 18 }, (_, j) => { const q = j / 17, a = -.12 - q * len, w = 1 + q * 1.4; return [sin(a) * (RO + k * .028 * w), y0 + sin(q * PI * 2 + i) * .03 * q + k * .016 * q, cos(a) * (RO + k * .028 * w)]; }); tb.tube(p, q => .021 * (1 - q * .72), ['#ffe27a', '#ff9a1a', '#ff4a5a', '#e02aa0'], 40, 5); const e = p[17]; tb.ball(.042, '#ff3a9a', ...e, 1, .35, 1, 0, 0, 0, 12).ball(.026, '#fff6c0', e[0], e[1] + .008, e[2], 1, .5, 1, 0, 0, 0, 10);
      for (let j = 3; j < 17; j += 2) { const c = p[j], a = Math.atan2(c[0], c[2]); for (const s of [-1, 1]) tb.leaf(.075 - j * .0015, .02, ['#ffd84a', '#ff5a5a', '#e02aa0'], ...c, s * 1.25 - .3, a - PI / 2 + s * .25, 0, .1); } } const o = tb.mesh(sp, hm[1]); o.castShadow = false; o.renderOrder = 3; }
  P.upd(t => { for (const m of hm) m.uniforms.uT.value = t; sp.rotation.y = (t - 2) * 1.25 - .85; sp.position.y = Y + sin(t * 1.5) * .018; tilt.rotation.set(sin(t * .5) * .05 + .06, 0, cos(t * .43) * .05); fan.scale.setScalar(1 + sin(t * 1.9) * .012); });
  return h;
}
