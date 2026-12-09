// The Kitty E-Scooter from the Wonder Vault: a pastel kick scooter with RGB LED strips that chase through
// the rainbow, an underglow, a headlight with little cat ears, and spinning wheels. main.js adds the spark
// trail and the mini fireworks with the shared particle systems.
import { THREE, CTX, PI } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .45 }, o));
let DOT = null;
function dotTex() { if (DOT) return DOT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); DOT = new THREE.CanvasTexture(c); return DOT; }

// the scooter points along +z (the way a kitty faces at rotation 0); the deck top is at y = DECK
export const DECK = .2;
export function makeScooter(col = '#ff8fb8') {
  const g = new THREE.Group(); g.userData.noSnow = true;
  const add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
  const body = std(col, { roughness: .35, metalness: .15 }), white = std('#ffffff', { roughness: .4 }), black = std('#2a2730', { roughness: .85 }), chrome = std('#e8ecf2', { metalness: .85, roughness: .2 }), tyre = std('#26232a', { roughness: .9 });
  // deck with grip tape and a white trim
  add(new RoundedBoxGeometry(.36, .08, 1.02, 3, .035), body, 0, .15, 0);
  add(new RoundedBoxGeometry(.3, .012, .86, 2, .006), black, 0, .196, -.02);
  add(new RoundedBoxGeometry(.37, .02, 1.03, 2, .01), white, 0, .112, 0);
  // RGB LED strips along both sides and around the stem, plus a soft underglow on the ground
  const leds = [];
  for (const sx of [-1, 1]) { const m = new THREE.MeshBasicMaterial({ color: '#ff00ff' }); const s = add(new THREE.BoxGeometry(.012, .018, .9), m, sx * .184, .14, 0); s.castShadow = false; leds.push({ m, off: sx > 0 ? 0 : .5 }); }
  const ringM = new THREE.MeshBasicMaterial({ color: '#00ffff' });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#ff40ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .85 })); glow.scale.set(1.3, 1.3, 1); glow.position.y = .03; g.add(glow);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), new THREE.MeshBasicMaterial({ map: dotTex(), color: '#ff40ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .7 })); pool.rotation.x = -PI / 2; pool.scale.set(.75, 1.25, 1); pool.position.y = .02; pool.renderOrder = 5; g.add(pool);
  // wheels
  const wheels = [];
  for (const [z, r] of [[.5, .115], [-.48, .115]]) {
    const w = new THREE.Group(); w.position.set(0, r, z); g.add(w);
    const t = add(new THREE.TorusGeometry(r * .72, r * .3, 10, 24), tyre, 0, 0, 0, w); t.rotation.y = PI / 2;
    const hub = add(new THREE.CylinderGeometry(r * .5, r * .5, .06, 16), white, 0, 0, 0, w); hub.rotation.z = PI / 2;
    for (let k = 0; k < 5; k++) { const sp = add(new THREE.BoxGeometry(.062, r * .9, .02), body, 0, 0, 0, w); sp.rotation.x = k / 5 * PI; }
    wheels.push(w);
  }
  // rear fender with a brake light, front fork
  const fe = add(new THREE.TorusGeometry(.14, .03, 6, 16, PI * .7), body, 0, .115, -.48); fe.rotation.set(0, PI / 2, PI * .15);
  const bl = add(new THREE.SphereGeometry(.03, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff3a5a' }), 0, .2, -.6); bl.castShadow = false;
  for (const sx of [-1, 1]) { const f = add(new THREE.CylinderGeometry(.012, .012, .26, 6), chrome, sx * .04, .22, .51); f.rotation.x = -.15; }
  // stem leaning back a little, LED ring, handlebar with pink grips, bell
  const stem = new THREE.Group(); stem.position.set(0, .32, .5); stem.rotation.x = -.16; g.add(stem);
  add(new THREE.CylinderGeometry(.028, .034, .82, 12), body, 0, .41, 0, stem);
  const ring = add(new THREE.TorusGeometry(.04, .012, 6, 18), ringM, 0, .12, 0, stem); ring.rotation.x = PI / 2; ring.castShadow = false;
  const bar = add(new THREE.CylinderGeometry(.018, .018, .56, 10), chrome, 0, .82, 0, stem); bar.rotation.z = PI / 2;
  for (const sx of [-1, 1]) { const gr = add(new THREE.CylinderGeometry(.026, .026, .12, 10), std('#ffd1e6', { roughness: .8 }), sx * .24, .82, 0, stem); gr.rotation.z = PI / 2; }
  add(new THREE.SphereGeometry(.028, 10, 8, 0, PI * 2, 0, PI / 2), chrome, .14, .84, 0, stem);
  // headlight with kitty ears
  const hl = add(new THREE.CylinderGeometry(.055, .05, .05, 16), white, 0, .68, .04, stem); hl.rotation.x = PI / 2;
  const lens = add(new THREE.CircleGeometry(.044, 16), new THREE.MeshBasicMaterial({ color: '#fff8d8' }), 0, .68, .066, stem); lens.castShadow = false;
  for (const sx of [-1, 1]) { const e = add(new THREE.ConeGeometry(.024, .05, 4), body, sx * .034, .735, .04, stem); e.rotation.z = -sx * .35; }
  const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#fff2c0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 })); beam.scale.set(.35, .35, 1); beam.position.set(0, .68, .1); stem.add(beam);
  // little name plate on the stem
  const plate = add(new THREE.BoxGeometry(.07, .16, .012), white, 0, .45, .032, stem);
  g.traverse(o => { if (o.material) o.material.userData.keep = true; });

  const col3 = new THREE.Color(); let spin = 0;
  return {
    g, wheels,
    // speed in m/s; t in seconds. Returns the current LED colour so effects can match it.
    update(dt, t, speed) {
      const h = (t * .22) % 1;
      for (const L of leds) L.m.color.setHSL((h + L.off + Math.sin(t * 6) * .04) % 1, 1, .55);
      ringM.color.setHSL((h + .33) % 1, 1, .6);
      col3.setHSL(h, 1, .6); glow.material.color.copy(col3); pool.material.color.copy(col3);
      const pulse = .75 + Math.sin(t * 9) * .12 + Math.min(.3, speed * .03);
      glow.material.opacity = pulse; pool.material.opacity = .55 * pulse;
      spin += speed * dt / .115; for (const w of wheels) w.rotation.x = spin;
      return col3;
    },
    dispose() { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
  };
}

// a little scooter icon for the Wonder Vault card
export const SCOOTER_SVG = `<svg viewBox="0 0 120 90" aria-hidden="true"><defs><linearGradient id="scg" x1="0" x2="1"><stop offset="0" stop-color="#ff5ca8"/><stop offset=".25" stop-color="#ffd84a"/><stop offset=".5" stop-color="#5ce08a"/><stop offset=".75" stop-color="#5cc8ff"/><stop offset="1" stop-color="#b07aff"/></linearGradient></defs>
<ellipse cx="60" cy="80" rx="46" ry="6" fill="url(#scg)" opacity=".45"/><path d="M28 66h52a6 6 0 0 0 0-12H34z" fill="#ff8fb8"/><rect x="30" y="66" width="50" height="3" rx="1.5" fill="url(#scg)"/>
<path d="M84 60 96 16" stroke="#ff8fb8" stroke-width="6" stroke-linecap="round"/><path d="M86 15h20" stroke="#e8ecf2" stroke-width="5" stroke-linecap="round"/><circle cx="104" cy="15" r="3.5" fill="#ffd1e6"/>
<circle cx="94" cy="26" r="5" fill="#fff"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/><path d="M90 22l1-4 3 3M98 22l-1-4-3 3" fill="#ff8fb8"/>
<circle cx="32" cy="70" r="10" fill="#2a2730"/><circle cx="32" cy="70" r="4.5" fill="#fff"/><circle cx="88" cy="70" r="10" fill="#2a2730"/><circle cx="88" cy="70" r="4.5" fill="#fff"/>
<path d="M14 40l4-4M10 52h6M16 62l4 2" stroke="#ffd84a" stroke-width="3" stroke-linecap="round"/><path d="M50 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd84a"/></svg>`;
