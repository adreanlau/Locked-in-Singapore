// The second wave of e-scooter designs (rs10 onwards). makeScooter() calls XB[design.x](ctx) to add each
// design's own head and extras, and scooterSvg() uses SVGX[design.x] for the little Wonder Vault picture.
import { THREE, PI } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TEX = {};
function ctex(key, w, h, draw, rep) {
  if (TEX[key]) return TEX[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } TEX[key] = t; return t;
}
const melonTex = () => ctex('melon', 128, 256, (g, w, h) => { g.fillStyle = '#ff6f86'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1a1e';
  for (let i = 0; i < 26; i++) { const x = 14 + (i * 37) % 100, y = 10 + (i * 53) % 236; g.beginPath(); g.ellipse(x, y, 3, 6, .3, 0, 7); g.fill(); } });
const candyTex = () => ctex('candy', 64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8263a';
  for (let k = -2; k < 3; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + 16, 0); g.lineTo(k * 32 + 16 + 64, 64); g.lineTo(k * 32 + 64, 64); g.fill(); } }, [2, 6]);
const waffleTex = () => ctex('waffle', 64, 64, (g, w, h) => { g.fillStyle = '#d9a061'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a86a32'; g.lineWidth = 4;
  for (let k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); } }, [3, 2]);
const scaleTex = () => ctex('scales', 64, 64, (g, w, h) => { g.fillStyle = '#7cc8f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff'; g.lineWidth = 3;
  for (let y = 0; y < 80; y += 16) for (let x = (y / 16 % 2) * 8 - 8; x < 72; x += 16) { g.beginPath(); g.arc(x, y, 8, 0, PI); g.stroke(); } }, [4, 1]);
const seedTex = () => ctex('seeds', 64, 64, (g, w, h) => { g.fillStyle = '#6a3a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a1e0c';
  for (let i = 0; i < 70; i++) { const a = i * 2.4, r = Math.sqrt(i) * 3.6; g.beginPath(); g.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 1.6, 0, 7); g.fill(); } });
// a little robot face: eyes open on the left half, happy closed eyes on the right half (for blinking)
const roboTex = () => ctex('robo', 256, 128, (g) => {
  for (const [ox, shut] of [[0, 0], [128, 1]]) { g.fillStyle = '#1a1e2e'; g.fillRect(ox, 0, 128, 128); g.fillStyle = '#ff5ca8'; g.strokeStyle = '#ff5ca8'; g.lineWidth = 9; g.lineCap = 'round';
    for (const ex of [36, 92]) { if (shut) { g.beginPath(); g.moveTo(ox + ex - 14, 58); g.lineTo(ox + ex, 44); g.lineTo(ox + ex + 14, 58); g.stroke(); } else { g.beginPath(); g.roundRect(ox + ex - 12, 34, 24, 30, 8); g.fill(); g.fillStyle = '#fff'; g.fillRect(ox + ex - 6, 39, 7, 7); g.fillStyle = '#ff5ca8'; } }
    g.beginPath(); g.moveTo(ox + 52, 86); g.quadraticCurveTo(ox + 64, 98, ox + 76, 86); g.stroke(); g.fillStyle = 'rgba(255,140,200,.5)'; g.beginPath(); g.arc(ox + 22, 84, 9, 0, 7); g.arc(ox + 106, 84, 9, 0, 7); g.fill(); } });

const leafGeo = (L, w) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(w, L * .5, 0, L); s.quadraticCurveTo(-w, L * .5, 0, 0); return new THREE.ShapeGeometry(s, 6); };
const gearShape = (r, n) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * PI * 2, rr = (i % 4 < 2) ? r : r * .78; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, r * .3, 0, PI * 2, true); s.holes.push(h); return s; };
const halfDisc = r => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, PI, false); s.closePath(); return s; };
function glowSprite(c, col, s, op = .9) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: c.dotTex(), color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op })); sp.scale.setScalar(s); return sp; }
function hover(c) { for (const w of c.wheels) w.visible = false; c.fe.visible = false; }
const tube = (pts, r, m, seg = 20) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 6), m); o.castShadow = true; return o; };

