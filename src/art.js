// Surfaces made in Blender (tools/blender/*.py render them, tools/art_post.py packs them into tex/).
// The pictures load in the background: until one arrives, a plain colour of about the same shade shows.
import { THREE, CTX } from './core.js';

const LD = new THREE.TextureLoader(), IMG = new Map();
function onImage(name, f) {
  let e = IMG.get(name);
  if (!e) { e = { img: null, wait: [] }; IMG.set(name, e); LD.load('tex/' + name, t => { e.img = t.image; const w = e.wait; e.wait = null; w.forEach(g => g(e.img)); }, undefined, () => {}); }
  if (e.img) f(e.img); else e.wait.push(f);
}
// start fetching the common ones while the intro plays
export function preloadArt() { for (const n of ['grass.jpg', 'grass_n.jpg', 'pavers.jpg', 'pavers_n.jpg', 'fur.jpg', 'iris.jpg', 'sky_day.jpg', 'sky_sunset.jpg', 'sky_night.jpg']) onImage(n, () => {}); }

const aniso = () => CTX.renderer ? Math.min(8, CTX.renderer.capabilities.getMaxAnisotropy()) : 4;
const holder = col => { const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 2, 2); return c; };
// a repeating texture from tex/<name>; `stand` is the colour shown until the picture has loaded
export function artTex(name, rx = 1, ry = 1, { srgb = true, stand = '#808080' } = {}) {
  const t = new THREE.Texture(holder(stand)); t.needsUpdate = true;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = aniso();
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  onImage(name, img => { t.dispose(); t.image = img; t.needsUpdate = true; });
  return t;
}

// Ground materials. `pre` is a shader step that the snow patch (snow.js) keeps when it adds snow.
const MAT = (o, pre, key) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .95, metalness: 0 }, o)); if (pre) { m.userData.pre = pre; m.userData.preKey = key; m.onBeforeCompile = pre; m.customProgramCacheKey = () => key; } return m; };
// sample the picture twice at two sizes and blend, so a big lawn never shows a repeating grid
const ANTI_TILE = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(map, vMapUv * .29 + vec2(.17, .43)), .38);
  diffuseColor *= sampledDiffuseColor;
#endif`); };

export function grassMat(tint, rep) {
  const c = new THREE.Color('#ffffff').lerp(new THREE.Color(tint), .2).multiplyScalar(1.28);
  return MAT({ color: c, map: artTex('grass.jpg', rep, rep, { stand: '#5f8f3c' }), normalMap: artTex('grass_n.jpg', rep, rep, { srgb: false, stand: '#8080ff' }), normalScale: new THREE.Vector2(.9, .9) }, CTX.q === 'high' ? ANTI_TILE : null, 'artGrass');
}
export function sandMat(rx, ry) {
  return MAT({ map: artTex('sand.jpg', rx, ry, { stand: '#e0c896' }), normalMap: artTex('sand_n.jpg', rx, ry, { srgb: false, stand: '#8080ff' }), normalScale: new THREE.Vector2(.7, .7) }, CTX.q === 'high' ? ANTI_TILE : null, 'artSand');
}
// two-tone stone pavers: the picture holds the stone's light and shade (red) and which stones are colour A (green) or B (blue)
// soft (0..1): how far the dark gaps between the stones are lifted, for bright, freshly swept paving
export function paverMat(a, b, grout, rx, ry, soft = 0) {
  const U = { uSoft: { value: soft }, uPA: { value: new THREE.Color(a) }, uPB: { value: new THREE.Color(b) }, uPG: { value: new THREE.Color(grout) } };
  const pre = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = 'uniform vec3 uPA, uPB, uPG; uniform float uSoft;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 ptx = texture2D(map, vMapUv); float pa = ptx.g, pb = ptx.b;
  diffuseColor.rgb *= mix(pow(ptx.r, 2.2) * 1.2, .96 + .34 * ptx.r, uSoft) * (uPA * pa + uPB * pb + uPG * clamp(1. - pa - pb, 0., 1.));
#endif`);
  };
  return MAT({ map: artTex('pavers.jpg', rx, ry, { srgb: false, stand: '#d0d0d0' }), normalMap: artTex('pavers_n.jpg', rx, ry, { srgb: false, stand: '#8080ff' }), roughness: .82 }, pre, 'artPavers');
}

// Asphalt with painted road lines: the Blender asphalt is drawn into a canvas and the lines painted over it.
export function asphaltCanvas(lines = true) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'); c.__tx = [];
  const paint = img => {
    if (img) { g.drawImage(img, 0, 0, 512, 512); g.drawImage(img, 0, 512, 512, 512); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgb(62,62,68)'; g.fillRect(0, 0, 512, 1024); g.globalCompositeOperation = 'source-over'; } else { g.fillStyle = '#4e4d52'; g.fillRect(0, 0, 512, 1024); }
    // tyre-polished lanes
    for (const x of [128, 384]) { const gr = g.createLinearGradient(x - 80, 0, x + 80, 0); gr.addColorStop(0, 'rgba(20,20,24,0)'); gr.addColorStop(.5, 'rgba(20,20,24,.16)'); gr.addColorStop(1, 'rgba(20,20,24,0)'); g.fillStyle = gr; g.fillRect(x - 80, 0, 160, 1024); }
    if (lines) {
      g.globalAlpha = .9; g.fillStyle = '#efece2'; for (let y = 0; y < 1024; y += 256) g.fillRect(248, y, 16, 140);
      g.fillStyle = '#e2c34a'; g.fillRect(20, 0, 12, 1024); g.fillRect(480, 0, 12, 1024); g.globalAlpha = 1;
      // worn paint: let the stones show through the lines
      if (img) { g.globalAlpha = .35; g.globalCompositeOperation = 'multiply'; g.drawImage(img, 0, 0, 512, 512); g.drawImage(img, 0, 512, 512, 512); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    }
    for (const t of c.__tx) t.needsUpdate = true;
  };
  paint(null); onImage('asphalt.jpg', paint); c.__art = true;
  return c;
}

// The physical sky Blender rendered, as soft light and reflections for every material outdoors.
const ENVS = {};
export function loadSkies(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  for (const k of ['day', 'sunset', 'night']) onImage('sky_' + k + '.jpg', img => {
    const t = new THREE.Texture(img); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
    ENVS[k] = pm.fromEquirectangular(t).texture; t.dispose();
  });
}
export const skyEnv = k => ENVS[k] || null;
export const skiesIn = () => Promise.all(['day', 'sunset', 'night'].map(k => new Promise(r => onImage('sky_' + k + '.jpg', () => r())))); // (ask after loadSkies: then the lights are made too)

// Kitty pictures: fine hair detail and the iris
export function furDetail(cb) { onImage('fur.jpg', cb); }
export function irisImage(cb) { onImage('iris.jpg', cb); }
