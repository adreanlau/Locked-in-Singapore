// Procedural escape rooms. A mission is a chain of rooms; every room is a chain of locked steps whose
// codes are rolled from the run's seed, so a replay never has the same answers.
import { THREE, CTX, api, PI, V3, TX, rep, M, BRASS, IRON, mesh, box, cyl, sph, grp, plane, fx, glowSprite, ease, mkRng, goldFish } from './core.js';
import { doorScreen } from './memory.js';
import * as P from './tex.js';
import { sfx, duckMusic } from './audio.js';
import { gearMachine, lampLit, clueSlip } from './gears.js';
import { gearSet, GEARSETS } from './gearsets.js';
import { radioModel, radioScreen, notePoster, nName, MIDI, pianoModel, pianoSheet } from './radio.js';
import { diceBox } from './dicebox.js';
import { BOXES, lockPlate } from './kittybox.js';
import { QITEM, questModel } from './quest.js';
import { orchidPlant, fernPlant, leafPlant } from './greenery.js';
import { viewScreen, fallTex, fallColor, paneMaps, roofMat, preloadView } from './views.js';

/* ================= difficulty + missions ================= */
export const DIFF = {
  1: { key: 'easy', name: 'Easy', rooms: [1, 2], color: '#3fb56b', hints: Infinity, parRoom: 240, room: [1, 1], first: 3, repeat: 1, fast: 1, nohint: 1, jam: 0, pen: 0, hintPen: 0, song: 'study' },
  2: { key: 'mid', name: 'Mid', rooms: [2, 3], color: '#e9aa1f', hints: 6, parRoom: 300, room: [2, 1], first: 8, repeat: 3, fast: 3, nohint: 2, jam: 10, pen: 0, hintPen: 0, song: 'lab' },
  3: { key: 'hard', name: 'Hard', rooms: [4, 5], color: '#ff6a3d', hints: 4, limitRoom: 480, parRoom: 300, room: [2, 1], first: 18, repeat: 7, fast: 8, nohint: 4, jam: 20, pen: 10, hintPen: 20, song: 'light' },
  4: { key: 'extreme', name: 'Extreme', rooms: [6, 6], color: '#c040ff', hints: 4, limit: 50 * 60, par: 32 * 60, lightning: 21 * 60, room: [4, 2], first: 45, repeat: 18, fast: 15, lightningBonus: 15, nohint: 10, jam: 30, pen: 20, hintPen: 30, song: 'tense' }
};
export const MISSIONS = {
  hut: { zone: 'gardens', name: 'Supertree Maintenance Hut', diff: 1, view: 'supertrees', blurb: 'The gardeners lock their tools, and a few secrets, in a little hut under the tallest Supertree.', rooms: [
    { th: 'hut', n: 'Tool Room', say: "The gardeners' tool room under the Supertrees. Soil, fertiliser, and the door just locked." },
    { th: 'hut', n: 'Potting Shed', say: 'The potting shed at the back of the hut. The Supertrees tower over the window.' }] },
  dome: { zone: 'gardens', name: 'Cloud Dome Archive', diff: 2, view: 'cloudforest', blurb: 'Under the misty dome sits an old archive of plant records, locked cabinets and a very stubborn door.', rooms: [
    { th: 'dome', n: 'Seed Records Room', say: "I'm inside the Cloud Dome. Mist on the glass, the waterfall roaring outside, and the archive door just locked." },
    { th: 'dome', n: 'Misting Control Room', say: 'The misting control room. Pipes hiss, and the Cloud Forest is right outside the glass.' },
    { th: 'dome', n: 'Orchid Lab', say: 'The orchid lab, high up in the dome. One more door to the skywalk.' }] },
  boat: { zone: 'punggol', name: 'Waterway Boathouse', diff: 1, view: 'waterway', blurb: 'Kayaks, life rings and a padlocked door. Someone left the boathouse in a hurry.', rooms: [
    { th: 'boat', n: 'Boathouse', say: 'Wet planks and rope, and the waterway right outside the window. Okay, look around.' },
    { th: 'boat', n: 'Paddle Store', say: 'The paddle store at the back of the boathouse. Life rings and oars everywhere.' }] },
  store: { zone: 'punggol', name: 'Block 268 Storeroom', diff: 2, view: 'hdb', blurb: 'Behind the void deck, the town council storeroom. Boxes everywhere, codes on everything.', rooms: [
    { th: 'store', n: 'Storeroom', say: 'The town council storeroom behind the void deck. Boxes stacked to the ceiling.' },
    { th: 'store', n: 'Back Store', say: 'The back store. I can see the carpark through the little window.' },
    { th: 'store', n: "Caretaker's Office", say: "The caretaker's office, the last room before the void deck. Codes on everything." }] },
  kitchen: { zone: 'amk', name: 'Hawker Back Kitchen', diff: 2, view: 'hawker', blurb: 'The stall uncle locked up and went home. His recipes, and the way out, are behind his locks.', rooms: [
    { th: 'kitchen', n: 'Back Kitchen', say: "The stall's back kitchen. Steel counters, cold woks, and the hawker centre through the hatch." },
    { th: 'kitchen', n: 'Wok Station', say: 'The wok station. Smells like chilli. The tables outside are all empty.' },
    { th: 'store', n: 'Dry Store', say: "Uncle's dry store: rice sacks, tins and sauces. Last door!", view: false, props: ['sacks', 'shelfboxes', 'boxes', 'barrel'] }] },
  cinema: { zone: 'amk', name: 'Old Cinema Projection Rooms', diff: 3, view: 'screen', blurb: 'Above the old cinema: projector rooms, film vaults and a clock that never stops ticking.', rooms: [
    { th: 'cinema', n: 'Projection Booth', say: 'The projection booth above the old cinema. The film is still playing down there.' },
    { th: 'store', n: 'Film Vault', say: 'The film vault. Rows of old reels in tins, and it is cold in here.', view: false, props: ['shelfboxes', 'reels', 'shelfboxes', 'boxes'] },
    { th: 'archive', n: "Manager's Office", say: "The cinema manager's office. A clock that never stops ticking.", view: 'street', props: ['armchair', 'mapcab', 'poster', 'globe'] },
    { th: 'cinema', n: 'Rewind Room', say: 'The rewind room next to the second projector. Reels everywhere.' },
    { th: 'archive', n: 'Old Ticket Office', say: 'The old ticket office downstairs. The way out is through here.', view: 'street', props: ['poster', 'mapcab', 'armchair', 'reels'] }] },
  tower: { zone: 'ecp', name: 'Lifeguard Tower', diff: 1, view: 'beach', blurb: 'The lifeguard went for satay and locked you in. Find the codes before sunset.', rooms: [
    { th: 'tower', n: 'Lookout Deck', say: 'The lifeguard tower. Sea breeze, sand on the floor, and the whole beach outside the windows.' },
    { th: 'tower', n: 'Lifeguard Room', say: "The lifeguard's room under the deck. Find the codes before sunset." }] },
  bunker: { zone: 'ecp', name: 'Seaside Bunker', diff: 3, view: 'sea', blurb: 'An old coastal bunker under the dunes. Damp walls, heavy doors, and a countdown.', rooms: [
    { th: 'bunker', n: 'Entrance Tunnel', say: 'The old coastal bunker under the dunes. Cold concrete, and my voice echoes.', view: false },
    { th: 'bunker', n: 'Radio Room', say: 'The radio room. Static hisses from an old set.', view: false },
    { th: 'bunker', n: 'Lookout Post', say: 'The lookout post. Through the slit I can see the sea and the ships.' },
    { th: 'bunker', n: 'Ammo Store', say: 'The old ammo store. Empty crates and sandbags.', view: false },
    { th: 'bunker', n: 'Command Room', say: 'The command room, facing the sea. The last heavy door.' }] },
  tea: { zone: 'poppiloo', name: 'Koi Tea House', diff: 1, view: 'koiriver', blurb: 'The tea master went to feed the koi and forgot you were inside. Find the codes before the tea gets cold.', rooms: [
    { th: 'tea', n: 'Tea Room', say: 'The Koi Tea House. Straw mats, paper screens, and the koi swimming right outside the window.' },
    { th: 'tea', n: 'Tea Store', say: "The tea master's store room. A hundred little pots, and one more door.", props: ['teashelf', 'koiscroll', 'teashelf', 'koitank'] }] },
  ship: { zone: 'poppiloo', name: "Captain Whiskers' Ship", diff: 3, view: 'bay', blurb: 'The fluffiest pirate of the bay sleeps ashore tonight. His treasure is on board, and so are you. The tide is coming in.', rooms: [
    { th: 'ship', n: 'Lower Deck', say: "I'm on board Captain Whiskers' ship. Ropes, barrels, and the hatch just slammed shut." },
    { th: 'ship', n: 'Galley', say: "The ship's kitchen. Fish soup, fish pie, fish cake. The bay is right outside.", props: ['barrel', 'teashelf', 'barrel', 'jolly'] },
    { th: 'ship', n: 'Cargo Hold', say: 'The cargo hold, deep down in the ship. I can hear the waves on the wood.', view: false, props: ['boxes', 'barrel', 'cannon', 'rope'] },
    { th: 'ship', n: "Captain's Cabin", say: "Captain Whiskers' own cabin! Maps everywhere, and his big ship's wheel.", props: ['mapcab', 'shipwheel', 'globe', 'jolly'] },
    { th: 'ship', n: 'Treasure Room', say: 'The treasure room! So much gold, and one last lock.', props: ['treasure', 'jolly', 'treasure', 'cannon'] }] },
  baggage: { zone: 'changi', name: 'Baggage Hall B', diff: 3, view: 'apron', blurb: 'Lost luggage, sealed rooms and conveyor belts. Your flight leaves soon. Move.', rooms: [
    { th: 'baggage', n: 'Baggage Hall B', say: 'Baggage Hall B. Suitcases, a dead belt, and the planes right outside the window.' },
    { th: 'baggage', n: 'Lost & Found', say: 'Lost and found. Bags nobody ever came back for.' },
    { th: 'store', n: 'Staff Store', say: 'The ground staff store behind the belts.', view: false, props: ['shelfboxes', 'suitcases', 'boxes', 'trolley'] },
    { th: 'baggage', n: 'Sorting Belts', say: 'The sorting belts. Bags for every flight, and mine is somewhere.' },
    { th: 'control', n: 'Security Office', say: 'The airport security office. Screens everywhere. Last door to the gate!', props: ['console', 'chair', 'console', 'suitcases'] }] },
  control: { zone: 'changi', name: 'Control Tower Lockdown', diff: 4, view: 'runway', blurb: 'The tower is in lockdown. Six sealed rooms, four hard locks in every one, and the runway at the end. Only the best get out in time.', rooms: [
    { th: 'control', n: 'Tower Cab', say: "The control tower cab, high above the runway. Screens blinking, radios hissing. We're in lockdown." },
    { th: 'control', n: 'Radar Room', say: 'The radar room. Blips everywhere, and the runway below.' },
    { th: 'store', n: 'Equipment Room', say: 'The equipment room. Spare radios and cables.', win: [[1, 1.0, 1.75, .6]] },
    { th: 'control', n: 'Weather Office', say: 'The weather office. Charts of the wind over the runway.' },
    { th: 'bunker', n: 'Generator Room', say: 'The generator room at the bottom of the tower. Loud and warm.', view: false, props: ['barrel', 'radio', 'barrel', 'sandbags'] },
    { th: 'control', n: 'Ground Control', say: 'Ground control, right by the apron. The last door out to the runway!' }] }
};
// which pictures the "What changed?" puzzle may show: always ones that belong to the place you are in
const PIC_OF = {
  hut: ['gardens', 'potting', 'cloudforest'], dome: ['cloudforest', 'gardens', 'potting'], boat: ['waterway', 'boathouse', 'playground'], store: ['playground', 'mamashop', 'waterway'],
  kitchen: ['hawker', 'wok', 'market'], cinema: ['cinema', 'office', 'market'], tower: ['beach', 'undersea', 'lookout'], tea: ['teahouse', 'teahouse', 'poppiloo'], ship: ['pirate', 'undersea', 'poppiloo'], bunker: ['bunker', 'lookout', 'undersea'], baggage: ['belt', 'airport', 'cabin'], control: ['control', 'runway', 'airport']
};
const PIC_ROOM = { 'Treasure Room': ['pirate', 'pirate', 'undersea'], "Captain's Cabin": ['pirate', 'poppiloo', 'undersea'], "Caretaker's Office": ['mamashop', 'playground', 'mrt'], "Manager's Office": ['office', 'cinema', 'mrt'], 'Old Ticket Office': ['office', 'cinema', 'mrt'], 'Security Office': ['control', 'belt', 'airport'], 'Dry Store': ['wok', 'hawker', 'mamashop'], 'Lost & Found': ['belt', 'cabin', 'airport'], 'Ground Control': ['runway', 'control', 'airport'], 'Weather Office': ['runway', 'control', 'cabin'] };
export const roomPics = (mid, rm) => PIC_ROOM[rm.n] || PIC_OF[mid];
export function roomsFor(id, seed) { const d = DIFF[MISSIONS[id].diff], r = mkRng(seed * 7 + 3); return d.rooms[0] + Math.floor(r() * (d.rooms[1] - d.rooms[0] + 1)); }

/* ================= items ================= */
export const ITEMS = {
  key: { n: 'Brass key', svg: '<svg viewBox="0 0 40 40"><circle cx="12" cy="20" r="7" fill="none" stroke="#e9aa1f" stroke-width="4"/><path d="M19 20h17M30 20v7M35 20v5" stroke="#e9aa1f" stroke-width="4" fill="none"/></svg>' },
  uv: { n: 'UV torch', svg: '<svg viewBox="0 0 40 40"><rect x="4" y="15" width="22" height="10" rx="3" fill="#cfd8dc"/><path d="M26 13h6v14h-6z" fill="#90a4ae"/><path d="M32 14l6-5v22l-6-5z" fill="#b388ff"/></svg>' }
};
export function itemModel(k) {
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (k === 'key') { const b = BRASS(); add(new THREE.TorusGeometry(.018, .006, 8, 20), b, -.03); add(new THREE.CylinderGeometry(.004, .004, .07, 8), b, .015).rotation.z = PI / 2; add(new THREE.BoxGeometry(.006, .014, .004), b, .04, -.008); add(new THREE.BoxGeometry(.006, .01, .004), b, .028, -.006); }
  if (k === 'uv') { add(new THREE.CylinderGeometry(.018, .018, .14, 16), M('#cfd8dc', { metalness: .6, roughness: .35 })).rotation.z = PI / 2; const h = add(new THREE.CylinderGeometry(.026, .02, .04, 16), M('#90a4ae', { metalness: .5 }), .085); h.rotation.z = PI / 2; const l = add(new THREE.CircleGeometry(.022, 16), M('#b388ff', { emissive: '#b388ff', emissiveIntensity: 2 }), .106); l.rotation.y = PI / 2; }
  return g;
}

/* ================= runtime helpers ================= */
let R = null, RND = Math.random;
const ri = n => Math.floor(RND() * n), pick = a => a[ri(a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
export function solid(o, pad = 0, dyn = false) { o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(o); const c = { o, dyn, pad, x0: b.min.x - pad, x1: b.max.x + pad, z0: b.min.z - pad, z1: b.max.z + pad }; R.cols.push(c); return c; }
export function refreshCol(c) { c.o.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(c.o); c.x0 = b.min.x - c.pad; c.x1 = b.max.x + c.pad; c.z0 = b.min.z - c.pad; c.z1 = b.max.z + c.pad; }
let uid = 0;
export function inter(o, id, label, opt = {}) {
  const it = { id: id || 'it' + (uid++), label, obj: o, grab: opt.grab || null, on: opt.on || null, use: opt.use || null, mats: [], origin: o.position.clone(), moved: false };
  o.userData.it = it;
  o.traverse(m => {
    if (!m.isMesh || m.layers.mask !== 1) return;
    const one = !Array.isArray(m.material), arr = one ? [m.material] : m.material;
    const cl = arr.map(x => { const y = x.clone(); if (y.emissive && !m.userData.noHL) it.mats.push({ m: y, c: y.emissive.clone() }); return y; });
    m.material = one ? cl[0] : cl;
  });
  R.inter.push(it);
  if (opt.grab === 'slide') it.col = solid(o, .02, true);
  return it;
}
export function removeIt(it) { it.obj.parent && it.obj.parent.remove(it.obj); R.inter = R.inter.filter(x => x !== it); if (it.col) R.cols = R.cols.filter(c => c !== it.col); if (R.hover === it) R.hover = null; }
export function light(l, x, y, z, shadow = 0) { l.position.set(x, y, z); if (shadow && CTX.q === 'high') { l.castShadow = true; l.shadow.mapSize.set(shadow, shadow); l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.radius = 4; } R.group.add(l); if (l.target) R.group.add(l.target); return l; }
export function anim(dur, fn, done) { R.anims.push({ t: 0, dur, fn, done }); }
function dust(n, x0, x1, y0, y1, z0, z1, col = '#ffe9c4', size = .02) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = x0 + Math.random() * (x1 - x0); a[i * 3 + 1] = y0 + Math.random() * (y1 - y0); a[i * 3 + 2] = z0 + Math.random() * (z1 - z0); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: CTX.DOT, color: col, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.layers.set(1); R.group.add(pts);
  R.upd.push((dt, t) => { for (let i = 0; i < n; i++) { a[i * 3 + 1] += dt * .025 * (1 + Math.sin(i)); a[i * 3] += dt * .02 * Math.sin(t * .3 + i); if (a[i * 3 + 1] > y1) a[i * 3 + 1] = y0; } g.attributes.position.needsUpdate = true; });
}
// winter: snowflakes drift down inside the room
function snowIn(n) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3), x0 = -W / 2 + .3, x1 = W / 2 - .3, z0 = -D / 2 + .3, z1 = D / 2 - .3;
  for (let i = 0; i < n; i++) { a[i * 3] = x0 + Math.random() * (x1 - x0); a[i * 3 + 1] = Math.random() * H; a[i * 3 + 2] = z0 + Math.random() * (z1 - z0); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: .035, map: CTX.DOT, color: '#ffffff', transparent: true, opacity: .85, depthWrite: false }));
  pts.layers.set(1); R.group.add(pts);
  R.upd.push((dt, t) => { for (let i = 0; i < n; i++) { a[i * 3 + 1] -= dt * (.18 + .1 * Math.sin(i)); a[i * 3] += dt * .08 * Math.sin(t * .7 + i); if (a[i * 3 + 1] < 0) a[i * 3 + 1] = H; } g.attributes.position.needsUpdate = true; });
}
// the weather outside gets to choose one puzzle in the mission; the rest rotate (see puzzleOrder)
const FAV = { night: ['uv', 'morse', 'clock', 'binary', 'lamps'], rain: ['books', 'scraps', 'caesar', 'anagram', 'race', 'menu'], snow: ['calendar', 'shapemath', 'grid', 'count', 'sudoku', 'sequence'], day: ['colors', 'phone', 'formula', 'key', 'train', 'paws', 'pairs'] };
export const COND_INTRO = { night: "It's night outside, so it's dark in here. Good thing I brought my lantern.", rain: 'Rain is drumming on the roof.', snow: "Brrr, it's winter. Snowflakes are drifting in through the cracks.", day: '' };
const MORSE_U = .34;
export function morseTimeline(word) {
  const seg = []; let t = 0;
  for (const ch of word) { const code = P.MORSE[ch];[...code].forEach((s, i) => { const d = s === '.' ? 1 : 3; seg.push({ on: 1, s: t, e: t + d, sym: s }); t += d; if (i < code.length - 1) { seg.push({ on: 0, s: t, e: t + 1 }); t += 1; } }); seg.push({ on: 0, s: t, e: t + 3, gap: 'letter' }); t += 3; }
  const last = seg[seg.length - 1]; last.e += 6; last.gap = 'word'; t += 6; return { seg, T: t };
}
export function morseAt(m, time) { const u = time / MORSE_U, loop = Math.floor(u / m.T), x = u - loop * m.T; const i = m.seg.findIndex(g => x >= g.s && x < g.e); return { loop, i, on: i >= 0 ? m.seg[i].on : 0 }; }

/* ================= themes ================= */
const THEMES = {
  hut: { win: [[1, 1.3, 1.05, 1.05]], frame: 'wood', wall: () => P.planks('#6b4a2e'), wallRep: 2.4, floor: () => P.wood('#5a3a22', 7, 3), floorRep: [2.6, 2.2], ceil: () => P.planks('#4a3220'), hemi: ['#ffe2b8', '#2a1a10', .5], lamp: '#ffc98a', fix: 'bulb', bg: '#0b0806', door: 'panel', props: ['workbench', 'sacks', 'toolrack', 'barrel'] },
  archive: { win: [[1, 1.1, 1.0, 1.3]], frame: 'wood', wall: () => P.wallStudy(), wallRep: 2.2, floor: () => P.wood('#6b4428', 7, 3), floorRep: [2.6, 2.2], ceil: () => P.plaster('#c2b59b'), hemi: ['#ffe2b8', '#2a1a10', .5], lamp: '#ffc98a', fix: 'pendant', bg: '#0a0705', door: 'panel', props: ['globe', 'armchair', 'mapcab', 'painting'] },
  boat: { win: [[1, 1.4, 1.0, 1.05]], frame: 'wood', wall: () => P.planks('#4f6170'), wallRep: 2.4, floor: () => P.wood('#6e5a44', 8, 2), floorRep: [2.6, 2.2], ceil: () => P.planks('#3c4a55'), hemi: ['#cfe6ff', '#1a2228', .55], lamp: '#dfefff', fix: 'bulb', bg: '#070b10', door: 'heavy', props: ['lifering', 'oars', 'kayak', 'rope'] },
  store: { win: [[1, 1.0, 1.75, .6]], frame: 'steel', wall: () => P.plaster('#b9b5a9'), wallRep: 2, floor: () => P.concrete('#8f8c84'), floorRep: [2, 2], ceil: () => P.ceilingTiles(), hemi: ['#e8f0ff', '#202224', .45], lamp: '#eef6ff', fix: 'tube', bg: '#0b0c0e', door: 'steel', props: ['shelfboxes', 'boxes', 'bucket', 'shelfboxes'] },
  kitchen: { win: [[1, 1.7, 1.0, .85, 1]], frame: 'steel', wall: () => P.tiles('#e9ecea', '#b9c2c0', 6, 4), wallRep: 1.5, floor: () => P.tiles('#c9473f', '#7a2a25', 6, 5), floorRep: [3, 3], ceil: () => P.ceilingTiles(), hemi: ['#f2fbff', '#202020', .5], lamp: '#f4fbff', fix: 'tube', bg: '#0b0c0d', door: 'steel', props: ['counter', 'fridge', 'counter', 'boxes'] },
  cinema: { win: [[1, .9, 1.4, .55]], frame: 'dark', wall: () => P.curtain(), wallRep: 1.2, floor: () => P.carpet('#3a0f18'), floorRep: [4, 4], ceil: () => P.plaster('#2a2224'), hemi: ['#ffd8c8', '#140808', .38], lamp: '#ffb88a', fix: 'bulb', bg: '#080404', door: 'panel', props: ['seats', 'projector', 'reels', 'poster'] },
  tower: { win: [[1, 2.0, .95, 1.35], [3, 1.4, .95, 1.35]], frame: 'wood', wall: () => P.planks('#c9a878'), wallRep: 2.4, floor: () => P.wood('#b08a5a', 7, 2), floorRep: [2.6, 2.2], ceil: () => P.planks('#9a7a52'), hemi: ['#fff6e0', '#3a2a1a', .7], lamp: '#fff4d8', fix: 'bulb', bg: '#0e0b08', door: 'panel', props: ['surfboard', 'coolerbox', 'lifering', 'flags'] },
  bunker: { win: [[1, 1.6, 1.6, .3, 1]], frame: 'concrete', wall: () => P.bricks('#8a8072'), wallRep: 3, floor: () => P.concrete('#77746c'), floorRep: [2, 2], ceil: () => P.concrete('#5a5852'), hemi: ['#ffe8c0', '#14100a', .34], lamp: '#ffcf80', fix: 'bulb', bg: '#060503', door: 'heavy', props: ['sandbags', 'barrel', 'radio', 'barrel'] },
  baggage: { win: [[1, 1.9, 1.0, 1.15]], frame: 'steel', wall: () => P.labWall(), wallRep: 2, floor: () => P.epoxy(), floorRep: [4, 3], ceil: () => P.ceilingTiles(), hemi: ['#e6f2ff', '#1a1e22', .45], lamp: '#eaf4ff', fix: 'tube', bg: '#0a0d10', door: 'steel', props: ['conveyor', 'suitcases', 'trolley', 'suitcases'] },
  control: { win: [[0, 1.6, .95, 1.6], [1, 2.0, .95, 1.6], [2, 1.6, .95, 1.6]], frame: 'steel', wall: () => P.labWall(), wallRep: 2, floor: () => P.epoxy(), floorRep: [4, 3], ceil: () => P.ceilingTiles(), hemi: ['#9fd8e8', '#10181a', .38], lamp: '#cfefff', fix: 'tube', bg: '#071012', door: 'steel', props: ['console', 'radar', 'console', 'chair'] },
  dome: { win: [[0, 1.5, .3, 2.5], [1, 1.9, .3, 2.5], [2, 1.5, .3, 2.5], [3, 1.5, .3, 2.5], [4, 1.5, .3, 2.5]], frame: 'white', glassCeil: 1, wall: () => P.plaster('#eef3ef'), wallRep: 2, floor: () => P.tiles('#cfc7b5', '#a99f88', 4, 7), floorRep: [3, 3], ceil: () => P.plaster('#eef3ef'), hemi: ['#f4fff6', '#4a5a48', .85], lamp: '#f6fff0', fix: 'none', bg: '#dcebe4', door: 'steel', props: ['fern', 'orchids', 'mister', 'planter', 'mapcab'] },
  tea: { win: [[1, 1.9, .9, 1.35]], frame: 'wood', wall: () => P.shoji(), wallRep: 2.6, floor: () => P.tatami(), floorRep: [2, 2], ceil: () => P.planks('#d9ae86'), hemi: ['#fff4e6', '#5a4638', .72], lamp: '#ffe2b8', fix: 'none', bg: '#2a1c18', door: 'panel', props: ['teatable', 'lanterns', 'koitank', 'koiscroll', 'teashelf'] },
  ship: { win: [[1, 1.25, .95, 1.25], [3, 1.25, .95, 1.25]], round: 1, frame: 'brass', wall: () => P.planks('#b0805a'), wallRep: 2.4, floor: () => P.wood('#9a6c48', 8, 2), floorRep: [2.6, 2.2], ceil: () => P.planks('#8a6044'), hemi: ['#ffeed6', '#3a261a', .56], lamp: '#ffd59a', fix: 'bulb', bg: '#120b08', door: 'heavy', props: ['treasure', 'shipwheel', 'barrel', 'cannon', 'jolly'] }
};
export const THEME_INTRO = {
  dome: 'Mist on the glass, and the Cloud Forest right outside.',
  tea: 'It smells of jasmine tea in here, and somebody locked the door.', ship: 'The floor sways a little. Wood, rope and the sound of the sea.',
  hut: "Smells like soil and fertiliser in here. Tools everywhere.", archive: "Dusty records, a ticking somewhere, and that door just locked behind me.",
  boat: "Wet planks, rope, the slap of water outside. Okay, look around.", store: "Fluorescent lights buzzing, boxes stacked to the ceiling. Where do I start?",
  kitchen: "Steel counters, cold woks. Something smells like chilli.", cinema: "Velvet curtains and the hum of an old projector. Creepy.",
  tower: "Sunlight through the cracks, sand on the floor. Let's be quick.", bunker: "Cold concrete. My voice echoes. This place is old.",
  baggage: "Suitcases, a dead conveyor belt, and sealed doors.", control: "Screens blinking, radios hissing. The tower's in lockdown."
};