// ---------- the builders: c = { D, g, stem, add, body, trim, white, chrome, tape, live, wheels, fe, beam, std, glowM, dotTex, roundLight } ----------
export const XB = {
  ufo(c) { // a flying saucer with chasing rim lights and a pulsing tractor beam; a little alien light with antennae
    const { g, add, stem, std, glowM, live } = c; hover(c);
    const sau = new THREE.Group(); sau.position.y = .1; g.add(sau);
    const hull = add(new THREE.SphereGeometry(.6, 36, 14), c.body, 0, 0, 0, sau); hull.scale.set(1, .13, 1.08);
    const rim = add(new THREE.TorusGeometry(.6, .026, 8, 56), c.trim, 0, 0, 0, sau); rim.rotation.x = PI / 2; rim.scale.set(1, 1.08, 1);
    const lm = [], LN = 16; for (let i = 0; i < LN; i++) { const a = i / LN * PI * 2, m = glowM('#7af0c0'); const l = add(new THREE.SphereGeometry(.03, 8, 6), m, Math.cos(a) * .61, 0, Math.sin(a) * .66, sau); l.castShadow = false; lm.push(m); }
    const under = add(new THREE.CircleGeometry(.22, 24), glowM('#c8fff0'), 0, -.08, 0, sau); under.rotation.x = PI / 2; under.castShadow = false;
    const beamM = new THREE.MeshBasicMaterial({ color: '#7af0c0', transparent: true, opacity: .25, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(.2, .45, .08, 24, 1, true), beamM); cone.position.y = -.12; sau.add(cone);
    const rip = new THREE.Mesh(new THREE.RingGeometry(.3, .34, 32), beamM.clone()); rip.rotation.x = -PI / 2; rip.position.y = .015; g.add(rip);
    // alien light: green glow in a glass bubble, two bobbing antennae
    c.roundLight('#8af5b0'); const bub = new THREE.Mesh(new THREE.SphereGeometry(.085, 18, 14), new THREE.MeshPhysicalMaterial({ color: '#e8fff6', transparent: true, opacity: .28, roughness: .05, clearcoat: 1 })); bub.position.set(0, .69, .05); stem.add(bub);
    const balls = [];
    for (const sx of [-1, 1]) { const a = add(new THREE.CylinderGeometry(.006, .006, .12, 6), c.chrome, sx * .04, .8, .03, stem); a.rotation.z = -sx * .4; const b = add(new THREE.SphereGeometry(.022, 10, 8), glowM('#b6ff7a'), sx * .066, .86, .03, stem); b.castShadow = false; balls.push(b); }
    live.push((dt, t, sp) => { sau.rotation.y += dt * (1.2 + sp * .15); for (let i = 0; i < LN; i++) lm[i].color.setHSL(((i / LN * 2 - t * .6) % 1 + 1) % 1 * .25 + .38, 1, Math.sin(i - t * 8) > .3 ? .7 : .45);
      const u = (t * .7) % 1; rip.scale.setScalar(.6 + u * 1.4); rip.material.opacity = .45 * (1 - u); beamM.opacity = .2 + Math.sin(t * 6) * .08; balls.forEach((b, i) => b.position.y = .86 + Math.sin(t * 5 + i * 2) * .012); });
  },
  sunflower(c) { // a big sunflower around the headlight, sunflower wheels, leaves on the stem and two busy bees
    const { g, add, stem, std, live } = c; c.roundLight();
    const pet = std('#ffd23a', { roughness: .55 }), pet2 = std('#ffb81f', { roughness: .55 }), brown = std('#ffffff', { map: seedTex(), roughness: .9 }), leaf = std('#5aa83c', { roughness: .6, side: THREE.DoubleSide });
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; const p = add(new THREE.SphereGeometry(.026, 8, 6), i % 2 ? pet2 : pet, Math.cos(a) * .09, .68 + Math.sin(a) * .09, .045 - (i % 2) * .006, stem); p.scale.set(.6, 1.7, .3); p.rotation.z = a - PI / 2; }
    const ring = add(new THREE.TorusGeometry(.056, .016, 8, 22), brown, 0, .68, .062, stem); ring.castShadow = false;
    for (const [y, sx] of [[.3, 1], [.42, -1]]) { const l = new THREE.Mesh(leafGeo(.16, .05), leaf); l.position.set(sx * .02, y, 0); l.rotation.set(0, PI / 2, -sx * 1.1); stem.add(l); }
    for (const w of c.wheels) for (const sx of [-1, 1]) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; const p = add(new THREE.SphereGeometry(.016, 6, 5), pet, sx * .036, Math.sin(a) * .05, Math.cos(a) * .05, w); p.scale.set(.3, .6, 1.4); p.rotation.x = -a; p.castShadow = false; }
    for (const sx of [-1, 1]) for (const z of [.3, -.05, -.32]) { const l = new THREE.Mesh(leafGeo(.15, .045), leaf); l.position.set(sx * .19, .13, z); l.rotation.set(-PI / 2, 0, -sx * 1.3); l.rotation.order = 'YXZ'; g.add(l); }
    const bees = []; const yb = std('#ffd23a', { roughness: .4 }), bk = std('#2a2730'), wing = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75, side: THREE.DoubleSide });
    for (let i = 0; i < 2; i++) { const b = new THREE.Group(); stem.add(b); const bd = add(new THREE.SphereGeometry(.022, 10, 8), yb, 0, 0, 0, b); bd.scale.set(1, 1, 1.4); const st = add(new THREE.TorusGeometry(.019, .005, 5, 14), bk, 0, 0, 0, b); st.scale.set(1, 1.05, 1);
      const ws = [-1, 1].map(sx => { const w = new THREE.Mesh(new THREE.CircleGeometry(.018, 10), wing); w.position.set(sx * .012, .018, 0); w.rotation.x = -PI / 2; b.add(w); return w; }); bees.push({ b, ws }); }
    live.push((dt, t) => bees.forEach(({ b, ws }, i) => { const a = t * 1.5 + i * PI; b.position.set(Math.cos(a) * .2, .72 + Math.sin(t * 3 + i) * .05, .05 + Math.sin(a) * .2); b.rotation.y = -a; ws.forEach((w, k) => w.rotation.z = (k ? 1 : -1) * Math.sin(t * 50) * .6); }));
  },
  boba(c) { // a bubble tea cup on the handlebar with a fat straw, and chewy pearls that bounce along the deck
    const { g, add, stem, std, live } = c; c.roundLight();
    const cup = new THREE.Group(); cup.position.set(0, .96, 0); stem.add(cup);
    add(new THREE.CylinderGeometry(.062, .05, .14, 18, 1, true), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .35, roughness: .05, side: THREE.DoubleSide }), 0, 0, 0, cup);
    add(new THREE.CylinderGeometry(.056, .046, .11, 18), std('#c9a27e', { roughness: .5 }), 0, -.012, 0, cup);
    const pearlM = std('#2a1a12', { roughness: .15, metalness: .1 });
    for (let i = 0; i < 6; i++) { const a = i * 1.1; add(new THREE.SphereGeometry(.014, 8, 6), pearlM, Math.cos(a) * .028, -.052, Math.sin(a) * .028, cup); }
    add(new THREE.SphereGeometry(.064, 18, 8, 0, PI * 2, 0, PI / 2), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .5, roughness: .05 }), 0, .07, 0, cup).scale.y = .4;
    const straw = add(new THREE.CylinderGeometry(.011, .011, .2, 10), std('#ff7eb6', { roughness: .4 }), .012, .1, 0, cup); straw.rotation.z = -.2;
    const pearls = [];
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) { const p = add(new THREE.SphereGeometry(.03, 12, 10), pearlM, sx * .21, .16, .4 - i * .13); pearls.push(p); }
    live.push((dt, t, sp) => { const k = Math.min(1, .2 + sp / 5); pearls.forEach((p, i) => p.position.y = .16 + Math.abs(Math.sin(t * 7 + i * .8)) * .03 * k); cup.rotation.y = Math.sin(t * 2) * .2; });
  },
  melon(c) { // a juicy watermelon: seedy pink grip tape, slice wheels and a slice on the headlight
    const { add, stem, std, live } = c; c.roundLight();
    c.tape.map = melonTex(); c.tape.color.set('#ffffff'); c.tape.needsUpdate = true;
    const pink = std('#ffffff', { map: melonTex(), roughness: .6 }), green = std('#3fae5a', { roughness: .5 }), pale = std('#e8f8d8', { roughness: .6 });
    const sl = new THREE.Group(); sl.position.set(0, .73, .03); stem.add(sl);
    const ex = (r, d, m, z) => { const o = new THREE.Mesh(new THREE.ExtrudeGeometry(halfDisc(r), { depth: d, bevelEnabled: true, bevelSize: .005, bevelThickness: .005, bevelSegments: 1, curveSegments: 16 }), m); o.position.z = z; o.castShadow = true; sl.add(o); return o; };
    ex(.105, .02, green, -.012); ex(.092, .024, pale, -.01); ex(.08, .028, pink, -.008);
    for (const w of c.wheels) for (const sx of [-1, 1]) { const d = add(new THREE.CircleGeometry(.07, 20), pink, sx * .037, 0, 0, w); d.rotation.y = sx * PI / 2; d.castShadow = false; const r = add(new THREE.TorusGeometry(.07, .008, 6, 24), green, sx * .036, 0, 0, w); r.rotation.y = PI / 2; r.castShadow = false; }
    live.push((dt, t) => { sl.rotation.z = Math.sin(t * 3) * .08; });
  },
  unicorn(c) { // a golden horn, a flowing rainbow mane and a rainbow tail that streams behind you
    const { g, add, stem, std, live } = c;
    const horn = add(new THREE.ConeGeometry(.02, .15, 14), std('#ffd84a', { metalness: .6, roughness: .25, emissive: '#ffb020', emissiveIntensity: .25 }), 0, .79, .07, stem); horn.rotation.x = .45;
    for (let i = 0; i < 4; i++) { const r = add(new THREE.TorusGeometry(.016 - i * .003, .003, 5, 14), std('#fff2a8', { metalness: .6, roughness: .3 }), 0, .755 + i * .025, .055 + i * .011, stem); r.rotation.x = PI / 2 + .45; r.castShadow = false; }
    const RB = ['#ff5c8a', '#ffa34a', '#ffe24a', '#5ce08a', '#5cc8ff', '#b07aff'], mats = RB.map(col => std(col, { roughness: .5 }));
    const mane = new THREE.Group(); stem.add(mane);
    mats.forEach((m, i) => mane.add(tube([[(i - 2.5) * .012, .76, .0], [(i - 2.5) * .018, .74, -.06], [(i - 2.5) * .02, .66, -.1], [(i - 2.5) * .022, .56, -.08]], .011, m, 12)));
    const tail = new THREE.Group(); tail.position.set(0, .22, -.56); g.add(tail);
    mats.forEach((m, i) => tail.add(tube([[0, 0, 0], [(i - 2.5) * .02, .06, -.1], [(i - 2.5) * .05, .03, -.24], [(i - 2.5) * .07, -.06, -.34]], .014, m, 14)));
    live.push((dt, t, sp) => { tail.rotation.y = Math.sin(t * 3) * .18; tail.rotation.x = -Math.min(.4, sp * .04) + Math.sin(t * 5) * .05; mane.rotation.x = -Math.min(.3, sp * .03) + Math.sin(t * 4) * .04; });
  },
  panda(c) { // a panda face on the light, a bamboo stem with leaves and black paws on the deck ends
    const { add, stem, std, g } = c; c.roundLight('#ffffff');
    const bk = std('#2a2730', { roughness: .6 }), shine = std('#ffffff', { roughness: .2 });
    for (const sx of [-1, 1]) { add(new THREE.SphereGeometry(.028, 12, 10), bk, sx * .052, .735, .035, stem);
      const p = add(new THREE.SphereGeometry(.018, 12, 10), bk, sx * .022, .685, .068, stem); p.scale.set(.85, 1.15, .35); p.rotation.z = sx * .5; p.castShadow = false;
      const e = add(new THREE.SphereGeometry(.006, 8, 6), shine, sx * .02, .69, .075, stem); e.castShadow = false; }
    add(new THREE.SphereGeometry(.008, 8, 6), bk, 0, .665, .074, stem).scale.set(1.3, .8, .6);
    const bam = std('#7ac24a', { roughness: .5 }), bam2 = std('#4a8a2a', { roughness: .5 }), leaf = std('#5aa83c', { roughness: .6, side: THREE.DoubleSide });
    add(new THREE.CylinderGeometry(.036, .04, .6, 12), bam, 0, .3, 0, stem);
    for (const y of [.08, .24, .4, .56]) { const r = add(new THREE.TorusGeometry(.039, .008, 6, 16), bam2, 0, y, 0, stem); r.rotation.x = PI / 2; r.castShadow = false; }
    for (const [y, sx, k] of [[.24, 1, 0], [.4, -1, 1], [.56, 1, 2]]) for (let j = 0; j < 2; j++) { const l = new THREE.Mesh(leafGeo(.13, .03), leaf); l.position.set(sx * .035, y, 0); l.rotation.set(0, PI / 2 + j * .5, -sx * (1 + j * .35 + k * .05)); stem.add(l); }
    for (const z of [.47, -.47]) add(new RoundedBoxGeometry(.37, .085, .1, 2, .03), bk, 0, .15, z);
    for (const w of c.wheels) w.children.forEach(o => { if (o.geometry && o.geometry.type === 'CylinderGeometry') o.material = bk; });
  },
  icecream(c) { // two scoops on a waffle cone with sprinkles and a cherry, and drips along the deck
    const { add, stem, std, g, live } = c; c.roundLight('#ffe6f0');
    const cone = add(new THREE.ConeGeometry(.06, .18, 18), std('#ffffff', { map: waffleTex(), roughness: .8 }), 0, .6, .03, stem); cone.rotation.x = PI;
    const top = new THREE.Group(); top.position.set(0, .7, .03); stem.add(top);
    const s1 = add(new THREE.SphereGeometry(.07, 18, 14), std('#ffb6d0', { roughness: .7 }), 0, .07, 0, top), s2 = add(new THREE.SphereGeometry(.062, 18, 14), std('#bff0e0', { roughness: .7 }), 0, .17, 0, top);
    add(new THREE.SphereGeometry(.022, 12, 10), std('#e8263a', { roughness: .2 }), 0, .245, 0, top);
    add(new THREE.CylinderGeometry(.003, .003, .05, 5), std('#5a8a2a'), .01, .28, 0, top).rotation.z = -.4;
    const SP = ['#ff5c8a', '#ffe24a', '#5cc8ff', '#5ce08a', '#b07aff', '#ffffff'];
    for (let i = 0; i < 26; i++) { const which = i % 2, r = which ? .062 : .07, y0 = which ? .17 : .07, u = Math.random() * .8 + .1, a = Math.random() * PI * 2, ph = Math.acos(1 - u * 1.3);
      const s = add(new THREE.CylinderGeometry(.004, .004, .016, 5), std(SP[i % SP.length], { roughness: .4 }), Math.sin(ph) * Math.cos(a) * r, y0 + Math.cos(ph) * r, Math.sin(ph) * Math.sin(a) * r, top); s.rotation.set(Math.random() * 3, Math.random() * 3, 0); s.castShadow = false; }
    const drip = std('#fff6fa', { roughness: .5 });
    for (const sx of [-1, 1]) for (let i = 0; i < 7; i++) { const d = add(new THREE.SphereGeometry(.024, 10, 8), drip, sx * .185, .1, .4 - i * .135); d.scale.set(.6, 1.2 + (i % 3) * .5, .9); d.castShadow = false; }
    live.push((dt, t) => { s2.position.x = Math.sin(t * 2.4) * .006; });
  },
  merlion(c) { // a lion head with a curly mane that sprays a fountain of water, scaly sides and a fish tail
    const { g, add, stem, std, live } = c; c.roundLight('#f4f1ea');
    const mane = std('#e8c87a', { roughness: .55 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; add(new THREE.SphereGeometry(.024, 10, 8), mane, Math.cos(a) * .072, .68 + Math.sin(a) * .072, .03, stem); }
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(.007, 8, 6), std('#2a2730'), sx * .022, .7, .072, stem);
    const N = 18, drop = new THREE.InstancedMesh(new THREE.SphereGeometry(.014, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#8fe0ff', transparent: true, opacity: .75, roughness: .05, emissive: '#3aa8e0', emissiveIntensity: .3 }), N); drop.frustumCulled = false; stem.add(drop);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    const sc = std('#ffffff', { map: scaleTex(), roughness: .4 });
    for (const sx of [-1, 1]) add(new RoundedBoxGeometry(.02, .06, .8, 2, .008), sc, sx * .19, .15, 0);
    const tf = new THREE.Shape(); tf.moveTo(0, 0); tf.quadraticCurveTo(-.06, .08, -.11, .14); tf.quadraticCurveTo(-.04, .1, 0, .07); tf.quadraticCurveTo(.04, .1, .11, .14); tf.quadraticCurveTo(.06, .08, 0, 0);
    const tail = new THREE.Mesh(new THREE.ExtrudeGeometry(tf, { depth: .014, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }), c.trim); tail.rotation.set(-1.2, 0, 0); tail.position.set(0, .2, -.56); tail.castShadow = true; g.add(tail);
    live.push((dt, t, sp) => { for (let i = 0; i < N; i++) { const u = ((t * .9 + i / N) % 1), z = .08 + u * .5, y = .66 + u * .32 - u * u * .62;
      p.set(Math.sin(i * 2.1) * .015 * u, y, z); s.setScalar(1 - u * .5); m4.compose(p, q, s); drop.setMatrixAt(i, m4); } drop.instanceMatrix.needsUpdate = true; tail.rotation.z = Math.sin(t * 3) * .2; });
  },
  robo(c) { // a little robot: a blinking screen face, an antenna, kitty ears and spinning gears on the deck
    const { add, stem, std, glowM, live } = c;
    add(new RoundedBoxGeometry(.17, .13, .08, 3, .02), c.body, 0, .69, .03, stem);
    const ft = roboTex().clone(); ft.repeat.set(.5, 1); ft.needsUpdate = true;
    const face = add(new THREE.PlaneGeometry(.14, .1), new THREE.MeshBasicMaterial({ map: ft }), 0, .69, .072, stem); face.castShadow = false;
    for (const sx of [-1, 1]) { const e = add(new THREE.ConeGeometry(.026, .05, 4), c.trim, sx * .055, .77, .03, stem); e.rotation.z = -sx * .3; }
    add(new THREE.CylinderGeometry(.005, .005, .08, 6), c.chrome, 0, .79, .03, stem);
    const ball = add(new THREE.SphereGeometry(.018, 10, 8), glowM('#ff5ca8'), 0, .84, .03, stem); ball.castShadow = false;
    const halo = glowSprite(c, '#ff5ca8', .12); halo.position.set(0, .84, .03); stem.add(halo);
    c.beam.material.color.set('#ff9ad0');
    const gm = std('#ffd84a', { metalness: .7, roughness: .3 }), gears = [];
    for (const sx of [-1, 1]) for (const [z, r] of [[.22, .07], [.06, .05], [-.22, .065]]) { const ge = add(new THREE.ExtrudeGeometry(gearShape(r, 8), { depth: .012, bevelEnabled: false }), gm, sx * .19, .15, z); ge.rotation.y = sx * PI / 2; gears.push([ge, r]); }
    const leds = []; for (let i = 0; i < 4; i++) { const m = glowM('#38f0ff'); add(new THREE.BoxGeometry(.03, .02, .01), m, -.06 + i * .04, .17, -.52).castShadow = false; leds.push(m); }
    let blink = 2;
    live.push((dt, t, sp) => { blink -= dt; ft.offset.x = blink < .15 ? .5 : 0; if (blink < 0) blink = 2 + Math.random() * 3; ball.material.color.setHSL(.92, 1, Math.sin(t * 6) > 0 ? .7 : .45); halo.material.opacity = Math.sin(t * 6) > 0 ? .9 : .3;
      gears.forEach(([ge, r], i) => ge.rotation.z += dt * (1 + sp) * (i % 2 ? -1 : 1) * .05 / r); leds.forEach((m, i) => m.color.setHSL(.5, 1, (Math.floor(t * 4) % 4) === i ? .7 : .3)); });
  },
  jelly(c) { // a glowing jellyfish: hovers with no wheels, a pulsing dome over the light and wavy tentacles
    const { g, add, stem, std, glowM, live } = c; hover(c); c.roundLight();
    const jm = new THREE.MeshPhysicalMaterial({ color: '#f2b8ff', transparent: true, opacity: .55, roughness: .1, clearcoat: 1, emissive: '#c77aff', emissiveIntensity: .45, side: THREE.DoubleSide });
    const dome = new THREE.Group(); dome.position.set(0, .7, .03); stem.add(dome);
    add(new THREE.SphereGeometry(.12, 24, 12, 0, PI * 2, 0, PI / 2), jm, 0, 0, 0, dome).castShadow = false;
    const fr = add(new THREE.TorusGeometry(.115, .012, 6, 30), jm, 0, 0, 0, dome); fr.rotation.x = PI / 2; fr.castShadow = false;
    const tm = new THREE.MeshPhysicalMaterial({ color: '#c9f0ff', transparent: true, opacity: .7, emissive: '#7af0ff', emissiveIntensity: .5, roughness: .2 });
    const tents = [];
    const mk = (parent, x, y, z, len, r) => { const piv = new THREE.Group(); piv.position.set(x, y, z); parent.add(piv); piv.add(tube([[0, 0, 0], [0, -len * .35, -len * .25], [0, -len * .6, -len * .6], [0, -len * .75, -len]], r, tm, 12)); tents.push(piv); return piv; };
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; mk(dome, Math.cos(a) * .08, -.01, Math.sin(a) * .08, .16, .006); }
    for (const sx of [-1, 1]) for (const z of [.35, .1, -.15, -.4]) mk(g, sx * .15, .11, z, .32, .012);
    const pods = [.42, -.42].map(z => { const s = glowSprite(c, '#c77aff', .5, .7); s.position.set(0, .06, z); g.add(s); return s; });
    const bubs = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: .4, roughness: 0, clearcoat: 1 })); b.userData.ph = i / 6; g.add(b); bubs.push(b); }
    live.push((dt, t, sp) => { const k = 1 + Math.sin(t * 3) * .08; dome.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
      tents.forEach((p, i) => { p.rotation.x = Math.sin(t * 3 + i * .7) * .25 - Math.min(.5, sp * .05); p.rotation.z = Math.sin(t * 2.2 + i) * .15; });
      pods.forEach((s, i) => s.material.opacity = .5 + Math.sin(t * 4 + i * 3) * .2);
      bubs.forEach((b, i) => { const u = (t * .35 + b.userData.ph) % 1; b.position.set(Math.sin(i * 2.4) * .3, .2 + u * 1.2, Math.cos(i * 1.7) * .4 - u * .2); b.scale.setScalar(.6 + u * .8); b.material.opacity = .45 * (1 - u); }); });
  },
  sleigh(c) { // Christmas only: a red sleigh on golden runners, a candy cane stem, reindeer antlers with a glowing nose,
    // jingle bells, holly and a present on the back
    const { g, add, stem, std, glowM, live } = c; hover(c); c.roundLight('#8a5a3a');
    const gold = std('#f2c14e', { metalness: .65, roughness: .25, emissive: '#b07a10', emissiveIntensity: .2 }), brown = std('#8a5a3a', { roughness: .7 });
    add(new THREE.CylinderGeometry(.033, .039, .78, 14), std('#ffffff', { map: candyTex(), roughness: .35 }), 0, .4, 0, stem);
    for (const sx of [-1, 1]) {
      g.add(tube([[sx * .2, .03, -.6], [sx * .2, .025, 0], [sx * .2, .03, .46], [sx * .2, .1, .62], [sx * .2, .2, .6], [sx * .2, .19, .5], [sx * .2, .14, .52]], .014, gold, 40));
      for (const z of [.3, 0, -.35]) add(new THREE.CylinderGeometry(.009, .009, .1, 6), gold, sx * .2, .075, z);
      add(new RoundedBoxGeometry(.03, .11, .86, 2, .012), c.body, sx * .2, .17, 0);
      g.add(tube([[sx * .21, .225, -.43], [sx * .21, .23, .43]], .01, gold, 6));
      for (let i = 0; i < 3; i++) g.add(tube([[sx * .216, .14, .25 - i * .25], [sx * .218, .18, .2 - i * .25], [sx * .216, .15, .15 - i * .25], [sx * .218, .17, .12 - i * .25]], .005, gold, 10));
      const ant = new THREE.Group(); ant.position.set(sx * .04, .73, .03); stem.add(ant);
      ant.add(tube([[0, 0, 0], [sx * .03, .06, -.01], [sx * .06, .12, -.02]], .007, brown, 8), tube([[sx * .025, .05, -.01], [sx * .065, .07, 0]], .006, brown, 6), tube([[sx * .045, .09, -.015], [sx * .02, .13, -.01]], .006, brown, 6));
    }
    const nose = add(new THREE.SphereGeometry(.018, 12, 10), glowM('#ff2a3a'), 0, .675, .08, stem); nose.castShadow = false;
    const nh = glowSprite(c, '#ff3a4a', .16); nh.position.set(0, .675, .09); stem.add(nh);
    for (const sx of [-1, 1]) add(new THREE.SphereGeometry(.007, 8, 6), std('#2a2730'), sx * .022, .7, .07, stem);
    const bells = [];
    for (const sx of [-1, 1]) { const b = new THREE.Group(); b.position.set(sx * .13, .8, .01); stem.add(b); add(new THREE.SphereGeometry(.024, 12, 10), gold, 0, -.03, 0, b); add(new THREE.TorusGeometry(.007, .002, 4, 10), gold, 0, -.003, 0, b); bells.push(b); }
    const hl = std('#2f8a46', { roughness: .5, side: THREE.DoubleSide }), berry = std('#e8263a', { roughness: .25 });
    for (const sx of [-1, 1]) { const l = new THREE.Mesh(leafGeo(.07, .025), hl); l.position.set(0, .45, .045); l.rotation.set(0, 0, sx * 1.1); stem.add(l); }
    for (const [x, y] of [[-.01, .455], [.01, .455], [0, .47]]) add(new THREE.SphereGeometry(.011, 8, 6), berry, x, y, .05, stem);
    const box = new THREE.Group(); box.position.set(0, .28, -.42); g.add(box);
    add(new RoundedBoxGeometry(.16, .14, .14, 2, .015), std('#2f8a46', { roughness: .5 }), 0, 0, 0, box);
    add(new THREE.BoxGeometry(.165, .145, .03), gold, 0, 0, 0, box); add(new THREE.BoxGeometry(.03, .145, .145), gold, 0, 0, 0, box);
    for (const sx of [-1, 1]) { const bw = add(new THREE.TorusGeometry(.025, .008, 6, 12), gold, sx * .022, .085, 0, box); bw.rotation.y = PI / 2; bw.scale.set(1, .7, 1); }
    const flakes = [], fm = new THREE.MeshBasicMaterial({ color: '#ffffff' }), fg = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, r = i % 2 ? .009 : .028; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } return s; })(), { depth: .004, bevelEnabled: false });
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(fg, fm); stem.add(f); flakes.push(f); }
    live.push((dt, t, sp) => { const sw = Math.sin(t * (6 + sp)) * (.25 + Math.min(.5, sp * .06)); bells.forEach((b, i) => b.rotation.z = i ? sw : -sw);
      const p = .6 + Math.sin(t * 4) * .3; nh.material.opacity = p; nh.scale.setScalar(.13 + p * .05);
      flakes.forEach((f, i) => { const a = t * 1.4 + i * PI / 2; f.position.set(Math.cos(a) * .16, .55 + Math.sin(t * 2 + i) * .06, Math.sin(a) * .16); f.rotation.set(t, t * 1.3, 0); }); box.rotation.y = Math.sin(t * 1.5) * .05; });
  },
};

