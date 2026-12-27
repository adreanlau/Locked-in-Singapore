// The e-scooters from the Wonder Vault (Rides tab). Every design shares one frame: a deck with grip tape,
// RGB LED strips, an underglow, spinning wheels and a stem with a headlight. Each design then gets its own
// colours, LED palette, head decoration and extras (armour plates, thrusters, glowing rims, clouds, a tail...).
// main.js adds the spark trail and the mini fireworks with the shared particle systems.
import { THREE, PI } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { XB, SVGX } from './scooterx.js';
import { X2, S2 } from './rides2.js';
import { X3, S3 } from './rides3.js';
Object.assign(XB, X2, X3); Object.assign(SVGX, S2, S3);

const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .45 }, o));
const glowM = c => new THREE.MeshBasicMaterial({ color: c });
let DOT = null, STARS = null;
function dotTex() { if (DOT) return DOT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); DOT = new THREE.CanvasTexture(c); return DOT; }
// deep space paint with nebula clouds and little stars, for the Galaxy Star
function starTex() {
  if (STARS) return STARS; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 256, 256); bg.addColorStop(0, '#34248a'); bg.addColorStop(.5, '#5a2fa8'); bg.addColorStop(1, '#2440a0'); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  for (const [x, y, r, col] of [[60, 80, 70, 'rgba(255,92,200,.35)'], [190, 170, 80, 'rgba(80,190,255,.3)'], [150, 50, 50, 'rgba(176,122,255,.35)']]) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  for (let i = 0; i < 260; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = Math.random() < .08 ? 1.6 : .7; g.fillStyle = `rgba(255,255,255,${.4 + Math.random() * .6})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  STARS = new THREE.CanvasTexture(c); STARS.colorSpace = THREE.SRGBColorSpace; STARS.wrapS = STARS.wrapT = THREE.RepeatWrapping; return STARS;
}
const starShape = (r1, r2) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + PI / 2, r = i % 2 ? r2 : r1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return s; };

// one glowing phoenix feather: gold at the root, through orange and pink to violet at the tip, with a bright shaft
let FEATHER = null;
function featherTex() {
  if (FEATHER) return FEATHER; const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 256, 0, 0); [[0, '#fff3b0'], [.25, '#ffb020'], [.5, '#ff5a3c'], [.75, '#ff3fa0'], [1, '#9a5cff']].forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; for (let y = 20; y < 250; y += 9) { g.beginPath(); g.moveTo(32, y + 10); g.lineTo(4, y); g.moveTo(32, y + 10); g.lineTo(60, y); g.stroke(); }
  const sh = g.createLinearGradient(0, 0, 64, 0); sh.addColorStop(.42, 'rgba(255,255,255,0)'); sh.addColorStop(.5, 'rgba(255,255,240,.95)'); sh.addColorStop(.58, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(0, 0, 64, 256);
  FEATHER = new THREE.CanvasTexture(c); FEATHER.colorSpace = THREE.SRGBColorSpace; return FEATHER;
}
function featherGeo(L, w) { // a pointed leaf shape, with uvs that run up the feather
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(w, L * .42, 0, L); sh.quadraticCurveTo(-w, L * .42, 0, 0);
  const geo = new THREE.ShapeGeometry(sh, 10), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * w) + .5, p.getY(i) / L); return geo;
}

// led: 'rainbow' (all colours), 'pastel' (soft rainbow) or a list of hues (0..1) the lights flow between
export const DESIGNS = [
  { name: 'Kitty E-Scooter', vibe: 'Cute', desc: 'A zippy pastel e-scooter with rainbow RGB LED lights, an underglow and a trail of sparks and little fireworks.', body: '#ff8fb8', trim: '#ffffff', grip: '#ffd1e6', tape: '#2a2730', led: 'rainbow', head: 'kitty', tag: 'Rainbow RGB lights' },
  { name: 'Crimson Armor', vibe: 'Superhero', desc: 'Polished red and gold armour plates, a glowing power core on the stem, visor eye lights and twin thrusters that flare when you speed up.', body: '#d0161f', metal: .4, rough: .28, trim: '#f2c040', trimMetal: true, grip: '#2a1a14', tape: '#2a0a0e', led: [.03, .11, .5], head: 'visor', eye: '#bff8ff', core: '#8ff2ff', plates: true, thrust: '#7fe8ff', fw: ['#ffd04a', '#ff3a2a', '#9ff4ff', '#ffffff'], tag: 'Power core and thrusters' },
  { name: 'Neon Night Racer', vibe: 'Cool', desc: 'Matte black with neon cyan and magenta lights, glowing wheel rims, a racing spoiler and a visor that cuts through the night.', body: '#1d1b26', metal: .3, rough: .55, trim: '#38f0ff', trimGlow: true, grip: '#ff3ad1', tape: '#101016', led: [.5, .85], head: 'visor', eye: '#ff7ae6', rims: true, spoiler: true, fw: ['#38f0ff', '#ff3ad1', '#b07aff', '#ffffff'], tag: 'Glowing neon rims' },
  { name: 'Cloud Bunny', vibe: 'Dreamy', desc: 'Soft lavender with fluffy clouds along the deck, long bunny ears on the light and gentle pastel rainbow lights.', body: '#c9b2ff', trim: '#ffffff', grip: '#ffffff', tape: '#5a4a7a', led: 'pastel', head: 'bunny', clouds: true, fw: ['#ffd1e6', '#c9b2ff', '#bff0ff', '#fff6c8'], tag: 'Fluffy clouds and bunny ears' },
  { name: 'Lucky Dragon', vibe: 'Bold', desc: 'Lucky red and gold with dragon horns and whiskers, a jade pearl, golden scales and a curly dragon tail. Red and gold fireworks follow you.', body: '#d81f2b', metal: .2, rough: .35, trim: '#f2c14e', trimMetal: true, grip: '#f2c14e', tape: '#3a0a0a', led: [0, .11, .38], head: 'dragon', tail: true, fw: ['#ff3a2a', '#ffd04a', '#3fd17a', '#ffffff'], tag: 'Dragon horns and tail' },
  { name: 'Galaxy Star', vibe: 'Magical', desc: 'Painted with a starry galaxy, topped with a glowing star, and little stars orbit the stem as you ride.', body: '#ffffff', map: true, metal: .1, rough: .3, trim: '#d9ccff', grip: '#b07aff', tape: '#140f30', led: [.72, .6, .9], head: 'star', orbit: true, fw: ['#b07aff', '#5cc8ff', '#ff7ae6', '#fff6c8'], tag: 'Orbiting stars' },
  { name: 'Shark Splash', vibe: 'Fun', desc: 'An ocean-blue shark with a fin on top, a tail at the back, a toothy grin and cool water-blue lights.', body: '#5ab8dc', trim: '#ffffff', grip: '#ffffff', tape: '#1f3a4a', led: [.5, .58], head: 'shark', shark: true, fw: ['#5cc8ff', '#bff0ff', '#ffffff', '#3fb2d8'], tag: 'Fin, tail and teeth' },
  // gacha only (never sold in the Wonder Vault): guaranteed within 50 Kitty Gacha spins
  { name: 'Aurora Phoenix', vibe: 'Mythic', gacha: true, desc: 'Kitty Gacha exclusive! A pearl hover-scooter that floats on glowing anti-gravity rings, with blazing phoenix wings that flap faster the quicker you go, a flame crown, and shimmering aurora streamers flowing behind you.', body: '#fff6fb', pearl: true, trim: '#ffb84a', trimMetal: true, grip: '#ff6a9a', tape: '#2a1030', led: [.02, .09, .92, .78, .48], head: 'phoenix', phoenix: true, fw: ['#ff6a3d', '#ffb020', '#ff5fa2', '#b07aff', '#5cf0c8', '#ffffff'], tag: 'Hovers · phoenix wings · aurora trail' },
  // the second wave (head 'x': the design's builder in scooterx.js makes its head and extras)
  { name: 'UFO Saucer', vibe: 'Premium', price: 7500, x: 'ufo', desc: 'Premium! A silver flying saucer that hovers with no wheels. LOCKEDIN glows on one side and SINGAPORE on the other, the rim lights chase round, two mini saucers circle over your head, a tractor beam glows underneath and green streamers and little UFOs trail behind you.', body: '#c8d2e8', metal: .6, rough: .25, trim: '#9a7aff', trimMetal: true, grip: '#b07aff', tape: '#2a2f45', led: [.42, .5, .75], head: 'x', fw: ['#7af0c0', '#b6ff7a', '#b07aff', '#ffffff'], tag: 'LOCKEDIN · SINGAPORE · mini UFOs' },
  { name: 'Sunflower', vibe: 'Premium', price: 7500, x: 'sunflower', desc: 'Premium! Sunny yellow with a big sunflower on the light, sunflower wheels and two busy bees. Golden petal wings open wider the faster you go, yellow streamers flow behind you and sunflower petals fall all around.', body: '#ffd23a', trim: '#5aa83c', grip: '#7ac24a', tape: '#5a3a1a', led: [.12, .16, .28], head: 'x', fw: ['#ffd23a', '#ffb81f', '#7ac24a', '#ffffff'], tag: 'Petal wings · falling sunflowers' },
  { name: 'Boba Bliss', vibe: 'Yummy', x: 'boba', desc: 'Milk tea brown with a bubble tea cup and fat straw on the handlebar, and chewy boba pearls that bounce along the deck.', body: '#c9a27e', trim: '#f6efe4', grip: '#3a2418', tape: '#5a3a28', led: 'pastel', head: 'x', fw: ['#c9a27e', '#ff7eb6', '#fff6c8', '#ffffff'], tag: 'Bouncing boba pearls' },
  { name: 'Watermelon Splash', vibe: 'Juicy', x: 'melon', desc: 'A juicy watermelon with seedy pink grip tape, watermelon slice wheels and a slice wobbling on the light.', body: '#3fae5a', trim: '#e8f8d8', grip: '#ff6f86', tape: '#ffffff', led: [0, .95, .33], head: 'x', fw: ['#ff6f86', '#3fae5a', '#ffffff', '#ffd1e6'], tag: 'Slice wheels' },
  { name: 'Rainbow Unicorn', vibe: 'Premium', price: 7500, x: 'unicorn', desc: 'Premium! Pearly white with a golden horn and a flowing rainbow mane and tail. Big white feathered wings flap as you ride, rainbow streamers flow behind you and stars twinkle all around.', body: '#ffffff', trim: '#ffd84a', trimMetal: true, grip: '#ffc2dc', tape: '#6a4a8a', led: 'rainbow', head: 'kitty', fw: ['#ff5c8a', '#ffe24a', '#5cc8ff', '#b07aff', '#ffffff'], tag: 'Feathered wings · rainbow streamers' },
  { name: 'Panda Bamboo', vibe: 'Chill', x: 'panda', desc: 'Black and white like a panda, with a panda face on the light, panda ears, and a leafy bamboo stem.', body: '#ffffff', trim: '#2a2730', grip: '#5aa83c', tape: '#2a2730', led: [.28, .36], head: 'x', fw: ['#ffffff', '#5aa83c', '#2a2730', '#c2f5d4'], tag: 'Panda face · bamboo stem' },
  { name: 'Ice Cream Dream', vibe: 'Sweet', x: 'icecream', desc: 'Mint and strawberry with a double scoop on a waffle cone, sprinkles and a cherry on top, and ice cream drips along the deck.', body: '#bff0e0', trim: '#ffb6d0', grip: '#d9a061', tape: '#ffe6f0', led: 'pastel', head: 'x', fw: ['#ffb6d0', '#bff0e0', '#fff6c8', '#ff5c8a'], tag: 'Double scoop · sprinkles' },
  { name: 'Merlion Fountain', vibe: 'Premium', price: 7500, x: 'merlion', desc: 'Premium! A Singapore lion head with a curly golden mane that sprays a fountain of water, with fish scales and a swishing tail. Big blue fish fins open like wings, water streamers flow behind you and splashes of water fly from the fins.', body: '#f4f1ea', trim: '#4aa8e0', grip: '#e8c87a', tape: '#2a4a6a', led: [.52, .58, .14], head: 'x', fw: ['#8fe0ff', '#4aa8e0', '#e8c87a', '#ffffff'], tag: 'Fin wings · water streamers' },
  { name: 'Robo Kitty', vibe: 'Tech', x: 'robo', desc: 'Shiny chrome with a blinking robot screen face, kitty ears, a flashing antenna and golden gears that spin faster the quicker you go.', body: '#b8c2d2', metal: .8, rough: .22, trim: '#ff5ca8', trimGlow: true, grip: '#2a2730', tape: '#1a1e2e', led: [.92, .5], head: 'x', fw: ['#ff5ca8', '#38f0ff', '#ffd84a', '#ffffff'], tag: 'Screen face · spinning gears' },
  { name: 'Jellyfish Glow', vibe: 'Premium', price: 7500, x: 'jelly', desc: 'Premium! A glowing jellyfish that hovers with no wheels, with a pulsing see-through dome and wavy tentacles. See-through glowing fins swish like wings, long cyan and purple streamers flow behind you and bubbles float up all around.', body: '#d8c2ff', rough: .2, trim: '#7af0ff', trimGlow: true, grip: '#f2b8ff', tape: '#3a2a5a', led: [.78, .52, .88], head: 'x', fw: ['#f2b8ff', '#7af0ff', '#c77aff', '#ffffff'], tag: 'Glowing fins · bubble trail' },
  // Christmas only: in the Kitty Gacha machines in December (never sold), says Merry Christmas when you ride
  { name: 'Christmas Sleigh', vibe: 'Christmas', x: 'sleigh', season: 'xmas', gacha: true, desc: 'Kitty Gacha Christmas special! A red sleigh that glides on curly golden runners, with a candy cane stem, reindeer antlers and a glowing red nose, jingle bells, holly, a present on the back and snowflakes swirling around. Merry Christmas!', body: '#d9262e', rough: .3, trim: '#f2c14e', trimMetal: true, grip: '#ffffff', tape: '#2a5a3a', led: [0, .33, .12], head: 'x', fw: ['#ff3a3a', '#3fd17a', '#ffd04a', '#ffffff'], tag: 'Glides on runners · jingle bells' },
  { name: 'Sakura Blossom', vibe: 'Premium', x: 'sakura', price: 7500, desc: 'Premium! Soft sakura pink with a big cherry blossom on the light and a blossoming branch up the stem. Pink petal wings open wider the faster you go, pink streamers flow behind you and sakura petals fall all around.', body: '#ffc2dc', rough: .25, metal: .1, trim: '#ffffff', grip: '#ff8fb8', tape: '#6a3a5a', led: [.92, .95, .88], head: 'x', fw: ['#ffc2dc', '#ff6fa5', '#ffffff', '#ffd1e6'], tag: 'Petal wings · falling sakura' },
  // January 2027: three for the Wonder Vault, then three that only come out of the Kitty Gacha
  { name: 'New Year Rocket', vibe: 'Premium', price: 7500, x: 'nyrocket', fresh: true, cam: [1.5, 7.2], desc: 'Premium! Twin firework rockets blast flames on both sides, a glowing HAPPY NEW YEAR banner flies over your head and real fireworks burst behind you all the way.', body: '#2b2a86', trim: '#ffd23a', trimMetal: true, grip: '#ff4a6e', tape: '#1a1a4a', led: [.97, .13, .58], head: 'x', fw: ['#ff4a6e', '#ffd23a', '#3fb8ff', '#ffffff'], tag: 'Twin rockets · HAPPY NEW YEAR banner' },
  { name: 'Galaxy Cruiser', vibe: 'Premium', price: 7500, x: 'cruiser', fresh: true, cam: [1.05, 5.4], glide: true, desc: 'Premium! It floats on a spinning galaxy with no wheels. Planets circle around you, star wings open wider the faster you go and tiny galaxies trail behind you.', body: '#8a7bff', rough: .25, trim: '#7af0ff', trimGlow: true, grip: '#ff8ae0', tape: '#1c1450', led: [.72, .88, .52], head: 'x', fw: ['#ff7ad8', '#8a7bff', '#5ce0ff', '#ffffff'], tag: 'Floats on a galaxy · orbiting planets' },
  { name: 'Disco Dance Floor', vibe: 'Premium', price: 7500, x: 'discofloor', fresh: true, cam: [1.05, 5.4], desc: 'Premium! The deck is a light-up dance floor. Two mirror balls throw coloured light everywhere, big speakers thump to the beat and music notes float behind you.', body: '#ff6fc8', trim: '#ffd23a', trimMetal: true, grip: '#a87aff', tape: '#2a1e4a', led: 'rainbow', head: 'x', rims: true, fw: ['#ff4fb0', '#ffd23a', '#4ad0ff', '#a87aff'], tag: 'Light-up floor · mirror balls · speakers' },
  { name: 'Golden Phoenix Flight', vibe: 'Mythic', gacha: true, pool: 'm', x: 'gphoenix', fresh: true, cam: [1.05, 5.4], glide: true, desc: 'Kitty Gacha exclusive! Ride on the back of the golden phoenix. Its huge blazing wings beat faster the quicker you go, a long fiery tail flows behind and glowing feathers fall all around.', body: '#ffb52a', metal: .25, rough: .3, trim: '#ffe58a', trimMetal: true, grip: '#ff5a3a', tape: '#8a2a0a', led: [.02, .09, .13], head: 'x', fw: ['#ffd23a', '#ff7a1a', '#ff3a6a', '#fff0a8'], tag: 'Ride the phoenix · blazing wings' },
  { name: 'Golden Dragon Flight', vibe: 'Mythic', gacha: true, pool: 'm', x: 'gdragon', fresh: true, cam: [1.05, 5.4], glide: true, desc: 'Kitty Gacha exclusive! A long golden dragon coils around you and carries you on lucky clouds while it chases its glowing pearl. Gold coins and clouds trail behind you.', body: '#d8202f', rough: .35, trim: '#ffc83a', trimMetal: true, grip: '#ffd24a', tape: '#5a0a14', led: [.12, .0, .42], head: 'x', fw: ['#ffd23a', '#f0394a', '#3fe0b0', '#fff0a8'], tag: 'Coiling dragon · lucky clouds' },
  { name: 'Moon Rabbit Cloud', vibe: 'Mythic', gacha: true, pool: 'm', x: 'moonrabbit', fresh: true, cam: [1.05, 5.4], glide: true, desc: 'Kitty Gacha exclusive! Float on a moonlit cloud under a big glowing crescent moon. The jade rabbit bounces in front, two little rabbits sit on the moon and lanterns sway around you.', body: '#c8d6ff', rough: .4, trim: '#ffd45a', trimMetal: true, grip: '#ffffff', tape: '#5a6ac8', led: [.62, .13, .92], head: 'x', fw: ['#c8d6ff', '#fff0b0', '#ffc2dc', '#ffffff'], tag: 'Crescent moon · rabbits · lanterns' },
  // January 2027: ten everyday rides
  { name: 'Duckie Splash', vibe: 'Squeaky', x: 'duckie', fresh: true, desc: 'A giant yellow bath duck with flappy wings and foamy bubbles around its tummy. Quack quack!', body: '#ffd83a', trim: '#ffffff', grip: '#ff8a2a', tape: '#5ac0f0', led: [.14, .5], head: 'x', fw: ['#ffd83a', '#ffffff', '#5ac0f0', '#ff8a2a'], tag: 'Flapping wings' },
  { name: 'Corgi Dash', vibe: 'Fluffy', x: 'corgi', fresh: true, desc: 'A happy corgi with big ears, tiny legs and the fluffiest bottom in Singapore. The tail wags faster when you speed up.', body: '#f0a04a', trim: '#fff6e8', grip: '#ff7f9a', tape: '#6a4426', led: [.08, .95], head: 'x', fw: ['#f0a04a', '#ffffff', '#ff9ab4', '#ffe36a'], tag: 'Wagging tail' },
  { name: 'Kitty Metro', vibe: 'City', x: 'metro', fresh: true, desc: 'Mind the gap! A little city train with glowing windows and a friendly face. Next stop: anywhere you like.', body: '#f4f6fb', trim: '#e8344a', grip: '#3fae6a', tape: '#4a5678', led: [.98, .38], head: 'x', fw: ['#e8344a', '#3fae6a', '#ffffff', '#ffcf4a'], tag: 'Lit windows' },
  { name: 'Rescue Fire Engine', vibe: 'Hero', x: 'firetruck', fresh: true, desc: 'Shiny red with golden ladders, a rolled hose and flashing lights. Make way, kitty to the rescue!', body: '#e8262f', trim: '#ffcf4a', trimMetal: true, grip: '#ffffff', tape: '#3a2430', led: [0, .6], head: 'x', fw: ['#ff4a4a', '#ffcf4a', '#ffffff', '#4a8aff'], tag: 'Flashing lights' },
  { name: 'Pirate Galleon', vibe: 'Adventure', x: 'pirate', fresh: true, cam: [1.0, 5.0], desc: 'A wooden pirate ship on wheels with six tiny cannons, a real steering wheel and a kitty flag flying at the back.', body: '#a8693a', trim: '#ffcf4a', trimMetal: true, grip: '#8f5530', tape: '#d8a878', led: [.1, .75], head: 'x', fw: ['#ffcf4a', '#ff5a5a', '#ffffff', '#b07aff'], tag: 'Waving flag' },
  { name: 'Magic Carpet', vibe: 'Magical', x: 'carpet', fresh: true, glide: true, cam: [.55, 3.5], desc: 'A royal flying carpet that ripples in the wind, with golden tassels and a smoking genie lamp. It floats with no wheels!', body: '#8a3a9a', trim: '#ffcf4a', trimMetal: true, grip: '#ffcf4a', tape: '#5a2a9a', led: [.82, .12], head: 'x', fw: ['#ffcf4a', '#ff7fb8', '#b07aff', '#fff6c8'], tag: 'Floats · rippling carpet' },
  { name: 'Dino Stomp', vibe: 'Rawr', x: 'dino', fresh: true, desc: 'A chubby green dinosaur with orange spikes, stompy feet and a swishing tail. Rawr!', body: '#6cc86a', trim: '#d8f0a8', grip: '#ff9a4a', tape: '#3a7a42', led: [.33, .1], head: 'x', fw: ['#8fdc7a', '#ffd04a', '#ff9a4a', '#ffffff'], tag: 'Swishing tail' },
  { name: 'Wave Surfer', vibe: 'Beachy', x: 'surf', fresh: true, glide: true, cam: [.55, 3.5], desc: 'Hang ten! A flowery surfboard that rides its own splashy wave, even in the middle of Punggol.', body: '#5ae0e0', trim: '#ffffff', grip: '#ff5a9a', tape: '#fff6e4', led: [.5, .55], head: 'x', fw: ['#5ac8f0', '#ffffff', '#ff5a9a', '#ffe04a'], tag: 'Floats on a wave' },
  { name: 'Toast Popper', vibe: 'Breakfast', x: 'toaster', fresh: true, desc: 'A mint green toaster that pops up two warm slices while you ride. Kaya and butter not included.', body: '#8fdcd0', trim: '#ffffff', grip: '#ff7f8a', tape: '#c98544', led: 'pastel', head: 'x', fw: ['#ffe6b4', '#8fdcd0', '#ffe04a', '#ff7f8a'], tag: 'Popping toast' },
  { name: 'Durian King', vibe: 'Local', x: 'durian', fresh: true, desc: 'The king of fruits on wheels! Spiky all over, golden and creamy in the middle. Not allowed on the train.', body: '#a8b84a', trim: '#ffe27a', grip: '#8a6a3a', tape: '#6a7a2a', led: [.17, .24], head: 'x', fw: ['#ffe27a', '#a8b84a', '#dce87a', '#ffffff'], tag: 'Soft spikes' },
];
export const RIDE_FW = n => (DESIGNS[n - 1] || DESIGNS[0]).fw || ['#ff5c96', '#ffd84a', '#5ce08a', '#5cc8ff', '#b07aff', '#ffffff'];

// the scooter points along +z (the way a kitty faces at rotation 0); the deck top is at y = DECK
export const DECK = .2;
export function makeScooter(n = 1) {
  const D = DESIGNS[n - 1] || DESIGNS[0];
  const g = new THREE.Group(); g.userData.noSnow = true;
  const add = (geo, m, x, y, z, p = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const body = D.pearl ? new THREE.MeshPhysicalMaterial({ color: D.body, roughness: .16, metalness: .05, clearcoat: 1, clearcoatRoughness: .08, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 820], sheen: .6, sheenColor: new THREE.Color('#ffc0e6') })
    : std(D.body, { roughness: D.rough ?? .35, metalness: D.metal ?? .15, map: D.map ? starTex() : null });
  const trim = D.trimGlow ? glowM(D.trim) : std(D.trim, D.trimMetal ? { metalness: .55, roughness: .26, emissive: D.trim, emissiveIntensity: .15 } : { roughness: .4 });
  const white = std('#ffffff', { roughness: .4 }), tape = std(D.tape, { roughness: .9 }), chrome = std('#e8ecf2', { metalness: .85, roughness: .2 }), tyre = std('#26232a', { roughness: .9 });
  const live = []; // little animations: (dt, t, speed) => void
  // deck with grip tape and a trim
  add(new RoundedBoxGeometry(.36, .08, 1.02, 3, .035), body, 0, .15, 0);
  add(new RoundedBoxGeometry(.3, .012, .86, 2, .006), tape, 0, .196, -.02);
  add(new RoundedBoxGeometry(.37, .02, 1.03, 2, .01), trim, 0, .112, 0);
  // RGB LED strips along both sides and around the stem, plus a soft underglow on the ground
  const leds = [];
  for (const sx of [-1, 1]) { const m = glowM('#ff00ff'); const s = add(new THREE.BoxGeometry(.012, .018, .9), m, sx * .184, .14, 0); s.castShadow = false; leds.push({ m, off: sx > 0 ? 0 : .5 }); }
  const ringM = glowM('#00ffff');
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#ff40ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .85 })); glow.scale.set(1.3, 1.3, 1); glow.position.y = .03; g.add(glow);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(.75, 24), new THREE.MeshBasicMaterial({ map: dotTex(), color: '#ff40ff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .7 })); pool.rotation.x = -PI / 2; pool.scale.set(.75, 1.25, 1); pool.position.y = .02; pool.renderOrder = 5; g.add(pool);
  // wheels (neon rims glow in the LED colour)
  const wheels = [], rimM = D.rims ? glowM('#38f0ff') : null;
  for (const [z, r] of [[.5, .115], [-.48, .115]]) {
    const w = new THREE.Group(); w.position.set(0, r, z); g.add(w);
    const t = add(new THREE.TorusGeometry(r * .72, r * .3, 10, 24), tyre, 0, 0, 0, w); t.rotation.y = PI / 2;
    const hub = add(new THREE.CylinderGeometry(r * .5, r * .5, .06, 16), D.trimMetal ? trim : white, 0, 0, 0, w); hub.rotation.z = PI / 2;
    for (let k = 0; k < 5; k++) { const sp = add(new THREE.BoxGeometry(.062, r * .9, .02), body, 0, 0, 0, w); sp.rotation.x = k / 5 * PI; }
    if (rimM) for (const sx of [-1, 1]) { const rr = add(new THREE.TorusGeometry(r * .56, .009, 6, 24), rimM, sx * .036, 0, 0, w); rr.rotation.y = PI / 2; rr.castShadow = false; }
    wheels.push(w);
  }
  // rear fender with a brake light, front fork
  const fe = add(new THREE.TorusGeometry(.14, .03, 6, 16, PI * .7), body, 0, .115, -.48); fe.rotation.set(0, PI / 2, PI * .15);
  const bl = add(new THREE.SphereGeometry(.03, 10, 8), glowM('#ff3a5a'), 0, .2, -.6); bl.castShadow = false;
  for (const sx of [-1, 1]) { const f = add(new THREE.CylinderGeometry(.012, .012, .26, 6), chrome, sx * .04, .22, .51); f.rotation.x = -.15; }
  // stem leaning back a little, LED ring, handlebar with grips, bell
  const stem = new THREE.Group(); stem.position.set(0, .32, .5); stem.rotation.x = -.16; g.add(stem);
  add(new THREE.CylinderGeometry(.028, .034, .82, 12), body, 0, .41, 0, stem);
  const ring = add(new THREE.TorusGeometry(.04, .012, 6, 18), ringM, 0, .12, 0, stem); ring.rotation.x = PI / 2; ring.castShadow = false;
  const bar = add(new THREE.CylinderGeometry(.018, .018, .56, 10), chrome, 0, .82, 0, stem); bar.rotation.z = PI / 2;
  for (const sx of [-1, 1]) { const gr = add(new THREE.CylinderGeometry(.026, .026, .12, 10), std(D.grip, { roughness: .8 }), sx * .24, .82, 0, stem); gr.rotation.z = PI / 2; }
  add(new THREE.SphereGeometry(.028, 10, 8, 0, PI * 2, 0, PI / 2), chrome, .14, .84, 0, stem);
  const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#fff2c0', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 })); beam.scale.set(.35, .35, 1); beam.position.set(0, .68, .1); stem.add(beam);

  // ---- the head: each design's own headlight and decoration ----
  const roundLight = hc => { const hl = add(new THREE.CylinderGeometry(.055, .05, .05, 16), hc ? std(hc, { roughness: .4 }) : D.head === 'kitty' || D.head === 'bunny' ? white : body, 0, .68, .04, stem); hl.rotation.x = PI / 2; const l = add(new THREE.CircleGeometry(.044, 16), glowM('#fff8d8'), 0, .68, .066, stem); l.castShadow = false; };
  if (D.head === 'kitty') { roundLight(); for (const sx of [-1, 1]) { const e = add(new THREE.ConeGeometry(.024, .05, 4), body, sx * .034, .735, .04, stem); e.rotation.z = -sx * .35; } }
  if (D.head === 'bunny') { roundLight(); const pink = std('#ffc2dc', { roughness: .7 });
    for (const sx of [-1, 1]) { const e = add(new THREE.SphereGeometry(.022, 12, 10), white, sx * .028, .79, .04, stem); e.scale.set(.85, 3.4, .6); e.rotation.z = -sx * .22; const i = add(new THREE.SphereGeometry(.014, 10, 8), pink, sx * .029, .79, .052, stem); i.scale.set(.7, 3.6, .3); i.rotation.z = -sx * .22; } }
  if (D.head === 'visor') { // angular helmet-like light with two slit eyes
    add(new THREE.BoxGeometry(.15, .085, .08), body, 0, .68, .04, stem);
    const brow = add(new THREE.BoxGeometry(.16, .022, .09), trim, 0, .728, .045, stem); brow.rotation.x = .12;
    add(new THREE.BoxGeometry(.11, .02, .085), trim, 0, .635, .045, stem);
    const eyeM = glowM(D.eye);
    for (const sx of [-1, 1]) { const e = add(new THREE.BoxGeometry(.045, .012, .005), eyeM, sx * .036, .69, .083, stem); e.rotation.z = sx * .18; e.castShadow = false; }
    beam.material.color.set(D.eye); }
  if (D.head === 'dragon') { roundLight();
    for (const sx of [-1, 1]) { // horns sweeping back, whiskers curling out
      const h = add(new THREE.ConeGeometry(.016, .11, 8), trim, sx * .04, .75, .015, stem); h.rotation.set(-.7, 0, -sx * .35);
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(sx * .05, .66, .06), new THREE.Vector3(sx * .12, .64, .08), new THREE.Vector3(sx * .18, .67, .04), new THREE.Vector3(sx * .2, .72, .02)]);
      stem.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, .005, 5), trim)); }
    const pearl = add(new THREE.SphereGeometry(.035, 14, 12), std('#3fd18a', { roughness: .15, metalness: .1, emissive: '#1a8a5a', emissiveIntensity: .5 }), 0, .9, 0, stem);
    live.push((dt, t) => { pearl.position.y = .9 + Math.sin(t * 3) * .01; pearl.rotation.y += dt * 2; }); }
  if (D.head === 'star') { roundLight(); const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(.06, .026), { depth: .02, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 1 }), std('#fff0a0', { emissive: '#ffd84a', emissiveIntensity: .9, roughness: .3 })); st.position.set(0, .77, .03); stem.add(st);
    live.push((dt, t) => { st.rotation.y = Math.sin(t * 1.6) * .5; }); }
  if (D.head === 'phoenix') { roundLight(); // a crown of flickering flames on the headlight
    const flames = [];
    for (const [x, h, c] of [[-.032, .07, '#ff8a3d'], [0, .1, '#ffd24a'], [.032, .07, '#ff4fa0']]) {
      const f = add(new THREE.ConeGeometry(.016, h, 8), glowM(c), x, .735 + h / 2, .035, stem); f.castShadow = false;
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 })); gl.position.set(x, .75 + h * .6, .04); gl.scale.setScalar(.12); stem.add(gl);
      flames.push([f, gl, h, Math.random() * 9]);
    }
    live.push((dt, t) => { for (const [f, gl, h, ph] of flames) { const k = 1 + Math.sin(t * 13 + ph) * .12 + Math.sin(t * 29 + ph * 2) * .08; f.scale.set(1, k, 1); f.position.y = .735 + h * k / 2; gl.scale.setScalar(.1 + .05 * k); } }); }
  if (D.head === 'shark') { roundLight(); const fin = new THREE.Shape(); fin.moveTo(-.05, 0); fin.quadraticCurveTo(0, .04, .03, .11); fin.quadraticCurveTo(.03, .04, .05, 0); fin.closePath();
    const f = new THREE.Mesh(new THREE.ExtrudeGeometry(fin, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }), body); f.rotation.y = PI / 2; f.position.set(-.006, .705, .06); stem.add(f);
    const eyeB = std('#1a1a22', { roughness: .2 });
    for (const sx of [-1, 1]) { add(new THREE.SphereGeometry(.014, 10, 8), white, sx * .052, .69, .05, stem); add(new THREE.SphereGeometry(.008, 8, 6), eyeB, sx * .058, .69, .058, stem); } }

  // little name plate on the stem, or a glowing power core for the armour
  if (D.core) {
    const housing = add(new THREE.CylinderGeometry(.06, .06, .03, 20), trim, 0, .45, .03, stem); housing.rotation.x = PI / 2;
    const c = add(new THREE.CircleGeometry(.045, 20), glowM(D.core), 0, .45, .047, stem); c.castShadow = false;
    const cr = add(new THREE.TorusGeometry(.03, .006, 6, 20), glowM('#ffffff'), 0, .45, .05, stem); cr.castShadow = false;
    const cg = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: D.core, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 })); cg.scale.set(.3, .3, 1); cg.position.set(0, .45, .07); stem.add(cg);
    live.push((dt, t) => { const p = .75 + Math.sin(t * 5) * .2; cg.material.opacity = p; cg.scale.setScalar(.26 + p * .08); });
  } else if (D.x !== 'panda') add(new THREE.BoxGeometry(.07, .16, .012), D.head === 'kitty' ? white : trim, 0, .45, .032, stem);

  // ---- extras ----
  if (D.plates) { // angled armour plates on both sides of the deck and twin thrusters at the back
    for (const sx of [-1, 1]) for (const [z, l] of [[.28, .3], [-.1, .34]]) { const p = add(new THREE.BoxGeometry(.03, .07, l), trim, sx * .2, .15, z); p.rotation.y = sx * .05; add(new THREE.BoxGeometry(.032, .02, l * .7), body, sx * .205, .19, z); }
    const flames = [], noz = std('#6a6e78', { metalness: .9, roughness: .3, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) { const n2 = add(new THREE.CylinderGeometry(.035, .045, .1, 12, 1, true), noz, sx * .1, .15, -.56); n2.rotation.x = PI / 2;
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: D.thrust, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); fl.position.set(sx * .1, .15, -.64); g.add(fl); flames.push(fl); }
    live.push((dt, t, sp) => { for (const f of flames) { const k = .15 + Math.min(1, sp / 12) * .35 + Math.random() * .05; f.scale.set(k * .9, k * .9, 1); f.position.z = -.6 - k * .25; f.material.opacity = .5 + Math.min(.5, sp * .05); } });
  }
  if (D.plates) { const fp = add(new RoundedBoxGeometry(.05, .2, .02, 2, .008), trim, 0, .22, .03, stem); fp.castShadow = false; const fp2 = add(new RoundedBoxGeometry(.05, .1, .02, 2, .008), trim, 0, .6, .03, stem); fp2.castShadow = false; }
  if (D.spoiler) { const wing = add(new RoundedBoxGeometry(.4, .02, .1, 2, .008), body, 0, .42, -.6); wing.rotation.x = -.15;
    for (const sx of [-1, 1]) { add(new THREE.BoxGeometry(.015, .2, .03), body, sx * .12, .32, -.58); const fin = add(new THREE.BoxGeometry(.01, .07, .1), trim, sx * .2, .43, -.6); fin.castShadow = false; }
    const lip = add(new THREE.BoxGeometry(.4, .006, .006), trim, 0, .43, -.55); lip.castShadow = false; }
  if (D.clouds) { const cm = std('#ffffff', { roughness: .95 });
    for (const sx of [-1, 1]) for (const [z, r] of [[.32, .06], [.22, .075], [.1, .06], [-.15, .065], [-.26, .08], [-.37, .06]]) add(new THREE.SphereGeometry(r, 14, 10), cm, sx * (.19 + r * .3), .13 + r * .25, z);
    const hrt = new THREE.Shape(); hrt.moveTo(0, -.03); hrt.bezierCurveTo(-.05, 0, -.03, .035, 0, .015); hrt.bezierCurveTo(.03, .035, .05, 0, 0, -.03);
    const h = new THREE.Mesh(new THREE.ExtrudeGeometry(hrt, { depth: .01, bevelEnabled: false }), std('#ff8fb8', { roughness: .5 })); h.position.set(0, .46, .036); stem.add(h); }
  if (D.tail) { // a curly dragon tail off the back, with a row of golden scales down the deck sides
    const pts = [[0, .2, -.6], [0, .28, -.72], [0, .42, -.76], [0, .5, -.68], [0, .46, -.6], [0, .4, -.64]].map(p => new THREE.Vector3(...p));
    const tl = new THREE.Group(); g.add(tl); const tm = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, .022, 8), body); tm.castShadow = true; tl.add(tm);
    const tip = add(new THREE.ConeGeometry(.04, .07, 4), trim, 0, .38, -.64, tl); tip.rotation.x = PI;
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) { const s = add(new THREE.SphereGeometry(.028, 8, 6, 0, PI * 2, 0, PI / 2), trim, sx * .186, .155, .36 - i * .14); s.rotation.z = -sx * PI / 2; s.scale.set(1, .5, 1); }
    live.push((dt, t) => { tl.rotation.z = Math.sin(t * 2.2) * .1; }); }
  if (D.orbit) { const stars = [], sm = std('#fff6c8', { emissive: '#ffd84a', emissiveIntensity: 1 }), sg = new THREE.ExtrudeGeometry(starShape(.025, .011), { depth: .008, bevelEnabled: false });
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(sg, sm); stem.add(s); stars.push(s); }
    live.push((dt, t) => stars.forEach((s, i) => { const a = t * 1.8 + i * PI * 2 / 3; s.position.set(Math.cos(a) * .12, .55 + Math.sin(t * 2 + i) * .04, Math.sin(a) * .12); s.rotation.y = t * 3; })); }
  if (D.shark) { // a tail fin at the back, a white belly and teeth along the nose of the deck
    const tf = new THREE.Shape(); tf.moveTo(0, 0); tf.lineTo(-.09, .13); tf.quadraticCurveTo(-.04, .07, 0, .06); tf.quadraticCurveTo(.05, .05, .07, .11); tf.closePath();
    const f = new THREE.Mesh(new THREE.ExtrudeGeometry(tf, { depth: .014, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }), body); f.rotation.y = PI / 2; f.position.set(-.007, .19, -.55); f.castShadow = true; g.add(f);
    for (let i = 0; i < 7; i++) { const tth = add(new THREE.ConeGeometry(.013, .028, 4), white, -.12 + i * .04, .13, .515); tth.rotation.x = PI; }
    const belly = add(new RoundedBoxGeometry(.3, .02, .9, 2, .008), white, 0, .102, 0); belly.castShadow = false;
    live.push((dt, t) => { f.rotation.y = PI / 2 + Math.sin(t * 4) * .15; }); }

  const extra = []; let tips = null, embers = null;
  if (D.x && XB[D.x]) XB[D.x]({ D, g, stem, add, body, trim, white, chrome, tape, live, wheels, fe, beam, std, glowM, dotTex, roundLight, extra, setTips: f => { tips = f; }, setEmbers: e => { embers = e; } });

  // ---- Aurora Phoenix: hover rings instead of wheels, flapping phoenix wings, aurora streamers ----
  if (D.phoenix) {
    for (const w of wheels) w.visible = false; fe.visible = false;
    const pods = [];
    for (const z of [.46, -.44]) {
      const pg = new THREE.Group(); pg.position.set(0, .1, z); g.add(pg);
      const core = add(new THREE.SphereGeometry(.05, 16, 12), glowM('#ffffff'), 0, 0, 0, pg); core.castShadow = false;
      const rings = [.085, .12].map((r, i) => { const m = glowM('#ff7ad8'); const o = add(new THREE.TorusGeometry(r, .008, 6, 32), m, 0, 0, 0, pg); o.castShadow = false; o.rotation.x = PI / 2 + (i ? .5 : -.5); return o; });
      const disc = new THREE.Mesh(new THREE.CircleGeometry(.22, 24), new THREE.MeshBasicMaterial({ map: dotTex(), color: '#ff7ad8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); disc.rotation.x = -PI / 2; disc.position.y = -.085; disc.renderOrder = 6; pg.add(disc);
      pods.push({ pg, rings, disc });
    }
    // wings: a fan of glowing feathers each side, plus a softer additive copy for the aura
    const fm = new THREE.MeshBasicMaterial({ map: featherTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: .95 });
    const fa = new THREE.MeshBasicMaterial({ map: featherTex(), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .45 });
    const wings = []; tips = [];
    for (const sx of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(sx * .2, .58, -.32); wg.rotation.x = -.3; wg.scale.setScalar(2.9); g.add(wg);
      for (let i = 0; i < 7; i++) {
        const L = .32 + i * .055 - (i > 4 ? (i - 4) * .07 : 0), geo = featherGeo(L, .05 + i * .004);
        const f = new THREE.Mesh(geo, fm); f.rotation.z = -sx * (.42 + i * .17); f.renderOrder = 7; wg.add(f);
        const a = new THREE.Mesh(geo, fa); a.scale.setScalar(1.12); f.add(a); a.renderOrder = 8;
        if (i === 4) { const tip = new THREE.Object3D(); tip.position.set(0, L, 0); f.add(tip); tips.push(tip); }
      }
      wings.push({ wg, sx });
    }
    // aurora streamers from the wing tips and a wide glowing band low behind the deck, in world space
    const TN = 46, ribbons = [{ src: tips[0], hw: .09, off: 0, wave: .06 }, { src: tips[1], hw: .09, off: .33, wave: .06 }, { src: null, local: new THREE.Vector3(0, .06, -.55), hw: .34, off: .6, wave: 0 }];
    for (const rb of ribbons) {
      const pos = new Float32Array(TN * 6), col = new Float32Array(TN * 6), idx = [];
      for (let i = 0; i < TN - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(idx); geo.setDrawRange(0, 0);
      rb.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      rb.mesh.frustumCulled = false; rb.mesh.renderOrder = 9; rb.mesh.userData.noSnow = true; rb.hist = []; extra.push(rb.mesh);
    }
    const wp = new THREE.Vector3(), side = new THREE.Vector3(), hc = new THREE.Color();
    live.push((dt, t, sp) => {
      for (const { pg, rings, disc } of pods) { pg.position.y = .1 + Math.sin(t * 4 + pg.position.z * 6) * .012; rings[0].rotation.z += dt * 5; rings[1].rotation.z -= dt * 3.5; const c = hue(t, pg.position.z > 0 ? 0 : .5, .62); rings[0].material.color.copy(c); rings[1].material.color.copy(c).offsetHSL(.1, 0, 0); disc.material.color.copy(c); disc.material.opacity = .65 + Math.sin(t * 9) * .15; }
      const fl = 2.2 + Math.min(12, sp) * .35, amp = .12 + Math.min(.22, sp * .02), open = Math.min(.25, sp * .02);
      for (const { wg, sx } of wings) { wg.rotation.z = -sx * (Math.sin(t * fl * PI) * amp + open - .05); wg.rotation.x = -.3 - open * 1.1; }
      if (!g.parent) return; // a picture, not the world
      g.updateWorldMatrix(true, true); side.set(1, 0, 0).transformDirection(g.matrixWorld);
      for (const rb of ribbons) {
        if (rb.mesh.parent !== g.parent) g.parent.add(rb.mesh); rb.mesh.visible = g.visible;
        if (rb.src) rb.src.getWorldPosition(wp); else wp.copy(rb.local).applyMatrix4(g.matrixWorld);
        const H = rb.hist; if (!H.length || wp.distanceTo(H[0].p) > .1) H.unshift({ p: wp.clone(), s: side.clone(), age: 0 });
        for (const h of H) h.age += dt; while (H.length > TN || (H.length && H[H.length - 1].age > 1.3)) H.pop();
        const pos = rb.mesh.geometry.attributes.position, col = rb.mesh.geometry.attributes.color, n = H.length;
        for (let i = 0; i < n; i++) {
          const h = H[i], k = Math.pow(Math.max(0, 1 - h.age / 1.3), 1.4) * (1 - i / TN) * Math.min(1, i / 2 + .3), w = rb.hw * (1 - i / TN * .5);
          const y = h.p.y + (rb.wave ? Math.sin(h.age * 7 + i * .45) * rb.wave : 0);
          pos.setXYZ(i * 2, h.p.x - h.s.x * w, y, h.p.z - h.s.z * w); pos.setXYZ(i * 2 + 1, h.p.x + h.s.x * w, y + (rb.wave ? .03 : 0), h.p.z + h.s.z * w);
          hc.setHSL(((.35 + t * .1 + i * .022 + rb.off) % 1 + 1) % 1, 1, .58).multiplyScalar(k * (rb.wave ? 1 : .7));
          col.setXYZ(i * 2, hc.r, hc.g, hc.b); col.setXYZ(i * 2 + 1, hc.r * (rb.wave ? 1 : .6), hc.g * (rb.wave ? 1 : .6), hc.b);
        }
        pos.needsUpdate = col.needsUpdate = true; rb.mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
      }
    });
  }

  g.traverse(o => { if (o.material) o.material.userData.keep = true; });

  const col3 = new THREE.Color(), ca = new THREE.Color(), cb = new THREE.Color(); let spin = 0;
  const hue = (t, off, lit = .55) => { // the LED colour at time t
    if (D.led === 'rainbow') return ca.setHSL(((t * .22 + off) % 1 + 1) % 1, 1, lit);
    if (D.led === 'pastel') return ca.setHSL(((t * .22 + off) % 1 + 1) % 1, .9, .76);
    const P = D.led, u = ((t * .35 + off * P.length) % P.length + P.length) % P.length, i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f);
    return ca.setHSL(P[i], 1, lit).lerp(cb.setHSL(P[(i + 1) % P.length], 1, lit), s);
  };
  return {
    g, wheels, design: n, mythic: !!D.phoenix,
    // what it leaves in snow and sand: tyre tracks, sleigh runner lines, or one soft swept line under the hover rides
    marks: D.glide || D.x === 'ufo' || D.x === 'jelly' ? 'glide' : D.x === 'sleigh' ? 'runner' : 'wheel',
    // world positions of the wing tips (main.js sheds embers from them)
    tips: typeof tips === 'function' ? tips : tips ? () => tips.map(o => o.getWorldPosition(new THREE.Vector3())) : null, embers,
    // speed in m/s; t in seconds. Returns the current LED colour so effects can match it.
    update(dt, t, speed) {
      for (const L of leds) L.m.color.copy(hue(t + Math.sin(t * 6) * .04, L.off));
      ringM.color.copy(hue(t, .33, .6)); if (rimM) rimM.color.copy(hue(t, .5, .6));
      col3.copy(hue(t, 0, .6)); glow.material.color.copy(col3); pool.material.color.copy(col3);
      const pulse = .75 + Math.sin(t * 9) * .12 + Math.min(.3, speed * .03);
      glow.material.opacity = pulse; pool.material.opacity = .55 * pulse;
      spin += speed * dt / .115; for (const w of wheels) w.rotation.x = spin;
      for (const f of live) f(dt, t, speed);
      return col3;
    },
    dispose() { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); for (const m of extra) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); m.material.dispose(); } } // shared textures stay
  };
}

// a little scooter picture for the Wonder Vault cards, in each design's colours
const SVG_LED = { rainbow: ['#ff5ca8', '#ffd84a', '#5ce08a', '#5cc8ff', '#b07aff'], pastel: ['#ffc2dc', '#fff2a8', '#c2f5d4', '#c2e8ff', '#dccaff'] };
let svgN = 0; // every picture gets its own gradient names: a hidden twin with the same name would blank the colours of the one on screen
export function scooterSvg(n = 1) { const u = '_' + ++svgN; return scooterArt(n).replace(/\bid="([^"]+)"/g, `id="$1${u}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${u})`).replace(/href="#([^"]+)"/g, `href="#$1${u}"`); }
function scooterArt(n) {
  const D = DESIGNS[n - 1] || DESIGNS[0], id = 'scg' + n;
  const st = Array.isArray(D.led) ? D.led.map(h => `hsl(${Math.round(h * 360)},100%,58%)`) : SVG_LED[D.led];
  const stops = st.map((c, i) => `<stop offset="${i / Math.max(1, st.length - 1)}" stop-color="${c}"/>`).join('');
  const b = D.map ? '#3a2478' : D.body, tr = D.trim, gr = D.grip;
  const X = D.x && SVGX[D.x] ? SVGX[D.x](D, b, tr) : null;
  const head = X ? X.head : {
    kitty: `<circle cx="94" cy="26" r="5" fill="#fff"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/><path d="M90 22l1-4 3 3M98 22l-1-4-3 3" fill="${b}"/>`,
    bunny: `<circle cx="94" cy="26" r="5" fill="#fff"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/><ellipse cx="91" cy="14" rx="2.6" ry="8" fill="#fff" stroke="#e6dcff" transform="rotate(-12 91 14)"/><ellipse cx="98" cy="14" rx="2.6" ry="8" fill="#fff" stroke="#e6dcff" transform="rotate(12 98 14)"/><ellipse cx="91" cy="14" rx="1.2" ry="6" fill="#ffc2dc" transform="rotate(-12 91 14)"/><ellipse cx="98" cy="14" rx="1.2" ry="6" fill="#ffc2dc" transform="rotate(12 98 14)"/>`,
    visor: `<path d="M87 21h14l-2 10h-10z" fill="${b}" stroke="${tr}" stroke-width="1.5"/><path d="M89 25l4 1M99 25l-4 1" stroke="${D.eye}" stroke-width="2" stroke-linecap="round"/>`,
    dragon: `<circle cx="94" cy="26" r="5" fill="${b}"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/><path d="M90 21q-4-8 2-10M98 21q4-8-2-10" stroke="${tr}" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M89 28q-8 2-10-3M99 28q8 2 10-3" stroke="${tr}" stroke-width="1.2" fill="none"/><circle cx="104" cy="8" r="3" fill="#3fd18a"/>`,
    star: `<circle cx="94" cy="26" r="5" fill="${b}"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/><path d="M94 9l2 5 5 .5-4 3 1.5 5-4.5-3-4.5 3 1.5-5-4-3 5-.5z" fill="#ffe36a"/>`,
    phoenix: `<circle cx="94" cy="26" r="5" fill="#fff"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/><path d="M90 21q0-6 2-9q0 5 2 6q1-7 4-10q-1 7 1 9q2-3 3-5q0 6-2 9z" fill="#ff9a3d"/>`,
    shark: `<circle cx="94" cy="26" r="5" fill="${b}"/><circle cx="94" cy="26" r="3" fill="#fff6c8"/><path d="M90 22q3-10 8-12q-2 6 0 12z" fill="${b}"/>`,
  }[D.head] || '';
  const extra = (X ? X.extra : '') + (D.plates ? `<path d="M34 58h40l-4 6H38z" fill="${tr}"/><ellipse cx="24" cy="62" rx="6" ry="3" fill="${D.thrust}" opacity=".8"/>` : '')
    + (D.spoiler ? `<path d="M22 44h18M28 44v12" stroke="${b}" stroke-width="3" stroke-linecap="round"/><path d="M22 43h18" stroke="${tr}" stroke-width="1"/>` : '')
    + (D.clouds ? `<g fill="#fff" stroke="#e6dcff"><circle cx="38" cy="58" r="5"/><circle cx="46" cy="56" r="6"/><circle cx="56" cy="58" r="5"/><circle cx="68" cy="57" r="5.5"/></g>` : '')
    + (D.tail ? `<path d="M30 58q-12-6-8-18q8-4 6 6" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M26 44l-4-4 6 0z" fill="${tr}"/>` : '')
    + (D.orbit ? `<path d="M80 34l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z" fill="#ffe36a"/><path d="M106 40l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#ffe36a"/>` : '')
    + (D.shark ? `<path d="M30 56l-10-12q8 0 12 8z" fill="${b}"/>` : '')
    + (D.phoenix ? `<defs><linearGradient id="phw${n}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd24a"/><stop offset=".5" stop-color="#ff5a3c"/><stop offset=".8" stop-color="#ff3fa0"/><stop offset="1" stop-color="#9a5cff"/></linearGradient></defs><g fill="url(#phw${n})"><path d="M44 56q-14-10-18-36q8 12 14 14q-6-14-4-28q8 18 16 24q-2-10 2-18q4 20 4 40z"/></g>` : '')
    + (D.head === 'kitty' ? `<path d="M50 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#ffd84a"/>` : '');
  const nose = D.shark ? `<path d="M74 66l2 3 2-3 2 3 2-3" stroke="#fff" stroke-width="1.5" fill="none"/>` : '';
  const core = D.core ? `<circle cx="91" cy="40" r="4" fill="${D.core}" stroke="${tr}" stroke-width="1.5"/>` : '';
  return `<svg viewBox="0 0 120 90" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1">${stops}</linearGradient></defs>
<ellipse cx="60" cy="80" rx="46" ry="6" fill="url(#${id})" opacity=".45"/>${extra}<path d="M28 66h52a6 6 0 0 0 0-12H34z" fill="${b}"/><rect x="30" y="66" width="50" height="3" rx="1.5" fill="url(#${id})"/>${nose}
<path d="M84 60 96 16" stroke="${X && X.stem || b}" stroke-width="6" stroke-linecap="round"/>${X && X.candy ? '<path d="M84 60 96 16" stroke="#fff" stroke-width="6" stroke-dasharray="3 4"/>' : ''}${core}<path d="M86 15h20" stroke="#e8ecf2" stroke-width="5" stroke-linecap="round"/><circle cx="104" cy="15" r="3.5" fill="${gr}"/>${head}
${X && X.hover ? '' : D.phoenix ? `<g><ellipse cx="32" cy="72" rx="11" ry="4" fill="none" stroke="#ff7ad8" stroke-width="2"/><ellipse cx="88" cy="72" rx="11" ry="4" fill="none" stroke="#7af0ff" stroke-width="2"/><circle cx="32" cy="70" r="4" fill="#fff"/><circle cx="88" cy="70" r="4" fill="#fff"/></g>` : `${[32, 88].map(x => `<circle cx="${x}" cy="70" r="10" fill="#2a2730"/>${X && X.rimc ? `<circle cx="${x}" cy="70" r="7" fill="${X.rimc}"/>` : ''}<circle cx="${x}" cy="70" r="4.5" fill="${X && X.hub || (D.rims ? tr : '#fff')}"/>`).join('')}`}
<path d="M14 40l4-4M10 52h6M16 62l4 2" stroke="url(#${id})" stroke-width="3" stroke-linecap="round"/></svg>`;
}
export const SCOOTER_SVG = scooterSvg(1);