/* ================= room shell ================= */
let W, D, H, SL;
function shell(th, wins = [], view = null, cond = 'day') {
  const wt = TX(th.wall());
  const ft = TX(th.floor(), ...th.floorRep);
  const f = plane(W, D, M('#fff', { map: ft, bumpMap: ft, bumpScale: 1.2, roughness: .6 }), 0, 0, 0); f.rotation.x = -PI / 2; f.receiveShadow = true; f.userData.floor = 1;
  const c = plane(W, D, th.glassCeil ? roofMat(cond, W, D) : M('#fff', { map: TX(th.ceil(), 3, 3) }), 0, H, 0); c.rotation.x = PI / 2;
  if (th.glassCeil) { const bm = M('#f7f9f8', { roughness: .4, emissive: '#f4f8fa', emissiveIntensity: cond === 'night' ? .06 : .38 }); for (let i = 1; i < 4; i++) box(.05, .08, D, bm, (i / 4 - .5) * W, H - .09, 0); for (let i = 1; i < 3; i++) box(W, .06, .05, bm, 0, H - .075, (i / 3 - .5) * D); for (const q of [-1, 1]) { box(.1, .12, D, bm, q * (W / 2 - .05), H - .12, 0); box(W, .12, .1, bm, 0, H - .12, q * (D / 2 - .05)); } } // the roof's white steel frame
  const wall = (w, h, x, y, z, ry) => { const t = rep(wt, w / th.wallRep, h / H); const p = plane(w, h, M('#fff', { map: t, bumpMap: t, bumpScale: 1, roughness: .85 }), x, y, z, ry); p.receiveShadow = true; return p; };
  // windows cut real openings into their wall; each one takes a wall slot, so nothing else hangs there
  const holes = { N: [], W: [], E: [] }, frames = [];
  for (const [si, ww, y0, hh, open] of wins) { const sl = SL[si]; if (!sl || !holes[sl.side]) continue; sl.hi = true; sl.win = true; holes[sl.side].push([sl.side === 'N' ? sl.x : sl.side === 'E' ? sl.z : -sl.z, y0, ww, hh]); frames.push({ sl, ww, y0, hh, open }); }
  const holed = (w, h, x, z, ry, hs) => {
    if (!hs.length) return wall(w, h, x, h / 2, z, ry);
    const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.closePath();
    for (const [cx, y0, ww, hh] of hs) { const pth = new THREE.Path(); if (th.round) { pth.absarc(cx, y0 + hh / 2, ww / 2, 0, PI * 2, true); sh.holes.push(pth); continue; } pth.moveTo(cx - ww / 2, y0); pth.lineTo(cx - ww / 2, y0 + hh); pth.lineTo(cx + ww / 2, y0 + hh); pth.lineTo(cx + ww / 2, y0); pth.closePath(); sh.holes.push(pth); }
    const t = rep(wt, 1 / th.wallRep, 1 / H); const m = mesh(new THREE.ShapeGeometry(sh, 40), M('#fff', { map: t, bumpMap: t, bumpScale: 1, roughness: .85 }), x, 0, z); m.rotation.y = ry; m.castShadow = false; m.receiveShadow = true; return m;
  };
  holed(W, H, 0, -D / 2, 0, holes.N); holed(D, H, -W / 2, 0, PI / 2, holes.W); holed(D, H, W / 2, 0, -PI / 2, holes.E);
  if (frames.length && view) windowsOut(th, frames, view, cond, holes);
  const dw = 1.05, dh = 2.2, sw = (W - dw) / 2;
  wall(sw, H, -W / 2 + sw / 2, H / 2, D / 2, PI); wall(sw, H, W / 2 - sw / 2, H / 2, D / 2, PI);
  const lt = H - dh, lm = wall(dw, lt, 0, dh + lt / 2, D / 2, PI); lm.material.map.repeat.set(dw / th.wallRep, lt / H); lm.material.map.offset.set(0, 1 - lt / H);
  const out = plane(4, 3.4, new THREE.MeshBasicMaterial({ color: '#fff3dc' }), 0, 1.6, D / 2 + 1.4, PI); out.userData.noRay = 1; fx(out);
  // skirting
  const sk = M('#2a2420', { roughness: .6 }); box(W, .1, .03, sk, 0, 0, -D / 2 + .015); box(.03, .1, D, sk, -W / 2 + .015, 0, 0); box(.03, .1, D, sk, W / 2 - .015, 0, 0);
  R.bounds = { rect: [W / 2, D / 2] }; R.doorZ = D / 2;
  // lights
  R.group.add(new THREE.HemisphereLight(th.hemi[0], th.hemi[1], th.hemi[2]));
  const spots = [[-W * .22, -.5], [W * .22, .9]];
  spots.forEach(([x, z], i) => {
    if (th.fix === 'tube') { box(1.3, .06, .3, M('#9aa5a8', { metalness: .6, roughness: .4 }), x, H - .06, z); const p = box(1.2, .02, .2, new THREE.MeshStandardMaterial({ color: '#fff', emissive: th.lamp, emissiveIntensity: 1.6 }), x, H - .08, z); p.castShadow = false; }
    else if (th.fix === 'pendant') { cyl(.006, .006, .5, IRON(), x, H - .5, z); mesh(new THREE.CylinderGeometry(.08, .26, .2, 24, 1, true), M('#b8893a', { metalness: .8, roughness: .35, side: THREE.DoubleSide }), x, H - .6, z); const b = sph(.06, new THREE.MeshStandardMaterial({ color: '#fff', emissive: th.lamp, emissiveIntensity: 2 }), x, H - .68, z); b.castShadow = false; }
    else if (th.fix === 'none') { /* daylight through the glass, no fittings */ }
    else { cyl(.005, .005, .35, IRON(), x, H - .35, z); const b = sph(.055, new THREE.MeshStandardMaterial({ color: '#fff', emissive: th.lamp, emissiveIntensity: 2.4 }), x, H - .4, z); b.castShadow = false; glowSprite(th.lamp, .5, x, H - .4, z); }
    const s = light(new THREE.SpotLight(th.lamp, 13, 0, 1.25, .85, 1.6), x, H - .45, z, i === 0 ? 1024 : 0); s.target.position.set(x, 0, z);
    light(new THREE.PointLight(th.lamp, 1.6, 6, 1.8), x, H - .9, z);
  });
}
const viewOf = (mis, idx) => { const rm = mis.rooms[idx % mis.rooms.length]; return rm.view === false ? null : (rm.view || mis.view); };
// fetch the picture for a room's windows ahead of time (the mission card is open, or the room before it has begun)
export const warmRoom = (mid, idx, cond) => { const v = viewOf(MISSIONS[mid], idx); if (v) preloadView(v, cond); };
// frames, glass and the view behind each window wall
const FRAME = { wood: ['#7a5532', .6, 0], steel: ['#9aa5ab', .4, .6], white: ['#f4f6f4', .35, .2], dark: ['#1a1214', .6, .2], concrete: ['#77746c', .95, 0], brass: ['#f2c25a', .3, .55] };
function windowsOut(th, frames, view, cond, holes) {
  const [fc, fr, fm] = FRAME[th.frame] || FRAME.steel, fM = M(fc, { roughness: fr, metalness: fm });
  const glass = new THREE.MeshBasicMaterial({ ...paneMaps(cond), transparent: true, depthWrite: false, fog: false, toneMapped: false });
  R.group.add(viewScreen(view, cond));
  // rain or snow in the air: one sheet close to the glass, one further out, sliding at their own speeds
  const outdoors = view !== 'screen' && view !== 'cloudforest' && (cond === 'rain' || cond === 'snow'), sheets = [];
  const sheet = (w, h, z, far, y, g) => { const t = fallTex(cond).clone(); t.needsUpdate = true; const k = far ? .75 : 1.3; t.repeat.set(w * k, h * k); t.offset.set(far ? .37 : 0, 0); sheets.push([t, k, far]);
    const p = plane(w, h, new THREE.MeshBasicMaterial({ color: fallColor(cond), alphaMap: t, transparent: true, opacity: far ? .75 : .9, depthWrite: false, fog: false, toneMapped: false }), 0, y, z, 0, g); p.userData.noRay = 1; fx(p); };
  if (outdoors) { let T = 0; R.upd.push(dt => { T += dt; for (const [t, k, far] of sheets) { t.offset.y = (t.offset.y + dt * k * (cond === 'rain' ? (far ? 4.5 : 6) : (far ? .28 : .42))) % 1; if (cond === 'snow') t.offset.x = (far ? .37 : 0) + Math.sin(T * .5 + (far ? 2 : 0)) * .06; } }); }
  const lit = { day: ['#fff6e0', 2.6], rain: ['#c9d6e8', 1.4], snow: ['#eef4ff', 2.2], night: ['#7f8fd0', .5] }[cond] || ['#fff6e0', 2.6];
  R.wins = frames.map(f => ({ x: f.sl.x, z: f.sl.z, ry: f.sl.ry, w: f.ww, y0: f.y0, h: f.hh }));
  for (const { sl, ww, y0, hh, open } of frames) {
    const g = grp(sl.x, 0, sl.z, sl.ry), dep = .3, cz = -dep / 2 + .06, t = .07;
    // jambs, head and sill with depth, so the opening looks like it goes through a real wall
    if (th.round) { // a ship's porthole: a tube through the wall, a fat brass ring with bolts, round glass
      const r = ww / 2, yc = y0 + hh / 2, tb = mesh(new THREE.CylinderGeometry(r, r, dep, 40, 1, true), M('#c98a5a', { roughness: .6, side: THREE.DoubleSide }), 0, yc, cz, g); tb.rotation.x = PI / 2; tb.castShadow = false; mesh(new THREE.TorusGeometry(r + .04, .075, 12, 44), fM, 0, yc, .03, g); mesh(new THREE.TorusGeometry(r - .02, .03, 8, 44), fM, 0, yc, -.05, g);
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8; sph(.022, M('#fff0b8', { roughness: .3, metalness: .4 }), Math.cos(a) * (r + .04), yc + Math.sin(a) * (r + .04), .1, g, 10, 8); }
      const gp = mesh(new THREE.CircleGeometry(r, 40), glass, 0, yc, -.07, g); gp.userData.noRay = 1; fx(gp);
    } else {
    box(t, hh + t * 2, dep, fM, -ww / 2 - t / 2, y0 - t, cz, g); box(t, hh + t * 2, dep, fM, ww / 2 + t / 2, y0 - t, cz, g);
    box(ww, t, dep, fM, 0, y0 + hh, cz, g); box(ww + .24, .05, dep + .12, fM, 0, y0 - .05, cz + .06, g); }
    if (!open && !th.round) {
      if (ww > 1.25) box(.045, hh, .05, fM, 0, y0, -.06, g); // mullion
      if (hh > 1.7) box(ww, .045, .05, fM, 0, y0 + hh * .62, -.06, g); // transom
      const gp = plane(ww, hh, glass, 0, y0 + hh / 2, -.07, 0, g); gp.userData.noRay = 1; fx(gp);
    }
    if (outdoors) { sheet(ww, hh, -.24, false, y0 + hh / 2, g); sheet(ww + 1.6, hh + 1.2, -.95, true, y0 + hh / 2, g); }
    if (outdoors && cond === 'snow' && !th.round) { const sm = M('#f7faff', { roughness: .9 }); for (let i = 0; i < 5; i++) { const b = sph(.12, sm, (i / 4 - .5) * (ww - .16), y0 + .005, -.2, g, 14, 8); b.scale.set(ww * 1.35, .5 + Math.abs(Math.sin(i * 2.3)) * .3, .55); } } // snow piled on the ledge
    // daylight coming in
    if (lit[1] > .6) light(new THREE.PointLight(lit[0], lit[1] * Math.min(1.4, ww * hh), 5.5, 1.6), sl.x + Math.sin(sl.ry) * .7, y0 + hh * .6, sl.z + Math.cos(sl.ry) * .7);
  }
}
function makeDoor(style, res) {
  const kind = res.kind;
  const z = D / 2, w = 1.05, h = 2.2;
  const mat = style === 'steel' ? { m: M('#fff', { map: TX(P.steelDoor()), metalness: .5, roughness: .4 }), side: M('#607d8b', { metalness: .6 }) } : style === 'heavy' ? { m: M('#fff', { map: TX(P.heavyDoor()), roughness: .6 }), side: M('#3a2414') } : { m: M('#fff', { map: TX(P.panelDoor('#6e4127')), roughness: .5 }), side: M('#4e2c18') };
  const frameM = M('#3a2414', { roughness: .6 });
  box(.1, h + .08, .12, frameM, -w / 2 - .05, 0, z - .02); box(.1, h + .08, .12, frameM, w / 2 + .05, 0, z - .02); box(w + .2, .1, .12, frameM, 0, h, z - .02);
  const piv = grp(-w / 2, 0, z - .03);
  box(w, h, .06, [mat.side, mat.side, mat.side, mat.side, mat.m, mat.m], w / 2, 0, 0, piv);
  sph(.04, BRASS(), w - .1, 1.05, -.06, piv);
  R.o.door = piv;
  const ex = TX(P.sign('EXIT', '#0f7a3a', '#e9ffe9', 256, 110, 70)); const exs = plane(.42, .18, new THREE.MeshStandardMaterial({ map: ex, emissive: '#fff', emissiveMap: ex, emissiveIntensity: 2 }), 0, 2.48, z - .02, PI); fx(exs);
  const pn = grp(.85, 1.25, z - .02, PI);
  lockPlate(pn, 0, 0, 0, .25, kind, res.mod, String(res.ans || '').length);
  const door = { label: 'Exit door', noun: 'door', isOpen: false, g: piv };
  door.it = inter(piv, 'door', 'Exit door'); inter(pn, 'doorlock', kind === 'k' ? 'Door keyhole' : 'Door lock');
  door.its = [door.it, R.inter[R.inter.length - 1]];
  door.open = () => { door.isOpen = true; api.roomCleared(); };
  return door;
}

/* ================= slots + spots ================= */
function makeSlots() {
  const s = [];
  for (const x of [-W / 2 + 1.5, 0, W / 2 - 1.5]) s.push({ side: 'N', x, z: -D / 2, ry: 0, w: x === 0 ? 2.2 : 1.9 });
  for (const z of [-D / 2 + 1.6, D / 2 - 1.9]) { s.push({ side: 'W', x: -W / 2, z, ry: PI / 2, w: 1.9 }); s.push({ side: 'E', x: W / 2, z, ry: -PI / 2, w: 1.9 }); }
  for (const x of [-W / 2 + 1.35, W / 2 - 1.35]) s.push({ side: 'S', x, z: D / 2, ry: PI, w: 1.7 });
  return s.map(o => Object.assign(o, { hi: false, lo: false }));
}
const SIDE = { N: 'back', W: 'left', E: 'right', S: 'door' };
const wallName = s => s.side === 'S' ? 'the wall by the exit door' : `the ${SIDE[s.side]} wall`;
function slot(need, prefer) {
  const ok = s => (need === 'hi' ? !s.hi : need === 'lo' ? !s.lo : !s.hi && !s.lo);
  let c = SL.filter(ok); if (!c.length) return null;
  if (prefer) { const p = c.filter(s => prefer.includes(s.side)); if (p.length) c = p; }
  const s = pick(c); if (need !== 'lo') s.hi = true; if (need !== 'hi') s.lo = true;
  if (!s.g) s.g = grp(s.x, 0, s.z, s.ry);
  return s;
}
function freeSpot(r = .45, margin = .55) {
  for (let k = 0; k < 120; k++) {
    const x = (RND() * 2 - 1) * (W / 2 - margin - r), z = (RND() * 2 - 1) * (D / 2 - margin - r);
    if (Math.abs(x) < 1.2 && z > D / 2 - 2.1) continue;
    if (R.cols.some(c => x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1)) continue;
    if (R.spots.some(s => Math.hypot(s.x - x, s.z - z) < r + s.r)) continue;
    if (SL.some(s => Math.hypot(s.x - x, s.z - z) < r + .95)) continue;
    R.spots.push({ x, z, r }); return { x, z };
  }
  return null;
}
function spotOr(r) { return freeSpot(r) || freeSpot(r * .6, .4) || { x: (RND() - .5) * (W - 2.4), z: -D / 2 + 1.2 + RND() * (D - 3.4) }; }
// A free patch on a table/cabinet top. Each patch is reserved, so notes, scraps and countable objects never pile
// up on each other (a cactus sitting on a torn scrap hid it completely). No room left: null, caller uses the floor.
function topSpot(r = .15) {
  if (!R.tops.length) return null; const used = R.topUsed = R.topUsed || [];
  for (let k = 0; k < 40; k++) {
    const t = pick(R.tops); const edge = Math.max(.16, 2 * r), mw = Math.max(0, t.w - edge), md = Math.max(0, t.d - edge); const lx = (RND() - .5) * mw, lz = (RND() - .5) * md;
    const c = Math.cos(t.ry || 0), s = Math.sin(t.ry || 0); const x = t.x + lx * c + lz * s, z = t.z - lx * s + lz * c;
    if (used.some(u => Math.abs(u.y - t.y) < .05 && Math.hypot(u.x - x, u.z - z) < u.r + r)) continue;
    used.push({ x, z, y: t.y, r }); return { x, z, y: t.y, desc: t.desc };
  }
  return null;
}

/* ================= props ================= */
const wd = c => M('#fff', { map: TX(P.wood(c, 3, 1, 512, 256, 6)), roughness: .55 });
function table(x, z, ry = 0, w = 1.4, d = .8, desc = 'the table') {
  const g = grp(x, 0, z, ry); const m = wd('#5c3720');
  box(w, .05, d, m, 0, .72, 0, g); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(.06, .72, .06, m, a * (w / 2 - .08), 0, b * (d / 2 - .08), g);
  solid(g, .02); R.tops.push({ x, z, y: .77, w, d, ry, desc }); return g;
}
function crateMesh(p, s = 1) { const g = new THREE.Group(); p.add(g); box(.7 * s, .6 * s, .6 * s, M('#fff', { map: TX(P.crate()), roughness: .8 }), 0, 0, 0, g); return g; }
function hider(kind) {
  const sp = freeSpot(kind === 'rug' ? .95 : .5); if (!sp) return null;
  const desc = { crate: 'the wooden crate', boxes: 'the stack of boxes', barrel: 'the barrel', rug: 'the rug' }[kind];
  const ret = { x: sp.x, z: sp.z, desc, kind, place(o) { o.position.set(sp.x + (RND() - .5) * .15, 0, sp.z + (RND() - .5) * .15); } };
  ret.build = () => {
    let o;
    if (kind === 'crate') { o = grp(sp.x, 0, sp.z, RND() * .5); crateMesh(o); }
    else if (kind === 'boxes') { o = grp(sp.x, 0, sp.z, RND()); const cm = M('#b98d5a', { roughness: .9 }); box(.62, .42, .5, cm, 0, 0, 0, o); box(.5, .34, .42, cm, .03, .42, .02, o).rotation.y = .3; box(.64, .02, .52, M('#d6c08a'), 0, .41, 0, o); }
    else if (kind === 'barrel') { o = grp(sp.x, 0, sp.z); const bp = [[.27, 0], [.31, .2], [.33, .45], [.31, .7], [.27, .9]].map(([x, y]) => new THREE.Vector2(x, y)); mesh(new THREE.LatheGeometry(bp, 24), M('#fff', { map: TX(P.barrel()), roughness: .6 }), 0, 0, 0, o); mesh(new THREE.CircleGeometry(.27, 24), M('#5a3a22'), 0, .9, 0, o).rotation.x = -PI / 2; }
    else { o = box(2.0, .014, 1.4, M('#fff', { map: TX(P.rug()), roughness: .95 }), sp.x, 0, sp.z); o.rotation.y = RND() * .4 - .2; o.castShadow = false; }
    const label = { crate: 'Heavy crate', boxes: 'Stack of boxes', barrel: 'Heavy barrel', rug: 'Rug' }[kind];
    const it = inter(o, 'hide_' + kind + R.inter.length, label, { grab: 'slide', on: () => { if (!it.told) { it.told = 1; api.say(kind === 'rug' ? "This rug has a lump under it. I could drag it aside." : "Heavy… but I can drag it. Click it, walk backwards, click to let go."); } } });
    if (kind === 'rug') { R.cols = R.cols.filter(c => c !== it.col); it.col = null; }
    return it;
  };
  return ret;
}
function coin(x, z, y = .003) {
  const c = goldFish(.05).g; c.position.set(x, y + .031, z); c.rotation.set(PI / 2, 0, RND() * 6); c.traverse(o => { o.castShadow = false; });
  inter(c, 'coin' + R.inter.length, 'Golden fish', { on: it => { removeIt(it); R.coins++; sfx.coin(); api.coinFound(); api.sync('coin', { id: it.id }); } });
}
const plantSeed = s => Math.round(Math.abs(s.x * 37 + s.z * 91) * 10) + 3; // each corner has its own plants, the same ones on every player's screen
const kitFace = (g, x, y, z, s, col = '#ffffff') => { // a flat little kitty face for signs and lids, looking along +z
  const m = M(col, { roughness: .5 }), d = M('#5b4460', { roughness: .4 }), h = sph(s, m, x, y, z, g, 22, 16); h.scale.set(1.15, .95, .35); for (const e of [-1, 1]) { const c = mesh(new THREE.ConeGeometry(s * .36, s * .6, 14), m, x + e * s * .68, y + s * .84, z, g); c.rotation.z = -e * .38; c.scale.z = .4; const i = mesh(new THREE.ConeGeometry(s * .2, s * .36, 12), M('#ffb0cc', { roughness: .6 }), x + e * s * .67, y + s * .82, z + s * .1, g); i.rotation.z = -e * .38; i.scale.z = .3; const ey = sph(s * .15, d, x + e * s * .45, y + s * .04, z + s * .3, g, 12, 8); ey.scale.z = .4; const ch = sph(s * .15, M('#ff9fc0', { roughness: .6 }), x + e * s * .75, y - s * .24, z + s * .22, g, 10, 8); ch.scale.set(1.1, .6, .3); } sph(s * .08, M('#ff7fa8', { roughness: .5 }), x, y - s * .12, z + s * .34, g, 10, 8); for (const e of [-1, 1]) mesh(new THREE.TorusGeometry(s * .1, s * .025, 6, 12, PI), d, x + e * s * .1, y - s * .24, z + s * .33, g).rotation.z = PI; };
