// The snowman's winter quests: twenty riddle poems, each asking for a little winter thing that is hidden
// in the first room of one escape mission. Find it, keep it in your pocket, bring it back for golden fish.
import { THREE, PI, M, mesh, box, cyl, sph, BRASS } from './core.js';

export const QUEST_FISH = 50;

// k: item key, m: the mission whose first room hides it
export const POEMS = [
  { k: 'bell', m: 'hut', n: 'Silver bell', t: ['Beneath the tallest Supertree,', 'the gardeners keep a hut with a key.', 'My silver bell rolled in that door —', 'it jingles somewhere near the floor.'] },
  { k: 'pine', m: 'hut', n: 'Pine cone', t: ['Where rakes and watering cans are stored,', 'a pine cone hides, a little hoard.', 'Go to the hut where gardeners stay', 'and bring my crunchy cone my way.'] },
  { k: 'globe', m: 'dome', n: 'Snow globe', t: ['Inside a dome of cloud and mist,', 'an archive keeps the plants on its list.', 'Among the records, old and slow,', 'there sits a globe that’s full of snow.'] },
  { k: 'holly', m: 'dome', n: 'Holly sprig', t: ['Green leaves, red berries, prickly too,', 'a holly sprig is lost from view.', 'The Cloud Dome Archive keeps it tight —', 'go find it there and set things right.'] },
  { k: 'mitten', m: 'boat', n: 'Red mitten', t: ['By kayaks, oars and rings that float,', 'I lost a mitten in the boathouse at Punggol.', 'It’s red and woolly, soft and small —', 'please bring it back before snowfall.'] },
  { k: 'lantern', m: 'boat', n: 'Paper lantern', t: ['A paper lantern, round and bright,', 'once lit the waterway at night.', 'The boathouse keeper locked it in —', 'unlock the door and bring it, friend.'] },
  { k: 'cane', m: 'store', n: 'Candy cane', t: ['Behind the void deck, boxes high,', 'a candy cane is stacked nearby.', 'Block 268’s storeroom door', 'hides something sweet, of that I’m sure.'] },
  { k: 'soldier', m: 'store', n: 'Toy soldier', t: ['A tiny soldier, red and blue,', 'stands guard in a storeroom, waiting for you.', 'At Block 268 he hides away —', 'please march him back to me today.'] },
  { k: 'ginger', m: 'kitchen', n: 'Gingerbread kitty', t: ['The hawker uncle bakes a treat:', 'a gingerbread kitty, spicy-sweet.', 'His back kitchen at Ang Mo Kio', 'has one for me. Please don’t be slow!'] },
  { k: 'cocoa', m: 'kitchen', n: 'Cocoa mug', t: ['A snowman likes his cocoa cold,', 'in a little mug, so I’ve been told.', 'It’s in the hawker’s kitchen, locked —', 'come bring it here before it’s knocked.'] },
  { k: 'star', m: 'cinema', n: 'Golden star', t: ['Above the cinema, film reels spin,', 'and a golden star is trapped within.', 'The old projection rooms are dark —', 'bring back my star, my shining spark.'] },
  { k: 'musicbox', m: 'cinema', n: 'Music box', t: ['A music box that plays a tune', 'was left beside the movie room.', 'The Old Cinema keeps it near —', 'please wind it up and bring it here.'] },
  { k: 'crystal', m: 'tower', n: 'Ice crystal', t: ['Up where the lifeguard watches the sea,', 'an ice crystal sparkles, waiting for me.', 'The Lifeguard Tower, by East Coast’s sand —', 'bring it back, cold in your hand.'] },
  { k: 'cookie', m: 'tower', n: 'Snowflake cookie', t: ['A snowflake cookie, iced and round,', 'up in a tower can be found.', 'The lifeguard hid it for a snack —', 'go to East Coast and bring it back.'] },
  { k: 'compass', m: 'bunker', n: 'Brass compass', t: ['Beneath the dunes, through doors of steel,', 'a brass compass points the way to feel.', 'The Seaside Bunker keeps it deep —', 'please find it while the guards still sleep.'] },
  { k: 'acorn', m: 'bunker', n: 'Acorn', t: ['A squirrel left an acorn small', 'inside a bunker’s damp old wall.', 'Down by the sea where the tunnels go —', 'bring me that acorn for my snow.'] },
  { k: 'present', m: 'baggage', n: 'Wrapped present', t: ['Lost luggage rolls on belts all day,', 'and a present was carried away.', 'In Changi’s Baggage Hall B it waits —', 'wrapped with a bow, beyond the gates.'] },
  { k: 'teddy', m: 'baggage', n: 'Teddy bear', t: ['A teddy bear with button eyes', 'flew in from far beneath grey skies.', 'He’s lost in Baggage Hall B —', 'please bring that teddy home to me.'] },
  { k: 'carrot', m: 'control', n: 'Spare carrot', t: ['My carrot nose keeps falling down!', 'I need a spare one, crisp and brown—', 'well, orange. In the Control Tower,', 'past ten locked rooms. You have the power!'] },
  { k: 'beanie', m: 'control', n: 'Woolly hat', t: ['A woolly hat with a pom-pom on top', 'was blown up the Control Tower’s stop.', 'The tower’s locked down, room by room —', 'please fetch my hat, and fetch it soon.'] }
];
export const QITEM = Object.fromEntries(POEMS.map(p => [p.k, p]));