// ---------- the Wonder Vault pictures: head art over the light, extra art, whether it hovers (no wheels) ----------
const lightSvg = (fill = '#fff') => `<circle cx="94" cy="26" r="5" fill="${fill}"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/>`;
export const SVGX = {
  ufo: (D, b, tr) => ({ hover: true, head: lightSvg('#8af5b0') + `<path d="M91 21l-3-7M97 21l3-7" stroke="#c8ccd8" stroke-width="1.5"/><circle cx="88" cy="13" r="2.5" fill="#b6ff7a"/><circle cx="100" cy="13" r="2.5" fill="#b6ff7a"/><circle cx="94" cy="26" r="8" fill="#e8fff6" opacity=".35"/>`,
    extra: `<path d="M36 70h48l14 14H22z" fill="#7af0c0" opacity=".3"/><ellipse cx="58" cy="66" rx="48" ry="8" fill="${b}"/><ellipse cx="58" cy="64" rx="48" ry="4" fill="${tr}" opacity=".9"/>${[16, 30, 44, 58, 72, 86, 100].map(x => `<circle cx="${x}" cy="67" r="2" fill="#7af0c0"/>`).join('')}` }),
  sunflower: () => ({ head: Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2; return `<ellipse cx="${(94 + Math.cos(a) * 8).toFixed(1)}" cy="${(26 + Math.sin(a) * 8).toFixed(1)}" rx="2.2" ry="4.2" fill="${i % 2 ? '#ffb81f' : '#ffd23a'}" transform="rotate(${(a * 180 / PI + 90).toFixed(0)} ${(94 + Math.cos(a) * 8).toFixed(1)} ${(26 + Math.sin(a) * 8).toFixed(1)})"/>`; }).join('') + `<circle cx="94" cy="26" r="5.5" fill="#6a3a1a"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/>`,
    extra: `<ellipse cx="86" cy="44" rx="7" ry="2.5" fill="#5aa83c" transform="rotate(-30 86 44)"/><ellipse cx="42" cy="54" rx="6" ry="2" fill="#5aa83c"/><ellipse cx="64" cy="54" rx="6" ry="2" fill="#5aa83c"/><g transform="translate(108 30)"><ellipse rx="3.5" ry="2.6" fill="#ffd23a"/><path d="M-1-2.5v5M1.2-2.5v5" stroke="#2a2730"/><ellipse cy="-3" rx="2" ry="1.4" fill="#fff" opacity=".8"/></g>`, hub: '#6a3a1a', rimc: '#ffd23a' }),
  boba: () => ({ head: lightSvg('#c9a27e'), extra: `<path d="M89 0h12l-1.6 13h-8.8z" fill="#c9a27e" opacity=".9"/><path d="M89 0h12" stroke="#fff" stroke-width="2"/><path d="M97 -6l-1 12" stroke="#ff7eb6" stroke-width="2.5"/>${[[92, 10], [95, 11], [98, 10]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4" fill="#2a1a12"/>`).join('')}${[36, 46, 56, 66, 76].map(x => `<circle cx="${x}" cy="52" r="3.2" fill="#2a1a12"/>`).join('')}` }),
  melon: () => ({ head: lightSvg('#ff6f86') + `<path d="M84 22a10 10 0 0 1 20 0z" fill="#3fae5a"/><path d="M86 22a8 8 0 0 1 16 0z" fill="#ff6f86"/><circle cx="91" cy="19" r=".9" fill="#2a1a1e"/><circle cx="95" cy="17" r=".9" fill="#2a1a1e"/><circle cx="98" cy="20" r=".9" fill="#2a1a1e"/>`,
    extra: `<path d="M34 55h44" stroke="#ff9aa6" stroke-width="2"/>`, hub: '#ff6f86', rimc: '#3fae5a' }),
  unicorn: () => ({ head: lightSvg() + `<path d="M90 22l1-4 3 3M98 22l-1-4-3 3" fill="#fff" stroke="#e6dcff" stroke-width=".6"/><path d="M92 20l4-14 1 14z" fill="#ffd84a"/>`,
    extra: ['#ff5c8a', '#ffa34a', '#ffe24a', '#5ce08a', '#5cc8ff', '#b07aff'].map((col, i) => `<path d="M30 ${56 + i * .5}q-10 ${-6 + i * 2} -18 ${2 + i * 2.5}" stroke="${col}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M${90 - i * 1.4} 22q-4 8 -2 ${14 + i}" stroke="${col}" stroke-width="1.6" fill="none"/>`).join('') }),
  panda: () => ({ head: `<circle cx="88.5" cy="21" r="3" fill="#2a2730"/><circle cx="99.5" cy="21" r="3" fill="#2a2730"/>` + lightSvg() + `<ellipse cx="91.8" cy="26" rx="1.8" ry="2.4" fill="#2a2730" transform="rotate(30 91.8 26)"/><ellipse cx="96.2" cy="26" rx="1.8" ry="2.4" fill="#2a2730" transform="rotate(-30 96.2 26)"/><circle cx="94" cy="28.6" r=".9" fill="#2a2730"/>`,
    extra: `<path d="M86 52l3-12M90 38l3-12" stroke="#4a8a2a" stroke-width="1.5"/><ellipse cx="80" cy="40" rx="6" ry="1.8" fill="#5aa83c" transform="rotate(-30 80 40)"/><ellipse cx="100" cy="36" rx="6" ry="1.8" fill="#5aa83c" transform="rotate(30 100 36)"/>`, stem: '#7ac24a', hub: '#2a2730' }),
  icecream: () => ({ head: `<path d="M88 26l6 14 6-14z" fill="#d9a061"/><circle cx="94" cy="20" r="6.5" fill="#ffb6d0"/><circle cx="94" cy="11" r="5.5" fill="#bff0e0"/><circle cx="94" cy="4.5" r="2.2" fill="#e8263a"/>${[[91, 18, '#5cc8ff'], [97, 20, '#ffe24a'], [92, 10, '#ff5c8a'], [96, 12, '#b07aff']].map(([x, y, col]) => `<path d="M${x} ${y}l1.5 -1" stroke="${col}" stroke-width="1.2" stroke-linecap="round"/>`).join('')}`,
    extra: [36, 46, 56, 66, 76].map((x, i) => `<ellipse cx="${x}" cy="${67 + (i % 2) * 1.5}" rx="2.2" ry="${2.5 + (i % 3)}" fill="#fff6fa"/>`).join('') }),
  merlion: () => ({ head: Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2; return `<circle cx="${(94 + Math.cos(a) * 6.5).toFixed(1)}" cy="${(26 + Math.sin(a) * 6.5).toFixed(1)}" r="2.6" fill="#e8c87a"/>`; }).join('') + lightSvg('#f4f1ea'),
    extra: `<path d="M100 26q8-14 18 -2" stroke="#8fe0ff" stroke-width="2.5" fill="none" stroke-dasharray="2 2.5" stroke-linecap="round"/><path d="M30 60l-12-10q2 8-2 12q6-2 14 2z" fill="#4aa8e0"/><path d="M36 58h40" stroke="#7cc8f0" stroke-width="3"/>` }),
  robo: (D, b) => ({ head: `<rect x="86" y="19" width="16" height="13" rx="3" fill="${b}"/><rect x="88" y="21" width="12" height="9" rx="2" fill="#1a1e2e"/><rect x="90" y="23" width="2.5" height="3" rx="1" fill="#ff5ca8"/><rect x="95.5" y="23" width="2.5" height="3" rx="1" fill="#ff5ca8"/><path d="M92 28q2 1.5 4 0" stroke="#ff5ca8" fill="none"/><path d="M94 19v-6" stroke="#c8ccd8" stroke-width="1.2"/><circle cx="94" cy="12" r="2.2" fill="#ff5ca8"/><path d="M87 20l1-4 3 3M101 20l-1-4-3 3" fill="#ff5ca8"/>`,
    extra: `<g fill="#ffd84a"><circle cx="44" cy="60" r="5"/><circle cx="62" cy="60" r="4"/></g><g fill="${b}"><circle cx="44" cy="60" r="1.8"/><circle cx="62" cy="60" r="1.4"/></g>` }),
  jelly: () => ({ hover: true, head: lightSvg() + `<path d="M83 28a11 11 0 0 1 22 0z" fill="#f2b8ff" opacity=".75"/><path d="M86 28q1 5 -1 8M92 28q1 5 -1 8M98 28q1 5 -1 8M103 28q1 5 -1 8" stroke="#c9f0ff" stroke-width="1.4" fill="none"/>`,
    extra: [34, 46, 58, 70, 80].map(x => `<path d="M${x} 66q-3 5 0 9t-2 8" stroke="#c9f0ff" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('') + `<ellipse cx="58" cy="76" rx="34" ry="4" fill="#c77aff" opacity=".35"/>` }),
  sleigh: (D, b) => ({ hover: true, head: lightSvg('#8a5a3a') + `<path d="M90 22q-4-6-2-11M89 16l-4-2M98 22q4-6 2-11M99 16l4-2" stroke="#8a5a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="94" cy="28" r="2" fill="#ff2a3a"/>`,
    extra: `<path d="M22 72h64q12 0 12-8q0-5-5-4" stroke="#f2c14e" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M36 66v6M56 66v6M76 66v6" stroke="#f2c14e" stroke-width="2"/><rect x="30" y="42" width="14" height="12" rx="2" fill="#2f8a46"/><path d="M37 42v12M30 48h14" stroke="#f2c14e" stroke-width="2"/><path d="M33 41q4-5 4 1q0-6 4-1" stroke="#f2c14e" stroke-width="1.5" fill="none"/><circle cx="100" cy="20" r="2.4" fill="#f2c14e"/><circle cx="108" cy="20" r="2.4" fill="#f2c14e"/>`, candy: true }),
};