const PASTEL = ['#ffb3cf', '#a8dcff', '#ffe08a', '#b6ecc4', '#d3c0ff', '#ffc9a0'];
const teapot = (g, x, y, z, s, c) => { const m = M(c, { roughness: .3 }), w = M('#fffaf2', { roughness: .3 }); const b = sph(.12 * s, m, x, y + .1 * s, z, g, 18, 12); b.scale.y = .85; const l = sph(.09 * s, w, x, y + .175 * s, z, g, 16, 8); l.scale.y = .45; sph(.022 * s, M('#ffd76a', { roughness: .3 }), x, y + .225 * s, z, g, 8, 6); const sp = cyl(.014 * s, .03 * s, .13 * s, m, x + .14 * s, y + .06 * s, z, g, 10); sp.rotation.z = -.85; const h = mesh(new THREE.TorusGeometry(.06 * s, .014 * s, 8, 16), m, x - .13 * s, y + .11 * s, z, g); h.rotation.y = 0; };
const PROPS = {
  teatable: s => { const g = s.g, m = wd('#c08a5e'); cyl(.62, .6, .06, m, 0, .36, .66, g, 30); for (const [x, z] of [[-.34, .36], [.34, .36], [-.34, .96], [.34, .96]]) cyl(.035, .045, .36, m, x, 0, z, g, 10); solid(g, .02); teapot(g, -.02, .42, .5, 1.15, '#ff9fc4'); for (const [x, z, c] of [[-.32, .72, '#a8dcff'], [.32, .58, '#ffe08a']]) { cyl(.05, .036, .07, M(c, { roughness: .3 }), x, .42, z, g, 14); cyl(.043, .043, .005, M('#c98a4a', { roughness: .2 }), x, .483, z, g, 14); } R.tops.push({ x: s.x + Math.sin(s.ry) * .86, z: s.z + Math.cos(s.ry) * .86, y: .42, w: .4, d: .16, ry: s.ry, desc: 'the tea table' }); return 'lo'; },
  teashelf: s => { const g = s.g, m = wd('#b98058'); for (const y of [.06, .62, 1.18, 1.74]) box(1.46, .035, .34, m, 0, y, .2, g); for (const x of [-.72, .72]) box(.04, 1.95, .34, m, x, 0, .2, g); box(1.46, 1.9, .02, M('#e8c4a2', { roughness: .8 }), 0, .04, .03, g); const n = Math.floor(RND() * 6); for (const [r, y] of [[0, .1], [1, .66], [2, 1.22]]) for (let i = 0; i < 4; i++) { const x = -.52 + i * .35, c = PASTEL[(i * 2 + r + n) % 6]; if ((i + r) % 2) teapot(g, x, y, .2, .95, c); else { cyl(.095, .095, .2, M(c, { roughness: .45 }), x, y, .2, g, 18); cyl(.1, .1, .035, M('#fffaf2', { roughness: .4 }), x, y + .2, .2, g, 18); const p2 = plane(.11, .1, M('#fffaf2', { roughness: .6 }), x, y + .1, .297, 0, g); p2.castShadow = false; } } kitFace(g, 0, 2.02, .2, .12); solid(g, .02); return 'both'; },
  koitank: s => { const g = s.g, w = wd('#b98058'); box(1.3, .5, .56, w, 0, 0, .36, g); for (const x of [-.33, .33]) box(.56, .36, .02, M('#ffd3e0', { roughness: .6 }), x, .07, .645, g); box(1.24, .05, .5, M('#f6dcc4', { roughness: .9 }), 0, .5, .36, g); const gl = box(1.24, .52, .5, new THREE.MeshStandardMaterial({ color: '#8fdcf6', transparent: true, opacity: .3, roughness: .05, depthWrite: false, emissive: '#7fd0f0', emissiveIntensity: .25 }), 0, .55, .36, g); gl.castShadow = false; box(1.3, .04, .56, M('#fffaf2', { roughness: .4 }), 0, 1.07, .36, g); solid(g, .02);
    for (let i = 0; i < 9; i++) sph(.035 + (i % 3) * .012, M(PASTEL[i % 6], { roughness: .7 }), -.5 + i * .125, .57, .24 + (i * 7 % 5) * .06, g, 10, 8); for (const x of [-.45, .48]) for (let k = 0; k < 3; k++) { const p2 = cyl(.008, .02, .26 + k * .05, M('#5fc48a', { roughness: .7 }), x + (k - 1) * .05, .55, .26, g, 6); p2.rotation.z = (k - 1) * .2; }
    [['#ff9a5c', '#ffffff'], ['#ffffff', '#ff7f6f'], ['#ffd15c', '#ffffff']].forEach(([a, b2], i) => { const f = new THREE.Group(); g.add(f); const bd = sph(.062, M(a, { roughness: .4 }), 0, 0, 0, f, 14, 10); bd.scale.set(1.7, .95, .8); const sp = sph(.045, M(b2, { roughness: .4 }), .015, .028, 0, f, 10, 8); sp.scale.set(1.2, .6, .9); const tl = mesh(new THREE.ConeGeometry(.055, .1, 8), M(b2, { roughness: .5 }), -.13, 0, 0, f); tl.rotation.z = -PI / 2; tl.scale.z = .3; for (const e of [-1, 1]) sph(.011, M('#3a2a3a'), .075, .015, e * .032, f, 8, 6); f.traverse(o => { o.castShadow = false; }); R.upd.push((dt, t) => { const a2 = t * (.45 + i * .12) + i * 2.1; f.position.set(Math.cos(a2) * .4, .72 + i * .11 + Math.sin(t * 1.3 + i) * .02, .36 + Math.sin(a2) * .12); f.rotation.y = Math.atan2(-Math.cos(a2) * .12, -Math.sin(a2) * .4); tl.rotation.y = Math.sin(t * 9 + i) * .4; }); }); return 'lo'; },
  koiscroll: s => { const g = s.g, c = document.createElement('canvas'); c.width = 320; c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#fff8ea'; q.fillRect(0, 0, 320, 512); q.strokeStyle = '#bfe3ee'; q.lineWidth = 5; for (let i = 0; i < 6; i++) { q.beginPath(); q.arc(60 + (i * 97) % 220, 80 + i * 72, 34, .3, 2.8); q.stroke(); } const koi = (x, y, r, k, a, b) => { q.save(); q.translate(x, y); q.rotate(r); q.scale(k, k); q.fillStyle = a; q.beginPath(); q.moveTo(0, -80); q.bezierCurveTo(38, -70, 34, 10, 6, 60); q.quadraticCurveTo(34, 86, 30, 104); q.quadraticCurveTo(8, 92, 0, 80); q.quadraticCurveTo(-8, 92, -30, 104); q.quadraticCurveTo(-34, 86, -6, 60); q.bezierCurveTo(-34, 10, -38, -70, 0, -80); q.fill(); q.fillStyle = b; for (const [u, v, w, h] of [[-4, -46, 17, 13], [8, -8, 14, 18], [-4, 34, 9, 14]]) { q.beginPath(); q.ellipse(u, v, w, h, .3, 0, 7); q.fill(); } q.fillStyle = '#5b4460'; for (const e of [-1, 1]) { q.beginPath(); q.arc(e * 13, -58, 4.4, 0, 7); q.fill(); } q.restore(); }; koi(118, 180, .5, 1.05, '#ff9a5c', '#ffffff'); koi(205, 330, 3.6, 1, '#ffffff', '#ff7f8f'); q.fillStyle = '#e0455f'; q.beginPath(); q.roundRect(256, 440, 34, 40, 6); q.fill();
    plane(.74, 1.18, M('#fff', { map: TX(c), roughness: .85 }), 0, 1.72, .025, 0, g); for (const y of [2.33, 1.11]) { const r2 = cyl(.026, .026, .92, wd('#a8704a'), 0, y - .46, .035, g, 12); r2.rotation.z = PI / 2; } return 'hi'; },
  lanterns: s => { const g = s.g; for (const [x, y, c] of [[-.5, 1.75, '#ff9fc0'], [0, 1.98, '#ffe2a8'], [.5, 1.75, '#ff9fc0']]) { const l = sph(.15, new THREE.MeshStandardMaterial({ color: c, roughness: .7, emissive: c, emissiveIntensity: .75 }), x, y, .19, g, 20, 14); l.castShadow = false; for (const e of [-1, 1]) cyl(.07, .07, .03, M('#c98f68', { roughness: .5 }), x, y + e * .15 - .015, .19, g, 14); cyl(.012, .012, .12, M('#ff6f8f'), x, y - .29, .19, g, 6); cyl(.005, .005, 2.6 - y - .16, IRON(), x, y + .16, .19, g, 6); glowSprite(c, .7, x, y, .2, g); } box(1.3, .04, .04, wd('#a8704a'), 0, 2.6, .19, g); return 'hi'; },
  shipwheel: s => { const g = s.g, w = wd('#b0703e'), b = BRASS(); mesh(new THREE.TorusGeometry(.36, .04, 12, 36), w, 0, 1.78, .1, g); mesh(new THREE.TorusGeometry(.36, .014, 8, 36), b, 0, 1.78, .137, g); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, o = cyl(.017, .017, .96, w, 0, 0, 0, g, 8); if (i > 3) { g.remove(o); sph(.034, b, Math.cos(a) * .49, 1.78 + Math.sin(a) * .49, .1, g, 10, 8); sph(.034, b, -Math.cos(a) * .49, 1.78 - Math.sin(a) * .49, .1, g, 10, 8); } else { o.position.set(0, 1.78, .1); o.rotation.z = a; } } cyl(.05, .05, .1, w, 0, 1.73, .04, g, 14).rotation.x = PI / 2; kitFace(g, 0, 1.78, .13, .12, '#fff6ea'); return 'hi'; },
  treasure: s => { const g = s.g, w = wd('#a8683a'), b = BRASS(), gold = M('#ffd24a', { roughness: .25, metalness: .55, emissive: '#c88a10', emissiveIntensity: .25 }); box(1.05, .46, .6, w, 0, 0, .42, g); for (const x of [-.4, .4]) box(.09, .48, .63, b, x, 0, .42, g); box(1.09, .05, .64, b, 0, .43, .42, g); const lid = new THREE.Group(); lid.position.set(0, .47, .12); lid.rotation.x = -.85; g.add(lid); const lc = mesh(new THREE.CylinderGeometry(.3, .3, 1.05, 20, 1, false, 0, PI), w, 0, 0, .3, lid); lc.rotation.set(0, 0, PI / 2); for (const x of [-.4, .4]) { const q = mesh(new THREE.CylinderGeometry(.312, .312, .09, 20, 1, false, 0, PI), b, x, 0, .3, lid); q.rotation.z = PI / 2; }
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r2 = .44 * Math.sqrt(i / 46), c = cyl(.05, .05, .014, gold, Math.cos(a) * r2, .47 + .15 * (1 - (r2 / .46) ** 2) + (i % 3) * .008, .42 + Math.sin(a) * r2 * .5, g, 12); c.rotation.set(Math.sin(i * 3) * .5, i, Math.cos(i * 5) * .5); } for (const [x, z, c] of [[-.2, .5, '#ff6f9f'], [.16, .52, '#7fd0ff'], [.3, .36, '#9be8a8'], [-.04, .36, '#c9a0ff']]) { const q = mesh(new THREE.OctahedronGeometry(.055), M(c, { roughness: .12, emissive: c, emissiveIntensity: .35 }), x, .65, z, g); q.rotation.y = x * 9; } kitFace(g, 0, .27, .74, .1); solid(g, .02); for (const [x, z] of [[-.62, .86], [.6, .9], [.44, .98]]) { const c = cyl(.05, .05, .012, gold, x, .004, z, g, 12); c.rotation.y = x; } const gs = glowSprite('#ffe08a', 1.1, 0, .72, .45, g); gs.material.opacity = .35; return 'lo'; },
  cannon: s => { const g = s.g, p1 = M('#6f6a86', { roughness: .35, metalness: .35 }), w = wd('#b0703e'), pk = M('#ff8fb8', { roughness: .5 }); box(.42, .16, .8, w, -.2, .14, .5, g); for (const x of [-.43, .03]) for (const z of [.26, .74]) { const c = cyl(.12, .12, .05, w, x, .12 - .025, z, g, 18); c.rotation.z = PI / 2; } const br = new THREE.Group(); br.position.set(-.2, .47, .5); br.rotation.x = .2; g.add(br); const t = mesh(new THREE.CylinderGeometry(.13, .19, .86, 22), p1, 0, 0, .04, br); t.rotation.x = PI / 2; sph(.19, p1, 0, 0, -.38, br, 18, 12); mesh(new THREE.TorusGeometry(.14, .035, 10, 22), pk, 0, 0, .46, br); mesh(new THREE.TorusGeometry(.185, .025, 8, 22), pk, 0, 0, -.15, br); for (const e of [-1, 1]) { const b2 = sph(.07, pk, e * .075, .2, -.15, br, 12, 8); b2.scale.set(1.1, .8, .5); } for (const [x, y, z] of [[.42, .12, .36], [.62, .12, .56], [.38, .12, .62], [.48, .3, .51]]) sph(.12, p1, x, y, z, g, 16, 12); solid(g, .02); return 'lo'; },
  jolly: s => { const g = s.g, c = document.createElement('canvas'); c.width = 512; c.height = 352; const q = c.getContext('2d'); q.fillStyle = '#5a4a78'; q.fillRect(0, 0, 512, 352); q.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 0; x < 512; x += 64) q.fillRect(x, 0, 32, 352); q.strokeStyle = '#fff8f2'; q.lineCap = 'round'; q.lineWidth = 13; for (const e of [-1, 1]) { q.save(); q.translate(256, 262); q.rotate(e * .32); q.beginPath(); q.moveTo(-150, 0); q.lineTo(118, 0); q.stroke(); q.lineWidth = 9; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(-86 + i * 44, -22); q.lineTo(-86 + i * 44, 22); q.stroke(); } q.lineWidth = 13; q.fillStyle = '#fff8f2'; q.beginPath(); q.moveTo(112, 0); q.lineTo(162, -30); q.lineTo(162, 30); q.fill(); q.restore(); }
    q.fillStyle = '#fff8f2'; for (const e of [-1, 1]) { q.beginPath(); q.moveTo(256 + e * 90, 128); q.lineTo(256 + e * 84, 34); q.lineTo(256 + e * 20, 80); q.fill(); } q.beginPath(); q.ellipse(256, 150, 100, 78, 0, 0, 7); q.fill(); q.fillStyle = '#5a4a78'; q.beginPath(); q.ellipse(214, 150, 25, 27, 0, 0, 7); q.fill(); q.lineWidth = 8; q.strokeStyle = '#5a4a78'; q.beginPath(); q.moveTo(166, 116); q.lineTo(346, 134); q.stroke(); q.beginPath(); q.ellipse(300, 152, 12, 15, 0, 0, 7); q.fill(); q.fillStyle = '#ffa3c4'; for (const x of [186, 326]) { q.beginPath(); q.ellipse(x, 186, 15, 9, 0, 0, 7); q.fill(); } q.fillStyle = '#ff7fa8'; q.beginPath(); q.moveTo(248, 172); q.lineTo(264, 172); q.lineTo(256, 181); q.fill(); q.lineWidth = 5; q.beginPath(); q.arc(246, 184, 10, 0, PI); q.stroke(); q.beginPath(); q.arc(266, 184, 10, 0, PI); q.stroke();
    const gm = new THREE.PlaneGeometry(1.15, .79, 18, 1), pp = gm.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 7) * .022); gm.computeVertexNormals(); mesh(gm, M('#fff', { map: TX(c), roughness: .9, side: THREE.DoubleSide }), 0, 1.82, .06, g); const r2 = cyl(.02, .02, 1.3, wd('#a8704a'), 0, 1.6, .06, g, 10); r2.position.y = 2.24; r2.rotation.z = PI / 2; for (const e of [-1, 1]) sph(.036, BRASS(), e * .66, 2.24, .06, g, 10, 8); return 'hi'; },
  fern: s => { const g = s.g; cyl(.17, .15, .02, M('#e8dcd2', { roughness: .7 }), 0, 0, .45, g); solid(cyl(.22, .19, .4, M('#f6f1ec', { roughness: .5 }), 0, .02, .45, g, 28), .04); cyl(.235, .235, .05, M('#ffffff', { roughness: .4 }), 0, .4, .45, g, 28); cyl(.21, .21, .02, M('#6a4a3a', { roughness: 1 }), 0, .435, .45, g, 24); fernPlant(g, 0, .44, .45, 1.15, plantSeed(s), null).userData.plant = 'fern'; return 'lo'; },
  orchids: s => { const g = s.g, wh = M('#fbf8f4', { roughness: .45 }), pk = M('#f8cfdd', { roughness: .55 }), n = plantSeed(s);
    box(1.14, .05, .4, M('#d9cfc8', { roughness: .7 }), 0, 0, .3, g); box(1.12, .58, .4, wh, 0, .05, .3, g); for (const x of [-.36, 0, .36]) box(.31, .44, .02, pk, x, .12, .505, g); box(1.2, .07, .45, wh, 0, .63, .3, g); solid(g, .02);
    [-.4, 0, .4].forEach((x, i) => { orchidPlant(g, x, .7, .24, 1, ['#ff8fc0', '#fff0f7', '#bf94f2'][(i + n) % 3], n + i).userData.plant = 'orchid' + i; }); R.tops.push({ x: s.x + Math.sin(s.ry) * .3, z: s.z + Math.cos(s.ry) * .3, y: .7, w: 1.1, d: .35, ry: s.ry, desc: 'the orchid bench' }); return 'lo'; },
  mister: s => { const g = s.g; cyl(.03, .03, 2.4, M('#b8c2c4', { metalness: .7, roughness: .3 }), 0, 0, .25, g, 10); cyl(.12, .14, .3, M('#5a8fa0', { metalness: .4 }), 0, 0, .25, g); for (const a of [0, 2.1, 4.2]) { const n = cyl(.02, .02, .2, M('#b8c2c4', { metalness: .7 }), Math.sin(a) * .1, 2.3, .25 + Math.cos(a) * .1, g, 8); n.rotation.z = .6; } const mi = glowSprite('#ffffff', 1.1, 0, 2.2, .3, g); mi.material.opacity = .35; R.upd.push((dt, t) => { mi.material.opacity = .22 + Math.sin(t * 1.3) * .12; }); solid(g, .02); return 'lo'; },
  planter: s => { const g = s.g, n = plantSeed(s), wh = M('#fbf8f4', { roughness: .5 }); box(1.46, .4, .46, M('#f8cfdd', { roughness: .6 }), 0, 0, .3, g); box(1.54, .07, .52, wh, 0, .39, .3, g); box(1.5, .05, .49, M('#d9cfc8', { roughness: .7 }), 0, 0, .3, g); solid(g, .02); box(1.42, .02, .4, M('#6a4a3a', { roughness: 1 }), 0, .452, .3, g);
    for (let i = 0; i < 7; i++) { const x = -.6 + i * .2, z = .3 + (i % 2 ? .07 : -.06), k = (i + n) % 4; (k === 1 ? fernPlant(g, x, .46, z, .5, n + i, null) : leafPlant(g, x, .46, z, .85 + (i % 3) * .12, n + i, ['#4fa362', '', '#3f9668', '#e8668e'][k], k === 3 ? '#ffb9cf' : null)).userData.plant = 'planter' + i; } return 'lo'; },
  workbench: s => { const g = s.g; const m = wd('#7a5532'); box(1.6, .06, .6, m, 0, .86, .32, g); box(1.5, .7, .04, m, 0, .1, .1, g); for (const x of [-.72, .72]) box(.06, .86, .06, m, x, 0, .55, g); cyl(.08, .1, .2, M('#3f7a52', { metalness: .4 }), -.4, .92, .35, g); box(.3, .08, .12, M('#c8322b', { metalness: .3 }), .3, .92, .3, g); solid(g, .02); R.tops.push({ x: s.x + Math.sin(s.ry) * .32, z: s.z + Math.cos(s.ry) * .32, y: .89, w: .8, d: .4, ry: s.ry, desc: 'the workbench' }); return 'lo'; },
  sacks: s => { const g = s.g; const m = M('#b39b6b', { roughness: 1 }); for (let i = 0; i < 3; i++) { const b = sph(.28, m, -.5 + i * .5, .22 + (i === 1 ? .3 : 0), .35, g); b.scale.set(1, .7, .8); } solid(g, .02); return 'lo'; },
  toolrack: s => { const g = s.g; box(1.4, .6, .03, wd('#5a3a22'), 0, 1.5, .015, g); for (let i = 0; i < 5; i++) { cyl(.012, .012, .45, M('#7a5532'), -.5 + i * .25, 1.55, .06, g, 8); box(.12, .06, .02, IRON(), -.5 + i * .25, 1.98, .06, g); } return 'hi'; },
  barrel: s => { const g = s.g; const bp = [[.27, 0], [.31, .2], [.33, .45], [.31, .7], [.27, .9]].map(([x, y]) => new THREE.Vector2(x, y)); for (const x of [-.35, .35]) { mesh(new THREE.LatheGeometry(bp, 20), M('#fff', { map: TX(P.barrel()), roughness: .6 }), x, 0, .4, g); } solid(g, .02); return 'lo'; },
  globe: s => { const g = s.g; cyl(.18, .22, .04, wd('#3e2414'), 0, 0, .5, g); cyl(.025, .025, .7, BRASS(), 0, 0, .5, g); sph(.24, M('#fff', { map: TX(P.globe()), roughness: .5 }), 0, .95, .5, g); solid(g, .02); return 'lo'; },
  armchair: s => { const g = s.g; const l = M('#fff', { map: TX(P.leather('#6b2a1c')), roughness: .5 }); box(.8, .4, .8, l, 0, .05, .5, g); box(.8, .7, .18, l, 0, .3, .18, g); box(.16, .3, .8, l, -.38, .4, .5, g); box(.16, .3, .8, l, .38, .4, .5, g); solid(g, .02); return 'lo'; },
  mapcab: s => { const g = s.g; const m = wd('#4a2c1a'); box(1.3, .9, .6, m, 0, 0, .3, g); for (let i = 0; i < 4; i++) { box(1.24, .16, .02, wd('#5c3720'), 0, .06 + i * .21, .61, g); sph(.02, BRASS(), 0, .14 + i * .21, .63, g); } solid(g, .02); R.tops.push({ x: s.x + Math.sin(s.ry) * .3, z: s.z + Math.cos(s.ry) * .3, y: .9, w: 1.2, d: .5, ry: s.ry, desc: 'the map cabinet' }); return 'lo'; },
  painting: s => { const g = s.g; box(.94, .74, .05, BRASS(), 0, 1.55, .025, g); plane(.82, .62, M('#fff', { map: TX(P.landscape()), roughness: .7 }), 0, 1.92, .052, 0, g); return 'hi'; },
  lifering: s => { const g = s.g; mesh(new THREE.TorusGeometry(.26, .08, 14, 36), M('#fff', { map: TX(P.stripes('#d32f2f', '#f5f5f5', 8)), roughness: .5 }), 0, 1.8, .1, g); return 'hi'; },
  oars: s => { const g = s.g; for (const a of [-.5, .5]) { const o = box(.05, 1.8, .04, wd('#a07040'), 0, 0, .06, g); o.position.y = 1.7; o.rotation.z = a; } return 'hi'; },
  kayak: s => { const g = s.g; const k = sph(.4, M('#e0712a', { roughness: .4 }), 0, .25, .45, g, 24, 12); k.scale.set(4, .5, .8); solid(g, .02); return 'lo'; },
  rope: s => { const g = s.g; const rm = M('#b99a63', { roughness: .9 }); for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(.25 - i * .03, .035, 10, 28), rm, 0, .035 + i * .06, .5, g); t.rotation.x = PI / 2; } return 'lo'; },
  shelfboxes: s => { const g = s.g; const sm = M('#90a4ae', { metalness: .7, roughness: .4 }); for (const y of [.1, .7, 1.3, 1.9]) box(1.5, .03, .45, sm, 0, y, .25, g); for (const x of [-.73, .73]) box(.03, 2, .45, sm, x, 0, .25, g); for (const y of [.13, .73, 1.33]) for (let i = 0; i < 3; i++) box(.38, .3 + RND() * .15, .36, M(pick(['#b98d5a', '#a8804e', '#c9a46a']), { roughness: .9 }), -.48 + i * .48, y, .25, g); solid(g, .02); return 'both'; },
  boxes: s => { const g = s.g; const cm = M('#b98d5a', { roughness: .9 }); box(.6, .45, .5, cm, -.35, 0, .4, g); box(.6, .45, .5, cm, .35, 0, .4, g); box(.55, .4, .45, cm, 0, .45, .4, g).rotation.y = .2; solid(g, .02); return 'lo'; },
  bucket: s => { const g = s.g; cyl(.17, .14, .32, M('#f0c419', { roughness: .5 }), -.4, 0, .4, g); cyl(.012, .012, 1.3, M('#7a5532'), -.4, .1, .4, g, 8).rotation.z = .2; box(.5, 1.2, .05, M('#c8322b'), .4, 0, .05, g); solid(g, .02); return 'lo'; },
  counter: s => { const g = s.g; const st = M('#c9d1d3', { metalness: .8, roughness: .3 }); box(1.7, .88, .65, st, 0, 0, .33, g); box(1.72, .04, .67, st, 0, .88, .33, g); cyl(.2, .22, .14, M('#2b2b2b', { metalness: .6 }), -.45, .92, .35, g); cyl(.16, .16, .16, M('#9aa5a8', { metalness: .9, roughness: .25 }), .4, .92, .35, g); solid(g, .02); R.tops.push({ x: s.x + Math.sin(s.ry) * .33, z: s.z + Math.cos(s.ry) * .33, y: .92, w: .5, d: .5, ry: s.ry, desc: 'the steel counter' }); return 'lo'; },
  fridge: s => { const g = s.g; box(.85, 1.95, .7, M('#e4ebee', { metalness: .45, roughness: .35 }), 0, 0, .36, g); box(.04, .5, .04, M('#90a4ae', { metalness: .8 }), -.33, 1.0, .73, g); solid(g, .02); return 'both'; },
  seats: s => { const g = s.g; const r = M('#7a1424', { roughness: .7 }); for (let i = -1; i <= 1; i++) { box(.55, .45, .5, r, i * .6, 0, .5, g); box(.55, .55, .1, r, i * .6, .45, .3, g); } solid(g, .02); return 'lo'; },
  projector: s => { const g = s.g; cyl(.05, .25, 1.0, IRON(), 0, 0, .5, g, 12); box(.5, .3, .35, M('#2b2b2b', { metalness: .6, roughness: .4 }), 0, 1.0, .5, g); for (const x of [-.12, .14]) { const r = cyl(.17, .17, .04, M('#555', { metalness: .8 }), x, 1.47, .5, g); r.rotation.x = PI / 2; } glowSprite('#fff3d0', .6, 0, 1.15, .72, g); solid(g, .02); return 'lo'; },
  reels: s => { const g = s.g; for (let i = 0; i < 3; i++) { const r = cyl(.22, .22, .04, M('#777', { metalness: .9, roughness: .3 }), -.4 + i * .4, .02 + i * .045, .4, g); } return 'lo'; },
  poster: s => { const g = s.g; plane(.7, 1.0, M('#fff', { map: TX(P.sign('NOW\nSHOWING\n★★★★', '#1b1b3a', '#ffcf5a', 384, 560, 80)) }), 0, 1.95, .015, 0, g); return 'hi'; },
  surfboard: s => { const g = s.g; const b = sph(.3, M('#3fa7d6', { roughness: .3 }), 0, 1.1, .12, g, 20, 10); b.scale.set(.9, 3.5, .15); return 'lo'; },
  coolerbox: s => { const g = s.g; box(.6, .4, .4, M('#e0f0ff', { roughness: .4 }), 0, 0, .35, g); box(.62, .08, .42, M('#2f6fd0'), 0, .4, .35, g); solid(g, .02); return 'lo'; },
  flags: s => { const g = s.g; plane(.9, .6, M('#fff', { map: TX(P.stripes('#d32f2f', '#f5f5f5', 2)), side: THREE.DoubleSide }), 0, 2.0, .02, 0, g); return 'hi'; },
  sandbags: s => { const g = s.g; const m = M('#8c7a52', { roughness: 1 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) { const b = sph(.22, m, -.45 + i * .45 + r * .22, .14 + r * .26, .35, g); b.scale.set(1.1, .6, .7); } solid(g, .02); return 'lo'; },
  radio: s => { const g = s.g; crateMesh(g).position.set(0, 0, .4); box(.45, .28, .25, M('#3d4a2f', { roughness: .6 }), 0, .6, .4, g); cyl(.005, .005, .5, IRON(), .15, .88, .35, g, 6); solid(g, .02); return 'lo'; },
  conveyor: s => { const g = s.g; box(1.8, .55, .7, M('#3a4044', { metalness: .6, roughness: .5 }), 0, 0, .4, g); box(1.8, .03, .6, M('#151515', { roughness: .9 }), 0, .55, .4, g); solid(g, .02); R.tops.push({ x: s.x + Math.sin(s.ry) * .4, z: s.z + Math.cos(s.ry) * .4, y: .59, w: 1.6, d: .5, ry: s.ry, desc: 'the conveyor belt' }); return 'lo'; },
  suitcases: s => { const g = s.g; ['#2f6fd0', '#c8322b', '#3a3a3a'].forEach((c, i) => box(.45, .65, .25, M(c, { roughness: .5 }), -.5 + i * .5, 0, .35, g)); solid(g, .02); return 'lo'; },
  trolley: s => { const g = s.g; box(.9, .05, .55, IRON(), 0, .25, .4, g); box(.05, .9, .55, IRON(), -.45, .25, .4, g); for (const x of [-.35, .35]) for (const z of [.2, .6]) { const w = cyl(.06, .06, .04, M('#111'), x, .06, z, g, 12); w.rotation.z = PI / 2; } return 'lo'; },
  console: s => { const g = s.g; box(1.7, .8, .7, M('#2a3336', { metalness: .5, roughness: .4 }), 0, 0, .36, g); for (const x of [-.45, .45]) { const t = TX(P.screen(ri(4))); const sc = plane(.6, .38, new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 1.1 }), x, 1.1, .2, 0, g); sc.rotation.x = -.2; } solid(g, .02); return 'lo'; },
  radar: s => { const g = s.g; const t = TX(P.screen(1)); plane(.9, .6, new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: 1.2 }), 0, 1.9, .02, 0, g); return 'hi'; },
  chair: s => { const g = s.g; const m = M('#263238'); box(.5, .08, .5, m, 0, .45, .5, g); box(.5, .55, .06, m, 0, .5, .28, g); cyl(.03, .03, .45, IRON(), 0, 0, .5, g, 8); return 'lo'; }
};