// a small 3D model of each quest item, about 15-25 cm across, standing on y = 0
export function questModel(k) {
  const g = new THREE.Group();
  const gold = BRASS(), red = M('#e8384f', { roughness: .5 }), white = M('#ffffff', { roughness: .6 }), green = M('#3fa35a', { roughness: .6 }), brown = M('#8a5a34', { roughness: .8 });
  if (k === 'bell') { const b = mesh(new THREE.LatheGeometry([[.0, .0], [.09, .0], [.085, .02], [.06, .09], [.03, .13], [0, .135]].map(([x, y]) => new THREE.Vector2(x, y)), 24), M('#dfe6ee', { metalness: .9, roughness: .2 }), 0, .02, 0, g); sph(.025, gold, 0, .02, 0, g); mesh(new THREE.TorusGeometry(.025, .007, 8, 16), red, 0, .16, 0, g); }
  else if (k === 'pine') { for (let i = 0; i < 4; i++) cyl(.07 - i * .015, .06 - i * .012, .05, brown, 0, i * .04, 0, g, 10); cyl(.005, .005, .04, green, 0, .17, 0, g, 6); }
  else if (k === 'globe') { cyl(.08, .09, .05, M('#c8323a'), 0, 0, 0, g, 24); const gl = sph(.085, new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: .45, roughness: .05, transmission: .3 }), 0, .13, 0, g, 24, 16); gl.castShadow = false; sph(.035, white, 0, .09, 0, g); sph(.02, white, 0, .135, 0, g); }
  else if (k === 'holly') { for (const s of [-1, 1]) { const l = sph(.06, green, s * .05, .03, 0, g, 12, 8); l.scale.set(1, .25, .5); l.rotation.y = s * .4; } for (const [x, z] of [[0, 0], [.02, .025], [-.02, .025]]) sph(.022, red, x, .05, z, g, 10, 8); }
  else if (k === 'mitten') { const h = sph(.07, red, 0, .07, 0, g, 16, 12); h.scale.set(1, 1.3, .55); const t = sph(.03, red, .065, .06, 0, g, 10, 8); t.scale.set(1, 1.4, .8); cyl(.072, .072, .03, white, 0, -.005, 0, g, 16); }
  else if (k === 'lantern') { const b = sph(.08, M('#ff6a6a', { emissive: '#ff6a3a', emissiveIntensity: .8, roughness: .7 }), 0, .11, 0, g, 16, 12); b.scale.y = .85; cyl(.04, .04, .02, gold, 0, .04, 0, g, 12); cyl(.04, .04, .02, gold, 0, .18, 0, g, 12); }
  else if (k === 'cane') { const st = M('#fff', { map: stripes(), roughness: .4 }); cyl(.014, .014, .17, st, 0, 0, 0, g, 10); const hk = mesh(new THREE.TorusGeometry(.035, .014, 8, 20, PI), st, -.035, .17, 0, g); hk.rotation.z = 0; }
  else if (k === 'soldier') { cyl(.03, .03, .06, M('#2a4aa8'), 0, 0, 0, g, 12); cyl(.035, .035, .07, red, 0, .06, 0, g, 12); sph(.028, M('#ffd8b8'), 0, .155, 0, g, 12, 8); cyl(.026, .026, .05, M('#222'), 0, .17, 0, g, 12); }
  else if (k === 'ginger') { const c = M('#c27a3a', { roughness: .8 }); const b = cyl(.06, .06, .02, c, 0, 0, 0, g, 20); b.rotation.x = PI / 2; b.position.set(0, .08, 0); const h = cyl(.045, .045, .02, c, 0, 0, 0, g, 20); h.rotation.x = PI / 2; h.position.set(0, .16, 0); for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(.018, .035, 4), c, s * .03, .205, 0, g); e.rotation.z = -s * .3; sph(.007, white, s * .016, .165, .012, g, 6, 4); } }
  else if (k === 'cocoa') { cyl(.05, .045, .1, M('#7ac0ff', { roughness: .4 }), 0, 0, 0, g, 20); cyl(.045, .045, .005, M('#6b3a1e'), 0, .095, 0, g, 20); const hd = mesh(new THREE.TorusGeometry(.03, .01, 8, 16), M('#7ac0ff'), .055, .05, 0, g); sph(.02, white, -.01, .105, .01, g, 8, 6); }
  else if (k === 'star') { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .04 : .1, a = PI / 2 + i * PI / 5; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } sh.closePath(); const s = mesh(new THREE.ExtrudeGeometry(sh, { depth: .025, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }), M('#ffd84a', { metalness: .6, roughness: .25, emissive: '#ffb020', emissiveIntensity: .35 }), 0, .1, 0, g); }
  else if (k === 'musicbox') { box(.16, .08, .11, M('#ff9cc4', { roughness: .5 }), 0, 0, 0, g); box(.17, .015, .12, gold, 0, .08, 0, g); const cr = cyl(.006, .006, .05, gold, .1, .04, 0, g, 6); cr.rotation.z = PI / 2; sph(.012, M('#ffffff'), .125, .04, 0, g, 8, 6); }
  else if (k === 'crystal') { const c = mesh(new THREE.OctahedronGeometry(.08), new THREE.MeshPhysicalMaterial({ color: '#bfe8ff', emissive: '#6ac8ff', emissiveIntensity: .45, roughness: .05, transparent: true, opacity: .85 }), 0, .09, 0, g); c.scale.y = 1.5; }
  else if (k === 'cookie') { const c = cyl(.075, .075, .02, M('#e0a860', { roughness: .8 }), 0, 0, 0, g, 24); for (let i = 0; i < 6; i++) { const a = i * PI / 3; box(.008, .004, .06, white, Math.cos(a) * .028, .021, Math.sin(a) * .028, g).rotation.y = -a; } }
  else if (k === 'compass') { cyl(.07, .07, .025, gold, 0, 0, 0, g, 24); cyl(.06, .06, .004, white, 0, .025, 0, g, 24); const n = mesh(new THREE.ConeGeometry(.012, .09, 4), red, 0, .032, 0, g); n.rotation.x = PI / 2; }
  else if (k === 'acorn') { const n = sph(.045, M('#b8763a', { roughness: .5 }), 0, .05, 0, g, 16, 12); n.scale.y = 1.3; const cp = sph(.05, brown, 0, .09, 0, g, 16, 8); cp.scale.y = .6; cyl(.006, .006, .03, brown, 0, .125, 0, g, 6); }
  else if (k === 'present') { box(.14, .12, .14, M('#7ac0ff', { roughness: .5 }), 0, 0, 0, g); box(.145, .125, .03, red, 0, 0, 0, g); box(.03, .125, .145, red, 0, 0, 0, g); for (const s of [-1, 1]) { const b = mesh(new THREE.TorusGeometry(.025, .008, 6, 14), red, s * .022, .14, 0, g); b.rotation.y = PI / 2; b.scale.x = 1.2; } }
  else if (k === 'teddy') { const f = M('#b07a4a', { roughness: .9 }); const b = sph(.06, f, 0, .06, 0, g, 14, 10); b.scale.y = 1.1; sph(.045, f, 0, .155, 0, g, 14, 10); for (const s of [-1, 1]) { sph(.018, f, s * .035, .195, 0, g, 8, 6); sph(.006, M('#222'), s * .016, .165, .04, g, 6, 4); sph(.02, f, s * .06, .07, .02, g, 8, 6); } sph(.012, M('#e8c8a8'), 0, .148, .042, g, 8, 6); }
  else if (k === 'carrot') { const c = mesh(new THREE.ConeGeometry(.025, .16, 12), M('#ff8a2a', { roughness: .6 }), 0, .025, 0, g); c.rotation.z = PI / 2; for (const a of [-.4, 0, .4]) { const l = cyl(.004, .002, .04, green, -.09, .025 + a * .03, 0, g, 5); l.rotation.z = PI / 2 + a; } }
  else if (k === 'beanie') { mesh(new THREE.SphereGeometry(.08, 18, 10, 0, PI * 2, 0, PI / 2), M('#7a5cff', { roughness: .9 }), 0, 0, 0, g); cyl(.083, .083, .03, white, 0, 0, 0, g, 18); sph(.03, white, 0, .085, 0, g, 10, 8); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return g;
}
let stripeTex = null;
function stripes() {
  if (stripeTex) return stripeTex; const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#e8384f';
  for (let i = -64; i < 128; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 8, 0); x.lineTo(i + 8 + 32, 64); x.lineTo(i + 32, 64); x.fill(); }
  stripeTex = new THREE.CanvasTexture(c); stripeTex.colorSpace = THREE.SRGBColorSpace; stripeTex.wrapS = stripeTex.wrapT = THREE.RepeatWrapping; return stripeTex;
}
// a small round picture of the item for the pocket and the snowman's speech
export const QICON = { bell: '🔔', pine: '🌲', globe: '🔮', holly: '🌿', mitten: '🧤', lantern: '🏮', cane: '🍬', soldier: '💂', ginger: '🍪', cocoa: '☕', star: '⭐', musicbox: '🎵', crystal: '💎', cookie: '❄️', compass: '🧭', acorn: '🌰', present: '🎁', teddy: '🧸', carrot: '🥕', beanie: '🧶' };