/* ================= containers ================= */
const CONT = {
  safe: { label: 'Kitty safe', noun: 'safe', need: 'lo', build: BOXES.safe, open: (o, k) => o.piv.rotation.y = -1.8 * ease(k) },
  chest: { label: 'Treasure chest', noun: 'chest', need: 'lo', build: BOXES.chest, open: (o, k) => o.piv.rotation.x = -1.9 * ease(k) },
  cabinet: { label: 'Kitty cupboard', noun: 'cupboard', need: 'both', build: BOXES.cabinet, open: (o, k) => o.piv.rotation.y = -1.9 * ease(k) },
  locker: { label: 'Kitty locker', noun: 'locker', need: 'both', build: BOXES.locker, open: (o, k) => o.piv.rotation.y = -1.9 * ease(k) },
  desk: { label: 'Desk drawer', noun: 'drawer', need: 'lo', build: BOXES.desk, open: (o, k) => o.piv.position.z = o.slide + .4 * ease(k) }
};
function makeContainer(type) {
  const C = CONT[type]; const s = slot(C.need) || slot('lo'); if (!s) return null;
  const g = grp(0, 0, 0, 0, s.g); const o = C.build(g); o.slide = o.slide;
  const label = C.label, c = { type, label, noun: C.noun, slot: s, isOpen: false, o, g, where: `${C.label.toLowerCase()} by ${wallName(s)}` };
  solid(g, .02);
  if (o.top) { const off = o.top.off; R.tops.push({ x: s.x + Math.sin(s.ry) * off, z: s.z + Math.cos(s.ry) * off, y: o.top.y, w: .45, d: .35, ry: s.ry, desc: `the top of the ${C.noun}` }); }
  c.it = inter(o.piv, 'c' + R.conts.length, label); g.userData.it = c.it; // a tap anywhere on it counts, not only on its door
  c.open = () => { c.isOpen = true; sfx.unlock(); anim(type === 'desk' ? .7 : 1, k => C.open(o, k)); };
  c.addContent = (obj) => { const n = c.contents = (c.contents || 0) + 1; obj.position.copy(o.spot); obj.position.x += (n - 1.5) * .17; (type === 'desk' ? o.piv : g).add(obj); if (type === 'desk') { obj.position.set((n - 1.5) * .17, .02, .05); } return obj; };
  R.conts.push(c);
  return c;
}

/* ================= pointer notes ================= */
// Flat things lying on a surface (notes, scraps). Each one sits a hair higher than the last and wins the depth
// test against the surface under it, so overlapping papers never flicker (z-fighting).
function flat(m) { R.stk = (R.stk || 0) + 1; m.position.y = .003 + (R.stk % 16) * .0016; const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const x of ms) { x.polygonOffset = true; x.polygonOffsetFactor = -1 - (R.stk % 16) * .25; x.polygonOffsetUnits = -4 - (R.stk % 16); } m.castShadow = false; return m; }
function noteMesh(text, w = .3, h = .22) { const m = plane(w, h, M('#fff', { map: TX(P.paper(text, { w: 384, h: 280, size: 34 })), roughness: .8 }), 0, 0, 0); m.rotation.x = -PI / 2; return flat(m); }
function placeNote(where, ptr, idx) {
  // where: 'open' or a container
  const n = new THREE.Group(); const m = noteMesh(ptr.short); n.add(m);
  const it = inter(n, 'ptr' + idx, ptr.label || 'Note', { on: () => { R.f['ptr' + idx] = 1; api.inspect(ptr.title || 'A note', ptr.html, ptr.jot); } });
  if (where === 'open') {
    const t = topSpot(); if (t) { n.position.set(t.x, t.y, t.z); n.rotation.y = RND() * 1.2 - .6; R.group.add(n); }
    else { const sp = spotOr(.3); n.position.set(sp.x, 0, sp.z); R.group.add(n); }
  } else { where.addContent(n); n.rotation.y = 0; }
  return it;
}
function placeItem(where, k, msg, idx) {
  const o = itemModel(k); o.scale.setScalar(2); const g = new THREE.Group(); g.add(o); o.position.y = .03; o.rotation.x = k === 'key' ? -PI / 2 : 0;
  inter(g, 'item_' + k, ITEMS[k].n, { on: it => { removeIt(it); api.give(k); sfx.pick(); api.say(msg); api.sync('pick', { id: it.id }); } });
  if (where === 'open') { const t = topSpot(); if (t) { g.position.set(t.x, t.y, t.z); R.group.add(g); } else { const sp = spotOr(.3); g.position.set(sp.x, 0, sp.z); R.group.add(g); } }
  else if (where.kind) { where.place(g); R.group.add(g); }
  else where.addContent(g);
}
const tName = t => t.noun === 'door' ? 'exit door' : t.noun;

/* ================= puzzle modules ================= */
// Each returns { kind: 'd'|'a'|'c'|'k', ans, ptr: {short, html, jot, title} | null, hints: [3], item?, after?() }
const WORDS = 'HOME EXIT OPEN GATE DOOR FREE LION STAR MOON SAND WAVE KITE BIRD FISH CAKE RICE TREE LEAF RAIN GOLD BLUE ROAD SHIP TIME LOCK HAWK WIND ECHO MINT LIME PALM DUSK SNOW WISH LAMP BOAT CRAB SOUP BEAR FROG DUCK TAXI KOPI MEOW PAWS TAIL MILK YARN BELL DRUM SONG BOOK CLUE CODE MAZE HERO KING ROSE LILY SEED FARM HILL LAKE POND REEF SURF SAIL SWIM DIVE JUMP RACE KART GAME PLAY SOFA DESK VASE COIN RUBY PINK CUBE HAND NOSE EYES WING NEST TOFU'.split(' ');
const FORM = [['H₂O', [1, 1, 8], 'two H and one O'], ['CO₂', [6, 8, 8], 'one C and two O'], ['O₃', [8, 8, 8], 'three O'], ['NaCl', [11, 17], 'one Na and one Cl'], ['HCl', [1, 17], 'one H and one Cl'], ['N₂O', [7, 7, 8], 'two N and one O'], ['NO₂', [7, 8, 8], 'one N and two O'], ['SO₂', [16, 8, 8], 'one S and two O'], ['MgO', [12, 8], 'one Mg and one O'], ['CaO', [20, 8], 'one Ca and one O'], ['BF₃', [5, 9, 9, 9], 'one B and three F'], ['NH₃', [7, 1, 1, 1], 'one N and three H'], ['LiF', [3, 9], 'one Li and one F'], ['CH₄', [6, 1, 1, 1, 1], 'one C and four H']];
const ROMAN = n => { const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [v, r] of t) while (n >= v) { s += r; n -= v; } return s; };
const COUNTABLE = {
  duck: { n: 'rubber ducks', one: 'rubber duck', build(p) { const y = M('#ffd21f', { roughness: .4 }); sph(.06, y, 0, .05, 0, p, 12, 8).scale.set(1.2, .8, 1); sph(.035, y, .045, .11, 0, p, 10, 8); const b = mesh(new THREE.ConeGeometry(.014, .03, 8), M('#ff7a1a'), .08, .105, 0, p); b.rotation.z = -PI / 2; } },
  cone: { n: 'traffic cones', one: 'traffic cone', build(p) { cyl(.11, .11, .02, M('#e8641a'), 0, 0, 0, p, 4); cyl(.012, .07, .26, M('#ff7a1a', { roughness: .5 }), 0, .02, 0, p, 14); cyl(.04, .052, .05, M('#f4f4f4'), 0, .12, 0, p, 14); } },
  cactus: { n: 'cactus pots', one: 'cactus pot', build(p) { cyl(.07, .05, .09, M('#b5562f', { roughness: .8 }), 0, 0, 0, p, 12); const g = M('#3e8e41', { roughness: .7 }); cyl(.035, .035, .16, g, 0, .09, 0, p, 10); sph(.035, g, 0, .25, 0, p, 10, 8); cyl(.018, .018, .06, g, .045, .15, 0, p, 8); } },
  mug: { n: 'red mugs', one: 'red mug', build(p) { cyl(.04, .036, .09, M('#c8322b', { roughness: .35 }), 0, 0, 0, p, 14); mesh(new THREE.TorusGeometry(.025, .007, 6, 12), M('#c8322b', { roughness: .35 }), .045, .045, 0, p); } }
};
const ANAGRAMS = [['FISH', 'I swim and blow bubbles.'], ['MOON', 'I glow in the night sky.'], ['STAR', 'I twinkle, twinkle.'], ['KITE', 'I fly at Marina Barrage on a string.'], ['CAKE', 'A birthday treat with candles.'], ['RAIN', 'I fall from the clouds every afternoon.'], ['SHIP', 'I sail into Singapore\'s harbour.'], ['TREE', 'I give shade and have leaves.'], ['BIRD', 'I have wings and I sing.'], ['LION', 'The top half of the Merlion.'], ['SAND', 'Build castles with me at East Coast.'], ['GOLD', 'Shiny yellow treasure.'], ['WAVE', 'I crash on the beach.'], ['LEAF', 'I am green and grow on branches.'], ['RICE', 'Chicken ___ is a hawker favourite.'], ['MILO', 'Iced chocolate drink, dinosaur style.'], ['DOOR', 'You walk through me to get out.'], ['BELL', 'Ring me!'], ['PEARL', 'I hide inside an oyster.'], ['DURIAN', 'King of fruits. Very smelly.'], ['MILK', 'White, and kittens love it.'], ['SNOW', 'White, cold, and it never falls in Singapore.'], ['KOPI', 'Coffee, the Singapore way.'], ['CRAB', 'I walk sideways. Tasty with chilli.'], ['FROG', 'I hop and say ribbit.'], ['TAXI', 'Wave at me by the road for a ride.'], ['DRUM', 'Hit me to make a beat.'], ['BOOK', 'I have pages but I am not a tree.'], ['HAND', 'Five fingers live on me.'], ['LAMP', 'Switch me on when it gets dark.'], ['MANGO', 'A sweet yellow fruit, great with sticky rice.'], ['SATAY', 'Meat on a stick with peanut sauce.'], ['LAKSA', 'Spicy coconut noodle soup.'], ['TRAIN', 'I run on rails and open my doors at every station.'], ['OTTER', 'I swim in the canals with my family.'], ['BEACH', 'Sand, sea and sun.'], ['CLOUD', 'White and fluffy, high up in the sky.'], ['ORCHID', 'The national flower is one of these.'], ['KITTEN', 'A baby cat.'], ['PRATA', 'Flat, crispy, and dipped in curry.']];
const SHAPES = ['star', 'circle', 'triangle', 'square', 'diamond', 'cross'];
const shapeSvg = k => { const c = P.SHAPE_COL[k]; const d = ['M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9L5.7 21l1.7-7L2 9.2l7.1-.6z', 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z', 'M12 3l10 17H2z', 'M4 4h16v16H4z', 'M12 2l8 10-8 10-8-10z', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z'][k]; return `<svg viewBox="0 0 24 24" width="40" height="40" style="vertical-align:middle"><path d="${d}" fill="${c}"/></svg>`; };

const plaquePic = (cv, alt) => `<img alt="${alt}" src="${cv.toDataURL('image/jpeg', .92)}" style="display:block;width:100%;max-width:520px;margin:0 auto;border-radius:10px">`;
// a poster on the wall that opens as a big, clear picture when you tap it
function poster(s, cv, w, id, label, title, foot = '', note = null) {
  const h = w * cv.height / cv.width, m = plane(w, h, M('#fff', { map: TX(cv), roughness: .8 }), 0, Math.max(1.85, h / 2 + 1.42), .015, 0, s.g);
  inter(m, id, label, { on: () => api.inspect(title, `<img alt="${label}" src="${cv.toDataURL('image/jpeg', .9)}" style="display:block;width:calc(100% + 16px);max-width:${cv.width > cv.height ? 560 : 380}px;margin:0 auto;margin-left:max(-8px,calc(50% - ${cv.width > cv.height ? 280 : 190}px));border-radius:14px">${foot ? `<p style="margin-top:10px">${foot}</p>` : ''}`, note) });
  return m;
}
const MOD = {
  clock(c) {
    const s = slot('hi'); if (!s) return null;
    const h = 1 + ri(12), m = 5 * ri(12); const fast = c.diff >= 3 && RND() < .5 ? pick([10, 15, 20]) : 0;
    let sh = h, sm = m + fast; if (sm >= 60) { sm -= 60; sh = sh % 12 + 1; }
    const ans = String(h).padStart(2, '0') + String(m).padStart(2, '0');
    const g = grp(0, 2.15, .03, 0, s.g);
    mesh(new THREE.CylinderGeometry(.3, .3, .05, 40), M('#3e2414', { roughness: .5 }), 0, 0, 0, g).rotation.x = PI / 2;
    mesh(new THREE.TorusGeometry(.29, .025, 12, 48), BRASS(), 0, 0, .03, g);
    mesh(new THREE.CircleGeometry(.27, 48), M('#fff', { map: TX(P.clockAt(sh, sm)), roughness: .4 }), 0, 0, .027, g);
    inter(g, 'clock', 'Wall clock', { on: () => api.say(`The clock's stopped. Hands at ${sh}:${String(sm).padStart(2, '0')}.`) });
    const T = tName(c.target), extra = fast ? ` It always ran ${fast} minutes fast.` : '';
    return { kind: 'd', ans, ptr: { short: `The ${T} remembers when the clock stopped.${fast ? ` (${fast} min fast!)` : ''}`, html: `<p>The ${T} remembers the time the clock stopped.</p>${fast ? `<p>Careful: that clock always ran <b>${fast} minutes fast</b>.</p>` : ''}<p style="opacity:.7">4 digits: hour, then minutes.</p>`, jot: `${T}: the stopped clock time (4 digits).${extra}` },
      hints: [`Something on ${wallName(s)} stopped at a particular time.`, `Read the wall clock: hour hand and minute hand. Write it as 4 digits${fast ? `, then take away ${fast} minutes because it runs fast` : ''}.`, `The ${T} code is ${ans}${fast ? ` (the clock shows ${sh}:${String(sm).padStart(2, '0')}, minus ${fast} minutes)` : ''}.`] };
  },
  books(c) {
    const s = slot('both'); if (!s) return null;
    const CL = { red: '#a3231c', blue: '#1f4f8f', green: '#2f6b3a' }; const names = shuffle(Object.keys(CL)); const col = names[0], dec = names[1];
    const n = c.diff >= 2 && RND() < .5 ? 4 : 3, digits = Array.from({ length: n }, () => ri(10)); const rev = c.diff >= 3 && RND() < .45;
    const shelves = [1.74, 1.18, .62, .06]; const use = shuffle([0, 1, 2, 3]).slice(0, n).sort(); const decoyShelves = c.diff >= 2 ? shuffle([0, 1, 2, 3]).slice(0, 2) : [];
    const bs = grp(0, 0, .22, 0, s.g); const bw = M('#fff', { map: TX(P.wood('#4a2c1a', 10, 1, 512, 512, 8)), roughness: .6 });
    box(1.8, 2.3, .03, bw, 0, 0, -.2, bs); box(.05, 2.3, .42, bw, -.9, 0, 0, bs); box(.05, 2.3, .42, bw, .9, 0, 0, bs); box(1.86, .06, .44, bw, 0, 2.28, 0, bs);
    const plain = ['#d9d2c0', '#8a5a3b', '#1f3b4d', '#4d6b6b', '#6b4c8a', '#2e2e2e', '#c9a227']; const bm = {}; const pm = c2 => bm[c2] || (bm[c2] = M('#fff', { map: TX(P.spine(c2)), roughness: .65 }));
    const order = rev ? [...use].reverse() : use; const seq = {}; order.forEach((sh, i) => seq[sh] = digits[i]);
    [0, 1, 2, 3].forEach(ri2 => {
      const y = shelves[ri2]; box(1.75, .04, .4, bw, 0, y, 0, bs); let x = -.84, i = 0; const tAt = 1 + ri(8), dAt = tAt + 3 + ri(3);
      while (x < .82) {
        const special = (i === tAt && seq[ri2] !== undefined) ? [CL[col], seq[ri2]] : (i === dAt && decoyShelves.includes(ri2)) ? [CL[dec], ri(10)] : null;
        const w = special ? .09 : .035 + RND() * .035, h = special ? .42 : .26 + RND() * .16, d = .22 + RND() * .06; if (x + w > .86) break;
        let mat; if (special) { const sd = M(special[0], { roughness: .55 }); mat = [sd, sd, sd, sd, M('#fff', { map: TX(P.spine(special[0], String(special[1]))), roughness: .55 }), sd]; } else mat = pm(pick(plain));
        box(w, h, d, mat, x + w / 2, y + .04, .2 - d / 2, bs); x += w + .004; i++;
      }
    });
    inter(bs, 'books', 'Bookshelf', { on: () => api.say(`Old books. A few ${col} ones${c.diff >= 2 ? ` and some ${dec} ones` : ''} have big numbers on their spines.`) }); solid(bs, .03);
    const ans = digits.join(''), T = tName(c.target), dir = rev ? 'bottom to top' : 'top to bottom';
    return { kind: 'd', ans, ptr: { short: `${col[0].toUpperCase() + col.slice(1)} spines, ${dir}. That's the ${T}.`, html: `<p><b>${col[0].toUpperCase() + col.slice(1)}</b> spines, <b>${dir}</b>.</p><p>That is how you open the ${T}.</p>`, jot: `${T}: ${col} book spines, ${dir}.` },
      hints: [`The bookshelf on ${wallName(s)} holds more than stories.`, `Only the ${col} books count (one per shelf with a number). Read them ${dir}.`, `${col[0].toUpperCase() + col.slice(1)} books ${dir}: ${digits.join(', ')}. Code ${ans}.`] };
  },
  formula(c) {
    const s = slot('hi'); if (!s) return null;
    const [f, nums, desc] = pick(FORM.filter(x => x[1].join('').length <= 5)); const ans = nums.join('');
    plane(1.2, .8, M('#fff', { map: TX(P.periodic()), roughness: .8 }), 0, 1.95, .015, 0, s.g); inter(s.g.children[s.g.children.length - 1], 'poster', 'Periodic table poster', { on: () => api.inspect('Periodic table', `<div class="pt">${P.ELEM.slice(0, 20).map((e, i) => `<div class="el"><small>${i + 1}</small><b>${e}</b></div>`).join('')}</div><p style="margin-top:10px;font-size:20px">The small number is how many protons it has.</p>`, 'Periodic table: H1 He2 Li3 Be4 B5 C6 N7 O8 F9 Ne10 Na11 Mg12 Al13 Si14 P15 S16 Cl17 Ar18 K19 Ca20') });
    const T = tName(c.target);
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()} = ${f}\n(count the protons!)`, html: `<p style="font-size:32px">${T.toUpperCase()} = ${f}</p><p>(count the protons!)</p>`, jot: `${T} = ${f}, count the protons` },
      hints: [`A chemical formula is a list of atoms, in order.`, `${f} means ${desc}. The periodic table poster on ${wallName(s)} gives each one's proton number.`, `${f} → ${nums.join(', ')}. Code ${ans}.`] };
  },
  roman(c) {
    const s = slot('hi'); if (!s) return null;
    // not always the same "read the year": the plaque can be four small numbers, a sum, or a year read backwards
    const way = pick(c.diff >= 3 ? ['four', 'sum', 'back', 'year'] : c.diff === 2 ? ['four', 'sum', 'year'] : ['four', 'four', 'year']);
    if (way !== 'year') {
      const T = tName(c.target), nums = Array.from({ length: 4 }, () => 1 + ri(9)), a = 1000 + 100 * ri(9), b = 11 + ri(88), yr = 1100 + ri(930); if (way === 'back' && String(yr) === [...String(yr)].reverse().join('')) return null;
      const txt = way === 'four' ? nums.map(ROMAN).join('  ·  ') : way === 'sum' ? `${ROMAN(a)} + ${ROMAN(b)}` : 'EST. ' + ROMAN(yr), ans = way === 'four' ? nums.join('') : way === 'sum' ? String(a + b) : [...String(yr)].reverse().join('');
      const sub = way === 'four' ? 'FOUR LITTLE NUMBERS' : way === 'sum' ? 'ADD US UP' : 'TIME RUNS BACKWARDS', cvp = P.plaqueText(txt, sub), pq = grp(0, 2.15, .02, 0, s.g); box(.94, .25, .03, BRASS(), 0, -.125, 0, pq); plane(.92, .23, M('#fff', { map: TX(cvp), metalness: .25, roughness: .5 }), 0, 0, .017, 0, pq);
      const job = way === 'four' ? 'Each Roman number on the brass plaque is <b>one digit</b>, left to right.' : way === 'sum' ? '<b>Add up</b> the two Roman numbers on the brass plaque.' : 'Read the year on the brass plaque, then write it <b>backwards</b>.', plain = job.replace(/<\/?b>/g, '');
      const key = way === 'four' ? 'I = 1 · V = 5 · X = 10' : 'M = 1000 · D = 500 · C = 100 · L = 50 · X = 10 · V = 5 · I = 1', ex = way === 'four' ? 'IV = 4 · IX = 9' : 'IV = 4 · IX = 9 · XL = 40 · XC = 90 · CD = 400 · CM = 900';
      inter(pq, 'plaque', 'Brass plaque', { on: () => api.inspect('Brass plaque', plaquePic(cvp, `Brass plaque: ${txt}. ${sub}`), `Brass plaque: ${txt}`) });
      return { kind: 'd', ans, ptr: { short: `The ${T}: ${way === 'four' ? 'four Roman numbers,\none digit each.' : way === 'sum' ? 'add up the two\nRoman numbers.' : 'the Roman year,\nbackwards.'}\n(small before big = take away)`, html: `<p>${job}</p><p>That opens the ${T}.</p><p style="opacity:.75">${key}</p><p style="opacity:.75">A smaller letter just before a bigger one is taken away: ${ex}</p>`, jot: `${T}: ${plain} (${key}. Small before big = take away.)` },
        hints: [`The brass plaque on ${wallName(s)} is full of Roman numbers.`, way === 'four' ? `The first one, ${ROMAN(nums[0])}, is ${nums[0]}. Turn the other three into digits the same way.` : way === 'sum' ? `${ROMAN(a)} is ${a} and ${ROMAN(b)} is ${b}. Now add them.` : `${ROMAN(yr)} is ${yr}. Now write it from the last digit to the first.`, `Code ${ans}.`] };
    }
    const year = 1100 + ri(930); const r = ROMAN(year), ans = String(year);
    const cvp = P.plaqueText('EST. ' + r, pick(['BUILT TO LAST', 'IN MEMORY OF THE KEEPER', 'FOR THE PEOPLE', 'MAJULAH'])), pq = grp(0, 2.15, .02, 0, s.g); box(.94, .25, .03, BRASS(), 0, -.125, 0, pq); plane(.92, .23, M('#fff', { map: TX(cvp), metalness: .25, roughness: .5 }), 0, 0, .017, 0, pq);
    inter(pq, 'plaque', 'Brass plaque', { on: () => api.inspect('Brass plaque', plaquePic(cvp, `Brass plaque: EST. ${r}`) + '<p style="margin-top:10px">Roman letters: add them up, but a small one right before a bigger one is taken away (CM = 900).</p>', `Brass plaque: EST. ${r}`) });
    const T = tName(c.target);
    return { kind: 'd', ans, ptr: { short: `The ${T} opens with the year on the brass plaque.\n(small before big = take away)`, html: `<p>The ${T} opens with the year on the brass plaque.</p><p style="opacity:.75">M = 1000 · D = 500 · C = 100 · L = 50 · X = 10 · V = 5 · I = 1</p><p>Add the letters up, left to right. <b>But a smaller letter just before a bigger one is taken away:</b> IV = 4 · IX = 9 · XL = 40 · XC = 90 · CD = 400 · CM = 900</p><p style="opacity:.75">Example: MCMXCIV = 1000 + 900 + 90 + 4 = 1994</p>`, jot: `${T}: year on the brass plaque (Roman numerals). Small before big = subtract (CM = 900, XC = 90, IV = 4).` },
      hints: [`There's a year written the old Roman way up on ${wallName(s)}.`, `The plaque says ${r}. M=1000, D=500, C=100, L=50, X=10, V=5, I=1. A smaller one before a bigger one is subtracted.`, `${r} = ${year}. Code ${ans}.`] };
  },
  morse(c) {
    if (R.morse) return null; const s = slot('lo'); if (!s) return null; const s2 = slot('hi') || s;
    const word = pick(WORDS); R.morse = Object.assign(morseTimeline(word), { t0: 0, on: false, word });
    const lg = grp(0, 0, .5, 0, s.g); const dk = M('#1f1f1f', { metalness: .7, roughness: .4 });
    cyl(.2, .24, .05, dk, 0, 0, 0, lg); cyl(.03, .03, 1.1, dk, 0, 0, 0, lg, 10); const head = grp(0, 1.15, 0, 0, lg); cyl(.16, .12, .25, dk, 0, -.12, 0, head);
    const lens = mesh(new THREE.CircleGeometry(.13, 24), new THREE.MeshStandardMaterial({ color: '#cfd8dc', emissive: '#ffcf6a', emissiveIntensity: 0 }), 0, 0, .13, head); lens.rotation.x = 0; head.rotation.x = -.2; lens.userData.noHL = 1;
    const glow = glowSprite('#ffcf6a', 1.4, 0, 0, .2, head); glow.visible = false;
    const wpos = new V3(); lg.updateWorldMatrix(true, true); lg.getWorldPosition(wpos);
    const pl = light(new THREE.PointLight('#ffcf7a', 0, 9, 1.4), wpos.x, 1.3, wpos.z);
    solid(lg, .05);
    plane(.55, .77, M('#fff', { map: TX(P.morseChart()), roughness: .85 }), s2 === s ? .0 : 0, 1.95, .015, 0, s2.g); const chart = s2.g.children[s2.g.children.length - 1];
    inter(chart, 'chart', 'Morse code chart', { on: () => api.inspect('Morse code chart', `<div class="mo">${Object.entries(P.MORSE).map(([k, v]) => `<span>${k} ${v.replace(/\./g, '•').replace(/-/g, '–')}</span>`).join('')}</div><p style="margin-top:10px;font-size:20px">• short flash &nbsp; – long flash</p>`, 'Morse: short flash = dot, long flash = dash.') });
    inter(lg, 'lamp', 'Signal lamp', { on: () => { if (!R.morse.on) { R.morse.on = true; R.morse.t0 = performance.now() / 1000; sfx.switch(); api.say("Click. The lamp's on… and it's blinking. Short and long flashes. Click it again to watch closely."); api.sync('lamp', {}); } else api.openMorse(); } });
    // a party member switched it on: same lamp, same flashes, here too
    R.remote.lamp = by => { if (R.morse.on) return; R.morse.on = true; R.morse.t0 = performance.now() / 1000; sfx.switch(); api.say(`${by} switched the signal lamp on. It's blinking!`); };
    R.upd.push(() => { if (!R.morse.on) return; const on = morseAt(R.morse, performance.now() / 1000 - R.morse.t0).on; pl.intensity = on ? 22 : 0; lens.material.emissiveIntensity = on ? 4 : .1; glow.visible = !!on; });
    const T = tName(c.target);
    return { kind: 'a', ans: word, ptr: { short: `Switch on the signal lamp. It spells the ${T} word.`, html: `<p>Switch on the signal lamp.</p><p>It spells the word for the ${T}.</p>`, jot: `${T}: the signal lamp spells the word (Morse).` },
      hints: [`That signal lamp by ${wallName(s)} isn't decoration.`, `Click the lamp to switch it on, then click again to watch. The panel writes every flash down; match each group with the Morse chart.`, `The lamp spells ${word.split('').join(' ')}.`] };
  },
  caesar(c) {
    const s = slot('hi'); if (!s) return null;
    const word = pick(WORDS), sh = 1 + ri(9), AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; const enc = [...word].map(ch => AB[(AB.indexOf(ch) + sh) % 26]).join('');
    plane(.6, .8, M('#fff', { map: TX(P.cipherPoster(sh)), roughness: .8 }), 0, 1.95, .015, 0, s.g); const pst = s.g.children[s.g.children.length - 1];
    inter(pst, 'cipher', 'Secret shift poster', { on: () => api.inspect('SECRET SHIFT', `<p style="font-size:34px">BACK ${sh}</p><p>Move every letter <b>${sh}</b> place${sh > 1 ? 's' : ''} back in the alphabet.</p><p style="opacity:.7">${AB[sh]} becomes A, ${AB[sh + 1]} becomes B…</p>`, `Cipher poster: shift letters back ${sh}.`) });
    const T = tName(c.target);
    return { kind: 'a', ans: word, ptr: { short: `${T.toUpperCase()}: ${enc}\n(it's scrambled)`, html: `<p>The ${T} word:</p><p style="font-size:40px;letter-spacing:6px">${enc}</p><p style="opacity:.7">…but it looks scrambled.</p>`, jot: `${T} word (scrambled): ${enc}` },
      hints: [`The word on the note is scrambled with a shift.`, `The SECRET SHIFT poster on ${wallName(s)} says: move every letter back ${sh}.`, `${enc} shifted back ${sh} is ${word}.`] };
  },
  count(c) {
    if (R.counting) return null;
    const kinds = shuffle(Object.keys(COUNTABLE)).slice(0, 3); const max = c.diff >= 3 ? 6 : 4; const nums = kinds.map(() => 1 + ri(max)); R.counting = kinds;
    kinds.forEach((k, ki) => { for (let i = 0; i < nums[ki]; i++) { const t = RND() < .55 ? topSpot(.1) : null; const g = new THREE.Group(); COUNTABLE[k].build(g); if (t) g.position.set(t.x, t.y, t.z); else { const sp = spotOr(.22); g.position.set(sp.x, 0, sp.z); } g.rotation.y = RND() * 6; R.group.add(g); inter(g, k + i, COUNTABLE[k].one[0].toUpperCase() + COUNTABLE[k].one.slice(1), { on: () => api.say(`A ${COUNTABLE[k].one}. Am I counting these?`) }); } });
    const ans = nums.join(''), T = tName(c.target), L = kinds.map(k => COUNTABLE[k].n);
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}: count the ${L[0]}, the ${L[1]}, then the ${L[2]}.`, html: `<p>The ${T} code: how many…</p><p>1. ${L[0]}<br>2. ${L[1]}<br>3. ${L[2]}</p>`, jot: `${T}: count ${L.join(', ')} (in that order).` },
      hints: [`Some things in this room show up more than once…`, `Count every ${COUNTABLE[kinds[0]].one}, ${COUNTABLE[kinds[1]].one} and ${COUNTABLE[kinds[2]].one}. Look on tables and on top of furniture too.`, `${nums[0]} ${L[0]}, ${nums[1]} ${L[1]}, ${nums[2]} ${L[2]}: code ${ans}.`] };
  },
  scraps(c) {
    const n = c.diff >= 3 ? 4 : 3; const digits = Array.from({ length: n }, () => ri(10)); const where = [];
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(); const m = plane(.2, .156, M('#fff', { map: TX(P.scrap(i + 1, n, digits[i])), transparent: true, alphaTest: .5, roughness: .8 }), 0, .004, 0, 0, g); m.rotation.x = -PI / 2; flat(m);
      let desc;
      if (c.diff >= 2 && i < (c.diff >= 3 ? 2 : 1)) { const hd = hider(pick(['crate', 'boxes', 'barrel'])); if (hd) { hd.place(g); R.group.add(g); hd.build(); desc = `under ${hd.desc}`; } }
      if (!desc) { const t = RND() < .6 ? topSpot(.13) : null; if (t) { g.position.set(t.x, t.y, t.z); desc = `on ${t.desc}`; } else { const sp = spotOr(.2); g.position.set(sp.x, 0, sp.z); desc = 'on the floor'; } R.group.add(g); }
      g.rotation.y = RND() * 2 - 1; where.push(desc);
      inter(g, 'scrap' + (i + 1), `Torn paper (piece ${i + 1})`, { on: () => api.inspect(`Torn paper, piece ${i + 1} of ${n}`, `<p style="font-size:60px;text-align:center;margin:0">${digits[i]}</p>`, `Scrap ${i + 1} of ${n}: ${digits[i]}`) });
    }
    const ans = digits.join(''), T = tName(c.target);
    return { kind: 'd', ans, ptr: { short: `Someone tore the ${T} code into ${n} pieces and hid them.`, html: `<p>Someone tore the ${T} code into <b>${n} pieces</b> and hid them around the room.</p><p style="opacity:.7">Each piece says where it goes.</p>`, jot: `${T}: code torn into ${n} pieces, find them all.` },
      hints: [`The code was torn up. Find every piece.`, `There are ${n} paper scraps. ${where.map((w, i) => `Piece ${i + 1}: ${w}`).join('. ')}. Heavy things can be dragged aside.`, `Pieces in order: ${digits.join(', ')}. Code ${ans}.`] };
  },
  symbols(c) {
    const s = slot('hi'); if (!s) return null;
    const vals = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 6); const len = c.diff >= 2 ? 4 : 3; const seq = shuffle([0, 1, 2, 3, 4, 5]).slice(0, len);
    plane(.6, .8, M('#fff', { map: TX(P.symbolPoster(vals)), roughness: .8 }), 0, 1.95, .015, 0, s.g); const pst = s.g.children[s.g.children.length - 1];
    inter(pst, 'symkey', 'Poster: THE KEY', { on: () => api.inspect('THE KEY', `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${vals.map((v, i) => `<div>${shapeSvg(i)} <b style="font-size:32px">= ${v}</b></div>`).join('')}</div>`, 'THE KEY: ' + vals.map((v, i) => `${SHAPES[i]}=${v}`).join(', ')) });
    const ans = seq.map(k => vals[k]).join(''), T = tName(c.target);
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}:`, canvas: () => P.symbolNote(seq, `${tName(c.target)}:`), html: `<p>${T}:</p><p>${seq.map(shapeSvg).join(' ')}</p>`, jot: `${T}: ${seq.map(k => SHAPES[k]).join(', ')}` },
      hints: [`Shapes stand for numbers in here.`, `The poster called THE KEY on ${wallName(s)} gives each shape a number. Read the note's shapes left to right.`, `${seq.map(k => SHAPES[k]).join(', ')} → ${ans}.`] };
  },
  uv(c) {
    if (R.uvDone) return null; const s = slot('lo'); if (!s) return null; R.uvDone = 1;
    const n = c.diff >= 3 ? 4 : 3; const digits = Array.from({ length: n }, () => ri(10)); const ans = digits.join(''), T = tName(c.target);
    const clean = plane(1.1, .65, M('#c9d3cf', { roughness: .5 }), 0, .8, .012, 0, s.g); clean.receiveShadow = true;
    const uvm = plane(1.0, .5, new THREE.MeshBasicMaterial({ map: TX(P.uvLines([`${T.toUpperCase()}`, digits.join(' ')])), transparent: true, opacity: 0, depthWrite: false }), 0, .8, .018, 0, s.g); uvm.userData.noRay = 1;
    const reveal = () => api.inspect('Glowing writing', `<p style="color:#7a3fd6;font-size:34px">${T.toUpperCase()}: ${digits.join(' ')}</p>`, `UV wall: ${T} ${ans}`);
    inter(clean, 'uvwall', 'Clean patch of wall', { on: () => R.f.uv ? reveal() : api.say("A weirdly clean patch of wall. Like someone wiped it… or wrote something I can't see."), use: { uv: () => { if (R.f.uv) return reveal(); R.f.uv = 1; sfx.glass(); anim(1.2, k => uvm.material.opacity = k); api.say(`Whoa! Writing appeared under the UV light: ${T.toUpperCase()} ${digits.join(' ')}.`); api.sync('uv', {}); } } });
    R.remote.uv = by => { if (R.f.uv) return; R.f.uv = 1; sfx.glass(); anim(1.2, k => uvm.material.opacity = k); api.say(`${by} lit up the clean wall with the UV torch. There's writing: ${T.toUpperCase()} ${digits.join(' ')}.`); };
    const cr = new THREE.Group(); s.g.add(cr); cr.position.set(0, 0, .45); crateMesh(cr, 1.35); const it = inter(cr, 'crate', 'Heavy crate', { grab: 'slide', on: () => { if (!it.told) { it.told = 1; api.say("Heavy… but I can drag it. Why's it shoved against the wall?"); } } });
    return { kind: 'd', ans, item: 'uv', ptr: { short: `Some ink only shows in purple light.`, html: `<p>Some ink only shows in purple light.</p><p style="opacity:.7">Look for a wall someone wiped clean.</p>`, jot: `${T}: invisible ink, needs UV light.` },
      hints: [`Some writing here is invisible to normal eyes.`, `Get the UV torch, drag the crate on ${wallName(s)} away, then hold the torch (press its number) and use it on the clean patch.`, `The hidden writing says ${ans}.`] };
  },
  colors(c) {
    const s = slot('hi'); if (!s) return null;
    const cs = 'RBGYPO'; const seq = Array.from({ length: 4 }, () => cs[ri(6)]); const rev = c.diff >= 3 && RND() < .5;
    const g = grp(0, 1.95, .02, 0, s.g); box(.72, .48, .04, wd('#3e2414'), 0, -.24, 0, g); plane(.64, .4, M('#fff', { map: TX(P.dotsPainting(seq)), roughness: .7 }), 0, 0, .021, 0, g);
    inter(g, 'dots', 'Painting of coloured dots', { on: () => api.say(`Four coloured dots: ${seq.map(k => P.CNAME[k].toLowerCase()).join(', ')}.`) });
    const ans = (rev ? [...seq].reverse() : seq).join(''), T = tName(c.target), dir = rev ? 'right to left' : 'left to right';
    return { kind: 'c', ans, ptr: { short: `The ${T} likes colours. Follow the dots, ${dir}.`, html: `<p>The ${T} likes colours.</p><p>Follow the dots, <b>${dir}</b>.</p>`, jot: `${T}: colour dots painting, ${dir}.` },
      hints: [`Colours matter in this room.`, `The painting with four coloured dots on ${wallName(s)} gives the order. Read it ${dir}.`, `Set the dials to ${[...ans].map(k => P.CNAME[k]).join(', ')}.`] };
  },
  calendar(c) {
    const s = slot('hi'); if (!s) return null;
    const month = 1 + ri(12), days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1], MON = P.MONTHS[month - 1];
    const shift = c.diff >= 3 ? pick([-3, -2, 2, 3, 7, -7]) : c.diff === 2 ? pick([0, 1, 7]) : 0;
    let day = 1 + ri(days); for (let k = 0; k < 40 && (day + shift < 1 || day + shift > days); k++) day = 1 + ri(days); if (day + shift < 1 || day + shift > days) day = 14;
    const goal = day + shift, ans = String(goal).padStart(2, '0') + String(month).padStart(2, '0'), T = tName(c.target);
    plane(.6, .7, M('#fff', { map: TX(P.calendarPage(month, day, days, ri(7))), roughness: .8 }), 0, 1.9, .015, 0, s.g); const cal = s.g.children[s.g.children.length - 1];
    inter(cal, 'calendar', 'Wall calendar', { on: () => api.say(`A ${MON} calendar. The ${day}${['th', 'st', 'nd', 'rd'][(day % 10 < 4 && Math.floor(day / 10) !== 1) ? day % 10 : 0]} is circled in red.`) });
    const how = shift ? ` ${Math.abs(shift)} day${Math.abs(shift) > 1 ? 's' : ''} ${shift > 0 ? 'after' : 'before'} the circled day` : ' the circled day';
    return { kind: 'd', ans, ptr: { short: `The ${T} opens on${how}.\nWrite it DD MM.`, html: `<p>The ${T} opens on${how}.</p><p>Write it as <b>day, then month</b>: DD MM.</p>`, jot: `${T}: calendar,${how}, as DDMM.` },
      hints: [`There's a calendar on ${wallName(s)}.`, `The circled day is ${MON} ${day}. ${MON} is month ${month}.${shift ? ` Move ${Math.abs(shift)} day${Math.abs(shift) > 1 ? 's' : ''} ${shift > 0 ? 'later' : 'earlier'}: that's the ${goal}.` : ''} Day first, then month, 2 digits each.`, `Code ${ans}.`] };
  },
  phone(c) {
    const s = slot('hi'); if (!s) return null;
    const word = pick(WORDS), rev = c.diff >= 3 && RND() < .4, T = tName(c.target);
    const dig = [...word].map(ch => Object.keys(P.T9).find(k => P.T9[k].includes(ch))); const ans = (rev ? [...dig].reverse() : dig).join('');
    plane(.5, .66, M('#fff', { map: TX(P.phonePad()), roughness: .6 }), 0, 1.9, .015, 0, s.g); const pad = s.g.children[s.g.children.length - 1];
    inter(pad, 'phone', 'Old phone keypad poster', { on: () => api.inspect('Old phone keypad', `<div class="pt">${Object.entries(P.T9).map(([k, v]) => `<span><b style="font-size:26px">${k}</b> ${v}</span>`).join('')}</div>`, 'Phone keys: ' + Object.entries(P.T9).map(([k, v]) => k + '=' + v).join(' ')) });
    return { kind: 'd', ans, ptr: { short: `Dial ${word}${rev ? ' backwards' : ''}\nto open the ${T}.`, html: `<p style="font-size:30px">Dial <b>${word}</b>${rev ? ' <b>backwards</b>' : ''}</p><p>to open the ${T}.</p>`, jot: `${T}: dial ${word}${rev ? ' backwards' : ''} on a phone.` },
      hints: [`Old phones had letters on their number keys.`, `The keypad poster on ${wallName(s)} shows which key each letter is on. Turn every letter of ${word} into its key${rev ? ', then read the numbers backwards' : ''}.`, `${word} → ${dig.join(' ')}${rev ? ', backwards' : ''}. Code ${ans}.`] };
  },
  shapemath(c) {
    const s = slot('hi'); if (!s) return null;
    // no 'cross' here: it looks just like a plus sign in the sums. Every number is 1 to 9, and the first is never 1 (1 x something gives nothing to work out)
    const ks = shuffle([0, 1, 2, 3, 4]).slice(0, 3), [ka, kb, kc] = ks, hard = c.diff >= 3;
    let a = 2 + ri(4), b = 3 + ri(7), cc = 1 + ri(8); if (b === a) b = a + 1; if (cc >= b) cc = Math.max(1, b - 1 - ri(2));
    const V = { [ka]: a, [kb]: b, [kc]: cc };
    const rows = hard
      ? [{ terms: [ka, ka, ka], ops: ['+', '+'], res: 3 * a }, { terms: [ka, kb], ops: ['×'], res: a * b }, { terms: [kb, kc], ops: ['−'], res: b - cc }]
      : [{ terms: [ka, ka], ops: ['+'], res: 2 * a }, { terms: [ka, kb], ops: ['+'], res: a + b }, { terms: [kb, kc], ops: ['−'], res: b - cc }];
    const seq = [kb, ka, kc, pick([ka, kb, kc])], ans = seq.map(k => V[k]).join(''), T = tName(c.target);
    plane(.6, .8, M('#fff', { map: TX(P.shapeSums(rows)), roughness: .8 }), 0, 1.95, .015, 0, s.g); const pst = s.g.children[s.g.children.length - 1];
    inter(pst, 'shapesum', 'Poster: SHAPE SUMS', { on: () => api.inspect('Shape sums', `<p style="margin:0 0 10px">Each shape is a secret number from 1 to 9. The same shape is always the same number.</p>${rows.map(r => `<div style="display:flex;align-items:center;justify-content:center;gap:10px;font:800 30px Nunito,sans-serif;padding:8px 0">${r.terms.map((k, i) => shapeSvg(k) + (r.ops[i] ? `<span>${r.ops[i]}</span>` : '')).join('')}<span>= ${r.res}</span></div>`).join('')}`, `SHAPE SUMS: ${rows.map(r => r.terms.map((k, i) => SHAPES[k] + (r.ops[i] ? ' ' + r.ops[i] + ' ' : '')).join('') + ' = ' + r.res).join('; ')}`) });
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}:`, canvas: () => P.symbolNote(seq, `${T}:`), html: `<p>${T}:</p><p>${seq.map(shapeSvg).join(' ')}</p>`, jot: `${T}: ${seq.map(k => SHAPES[k]).join(', ')} (use SHAPE SUMS)` },
      hints: [`The SHAPE SUMS poster on ${wallName(s)} is a little maths puzzle.`, `Start with the top line: it only uses the ${SHAPES[ka]}, so ${SHAPES[ka]} = ${a}. Use that to find the ${SHAPES[kb]}, then the ${SHAPES[kc]}.`, `${SHAPES[ka]} = ${a}, ${SHAPES[kb]} = ${b}, ${SHAPES[kc]} = ${cc}. Code ${ans}.`] };
  },
  binary(c) {
    const s = slot('hi'); if (!s) return null;
    const digits = Array.from({ length: 4 }, () => 1 + ri(9)), ans = digits.join(''), T = tName(c.target), labels = c.diff < 4;
    const g = grp(0, 1.55, .02, 0, s.g); box(.66, .78, .04, M('#3a3f4a', { metalness: .5, roughness: .4 }), 0, 0, 0, g);
    const face = plane(.6, .7, new THREE.MeshBasicMaterial({ map: TX(P.bulbPanel(digits, labels)) }), 0, .39, .021, 0, g);
    inter(g, 'bulbs', 'Panel of little bulbs', { on: () => api.say(`Rows of little bulbs, some lit, some dark.${labels ? ' There are numbers over the columns: 8, 4, 2, 1.' : ''}`) }); face.userData.noHL = 1;
    return { kind: 'd', ans, ptr: { short: `The ${T}: read the power panel,\none row = one number, top first.`, html: `<p>Read the power panel.</p><p>One row of bulbs = one number. Top row first.</p>`, jot: `${T}: power panel bulbs, one number per row.` },
      hints: [`The panel of bulbs on ${wallName(s)} is a code.`, `Each row is one number. From left to right the bulbs are worth 8, 4, 2 and 1: add up the lit ones in each row.`, `Rows: ${digits.join(', ')}. Code ${ans}.`] };
  },
  sequence(c) {
    const s = slot('hi'); if (!s) return null;
    const hard = c.diff >= 3, kinds = shuffle(hard ? ['up', 'down', 'half', 'fib', 'alt', 'slow', 'third'] : ['up', 'down', 'half', 'up', 'slow']), rows = [], ans = [];
    for (let i = 0; i < 4; i++) {
      const k = kinds[i % kinds.length]; let r, x;
      if (k === 'up') { x = 4 + ri(6); const d = 1 + ri(Math.floor(x / 4)); r = [x - 4 * d, x - 3 * d, x - 2 * d, x - d]; }
      else if (k === 'down') { x = ri(10); const d = 1 + ri(3); r = [x + 4 * d, x + 3 * d, x + 2 * d, x + d]; }
      else if (k === 'half') { x = 1 + ri(5); r = [16 * x, 8 * x, 4 * x, 2 * x]; }
      else if (k === 'third') { x = 1 + ri(3); r = [81 * x, 27 * x, 9 * x, 3 * x]; }
      else if (k === 'slow') { x = ri(6); r = [x + 10, x + 6, x + 3, x + 1]; } // 4 less, 3 less, 2 less, 1 less
      else if (k === 'fib') { const [p, q] = pick([[1, 1], [2, 1], [3, 1]]); r = [p, q, p + q, p + 2 * q]; x = 2 * p + 3 * q; }
      else { const p = 2 + ri(4), a = 2 + ri(2), b = 1; r = [p, p + a, p + a - b, p + 2 * a - b]; x = p + 2 * a - 2 * b; }
      rows.push(r); ans.push(x);
    }
    const code = ans.join(''), T = tName(c.target);
    plane(.6, .8, M('#fff', { map: TX(P.seqPoster(rows)), roughness: .8 }), 0, 1.95, .015, 0, s.g); const pst = s.g.children[s.g.children.length - 1];
    inter(pst, 'seq', 'Poster: WHAT COMES NEXT?', { on: () => api.inspect('What comes next?', rows.map(r => `<p style="font-size:26px">${r.join(' · ')} · ?</p>`).join(''), `Next numbers: ${rows.map(r => r.join(',') + ',?').join(' / ')}`) });
    return { kind: 'd', ans: code, ptr: { short: `${T.toUpperCase()}: the four missing\nnumbers, top to bottom.`, html: `<p>The ${T} code is the <b>four missing numbers</b> on the WHAT COMES NEXT? poster, top to bottom.</p>`, jot: `${T}: missing numbers on the WHAT COMES NEXT? poster.` },
      hints: [`The WHAT COMES NEXT? poster on ${wallName(s)}.`, `Every line follows a rule: adding, taking away, halving, or steps that shrink by one each time${hard ? '. Some lines divide by 3, add the two numbers before, or go up then down' : ''}. Find what comes after each line.`, `The missing numbers are ${ans.join(', ')}. Code ${code}.`] };
  },
  grid(c) {
    const s = slot('hi'); if (!s) return null;
    const word = pick(WORDS), AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', grid = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => AB[ri(26)]));
    const cells = shuffle(Array.from({ length: 25 }, (_, i) => i)).slice(0, word.length), coords = cells.map((cell, i) => { const r = Math.floor(cell / 5), col = cell % 5; grid[r][col] = word[i]; return 'ABCDE'[col] + (r + 1); });
    const T = tName(c.target);
    plane(.62, .66, M('#fff', { map: TX(P.letterGrid(grid)), roughness: .8 }), 0, 1.9, .015, 0, s.g); const pst = s.g.children[s.g.children.length - 1];
    inter(pst, 'lgrid', 'Poster: LETTER MAP', { on: () => api.inspect('Letter map', `<table style="font-size:24px;text-align:center;border-spacing:8px"><tr><td></td>${'ABCDE'.split('').map(L => `<td style="color:#d8433c"><b>${L}</b></td>`).join('')}</tr>${grid.map((row, r) => `<tr><td style="color:#2f6fbf"><b>${r + 1}</b></td>${row.map(L => `<td>${L}</td>`).join('')}</tr>`).join('')}</table>`, null) });
    return { kind: 'a', ans: word, ptr: { short: `${T.toUpperCase()}: ${coords.join(' · ')}`, html: `<p style="font-size:30px;letter-spacing:3px">${coords.join(' · ')}</p><p>That spells the ${T} word.</p>`, jot: `${T} word: ${coords.join(' ')} on the letter map.` },
      hints: [`The LETTER MAP on ${wallName(s)} works like a treasure map.`, `${coords[0]} means column ${coords[0][0]}, row ${coords[0][1]}. Look up each square in order.`, `${coords.join(', ')} spell ${word}.`] };
  },
  anagram(c) {
    const [word, clue] = pick(ANAGRAMS); let scr = word; for (let k = 0; k < 12 && scr === word; k++) scr = shuffle([...word]).join('');
    const g = new THREE.Group(), cols = ['#d8433c', '#2f6fbf', '#3a9b55', '#e0712a', '#8a4fc0'], sz = .085;
    [...scr].forEach((ch, i) => { const mt = M('#fff', { map: TX(P.letterBlock(ch, cols[i % cols.length])), roughness: .7 }); const b = box(sz, sz, sz, [mt, mt, mt, M('#f6e3c0'), mt, mt], (i - (scr.length - 1) / 2) * (sz + .02), 0, 0, g); b.rotation.y = (RND() - .5) * .3; });
    const t = topSpot(.25); if (t) g.position.set(t.x, t.y, t.z); else { const sp = spotOr(.3); g.position.set(sp.x, 0, sp.z); } g.rotation.y = (RND() - .5) * .8; R.group.add(g);
    inter(g, 'blocks', 'Toy letter blocks', { on: () => api.say(`Toy letter blocks: ${[...scr].join(', ')}. That's not a word… yet.`) });
    const T = tName(c.target);
    return { kind: 'a', ans: word, ptr: { short: `${T.toUpperCase()}: fix the letter blocks.\nClue: ${clue}`, html: `<p>The ${T} word is hiding in the toy letter blocks.</p><p><b>Clue:</b> ${clue}</p>`, jot: `${T}: unscramble the letter blocks. Clue: ${clue}` },
      hints: [`Those toy letter blocks spell something, just not in the right order.`, `The blocks say ${scr}. The clue: ${clue}`, `It's ${word}.`] };
  },
  // play the music box's tune back on the xylophone (the bars light up while the box plays)
  xylo(c) {
    if (R.xyloUsed) return null;
    const tx = topSpot(.34), tm = topSpot(.14); R.xyloUsed = 1;
    const n = c.diff + 3, nb = 5, tune = []; for (let i = 0; i < n; i++) { let k = ri(nb); if (i && k === tune[i - 1]) k = (k + 1 + ri(nb - 1)) % nb; tune.push(k); }
    const COL = ['#ff5a5a', '#ff9f3a', '#ffd23a', '#4cc46a', '#4a8af0'], CN = ['red', 'orange', 'yellow', 'green', 'blue'], T = tName(c.target);
    // the xylophone: wooden frame and five bars, longest (lowest) on the left
    const xg = new THREE.Group(); if (tx) xg.position.set(tx.x, tx.y, tx.z); else { const sp = spotOr(.4); xg.position.set(sp.x, 0, sp.z); box(.62, .5, .36, wd('#7a4a2a'), 0, 0, 0, xg); xg.children[0].position.y = .25; }
    const y0 = tx ? 0 : .5, fr = wd('#8a5a34'); for (const z of [-.11, .11]) box(.6, .04, .04, fr, 0, y0, z, xg);
    const glows = [], it0 = []; let prog = 0, busy = false, solved = false;
    for (let i = 0; i < nb; i++) {
      const L = .3 - i * .032, bar = box(.085, .022, L, M(COL[i], { roughness: .35, metalness: .1 }), -.22 + i * .11, y0 + .04, 0, xg);
      for (const z of [-.11, .11]) cyl(.012, .012, .02, BRASS(), -.22 + i * .11, y0 + .062, z * (L / .3) * .9, xg, 6);
      const gl = glowSprite(COL[i], .5, -.22 + i * .11, y0 + .14, 0, xg); gl.visible = false; glows.push(gl);
      const flash = (d = .35) => { gl.visible = true; setTimeout(() => gl.visible = false, d * 1000); };
      it0.push(inter(bar, 'xbar' + i, `${CN[i][0].toUpperCase() + CN[i].slice(1)} bar`, { on: () => {
        if (solved) { sfx.xylo(i); flash(); return; } if (busy) return;
        sfx.xylo(i); flash();
        if (i === tune[prog]) { prog++; if (prog === n) { solved = true; setTimeout(() => { sfx.tada(); api.say(`That's the tune! Something clicked open.`); self.onSolve && self.onSolve(); }, 450); } }
        else { prog = i === tune[0] ? 1 : 0; if (!prog) setTimeout(() => sfx.wrong(), 250); api.say(prog ? 'Starting again from the top…' : "Hmm, that's not how the tune goes."); }
      } }));
    }
    xg.rotation.y = (RND() - .5) * .6; R.group.add(xg);
    // the wind-up music box
    const mg = new THREE.Group(); if (tm) mg.position.set(tm.x, tm.y, tm.z); else { const sp = spotOr(.2); mg.position.set(sp.x, 0, sp.z); }
    box(.2, .12, .14, M('#f6c8dc', { roughness: .5 }), 0, 0, 0, mg); box(.21, .03, .15, M('#ff8fb8', { roughness: .45 }), 0, .12, 0, mg);
    sph(.025, M('#ffd84a', { roughness: .3, metalness: .4 }), 0, .17, 0, mg, 10, 8); const crank = cyl(.008, .008, .08, BRASS(), .12, .06, 0, mg, 6); crank.rotation.z = PI / 2;
    mg.rotation.y = RND() * 6; R.group.add(mg);
    const play = () => {
      if (busy) return; busy = true; prog = 0; api.say('The music box plays a little tune… watch the xylophone!');
      const gap = c.diff >= 3 ? .5 : .62;
      tune.forEach((k, j) => setTimeout(() => { if (!R || R.done) return; sfx.xylo(k); glows[k].visible = true; setTimeout(() => glows[k].visible = false, gap * 700); }, 400 + j * gap * 1000));
      setTimeout(() => { busy = false; }, 400 + n * gap * 1000 + 200);
    };
    inter(mg, 'musicbox', 'Wind-up music box', { on: play });
    const self = { kind: 'p', ans: tune.map(k => CN[k][0]).join(''), lockMsg: `No keyhole and no keypad. Maybe a tune opens it?`,
      ptr: { short: `The ${T} opens to the music box's tune.\nPlay it back on the xylophone.`, html: `<p>The ${T} opens to the music box's tune.</p><p>Wind it up, watch, then <b>play it back on the xylophone</b>.</p>`, jot: `${T}: play the music box tune on the xylophone.` },
      hints: [`Wind up the music box${tm ? ` on ${tm.desc}` : ''} and watch the xylophone.`, `The bars light up in order as the tune plays. Tap the same bars in the same order (${n} notes).`, `The tune is ${tune.map(k => CN[k]).join(', ')}.`] };
    return self;
  },
  // a picture cut into tiles, each turned the wrong way: turn them back
  tiles(c) {
    if (R.tilesUsed) return null; const s = slot('hi'); if (!s) return null; R.tilesUsed = 1;
    const n = c.diff >= 2 ? 3 : 2, sz = .72, ts = sz / n, T = tName(c.target);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512; const q = cv.getContext('2d');
    { const sky = q.createLinearGradient(0, 0, 0, 512); sky.addColorStop(0, '#8fd0ff'); sky.addColorStop(.62, '#d8f0ff'); sky.addColorStop(.62, '#8fd88f'); sky.addColorStop(1, '#5cb85c'); q.fillStyle = sky; q.fillRect(0, 0, 512, 512);
      q.fillStyle = '#ffd84a'; q.beginPath(); q.arc(86, 86, 46, 0, 7); q.fill(); q.strokeStyle = '#ffd84a'; q.lineWidth = 8; for (let k = 0; k < 8; k++) { const a = k * PI / 4; q.beginPath(); q.moveTo(86 + Math.cos(a) * 58, 86 + Math.sin(a) * 58); q.lineTo(86 + Math.cos(a) * 76, 86 + Math.sin(a) * 76); q.stroke(); }
      q.fillStyle = '#fff'; for (const [x, y] of [[330, 80], [380, 70], [420, 90]]) { q.beginPath(); q.arc(x, y, 28, 0, 7); q.fill(); }
      // a big kitty face
      q.fillStyle = '#ffb36b'; q.beginPath(); q.moveTo(170, 250); q.lineTo(196, 150); q.lineTo(250, 215); q.fill(); q.beginPath(); q.moveTo(342, 250); q.lineTo(316, 150); q.lineTo(262, 215); q.fill();
      q.beginPath(); q.ellipse(256, 300, 120, 100, 0, 0, 7); q.fill(); q.fillStyle = '#ffd6e6'; q.beginPath(); q.moveTo(186, 228); q.lineTo(198, 176); q.lineTo(226, 212); q.fill(); q.beginPath(); q.moveTo(326, 228); q.lineTo(314, 176); q.lineTo(286, 212); q.fill();
      q.fillStyle = '#3a2a3a'; for (const ex of [212, 300]) { q.beginPath(); q.ellipse(ex, 290, 16, 22, 0, 0, 7); q.fill(); } q.fillStyle = '#fff'; for (const ex of [218, 306]) { q.beginPath(); q.arc(ex, 282, 6, 0, 7); q.fill(); }
      q.fillStyle = '#ff6f9f'; q.beginPath(); q.moveTo(244, 320); q.lineTo(268, 320); q.lineTo(256, 334); q.fill(); q.strokeStyle = '#3a2a3a'; q.lineWidth = 5; q.lineCap = 'round'; q.beginPath(); q.arc(244, 338, 12, .2, PI - .2); q.stroke(); q.beginPath(); q.arc(268, 338, 12, .2, PI - .2); q.stroke();
      q.fillStyle = 'rgba(255,120,160,.5)'; for (const bx of [180, 332]) { q.beginPath(); q.ellipse(bx, 330, 22, 13, 0, 0, 7); q.fill(); }
      q.fillStyle = '#e8478f'; q.font = '800 54px Nunito, sans-serif'; q.textAlign = 'center'; q.fillText('MEOW', 256, 478); }
    const g = grp(0, 1.86, .03, 0, s.g); box(sz + .1, sz + .1, .04, wd('#5a3a22'), 0, -(sz + .1) / 2, -.02, g);
    const rot = []; for (let i = 0; i < n * n; i++) rot.push(ri(4)); if (rot.every(r => r === 0)) rot[ri(n * n)] = 1 + ri(3);
    const tilesM = []; let solved = false;
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
      const i = r * n + col, t = TX(cv); t.repeat.set(1 / n, 1 / n); t.offset.set(col / n, 1 - (r + 1) / n);
      const tm = plane(ts - .012, ts - .012, M('#fff', { map: t, roughness: .6 }), -sz / 2 + ts * (col + .5), sz / 2 - ts * (r + .5), .012, 0, g);
      tm.rotation.z = -rot[i] * PI / 2; tilesM.push(tm);
      inter(tm, 'tile' + i, 'Picture tile', { on: () => {
        if (solved) return api.say('The picture is whole again.');
        rot[i] = (rot[i] + 1) % 4; sfx.click(); const from = tm.rotation.z, to = -rot[i] * PI / 2 - (rot[i] === 0 ? 0 : 0); const tgt = from - PI / 2;
        anim(.18, k => tm.rotation.z = from + (tgt - from) * k, () => { tm.rotation.z = -rot[i] * PI / 2; });
        if (rot.every(v => v === 0)) { solved = true; setTimeout(() => { sfx.tada(); api.say('The picture fits together. Click! Something opened.'); self.onSolve && self.onSolve(); }, 300); }
      } });
    }
    const self = { kind: 'p', ans: 'tiles', lockMsg: `No keyhole and no keypad. Something else in this room must open it.`,
      ptr: { short: `Make the picture whole again\nand the ${T} will open.`, html: `<p>Make the picture whole again</p><p>and the <b>${T}</b> will open.</p><p style="opacity:.7">Tap a tile to turn it.</p>`, jot: `${T}: fix the picture puzzle (turn the tiles).` },
      hints: [`The picture on ${wallName(s)} looks muddled up.`, `Tap a tile to turn it a quarter. The sun goes top left, the clouds top right, the kitty in the middle and MEOW along the bottom.`, `Keep turning each tile until the whole kitty picture is the right way up.`] };
    return self;
  },
  // ride the train map: count stops along the coloured lines
  train(c) {
    const s = slot('hi'); if (!s) return null;
    const n = c.diff >= 2 ? 4 : 3, names = shuffle(Object.keys(P.LINE_COL)).slice(0, n), lines = names.map(name => ({ name, stops: Array.from({ length: 6 }, () => ri(10)) }));
    // on each line the first and last stops never match, so counting from the wrong end always gives a wrong code
    for (const l of lines) for (let k = 0; k < 3; k++) if (l.stops[k] === l.stops[5 - k]) l.stops[5 - k] = (l.stops[k] + 1 + ri(8)) % 10;
    const rides = shuffle([...lines]).map(l => ({ l, n: 1 + ri(6), fish: c.diff >= 2 && RND() < .5 })), digits = rides.map(r => r.l.stops[r.fish ? 6 - r.n : r.n - 1]), ans = digits.join(''), T = tName(c.target);
    const cv = P.trainMap(lines), w = 1.1; poster(s, cv, w, 'trainmap', 'Kitty Train Map', 'Kitty Train Map', 'Count the stops from the kitty or from the fish. The kitty and the fish are not stops.');
    const row = r => `${r.l.name}: ${r.n} stop${r.n > 1 ? 's' : ''} from the ${r.fish ? 'FISH' : 'KITTY'}`;
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}, by train:\n${rides.map(r => `${r.l.name} ${r.n} from ${r.fish ? 'fish' : 'kitty'}`).join('\n')}`, html: `<p>Ride the train to open the ${T}:</p><p>${rides.map((r, i) => `${i + 1}. <b style="color:${P.LINE_COL[r.l.name]}">${r.l.name}</b> line, <b>${r.n}</b> stop${r.n > 1 ? 's' : ''} from the ${r.fish ? 'fish' : 'kitty'}`).join('<br>')}</p>`, jot: `${T}: train map. ${rides.map(row).join('; ')}.` },
      hints: [`The train map on ${wallName(s)} has a number at every stop.`, `Start at the ${rides[0].fish ? 'fish' : 'kitty'} on the ${rides[0].l.name.toLowerCase()} line and count ${rides[0].n} number${rides[0].n > 1 ? 's' : ''} along: that's ${digits[0]}. Do the same for the others.`, `The stops are ${digits.join(', ')}. Code ${ans}.`] };
  },
  // who won? put the kitties in order from the clues
  race(c) {
    const s = slot('hi'); if (!s) return null;
    const n = c.diff >= 3 ? 5 : 4, names = shuffle(['Mochi', 'Kopi', 'Boba', 'Satay', 'Kaya', 'Teh', 'Pandan']).slice(0, n), bibs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, n), ord = shuffle(names.map((_, i) => i)), pos = i => ord.indexOf(i);
    const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])), ALL = perms(names.map((_, i) => i));
    const all = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j) { if (pos(i) < pos(j)) all.push([`${names[i]} finished before ${names[j]}.`, o => o.indexOf(i) < o.indexOf(j)]); if (pos(j) === pos(i) + 1) all.push([`${names[j]} came right after ${names[i]}.`, o => o.indexOf(j) === o.indexOf(i) + 1]); }
    for (let i = 0; i < n; i++) { if (pos(i) > 0) all.push([`${names[i]} did not win.`, o => o[0] !== i]); if (pos(i) < n - 1) all.push([`${names[i]} was not last.`, o => o[n - 1] !== i]); if (pos(i) > 0 && pos(i) < n - 1) all.push([`${names[i]} was not first and not last.`, o => o[0] !== i && o[n - 1] !== i]); }
    let clues = [], left = ALL; for (const q of shuffle(all)) { const l2 = left.filter(q[1]); if (l2.length < left.length) { clues.push(q); left = l2; } if (left.length === 1) break; }
    for (const q of [...clues]) { const rest = clues.filter(x => x !== q); if (ALL.filter(o => rest.every(x => x[1](o))).length === 1) clues = rest; } // drop any clue that isn't needed
    const ans = ord.map(i => bibs[i]).join(''), T = tName(c.target), cats = names.map((name, i) => ({ name, bib: bibs[i] }));
    poster(s, P.racePoster(cats, clues.map(q => q[0])), .92, 'racep', 'Poster: THE BIG KITTY RACE', 'The big kitty race', '', `RACE: ${cats.map(k => `${k.name}=${k.bib}`).join(', ')}. ${clues.map(q => q[0]).join(' ')}`);
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}: the kitties' race\nnumbers, winner first.`, html: `<p>The ${T} code is the kitties' <b>race numbers</b>, from the <b>winner</b> to the <b>last</b>.</p><p style="opacity:.7">Work out who finished where.</p>`, jot: `${T}: race numbers from first to last place (kitty race poster).` },
      hints: [`The kitty race poster on ${wallName(s)} tells you enough to work out the whole order.`, `${names[ord[0]]} won the race and ${names[ord[n - 1]]} came last. Now fit the others in between.`, `The order: ${ord.map(i => `${names[i]} (${bibs[i]})`).join(', ')}. Code ${ans}.`] };
  },
  // follow the paw prints over a map of numbers
  paws(c) {
    const s = slot('hi'); if (!s) return null;
    const N = c.diff >= 2 ? 5 : 4, k = c.diff >= 2 ? 4 : 3, DIR = [['up', -1, 0], ['down', 1, 0], ['left', 0, -1], ['right', 0, 1]]; let start, mv, ends;
    for (let t = 0; t < 200; t++) { let r = ri(N), q = ri(N), lastAx = -1; start = [r, q]; mv = []; ends = [r * N + q]; for (let i = 0; i < k; i++) { const opt = []; DIR.forEach(([nm, dr, dq], di) => { if ((di >> 1) === lastAx) return; for (let m = 1; m <= 3; m++) { const a = r + dr * m, b = q + dq * m; if (a >= 0 && b >= 0 && a < N && b < N && !ends.includes(a * N + b)) opt.push([nm, m, a, b, di >> 1]); } }); if (!opt.length) break; const o = pick(opt); mv.push(o); r = o[2]; q = o[3]; lastAx = o[4]; ends.push(r * N + q); } if (mv.length === k) break; }
    const grid = Array.from({ length: N }, () => Array.from({ length: N }, () => ri(10))), digits = mv.map(o => grid[o[2]][o[3]]), ans = digits.join(''), T = tName(c.target), AR = { up: '⬆', down: '⬇', left: '⬅', right: '➡' };
    poster(s, P.pawMap(grid, start), .68, 'pawmap', 'Poster: PAW MAP', 'Paw map', 'Start on the pink paw.');
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}: from the pink paw go\n${mv.map(o => `${o[1]} ${o[0]}`).join(', ')}.\nNote each number you stop on.`, html: `<p>Start on the pink paw. Write down the number you <b>stop on</b> after each move:</p><p style="font-size:26px">${mv.map(o => `${AR[o[0]]} ${o[1]} ${o[0]}`).join('<br>')}</p><p>That opens the ${T}.</p>`, jot: `${T}: paw map, from the pink paw: ${mv.map(o => `${o[1]} ${o[0]}`).join(', ')}. Number at each stop.` },
      hints: [`The PAW MAP on ${wallName(s)} is a walk, not a list.`, `From the pink paw go ${mv[0][1]} ${mv[0][0]}: you stop on ${digits[0]}. Carry on from there with the next move.`, `You stop on ${digits.join(', ')}. Code ${ans}.`] };
  },
  // the hawker stall: add up the order
  menu(c) {
    const s = slot('hi'); if (!s) return null;
    const FOOD = [['Chicken rice', 400, 9], ['Laksa', 450, 9], ['Satay stick', 70, 4], ['Kopi', 110, 5], ['Teh tarik', 140, 5], ['Ice kacang', 250, 8], ['Kaya toast', 200, 6], ['Roti prata', 120, 6], ['Fish ball noodles', 380, 8]], items = shuffle(FOOD).slice(0, 5).map(([n, b, v]) => ({ n, c: b + 10 * ri(v) }));
    const cnt = c.diff >= 3 ? 3 : 2, buy = shuffle([...items]).slice(0, cnt).map(it => ({ it, q: c.diff === 1 ? 1 : 1 + ri(c.diff >= 3 ? 3 : 2) })); if (c.diff >= 2 && buy.every(b => b.q === 1)) buy[0].q = 2;
    const sum = buy.reduce((a, b) => a + b.it.c * b.q, 0), paid = c.diff >= 3 && RND() < .5 ? (sum < 2000 ? 2000 : 5000) : 0, val = paid ? paid - sum : sum, ans = String(val).padStart(4, '0'), T = tName(c.target), $ = v => '$' + (v / 100).toFixed(2), txt = buy.map(b => `${b.q} ${b.it.n}`), what = paid ? 'change' : 'total';
    poster(s, P.hawkerMenu(items), .66, 'menu', 'Hawker stall menu', 'Kopi Kitty Stall', '', `Menu: ${items.map(i => `${i.n} ${$(i.c)}`).join(', ')}`);
    return { kind: 'd', ans, ptr: { short: `Order: ${txt.join(', ')}.\n${paid ? `Paid ${$(paid)}. The change` : 'The total'} opens the ${T}.\n($7.40 = 0740)`, html: `<p><b>Order:</b></p><p>${txt.join('<br>')}</p>${paid ? `<p>I paid with <b>${$(paid)}</b>. How much <b>change</b>?</p>` : '<p>How much is it <b>in total</b>?</p>'}<p style="opacity:.75">That opens the ${T}. 4 digits, no dot: $7.40 is 0740.</p>`, jot: `${T}: ${txt.join(' + ')}, ${paid ? `paid ${$(paid)}, the change` : 'the total'} as 4 digits ($7.40 = 0740).` },
      hints: [`Someone's lunch order is the code. The menu is on ${wallName(s)}.`, `${buy.map(b => `${b.q} × ${$(b.it.c)}`).join(' + ')} = ${$(sum)}.${paid ? ` Take that away from ${$(paid)}.` : ''} Write the ${what} as 4 digits.`, `The ${what} is ${$(val)}. Code ${ans}.`] };
  },
  // one kitty in every row is different: its place in the row is the number
  oddone(c) {
    const s = slot('hi'); if (!s) return null;
    const rowsN = c.diff >= 2 ? 4 : 3, n = c.diff >= 2 ? 5 : 4, cols = shuffle(['#ffb36b', '#cfd3dc', '#f3d9b5', '#b9a7e0', '#9ad0c0']), kinds = shuffle([['wink', 'is winking'], ['flop', 'has a folded ear'], ['sad', 'looks sad'], ['nowh', 'has no whiskers'], ['bow', 'wears a bow']]);
    const rows = Array.from({ length: rowsN }, (_, i) => ({ n, at: ri(n), col: cols[i % 5], base: {}, odd: { [kinds[i][0]]: 1 }, why: kinds[i][1] })), digits = rows.map(r => r.at + 1), ans = digits.join(''), T = tName(c.target);
    poster(s, P.oddPoster(rows), .8, 'oddp', 'Poster: SPOT THE ODD ONE', 'Spot the odd one', 'Which kitty is different in each row? Count from the left.');
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}: where is the odd\nkitty in each row? 1 to ${n},\ntop row first.`, html: `<p>One kitty in every row is <b>different</b>.</p><p>Its place in the row, <b>1 to ${n}</b> from the left, is the number. Top row first. That opens the ${T}.</p>`, jot: `${T}: place (1 to ${n}) of the odd kitty in each row of the poster, top row first.` },
      hints: [`Look closely at the kitties on ${wallName(s)}. One in each row isn't like the others.`, `In the top row, the odd kitty ${rows[0].why}. In the second row it ${rows[1].why}.`, `Places: ${digits.join(', ')}. Code ${ans}.`] };
  },
  // the numbers under the dice
  dice(c) {
    if (R.diceUsed) return null; const t = topSpot(.2); if (!t) return null; R.diceUsed = 1;
    const n = c.diff >= 2 ? 4 : 3, DC = [['red', '#e0483f'], ['blue', '#3a78d0'], ['green', '#33a05a'], ['yellow', '#ffd24a', 1], ['purple', '#8f56c9']], ds = shuffle([...DC]).slice(0, n), top = ds.map(() => 1 + ri(6)), order = shuffle(ds.map((_, i) => i)), g = new THREE.Group(), T = tName(c.target);
    const tray = cyl(.19, .2, .018, wd('#8a5a34'), 0, 0, 0, g, 40); mesh(new THREE.CircleGeometry(.175, 40), M('#3f8f6a', { roughness: .95 }), 0, .019, 0, g).rotation.x = -PI / 2; tray.castShadow = true;
    ds.forEach((d, i) => { const a = [1, 2, 3, 4, 5, 6].filter(v => v !== top[i] && v !== 7 - top[i])[ri(4)], b = [1, 2, 3, 4, 5, 6].filter(v => ![top[i], 7 - top[i], a, 7 - a].includes(v))[ri(2)], F = v => M('#fff', { map: TX(P.dieFace(v, d[1], d[2])), roughness: .35 }), an = i / n * PI * 2 + .4, m = box(.075, .075, .075, [F(a), F(7 - a), F(top[i]), F(7 - top[i]), F(b), F(7 - b)], Math.cos(an) * .095, .02, Math.sin(an) * .095, g); m.rotation.y = RND() * 6; });
    g.position.set(t.x, t.y, t.z); R.group.add(g); const say = ds.map((d, i) => `${d[0]} ${top[i]}`).join(', ');
    inter(g, 'dice', 'Tray of dice', { on: () => api.inspect('Tray of dice', `<div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap">${ds.map((d, i) => `<figure style="margin:0;text-align:center"><img alt="${d[0]} die, ${top[i]} on top" src="${P.dieFace(top[i], d[1], d[2]).toDataURL()}" style="width:76px;border-radius:14px"><figcaption>${d[0]}</figcaption></figure>`).join('')}</div><p style="margin-top:12px">These are the tops. On every die, the top and the bottom add up to <b>7</b>.</p>`, `Dice tops: ${say}. Top + bottom = 7.`) });
    const digits = order.map(i => 7 - top[i]), ans = digits.join(''), on = order.map(i => ds[i][0]);
    return { kind: 'd', ans, ptr: { short: `The ${T} wants the numbers\nUNDER the dice:\n${on.join(', ')}.`, html: `<p>The ${T} wants the numbers <b>under</b> the dice, in this order:</p><p><b>${on.join(', ')}</b></p><p style="opacity:.7">They're stuck to the tray, so no peeking.</p>`, jot: `${T}: numbers UNDER the dice: ${on.join(', ')}. (Top + bottom = 7.)` },
      hints: [`The tray of dice on ${t.desc} hides the code. You can't lift them, but you can work it out.`, `Opposite sides of a die always add up to 7. The ${on[0]} one shows ${top[order[0]]}, so ${digits[0]} is underneath.`, `Under the dice: ${digits.join(', ')}. Code ${ans}.`] };
  },
  // nine paw lamps: pressing one also flips its neighbours. Light them all.
  lamps(c) {
    if (R.lampsUsed) return null; const s = slot('hi'); if (!s) return null; R.lampsUsed = 1;
    const T = tName(c.target), nb = i => [i, i % 3 > 0 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1, i - 3, i + 3].filter(j => j >= 0 && j < 9), on = Array(9).fill(true), need = new Set(shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, c.diff + 1)), WH = ['top left', 'top middle', 'top right', 'middle left', 'centre', 'middle right', 'bottom left', 'bottom middle', 'bottom right'];
    need.forEach(i => nb(i).forEach(j => on[j] = !on[j])); if (on.every(Boolean)) { need.add(4); need.size && nb(4).forEach(j => on[j] = !on[j]); }
    const g = grp(0, 1.86, .03, 0, s.g), sz = .24; box(.82, .82, .05, wd('#8a5a34'), 0, -.41, -.02, g); const tx = [TX(P.pawLamp(false)), TX(P.pawLamp(true))], ms = []; let solved = false;
    const show = i => { for (const q of ms[i].it.mats) { q.m.map = tx[+on[i]]; q.m.emissiveMap = tx[+on[i]]; q.c.set(on[i] ? '#8a7a50' : '#000000'); q.m.emissive.copy(q.c); q.m.needsUpdate = true; } };
    for (let i = 0; i < 9; i++) { const m = plane(sz, sz, M('#fff', { map: tx[+on[i]], roughness: .5 }), (i % 3 - 1) * .255, (1 - Math.floor(i / 3)) * .255, .012, 0, g); m.it = inter(m, 'pl' + i, 'Paw lamp', { on: () => {
      if (solved) return api.say('Every paw is glowing.'); sfx.switch(); nb(i).forEach(j => { on[j] = !on[j]; show(j); }); need.has(i) ? need.delete(i) : need.add(i);
      if (on.every(Boolean)) { solved = true; setTimeout(() => { sfx.tada(); api.say('All nine paws are glowing! Something clicked open.'); self.onSolve && self.onSolve(); }, 350); } } }); ms.push(m); show(i); }
    const self = { kind: 'p', ans: 'lamps', need, lockMsg: `No keyhole and no keypad. Something with lights must open it.`,
      ptr: { short: `Light up all nine paws\nand the ${T} will open.`, html: `<p>Light up <b>all nine paws</b></p><p>and the ${T} will open.</p><p style="opacity:.7">Every paw you press also flips the paws next to it.</p>`, jot: `${T}: light all nine paw lamps. A press also flips the lamps beside, above and below.` },
      get hints() { const l = [...need].sort((a, b) => a - b).map(i => WH[i]); return [`The paw lamps on ${wallName(s)} open the ${T}. All nine have to glow.`, `Pressing a paw flips it and the ones beside, above and below it. The order doesn't matter, and pressing the same paw twice does nothing. ${l.length} press${l.length > 1 ? 'es are' : ' is'} enough from here.`, `From here, press: ${l.join(', ')}.`]; } };
    return self;
  },
  // a tiny sudoku: only the lettered squares matter
  sudoku(c) {
    const s = slot('hi'); if (!s) return null;
    const ok = (g, i, v) => { const r = i >> 2, q = i & 3; for (let j = 0; j < 16; j++) if (j !== i && g[j] === v && ((j >> 2) === r || (j & 3) === q || ((j >> 3) === (i >> 3) && ((j & 3) >> 1) === (q >> 1)))) return false; return true; };
    const count = g => { const i = g.indexOf(0); if (i < 0) return 1; let n = 0; for (let v = 1; v < 5 && n < 2; v++) if (ok(g, i, v)) { g[i] = v; n += count(g); g[i] = 0; } return n; };
    const p = shuffle([1, 2, 3, 4]), flip = RND() < .5, base = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0], sr = [RND() < .5, RND() < .5], full = Array.from({ length: 16 }, (_, i) => { let r = i >> 2, q = i & 3; if (flip) [r, q] = [q, r]; if (sr[r >> 1]) r ^= 1; return p[base[r * 4 + q]]; }), g = [...full];
    let gone = 0; const want = c.diff > 3 ? 12 : c.diff === 3 ? 11 : 8; for (const i of shuffle([...Array(16).keys()])) { if (gone >= want) break; const v = g[i]; g[i] = 0; if (count([...g]) !== 1) g[i] = v; else gone++; }
    const marks = shuffle(g.map((v, i) => v ? -1 : i).filter(i => i >= 0)).slice(0, 4), digits = marks.map(i => full[i]), ans = digits.join(''), T = tName(c.target);
    poster(s, P.sudokuPoster(g, marks), .7, 'sudoku', 'Poster: KITTY SUDOKU', 'Kitty sudoku', 'Every row, every column and every bold 2 × 2 box has 1, 2, 3 and 4 once each.');
    return { kind: 'd', ans, ptr: { short: `${T.toUpperCase()}: finish the sudoku.\nThe code is A, B, C, D.`, html: `<p>Finish the <b>kitty sudoku</b>.</p><p>The ${T} code is squares <b>A, B, C, D</b>.</p>`, jot: `${T}: sudoku squares A, B, C, D. (1 to 4 once in every row, column and 2 × 2 box.)` },
      hints: [`There's a little sudoku on ${wallName(s)}. Look for a row, column or box with only one gap.`, `Use only 1, 2, 3 and 4. Square A is ${digits[0]} and square B is ${digits[1]}.`, `A, B, C, D are ${digits.join(', ')}. Code ${ans}.`] };
  },
  // find all the matching cards
  pairs(c) {
    if (R.pairsUsed) return null; const s = slot('hi'); if (!s) return null; R.pairsUsed = 1;
    const rowsN = c.diff === 1 ? 2 : 3, cn = c.diff === 1 ? 3 : 4, nP = rowsN * cn / 2, deck = shuffle(shuffle([0, 1, 2, 3, 4, 5]).slice(0, nP).flatMap(k => [k, k])), T = tName(c.target), sz = .21, gp = .225, NM = ['kitty', 'fish', 'heart', 'star', 'flower', 'tree'];
    const g = grp(0, 1.86, .03, 0, s.g), bw = cn * gp + .08, bh = rowsN * gp + .08; box(bw, bh, .05, wd('#8a5a34'), 0, -bh / 2, -.02, g); const back = TX(P.pairCard(-1)), face = {}; for (const k of new Set(deck)) face[k] = TX(P.pairCard(k));
    const up = Array(deck.length).fill(false), found = Array(deck.length).fill(false), ms = []; let open = [], busy = false;
    const turn = (i, f) => { up[i] = f; const m = ms[i]; anim(.22, k => { m.scale.x = Math.max(.04, Math.abs(1 - 2 * k)); if (k >= .5 && m.f !== f) { m.f = f; for (const q of m.it.mats) { q.m.map = f ? face[deck[i]] : back; q.m.needsUpdate = true; } } }, () => { m.scale.x = 1; }); };
    deck.forEach((k, i) => { const m = plane(sz, sz, M('#fff', { map: back, roughness: .6 }), (i % cn - (cn - 1) / 2) * gp, ((rowsN - 1) / 2 - Math.floor(i / cn)) * gp, .012, 0, g); m.f = false; m.it = inter(m, 'pc' + i, 'Card', { on: () => {
      if (busy || up[i] || found[i]) return; sfx.click(); turn(i, true); open.push(i); if (open.length < 2) return; const [a, b] = open; open = [];
      if (deck[a] === deck[b]) { found[a] = found[b] = true; if (found.every(Boolean)) setTimeout(() => { sfx.tada(); api.say('Every pair found! Something clicked open.'); self.onSolve && self.onSolve(); }, 450); else setTimeout(() => sfx.pick(), 250); }
      else { busy = true; setTimeout(() => { turn(a, false); turn(b, false); busy = false; }, 900); } } }); ms.push(m); });
    const at = i => `row ${Math.floor(i / cn) + 1}, card ${i % cn + 1}`;
    const self = { kind: 'p', ans: 'pairs', deck, lockMsg: `No keyhole and no keypad. Maybe those cards open it?`,
      ptr: { short: `Find all the matching cards\nand the ${T} will open.`, html: `<p>Find all <b>${nP} pairs</b> of matching cards</p><p>and the ${T} will open.</p><p style="opacity:.7">Turn over two at a time.</p>`, jot: `${T}: match all ${nP} pairs of cards.` },
      get hints() { const i = found.indexOf(false), j = i < 0 ? -1 : deck.indexOf(deck[i], i + 1); return [`The pink cards on ${wallName(s)} open the ${T}. Tap a card to turn it over.`, `Two at a time. If they match, they stay open. Remember where each picture was!`, i < 0 ? 'All the pairs are found.' : `One pair is the ${NM[deck[i]]}: ${at(i)}, and ${at(j)}.`]; } };
    return self;
  },
  // the picture on the door: remember it, then tap what changed (src/memory.js plays it)
  memory(c) {
    const t = c.target, at = { safe: [.285, .275, .021, .44], cabinet: [.45, .525, .0365, .62] }[t.type]; if (R.memUsed || !at) return null; R.memUsed = 1;
    const T = tName(t), n = { 1: 2, 2: 3, 3: 4, 4: 5 }[c.diff]; if (t.o.knob) { t.o.knob.position.x = .582; t.o.knob.scale.setScalar(.5); }
    const door = doorScreen(t.o.piv, t.type, ...at, R.upd), self = { kind: 'p', ans: 'memory', door, n, lockMsg: '', play: opened => api.memory({ R: CTX.R, door, keep: t.g, noun: t.noun, type: t.type, diff: c.diff, pics: R.pics, get pic() { return self.pic; }, set pic(v) { self.pic = v; }, done: opened }),
      ptr: { short: `The ${T} has no keypad,\njust a picture. Remember it!`, html: `<p>The ${T} has no keypad. It has a <b>picture</b>.</p><p>You see it for 5 seconds, then <b>${n} things change</b>.</p><p style="opacity:.7">Tap the ones that changed and it opens.</p>`, jot: `${T}: tap the picture on its door. Remember it, then tap the ${n} things that changed.` },
      hints: [`The ${T} has a picture screen on its door. Tap it to play.`, `Go from left to right and say each thing with its colour, like "red lantern, white clock". Then check them the same way.`, `Look for things that are gone, turned around or a new colour. The ${n} changes are never right next to each other, and "Look again" shows the first picture one more time.`] };
    return self;
  },
  // the gear machine (src/gears.js plays it, src/gearsets.js has the themes): numbered notes ask for things, the poster shows where each one is
  gears(c) {
    if (R.gearsUsed) return null; const s = slot('hi'); if (!s) return null; R.gearsUsed = 1;
    // the theme the player met longest ago (or never)
    const age = k => { const i = R.rot.indexOf('g-' + k); return i < 0 ? 99 : i; }, ids = shuffle([...GEARSETS]).sort((a, b) => age(b) - age(a)), G = gearSet(ids[R.idx % 6 < 3 ? 0 : 1], { ri, pick, shuffle, diff: c.diff });
    const T = tName(c.target), n = { 1: 2, 2: 3, 3: 3, 4: 4 }[c.diff], seq = []; while (seq.length < n) { const k = ri(G.N); if (!seq.includes(k)) seq.push(k); }
    const m = gearMachine(s.g, 0, 1.98, .02, { set: G, order: shuffle([...G.names.keys()]), n, gears: c.diff >= 3 ? 4 : 3, upd: R.upd }), where = [];
    seq.forEach((p, i) => { const q = G.clue(p, i), cv = clueSlip(i + 1, q), g = new THREE.Group(), pm = plane(.23, .1725, M('#fff', { map: TX(cv), transparent: true, alphaTest: .5, roughness: .8 }), 0, .004, 0, 0, g); pm.rotation.x = -PI / 2; flat(pm); let desc;
      if (c.diff >= 3 && i < c.diff - 2) { const hd = hider(pick(['crate', 'boxes', 'barrel'])); if (hd) { hd.place(g); R.group.add(g); hd.build(); desc = `under ${hd.desc}`; } }
      if (!desc) { const t = topSpot(.14); if (t) { g.position.set(t.x, t.y, t.z); desc = `on ${t.desc}`; } else { const sp = spotOr(.2); g.position.set(sp.x, 0, sp.z); desc = 'on the floor'; } R.group.add(g); } g.rotation.y = RND() * .8 - .4; where.push(desc);
      inter(g, 'gnote' + (i + 1), `Gear note ${i + 1}`, { on: () => api.inspect(`Gear note ${i + 1} of ${n}`, `<p style="font-size:30px;text-align:center;margin:8px 0">${q}</p><p style="opacity:.7;text-align:center">Turn the big gear until this ${G.one} is in the pink ring.</p>`, `Gear note ${i + 1} of ${n}: ${q}`) }); });
    const ps = slot('hi'); if (ps) poster(ps, G.poster(), .98, 'gposter', `Poster: ${G.ptitle}`, G.ptitle, G.foot);
    const list = G.order.map((it, i) => `${G.names[it]} ${G.at(i)}`).join(', ');
    let won = false; const self = { kind: 'p', sub: 'g-' + G.id, ans: 'gears', seq, m, set: G, lockMsg: `No keyhole and no keypad. Those gears must open it.`, won: () => { won = true; m.light(n); },
      ptr: { short: `The gears open the ${T}.\nThe numbered notes say\nwhere to turn them.`, html: `<p>The <b>gears</b> open the ${T}.</p><p>${n} numbered notes in this room say which ${G.one} to turn to, in order.</p><p style="opacity:.7">Slide a gear until it is in the pink ring, then pull the lever.</p>`, jot: `${T}: gears. Find ${n} gear notes, turn each ${G.one} into the pink ring, pull the lever.` },
      hints: [`The gears on ${wallName(s)} open the ${T}. Find the ${n} numbered notes: ${where.map((w, i) => `${i + 1} is ${w}`).join(', ')}.`, ps ? `The poster on ${wallName(ps)} shows them all in order. Slide any gear, and the big one turns too.` : `In order: ${list}.`, `In order: ${seq.map(it => `${G.names[it]} (${G.at(G.place(it))})`).join(', ')}. Pull the lever after each one.`] };
    inter(m.g, 'gears', G.title, { on: () => won ? api.say('Every lamp is on. These gears are done.') : api.gears({ R: CTX.R, m, seq, diff: c.diff, noun: c.target.noun, done: () => self.onSolve && self.onSolve() }) });
    return self;
  },
  // the radio plays a few notes, the poster gives each note a number, and the keys on the lock sound
  radio(c) {
    if (R.radioUsed) return null; const s = slot('hi'); if (!s) return null; R.radioUsed = 1;
    const T = tName(c.target), np = c.diff === 1 ? 5 : 8, n = { 1: 3, 2: 4, 3: 4, 4: 5 }[c.diff], num = c.diff < 3 ? Array.from({ length: np }, (_, i) => i + 1) : shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, np), tune = []; for (let i = 0; i < n; i++) { let k = ri(np); while (tune.includes(k)) k = ri(np); tune.push(k); }
    poster(s, notePoster(num), .98, 'notes', 'Poster: every note has a number', 'Every note has a number', c.diff >= 3 ? 'Careful: the numbers are not in order.' : '');
    let desc; const t = topSpot(.24), g = new THREE.Group(); if (t) { g.position.set(t.x, t.y, t.z); desc = `on ${t.desc}`; } else { const sp = spotOr(.35); g.position.set(sp.x, 0, sp.z); cyl(.27, .27, .04, wd('#c98f62'), 0, .5, 0, g, 30); cyl(.035, .05, .5, wd('#c98f62'), 0, 0, 0, g, 12); cyl(.17, .19, .035, wd('#c98f62'), 0, 0, 0, g, 24); desc = 'on a little round table'; }
    g.rotation.y = Math.atan2(-g.position.x, -g.position.z * .8 + .4) ; const rg = new THREE.Group(); rg.position.y = t ? 0 : .54; g.add(rg); const m = radioModel(rg); lampLit(rg, .2); R.group.add(g); if (!t) solid(g, .02);
    const gap = { 1: .85, 2: .75, 3: .68, 4: .55 }[c.diff], loop = 1 + n * gap + 1.7, S = { on: false, np, tune, at: -1, lit: false, high: () => c.diff >= 3 || api.soundOff(), where: desc, cv: m.cv, t: 0, num, seen: 0, once: false, again(once) { S.on = true; S.once = !!once; S.t = 0; S.at = -1; S.lit = false; draw(); }, off() { S.on = false; S.at = -1; m.paw.scale.setScalar(1); m.kn[1].rotation.z = -1.1; draw(); } }; R.radio = S;
    const draw = () => { radioScreen(m.cv, S); m.tx.needsUpdate = true; S.v = (S.v || 0) + 1; if (S.at >= S.seen) S.seen = S.at + 1; }; draw();
    R.upd.push(dt => { if (!S.on || R.done) return; duckMusic(); S.t += Math.min(dt, .1); if (S.once && S.t > .35 + n * gap + .15) return S.off(); const u = S.t % loop - .35, j = Math.floor(u / gap), now = u >= 0 && j < n ? j : u < 0 ? -1 : n - 1, lit = u >= 0 && j < n && u - j * gap < gap * .8; if (now !== S.at) { S.at = now; S.lit = lit; if (lit) sfx.note(MIDI[tune[now]], gap * .75); draw(); } else if (lit !== S.lit) { S.lit = lit; draw(); } const k = lit ? 1 + Math.sin((u - j * gap) / gap * PI) * .09 : 1; m.paw.scale.set(k, k, 1); m.kn[1].rotation.z = -1.1 + (S.on ? 1.5 : 0); });
    inter(rg, 'radio', 'Kitty radio', { on: () => { sfx.switch(); if (S.on) { S.off(); return api.say('Radio off.'); } S.again(); m.kn[1].rotation.z = .4; api.say(c.diff < 3 ? `The radio plays ${n} notes, again and again. Listen, then find them on the kitty piano.` : `The radio plays ${n} notes, again and again. Which ones are they?`); } });
    const pianoAt = c.diff < 3 ? kittyPiano(c.diff, np, S) : '';
    const ans = tune.map(k => num[k]).join('');
    return { kind: 'd', ans, keys: { np, num, S }, quit() { api.closeUpEnd('piano'); if (S.on) S.off(); }, ptr: { short: `The ${T} opens to the\n${n} notes on the radio.`, html: `<p>The ${T} opens to the <b>${n} notes on the radio</b>.</p><p>The poster says which number each note is.</p><p style="opacity:.7">${pianoAt ? 'Listen well, then find the same notes on the kitty piano.' : 'The keys on the lock play too, so try them until they sound the same.'}</p>`, jot: `${T}: the ${n} radio notes, as numbers. The poster on ${wallName(s)} gives every note a number.` },
      hints: [`Switch on the kitty radio ${desc}. The poster on ${wallName(s)} gives every note a number.`, `${pianoAt ? `Find the notes on the kitty piano ${pianoAt}: press the keys until they sound like the radio. ${c.diff === 1 ? 'It tells you if the note is higher or lower.' : 'A note turns green when it is right.'}` : 'Each key on the lock plays its note. Listen to the radio, then try keys until they sound the same. A higher dot is a higher note.'} The first note is ${nName(tune[0])}, number ${num[tune[0]]}.`, `The notes are ${tune.map(nName).join(', ')}. Code ${ans}.`] };
  },
  // the dice machine (src/dicebox.js): roll it n times, every roll is one digit. Reset starts again with the same numbers
  roll(c) {
    if (R.rollUsed) return null; const t = topSpot(.25); R.rollUsed = 1; const room = R;
    const T = tName(c.target), n = { 1: 3, 2: 4, 3: 4, 4: 5 }[c.diff], two = c.diff >= 3, minus = i => c.diff === 4 && i % 2 === 1, d6 = () => 1 + ri(6), rolls = [], val = (r, i) => !two ? r[0] : minus(i) ? Math.abs(r[0] - r[1]) : r[0] + r[1];
    while (rolls.length < n) { const i = rolls.length, r = two ? [d6(), d6()] : [d6()], v = val(r, i); if (v < 1 || v > 9 || (i && v === val(rolls[i - 1], i - 1))) continue; rolls.push(r); }
    const ans = rolls.map(val).join(''), g = new THREE.Group(); let desc; if (t) { g.position.set(t.x, t.y, t.z); desc = `on ${t.desc}`; } else { const sp = spotOr(.35); g.position.set(sp.x, 0, sp.z); cyl(.29, .29, .04, wd('#c98f62'), 0, .5, 0, g, 30); cyl(.035, .05, .5, wd('#c98f62'), 0, 0, 0, g, 12); cyl(.17, .19, .035, wd('#c98f62'), 0, 0, 0, g, 24); desc = 'on a little round table'; }
    g.rotation.y = Math.atan2(-g.position.x, -g.position.z * .8 + .4); if (t) g.rotation.y = Math.round(g.rotation.y / (PI / 2)) * PI / 2; const dg = new THREE.Group(); dg.position.y = t ? 0 : .54; dg.scale.setScalar(.92); g.add(dg); const m = diceBox(dg, { dice: two ? 2 : 1, n }); lampLit(dg, .24); R.group.add(g); if (!t) solid(g, .02);
    const prev = c.i ? () => room.steps[c.i - 1] : null, awake = () => !prev || !prev() || prev().done, rule = i => !two ? '' : minus(i) ? 'big take away small' : 'add both dice'; let ui = null;
    const sign = () => { m.awake = awake(); m.draw(!m.awake ? ['z z z', ''] : !m.done ? [`Roll ${n} times`, rule(0) || `pin for the ${c.target.noun}`] : [`Roll ${m.done} of ${n}`, m.done === n ? 'Forgot? Press Reset' : rule(m.done) ? `Next: ${rule(m.done)}` : '']); };
    const told = () => { const k = m.done, r = rolls[k - 1]; if (!k) return `Press Roll ${n} times. Each time gives one number of the pin for the ${T}. Remember them in order!${two ? c.diff === 4 ? ' Add the two dice, then next time take the small one away from the big one, and so on.' : ' Add the two dice each time.' : ''}`; return `Roll ${k} of ${n}: ${two ? `${r[0]} and ${r[1]}. ${minus(k - 1) ? 'Big one take away small one.' : 'Add them.'}` : `it's a ${r[0]}.`}${k === n ? ` That's the whole pin for the ${T}. Forgot it? Press Reset.` : ''}`; };
    const show = () => { sign(); if (ui) { ui.msg(told()); ui.btn('roll').disabled = m.done >= n || m.busy; ui.btn('reset').disabled = !m.done || m.busy; } };
    const press = k => { if (m.busy || room.done) return; if (k === 'roll') { m.press(m.bR); if (m.done >= n) { sfx.click(); return ui && ui.msg(`You already rolled ${n} times. Forgot the pin? Press Reset, the same numbers come again.`); } sfx.switch(); m.roll(rolls[m.done], () => { m.done++; show(); }); if (ui) { ui.msg('Rolling…'); ui.btn('roll').disabled = ui.btn('reset').disabled = true; } } else { m.press(m.bZ); if (!m.done) return sfx.click(); sfx.switch(); m.done = 0; show(); if (ui) ui.msg(`Reset. Roll ${n} times again, the same numbers come in the same order.`); } };
    sign(); let was = m.awake; R.upd.push(dt => { m.upd(Math.min(dt, .1), k => sfx.knock(k)); if (!was && awake()) { was = true; sign(); } });
    inter(dg, 'roll', 'Dice machine', { on: () => { if (!awake()) return api.say(`The dice machine is asleep. It wakes up when the ${prev().target.noun} is open.`); if (room.steps[c.i].done) return api.say(`The ${c.target.noun} is open already.`); api.closeUp({ id: 'roll', R: room, g: dg, w: .42, h: .5, c: [0, .1, -.03], tilt: 1, max: 560, hit: m.hit, title: 'Dice machine', btns: [['reset', 'Reset'], ['roll', 'Roll', 1]], start: u => { ui = u; show(); }, end: () => { ui = null; }, tap: press, btn: press, key: e => { if (e.repeat) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press('roll'); } else if (/^(r|Backspace)$/i.test(e.key)) press('reset'); } }); } });
    return { kind: 'd', ans, rolls, box: m, quit() { api.closeUpEnd('roll'); }, ptr: { short: `The ${T} pin?\nRoll the dice ${n} times.${two ? c.diff === 4 ? '\nAdd. Take away. Add…' : '\nAdd both dice.' : ''}`, html: `<p>The dice machine makes the pin for the ${T}.</p><p>Roll <b>${n} times</b>. ${two ? c.diff === 4 ? 'First <b>add</b> the two dice. Next time <b>big take away small</b>. Then add again, and so on.' : '<b>Add</b> the two dice each time.' : 'Every roll is one number.'}</p><p style="opacity:.7">Forgot? Reset it, the same numbers come again.</p>`, jot: `${T}: roll the dice machine ${n} times${two ? c.diff === 4 ? ', add, take away, add…' : ' and add both dice' : ''}. Reset gives the same numbers.` },
      hints: [`The dice machine is ${desc}. Roll it ${n} times.`, `${two ? c.diff === 4 ? 'Rolls 1, 3 and 5: add the dice. Rolls 2 and 4: big one take away small one.' : 'Add the two dice after every roll.' : 'Each roll is one number of the pin, in order.'} Write them in your notebook. Reset starts again with the same numbers.`, `The pin is ${ans}.`] };
  },
  key(c) {
    if (R.keyUsed) return null; R.keyUsed = 1;
    const hd = hider(pick(['crate', 'boxes', 'barrel', 'rug'])); if (!hd) return null;
    placeItem(hd, 'key', 'A little brass key! Press its number to hold it.', 0); hd.build();
    const T = tName(c.target);
    return { kind: 'k', ans: '', ptr: { short: `Spare key for the ${T}? Under something heavy. As always.`, html: `<p>Spare key for the ${T}?</p><p>Under something heavy. As always.</p>`, jot: `${T}: needs the spare key, hidden under something heavy.` },
      hints: [`The ${T} needs a key, not a code.`, `Something heavy is hiding the key. Try dragging ${hd.desc} aside.`, `The key is under ${hd.desc}. Pick it up, hold it (press its number), then use it on the ${T}.`] };
  }
};
// the piano of the radio puzzle (Easy and Mid): listen to the radio, then find its notes by ear. The sheet only shows what you play; green is right
function kittyPiano(diff, np, S) {
  const s = slot('lo', ['N', 'W', 'E']), g = new THREE.Group(), n = S.tune.length, room = R; let desc; if (s) { g.position.z = .02; s.g.add(g); desc = `by ${wallName(s)}`; } else { const sp = spotOr(.6); g.position.set(sp.x, 0, sp.z); g.rotation.y = Math.atan2(-sp.x, -sp.z); R.group.add(g); desc = 'in the room'; }
  const p = pianoModel(g, np), st = { np, tune: S.tune, heard: false, you: [], at: -1, cur: 0 }; lampLit(p.g, .22); solid(g, .02); let ui = null, was = false, over = false, v = -1;
  const need = 'Listen to the kitty radio first. It is ' + S.where + '.', right = () => { let j = 0; while (j < n && st.you[j] === S.tune[j]) j++; return j; };
  const draw = () => { st.heard = S.seen > 0; st.at = S.on && S.lit ? S.at : -1; st.cur = over ? -1 : diff === 1 ? right() : st.you.length >= n ? 0 : st.you.length; if (ui) ui.btn('radio').disabled = !st.heard; pianoSheet(p.cv, st); p.tx.needsUpdate = true; v = S.v; }; draw();
  const press = k => {
    p.press(k); if (S.on) S.off(); if (typeof k === 'string') return sfx.note(MIDI[+k.slice(1)] + 1, .5); sfx.note(MIDI[k], .55); if (over) return; if (!st.heard) return ui && ui.msg('Nice sound! ' + need);
    if (diff === 1) { const j = right(); st.you = S.tune.slice(0, j); st.you[j] = k; if (k === S.tune[j]) { if (j + 1 === n) return won(); ui && ui.msg(`Yes, note ${j + 1} is ${nName(k)}! Now find note ${j + 2}.`); } else ui && ui.msg(`Not that one. Note ${j + 1} sounds ${k < S.tune[j] ? 'higher' : 'lower'}.`); }
    else { if (st.you.length >= n) st.you = []; st.you.push(k); if (st.you.length === n) { const ok = st.you.filter((x, i) => x === S.tune[i]).length; if (ok === n) return won(); ui && ui.msg(`${ok} of ${n} are right (green). Play all ${n} again.`); } else ui && ui.msg(`Note ${st.you.length} of ${n}: ${nName(k)}. Keep going.`); } draw();
  };
  const won = () => { over = true; draw(); setTimeout(() => { if (CTX.R === room) sfx.tada(); }, 450); ui && ui.msg(done()); }, done = () => `That's the tune: ${S.tune.map(nName).join(', ')}! The poster says which number each note is.`;
  R.upd.push(dt => { p.upd(Math.min(dt, .1)); if (v !== S.v) draw(); });
  inter(g, 'piano', 'Kitty piano', { on: () => api.closeUp({ id: 'piano', R: room, g: p.g, w: p.w + .03, h: .8, c: [0, .8, .34], tilt: .78, slide: true, hit: p.hit, title: 'Kitty piano', btns: [['radio', 'Listen again', 1]], start: u => { ui = u; was = S.on; draw(); ui.msg(over ? done() : st.heard ? `The radio plays ${n} notes. Find the same ones on the keys, in order. Green means right.` : need); }, end: () => { ui = null; if (was) { S.once = false; if (!S.on && !room.done) S.again(); } else if (S.on) S.off(); }, tap: press, btn: () => { S.again(true); ui.msg(`Listen: the radio plays its ${n} notes.`); }, key: e => { const i = +e.key - 1; if (!e.repeat && i >= 0 && i < np) press(i); } }) });
  return desc;
}
const POOL = {
  1: ['clock', 'books', 'roman', 'count', 'colors', 'symbols', 'key', 'calendar', 'anagram', 'xylo', 'tiles', 'train', 'paws', 'menu', 'oddone', 'dice', 'lamps', 'pairs', 'gears', 'radio', 'roll'],
  2: ['clock', 'books', 'roman', 'count', 'colors', 'symbols', 'key', 'formula', 'caesar', 'scraps', 'uv', 'morse', 'calendar', 'phone', 'shapemath', 'sequence', 'anagram', 'xylo', 'tiles', 'train', 'race', 'paws', 'menu', 'oddone', 'dice', 'lamps', 'sudoku', 'pairs', 'gears', 'radio', 'roll'],
  3: ['clock', 'books', 'roman', 'colors', 'symbols', 'formula', 'caesar', 'scraps', 'uv', 'morse', 'calendar', 'phone', 'shapemath', 'sequence', 'binary', 'grid', 'xylo', 'tiles', 'train', 'race', 'paws', 'menu', 'oddone', 'dice', 'lamps', 'sudoku', 'pairs', 'gears', 'radio', 'roll']
};
// Extreme leaves the quick ones out
POOL[4] = POOL[3].filter(t => !['clock', 'dice', 'paws', 'menu'].includes(t));
// the picture puzzle has its own turn, because it needs a safe or a cabinet: twice in Extreme, once in Hard, and now and then in the small missions
export function memRooms(mid, seed, rot = []) {
  const d = MISSIONS[mid].diff, n = roomsFor(mid, seed), r = mkRng((seed * 61 + 5) >>> 0), ago = rot.filter(k => !k.startsWith('g-')).indexOf('memory');
  if (d === 4) return [Math.floor(r() * 3), 3 + Math.floor(r() * (n - 3))]; if (d === 3) return [Math.floor(r() * n)];
  return ago >= 0 && ago < 8 ? [] : [Math.floor(r() * n)];
}
// (the g- names are the themes of the gears: they are remembered too, so the next gears bring another theme)
export const PUZZLES = [...new Set(Object.values(POOL).flat()), 'memory', ...GEARSETS.map(k => 'g-' + k)], NOT_ON_DOOR = ['xylo', 'tiles', 'lamps', 'pairs', 'gears']; // these need something to unlock inside the room, not the way out
// The order a mission uses its puzzle types in. `rot` is what the player met lately (newest first): anything not
// seen for a long time comes first, with a little shuffling so it never turns into a fixed loop. The weather then
// moves one of its own puzzles to the front, if that one isn't fresh in memory. Same seed + cond + rot = same order,
// so a party always gets the same rooms.
export function puzzleOrder(diff, seed, cond, rot = []) {
  const mr = mkRng((seed * 97 + 11) >>> 0), pool = [...POOL[Math.min(4, diff)]]; if (cond === 'night' && !pool.includes('uv')) pool.push('uv');
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(mr() * (i + 1));[pool[i], pool[j]] = [pool[j], pool[i]]; }
  const seen = pool.filter(t => rot.includes(t)).sort((a, b) => rot.indexOf(b) - rot.indexOf(a)), fresh = pool.length - seen.length;
  const key = new Map(pool.map(t => [t, (seen.includes(t) ? fresh + seen.indexOf(t) : 0) + mr() * 5])), order = pool.sort((a, b) => key.get(a) - key.get(b));
  const f = order.findIndex(t => (FAV[cond] || []).includes(t)); if (f > 0 && f < order.length / 2) order.unshift(order.splice(f, 1)[0]);
  return order;
}

/* ================= the generator ================= */
export function buildMissionRoom(mid, idx, seed, opt = {}) {
  const mis = MISSIONS[mid], diff = mis.diff;
  RND = mkRng((seed * 131 + idx * 7919 + 17) >>> 0);
  R = { group: new THREE.Group(), inter: [], cols: [], f: {}, o: {}, upd: [], anims: [], inv: [], eq: null, held: null, hover: null, steps: [], tops: [], spots: [], conts: [], remote: {}, coins: 0, morse: null, done: false, rot: opt.rot || [], idx };
  CTX.R = R; CTX.g = R.group; uid = 0;
  const rm = mis.rooms[idx % mis.rooms.length], themeId = rm.th, th = THEMES[themeId]; R.themeId = themeId; R.place = rm.n; R.bg = th.bg; R.seedV = seed % 97;
  W = 7.4 + ri(4) * .5; D = 6.4 + ri(3) * .5; H = 3.1; R.dims = { W, D, H };
  SL = makeSlots();
  const view = viewOf(mis, idx);
  shell(th, view ? (rm.win || th.win || []) : [], view, opt.cond || 'day');
  // center table
  table((RND() - .5) * 1.4, -.4 + (RND() - .5) * .6, (RND() - .5) * .3);
  // steps
  const nSteps = diff === 1 ? 2 : diff === 2 ? 2 + ri(2) : diff === 3 ? 3 : 4;
  // every room gets its own few puzzle types from the mission's order. If one doesn't fit the room, it takes a type
  // no other room is using, and only then one from the rooms furthest away
  const order = puzzleOrder(diff, seed, opt.cond, opt.rot), L = order.length, per = diff === 1 ? 2 : diff >= 4 ? 4 : 3, off = (idx * per) % L, used = Math.min(L, roomsFor(mid, seed) * per);
  const mine = Array.from({ length: per }, (_, i) => order[(off + i) % L]), spare = order.slice(used), k0 = spare.length ? Math.floor(idx * spare.length / roomsFor(mid, seed)) % spare.length : 0, far = Array.from({ length: L }, (_, i) => order[(off + (L >> 1) + i) % L]);
  const pool = [...new Set([...mine, ...spare.slice(k0), ...spare.slice(0, k0), ...far])];
  const contTypes = shuffle(['safe', 'chest', 'cabinet', 'locker', 'desk']);
  R.pics = roomPics(mid, rm); const memAt = memRooms(mid, seed, opt.rot || []).includes(idx) ? ri(nSteps - 1) : -1; // this room's picture puzzle: its container has to be a safe or a cabinet
  if (memAt >= 0) { const k = contTypes.indexOf(RND() < .5 ? 'safe' : 'cabinet');[contTypes[memAt], contTypes[k]] = [contTypes[k], contTypes[memAt]]; }
  const conts = []; for (let i = 0; i < nSteps - 1; i++) { const c2 = makeContainer(contTypes[i % contTypes.length]) || makeContainer('safe') || makeContainer('chest'); conts.push(c2); }
  const results = [];
  for (let i = 0; i < nSteps; i++) {
    const last = i === nSteps - 1;
    let res = null, target = last ? { noun: 'door', label: 'Exit door' } : conts[i];
    if (i === memAt) { res = MOD.memory({ diff, target }); if (res) res.mod = 'memory'; }
    for (let k = 0; k < pool.length && !res; k++) {
      const m = pool[k]; if (m === 'key' && (last && diff > 1)) continue; if (NOT_ON_DOOR.includes(m) && last) continue; if (m === 'uv' && i === 0 && RND() < .5) continue;
      res = MOD[m]({ diff, target, i }); if (res) { pool.splice(k, 1); res.mod = m; }
    }
    if (!res) { res = MOD.scraps({ diff, target }); res.mod = 'scraps'; }
    if (last) target = makeDoor(th.door, res);
    results.push(res);
    const where = i === 0 ? 'open' : conts[i - 1];
    const step = { i, target, res, done: false, where };
    R.steps.push(step);
    // pointer (and item) go where the previous step opens
    if (res.ptr) { const p = res.ptr; if (p.canvas) { p.short = p.short || ''; } step.ptrIt = placeNoteFor(where, p, i); }
    if (res.item) placeItem(where, res.item, res.item === 'uv' ? "A UV torch! Press its number to hold it, then shine it on things." : 'Got it.', i);
    attachLock(step);
  }
  // decoy note on harder levels
  if (diff >= 2) { const fake = String(1000 + ri(9000)).slice(0, results[results.length - 1].kind === 'd' ? results[results.length - 1].ans.length || 4 : 4); const n = new THREE.Group(); const m = noteMesh(`door = ${fake}??\nNOPE.`); n.add(m); const t = topSpot(); if (t) { n.position.set(t.x, t.y, t.z); R.group.add(n); inter(n, 'decoy', 'Crumpled note', { on: () => api.inspect('Crumpled note', `<p><s>door = ${fake}</s></p><p>NOPE. didn't work.</p>`) }); } }
  // lucky fish
  if (RND() < (diff >= 3 ? .55 : .4)) { const hd = hider(pick(['rug', 'boxes', 'crate'])); if (hd) { coin(hd.x + (RND() - .5) * .2, hd.z + (RND() - .5) * .2); hd.build(); } }
  // decor
  const props = shuffle([...(rm.props || th.props)]);
  for (const p of props) { const need = { toolrack: 'hi', painting: 'hi', lifering: 'hi', oars: 'hi', poster: 'hi', flags: 'hi', radar: 'hi', shelfboxes: 'both', fridge: 'both', mister: 'both', surfboard: 'both', projector: 'both', teashelf: 'both', koiscroll: 'hi', lanterns: 'hi', shipwheel: 'hi', jolly: 'hi' }[p] || 'lo'; const s = slot(need); if (s) PROPS[p](s); }
  if (RND() < .6) { const hd = hider(pick(['crate', 'boxes', 'barrel'])); hd && hd.build(); }
  // chairs at the table
  dust(110, -W / 2 + .5, W / 2 - .5, .2, H - .2, -D / 2 + .5, D / 2 - .5, th.lamp, .018);
  // weather mood: night dims the lamps (the player carries a lantern), winter cools the light and lets snow in
  R.cond = opt.cond || 'day';
  if (R.cond === 'night') R.group.traverse(o => { if (o.isLight) o.intensity *= o.isHemisphereLight ? .45 : .3; });
  if (R.cond === 'snow') { R.group.traverse(o => { if (o.isLight && o.color) o.color.lerp(new THREE.Color('#dce8ff'), .45); }); snowIn(CTX.q === 'high' ? 260 : 140); }
  if (R.cond === 'rain') R.group.traverse(o => { if (o.isLight && o.color) o.color.lerp(new THREE.Color('#c8d4ec'), .25); });
  // the snowman's quest item, in the first room. It has its own random numbers, so it never changes the rest
  // of the room (party members without the quest still get exactly the same room)
  if (opt.quest && QITEM[opt.quest] && idx === 0) {
    const keep = RND; RND = mkRng((seed * 53 + 977) >>> 0);
    const t = RND() < .6 ? topSpot(.15) : null, f = t ? null : spotOr(.3);
    const q = QITEM[opt.quest], g = questModel(opt.quest); g.position.set(t ? t.x : f.x, t ? t.y : 0, t ? t.z : f.z); g.rotation.y = RND() * 6; R.group.add(g);
    const sp = glowSprite('#bfe4ff', .5, 0, .12, 0, g); sp.material.opacity = .7;
    R.upd.push((dt, tt) => { sp.material.opacity = .45 + Math.sin(tt * 3) * .25; });
    inter(g, 'quest_' + opt.quest, q.n + ' (for the snowman)', { on: it => { removeIt(it); sfx.coin(); api.questFound(opt.quest); api.sync('qitem', { id: it.id }); } });
    RND = keep;
  }
  R.spawn = { x: 0, z: D / 2 - 1.0, yaw: 0 };
  R.intro = (rm.say || THEME_INTRO[themeId]) + (COND_INTRO[R.cond] ? ' ' + COND_INTRO[R.cond] : '');
  return R;
}
function placeNoteFor(where, p, i) {
  if (p.canvas) {
    const n = new THREE.Group(); const m = plane(.3, .18, M('#fff', { map: TX(p.canvas()), roughness: .8 }), 0, .004, 0, 0, n); m.rotation.x = -PI / 2; flat(m);
    const it = inter(n, 'ptr' + i, 'Note', { on: () => { R.f['ptr' + i] = 1; api.inspect('A note', p.html, p.jot); } });
    if (where === 'open') { const t = topSpot(); if (t) n.position.set(t.x, t.y, t.z); else { const sp = spotOr(.3); n.position.set(sp.x, 0, sp.z); } R.group.add(n); } else where.addContent(n);
    return it;
  }
  return placeNote(where, p, i);
}
function attachLock(step) {
  const { target, res } = step; if (target.o && target.o.panel && res.mod !== 'memory') lockPlate(...target.o.panel, res.kind, res.mod, String(res.ans || '').length, target.type !== 'desk'); // what opens it, on its door
  const T = target.noun === 'door' ? 'door' : target.noun;
  // remote = a party member solved it: open it here too without telling the party again
  const opened = remote => { if (step.done) return; step.done = true; if (res.quit) res.quit(); if (remote && res.play) api.memoryEnd(res.door); if (res.won) { res.won(); if (remote) api.gearsEnd(res.m); } target.open(); if (remote) { if (res.kind === 'k') api.take('key'); if (target.noun !== 'door') api.say(`${remote} opened the ${T}!`); } else { api.sync('step', { i: step.i }); if (target.noun !== 'door') api.say(`The ${T} is open! Let's see what's inside.`); } };
  step.open = opened; if (res.kind === 'p') res.onSolve = () => opened();
  const sub = { d: `A ${res.ans.length}-digit keypad.`, a: `A word lock with ${res.ans.length} letter wheels.`, c: `Four colour dials.` }[res.kind];
  const lockFn = () => {
    if (target.isOpen) return api.say(target.noun === 'door' ? "It's open." : `The ${T}'s already open.`);
    if (res.kind === 'k') return api.say(`Locked. There's a little keyhole. I need a key for this ${T}.`);
    if (res.play) return res.play(opened);
    if (res.kind === 'p') return api.say(`The ${T} is locked. ${res.lockMsg || ''}`);
    api.lock(target.label, res.keys ? `${res.ans.length} notes. Every key plays a sound.` : sub, res.kind, res.ans.length, res.ans, opened, res.keys);
  };
  const its = target.its || [target.it];
  for (const it of its) { it.on = lockFn; if (res.kind === 'k') it.use = { key: () => { if (target.isOpen) return; api.take('key'); api.say('The key fits. Click!'); opened(); } }; }
}
export function hintFor(R2) {
  const st = R2.steps.find(s => !s.done); if (!st) return null;
  const h = [...st.res.hints];
  if (st.i > 0 && st.res.ptr && !R2.f['ptr' + st.i]) h.unshift(`You opened the ${R2.steps[st.i - 1].target.noun}. Check what's inside it.`);
  if (st.res.item && !R2.inv.includes(st.res.item) && !R2.f.uv) h.splice(1, 0, `There's a ${ITEMS[st.res.item].n} to pick up first. ${st.i === 0 ? 'Look around the room.' : `It was inside the ${R2.steps[st.i - 1].target.noun}.`}`);
  return { key: 's' + st.i, list: h.slice(0, 4) };
}
