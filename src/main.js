import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { preloadArt, loadSkies, skyEnv, skiesIn } from './art.js';
import { makeTopbar } from './topbar.js';
import { drawLayers, drawRoute, findRoute, routeBlock, drawPic, drawPins, drawBadge, landmark, MAP_PAD } from './mapdraw.js';
import { THREE, CTX, api, PI, V3, clamp, ease, esc, mkRng, fx, dispose, softTex } from './core.js';
import { memoryPuzzle } from './memory.js';
import { gearPuzzle } from './gears.js';
import { closeUp } from './closeup.js';
import { MIDI } from './radio.js';
import { A, audioInit, unlockAudio, trackState, trackSeek, setVol, playSong, startAmb, stopAmb, sfx, setWeather } from './audio.js';
import { condAt, updateWeather, condLabel } from './weather.js';
import { SNOWU, FADEU, trackFeet, trackRide, onWater } from './snow.js';
import { holdTreat, setLeft, eatPose, eatEnd, eatFx, BITES, EAT_T } from './eat.js';
import { initMini, GAMES } from './mini.js';
import { guide, hideGuide, chipIcon } from './guide.js';
import { autoWalker } from './autowalk.js';
import { makePace } from './pace.js';
import { sunSetup, sunFollow, thinCasters, updateShadows, kartLight, hideShadows, watchSpeed, shadowState } from './shadow.js';
import { POEMS, QITEM, QICON, QUEST_FISH, questModel } from './quest.js';
import * as P from './tex.js';
import { DIFF, MISSIONS, ITEMS, itemModel, buildMissionRoom, hintFor, roomsFor, memRooms, PUZZLES, removeIt, refreshCol, light, anim, morseAt, warmRoom } from './rooms.js';
import { connectSupabase, cleanWorld, ahead, LEAD } from './net.js';
import { cleanLook, packLook, OPTS, TOP_COLS } from './avatar.js';
import { SLOTS, SLOT_KEYS, itemId, itemOf, RIDE_IDS, ITEMS as WITEMS, SEASONS, seasonOpen } from './wardrobe.js';
import { Particles, trail, T as PT_ } from './sparkle.js';
import { makeScooter, DECK, RIDE_FW, DESIGNS, scooterSvg } from './scooter.js';
import { carPush } from './cars.js';
import { PACKS, openVault, closeVault, vaultOpen, itemThumb, thumbFree, faceThumb, packsHtml, packsClick, ADFREE_PRICE } from './shop.js';
import { rewardedAd, adsWarmUp } from './ads.js';
import { gachaShow } from './gachafx.js';
import { Show, COOLDOWN, holidayAt } from './fireworks.js';
import { ICON } from './icons.js';
import { initCastles } from './castles.js';
import { initPhoto, posePhoto, poseOk } from './photo.js';
import { GACHA_PRICE, TEN, TEN_PRICE, PITY, RANK, TIERS, tierOf, itemPct, sellOf, fmtPct, roll, poolOf } from './gacha.js';
import { joinLobby, joinParty, newPartyId, PARTY_MAX, loadFriends, findPlayer, sendRequest, acceptRequest, removeFriendship, giftsFor, sendGiftRow, openGifts, fishGifts, openFishGift, sentTo, ownedBy, namesOf, isTester, topPlayers, kartTop, aheadOf, LB_TOP, startCheckout, myPurchases, collectPurchase, guardAccount } from './social.js';
import { cleanKr, bestKr } from './kartboard.js';
import { clock as raceClock } from './race.js';
import { isBlocked, blockedList, blocksFor, block, unblock, heard, saidBy, mild, nameOK, deleteAccount, forget } from './safety.js';
import { PLAY, playPays, playPrices, playBuy, playFinish, backButton } from './android.js';
import { sb, initSupa, pwChecks, pwOK, emailOK, IGN_RE, signUp, signIn, signInWith, linkWith, myLogins, dropEmpty, loginProviders, signOut, signOutHere, sendFeedback, sendReset, setPassword, currentSession, getProfile, ignTaken, createProfile, updateProfile } from './supa.js';
import { ZONES, buildZone, blockedW, makeAvatar, SHIRTS, randomLook, updateNPCs, npcTalk, ROADS, routeTo } from './world.js';
import { rideNow } from './coastpath.js';
import * as WORLD from './world.js';
import { angN } from './ang.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(pointer: coarse)').matches;
const fmt = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/* ================= ranks + save ================= */
const RANKS = [[0, 'New Recruit'], [10, 'Lock Picker'], [20, 'Clue Hunter'], [30, 'Code Cracker'], [40, 'Puzzle Smith'], [50, 'Escape Artist'], [60, 'Shadow Walker'], [70, 'Vault Breaker'], [80, 'Mind Bender'], [90, 'Master of Keys'], [100, 'Legend of the Locks'], [150, 'Lion City Legend'], [200, 'Marina Mastermind'], [300, 'Eternal Escapist']];
const rankOf = t => { let i = 0; RANKS.forEach((r, j) => { if (t >= r[0]) i = j; }); return i; };
const TIER = i => i === 0 ? ['#7d8c86', '#55625d'] : i <= 3 ? ['#d08a4a', '#8a5426'] : i <= 6 ? ['#d7dee4', '#8c99a4'] : i <= 9 ? ['#f2c04a', '#a87612'] : i <= 10 ? ['#8ff0ff', '#3a9fc0'] : ['#e7a8ff', '#8a3ac0'];
function badge(i) {
  const [a, b] = TIER(i), stars = i === 0 ? 0 : i >= 10 ? i - 9 : ((i - 1) % 3) + 1;
  return `<svg class="badge" viewBox="0 0 100 116" aria-hidden="true"><path d="M50 4 92 20v36c0 28-19 46-42 56C27 102 8 84 8 56V20z" fill="${b}"/><path d="M50 11 85 25v31c0 24-16 40-35 49C31 96 15 80 15 56V25z" fill="${a}"/><path d="M50 11 85 25v31c0 24-16 40-35 49z" fill="#fff" opacity=".12"/>
  <circle cx="50" cy="50" r="22" fill="#fff" opacity=".45"/><g fill="${b}"><ellipse cx="50" cy="58" rx="10.5" ry="9"/><ellipse cx="36.5" cy="45" rx="4.6" ry="5.8"/><ellipse cx="45" cy="37.5" rx="4.6" ry="5.8"/><ellipse cx="55" cy="37.5" rx="4.6" ry="5.8"/><ellipse cx="63.5" cy="45" rx="4.6" ry="5.8"/></g>
  ${Array.from({ length: stars }, (_, k) => `<path transform="translate(${50 + (k - (stars - 1) / 2) * 13} 84) scale(.5)" d="M0-10 3 -3 10-3 4 2 6 9 0 5-6 9-4 2-10-3-3-3z" fill="${b}"/>`).join('')}</svg>`;
}
// the reward icon: a chubby golden fish (c tints the bubble behind it)
const coinSvg = (c = '#ffd76a', cls = 'coin') => `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="${c}" fill-opacity=".28"/><path d="M11 20C7 14 4 11.5 2 11.5c1.6 5 1.6 12 0 17 2 0 5-2.5 9-8.5z" fill="#ffd35a" stroke="#d98a0b" stroke-width="1.2" stroke-linejoin="round"/><path d="M16 12.5c2-5 8-6 11-1.5z" fill="#ffd35a" stroke="#d98a0b" stroke-width="1.1" stroke-linejoin="round"/><path d="M9 20c3-8 14-11 24-6 3 1.5 4.5 4 4.5 6s-1.5 4.5-4.5 6c-10 5-21 2-24-6z" fill="#ffc23a" stroke="#d98a0b" stroke-width="1.3"/><path d="M13 23.5c5 4.5 14 4.5 20 .5" fill="none" stroke="#fff1b8" stroke-width="2.2" stroke-linecap="round"/><path d="M18.5 15.5q2.6 4.5 0 9M22.5 14.6q2.8 5.4 0 10.8" fill="none" stroke="#e99d12" stroke-width="1.2" stroke-linecap="round"/><circle cx="29.5" cy="18.2" r="2.9" fill="#2a1e26"/><circle cx="30.5" cy="17.1" r="1.05" fill="#fff"/><ellipse cx="30.4" cy="23" rx="2" ry="1.1" fill="#ff8fa8" opacity=".85"/><path d="M34.6 21.2q1.2 1 2.2 0" fill="none" stroke="#9a4a1a" stroke-width="1" stroke-linecap="round"/><path d="M33 6.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" fill="#fff" opacity=".9"/></svg>`;

const KEY = 'lockedin.v3';
const newPage = () => ({ title: '', text: '', ink: '#3d3d3d', draw: '', made: Date.now(), edited: Date.now() });
let S = { name: '', look: 0, tokens: 0, ms: {}, pages: [], pg: 0, vol: { music: .55, sfx: .8 }, sens: 1, muted: false, q: TOUCH ? 'mid' : 'high', help: {}, rank: 0, zone: 'gardens', run: null, world: 'public' };
try {
  const d = JSON.parse(localStorage.getItem(KEY));
  if (d) S = Object.assign(S, d);
  else { const o = JSON.parse(localStorage.getItem('lockedin.v2')); if (o) { S.name = o.name || ''; S.pages = o.pages || []; S.pg = o.pg || 0; S.tokens = o.tokens || 0; S.vol = o.vol || S.vol; S.muted = !!o.muted; S.q = o.q || S.q; S.rank = rankOf(S.tokens); } }
} catch (e) { }
if (!S.pages.length) S.pages = [newPage()];
if (S.pg >= S.pages.length) S.pg = 0;
if (typeof S.help !== 'object' || !S.help) S.help = {};
if (!ZONES[S.zone]) S.zone = 'gardens';
// the snowman's quest and the pocket that carries its item
const cleanPocket = a => Array.isArray(a) ? [...new Set(a.filter(k => QITEM[k]))].slice(0, 8) : [];
const cleanQuest = q => q && typeof q === 'object' && QITEM[q.k] ? { k: q.k, party: typeof q.party === 'string' ? q.party.slice(0, 64) : null } : null;
S.pocket = cleanPocket(S.pocket); S.quest = cleanQuest(S.quest);
try { const w = new URLSearchParams(location.search).get('world'); if (w) S.world = cleanWorld(w); } catch (e) { }
S.world = cleanWorld(S.world);
// Wonder Vault: items bought (ids like 'pc3') and lifetime fish (rank never drops when you spend)
// the day (like 2026-12-24) something was last done; anything else, like the old one-time share mark, counts as never
// fish already given for cleared rooms today: { d: day, m: { mission: [which rooms, as bits, fish] } }
const cleanRf = v => { const o = { d: cleanDay(v && v.d), m: {} }; if (o.d && v.m && typeof v.m === 'object') for (const k in MISSIONS) { const a = v.m[k]; if (Array.isArray(a)) o.m[k] = [clamp(a[0] | 0, 0, 511), clamp(a[1] | 0, 0, 40)]; } return o; };
const cleanDay = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';
const cleanOwn = v => Array.isArray(v) ? [...new Set(v.filter(id => typeof id === 'string' && itemOf(id)).map(id => itemOf(id).id))] : [];
// golden fish earned in total (sets the rank title). Spending never lowers it, and selling spares or buying fish never raises it.
// Only very old saves that never counted it start from the fish they hold.
S.own = cleanOwn(S.own); S.earned = S.earned > 0 ? S.earned | 0 : S.tokens | 0;
const lifetime = () => S.earned | 0;
// ---- escape-room stars, best ever per room: ★ escaped, ★ beat the expected time, ★ no hints used ----
// kept as bits in S.ms[id].sb (1 escaped, 2 fast, 4 no hints); saves from before stars count what the best time shows
const STAR_MAX = 3;
const expMin = d => d.par || d.parRoom * d.rooms[0];
function starBits(id, st) {
  const m = MISSIONS[id]; if (!m || !st || !(st.clears > 0)) return 0;
  if (Number.isInteger(st.sb)) return (st.sb & 7) | 1;
  return 1 | (Number.isFinite(st.best) && st.best <= expMin(DIFF[m.diff]) ? 2 : 0);
}
const starsOf = (id, st) => { const b = starBits(id, st); return (b & 1) + (b >> 1 & 1) + (b >> 2 & 1); };
const starTotal = ms => Object.keys(MISSIONS).reduce((a, id) => a + starsOf(id, ms && ms[id]), 0);
const roomsCleared = ms => Object.keys(MISSIONS).filter(id => starBits(id, ms && ms[id])).length;
function starHelp(id) {
  const b = starBits(id, S.ms[id]), d = DIFF[MISSIONS[id].diff];
  return !(b & 2) ? `Next star: beat ${d.par ? fmt(d.par) : `${fmt(d.parRoom)} per room`}` : !(b & 4) ? 'Next star: escape with no hints' : '';
}
const STAR_ALL = () => Object.keys(MISSIONS).length * STAR_MAX;
const starRow = (n, cls = 'stars') => `<span class="${cls}" aria-label="${n} of ${STAR_MAX} stars">${'★'.repeat(n)}<i>${'★'.repeat(STAR_MAX - n)}</i></span>`;
// daily-reward items you can use for 30 days: S.temp = { itemId: expiry time in ms }
const DAY_MS = 864e5, TEMP_DAYS = 30;
const cleanTemp = o => { const r = {}, now = Date.now(); if (o && typeof o === 'object') for (const [id, t] of Object.entries(o)) { const it = itemOf(id); if (it && Number.isFinite(+t) && +t > now - 60 * DAY_MS) r[it.id] = Math.min(+t, now + (TEMP_DAYS + 1) * DAY_MS); } return r; };
S.temp = cleanTemp(S.temp);
const forever = id => S.own.includes(id);
const GCH = { show: null, pics: {} }; // the Kitty Gacha show while it is on screen
// Kitty Gacha spares: extra copies won from the vending machines, S.dup = { itemId: how many extra }
const cleanDup = o => { const r = {}; if (o && typeof o === 'object') for (const [id, n] of Object.entries(o)) { const it = itemOf(id); if (it && (n | 0) > 0) r[it.id] = Math.min(999, n | 0); } return r; };
// a spare with no 'real' copy (it was given away) becomes the real one
const fixDup = () => { for (const id of Object.keys(S.dup)) if (!S.own.includes(id)) { S.own.push(id); delete S.temp[id]; if (!--S.dup[id]) delete S.dup[id]; } };
S.dup = cleanDup(S.dup); fixDup();
// Kitty Gacha guarantee: spins since the last Mythic (a Mythic prize is certain on spin PITY)
const cleanPity = v => Math.min(PITY - 1, Math.max(0, v | 0)); S.pity = cleanPity(S.pity);
const tempLeft = id => forever(id) ? 0 : Math.max(0, (S.temp[id] || 0) - Date.now()); // ms left on a 30-day item
const owns = id => forever(id) || tempLeft(id) > 0;
// daily login reward: S.daily = { n: days claimed this week (0..7), last: 'YYYY-MM-DD' of the last claim }
const cleanDaily = d => ({ n: Math.min(7, Math.max(0, (d && d.n) | 0)), last: d && /^\d{4}-\d{2}-\d{2}$/.test(d.last) ? d.last : '' });
S.daily = cleanDaily(S.daily);
const ownsRide = () => RIDE_IDS.some(owns);
const VAULT_RIDES = RIDE_IDS.filter(id => !itemOf(id).gacha), GACHA_RIDES = RIDE_IDS.filter(id => itemOf(id).pool);
// which scooter you ride: the one you last picked, else the first one you own (0 = none)
const rideN = () => { const id = owns(S.ride) ? S.ride : RIDE_IDS.find(owns); return id ? +id.slice(2) : 0; };
// premium pieces only show if this player owns them
const ownedOnly = l => { for (const k of SLOT_KEYS) if (l[k] && !owns(itemId(k, l[k]))) l[k] = 0; return l; };
if (!S.lk) { S.lk = Object.assign({}, cleanLook({}), { tc: (S.look | 0) % 10 }); S.kitty = 1; } S.lk = cleanLook(S.lk);
// characters made before the plush kitties get one makeover prompt; their name, fish and progress stay as they are
const KITTY = l => Object.assign(cleanLook(l), { kitty: 1 });
const needsMakeover = () => online() ? !(AUTH.profile.look && AUTH.profile.look.kitty) : !S.kitty;
const NETCFG = (window.LOCKEDIN_CONFIG && /^https:\/\/[a-z0-9.-]+$/i.test(String(window.LOCKEDIN_CONFIG.supabaseUrl || '').replace(/\/$/, '')) && window.LOCKEDIN_CONFIG.supabaseKey) ? { supabaseUrl: String(window.LOCKEDIN_CONFIG.supabaseUrl).replace(/\/$/, ''), supabaseKey: String(window.LOCKEDIN_CONFIG.supabaseKey) } : null;
const saveNow = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
addEventListener('pagehide', saveNow); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); else PACE.pause(2); });
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }, 250); };
// graphics settings. dpr: how sharp, lod: how soon kitties far away lose their fur, cull: how far things are drawn, wx: rain and snow,
// full: other players drawn with fur, crowd: most players drawn at once, fur: layers in your own coat, sh: 0 real sun shadows, 1 kitty shadows only, 2 just a soft spot under the paws
const GQ = {
  fast: { dpr: 1, lod: 3.2, cull: .6, wx: .45, fur: 6, sh: 2, full: 2, crowd: 16, t: 'Lightest picture. The smoothest play and the least work for your phone.' },
  lite: { dpr: 1.25, lod: 1.7, cull: .8, wx: .7, fur: 8, sh: 1, full: 3, crowd: 24, t: 'A simpler picture with light shadows. Easier on the battery.' },
  mid: { dpr: 1.5, lod: 1, cull: 1, wx: 1, fur: 10, sh: 0, full: 4, crowd: 40, t: 'A nice picture with real shadows. Good for most phones.' },
  high: { dpr: 2, lod: 1, cull: 1, wx: 1, fur: 10, sh: 0, full: 12, crowd: 60, t: 'The best picture. Makes your phone work the hardest.' }
};
if (!GQ[S.q]) S.q = 'mid'; // before 3.26 there were two settings, and 'low' looked like Mid does now
const gq = () => GQ[S.q];
A.vol = S.vol; A.muted = S.muted; CTX.q = S.q;

/* ================= renderer ================= */
const cvEl = $('#cv');
let renderer, ENV, scene, camera, glOK = true;
const TESTER = { on: false }; // unlimited Wonder Vault fish: the owner's account, plus anyone in the supabase testers table
const OWNER_IGNS = ['adrex']; // in-game names are unique (ignoring capitals), so only that account matches
const PS = { soft: null, add: null }; // world particles: effect trails + fireworks
const FW = { shows: [], seen: new Set(), mine: null, light: null, coolUntil: 0 };
let GL_LOST = false;
function glLostCard() {
  if (document.getElementById('glLost')) return;
  const el = document.createElement('div'); el.id = 'glLost'; el.setAttribute('role', 'alertdialog');
  el.innerHTML = '<div><b>The city took a little nap</b><p>Your phone paused the 3D graphics to save memory. Your progress is saved.</p><button class="pri">Tap to carry on</button></div>';
  el.querySelector('button').onclick = () => { try { saveNow(); } catch (_) { } location.reload(); };
  document.body.appendChild(el);
}
function initGL() {
  try { renderer = new THREE.WebGLRenderer({ canvas: cvEl, antialias: true, powerPreference: 'high-performance' }); } catch (e) { glOK = false; return; }
  CTX.renderer = renderer;
  // iPhones can drop the 3D graphics when the game sits in the background or memory runs low: save, and offer a one-tap restart
  cvEl.addEventListener('webglcontextlost', e => { e.preventDefault(); GL_LOST = true; try { saveNow(); } catch (_) { } glLostCard(); });
  cvEl.addEventListener('webglcontextrestored', () => { try { saveNow(); } catch (_) { } location.reload(); });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.debug.checkShaderErrors = false; // (asking each program for its messages makes the phone wait for it)
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  camera = new THREE.PerspectiveCamera(70, 16 / 9, .1, 1000); camera.rotation.order = 'YXZ'; camera.layers.enable(1);
  const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); preloadArt(); loadSkies(renderer);
  scene = new THREE.Scene(); scene.add(camera);
  PS.soft = new Particles(9000, false); PS.add = new Particles(6000, true); scene.add(PS.soft.points, PS.add.points);
  FW.light = new THREE.PointLight('#ffffff', 0, 220, 1.3); scene.add(FW.light);
  // no bloom post-effect: it flickered black boxes on Mac Chrome (half-float targets) and phones never used it; the lamps have their own glow sprites
  applyQuality(true);
}
const PACE = makePace(() => resize());
// how sharp the picture is: what the setting allows, a little less while the phone can't keep up (never under 1)
const sharp = () => { const m = Math.min(devicePixelRatio || 1, gq().dpr); return Math.max(Math.min(1, m), m * PACE.k()); };
function applyQuality(first) {
  if (!renderer) return; CTX.q = S.q;
  if (first !== true) PACE.reset(); renderer.setPixelRatio(sharp());
  shadowState.lite = gq().sh > 0; shadowState.off = gq().sh > 1; wxQuality();
  if (WORLD.Z && WORLD.Z.sun) sunSetup(WORLD.Z.sun);
  resize();
}
// how many raindrops and snowflakes to draw
function wxQuality() { const x = WORLD.Z && WORLD.Z.wx; if (x) for (const p of [x.rain, x.snow]) p.geometry.setDrawRange(0, Math.round(p.geometry.attributes.position.count * gq().wx)); }
// a phone held upright sees only a narrow slice: with the same lens everything sweeps past twice as fast as on its side and the kitty (and all that fur) fills
// four times the picture. A wider lens upright keeps the turning calm, shows more of the town and is lighter to draw.
const worldFov = () => { const a = innerWidth / innerHeight; return 65 + 15 * clamp((1 - a) / .45, 0, 1); };
function resize() {
  if (!renderer) return; const w = innerWidth, h = innerHeight, z = resize.z || (resize.z = [0, 0, 0]); PACE.turned(h > w); const pr = sharp(); if (renderer.getPixelRatio() !== pr) renderer.setPixelRatio(pr);
  if (z[0] !== w || z[1] !== h || z[2] !== pr) { z[0] = w; z[1] = h; z[2] = pr; renderer.setSize(w, h, false); } // phones send many resize messages with the same size: making the picture again each time is a hiccup
  camera.aspect = w / h; if (MODE === 'world') camera.fov = worldFov(); camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
const render = () => renderer.render(scene, camera);
let TOPBAR = null; // the strip behind the clock on iPhones

/* ================= modes ================= */
let MODE = 'none'; // 'world' | 'room'
let playing = false; // false while the start card is up
let R = null, MS = null; // room runtime, mission state
const Zr = () => WORLD.Z;

/* ================= input: pointer lock + mouse look ================= */
const keys = {};
let lockOK = !TOUCH && 'requestPointerLock' in cvEl, lockBroken = false, lockFails = 0, lockAt = 0, lockTry = 0, lockFailed = -1;
const locked = () => document.pointerLockElement === cvEl;
// Chrome refuses a grab that comes within ~1s of pressing Esc: that's not "broken", just try again on the next click
function lockFail() { if (lockFailed === lockTry) return; lockFailed = lockTry; if (++lockFails >= 3) lockBroken = true; updLockMsg(); } // the promise and the event both report one refusal: count it once
function wantLock() {
  if (!lockOK || lockBroken || MODE === 'mini' || locked() || overlayOpen() || !document.hasFocus()) return;
  const now = performance.now(); if (now - lockAt < 250) return; lockAt = now; lockTry++;
  try { const p = cvEl.requestPointerLock(); if (p && p.catch) p.catch(lockFail); } catch (e) { lockFail(); }
}
function freeLock() { if (locked()) document.exitPointerLock(); }
document.addEventListener('pointerlockchange', () => { if (locked()) lockFails = 0; updLockMsg(); });
document.addEventListener('pointerlockerror', lockFail);
function updLockMsg() { $('#lockMsg').hidden = !(playing && lockOK && !lockBroken && !locked() && !overlayOpen() && !TOUCH && MODE !== 'mini'); $('#lockMsg').textContent = MODE === 'room' ? 'Click to look around · Esc frees the mouse' : 'Click to look around · Esc frees the mouse'; }
const look = { yaw: 0, pitch: 0 };
// a finger moves in little jumps that never line up with the pictures: the turning is spread over the next few pictures, so it glides
const DRG = { x: 0, y: 0 };
function lookTick(dt) { if (!DRG.x && !DRG.y) return; const k = 1 - Math.exp(-dt * 30), x = DRG.x * k, y = DRG.y * k; DRG.x -= x; DRG.y -= y; if (Math.abs(DRG.x) + Math.abs(DRG.y) < 1e-4) DRG.x = DRG.y = 0; if (playing && !overlayOpen()) turn(x, y, 1); }
// Settings, Show speed: how many pictures a second, and how sharp
let fpsT = 0; function fpsShow(now) { const el = $('#fpsB'); if (el.hidden !== !S.fps) el.hidden = !S.fps; if (!S.fps || now - fpsT < 500) return; fpsT = now; el.textContent = `${innerHeight > innerWidth ? 'Upright' : 'Sideways'}: ${PACE.live.fps || '…'} pictures a second · sharpness ${Math.round(PACE.k() * 100)}%`; }
function turn(dx, dy, k) { const s = k * S.sens; if (MODE === 'world') { WP.lookAt = performance.now(); WP.yaw -= dx * s; WP.pitch = clamp(WP.pitch + dy * s, -.55, 1.25); } else if (MODE === 'room') { PL.yaw -= dx * s; PL.pitch = clamp(PL.pitch - dy * s, -1.35, 1.35); } }
document.addEventListener('mousemove', e => {
  if (!playing || overlayOpen()) return;
  if (locked()) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) turn(e.movementX, e.movementY, .0024); }
  else if (lockBroken && e.target === cvEl) turn(e.movementX, e.movementY, .004); // fallback: plain mouse movement turns
  if (e.target === cvEl) { ptr.mx = e.clientX; ptr.my = e.clientY; ptr.mouse = true; }
});
cvEl.addEventListener('mouseleave', () => { ptr.mouse = false; });
cvEl.addEventListener('wheel', e => { if (MODE === 'world') { WP.dist = clamp(WP.dist + Math.sign(e.deltaY) * .6, 2.6, 10); e.preventDefault(); } }, { passive: false });
// touch / pointer
const ptr = { id: null, x: 0, y: 0, sx: 0, sy: 0, t: 0, drag: false, mx: 0, my: 0, mouse: false }, PTRS = new Map();
cvEl.addEventListener('pointerdown', e => {
  audioInit(); if (!playing) return;
  if (e.pointerType === 'mouse') {
    if (e.button !== 0) return;
    if (lockOK && !lockBroken && !locked()) { wantLock(); return; }
    if (locked()) { primary(0, 0); return; }
    // no pointer lock: click acts where the mouse is
    if (MODE === 'room') act(...ndc(e.clientX, e.clientY)); else primary(0, 0);
    return;
  }
  // every finger on the screen is tracked on its own: a thumb resting near the edge (holding the phone) must not
  // stop another finger from swiping to look around
  const now = performance.now(); for (const [k, q] of PTRS) if (now - q.t > 20000 && !q.drag) PTRS.delete(k); // forget fingers whose 'up' never arrived
  PTRS.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), drag: false }); ptr.id = e.pointerId;
  try { cvEl.setPointerCapture(e.pointerId); } catch (_) { }
});
cvEl.addEventListener('pointermove', e => {
  const q = PTRS.get(e.pointerId); if (!q) return;
  const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
  if (!q.drag && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) > 8) q.drag = true;
  if (q.drag) { const u = innerHeight > innerWidth ? .0051 : .006; DRG.x += dx * u; DRG.y += dy * u; } // (upright, everything slides past faster: turn a touch slower)
});
const endPtr = e => { const q = PTRS.get(e.pointerId); if (!q) return; PTRS.delete(e.pointerId); if (!PTRS.size) ptr.id = null; if (q.drag || overlayOpen() || performance.now() - q.t > 500 || !playing) return; if (MODE === 'room') act(...ndc(e.clientX, e.clientY)); else if (MODE === 'world') worldTap(...ndc(e.clientX, e.clientY)); };
const dropPtr = e => { PTRS.delete(e.pointerId); if (!PTRS.size) ptr.id = null; };
cvEl.addEventListener('pointerup', endPtr); cvEl.addEventListener('pointercancel', dropPtr);
cvEl.addEventListener('contextmenu', e => e.preventDefault());
const ndc = (cx, cy) => { const r = cvEl.getBoundingClientRect(); return [(cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1]; };
function primary(nx, ny) { if (MODE === 'world') worldAct(); else if (MODE === 'room') act(nx, ny); }
// on-screen action buttons react on touch-down: phones drop a 'click' when another finger is already on the
// screen (a thumb on the joystick), so a button that waits for 'click' can seem dead while you are moving
function tapBtn(el, fn) {
  let last = 0;
  el.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); last = performance.now(); fn(); });
  el.addEventListener('click', () => { if (performance.now() - last > 600) fn(); }); // keyboard / mouse fallback
  el.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); // fast taps (snowball spam) must never zoom on iPhone
}
// iPhone: no pinch zoom and no double-tap zoom anywhere in the game (text boxes still work)
for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
{ let lastEnd = 0; document.addEventListener('touchend', e => { const now = performance.now(), quick = now - lastEnd < 320; lastEnd = now;
  if (!quick || e.touches.length || e.target.closest('input,textarea,select,[contenteditable]')) return;
  e.preventDefault(); const b = e.target.closest('button,[data-close],a,label,[role=button]'); if (b && !b.disabled) b.click(); }, { passive: false }); }
tapBtn($('#actB'), () => { audioInit(); primary(0, 0); });
tapBtn($('#jumpB'), () => jump()); tapBtn($('#seatB'), () => wheelSeats());
tapBtn($('#sbB'), () => throwSnowball());
tapBtn($('#eatB'), () => eatTreat());
tapBtn($('#prompt'), () => { audioInit(); worldAct(); }); // works with a thumb on the joystick too
// joystick
const JOY = { x: 0, y: 0 };
{ const j = $('#joy'), k = j.querySelector('i'); let id = null;
  const mv = e => { const r = j.getBoundingClientRect(); let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const l = Math.hypot(dx, dy), m = 46; if (l > m) { dx *= m / l; dy *= m / l; } k.style.transform = `translate(${dx}px,${dy}px)`; JOY.x = dx / m; JOY.y = dy / m; };
  j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); mv(e); audioInit(); });
  j.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
  const end = e => { if (e.pointerId !== id) return; id = null; JOY.x = JOY.y = 0; k.style.transform = ''; };
  j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end); j.addEventListener('lostpointercapture', end); // also when the stick is hidden under a thumb: never keep steering by itself
  const let0 = () => { id = null; JOY.x = JOY.y = 0; k.style.transform = ''; }; addEventListener('blur', let0); document.addEventListener('visibilitychange', let0); }
function moveInput() { let f = 0, s = 0; if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1; if (keys.KeyA) s -= 1; if (keys.KeyD) s += 1; f -= JOY.y; s += JOY.x; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } return [f, s]; }
let PH = null, CST = null; // photo mode and the sand castles (made at the end, once everything they use is there)
function overlayOpen() { return !!(PH && PH.on) || !!GCH.show || CLOSE.on || !$('#wv').hidden || !$('#md').hidden || !$('#bigmap').hidden || !$('#nb').hidden || !$('#help').hidden || !$('#start').hidden || $('#fade').classList.contains('on'); }

/* ================= WORLD ================= */
const WP = { pos: new V3(), vy: 0, y: 0, yaw: 0, pitch: .32, ry: 0, dist: 5.2, speed: 0, av: null, near: null, stepAcc: 0, sit: null, hold: null, holdM: null };
let worldLook = null;
function enterZone(id, at) {
  if (!glOK) return; NAV.pt = null; NAV.route = null; NAV.here = false; if (NAV.auto) { AUTO.start(); if (!NAV.to || NAV.to === id) setAuto(false); } if (PH) PH.close();
  if (R) leaveRoomScene();
  if (WORLD.Z) { cullRestore(); scene.remove(WORLD.Z.group); dispose(WORLD.Z.group); }
  clearLabels(); clearPeers(); if (PS.soft) { PS.soft.clear(); PS.add.clear(); } FW.shows = []; if (FW.light) FW.light.intensity = 0;
  const Z = buildZone(id); S.zone = id; save();
  if (CST) { CST.zone(); for (const [k, o] of PEERS) o.saN = 1; }
  scene.add(Z.group); scene.background = null; scene.environment = skyEnv(Z.night ? 'night' : 'day') || ENV; scene.environmentIntensity = Z.night ? .3 : .4;
  scene.fog = new THREE.Fog(Z.fog[0], Z.fog[1], Z.fog[2]); Z.fogObj = scene.fog; WP.sit = null; WP.unsit = null; wxKey = '';
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = Z.night ? .95 : .85; // neutral keeps the pastel colours
  camera.near = .25; camera.far = 1000; camera.fov = worldFov(); camera.updateProjectionMatrix();
  if (typeof at === 'string') { const g = (Z.gates || []).find(q => 'from:' + q.to === at); at = g ? [g.inX, g.inZ, g.yawIn] : null; NAV.armed = false; }
  const sp = at || Z.spawn; WP.pos.set(sp[0], 0, sp[1]); WP.yaw = sp[2]; WP.ry = sp[2] + PI; WP.vy = 0; WP.y = 0; WP.pitch = .3;
  PACE.pause(4); MODE = 'world'; clearSnowballs(); if (!WP.av) rebuildMe(); else scene.add(WP.av.g); WP.av.g.visible = playing; if (RIDE.on && RIDE.sc) scene.add(RIDE.sc.g);
  $('#zname').textContent = ZONES[id].name; $('#zsub').textContent = ZONES[id].sub;
  showHud();
  if (playing) { playSong(S.muted ? null : ZONES[id].song); startAmb(ZONES[id].amb); }
  mpPush(true);
}
function showHud() {
  if (PH && PH.on && MODE !== 'world') PH.close();
  const w = MODE === 'world', mg = MODE === 'mini'; // (a mini game brings its own buttons; the kart also steers with the walking stick)
  $('#whud').hidden = !w || !playing; $('#rhud').hidden = w || mg; $('#thought').hidden = w || mg; $('#cross').hidden = w || mg || !playing; requestAnimationFrame(layoutHud);
  $('#joy').hidden = !TOUCH || !playing || (mg && MINI.kind !== 'kart'); $('#joy').classList.toggle('kart', mg); $('#actB').hidden = !TOUCH || !playing || mg; if (!w) $('#eatB').hidden = true; $('#jumpB').hidden = !TOUCH || !w || !playing; if (!w || !playing) $('#seatB').hidden = true;
  $('#nbBtn').hidden = !playing || mg; $('#setp').hidden = true; $('#tip').hidden = true; $('#hold').hidden = true;
  renderTok(); updLockMsg(); pocketBtn();
}
function jump() { if (MODE !== 'world') return; if (WP.sit && WP.sit.fe) { WP.whV = !WP.whV; sfx.click(); return; } if (WP.sit) return standUp(); if (WP.y <= 0.001) { WP.vy = 6; if (RIDE.on) { miniBurst(WP.pos.x, WP.y + 1, WP.pos.z, 34); sfx.miniPop(); } } }
const camRay = new THREE.Raycaster(); const CAMR = { r: new V3(), o: new V3(), offs: [0, .32, -.32] };
// kitty car horns: loudness by distance (k: 0 = quick toot, 1 = honk honk, 2 = a long one from further back in the jam)
function carHorn(pos, k) {
  if (!playing || MODE !== 'world') return; const d = Math.hypot(pos.x - WP.pos.x, pos.z - WP.pos.z); if (d > 40) return;
  sfx.horn(k, Math.max(.15, 1 - d / 40));
}
// is the city all around us? (walking, or racing a kart on the track beside it)
const inTown = () => MODE === 'world' || (MODE === 'mini' && MINI.town());
// the players on the roller coaster here: [ride number, seat, paws up], see coaster.js
const RIDERS = []; function riders() { RIDERS.length = 0; for (const [key, o] of PEERS) if (o.c && o.m && o.z === S.zone) RIDERS.push({ key, name: o.name, look: o.look, lk: o.lk, c: o.c }); return RIDERS; }
function trackTick(Z, dt, t, own) { if (Z.coaster) Z.coaster.update(dt, t, camera.position, riders(), playing); if (!Z.track) return; own = own && MINI.kind === 'kart'; const l = trackTick.l || (trackTick.l = []); l.length = 0; if (!own) for (const [key, o] of PEERS) if (o.k && o.m && o.z === S.zone) l.push({ key, name: o.name, look: o.look, k: o.k, at: o.kAt }); Z.track.update(dt, t, camera.position, l, own); }
// while you race the city goes on: weather, people, cars, birds
function townTick(dt, t) {
  const Z = WORLD.Z; if (!Z) return; const c = camera.position; Z.px = c.x; Z.pz = c.z; for (const f of Z.upd) f(dt, t); updateNPCs(dt, t, c.x, c.z); ssTick(dt, t); slideRiders(Z);
  if (Z.carTick) { const ppl = CARP || (CARP = []); ppl.length = 0; for (const o of PEERS.values()) if (o.av && o.av.g.visible) ppl.push(o.av.g.position); const nP = ppl.length; for (const n of Z.npcs) ppl.push(n.av.g.position); Z.carTick(dt, t, ppl, nP); }
  trackTick(Z, dt, t, true); if (Z.sky) Z.sky.position.set(c.x, 0, c.z); wxTick(Z, dt); updatePeers(dt);
  lodT += dt; if (lodT > .25) { lodT = 0; lodTick(); thinCasters(Z, c); }
}
function updateWorld(dt, t) {
  const Z = WORLD.Z; if (!Z) return;
  Z.px = WP.pos.x; Z.pz = WP.pos.z;
  for (const f of Z.upd) f(dt, t);
  updateNPCs(dt, t, WP.pos.x, WP.pos.z);
  ssTick(dt, t); slideRiders(Z); trackTick(Z, dt, t, false);
  if (Z.carTick) { const ppl = CARP || (CARP = []); ppl.length = 0; if (playing && MODE === 'world') ppl.push(WP.pos); for (const o of PEERS.values()) if (o.av && o.av.g.visible) ppl.push(o.av.g.position); const nP = ppl.length; for (const n of Z.npcs) ppl.push(n.av.g.position); Z.onHorn = carHorn; Z.onBeep = v => { if (playing && MODE === 'world') sfx.crossBeep(v); }; Z.carTick(dt, t, ppl, nP);
    // a car that bumps into you nudges you out to the side with a little hop, so you can never get stuck inside it
    if (playing && MODE === 'world' && !WP.sit && !WP.slideA && !WP.unsit && carPush(Z, WP.pos, .35, (x, z) => !blockedW(x, z, .35, true))) {
      if (t - (WP.bumpT || 0) > .9) { WP.bumpT = t; if (WP.y < .05) WP.vy = 3.2; if (RIDE.on) RIDE.v = 0; sfx.pomf(); }
    } }
  if (SNOWU.uSnow.value > .3 || Z.sandPrints) for (const n of Z.npcs) { const p = n.av.g.position; if (Math.abs(p.x - camera.position.x) + Math.abs(p.z - camera.position.z) < 40) trackFeet(Z, n, p.x, p.z, 0, true); }
  if (!playing) { // attract mode: slow orbit
    const a = t * .05; camera.position.set(Z.spawn[0] + Math.sin(a) * 38, 14, Z.spawn[1] - 20 + Math.cos(a) * 38); camera.lookAt(Z.spawn[0], 8, Z.spawn[1] - 22);
    wxTick(Z, dt); return;
  }
  // movement
  let [f, s] = overlayOpen() || document.activeElement === $('#chatIn') ? [0, 0] : moveInput();
  if (WP.sit && WP.sit.fe) f = s = 0; // up on the Kitty Wheel: only the Get off button gets you down
  if (WP.sit && (f || s) && !(SG && SG.ph !== 'wait')) standUp(); // walking gets you up off the bench (not in the middle of a see-saw game)
  if (SG && SG.ph !== 'wait') f = s = 0;
  if (WP.slideA) { f = s = 0; }
  // auto walk: the kitty follows the paw prints; the stick or the keys give it back to you at once
  if (NAV.auto && (f || s)) { setAuto(false); if (!NAV.told) { NAV.told = 1; chatSys(`You have the lead now. Tap ${RIDE.on ? 'Auto ride' : 'Auto walk'} to let your kitty go by itself again.`); } }
  const au = NAV.auto ? autoStep(dt) : null;
  const run = au ? au.v > 5 : keys.ShiftLeft || keys.ShiftRight || Math.hypot(JOY.x, JOY.y) > .95;
  // on the scooter you speed up and slow down smoothly instead of starting at full speed
  const want = RIDE.on ? (au ? au.v : f || s ? (run ? 21 : 15) * Math.min(1, Math.hypot(f, s)) : 0) : 0; if (au && RIDE.v > au.v + 1) RIDE.v = Math.max(au.v + 1, RIDE.v - 40 * dt); RIDE.v += (want - RIDE.v) * Math.min(1, dt * (want > RIDE.v ? 2.4 : 3));
  const sp = RIDE.on ? RIDE.v : au ? au.v : run ? 8 : 4.6; const ry0 = WP.ry;
  const fw = new V3(-Math.sin(WP.yaw), 0, -Math.cos(WP.yaw)), rt = new V3(Math.cos(WP.yaw), 0, -Math.sin(WP.yaw));
  const mv = au ? new V3(au.v ? au.x : 0, 0, au.v ? au.z : 0) : new V3().addScaledVector(fw, f).addScaledVector(rt, s);
  let moved = 0;
  // safety net: a kitty standing inside something (a seat, a wall, a prop) glides out to the nearest open spot
  if (MODE === 'world' && !WP.sit && !WP.unsit && !WP.slideA && blockedW(WP.pos.x, WP.pos.z, .35, true)) { WP.stuckT = (WP.stuckT || 0) + dt; if (WP.stuckT > .25) { WP.stuckT = 0; const f = freeNear(WP.pos.x, WP.pos.z, 6); if (f) WP.unsit = { x0: WP.pos.x, z0: WP.pos.z, x1: f[0], z1: f[1], y0: 0, t: 0 }; } } else WP.stuckT = 0;
  if (mv.lengthSq() > .001 && !WP.unsit) {
    const ox = WP.pos.x, oz = WP.pos.z;
    walkStep(WP, mv.x, mv.z, sp * dt, dt);
    moved = Math.hypot(WP.pos.x - ox, WP.pos.z - oz) / dt;
    const ty = Math.atan2(mv.x, mv.z); let dr = angN(ty - WP.ry); WP.ry += dr * Math.min(1, dt * (RIDE.on ? 6 : 10));
  }
  if (au && performance.now() - (WP.lookAt || 0) > 2200) { const back = angN(WP.ry + PI - WP.yaw); if (moved > .5) WP.yaw += back * Math.min(1, dt * 1.9); WP.pitch += (.3 - WP.pitch) * Math.min(1, dt * .8); } // the camera comes round behind the kitty, unless you are looking about
  WP.speed = moved;
  WP.vy -= 16 * dt; WP.y = Math.max(0, WP.y + WP.vy * dt); if (WP.y === 0) WP.vy = 0;
  // sitting down and getting up glide over a moment instead of snapping (with a little hop)
  let seatY = 0, tilt = 0;
  if (WP.slideA) { const r = slideTick(dt); seatY = r.y; tilt = r.tilt; }
  else if (WP.sit) {
    const st = WP.sit, F = WP.sitFrom || { x: st.x, z: st.z, ry: st.ry }; WP.sitT = Math.min(1, (WP.sitT ?? 1) + dt / .45); const k = ease(WP.sitT);
    let sx = st.x, sz = st.z, sy = st.y ?? SEAT_Y; if (st.obj) { st.obj.getWorldPosition(SV); sx = SV.x; sz = SV.z; sy = SV.y - .1; tilt = st.tilt() * k; }
    let fy = 0, fr = F.ry, fx = F.x, fz = F.z; if (F.st) { F.st.obj.getWorldPosition(SV); fx = SV.x; fz = SV.z; fy = SV.y - .1; fr = F.st.ry; } WP.pos.set(fx + (sx - fx) * k, 0, fz + (sz - fz) * k); seatY = fy + (sy - fy) * k + Math.sin(k * PI) * (st.y != null ? .08 : .2);
    WP.ry = fr + (angN(st.ry - fr)) * k; WP.seatY = sy;
  } else if (WP.unsit) {
    const U = WP.unsit; U.t = Math.min(1, U.t + dt / .35); const k = ease(U.t);
    WP.pos.set(U.x0 + (U.x1 - U.x0) * k, 0, U.z0 + (U.z1 - U.z0) * k); seatY = U.y0 * (1 - k) + Math.sin(k * PI) * .12; if (U.t >= 1) WP.unsit = null;
  }
  if (WP.treat && (WP.treatT -= dt) <= 0) dropTreat();
  const flop = PH && PH.on && PH.pose === 'sit' && !WP.sit && !RIDE.on; if (flop) seatY = .09; WP.still = moved || WP.sit || RIDE.on ? 0 : (WP.still || 0) + dt;
  const av = WP.av; av.seated = !!WP.sit || flop; av.ground = flop || !!(WP.sit && WP.sit.y != null); av.lie = !!(WP.sit && WP.sit.lie); av.g.position.set(WP.pos.x, WP.y + seatY + (RIDE.on ? DECK : -wadeY(Z, WP.pos.x, WP.pos.z)), WP.pos.z); av.g.rotation.set(tilt, WP.ry, RIDE.on ? RIDE.lean : 0, 'YXZ');
  if (WP.slideA) { const A = WP.slideA; av.seated = av.ground = A.ph === 'sit' || A.ph === 'slide'; av.anim(A.ph === 'climb' || A.ph === 'walk' || A.ph === 'deck' ? 2.2 : 0, dt, A.ph === 'hop');
    if (A.ph === 'climb') { const c = Math.sin(A.t * 8); av.legL.rotation.x = -.35 - c * .55; av.legR.rotation.x = -.35 + c * .55; }
    if (A.ph === 'slide') { av.armL.rotation.x = av.armR.rotation.x = -2.7; av.armL.rotation.z = .5; av.armR.rotation.z = -.5; } }
  else if (RIDE.on) { av.anim(0, dt, true); av.armL.rotation.x = av.armR.rotation.x = -1.35; av.legL.rotation.x = .12; av.legR.rotation.x = -.2; } else { av.anim(WP.y > 0 ? 0 : moved, dt, WP.y > 0); if (PH && PH.on) { if (!av.lie) posePhoto(av, PH.pose, t); if (PH.pose === 'love') loveFx(av, dt); } else if (CST && !moved && !WP.sit && WP.y <= 0) { if (CST.bld && !CST.bld.away) CST.pose(av, t); else if (CST.ta > 0) CST.joy(av); } }
  eatTick(dt); wheelTick();
  updateRide(dt, t, moved, ((angN(WP.ry - ry0)) / Math.max(dt, .001)) * .1); updateNav(dt, t);
  const snowy = SNOWU.uSnow.value > .3;
  const wet = !WP.sit && onWater(Z, WP.pos.x, WP.pos.z);
  if (moved > .5 && WP.y === 0 && !RIDE.on) { WP.stepAcc += moved * dt; if (WP.stepAcc > (run ? 1.3 : .9)) { WP.stepAcc = 0; wet ? sfx.wade() : snowy ? sfx.crunch() : sfx.step(); } }
  const pr = trackFeet(Z, 'me', WP.pos.x, WP.pos.z, WP.ry, WP.y === 0 && !WP.sit && !RIDE.on && !wet);
  if (pr && PS.soft) (pr === 'sand' ? sandPuff : snowPuff)(WP.pos.x, WP.pos.z, run ? 4 : 2);
  if (RIDE.on && RIDE.sc) { const tr = trackRide(Z, 'me', WP.pos.x, WP.pos.z, WP.ry, RIDE.sc.marks, WP.y < .05 && !wet); // tyre tracks + a little spray off the back wheel
    if (tr && PS.soft && Math.random() < .45) (tr === 'sand' ? sandPuff : snowPuff)(WP.pos.x - Math.sin(WP.ry) * .5, WP.pos.z - Math.cos(WP.ry) * .5, 1); }
  wadeFx(Z, dt, wet, moved, run);
  updateSnowballs(Z, dt, t); rideBtn();
  // camera
  { const want = WP.sit && WP.sit.fe ? seatY - .75 : 0, d = want - (WP.rideY || 0); WP.rideY = Math.abs(d) > 5 || (!want && Math.abs(d) < .01) ? want : (WP.rideY || 0) + d * Math.min(1, dt * 7); } // up with the wheel
  const tgt = new V3(WP.pos.x, WP.y + WP.rideY + (WP.slideY || 0) + (Z.deckY ? Z.deckY(WP.pos.x, WP.pos.z) : 0) + 1.65, WP.pos.z), flY = Z.deckY ? Z.deckY(WP.pos.x, WP.pos.z) : 0; // (flY: a bridge under the paws)
  const dir = new V3(Math.sin(WP.yaw) * Math.cos(WP.pitch), Math.sin(WP.pitch), Math.cos(WP.yaw) * Math.cos(WP.pitch));
  let dist = WP.dist;
  if (dir.y < -.05) dist = Math.min(dist, Math.max(1.4, (tgt.y - flY - .35) / -dir.y)); // looking up: come in closer instead of sinking into the ground
  // walls between the kitty and the camera: three side-by-side rays (so grazing a corner doesn't flick it in and out),
  // then glide there instead of jumping: in quickly, back out gently
  let cw = dist; const crt = CAMR.r.set(dir.z, 0, -dir.x).normalize();
  for (const off of CAMR.offs) { CAMR.o.copy(tgt).addScaledVector(crt, off); camRay.set(CAMR.o, dir); camRay.far = dist; const hit = camRay.intersectObjects(Z.camBlock, false)[0]; if (hit) cw = Math.min(cw, Math.max(.8, hit.distance - .3)); }
  // trees and bushes never move the camera: their leaves turn see-through in front of it (FADEU in snow.js)
  if (!(WP.camD > 0) || WP.camZ !== Z) { WP.camD = cw; WP.camZ = Z; }
  WP.camD += (cw - WP.camD) * Math.min(1, dt * (cw < WP.camD ? 20 : 2.5)); dist = WP.camD;
  camera.position.copy(tgt).addScaledVector(dir, dist); if (dir.y > -.05) camera.position.y += clamp(3.4 - dist, 0, 2) * .62; { const lo = .3 + flY; if (camera.position.y < lo) camera.position.y = lo; }
  for (const g of Z.gates || []) if (g.film) { // just stepped out of a portal: its film would be right in front of the camera, so it turns clear
    const c = (camera.position.x - g.x) * g.dx + (camera.position.z - g.z) * g.dz, k = (tgt.x - g.x) * g.dx + (tgt.z - g.z) * g.dz, hide = c > -.7 && k < c && Math.abs(c) < 9 && Math.hypot(tgt.x - g.x, tgt.z - g.z) < 12; g.film.value = hide ? .05 : Math.min(1, g.film.value + dt * 3); }
  camera.lookAt(tgt.x, tgt.y + .1 + Math.max(0, -dir.y - .1) * 4, tgt.z); // looking up: aim above the head so the sky is clear
  // on the Kitty Wheel you look out from the middle of the cabin (Jump, now called View, swaps to the camera outside)
  { const fe = WP.sit && WP.sit.fe, on = fe && !WP.whV ? 1 : 0; WP.whK = fe ? clamp((WP.whK || 0) + (on ? dt : -dt) / .7, 0, 1) : 0; if (!!fe !== !!WP.whB) { WP.whB = !!fe; $('#jumpB').textContent = fe ? 'View' : 'Jump'; }
    { const b = $('#seatB'), h = !(TOUCH && fe && !overlayOpen()); if (b.hidden !== h) b.hidden = h; }
    if (WP.whK > 0) { const k = ease(WP.whK); Z.wheel.eye(fe[0], SV).addScaledVector(dir, .5); camera.position.lerp(SV, k); if (k > .5) camera.lookAt(camera.position.x - dir.x, camera.position.y - dir.y, camera.position.z - dir.z); } Z.eyeUp = fe ? camera.position : null; }
  if (PH && PH.on) photoCam(tgt, dir, dt);
  FADEU.uEye.value.set(tgt.x, tgt.y - .6, tgt.z); FADEU.uFade.value = (WP.sit && WP.sit.fe) || (PH && PH.on && PH.mode === 'view') ? 0 : 1;
  camera.updateMatrixWorld(); sunFollow(Z, WP.pos, camera);
  if (Z.sky) Z.sky.position.set(camera.position.x, 0, camera.position.z);
  wxTick(Z, dt);
  // nearest thing to interact with
  let near = null, nd = 3.4;
  for (const m of Z.missions) { const d = Math.hypot(m.x - WP.pos.x, m.z - WP.pos.z); if (d < nd) { nd = d; near = { kind: 'mission', m }; } }
  for (const sp of Z.spots) { if (sp.off) continue; const d = Math.hypot(sp.x - WP.pos.x, sp.z - WP.pos.z) - (sp.rad || 0); if (d < nd) { nd = d; near = { kind: sp.kind, sp }; } }
  if (WP.slW && (!near || near.kind !== 'slide') && !WP.slideA) WP.slW = 0;
  if (WP.slideA) near = null;
  else if (WP.sit) near = SG && (SG.ph === 'play' || SG.ph === 'ready') ? { kind: 'ssTap' } : { kind: 'stand' };
  else for (const st of Z.seats) { if (st.busy || seatTaken(st)) continue; const d = Math.hypot(st.x + st.fx * .5 - WP.pos.x, st.z + st.fz * .5 - WP.pos.z) - (st.rad || 0); if (d < Math.min(nd, 1.5)) { nd = d; near = { kind: 'seat', st }; } }
  if (!near && CST && !WP.sit && !RIDE.on && !WP.slideA && !WP.unsit && WP.y < .01 && CST.bld && !CST.bld.away) near = { kind: 'pat' };
  if (!near) { nd = 2.8; for (const n of Z.npcs) { const p = n.av.g.position, d = Math.hypot(p.x - WP.pos.x, p.z - WP.pos.z); if (d < nd) { nd = d; near = { kind: 'npc', n }; } } }
  if (!near && CST && !RIDE.on && !WP.treat && !WP.unsit && !WP.slideA && WP.y < .01 && WP.still > .7 && !CST.bld && CST.on(WP.pos.x, WP.pos.z) && CST.canBuild()) near = { kind: 'sand' }; // standing on the beach
  WP.near = near; setPrompt(near);
}
let promptKey = ''; const whQuiet = () => performance.now() - (WP.wh0 || 0) > 7000;
function setPrompt(n) {
  const k = n ? (n.kind === 'mission' ? 'm' + n.m.id : n.kind === 'vault' ? 'vault' : n.kind === 'fw' ? 'fw' + Math.ceil(fwCool()) : n.kind === 'seat' ? 'seat' + (n.st.label || (n.st.swing ? 'sw' : '')) : n.kind === 'stand' ? n.kind + (WP.sit && WP.sit.fe ? (whQuiet() ? 'q' : 'w') : '') : n.kind === 'wheel' ? 'wheel' + (WP.whT ? 1 : 0) + wheelRiders().length + '_' + wheelGate().n : n.kind === 'koi' ? 'koi' + (koiBusy() ? 1 : 0) : n.kind === 'snowman' ? 'sm' + smState() + (S.quest ? S.quest.k : '') : n.kind === 'wish' ? 'wish' : n.kind === 'fish' || n.kind === 'kart' || n.kind === 'coaster' ? n.kind : n.kind === 'ski' ? 'ski' + condAt().winter : n.kind === 'treat' ? 't' + n.sp.item : n.kind === 'cat' ? 'c' + n.sp.name : n.kind === 'gacha' ? 'gacha' : n.kind === 'slide' ? 'slide' + ((slideBy() || {}).name || '') : n.kind === 'ssTap' ? 'ssTap' : n.kind === 'pat' ? 'pat' + CST.bld.c.pats : n.kind === 'sand' ? 'sand' + (WP.still > 7 ? 'q' : '') : 'n' + n.n.name) : '';
  if (k === promptKey) return; promptKey = k; const p = $('#prompt');
  const ab = $('#actB'), word = n ? { mission: 'Enter', vault: 'Shop', fw: 'Launch', npc: 'Talk', seat: 'Sit', stand: WP.sit && WP.sit.fe ? 'Off' : 'Stand', ssTap: 'Tap!', wish: 'Wish', treat: 'Get', cat: 'Pet', fish: 'Play', slide: slideBy() ? 'Wait' : 'Slide', kart: 'Race', coaster: 'Ride', wheel: WP.whT || (n.kind === 'wheel' && wheelGate().n > 3) ? 'Wait' : 'Ride', koi: 'Feed', sand: 'Build', pat: 'Pat!', ski: condAt().winter ? 'Ski' : 'Look', gacha: 'Gacha', snowman: { give: 'Give', take: 'Take out' }[smState()] || 'Talk' }[n.kind] : ''; ab.textContent = word || 'E'; ab.classList.toggle('word', !!word); ab.setAttribute('aria-label', word || 'Interact');
  if (n && (k === 'standq' || k === 'sandq')) { p.hidden = true; placePrompt(); return; } // up on the wheel: the Off button is enough, keep the view clear
  if (!n || overlayOpen()) { p.hidden = true; if (n) promptKey = '-'; placePrompt(); return; } // under a popup: look again once it is closed
  p.hidden = false; setTimeout(placePrompt); $('#pKey').textContent = TOUCH ? 'Tap' : 'E';
  if (n.kind === 'mission') { const m = MISSIONS[n.m.id], d = DIFF[m.diff]; $('#pTxt').textContent = 'Enter the room'; $('#pSub').textContent = `${m.name} · ${d.name} · ${roomRange(d)}`; }
  else if (n.kind === 'vault') { $('#pTxt').textContent = 'Enter the Wonder Vault'; $('#pSub').textContent = 'Premium outfits for golden fish'; }
  else if (n.kind === 'fw') { const c = Math.ceil(fwCool()); $('#pTxt').textContent = c ? `Fireworks recharging… ${c}s` : 'Launch the fireworks!'; $('#pSub').textContent = linked() ? `Everyone in ${ZONES[S.zone].name} will see it` : 'Sign in so other players can see your show'; }
  else if (n.kind === 'seat') { $('#pTxt').textContent = n.st.label || (n.st.swing ? 'Sit on the swing' : 'Sit on the bench'); $('#pSub').textContent = n.st.seesaw ? 'Play the bounce game with a friend' : n.st.lie ? (condAt().night > .5 ? 'Look at the stars' : 'Soak up the sun') : ''; }
  else if (n.kind === 'wish') { $('#pTxt').textContent = 'Make a wish'; $('#pSub').textContent = 'Toss a coin into the fountain'; }
  else if (n.kind === 'treat') { $('#pTxt').textContent = `Get a ${TREAT[n.sp.item][0]}`; $('#pSub').textContent = 'Free for kitties!'; }
  else if (n.kind === 'fish') { $('#pTxt').textContent = 'Shoot the Fish'; $('#pSub').textContent = 'Full marks wins 5 golden fish'; }
  else if (n.kind === 'kart') { $('#pTxt').textContent = 'Kitty Kart'; $('#pSub').textContent = '3 laps, on your own or with friends'; }
  else if (n.kind === 'coaster') { $('#pTxt').textContent = 'Whisker Whoosh'; $('#pSub').textContent = 'Kitty roller coaster, 45 seconds of wheee!'; }
  else if (n.kind === 'wheel') { const r = wheelRiders()[0], g = wheelGate(); $('#pTxt').textContent = g.n > 3 ? 'This cabin is full (4 of 4)' : WP.whT ? 'Your cabin is coming…' : 'Kitty Wheel'; $('#pSub').textContent = g.n > 3 ? 'Please wait for the next one' : g.n ? `${g.who.join(' and ')} ${g.n > 1 ? 'are' : 'is'} in this cabin. ${4 - g.n} seat${g.n < 3 ? 's' : ''} free` : r ? `${r.name} is up there. Sit together!` : 'See the whole of Poppiloo, and the islands too'; }
  else if (n.kind === 'koi') { $('#pTxt').textContent = koiBusy() ? 'Yum yum yum!' : 'Feed the koi'; $('#pSub').textContent = koiBusy() ? '' : 'Throw them a pawful of food'; }
  else if (n.kind === 'ski') { $('#pTxt').textContent = 'Kitty Ski'; $('#pSub').textContent = condAt().winter ? 'The slope is open! Race down with friends' : 'Opens when it snows'; }
  else if (n.kind === 'slide') { const by = slideBy(); if (by) WP.slW = 1; $('#pTxt').textContent = by ? `${by.name} is on the slide` : WP.slW ? 'Your turn!' : 'Climb up the slide'; $('#pSub').textContent = by ? 'One kitty at a time. You are next!' : 'Up the stairs, then wheee all the way down!'; }
  else if (n.kind === 'gacha') { $('#pTxt').textContent = 'Kitty Gacha'; $('#pSub').textContent = `${GACHA_PRICE} golden fish for a surprise prize you can't buy anywhere`; }
  else if (n.kind === 'cat') { $('#pTxt').textContent = `Pet ${n.sp.name}`; $('#pSub').textContent = 'A community cat having a nap'; }
  else if (n.kind === 'sand') { $('#pTxt').textContent = `Build a ${CST.word()}`; $('#pSub').textContent = 'Six to choose from'; }
  else if (n.kind === 'pat') { $('#pTxt').textContent = 'Pat pat pat!'; $('#pSub').textContent = `${CST.bld.c.pats} of 5`; }
  else if (n.kind === 'ssTap') { p.hidden = true; return; }
  else if (n.kind === 'stand' && WP.sit && WP.sit.fe) { $('#pTxt').textContent = 'Get off the wheel'; $('#pSub').textContent = TOUCH ? 'or stay for another turn' : 'or press X to change seats'; }
  else if (n.kind === 'stand') { $('#pTxt').textContent = 'Stand up'; $('#pSub').textContent = 'or just walk away'; }
  else if (n.kind === 'snowman') { const st = smState(), q = S.quest && QITEM[S.quest.k], pty = partyOn();
    $('#pTxt').textContent = { new: 'Talk to the snowman', ask: 'Hear the riddle again', take: `Take the ${q && q.n.toLowerCase()} out of your bag`, give: `Give the ${q && q.n.toLowerCase()} to the snowman` }[st];
    $('#pSub').textContent = st === 'new' ? `He has a riddle${pty ? ' for your party' : ''}` : st === 'ask' ? `Find the ${q.n.toLowerCase()} in ${MISSIONS[q.m].name}` : st === 'take' ? 'Then give it to him' : `+${QUEST_FISH} golden fish${S.quest.party && pty ? ' for everyone in your party' : ''}`; }
  else { $('#pTxt').textContent = `Talk to ${n.n.name}`; $('#pSub').textContent = ''; }
}
function worldAct() {
  if (MODE !== 'world' || !playing || overlayOpen()) return;
  const n = WP.near; if (!n) return;
  if (n.kind === 'mission') openMission(n.m.id);
  else if (n.kind === 'vault') openShop();
  else if (n.kind === 'fw') launchFireworks(n.sp);
  else if (n.kind === 'seat') sitOn(n.st);
  else if (n.kind === 'stand') WP.sit && WP.sit.fe ? wheelOff() : standUp();
  else if (n.kind === 'wheel') wheelAct();
  else if (n.kind === 'koi') feedKoi(n.sp);
  else if (n.kind === 'ssTap') ssTap();
  else if (n.kind === 'sand') { sfx.click(); CST.pick(); }
  else if (n.kind === 'pat') CST.pat();
  else if (n.kind === 'snowman') snowmanAct();
  else if (n.kind === 'wish') makeWish(n.sp);
  else if (n.kind === 'treat') getTreat(n.sp.item);
  else if (n.kind === 'cat') petCat(n.sp);
  else if (n.kind === 'gacha') openGacha();
  else if (GAMES[n.kind]) MINI.card(n.kind);
  else if (n.kind === 'slide') slideGo();
  else { const line = npcTalk(n.n, performance.now() / 1000); sfx.talk(); chatLine(n.n.name, line, 'npc'); }
}
/* ================= the koi in Poppiloo ================= */
const koiBusy = () => { const f = WORLD.Z && WORLD.Z.koiFeed; return !!f && f.t > 3; };
function feedKoi(sp) { const f = WORLD.Z && WORLD.Z.koiFeed; if (!f || f.t > 3) return; const a = Math.atan2(sp.cx - WP.pos.x, sp.cz - WP.pos.z), x = WP.pos.x + Math.sin(a) * 4.6, z = WP.pos.z + Math.cos(a) * 4.6; f.t = 16; f.x = x; f.z = z; WP.ry = a; sfx.click();
  const y0 = (WORLD.Z.deckY ? WORLD.Z.deckY(WP.pos.x, WP.pos.z) : 0) + 1.1; for (let i = 0; i < 16; i++) { const t = .75 + Math.random() * .15, dx = x + (Math.random() - .5) * 2 - WP.pos.x, dz = z + (Math.random() - .5) * 2 - WP.pos.z; PS.soft.emit({ x: WP.pos.x + Math.sin(a) * .4, y: y0, z: WP.pos.z + Math.cos(a) * .4, vx: dx / t, vy: 2.6 + Math.random() * .6, vz: dz / t, color: i % 2 ? [1, .72, .4] : [1, .88, .55], life: t, size: .1, tile: 0, g: 9.8, drag: 0 }); } setTimeout(() => sfx.wade && sfx.wade(), 800); }

/* ================= benches ================= */
const SEAT_Y = .41, SV = new V3();
/* ---------- the playground slide: climb the ladder, sit at the top, slide down the chute ----------
   Everything follows the slide's own shape (Z.slide.h), so the kitty never goes through it. */
// one kitty at a time: from the first stair until they have hopped off at the bottom, everybody else waits
function slideBy() {
  const SL = WORLD.Z && WORLD.Z.slide; if (!SL) return null; const now = performance.now();
  for (const o of PEERS.values()) { if (o.z !== S.zone || o.m) continue; if (o.sl && now - o.slAt < 20000) return o;
    if (o.av && o.av.g.visible && o.av.g.position.y > .3 && !o.fe) { const p = o.av.g.position, [lx, lz] = SL.L(p.x, p.z); if (Math.abs(lx) < SL.CW + .3 && lz > SL.zb && lz < SL.Z1 + .4) return o; } }
  return null;
}
// two pressed at the same moment: whoever was first goes on, the other one steps back down and is next
function slideYield() {
  const A = WP.slideA, SL = WORLD.Z && WORLD.Z.slide; if (!A || !SL || (A.ph !== 'walk' && A.ph !== 'climb')) return;
  for (const o of PEERS.values()) if (o.sl && o.z === S.zone && !o.m && performance.now() - o.slAt < 20000 && (o.sl < A.at || (o.sl === A.at && (o.u || '') < (netId() || '')))) {
    const [x, z] = SL.W(0, SL.zb - .9); WP.unsit = { x0: WP.pos.x, z0: WP.pos.z, x1: x, z1: z, y0: WP.slideY || 0, t: 0 }; WP.slideA = null; WP.slideY = 0; WP.slW = 1; mpPush(true); toast(`${o.name} was first. You are next!`); return; }
}
function slideGo() {
  const by = slideBy(); if (by && !WP.slideA) { sfx.click(); WP.slW = 1; toast(`Please wait, ${by.name} is on the slide`); return; }
  const Z = WORLD.Z, SL = Z && Z.slide; if (!SL || WP.slideA || WP.y > .01) return; WP.slW = 0; if (RIDE.on) setRide(false); if (WP.sit) standUp();
  WP.slideA = { t: 0, ph: 'walk', x0: WP.pos.x, z0: WP.pos.z, ry0: WP.ry, step: 0, at: Math.round(rideNow() * 1000) }; sfx.click(); mpPush(true);
}
function slideTick(dt) {
  slideYield(); if (!WP.slideA) return { y: 0, tilt: 0 };
  const A = WP.slideA, SL = WORLD.Z && WORLD.Z.slide; if (!SL) { WP.slideA = null; WP.slideY = 0; return { y: 0, tilt: 0 }; }
  A.t += dt; const H = SL.H, D = SL.D, sm = k => k * k * (3 - 2 * k), turn = (a, b, k) => a + (angN(b - a)) * k;
  const z0 = SL.zb - .35, z1 = -D + .15;
  // height on the stairs: flat on each tread, a quick smooth step up at each riser
  const stairY = lz => { const f = clamp((lz - SL.zb + .12) / SL.tread, 0, SL.NS + 1), n = Math.floor(f), fr = f - n, up = clamp((fr - .7) / .3, 0, 1); return Math.min(H, SL.rise * (n + sm(up))); };
  const T1 = .5, T2 = T1 + 2.0, T3 = T2 + .55, T4 = T3 + .55, T5 = T4 + 1.45, T6 = T5 + .45;
  let lx = 0, lz = 0, y = 0, tilt = 0, t = A.t; A.lz = null;
  if (t < T1) { A.ph = 'walk'; const k = sm(t / T1), [bx, bz] = SL.W(0, z0); WP.pos.set(A.x0 + (bx - A.x0) * k, 0, A.z0 + (bz - A.z0) * k); WP.ry = turn(A.ry0, SL.ry, k); WP.slideY = 0; return { y: 0, tilt: 0 }; }
  if (t < T2) { A.ph = 'climb'; const k = (t - T1) / (T2 - T1); lz = z0 + (z1 - z0) * k; y = stairY(lz); const st = Math.floor((lz - SL.zb + .12) / SL.tread); if (st > A.step) { A.step = st; sfx.step(); } }
  else if (t < T3) { A.ph = 'deck'; const k = sm((t - T2) / (T3 - T2)); y = H; lz = z1 + (-.3 - z1) * k; }
  else if (t < T4) { A.ph = 'sit'; const k = sm((t - T3) / (T4 - T3)); y = H; lz = -.3 + (SL.Z0 + .2 + .3) * k; if (!A.sat) { A.sat = 1; sfx.pop && sfx.pop(); } }
  else if (t < T5) { A.ph = 'slide'; const k = (t - T4) / (T5 - T4), u = k * k * (1.6 - .6 * k); lz = SL.Z0 + .2 + (SL.Z1 - .35 - SL.Z0 - .2) * u; y = SL.h(lz); tilt = Math.atan2(SL.h(lz - .05) - SL.h(lz + .05), .1); A.lz = lz; if (!A.wh) { A.wh = 1; sfx.whoosh ? sfx.whoosh() : sfx.miniPop && sfx.miniPop(); } }
  else if (t < T6) { A.ph = 'hop'; const k = sm((t - T5) / (T6 - T5)); lz = SL.Z1 - .35 + .95 * k; y = SL.h(SL.Z1) * (1 - k) + Math.sin(k * PI) * .35; }
  else { A.ph = 'done'; const [ex, ez] = SL.W(0, SL.Z1 + .6); WP.pos.set(ex, 0, ez); WP.slideA = null; WP.slideY = 0; WP.vy = 0; WP.y = 0; mpPush(true); sfx.drop && sfx.drop(); return { y: 0, tilt: 0 }; }
  const [wx, wz] = SL.W(lx, lz); WP.pos.set(wx, 0, wz); WP.ry = SL.ry; WP.slideY = y; return { y, tilt };
}
// who is on the chute right now (me and other players), so its LEDs can chase them down
function slideRiders(Z) {
  const SL = Z.slide; if (!SL) return; const R = SL.riders; R.length = 0;
  if (WP.slideA && WP.slideA.lz != null) R.push(WP.slideA.lz);
  for (const o of PEERS.values()) { if (!o.av || !o.av.g.visible) continue; const p = o.av.g.position; if (p.y < .25) continue; const [lx, lz] = SL.L(p.x, p.z); if (Math.abs(lx) < SL.CW + .2 && lz > SL.Z0 + .1 && lz < SL.Z1) R.push(lz); }
}
/* ---------- the see-saw game: two kitties sit facing each other, then tap when the paw is in the green zone.
   It's fast, lasts 10 seconds, and both kitties hop off when it ends. If nobody else comes, a town kitty joins you. ---------- */
let SG = null; const SG_LEN = 10;
$('#ssw').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); ssTap(); });
function ssBuddyLeave() { if (SG && SG.bud) { scene.remove(SG.bud.g); dispose(SG.bud.g); miniBurst(SG.bud.g.position.x, 1.2, SG.bud.g.position.z, 20); SG.bud = null; } }
function ssEnd() { ssBuddyLeave(); SG = null; $('#ssw').hidden = true; }
function ssPeerOn(idx) { for (const o of PEERS.values()) if (o.ss && o.ss[0] === idx && o.z === S.zone && !o.m && o.av && o.av.g.visible) return o; return null; }
function ssUI() {
  const G = SG, w = $('#ssw'); w.hidden = false;
  const fr = G.peer ? G.peer.name : G.bud ? G.budName : '';
  $('#ssTitle').textContent = G.ph === 'wait' ? 'Waiting for a friend…' : G.ph === 'ready' ? (G.t > .9 ? 'Ready…' : 'Go!') : G.ph === 'play' ? `${Math.ceil(G.t)}s` : 'Wheee!';
  $('#ssScore').textContent = G.ph === 'wait' ? 'Ask someone to sit on the other side' : G.ph === 'done' ? `Together ${G.hits + G.opp} bounces · You ${G.hits} · ${fr} ${G.opp}` : `You ${G.hits} · ${fr} ${G.opp}`;
  w.classList.toggle('live', G.ph === 'play'); w.classList.toggle('miss', G.flash < 0); w.classList.toggle('hit', G.flash > 0);
  $('#ssGreen').style.left = (G.g0 * 100) + '%'; $('#ssGreen').style.width = ((G.g1 - G.g0) * 100) + '%'; $('#ssPaw').style.left = (G.mk * 100) + '%';
  $('#ssHint').textContent = G.ph === 'play' || G.ph === 'ready' ? (TOUCH ? 'Tap when the paw is in the green!' : 'Press E or Space when the paw is in the green!') : G.ph === 'wait' ? 'A town kitty will join if nobody comes' : '';
}
function ssNewGreen(G) { const w = Math.max(.11, .2 - G.hits * .008); let c; do { c = w / 2 + Math.random() * (1 - w); } while (Math.abs(c - G.mk) < .25); G.g0 = c - w / 2; G.g1 = c + w / 2; }
function ssPush(SS, idx) { SS.tgt = idx === 0 ? SS.AMP : -SS.AMP; }
function ssTap() {
  const G = SG; if (!G || G.ph !== 'play' || G.cool > 0) return;
  const SS = WORLD.Z.seesaw;
  if (G.mk >= G.g0 && G.mk <= G.g1) { G.hits++; G.flash = .25; G.speed = Math.min(2.7, G.speed + .07); ssPush(SS, G.idx); ssNewGreen(G); sfx.pop(); mpPush(true); }
  else { G.flash = -.3; G.cool = .3; sfx.wrong(); }
}
function ssTick(dt, t) {
  const Z = WORLD.Z, SS = Z && Z.seesaw; if (!SS) { if (SG) ssEnd(); return; }
  // players on the see-saw: other players' bounces push the plank too (so everyone sees the game)
  let busy = !!SG;
  for (const o of PEERS.values()) { if (!o.ss || o.z !== S.zone || o.m) continue; busy = true; if (o.ssLast != null && o.ss[1] > o.ssLast && !(SG && SG.peer === o)) ssPush(SS, o.ss[0]); o.ssLast = o.ss[1]; }
  for (const st of SS.seats) st.busy = !!ssPeerOn(st.idx) || !!(SG && SG.bud && SG.idx !== st.idx);
  const mine = WP.sit && WP.sit.seesaw ? WP.sit : null;
  if (!mine) { if (SG) ssEnd(); }
  else {
    if (!SG) { SG = { idx: mine.idx, ph: 'wait', t: 0, wait: 0, hits: 0, opp: 0, mk: 0, dir: 1, speed: 1.55, g0: .4, g1: .6, flash: 0, cool: 0, peer: null, bud: null, oppLast: 0, ai: .8 }; sfx.click(); }
    const G = SG, other = 1 - G.idx; G.flash += (0 - G.flash) * Math.min(1, dt * 6); G.cool -= dt;
    const pe = ssPeerOn(other);
    if (pe && G.peer !== pe) { ssBuddyLeave(); G.peer = pe; G.oppLast = pe.ss[1]; if (G.ph === 'wait') { G.ph = 'ready'; G.t = 1.6; } }
    if (!pe && G.peer) { G.peer = null; if (G.ph !== 'done') { G.ph = 'done'; G.t = 2.2; } }
    if (G.ph === 'wait') { G.wait += dt; if (G.wait > 6) { const look = randomLook(mkRng((Math.random() * 1e9) >>> 0)); G.bud = makeAvatar(look, { shells: 12, lowShells: 8 }); scene.add(G.bud.g); G.budName = 'Town kitty'; G.ph = 'ready'; G.t = 1.6; sfx.pomf ? sfx.pomf() : sfx.pop(); } }
    else if (G.ph === 'ready') { G.t -= dt; if (G.t <= 0) { G.ph = 'play'; G.t = SG_LEN; ssNewGreen(G); (sfx.chime || sfx.pop)(); } }
    else if (G.ph === 'play') {
      G.t -= dt; G.mk += G.dir * G.speed * dt; if (G.mk > 1) { G.mk = 2 - G.mk; G.dir = -1; } if (G.mk < 0) { G.mk = -G.mk; G.dir = 1; }
      if (G.peer) { const h = G.peer.ss[1]; if (h > G.oppLast) { G.opp += h - G.oppLast; ssPush(SS, other); } G.oppLast = h; }
      else if (G.bud) { G.ai -= dt; if (G.ai <= 0) { G.ai = .55 + Math.random() * .5; if (Math.random() < .72) { G.opp++; ssPush(SS, other); } } }
      if (G.t <= 0) { G.ph = 'done'; G.t = 2.4; sfx.win(); miniBurst(WP.pos.x, 1.6, WP.pos.z, 30); }
    }
    else if (G.ph === 'done') { G.t -= dt; if (G.t <= 0) { standUp(); ssEnd(); } }
    if (SG) { if (SG.bud) { const st = SS.seats[other]; st.obj.getWorldPosition(SV); const b = SG.bud; b.g.position.set(SV.x, SV.y - .1, SV.z); b.g.rotation.set(st.tilt(), st.ry, 0, 'YXZ'); b.seated = true; b.anim(0, dt); }
      ssUI(); }
  }
  // the plank: follows the pushes while anyone is playing, otherwise rocks by itself
  if (busy || mine) { SS.ang += (SS.tgt - SS.ang) * Math.min(1, dt * 7); SS.ctl = SS.ang; } else { SS.ctl = null; SS.tgt = SS.ang = 0; }
}
// another player already sits here (swings, benches): pick the next free seat instead of sitting on top of them
function seatTaken(st) { if (st.fe) { for (const o of PEERS.values()) if (o.fe && o.z === S.zone && !o.m && o.fe[0] === st.fe[0] && o.fe[1] === st.fe[1]) return true; return false; } for (const o of PEERS.values()) { if (!o.si || o.z !== S.zone || o.m || !o.av || !o.av.g.visible) continue; if (Math.hypot(o.tgt.x - st.x, o.tgt.z - st.z) < .55 || Math.hypot(o.av.g.position.x - st.x, o.av.g.position.z - st.z) < .55) return true; } return false; }
function sitOn(st) { if (seatTaken(st)) return; if (WP.y > .01) return; if (RIDE.on) setRide(false); WP.unsit = null; WP.sitFrom = { x: WP.pos.x, z: WP.pos.z, ry: WP.ry }; WP.sitT = 0; WP.sit = st; st.who = 'me'; WP.vy = 0; sfx.click(); mpPush(true); }
// the nearest open spot to (x, z), searched in growing rings (null if none within r)
// one step of walking or riding. Something in the way: slide along it; and something small (a bin, a post, a lamp, a tree trunk, often hidden behind the kitty
// itself): step round it to the nearer side, so you never stop dead without seeing why. A wall or a building straight ahead still stops you
function walkStep(W, mx, mz, d, dt) {
  const P = W.pos, L = Math.hypot(mx, mz); if (L < .001) return; d *= L; const ux = mx / L, uz = mz / L, at = (a, q) => { const c = Math.cos(a), s = Math.sin(a), x = P.x + (ux * c + uz * s) * q, z = P.z + (uz * c - ux * s) * q; if (blockedW(x, z)) return false; P.x = x; P.z = z; return true; };
  if (at(0, d)) { W.slipT = Math.max(0, (W.slipT || 0) - dt); return; } if (!(W.slipT > 0)) W.slip = 0; const s0 = W.slip || 1;
  for (const a of [.26, .52, .78, 1.05, 1.3]) for (const s of [s0, -s0]) { if (W.slip && s !== W.slip && a > .6) continue; if (at(a * s, d * Math.max(.45, Math.cos(a)))) { W.slip = s; W.slipT = .4; return; } }
  if (d > .1 && at(0, .08)) return; const hx = P.x + ux * .4, hz = P.z + uz * .4, far = WORLD.Z.circs.some(c => c.r < 1.3 && (hx - c.x) ** 2 + (hz - c.z) ** 2 < (c.r + .45) ** 2) ? 2.1 : 1.1; // (round things: bushes too; benches and stalls: only near their ends)
  const open = s => { for (let w = .15; w <= far; w += .15) { const x = P.x + uz * s * w, z = P.z - ux * s * w; if (blockedW(x, z)) return 9; if (!blockedW(x + ux * .35, z + uz * .35) && !blockedW(x + ux * .8, z + uz * .8)) return w; } return 9; };
  const a = open(1), b = open(-1); if (Math.min(a, b) > 2) return; const s = W.slip && (W.slip > 0 ? a : b) < 2 ? W.slip : a <= b ? 1 : -1, q = Math.min(d, 5 * dt); for (const k of [1.45, 1.57, 1.75]) if (at(k * s, q)) { W.slip = s; W.slipT = .4; return; }
}
function freeNear(x, z, r = 4) { if (!blockedW(x, z, .35, true)) return [x, z]; for (let d = .25; d <= r; d += .25) { const n = Math.max(8, Math.round(d * 10)); for (let i = 0; i < n; i++) { const a = i / n * PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!blockedW(px, pz, .35, true)) return [px, pz]; } } return null; }
/* ---------- the Kitty Wheel: hop into the cabin at the platform, or join a friend up in the sky ---------- */
function wheelFree(c) { const W = WORLD.Z && WORLD.Z.wheel; return W ? W.seats[c].filter(st => !seatTaken(st)) : []; }
function wheelRiders() { return [...PEERS.values()].filter(o => o.fe && o.z === S.zone && !o.m).sort((a, b) => (inMyParty(b.u) ? 1 : 0) - (inMyParty(a.u) ? 1 : 0)); }
// the cabin at the platform now, and how many are in it
function wheelGate() { const W = WORLD.Z && WORLD.Z.wheel, c = W ? W.atGate() : -1; return { c, n: c < 0 ? 0 : 4 - wheelFree(c).length, who: c < 0 ? [] : wheelRiders().filter(o => o.fe[0] === c).map(o => o.name) }; }
// which free seat to take: friends standing at the gate with me count too, so two who step in at the same moment never pick the same one
function wheelPick(c) { const W = WORLD.Z.wheel, f = wheelFree(c), me = netId(); let r = 0; for (const o of PEERS.values()) if (!o.fe && o.z === S.zone && !o.m && o.u && o.u < me && Math.hypot(o.tgt.x - W.gate[0], o.tgt.z - W.gate[1]) < 5) r++; return f[r % (f.length || 1)]; }
function wheelAct() {
  if (WP.whT) return; const g = wheelGate(); if (g.n) { if (g.n > 3) toast('This cabin is full (4 of 4). Please wait, the next one is coming.', [], 3000); return wheelOn(); } // step in with whoever is in the cabin at the gate
  const rs = wheelRiders(), list = [...new Set(rs.map(o => o.fe[0]))].sort((a, b) => (wheelFree(b).length ? 1 : 0) - (wheelFree(a).length ? 1 : 0)).slice(0, 5); if (!list.length) return wheelOn();
  modal(`<h3>Kitty Wheel</h3><p>Someone is up there already. Sit together?</p><div class="plist">${list.map(c => { const n = wheelFree(c).length; return `<button data-wj="${c}" ${n ? '' : 'disabled'}><span><b>${n ? 'Sit with ' : ''}${esc(rs.filter(p => p.fe[0] === c).map(p => p.name).join(' and '))}</b><br><small>${n ? `${n} free seat${n > 1 ? 's' : ''} in their cabin` : 'All 4 seats are taken'}</small></span><span>${n ? 'Join ›' : 'Full'}</span></button>`; }).join('')}</div><div class="acts"><button class="pri" id="whOwn">Take my own cabin</button></div>`);
  $('#whOwn').onclick = () => { closeModal(); wheelOn(true); }; $$('#mdBody [data-wj]').forEach(b => b.onclick = () => { closeModal(); wheelJoin(+b.dataset.wj); }); }
/* change seats: the cabin from above, two seats on each side */
function wheelSeatName(c, i) { if (WP.sit && WP.sit.fe && WP.sit.fe[0] === c && WP.sit.fe[1] === i) return ['me', 'You']; for (const o of PEERS.values()) if (o.fe && o.z === S.zone && !o.m && o.fe[0] === c && wheelSeatOf(o) === i) return ['on', o.name]; return ['', 'Free']; }
function wheelSeats() { if (!WP.sit || !WP.sit.fe || overlayOpen()) return; sfx.click(); modal('<h3>Change seats</h3><p id="whMsg"></p><div class="whc"></div>'); drawSeats(true); }
function drawSeats(first) {
  const box = $('#mdBody .whc'); if (!box || $('#md').hidden) { WP.whK2 = ''; return; } if (!WP.sit || !WP.sit.fe) return closeModal();
  const c = WP.sit.fe[0], q = [0, 1, 2, 3].map(i => wheelSeatName(c, i)), k = c + JSON.stringify(q); if (!first && k === WP.whK2) return; WP.whK2 = k; const n = q.filter(a => !a[0]).length;
  $('#whMsg').textContent = n ? `Tap a free seat to move there. ${n} of 4 seats ${n > 1 ? 'are' : 'is'} free.` : 'Seats full. All 4 seats in this cabin are taken.';
  box.innerHTML = [2, 3, 0, 1].map(i => `<button data-ws="${i}" class="${q[i][0]}" aria-label="Seat ${i + 1}: ${esc(q[i][1])}">${q[i][0] ? ICON.profile : '<i></i>'}<b>${esc(q[i][1])}</b></button>`).join('') + '<span class="tb"></span>';
  box.querySelectorAll('[data-ws]').forEach(b => b.onclick = () => wheelMove(+b.dataset.ws));
}
function wheelMove(i) {
  const st = WP.sit; if (!st || !st.fe || st.fe[1] === i) return; const c = st.fe[0], who = wheelSeatName(c, i), to = WORLD.Z.wheel.seats[c][i];
  if (who[0] || seatTaken(to)) { return toast(wheelFree(c).length > 1 ? `${esc(who[1])} is sitting there. Pick a free seat.` : 'Seats full. All 4 seats are taken.'); }
  wheelGo(to); closeModal();
}
function wheelGo(to) { const st = WP.sit; st.who = null; WP.sitFrom = { st }; WP.sitT = 0; WP.sit = to; to.who = 'me'; sfx.click(); mpPush(true); }
// where to draw another rider: never inside me or somebody else while the news about seats is still on its way
function wheelSeatOf(o) {
  const c = o.fe[0], used = [0, 0, 0, 0], me = WP.sit && WP.sit.fe && WP.sit.fe[0] === c ? WP.sit.fe[1] : -1; if (me >= 0) used[me] = 1; let late = [];
  for (const q of PEERS.values()) if (q.fe && q.z === S.zone && !q.m && q.fe[0] === c) { if (used[q.fe[1]]) late.push(q); else { used[q.fe[1]] = 1; if (q === o) return q.fe[1]; } }
  for (const q of late) { let i = used.indexOf(0); if (i < 0) i = q.fe[1]; used[i] = 1; if (q === o) return i; } return o.fe[1];
}
function wheelHint() { WP.whV = false; WP.wh0 = performance.now(); if (Math.abs(WP.pitch) > .2) WP.pitch = .08; if (!S.help.wheel) { S.help.wheel = 1; save(); setTimeout(() => { if (WP.sit && WP.sit.fe) toast('Drag to look around. The other places are across the water!'); }, 1500); } }
function wheelOn(own = false) { const W = WORLD.Z && WORLD.Z.wheel; if (!W || WP.sit) return; WP.whOwn = own; WP.whT = performance.now() + 180000; wheelTick(); }
// waiting at the gate for the next cabin with a free seat; and two kitties never keep the same seat
function wheelTick() { const W = WORLD.Z && WORLD.Z.wheel; if (!W) { WP.whT = 0; return; }
  if (WP.whT) { if (WP.sit || WP.unsit || performance.now() > WP.whT || Math.hypot(WP.pos.x - W.gate[0], WP.pos.z - W.gate[1]) > 4) { WP.whT = 0; return; } const c = W.atGate(); if (c < 0 || WP.y > .01) return; const st = (!WP.whOwn || wheelFree(c).length === 4) && wheelPick(c); if (!st) return; WP.whT = 0; sitOn(st); if (WP.sit) wheelHint(); return; }
  if (WP.sit && WP.sit.fe && netId()) for (const o of PEERS.values()) if (o.fe && o.z === S.zone && !o.m && o.u && o.u < netId() && o.fe[0] === WP.sit.fe[0] && o.fe[1] === WP.sit.fe[1]) { const n = wheelFree(o.fe[0])[0]; if (n) wheelGo(n); else { toast('That cabin is full (4 of 4). Please take the next one.'); wheelOff(); } break; }
  if (WP.whK2) drawSeats(); }
function wheelJoin(c) { if (!wheelFree(c).length) return toast('That cabin is full now.'); transition('Kitty Wheel', 'Going up…', () => { if (MODE !== 'world' || WP.sit) return; const st = wheelPick(c); if (!st) return toast('That cabin is full now.'); WP.y = 0; sitOn(st); WP.sitT = 1; WP.camD = 0; wheelHint(); }); }
function wheelOff() { const st = WP.sit, W = WORLD.Z && WORLD.Z.wheel; if (!st || !st.fe || !W || WP.whOff) return; if (Math.abs(W.off(st.fe[0])) < .14) return standUp(); WP.whOff = 1; transition('Kitty Wheel', 'Back on the ground', () => { WP.whOff = 0; if (WP.sit === st) standUp(true); }); }
function standUp(now) { const st = WP.sit; if (!st) return; WP.sit = null; st.who = null;
  if (st.fe) { const g = [st.x, st.z], low = !now && WP.seatY < 6; WP.unsit = low ? { x0: WP.pos.x, z0: WP.pos.z, x1: g[0], z1: g[1], y0: WP.seatY, t: 0 } : null; if (!low) { WP.pos.set(g[0], 0, g[1]); WP.rideY = 0; WP.camD = 0; } WP.y = WP.vy = 0; mpPush(true); return; }
  if (st.off) { const o = st.off.map(([a, b]) => [st.x + a, st.z + b]).find(([a, b]) => !blockedW(a, b)) || freeNear(st.x + st.off[0][0], st.z + st.off[0][1], 6) || [st.x, st.z]; WP.unsit = { x0: WP.pos.x, z0: WP.pos.z, x1: o[0], z1: o[1], y0: WP.seatY * ease(WP.sitT ?? 1), t: 0 }; mpPush(true); return; }
  const d0 = st.y != null ? .55 : .85;
  // step off in front if there's room, else a bit further, to the sides or behind: never stay inside the seat
  let x = st.x + st.fx * d0, z = st.z + st.fz * d0, ok = !blockedW(x, z);
  if (!ok) { const sx = st.fz, sz = -st.fx; for (const [f, s2] of [[1.15, 0], [1.5, 0], [.85, .9], [.85, -.9], [0, 1.25], [0, -1.25], [-.9, 0]]) { const px = st.x + st.fx * f + sx * s2, pz = st.z + st.fz * f + sz * s2; if (!blockedW(px, pz)) { x = px; z = pz; ok = true; break; } } }
  if (!ok) { const f = freeNear(st.x + st.fx * d0, st.z + st.fz * d0); if (f) { [x, z] = f; ok = true; } } WP.unsit = { x0: WP.pos.x, z0: WP.pos.z, x1: ok ? x : WP.pos.x, z1: ok ? z : WP.pos.z, y0: (WP.seatY ?? SEAT_Y) * ease(WP.sitT ?? 1), t: 0 }; mpPush(true); }

/* ================= day, night and weather ================= */
let wxKey = '', wxSnd = '';
const WX_ICON = { day: '☀️', dawn: '🌅', dusk: '🌅', night: '🌙', rain: '🌧️', snow: '❄️' };
/* ================= snow fun: puffs and snowballs ================= */
function snowPuff(x, z, n = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, v = .4 + Math.random() * .6; PS.soft.emit({ x: x + Math.cos(a) * .1, y: .06, z: z + Math.sin(a) * .1, vx: Math.cos(a) * v, vy: .8 + Math.random() * .7, vz: Math.sin(a) * v, color: [.95, .97, 1], life: .5 + Math.random() * .4, size: .1 + Math.random() * .08, tile: 0, g: -3, drag: 2.5 }); } }
/* ================= beach fun: sand puffs, sea splashes and ripples ================= */
function sandPuff(x, z, n = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, v = .3 + Math.random() * .5; PS.soft.emit({ x: x + Math.cos(a) * .1, y: .05, z: z + Math.sin(a) * .1, vx: Math.cos(a) * v, vy: .5 + Math.random() * .5, vz: Math.sin(a) * v, color: [.93, .82, .62], life: .35 + Math.random() * .3, size: .06 + Math.random() * .05, tile: 0, g: 2, drag: 2.5 }); } }
// how high the sea surface sits here: calm and shallow at the edge, deeper a few metres in
function seaY(Z, x, z) { const w = (Z.wet || []).find(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1); if (!w) return 0; return .07 + .14 * clamp(Math.min(x - w[0], w[1] - x, z - w[2], w[3] - z) / 5, 0, 1); }
// sink the kitty a little as it wades out, so the water laps around its legs
function wadeY(Z, x, z) { const k = Z.deckY && Z.deckY(x, z); if (k) return -k; const y = seaY(Z, x, z); return y ? clamp(y * 1.1, 0, .2) : 0; }
function splash(x, z, n = 6, up = 1, vx0 = 0, vz0 = 0) {
  if (!PS.soft || RM) return; const y = seaY(WORLD.Z, x, z) || .08;
  for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, v = (.6 + Math.random() * 1.4) * up; PS.soft.emit({ x: x + Math.cos(a) * .15, y, z: z + Math.sin(a) * .15, vx: Math.cos(a) * v + vx0, vy: (1.6 + Math.random() * 1.8) * up, vz: Math.sin(a) * v + vz0, color: Math.random() < .5 ? [1, 1, 1] : [.78, .92, 1], life: .45 + Math.random() * .4, size: .06 + Math.random() * .07, tile: 0, g: 9, drag: .5 }); }
  // a crown of bigger drops for a big splash
  if (up > 1.2) for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; PS.soft.emit({ x: x + Math.cos(a) * .3, y, z: z + Math.sin(a) * .3, vx: Math.cos(a) * 1.6, vy: 2.4 + Math.random(), vz: Math.sin(a) * 1.6, color: [.92, .97, 1], life: .55, size: .1 + Math.random() * .05, tile: 0, g: 9, drag: .4 }); }
}
// expanding foam rings on the water: a small pool of flat meshes, reused oldest-first
const RIP = { list: [], i: 0, geo: null };
function ripple(x, z, big = 0) {
  if (!RIP.geo) RIP.geo = new THREE.RingGeometry(.86, 1, 40).rotateX(-PI / 2);
  let r = RIP.list[RIP.i];
  if (!r) { r = { m: new THREE.Mesh(RIP.geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })), t: 9 }; r.m.renderOrder = 2; RIP.list[RIP.i] = r; }
  RIP.i = (RIP.i + 1) % 18; if (r.m.parent !== scene) scene.add(r.m);
  r.m.position.set(x, seaY(WORLD.Z, x, z) + .02, z); r.t = 0; r.life = big ? 1.4 : 1; r.r0 = big ? .35 : .2; r.sp = big ? 1.9 : 1.1; r.a = big ? .75 : .55; r.m.visible = true;
}
function updRipples(dt) { for (const r of RIP.list) { if (!r.m.visible) continue; r.t += dt; const k = r.t / r.life; if (k >= 1) { r.m.visible = false; continue; } r.m.scale.setScalar(r.r0 + r.sp * r.t); r.m.material.opacity = r.a * (1 - k) * (1 - k); } }
// my own splashing: every stride while wading, a spray behind the scooter, a big splash when I land a jump in the sea
const WADE = { acc: 0, still: 0, air: false, snd: 0 };
function wadeFx(Z, dt, wet, moved, run) {
  updRipples(dt); const air = WP.y > .001;
  if (wet && WADE.air && !air) { splash(WP.pos.x, WP.pos.z, 28, 1.5); ripple(WP.pos.x, WP.pos.z, 1); ripple(WP.pos.x, WP.pos.z, 0); sfx.wade(1); }
  WADE.air = air; if (!wet || air) { WADE.acc = 0; return; }
  const fx = Math.sin(WP.ry), fz = Math.cos(WP.ry);
  if (RIDE.on && moved > 1.5) { // riding through the shallows: twin spray fans off the wheels and a wake of rings
    if (Math.random() < dt * 30) splash(WP.pos.x - fx * .5, WP.pos.z - fz * .5, 2, .9, -fx * moved * .15, -fz * moved * .15);
    if ((WADE.acc += dt) > .22) { WADE.acc = 0; ripple(WP.pos.x - fx * .5, WP.pos.z - fz * .5, moved > 8 ? 1 : 0); }
    if ((WADE.snd -= dt) <= 0) { WADE.snd = .4; sfx.wade(); }
    return;
  }
  if (moved > .5) { WADE.acc += moved * dt; WADE.still = 0; if (WADE.acc > (run ? .9 : .6)) { WADE.acc = 0; splash(WP.pos.x + fx * .2, WP.pos.z + fz * .2, run ? 7 : 4); ripple(WP.pos.x, WP.pos.z); } }
  else if ((WADE.still += dt) > 1.4) { WADE.still = 0; ripple(WP.pos.x, WP.pos.z); } // standing in the sea: gentle rings as the waves lap
}
function snowSplat(x, y, z) { if (!PS.soft) return; for (let i = 0; i < 16; i++) { const a = Math.random() * PI * 2, u = Math.random(), v = 1.5 + Math.random() * 2.5; PS.soft.emit({ x, y, z, vx: Math.cos(a) * v * (1 - u * .5), vy: 1 + u * 3, vz: Math.sin(a) * v * (1 - u * .5), color: [.96, .98, 1], life: .5 + Math.random() * .5, size: .12 + Math.random() * .12, tile: 0, g: -9, drag: 1.5 }); } }
const SB = { list: [], cool: 0, geo: null, mat: null, wmat: null, said: 0, wsaid: 0, out: [], n: 0, seen: new Set(), hits: 0, ouch: 0, kind: '' };
const WB_SAY = ['Wah, so wet!', 'Oi! My fur!', 'Splash you back ah!', 'Hehe, so shiok!', 'Aiyo, salty water!', 'Cool cool, nice one!'];
const SB_SAY = ['Oi! Got me!', 'Brrr, so cold lah!', 'Wah, you ah! Wait ah…', 'Hehe, snowball fight!', 'Nice shot leh!', 'Aiyo, my fur all wet now.'];
function sbMesh(water) {
  if (!SB.geo) { SB.geo = new THREE.SphereGeometry(.13, 14, 10); SB.mat = new THREE.MeshStandardMaterial({ color: '#f8fbff', roughness: .8, emissive: '#c8d8ff', emissiveIntensity: .15 }); }
  if (water && !SB.wmat) SB.wmat = new THREE.MeshStandardMaterial({ color: '#a8e2ff', roughness: .08, metalness: .1, emissive: '#5fb8ee', emissiveIntensity: .25, transparent: true, opacity: .72 });
  const m = new THREE.Mesh(SB.geo, water ? SB.wmat : SB.mat); m.castShadow = !water; if (water) m.scale.set(1.35, 1.05, 1.35); scene.add(m); return m;
}
// standing (or riding) in the sea at the beach: scoop up water and splash your friends
function inSea() { const Z = WORLD.Z; return !!(Z && Z.wet && !WP.sit && WP.y < .4 && onWater(Z, WP.pos.x, WP.pos.z)); }
function canThrow() { return MODE === 'world' && playing && (inSea() || SNOWU.uSnow.value > .35); }
// a burst of sea spray in the air where a water splash lands
function waterBurst(x, y, z, n = 22) {
  if (!PS.soft || RM) return;
  for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, u = Math.random(), v = 1.2 + Math.random() * 2.6; PS.soft.emit({ x, y, z, vx: Math.cos(a) * v * (1 - u * .5), vy: .6 + u * 3.2, vz: Math.sin(a) * v * (1 - u * .5), color: Math.random() < .5 ? [1, 1, 1] : [.74, .9, 1], life: .45 + Math.random() * .45, size: .06 + Math.random() * .08, tile: 0, g: 9, drag: .6 }); }
}
function throwSnowball() {
  if (!canThrow() || WP.sit || SB.cool > 0) return;
  const water = inSea(); SB.cool = water ? .35 : .45;
  const fx_ = -Math.sin(WP.yaw), fz = -Math.cos(WP.yaw); WP.ry = Math.atan2(fx_, fz);
  const up = clamp(4.2 - WP.pitch * 3, 2.5, 8.5) * (water ? .9 : 1);  // look up to lob it further
  const sp = water ? 10.5 : 12.5, y0 = water ? WP.y + .75 : WP.y + 1.15;
  const b = { m: sbMesh(water), p: new V3(WP.pos.x + fx_ * .45, y0, WP.pos.z + fz * .45), v: new V3(fx_ * sp, up, fz * sp), life: 3, mine: true, water };
  SB.list.push(b);
  if (water) { splash(WP.pos.x + fx_ * .5, WP.pos.z + fz * .5, 16, 1.5, fx_ * 3, fz * 3); ripple(WP.pos.x + fx_ * .5, WP.pos.z + fz * .5); sfx.wade(true); } else sfx.whoosh();
  // tell everyone in the zone: they see the same ball fly and can be hit by it
  const r2 = v => Math.round(v * 100) / 100, now = Date.now();
  SB.out = SB.out.filter(t => now - t[7] < 2500).slice(-3); SB.out.push([TAB + (SB.n++).toString(36), r2(b.p.x), r2(b.p.y), r2(b.p.z), r2(b.v.x), r2(b.v.y), r2(b.v.z), now, water ? 1 : 0]); mpPush(true);
}
function npcThrow(n) {
  const p = n.av.g.position, dx = WP.pos.x - p.x, dz = WP.pos.z - p.z, d = Math.hypot(dx, dz); if (d > 30 || d < .8) return;
  const sp = 9, T = d / sp, vy = (WP.y + .9 - 1.15 + 6 * T * T) / T;
  n.ry = Math.atan2(dx, dz); SB.list.push({ m: sbMesh(), p: new V3(p.x + dx / d * .45, 1.15, p.z + dz / d * .45), v: new V3(dx / d * sp, vy, dz / d * sp), life: 3, mine: false, from: n });
}
function updateSnowballs(Z, dt, t) {
  SB.cool = Math.max(0, SB.cool - dt);
  const b = $('#sbB'), show = canThrow() && !overlayOpen(), kind = show ? (inSea() ? 'w' : 's') : '';
  if (kind !== SB.kind) { SB.kind = kind; b.classList.toggle('water', kind === 'w'); b.setAttribute('aria-label', kind === 'w' ? 'Splash water' : 'Throw a snowball'); }
  if (b.hidden === show) { b.hidden = !show; if (show && kind === 's' && !SB.said) { SB.said = 1; chatSys(TOUCH ? 'The snow is deep enough for snowballs! Tap the snowball button to throw one.' : 'The snow is deep enough for snowballs! Press Q to throw one (look up to throw further).'); } }
  if (show && kind === 'w' && !SB.wsaid) { SB.wsaid = 1; chatSys(TOUCH ? 'You\'re in the sea! Tap the splash button to splash water at your friends.' : 'You\'re in the sea! Press Q to splash water at your friends (look up to splash further).'); }
  for (let i = SB.list.length - 1; i >= 0; i--) {
    const s = SB.list[i]; s.v.y -= 12 * dt; s.p.addScaledVector(s.v, dt); s.life -= dt; s.m.position.copy(s.p);
    if (s.water && PS.soft && !RM && Math.random() < dt * 70) PS.soft.emit({ x: s.p.x, y: s.p.y, z: s.p.z, vx: (Math.random() - .5) * .8, vy: Math.random() * .6, vz: (Math.random() - .5) * .8, color: [.82, .94, 1], life: .35, size: .05 + Math.random() * .04, tile: 0, g: 9, drag: .5 });
    let hit = s.life <= 0 || s.p.y <= .08 || (s.p.y < 2.5 && blockedW(s.p.x, s.p.z, .05));
    if (!hit && s.mine) {
      const say = s.water ? WB_SAY : SB_SAY;
      for (const n of Z.npcs) { const q = n.av.g.position; if (s.p.y < 1.9 && Math.hypot(q.x - s.p.x, q.z - s.p.z) < .55) { hit = true; n.bubble = say[Math.floor(Math.random() * say.length)]; n.bubbleT = t + 4; n.face = t + 2.5; n.wait = Math.max(n.wait, 3); if (!s.water && Math.random() < .6) setTimeout(() => { if (MODE === 'world') npcThrow(n); }, 700 + Math.random() * 600); break; } }
      for (const sp of Z.spots) if (!hit && sp.kind === 'cat' && s.p.y < .8 && Math.hypot(sp.x - s.p.x, sp.z - s.p.z) < .6) { hit = true; sp.cat.pet = 1.4; chatSys(s.water ? `${sp.name} shakes off the water. Pfft! Mrrow!` : `${sp.name} jumps up and shakes the snow off. Mrrow!`); }
      const sm = Z.snowman; if (!hit && sm && sm.g.visible && s.p.y < 2.8 && Math.hypot(sm.x - s.p.x, sm.z - s.p.z) < .9) { hit = true; chatSys('The snowman laughs: “Ho ho, that tickles!”'); }
      for (const o of PEERS.values()) if (!hit && o.av && o.av.g.visible && s.p.y < 1.9 + o.av.g.position.y && Math.hypot(o.av.g.position.x - s.p.x, o.av.g.position.z - s.p.z) < .6) { hit = true; SB.hits++; chatSys(s.water ? `Splash! You got ${o.name} all wet! (score: you hit ${SB.hits}, got hit ${SB.ouch})` : `Direct hit on ${o.name}! (score: you hit ${SB.hits}, got hit ${SB.ouch})`); }
    } else if (!hit && !s.mine && s.p.y < 1.9 + WP.y && s.p.y > WP.y - .1 && Math.hypot(WP.pos.x - s.p.x, WP.pos.z - s.p.z) < .55) {
      hit = true; SB.ouch++; splatScreen(s.water);
      chatSys(s.water ? `${s.from.name} splashed you! So wet! (score: you hit ${SB.hits}, got hit ${SB.ouch})` : s.remote ? `${s.from.name} got you with a snowball! (score: you hit ${SB.hits}, got hit ${SB.ouch})` : `${s.from.name} got you back! Snowball fight!`);
    }
    if (hit) {
      if (s.water) { const sy = seaY(Z, s.p.x, s.p.z); if (sy && s.p.y < .5) { splash(s.p.x, s.p.z, 10, 1.4); ripple(s.p.x, s.p.z, 1); } else waterBurst(s.p.x, Math.max(.1, s.p.y), s.p.z); sfx.wade(true); }
      else { snowSplat(s.p.x, Math.max(.1, s.p.y), s.p.z); sfx.pomf(); }
      scene.remove(s.m); SB.list.splice(i, 1);
    }
  }
}
// a peer threw a snowball: replay it here, caught up by however long the message took
function remoteSnowball(o, e) {
  if (!Array.isArray(e) || e.length < 8 || MODE !== 'world' || !playing) return;
  const id = safeStr(e[0], 24), at = fin(e[7], 0, 1e15); if (!id || SB.seen.has(id)) return; SB.seen.add(id); if (SB.seen.size > 300) SB.seen.clear();
  const late = (Date.now() - at) / 1000; if (late < -2 || late > 2.4) return;
  const water = e[8] === 1;
  const b = { m: sbMesh(water), p: new V3(fin(e[1], -500, 500), fin(e[2], 0, 50), fin(e[3], -500, 500)), v: new V3(fin(e[4], -20, 20), fin(e[5], -20, 20), fin(e[6], -20, 20)), life: 3, mine: false, remote: true, from: o, water };
  if (water) { const sx = b.p.x - b.v.x * .04, sz = b.p.z - b.v.z * .04; splash(sx, sz, 8, 1.2, b.v.x * .2, b.v.z * .2); }
  const k = clamp(late, 0, .5); b.p.addScaledVector(b.v, k); b.p.y -= 6 * k * k; b.v.y -= 12 * k; b.life -= k; SB.list.push(b);
}
function splatScreen(water) { const el = $('#splat'); el.classList.remove('on'); el.classList.toggle('water', !!water); void el.offsetWidth; el.style.setProperty('--sx', (20 + Math.random() * 60) + '%'); el.style.setProperty('--sy', (25 + Math.random() * 45) + '%'); el.classList.add('on'); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) { } }
/* ================= the e-scooter ================= */
const RIDE = { on: false, sc: null, fwT: 4, lean: 0, said: 0, v: 0 };
const NAV = { to: null, gate: null, armed: true, pt: null, route: null, auto: false }, AUTO = autoWalker();
function setRide(on, pick) {
  if (on && !ownsRide()) { toast(`E-scooters are in the Wonder Vault, in the <b>Rides</b> tab (5,000 golden fish).`); return; }
  if (pick && owns(pick)) { S.ride = pick; save(); }
  const n = rideN(), swap = on && RIDE.on && RIDE.sc && RIDE.sc.design !== n;
  if (swap) { scene.remove(RIDE.sc.g); RIDE.sc.dispose(); RIDE.sc = null; RIDE.on = false; }
  if (on === RIDE.on) return; if (on && WP.sit) standUp();
  RIDE.on = on; if (!swap) RIDE.v = 0;
  if (on) { if (RIDE.sc && RIDE.sc.design !== n) { RIDE.sc.dispose(); RIDE.sc = null; } if (!RIDE.sc) RIDE.sc = makeScooter(n); scene.add(RIDE.sc.g); sfx.scootOn(); miniBurst(WP.pos.x, WP.y + 1.2, WP.pos.z, 46, RIDE_FW(n));
    RIDE.xmT = DESIGNS[n - 1] && DESIGNS[n - 1].season === 'xmas' ? 40 : 0; if (RIDE.xmT) xmasPop();
    if (!RIDE.said) { RIDE.said = 1; chatSys(TOUCH ? 'Wheee! Ride to the glowing gates at the edge of the map to reach the next place, or open the big map to plan a route.' : 'Wheee! Hold Shift for a boost. Ride to the glowing gates at the edge of the map to reach the next place, or open the big map to plan a route.'); } }
  else { if (RIDE.sc) scene.remove(RIDE.sc.g); sfx.scootOff(); }
  rideBtn(); mpPush(true);
}
// the Christmas Sleigh: a big 'Merry Christmas!' pops up when you hop on, and again now and then while you ride
function xmasPop() {
  const el = document.createElement('div'); el.className = 'xmasPop'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<b>Merry Christmas!</b><span>${'❄️🎄🎁⭐🔔'.match(/\p{Extended_Pictographic}\uFE0F?/gu).map((e, i) => `<i style="--i:${i}">${e}</i>`).join('')}</span>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), 3600);
  if (sfx.chime) sfx.chime(); else if (sfx.pop) sfx.pop();
  miniBurst(WP.pos.x, WP.y + 1.6, WP.pos.z, 40, ['#ff3a3a', '#3fd17a', '#ffd04a', '#ffffff']);
}
function rideBtn() {
  const b = $('#rideB'), has = ownsRide(), show = has && MODE === 'world' && playing && !overlayOpen(); if (b.hidden === show) b.hidden = !show;
  const gb = $('#garB'); if (gb.hidden === has) { gb.hidden = !has; layoutHud(); } if (!$('#garP').hidden && (MODE !== 'world' || !playing || overlayOpen() || !has)) garage(false);
  // the button shows the scooter you'll ride; while riding it turns into a rainbow 'hop off' paw
  const n = rideN(), key = (RIDE.on ? 'on' : 'off') + n;
  if (b.dataset.k !== key) { b.dataset.k = key; b.classList.toggle('on', RIDE.on); b.setAttribute('aria-pressed', RIDE.on); b.setAttribute('aria-label', RIDE.on ? 'Hop off the e-scooter' : `Ride your ${n ? itemOf('rs' + n).name : 'e-scooter'}`); if (n) b.querySelector('.go').innerHTML = scooterSvg(n); if (!$('#garP').hidden) garage(true); }
}
tapBtn($('#rideB'), () => setRide(!RIDE.on));
/* ---------- My rides: the garage pop-up from the HUD (every scooter you own, tap one to ride it) ---------- */
function garage(show = $('#garP').hidden) {
  const P = $('#garP'), B = $('#garB');
  if (!show || MODE !== 'world') { P.hidden = true; B.setAttribute('aria-expanded', 'false'); return; }
  const mine = RIDE_IDS.filter(owns), cur = RIDE.on && RIDE.sc ? 'rs' + RIDE.sc.design : '';
  P.innerHTML = `<div class="garh"><h3>My rides</h3><button class="x" id="garX" aria-label="Close">×</button></div>`
    + (mine.length ? `<div class="garg">${mine.map(id => { const it = itemOf(id), on = id === cur; return `<button class="garc" data-r="${id}" aria-pressed="${on}">${scooterSvg(it.i)}<b>${esc(it.name)}</b><i>${on ? 'Riding · tap to hop off' : 'Tap to ride'}</i>${tempLeft(id) ? `<small class="tmp">${daysTxt(id)}</small>` : ''}</button>`; }).join('')}</div>` : '<p>You have no rides yet.</p>')
    + (cur ? `<button class="ghost light garoff" id="garOff">Hop off</button>` : '')
    + `<p class="garn">${VAULT_RIDES.some(id => !owns(id)) ? `There are ${VAULT_RIDES.length} scooters in the Wonder Vault (the pink dome), in the Rides tab.` : 'You own every scooter in the Wonder Vault!'}${GACHA_RIDES.every(owns) ? '' : ` ${GACHA_RIDES.filter(id => !owns(id)).map(id => esc(itemOf(id).name)).join(', ').replace(/, ([^,]*)$/, ' and $1')} only come${GACHA_RIDES.filter(id => !owns(id)).length > 1 ? '' : 's'} from the Kitty Gacha machines.`}</p>`;
  P.hidden = false; B.setAttribute('aria-expanded', 'true');
  const r = B.getBoundingClientRect(); P.style.top = Math.round(r.bottom + 8) + 'px'; P.style.left = Math.round(clamp(r.left - 20, 10, innerWidth - P.offsetWidth - 10)) + 'px';
  P.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const id = b.dataset.r; if (id === cur) setRide(false); else setRide(true, id); garage(false); });
  $('#garX').onclick = () => garage(false); const off = $('#garOff'); if (off) off.onclick = () => { setRide(false); garage(false); };
}
$('#garB').onclick = () => garage();
document.addEventListener('pointerdown', e => { if ($('#garP').hidden || e.target.closest('#garP,#garB')) return; garage(false); }, { capture: true });
// a little firework: a ring of coloured sparks that bursts and falls
function miniBurst(x, y, z, n = 28, cols = RIDE_FW(1)) {
  if (!PS.add || RM) return; const base = Math.random() * 6;
  for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, u = Math.random() * 2 - 1, r = Math.sqrt(1 - u * u), sp = 2.2 + Math.random() * 1.4; const c = new THREE.Color(cols[(i + (base | 0)) % cols.length]);
    PS.add.emit({ x, y, z, vx: Math.cos(a) * r * sp, vy: u * sp + 1, vz: Math.sin(a) * r * sp, g: 3, drag: 1.6, life: .9 + Math.random() * .5, size: .09 + Math.random() * .07, color: c, tile: i % 3 ? PT_.sparkle : PT_.star, spin: 3, flicker: .4 }); }
}
// the Aurora Phoenix sheds glowing embers from its wing tips (more when it goes fast)
const EMBER = ['#ffd24a', '#ff8a3d', '#ff4fa0', '#b07aff'].map(c => new THREE.Color(c));
function phoenixEmbers(sc, dt, sp) {
  if (!sc.tips || !PS.add || RM || !sc.g.visible) return;
  if (sc.embers) { // premium scooters: their own shower (sakura petals, sunflowers, bubbles, little UFOs...)
    const r = Math.random; let pts = null;
    for (const E of sc.embers) { if (r() > dt * (E.rate + Math.min(14, sp) * .9)) continue; pts = pts || sc.tips();
      for (const p of pts) (E.soft ? PS.soft : PS.add).emit({ x: p.x + (r() - .5) * .3, y: p.y, z: p.z + (r() - .5) * .3, vx: (r() - .5) * .8, vy: E.up ?? -.1, vz: (r() - .5) * .8, g: E.g ?? .35, drag: 1, life: 1.6 + r() * .9, size: E.size * (.7 + r() * .6), color: E.cols[Math.floor(r() * E.cols.length)], tile: PT_[E.tiles[Math.floor(r() * E.tiles.length)]], spin: (r() - .5) * 4, sway: .3, fadeIn: .12, flicker: E.soft ? 0 : .5 }); }
    return;
  }
  if (Math.random() > dt * (5 + Math.min(14, sp) * 1.6)) return;
  for (const p of sc.tips()) PS.add.emit({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - .5) * .7, vy: .3 + Math.random() * .7, vz: (Math.random() - .5) * .7, g: -.4, drag: 1.4, life: .7 + Math.random() * .6, size: .05 + Math.random() * .06, color: EMBER[Math.floor(Math.random() * 4)], tile: Math.random() < .5 ? PT_.sparkle : PT_.star, spin: 3, flicker: .6 });
}
// after moving: put the scooter under the kitty, light it up, trail sparks, pop the odd firework
function updateRide(dt, t, moved, turn) {
  if (!RIDE.on || !RIDE.sc) return;
  const g = RIDE.sc.g; RIDE.lean += (clamp(-turn * .18, -.28, .28) - RIDE.lean) * Math.min(1, dt * 6);
  if (g.parent !== scene) scene.add(g); g.visible = true; // whatever put it away before (a race, a stall, the photo camera): riding means it is there. The photo camera hides it again for a scenery picture
  g.position.set(WP.pos.x, WP.y, WP.pos.z); g.rotation.set(0, WP.ry, RIDE.lean, 'YXZ');
  const col = RIDE.sc.update(dt, t, moved); phoenixEmbers(RIDE.sc, dt, moved);
  if (RIDE.xmT) { RIDE.xmT -= dt; if (RIDE.xmT <= 0) { RIDE.xmT = 45; xmasPop(); }
    // the sleigh leaves a trail of snowflakes and little red, green and gold sparkles
    if (PS.soft && !RM) { RIDE.snow = (RIDE.snow || 0) + dt * (5 + Math.min(14, moved * 1.5)); const sy = { g: { position: g.position, rotation: { y: WP.ry }, visible: true }, fx: ['snow'], speed: moved, fxAcc: { snow: 0 } };
      while (RIDE.snow >= 1) { RIDE.snow -= 1; sy.fxAcc.snow = 1; sy.speed = 0; trail(sy, PS.soft, PS.add, 0, 1.1); } } }
  if (moved > 2.5 && PS.add && !RM) { const n = Math.random() < dt * (8 + moved * 2) ? 2 : 0, bx = WP.pos.x - Math.sin(WP.ry) * .6, bz = WP.pos.z - Math.cos(WP.ry) * .6;
    for (let i = 0; i < n; i++) PS.add.emit({ x: bx + (Math.random() - .5) * .2, y: WP.y + .1, z: bz + (Math.random() - .5) * .2, vx: -Math.sin(WP.ry) * 1.5 + (Math.random() - .5) * 1.5, vy: .8 + Math.random() * 1.2, vz: -Math.cos(WP.ry) * 1.5 + (Math.random() - .5) * 1.5, g: 5, drag: .8, life: .45 + Math.random() * .3, size: .05 + Math.random() * .04, color: col.clone().offsetHSL(Math.random() * .2, 0, 0), tile: PT_.sparkle, spin: 4, flicker: .5 }); }
  // the odd little firework, only while zooming along (never when parked), and a soft pop
  if (moved > 4) RIDE.fwT -= dt;
  if (RIDE.fwT <= 0) { RIDE.fwT = 9 + Math.random() * 6; miniBurst(WP.pos.x - Math.sin(WP.ry) * 1.2, WP.y + 2.4 + Math.random() * .8, WP.pos.z - Math.cos(WP.ry) * 1.2, 22, RIDE_FW(RIDE.sc.design)); sfx.miniPop(.4); }
}
// the next gate to drive to, if a route is set
function navGate() { const Z = WORLD.Z; if (!NAV.to || !Z || !Z.gates) return null; const r = routeTo(S.zone, NAV.to); if (!r || r.length < 2) return null; return Z.gates.find(g => g.to === r[1]) || null; }
function setNav(to) {
  NAV.pt = null; NAV.route = null; setAuto(false);
  NAV.to = to && to !== S.zone ? to : null; navHud();
  if (NAV.to) { const r = routeTo(S.zone, NAV.to); chatSys(`Route to ${ZONES[NAV.to].name}: ${r.map(z => ZONES[z].name).join(' → ')}. Follow the glowing paw prints${ownsRide() ? ' (the scooter is faster!)' : ''}.`); }
}
function navHud() {
  const el = $('#navChip'), g = NAV.pt ? null : navGate(), at = NAV.pt || g, show = !!at && MODE === 'world' && playing;
  if (el.hidden === show) { el.hidden = !show; layoutHud(); } if (!show) return;
  { const w = RIDE.on ? 'ride' : 'walk'; if (el.dataset.w !== w) { el.dataset.w = w; $('#navMe').textContent = "I'll " + w; $('#navAuto').textContent = 'Auto ' + w; } }
  const wt = NAV.auto && AUTO.wait, d = Math.round(Math.hypot(at.x - WP.pos.x, at.z - WP.pos.z)), r = g ? routeTo(S.zone, NAV.to) : null;
  const txt = `<b>${esc(g ? ZONES[NAV.to].name : NAV.pt.name)}</b><small>${wt ? (wt === 'light' ? 'Waiting for the green light' : 'Letting a car go first') : `${r && r.length > 2 ? `via ${esc(ZONES[r[1]].name)} · ` : ''}${d} m`}</small>`; if (el.dataset.t !== txt) { el.dataset.t = txt; $('#navTxt').innerHTML = txt; navBar(); } }
// how far down the route bar reaches, when it is wide enough to cover the middle of the screen
function navBar() { const el = $('#navChip'), r = el.getBoundingClientRect(); NAV.bar = !el.hidden && r.right > innerWidth / 2 - 90 ? (r.bottom + 8) / innerHeight : 0; }
$('#navChip .kit').append(chipIcon());
$('#navX').addEventListener('click', () => { setAuto(false); NAV.to = null; NAV.pt = null; NAV.route = null; navHud(); });
// who walks: you, or the kitty by itself along the paw prints (autowalk.js)
function setAuto(on) {
  if (on && WP.sit && WP.sit.fe) { toast('Get off the Kitty Wheel first, then your kitty can go.', [], 5000); on = false; }
  if (on && !navTarget()) on = false; if (on && WP.sit && !(SG && SG.ph !== 'wait')) standUp(); if (on && !NAV.auto) { AUTO.start(); WP.lookAt = 0; }
  NAV.auto = !!on; $('#navMe').setAttribute('aria-pressed', !on); $('#navAuto').setAttribute('aria-pressed', !!on);
}
tapBtn($('#navMe'), () => setAuto(false)); tapBtn($('#navAuto'), () => { if (!NAV.auto) setAuto(true); });
function autoStep(dt) {
  if (!navTarget() || (WP.sit && WP.sitT >= 1 && !(SG && SG.ph !== 'wait'))) { setAuto(false); return null; } // arrived, or sat down on the way
  if (overlayOpen() || WP.sit || WP.unsit || WP.slideA) return null;
  const pts = navRoute(); if (NAV.route.pts.cut && pts.length > 1) pts.pop(); const r = AUTO.step(WORLD.Z, WP.pos, pts, dt, RIDE.on);
  if (r.round) { const t = navTarget(); NAV.route = { x: t.x, y: t.z, z: WORLD.Z, i: 1, pts: findRoute(WORLD.Z, WP.pos.x, WP.pos.z, t.x, t.z, true) }; }
  if (r.redo) { routeBlock(WORLD.Z, r.redo[0], r.redo[1]); NAV.route = null; }
  if (r.end || r.lost) { const d = Math.hypot(NAV.pt ? NAV.pt.x - WP.pos.x : 99, NAV.pt ? NAV.pt.z - WP.pos.z : 99); if (r.end && d < 9) NAV.here = true; else { setAuto(false); toast("Your kitty can't find a way through here. Please walk this bit yourself.", [], 6000); } return null; }
  return r;
}
function updateNav(dt, t) {
  const Z = WORLD.Z; if (!Z || !Z.gates) return;
  // gates: arriving through one, you have to step away from it before it works again
  let near = 1e9; for (const g of Z.gates) { const d = Math.hypot(g.x - WP.pos.x, g.z - WP.pos.z); near = Math.min(near, d); if (NAV.armed && d < 2.3 && !WP.sit && !overlayOpen()) { useGate(g); return; } }
  if (near > 5) NAV.armed = true;
  // the kitten guide: paw prints along the route, an arrow over your head, a pin at the place (guide.js)
  if (NAV.pt && (NAV.here || Math.hypot(NAV.pt.x - WP.pos.x, NAV.pt.z - WP.pos.z) < (NAV.auto ? 2.2 : 3.5))) { NAV.here = false; setAuto(false); chatSys(`You made it to ${NAV.pt.name}!`); miniBurst(NAV.pt.x, 1.6, NAV.pt.z, 34, ['#ff5fa0', '#ffb3d0', '#ffd84a', '#ffffff']); if (sfx.chime) sfx.chime(); NAV.pt = null; NAV.route = null; }
  const tg = navTarget(); let g = null;
  if (tg) { const pts = navRoute() || [[WP.pos.x, WP.pos.z], [tg.x, tg.z]]; g = { x: tg.x, z: tg.z }; for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - WP.pos.x, pts[i][1] - WP.pos.z) > 3 || i === pts.length - 1) { g = { x: pts[i][0], z: pts[i][1] }; break; } }
  if (tg && MODE === 'world' && playing) {
    const a = guide(scene, camera, Z, { pts: navRoute() || [[WP.pos.x, WP.pos.z], [tg.x, tg.z]], aim: g, at: { x: WP.pos.x, y: WP.y + (RIDE.on ? DECK : 0), z: WP.pos.z }, t, dt, bar: NAV.bar || 0 });
    const deg = Math.round(a * 180 / PI / 4) * 4; if (deg !== NAV.deg) { NAV.deg = deg; $('#navChip .ar').style.transform = `rotate(${deg}deg)`; }
  } else hideGuide();
  navHud();
}
function useGate(g) {
  const from = S.zone, to = g.to; NAV.armed = false; sfx.whoosh();
  transition(ZONES[to].name, `${RIDE.on ? 'Scooting' : 'Walking'} over from ${ZONES[from].name}`, () => { enterZone(to, 'from:' + from); NAV.armed = false;
    if (NAV.to === to) { chatSys(`You made it to ${ZONES[to].name}!`); NAV.to = null; } navHud(); });
}
function clearSnowballs() { hideShadows(); for (const s of SB.list) scene.remove(s.m); SB.list.length = 0; $('#sbB').hidden = true; $('#rideB').hidden = true; hideGuide(); $('#navChip').hidden = true; if (RIDE.sc && MODE !== 'world') scene.remove(RIDE.sc.g); }

let wxBow = 0;
function wxTick(Z, dt) {
  const r = updateWeather(Z, dt, camera); if (!r) return; const c = r.c;
  renderer.toneMappingExposure = r.exp; scene.environmentIntensity = .1 + .3 * c.light;
  const sk = skyEnv(c.phase === 'night' ? 'night' : c.phase === 'day' ? 'day' : 'sunset'); if (sk && inTown()) scene.environment = sk; // the real sky Blender rendered lights the town
  const k = condLabel(c); if (k !== wxKey) { const was = wxKey; wxKey = k; $('#wxIc').textContent = WX_ICON[c.winter ? 'snow' : c.rain > .3 ? 'rain' : c.phase]; $('#wxB').setAttribute('aria-label', 'Weather: ' + k); $('#wxB').title = k; $('#wxTxt').textContent = k;
    if (was && playing && MODE === 'world') { if (c.winter && !was.startsWith('Winter')) chatSys('It started snowing! A snowman has appeared, and the Kitty Ski slope is open.'); else if (c.rain > .3 && !was.startsWith('Rain')) chatSys('It started to rain.'); } }
  if (c.bow > .35 && !wxBow && playing && MODE === 'world') chatSys('The rain has stopped and the sun is out. Look up: a rainbow!'); if (c.bow > .35) wxBow = 1; else if (c.bow < .05) wxBow = 0;
  if (inTown()) { const sk = (c.rain * 20 | 0) + ',' + (c.snow * 20 | 0); if (sk !== wxSnd) { wxSnd = sk; setWeather(c.rain, c.snow * .8); } }
}
function wxInfo() {
  const c = condAt(), sm = c.winter ? '<p>❄️ <b>It\'s winter!</b> Look for the snowman: he has riddles, and finding what he asks for earns golden fish. The <b>Kitty Ski</b> slope is open too.</p>' : '<p style="color:var(--mute)">Winter comes back every 90 minutes and lasts about 35. That\'s when the snowman appears and the ski slope opens.</p>';
  modal(`<h3>${WX_ICON[c.winter ? 'snow' : c.rain > .3 ? 'rain' : c.phase]} ${esc(condLabel(c))}</h3><p>Day and night change every few minutes, and so does the weather. Every player sees the same sky.</p>${sm}<p><b>The weather changes the escape rooms too:</b> at night the rooms are dark and you carry a lantern, rain and snow bring different puzzles first. Come back in different weather for a new challenge.</p><div class="acts"><button class="pri" data-close>Nice!</button></div>`);
}

/* ================= town life: fountain, treats, cats ================= */
const WISHES = ['I wish for a hundred golden fish!', 'I wish every room had a comfy cushion.', 'I wish for endless bubble tea.', 'I wish my friends could visit every day.', 'I wish I could fly over the Supertrees.', 'I wish the snowman never melts.', 'I wish for the best satay in Singapore.', 'I wish to escape the Control Tower in record time!', 'I wish for a crown made of fish.', 'I wish for sunny days and cosy rainy nights.', 'I wish every cat in town gets a hug.', 'I wish to find all the lucky fish.'];
const TREAT = { icecream: ['strawberry ice cream', 'Mmm, strawberry ice cream with vanilla on top!'], boba: ['bubble tea', 'Brown sugar bubble tea! The pearls are so chewy.'] };
const BLESS = ['May your wish come true! ✨', 'Huat ah! 🧧', 'Huat huat huat! 💰', 'Ong ah! 🍍', 'Good luck is coming your way! 🍀', 'Your wish has been heard! 💫', 'Lucky kitty! 🐱', 'Health, wealth and happiness! 🌸', 'Steady pom pi pi! 👍', 'Shiok! Good things are coming! 🌈', 'Jia you! You can do it! 💪', 'May all your doors open easily! 🔑', 'Wishing you a paw-some day! 🐾', 'Fortune smiles on you! 🌟', 'Bo jio? Your wish is coming! 🎉', 'Big big luck today! 🎊'];
const WISH = { mine: null, seen: new Set() };
// the show at the fountain: rainbow LEDs, sparkles, a chime and a blessing popping up over it
function wishShow(sp, text, who) {
  sp.show && sp.show(7); const d = Math.hypot(sp.cx - WP.pos.x, sp.cz - WP.pos.z);
  if (d < 45) { setTimeout(() => sfx.wish(clamp(1.2 - d / 40, .25, 1)), 380); if (PS.add) { setTimeout(() => burstAt(sp.cx, 1.6, sp.cz), 300); setTimeout(() => burstAt(sp.cx, 2.6, sp.cz), 900); } }
  const Z = WORLD.Z; if (Z) Z.wishPop = { text, who, x: sp.cx, z: sp.cz, t0: performance.now() / 1000, n: (Z.wishPop ? Z.wishPop.n : 0) + 1 };
}
function makeWish(sp) {
  const now = performance.now() / 1000; if (now < sp.cool) return; sp.cool = now + 2.5;
  sfx.coin(); setTimeout(() => sfx.splash(), 350);
  const bi = Math.floor(Math.random() * BLESS.length), id = TAB + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  WISH.mine = { id, at: Date.now(), b: bi, z: S.zone }; WISH.seen.add(id); wishShow(sp, BLESS[bi], ''); mpPush(true);
  chatSys(`You toss a coin into the fountain. “${WISHES[Math.floor(Math.random() * WISHES.length)]}”`);
}
function getTreat(k) {
  dropTreat(); if (!WP.av) return; WP.treat = holdTreat(WP.av, k, !!WP.hold); WP.treatK = k; WP.treatN = BITES; WP.treatT = 180; WP.eatId = 0;
  sfx.pop(); chatSys(`${TREAT[k][1]} ${TOUCH ? `Tap ${k === 'boba' ? 'Drink' : 'Eat'}` : 'Press C'} to enjoy it!`); mpPush(true);
}
function dropTreat() { if (WP.eat && WP.av) eatEnd(WP.av, null); WP.eat = null; if (WP.treat) { WP.treat.parent && WP.treat.parent.remove(WP.treat); dispose(WP.treat); } WP.treat = null; }
// one bite (or sip) at a time: three and it is gone
function eatTreat() {
  if (MODE !== 'world' || !playing || overlayOpen() || !WP.treat || WP.eat || WP.slideA) return;
  WP.treatN--; WP.treatT = 180; WP.eatId = 1 + Math.floor(Math.random() * 9e5); WP.eat = { k: WP.treatK, t: 0, n: WP.treatN }; WP.treatK === 'boba' ? sfx.slurp() : sfx.munch(); mpPush(true);
}
const eatEv = (E, tr, a, mine) => name => {
  const p = a.g.position, d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z); if (d < 40) eatFx(PS.soft, E.k, name, p.x, p.y, p.z, a.g.rotation.y);
  if (name === 'bitten') setLeft(tr, E.n); if (d > 14) return; if (name === 'jump') sfx.yum(0); else if (name === 'aah') sfx.yum(1); else if (name === 'land') sfx.pomf(); else if (name === 'bite' && !mine) E.k === 'boba' ? sfx.slurp() : sfx.munch();
};
function eatTick(dt) { // right after the kitty has been posed for this frame
  const E = WP.eat, b = $('#eatB'), show = !!WP.treat && MODE === 'world' && playing && !overlayOpen() && !WP.slideA; if (b.hidden === show) b.hidden = !show; if (show) { const k = WP.treatK, w = k === 'boba' ? 'Drink' : 'Eat'; if (b.dataset.k !== k) { b.dataset.k = k; b.querySelector('b').textContent = w; b.setAttribute('aria-label', w + ' your ' + TREAT[k][0]); } b.classList.toggle('busy', !!E); }
  if (!E) return; E.t += dt; const a = WP.av; if (E.t >= EAT_T[E.k]) { eatEnd(a, WP.treat); WP.eat = null; if (!WP.treatN) { burstSoft(a.g.position); dropTreat(); chatSys(E.k === 'boba' ? 'All finished. Shiok!' : 'All gone. So yummy!'); } return; }
  const [turn, lift] = eatPose(a, WP.treat, E, !!WP.sit || RIDE.on, RM, eatEv(E, WP.treat, a, true)); a.g.position.y += lift; a.g.rotation.y += turn;
}
const burstSoft = p => { if (PS.soft) for (let i = 0; i < 7; i++) PS.soft.emit({ x: p.x, y: p.y + 1, z: p.z, vx: (Math.random() - .5) * 2, vy: 1 + Math.random(), vz: (Math.random() - .5) * 2, life: .9, size: .24, color: new THREE.Color(['#ffd84a', '#ff9cc4', '#ffffff'][i % 3]), tile: PT_.star, drag: 1.4 }); };
function petCat(sp) {
  const now = performance.now() / 1000; if (sp.cool && now < sp.cool) return; sp.cool = now + 2;
  sp.cat.pet = 1.6; sfx.purr();
  if (PS.add) for (let i = 0; i < 7; i++) PS.add.emit({ x: sp.cx + (Math.random() - .5) * .4, y: .7, z: sp.cz + (Math.random() - .5) * .4, vx: (Math.random() - .5) * .6, vy: 1 + Math.random() * .8, vz: (Math.random() - .5) * .6, color: [1, .55, .75], life: 1.4, size: .22, tile: 1, drag: 1 });
  chatSys(`${sp.name} purrs happily and stretches. ${['Prrrr…', 'Meow!', 'Mrrp?', '*slow blink*'][Math.floor(Math.random() * 4)]}`);
}

/* ================= the snowman's quest ================= */
const partyOn = () => !!(SOC.party && SOC.members.length > 1);
function smState() { const q = S.quest; if (!q) return 'new'; if (WP.hold === q.k) return 'give'; if (S.pocket.includes(q.k)) return 'take'; return 'ask'; }
function snowmanAct() {
  const st = smState(), q = S.quest;
  if (st === 'give') return questDone();
  if (st === 'take') { holdItem(q.k); sfx.click(); return say2(`You take the ${QITEM[q.k].n.toLowerCase()} out of your bag. Give it to the snowman!`); }
  if (st === 'ask') return showPoem(false);
  newQuest();
}
function say2(t) { chatSys(t); promptKey = ''; }
function newQuest(fixed) {
  const last = S.lastQuest, pool = POEMS.filter(p => p.k !== last && (!S.quest || p.k !== S.quest.k)); const p = fixed ? QITEM[fixed] : pool[Math.floor(Math.random() * pool.length)];
  S.quest = { k: p.k, party: partyOn() ? SOC.party.pid : null }; save(); pushProgress(); sfx.talk(); promptKey = '';
  if (S.quest.party) SOC.party.send({ k: 'sq', q: p.k, by: netName(), from: netId() });
  showPoem(true);
}
function showPoem(fresh) {
  const q = S.quest; if (!q) return; const p = QITEM[q.k], m = MISSIONS[p.m], pty = q.party && partyOn();
  modal(`<div class="poem"><div class="sm">☃️</div><h3>The snowman's riddle</h3><blockquote>${p.t.map(esc).join('<br>')}</blockquote>
  <p class="clue">${QICON[p.k]} Find the <b>${esc(p.n.toLowerCase())}</b> in the first room of <b>${esc(m.name)}</b> (${esc(ZONES[m.zone].name)}). Press <kbd>E</kbd> or tap it to put it in your bag, then bring it back to a snowman.</p>
  <p class="rew1">Reward: <b>+${QUEST_FISH} golden fish</b>${pty ? ' for <b>everyone in your party</b>' : ''}.${pty ? ' It\'s a party quest: anyone in the party can find it.' : ''}</p>
  <div class="acts">${fresh ? '' : '<button class="ghost" id="qNew">Ask for a different riddle</button>'}<button class="pri" data-close>${fresh ? "I'll find it!" : 'Okay'}</button></div></div>`);
  const b = $('#qNew'); if (b) b.onclick = () => { closeModal(); if (WP.hold === q.k) putAway(); S.pocket = S.pocket.filter(k => k !== q.k); S.lastQuest = q.k; newQuest(); };
}
function addFish(n) { if (TESTER.on) return; const before = lifetime(); S.tokens += n; S.earned = before + n; S.rank = Math.max(S.rank || 0, rankOf(lifetime())); save(); pushProgress(); renderTok(); }
function questDone() {
  const q = S.quest; if (!q) return; const p = QITEM[q.k];
  putAway(); S.pocket = S.pocket.filter(k => k !== q.k); S.lastQuest = q.k; S.quest = null; addFish(QUEST_FISH); sfx.win(); promptKey = ''; pocketBtn();
  const sm = WORLD.Z && WORLD.Z.snowman; if (sm && PS.soft) for (let i = 0; i < 3; i++) setTimeout(() => PS.soft && burstAt(sm.x, 3, sm.z), i * 250);
  if (q.party && partyOn()) SOC.party.send({ k: 'sqr', q: q.k, by: netName(), from: netId() });
  modal(`<div class="win">${coinSvg()}<h3>Thank you, kitty!</h3><p>The snowman is so happy with his ${esc(p.n.toLowerCase())}.</p><p><b>+${QUEST_FISH} golden fish</b>${q.party && partyOn() ? ' for you and everyone in your party' : ''}. You now have <strong>${TESTER.on ? '∞' : S.tokens}</strong>.</p><div class="acts"><button class="pri" data-close>Yay!</button></div></div>`);
}
function burstAt(x, y, z) { const cols = [[1, .85, .3], [1, .6, .8], [.7, .9, 1], [1, 1, 1]]; for (let i = 0; i < 40; i++) { const a = Math.random() * PI * 2, u = Math.random() * 2 - 1, v = 3 + Math.random() * 3, r = Math.sqrt(1 - u * u); PS.add.emit({ x, y, z, vx: Math.cos(a) * r * v, vy: u * v + 2, vz: Math.sin(a) * r * v, color: cols[i % 4], life: 1.4 + Math.random() * .6, size: .25 + Math.random() * .2, tile: [2, 1, 3][i % 3], g: -6, drag: 1.5, spin: 3 }); } }
function holdItem(k) { putAway(); WP.hold = k; attachHeld(); pocketBtn(); }
function attachHeld() { if (!WP.hold || !WP.av) return; const m = questModel(WP.hold); m.scale.setScalar(2.2); m.position.set(0, .62, .5); WP.av.g.add(m); WP.holdM = m; }
function putAway() { if (WP.holdM) { WP.holdM.parent && WP.holdM.parent.remove(WP.holdM); dispose(WP.holdM); } WP.holdM = null; WP.hold = null; pocketBtn(); promptKey = ''; }
function pocketBtn() { const b = $('#pockB'); if (!b) return; const n = S.pocket.length + bagItems().length + spareItems().length; b.hidden = MODE !== 'world' || !playing; $('#pockN').hidden = !n; $('#pockN').textContent = n; b.classList.toggle('held', !!WP.hold); requestAnimationFrame(layoutHud); adsBtn(); }
/* ================= the bag: snowman finds + daily-reward items ================= */
const bagItems = () => Object.keys(S.temp).filter(id => tempLeft(id) > 0).map(itemOf).sort((a, b) => S.temp[a.id] - S.temp[b.id]);
const daysTxt = id => { const ms = tempLeft(id), d = Math.ceil(ms / DAY_MS), h = Math.max(1, Math.ceil(ms / 36e5)); return ms >= DAY_MS ? `${d} day${d > 1 ? 's' : ''} left` : `${h} hour${h > 1 ? 's' : ''} left`; };
const slotName = it => it.ride ? 'Scooter' : (SLOTS.find(x => x.k === it.k) || {}).name || '';
const slotIcon = it => it.ride ? scooterSvg(it.i) : ICON[it.k] || ICON.gift;
function openPocket() {
  freeLock(); const q = S.quest, qi = q && QITEM[q.k], look = myLook(), rid = RIDE.on && RIDE.sc ? 'rs' + RIDE.sc.design : '';
  const qrows = S.pocket.map(k => `<li><span class="pi">${QICON[k]}</span><span class="pn"><b>${esc(QITEM[k].n)}</b>${q && q.k === k ? '<small>for the snowman</small>' : ''}</span><button class="${WP.hold === k ? 'ghost' : 'pri'}" data-pk="${k}">${WP.hold === k ? 'Put away' : 'Take out'}</button></li>`).join('');
  const trows = bagItems().map(it => { const on = it.ride ? rid === it.id : (look[it.k] | 0) === it.i;
    return `<li><span class="pi svg">${slotIcon(it)}</span><span class="pn"><b>${esc(it.name)}</b><small>${esc(slotName(it))} · <span class="left">${daysTxt(it.id)}</span></small></span><button class="${on ? 'ghost' : 'pri'}" data-tm="${it.id}">${it.ride ? (on ? 'Hop off' : 'Ride') : (on ? 'Take off' : 'Wear')}</button></li>`; }).join('');
  const srows = spareItems().map(it => { const t = tierOf(it), n = S.dup[it.id] + 1;
    return `<li class="spare"><span class="pi svg">${slotIcon(it)}</span><span class="pn"><b>${esc(it.name)} <i class="xn">×${n}</i></b><small><span class="gt" style="--tc:${t.col}">${t.name}</span> · 1 in your ${it.ride ? 'garage' : 'wardrobe'} + ${n - 1} spare${n > 2 ? 's' : ''}</small></span><span class="sbtn"><button class="ghost" data-sell="${it.id}">Sell…</button><button class="pri" data-give="${it.id}">Give</button></span></li>`; }).join('');
  modal(`<div class="bag"><h3 class="bagh">${ICON.bag}<span>My bag</span></h3>
  <h4>Quest items</h4>${qrows ? `<ul class="pocket">${qrows}</ul>` : '<p class="bage">Nothing here yet. Things you find for the snowman go in your bag, and leave it when you give them to him.</p>'}
  ${q ? `<p class="clue">☃️ Snowman's riddle: find the <b>${esc(qi.n.toLowerCase())}</b> in <b>${esc(MISSIONS[qi.m].name)}</b>.${S.pocket.includes(q.k) ? ' You have it! Take it out and give it to a snowman (they appear in winter).' : ''}</p>` : ''}
  <h4>Daily rewards <small>(borrowed for 30 days)</small></h4>${trows ? `<ul class="pocket">${trows}</ul>` : '<p class="bage">Hats, bolsters and scooters from the daily reward stay here for 30 days, then they go back.</p>'}
  <h4>Gacha spares <small>(extra copies from the vending machines)</small></h4>${srows ? `<ul class="pocket">${srows}</ul>` : '<p class="bage">Win something you already have at a Kitty Gacha machine and keep it: it waits here as a spare to sell or give a friend.</p>'}
  <div class="acts">${q ? '<button class="ghost" id="pkPoem">Read the riddle</button>' : ''}<button class="ghost" id="pkDay">${ICON.daily}Daily reward</button><button class="pri" data-close>Close</button></div></div>`);
  $('#mdBody').onclick = e => {
    const b = e.target.closest('[data-pk]'); if (b) { const k = b.dataset.pk; if (WP.hold === k) putAway(); else holdItem(k); sfx.click(); closeModal(); return; }
    const sl = e.target.closest('[data-sell]'); if (sl) { sellPick([itemOf(sl.dataset.sell)], () => openPocket()); return; }
    const gv = e.target.closest('[data-give]'); if (gv) { const it = itemOf(gv.dataset.give); giftPick(it, () => openPocket()); return; }
    const t = e.target.closest('[data-tm]'); if (!t) return; const it = itemOf(t.dataset.tm); if (!it || !owns(it.id)) return;
    if (it.ride) { const on = RIDE.on && RIDE.sc && 'rs' + RIDE.sc.design === it.id; closeModal(); setRide(!on, it.id); return; }
    const on = (myLook()[it.k] | 0) === it.i; wearItem(it.k, on ? 0 : it.i); sfx[on ? 'drop' : 'pop'] && sfx[on ? 'drop' : 'pop'](); openPocket();
  };
  const rp = $('#pkPoem'); if (rp) rp.onclick = () => showPoem(false);
  $('#pkDay').onclick = () => openDaily();
}
/* ================= the Early Kitty Gift: for every account made before 1 January 2027 (Singapore time) =================
   Once per account, players from before included. Saved as progress.gf. */
const EARLY = { until: Date.UTC(2026, 11, 31, 16), fish: 500, wear: [['pb', 'Gingerbread Bolster'], ['pc', 'Santa Hat'], ['pm', 'Candy Cane']], ride: 'Merlion Fountain' };
const earlyIds = () => [['rs', EARLY.ride], ...EARLY.wear].map(([k, n]) => itemId(k, WITEMS[k].findIndex(x => x.name === n) + 1));
const earlyOn = () => Date.now() < EARLY.until; // still time to make an account for it
const earlyDue = () => online() && !S.early && Date.parse(AUTH.profile.created_at || '') < EARLY.until;
let earlyBusy = false;
async function claimEarly() {
  if (!earlyDue() || earlyBusy) return null; earlyBusy = true;
  const was = { tokens: S.tokens, own: [...S.own], dup: { ...S.dup }, temp: { ...S.temp }, earned: S.earned }, had = [];
  try {
    S.early = 1; S.tokens = Math.min(1000000, S.tokens + EARLY.fish); // a present, so it doesn't count towards the rank
    for (const id of earlyIds()) { if (forever(id)) { S.dup[id] = Math.min(999, (S.dup[id] | 0) + 1); had.push(id); } else S.own.push(id); delete S.temp[id]; }
    clearTimeout(progT); progT = 0; const who = AUTH.user.id, r = await updateProfile(who, progressRow());
    if (!AUTH.user || AUTH.user.id !== who) return null;
    if (r.error) { S.early = 0; Object.assign(S, was); save(); return { error: r.error }; } // it only counts once it is safely saved
    AUTH.profile = r.data; save(); saveNow(); renderTok(); pocketBtn(); rideBtn(); return { had };
  } finally { earlyBusy = false; }
}
const earlyRow = (had = []) => `<ul class="eg">${`<li><span class="egp">${coinSvg()}</span><b>${EARLY.fish} golden fish</b></li>`}${earlyIds().map(itemOf).map(it => `<li><span class="egp${it.ride ? ' rd' : ''}" data-egp="${it.id}">${slotIcon(it)}</span><b>${esc(it.name)}</b>${it.ride ? '<small>Premium ride</small>' : ''}${had.includes(it.id) ? '<small class="sp">+1 spare</small>' : ''}</li>`).join('')}</ul>`;
// the real 3D pictures of the clothes, one at a time after the card is up
function earlyPics() {
  const q = $$('#mdBody [data-egp]'), next = () => {
    const el = q.shift(); if (!el || !el.isConnected) { thumbFree(); return; }
    const u = itemThumb(el.dataset.egp, myLook(), 220, { y: .66, d: 2.7, ry: .5 }); if (u) el.innerHTML = `<img alt="" src="${u}">`; setTimeout(next, 40);
  }; setTimeout(next, 350);
}
const giftBox = () => `<svg class="gbox" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="108" rx="40" ry="6" fill="#e9b9cf" opacity=".6"/><rect x="24" y="52" width="72" height="54" rx="8" fill="#ff8fb8" stroke="#6e3b55" stroke-width="3"/><rect x="52" y="52" width="16" height="54" fill="#ffe08a" stroke="#6e3b55" stroke-width="3"/><g fill="#6e3b55"><circle cx="38" cy="76" r="3"/><circle cx="82" cy="76" r="3"/></g><path d="M32 86q6 5 12 0M76 86q6 5 12 0" fill="none" stroke="#6e3b55" stroke-width="2.4" stroke-linecap="round"/><g class="lid"><path d="M22 40 L30 20 L46 34 M98 40 L90 20 L74 34" fill="#ffb3d0" stroke="#6e3b55" stroke-width="3" stroke-linejoin="round"/><rect x="18" y="36" width="84" height="20" rx="7" fill="#ffa9ca" stroke="#6e3b55" stroke-width="3"/><rect x="52" y="36" width="16" height="20" fill="#ffe08a" stroke="#6e3b55" stroke-width="3"/><path d="M60 36C44 34 38 16 50 14C58 13 60 26 60 36C60 26 62 13 70 14C82 16 76 34 60 36Z" fill="#ffe08a" stroke="#6e3b55" stroke-width="3" stroke-linejoin="round"/></g></svg>`;
function openEarly() {
  if (!earlyDue()) { if (online() && S.early) toast('You have opened this gift already. Enjoy! 🎁', [], 5000); return; }
  modal(`<div class="egift"><h3>A present for you, ${esc(AUTH.profile.ign)}!</h3><button class="gopen" id="egGo" aria-label="Open the present">${giftBox()}</button><p>Thank you for being one of our <b>early kitties</b>. This is for everyone who joined Locked In: Singapore before 1 January.</p><p class="msg" id="egMsg"></p><div class="acts"><button class="ghost" data-close>Later</button><button class="pri big" id="egB">Open my present</button></div></div>`);
  const go = async () => {
    const b = $('#egB'); if (!b || b.disabled) return; b.disabled = $('#egGo').disabled = true; b.textContent = 'Opening…'; $('#egGo').classList.add('shake'); sfx.pick && sfx.pick();
    const r = await claimEarly(); if (!r) { closeModal(); return; }
    if (r.error) { if ($('#egMsg')) { $('#egMsg').textContent = "It couldn't be saved. Check your internet and try again."; b.disabled = $('#egGo').disabled = false; b.textContent = 'Try again'; $('#egGo').classList.remove('shake'); } return; }
    earlyWin(r.had);
  };
  $('#egB').onclick = $('#egGo').onclick = go;
}
function earlyWin(had) {
  sfx.win(); if (PS.add && MODE === 'world') burstAt(WP.pos.x, WP.y + 2, WP.pos.z);
  notify(`🎁 Your early kitty gift is open: <b>${EARLY.fish} golden fish</b>, the <b>${EARLY.ride}</b> and ${EARLY.wear.map(x => `<b>${x[1]}</b>`).join(', ')}.`, { ic: 'gift', act: { k: 'ride', id: earlyIds()[0] }, quiet: true });
  modal(`<div class="egift win"><h3>${[11, 0].includes(new Date().getMonth()) ? 'Merry Christmas and Happy New Year!' : 'Surprise! It’s all yours'}</h3><p>All of this is yours <b>forever</b>:</p>${earlyRow(had)}${had.length ? '<p class="wnote">You had some of these already, so they are spares: sell them or give them to a friend from your bag.</p>' : ''}
  <div class="acts"><button class="ghost" id="egW">Wear it all</button><button class="pri" id="egR">Ride the Merlion</button><button class="ghost" data-close>Close</button></div></div>`);
  earlyPics(); const wear = () => wearAll(Object.fromEntries(earlyIds().slice(1).map(itemOf).map(it => [it.k, it.i])));
  $('#egW').onclick = () => { wear(); sfx.pop && sfx.pop(); $('#egW').disabled = true; $('#egW').textContent = 'Wearing it ✓'; };
  $('#egR').onclick = () => { closeModal(); if (MODE === 'world' && playing) setRide(true, earlyIds()[0]); };
}
// guests: there is still time to make an account and get it
const earlyAd = () => `<div class="egad">${giftBox()}<div><b>Free gift for new accounts</b><p>Create an account before <b>1 January</b> and get <b>${EARLY.fish} golden fish</b>, the premium <b>${EARLY.ride}</b> ride, plus a <b>Gingerbread Bolster</b>, <b>Santa Hat</b> and <b>Candy Cane</b>.</p></div></div>`;
// after Play: the present first, then the daily reward (each waits until nothing else is open)
function greet() {
  const ok = () => MODE === 'world' && playing && !overlayOpen(); let n = 0;
  const step = () => {
    if (!playing || ++n > 240) return; if (!ok()) { setTimeout(step, 1000); return; }
    if (earlyDue() && !greet.seen) { greet.seen = true; openEarly(); setTimeout(step, 1000); return; }
    if (canClaim() && !greet.day) { greet.day = true; openDaily(true); setTimeout(step, 1000); return; }
    // once per device: there is a new place to visit
    if (!S.sawPop) { S.sawPop = 1; save(); if (S.zone !== 'poppiloo') toast('<b>New place: Poppiloo!</b> Waterfalls, a koi river and a giant Ferris wheel.', [['Show me the way', () => setNav('poppiloo'), 'pri'], ['Later', () => { }]], 16000); }
  }; setTimeout(step, 1500);
}
/* ================= daily login reward: 7 days, then it starts again ================= */
// a missed day doesn't reset anything: the next login just gets the next day's reward
const DAILY = [{ fish: 5 }, { fish: 20 }, { fish: 30 }, { fish: 80 }, { slot: 'pc', name: 'Mystery hat' }, { slot: 'pb', name: 'Mystery bolster' }, { slot: 'rs', name: 'Mystery scooter' }];
const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// every claim is also written down on this device, per account (and one for playing as a guest), outside the
// save that swaps between guest and account. So a claim that didn't reach the server yet, an older copy of the game
// in another tab saving over it, or logging out and back in can never hand out the same day twice. Playing as a
// guest can't claim on a day anyone already claimed on this device.
const CLAIMS_KEY = 'lockedin.claims';
const claimsAll = () => { try { const o = JSON.parse(localStorage.getItem(CLAIMS_KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
const claimWho = () => AUTH.user ? AUTH.user.id : 'guest';
const claimRec = () => cleanDaily(claimsAll()[claimWho()]);
function claimNote() { const o = claimsAll(); o[claimWho()] = { n: S.daily.n, last: S.daily.last }; o.any = todayKey(); try { localStorage.setItem(CLAIMS_KEY, JSON.stringify(o)); } catch (e) { } }
// take this device's record if it is newer than what the save (or the server) says
function claimMend() { const r = claimRec(); if (r.last > S.daily.last) { S.daily = r; return true; } return false; }
const canClaim = () => { const t = todayKey(); return S.daily.last < t && claimRec().last < t && (AUTH.user || claimsAll().any !== t); };
const dailyNext = () => S.daily.n >= 7 ? 1 : S.daily.n + 1;
function untilMidnight() { const n = new Date(), m = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), mins = Math.max(1, Math.ceil((m - n) / 6e4)); return mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : `${mins} min`; }
// a random hat / bolster / scooter you don't have yet (else one you're borrowing gets 30 more days)
// (gacha-only rides are never handed out by the daily reward)
function pickTemp(k) { const ids = WITEMS[k].map((_, i) => itemId(k, i + 1)).filter(id => !itemOf(id).gacha && !itemOf(id).season); let pool = ids.filter(id => !owns(id)); if (!pool.length) pool = ids.filter(id => !forever(id)); return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null; }
function claimDaily() {
  if (!canClaim()) return null; const day = dailyNext(), D = DAILY[day - 1]; let got;
  if (D.fish) { addFish(D.fish); got = { fish: D.fish }; }
  else { const id = pickTemp(D.slot); if (id) { S.temp[id] = Math.max(S.temp[id] || 0, Date.now()) + TEMP_DAYS * DAY_MS; got = { id }; } else { const f = D.slot === 'rs' ? 1000 : 500; addFish(f); got = { fish: f, all: D.slot }; } }
  S.daily = { n: day, last: todayKey() }; claimNote(); save(); saveNow(); if (online()) { clearTimeout(progT); updateProfile(AUTH.user.id, progressRow()).then(r => { if (r.data) AUTH.profile = r.data; else pushProgress(); }); } dayBtn(); pocketBtn(); if (got.id && got.id.startsWith('rs')) rideBtn();
  return Object.assign({ day }, got);
}
function dailyBoard() {
  const done = canClaim() ? (dailyNext() === 1 ? 0 : S.daily.n) : S.daily.n, next = canClaim() ? dailyNext() : 0;
  return `<ol class="dgrid">${DAILY.map((D, i) => { const d = i + 1, st = d <= done ? 'got' : d === next ? 'now' : 'soon';
    return `<li class="dd ${st}${D.fish ? '' : ' item'}"><span class="dn">Day ${d}</span><span class="di">${D.fish ? coinSvg() : D.slot === 'rs' ? scooterSvg(1) : ICON[D.slot]}${D.fish ? '' : '<i class="q">?</i>'}</span><b>${D.fish ? `${D.fish} fish` : D.name}</b>${D.fish ? '' : '<small>30 days</small>'}${st === 'got' ? '<i class="tick" aria-label="Claimed">✓</i>' : ''}</li>`; }).join('')}</ol>`;
}
function openDaily(auto) {
  freeLock(); const can = canClaim();
  modal(`<div class="daily"><h3 class="bagh">${ICON.daily}<span>Daily reward</span></h3>
  <p class="dsub">${can ? `Day ${dailyNext()} is ready! Log in every day for fish, then a hat, a bolster and a scooter to borrow for 30 days.` : `You've got today's reward. Come back tomorrow for Day ${dailyNext()}! <span class="dwait">(in ${untilMidnight()})</span>`}</p>
  ${dailyBoard()}${dayShare()}<div class="acts">${can ? `<button class="pri big" id="dClaim">Claim Day ${dailyNext()}</button>` : ''}<button class="${can ? 'ghost' : 'pri'}" data-close>${can && auto ? 'Later' : 'Close'}</button></div></div>`);
  const b = $('#dClaim'); if (b) b.onclick = () => { const r = claimDaily(); if (r) showClaim(r); };
}
function showClaim(r) {
  sfx.win(); if (PS.add && MODE === 'world') burstAt(WP.pos.x, WP.y + 2, WP.pos.z);
  const it = r.id && itemOf(r.id);
  if (!it) { modal(`<div class="daily win"><h3>Day ${r.day} reward!</h3><div class="dprize">${coinSvg()}</div><p><b>+${r.fish} golden fish</b>${r.all ? ` (you already own every ${r.all === 'rs' ? 'scooter' : r.all === 'pc' ? 'hat' : 'bolster'}, so here are fish instead)` : ''}. You now have <strong>${TESTER.on ? '∞' : S.tokens}</strong>.</p>${dailyBoard()}${dayShare()}<div class="acts"><button class="pri" data-close>Yay!</button></div></div>`); return; }
  modal(`<div class="daily win"><h3>Day ${r.day} reward!</h3><div class="dprize">${slotIcon(it)}</div><p>You got the <b>${esc(it.name)}</b>!</p><p class="dsub">${esc(it.desc)}<br>It's in your bag for <b>30 days</b>. Buy it in the Wonder Vault to keep it forever.</p>
  <div class="acts"><button class="pri" id="dUse">${it.ride ? 'Ride it now' : 'Wear it now'}</button><button class="ghost" data-close>Later</button></div></div>`);
  $('#dUse').onclick = () => { closeModal(); if (it.ride) { if (MODE === 'world' && playing) setRide(true, it.id); } else wearItem(it.k, it.i); };
}
function dayBtn() { const b = $('#dayB'); if (!b) return; const c = canClaim(); $('#dayN').hidden = !c; b.classList.toggle('ready', c); }
// 30-day items that ran out go back (and come off you), with a friendly note
function expireTemps() {
  const gone = []; for (const [id, t] of Object.entries(S.temp)) if (forever(id) || t <= Date.now()) { delete S.temp[id]; if (!forever(id)) gone.push(itemOf(id)); }
  if (!gone.length) return; save(); pushProgress();
  const raw = online() ? cleanLook(AUTH.profile.look) : cleanLook(S.lk);
  for (const it of gone) {
    if (it.ride) { if (RIDE.on && RIDE.sc && 'rs' + RIDE.sc.design === it.id) setRide(false); if (S.ride === it.id) S.ride = ''; }
    else if ((raw[it.k] | 0) === it.i) wearItem(it.k, 0);
  }
  const names = gone.map(it => `<b>${esc(it.name)}</b>`), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  toast(`${ICON.bag} Your ${list} from the daily reward went back after 30 days. Get ${gone.length > 1 ? 'them' : 'it'} in the Wonder Vault to keep ${gone.length > 1 ? 'them' : 'it'} forever!`, [], 9000);
  rebuildMe(); pocketBtn(); rideBtn(); garage(false);
}
setInterval(() => { expireTemps(); dayBtn(); }, 30000);
api.questFound = k => {
  if (!S.pocket.includes(k)) S.pocket.push(k); save(); pushProgress(); pocketBtn();
  say(`I found the ${QITEM[k].n.toLowerCase()} for the snowman! It's in my bag.`);
  if (S.quest && S.quest.party && SOC.party) SOC.party.send({ k: 'sqf', q: k, by: netName(), from: netId() });
};
function questFor(mid) { const q = S.quest; return q && QITEM[q.k].m === mid && !S.pocket.includes(q.k) ? q.k : null; }
function onQuestEv(p) {
  if (!QITEM[p.q] || p.from === netId()) return; const by = safeStr(p.by, 16) || 'Your friend', it = QITEM[p.q];
  if (p.k === 'sq') { S.quest = { k: p.q, party: SOC.party.pid }; save(); promptKey = ''; pocketBtn(); toast(`☃️ <b>${esc(by)}</b> got a riddle from the snowman for your party: find the <b>${esc(it.n.toLowerCase())}</b>.`, [['Read it', () => showPoem(false), 'pri'], ['Later', () => { }]], 15000, 'party'); }
  else if (p.k === 'sqf') { if (S.quest && S.quest.k === p.q) toast(`☃️ <b>${esc(by)}</b> found the ${esc(it.n.toLowerCase())}! Now give it to a snowman.`, [], 8000, 'party'); }
  else if (p.k === 'sqr') { if (!S.quest || S.quest.k !== p.q) return; if (WP.hold === p.q) putAway(); S.pocket = S.pocket.filter(k => k !== p.q); S.lastQuest = p.q; S.quest = null; addFish(QUEST_FISH); sfx.win(); promptKey = ''; pocketBtn(); toast(`☃️ <b>${esc(by)}</b> gave the snowman the ${esc(it.n.toLowerCase())}. <b>+${QUEST_FISH} golden fish</b> for you too!`, [], 10000, 'party'); }
}
// tapping the snowman itself works too
const tapRay = new THREE.Raycaster(), TAPM = new THREE.Matrix4(), TAPR = new THREE.Ray(), TAPB = new THREE.Box3(new V3(-.55, 0, -.45), new V3(.55, 2.3, .45)); // TAPB: a vending machine
function worldTap(nx, ny) {
  const Z = WORLD.Z; if (!Z || overlayOpen() || MODE !== 'world' || !playing) return;
  tapRay.setFromCamera(new THREE.Vector2(nx, ny), camera);
  // a Kitty Gacha machine you can reach
  for (const sp of Z.spots) if (sp.kind === 'gacha' && Math.hypot(sp.x - WP.pos.x, sp.z - WP.pos.z) < 6) {
    TAPM.makeRotationY(sp.ry || 0).setPosition(sp.cx, 0, sp.cz).invert(); TAPR.copy(tapRay.ray).applyMatrix4(TAPM);
    if (TAPR.intersectsBox(TAPB)) { openGacha(); return; }
  }
  const sm = Z.snowman; if (!sm || !sm.g.visible || sm.spot.off) return;
  if (Math.hypot(sm.x - WP.pos.x, sm.z - WP.pos.z) > 7) return;
  if (tapRay.intersectObject(sm.g, true).length) snowmanAct();
}

/* ================= fireworks ================= */
const fwCool = () => Math.max(0, FW.coolUntil - performance.now() / 1000);
function fwSound(name, pos, _) {
  const d = Math.hypot(pos.x - WP.pos.x, pos.y - 2, pos.z - WP.pos.z), v = clamp(1.25 - d / 160, .15, 1);
  if (name === 'fwLaunch') sfx.fwLaunch(v); else sfx[name](v, Math.min(.5, d / 343));
}
// play show `id` that started at `at` (ms, sender's clock). Returns false if there is nothing to show it on.
function startShow(id, at) {
  if (FW.seen.has(id) || MODE !== 'world') return false;
  const Z = WORLD.Z, sp = Z && Z.spots.find(s => s.kind === 'fw'); if (!sp) return false;
  FW.seen.add(id); const el = clamp((Date.now() - at) / 1000, 0, 2); // clocks differ between players: never skip much
  const aw = new V3(sp.cx - sp.x, 0, sp.cz - sp.z).normalize();
  FW.shows.push(new Show(hash(id), el, { holiday: holidayAt(at), night: !!Z.night, away: aw, tubes: sp.tubes, add: PS.add, soft: PS.soft, cam: camera, light: FW.light, sound: fwSound }));
  FW.coolUntil = Math.max(FW.coolUntil, performance.now() / 1000 + COOLDOWN - el);
  return true;
}
function launchFireworks(sp) {
  if (fwCool()) { sfx.wrong(); return; }
  const id = TAB + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), at = Date.now();
  sp.press = .3; sfx.click(); FW.mine = { id, at, z: S.zone }; WP.yaw = Math.atan2(sp.x - sp.cx, sp.z - sp.cz); WP.pitch = -.5; startShow(id, at); mpPush(true);
  const hol = holidayAt(at), what = hol ? `${hol.name} fireworks` : 'fireworks';
  chatSys(linked() ? `You launched ${what}! Everyone in ${ZONES[S.zone].name} can see them.` : `You launched ${what}!`);
}
function updateFireworks(dt) {
  for (let i = FW.shows.length - 1; i >= 0; i--) { FW.shows[i].update(dt); if (FW.shows[i].done) FW.shows.splice(i, 1); }
  if (FW.light && FW.shows.length) FW.light.intensity *= Math.exp(-dt * 7); // between shows it is the lamp light on your kitty (shadow.js)
  const Z = WORLD.Z, sp = Z && Z.spots.find(s => s.kind === 'fw'); if (sp) sp.cool = fwCool();
}

/* ================= Kitty Gacha: the vending machines ================= */
const spareItems = () => Object.keys(S.dup).filter(id => S.dup[id] > 0).map(itemOf).filter(Boolean).sort((a, b) => TIERS.indexOf(tierOf(b)) - TIERS.indexOf(tierOf(a)) || a.name.localeCompare(b.name));
function gachaOdds() {
  const IN = TIERS.slice().reverse().filter(t => t.pct > 0), what = { m: 'Golden crowns and rides', l: 'Tops, bottoms, bolsters and the rabbit crown', r: 'Eyewear, mouth, shoes, necklaces and earrings' };
  const rows = IN.map(t => `<tr${t.k === 'm' ? ' class="gm"' : ''}><td><span class="gt" style="--tc:${t.col}">${t.name}</span></td><td>${poolOf(t).length} prizes: ${what[t.k].toLowerCase()}</td><td class="gp">${t.pct}%</td><td>${fmtPct(itemPct(poolOf(t)[0]))} each</td></tr>`).join('');
  const every = IN.map(t => `<li class="gh" style="--tc:${t.col}">${t.name} · ${t.pct}%</li>${poolOf(t).map(it => `<li><span>${esc(it.name)}</span><small>${esc(slotName(it))}</small><b>${fmtPct(itemPct(it))}</b></li>`).join('')}`).join('');
  return `<table class="godds"><thead><tr><th>Rarity</th><th>What's inside</th><th>Chance</th><th>One item</th></tr></thead><tbody>${rows}</tbody></table>
  <details class="gall"><summary>See the odds for all ${IN.reduce((n, t) => n + poolOf(t).length, 0)} prizes</summary><ul>${every}</ul></details>`;
}
const pityLeft = () => PITY - S.pity; // spins until a Mythic prize is certain (this spin counts)
const pityTxt = () => `A Mythic prize is guaranteed within <b>${pityLeft()}</b> more spin${pityLeft() > 1 ? 's' : ''}`;
function openGacha() {
  freeLock(); $('#prompt').hidden = true; promptKey = '-';
  const can1 = TESTER.on || S.tokens >= GACHA_PRICE, can10 = TESTER.on || S.tokens >= TEN_PRICE, top = poolOf(TIERS.find(t => t.k === 'm'));
  modal(`<div class="gacha"><h3 class="bagh"><span class="gball" aria-hidden="true"></span><span>Kitty Gacha</span></h3>
  <div class="gtops"><b>Mythic prizes</b><small>Only from this machine. Never sold in the Wonder Vault!</small><ul>${top.map(it => `<li><span class="gpc" data-gp="${it.id}">${slotIcon(it)}</span><b>${esc(it.name)}</b>${owns(it.id) ? '<i>Yours!</i>' : ''}</li>`).join('')}</ul></div>
  <div class="gpit"><div class="gbar"><i style="width:${(S.pity / PITY * 100).toFixed(1)}%"></i></div><p>${pityTxt()}.</p></div>
  <p class="dsub">One spin is <b>${coinSvg()}${GACHA_PRICE}</b>. A <b>10× draw</b> is <b>${coinSvg()}${TEN_PRICE.toLocaleString()}</b> and always has at least one Legendary or better. Every spin is random. These are the odds:</p>
  ${gachaOdds()}
  <p class="gnote">Got it already? You choose: <b>sell</b> it back for fish (Rare ${TIERS[1].sell}, Legendary ${TIERS[2].sell}, Mythic ${TIERS[3].sell}), <b>keep</b> it as a spare in your bag, or <b>give</b> it to a friend.</p>
  <p class="gbal">You have <b>${coinSvg()}${TESTER.on ? '∞' : S.tokens.toLocaleString()}</b> golden fish.</p>
  <div class="acts gacts">${can1 ? `<button class="pri big" id="gPay">Spin ×1 · ${GACHA_PRICE}</button>` : `<button class="pri big" disabled>Need ${GACHA_PRICE - S.tokens} more fish</button>`}${can10 ? `<button class="pri big gold" id="gPay10">Spin ×10 · ${TEN_PRICE.toLocaleString()}</button>` : ''}<button class="ghost" data-close>Not now</button></div></div>`);
  for (let e = $('#md .gacha'); e && e.id !== 'md'; e = e.parentElement) e.scrollTop = 0; // start at the prizes, not at the button
  // 3D pictures of the five Mythic prizes, one at a time so the window opens at once
  const els = [...document.querySelectorAll('#md [data-gp]')], next = () => { const el = els.shift(); if (!el || !el.isConnected) return; const id = el.dataset.gp, u = GCH.pics[id] || (GCH.pics[id] = itemThumb(id, myLook(), 200)); if (u) el.innerHTML = `<img alt="" src="${u}">`; setTimeout(next, 30); }; setTimeout(next, 350);
  const b = $('#gPay'); if (b) b.onclick = () => gachaDraw(1);
  const b10 = $('#gPay10'); if (b10) b10.onclick = () => gachaDraw(TEN);
}
// n = 1 or TEN. Everything is decided and saved first, then the show plays.
function gachaDraw(n = 1) {
  if (GCH.show) GCH.show.close();
  const cost = n === TEN ? TEN_PRICE : GACHA_PRICE;
  if (!TESTER.on && S.tokens < cost) { sfx.wrong(); openGacha(); return; }
  if (!TESTER.on) { S.earned = lifetime(); S.tokens -= cost; }
  const res = [];
  for (let i = 0; i < n; i++) {
    const need = n === TEN && i === n - 1 && !res.some(r => RANK[r.t.k] >= 2) ? 'l' : null; // 10x: at least one Legendary
    const it = roll(Math.random, S.pity, need), t = tierOf(it), dup = forever(it.id);
    S.pity = t.k === 'm' ? 0 : Math.min(PITY - 1, S.pity + 1);
    if (dup) S.dup[it.id] = (S.dup[it.id] | 0) + 1; // a spare, unless you sell or give it
    else { S.own.push(it.id); delete S.temp[it.id]; }
    res.push({ it, t, dup, n: (S.dup[it.id] | 0) + 1 });
  }
  save(); pushProgress(); renderTok(); pocketBtn(); if (res.some(r => r.it.ride)) rideBtn();
  closeModal(); for (const k in keys) keys[k] = false; JOY.x = JOY.y = 0; $('#prompt').hidden = true; promptKey = '-';
  const best = res.reduce((b, r) => RANK[r.t.k] > RANK[b.t.k] ? r : b, res[0]);
  const G = GCH.show = gachaShow({ tier: best.t.k, cards: res.map(r => ({ tier: r.t.k, icon: slotIcon(r.it), badge: r.dup ? `×${r.n}` : 'NEW!', name: esc(r.it.name) })), sfx: (k, ...a) => sfx[k] && sfx[k](...a),
    onClose() { if (GCH.show === G) GCH.show = null; thumbFree(); updLockMsg(); } });
  // 3D pictures are made during the charge (best prizes first), so pressing Spin never freezes the game
  const order = res.map((_, i) => i).sort((a, b) => RANK[res[b].t.k] - RANK[res[a].t.k]); let q = 0;
  const pic = () => { if (GCH.show !== G || q >= order.length) return; const i = order[q++]; let url = null; try { url = itemThumb(res[i].it.id, myLook(), n === 1 ? 360 : 220); } catch (e) { } G.setImg(i, url); setTimeout(pic, 40); };
  setTimeout(pic, 560);
  G.panel.style.setProperty('--tc', best.t.col);
  const can1 = () => TESTER.on || S.tokens >= GACHA_PRICE, can10 = () => TESTER.on || S.tokens >= TEN_PRICE;
  const again = `${can10() ? `<button class="gold" id="gAgain10">Spin ×10 · ${TEN_PRICE.toLocaleString()}</button>` : ''}${can1() ? `<button class="ghost" id="gAgain">Spin ×1 · ${GACHA_PRICE}</button>` : ''}`;
  const pity = `<p class="gpity">${pityTxt()}</p>`;
  const on = (id, f) => { const b = G.panel.querySelector(id); if (b) b.onclick = f; };
  if (n === 1) {
    const { it, t, dup } = best, cnt = best.n;
    G.panel.innerHTML = `<h3>${esc(it.name)}</h3><p class="gd">${esc(it.desc)}</p>
      ${dup ? `<p class="gq">You already have this one! Now you have <b>×${cnt}</b>. What do you want to do with the extra?</p>` : `<p class="gq">${it.season ? '<b>🎄 Christmas special!</b> ' : it.gacha ? '<b>Gacha exclusive!</b> ' : ''}It's yours forever: it's in your ${it.ride ? 'garage' : 'wardrobe'} now.</p>`}
      <div class="acts">${dup
        ? `<button class="ghost" id="gSell">Sell…</button><button class="pri" id="gKeep">Keep (×${cnt} in bag)</button><button class="ghost" id="gGive">${ICON.gift}Give</button>`
        : `<button class="pri" id="gUse">${it.ride ? 'Ride it now' : 'Wear it now'}</button>`}</div>
      <div class="acts" style="margin-top:10px">${again}</div>${pity}<button class="gdone" id="gClose">Done</button>`;
    on('#gUse', () => { G.close(); if (it.ride) { if (MODE === 'world' && playing) setRide(true, it.id); } else wearItem(it.k, it.i); });
    on('#gKeep', () => { sfx.pop && sfx.pop(); G.close(); toast(`${ICON.bag} <b>${esc(it.name)}</b> ×${cnt} is in your bag. Sell or give the spare any time.`, [], 5000); });
    on('#gSell', () => { G.close(); sellPick([it], null); });
    on('#gGive', () => { G.close(); giftPick(it, () => gachaReveal(it, t, true, true)); });
  } else {
    const fresh = res.filter(r => !r.dup), spares = res.filter(r => r.dup), worth = spares.reduce((a, r) => a + sellOf(r.it), 0);
    const tops = TIERS.slice().reverse().map(t => [t, res.filter(r => r.t === t).length]).filter(x => x[1] && x[0].k !== 'c');
    const wear = fresh.slice().sort((a, b) => RANK[b.t.k] - RANK[a.t.k])[0];
    G.panel.innerHTML = `<h3>Your 10 prizes</h3>
      <div class="gsum"><span>${fresh.length} new</span>${spares.length ? `<span>${spares.length} spare${spares.length > 1 ? 's' : ''}</span>` : ''}${tops.map(([t, c]) => `<span style="background:${t.col}">${c} ${t.name}</span>`).join('')}</div>
      <p class="gd">New items are in your ${fresh.some(r => r.it.ride) ? 'wardrobe and garage' : 'wardrobe'}. Spares wait in your bag to sell or give.</p>
      <div class="acts">${wear ? `<button class="pri" id="gUse">${wear.it.ride ? 'Ride' : 'Wear'} ${esc(wear.it.name)}</button>` : ''}${spares.length ? `<button class="ghost" id="gSellAll">Sell spares…</button>` : ''}</div>
      <div class="acts" style="margin-top:10px">${again}</div>${pity}<button class="gdone" id="gClose">Done</button>`;
    on('#gUse', () => { G.close(); const it = wear.it; if (it.ride) { if (MODE === 'world' && playing) setRide(true, it.id); } else wearItem(it.k, it.i); });
    on('#gSellAll', () => { G.close(); sellPick([...new Set(spares.map(r => r.it))], null); });
  }
  on('#gAgain', () => gachaDraw(1)); on('#gAgain10', () => gachaDraw(TEN));
  on('#gClose', () => G.close());
}
function gachaReveal(it, t, dup, again) {
  const n = (S.dup[it.id] | 0) + 1;
  modal(`<div class="gacha spin now t${t.k}" style="--tc:${t.col}">
  <div class="gstage"><div class="gprize">${slotIcon(it)}</div></div>
  <div class="grev"><span class="gt" style="--tc:${t.col}">${t.name}</span>
  <h3>${esc(it.name)}</h3><p class="dsub">${esc(it.desc)}</p>
  ${dup ? `<p class="gdup">You have <b>×${n}</b>. What do you want to do with the extra?</p>` : ''}
  <div class="acts">${dup && S.dup[it.id] > 0 ? `<button class="ghost" id="gSell">Sell…</button><button class="pri" id="gKeep">Keep (×${n} in bag)</button><button class="ghost" id="gGive">${ICON.gift}Give</button>` : ''}<button class="ghost" data-close>Close</button></div></div></div>`);
  const on = (id, f) => { const b = $(id); if (b) b.onclick = f; };
  on('#gKeep', () => { sfx.pop && sfx.pop(); closeModal(); });
  on('#gSell', () => sellPick([it], null));
  on('#gGive', () => giftPick(it, () => gachaReveal(it, t, true, true)));
}
// choose how many spares to sell: a stepper per item (1 / 5 / 10 / all), the total fish shows live
function sellPick(list, back) {
  list = list.filter(it => S.dup[it.id] > 0); if (!list.length) { back && back(); return; }
  const Q = {}; for (const it of list) Q[it.id] = list.length === 1 ? 1 : 0;
  const tot = () => list.reduce((a, it) => a + Q[it.id] * sellOf(it), 0), cnt = () => list.reduce((a, it) => a + Q[it.id], 0);
  const row = it => { const n = S.dup[it.id], q = Q[it.id], t = tierOf(it);
    return `<li data-id="${it.id}"><span class="pi svg">${slotIcon(it)}</span><span class="pn"><b>${esc(it.name)}</b><small><span class="gt" style="--tc:${t.col}">${t.name}</span> · ${n} spare${n > 1 ? 's' : ''} · ${coinSvg()}${sellOf(it)} each</small></span>
      <span class="qty"><button class="ghost" data-q="-1" ${q <= 0 ? 'disabled' : ''} aria-label="One less">−</button><b>${q}</b><button class="ghost" data-q="1" ${q >= n ? 'disabled' : ''} aria-label="One more">+</button></span>
      <span class="qchips">${[5, 10].filter(x => x < n).map(x => `<button class="${q === x ? 'pri' : 'ghost'}" data-set="${x}">${x}</button>`).join('')}<button class="${q === n ? 'pri' : 'ghost'}" data-set="${n}">All ${n}</button></span></li>`; };
  const draw = () => { const f = tot(), c = cnt();
    modal(`<div class="gacha sellp"><h3 class="bagh">${coinSvg()}<span>Sell spares</span></h3><p>Pick how many you want to sell. You always keep your own one.</p>
    <ul class="pocket sellq">${list.map(row).join('')}</ul>
    ${list.length > 1 ? `<div class="acts qall"><button class="ghost" id="spNone">None</button><button class="ghost" id="spAll">Select all</button></div>` : ''}
    <div class="acts"><button class="pri" id="spGo" ${c ? '' : 'disabled'}>${c ? `Sell ${c} · +${f.toLocaleString()} fish` : 'Pick an amount'}</button><button class="ghost" id="spBack">Back</button></div></div>`);
    $('#mdBody').onclick = e => {
      const b = e.target.closest('[data-q],[data-set]'); if (!b) return; const id = b.closest('li').dataset.id, n = S.dup[id] | 0;
      Q[id] = Math.max(0, Math.min(n, b.dataset.set ? +b.dataset.set : Q[id] + +b.dataset.q)); sfx.click && sfx.click(); draw();
    };
    const a = $('#spAll'), z = $('#spNone'); if (a) a.onclick = () => { for (const it of list) Q[it.id] = S.dup[it.id] | 0; draw(); }; if (z) z.onclick = () => { for (const it of list) Q[it.id] = 0; draw(); };
    $('#spBack').onclick = () => back ? back() : closeModal();
    $('#spGo').onclick = () => { let got = 0, k = 0; for (const it of list) for (let i = 0; i < Q[it.id]; i++) { const x = sellSpare(it, true); if (x === false) break; got += x; k++; }
      sfx.coin && sfx.coin(); save(); pushProgress(); renderTok(); pocketBtn();
      if (back) back(); else closeModal(); if (k) toast(`${coinSvg()} Sold <b>${k}</b> spare${k > 1 ? 's' : ''} for <b>${got.toLocaleString()} golden fish</b>.`, [], 5000); };
  };
  draw();
}
// sell one spare back to the machine (fish don't count towards your rank: you already earned them once)
function sellSpare(it, quiet) {
  if (!(S.dup[it.id] > 0)) return false; const f = sellOf(it);
  if (!--S.dup[it.id]) delete S.dup[it.id];
  if (!TESTER.on) S.tokens += f;
  if (!quiet) { sfx.coin && sfx.coin(); save(); pushProgress(); renderTok(); pocketBtn(); } return f;
}
// pick a friend (or type a name) and send them a spare
function giftPick(it, back) {
  if (!online()) { toast('Sign in to send gifts to other players.', [], 5000); return; }
  const G = { to: null, busy: false, msg: '' }; refreshFriends(true).then(() => { if (!G.to && !G.busy && $('#gpFr')) draw(); });
  const draw = () => {
    const fr = SOC.friends.filter(f => f.status === 'accepted').map(f => ({ uid: f.uid, ign: f.ign, on: !!onlineOf(f.uid) })).sort((a, b) => (b.on - a.on) || a.ign.localeCompare(b.ign));
    if (G.to) modal(`<div class="gacha gift"><h3 class="bagh">${ICON.gift}<span>Send a gift</span></h3><p>Give your spare <b>${esc(it.name)}</b> to <b>${esc(G.to.ign)}</b>? You keep your own one.</p>
      ${G.msg ? `<p class="wvmsg">${esc(G.msg)}</p>` : ''}<div class="acts"><button class="pri" id="gpSend" ${G.busy ? 'disabled' : ''}>${G.busy ? 'Sending…' : `Send to ${esc(G.to.ign)}`}</button><button class="ghost" id="gpBack">Back</button></div></div>`);
    else modal(`<div class="gacha gift"><h3 class="bagh">${ICON.gift}<span>Who is it for?</span></h3><p>Give your spare <b>${esc(it.name)}</b> to…</p>
      <div class="wvfr" id="gpFr">${fr.length ? fr.map((f, i) => `<button data-f="${i}"><i class="${f.on ? 'on' : ''}"></i>${esc(f.ign)}</button>`).join('') : '<p class="bage">No friends yet. Type their in-game name instead.</p>'}</div>
      <form class="wvname" id="gpName"><input id="gpIgn" maxlength="16" placeholder="Or type a player's name" autocomplete="off" aria-label="Player name"><button class="pri" ${G.busy ? 'disabled' : ''}>Next</button></form>
      ${G.msg ? `<p class="wvmsg">${esc(G.msg)}</p>` : ''}<div class="acts"><button class="ghost" id="gpBack">Cancel</button></div></div>`);
    $('#mdBody').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const f = fr[+b.dataset.f]; G.to = { uid: f.uid, ign: f.ign }; G.msg = ''; draw(); });
    const fm = $('#gpName'); if (fm) fm.onsubmit = async e => {
      e.preventDefault(); const nm = $('#gpIgn').value.trim(); if (!nm || G.busy) return; G.busy = true; G.msg = ''; draw();
      const r = await findPlayer(nm); G.busy = false;
      if (r.error) G.msg = r.error; else if (!r.data) G.msg = `No player called "${nm}".`; else if (r.data.id === AUTH.user.id) G.msg = "That's you! Pick someone else."; else G.to = { uid: r.data.id, ign: r.data.ign };
      draw();
    };
    $('#gpBack').onclick = () => { if (G.to) { G.to = null; G.msg = ''; draw(); } else back(); };
    const sb2 = $('#gpSend'); if (sb2) sb2.onclick = async () => {
      if (G.busy) return; if (!(S.dup[it.id] > 0)) { G.msg = 'That spare is gone already.'; draw(); return; }
      G.busy = true; G.msg = ''; draw(); const r = await sendGift(it, G.to, false); G.busy = false;
      if (!r.ok) { G.msg = r.msg || 'The gift could not be sent.'; draw(); return; }
      sfx.buy(); pocketBtn(); closeModal(); toast(`${ICON.gift} Your spare <b>${esc(it.name)}</b> is on its way to <b>${esc(G.to.ign)}</b>!`, [], 6000);
    };
  };
  draw();
}

/* ================= Wonder Vault ================= */
function openShop() {
  for (const k in keys) keys[k] = false; JOY.x = JOY.y = 0; freeLock(); $('#prompt').hidden = true; promptKey = '-';
  openVault({
    look: () => myLook(), tokens: () => TESTER.on ? Infinity : S.tokens, tester: () => TESTER.on, owns, temp: id => Math.ceil(tempLeft(id) / DAY_MS), coin: coinSvg, sfx: k => sfx[k] && sfx[k](), toast: h => toast(h, [], 6000),
    signedIn: online, uid: () => AUTH.user ? AUTH.user.id : '', packsBought: () => packsBought(), buyPack: pack => buyPack(pack), bind: why => openBind(why), adsOn, adFree: () => adFree(), buyAdFree: () => buyAdFree(),
    buy(it) {
      if (forever(it.id)) return { ok: true };
      if (it.gacha) return { ok: false, msg: `${it.name} only comes from the Kitty Gacha machines.` };
      if (!seasonOpen(it)) return { ok: false, msg: `${it.name} is ${SEASONS[it.season].badge.replace(/^\S+ /, '').toLowerCase()}. ${SEASONS[it.season].back}!` };
      if (!TESTER.on && S.tokens < it.price) return { ok: false, msg: 'Not enough golden fish yet.' };
      if (!TESTER.on) { S.earned = lifetime(); S.tokens -= it.price; }
      S.own.push(it.id); delete S.temp[it.id]; save(); pushProgress(); renderTok(); pocketBtn(); return { ok: true };
    },
    friends: () => SOC.friends.filter(f => f.status === 'accepted').map(f => ({ uid: f.uid, ign: f.ign, on: !!onlineOf(f.uid) })),
    findPlayer: async name => { const r = await findPlayer(name); return r.error ? { error: r.error } : r.data ? { uid: r.data.id, ign: r.data.ign } : { error: `No player called "${name}".` }; },
    sendGift, refreshFriends: () => refreshFriends(true),
    wear: wearItem, wearAll, ride: (on, id) => setRide(on, id), riding: () => RIDE.on && RIDE.sc ? 'rs' + RIDE.sc.design : '',
    onClose() { cvEl.focus({ preventScroll: true }); updLockMsg(); if (MODE === 'world' && playing) { playSong(S.muted ? null : ZONES[S.zone].song); startAmb(ZONES[S.zone].amb); } },
  });
  playSong(S.muted ? null : 'vault'); stopAmb(); updLockMsg();
}
// put on (i = 1..10) or take off (i = 0) a Wonder Vault item, save it and show everyone
/* ---------- gifts: buy an item for someone, or give away one you own ---------- */
// to: { uid, ign }; buy: pay for a new one (true) or hand over your own (false)
async function sendGift(it, to, buy) {
  if (!online()) return { ok: false, msg: 'Sign in to send gifts.' };
  if (!to || to.uid === AUTH.user.id) return { ok: false, msg: "You can't send a gift to yourself." };
  if (buy && it.gacha) return { ok: false, msg: `${it.name} only comes from the Kitty Gacha machines.` };
  if (buy && !seasonOpen(it)) return { ok: false, msg: `${it.name} can only be bought at ${SEASONS[it.season].name}.` };
  if (buy && !TESTER.on && S.tokens < it.price) return { ok: false, msg: 'Not enough golden fish yet.' };
  if (!buy && !forever(it.id)) return { ok: false, msg: tempLeft(it.id) ? 'Daily-reward items are only borrowed for 30 days, so they can\'t be given away.' : it.ride ? "That scooter isn't in your garage." : "That isn't in your wardrobe." };
  if ((await ownedBy(to.uid)).includes(it.id)) return { ok: false, msg: `${to.ign} already has ${it.name}.` };
  const pend = await sentTo(AUTH.user.id, to.uid);
  if (pend.missing) return { ok: false, msg: 'Gifts need a one-time setup: run supabase/gifts.sql in Supabase.' };
  if ((pend.data || []).some(g => g.item === it.id)) return { ok: false, msg: `A ${it.name} is already on its way to ${to.ign}.` };
  const r = await sendGiftRow(AUTH.user.id, to.uid, it.id);
  if (r.missing) return { ok: false, msg: 'Gifts need a one-time setup: run supabase/gifts.sql in Supabase.' };
  if (r.oldCheck && it.ride) return { ok: false, msg: 'Scooter gifts need a one-time setup: run supabase/gifts-rides.sql in Supabase.' };
  if (r.error) return { ok: false, msg: r.error };
  if (buy) { if (!TESTER.on) { S.earned = lifetime(); S.tokens -= it.price; } }
  else if ((S.dup[it.id] | 0) > 0) { if (!--S.dup[it.id]) delete S.dup[it.id]; } // give a spare: the one you have stays
  else {
    if (it.ride) { if (RIDE.on && RIDE.sc && RIDE.sc.design === it.i) setRide(false); }
    else if ((myLook()[it.k] | 0) === it.i) wearItem(it.k, 0);
    S.own = S.own.filter(x => x !== it.id); if (S.ride === it.id) S.ride = '';
    if (RIDE.on && !ownsRide()) setRide(false);
  }
  save(); pushProgress(); renderTok();
  if (SOC.lobby) SOC.lobby.dm(to.uid, { k: 'gift', n: AUTH.profile.ign }); // if they are online, they open it right away
  notify(`You sent <b>${esc(it.name)}</b> to <b>${esc(to.ign)}</b>. They will see it in their notifications.`, { ic: 'item:' + it.id, quiet: true });
  return { ok: true };
}
// open any gifts waiting for me: add them to my wardrobe, save, then remove them from the table
let giftBusy = false;
async function openMyGifts() {
  if (!online() || giftBusy) return; giftBusy = true;
  try {
    const r = await giftsFor(AUTH.user.id); const rows = (r.data || []).filter(g => itemOf(g.item)); if (!rows.length) return;
    const fresh = rows.filter(g => !forever(itemOf(g.item).id));
    for (const g of fresh) { const id = itemOf(g.item).id; if (!forever(id)) S.own.push(id); delete S.temp[id]; }
    if (fresh.length) { save(); const u = await updateProfile(AUTH.user.id, progressRow()); if (u.error) return; if (u.data) AUTH.profile = u.data; } // only open them once they are safely saved
    await openGifts(rows.map(g => g.id));
    const names = await namesOf([...new Set(rows.map(g => g.sender))]);
    for (const g of rows) {
      const it = itemOf(g.item), who = esc(names[g.sender] || 'A friend'), got = fresh.includes(g);
      notify(got ? `🎁 <b>${who}</b> sent you a gift: <b>${esc(it.name)}</b>!` : `🎁 <b>${who}</b> sent you <b>${esc(it.name)}</b>, but you already had it.`, { ic: 'item:' + it.id, act: got ? { k: it.ride ? 'ride' : 'wear', id: it.id } : null, ttl: 20000 });
    }
    if (fresh.length) sfx.buy();
  } finally { giftBusy = false; }
}
setInterval(() => { if (online() && !document.hidden) openMyGifts(); }, 45000);
// golden fish sent by the owner: wait until the player stands in the town with nothing open, then show the present
const FG = { rows: [], who: '', busy: false, off: false, t: 0 };
async function fishGiftTick() {
  if (!online() || document.hidden || FG.busy || FG.off) return; const me = AUTH.user.id;
  if (FG.who !== me) { FG.who = me; FG.rows = []; FG.t = 0; }
  const calm = () => playing && MODE === 'world' && !overlayOpen() && !$('#fade').classList.contains('on');
  FG.busy = true;
  try {
    if (!FG.rows.length) { if (Date.now() - FG.t < 120000) return; FG.t = Date.now(); const q = await fishGifts(me); if (q.missing) { FG.off = true; return; } if (FG.who === me) FG.rows = q.data || []; }
    if (!FG.rows.length || !calm()) return;
    const rows = FG.rows; FG.rows = []; let got = 0; const from = [];
    for (const g of rows) { const f = await openFishGift(g.id); if (f > 0 && AUTH.user && AUTH.user.id === me) { got += f; S.tokens += f; const n = safeStr(g.from_name, 24) || 'A friend'; if (!from.includes(n)) from.push(n); } }
    if (!got) return;
    saveNow(); clearTimeout(progT); const u = await updateProfile(me, progressRow()); if (u.data) AUTH.profile = u.data; else pushProgress(); renderTok(); // saved to the account at once
    const who = `<b>${from.map(esc).join('</b> and <b>')}</b>`, n = got.toLocaleString();
    notify(`🎁 ${who} sent you <b>${n} golden fish</b>!`, { ic: 'fish', quiet: calm() }); sfx.buy(); if (!calm()) return;
    freeLock(); modal(`<div class="egift win"><h3>A present for you, ${esc(AUTH.profile.ign)}!</h3>${giftBox()}<p>${who} sent you</p><p class="fgn">${coinSvg()}<b>+${n}</b></p><p>golden fish. You now have <b>${S.tokens.toLocaleString()}</b>.</p><div class="acts"><button class="pri big" data-close>Thank you!</button></div></div>`);
  } finally { FG.busy = false; }
}
setInterval(fishGiftTick, 4000);

function wearItem(k, i) { wearAll({ [k]: i }); }
// put on (or take off, with 0) several things at once: { slot: item number }
function wearAll(p) {
  const l = myLook(); let any = false;
  for (const [k, i] of Object.entries(p)) if (!i || owns(itemId(k, i))) { l[k] = i; any = true; }
  if (!any) return;
  if (online()) { AUTH.profile.look = KITTY(l); updateProfile(AUTH.user.id, { look: KITTY(l) }).then(r => { if (r && r.data) AUTH.profile = r.data; }); }
  else { S.lk = l; save(); }
  rebuildMe(); mpPush(true);
}
$('#wvClose').onclick = () => closeVault();

const roomRange = d => d.rooms[0] === d.rooms[1] ? `${d.rooms[0]} rooms` : `${d.rooms[0]}–${d.rooms[1]} room${d.rooms[1] > 1 ? 's' : ''}`;

/* ================= labels (name tags, bubbles, golden fish chips) ================= */
const LBL = new Map(); let lblFrame = 0, AVOID = []; // screen boxes of the HUD buttons that labels keep clear of
function lab(key, cls, make) { let o = LBL.get(key); if (!o) { const el = document.createElement(cls === 'tokchip' ? 'button' : 'div'); el.className = cls; $('#labels').appendChild(el); o = { el, f: 0, txt: null }; make && make(el, o); LBL.set(key, o); } o.f = lblFrame; return o; }
function clearLabels() { for (const o of LBL.values()) o.el.remove(); LBL.clear(); }
const pv = new V3();
function place(o, x, y, z, maxD = 60) {
  pv.set(x, y, z); const d = pv.distanceTo(camera.position); pv.project(camera);
  if (pv.z > 1 || d > maxD || Math.abs(pv.x) > 1.2 || Math.abs(pv.y) > 1.2) { o.el.style.display = 'none'; return false; }
  o.el.style.display = ''; const W = innerWidth, H = innerHeight; let sx = (pv.x * .5 + .5) * W, sy = (-pv.y * .5 + .5) * H, op = 1;
  if (o.mt !== o.txt || !o.mw) { o.mw = o.el.offsetWidth; o.mh = o.el.offsetHeight; o.mt = o.txt; }
  const w = o.mw, h = o.mh, bub = o.el.classList.contains('bub') || o.el.classList.contains('wpop'); // speech bubbles and wish blessings slide clear of the HUD instead of fading
  // whatever the screen (phone, tablet, portrait or landscape): labels never hide under the HUD buttons.
  // A speech bubble stays whole: it is kept on screen and slides below any button it would cover;
  // name tags and mission signs fade out as they slide under a button.
  if (bub) sx = clamp(sx, w / 2 + 4, Math.max(w / 2 + 4, W - w / 2 - 4));
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const r of AVOID) {
      const l = sx - w / 2, t = sy - h, ox = Math.min(sx + w / 2, r.r) - Math.max(l, r.l), oy = Math.min(sy, r.b) - Math.max(t, r.t);
      if (ox <= 0 || oy <= 0) continue;
      if (bub && r.t < H * .5 && r.b + 4 + h < H * .8) { sy = r.b + 4 + h; moved = true; }
      else if (bub && (r.l + r.r) / 2 > sx && r.l - w / 2 - 4 >= w / 2 + 4) { sx = r.l - w / 2 - 4; moved = true; } // no room below: slide left of it
      else if (bub && (r.l + r.r) / 2 <= sx && r.r + w / 2 + 4 <= W - w / 2 - 4) { sx = r.r + w / 2 + 4; moved = true; } // or right of it
      else op = Math.min(op, clamp(1 - (ox * oy) / (w * h) * 1.6, 0, 1));
    }
    if (!moved) break;
  }
  if (bub || (sy > 0 && o.el.classList.contains('tokchip'))) sy = Math.max(sy, h + 4); o.sx = sx; o.sy = sy;
  if (o.op !== op) { o.op = op; o.el.style.opacity = op < 1 ? op.toFixed(2) : ''; o.el.style.visibility = op < .05 ? 'hidden' : ''; }
  o.el.style.transform = `translate(${sx}px,${sy}px) translate(-50%,-100%)`; return true;
}
// the on-screen boxes of the world HUD (top buttons, mini map, pocket, party bar, route chip), measured live
// so the label dodging works on any phone, tablet, notch or orientation
const AVOID_SEL = ['#whud .hud-l', '#whud .hud-r', '#mini', '#miniTip', '#partyBar', '#navChip', '#prompt'];
function measureAvoid() {
  AVOID.length = 0; if (MODE !== 'world' || $('#whud').hidden) return;
  for (const q of AVOID_SEL) { const e = $(q); if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') continue; const r = e.getBoundingClientRect(); if (r.width > 2 && r.height > 2) AVOID.push({ l: r.left - 4, t: r.top - 4, r: r.right + 4, b: r.bottom + 4 }); }
}
function updateLabels(t) {
  lblFrame++; if (lblFrame % 10 === 1 || AVOID.dirty) { AVOID.dirty = false; measureAvoid(); }
  const Z = WORLD.Z;
  if (MODE === 'world' && Z && playing) {
    const nA = AVOID.length; for (const m of [...Z.missions].sort((a, b) => Math.hypot(a.x - WP.pos.x, a.z - WP.pos.z) - Math.hypot(b.x - WP.pos.x, b.z - WP.pos.z))) { // nearest first; one further away fades instead of lying on top
      const mm = MISSIONS[m.id], d = DIFF[mm.diff], st = S.ms[m.id];
      const o = lab('tok' + m.id, 'tokchip', (el) => { el.style.setProperty('--dc', d.color); el.addEventListener('click', () => openMission(m.id)); });
      const ns = starsOf(m.id, st), txt = `${coinSvg()}<span><small>${d.name}</small> ${starRow(ns)}<br>${esc(mm.name)}${st ? `<em>Best ${fmt(st.best)}</em>` : ''}</span>`; if (o.txt !== txt) { o.el.innerHTML = txt; o.txt = txt; o.el.classList.toggle('done', !!st); o.el.setAttribute('aria-label', `${mm.name}, ${d.name}, ${ns} of 3 stars${st ? `, best time ${fmt(st.best)}` : ''}. Open mission`); }
      const wp = new V3(); m.tok.getWorldPosition(wp); if (place(o, wp.x, wp.y + .9, wp.z, 75) && (o.op == null || o.op > .3)) AVOID.push({ l: o.sx - o.mw / 2, r: o.sx + o.mw / 2, t: o.sy - o.mh, b: o.sy });
    } AVOID.length = nA;
    // a blessing popping up over the wishing fountain
    const wp2 = Z.wishPop; if (wp2) { const age = performance.now() / 1000 - wp2.t0; if (age < 4.2) { const o = lab('wish' + wp2.n, 'wpop'); const txt = (wp2.who ? `<small>${esc(wp2.who)} made a wish</small>` : '') + esc(wp2.text); if (o.txt !== txt) { o.el.innerHTML = `<span>${txt}</span>`; o.txt = txt; } place(o, wp2.x, 2.7 + Math.min(1, age) * .5, wp2.z, 70); } else Z.wishPop = null; }
    for (const n of Z.npcs) {
      if (!n.bubble || n.lens) continue; const p = n.av.g.position;
      const o = lab('npc' + n.name, 'bub'); if (o.txt !== n.bubble) { o.el.replaceChildren(); const b = document.createElement('b'); b.textContent = n.name; o.el.append(b, document.createTextNode(n.bubble)); o.txt = n.bubble; }
      place(o, p.x, 2.25, p.z, 26);
    }
    if (chatMine && t < chatMine.until) { const o = lab('me-bub', 'bub'); if (o.txt !== chatMine.text) { o.el.replaceChildren(); const b = document.createElement('b'); b.textContent = myName(); o.el.append(b, document.createTextNode(chatMine.text)); o.txt = chatMine.text; } place(o, WP.pos.x, WP.y + 2.3 + (WP.rideY || 0), WP.pos.z, 40); }
    for (const [k, p] of PEERS) {
      if (!p.av || !p.av.g.visible) continue; const g = p.av.g.position;
      const pt = inMyParty(p.u), nm = pt ? '★ ' + p.name : p.name; const o = lab('pn' + k, 'lbl'); if (o.txt !== nm) { o.el.textContent = nm; o.txt = nm; o.el.classList.toggle('pty', pt); } place(o, g.x, 2.15 + (p.up || 0), g.z, pt ? 90 : 50);
      if (p.say && t < p.sayUntil) { const ob = lab('pb' + k, 'bub'); if (ob.txt !== p.say) { ob.el.replaceChildren(); const b = document.createElement('b'); b.textContent = p.name; ob.el.append(b, document.createTextNode(p.say)); ob.txt = p.say; } place(ob, g.x, 2.55 + (p.up || 0), g.z, 40); }
    }
  }
  if (MODE === 'room' && !CLOSE.on) for (const [u, pa] of PAV) { if (!pa.av.g.visible) continue; const g = pa.av.g.position; const o = lab('pa' + u, 'lbl pty'); if (o.txt !== pa.n) { o.el.textContent = '★ ' + pa.n; o.txt = pa.n; } place(o, g.x, 2.05, g.z, 30); }
  for (const [k, o] of LBL) if (o.f !== lblFrame) { o.el.remove(); LBL.delete(k); }
}

/* ================= detail by distance (keeps phones smooth) ================= */
// Kitties far away drop their fur and tiny bits; whole things far across the zone are taken out of the scene
// until you come closer (taken out rather than hidden, so the game's own show/hide of them still works).
let CARP = null;
let lodT = 0; const CULL = { z: null, info: new Map(), out: new Set() };
function cullRestore() { for (const o of CULL.out) { const f = CULL.info.get(o); if (f) f.parent.add(o); } CULL.out.clear(); CULL.info.clear(); CULL.z = null; }
function lodTick() {
  const Z = WORLD.Z; if (!Z || window.__noCull) return; const cx = camera.position.x, cz = camera.position.z, up = 1 + (WP.rideY || 0) / 22; // (from high up you see further; __noCull: tools/pano.js photographs whole zones)
  const lodAv = av => { if (av && av.lod) av.lod(Math.hypot(av.g.position.x - cx, av.g.position.z - cz) * gq().lod); };
  for (const n of Z.npcs) lodAv(n.av); for (const m of Z.showroom || []) lodAv(m);
  // other players: the nearest few with their fur, the rest in the simple version (a handful of draws each); friends in your party first
  const near = []; for (const o of PEERS.values()) if (o.at && o.z === S.zone && !o.m) near.push([Math.hypot(o.tgt.x - WP.pos.x, o.tgt.z - WP.pos.z) * (o.av && !o.av.plain ? .85 : 1) * (inMyParty(o.u) ? .5 : 1), o]);
  near.sort((a, b) => a[0] - b[0]); let built = 0;
  near.forEach(([, o], i) => { o.hide = i >= gq().crowd; if (!o.av) return; const r = Math.hypot(o.av.g.position.x - cx, o.av.g.position.z - cz), d = r * gq().lod, s = i >= gq().full || d > 17; if (s && !o.av.hasPlain && built++) return; o.av.simple(s, r < 13); if (!s) o.av.lod(d); });
  if (CULL.z !== Z) { // new zone: measure everything once; big groups that spread over the zone are looked inside
    CULL.z = Z; wxQuality(); CULL.info.clear(); CULL.out.clear(); const box = new THREE.Box3(), sp = new THREE.Sphere(), wp = new THREE.Vector3(); Z.group.updateMatrixWorld(true);
    const scan = (par, depth) => { for (const o of par.children) { if (o.isLight || o.isCamera || o.userData.noCull || o.userData.fur) continue; box.setFromObject(o); if (box.isEmpty()) continue; box.getBoundingSphere(sp);
      if (sp.radius > 40) { if (depth < 2 && o.children.length > 3 && !o.isInstancedMesh) scan(o, depth + 1); continue; }
      wp.copy(o.position).applyMatrix4(par.matrixWorld); CULL.info.set(o, { parent: par, dx: sp.center.x - wp.x, dz: sp.center.z - wp.z, r: sp.radius }); } };
    scan(Z.group, 0);
  }
  const wp = CULL.v || (CULL.v = new THREE.Vector3());
  for (const [o, f] of CULL.info) {
    wp.copy(o.position).applyMatrix4(f.parent.matrixWorld);
    const d = Math.hypot(wp.x + f.dx - cx, wp.z + f.dz - cz) - f.r, far = d > (70 + f.r * 3.5) * gq().cull * up, isOut = CULL.out.has(o);
    if (far && !isOut) { if (o.parent === f.parent) { f.parent.remove(o); CULL.out.add(o); } }
    else if (!far && isOut) { f.parent.add(o); CULL.out.delete(o); }
  }
}

/* ================= minimap ================= */
const mini = $('#mini'), mg = mini.getContext('2d'); let miniT = 0;
// where the gold route goes: a picked place on this map (NAV.pt) or the road out to the next area
function navTarget() { if (NAV.pt) return NAV.pt; const g = navGate(); return g ? { x: g.x, z: g.z } : null; }
function navRoute() { const Z = WORLD.Z, t = navTarget(); if (!Z || !t) { NAV.route = null; return null; }
  // (found once, then followed: only looked up again when you leave it)
  let R0 = NAV.route; if (R0 && (R0.z !== Z || R0.x !== t.x || R0.y !== t.z)) R0 = null;
  if (R0) { const x = WP.pos.x, z = WP.pos.z; let best = 1e9, bi = 0, far = 0; for (let i = R0.i; i < R0.pts.length && far < 6; i++) { const a = R0.pts[i - 1], b = R0.pts[i], ux = b[0] - a[0], uz = b[1] - a[1], l2 = ux * ux + uz * uz || 1e-6, u = clamp(((x - a[0]) * ux + (z - a[1]) * uz) / l2, 0, 1), d = Math.hypot(a[0] + ux * u - x, a[1] + uz * u - z); if (d < best - .05) { best = d; bi = i; } far += i > R0.i ? Math.sqrt(l2) : Math.sqrt(l2) * (1 - u); } if (best < 1.8) R0.i = bi; else R0 = null; }
  if (!R0) R0 = NAV.route = { x: t.x, y: t.z, z: Z, i: 1, pts: findRoute(Z, WP.pos.x, WP.pos.z, t.x, t.z) };
  const pts = [[WP.pos.x, WP.pos.z], ...R0.pts.slice(R0.i)]; return pts; }
function drawMini() {
  const Z = WORLD.Z; if (!Z || MODE !== 'world' || !playing) return;
  const W2 = mini.width, c = W2 / 2, sc = c / 55; mg.clearRect(0, 0, W2, W2);
  mg.save(); mg.beginPath(); mg.arc(c, c, c - 2, 0, 7); mg.clip();
  const cs = Math.cos(WP.yaw), sn = Math.sin(WP.yaw);
  const tr = (x, z) => { const dx = x - WP.pos.x, dz = z - WP.pos.z; const rx = dx * cs - dz * sn, rz = dx * sn + dz * cs; return [c + rx * sc, c + rz * sc]; };
  // the street map, turned so the way you face is up
  mg.save(); mg.translate(c, c); mg.scale(sc, sc); mg.rotate(WP.yaw); mg.translate(-WP.pos.x, -WP.pos.z);
  if (drawPic(mg, Z, 'top')) { mg.fillStyle = 'rgba(255,250,252,.16)'; mg.fillRect(WP.pos.x - 60, WP.pos.z - 60, 120, 120); } else drawLayers(mg, Z, sc);
  drawRoute(mg, navRoute(), sc, performance.now() / 1000);
  mg.restore();
  mg.fillStyle = '#a583f0'; mg.strokeStyle = '#fff'; mg.lineWidth = 1.5; for (const n of Z.npcs) { const [x, y] = tr(n.av.g.position.x, n.av.g.position.z); mg.beginPath(); mg.arc(x, y, 3.6, 0, 7); mg.fill(); mg.stroke(); }
  for (const p of PEERS.values()) if (p.av && p.av.g.visible) { const [x, y] = tr(p.av.g.position.x, p.av.g.position.z); mg.fillStyle = inMyParty(p.u) ? '#ffb03a' : '#3fd17a'; mg.beginPath(); mg.arc(x, y, inMyParty(p.u) ? 7 : 5, 0, 7); mg.fill(); }
  mg.restore();
  for (const m of Z.missions) { let [x, y] = tr(m.x, m.z); const dx = x - c, dy = y - c, l = Math.hypot(dx, dy); if (l > c - 12) { x = c + dx / l * (c - 12); y = c + dy / l * (c - 12); } mg.fillStyle = DIFF[MISSIONS[m.id].diff].color; mg.beginPath(); mg.arc(x, y, 9, 0, 7); mg.fill(); mg.strokeStyle = '#fff'; mg.lineWidth = 3; mg.stroke(); }
  for (const sp of Z.spots) { if (!['vault', 'fw', 'wish'].includes(sp.kind)) continue; let [x, y] = tr(sp.cx, sp.cz); const dx = x - c, dy = y - c, l = Math.hypot(dx, dy); if (l > c - 12) { x = c + dx / l * (c - 12); y = c + dy / l * (c - 12); } mg.strokeStyle = '#fff'; mg.lineWidth = 2.5; mg.beginPath(); if (sp.kind === 'vault') { mg.fillStyle = '#ffc23a'; mg.arc(x, y, 8, 0, 7); } else { mg.fillStyle = '#8a6ad8'; for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2 - PI / 2, r = k % 2 ? 3.5 : 8.5; mg.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } mg.closePath(); } mg.stroke(); mg.fill(); if (sp.kind === 'vault') { mg.fillStyle = '#fff'; mg.font = '800 10px Nunito'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText('V', x, y + .5); } }
  for (const sp of Z.spots) if (GAMES[sp.kind]) { const [x, y] = tr(sp.cx, sp.cz); if (Math.hypot(x - c, y - c) < c - 14) drawBadge(mg, sp.kind, x, y, 13); }
  const ng = navGate(); for (const q of Z.gates || []) { let [x, y] = tr(q.x, q.z); const dx = x - c, dy = y - c, l = Math.hypot(dx, dy); if (l > c - 12) { x = c + dx / l * (c - 12); y = c + dy / l * (c - 12); } mg.fillStyle = q === ng ? '#ffb03a' : '#5ac8e8'; mg.strokeStyle = '#fff'; mg.lineWidth = 2.5; mg.beginPath(); mg.roundRect(x - 8, y - 8, 16, 16, 5); mg.fill(); mg.stroke(); mg.fillStyle = '#fff'; mg.font = '800 11px Nunito'; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText('➜', x, y + .5); }
  mg.fillStyle = '#ff5c96'; mg.strokeStyle = '#fff'; mg.lineWidth = 3; mg.beginPath(); mg.moveTo(c, c - 12); mg.lineTo(c + 8, c + 9); mg.lineTo(c, c + 4); mg.lineTo(c - 8, c + 9); mg.closePath(); mg.stroke(); mg.fill();
}

/* ================= mission card ================= */
function rules(d) {
  return {
    limit: d.limit ? `${fmt(d.limit)} total` : d.limitRoom ? `${d.limitRoom / 60} min per room` : 'No limit',
    hints: d.hints === Infinity ? 'Unlimited' : `${d.hints} for the run${d.hintPen ? ` (+${d.hintPen}s each)` : ''}`,
    wrong: !d.jam ? 'No penalty' : d.pen ? `+${d.pen}s each, jams ${d.jam}s after 3` : `Jams ${d.jam}s after 3 wrong`
  };
}
function rewardRows(d) {
  const r = [['First escape', d.first], ['Escaping again', d.repeat]];
  r.push([d.par ? `Beat the expected time (${fmt(d.par)})` : `Beat the expected time (${fmt(d.parRoom)} per room)`, d.fast]);
  if (d.lightning) r.push([`Lightning run, under ${fmt(d.lightning)}`, d.lightningBonus]);
  r.push(['No hints used', d.nohint], ['Each lucky fish you find', 1]);
  return r;
}
function openMission(id) {
  const m = MISSIONS[id], d = DIFF[m.diff], st = S.ms[id], ru = rules(d); freeLock(); sfx.click();
  warmRoom(id, S.run && S.run.mid === id ? S.run.idx : 0, S.run && S.run.mid === id && S.run.cond || condAt().cond);
  const run = S.run && S.run.mid === id ? S.run : null, pty = !!(SOC.party && SOC.members.length > 1);
  modal(`<div class="mcard"><span class="dtag" style="--dc:${d.color}">${d.name}</span><h3 style="margin-top:8px">${esc(m.name)}</h3>
  <p style="margin:0;color:var(--mute)">${esc(m.blurb)}</p>
  <div class="mfacts"><div><b>${roomRange(d)}</b><span>to escape in a row</span></div><div><b>${ru.limit}</b><span>time limit</span></div><div><b>${d.hints === Infinity ? '∞' : d.hints}</b><span>hints${d.hintPen ? `, +${d.hintPen}s each` : ''}</span></div><div><b>${d.jam ? (d.pen ? `+${d.pen}s` : 'Jams') : 'None'}</b><span>wrong-code penalty</span></div></div>
  <b>Rewards</b><ul class="rew">${rewardRows(d).map(([a, b]) => `<li><span>${a}</span><b>+${b} golden fish</b></li>`).join('')}</ul>
  ${d.rooms[1] > 1 ? `<p class="roomf">${coinSvg()}<span><b>+${roomFish(id)} for each room you clear without a hint</b>, yours to keep even if you don't finish (once a day). Escape the last room to get all the rest.</span></p>` : ''}
  ${d.limit || d.limitRoom ? `<div class="warn">The clock counts down. Run out of time and the mission ends: you only keep the fish from the rooms you cleared. Wrong codes ${d.pen ? `add ${d.pen} seconds and ` : ''}jam the lock after 3 tries in a row.</div>` : d.jam ? `<div class="warn">Guess wrong 3 times in a row and the lock jams for ${d.jam} seconds.</div>` : ''}
  ${(() => { const c = condAt(), q = questFor(id); return `<p class="wxline">${WX_ICON[c.cond === 'snow' ? 'snow' : c.cond === 'rain' ? 'rain' : c.phase]} <b>${esc(condLabel(c))}</b> right now: ${{ night: 'the rooms are dark (you carry a lantern), and a light puzzle may be waiting.', rain: 'rain on the roof, and a reading puzzle may be waiting.', snow: 'snow drifts inside, and a number puzzle may be waiting.', day: 'bright rooms, and a gadget puzzle may be waiting.' }[c.cond]}</p>${q ? `<p class="wxline">☃️ The snowman's <b>${esc(QITEM[q].n.toLowerCase())}</b> is hidden in the first room.</p>` : ''}`; })()}
  ${(() => { const b = starBits(id, st); return `<div class="mstar"><div class="msh">${starRow(starsOf(id, st), 'stars big')}<span>${st ? `<b>Your best: ${fmt(st.best)}</b><small>Escaped ${st.clears}× · beat it to set a new record</small>` : '<b>Not escaped yet</b><small>Earn up to 3 stars for the leaderboard</small>'}</span></div><ul>${[[1, 'Escape'], [2, `Beat the expected time (${d.par ? fmt(d.par) : `${fmt(d.parRoom)} per room`})`], [4, 'Use no hints']].map(([k, t]) => `<li class="${b & k ? 'got' : ''}"><i>★</i>${t}</li>`).join('')}</ul></div>`; })()}
  <p style="margin:8px 0 0;color:var(--mute);font-size:14px">Codes change every run.</p>
  <div class="acts">${run ? `<button class="ghost" id="mRes">Resume at room ${run.idx + 1} of ${run.n}</button>` : ''}<button class="ghost" data-close>Not now</button>${pty ? (iLead() ? `<button class="ghost" id="mSolo">Enter alone</button><button class="pri" id="mParty">Enter with party (${SOC.members.length})</button>` : `<button class="pri" id="mGo">Enter alone</button>`) : '<button class="pri" id="mGo">Enter the room</button>'}</div>${pty && !iLead() ? `<p class="hint2" style="text-align:right">Only your party leader, ${esc(safeStr(leaderOf() && leaderOf().n, 16))}, can start a party mission.</p>` : ''}</div>`);
  if ($('#mGo')) $('#mGo').onclick = () => { closeModal(); startMission(id, null); };
  if ($('#mSolo')) $('#mSolo').onclick = () => { closeModal(); startMission(id, null); };
  if ($('#mParty')) $('#mParty').onclick = () => { closeModal(); partyStart(id); };
  if (run) $('#mRes').onclick = () => { closeModal(); startMission(id, run); };
}

/* ================= ROOM (first person) ================= */
const PL = { pos: new V3(), yaw: 0, pitch: -.05, phase: 0, goto: null, stuckT: 0 };
const REACH = 2.4, RAD = .28;
function blocked(x, z) {
  const b = R.bounds;
  if (b.rect && (Math.abs(x) > b.rect[0] - RAD || Math.abs(z) > b.rect[1] - RAD)) return true;
  for (const c of R.cols) { if (R.held && c.o === R.held.obj) continue; const cx = clamp(x, c.x0, c.x1), cz = clamp(z, c.z0, c.z1); if ((x - cx) ** 2 + (z - cz) ** 2 < RAD * RAD) return true; }
  return false;
}
// The free floor of this room: every spot you can really walk to (flood fill on a fine grid, starting at the door side).
// Party members each get their own free spot, and anyone who ever ends up inside furniture is moved to the nearest one.
function freeFloor(R0 = R) {
  const G = .15, b = R0.bounds.rect || [R0.dims.W / 2, R0.dims.D / 2], nx = Math.floor(b[0] / G), nz = Math.floor(b[1] / G), key = (i, j) => (i + nx) * (nz * 2 + 1) + j + nz, open = new Uint8Array((nx * 2 + 1) * (nz * 2 + 1)); let best = [];
  for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) if (!blocked(i * G, j * G)) open[key(i, j)] = 1;
  for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) if (open[key(i, j)] === 1) { const q = [[i, j]]; open[key(i, j)] = 2; for (let n = 0; n < q.length; n++) { const [a, c] = q[n]; for (const [e, g] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = a + e, r = c + g; if (Math.abs(p) > nx || Math.abs(r) > nz || open[key(p, r)] !== 1) continue; open[key(p, r)] = 2; q.push([p, r]); } } if (q.length > best.length) best = q; }
  return best.map(([i, j]) => [i * G, j * G]);
}
function freeSpot(x, z, floor = freeFloor(), taken = []) { let bp = null, bd = 1e9; for (const p of floor) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && !taken.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < .62)) { bd = d; bp = p; } } return bp || floor[0] || [x, z]; }
function spawnSpots(n) { const f = freeFloor(), sp = R.spawn, out = []; for (let i = 0; i < n; i++) { const off = [0, .9, -.9, 1.8][i] || 0; out.push(freeSpot(sp.x + Math.cos(sp.yaw) * off, sp.z - Math.sin(sp.yaw) * off, f, out)); } return out; }
function updatePlayer(dt) {
  if (blocked(PL.pos.x, PL.pos.z)) { const [x, z] = freeSpot(PL.pos.x, PL.pos.z); PL.pos.x = x; PL.pos.z = z; } // never stuck inside something
  if (overlayOpen()) { PL.goto = null; } else {
    const [f, s] = moveInput();
    if (keys.ArrowLeft) PL.yaw += 1.9 * dt; if (keys.ArrowRight) PL.yaw -= 1.9 * dt;
    const fw = new V3(-Math.sin(PL.yaw), 0, -Math.cos(PL.yaw)), rt = new V3(Math.cos(PL.yaw), 0, -Math.sin(PL.yaw));
    let mv = new V3().addScaledVector(fw, f).addScaledVector(rt, s);
    if (mv.lengthSq() > .01) PL.goto = null;
    if (PL.goto) { const g = PL.goto, d = Math.hypot(g.x - PL.pos.x, g.z - PL.pos.z); if (d < g.reach) { PL.goto = null; if (g.then) tryInteract(g.then); } else { mv.set(g.x - PL.pos.x, 0, g.z - PL.pos.z).normalize(); } }
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 3.2 : 2.1) * dt, ox = PL.pos.x, oz = PL.pos.z;
    if (mv.lengthSq() > 0) {
      const nx = PL.pos.x + mv.x * sp; if (!blocked(nx, PL.pos.z)) PL.pos.x = nx;
      const nz = PL.pos.z + mv.z * sp; if (!blocked(PL.pos.x, nz)) PL.pos.z = nz;
      const moved = Math.hypot(PL.pos.x - ox, PL.pos.z - oz);
      if (PL.goto) { if (moved < sp * .2) { PL.stuckT += dt; if (PL.stuckT > .5) { const g = PL.goto; PL.goto = null; PL.stuckT = 0; if (g.then) say("Can't get closer from here. Let me walk around."); } } else PL.stuckT = 0; }
      if (moved > 0) { const p0 = PL.phase; PL.phase += moved * 3.4; if (Math.floor(p0 / PI) !== Math.floor(PL.phase / PI)) sfx.step(); }
    }
  }
  camera.position.set(PL.pos.x, 1.62 + (RM ? 0 : Math.sin(PL.phase) * .035), PL.pos.z);
  camera.rotation.set(PL.pitch, PL.yaw, 0); CLOSE.cam(dt); // up to the safe's door while its picture puzzle is open
}
const ray = new THREE.Raycaster(); ray.layers.set(0);
function pick(nx, ny) {
  ray.setFromCamera({ x: nx, y: ny }, camera);
  for (const h of ray.intersectObject(R.group, true)) {
    if (h.object.userData.noRay) continue;
    if (R.held) { let o = h.object, skip = false; while (o) { if (o === R.held.obj) { skip = true; break; } o = o.parent; } if (skip) continue; }
    let o = h.object; while (o && !o.userData.it) o = o.parent;
    return { hit: h, it: o ? o.userData.it : null };
  }
  return null;
}
function act(nx, ny) {
  if (!R || R.done || CLOSE.busy || overlayOpen()) return;
  if (R.held) return drop();
  const res = pick(nx, ny); if (!res) return;
  const { hit, it } = res;
  if (!it) { if (hit.object.userData.floor) PL.goto = { x: hit.point.x, z: hit.point.z, reach: .25 }; return; }
  if (hit.distance > REACH) { PL.goto = { x: hit.point.x, z: hit.point.z, reach: REACH - .9, then: it }; return; }
  tryInteract(it);
}
function tryInteract(it) {
  if (!R || !R.inter.includes(it)) return;
  if (R.eq && it.use && it.use[R.eq]) return it.use[R.eq](it);
  if (it.grab) { if (it.on && it.on(it) === true) return; return grab(it); }
  if (it.on) it.on(it); else say(`${it.label}. Nothing special.`);
}
function grab(it) {
  const b = new THREE.Box3().setFromObject(it.obj), sz = b.getSize(new V3());
  R.held = { it, obj: it.obj, type: it.grab, half: sz.y / 2, hx: sz.x / 2, hz: sz.z / 2 };
  sfx.pick(); $('#hold').hidden = false; $('#holdTxt').textContent = 'Dragging: ' + it.label;
}
function updateHeld(dt) {
  const h = R.held; if (!h) return; const o = h.obj, it = h.it;
  const fw = new V3(-Math.sin(PL.yaw), 0, -Math.cos(PL.yaw));
  const dd = .45 + Math.abs(fw.x) * h.hx + Math.abs(fw.z) * h.hz; const tx = PL.pos.x + fw.x * dd, tz = PL.pos.z + fw.z * dd;
  // objects may sit in a rotated slot group: move in world space
  const par = o.parent; const wp = new V3(); o.getWorldPosition(wp);
  const nx = wp.x + (tx - wp.x) * Math.min(1, dt * 8), nz = wp.z + (tz - wp.z) * Math.min(1, dt * 8);
  const bd = R.bounds, okAt = (x, z) => { if (Math.abs(x) > bd.rect[0] - h.hx || Math.abs(z) > bd.rect[1] - h.hz) return false; for (const c of R.cols) { if (c === it.col || c.o === o) continue; if (x + h.hx > c.x0 && x - h.hx < c.x1 && z + h.hz > c.z0 && z - h.hz < c.z1) return false; } return true; };
  let fx2 = wp.x, fz = wp.z; if (okAt(nx, fz)) fx2 = nx; if (okAt(fx2, nz)) fz = nz;
  const mvd = Math.hypot(fx2 - wp.x, fz - wp.z);
  if (mvd > 0) { const lp = par.worldToLocal(new V3(fx2, wp.y, fz)); o.position.x = lp.x; o.position.z = lp.z; }
  h.acc = (h.acc || 0) + mvd; if (h.acc > .25) { h.acc = 0; sfx.scrape(); }
  if (it.col) refreshCol(it.col);
  mvT += dt; if (mvT > .15 && mvd > 0) { mvT = 0; api.sync('mv', { id: it.id, x: +o.position.x.toFixed(3), z: +o.position.z.toFixed(3) }); }
  if (!it.moved) { const op = it.origin; if (Math.hypot(o.position.x - op.x, o.position.z - op.z) > .45) it.moved = true; }
}
let mvT = 0;
function drop() { const h = R.held; if (!h) return; api.sync('mv', { id: h.it.id, x: +h.obj.position.x.toFixed(3), z: +h.obj.position.z.toFixed(3) }); R.held = null; $('#hold').hidden = true; sfx.drop(); }
$('#dropB').onclick = () => drop();

/* ================= HUD (room) ================= */
let sayT, dimT;
function say(t) {
  const el = $('#say'); clearInterval(sayT); clearTimeout(dimT); $('#thought').classList.remove('dim');
  $('#whoName').textContent = myName(); $('#sayLive').textContent = t;
  if (RM) el.textContent = t; else { let i = 0; el.textContent = ''; sayT = setInterval(() => { el.textContent = t.slice(0, ++i); if (i >= t.length) clearInterval(sayT); }, 16); }
  // gone after enough time to read it (or tap it away), so it never sits over the room
  dimT = setTimeout(() => $('#thought').classList.add('dim'), Math.min(10000, 3500 + t.length * 45));
}
$('#thought').addEventListener('pointerdown', e => { e.stopPropagation(); clearTimeout(dimT); $('#thought').classList.add('dim'); });
function hotbar() {
  if (!R) return;
  $('#hotbar').innerHTML = [0, 1, 2, 3].map(i => { const k = R.inv[i]; return k ? `<button class="hs${R.eq === k ? ' on' : ''}" data-item="${k}" aria-pressed="${R.eq === k}" aria-label="${ITEMS[k].n}${R.eq === k ? ', in hand' : ''}"><i>${i + 1}</i>${ITEMS[k].svg}</button>` : `<div class="hs" aria-hidden="true"><i>${i + 1}</i></div>`; }).join('');
}
$('#hotbar').addEventListener('click', e => { const b = e.target.closest('[data-item]'); if (b) equip(b.dataset.item); });
let handModel = null, uvSpot = null;
function equip(k) {
  if (!R || R.done) return;
  R.eq = R.eq === k ? null : k;
  if (handModel) { camera.remove(handModel); handModel = null; } if (uvSpot) uvSpot.visible = false;
  if (R.eq) {
    handModel = itemModel(R.eq); handModel.scale.setScalar(1.5); handModel.position.set(.2, -.17, -.4); handModel.rotation.set(.2, -.5, .1); fx(handModel); camera.add(handModel);
    if (R.eq === 'uv') { if (!uvSpot) { uvSpot = new THREE.SpotLight('#a06bff', 18, 6, .38, .5, 1.5); uvSpot.position.set(.2, -.15, 0); uvSpot.target.position.set(0, 0, -3); camera.add(uvSpot); camera.add(uvSpot.target); } uvSpot.visible = true; }
    say(R.eq === 'uv' ? "Torch on. Purple light. Let's see what's hiding." : `${ITEMS[R.eq].n} in hand. What should I use it on?`);
  }
  hotbar();
}
function give(k) { R.inv.push(k); hotbar(); const b = $(`[data-item="${k}"]`); b && b.classList.add('new'); }
function take(k) { R.inv = R.inv.filter(x => x !== k); if (R.eq === k) { R.eq = null; if (handModel) { camera.remove(handModel); handModel = null; } if (uvSpot) uvSpot.visible = false; } hotbar(); }
let tipLast = '';
function setTip(h) { if (h === tipLast) return; tipLast = h; $('#tip').hidden = !h; $('#tip').innerHTML = h; }
function updateHover() {
  if (!R || CLOSE.busy || overlayOpen()) { setTip(''); return; }
  let nx = 0, ny = 0; if (!locked() && ptr.mouse && !TOUCH && lockBroken) [nx, ny] = ndc(ptr.mx, ptr.my);
  const res = R.held ? null : pick(nx, ny), it = res && res.it;
  if (it !== R.hover) { if (R.hover) R.hover.mats.forEach(x => x.m.emissive.copy(x.c)); R.hover = it; if (it) it.mats.forEach(x => x.m.emissive.copy(x.c).add(new THREE.Color(.16, .12, .05))); }
  $('#cross').classList.toggle('on', !!it);
  if (R.held) return setTip(TOUCH ? 'Tap anywhere to let go' : 'Click or press E to let go');
  if (!it) return setTip('');
  const far = res.hit.distance > REACH, k = TOUCH ? 'tap' : locked() ? 'E' : 'click';
  const verb = R.eq && it.use && it.use[R.eq] ? `use ${ITEMS[R.eq].n.toLowerCase()}` : it.grab ? 'drag' : 'use';
  setTip(`${esc(it.label)} · <em>${far ? `${k} to walk over` : `${k} to ${verb}`}</em>`);
}
// the speech bubble sits just under the room buttons, however tall the title card is (10 rooms = an extra line of dots)
if (window.ResizeObserver) new ResizeObserver(() => { const r = $('.hud-top').getBoundingClientRect(), st = document.documentElement.style; if (r.height) st.setProperty('--hudb', Math.round(r.bottom + 8) + 'px'); else st.removeProperty('--hudb'); }).observe($('.hud-top'));
const updProg = () => { $('#rprog').innerHTML = Array.from({ length: MS.n }, (_, i) => `<i class="${i < MS.idx ? 'd' : i === MS.idx ? 'c' : ''}"></i>`).join(''); };

/* ================= modals, locks, morse ================= */
let LK = null;
function modal(html) { CLOSE.close(); $('#mdBody').onclick = null; for (const k in keys) keys[k] = false; JOY.x = JOY.y = 0; freeLock(); $('#mdBody').innerHTML = html; $('#md').hidden = false; $('#prompt').hidden = true; promptKey = '-'; const b = $('#mdBody').querySelector('.pri'); (b || $('#md .x')).focus({ preventScroll: true }); updLockMsg(); }
function closeModal() {
  $('#md').hidden = true; LK = null; MV.open = false; cvEl.focus({ preventScroll: true }); updLockMsg();
  // the mission is over: closing its summary (×, tapping outside, Esc) takes you back out instead of leaving you in a finished room
  const ms = MS; if (ms && ms.finished && MODE === 'room') setTimeout(() => { if (MS === ms && MODE === 'room' && $('#md').hidden && !$('#fade').classList.contains('on')) backToWorld(); }, 60);
}
function inspect(title, html, note) {
  sfx.page();
  modal(`<h3>${title}</h3><div class="paper">${html}</div><div class="acts">${note ? '<button class="ghost" id="jot">Jot it in my notebook</button>' : ''}<button class="pri" data-close>Got it</button></div>`);
  if (note) $('#jot').onclick = () => { jot(note); closeModal(); };
}
const FAILS = ["Nope. Didn't budge.", "Hmm, not that one.", "Ugh. Wrong again.", "Close? No idea. Something else.", "The lock just stares at me."];
const CH = { d: '0123456789', a: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', c: 'RBGYPO' };
function lock(title, sub, kind, len, ans, ok, pk) {
  LK = { kind, ch: pk ? '·123456789' : CH[kind], v: Array(len).fill(0), c: 0, ans, ok, pk };
  const d = DIFF[MISSIONS[MS.mid].diff];
  const wh = pk ? `<div class="pkTop"><div class="pkR"><canvas id="pkS" width="480" height="240" role="img" aria-label="The notes on the radio"></canvas><p id="pkT"></p></div><div class="wheels pkW" id="wheels">${LK.v.map((_, i) => `<div class="wh" data-i="${i}"><output data-c="${i}" aria-label="Note ${i + 1}"></output></div>`).join('')}</div></div><div class="pkK">${[...pk.num].sort((a, b) => a - b).map(k => `<button data-pk="${k}" aria-label="Key ${k}"><b>${k}</b></button>`).join('')}</div>` : kind === 'c' ? `<div class="cw" id="wheels">${LK.v.map((_, i) => `<div class="cdial wh" data-i="${i}"><button data-w="${i}" data-d="1" aria-label="Dial ${i + 1} next colour">▲</button><output data-c="${i}"></output><span></span><button data-w="${i}" data-d="-1" aria-label="Dial ${i + 1} previous colour">▼</button></div>`).join('')}</div>`
    : `<div class="wheels" id="wheels">${LK.v.map((_, i) => `<div class="wh" data-i="${i}"><button data-w="${i}" data-d="1" aria-label="Wheel ${i + 1} up">▲</button><output data-c="${i}"></output><button data-w="${i}" data-d="-1" aria-label="Wheel ${i + 1} down">▼</button></div>`).join('')}</div>`;
  const pen = d.jam ? `<p class="sub" style="font-size:13px;margin-top:-8px">${d.pen ? `Wrong code: +${d.pen}s. ` : ''}3 wrong in a row jams it for ${d.jam}s.</p>` : '';
  modal(`<h3>${esc(title)}</h3><p class="sub">${sub} ${pk ? 'Try them until they match the radio.' : kind === 'c' ? 'Tap the arrows or type R B G Y P O.' : 'Roll the wheels or just type.'}</p>${pen}${wh}<p class="msg" id="lmsg" aria-live="polite"></p><div class="acts"><button class="ghost" data-close>Step back</button><button class="pri" id="try">Try it</button></div>`);
  upd(); $('#try').onclick = tryLock; jamTick(); if (pk) pianoLock(pk);
}
// the lock of the radio puzzle: its keys sound, and the radio's own screen shows above them
function pianoLock(pk) {
  const cv = $('#pkS'), g = cv.getContext('2d'); let v = -1; const f = () => { if (!cv.isConnected || !LK || LK.pk !== pk) return; requestAnimationFrame(f); if (pk.S.v === v) return; v = pk.S.v; if (pk.S.on) g.drawImage(pk.S.cv, 0, 0); cv.hidden = !pk.S.on; $('#pkT').textContent = pk.S.on ? (S.muted || S.vol.sfx < .05 ? 'Your sound is off. A higher dot is a higher note.' : pk.S.high() ? 'On the radio now. A higher dot is a higher note.' : 'On the radio now. The piano helps you find the notes.') : 'The radio is off. Switch it on to hear the notes.'; }; f();
}
function pianoKey(k) { const i = LK.pk.num.indexOf(+k); if (i < 0) return; sfx.note(MIDI[i], .5); LK.v[LK.c] = +k; LK.c = Math.min(LK.c + 1, LK.v.length - 1); upd(); const b = $(`[data-pk="${k}"]`); if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } }
function upd() { $$('.wh').forEach((w, i) => { w.classList.toggle('cur', i === LK.c); const o = w.querySelector('output'), ch = LK.ch[LK.v[i]]; if (LK.kind === 'c') { o.style.background = P.CHEX[ch]; o.setAttribute('aria-label', P.CNAME[ch]); w.querySelector('span').textContent = P.CNAME[ch]; } else o.textContent = ch; }); }
let jamI;
function jamTick() { clearInterval(jamI); const f = () => { if (!LK || !$('#try')) return clearInterval(jamI); const left = Math.ceil((MS.jamUntil - Date.now()) / 1000); if (left > 0) { $('#try').disabled = true; $('#lmsg').textContent = `Jammed! Wait ${left}s…`; } else if ($('#try').disabled) { $('#try').disabled = false; $('#lmsg').textContent = 'It clicks free. Try again.'; clearInterval(jamI); } }; f(); if (MS.jamUntil > Date.now()) jamI = setInterval(f, 250); }
function tryLock() {
  if (!LK || MS.jamUntil > Date.now()) return;
  const val = LK.v.map(i => LK.ch[i]).join('');
  if (val === LK.ans) { MS.streak = 0; const ok = LK.ok; closeModal(); return ok(); }
  const d = DIFF[MISSIONS[MS.mid].diff]; MS.streak = (MS.streak || 0) + 1; MS.wrong = (MS.wrong || 0) + 1; sfx.wrong();
  const w = $('#wheels'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake');
  let m = FAILS[(MS.wrong - 1) % FAILS.length];
  if (d.pen) { MS.pen += d.pen; m += ` (+${d.pen}s)`; api.sync('pen', { s: d.pen }); }
  if (d.jam && MS.streak >= 3) { MS.streak = 0; MS.jamUntil = Date.now() + d.jam * 1000; sfx.jam(); m = `It jammed! ${d.jam} seconds…`; }
  $('#lmsg').textContent = m; say(m); jamTick();
}
$('#md').addEventListener('click', e => {
  if (e.target === $('#md') || e.target.closest('[data-close]')) return closeModal();
  const pk = e.target.closest('[data-pk]'); if (pk && LK) return pianoKey(pk.dataset.pk);
  const b = e.target.closest('[data-w]'); if (b && LK) { const i = +b.dataset.w, n = LK.ch.length; LK.v[i] = (LK.v[i] + +b.dataset.d + n) % n; LK.c = i; sfx.click(); upd(); }
  const o = e.target.closest('[data-c]'); if (o && LK) { LK.c = +o.dataset.c; upd(); }
});
const MV = { open: false, last: null, rec: false, tape: '', done: false, step() { } };
function openMorse() {
  const mo = R.morse;
  modal(`<h3>Watching the signal lamp</h3><div class="lampv"><div class="bulb" id="bulb"></div><div><p id="mvState">Waiting for the long pause, so I start at the beginning of the message…</p></div></div><div class="tape" id="tape" aria-live="polite">…</div><p class="sub" style="margin:10px 0 0">• short flash &nbsp; – long flash &nbsp; / gap between letters</p><div class="acts"><button class="ghost" id="mvChart">Show the chart</button><button class="ghost" id="mvJot" disabled>Copy to notebook</button><button class="pri" data-close>Done</button></div><div id="mvC"></div>`);
  Object.assign(MV, { open: true, last: null, rec: false, tape: '', done: false });
  $('#mvChart').onclick = () => { $('#mvC').innerHTML = `<div class="mo" style="margin-top:14px">${Object.entries(P.MORSE).map(([k, v]) => `<span>${k} ${v.replace(/\./g, '•').replace(/-/g, '–')}</span>`).join('')}</div>`; };
  $('#mvJot').onclick = () => jot('Lamp flashes: ' + MV.tape.trim());
  MV.step = () => {
    const st = morseAt(mo, performance.now() / 1000 - mo.t0), b = $('#bulb'); if (!b) return;
    b.classList.toggle('on', !!st.on);
    const key = st.loop * 1000 + st.i;
    if (MV.last !== null && key !== MV.last && !MV.done) {
      const prev = mo.seg[MV.last % 1000];
      if (!MV.rec) { if (prev.gap === 'word') { MV.rec = true; $('#mvState').textContent = 'Here it starts. Every flash gets written down below.'; } }
      else { if (prev.on) MV.tape += prev.sym === '.' ? '•' : '–'; else if (prev.gap === 'letter') MV.tape += '  /  '; else if (prev.gap === 'word') { MV.done = true; MV.tape += '  (repeats)'; $('#mvState').textContent = "That's the whole message. It just repeats. Match each group with the chart."; $('#mvJot').disabled = false; } $('#tape').textContent = MV.tape || '…'; }
    }
    MV.last = key;
  };
}
// the picture puzzle on a safe or cabinet door ("What changed?")
const roomSong = () => MEM.on ? 'crack' : MS ? DIFF[MISSIONS[MS.mid].diff].song : null;
const MEM = memoryPuzzle({ $, S: () => S, save, RM, PL, get camera() { return camera; }, getR: () => R, timer: () => $('#timer').textContent, say, freeLock: () => { if (R && R.held) drop(); if (handModel) handModel.visible = false; for (const k in keys) keys[k] = false; JOY.x = JOY.y = 0; freeLock(); setTip(''); updLockMsg(); },
  song: () => playSong(S.muted || (MS && MS.finished) ? null : roomSong()), back: () => { if (handModel) handModel.visible = true; cvEl.focus({ preventScroll: true }); updLockMsg(); },
  pen: () => { const p = DIFF[MISSIONS[MS.mid].diff].pen; MS.wrong = (MS.wrong || 0) + 1; if (p) { MS.pen += p; api.sync('pen', { s: p }); } return p; } });
// the planet gears, up close
const GZ = gearPuzzle({ $, RM, PL, get camera() { return camera; }, getR: () => R, timer: () => $('#timer').textContent, freeLock: () => MEM.freeLock(), back: () => MEM.back(), pen: () => MEM.pen() });
// the piano and the dice machine, up close
const CU = closeUp({ $, RM, PL, get camera() { return camera; }, getR: () => R, timer: () => $('#timer').textContent, freeLock: () => MEM.freeLock(), back: () => MEM.back() });
const UPS = [MEM, GZ, CU], CLOSE = { get on() { return UPS.some(u => u.on); }, get busy() { return UPS.some(u => u.busy); }, close() { for (const u of UPS) u.close(); }, kill() { for (const u of UPS) u.kill(); }, cam(dt) { for (const u of UPS) u.cam(dt); }, hides: p => UPS.some(u => u.hides(p)) };
Object.assign(api, { soundOff: () => S.muted || S.vol.sfx < .05, closeUp: o => CU.open(o), closeUpEnd: id => { if (CU.on && CU.G.o.id === id) CU.close(); }, gears: o => GZ.open(o), gearsEnd: m => { if (GZ.on && GZ.G.o.m === m) GZ.close(); }, memory: o => MEM.open(o), memoryEnd: door => { if (MEM.on && MEM.M.o.door === door) MEM.close(); }, say, lock, inspect, give, take, jot: t => jot(t), openMorse, roomCleared, coinFound });

/* ================= missions ================= */
const COND_OK = ['day', 'night', 'rain', 'snow'];
// the puzzle types met lately, newest first, so the next mission brings the ones you haven't seen for a while
const cleanRot = a => Array.isArray(a) ? [...new Set(a.filter(t => PUZZLES.includes(t)))] : [];
function startMission(mid, resume, opts = {}) {
  audioInit();
  const d = DIFF[MISSIONS[mid].diff];
  if (resume) MS = Object.assign({}, resume, { jamUntil: 0, streak: 0 });
  else { const seed = Number.isInteger(opts.seed) ? opts.seed : (Math.random() * 1e9) >>> 0; MS = { party: opts.party || null, cond: COND_OK.includes(opts.cond) ? opts.cond : condAt().cond, rot: cleanRot(opts.rot || S.pz), queue: [], mid, seed, idx: 0, n: roomsFor(mid, seed), elapsed: 0, pen: 0, hints: 0, coins: 0, wrong: 0, streak: 0, jamUntil: 0, returnZone: S.zone, returnAt: null }; }
  const Z = WORLD.Z, m = Z && Z.missions.find(x => x.id === mid); if (m) { let q = 0; const sx = Math.sin(m.ry), sz = Math.cos(m.ry); while (q < 3.4 && !blockedW(m.x + sx * (q + .4), m.z + sz * (q + .4), .5)) q += .4; MS.returnAt = [m.x + sx * q, m.z + sz * q, m.ry + PI]; } // come out a few steps from the door, so the camera has room behind you
  MS.returnZone = MS.returnZone || S.zone;
  transition(MISSIONS[mid].name, `${d.name} · Room ${MS.idx + 1} of ${MS.n}`, () => enterRoom(MS.idx));
}
let roomLamp = null;
function leaveRoomScene() { CLOSE.kill(); if (roomLamp) { camera.remove(roomLamp); roomLamp.dispose(); roomLamp = null; } if (!R) return; scene.remove(R.group); dispose(R.group); R = null; CTX.R = null; if (handModel) { camera.remove(handModel); handModel = null; } if (uvSpot) uvSpot.visible = false; }
function enterRoom(idx) {
  if (WORLD.Z) { scene.remove(WORLD.Z.group); }
  if (WP.av) WP.av.g.visible = false; clearLabels(); hidePeers();
  leaveRoomScene();
  MS.idx = idx; R = buildMissionRoom(MS.mid, idx, MS.seed, { cond: MS.cond, rot: MS.rot, quest: questFor(MS.mid) }); CTX.R = R; { const now = R.steps.flatMap(x => x.res.sub ? [x.res.mod, x.res.sub] : [x.res.mod]); S.pz = cleanRot([...now, ...(S.pz || [])]); } R.hintKey = ''; R.hintLvl = 0; { const nx = idx + 1, mid = MS.mid, cd = MS.cond; if (nx < MS.n) setTimeout(() => warmRoom(mid, nx, cd), 6000); }
  if (R.cond === 'night') { scene.environmentIntensity = .12; roomLamp = new THREE.PointLight('#ffd9a0', 4, 6.5, 1.5); roomLamp.position.set(.25, -.1, 0); camera.add(roomLamp); } // night: the kitty's lantern
  wxSnd = ''; setWeather(R.cond === 'rain' ? .7 : 0, R.cond === 'snow' ? .5 : 0);
  scene.add(R.group); scene.environment = ENV; scene.environmentIntensity = R.cond === 'night' ? .12 : .35;
  scene.background = new THREE.Color(R.bg); scene.fog = new THREE.FogExp2(scene.background.getHex(), .03);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  camera.near = .05; camera.far = 60; camera.fov = 70; camera.updateProjectionMatrix();
  PL.pos.set(R.spawn.x, 0, R.spawn.z); PL.yaw = R.spawn.yaw; PL.pitch = -.05; PL.goto = null; PL.phase = 0;
  { const i = MS.party && SOC.party ? clamp(SOC.members.findIndex(m => m.u === netId()), 0, 3) : 0, p = spawnSpots(i + 1)[i]; PL.pos.x = p[0]; PL.pos.z = p[1]; } // party members stand side by side, each on free floor
  MODE = 'room'; clearSnowballs(); showHud();
  const mis = MISSIONS[MS.mid], d = DIFF[mis.diff];
  $('#rname').textContent = mis.name; $('#rroom').textContent = `${d.name} · Room ${idx + 1}/${MS.n}${R.place ? ' · ' + R.place : ''}`; updProg();
  $('#luck').hidden = !MS.coins; $('#luck').innerHTML = coinSvg() + ' ×' + MS.coins;
  hintLabel(); hotbar(); resize();
  say(idx === 0 ? `${R.intro} ${MS.n > 1 ? `${MS.n} rooms to get through.` : 'One room. Find the way out.'}` : `Room ${idx + 1} of ${MS.n}. ${R.intro}`);
  playSong(S.muted ? null : d.song); startAmb(['bunker', 'boat', 'tower', 'ship'].includes(R.themeId) ? 'light' : ['store', 'baggage', 'control', 'kitchen'].includes(R.themeId) ? 'lab' : 'study');
  keepRun(MS.idx); save();
  if (!S.help.room) showHelp('room');
  mpPush(true); flushQueue(); lobbyPush();
  if (MS.party && SOC.members.length > 1) say(`${R.intro} Your party is in here with you.`);
}
// the run that "Resume" brings back, from room idx on
function keepRun(idx) { S.run = MS.party ? null : { mid: MS.mid, seed: MS.seed, cond: MS.cond, rot: MS.rot, idx, n: MS.n, elapsed: MS.elapsed, pen: MS.pen, hints: MS.hints, coins: MS.coins, wrong: MS.wrong, got: MS.got || 0, hr: MS.hr, returnZone: MS.returnZone, returnAt: MS.returnAt }; }
// Every room but the last gives a part of the escape reward straight away, and that fish is kept even after a give up or
// time up. It is never extra: escaping pays the rest, so a whole run is worth the same as always. S.rf remembers, for
// today, which rooms of each mission already paid and how much; those rooms pay again after an escape or tomorrow.
// A room opened with the help of a hint gives nothing early (MS.hr = the last room where a hint was used).
const roomFish = mid => DIFF[MISSIONS[mid].diff].room[S.ms[mid] ? 1 : 0];
function rfOf(mid) { if (!S.rf || !S.rf.m || !S.rf.d || S.rf.d < todayKey()) S.rf = { d: todayKey(), m: {} }; return S.rf.m[mid] || [0, 0]; }
const paidAhead = () => Math.max(MS.got || 0, rfOf(MS.mid)[1]);
const willPay = () => MS.idx + 1 < MS.n && !(rfOf(MS.mid)[0] & 1 << MS.idx);
function payRoom() {
  const mid = MS.mid, [rooms, fish] = rfOf(mid), n = willPay() && MS.hr !== MS.idx ? roomFish(mid) : 0;
  if (n) { S.rf.m[mid] = [rooms | 1 << MS.idx, fish + n]; MS.got = (MS.got || 0) + n; S.tokens += n; S.earned = lifetime() + n; S.rank = Math.max(S.rank || 0, rankOf(lifetime())); }
  keepRun(MS.idx + 1); save(); if (n) { pushProgress(); renderTok(); } return n; // saved together with the next room number, so one room can never pay twice
}
const fishN = n => `${n} golden fish`;
function limitOf() { const d = DIFF[MISSIONS[MS.mid].diff]; return d.limit || (d.limitRoom ? d.limitRoom * MS.n : 0); }
function hintLabel() { const d = DIFF[MISSIONS[MS.mid].diff]; const left = d.hints === Infinity ? '' : ` (${Math.max(0, d.hints - MS.hints)}<span class="lft"> left</span>)`; $('#hint').innerHTML = 'Hint' + left; }
// the first hint in a room costs that room's fish: ask before it is gone
function askHint() {
  const n = roomFish(MS.mid), d = DIFF[MISSIONS[MS.mid].diff]; freeLock();
  modal(`<h3>Use a hint?</h3><p class="roomf">${coinSvg()}<span>You will <b>not get the +${n} golden fish</b> for clearing this room.${MS.hints ? '' : ` The +${d.nohint} bonus for using no hints is gone too.`}</span></p>${MS.party ? '<p>This counts for everyone in your party.</p>' : ''}<div class="lvopt"><button class="ghost" id="hYes">Use hint</button><button class="pri" id="hNo">Keep trying</button></div>`);
  $('#hYes').onclick = () => { closeModal(); hint(true); wantLock(); }; $('#hNo').onclick = () => { closeModal(); wantLock(); };
}
function hint(sure) {
  if (!R || R.done || !MS) return;
  const d = DIFF[MISSIONS[MS.mid].diff];
  if (d.hints !== Infinity && MS.hints >= d.hints) return say("No hints left. I'm on my own now. Think!");
  const h = hintFor(R); if (!h) return; if (sure !== true && MS.hr !== MS.idx && willPay()) return askHint();
  if (h.key !== R.hintKey) { R.hintKey = h.key; R.hintLvl = 0; }
  const lvl = Math.min(R.hintLvl, h.list.length - 1);
  MS.hints++; MS.hr = MS.idx; if (d.hintPen) MS.pen += d.hintPen; api.sync('hint', { s: d.hintPen || 0 });
  keepRun(MS.idx); save(); // closing the game and coming back does not wipe a hint away
  say(h.list[lvl] + (d.hintPen ? ` (+${d.hintPen}s)` : '')); R.hintLvl++; hintLabel();
}
$('#hint').onclick = hint;
function coinFound() { MS.coins++; $('#luck').hidden = false; $('#luck').innerHTML = coinSvg() + ' ×' + MS.coins; say('A little golden fish! +1 fish when I get out.'); }
function roomCleared() {
  if (R.done) return; R.done = true; CLOSE.close(); if (R.held) drop();
  if (!$('#md').hidden) closeModal(); // a keypad or note left open (say a party member opened the door first) must not linger over the finish
  const more = MS.idx + 1 < MS.n, paid = more ? payRoom() : 0;
  say(more ? `It's open!${paid ? ` +${fishN(paid)}.` : ''} On to the next room.` : "It's open! I'm out!"); if (paid) setTimeout(() => sfx.coin(), 450);
  const piv = R.o.door; sfx.door(); const l = light(new THREE.PointLight('#fff2d0', 0, 12, 1.6), 0, 1.8, R.doorZ - .4);
  anim(1.3, k => { piv.rotation.y = -1.7 * ease(k); l.intensity = 30 * k; });
  $('#flash').style.opacity = .9; setTimeout(() => $('#flash').style.opacity = 0, 900);
  setTimeout(() => {
    if (!MS || MODE !== 'room') return;
    if (MS.idx + 1 < MS.n) { const d = DIFF[MISSIONS[MS.mid].diff]; sfx.whoosh(); transition(`Room ${MS.idx + 1} cleared`, `${fmt(MS.elapsed + MS.pen)} so far · Room ${MS.idx + 2} of ${MS.n} next`, () => enterRoom(MS.idx + 1), paid); }
    else finishMission();
  }, 1500);
}
function transition(title, sub, fn, fish = 0) {
  freeLock(); $('#fadeT').textContent = title; $('#fadeS').textContent = sub; $('#fadeF').hidden = !fish; $('#fadeF').innerHTML = fish ? `${coinSvg()}<b>+${fish}</b>` : ''; const f = $('#fade'); f.classList.add('on');
  // fn may give back a promise: the curtain stays down until that is ready (12 seconds at most)
  setTimeout(async () => { try { await Promise.race([fn(), new Promise(r => setTimeout(r, 12000))]); } catch (e) { console.error(e); } setTimeout(() => { f.classList.remove('on'); updLockMsg(); }, f.dataset.quick ? 250 : 900); delete f.dataset.quick; }, 380);
}
function finishMission() {
  const mid = MS.mid, m = MISSIONS[mid], d = DIFF[m.diff], total = MS.elapsed + MS.pen, prev = S.ms[mid];
  const lines = [[prev ? 'Escaped again' : 'First escape', prev ? d.repeat : d.first]];
  const expected = d.par || d.parRoom * MS.n;
  if (total <= expected) lines.push([`Beat the expected time (${fmt(expected)})`, d.fast]);
  if (d.lightning && total <= d.lightning) lines.push([`Lightning run (under ${fmt(d.lightning)})`, d.lightningBonus]);
  if (!MS.hints) lines.push(['No hints used', d.nohint]);
  if (MS.coins) lines.push([`Lucky fish ×${MS.coins}`, MS.coins]);
  const earned = lines.reduce((a, l) => a + l[1], 0), had = Math.min(earned, paidAhead()), before = rankOf(lifetime() - (MS.got || 0)); delete S.rf.m[mid];
  S.tokens += earned - had; S.earned = lifetime() + earned - had; const runBits = 1 | (total <= expected ? 2 : 0) | (!MS.hints ? 4 : 0), oldStars = starsOf(mid, prev);
  S.ms[mid] = { clears: (prev ? prev.clears : 0) + 1, best: prev ? Math.min(prev.best, total) : total, sb: starBits(mid, prev) | runBits }; S.run = null;
  const newStars = starsOf(mid, S.ms[mid]), newBest = !prev || total < prev.best;
  const after = rankOf(lifetime()); S.rank = Math.max(S.rank || 0, after); save(); pushProgress(); MS.finished = true; LK = null;
  stopAmb(); playSong(null); sfx.win(); if (after > before) setTimeout(() => sfx.rank(), 1200);
  modal(`<div class="win">${coinSvg(d.color)}<h3>Mission complete!</h3><p>${esc(m.name)} · <span class="dtag" style="--dc:${d.color}">${d.name}</span></p>
  <div class="winst">${starRow(newStars, 'stars big')}<span>${newStars > oldStars ? `${newStars - oldStars} new star${newStars - oldStars > 1 ? 's' : ''}!` : newStars === STAR_MAX ? 'All 3 stars!' : starHelp(mid)}${newBest && prev ? ' · New best time!' : ''}</span></div>
  <div class="stats"><div><b>${MS.n}</b><span>rooms</span></div><div><b>${fmt(total)}</b><span>time${MS.pen ? ` (incl. +${MS.pen}s)` : ''}</span></div><div><b>${MS.hints}</b><span>hints</span></div></div>
  <ul class="earn">${lines.map(([a, b]) => `<li><span>${a}</span><b>+${b}</b></li>`).join('')}<li class="tot"><span>Golden fish earned</span><b>+${earned}</b></li>${had ? `<li class="had"><span>${had} of these you already got in the rooms</span></li>` : ''}</ul>
  ${adsOn() ? `<button class="x2" id="x2" type="button"><span class="x2t">${coinSvg()}×2 fish: +${earned} more</span><small>${adFree() || TESTER.on ? 'Ad-free: instant' : '▶ Watch a short ad'}</small></button>` : ''}
  <p>You now have <strong id="winTok">${S.tokens}</strong> golden fish.</p>
  ${after > before ? `<div class="newrank">${badge(after)}<div><small>New rank unlocked</small><h3 style="margin:0;font-size:24px">${RANKS[after][1]}</h3><span>${RANKS[after][0]} golden fish</span></div></div>` : nextRankLine()}
  <div class="acts" style="justify-content:center"><button class="ghost" id="shareWin">${shareTxt()}</button><button class="ghost" id="again">Play again</button><button class="pri" id="back">Back to ${esc(ZONES[MS.returnZone || S.zone].name)}</button></div></div>`);
  mpPush(true);
  partyAgain(mid); $('#back').onclick = () => { closeModal(); backToWorld(); };
  if ($('#x2')) $('#x2').onclick = async () => { const b = $('#x2'); if (!b || b.disabled) return; b.disabled = true;
    let ok = adFree() || TESTER.on;
    if (!ok) { b.querySelector('small').textContent = 'Loading the ad…'; ok = await rewardedAd('x2fish', { start: () => { A.muted = true; setVol(); }, end: () => { A.muted = S.muted; setVol(); }, buyAdFree: () => { closeModal(); openAdFree(); } }); }
    const b2 = $('#x2'); if (!ok) { if (b2) { b2.disabled = false; b2.querySelector('small').textContent = '▶ Watch the whole ad to double'; } return; }
    addFish(earned); sfx.coin && sfx.coin(); const t = $('#winTok'); if (t) t.textContent = S.tokens;
    if (b2) { b2.classList.add('done'); b2.innerHTML = `<span class="x2t">${coinSvg()}Doubled! +${earned} fish</span>`; } };
  $('#shareWin').onclick = e => shareGame(`I escaped ${m.name} (${d.name}) in ${fmt(total)} and got ${'★'.repeat(newStars)}${'☆'.repeat(STAR_MAX - newStars)} in Locked In: Singapore 🐱🔐 Can you beat my time?`, e.currentTarget);
}
// what a player keeps when a run ends early, and the most that was still waiting behind the last door
function leftPay() {
  const d = DIFF[MISSIONS[MS.mid].diff], t = MS.elapsed + MS.pen;
  return Math.max(0, (S.ms[MS.mid] ? d.repeat : d.first) - paidAhead()) + (t <= (d.par || d.parRoom * MS.n) ? d.fast : 0) + (d.lightning && t <= d.lightning ? d.lightningBonus : 0) + (MS.hints ? 0 : d.nohint) + MS.coins;
}
function keptMsg(miss) {
  const g = MS.got || 0, left = leftPay(), r = MS.idx;
  return `<ul class="earn kept">${g ? `<li><span>You keep, from the rooms you cleared</span><b>+${g}</b></li>` : ''}${left ? `<li class="miss"><span>${miss}</span><b>up to +${left}</b></li>` : ''}</ul>${r && !g ? '<p class="kept0">No room fish this time: a room gives fish once a day, and only without a hint. Escape the last room to earn more.</p>' : ''}`;
}
function failMission() {
  if (!MS || R.done) return; R.done = true; MS.finished = true; if (!$('#md').hidden) closeModal(); LK = null; const m = MISSIONS[MS.mid], mid = MS.mid; S.run = null; save();
  stopAmb(); playSong(null); sfx.jam();
  modal(`<div class="win"><h3>Time's up!</h3><p>${esc(m.name)}: you got through ${MS.idx} of ${MS.n} rooms.</p>${keptMsg('You missed the escape reward')}<p style="color:var(--mute)">The codes will be different on your next try.</p><div class="acts" style="justify-content:center"><button class="ghost" id="back">Back to the city</button><button class="pri" id="again">Try again</button></div></div>`);
  partyAgain(mid); $('#back').onclick = () => { closeModal(); backToWorld(); };
}
function partyAgain(mid) {
  const b = $('#again'); if (!b) return; const party = MS && MS.party && SOC.party;
  if (party && !iLead()) { b.hidden = true; return; }
  b.onclick = () => { closeModal(); if (party && SOC.members.length > 1) partyStart(mid); else startMission(mid, null); };
}
function backToWorld() {
  const z = (MS && MS.returnZone) || S.zone, at = MS && MS.returnAt;
  if (R) R.done = true;
  transition(ZONES[z].name, ZONES[z].sub, () => { MS = null; leaveRoomScene(); clearPartyAvatars(); lobbyPush(); enterZone(z, at); if (!S.muted) playSong(ZONES[z].song); setTimeout(guestNudge, 2500); });
}
// Leave = give up, like a real escape room: walk out and the mission starts over next time
function leaveNow() {
  closeModal();
  if (MS && R && !R.done) { if (S.run && S.run.mid === MS.mid) S.run = null; save(); toast(`You gave up.${MS.got ? ` You keep your ${fishN(MS.got)}.` : ''} Next time this mission starts fresh from room 1.`, [], 4000); }
  backToWorld();
}
$('#leave').onclick = () => {
  if (!(MS && R && !R.done)) return backToWorld();
  const party = !!MS.party;
  modal(`<h3>Give up and leave?</h3>
    <p>${party ? 'Your party carries on without you.' : 'Your time and clues in here will be lost.'} Next time, this mission <b>starts over from room 1</b>.</p>${keptMsg('You would miss the escape reward')}
    <div class="lvopt"><button class="lvquit" id="lvQuit">Give up &amp; exit</button><button class="pri" id="lvStay">Keep playing</button></div>`);
  $('#lvQuit').onclick = leaveNow;
  $('#lvStay').onclick = () => { closeModal(); wantLock(); };
};
function updateRoom(dt, t) {
  if (!R || !MS) return;
  updatePartyRoom(dt);
  updatePlayer(dt); updateHeld(dt);
  for (const f of R.upd) f(dt, t);
  R.anims = R.anims.filter(a => { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { a.done && a.done(); return false; } return true; });
  if (MV.open) MV.step();
  updateHover();
  if (!R.done && !$('#fade').classList.contains('on')) MS.elapsed += dt;
  const lim = limitOf(), used = MS.elapsed + MS.pen;
  const tEl = $('#timer');
  if (lim) { const left = lim - used; tEl.textContent = fmt(left); tEl.classList.toggle('low', left < 60); if (left <= 0 && !R.done) failMission(); if (left < 10 && left > 0 && Math.floor(left) !== Math.floor(left + dt)) sfx.tick(); }
  else tEl.textContent = fmt(used);
}

/* ================= help ================= */
function showHelp(which) {
  const desk = which === 'world'
    ? ['<kbd>W A S D</kbd> walk · <kbd>Shift</kbd> run · <kbd>Space</kbd> jump', 'Move the mouse to look around (click once to grab the mouse, <kbd>Esc</kbd> to let go)', '<kbd>E</kbd> or click: enter a room, talk to people', 'Follow the glowing coins: each one is an escape mission', 'Click a place on the map: walk there yourself, or choose Auto walk', '<kbd>M</kbd> map · <kbd>T</kbd> travel · <kbd>P</kbd> profile · <kbd>N</kbd> notebook · <kbd>V</kbd> photo · <kbd>Enter</kbd> chat']
    : ['<kbd>W A S D</kbd> walk · move the mouse to look', '<kbd>E</kbd> or click: look at, open, pick up or drag what\'s in the middle of the screen', '<kbd>1</kbd>–<kbd>4</kbd> hold an item from your pockets', '<kbd>H</kbd> hint · <kbd>N</kbd> notebook · <kbd>Esc</kbd> frees the mouse', 'Each mission is several rooms in a row. Codes change every run.'];
  const touch = which === 'world'
    ? ['Left stick: walk (push all the way to run)', 'Drag anywhere else: look around', 'Tap the E button near a door or a person', 'Tap a floating coin label to see its mission', 'Tap a place on the map: walk there yourself, or choose Auto walk', 'Travel button: go to another part of Singapore', 'Camera button: take a photo and save it']
    : ['Left stick: walk · drag to look', 'Tap things to look, open, pick up or drag', 'Tap an item in your pockets to hold it', 'Notes button: your notebook · Hint button when stuck', 'Each mission is several rooms in a row. Codes change every run.'];
  $('#helpList').innerHTML = (TOUCH ? touch : desk).map(x => `<li>${x}</li>`).join('');
  $('#help').dataset.w = which; freeLock(); $('#help').hidden = false; $('#helpOk').focus();
}
$('#helpOk').onclick = () => { $('#help').hidden = true; S.help[$('#help').dataset.w] = true; save(); cvEl.focus({ preventScroll: true }); wantLock(); updLockMsg(); };

/* ================= start, profile, travel ================= */
function renderTok() { const r = rankOf(lifetime()); $('#wtok').innerHTML = `${coinSvg()}<span>${TESTER.on ? '∞' : S.tokens}</span><small>${RANKS[r][1]}</small>`; }
function rankPanel() {
  const E = lifetime(), r = rankOf(E), nx = RANKS[r + 1];
  return `${badge(r)}<div><small>Your rank</small><h2>${RANKS[r][1]}</h2><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${nx ? nx[0] : E}" aria-valuenow="${E}"><i style="width:${nx ? Math.round((E - RANKS[r][0]) / (nx[0] - RANKS[r][0]) * 100) : 100}%"></i></div><p>${nx ? `<strong>${E}</strong> golden fish earned · ${nx[0] - E} more to ${nx[1]}` : `<strong>${E}</strong> golden fish earned · top rank reached`}${E !== S.tokens ? `<br><small>${S.tokens} to spend in the Wonder Vault</small>` : ''}</p></div>`;
}
function nextRankLine() { const r = rankOf(lifetime()); if (r >= RANKS.length - 1) return '<p>You hold the top rank.</p>'; return `<p>${RANKS[r + 1][0] - lifetime()} more golden fish to <strong>${RANKS[r + 1][1]}</strong>.</p>`; }
function diffTable() {
  return `<table class="difft"><thead><tr><th>Level</th><th>Rooms</th><th>Clock</th><th>Hints</th><th>First escape</th><th>Bonuses</th></tr></thead><tbody>${[1, 2, 3, 4].map(k => { const d = DIFF[k], ru = rules(d); return `<tr><td><span class="dtag" style="--dc:${d.color}">${d.name}</span></td><td>${roomRange(d)}</td><td>${ru.limit}</td><td>${d.hints === Infinity ? 'Unlimited' : d.hints}</td><td><b>+${d.first}</b> (again +${d.repeat})</td><td>Fast +${d.fast}${d.lightningBonus ? `, lightning +${d.lightningBonus}` : ''}, no hints +${d.nohint}</td></tr>`; }).join('')}</tbody></table>
  <p style="font-size:14px;color:var(--mute)">Every room is a chain of locks: a clue opens a container, the container holds the next clue, the last code opens the door to the next room. Harder levels add more locks per room, decoy notes, trickier twists, wrong-code penalties and a countdown. Lucky golden fish hidden under things are +1 each.</p>`;
}
function openHow() { modal(`<h3>How missions work</h3>${diffTable()}<div class="acts"><button class="pri" data-close>Got it</button></div>`); }
function openProfile() {
  const byZone = Object.keys(ZONES).map(z => `<div><b>${ZONES[z].name}</b></div>` + Object.entries(MISSIONS).filter(([, m]) => m.zone === z).map(([id, m]) => { const st = S.ms[id], d = DIFF[m.diff]; return `<div><span><span class="dtag" style="--dc:${d.color}">${d.name}</span> ${esc(m.name)}</span><span>${st ? `${starRow(starsOf(id, st))} ×${st.clears} · best ${fmt(st.best)}` : starRow(0)}</span></div>`; }).join('')).join('');
  modal(`<h3>${esc(myName())}</h3><div class="prof"><div class="rankp">${rankPanel()}</div><b>Missions</b><div class="mlog">${byZone}</div><b>Ranks</b><div class="badges sm">${RANKS.slice(1).map(([n, name], i) => `<div class="bd${lifetime() >= n ? '' : ' lock'}">${badge(i + 1)}<b>${name}</b><span>${n} golden fish</span></div>`).join('')}</div><b>Levels</b>${diffTable()}</div><div class="acts"><button class="ghost" id="editLook">Dress up my kitty</button><button class="pri" data-close>Close</button></div>`);
  $('#editLook').onclick = () => { closeModal(); freeLock(); openCreator(); };
}
const MAP = { gardens: [66, 54], punggol: [84, 20], amk: [57, 29], ecp: [88, 46], changi: [107, 32], poppiloo: [105, 6] };
function openTravel() {
  const pins = Object.entries(ZONES).map(([id, z]) => { const [x, y] = MAP[id], n = Object.values(MISSIONS).filter(m => m.zone === id), done = Object.entries(MISSIONS).filter(([mid, m]) => m.zone === id && S.ms[mid]).length; return `<button class="pin${id === S.zone ? ' here' : ''}" data-go="${id}" style="left:${x / 120 * 100}%;top:${y / 75 * 100}%" aria-label="Travel to ${z.name}"><i></i><b>${z.name}</b><small>${done}/${n.length} golden fish</small></button>`; }).join('');
  modal(`<h3>Travel</h3><div class="map"><svg viewBox="0 0 120 75" aria-hidden="true"><rect width="120" height="75" fill="#bfe0ef"/><path d="M6 38 12 29 24 23 38 18 54 15 70 13 84 16 98 18 110 24 117 33 113 40 101 45 91 51 79 56 67 54 56 58 44 56 31 52 19 50 9 46Z" fill="#cfe5c4" stroke="#8fb58a" stroke-width=".8"/><path d="M95 50 100 47 106 50 102 54Z" fill="#cfe5c4"/><path d="M40 60 46 62 44 65Z" fill="#cfe5c4"/><path d="M96 6 100 2 108 1 114 4 114 9 108 12 100 11Z" fill="#ffd9ea" stroke="#e79fc0" stroke-width=".8"/><text x="60" y="71" font-size="4" text-anchor="middle" fill="#5a7a8a" font-family="Nunito">SINGAPORE</text></svg>${pins}</div>
  <div class="plist">${Object.entries(ZONES).map(([id, z]) => `<button data-go="${id}" ${id === S.zone ? 'aria-current="true"' : ''}><span><b>${z.name}</b><br><small>${z.sub} · ${Object.values(MISSIONS).filter(m => m.zone === id).map(m => DIFF[m.diff].name).join(' + ')}</small></span><span>${id === S.zone ? 'You are here' : 'Go ›'}</span></button>`).join('')}</div><div class="acts"><button class="ghost" id="tvRoutes">See the roads and plan a drive</button></div>`);
  $('#tvRoutes').onclick = () => { closeModal(); openMap('sg'); };
  $$('#mdBody [data-go]').forEach(b => b.onclick = () => { const id = b.dataset.go; closeModal(); if (id === S.zone) return; sfx.whoosh(); transition(ZONES[id].name, ZONES[id].sub, () => enterZone(id)); });
}
$('#travelB').onclick = openTravel; $('#profB').onclick = openProfile; $('#howB').onclick = openHow;
/* ================= accounts, start screen, character creator ================= */
// AUTH.user / AUTH.profile are set when signed in to Supabase. Guests play solo with a local name and look.
// form: the sign-in form was asked for; wait: this device has a sign-in that is still being checked, so don't offer guest play first
const AUTH = { user: null, profile: null, guest: false, tab: 'in', busy: false, form: false, gid: '', wait: (() => { try { return !!localStorage.getItem('lockedin.auth') || /access_token=/.test(location.hash); } catch (e) { return false; } })() };
const online = () => !!(AUTH.user && AUTH.profile);
// who I am to the other players: my account, or (opened from a friend's link) a guest with a made-up id. A guest can walk, race, ride and
// escape with friends, but has no typed chat, friends list, gifts or payments. Account names never have a space, so nobody can pass as "Guest Mochi" or the other way round.
const linked = () => online() || !!AUTH.gid, isGuest = u => typeof u === 'string' && u.startsWith('g_');
const netId = () => AUTH.user ? AUTH.user.id : AUTH.gid || '', guestName = n => 'Guest ' + ((n || '').replace(/^Guest /, '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 10) || 'Kitty');
const netName = () => !online() && AUTH.gid ? guestName(myName()) : myName();
function myName() { return (online() ? AUTH.profile.ign : (S.name || '').trim()) || 'Player'; }
function myLook() { return ownedOnly(online() ? cleanLook(AUTH.profile.look) : cleanLook(S.lk)); }
function rebuildMe() { if (!scene) return; dropTreat(); if (WP.av) { scene.remove(WP.av.g); dispose(WP.av.g); } WP.av = makeAvatar(myLook(), { lowShells: gq().fur }); scene.add(WP.av.g); WP.av.g.visible = MODE === 'world' && playing; WP.holdM = null; attachHeld(); }

function hideStartHud() { playing = false; document.body.classList.remove('playing'); freeLock(); $('#start').hidden = false; $('#whud').hidden = true; $('#nbBtn').hidden = true; $('#joy').hidden = $('#actB').hidden = $('#jumpB').hidden = true; if (WP.av) WP.av.g.visible = false; }
// the start screen plays the song of the place behind it, as soon as the ZYNTEX intro has finished
const introGate = new Promise(r => { if (window.__introDone || !document.getElementById('intro')) r(); else addEventListener('introdone', r, { once: true }); });
function startMusic() { introGate.then(() => { if (playing) return; audioInit(); playSong(S.muted ? null : (ZONES[S.zone] || ZONES.gardens).song); }); }
function showStart() {
  hideStartHud(); startMusic();
  const needAuth = NETCFG && !online() && !AUTH.guest;
  $('#vAuth').hidden = !needAuth; $('#vReady').hidden = needAuth;
  const first = needAuth && !AUTH.form; $('#start').classList.toggle('first', first); $('#vFirst').hidden = !first; if (first) firstScreen();
  if (needAuth) { setTab(AUTH.tab); if (AUTH.wait) authMsg('Signing you in…', true); }
  else {
    $('#helloName').textContent = online() ? AUTH.profile.ign : (S.name || 'Guest');
    $('#helloSub').textContent = online() ? 'Signed in as' : NETCFG ? 'Playing as a guest' : 'Welcome';
    $('#guestRow').hidden = online(); $('#pname').value = S.name;
    $('#toAuth').closest('.gwarn').hidden = !NETCFG;
    $('#wrow').hidden = !online(); $('#wcode').value = S.world; 
  }
  $('#egStart').hidden = online() || !NETCFG || !earlyOn(); if (!$('#egStart').hidden) $('#egStart').innerHTML = earlyAd();
  $('#rankp').innerHTML = rankPanel(); bindBtns();
  updLockMsg();
}
// the very first screen: play straight away, or say you have an account. Opened from a friend's link it shows who is waiting
const INV = (() => { try { const q = new URLSearchParams(location.search), w = q.get('world'), f = q.get('from') || '', z = q.get('at'); return w ? { w: cleanWorld(w), f: IGN_RE.test(f) ? f : '', z: Object.hasOwn(ZONES, z) ? z : '' } : null; } catch (e) { return null; } })();
function firstScreen() {
  const i = INV, back = !i && guestHas(S); $('#fPic').src = 'pics/start-' + (i ? 'invite' : 'home') + '.webp'; $('#fSay').hidden = !i;
  $('#fT').innerHTML = i ? `${i.f ? `<em>${esc(i.f)}</em>` : 'Your friend'} is waiting for you!` : back ? `Welcome back, <em>${esc(S.name || 'kitty')}</em>!` : 'Can you escape with your kitty?';
  $('#fP').textContent = i ? 'Explore a cute Singapore and escape puzzle rooms together.' : 'Solve cute escape rooms and explore Singapore, alone or with friends.';
  $('#playNow span').textContent = $('#playNow').classList.contains('busy') ? 'Opening the city…' : i ? 'Join friend' : back ? 'Keep playing' : 'Play now';
  // signed in on this device: one moment while that is checked (after a few seconds the other ways in show up too)
  const wait = AUTH.wait, slow = wait && performance.now() - (AUTH.waitAt = AUTH.waitAt || performance.now()) > 6000; if (wait && !slow) setTimeout(() => { if (AUTH.wait && !online() && !$('#vFirst').hidden) firstScreen(); }, 6100);
  if (wait && !i) $('#fT').textContent = 'Welcome back!'; if (wait) { $('#fP').textContent = 'Signing you in…'; } $('#playNow').hidden = $('#fNote').hidden = wait; $('#fWait').hidden = !wait; $('#haveAcc').hidden = wait && !slow;
  $('#fGift').hidden = wait || !earlyOn(); if (earlyOn()) $('#fGift').innerHTML = `${giftBox()}<span><b>Free gift</b> if you make an account before <span style="white-space:nowrap">1 January</span></span>`;
}
function setTab(t) {
  AUTH.tab = t; const up = t === 'up';
  $('#tabIn').setAttribute('aria-selected', !up); $('#tabUp').setAttribute('aria-selected', up);
  $('#aPw2Row').hidden = !up; $('#pwList').hidden = !up; $('#aForgot').hidden = up;
  $('#aPw').autocomplete = up ? 'new-password' : 'current-password';
  $('#aGo').textContent = up ? 'Create account' : 'Sign in'; authMsg(''); pwList();
}
function authMsg(t, good) { const m = $('#aMsg'); m.textContent = t; m.classList.toggle('good', !!good); }
function pwList() { const pw = $('#aPw').value; $('#pwList').innerHTML = pwChecks(pw).map(([ok, t]) => `<li class="${ok ? 'ok' : ''}">${t}</li>`).join(''); }
$('#tabIn').onclick = () => setTab('in'); $('#tabUp').onclick = () => setTab('up');
$('#aPw').oninput = pwList;
$('#aShow').onclick = () => { const show = $('#aPw').type === 'password'; $('#aPw').type = $('#aPw2').type = show ? 'text' : 'password'; $('#aShow').textContent = show ? 'Hide' : 'Show'; $('#aShow').setAttribute('aria-pressed', show); };
$('#authF').onsubmit = async e => {
  e.preventDefault(); if (AUTH.busy) return;
  const email = $('#aEmail').value.trim(), pw = $('#aPw').value, up = AUTH.tab === 'up';
  if (!emailOK(email)) return authMsg('Please enter a valid email address.');
  if (up) {
    if (!pwOK(pw)) { pwList(); return authMsg('Your password needs all four things on the list.'); }
    if (pw !== $('#aPw2').value) return authMsg("The two passwords don't match.");
  } else if (!pw) return authMsg('Please enter your password.');
  AUTH.busy = true; $('#aGo').disabled = true; authMsg(up ? 'Creating your account…' : 'Signing in…', true);
  const r = up ? await signUp(email, pw) : await signIn(email, pw);
  AUTH.busy = false; $('#aGo').disabled = false;
  if (r.error) return authMsg(r.error);
  if (up && !(r.data && r.data.session)) { setTab('in'); return authMsg(`Almost there! We sent a confirmation link to ${email}. Open it, then sign in here.`, true); }
  $('#aPw').value = $('#aPw2').value = '';
  await afterSignIn(r.data.session.user);
};
$('#aForgot').onclick = async () => {
  const email = $('#aEmail').value.trim(); if (!emailOK(email)) return authMsg('Type your email above first, then tap "Forgot password?".');
  authMsg('Sending…', true); const r = await sendReset(email);
  authMsg(r.error || `If ${email} has an account, a reset link is on its way. Open it on this device.`, !r.error);
};
$('#guestB').onclick = () => { AUTH.guest = true; showStart(); };
$('#playNow').onclick = () => { AUTH.guest = true; CC.later = true; showStart(); if (INV && sb) guestJoin(); $('#playB').click(); };
// opened from a friend's link: go online as a guest, in their world and (if the link says so) the place they were in
function guestJoin() {
  AUTH.gid = 'g_' + DEV.slice(0, 10); if (!S.name.trim()) S.name = 'Kitty' + (100 + Math.floor(Math.random() * 900)); S.world = INV.w; save();
  if (INV.z && INV.z !== S.zone && MODE === 'world') enterZone(INV.z);
  mpConnect(); socialStart(); let n = 0, told = false; const f = INV.f; if (!f) return;
  const iv = setInterval(() => {
    if (online() || !AUTH.gid || ++n > 120) return clearInterval(iv); if (n < 3 || !playing || !ROOM || !ROOM.connected()) return;
    const a = SOC.online.find(o => o.n === f && !isGuest(o.u)), h = a && cleanWorld(a.w) === S.world ? a : null;
    if (a && !told && SOC.online.some(o => o.u === netId())) { told = true; SOC.lobby.dm(a.u, { k: 'came', w: S.world }); } // let them know straight away
    if (n < 5 || overlayOpen() || MODE !== 'world') return; clearInterval(iv); // (my own message waits until the first windows are closed)
    if (!h) toast(`<b>${esc(f)}</b> ${a ? 'has gone to another world' : "isn't online right now"}. Look around while you wait!`, [], 9000, 'world');
    else if (ZONES[h.z] && h.z !== S.zone) toast(`<b>${esc(f)}</b> is at <b>${esc(ZONES[h.z].name)}</b>.`, [['Go there', () => joinWorld(S.world, h.z), 'pri'], ['Later', () => { }]], 20000, 'world');
    else toast(`You're in <b>${esc(f)}</b>'s world. Have fun together!`, [], 7000, 'world');
  }, 1000);
}
$('#haveAcc').onclick = () => { AUTH.form = true; AUTH.tab = 'in'; showStart(); $('#start').scrollTop = 0; }; $('#fGift').onclick = () => { AUTH.form = true; AUTH.tab = 'up'; showStart(); $('#start').scrollTop = 0; };
$('#backB').onclick = () => { AUTH.form = AUTH.wait = false; showStart(); $('#start').scrollTop = 0; };
// ---- Google / Facebook / Discord sign-in: the page goes there and comes back here, signed in ----
let LOGINS = []; // which buttons are switched on in Supabase
const PROV = Object.fromEntries($$('#oauthRow [data-prov]').map(b => [b.dataset.prov, { name: b.dataset.name, cls: b.className, svg: b.querySelector('svg').outerHTML }]));
const canBind = () => LOGINS.length > 0 && !online();
const provBtns = verb => LOGINS.map(k => `<button type="button" class="${PROV[k].cls}" data-bp="${k}">${PROV[k].svg}<span>${verb} ${PROV[k].name}</span></button>`).join('');
const OAUTH = (() => { // how we got here: 'ok' (signed in), 'no' (cancelled or failed) or ''
  try {
    const h = new URLSearchParams(location.hash.slice(1)), u = new URL(location.href), err = h.get('error') || u.searchParams.get('error');
    if (h.get('access_token')) return { got: 'ok' };
    if (!err) return { got: '' };
    const why = (h.get('error_description') || u.searchParams.get('error_description') || err).slice(0, 200);
    for (const k of ['error', 'error_code', 'error_description']) u.searchParams.delete(k); u.hash = ''; history.replaceState(null, '', u.pathname + u.search);
    return { got: 'no', cancel: /access_denied/.test(err) && !/expired|invalid/i.test(why), link: /expired|invalid/i.test(why), dup: /already linked/i.test(why) };
  } catch (e) { return { got: '' }; }
})();
// Google refuses to sign people in inside the little browsers of other apps
const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|musical_ly|Bytedance|Snapchat|; wv\)/i.test(navigator.userAgent);
const LINKING = (() => { try { const k = sessionStorage.getItem('lis-link'); sessionStorage.removeItem('lis-link'); return OAUTH.got && PROV[k] ? k : ''; } catch (e) { return ''; } })(); // came back from adding a login to this account
async function oauthGo(prov, name, say) {
  if (AUTH.busy) return;
  if (IN_APP) {
    modal(`<h3>Open the game in your browser</h3><p>${esc(name)} doesn't allow sign-in inside another app's browser. Tap the <b>⋯</b> or share button and choose <b>Open in browser</b>, then sign in there.</p><p>Been playing as a guest here? Create an account with your <b>email</b> instead, right here, and everything you have comes with you.</p><div class="lvopt"><button class="pri" id="iaMail">Use my email</button><button class="ghost" data-close>Close</button></div>`);
    $('#iaMail').onclick = () => { closeModal(); AUTH.guest = false; AUTH.tab = 'up'; AUTH.form = true; showStart(); }; return;
  }
  AUTH.busy = true; keepPlace(); saveNow(); say('Opening ' + name + '…', true);
  let r;
  if (online()) {
    clearTimeout(progT); progT = 0; await updateProfile(AUTH.user.id, progressRow()); // nothing is lost while the player is away
    try { sessionStorage.setItem('lis-link', prov); } catch (e) { }
    r = await linkWith(prov);
  } else r = await signInWith(prov);
  AUTH.busy = false; if (r.error) { try { sessionStorage.removeItem('lis-link'); } catch (e) { } say(r.error); }
}
$$('#oauthRow [data-prov]').forEach(b => b.onclick = () => oauthGo(b.dataset.prov, b.dataset.name, authMsg));
// a guest's one-tap way to an account: everything they have comes along when they get back. Signed in: adds that login to the account
function bindWith(prov) {
  closeModal(); if (!$('#setp').hidden) setToggle();
  if (MODE === 'room') { toast(`Finish (or give up) this room first, then ${online() ? 'link' : 'bind'} it from Settings.`, [], 5000); return; }
  oauthGo(prov, PROV[prov].name, (t, good) => toast(esc(t), [], good ? 3000 : 6000));
}
for (const id of ['#gbStart', '#gbSet']) $(id).onclick = e => { const b = e.target.closest('[data-bp]'); if (b) bindWith(b.dataset.bp); };
function bindBtns() {
  const g = $('#gbStart'), h = $('#gbSet'); g.hidden = !canBind(); h.hidden = !LOGINS.length;
  g.innerHTML = canBind() ? provBtns('Bind account with') : '';
  if (!online()) { h.innerHTML = g.innerHTML; return; }
  const draw = ids => { h.innerHTML = LOGINS.map(k => ids.includes(k) ? `<div class="oblk">${PROV[k].svg}<span>${PROV[k].name} linked ✓</span></div>` : `<button type="button" class="${PROV[k].cls}" data-bp="${k}">${PROV[k].svg}<span>Link ${PROV[k].name}</span></button>`).join(''); };
  h.innerHTML = ''; const u = AUTH.user; myLogins().then(ids => { if (ids && online() && AUTH.user === u) draw(ids); });
}
// back from linking: say how it went (a moment later, once the place has loaded)
function linkResult() {
  if (!LINKING || !online()) return; const n = PROV[LINKING].name;
  const t = OAUTH.got === 'ok' ? `<b>${n} is linked!</b> Next time you can sign in with ${n} and get this same kitty. ✨` : OAUTH.cancel ? `Linking ${n} was cancelled. Nothing changed.`
    : OAUTH.dup ? `That ${n} account already opens a different kitty, so it can't be linked here. Email support@lockedinsg.com and we'll sort it out.` : `Linking ${n} didn't work this time. Please try again.`;
  setTimeout(() => toast(t, [], 9000), 1500);
}
addEventListener('pageshow', e => { if (e.persisted) { AUTH.busy = false; authMsg(''); } }); // pressed Back on Google's page
$('#toAuth').onclick = () => { AUTH.guest = false; AUTH.form = true; showStart(); };
$('#setOut').onclick = async () => { if (!online()) { if (!$('#setp').hidden) setToggle(); if (canBind()) bindEmail('up'); else openBind('settings'); return; } const b = $('#setOut'); if (!b.dataset.arm) { b.dataset.arm = 1; b.textContent = 'Tap again to sign out'; b.className = 'pri sure'; return; }
  if ($('#setp').hidden === false) setToggle(); closeModal(); await flushProgress(); await signOut(); onSignedOut(); };
$('#pname').oninput = e => { S.name = e.target.value.replace(BADCH, '').slice(0, 16); save(); $('#helloName').textContent = S.name || 'Guest'; };
$('#wcode').onchange = e => { e.target.value = cleanWorld(e.target.value); };
$('#lookB').onclick = () => openCreator();

async function afterSignIn(user) {
  AUTH.user = user; AUTH.guest = false; AUTH.gid = '';
  const r = await getProfile(user.id);
  if (r.error) { if (AUTH.wait) { AUTH.wait = false; AUTH.form = true; AUTH.user = null; showStart(); } authMsg(r.error); return; }
  if (!r.data) { openCreator(true); return; } // first time: pick a name and look (guest progress comes along)
  const hadGuest = !S.guestSave && guestHas(S);
  useProfile(r.data);
  if (hadGuest || guestHas(S.guestSave)) setTimeout(offerGuestMove, 900);
}
// the owner's account always has the Golden Dragon Crown
function ownerCrown(p) {
  const id = itemId('pc', WITEMS.pc.findIndex(x => x.name === 'Golden Dragon Crown') + 1), it = itemOf(id); if (!it || forever(id)) return;
  S.own.push(id); delete S.temp[id]; save(); pushProgress();
  setTimeout(() => { if (AUTH.profile && AUTH.profile.id === p.id) toast(`${ICON.pc} The <b>Golden Dragon Crown</b> is yours! It is in your wardrobe.`, [['Wear it', () => wearItem(it.k, it.i), 'pri'], ['Later', () => { }]], 20000); }, 2500);
}
function useProfile(p) {
  AUTH.profile = p; ntLoad(); blocksFor(p.id, blocksChanged);
  // keep guest progress aside, then load the account's
  if (!S.guestSave) S.guestSave = { kr: S.kr, tokens: S.tokens, ms: S.ms, rank: S.rank || 0, own: S.own, earned: S.earned, quest: S.quest, pocket: S.pocket, daily: S.daily, temp: S.temp, dup: S.dup, pity: S.pity, shared: cleanDay(S.shared), rf: cleanRf(S.rf) };
  const pr = (p.progress && typeof p.progress === 'object') ? p.progress : {};
  S.tokens = Math.max(0, p.tokens | 0); S.ms = (pr.ms && typeof pr.ms === 'object') ? pr.ms : {}; S.own = cleanOwn(pr.own); S.earned = pr.earned > 0 || pr.gf ? pr.earned | 0 : S.tokens; S.rank = Math.max(pr.rank | 0, rankOf(S.earned)); S.quest = cleanQuest(pr.sq); S.pocket = cleanPocket(pr.pk); S.daily = cleanDaily(pr.dl); const mended = claimMend(); S.temp = cleanTemp(pr.tmp); S.dup = cleanDup(pr.dp); fixDup(); S.pity = cleanPity(pr.gp); S.shared = cleanDay(pr.sh); S.rf = cleanRf(pr.rf); S.early = pr.gf ? 1 : 0; S.kr = cleanKr(pr.kr); const krNew = krSeed(p.id); putAway(); save(); dayBtn(); pocketBtn(); if (mended || krNew) pushProgress();
  rebuildMe(); mpConnect(); socialStart(); afterCheckout();
  TESTER.on = OWNER_IGNS.includes(String(p.ign || '').toLowerCase()); if (TESTER.on) ownerCrown(p); renderTok(); if (!TESTER.on) isTester(p.id).then(v => { if (AUTH.profile === p || (AUTH.profile && AUTH.profile.id === p.id)) { TESTER.on = TESTER.on || v; renderTok(); } }); setTimeout(openMyGifts, 1500);
  if ($('#start').hidden) { mpPush(true); } else { showStart(); resumeAfterPay(); }
  if (needsMakeover() && !CC.open) openCreator('makeover');
}
function onSignedOut() {
  socialStop(); TESTER.on = false;
  AUTH.user = AUTH.profile = null; AUTH.guest = AUTH.form = AUTH.wait = false; AUTH.gid = ''; ntLoad(); blocksFor('', blocksChanged);
  if (ROOM && ROOM.close) ROOM.close(); ROOM = null; clearPeers(); PEERS.clear(); $('#onlTxt').textContent = 'Offline'; $('#onl').classList.add('off');
  clearTimeout(progT); progT = 0; restoreGuest();
  rebuildMe(); showStart();
}
// back to the progress made without an account (kept aside while signed in)
function restoreGuest() {
  if (S.guestSave) { S.tokens = S.guestSave.tokens; S.ms = S.guestSave.ms; S.rank = S.guestSave.rank; S.own = cleanOwn(S.guestSave.own); S.earned = S.guestSave.earned > 0 ? S.guestSave.earned | 0 : S.tokens; S.quest = cleanQuest(S.guestSave.quest); S.pocket = cleanPocket(S.guestSave.pocket); S.daily = cleanDaily(S.guestSave.daily); S.temp = cleanTemp(S.guestSave.temp); S.dup = cleanDup(S.guestSave.dup); fixDup(); S.pity = cleanPity(S.guestSave.pity); S.shared = cleanDay(S.guestSave.shared); S.rf = cleanRf(S.guestSave.rf); S.early = 0; S.kr = cleanKr(S.guestSave.kr); putAway(); delete S.guestSave; }
  claimMend(); save(); dayBtn(); pocketBtn();
}
let progT;
function pushProgress() {
  if (!online()) return; clearTimeout(progT);
  progT = setTimeout(async () => { progT = 0; if (!AUTH.user) return; const r = await updateProfile(AUTH.user.id, progressRow()); if (r.data) AUTH.profile = r.data; }, 800);
}
// before signing out: save anything still waiting to go to the server (it can't be saved once signed out)
async function flushProgress() { if (!progT || !online()) return; clearTimeout(progT); progT = 0; try { const r = await updateProfile(AUTH.user.id, progressRow()); if (r.data) AUTH.profile = r.data; } catch (e) { } }
// fish packs this account has bought before (no first-buy bonus on those again). The payment server writes this list;
// the game only reads it and keeps it when it saves.
const packsBought = () => { const f = AUTH.profile && AUTH.profile.progress && AUTH.profile.progress.fp; return [...new Set([...(Array.isArray(f) ? f.filter(x => typeof x === 'string').slice(0, 20) : []), ...PURCH.packs])]; };
// ---- fish top-ups: Stripe Checkout opens in this tab; when the player comes back, paid fish are collected ----
const PURCH = { packs: [], busy: false, back: (() => { try { const u = new URL(location.href), v = u.searchParams.get('paid'); if (v !== null) { u.searchParams.delete('paid'); history.replaceState(null, '', u.pathname + u.search + u.hash); } return v; } catch (e) { return null; } })() };
async function buyPack(pack) {
  if (!online()) { openBind('buy'); return; }
  if (PLAY) { // the Android app: Google Play's own payment sheet, never Stripe
    if (!playPays()) return;
    const g = await playBuy(pack); if (g.error === 'cancel') return;
    if (g.ok) { PURCH.back = '1'; afterCheckout(); } else toast(g.pending ? 'Google Play is still waiting for your payment. Your fish will arrive once it goes through.' : g.error === 'later' ? 'We could not check the payment just now. If you paid, your fish will arrive the next time you open the game.' : esc(g.error), [], 9000);
    return;
  }
  saveNow(); clearTimeout(progT); await updateProfile(AUTH.user.id, progressRow()); // nothing is lost while the player is on the payment page
  const r = await startCheckout(pack);
  if (r.error) { toast(esc(r.error), [], 6000); return; }
  keepPlace(); location.assign(r.url);
}
// remember where the kitty stands, so coming back from the payment or Google page drops the player right back here
function keepPlace() { try { if (playing && MODE === 'world') sessionStorage.setItem('lis-resume', JSON.stringify({ zone: S.zone, x: WP.pos.x, z: WP.pos.z, yaw: WP.yaw, ry: WP.ry, at: Date.now() })); else sessionStorage.removeItem('lis-resume'); } catch (e) { } }
// back from Stripe: skip the start screen and put the player where they were (the intro is skipped in index.html)
const CAME_BACK = PURCH.back !== null || !!OAUTH.got;
function resumeAfterPay() {
  if (!CAME_BACK) return; let r = null; try { r = JSON.parse(sessionStorage.getItem('lis-resume')); sessionStorage.removeItem('lis-resume'); } catch (e) { }
  if (!r || Date.now() - r.at > 2 * 3600e3 || $('#start').hidden || needsMakeover() || !ZONES[r.zone]) return;
  S.zone = r.zone; $('#playB').click();
  if (MODE === 'world' && WORLD.Z && S.zone === r.zone && [r.x, r.z, r.yaw, r.ry].every(Number.isFinite) && !blockedW(r.x, r.z)) { WP.pos.set(r.x, 0, r.z); WP.yaw = r.yaw; WP.ry = r.ry; }
}
async function collectFish() {
  if (!online() || PURCH.busy) return 0; PURCH.busy = true; let got = 0, items = 0;
  try {
    const r = await myPurchases(); if (r.error) return 0;
    PURCH.packs = [...new Set((r.data || []).map(x => x.pack))]; adsBtn();
    let freed = false;
    for (const x of r.data || []) if (!x.claimed) { const f = await collectPurchase(x.id); if (x.pack === 'noads') { if (f >= 0) { freed = true; items++; } } else if (f > 0) { S.tokens += f; got += f; items++; } }
    if (freed) { adsBtn(); sfx.coin && sfx.coin(); toast(`${ICON.noads} <b>You're ad-free!</b> No more ads, and ×2 fish after an escape is instant now. Thank you!`, [], 9000); if (!got) { saveNow(); pushProgress(); } }
    // paid fish are saved to the account at once, so closing the game right away can't lose them
    if (got) { saveNow(); clearTimeout(progT); const u = await updateProfile(AUTH.user.id, progressRow()); if (u.data) AUTH.profile = u.data; else pushProgress(); renderTok(); sfx.coin && sfx.coin(); notify(`<b>+${got.toLocaleString()} golden fish</b> arrived. Thank you for supporting the game!`, { ic: 'fish' }); }
  } finally { PURCH.busy = false; }
  return items; // purchases collected now (fish packs and ad-free)
}
// ---- going ad-free (S$2, bought like a fish pack): no ads, and ×2 fish after an escape is instant ----
const adFree = () => packsBought().includes('noads');
// ads (×2 fish with an ad, the Go ad-free button and card) stay hidden until real Google ads are set up in config.js (LOCKEDIN_CONFIG.ads.adsense)
const adsOn = () => !PLAY && !!(window.LOCKEDIN_CONFIG && window.LOCKEDIN_CONFIG.ads && /^ca-pub-\d{10,20}$/.test(String(window.LOCKEDIN_CONFIG.ads.adsense || '')));
function buyAdFree() {
  if (!adsOn()) return;
  if (adFree()) { toast("You're already ad-free. Thank you!"); return; }
  if (!(window.LOCKEDIN_CONFIG && window.LOCKEDIN_CONFIG.payments)) { toast('Going ad-free is coming soon!'); return; }
  if (!online()) { openBind('buy'); return; }
  closeModal(); buyPack('noads');
}
function adsBtn() { const b = $('#adsB'); if (!b) return; const show = adsOn() && !adFree() && MODE === 'world' && playing; if (b.hidden === show) { b.hidden = !show; requestAnimationFrame(layoutHud); } }
function openAdFree() {
  modal(`<div class="adfreem" style="text-align:center"><div style="font-size:0">${ICON.noads.replace('width="24" height="24"', 'width="72" height="72"')}</div><h3>Go ad-free</h3>
  <p>One payment of <b>${ADFREE_PRICE}</b>, kept on your account forever:</p><ul class="earn" style="text-align:left"><li><span>No more ads</span><b>✓</b></li><li><span>×2 fish after every escape, instantly</span><b>✓</b></li><li><span>Works on every device you sign in on</span><b>✓</b></li></ul>
  <p class="wnote">Opens a secure Stripe checkout page. By buying you agree to our <a href="legal.html#terms" target="_blank" rel="noopener">Terms</a> and <a href="legal.html#refunds" target="_blank" rel="noopener">Refund Policy</a>.</p>
  <div class="acts" style="justify-content:center"><button class="ghost" data-close>Not now</button><button class="pri" id="afBuy">${ADFREE_PRICE}</button></div></div>`);
  $('#afBuy').onclick = () => buyAdFree();
}
// the fish counter opens a quick shop: how many fish you have, and the packs to buy right there
function openFishShop() {
  if (MODE !== 'world' && MODE !== 'room') return; freeLock();
  const ctx = { coin: coinSvg, signedIn: online, packsBought: () => packsBought(), buyPack: pack => buyPack(pack), bind: why => openBind(why), adsOn, adFree: () => adFree(), buyAdFree: () => buyAdFree(), toast: h => toast(h, [], 6000) };
  const r = rankOf(lifetime());
  modal(`<div class="fshop"><h3 class="bagh">${coinSvg()}<span>Golden fish</span></h3><div class="fbal">${coinSvg()}<div><b>${TESTER.on ? '∞' : S.tokens.toLocaleString()}</b><small>${RANKS[r][1]} · escape rooms earn more</small></div></div>
  <div class="wvgrid packs" id="fsGrid">${packsHtml(ctx)}</div>
  <div class="acts">${MODE === 'world' ? '<button class="ghost" id="fsVault">Wonder Vault</button>' : ''}<button class="pri" data-close>Close</button></div></div>`);
  $('#fsGrid').onclick = e => packsClick(ctx, e);
  const v = $('#fsVault'); if (v) v.onclick = () => { closeModal(); openShop(); };
}
// just back from a successful checkout: the payment can take a few seconds to reach us, so look a few times
async function afterCheckout() {
  if (PURCH.back === '0') { PURCH.back = null; toast('Payment cancelled. No money was taken.', [], 5000); return; }
  if (PURCH.back !== '1') { if (playPays()) await playFinish(); collectFish(); return; }
  PURCH.back = null; toast('Payment received! Your fish are on the way…', [], 5000);
  for (const ms of [0, 3000, 6000, 10000, 20000, 30000]) { await new Promise(r => setTimeout(r, ms)); if (await collectFish()) return; }
  toast('Your payment went through but the fish are taking longer than usual. They will appear the next time you open the game.', [], 12000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) collectFish(); });
const progressRow = () => ({ tokens: S.tokens, progress: { ms: S.ms, rank: S.rank || 0, own: S.own, earned: lifetime(), sq: S.quest, pk: S.pocket, dl: S.daily, tmp: S.temp, dp: S.dup, gp: S.pity, sh: cleanDay(S.shared), rf: cleanRf(S.rf), gf: S.early ? 1 : 0, fp: packsBought(), st: starTotal(S.ms), sc: roomsCleared(S.ms), kr: bestKr(S.kr, AUTH.profile && AUTH.profile.progress && AUTH.profile.progress.kr) } });

// --- creator ---
const CC = { open: false, first: false, look: null, rend: null, scene: null, cam: null, av: null, yaw: .5, zoom: 0, drag: null, raf: 0 };
function openCreator(mode = false) {
  const first = mode === true, mk = mode === 'makeover';
  CC.first = first; CC.mk = mk; CC.open = true; CC.look = myLook();
  $('#ccNote').hidden = !mk;
  $('#cc').hidden = false; $('#ccMsg').textContent = ''; $('#ccTabs').hidden = first; ccPart('look');
  $('#ignRow').hidden = !(online() || first); $('#ign').value = online() ? AUTH.profile.ign : '';
  $('#ignMsg').textContent = '3 to 16 letters, numbers or _'; $('#ignMsg').className = 'wnote';
  $('#ccT').textContent = first ? 'Create your kitty' : mk ? 'Kitty makeover time!' : 'Your kitty';
  $('#ccCancel').textContent = first ? 'Sign out' : mk ? 'Maybe later' : 'Cancel';
  $('#ccSave').textContent = first ? 'Start playing' : mk ? 'Save my kitty' : 'Save kitty';
  ccOpts(); ccInit(); ccBuild(); cancelAnimationFrame(CC.raf); CC.raf = requestAnimationFrame(ccLoop);
  (first ? $('#ign') : $('#ccSave')).focus();
  const via = first && AUTH.user && PROV[(AUTH.user.app_metadata || {}).provider]; $('#ccHave').hidden = !via;
  if (via) $('#ccHave').innerHTML = `<b>Already have a kitty?</b> Tap <b>Sign out</b> below, sign in the way you did before, then open Settings and tap <b>Link ${via.name}</b>. Otherwise, pick a name and you're in!`;
  if (first) suggestIgn();
}
// first time: fill in a free name (the guest's own if it works), so one tap on Start playing is enough
async function suggestIgn() {
  const el = $('#ign'), base = (S.name || '').trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '').slice(0, 16), ok = IGN_RE.test(base), num = () => String(100 + Math.floor(Math.random() * 9900));
  el.blur(); // no keyboard over the kitty: the name is filled in already
  for (let i = 0; i < 5; i++) {
    const n = i ? num() : '', name = ok && (i || !/^Player\d+$/.test(base)) ? base.slice(0, 16 - n.length) + n : 'Kitty_' + num();
    const t = await ignTaken(name, AUTH.user ? AUTH.user.id : ''); if (!CC.open || !CC.first || el.value) return; // they typed their own
    if (t.error) return; if (!t.data) { el.value = name; $('#ignMsg').textContent = 'Here is a free name. Keep it or type your own (3 to 16 letters, numbers or _).'; return; }
  }
}
function closeCreator() { CC.open = false; $('#cc').hidden = true; cancelAnimationFrame(CC.raf); if (CC.av) { CC.scene.remove(CC.av.g); dispose(CC.av.g); CC.av = null; } if (CC.rend) { CC.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); CC.rend.dispose(); CC.rend.forceContextLoss(); CC.rend = CC.scene = null; } }
function ccOpts() {
  $('#ccOpts').innerHTML = OPTS.map(([k, label, list, kind]) => `<div class="og"><h3 id="og_${k}">${label}</h3><div class="${kind === 'swatch' ? 'sw' : 'chips'}" role="group" aria-labelledby="og_${k}">${list.map((v, i) => kind === 'swatch'
    ? `<button data-k="${k}" data-v="${i}" style="background:${v}" aria-label="${label} ${i + 1}" aria-pressed="${CC.look[k] === i}"></button>`
    : `<button data-k="${k}" data-v="${i}" aria-pressed="${CC.look[k] === i}">${v}</button>`).join('')}</div></div>`).join('') + ccWardrobe();
}
// clothes from the Wonder Vault (bought or gifted) can be put on and taken off here too
function ccWardrobe() {
  const mine = SLOTS.map(sl => [sl, S.own.map(itemOf).filter(it => it && it.k === sl.k).sort((a, b) => a.i - b.i)]).filter(x => x[1].length);
  const head = `<div class="og ccvault"><h3>${ICON.gift} My Wonder Vault wardrobe</h3>`;
  if (!mine.length) return head + `<p class="wnote">Clothes you buy or get as gifts in the Wonder Vault show up here.</p></div>`;
  return head + mine.map(([sl, list]) => `<div class="ccws"><h4>${ICON[sl.k] || ''}${esc(sl.name)}</h4><div class="chips" role="group" aria-label="${esc(sl.name)}"><button data-k="${sl.k}" data-v="0" aria-pressed="${!CC.look[sl.k]}">None</button>${list.map(it => `<button data-k="${sl.k}" data-v="${it.i}" aria-pressed="${CC.look[sl.k] === it.i}">${esc(it.name)}</button>`).join('')}</div></div>`).join('') + '</div>';
}
$('#ccOpts').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; CC.look[k] = +b.dataset.v; sfx.click();
  $$(`#ccOpts [data-k="${k}"]`).forEach(x => x.setAttribute('aria-pressed', x === b));
  if (['ey', 'ec', 'no', 'mo', 'ea', 'pc', 'pe', 'pm', 'pr'].includes(k)) ccZoom(1); else if (['ts', 'bs', 'bc', 'fc', 'pb', 'ps', 'pt', 'pp', 'pn'].includes(k)) ccZoom(0);
  ccBuild();
});
$('#ccRand').onclick = () => { const r = mkRng((Math.random() * 1e9) >>> 0); const l = randomLook(r); delete l.hat; delete l.bag; for (const k of SLOT_KEYS) l[k] = CC.look[k]; CC.look = cleanLook(l); ccOpts(); ccBuild(); sfx.whoosh(); };
// two parts, so clothes are one tap away instead of at the end of a long list
function ccPart(p) { $('#cc').dataset.part = p; $$('#ccTabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.part === p)); $('#cc').scrollTop = 0; }
$$('#ccTabs button').forEach(b => b.onclick = () => { sfx.click(); ccPart(b.dataset.part); });
$$('.ccz button').forEach(b => b.onclick = () => ccZoom(+b.dataset.zoom));
function ccZoom(z) { CC.zoom = z; $$('.ccz button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.zoom === z)); }
function ccInit() {
  if (CC.rend) return;
  const old = $('#ccCv'), cv = old.cloneNode(false); cv.removeAttribute('width'); cv.removeAttribute('height'); old.replaceWith(cv); CC.sz = ''; // fresh canvas (the old one's context was released); size the camera on the first frame
  try { CC.rend = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { CC.rend = null; return; }
  CC.rend.outputColorSpace = THREE.SRGBColorSpace; CC.rend.toneMapping = THREE.NeutralToneMapping; CC.rend.shadowMap.enabled = true;
  CC.scene = new THREE.Scene(); CC.cam = new THREE.PerspectiveCamera(30, 1, .05, 50);
  CC.scene.add(new THREE.HemisphereLight('#fff6f0', '#d8b8d0', 1.9));
  const d = new THREE.DirectionalLight('#ffffff', 2.4); d.position.set(2, 4, 3); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); { const c = d.shadow.camera; c.left = c.bottom = -2.4; c.right = c.top = 2.4; c.near = 1; c.far = 12; } d.shadow.bias = -.0006; d.shadow.normalBias = .02; CC.scene.add(d);
  const f = new THREE.DirectionalLight('#9ac8ff', .8); f.position.set(-3, 2, -2); CC.scene.add(f);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshStandardMaterial({ color: '#ffd3e2', roughness: .9 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; CC.scene.add(fl);
  CC.camY = 1.0; CC.camD = 4.6;
  cv.addEventListener('pointerdown', e => { CC.drag = { x: e.clientX, id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!CC.drag || e.pointerId !== CC.drag.id) return; CC.yaw += (e.clientX - CC.drag.x) * .01; CC.drag.x = e.clientX; });
  const up = () => { CC.drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
}
function ccBuild() { if (!CC.scene) return; if (CC.av) { CC.scene.remove(CC.av.g); dispose(CC.av.g); } CC.av = makeAvatar(CC.look, { shells: 20, lowShells: 16 }); CC.scene.add(CC.av.g); }
function ccLoop(t) {
  if (!CC.open) return; CC.raf = requestAnimationFrame(ccLoop);
  if (!CC.rend) return; const cv = CC.rend.domElement, w = cv.clientWidth, h = cv.clientHeight, sz = `${w}x${h}x${devicePixelRatio}`;
  if (sz !== CC.sz) { CC.sz = sz; CC.rend.setPixelRatio(Math.min(2, devicePixelRatio)); CC.rend.setSize(w, h, false); CC.cam.aspect = w / Math.max(1, h); CC.cam.updateProjectionMatrix(); }
  const ty = CC.zoom ? 1.42 : .95, td = CC.zoom ? 2.55 : 4.2; CC.camY += (ty - CC.camY) * .12; CC.camD += (td - CC.camD) * .12;
  if (!CC.drag) CC.yaw += .004;
  CC.cam.position.set(Math.sin(CC.yaw) * CC.camD, CC.camY + (CC.zoom ? .02 : .25), Math.cos(CC.yaw) * CC.camD); CC.cam.lookAt(0, CC.camY, 0);
  CC.av.anim(0, .016, CC.zoom === 1); CC.rend.render(CC.scene, CC.cam);
}
let ignT;
$('#ign').oninput = () => {
  const v = $('#ign').value.trim(), m = $('#ignMsg'); clearTimeout(ignT);
  if (!IGN_RE.test(v)) { m.textContent = v ? 'Use 3 to 16 letters, numbers or _ (no spaces).' : '3 to 16 letters, numbers or _'; m.className = 'wnote'; return; }
  if (!(AUTH.profile && AUTH.profile.ign === v) && !nameOK(v)) { m.textContent = 'That name isn\'t allowed. Please pick a kinder one.'; m.className = 'amsg'; return; }
  m.textContent = 'Checking…'; m.className = 'wnote';
  ignT = setTimeout(async () => { const r = await ignTaken(v, AUTH.user && AUTH.user.id); if ($('#ign').value.trim() !== v) return; if (r.error) { m.textContent = ''; return; } m.textContent = r.data ? `"${v}" is taken. Try another.` : `"${v}" is available!`; m.className = 'amsg' + (r.data ? '' : ' good'); }, 400);
};
$('#ccCancel').onclick = async () => { if (CC.first) { closeCreator(); if (PROV[((AUTH.user || {}).app_metadata || {}).provider]) await dropEmpty(); await signOutHere(); if (AUTH.user) onSignedOut(); return; } if (CC.mk) CC.later = true; closeCreator(); if (CC.thenPlay) { CC.thenPlay = false; $('#playB').click(); } };
$('#ccSave').onclick = async () => {
  const msg = t => { $('#ccMsg').textContent = t; };
  const look = ownedOnly(cleanLook(CC.look));
  if (!AUTH.user) { S.lk = look; S.kitty = 1; save(); closeCreator(); rebuildMe(); mpPush(true); if (CC.thenPlay) { CC.thenPlay = false; $('#playB').click(); } return; } // guest
  const ign = $('#ign').value.trim();
  if (!IGN_RE.test(ign)) { $('#ign').focus(); return msg('Pick an in-game name: 3 to 16 letters, numbers or _.'); }
  if (!(AUTH.profile && AUTH.profile.ign === ign) && !nameOK(ign)) { $('#ign').focus(); return msg('That name isn\'t allowed. Please pick a kinder one.'); }
  $('#ccSave').disabled = true; msg('Saving…');
  if (CC.first) S.early = 0; // a new account hasn't opened its present yet
  const t = await ignTaken(ign, AUTH.user.id);
  if (t.data) { $('#ccSave').disabled = false; return msg(`"${ign}" is taken. Try another name.`); }
  const r = CC.first
    ? await createProfile(Object.assign({ id: AUTH.user.id, ign, look: KITTY(look) }, progressRow(), { tokens: S.tokens | 0 }))
    : await updateProfile(AUTH.user.id, { ign, look: KITTY(look) });
  $('#ccSave').disabled = false;
  if (r.error) return msg(r.error);
  const moved = CC.first && guestHas(S);
  if (CC.first) S.guestSave = blankGuest(); // the guest's fish now live in this account; signing out starts a fresh guest
  closeCreator(); useProfile(r.data); lastSig = ''; mpPush(true);
  if (moved) toast('Your guest fish, items and stars moved to your new account. They are safe now! ✨', [], 6000);
};
/* ---- guests: their progress lives only on this device, so remind them and let them keep it ---- */
const blankGuest = () => ({ tokens: 0, ms: {}, rank: 0, own: [], earned: 0, quest: null, pocket: [], daily: null, temp: {}, dup: {}, pity: 0, shared: '' });
const guestHas = g => !!g && ((g.tokens | 0) > 0 || (Array.isArray(g.own) && g.own.length > 0) || (g.ms && Object.keys(g.ms).length > 0));
// signed in to an account that already existed while a guest had progress here: offer to move it in, once
function offerGuestMove() {
  const g = S.guestSave; if (!online() || !guestHas(g) || Date.now() - (S.gmvNo | 0) < 3 * DAY_MS) return;
  if (CC.open || !$('#md').hidden || GCH.show) { setTimeout(offerGuestMove, 3000); return; } // wait for the dress-up screen or a popup to close
  const n = cleanOwn(g.own).length, rooms = Object.keys(g.ms || {}).length;
  modal(`<h3>Bring your guest progress?</h3><p>You played as a guest on this device. Move it into <b>${esc(AUTH.profile.ign)}</b>?</p>
    <ul class="gmv"><li>${coinSvg()} <b>${(g.tokens | 0).toLocaleString()}</b> golden fish</li>${n ? `<li>🎁 <b>${n}</b> item${n > 1 ? 's' : ''}</li>` : ''}${rooms ? `<li>⭐ <b>${rooms}</b> room${rooms > 1 ? 's' : ''} cleared</li>` : ''}</ul>
    <p class="wnote">It is added to what this account already has, and then the guest starts fresh.</p>
    <div class="row"><button class="pri" id="gmvGo">Move it to my account</button><button class="ghost" id="gmvNo">Not now</button></div>`);
  $('#gmvNo').onclick = () => { S.gmvNo = Date.now(); save(); closeModal(); }; // ask again in a few days
  $('#gmvGo').onclick = () => {
    S.tokens = Math.min(1000000, (S.tokens | 0) + (g.tokens | 0)); S.earned = (S.earned | 0) + Math.max(g.earned | 0, g.tokens | 0); S.rank = Math.max(S.rank | 0, g.rank | 0, rankOf(S.earned));
    for (const id of cleanOwn(g.own)) if (!S.own.includes(id)) S.own.push(id); else S.dup[id] = Math.min(999, (S.dup[id] | 0) + 1);
    for (const [id, k] of Object.entries(cleanDup(g.dup))) S.dup[id] = Math.min(999, (S.dup[id] | 0) + k);
    for (const [mid, v] of Object.entries(g.ms || {})) { if (!MISSIONS[mid] || !v || typeof v !== 'object') continue; const a = S.ms[mid]; S.ms[mid] = a ? { clears: (a.clears | 0) + (v.clears | 0), best: Math.min(a.best || 1e9, v.best || 1e9), sb: (a.sb | 0) | (v.sb | 0) } : v; }
    S.guestSave = blankGuest(); save(); pushProgress(); renderTok(); pocketBtn(); closeModal();
    toast(`Done! Your guest progress is now in <b>${esc(AUTH.profile.ign)}</b>. ✨`, [], 5000);
  };
}
let nudgeAt = 0;
// a guest with something to lose: tell them it is only on this device, at most every 10 minutes
function guestNudge() {
  if (!NETCFG || online() || !playing || overlayOpen() || MODE !== 'world') return;
  // the free gift for accounts made before 1 January: told once a day, even to a brand new guest
  if (earlyOn() && S.egDay !== todayKey()) { S.egDay = todayKey(); save(); nudgeAt = Date.now(); openBind('early'); return; }
  if (!guestHas(S) || Date.now() - nudgeAt < 600000) return;
  nudgeAt = Date.now(); openBind('nudge');
}
// Bind account: a guest makes an account (or signs in to theirs) and everything they have moves into it
function bindEmail(tab) { closeModal(); if (MODE === 'room') { toast('Finish (or give up) this room first, then bind your account from Settings.', [], 5000); return; } AUTH.guest = false; AUTH.tab = tab; AUTH.form = true; showStart(); }
function openBind(why) {
  if (online()) return;
  if (vaultOpen()) closeVault();
  const n = cleanOwn(S.own).length, rooms = Object.keys(S.ms || {}).length;
  const head = why === 'buy' ? 'Bind your account to buy fish' : why === 'gift' ? 'Bind your account to send gifts' : why === 'early' ? 'A present is waiting for you!' : why === 'nudge' ? `Keep your fish safe! ${coinSvg()}` : 'Bind your account';
  const lead = why === 'buy' ? '<p>Guests can\'t buy fish, so nothing you pay for is ever lost. Bind your account first. It\'s free.</p>' : why === 'gift' ? '<p>Gifts go from account to account. Bind yours first. It\'s free.</p>' : '<p>You are playing as a <b>guest</b>, so everything is saved <b>only on this device</b>. Clear your browser, switch phones, or stay away too long (iPhone Safari can wipe it after about a week) and it could go missing.</p>';
  modal(`<h3>${head}</h3>${earlyOn() ? earlyAd() : ''}${why === 'early' && !guestHas(S) ? '' : lead}
    ${why === 'early' && !guestHas(S) ? '' : `<p>Bind an account and all of this comes with you:</p>`}
    <ul${why === 'early' && !guestHas(S) ? ' hidden' : ''} class="gmv"><li>${coinSvg()} <b>${(S.tokens | 0).toLocaleString()}</b> golden fish</li>${n ? `<li>🎁 <b>${n}</b> item${n > 1 ? 's' : ''}</li>` : ''}${rooms ? `<li>⭐ <b>${rooms}</b> room${rooms > 1 ? 's' : ''} cleared</li>` : ''}<li>🐱 your kitty's look</li></ul>
    <div class="lvopt">${canBind() ? provBtns('Bind account with') : ''}<button class="${canBind() ? 'ghost' : 'pri'}" id="bdUp">${canBind() ? 'Use email instead' : 'Create free account'}</button><button class="ghost" id="bdIn">I already have an account</button><button class="linkb" id="bdLater">Later</button></div>`);
  const go = bindEmail;
  $$('#mdBody [data-bp]').forEach((b, i) => { b.onclick = () => bindWith(b.dataset.bp); if (!i) b.focus(); });
  $('#bdUp').onclick = () => go('up'); $('#bdIn').onclick = () => go('in'); $('#bdLater').onclick = closeModal;
}
setInterval(guestNudge, 60000); // checks every minute; guestNudge itself waits 10 minutes between reminders

$('#playB').onclick = () => {
  if (!online() && needsMakeover() && !CC.later) { CC.thenPlay = true; openCreator('makeover'); return; }
  audioInit(); if (!online() && !S.name.trim()) { S.name = 'Player' + (100 + Math.floor(Math.random() * 900)); save(); }
  if (online()) { const w = cleanWorld($('#wcode').value); if (w !== S.world) { S.world = w; save(); mpConnect(); } }
  $('#start').hidden = true; playing = true; document.body.classList.add('playing'); window.scrollTo(0, 0); rebuildMe();
  if (MODE !== 'world') enterZone(S.zone); else { const Z = WORLD.Z; WP.pos.set(Z.spawn[0], 0, Z.spawn[1]); WP.yaw = Z.spawn[2]; WP.ry = WP.yaw + PI; showHud(); WP.av.g.visible = true; }
  playSong(S.muted ? null : ZONES[S.zone].song); startAmb(ZONES[S.zone].amb);
  if (!S.help.world) showHelp('world'); else wantLock();
  expireTemps(); dayBtn(); pocketBtn(); greet.seen = false; greet();
  if (!online()) setTimeout(guestNudge, 9000);
  mpPush(true); chatSys(ROOM ? (NETCFG ? `You're in world "${S.world}". Friends with the same world code show up here.` : 'You are online. Other players in this place will show up here.') : NETCFG ? 'Playing as a guest (solo). Sign in to play online.' : 'Playing solo right now.');
};
function passwordRecovery() {
  modal(`<h3>Set a new password</h3><p>Choose a new password for your account.</p><div style="display:grid;gap:8px"><input id="npw" type="password" autocomplete="new-password" aria-label="New password" style="font:700 18px Nunito,sans-serif;padding:10px;border-radius:10px;border:1px solid var(--line)"><ul class="pwl" id="npwl" style="color:inherit"></ul><p class="msg" id="npwm"></p></div><div class="acts"><button class="ghost" data-close>Later</button><button class="pri" id="npwB">Save password</button></div>`);
  const upd = () => { $('#npwl').innerHTML = pwChecks($('#npw').value).map(([ok, t]) => `<li style="color:${ok ? '#2f8f4a' : '#b03a2a'}">${ok ? '✓' : '✗'} ${t}</li>`).join(''); };
  $('#npw').oninput = upd; upd(); $('#npw').focus();
  $('#npwB').onclick = async () => { const pw = $('#npw').value; if (!pwOK(pw)) return $('#npwm').textContent = 'Your password needs all four things on the list.'; const r = await setPassword(pw); $('#npwm').textContent = r.error || 'Saved! You can use your new password from now on.'; if (!r.error) setTimeout(closeModal, 1200); };
}
async function authInit() {
  if (!NETCFG) return;
  initSupa(NETCFG);
  loginProviders(NETCFG).then(list => { LOGINS = list; bindBtns(); for (const b of $$('#oauthRow [data-prov]')) b.hidden = !list.includes(b.dataset.prov); $('#oauthRow').hidden = !list.length; });
  sb.auth.onAuthStateChange((ev, session) => {
    if (ev === 'PASSWORD_RECOVERY') setTimeout(passwordRecovery, 300);
    if (ev === 'SIGNED_OUT' && AUTH.user) onSignedOut();
  });
  const s = await currentSession(); if ((s && s.user) || OAUTH.got) await CITY; // (without a saved sign-in the first screen needs no city)
  if (s && s.user) { authMsg('Signing you in…', true); await afterSignIn(s.user); linkResult(); }
  else {
    AUTH.wait = false; if (OAUTH.got) AUTH.form = true;
    if (S.guestSave) { restoreGuest(); rebuildMe(); }
    if (!OAUTH.got && !playing && !AUTH.guest) showStart();
    if (OAUTH.got) { // came back without an account: say so, and carry on as before
      if (OAUTH.link) { showStart(); authMsg('That link has expired or was already used. Please try again.'); return; }
      AUTH.guest = guestHas(S) || !!S.name; showStart(); resumeAfterPay();
      const t = OAUTH.cancel ? 'Sign-in was cancelled. Nothing changed.' : "Sign-in didn't work this time. Please try again.";
      if (AUTH.guest) setTimeout(() => toast(t, [], 8000), 1500); else authMsg(t);
    }
  }
}

/* ================= settings / mute ================= */
const toggleMute = () => { audioInit(); S.muted = A.muted = !S.muted; setVol(); save(); if (!S.muted) playSong(vaultOpen() ? 'vault' : MODE === 'world' ? ZONES[S.zone].song : roomSong()); updMute(); };
// world HUD buttons: a drawn icon plus a label (the label hides on phones)
function hudBtn(id, ic, label) { const b = $(id), badge = b.querySelector('.badge'); b.innerHTML = `${ic}<span class="lb">${label}</span>`; if (badge) b.append(badge); b.setAttribute('aria-label', label); b.title = label; }
$('#wxB').onclick = () => { sfx.click(); wxInfo(); }; $('#pockB').onclick = () => { sfx.click(); openPocket(); }; $('#dayB').onclick = () => { sfx.click(); openDaily(); };
hudBtn('#ntB', ICON.bell, 'Notifications'); $('#ntB').onclick = () => { sfx.click(); openNotes(); }; hudBtn('#friB', ICON.friends, 'Friends'); hudBtn('#lbB', ICON.trophy, 'Leaderboard'); hudBtn('#travelB', ICON.travel, 'Travel'); hudBtn('#garB', ICON.ride, 'My rides'); hudBtn('#pockB', ICON.bag, 'Bag'); hudBtn('#dayB', ICON.daily, 'Daily reward'); hudBtn('#profB', ICON.profile, 'Profile'); hudBtn('#camB', ICON.camera, 'Photo'); $('#camB').onclick = () => { sfx.click(); if (!PH.open()) toast('Finish this first, then take a photo.', [], 3000); }; hudBtn('#wset', ICON.settings, 'Settings'); hudBtn('#adsB', ICON.noads, 'Go ad-free'); hudBtn('#wvClose', ICON.close, 'Close');
/* ---------- full screen: the Fullscreen API where there is one; iPhone Safari has none, so explain Add to Home Screen ---------- */
const FS = {
  el: () => document.fullscreenElement || document.webkitFullscreenElement,
  can: () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled),
  app: () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true,
};
function fsUpd() { const on = !!FS.el(); hudBtn('#fsB', on ? ICON.unfull : ICON.full, on ? 'Exit full screen' : 'Full screen'); $('#fsB').hidden = PLAY || (FS.app() && !FS.can()); }
async function toggleFull() {
  const d = document.documentElement;
  if (FS.el()) { try { await (document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()); } catch (e) { } return; }
  if (FS.can()) {
    try { await (d.requestFullscreen ? d.requestFullscreen({ navigationUI: 'hide' }) : d.webkitRequestFullscreen()); } catch (e) { toast("Your browser didn't allow full screen just now. Try again.", [], 5000); }
    return;
  }
  const ios = /iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  toast(ios
    ? `${ICON.full} <b>Full screen on iPhone</b><br>Safari only lets games go full screen from the Home Screen:<br>1. Tap the <b>Share</b> button <span aria-hidden="true">(square with an arrow)</span><br>2. Choose <b>Add to Home Screen</b>, then <b>Add</b><br>3. Open Locked In from your Home Screen. Sign in once there and you're set!`
    : `${ICON.full} This browser can't go full screen. Try adding the game to your home screen from the browser menu.`, [['Got it', () => { }, 'pri']], 30000);
}
$('#fsB').onclick = toggleFull;
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { fsUpd(); setTimeout(() => dispatchEvent(new Event('resize')), 60); });
fsUpd();
const updMute = () => { for (const id of ['#mute', '#wmute']) $(id).setAttribute('aria-pressed', !S.muted); $('#mute').textContent = S.muted ? 'Muted' : 'Music'; hudBtn('#wmute', S.muted ? ICON.muted : ICON.music, S.muted ? 'Muted' : 'Music'); };
$('#mute').onclick = toggleMute; $('#wmute').onclick = toggleMute; updMute();
const setToggle = () => { const h = $('#setp').hidden = !$('#setp').hidden;
  if (!h) { const on = online(), b = $('#setOut'); $('#setAcct').hidden = !on && !NETCFG; $('#delB').hidden = !on; delete b.dataset.arm;
    if (on) { $('#setWho').textContent = `Signed in as ${myName()}`; b.textContent = 'Sign out'; b.className = 'ghost'; }
    else { $('#setWho').innerHTML = '⚠️ Playing as a <b>guest</b>: your progress is saved only on this device.'; b.textContent = canBind() ? 'Use email instead' : 'Bind account'; b.className = canBind() ? 'ghost' : 'pri'; } bindBtns(); } document.body.classList.toggle('setopen', !h); $('#setb').setAttribute('aria-expanded', !h); $('#wset').setAttribute('aria-expanded', !h); };
// any tap outside the settings panel (or its own Done button) closes it
document.addEventListener('pointerdown', e => { if ($('#setp').hidden) return; if (e.target.closest('#setp,#setb,#wset')) return; setToggle(); }, { capture: true });
$('#help').addEventListener('click', e => { if (e.target === $('#help')) $('#helpOk').click(); });
// Settings → Unstuck: stand up, park the scooter and pop back to this place's start (or the room's door)
function unstuck() {
  if (MODE === 'world' && WORLD.Z) {
    if (WP.sit) standUp(); WP.sit = null; WP.unsit = null; if (RIDE.on) setRide(false); if (SG) ssEnd();
    const sp = WORLD.Z.spawn; WP.pos.set(sp[0], 0, sp[1]); WP.yaw = sp[2]; WP.ry = sp[2] + PI; WP.vy = 0; WP.y = 0; WP.pitch = .3; AVOID.dirty = true;
  } else if (MODE === 'room' && R) { { const p = spawnSpots(1)[0]; PL.pos.set(p[0], 0, p[1]); } PL.yaw = R.spawn.yaw; PL.pitch = -.05; PL.goto = null; }
  else return;
  if (!$('#setp').hidden) setToggle(); toast('Back on your paws! Moved you to a safe spot.'); mpPush(true);
}
$('#unstuckB').onclick = unstuck;
// feedback / report a problem: saved for the team and sent by email to support, with the version and device attached
const SUPPORT = 'support@lockedinsg.com';
function openFeedback() {
  if (!$('#setp').hidden) setToggle(); freeLock();
  const F = { kind: 'bug', busy: false };
  const KINDS = [['bug', 'Something is broken'], ['idea', 'An idea'], ['payment', 'Payment or fish'], ['other', 'Something else']];
  const ver = (document.querySelector('.ver[data-ver]') || {}).textContent || '', dev = navigator.userAgent.slice(0, 280), place = MODE === 'room' && MS ? 'Room: ' + MISSIONS[MS.mid].name : (ZONES[S.zone] || {}).name || '';
  modal(`<div class="fb"><h3 class="bagh">${ICON.settings}<span>Feedback / Report a problem</span></h3>
    <p>Tell us what happened or what you'd love to see. It goes to <b>${SUPPORT}</b>, and we read every one.</p>
    <div class="seg fbk" id="fbK">${KINDS.map(([k, n]) => `<button type="button" data-k="${k}" aria-pressed="${k === F.kind}">${n}</button>`).join('')}</div>
    <textarea id="fbMsg" maxlength="2000" rows="5" placeholder="What happened? Where were you, and what did you press? The more detail, the faster we can fix it."></textarea>
    <input id="fbMail" type="email" maxlength="120" autocomplete="email" placeholder="Your email, if you want a reply (optional)">
    <p class="wnote">We also send: ${esc(ver || 'game version')}, your device type${online() ? ', your player name' : ''} and where you are in the game.</p>
    <p class="wvmsg" id="fbNote" hidden></p>
    <div class="acts"><button class="pri" id="fbGo">Send</button><button class="ghost" data-close>Cancel</button></div></div>`);
  $('#fbK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; F.kind = b.dataset.k; $('#fbK').querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  $('#fbGo').onclick = async () => {
    const msg = $('#fbMsg').value.trim(), mail = $('#fbMail').value.trim(), note = $('#fbNote');
    if (msg.length < 3) { note.hidden = false; note.textContent = 'Write a few words first, so we know what happened.'; $('#fbMsg').focus(); return; }
    if (mail && !emailOK(mail)) { note.hidden = false; note.textContent = 'That email looks unfinished. Fix it, or leave it empty.'; return; }
    if (F.busy) return; F.busy = true; $('#fbGo').disabled = true; $('#fbGo').textContent = 'Sending…';
    const who = online() ? AUTH.profile.ign : '', kindName = KINDS.find(k => k[0] === F.kind)[1];
    const saved = await sendFeedback({ user_id: online() ? AUTH.user.id : null, ign: who || null, kind: F.kind, message: msg, contact: mail || null, version: ver.slice(0, 40), device: dev, place: place.slice(0, 80) }).catch(() => ({ error: 'x' }));
    const body = `${msg}\n\n---\nType: ${kindName}\nPlayer: ${who || 'guest'}\nReply to: ${mail || '-'}\nWhere: ${place || '-'}\nVersion: ${ver}\nDevice: ${dev}`;
    const href = `mailto:${SUPPORT}?subject=${encodeURIComponent(`[Locked In] ${kindName}${who ? ' from ' + who : ''}`)}&body=${encodeURIComponent(body)}`;
    modal(`<div class="fb"><h3 class="bagh">${ICON.gift}<span>Thank you!</span></h3>
      <p>${saved && !saved.error ? 'We got your message.' : 'Almost there!'} Your email app should open with everything filled in: just press <b>Send</b> there${saved && !saved.error ? ' if you want a reply by email' : ''}.</p>
      <p class="wnote">If nothing opened, email <b>${SUPPORT}</b> yourself. You can copy the message below.</p>
      <div class="acts"><a class="btn pri" id="fbMailA" href="${esc(href)}">Open email</a><button class="ghost" id="fbCopy">Copy message</button><button class="ghost" data-close>Done</button></div></div>`);
    $('#fbCopy').onclick = async () => { try { await navigator.clipboard.writeText(`To: ${SUPPORT}\n\n${body}`); $('#fbCopy').textContent = 'Copied!'; } catch (e) { toast(`Email us at <b>${SUPPORT}</b>`, [], 6000); } };
    try { location.href = href; } catch (e) { }
  };
}
$('#fbB').onclick = () => { sfx.click && sfx.click(); openFeedback(); };
$('#setDone').onclick = () => { if (!$('#setp').hidden) setToggle(); };
$('#setb').onclick = setToggle; $('#wset').onclick = setToggle; $('#adsB').onclick = () => { sfx.click(); openAdFree(); }; $('#wtok').onclick = () => { sfx.click(); openFishShop(); }; adsWarmUp();
$('#vMus').value = S.vol.music; $('#vFx').value = S.vol.sfx; $('#vSens').value = S.sens;
$('#vMus').oninput = e => { S.vol.music = +e.target.value; setVol(); save(); };
$('#vFx').oninput = e => { S.vol.sfx = +e.target.value; setVol(); save(); sfx.click(); };
$('#vSens').oninput = e => { S.sens = +e.target.value; save(); };
const qBtns = () => { $$('#qSeg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.q === S.q)); $('#qTxt').textContent = gq().t; };
{ const f = $('#fpsC'), set = () => { f.checked = !!S.fps; }; set(); f.onchange = () => { S.fps = f.checked ? 1 : 0; save(); if (!S.fps) $('#fpsB').hidden = true; }; }
$('#qSeg').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; S.q = b.dataset.q; save(); qBtns(); applyQuality(); rebuildMe(); }); qBtns();

// inside the Android app: Back closes what is open, asks before leaving a race or a room, and leaves the game on a second press
if (TOUCH) { $('#chatIn').placeholder = 'Tap to chat'; $('#vSensT').textContent = 'Look speed'; } // no Enter key and no mouse on a phone
if (PLAY) {
  document.body.classList.add('playapp'); $('#fNote').textContent = 'Free · No account needed';
  if (playPays()) playPrices(PACKS.map(p => p.id));
  backButton(() => {
    if (!$('#start').hidden) return false; const up = overlayOpen() || !$('#setp').hidden || document.activeElement === $('#chatIn');
    if (up || MODE === 'mini') { (document.activeElement === $('#chatIn') ? $('#chatIn') : document).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; }
    if (MODE === 'room') { $('#leave').click(); return true; } return false;
  }, () => toast('Press Back again to leave the game.', [], 2800));
}

/* ================= keyboard ================= */
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA/.test(e.target.tagName);
  if (PH && PH.on) return PH.key(e);
  if (e.key === 'Escape' && MODE === 'mini' && $('#md').hidden) { e.preventDefault(); return MINI.askLeave(); }
  if (GZ.on && e.key !== 'Escape') return GZ.key(e); if (CU.on && e.key !== 'Escape') return CU.key(e);
  if (CLOSE.on) { if (e.key === 'Escape') { e.preventDefault(); CLOSE.close(); } return; }
  if (e.key === 'Escape') { if (!$('#wv').hidden) return closeVault(); if (!$('#bigmap').hidden) return closeMap(); if (!$('#nb').hidden) return nbClose(); if (!$('#md').hidden) return closeModal(); if (!$('#help').hidden) return $('#helpOk').click(); if (!$('#setp').hidden) return setToggle(); if (e.target === $('#chatIn')) { $('#chatIn').blur(); return; } }
  if (e.target === $('#chatIn')) { if (e.key === 'Enter') { sendChat(); e.preventDefault(); } return; }
  if (typing) return;
  if (LK && !$('#md').hidden && $('#nb').hidden) {
    if (LK.pk && /^[1-9]$/.test(e.key)) { e.preventDefault(); return pianoKey(e.key); } if (LK.pk && /^Arrow(Up|Down)$/.test(e.key)) return e.preventDefault();
    const k = e.key.toUpperCase(), n = LK.ch.length, i = LK.ch.indexOf(k);
    if (k.length === 1 && i >= 0) { LK.v[LK.c] = i; LK.c = Math.min(LK.c + 1, LK.v.length - 1); sfx.click(); upd(); e.preventDefault(); }
    else if (e.key === 'Backspace' || e.key === 'ArrowLeft') { LK.c = Math.max(LK.c - 1, 0); upd(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { LK.c = Math.min(LK.c + 1, LK.v.length - 1); upd(); e.preventDefault(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { LK.v[LK.c] = (LK.v[LK.c] + (e.key === 'ArrowUp' ? 1 : -1) + n) % n; sfx.click(); upd(); e.preventDefault(); }
    else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { tryLock(); e.preventDefault(); }
    return;
  }
  if (e.code === 'KeyM' && !$('#bigmap').hidden) { closeMap(); return; }
  if (!playing || overlayOpen()) return;
  if (MODE === 'mini') { if (/^(Key[WASD]|Arrow|Shift|Space)/.test(e.code) && !(e.target.closest && e.target.closest('.res'))) { keys[e.code] = true; if (!e.code.startsWith('Shift')) e.preventDefault(); } return; }
  if (e.code === 'KeyN') { nbOpen(); e.preventDefault(); return; }
  if (e.code === 'Tab' && MODE === 'world') { e.preventDefault(); if ($('#bigmap').hidden) openMap(); else closeMap(); return; }
  if (e.code === 'KeyF' && online()) { e.preventDefault(); openFriends(); return; }
  if (e.code === 'KeyM') { if (MODE === 'world') { e.preventDefault(); if ($('#bigmap').hidden) openMap(); else closeMap(); } return; }
  if (MODE === 'world') {
    if (e.code === 'KeyT') { openTravel(); return; }
    if (e.code === 'KeyP') { openProfile(); return; }
    if (e.code === 'KeyV') { PH.open(); return; }
    if (e.code === 'KeyX' && WP.sit && WP.sit.fe) { wheelSeats(); return; }
    if (e.code === 'Enter') { freeLock(); $('#chatIn').focus(); e.preventDefault(); return; }
    if (e.code === 'Space') { e.preventDefault(); if (SG && (SG.ph === 'play' || SG.ph === 'ready')) { ssTap(); return; } jump(); return; }
    if (e.code === 'KeyE') { worldAct(); return; }
    if (e.code === 'KeyQ') { throwSnowball(); return; }
    if (e.code === 'KeyC') { eatTreat(); return; }
    if (e.code === 'KeyR') { setRide(!RIDE.on); return; }
  } else if (MODE === 'room') {
    if (e.code === 'KeyH') { hint(); return; }
    if (/^Digit[1-4]$/.test(e.code)) { const k = R && R.inv[+e.code.slice(5) - 1]; if (k) equip(k); return; }
    if (e.code === 'KeyE' || e.code === 'Space' || (e.code === 'Enter' && e.target === cvEl)) { e.preventDefault(); act(0, 0); return; }
  }
  if (/^(Key[WASD]|Arrow|Shift)/.test(e.code)) { keys[e.code] = true; if (e.code.startsWith('Arrow')) e.preventDefault(); }
});
document.addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

/* ================= multiplayer (room capability) ================= */
const BADCH = new RegExp('[\\u0000-\\u001f\\u007f-\\u009f\\u200b-\\u200f\\u2028-\\u202e\\u2060-\\u206f\\ufeff]', 'g');
let ROOM = null; const PEERS = new Map(); let chatMine = null, lastPush = 0, lastSig = '';
function chatLine(name, text, cls = '', u = '') { const log = $('#chatLog'); const d = document.createElement('div'); if (cls === 'sys') { d.className = 'sys'; d.textContent = text; } else { const b = document.createElement('b'); b.textContent = name + ': '; if (u) { b.dataset.pu = u; b.dataset.pn = name; } d.append(b, document.createTextNode(text)); } log.append(d); while (log.children.length > 7) log.firstChild.remove(); setTimeout(() => { d.style.opacity = .55; }, 15000); }
const chatSys = t => chatLine('', t, 'sys');
function sendChat() {
  // typed chat is for accounts (13 and older): an invited guest plays along without it
  if (AUTH.gid) { $('#chatIn').value = ''; $('#chatIn').blur(); return toast('Chat is for players with a free account (13 and older).', [['Make an account', () => bindEmail('up'), 'pri'], ['Later', () => { }]]); }
  const v = mild($('#chatIn').value.replace(BADCH, '').trim()).slice(0, 80); $('#chatIn').value = ''; $('#chatIn').blur(); wantLock();
  if (!v) return; chatMine = { text: v, until: performance.now() / 1000 + 7, at: Date.now() }; chatLine(myName(), v); sfx.talk(); mpPush(true);
}
// how fast the kitty is really going over the ground (0 when it walks against a wall), so others can carry it on between two messages
const VEL = { x: 0, z: 0, t: 0, w: 0, a: null, o: 0 };
function myVel(now) {
  const dt = (now - VEL.t) / 1000; if (dt >= .1) {
    const vx = (WP.pos.x - VEL.x) / dt, vz = (WP.pos.z - VEL.z) / dt, v = Math.hypot(vx, vz), r = n => Math.round(n * 5) / 5; VEL.x = WP.pos.x; VEL.z = WP.pos.z; VEL.t = now;
    if (dt < 1 && WP.speed > .3 && !WP.sit && !WP.slideA && v > .3 && v < 30) { // a turn counts once it has gone the same way twice
      const a = Math.atan2(vx, vz), o = VEL.a == null ? 0 : (angN(a - VEL.a)) / dt, k = o * VEL.o > 0 ? Math.sign(o) * Math.min(3, Math.abs(o), Math.abs(VEL.o)) : 0; VEL.a = a; VEL.o = o; VEL.w = [r(vx), r(vz)]; if (Math.abs(k) > .15) VEL.w.push(Math.round(k * 10) / 10);
    } else { VEL.w = 0; VEL.a = null; VEL.o = 0; }
  }
  return VEL.w && WP.speed > .3 && (VEL.w[0] || VEL.w[1]) ? VEL.w : 0;
}
function mpPush(force) {
  if (!ROOM) return; const now = performance.now(); if (!force && now - lastPush < 120) return;
  const inRoom = MODE === 'room' && MS;
  const st = { v: 4, u: netId(), n: netName().slice(0, 16), L: packLook(myLook()), z: playing ? S.zone : '', m: inRoom ? MISSIONS[MS.mid].name : MODE === 'mini' ? MINI.name() : null, k: MODE === 'mini' ? MINI.live() : 0, c: MODE === 'mini' ? MINI.ride() : 0, p: WP.sit && (WP.sit.fe || WP.sit.off) ? [Math.round(WP.sit.x * 100) / 100, Math.round(WP.sit.z * 100) / 100, Math.round(WP.sit.ry * 100) / 100] : [Math.round(WP.pos.x * 10) / 10, Math.round(WP.pos.z * 10) / 10, Math.round(WP.ry * 100) / 100], fe: WP.sit && WP.sit.fe || 0, sl: WP.slideA ? WP.slideA.at : 0, w: myVel(now), mv: WP.speed > .3 ? 1 : 0, si: WP.sit ? (WP.sit.lie ? 3 : WP.sit.y != null ? 2 : 1) : WP.slideA && (WP.slideA.ph === 'sit' || WP.slideA.ph === 'slide') ? 2 : 0, sy: WP.slideA ? Math.round((WP.slideY || 0) * 10) / 10 : WP.sit && WP.sit.off ? Math.round((WP.sit.y - .09) * 100) / 100 : 0, ss: WP.sit && WP.sit.seesaw ? [WP.sit.idx, SG ? SG.hits : 0] : 0, s: chatMine ? chatMine.text : null, st: chatMine ? chatMine.at : 0, fw: FW.mine && FW.mine.z === S.zone && Date.now() - FW.mine.at < 20000 ? [FW.mine.id, FW.mine.at] : 0, wi: WISH.mine && WISH.mine.z === S.zone && Date.now() - WISH.mine.at < 8000 ? [WISH.mine.id, WISH.mine.at, WISH.mine.b] : 0, sb: SB.out.length && Date.now() - SB.out[SB.out.length - 1][7] < 2500 ? SB.out : 0, rd: RIDE.on && MODE === 'world' && RIDE.sc ? RIDE.sc.design : 0, tr: WP.treat ? [WP.treatK === 'boba' ? 2 : 1, WP.treatN, WP.eatId] : 0, sa: CST ? CST.sig() : 0, po: PH && PH.on && PH.pose || 0, ph: PH && PH.call ? [PH.call, PH.timer] : 0 };
  const sig = JSON.stringify(st); if (sig === lastSig) return; lastSig = sig; lastPush = now;
  ROOM.presence(st).catch(() => { });
}
const safeStr = (v, n) => typeof v === 'string' ? v.replace(BADCH, '').slice(0, n) : '';
const fin = (v, lo, hi) => typeof v === 'number' && isFinite(v) ? clamp(v, lo, hi) : 0;
function peersChanged(list) {
  const seen = new Set(); let online = 0;
  for (const p of list) {
    if (p.kind !== 'viewer') continue; online++;
    if (p.isMe && p.sameTab) continue;
    const pr = p.presence || {}; if (pr.v !== 4) continue; if (isBlocked(pr.u)) { online--; continue; }
    seen.add(p.peer);
    let o = PEERS.get(p.peer);
    const name = isGuest(pr.u) ? guestName(safeStr(pr.n, 16)) : safeStr(pr.n, 16) || 'Player', look = cleanLook(pr.L), lk = packLook(look).join(',');
    if (!o) { o = { name, look, lk, av: null, tgt: new V3(), ry: 0, mv: 0, say: null, sayUntil: 0, st: 0, z: '', m: null, guest: !!p.guest }; PEERS.set(p.peer, o); }
    if (o.av && o.lk !== lk) { scene.remove(o.av.g); dispose(o.av.g); o.av = null; o.trG = o.eat = o.eo = null; }
    o.name = name; if (o.lk !== lk) o.look = look; o.lk = lk; /* the same clothes stay the same object */ o.u = safeStr(pr.u, 64); o.z = safeStr(pr.z, 12); o.m = pr.m ? safeStr(pr.m, 60) : null; { const q = Array.isArray(pr.k) && pr.k.length >= 8 && pr.k.length <= 18 && !(pr.k.length % 2) && pr.k.every(v => Number.isFinite(v)) ? pr.k : null, j = q ? q.join() + pr._t : ''; if (j !== (o.kj || '')) { o.kj = j; o.k = q && q.map((v, i) => i === 0 ? clamp(v | 0, 0, 2) : i === 3 ? clamp(v, 0, 50) : i === 2 || (i > 8 && i % 2) ? clamp(v, -12, 12) : i === 5 ? clamp(v | 0, 0, 5) : i === 6 ? clamp(v | 0, 0, 1e7) : i === 4 || i === 7 ? clamp(v | 0, 0, 7) : clamp(v, -80, 1e4)); o.kAt = performance.now(); } } // racing a kart: where on the track (see race.js live)
    { const c = Array.isArray(pr.c) && pr.c.length === 3 && pr.c.every(v => Number.isInteger(v)) && pr.c[0] > 0 && pr.c[1] >= 0 && pr.c[1] < 12 ? pr.c : null; if (!c) o.c = null; else if (!o.c || o.c.join() !== c.join()) o.c = [c[0], c[1], c[2] ? 1 : 0]; } // on the roller coaster
    const pp = Array.isArray(pr.p) ? pr.p : [0, 0, 0], key = pr._t || pp.join();
    if (Array.isArray(pr.p) && key !== o.key) { // news: carry on from there, and let the kitty glide over from where it is drawn now
      const w = Array.isArray(pr.w) ? pr.w : [0, 0]; const was = o.at; o.key = key; o.at = performance.now(); o.p0 = [fin(pp[0], -500, 500), fin(pp[1], -500, 500)]; o.v0 = pr.mv && !pr.si ? [fin(w[0], -30, 30), fin(w[1], -30, 30), fin(w[2], -3, 3)] : [0, 0, 0];
      const q = peerAt(o); if (o.av && o.off && was) { o.off[0] = o.av.g.position.x - q[0]; o.off[1] = o.av.g.position.z - q[1]; if (Math.hypot(o.off[0], o.off[1]) > 18) o.off = [0, 0]; } else o.off = [0, 0];
      o.tgt.set(q[0], 0, q[1]);
    } else if (!Array.isArray(pr.p)) o.at = 0; // here, but not heard from in this area yet
    o.tgt.y = 0; o.ry = fin(pp[2], -100, 100); o.mv = pr.mv ? 1 : 0; o.po = poseOk(pr.po); o.si = pr.si === 2 || pr.si === 3 ? pr.si : pr.si ? 1 : o.po === 'sit' && !pr.rd ? 2 : 0; o.ss = Array.isArray(pr.ss) && (pr.ss[0] === 0 || pr.ss[0] === 1) ? [pr.ss[0], Math.round(fin(pr.ss[1], 0, 999))] : null; if (!o.ss) o.ssLast = null; o.fe = Array.isArray(pr.fe) && Number.isInteger(pr.fe[0]) && pr.fe[0] >= 0 && pr.fe[0] < 16 && [0, 1, 2, 3].includes(pr.fe[1]) ? [pr.fe[0], pr.fe[1]] : null; { const sl = fin(pr.sl || 0, 0, 1e15); if (sl !== (o.sl || 0)) { o.sl = sl; o.slAt = performance.now(); } } if (o.si) o.tgt.y = o.si > 1 ? .09 : SEAT_Y; o.tgt.y += fin(pr.sy || 0, 0, 6); o.rd = Number.isInteger(pr.rd) && pr.rd >= 1 && pr.rd <= DESIGNS.length && !o.si ? pr.rd : 0;
    if (Array.isArray(pr.wi) && o.z === S.zone && !o.m && MODE === 'world') { const id = safeStr(pr.wi[0], 24), at = fin(pr.wi[1], 0, 1e15), bi = Math.floor(fin(pr.wi[2], 0, BLESS.length - 1)); const sp = WORLD.Z && WORLD.Z.spots.find(s => s.kind === 'wish'); if (id && sp && !WISH.seen.has(id) && Math.abs(Date.now() - at) < 10000) { WISH.seen.add(id); wishShow(sp, BLESS[bi] || BLESS[0], safeStr(pr.n, 16)); } }
    if (Array.isArray(pr.fw) && o.z === S.zone && !o.m) { const id = safeStr(pr.fw[0], 24), at = fin(pr.fw[1], 0, 1e15); if (id && !FW.seen.has(id) && Math.abs(Date.now() - at) < 25000 && startShow(id, at)) { const hol = holidayAt(at); chatSys(`${o.name} launched ${hol ? hol.name + " " : ""}fireworks!`); } }
    o.key0 = p.peer; o.sa = Array.isArray(pr.sa) ? pr.sa : null; if (CST) CST.peer(p.peer, o.sa); // their sand castles
    if (Array.isArray(pr.ph) && o.z === S.zone && !o.m && MODE === 'world') { const at = fin(pr.ph[0], 0, 1e15); if (at && at !== o.phAt) { o.phAt = at; if (Math.abs(Date.now() - at) < 6000 && Math.hypot(o.tgt.x - WP.pos.x, o.tgt.z - WP.pos.z) < 14) toast(`${ICON.camera} <b>${esc(o.name)}</b> is taking a photo. Say cheese!`, [], 4000); } }
    if (Array.isArray(pr.sb) && o.z === S.zone && !o.m) for (const e of pr.sb.slice(0, 4)) remoteSnowball(o, e);
    { const q = Array.isArray(pr.tr) ? pr.tr : [0, 0, 0], k = [null, 'icecream', 'boba'][q[0]] || null, n = Math.round(fin(q[1], 0, BITES)), id = fin(q[2], 0, 1e6); // the treat they hold, and each bite of it
      if (k !== (o.trK || null)) { if (o.trG) { if (o.eat && o.av) eatEnd(o.av, null); o.trG.removeFromParent(); dispose(o.trG); o.trG = null; } o.eat = null; o.trK = k; o.trN = n; o.trId = id; } else if (k && id && id !== o.trId) { o.trId = id; o.trN = n; o.eat = { k, t: 0, n }; } else if (k && !o.eat) { if (n !== o.trN && o.trG) setLeft(o.trG, n); o.trN = n; } }
    const st = fin(pr.st, 0, 1e15); if (pr.s && !AUTH.gid && !isGuest(pr.u) && st !== o.st) { o.st = st; o.say = mild(safeStr(pr.s, 80)); heard(o.u, safeStr(pr.s, 80)); o.sayUntil = performance.now() / 1000 + 7; if (o.z === S.zone && o.say) chatLine(o.name, o.say, '', o.u); }
  }
  for (const [k, o] of PEERS) if (!seen.has(k)) { if (o.av) { scene.remove(o.av.g); dispose(o.av.g); } if (o.sc) { scene.remove(o.sc.g); o.sc.dispose(); } PEERS.delete(k); if (CST) CST.gone(k); }
  $('#onlTxt').textContent = ROOM && ROOM.connected() ? `${Math.max(1, online)} online` : 'Offline';
  $('#onl').classList.toggle('off', !(ROOM && ROOM.connected()));
}
// where to draw them: a blink behind the news, so a kitty that stops doesn't shoot past the spot
const peerAt = o => ahead(o.p0, o.v0, (performance.now() - o.at) / 1000 - .15);
let peerMade = 0;
function updatePeers(dt) {
  peerMade = 0;
  for (const [k, o] of PEERS) {
    const show = inTown() && playing && o.z === S.zone && !o.m && !!o.at && !o.hide;
    if (show && !o.av) { if (peerMade++) continue; o.av = makeAvatar(o.look, { shells: 16, lowShells: 8 }); o.off = [0, 0]; o.av.g.position.copy(o.tgt); scene.add(o.av.g); lodT = 1; } // one new kitty a frame, so a crowd doesn't freeze the picture
    if (!o.av) continue; if (PH && PH.on && show && lensHit(o.av.g.position, .75)) { o.av.g.visible = false; if (o.sc) o.sc.g.visible = false; continue; } o.av.g.visible = show; if (o.sc && !show) o.sc.g.visible = false; if (!show) continue;
    if (o.eo) { o.av.g.rotation.y -= o.eo[0]; o.av.g.position.y -= o.eo[1]; o.eo = null; }
    const g = o.av.g, q = peerAt(o), going = performance.now() - o.at < LEAD * 1000 + 150 ? Math.hypot(o.v0[0], o.v0[1]) : 0, d = Math.hypot(o.off[0], o.off[1]), ease = Math.exp(-dt * (going ? 5 : 4));
    o.off[0] *= ease; o.off[1] *= ease; o.tgt.x = q[0]; o.tgt.z = q[1]; g.position.set(q[0] + o.off[0], g.position.y + (o.tgt.y + (WORLD.Z && WORLD.Z.deckY ? WORLD.Z.deckY(q[0], q[1]) : 0) - g.position.y) * Math.min(1, dt * 8), q[1] + o.off[1]);
    const face = o.ry + (o.v0[2] || 0) * clamp((performance.now() - o.at) / 1000 - .15, 0, LEAD); let dr = angN(face - g.rotation.y); g.rotation.y += dr * Math.min(1, dt * 8);
    o.av.seated = !!o.si; o.av.ground = o.si > 1; o.av.lie = o.si === 3;
    const SSq = WORLD.Z && WORLD.Z.seesaw; if (o.ss && SSq) { const st = SSq.seats[o.ss[0]]; st.obj.getWorldPosition(SV); g.position.set(SV.x, SV.y - .1, SV.z); g.rotation.set(st.tilt(), st.ry, 0, 'YXZ'); } else if (o.fe && WORLD.Z && WORLD.Z.wheel) { const st = WORLD.Z.wheel.seats[o.fe[0]][wheelSeatOf(o)]; st.obj.getWorldPosition(SV); g.position.set(SV.x, SV.y - .1, SV.z); g.rotation.set(0, st.ry, 0); o.up = g.position.y; } else if (g.rotation.x) g.rotation.x = 0; if (o.up && !o.fe) { o.up = 0; o.off[0] = o.off[1] = 0; g.position.set(o.tgt.x, 0, o.tgt.z); }
    if (o.rd) { // riding: stand on their scooter, which lights up and sparks like mine
      if (o.sc && o.sc.design !== o.rd) { scene.remove(o.sc.g); o.sc.dispose(); o.sc = null; } if (!o.sc) { o.sc = makeScooter(o.rd); scene.add(o.sc.g); } o.sc.g.visible = true; o.sc.g.position.copy(g.position); o.sc.g.rotation.y = g.rotation.y; g.position.y = DECK;
      const spd = going || d * 3; o.av.anim(0, dt, true); o.av.armL.rotation.x = o.av.armR.rotation.x = -1.35; const c = o.sc.update(dt, performance.now() / 1000, Math.min(21, spd)); phoenixEmbers(o.sc, dt, spd);
      if (spd > 2 && PS.add && !RM && Math.random() < dt * 10) PS.add.emit({ x: g.position.x - Math.sin(g.rotation.y) * .6, y: .12, z: g.position.z - Math.cos(g.rotation.y) * .6, vx: (Math.random() - .5) * 1.5, vy: 1 + Math.random(), vz: (Math.random() - .5) * 1.5, g: 5, drag: .8, life: .5, size: .06, color: c.clone(), tile: PT_.sparkle, spin: 4, flicker: .5 });
    } else { const go = going || d > .25; if (o.sc) o.sc.g.visible = false; o.av.anim(go ? 4.5 : 0, dt); if (!go && !o.av.lie) { if (o.po) { posePhoto(o.av, o.po, performance.now() / 1000); if (o.po === 'love') loveFx(o.av, dt); } else if (CST && !o.si && CST.patting(o)) CST.pose(o.av, performance.now() / 1000); } }
    if (o.saN && CST) { o.saN = 0; CST.peer(k, o.sa); }
    if (o.trK && !o.trG) { o.trG = holdTreat(o.av, o.trK, false); setLeft(o.trG, o.eat ? o.eat.n + 1 : o.trN); } if (o.trG) o.trG.visible = !o.av.plain;
    if (o.eat) { const E = o.eat; E.t += dt; if (E.t >= EAT_T[E.k]) { eatEnd(o.av, o.trG); o.eat = null; } else { o.eo = eatPose(o.av, o.trG, E, !!o.si || !!o.rd, RM, eatEv(E, o.trG, o.av, false)); g.rotation.y += o.eo[0]; g.position.y += o.eo[1]; } }
    const pw = WORLD.Z && !o.si && g.position.y < .4 && onWater(WORLD.Z, g.position.x, g.position.z);
    const pr = WORLD.Z && trackFeet(WORLD.Z, o, g.position.x, g.position.z, g.rotation.y, !o.si && !o.rd && !pw && g.position.y < .05);
    if (pr && PS.soft) (pr === 'sand' ? sandPuff : snowPuff)(g.position.x, g.position.z, 2);
    if (o.rd && o.sc && WORLD.Z) trackRide(WORLD.Z, o, g.position.x, g.position.z, g.rotation.y, o.sc.marks, !pw && g.position.y < .05);
    if (pw) { if (!o.rd) g.position.y = -wadeY(WORLD.Z, g.position.x, g.position.z); if ((going || d > .25) && (o.spl = (o.spl || 0) + dt) > (o.rd ? .2 : .4)) { o.spl = 0; splash(g.position.x, g.position.z, o.rd ? 5 : 4); ripple(g.position.x, g.position.z); } }
  }
}
function hidePeers() { for (const o of PEERS.values()) { if (o.av) o.av.g.visible = false; if (o.sc) o.sc.g.visible = false; } }
function clearPeers() { for (const o of PEERS.values()) { if (o.av) { scene.remove(o.av.g); dispose(o.av.g); o.av = null; o.trG = o.eat = o.eo = null; } if (o.sc) { scene.remove(o.sc.g); o.sc.dispose(); o.sc = null; } } }
$('#onl').onclick = () => {
  const btns = o => { if (!linked() || !o.u || o.u === netId()) return ''; const f = SOC.friends.find(x => x.uid === o.u); return `<span class="acts2">${!online() || isGuest(o.u) ? '' : !f ? `<button class="ghost sm" data-af="${esc(o.u)}" data-n="${esc(o.name)}">Add friend</button>` : f.status === 'pending' ? `<small style="color:var(--mute)">${f.incoming ? 'Wants to be friends' : 'Request sent'}</small>` : ''}${inMyParty(o.u) ? '<small class="crown">In your party</small>' : `<button class="pri sm" data-ip="${esc(o.u)}">Invite to party</button>`}${moreBtn(o.u, o.name)}</span>`; };
  const rows = [...PEERS.values()].map(o => `<div style="flex-wrap:wrap"><i style="background:${TOP_COLS[o.look.tc]}"></i><span>${esc(o.name)}${o.guest ? ' (guest)' : ''}</span><span style="margin-left:auto;color:var(--mute)">${o.m ? 'in ' + esc(o.m) : o.z && ZONES[o.z] ? esc(ZONES[o.z].name) : 'on the start screen'}</span>${btns(o)}</div>`).join('');
  modal(`<h3>Who's online</h3>${ROOM ? `<div class="pl"><div><i style="background:${TOP_COLS[myLook().tc]}"></i><b>${esc(myName())} (you)</b><span style="margin-left:auto;color:var(--mute)">${MODE === 'room' && MS ? 'in ' + esc(MISSIONS[MS.mid].name) : esc(ZONES[S.zone].name)}</span></div>${rows || '<p style="color:var(--mute)">Nobody else is here right now. Share the game with friends and you\'ll see them walking around.</p>'}</div><p style="font-size:13px;color:var(--mute)">${NETCFG ? `World code <b>${esc(S.world)}</b>. Everyone in this world sees your name, shirt, position and chat while you play. Nothing is stored.` : 'Everyone who has this page open sees your name, shirt, position and chat messages while you play. Nothing is stored.'}</p>${NETCFG ? `<p style="margin:8px 0 4px;font-weight:800">Invite friends to this world</p><div style="display:flex;gap:8px"><input id="invL" readonly style="flex:1;min-width:0" value="${esc(inviteLink())}"><button class="ghost" id="invC">Copy</button></div>` : ''}` : '<p>Multiplayer isn\'t available in this view, so you\'re playing solo. Your golden fish and notebook are still saved on this device.</p>'}<div class="acts">${!online() && SOC.party ? '<button class="ghost" id="gLeave">Leave party</button>' : ''}<button class="pri" data-close>Close</button></div>`);
  const gl = $('#gLeave'); if (gl) gl.onclick = () => { closeModal(); leaveParty(); };
  $('#mdBody').onclick = async e => {
    const pm = e.target.closest('[data-pu]'); if (pm) return openPlayer(pm.dataset.pu, pm.dataset.pn);
    const a = e.target.closest('[data-af]'), ip = e.target.closest('[data-ip]');
    if (a) { a.disabled = true; a.textContent = 'Sending…'; const m = await addFriend(a.dataset.af, a.dataset.n); a.textContent = /sent|now friends/i.test(m) ? 'Request sent' : 'Add friend'; toast(esc(m)); }
    if (ip) { ip.disabled = true; ip.textContent = 'Invited'; inviteToParty(ip.dataset.ip); }
  };
  const c = $('#invC'); if (c) c.onclick = () => { const l = $('#invL'); l.select(); (navigator.clipboard ? navigator.clipboard.writeText(l.value) : Promise.reject()).then(() => { c.textContent = 'Copied!'; }, () => { document.execCommand && document.execCommand('copy'); c.textContent = 'Copied!'; }); };
};
// ---------- another player: add, invite, report, block ----------
const mdTop = () => { for (let e = $('#mdBody'); e && e !== document.body; e = e.parentElement) e.scrollTop = 0; };
const moreBtn = (u, n) => u && u !== netId() ? `<button class="ghost sm more" data-pu="${esc(u)}" data-pn="${esc(n)}" aria-label="More about ${esc(n)}">${ICON.more}</button>` : '';
$('#chatLog').addEventListener('click', e => { const b = e.target.closest('b[data-pu]'); if (b && b.dataset.pu !== netId()) openPlayer(b.dataset.pu, b.dataset.pn); });
function blocksChanged() { if (ROOM && ROOM.peers) try { peersChanged(ROOM.peers()); } catch (e) { } const n = blockedList().length, b = $('#blkB'); b.hidden = !n; b.textContent = `Blocked players (${n})`; }
function openPlayer(u, n) {
  if (!u || u === netId()) return; const f = SOC.friends.find(x => x.uid === u), acc = online() && !isGuest(u), on = onlineOf(u);
  modal(`<div class="pmenu"><h3 class="bagh">${ICON.profile}<span>${esc(n)}</span></h3>
    <div class="pmb">${acc && !f && !isBlocked(u) ? `<button class="pri" id="pmAdd">${ICON.friends}<span>Add friend</span></button>` : ''}${linked() && on && !inMyParty(u) && !isBlocked(u) ? `<button class="ghost" id="pmInv">${ICON.gift}<span>Invite to party</span></button>` : ''}
    <button class="ghost" id="pmRep">${ICON.flag}<span>Report</span></button><button class="ghost" id="pmBlk">${ICON.block}<span>${isBlocked(u) ? 'Unblock' : 'Block'}</span></button></div>
    <p class="wnote">Blocking hides their kitty and chat, and stops their invites, friend requests and gifts. They aren't told.</p>
    <div class="acts"><button class="ghost" data-close>Close</button></div></div>`);
  const a = $('#pmAdd'), i = $('#pmInv');
  if (a) a.onclick = async () => { a.disabled = true; const m = await addFriend(u, n); closeModal(); toast(esc(m)); };
  if (i) i.onclick = () => { closeModal(); inviteToParty(u); };
  $('#pmRep').onclick = () => openReport(u, n);
  $('#pmBlk').onclick = async () => { if (isBlocked(u)) { await unblock(u); closeModal(); blocksChanged(); toast(`<b>${esc(n)}</b> is unblocked.`); } else { closeModal(); await blockPlayer(u, n); toast(`<b>${esc(n)}</b> is blocked. You can change this in Settings.`, [['Undo', async () => { await unblock(u); blocksChanged(); }]], 7000); } };
}
async function blockPlayer(u, n) {
  if (inMyParty(u)) leaveParty(true); // no more shared missions either
  const f = SOC.friends.find(x => x.uid === u), p = block(u, n); blocksChanged(); await p; $$('#chatLog b[data-pu]').forEach(b => { if (b.dataset.pu === u) b.parentNode.remove(); });
  if (f) { await removeFriendship(f.id); if (SOC.lobby) SOC.lobby.dm(u, { k: 'friend_ref' }); await refreshFriends(true); }
}
function openReport(u, n) {
  const WHY = ['Rude or hateful chat', 'Bullying or scary behaviour', 'A bad name', 'Cheating', 'Something else'], said = saidBy(u); let why = -1, busy = false;
  modal(`<div class="fb"><h3 class="bagh">${ICON.flag}<span>Report ${esc(n)}</span></h3><p>What happened? We look at every report. They won't know it was you.</p>
    <div class="seg fbk" id="rpK">${WHY.map((w, i) => `<button type="button" data-k="${i}" aria-pressed="false">${w}</button>`).join('')}</div>
    <textarea id="rpMsg" maxlength="600" rows="3" placeholder="Tell us more (optional)"></textarea>
    <label class="rpb"><input type="checkbox" id="rpBlk" checked> Also block ${esc(n)}</label>
    <p class="wnote">We also send: their name${said.length ? ', their last chat messages' : ''}${online() ? ', your player name' : ''} and where you are in the game.</p>
    <p class="wvmsg" id="rpNote" hidden></p><div class="acts"><button class="pri" id="rpGo">Send report</button><button class="ghost" data-close>Cancel</button></div></div>`);
  mdTop();
  $('#rpK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; why = +b.dataset.k; $('#rpK').querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#rpNote').hidden = true; };
  $('#rpGo').onclick = async () => {
    const note = $('#rpNote'); if (why < 0) { note.hidden = false; note.textContent = 'Pick what happened first.'; return; }
    if (busy) return; busy = true; $('#rpGo').disabled = true; $('#rpGo').textContent = 'Sending…';
    const more = $('#rpMsg').value.trim(), alsoBlock = $('#rpBlk').checked, ver = (document.querySelector('.ver[data-ver]') || {}).textContent || '', where = MODE === 'room' && MS ? 'Room: ' + MISSIONS[MS.mid].name : (ZONES[S.zone] || {}).name || '';
    const msg = `PLAYER REPORT\nPlayer: ${n} (${u})\nReason: ${WHY[why]}${more ? '\nDetails: ' + more : ''}${said.length ? '\nTheir last messages:\n' + said.map(x => '- ' + x).join('\n') : ''}`.slice(0, 2000);
    const r = await sendFeedback({ user_id: online() ? AUTH.user.id : null, ign: online() ? AUTH.profile.ign : null, kind: 'other', message: msg, contact: null, version: ver.slice(0, 40), device: navigator.userAgent.slice(0, 280), place: where.slice(0, 80) }).catch(() => ({ error: 'x' }));
    if (alsoBlock) await blockPlayer(u, n);
    if (r && !r.error) { closeModal(); toast(`Thank you. Your report about <b>${esc(n)}</b> was sent${alsoBlock ? ', and they are blocked' : ''}.`, [], 7000); return; }
    modal(`<div class="fb"><h3 class="bagh">${ICON.flag}<span>Almost there</span></h3><p>We couldn't send it from here${alsoBlock ? `, but <b>${esc(n)}</b> is blocked` : ''}. Please email it to us instead.</p><div class="acts"><a class="btn pri" href="${esc(`mailto:${SUPPORT}?subject=${encodeURIComponent('[Locked In] Player report')}&body=${encodeURIComponent(msg)}`)}">Open email</a><button class="ghost" data-close>Done</button></div></div>`);
  };
}
function openBlocked() {
  const L = blockedList(); modal(`<div class="fr"><h3>Blocked players</h3>${L.length ? L.map(x => `<div class="frow"><span><b>${esc(x.n)}</b></span><button class="ghost sm" data-ub="${esc(x.u)}">Unblock</button></div>`).join('') : '<p class="hint2">Nobody is blocked.</p>'}<div class="acts"><button class="pri" data-close>Close</button></div></div>`);
  $('#mdBody').onclick = async e => { const b = e.target.closest('[data-ub]'); if (!b) return; b.disabled = true; await unblock(b.dataset.ub); blocksChanged(); openBlocked(); };
}
$('#blkB').onclick = () => { if (!$('#setp').hidden) setToggle(); openBlocked(); };
// Settings: delete my account. Typing the name makes sure it is never an accident
function openDelete() {
  if (!online()) return; if (!$('#setp').hidden) setToggle(); freeLock(); const me = AUTH.profile.ign, id = AUTH.user.id; let busy = false;
  modal(`<div class="fb"><h3 class="bagh">${ICON.trash}<span>Delete my account</span></h3>
    <p>This removes <b>${esc(me)}</b> forever: your kitty, <b>${S.tokens.toLocaleString()} golden fish</b> (bought ones too), outfits, rides, stars, friends and gifts. <b>It can't be undone, and we can't bring it back.</b></p>
    <label class="rpl" for="dlIn">Type your in-game name <b>${esc(me)}</b> to continue</label><input id="dlIn" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="16">
    <p class="wvmsg" id="dlNote" hidden></p><div class="acts"><button class="pri" data-close>Keep my kitty</button><button class="ghost dgr" id="dlGo" disabled>Delete forever</button></div>
    <p class="wnote">Payment records stay with the payment company, as the law requires. Need help instead? Email <b>${SUPPORT}</b>.</p></div>`);
  mdTop();
  $('#dlIn').oninput = e => { $('#dlGo').disabled = busy || e.target.value.trim() !== me; };
  $('#dlGo').onclick = async () => {
    if (busy || $('#dlIn').value.trim() !== me || !AUTH.user || AUTH.user.id !== id) return; busy = true; const b = $('#dlGo'); b.disabled = true; b.textContent = 'Deleting…'; clearTimeout(progT); progT = 0;
    const r = await deleteAccount();
    if (!r.ok) { busy = false; if (!$('#dlNote')) return; b.textContent = 'Delete forever'; b.disabled = false; $('#dlNote').hidden = false; $('#dlNote').innerHTML = r.error === 'offline' ? "Can't reach the game server. Check your internet and try again." : `That didn't work. Email <b>${SUPPORT}</b> from your account's email and we'll delete it for you.`; return; }
    forget(id); closeModal(); await signOutHere(); if (AUTH.user) onSignedOut();
    modal(`<h3>Your account is deleted</h3><p>Everything in it is gone. Thank you for playing with us. You're always welcome back.</p><div class="acts"><button class="pri" data-close>Close</button></div>`);
  };
}
$('#delB').onclick = openDelete;
function inviteLink() { return location.origin + location.pathname + '?world=' + encodeURIComponent(S.world) + (online() ? '&from=' + encodeURIComponent(AUTH.profile.ign) : '') + '&at=' + S.zone; }
function attachRoom() {
  ROOM.onPeers(ch => peersChanged(ch.peers), () => { ROOM = null; $('#onlTxt').textContent = 'Offline'; $('#onl').classList.add('off'); });
  ROOM.onConnection(c => { $('#onl').classList.toggle('off', !c); if (c) { lastSig = ''; mpPush(true); } $('#onlTxt').textContent = c ? `${Math.max(1, ROOM.peers().filter(p => p.kind === 'viewer').length)} online` : 'Connecting…'; });
  mpPush(true);
}
const TAB = Math.random().toString(36).slice(2, 8);
// one device per account: signing in somewhere else signs this copy out (another tab in this browser just goes quiet)
const DEV = (() => { try { let d = localStorage.getItem('lockedin.dev'); if (!d || !/^[a-z0-9]{6,16}$/.test(d)) { d = Math.random().toString(36).slice(2, 12); localStorage.setItem('lockedin.dev', d); } return d; } catch (e) { return 'x' + TAB; } })();
const GUARD = { g: null, n: 0 };
function stopGuard() { GUARD.n++; if (GUARD.g) GUARD.g.close(); GUARD.g = null; }
function startGuard() {
  stopGuard(); if (!online() || !sb) return;
  const n = GUARD.n, user = AUTH.user;
  guardAccount(user, TAB, DEV, same => { if (GUARD.n === n && AUTH.user === user) bumped(same); }).then(g => { if (GUARD.n === n) GUARD.g = g; else g.close(); }).catch(() => { });
}
async function bumped(same) {
  stopGuard(); await flushProgress();
  if (MODE === 'room' && R) backToWorld(); // a mission can't go on signed out
  if (MODE === 'mini') MINI.exit();
  if (same) { // another tab of this browser: keep the sign-in (it's shared), just stop here
    socialStop(); if (ROOM && ROOM.close) ROOM.close(); ROOM = null; clearPeers(); PEERS.clear(); $('#onlTxt').textContent = 'Offline'; $('#onl').classList.add('off'); freeLock();
    modal(`<h3>Open in another tab</h3><p>Locked In is now open in another tab, so this one has stopped. Your progress is saved.</p><div class="acts"><button class="pri" id="bumpHere">Play here instead</button></div>`);
    $('#bumpHere').onclick = () => location.reload();
    return;
  }
  freeLock(); await signOutHere(); if (AUTH.user) onSignedOut();
  modal(`<h3>Signed in somewhere else</h3><p>Your account was just opened on another device, so you've been signed out here. Only one device can play on an account at a time.</p><p>Your progress is saved. Sign in again here to keep playing on this device (the other one will be signed out).</p><div class="acts"><button class="pri" data-close>OK</button></div>`);
}
function mpConnect() {
  if (ROOM && ROOM.close) ROOM.close(); ROOM = null;
  clearPeers(); PEERS.clear(); lastSig = '';
  if (!linked() || !sb) { $('#onlTxt').textContent = 'Offline'; $('#onl').classList.add('off'); return; }
  try { ROOM = connectSupabase(sb, S.world, netId().slice(0, 13) + '-' + TAB); } catch (e) { console.error(e); ROOM = null; return; }
  $('#onlTxt').textContent = 'Connecting…'; attachRoom();
}
async function mpInit() {
  if (NETCFG) return authInit();
  for (let i = 0; i < 40 && !(window.claude && window.claude.use); i++) await new Promise(r => setTimeout(r, 125));
  if (!(window.claude && window.claude.use)) return;
  try { ROOM = await window.claude.use('room'); } catch (e) { ROOM = null; }
  if (!ROOM) return;
  attachRoom();
}

/* ================= friends, parties, notifications ================= */
const SOC = { lobby: null, online: [], friends: [], party: null, members: [], lastLobby: '', pendingStart: null };
const meRef = () => ({ id: netId(), ign: netName() });
const inMyParty = uid => !!(uid && SOC.party && SOC.members.some(m => m.u === uid && uid !== netId()));
const isFriend = uid => SOC.friends.some(f => f.uid === uid && f.status === 'accepted');
const onlineOf = uid => SOC.online.find(o => o.u === uid);
const leaderOf = () => SOC.members[0] || null;
const iLead = () => !SOC.party || (leaderOf() && leaderOf().u === netId());
function socialStart() {
  socialStop(); startGuard();
  SOC.lobby = joinLobby(meRef(), TAB, { change: l => { SOC.online = l; friendsBadge(); if (!$('#md').hidden && $('#mdBody .fr')) renderFriends(); }, dm: onDM });
  SOC.lastLobby = ''; lobbyPush(); refreshFriends(true);
}
$('#friB').onclick = () => openFriends();
$('#lbB').onclick = () => openLeaderboard();
// share the game (phone share sheet, or copy the link): brag about a time or a place on the board
const gameUrl = () => location.origin + location.pathname.replace(/index\.html$/, '');
async function shareGame(text, btn) {
  const url = gameUrl();
  try { if (navigator.share) { await navigator.share({ title: 'Locked In: Singapore', text, url }); shareDone(); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  // no share sheet (some computers): copy the link, and offer WhatsApp straight away
  const wa = ['Send on WhatsApp', () => { window.open('https://wa.me/?text=' + encodeURIComponent(`${text} ${url}`), '_blank', 'noopener'); shareDone(); }, 'pri'];
  try { await navigator.clipboard.writeText(`${text} ${url}`); if (btn) btn.textContent = 'Link copied!'; toast(`Link copied. Paste it to your friends!${canShare() ? ` Share it today to get <b>+${SHARE_FISH} golden fish</b>.` : ''}`, [wa], 8000); }
  catch (e) { toast(`Share this link: <b>${esc(url)}</b>`, [wa], 8000); }
}
// sharing the game pays once per player (saved with the account, so it can't be repeated for more fish)
const SHARE_FISH = 10; // once a day, every day
// this device also remembers who shared today, so hopping between guest and account (or an older save) can't collect twice
const shareRec = () => { const o = claimsAll().sh; return o && typeof o === 'object' ? o : {}; };
const canShare = () => { const t = todayKey(), o = shareRec(); return cleanDay(S.shared) < t && cleanDay(o[claimWho()]) < t && (!!AUTH.user || cleanDay(o.any) < t); };
const shareTxt = () => canShare() ? `Share · +${SHARE_FISH} ${coinSvg(undefined, 'coin shc')}` : 'Share';
const SHARE_BTNS = ['#shareWin', '#lbShare', '#pcShare'];
function shareDone() {
  if (!canShare()) return; const t = todayKey(); S.shared = t;
  const o = claimsAll(); o.sh = Object.assign(shareRec(), { [claimWho()]: t, any: t }); try { localStorage.setItem(CLAIMS_KEY, JSON.stringify(o)); } catch (e) { }
  addFish(SHARE_FISH); sfx.coin();
  notify(`Thanks for sharing Locked In: Singapore! <b>+${SHARE_FISH} golden fish</b>. Share again tomorrow for more!`, { ic: 'fish', ttl: 6000 });
  for (const id of SHARE_BTNS) { const b = $(id); if (b && b.querySelector('.shc')) b.textContent = 'Share'; }
  const d = $('#dShare'); if (d) d.outerHTML = dayShare();
}
// the daily share, as a strip in the daily reward window
const dayShare = () => `<div class="dshare" id="dShare">${ICON.friends || ICON.gift}<span>${canShare() ? `<b>Daily share</b> Tell a friend about the game, once a day` : `<b>Shared today!</b> Come back tomorrow for +${SHARE_FISH} more`}</span>${canShare() ? `<button class="pri sm" data-dshare>+${SHARE_FISH} ${coinSvg(undefined, 'coin shc')} Share</button>` : '<i class="tick">✓</i>'}</div>`;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-dshare]'); if (b) shareGame('Come play Locked In: Singapore with me! A cosy kitty escape room adventure across Singapore 🐱🔐', null); });
// ---------- profile card: a picture of a kitty's leaderboard profile, to share with the link ----------
const svgImg = svg => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); });
const urlImg = u => new Promise(ok => { if (!u) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; });
async function profileCard(p, place) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#ffd6e7'); bg.addColorStop(.5, '#ffe9d1'); bg.addColorStop(1, '#d9e8ff'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.globalAlpha = .5; for (let i = 0; i < 26; i++) { const x = (i * 397) % W, y = (i * 613) % H, r = 10 + (i * 37) % 34; g.fillStyle = ['#fff', '#ffc2da', '#c9dcff', '#fff1b8'][i % 4]; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); } g.globalAlpha = 1;
  const font = (w, sz) => `${w} ${sz}px "Baloo 2","Nunito","Arial Rounded MT Bold",system-ui,sans-serif`;
  g.textAlign = 'center'; g.fillStyle = '#c0507e'; g.font = font(900, 62); g.fillText('Locked In: Singapore', W / 2, 120);
  g.fillStyle = '#8a6a7c'; g.font = font(700, 34); g.fillText('Leaderboard profile', W / 2, 172);
  g.save(); g.shadowColor = 'rgba(192,80,126,.25)'; g.shadowBlur = 40; g.shadowOffsetY = 12; rr(90, 220, W - 180, 1000, 60); g.fillStyle = '#fff'; g.fill(); g.restore();
  const face = await urlImg(faceThumb(p.look || {}, 512)); thumbFree();
  g.save(); g.beginPath(); g.arc(W / 2, 470, 210, 0, PI * 2); const fb = g.createRadialGradient(W / 2, 430, 20, W / 2, 470, 210); fb.addColorStop(0, '#fff6fb'); fb.addColorStop(1, '#ffd9ea'); g.fillStyle = fb; g.fill(); g.clip(); if (face) g.drawImage(face, W / 2 - 230, 250, 460, 460); g.restore();
  g.lineWidth = 12; g.strokeStyle = '#ffb3d1'; g.beginPath(); g.arc(W / 2, 470, 214, 0, PI * 2); g.stroke();
  if (typeof place === 'number') { const md = ['#ffc83a', '#c9d2e0', '#e8a062'][place - 1] || '#ff8fb8'; g.fillStyle = md; g.beginPath(); g.arc(W / 2 + 170, 300, 74, 0, PI * 2); g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = font(900, place > 99 ? 44 : 60); g.fillText('#' + place, W / 2 + 170, 300 + (place > 99 ? 15 : 21)); }
  g.fillStyle = '#4a3346'; g.font = font(900, 84); let nm = p.ign; while (g.measureText(nm).width > W - 260 && nm.length > 2) nm = nm.slice(0, -1); g.fillText(nm === p.ign ? nm : nm + '…', W / 2, 790);
  const r = rankOf(p.fish | 0), bdg = await svgImg(badge(r)); g.font = font(800, 42); const rt = RANKS[r][1], tw = g.measureText(rt).width, bx = W / 2 - (tw + 74) / 2;
  if (bdg) g.drawImage(bdg, bx, 818, 58, 67); g.fillStyle = '#c0507e'; g.textAlign = 'left'; g.fillText(rt, bx + 74, 866); g.textAlign = 'center';
  const stat = (x, big, small, col) => { rr(x - 140, 920, 280, 190, 36); g.fillStyle = '#fff4f8'; g.fill(); g.fillStyle = col; g.font = font(900, 70); g.fillText(big, x, 1020); g.fillStyle = '#8a6a7c'; g.font = font(700, 32); g.fillText(small, x, 1072); };
  stat(W / 2 - 300, '★' + (p.st | 0), 'stars', '#f0a400'); stat(W / 2, String(p.sc | 0), (p.sc === 1 ? 'room' : 'rooms') + ' escaped', '#e2558e'); stat(W / 2 + 300, typeof place === 'number' ? '#' + place : '–', 'on the board', '#5a8de0');
  g.fillStyle = '#8a6a7c'; g.font = font(800, 40); g.fillText('Can you catch me? 🐱🏆', W / 2, 1180);
  g.fillStyle = '#c0507e'; g.font = font(900, 48); g.fillText(location.host || 'lockedinsg.com', W / 2, 1290);
  return new Promise(ok => c.toBlob(b => ok(b), 'image/png'));
}
async function shareCard(p, place, me) {
  modal(`<div class="pcard"><h3 class="bagh">${ICON.trophy}<span>${me ? 'Share my profile' : esc(p.ign)}</span></h3><div class="pcimg" id="pcImg"><p class="lbw">Drawing the card…</p></div><div class="acts"><button class="pri" id="pcShare" disabled>${shareTxt()}</button><button class="ghost" id="pcSave" disabled>Save picture</button><button class="ghost" id="pcBack">Back</button></div>${me || !p.id ? '' : `<button class="linkb pmrep" data-pu="${esc(p.id)}" data-pn="${esc(p.ign)}">Report or block this player</button>`}</div>`);
  { const q = $('#mdBody .pmrep'); if (q) q.onclick = () => openPlayer(p.id, p.ign); }
  $('#pcBack').onclick = () => openLeaderboard();
  const blob = await profileCard(p, place); if (!$('#pcImg')) return;
  if (!blob) { $('#pcImg').innerHTML = '<p class="lbw">Couldn’t draw the card on this device.</p>'; return; }
  const url = URL.createObjectURL(blob), name = `lockedin-${String(p.ign).replace(/[^\w-]+/g, '') || 'kitty'}.png`;
  $('#pcImg').innerHTML = `<img src="${url}" alt="Profile card for ${esc(p.ign)}">`;
  const text = me ? (typeof place === 'number' ? `I'm #${place} on the Locked In: Singapore leaderboard with ★${p.st}! Think you can catch me? 🐱🏆` : `Come escape rooms with me in Locked In: Singapore! 🐱🔐`) : `${p.ign} is #${place} on the Locked In: Singapore leaderboard with ★${p.st}! Can you beat them? 🐱🏆`;
  const file = new File([blob], name, { type: 'image/png' }), sv = $('#pcSave'), sh = $('#pcShare'); sv.disabled = sh.disabled = false;
  sv.onclick = () => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast('Saved the picture. Post it with the link lockedinsg.com!', [], 4000); };
  sh.onclick = async e => {
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Locked In: Singapore', text: `${text} ${gameUrl()}` }); shareDone(); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
    shareGame(text, e.currentTarget);
  };
}
// ---------- leaderboard: every signed-in player, ranked by escape-room stars, then rooms cleared ----------
const FACES = new Map(); // look -> picture, so each kitty face is drawn once
const LB = { n: 0, rows: [] };
const MEDAL = ['#ffc83a', '#c9d2e0', '#e8a062'];
function lbRow(p, pos, me) {
  const r = rankOf(p.fish), m = typeof pos === 'number' && pos <= 3 ? ` t${pos}` : '';
  return `<div class="lbr${me ? ' me' : ''}${m}" data-pi="${LB.rows.push({ p, pos, me }) - 1}" role="button" tabindex="0"><b class="lbn"${m ? ` style="--md:${MEDAL[pos - 1]}"` : ''}>${pos}</b><span class="lbf"><img alt="" data-look="${esc(JSON.stringify(p.look || {}))}"></span><span class="lbi"><b>${esc(p.ign)}${me ? ' <small>You</small>' : ''}</b><span class="lbt">${badge(r)}${RANKS[r][1]}</span></span><span class="lbs"><b><i>★</i>${p.st}</b><small>${p.sc} room${p.sc === 1 ? '' : 's'}</small></span></div>`;
}
// draw the kitty faces one per frame, so the list never freezes
function lbFaces(n) {
  const imgs = [...document.querySelectorAll('#lbL img[data-look], #lbMe img[data-look]')];
  const step = () => {
    if (LB.n !== n || $('#md').hidden || !$('#lbL')) { thumbFree(); return; }
    const img = imgs.shift(); if (!img) { thumbFree(); return; }
    const k = img.dataset.look; let url = FACES.get(k);
    if (url === undefined) { let look = {}; try { look = JSON.parse(k); } catch (e) { } url = faceThumb(look, 128); FACES.set(k, url); if (FACES.size > 300) FACES.delete(FACES.keys().next().value); }
    if (url) { img.src = url; img.classList.add('on'); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
async function openLeaderboard() {
  const n = ++LB.n; LB.rows = [];
  modal(`<div class="lbd"><h3 class="bagh">${ICON.trophy}<span>Leaderboard</span></h3><p class="lbsub">Ranked by <b>stars</b> from the escape rooms, then by rooms cleared. Each room gives up to 3: <span class="stars">★</span> escape, <span class="stars">★</span> beat the expected time, <span class="stars">★</span> no hints. Spending golden fish never lowers your place.</p><div class="lblist" id="lbL">${online() ? '<p class="lbw">Loading the rankings…</p>' : '<p class="lbw">Sign in to join the leaderboard and see your place.</p>'}</div><div id="lbMe"></div><div class="acts"><button class="ghost" id="lbShare">${shareTxt()}</button><button class="pri" data-close>Close</button></div></div>`);
  $('#lbShare').onclick = e => { if (!online()) { shareGame('Come escape rooms with me in Locked In: Singapore, a cosy kitty puzzle adventure across Singapore! 🐱🔐', e.currentTarget); return; }
    const r = LB.rows.find(x => x.me), p = r ? r.p : { ign: AUTH.profile.ign, look: myLook(), fish: lifetime(), st: starTotal(S.ms), sc: roomsCleared(S.ms) }; shareCard(p, r && typeof r.pos === 'number' ? r.pos : null, true); };
  $('#mdBody').onclick = e => { const b = e.target.closest('.lbr[data-pi]'); if (!b) return; const r = LB.rows[+b.dataset.pi]; if (r) shareCard(r.p, typeof r.pos === 'number' ? r.pos : null, r.me); };
  if (!online()) return;
  const meId = AUTH.user.id, mine = { id: meId, ign: AUTH.profile.ign, look: myLook(), fish: lifetime(), st: starTotal(S.ms), sc: roomsCleared(S.ms) };
  const pp = AUTH.profile.progress || {}; if (pp.st !== mine.st || pp.sc !== mine.sc) pushProgress(); // older saves: put my stars on the board
  const res = await topPlayers(); if (LB.n !== n || !$('#lbL')) return;
  if (res.error) { $('#lbL').innerHTML = `<p class="lbw">Couldn't load the leaderboard: ${esc(res.error)}</p>`; return; }
  // count everyone's stars the same way (and use my own up-to-date log), then sort; equal stars and rooms share a place
  const better = (a, b) => b.st - a.st || b.sc - a.sc;
  let list = res.data.filter(p => p.id !== meId).map(p => ({ ...p, st: starTotal(p.ms), sc: roomsCleared(p.ms) })).filter(p => p.sc > 0);
  list.push(mine); list.sort((a, b) => better(a, b) || a.ign.localeCompare(b.ign));
  const full = res.data.length >= LB_TOP;
  if (full && list.length > LB_TOP) list = list.slice(0, LB_TOP);
  if (!mine.sc) list = list.filter(p => p.id !== meId);
  let pos = 0, myPos = 0;
  $('#lbL').innerHTML = list.length ? list.map((p, i) => { if (!i || better(list[i - 1], p) < 0) pos = i + 1; if (p.id === meId) myPos = pos; return lbRow(p, pos, p.id === meId); }).join('') : '<p class="lbw">No one has escaped a room yet. Clear one to be the first on the board!</p>';
  if (!myPos) {
    let place = '–';
    if (mine.sc) { const ahead = await aheadOf(mine.st, mine.sc); if (LB.n !== n || !$('#lbMe')) return; if (ahead != null) place = ahead + 1; }
    $('#lbMe').innerHTML = `<p class="lbyou">${mine.sc ? 'Your place' : 'Escape any room to get on the board'}</p>${lbRow(mine, place, true)}`;
  } else { const me = $('#lbL .lbr.me'), L = $('#lbL'); if (me && myPos > 4) L.scrollTop = me.offsetTop - (L.clientHeight - me.offsetHeight) / 2; } // scroll only the list, so Close stays in view
  lbFaces(n);
}
// ---------- the kart leaderboard that stands by every track (kartboard.js) ----------
const KB = { z: '', at: -1e9, n: 0, rows: [], busy: false, faces: 0, near: false, fin: new Map() };
// race times made on this phone before the board existed go to the first account that signs in here (once)
function oldTimes() { const o = {}; for (const z in ZONES) { const t = (S.race || {})['kart2-' + z]; if (t) o[z] = [t, 0, 0]; } return o; }
function krSeed(id) { if (S.krSeed) return false; S.krSeed = id; const a = JSON.stringify(cleanKr(S.kr)); S.kr = bestKr(S.kr, oldTimes()); return JSON.stringify(S.kr) !== a; }
const myKr = z => (online() ? cleanKr(S.kr) : bestKr(S.kr, oldTimes()))[z] || null;
function kartTime(z, time, laps) {
  const old = (S.kr || {})[z], n = [time, laps ? Math.min(...laps) : 0, laps ? laps[0] : 0]; S.kr = bestKr(S.kr, { [z]: n }); save(); if (online()) pushProgress();
  if (old && old[1] && n[1] && n[1] < old[1] && !(time < old[0])) setTimeout(() => toast(`New best lap: <b>${raceClock(n[1])}</b>!`, [], 5000), 2600); KB.at = -1e9; kbShow();
}
function kbShow() {
  const Z = WORLD.Z, b = Z && Z.track && Z.track.board; if (!b) return; const z = Z.id, me = myKr(z), on = online(), id = on ? AUTH.user.id : 'me';
  const l = (KB.z === z && on ? KB.rows : []).filter(p => p.id !== id && !isBlocked(p.id)).map(p => ({ id: p.id, name: p.ign, look: p.look, t: p.kr })); if (me) l.push({ id, name: on ? AUTH.profile.ign : 'You', look: myLook(), t: me, me: true }); l.sort((a, b) => a.t[0] - b.t[0] || (a.name < b.name ? -1 : 1));
  const my = l.findIndex(p => p.me) + 1; b.list = l.slice(0, 5); b.set({ wait: on && KB.z !== z, rows: b.list.map(p => ({ name: p.name, t: p.t, me: !!p.me, face: KFACE.get(JSON.stringify(p.look || {})) || null })), foot: !on ? me ? 'Sign in to race for a place on the board' : 'Sign in, race 3 laps and get on the board!' : my > 5 ? `You: ${my > 29 && KB.rows.length > 29 ? 'not in the top 30 yet' : 'place ' + my} · ${raceClock(me[0])}` : my ? my === 1 ? 'You are the fastest kitty here!' : `${l[my - 2].name} is ${(me[0] - l[my - 2].t[0]).toFixed(1)} s faster. Catch up!` : '3 laps. Come and race!' });
}
const KFACE = new Map(); // look -> a little picture of that kitty's face, drawn once
function kbFace() { // one face at a time, with a rest in between, so walking stays smooth
  const Z = WORLD.Z, b = Z && Z.track && Z.track.board, q = b && (b.list || []).find(p => !KFACE.has(JSON.stringify(p.look || {}))); if (!q) { if (KB.faces) { KB.faces = 0; thumbFree(); } return; }
  const k = JSON.stringify(q.look || {}), u = faceThumb(q.look || {}, 128, true); KB.faces = 1; KFACE.set(k, null); if (KFACE.size > 120) KFACE.delete(KFACE.keys().next().value); if (!u) return; const im = new Image(); im.onload = () => { KFACE.set(k, im); kbShow(); }; im.src = u;
}
async function kbLoad(z) {
  if (KB.busy) return; KB.busy = true; KB.at = performance.now(); const r = await kartTop(z).catch(() => ({ error: 1 })); KB.busy = false; if (r.error || !WORLD.Z || WORLD.Z.id !== z) return; KB.z = z; KB.rows = r.data.map(p => ({ ...p, kr: cleanKr({ [z]: p.kr })[z] })).filter(p => p.kr); kbShow();
}
setInterval(() => {
  const Z = WORLD.Z, b = Z && Z.track && Z.track.board; if (!b || !playing || MODE !== 'world' || document.hidden) return; const d = Math.hypot(WP.pos.x - b.x, WP.pos.z - b.z); if (d > 55) { KB.near = false; if (KB.faces) { KB.faces = 0; thumbFree(); } return; }
  if (!KB.near || KB.id !== Z.id + online()) { KB.near = true; KB.id = Z.id + online(); kbShow(); }
  for (const [k, o] of PEERS) if (o.z === S.zone && o.k && o.k[0] === 2 && KB.fin.get(k) !== 2) { KB.fin.set(k, 2); KB.at = Math.min(KB.at, performance.now() - 84000); } else if (!o.k || o.k[0] !== 2) KB.fin.delete(k); // somebody here just finished a race: look again soon
  if (online() && performance.now() - KB.at > (KB.z === Z.id ? 90000 : 4000)) kbLoad(Z.id); else if (d < 34) kbFace();
}, 700);
$('#chatIn').addEventListener('blur', () => { if (TOUCH) setTimeout(() => window.scrollTo(0, 0), 50); });
function socialStop() { stopGuard(); if (SOC.party) leaveParty(true); if (SOC.lobby) SOC.lobby.close(); SOC.lobby = null; SOC.online = []; SOC.friends = []; friendsBadge(); $('#friB').hidden = true; }
function lobbyPush() {
  if (!SOC.lobby) return;
  const st = { n: netName(), w: S.world, z: playing ? S.zone : '', m: MODE === 'room' && MS ? MISSIONS[MS.mid].name : MODE === 'mini' ? MINI.name() : null, pt: SOC.party ? SOC.party.pid : null, ps: SOC.members.length };
  const sig = JSON.stringify(st); if (sig === SOC.lastLobby) return; SOC.lastLobby = sig; SOC.lobby.track(st);
}
async function refreshFriends(quiet) {
  if (!online()) return; const r = await loadFriends(AUTH.user.id);
  if (r.error) { if (!quiet) toast(`Friends: ${esc(r.error)}`); return; }
  SOC.friends = r.data; friendsBadge(); if (!$('#md').hidden && $('#mdBody .fr')) renderFriends();
}
function friendsBadge() {
  $('#friB').hidden = !online(); const n = SOC.friends.filter(f => f.incoming && f.status === 'pending').length;
  const was = +$('#friN').textContent || 0; $('#friN').hidden = !n; $('#friN').textContent = n;
  if (n > was) { const b = $('#friN'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}
/* ---------- notifications inbox: the bell keeps everything that popped up, so a toast that went away can still be read ---------- */
const NT_MAX = 40;
let NT = [];
const ntKey = () => 'lockedin.nt.' + (AUTH.user ? AUTH.user.id : 'guest');
function ntLoad() { try { const a = JSON.parse(localStorage.getItem(ntKey()) || '[]'); NT = Array.isArray(a) ? a.filter(n => n && typeof n.h === 'string' && n.t > 0).slice(0, NT_MAX) : []; } catch { NT = []; } ntBadge(); }
function ntSave() { try { localStorage.setItem(ntKey(), JSON.stringify(NT)); } catch { } }
function ntBadge() {
  const n = NT.filter(x => !x.r).length, b = $('#ntN'), B = $('#ntB'); if (!b || !B) return;
  b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n); B.classList.toggle('new', n > 0);
}
// show a toast and keep a copy in the inbox. act is a plain object so it still works after a reload:
// { k: 'wear' | 'ride', id } · { k: 'friends' } · { k: 'world', w, z } · { k: 'vault' }
function notify(h, { ic = 'bell', act = null, btns = [], ttl = 9000, kind = '', quiet = false } = {}) {
  NT.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), h, ic, act, r: 0 }); if (NT.length > NT_MAX) NT.length = NT_MAX;
  ntSave(); ntBadge(); const B = $('#ntB'); if (B) { B.classList.remove('ring'); void B.offsetWidth; B.classList.add('ring'); }
  if (!quiet) toast(`${ntIcon(ic, kind)}${h}`, btns.length ? btns : ntBtns(act, true), ttl, kind);
}
const ntIcon = (ic, kind) => kind ? '' : ic.startsWith('item:') ? (itemOf(ic.slice(5)) ? slotIcon(itemOf(ic.slice(5))) + ' ' : '') : ic === 'fish' ? coinSvg() + ' ' : ICON[ic] ? ICON[ic] + ' ' : '';
const ntBig = ic => ic.startsWith('item:') && itemOf(ic.slice(5)) ? slotIcon(itemOf(ic.slice(5))) : TICON[ic] || (ic === 'fish' ? coinSvg() : ICON[ic] || ICON.bell);
function ntRun(a) {
  if (!a) return;
  if (a.k === 'wear') { const it = itemOf(a.id); if (it && owns(it.id)) wearItem(it.k, it.i); else toast('That item is not in your wardrobe any more.'); }
  else if (a.k === 'ride') { if (MODE === 'world' && playing) setRide(true, a.id); else toast('Hop on from the scooter button when you are back in the world.'); }
  else if (a.k === 'friends') openFriends();
  else if (a.k === 'world' && typeof a.w === 'string') joinWorld(cleanWorld(a.w), ZONES[a.z] ? a.z : null);
  else if (a.k === 'vault') openShop();
}
const NT_LABEL = { wear: 'Wear it', ride: 'Ride it', friends: 'Open Friends', world: 'Go there', vault: 'Open the Vault' };
const ntBtns = (a, later) => a && NT_LABEL[a.k] ? [[NT_LABEL[a.k], () => ntRun(a), 'pri'], ...(later ? [['Later', () => { }]] : [])] : [];
function ntAgo(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago`;
}
function openNotes() {
  freeLock();
  const draw = () => {
    const list = NT.length ? `<ul class="ntl">${NT.map(n => `<li class="${n.r ? '' : 'unread'}" data-n="${esc(n.id)}"><span class="ntic">${ntBig(n.ic)}</span><div class="ntt"><p>${n.h}</p><small>${ntAgo(n.t)}</small>${n.act && NT_LABEL[n.act.k] ? `<button class="pri sm" data-go>${NT_LABEL[n.act.k]}</button>` : ''}</div><button class="ntx" data-del aria-label="Remove">${ICON.close}</button></li>`).join('')}</ul>`
      : `<div class="ntempty">${ICON.bell}<p>No notifications yet.</p><small>Gifts, friend requests and rewards will show up here.</small></div>`;
    modal(`<div class="ntp"><h3 class="bagh">${ICON.bell}<span>Notifications</span></h3>${list}<div class="acts">${NT.length ? '<button class="ghost" id="ntClr">Clear all</button>' : ''}<button class="pri" data-close>Close</button></div></div>`);
    $('#mdBody').onclick = e => {
      const li = e.target.closest('[data-n]'), n = li && NT.find(x => x.id === li.dataset.n);
      if (e.target.closest('#ntClr')) { NT = []; ntSave(); ntBadge(); draw(); return; }
      if (!n) return;
      if (e.target.closest('[data-del]')) { NT = NT.filter(x => x !== n); ntSave(); ntBadge(); draw(); return; }
      if (e.target.closest('[data-go]')) { closeModal(); ntRun(n.act); }
    };
  };
  draw(); setTimeout(() => { if (NT.some(x => !x.r)) { NT.forEach(x => { x.r = 1; }); ntSave(); ntBadge(); } }, 600);
}

ntLoad();
// --- toasts ---
let toastN = 0;
// little icons for the speech-bubble notifications
const TICON = {
  friend: '<svg class="ic" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="#ffe0ec"/><path d="M9 16 11 7 18 12Z M35 16 33 7 26 12Z" fill="#ff8fbc"/><path d="M22 34c-7-4.6-11-8.6-11-13a5.4 5.4 0 0 1 11-2.2A5.4 5.4 0 0 1 33 21c0 4.4-4 8.4-11 13z" fill="#ff5c96"/><circle cx="17.5" cy="20" r="2" fill="#fff" opacity=".8"/></svg>',
  world: '<svg class="ic" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="#dff3ff"/><path d="M10 22 22 11l12 11" fill="none" stroke="#5ac8e8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M13 21v11h18V21" fill="#fff" stroke="#5ac8e8" stroke-width="2.6" stroke-linejoin="round"/><path d="M22 30c-3.6-2.4-5.6-4.4-5.6-6.6a2.8 2.8 0 0 1 5.6-1.1 2.8 2.8 0 0 1 5.6 1.1c0 2.2-2 4.2-5.6 6.6z" fill="#ff5c96"/></svg>',
  party: '<svg class="ic" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="21" fill="#efe6ff"/><path d="M12 33 18 13 31 26Z" fill="#9a6cff"/><path d="M15.2 22.5 24.8 32.2M13.4 28.4 19 34" stroke="#ffd35a" stroke-width="2.6"/><circle cx="29" cy="12" r="2.2" fill="#ff5c96"/><circle cx="34" cy="19" r="1.8" fill="#ffc23a"/><circle cx="24" cy="9" r="1.6" fill="#5ac8e8"/><path d="M33 9l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#ffc23a"/></svg>'
};
function toast(html, btns = [], ttl = 8000, kind = '') {
  const id = 't' + (++toastN), el = document.createElement('div'); el.className = 'toast' + (kind ? ' ask' : ''); el.id = id; el.setAttribute('role', 'status');
  el.innerHTML = `${kind ? TICON[kind] : ''}<div>${html}</div><button class="tx" type="button" aria-label="Close">${ICON.close}</button>${btns.length ? `<div class="tb">${btns.map((b, i) => `<button class="${b[2] || 'ghost'}" data-i="${i}">${b[0]}</button>`).join('')}</div>` : ''}`;
  const kill = () => { if (el.classList.contains('out')) return; el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  el.addEventListener('click', e => { if (e.target.closest('.tx')) { kill(); return; } const b = e.target.closest('[data-i]'); if (!b) return; kill(); btns[+b.dataset.i][1](); });
  // swipe it up (or sideways) to put it away, like a phone notification
  let sw = null;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; sw = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { el.setPointerCapture(e.pointerId); } catch { } el.style.transition = 'none'; });
  el.addEventListener('pointermove', e => { if (!sw || e.pointerId !== sw.id) return; sw.dx = e.clientX - sw.x; sw.dy = Math.min(0, e.clientY - sw.y); const far = Math.max(Math.abs(sw.dx), -sw.dy); el.style.transform = `translate(${sw.dx}px,${sw.dy}px)`; el.style.opacity = String(Math.max(.2, 1 - far / 160)); });
  const swEnd = e => { if (!sw || e.pointerId !== sw.id) return; const gone = sw.dy < -36 || Math.abs(sw.dx) > 90; sw = null; el.style.transition = '';
    if (gone) { el.style.transform += ' translateY(-30px)'; el.style.opacity = '0'; el.classList.add('out'); setTimeout(() => el.remove(), 250); } else { el.style.transform = ''; el.style.opacity = ''; } };
  el.addEventListener('pointerup', swEnd); el.addEventListener('pointercancel', swEnd);
  $('#toasts').prepend(el); while ($('#toasts').children.length > 4) $('#toasts').lastChild.remove();
  sfx.pop(); if (ttl) setTimeout(kill, ttl); return kill;
}
// a friend came in through my link: say so, with the party one tap away (once each)
const CAME = new Set();
function guestCame(u, w) {
  const o = onlineOf(u); if (!online() || CAME.has(u) || CAME.size > 30 || !o) return; CAME.add(u); const name = esc(guestName(safeStr(o.n, 16))), here = cleanWorld(w) === S.world;
  notify(`<b>${name}</b> used your link and is ${here ? 'here' : `in world <b>${esc(cleanWorld(w))}</b>`}!`, { ic: 'friend', kind: 'friend', ttl: 30000, btns: [...(inMyParty(u) ? [] : [['Invite to party', () => inviteToParty(u), 'pri']]), ['Later', () => { }]] });
}
// --- direct messages ---
function onDM(p) {
  if (isBlocked(p.from)) return;
  const n = safeStr(p.n, 16) || 'Someone';
  if (p.k === 'party_inv' && typeof p.pid === 'string' && /^[a-z0-9]{6,20}$/.test(p.pid)) {
    if (SOC.party && SOC.party.pid === p.pid) return;
    notify(`<b>${esc(n)}</b> invited you to a party`, { ic: 'party', kind: 'party', ttl: 60000, btns: [['Join', () => acceptParty(p.pid, p.from, n, cleanWorld(p.w), ZONES[p.z] ? p.z : null), 'pri'], ['Decline', () => SOC.lobby && SOC.lobby.dm(p.from, { k: 'party_no', n: netName() })]] });
  } else if (p.k === 'came' && isGuest(p.from)) guestCame(p.from, p.w);
  else if (p.k === 'party_no') toast(`${esc(n)} declined your party invite.`);
  else if (p.k === 'world_inv' && typeof p.w === 'string') {
    const w = cleanWorld(p.w), z = ZONES[p.z] ? p.z : null; if (w === S.world) return;
    notify(`<b>${esc(n)}</b> invited you to their world <b>${esc(w)}</b>`, { ic: 'world', kind: 'world', act: { k: 'world', w, z }, ttl: 60000, btns: [['Go there', () => joinWorld(w, z), 'pri'], ['Not now', () => { }]] });
  }
  else if (p.k === 'race_inv' && typeof p.w === 'string' && ZONES[p.z] && (p.g === 'kart' || p.g === 'ski')) {
    const w = cleanWorld(p.w), L = MINI.lob; if (L && L.k === p.g && L.z === p.z && w === S.world) return;
    notify(`<b>${esc(n)}</b> wants to race you at <b>${GAMES[p.g]}</b>, ${esc(ZONES[p.z].name)}!`, { ic: 'party', kind: 'party', ttl: 45000, btns: [['Join the race', () => MINI.join(p.g, w, p.z), 'pri'], ['Not now', () => { }]] });
  }
  else if (p.k === 'friend_req') refreshFriends(true).then(() => { const f = SOC.friends.find(x => x.uid === p.from && x.incoming && x.status === 'pending'); if (f) notify(`<b>${esc(n)}</b> wants to be your friend`, { ic: 'friend', kind: 'friend', act: { k: 'friends' }, ttl: 60000, btns: [['Accept', () => acceptFriend(f), 'pri'], ['Decline', () => declineFriend(f)]] }); });
  else if (p.k === 'friend_ok') { refreshFriends(true); notify(`<b>${esc(n)}</b> accepted your friend request!`, { ic: 'friend', kind: 'friend', act: { k: 'friends' }, ttl: 8000, btns: [] }); }
  else if (p.k === 'friend_ref') refreshFriends(true);
  else if (p.k === 'gift') openMyGifts();
}
async function addFriendByName(name) {
  name = name.trim(); if (!IGN_RE.test(name)) return 'Type their in-game name (3 to 16 letters, numbers or _).';
  if (name.toLowerCase() === AUTH.profile.ign.toLowerCase()) return "That's you!";
  const f = await findPlayer(name); if (f.error) return f.error; if (!f.data) return `No player called "${name}".`;
  return addFriend(f.data.id, f.data.ign);
}
async function addFriend(uid, ign) {
  if (isBlocked(uid)) return `You blocked ${ign}. Unblock them in Settings first.`;
  const ex = SOC.friends.find(x => x.uid === uid);
  if (ex && ex.status === 'accepted') return `${ign} is already your friend.`;
  if (ex && ex.incoming) { await acceptFriend(ex); return `You're now friends with ${ign}!`; }
  if (ex) return `Request to ${ign} is already waiting.`;
  const r = await sendRequest(AUTH.user.id, uid); if (r.error) return r.error;
  SOC.lobby && SOC.lobby.dm(uid, { k: 'friend_req', n: AUTH.profile.ign });
  await refreshFriends(true); return `Friend request sent to ${ign}.`;
}
async function acceptFriend(f) { const r = await acceptRequest(f.id); if (r.error) return toast(esc(r.error)); SOC.lobby && SOC.lobby.dm(f.uid, { k: 'friend_ok', n: AUTH.profile.ign }); await refreshFriends(true); toast(`You and <b>${esc(f.ign)}</b> are now friends.`); }
async function declineFriend(f) { const r = await removeFriendship(f.id); if (r.error) return toast(esc(r.error)); SOC.lobby && SOC.lobby.dm(f.uid, { k: 'friend_ref' }); await refreshFriends(true); }
// --- friends panel ---
function where(o) { if (!o) return 'Offline'; if (o.m) return `${Object.values(GAMES).includes(o.m) ? 'Playing' : 'In a mission:'} ${esc(safeStr(o.m, 60))}`; const z = ZONES[o.z]; return `${z ? esc(z.name) : 'On the start screen'} · world <b>${esc(cleanWorld(o.w))}</b>`; }
function openFriends() { freeLock(); modal(`<div class="fr"></div>`); renderFriends(); }
function renderFriends() {
  const box = $('#mdBody .fr'); if (!box) return; const keep = box.querySelector('#addIn') ? box.querySelector('#addIn').value : ''; const keepW = box.querySelector('#wIn') && document.activeElement === box.querySelector('#wIn') ? box.querySelector('#wIn').value : null;
  const inc = SOC.friends.filter(f => f.incoming && f.status === 'pending'), out = SOC.friends.filter(f => !f.incoming && f.status === 'pending');
  const fr = SOC.friends.filter(f => f.status === 'accepted').sort((a, b) => (!!onlineOf(b.uid) - !!onlineOf(a.uid)) || a.ign.localeCompare(b.ign));
  const inParty = uid => SOC.members.some(m => m.u === uid);
  const party = SOC.party ? `<section><h4>Your party (${SOC.members.length}/${PARTY_MAX})</h4>${SOC.members.map((m, i) => `<div class="frow"><i class="dot on"></i><span><b>${esc(safeStr(m.n, 16))}</b>${i === 0 ? ' <small class="crown">leader</small>' : ''}${m.u === AUTH.user.id ? ' <small>(you)</small>' : ''}</span></div>`).join('')}<div class="acts" style="justify-content:flex-start;margin-top:6px"><button class="ghost" data-a="leave">Leave party</button></div><p class="hint2">${iLead() ? 'You lead. Open any mission and tap <b>Enter with party</b>, and everyone comes in with you.' : `${esc(safeStr(leaderOf() && leaderOf().n, 16))} leads. When they enter a mission, you'll be asked to join.`}</p></section>` : '';
  box.innerHTML = `<h3>Friends</h3>
  <section class="myw"><h4>Your world</h4><form class="addf" id="wF"><input id="wIn" maxlength="24" value="${esc(S.world)}" autocapitalize="none" spellcheck="false" aria-label="World code"><button class="ghost">Switch</button><button type="button" class="ghost" data-a="copy">Copy link</button></form><p class="hint2">Friends with the same world code play together. Invite a friend below and they can hop straight in.</p></section>
  <form class="addf" id="addF"><input id="addIn" maxlength="16" placeholder="Add a friend by in-game name" autocapitalize="none" spellcheck="false" aria-label="Friend's in-game name"><button class="pri">Add</button></form><p class="msg" id="addMsg" aria-live="polite"></p>
  ${party}
  ${inc.length ? `<section><h4>Friend requests</h4>${inc.map(f => `<div class="frow"><i class="dot${onlineOf(f.uid) ? ' on' : ''}"></i><span><b>${esc(f.ign)}</b> wants to be friends</span><button class="pri sm" data-a="acc" data-id="${f.id}">Accept</button><button class="ghost sm" data-a="dec" data-id="${f.id}">Decline</button>${moreBtn(f.uid, f.ign)}</div>`).join('')}</section>` : ''}
  <section><h4>Friends (${fr.length})</h4>${fr.length ? fr.map(f => { const o = onlineOf(f.uid); return `<div class="frow"><i class="dot${o ? ' on' : ''}"></i><span><b>${esc(f.ign)}</b><small>${where(o)}</small></span>${o && !inParty(f.uid) ? `<button class="pri sm" data-a="inv" data-u="${f.uid}">Invite to party</button>` : ''}${o && cleanWorld(o.w) !== S.world ? `<button class="ghost sm" data-a="wi" data-u="${f.uid}">Invite to my world</button><button class="ghost sm" data-a="go" data-u="${f.uid}">Join their world</button>` : ''}<button class="ghost sm x2" data-a="rm" data-id="${f.id}" aria-label="Remove ${esc(f.ign)}">Remove</button>${moreBtn(f.uid, f.ign)}</div>`; }).join('') : '<p class="hint2">No friends yet. Add someone by their in-game name, or tap <b>Add friend</b> next to a player in the Online list.</p>'}</section>
  ${out.length ? `<section><h4>Sent requests</h4>${out.map(f => `<div class="frow"><i class="dot"></i><span><b>${esc(f.ign)}</b><small>Waiting for them to accept</small></span><button class="ghost sm" data-a="dec" data-id="${f.id}">Cancel</button></div>`).join('')}</section>` : ''}
  <div class="acts"><button class="pri" data-close>Close</button></div>`;
  if (keep) $('#addIn').value = keep; if (keepW !== null) { $('#wIn').value = keepW; $('#wIn').focus(); }
  $('#addF').onsubmit = async e => { e.preventDefault(); const m = $('#addMsg'); m.textContent = 'Looking…'; m.textContent = await addFriendByName($('#addIn').value); if (/sent|now friends/.test(m.textContent)) $('#addIn').value = ''; };
  box.onclick = async e => {
    const pm = e.target.closest('[data-pu]'); if (pm) return openPlayer(pm.dataset.pu, pm.dataset.pn);
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, f = SOC.friends.find(x => String(x.id) === b.dataset.id);
    if (a === 'acc' && f) acceptFriend(f); else if (a === 'dec' && f) declineFriend(f);
    else if (a === 'rm' && f) { if (b.dataset.sure) declineFriend(f); else { b.dataset.sure = 1; b.textContent = 'Sure?'; } }
    else if (a === 'inv') { b.disabled = true; b.textContent = 'Invited'; inviteToParty(b.dataset.u); }
    else if (a === 'go') { const o = onlineOf(b.dataset.u); if (o) { closeModal(); joinWorld(cleanWorld(o.w), ZONES[o.z] ? o.z : null); } }
    else if (a === 'leave') { leaveParty(); renderFriends(); }
    else if (a === 'wi') { b.disabled = true; b.textContent = 'Invited'; inviteToWorld(b.dataset.u); }
    else if (a === 'copy') { try { await navigator.clipboard.writeText(inviteLink()); b.textContent = 'Copied!'; } catch (er) { b.textContent = 'Copy failed'; } }
  };
  $('#wF').onsubmit = e => { e.preventDefault(); const w = cleanWorld($('#wIn').value); $('#wIn').value = w; if (w !== S.world) { joinWorld(w, null); renderFriends(); } };
}
function joinWorld(w, zone) {
  if (w !== S.world) { S.world = w; save(); mpConnect(); toast(`You're now in world <b>${esc(w)}</b>.`); }
  if (zone && zone !== S.zone && MODE === 'world' && playing) { sfx.whoosh(); transition(ZONES[zone].name, ZONES[zone].sub, () => enterZone(zone)); }
  lobbyPush();
}
// hop to the kart garage or ski hut where a friend is waiting
function raceTravel(w, z, k, then) {
  if (!linked() || !playing) return toast('Sign in and press Play first, then tap the invite again.');
  if (MODE === 'room') return toast('Finish (or give up) this room first, then join the race.', [['Try again', () => raceTravel(w, z, k, then), 'pri']], 20000);
  if (MODE === 'mini') return MINI.exit(() => raceTravel(w, z, k, then));
  if (k === 'ski' && !condAt().winter) return toast('The snow has melted, so the ski slope is closed.');
  closeModal(); if (WP.sit) standUp(); if (w !== S.world) { S.world = w; save(); mpConnect(); }
  const put = () => { const sp = [...WORLD.Z.spots].reverse().find(q => q.kind === k); if (sp) { WP.unsit = null; WP.pos.set(sp.x, 0, sp.z); WP.yaw = sp.ry; WP.ry = sp.ry + PI; WP.camD = 0; mpPush(true); } };
  sfx.whoosh(); transition(GAMES[k], ZONES[z].name, () => { if (z !== S.zone) enterZone(z); put(); setTimeout(() => { if (MODE === 'world') then(); }, 1000); }); lobbyPush();
}
function inviteToWorld(uid) {
  if (!SOC.lobby) return; SOC.lobby.dm(uid, { k: 'world_inv', n: netName(), w: S.world, z: S.zone });
  const o = onlineOf(uid); toast(`World invite sent${o ? ` to <b>${esc(safeStr(o.n, 16))}</b>` : ''}.`, [], 4000, 'world');
}
// --- party ---
function ensureParty() { if (!SOC.party) { SOC.party = joinParty(newPartyId(), meRef(), TAB, { members: onMembers, ev: onPartyEv }); SOC.members = [{ u: netId(), n: netName(), j: Date.now() }]; partyBar(); lobbyPush(); } return SOC.party; }
function inviteToParty(uid) {
  if (!SOC.lobby) return; if (SOC.party && SOC.members.length >= PARTY_MAX) return toast('Your party is full (4 players).');
  const p = ensureParty(); SOC.lobby.dm(uid, { k: 'party_inv', pid: p.pid, n: netName(), w: S.world, z: S.zone });
  const o = onlineOf(uid); toast(`Party invite sent${o ? ` to <b>${esc(safeStr(o.n, 16))}</b>` : ''}.`);
}
function acceptParty(pid, fromUid, fromName, w, zone) {
  if (!linked()) return; if (SOC.party) leaveParty(true);
  SOC.party = joinParty(pid, meRef(), TAB, { members: onMembers, ev: onPartyEv }); SOC.members = [];
  toast(`You joined <b>${esc(fromName)}</b>'s party.`); joinWorld(w, zone); partyBar(); lobbyPush();
}
function leaveParty(quiet) {
  if (!SOC.party) return; SOC.party.close(); SOC.party = null; SOC.members = []; clearPartyAvatars(); partyBar(); lobbyPush();
  if (!quiet) toast('You left the party.');
}
let lastMembers = [];
function onMembers(list) {
  const mine = list.findIndex(m => m.u === netId());
  if (mine >= PARTY_MAX) { leaveParty(true); toast('That party is already full.'); return; }
  const before = new Set(lastMembers.map(m => m.u));
  for (const m of list) if (!before.has(m.u) && m.u !== netId() && lastMembers.length) toast(`<b>${esc(safeStr(m.n, 16))}</b> joined the party.`, [], 4000, 'party');
  for (const m of lastMembers) if (!list.some(x => x.u === m.u) && m.u !== netId()) { toast(`${esc(safeStr(m.n, 16))} left the party.`, [], 4000); removePartyAvatar(m.u); }
  lastMembers = list; SOC.members = list.length ? list : SOC.members; partyBar(); lobbyPush();
  if (!$('#md').hidden && $('#mdBody .fr')) renderFriends();
}
// place the party bar and the mini map under the HUD buttons, however many rows they wrap into
function layoutHud() {
  if (MODE !== 'world' || $('#whud').hidden) { $('#partyBar').style.top = ''; AVOID.dirty = true; return; }
  const small = innerWidth <= 720 || innerHeight <= 500, hrEl = $('#whud .hud-r');
  // wide screens show a word on each button; when they don't all fit (signed in, scooter, ad-free button...), use round icon buttons instead of squashing the words
  hrEl.classList.remove('ico'); if (!small && [...hrEl.children].some(b => !b.hidden && b.scrollWidth > b.clientWidth + 1)) hrEl.classList.add('ico');
  const hr = hrEl.getBoundingClientRect(), hl = $('#whud .hud-l').getBoundingClientRect();
  const pb = $('#partyBar'), mini = $('#mini'), tip = $('#miniTip');
  if (small) { const top = Math.round(hr.bottom + 8); mini.style.top = top + 'px'; tip.style.top = (top + mini.offsetHeight + 4) + 'px'; pb.style.top = top + 'px'; const nc = $('#navChip'); nc.style.top = top + 'px'; const y2 = nc.hidden ? top : top + nc.offsetHeight + 10; pb.style.top = y2 + 'px'; $('#prompt').style.bottom = 'auto'; }
  else { mini.style.top = tip.style.top = $('#navChip').style.top = ''; pb.style.top = Math.round(hl.bottom + 8) + 'px'; $('#prompt').style.top = $('#prompt').style.bottom = ''; }
  placePrompt(); navBar(); AVOID.dirty = true;
}
// phones: the "Tap" button always sits just under the party bar (however many friends are in it), and messages go under the button
function placePrompt() {
  const p = $('#prompt'), pb = $('#partyBar'), ts = $('#toasts'); if (MODE !== 'world' || $('#whud').hidden || !(innerWidth <= 720 || innerHeight <= 500)) { ts.style.top = ''; return; }
  const top = pb.hidden ? parseFloat(pb.style.top) || 0 : Math.round(pb.getBoundingClientRect().bottom) + 8; if (top) p.style.top = top + 'px'; ts.style.top = p.hidden ? '' : Math.round(p.getBoundingClientRect().bottom + 8) + 'px'; AVOID.dirty = true;
}
addEventListener('resize', layoutHud);
// some phones report the new size a moment after turning: lay out again once it settles
addEventListener('orientationchange', () => setTimeout(() => { resize(); layoutHud(); AVOID.dirty = true; }, 350));
if (window.visualViewport) visualViewport.addEventListener('resize', () => { AVOID.dirty = true; });
function partyBar() {
  const el = $('#partyBar'); layoutHud(); if (!SOC.party || SOC.members.length < 2) { el.hidden = true; placePrompt(); return; }
  el.hidden = false; el.innerHTML = `<b>Party</b>${SOC.members.map((m, i) => `<span class="pm${m.u === netId() ? ' me' : ''}">${i === 0 ? '<i aria-label="leader">★</i>' : ''}${esc(safeStr(m.n, 16))}</span>`).join('')}`; placePrompt();
}
// leader starts a mission for everyone
function partyStart(mid) {
  const seed = (Math.random() * 1e9) >>> 0, cond = condAt().cond, rot = cleanRot(S.pz); SOC.party.send({ k: 'start', mid, seed, cond, rot, by: netName(), from: netId() });
  startMission(mid, null, { seed, cond, rot, party: SOC.party.pid });
}
function onPartyEv(p) {
  if (!p || typeof p.k !== 'string') return;
  if (p.k === 'start') {
    if (!MISSIONS[p.mid] || !Number.isInteger(p.seed)) return; const by = safeStr(p.by, 16) || 'Your leader', m = MISSIONS[p.mid], d = DIFF[m.diff];
    const go = () => { if (MODE === 'mini') return MINI.exit(go); if (MODE === 'room' && R) leaveRoomScene(); closeModal(); startMission(p.mid, null, { seed: p.seed, cond: p.cond, rot: cleanRot(p.rot), party: SOC.party && SOC.party.pid }); };
    if (MODE === 'room' && MS && MS.party === (SOC.party && SOC.party.pid) && MS.seed === p.seed) return;
    if (MODE === 'world' && playing) {
      freeLock(); let n = 10;
      modal(`<h3>${esc(by)} is entering a mission</h3><p><span class="dtag" style="--dc:${d.color}">${d.name}</span> <b>${esc(m.name)}</b> · ${roomRange(d)}</p><p>Your party plays the same rooms together: locks, items and moved objects are shared, and everyone gets their own golden fish.</p><div class="acts"><button class="ghost" data-close>Not this time</button><button class="pri" id="pJoin">Join now (${n})</button></div>`);
      const iv = setInterval(() => { if ($('#md').hidden || !$('#pJoin')) return clearInterval(iv); n--; $('#pJoin').textContent = `Join now (${n})`; if (n <= 0) { clearInterval(iv); go(); } }, 1000);
      $('#pJoin').onclick = () => { clearInterval(iv); go(); };
    } else toast(`<b>${esc(by)}</b> started <b>${esc(m.name)}</b>`, [['Join', go, 'pri'], ['Skip', () => { }]], 30000, 'party');
    return;
  }
  if (p.k === 'sq' || p.k === 'sqf' || p.k === 'sqr') return onQuestEv(p);
  if (!MS || !MS.party || p.s !== MS.seed) return;
  if (p.k === 'pos') return partyPos(p);
  if (p.k === 'r' && Number.isInteger(p.r)) { if (p.r > MS.idx || !R) { (MS.queue = MS.queue || []).push(p); return; } if (p.r === MS.idx) applyRemote(p); }
}
api.sync = (t, d) => { if (!MS || !MS.party || !SOC.party) return; SOC.party.send({ k: 'r', s: MS.seed, r: MS.idx, t, d, by: netName() }); };
function applyRemote(p) {
  if (!R) return; const by = safeStr(p.by, 16) || 'Your friend', d = p.d || {}, find = id => R.inter.find(x => x.id === id);
  if (p.t === 'step') { const st = R.steps[d.i]; if (st && !st.done && st.open) st.open(by); }
  else if (p.t === 'pick') { const it = find(d.id); if (it) removeIt(it); const k = String(d.id || '').slice(5); if (ITEMS[k] && !R.inv.includes(k)) { give(k); say(`${by} found the ${ITEMS[k].n.toLowerCase()}. It's in my bag too.`); } }
  else if (p.t === 'coin') { const it = find(d.id); if (it) { removeIt(it); MS.coins++; $('#luck').hidden = false; $('#luck').innerHTML = coinSvg() + ' ×' + MS.coins; say(`${by} found a lucky fish! +1 golden fish for each of us.`); } }
  else if (p.t === 'mv') { const it = find(d.id); if (it && !(R.held && R.held.it === it) && Number.isFinite(d.x) && Number.isFinite(d.z)) { it.obj.position.x = clamp(d.x, -20, 20); it.obj.position.z = clamp(d.z, -20, 20); it.moved = true; if (it.col) refreshCol(it.col); } }
  else if ((p.t === 'lamp' || p.t === 'uv') && R.remote && R.remote[p.t]) R.remote[p.t](by);
  else if (p.t === 'qitem') { const it = find(d.id); if (it) { removeIt(it); const k = String(d.id || '').slice(6); if (QITEM[k]) say(`${by} found the snowman's ${QITEM[k].n.toLowerCase()}.`); } }
  else if (p.t === 'pen') { MS.pen += clamp(+d.s || 0, 0, 60); }
  else if (p.t === 'hint') { if (MS.hr !== MS.idx && willPay()) say(`${by} used a hint, so there is no fish for this room.`); MS.hints++; MS.hr = MS.idx; keepRun(MS.idx); MS.pen += clamp(+d.s || 0, 0, 60); hintLabel(); }
}
function flushQueue() { if (!MS || !MS.queue) return; const q = MS.queue; MS.queue = q.filter(p => p.r > MS.idx); for (const p of q) if (p.r === MS.idx) applyRemote(p); }
// party members inside rooms
const PAV = new Map(); let posT = 0, lastPos = '';
function partyPos(p) {
  if (typeof p.u !== 'string' || p.u === netId()) return;
  let o = PAV.get(p.u); const lk = Array.isArray(p.L) ? p.L.join(',') : '';
  if (o && o.lk !== lk) { scene.remove(o.av.g); dispose(o.av.g); PAV.delete(p.u); o = null; }
  if (!o) { o = { av: makeAvatar(cleanLook(p.L), { shells: 16, lowShells: 8 }), lk, tgt: new V3(), ry: 0, n: '', r: -1, t: 0 }; o.av.g.scale.setScalar(.92); scene.add(o.av.g); PAV.set(p.u, o); }
  o.tgt.set(clamp(+p.x || 0, -12, 12), 0, clamp(+p.z || 0, -12, 12)); o.ry = +p.y || 0; o.n = safeStr(p.n, 16); o.r = p.r; o.t = performance.now();
}
function updatePartyRoom(dt) {
  if (!SOC.party || !MS || !MS.party) return;
  // send where I am: up to 4 times a second while moving, every 2 s when standing still, less often in a bigger party (keeps well inside Supabase's message limits)
  const now = performance.now(), since = (now - posT) / 1000; const x = Math.round(PL.pos.x * 100) / 100, z = Math.round(PL.pos.z * 100) / 100, y = Math.round(PL.yaw * 20) / 20, sig = x + ',' + z + ',' + y + ',' + MS.idx;
  if (since > 2 || (since > Math.max(.25, .13 * SOC.members.length) && sig !== lastPos)) { posT = now; lastPos = sig; SOC.party.send({ k: 'pos', s: MS.seed, r: MS.idx, u: netId(), n: netName(), x, z, y, L: packLook(myLook()) }); }
  for (const [u, o] of PAV) {
    const show = MODE === 'room' && o.r === MS.idx && performance.now() - o.t < 6000 && !CLOSE.hides(o.av.g.position) && Math.hypot(o.tgt.x - PL.pos.x, o.tgt.z - PL.pos.z) > .6; o.av.g.visible = show; if (!show) continue; // hidden when standing inside the camera
    const g = o.av.g, dd = g.position.distanceTo(o.tgt); if (dd > 3) g.position.copy(o.tgt); else g.position.lerp(o.tgt, Math.min(1, dt * 6));
    const tr = o.ry + PI; let dr = angN(tr - g.rotation.y); g.rotation.y += dr * Math.min(1, dt * 10); o.av.anim(dd > .03 ? 3 : 0, dt);
  }
}
function removePartyAvatar(u) { const o = PAV.get(u); if (o) { scene.remove(o.av.g); dispose(o.av.g); PAV.delete(u); } }
function clearPartyAvatars() { for (const u of [...PAV.keys()]) removePartyAvatar(u); }

/* ================= big map ================= */
// view: 'zone' (this area, in detail) or 'sg' (all of Singapore with the roads between places).
// Pinch, scroll or the +/- buttons zoom; zooming far out of the area switches to the Singapore view.
const BMV = { view: 'zone', zoom: 1, px: 0, py: 0, ptrs: new Map(), pinch: 0, moved: 0, tick: 0, hit: [] };
const ISLAND = new Path2D('M6 38 12 29 24 23 38 18 54 15 70 13 84 16 98 18 110 24 117 33 113 40 101 45 91 51 79 56 67 54 56 58 44 56 31 52 19 50 9 46Z'), ISL2 = new Path2D('M95 50 100 47 106 50 102 54Z'), ISL3 = new Path2D('M40 60 46 62 44 65Z'), ISL4 = new Path2D('M95 5 99 0 107 -2 114 2 115 8 109 12 100 11Z');
function openMap(view) {
  if (!WORLD.Z) return; freeLock(); $('#bigmap').hidden = false; $('#mapPop').hidden = true; mapView(view || 'zone'); clearInterval(BMV.tick); BMV.tick = setInterval(() => { if ($('#bigmap').hidden) clearInterval(BMV.tick); else drawBig(); }, 400);
}
function closeMap() { $('#bigmap').hidden = true; clearInterval(BMV.tick); cvEl.focus({ preventScroll: true }); updLockMsg(); }
function mapView(v) { BMV.view = v; BMV.zoom = 1; BMV.px = BMV.py = 0; BMV.cx = WP.pos.x; BMV.cz = WP.pos.z; $('#mvZone').setAttribute('aria-pressed', v === 'zone'); $('#mvSg').setAttribute('aria-pressed', v === 'sg'); $('#mapPop').hidden = true; drawBig(); }
$('#mini').onclick = () => openMap(); $('#mini').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMap(); } }; $('#mapX').onclick = closeMap;
$('#mvZone').onclick = () => mapView('zone'); $('#mvSg').onclick = () => mapView('sg');
function mapZoom(k) {
  if (BMV.view === 'zone') { const lo = BMV.lo || .6; if (k < 1 && BMV.zoom <= lo * 1.01) { if (k < .97) mapView('sg'); return; } BMV.zoom = clamp(BMV.zoom * k, lo, 4); } // all the way out: the whole island
  else { const z0 = BMV.zoom; BMV.zoom = clamp(z0 * k, .8, 4); BMV.px *= BMV.zoom / z0; BMV.py *= BMV.zoom / z0; if (BMV.zoom < .99) BMV.px = BMV.py = 0; }
  $('#mapPop').hidden = true; drawBig();
}
$('#mzIn').onclick = () => mapZoom(1.35); $('#mzOut').onclick = () => mapZoom(1 / 1.35);
$('#bigmap').addEventListener('click', e => { if (e.target === $('#bigmap')) closeMap(); });
{ const cv = $('#bigCv');
  cv.addEventListener('wheel', e => { e.preventDefault(); mapZoom(Math.exp(-e.deltaY * .0018)); }, { passive: false });
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); BMV.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); BMV.moved = 0; if (BMV.ptrs.size === 2) { const [a, b] = [...BMV.ptrs.values()]; BMV.pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  cv.addEventListener('pointermove', e => { const p = BMV.ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (BMV.ptrs.size === 2) { const [a, b] = [...BMV.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (BMV.pinch) mapZoom(d / BMV.pinch); BMV.pinch = d; BMV.moved = 99; return; }
    BMV.moved += Math.abs(dx) + Math.abs(dy); if (BMV.view === 'zone') { BMV.cx -= dx / BMV.sc; BMV.cz -= dy / BMV.sc; $('#mapPop').hidden = true; drawBig(); } else { BMV.px += dx; BMV.py += dy; $('#mapPop').hidden = true; drawBig(); } });
  const up = e => { const was = BMV.ptrs.size; BMV.ptrs.delete(e.pointerId); if (BMV.ptrs.size < 2) BMV.pinch = 0; if (was === 1 && BMV.moved < 8 && e.type === 'pointerup') mapTap(e); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); }
// tap a place (Singapore view) or a road gate (this area) to plan a drive there
function mapTap(e) {
  const r = $('#bigCv').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = BMV.hit.map(q => ({ q, d: Math.hypot(q.x - x, q.y - y) })).filter(o => o.d < o.q.r).sort((a, b) => a.d - b.d).map(o => o.q)[0]; // the nearest pin
  const pop = $('#mapPop'); if (!h) { pop.hidden = true; return; }
  if (h.pt) { const far = Math.round(Math.hypot(h.pt.x - WP.pos.x, h.pt.z - WP.pos.z));
    pop.innerHTML = `<h4>${esc(h.pt.name)}</h4><p>${far} m away. Show me the way:</p><div class="acts"><button class="pri sm" id="mpAuto">${RIDE.on ? 'Auto ride' : 'Auto walk'}</button><button class="ghost sm" id="mpWay">${RIDE.on ? "I'll ride" : "I'll walk"}</button></div>`;
    pop.hidden = false; const cr = $('#bigmap .mapcard').getBoundingClientRect(); pop.style.left = clamp(e.clientX - cr.left - 100, 8, cr.width - 230) + 'px'; pop.style.top = clamp(e.clientY - cr.top + 14, 50, cr.height - 140) + 'px';
    const go = auto => { NAV.pt = { x: h.pt.x, z: h.pt.z, name: h.pt.name }; NAV.route = null; closeMap(); setAuto(auto); chatSys(auto ? `Your kitty is on the way to ${h.pt.name}. Use the ${TOUCH ? 'stick' : 'walking keys'} any time to take over.` : `Follow the glowing paw prints to ${h.pt.name}!`); };
    $('#mpWay').onclick = () => go(false); $('#mpAuto').onclick = () => go(true);
    return; }
  const id = h.id, here = id === S.zone, route = routeTo(S.zone, id), n = Object.values(MISSIONS).filter(m => m.zone === id).length, scoot = ownsRide();
  pop.innerHTML = `<h4>${esc(ZONES[id].name)}</h4><p>${here ? 'You are here.' : `${route.length - 1} road${route.length > 2 ? 's' : ''} away${route.length > 2 ? ` (via ${route.slice(1, -1).map(z => esc(ZONES[z].name)).join(', ')})` : ''} · ${n} mission${n > 1 ? 's' : ''}`}</p>${here ? '' : `<div class="acts"><button class="pri sm" id="mpAuto">${scoot ? 'Auto ride' : 'Auto walk'}</button><button class="ghost sm" id="mpDrive">${scoot ? "I'll ride" : "I'll walk"}</button><button class="ghost sm" id="mpGo">Travel now</button></div>`}`;
  pop.hidden = false; const cr = $('#bigmap .mapcard').getBoundingClientRect(); pop.style.left = clamp(e.clientX - cr.left - 100, 8, cr.width - 230) + 'px'; pop.style.top = clamp(e.clientY - cr.top + 14, 50, cr.height - 140) + 'px';
  const go = auto => { setNav(id); if (scoot && !RIDE.on) setRide(true); closeMap(); setAuto(auto); }, d = $('#mpDrive'); if (d) { d.onclick = () => go(false); $('#mpAuto').onclick = () => go(true); }
  const g = $('#mpGo'); if (g) g.onclick = () => { closeMap(); NAV.to = null; sfx.whoosh(); transition(ZONES[id].name, ZONES[id].sub, () => enterZone(id)); };
}
addEventListener('resize', () => { if (!$('#bigmap').hidden) drawBig(); });
function drawBig() {
  const Z = WORLD.Z, cv = $('#bigCv'), r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio);
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W2 = r.width, H2 = r.height; BMV.hit = [];
  if (BMV.view === 'sg') return drawSg(g, W2, H2);
  // opens close enough to read, centred on you, and always filled with map right to the edges
  const b = Z.bounds, bw = b[1] - b[0], bd = b[3] - b[2], P2 = MAP_PAD, fit = Math.min(W2 / bw, H2 / bd) * .94, fill = Math.max(W2 / (bw + P2 * 2), H2 / (bd + P2 * 2)), base = Math.max(fit, Math.min(fit * 1.6, Math.max(W2 / bw, H2 / bd)), fill);
  BMV.lo = Math.min(1, Math.max(fill, fit) / base); BMV.zoom = Math.max(BMV.zoom, BMV.lo); const sc = BMV.sc = base * BMV.zoom, hw = W2 / 2 / sc, hd = H2 / 2 / sc;
  const ex = clamp(hw - bw / 2, 8, P2), ez = clamp(hd - bd / 2, 8, P2); // just a strip of what lies past the edge, unless the screen needs more to be full
  BMV.cx = clamp(BMV.cx, b[0] - ex + hw, Math.max(b[0] - ex + hw, b[1] + ex - hw)); BMV.cz = clamp(BMV.cz, b[2] - ez + hd, Math.max(b[2] - ez + hd, b[3] + ez - hd));
  const ox = W2 / 2 - BMV.cx * sc, oz = H2 / 2 - BMV.cz * sc, tr = (x, z) => [ox + x * sc, oz + z * sc], wx = condAt();
  g.save(); g.translate(ox, oz); g.scale(sc, sc); const pic = drawPic(g, Z, 'map'); if (!pic) drawLayers(g, Z, sc); g.restore();
  if (pic && wx.ground > .3) { g.fillStyle = `rgba(244,248,255,${.42 * wx.ground})`; g.fillRect(0, 0, W2, H2); }              // a dusting of snow in winter
  if (pic && wx.night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#c0baf0'; g.fillRect(0, 0, W2, H2); g.globalCompositeOperation = 'source-over'; } // moonlight
  // places you can't walk to are washed out, so the area itself stands out
  { const [x0, y0] = tr(b[0], b[2]), [x1, y1] = tr(b[1], b[3]); g.fillStyle = 'rgba(255,240,247,.38)'; g.beginPath(); g.rect(0, 0, W2, H2); g.roundRect(x0, y0, x1 - x0, y1 - y0, 14); g.fill('evenodd'); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.5; g.setLineDash([9, 7]); g.lineCap = 'round'; g.beginPath(); g.roundRect(x0, y0, x1 - x0, y1 - y0, 14); g.stroke(); g.setLineDash([]); }
  g.save(); g.translate(ox, oz); g.scale(sc, sc); drawRoute(g, navRoute(), sc, performance.now() / 1000); g.restore();
  g.strokeStyle = '#fff'; g.fillStyle = '#a583f0'; g.lineWidth = 1.5; for (const n of Z.npcs) { const [x, y] = tr(n.av.g.position.x, n.av.g.position.z); g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.stroke(); }
  const pins = [], ng = navGate(), add = (x, z, o) => { const [sx, sy] = tr(x, z); pins.push({ x: sx, y: sy, ...o }); };
  for (const m of Z.missions) { const mm = MISSIONS[m.id], d = DIFF[mm.diff], won = S.ms[m.id]; add(m.x, m.z, { icon: won ? 'done' : 'lock', col: d.color, t: mm.name, sub: d.name + (won ? ' · escaped' : ''), pri: 0, pt: { x: m.x, z: m.z, name: mm.name } }); }
  for (const q of Z.gates || []) add(q.x, q.z, { icon: 'gate', col: q === ng ? '#ff9d1f' : '#5ab8f0', t: 'To ' + ZONES[q.to].name, pri: 1, id: q.to });
  // places you can be guided to: tap one for a route along the paths
  const SPOT = { vault: ['Wonder Vault', '#ffb400', 2], gacha: ['Kitty Gacha', '#ff5fa2', 3], fw: ['Fireworks', '#8a6ad8', 4], wish: ['Wishing fountain', '#4fb4ee', 4], snowman: ['Snowman', '#7fa8e8', 3], slide: ['Playground', '#5cc98a', 5], treat: ['Snack stall', '#ff8f6a', 6], fish: ['Shoot the Fish', '#2fa4e0', 2], kart: ['Kitty Kart', '#ff5c96', 2], coaster: ['Whisker Whoosh', '#a06cf0', 2], wheel: ['Kitty Wheel', '#ff6fa8', 1], koi: ['Koi river', '#ff8f4a', 4], ski: ['Kitty Ski', '#6f9cf0', 2] };
  for (const sp of Z.spots) { const k = SPOT[sp.kind]; if (!k || (sp.kind === 'snowman' && !(Z.snowman && Z.snowman.g && Z.snowman.g.visible))) continue; const nm = sp.nm ? sp.nm : sp.kind === 'treat' && sp.item ? 'Snack stall' : k[0]; add(sp.cx, sp.cz, { icon: sp.kind, col: k[1], t: nm, sub: sp.kind === 'ski' ? (wx.winter ? 'open now' : 'opens in snow') : undefined, pri: k[2], pt: { x: sp.x, z: sp.z, name: nm } }); }
  const [px, py] = tr(WP.pos.x, WP.pos.z);
  drawPins(g, pins, W2, H2, [[px - 13, py - 13, px + 13, py + 13], [W2 - 60, H2 - 112, W2, H2]]);
  for (const p of pins) BMV.hit.push({ x: p.px, y: p.py, r: 19, ...(p.pt ? { pt: p.pt } : { id: p.id }) });
  g.textAlign = 'center';
  for (const p of PEERS.values()) if (p.av && p.av.g.visible) { const [x, y] = tr(p.av.g.position.x, p.av.g.position.z), pt = inMyParty(p.u); g.fillStyle = pt ? '#ffb03a' : '#3fd17a'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke(); g.font = '800 11.5px Nunito,sans-serif'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeText(p.name, x, y - 10); g.fillStyle = '#2a7a4e'; g.fillText(p.name, x, y - 10); }
  if (NAV.pt) { const [x, y] = tr(NAV.pt.x, NAV.pt.z); g.strokeStyle = '#ff9d1f'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9 + 2 * Math.sin(performance.now() / 250), 0, 7); g.stroke(); }
  // you: a pink arrow in a soft halo
  { const pu = .5 + .5 * Math.sin(performance.now() / 300); g.fillStyle = `rgba(255,92,150,${.18 + .14 * pu})`; g.beginPath(); g.arc(px, py, 17 + pu * 4, 0, 7); g.fill(); g.save(); g.translate(px, py); g.rotate(-WP.yaw); g.fillStyle = '#ff3f86'; g.strokeStyle = '#fff'; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -12); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  $('#mapT').textContent = ZONES[S.zone].name;
}
// all of Singapore: the island, the places and the roads between them; your route glows gold
// little trees and hills dotted over the island (map units), clear of the places and roads
const SG_GREEN = [[14, 40], [19, 34], [23, 44], [28, 29], [31, 39], [36, 47], [39, 25], [42, 35], [45, 50], [47, 22], [64, 20], [69, 31], [72, 41], [78, 34], [92, 25], [97, 38], [55, 46], [50, 41], [76, 50], [33, 33], [26, 36], [98, 24], [66, 38], [113, 34]];
function drawSg(g, W2, H2) {
  // zoomed to where the places are on a phone, the whole island on a wide screen
  const sc = BMV.sc = Math.max(Math.min(W2 / 120, H2 / 75), Math.min(W2 / 74, H2 / 80)) * BMV.zoom, t = performance.now() / 1000;
  BMV.px = clamp(BMV.px, -45 * sc, 62 * sc); BMV.py = clamp(BMV.py, -28 * sc, 28 * sc);
  const cx = Math.max(60, Math.min(83, 122 - W2 / 2 / sc)), ox = W2 / 2 - cx * sc + BMV.px, oy = H2 / 2 - 36.2 * sc + BMV.py, tr = ([x, y]) => [ox + x * sc, oy + y * sc], snow = condAt().ground;
  const sea = g.createLinearGradient(0, 0, 0, H2); sea.addColorStop(0, '#a9dcf6'); sea.addColorStop(1, '#7cc3ee'); g.fillStyle = sea; g.fillRect(0, 0, W2, H2);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.8; g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const [x, y] = tr([(i * 37) % 170 - 25, (i * 23.7) % 120 - 22]), m = Math.sin(t + i) * 2; g.beginPath(); g.moveTo(x + m, y); g.quadraticCurveTo(x + m + 5, y - 4, x + m + 10, y); g.quadraticCurveTo(x + m + 15, y - 4, x + m + 20, y); g.stroke(); }
  // shallow water, beach, then grass
  g.save(); g.translate(ox, oy); g.scale(sc, sc); g.lineJoin = 'round';
  for (const [w, c] of [[9, 'rgba(214,243,255,.45)'], [5.5, 'rgba(224,248,255,.7)'], [2.6, '#ffe9bd']]) { g.strokeStyle = c; g.lineWidth = w; for (const i of [ISLAND, ISL2, ISL3, ISL4]) g.stroke(i); }
  g.fillStyle = snow > .3 ? '#eef5f4' : '#c3e8a6'; for (const i of [ISLAND, ISL2, ISL3, ISL4]) g.fill(i);
  g.clip(ISLAND); g.fillStyle = snow > .3 ? 'rgba(215,230,240,.7)' : 'rgba(160,214,130,.55)'; for (const [x, y, a, b2] of [[22, 40, 13, 8], [44, 32, 15, 9], [70, 22, 14, 6], [97, 34, 13, 8], [62, 47, 16, 6]]) { g.beginPath(); g.ellipse(x, y, a, b2, 0, 0, 7); g.fill(); }
  g.restore();
  g.lineWidth = 1.2; for (const [i, q] of SG_GREEN.entries()) { const [x, y] = tr(q), r2 = (1 + (i % 3) * .22) * Math.min(1.5 * sc, 11); g.fillStyle = '#a8764f'; g.fillRect(x - r2 * .16, y, r2 * .32, r2 * .9); g.fillStyle = snow > .3 ? '#f8fcff' : ['#86cf7c', '#6fc28a', '#ffb3d0', '#9bd66e'][i % 4]; g.strokeStyle = 'rgba(90,70,90,.35)'; g.beginPath(); g.arc(x, y - r2 * .3, r2 * .75, 0, 7); g.fill(); g.stroke(); }
  // boats out at sea
  for (const [x0, y0, c] of [[58, 66, '#ff8fb8'], [104, 58, '#ffd36a'], [30, 9, '#9b7af0'], [62, 4, '#5ab8f0'], [84, 68, '#7fd6a0']]) { const [x, y] = tr([x0 + Math.sin(t * .12 + x0) * 2, y0]); g.save(); g.translate(x, y + Math.sin(t * 1.6 + x0) * 1.2); g.strokeStyle = '#6e3b55'; g.lineWidth = 1.2; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -13); g.lineTo(8, -2); g.lineTo(0, -2); g.closePath(); g.fill(); g.stroke(); g.fillStyle = c; g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.lineTo(5, 5); g.lineTo(-6, 5); g.closePath(); g.fill(); g.stroke(); g.restore(); }
  const route = NAV.to ? routeTo(S.zone, NAV.to) : null, onRoute = (a, b) => route && route.some((z, i) => i && ((route[i - 1] === a && z === b) || (route[i - 1] === b && z === a)));
  for (const [a, b] of ROADS) { const [x0, y0] = tr(MAP[a]), [x1, y1] = tr(MAP[b]), mx = (x0 + x1) / 2 + (y1 - y0) * .12, my = (y0 + y1) / 2 - (x1 - x0) * .12, hot = onRoute(a, b);
    g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke();
    g.strokeStyle = hot ? '#ffa62e' : '#a59fc4'; g.lineWidth = 8; g.stroke(); g.setLineDash([6, 7]); g.lineDashOffset = hot ? -t * 18 : 0; g.strokeStyle = hot ? '#fff3c4' : '#f3eed8'; g.lineWidth = 1.8; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; const R2 = clamp(5.2 * sc, 21, 40), tags = [], placed = [], spots = Object.keys(ZONES).map(id => tr(MAP[id]));
  for (const [id, z] of Object.entries(ZONES).sort((a, b) => MAP[a[0]][1] - MAP[b[0]][1])) { const [x, y] = tr(MAP[id]), here = id === S.zone, dest = id === NAV.to, n = [...PEERS.values()].filter(p => p.z === id && !p.m).length, col = dest ? '#ffa62e' : here ? '#ff4f90' : '#ffb3d0';
    if (here) { g.fillStyle = `rgba(255,92,150,${.22 + .14 * Math.sin(t * 4)})`; g.beginPath(); g.arc(x, y, R2 + 8 + Math.sin(t * 4) * 3, 0, 7); g.fill(); }
    g.save(); g.shadowColor = 'rgba(70,30,60,.35)'; g.shadowBlur = 7; g.shadowOffsetY = 3; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, R2, 0, 7); g.fill(); g.restore();
    g.fillStyle = '#e2f5ff'; g.beginPath(); g.arc(x, y, R2 - 4, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 3.5; g.beginPath(); g.arc(x, y, R2 - 2.5, 0, 7); g.stroke();
    const im = landmark(id), k = R2 * 1.36; if (im) g.drawImage(im, x - k / 2, y - k / 2 - 1, k, k);
    const sub = here ? 'You are here' : dest ? 'Going here' : n ? `${n} player${n > 1 ? 's' : ''}` : ''; g.font = '800 12.5px Nunito,sans-serif'; const w1 = g.measureText(z.name).width; g.font = '800 10.5px Nunito,sans-serif'; const w = Math.max(w1, sub ? g.measureText(sub).width : 0) + 16, h = sub ? 32 : 20, lx0 = clamp(x, w / 2 + 4, W2 - w / 2 - 4);
    // the name goes under its badge, or above or beside it when a neighbour (or a neighbour's name) is in the way
    const clear = ([X, Y]) => Y > 2 && Y + h < H2 - 2 && X - w / 2 > 2 && X + w / 2 < W2 - 2 && !spots.some(([bx, by]) => (bx !== x || by !== y) && bx + R2 > X - w / 2 && bx - R2 < X + w / 2 && by + R2 > Y && by - R2 < Y + h) && !placed.some(q => q[0] < X + w / 2 && q[1] > X - w / 2 && q[2] < Y + h && q[3] > Y);
    const lo = [lx0, y + R2 + 4], [lx, ly] = [lo, [lx0, y - R2 - 4 - h], [x + R2 + 6 + w / 2, y - h / 2], [x - R2 - 6 - w / 2, y - h / 2]].find(clear) || lo; placed.push([lx - w / 2 - 2, lx + w / 2 + 2, ly - 2, ly + h + 2]);
    BMV.hit.push({ x, y, r: R2 + 6, id });
    tags.push(() => {
    g.save(); g.shadowColor = 'rgba(70,30,60,.3)'; g.shadowBlur = 4; g.shadowOffsetY = 1.5; g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.roundRect(lx - w / 2, ly, w, h, 10); g.fill(); g.restore();
    g.font = '800 12.5px Nunito,sans-serif'; g.fillStyle = '#5b3550'; g.fillText(z.name, lx, ly + 10.5); if (sub) { g.font = '800 10.5px Nunito,sans-serif'; g.fillStyle = here ? '#e0357a' : dest ? '#c26a00' : '#2a8a5a'; g.fillText(sub, lx, ly + 23.5); } }); }
  for (const f of tags) f();
  g.textBaseline = 'alphabetic';
  $('#mapT').textContent = NAV.to ? `Route to ${ZONES[NAV.to].name}` : 'Singapore · tap a place';
}

/* ================= notebook ================= */
const nb = $('#nb'), ta = $('#nbText'), ncv = $('#nbCv'), ncx = ncv.getContext('2d'); let nmode = 'write';
const page = () => S.pages[S.pg];
const stamp = ts => new Date(ts).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) + ', ' + new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
function meta() { const p = page(); $('#nbMeta').textContent = (p.text || p.draw ? 'last written ' : 'started ') + stamp(p.text || p.draw ? p.edited : p.made); $('#pgNo').textContent = `Page ${S.pg + 1} of ${S.pages.length}`; $('#pPrev').disabled = S.pg === 0; $('#pNext').disabled = S.pg === S.pages.length - 1; }
function nbLoad() { const p = page(); $('#nbTitle').value = p.title; ta.value = p.text; ta.style.color = p.ink; $$('[data-ink]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ink === p.ink)); meta(); sizeCv(); }
function sizeCv() { const r = ncv.getBoundingClientRect(), d = devicePixelRatio || 1; if (!r.width) return; ncv.width = Math.round(r.width * d); ncv.height = Math.round(r.height * d); paint(); }
function paint() { ncx.clearRect(0, 0, ncv.width, ncv.height); const src = page().draw, at = S.pg; if (!src) return; const im = new Image(); im.onload = () => { if (at === S.pg) ncx.drawImage(im, 0, 0, ncv.width, ncv.height); }; im.src = src; }
function touchP() { page().edited = Date.now(); save(); meta(); }
function nbOpen() { for (const k in keys) keys[k] = false; JOY.x = JOY.y = 0; freeLock(); nb.hidden = false; sfx.page(); nbLoad(); if (matchMedia('(hover:hover)').matches && nmode === 'write') ta.focus(); updLockMsg(); }
function nbClose() { nb.hidden = true; sfx.page(); cvEl.focus({ preventScroll: true }); updLockMsg(); }
function setMode(m) { nmode = m; $('#sheet').classList.toggle('draw', m === 'draw'); $('#mWrite').setAttribute('aria-pressed', m === 'write'); $('#mDraw').setAttribute('aria-pressed', m === 'draw'); ta.readOnly = m === 'draw'; }
function jot(t) { const p = page(); const base = p.text.replace(/\s+$/, ''); p.text = (base ? base + '\n' : '') + '• ' + t; touchP(); if (!nb.hidden) nbLoad(); const b = $('#nbBtn'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); sfx.page(); if (R) say("Scribbled that into my notebook."); }
$('#nbBtn').onclick = nbOpen; $('#nbClose').onclick = nbClose;
nb.addEventListener('click', e => { if (e.target === nb) nbClose(); });
ta.oninput = () => { page().text = ta.value; touchP(); };
$('#nbTitle').oninput = e => { page().title = e.target.value; touchP(); };
$('#mWrite').onclick = () => setMode('write'); $('#mDraw').onclick = () => setMode('draw');
$$('[data-ink]').forEach(b => b.onclick = () => { page().ink = b.dataset.ink; ta.style.color = b.dataset.ink; $$('[data-ink]').forEach(x => x.setAttribute('aria-pressed', x === b)); touchP(); });
$('#nbErase').onclick = () => { page().draw = ''; ncx.clearRect(0, 0, ncv.width, ncv.height); touchP(); };
$('#pPrev').onclick = () => { if (S.pg > 0) { S.pg--; save(); sfx.page(); nbLoad(); } };
$('#pNext').onclick = () => { if (S.pg < S.pages.length - 1) { S.pg++; save(); sfx.page(); nbLoad(); } };
$('#pNew').onclick = () => { S.pages.splice(S.pg + 1, 0, newPage()); S.pg++; save(); sfx.page(); nbLoad(); setMode('write'); ta.focus(); };
let delArm; $('#pDel').onclick = () => { const b = $('#pDel'); if (!delArm) { delArm = 1; b.textContent = 'Sure? Tap again'; setTimeout(() => { delArm = 0; b.textContent = 'Tear out'; }, 3000); return; } delArm = 0; b.textContent = 'Tear out'; if (S.pages.length === 1) S.pages = [newPage()]; else { S.pages.splice(S.pg, 1); S.pg = Math.max(0, S.pg - 1); } save(); nbLoad(); };
let pen = false; const npt = e => { const r = ncv.getBoundingClientRect(), d = ncv.width / r.width; return [(e.clientX - r.left) * d, (e.clientY - r.top) * d]; };
ncv.addEventListener('pointerdown', e => { if (nmode !== 'draw') return; pen = true; ncv.setPointerCapture(e.pointerId); ncx.strokeStyle = page().ink; ncx.lineWidth = 2.6 * (ncv.width / ncv.getBoundingClientRect().width); ncx.lineCap = ncx.lineJoin = 'round'; ncx.beginPath(); ncx.moveTo(...npt(e)); ncx.lineTo(...npt(e)); ncx.stroke(); });
ncv.addEventListener('pointermove', e => { if (!pen) return; ncx.lineTo(...npt(e)); ncx.stroke(); });
const nup = () => { if (!pen) return; pen = false; page().draw = ncv.toDataURL(); touchP(); }; ncv.addEventListener('pointerup', nup); ncv.addEventListener('pointercancel', nup);
new ResizeObserver(() => { if (!nb.hidden) sizeCv(); }).observe(ncv);
// sound starts at the very first touch, click or key anywhere (phones don't allow it before that)
for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(ev, unlockAudio, { capture: true, passive: true });

/* ================= main loop ================= */
let last = performance.now();
let lobbyT = 0;
// getting a new scene ready without freezing: the graphics programs are made side by side in the background, then the pictures go
// to the graphics chip a few at a time. While HOLD is on nothing is drawn (the curtain is down)
let HOLD = false; const nap = ms => new Promise(r => setTimeout(r, ms));
async function warmUp(sc, ms) {
  const end = performance.now() + ms, left = () => Math.max(0, end - performance.now());
  try { await Promise.race([renderer.compileAsync(sc, camera), nap(ms)]); } catch (e) { console.error(e); }
  const tx = new Set(); sc.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k] && m[k].isTexture && !m[k].isRenderTargetTexture && m[k].image && m[k].image.complete !== false) tx.add(m[k]); });
  let t0 = performance.now(); for (const t of tx) { if (!left()) break; try { renderer.initTexture(t); } catch (e) { } if (performance.now() - t0 > 12) { await nap(8); t0 = performance.now(); } }
}
function frame(now) {
  if (NAV.auto && MODE !== 'world') setAuto(false);
  requestAnimationFrame(frame); if (HOLD) { last = now; PACE.pause(1); return; }
  const last0 = last, dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  FADEU.uFade.value = 0;
  if (MODE === 'world') { updateWorld(dt, t); updatePeers(dt); miniT += dt; if (miniT > .1) { miniT = 0; drawMini(); } lodT += dt; if (lodT > .25) { lodT = 0; lodTick(); if (WORLD.Z) thinCasters(WORLD.Z, WP.pos); } }
  else if (MODE === 'room') updateRoom(dt, t);
  else if (MODE === 'mini') { MINI.update(t); if (MINI.town()) { townTick(dt, t); updateFireworks(dt); shadeTick(dt, now); } mpPush(); }
  const covered = !playing && !$('#start').hidden && ++WARM > 6; if (!covered && playing) WARM = 0;
  if (MODE !== 'none' && !GL_LOST && !overlayOpen()) { PACE.tick((now - last0) / 1000); fpsShow(now); } lookTick(dt);
  MINI.tick();
  if (CST && inTown()) CST.tick(dt);
  if (covered) PACE.pause(1); else if (MODE === 'world') { updateFireworks(dt); shadeTick(dt, now); watchSpeed((now - last0) / 1000, WORLD.Z); }
  updateFx(dt);
  updateLabels(t);
  if (MODE === 'world' && playing) mpPush(false);
  lobbyT += dt; if (lobbyT > 1) { lobbyT = 0; lobbyPush(); layoutHud(); }
  if (MODE !== 'none' && !GL_LOST && !covered && !GCH.show && !vaultOpen()) { render(); if (PH) PH.tick(); if (TOPBAR) TOPBAR.tick(now); } else if (TOPBAR) TOPBAR.cover(); // the gacha show and the Wonder Vault cover the whole screen
}

// kitties nearby and their scooters: shadows from the street lamps, and right under their paws and wheels
const SHW = [];
function shadeTick(dt, now) {
  const Z = WORLD.Z; if (!Z || !renderer) return; if (GL_LOST || GCH.show || vaultOpen()) return; if (MODE === 'mini') { if (MINI.town() && !FW.shows.length) kartLight(Z, FW.light, (SUNP.x * 2 + camera.position.x) / 3, SUNP.y + 4.6, (SUNP.z * 2 + camera.position.z) / 3, dt); return; } SHW.length = 0;
  if (WP.av && WP.av.g.visible) SHW.push({ g: WP.av.g, ride: RIDE.on && RIDE.sc ? RIDE.sc.g : null, me: true });
  for (const o of PEERS.values()) if (o.av && o.av.g.visible) SHW.push({ g: o.av.g, ride: o.rd && o.sc ? o.sc.g : null });
  for (const n of Z.npcs) if (n.av && n.av.g.parent) SHW.push({ g: n.av.g, ride: null });
  updateShadows(renderer, scene, camera, Z, SHW, FW.shows.length ? null : FW.light, now, dt);
}

// Wonder Vault effect trails (hearts, sparkles...) for everyone nearby, then the particle sim
function updateFx(dt) {
  if (!PS.soft) return; const w = MODE === 'world';
  if (MODE === 'mini') { const h = renderer.domElement.height; PS.soft.points.visible = PS.add.points.visible = true; PS.soft.setScale(camera, h); PS.add.setScale(camera, h); PS.soft.update(dt); PS.add.update(dt); return; }
  PS.soft.points.visible = PS.add.points.visible = w; if (!w) return;
  const cx = camera.position.x, cz = camera.position.z, near = av => av && av.g.visible && av.fx && av.fx.length && Math.hypot(av.g.position.x - cx, av.g.position.z - cz) < 45;
  if (playing && near(WP.av)) trail(WP.av, PS.soft, PS.add, dt);
  for (const o of PEERS.values()) if (near(o.av)) trail(o.av, PS.soft, PS.add, dt);
  const Z = WORLD.Z; if (Z) { for (const n of Z.npcs) if (near(n.av)) trail(n.av, PS.soft, PS.add, dt); for (const m of Z.showroom || []) if (near(m)) trail(m, PS.soft, PS.add, dt, m.g.scale.x); }
  const h = renderer.domElement.height; PS.soft.setScale(camera, h); PS.add.setScale(camera, h);
  PS.soft.update(dt); PS.add.update(dt);
}

/* ================= Shoot the Fish, Kitty Kart and Kitty Ski ================= */
const MINI = initMini({
  $, S: () => S, uid: netId, kartTime, name: () => netName(), look: () => myLook(), safe: safeStr, tab: TAB, online: linked, winter: () => condAt().winter, save: () => save(), coin: () => coinSvg(), addFish: n => addFish(n), toast, modal, closeModal, transition, busy: () => overlayOpen(),
  WP, PS, joy: JOY, keys, touch: TOUCH, calm: RM, canvas: cvEl, el: $('#game'), q: () => S.q, get scene() { return scene; }, get camera() { return camera; }, signIn: () => canBind() ? bindEmail('up') : openBind('settings'), dm: (u, m) => SOC.lobby && SOC.lobby.dm(u, m), travel: raceTravel,
  track: () => WORLD.Z && WORLD.Z.track, coaster: () => WORLD.Z && WORLD.Z.coaster, riders, myKey: () => netId() ? netId().slice(0, 13) + '-' + TAB : 'me', sun: (x, y, z) => { if (WORLD.Z) { camera.updateMatrixWorld(); sunFollow(WORLD.Z, SUNP.set(x, y, z), camera); } },
  fog: f => { scene.fog = new THREE.Fog(...f); },
  // a course that isn't on screen yet: the same light, fog and reflections as in the race, so what is prepared here fits there
  async warm(C) { const s = new THREE.Scene(); s.environment = ENV; s.fog = new THREE.Fog(...C.fog); C.sun.castShadow = !shadowState.lite; s.add(C.group, new THREE.PointLight('#ffffff', 0, 220, 1.3)); await warmUp(s, 8000); if (C.group.parent === s) s.remove(C.group); },
  async ready() { HOLD = true; try { await warmUp(scene, 8000); } finally { HOLD = false; } $('#fade').dataset.quick = 1; let n = 0, l = performance.now(); const e = l + 2500; while (n < 3 && l < e) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); n = t - l < 90 ? n + 1 : 0; l = t; } },
  // who can be invited: friends, party members and anyone in this area, as long as they are online
  friends() { const m = new Map(), me = netId(), put = (id, name) => { const o = id && id !== me && !m.has(id) && onlineOf(id); if (o) m.set(id, { id, name: safeStr(name, 16) || 'Kitty', where: where(o) }); }; for (const p of SOC.members) put(p.u, p.n); for (const f of SOC.friends) if (f.status === 'accepted') put(f.uid, f.ign); for (const o of PEERS.values()) if (o.z === S.zone) put(o.u, o.name); return [...m.values()]; },
  // the city makes room for the game
  stage(k) {
    if (k === 'kart' || k === 'coaster') { // the track is part of the map: everything stays, only your own kitty climbs into a kart
      if (MODE === 'world') { if (WP.sit) { WP.sit.who = null; WP.sit = null; } WP.unsit = null; dropTreat(); clearLabels(); clearSnowballs(); } if (WP.av) WP.av.g.visible = false; if (RIDE.sc) RIDE.sc.g.visible = false; hideShadows();
      MODE = 'mini'; showHud(); for (const q in keys) keys[q] = false; JOY.x = JOY.y = 0; if (document.activeElement && document.activeElement !== cvEl) document.activeElement.blur(); cvEl.focus({ preventScroll: true }); lobbyPush(); return; // (the others are told in the next frame, when the kart is there)
    }
    if (WP.sit) { WP.sit.who = null; WP.sit = null; } WP.unsit = null; dropTreat(); if (WORLD.Z) { cullRestore(); scene.remove(WORLD.Z.group); } if (WP.av) WP.av.g.visible = false; clearLabels(); hidePeers(); PS.soft.clear(); PS.add.clear(); FW.shows = []; if (FW.light) FW.light.intensity = 0;
    const fish = k === 'fish'; scene.background = fish ? new THREE.Color('#ffe9f3') : null; scene.fog = null; scene.environment = ENV; scene.environmentIntensity = .35;
    renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = fish ? .95 : .86; // (the same way of mixing colours as in the city, so the phone can use the programs it already has)
    camera.near = .2; camera.far = 1000; camera.updateProjectionMatrix();
    MODE = 'mini'; clearSnowballs(); wxSnd = ''; setWeather(0, k === 'ski' ? .45 : 0); stopAmb(); showHud(); for (const q in keys) keys[q] = false; JOY.x = JOY.y = 0; if (document.activeElement && document.activeElement !== cvEl) document.activeElement.blur(); cvEl.focus({ preventScroll: true }); mpPush(true); lobbyPush();
  },
  // back to the map: it is still there, exactly as you left it
  goBack(z, at, kill, done) {
    transition(ZONES[z].name, ZONES[z].sub, () => { kill(); const Z = WORLD.Z; if (S.zone !== z || !Z || Z.id !== z) { enterZone(z, at); lobbyPush(); setTimeout(done, 950); return; }
      if (!Z.group.parent) { scene.add(Z.group); scene.background = null; scene.environment = skyEnv(Z.night ? 'night' : 'day') || ENV; scene.environmentIntensity = Z.night ? .3 : .4; scene.fog = Z.fogObj; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = Z.night ? .95 : .85; wxKey = wxSnd = ''; clearPeers(); if (!WP.av.g.parent) scene.add(WP.av.g); startAmb(ZONES[z].amb); }
      if (at) { WP.pos.set(at[0], 0, at[1]); WP.yaw = at[2]; WP.ry = at[2] + PI; } WP.vy = WP.y = 0; WP.camD = 0; camera.near = .25; camera.far = 1000; camera.fov = worldFov(); camera.updateProjectionMatrix(); MODE = 'world'; WP.av.g.visible = true; if (RIDE.on && RIDE.sc) RIDE.sc.g.visible = true; PS.soft.clear(); PS.add.clear(); showHud(); mpPush(true); lobbyPush(); setTimeout(done, 950); }); }
}), SUNP = new V3();

/* ================= boot ================= */
// The start screen comes first and the city is built behind it. A tap on Play before the city is there waits for it (READY), then goes on by itself.
let READY = false, TAP = null, WARM = 0, cityUp; const CITY = new Promise(r => { cityUp = r; });
const EARLY_OK = '#haveAcc,#fGift,#backB,#tabIn,#tabUp,#aShow'; // these need no city
for (const ev of ['click', 'submit']) $('#start').addEventListener(ev, e => {
  if (READY) return; const b = ev === 'submit' ? $('#aGo') : e.target.closest('button'); if (!b || b.matches(EARLY_OK)) return;
  e.preventDefault(); e.stopPropagation(); if (TAP) TAP.classList.remove('busy'); TAP = b; b.classList.add('busy'); if (b.id === 'playNow') b.lastElementChild.textContent = 'Opening the city…';
}, true);
function cityReady() { READY = true; cityUp(); const b = TAP; TAP = null; if (b) { b.classList.remove('busy'); if (b.id === 'playNow') firstScreen(); if (b.isConnected && b.offsetParent) b.click(); } }
// the first pictures of the city, made behind the start screen in small bites so its buttons keep answering: programs, textures, then each kind of thing drawn once
async function cityWarm() {
  const seen = new Set(), list = [], all = [], gl = renderer.getContext(), t0 = performance.now(), late = () => performance.now() - t0 > 12000;
  scene.traverseVisible(o => { if (!o.material) return; all.push(o); let nw = false; for (const x of [].concat(o.material)) { const k = x.uuid + !!o.receiveShadow + !!o.isInstancedMesh + !!o.isSkinnedMesh; if (!seen.has(k)) { seen.add(k); nw = true; } } if (nw) list.push(o); });
  const part = l => ({ traverse: f => l.forEach(f), traverseVisible: f => l.forEach(o => { if (!o.isLight) f(o); }) });
  if (gl.getExtension('KHR_parallel_shader_compile')) await Promise.race([renderer.compileAsync(part(list), camera, scene), nap(4000)]); // all at once, side by side
  else { let had = 0; for (let i = 0; i < list.length && !late(); i += 6) { renderer.compile(part(list.slice(i, i + 6)), camera, scene); const p = renderer.info.programs; if (p.length > had) { for (; had < p.length; had++) p[had].getUniforms(); await nap(0); } } }
  const mask = all.map(o => o.layers.mask); let n = 8;
  renderer.setScissor(0, 0, 4, 4); renderer.setScissorTest(true); // (only a dot is painted: this is about the first use of each thing)
  try {
  for (let i = 0; i < list.length && !late();) {
    const now = new Set(list.slice(i, i + n)), t = performance.now(); i += n; if (GL_LOST) return;
    all.forEach((o, k) => { o.layers.mask = now.has(o) ? mask[k] : 0; }); const fc = [...now].map(o => o.frustumCulled); now.forEach(o => { o.frustumCulled = false; });
    try { render(); } finally { all.forEach((o, k) => { o.layers.mask = mask[k]; }); let q = 0; now.forEach(o => { o.frustumCulled = fc[q++]; }); }
    n = performance.now() - t > 25 ? Math.max(2, n >> 1) : Math.min(40, n + 6); await nap(0);
  }
  } finally { renderer.setScissorTest(false); }
}
const nextPaint = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
async function boot() {
  $('#load').hidden = true; showStart(); if (NETCFG) mpInit(); preloadArt(); await nextPaint();
  // signs are painted once, so the fonts must be here first. The font list itself loads late (media=print), and asking before it arrives finds nothing
  try { const fl = document.querySelector('link[rel=stylesheet][href*="fonts.googleapis"]'), t0 = Date.now(); while (fl && fl.media === 'print' && Date.now() - t0 < 3500) await new Promise(r => setTimeout(r, 40)); } catch (e) { }
  try { await Promise.race([Promise.all(['700 40px Caveat', '600 40px Caveat', '40px "Special Elite"', '700 40px Fredoka', '600 40px Fredoka', '800 20px Nunito'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  CTX.DOT = softTex(64, [[0, 255, 255, 255, 1], [.4, 255, 255, 255, .4], [1, 255, 255, 255, 0]]);
  initGL();
  if (glOK) { await nextPaint(); enterZone(S.zone); await nextPaint(); }
  if (!glOK) { $('#start').hidden = false; $('#playB').disabled = true; $('.sc>p').textContent = "This browser couldn't start 3D graphics, so the city can't open here. Try a recent Chrome, Edge, Safari or Firefox."; cityReady(); if (!NETCFG) mpInit(); return; }
  // let the phone prepare all its drawing programs side by side, while the start screen stays quick to the touch
  // the light of the sky first: when it came later, every drawing program was made a second time
  await Promise.race([skiesIn(), new Promise(r => setTimeout(r, 2500))]); { const ph = condAt().phase; scene.environment = skyEnv(ph === 'night' ? 'night' : ph === 'day' ? 'day' : 'sunset') || scene.environment; }
  try { await cityWarm(); } catch (e) { console.error(e); }
  TOPBAR = makeTopbar(renderer); requestAnimationFrame(frame); await nextPaint(); await nextPaint();
  cityReady(); if (!NETCFG) mpInit();
}
boot();

/* ================= sand castles and photo mode ================= */
CST = initCastles({ Z: () => WORLD.Z, zone: () => S.zone, town: inTown, ok: () => MODE === 'world' && playing && !WP.sit && !RIDE.on && !WP.slideA, now: rideNow, sit: () => condAt(), me: () => [WP.pos.x, WP.pos.z, WP.ry], face: a => { WP.ry = a; }, blocked: blockedW, sfx: k => sfx[k] && sfx[k](), toast: (m, ms = 4500) => toast(m, [], ms), modal, close: closeModal, each: (q, f) => $$('#mdBody ' + q).forEach(f), push: () => mpPush(true), burst: (x, y, z) => { if (PS.add && !RM) miniBurst(x, y, z, 30); },
  puff: (x, z, n) => { if (PS.soft) (condAt().ground > .35 ? snowPuff : sandPuff)(x, z, n); }, people: () => [...PEERS.values()].filter(o => o.z === S.zone && !o.m).map(o => o.tgt).concat(WORLD.Z.npcs.map(n => n.av.g.position)) });
// hearts float up from a kitty that blows kisses
function loveFx(av, dt) { if (!PS.add || RM || Math.random() > dt * 3.2) return; const g = av.g.position, r = av.g.rotation.y, a = r + (Math.random() - .5) * 2.4; PS.soft.emit({ x: g.x + Math.sin(a) * .62, y: g.y + 1.15 + Math.random() * .35, z: g.z + Math.cos(a) * .62, vx: Math.sin(a) * .22, vy: .55 + Math.random() * .3, vz: Math.cos(a) * .22, g: -.05, drag: .4, life: 1.5 + Math.random() * .6, size: .15 + Math.random() * .1, color: Math.random() < .5 ? [1, .42, .66] : [1, .62, .78], tile: PT_.heart }); }
// the photo camera: 'me' circles round your kitty, 'view' looks out through its eyes
function photoCam(tgt, dir, dt) {
  const P = PH, av = WP.av, fe = !!(WP.sit && WP.sit.fe), g = av.g.position, tall = innerHeight > innerWidth, view = P.mode === 'view'; av.g.visible = !view; if (RIDE.sc) RIDE.sc.g.visible = RIDE.on && !view; let fov;
  if (view) { fov = 2 * Math.atan(Math.tan(worldFov() * PI / 360) / P.zoom) * 180 / PI; if (!fe) { camera.position.set(tgt.x, g.y + (WP.sit ? 1.15 : 1.5), tgt.z); camera.lookAt(camera.position.x - dir.x, camera.position.y - dir.y, camera.position.z - dir.z); } }
  else { fov = tall ? 56 : 46; SV.set(g.x, g.y + (WP.sit ? .8 : P.pose === 'sit' ? .72 : 1), g.z);
    { let x = 0, z = 0, n = 1; if (!fe) for (const o of PEERS.values()) if (o.av && o.av.g.visible && !o.fe) { const q = o.av.g.position, dx = q.x - g.x, dz = q.z - g.z; if (Math.hypot(dx, dz) < 3.2) { x += dx; z += dz; n++; } } const k = P.fresh || !P.mid ? 1 : Math.min(1, dt * 4); P.mid = P.mid || [0, 0]; P.mid[0] += (x / n - P.mid[0]) * k; P.mid[1] += (z / n - P.mid[1]) * k; SV.x += P.mid[0]; SV.z += P.mid[1]; } // friends standing close: everybody in the middle of the picture
    let want = P.dist, low = g.y - (WP.sit ? .3 : 0) + .22; if (dir.y < -.02) want = Math.min(want, Math.max(1.2, (SV.y - low) / -dir.y));
    if (!fe) { camRay.set(SV, dir); camRay.far = want + .3; const h = camRay.intersectObjects(WORLD.Z.camBlock, false)[0]; if (h) want = Math.max(1.1, Math.min(want, h.distance - .3)); } P.d = P.fresh || !(P.d > 0) ? want : P.d + (want - P.d) * Math.min(1, dt * 10); P.fresh = false; camera.position.copy(SV).addScaledVector(dir, P.d); camera.lookAt(SV);
    if (P.face && !WP.sit) WP.ry += angN(WP.yaw - WP.ry) * Math.min(1, dt * 8); }
  if (Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  clearLens(view ? null : g);
}
// nobody stands right in front of the lens: townsfolk walking by step out of the picture for a moment (a friend only when the camera is inside them, see updatePeers)
const lensHit = (p, r) => Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < r && camera.position.y < p.y + 2.2;
function clearLens(g) {
  const c = camera.position;
  for (const n of WORLD.Z.npcs) { const p = n.av.g.position; let bad = lensHit(p, 1.5); if (!bad && g) { const dx = g.x - c.x, dz = g.z - c.z, l = Math.hypot(dx, dz) || 1, k = ((p.x - c.x) * dx + (p.z - c.z) * dz) / l; bad = k > 0 && k < l - .5 && Math.abs((p.x - c.x) * dz - (p.z - c.z) * dx) / l < .75; } n.lens = bad; n.av.g.visible = !bad; }
}
// one picture at full sharpness, whatever quality the game runs at
function photoGrab() {
  const w = innerWidth, h = innerHeight, max = Math.min(renderer.capabilities.maxTextureSize, TOUCH ? 2300 : 2560), pr = Math.max(renderer.getPixelRatio(), Math.min(max / Math.max(w, h), 4)), out = document.createElement('canvas'), fov = camera.fov, sc = () => { const y = renderer.domElement.height; PS.soft.setScale(camera, y); PS.add.setScale(camera, y); };
  try { renderer.setPixelRatio(pr); renderer.setSize(w, h, false); sc(); render(); const c = renderer.domElement; out.width = c.width; out.height = c.height; out.getContext('2d').drawImage(c, 0, 0); } finally { resize.z = null; resize(); camera.fov = fov; camera.updateProjectionMatrix(); sc(); render(); }
  return out.width > 1 ? out : null;
}
PH = initPhoto({ $, seated: () => !!WP.sit, can: () => MODE === 'world' && playing && !overlayOpen() && !WP.slideA && !SG && !!WP.av && !WP.whT, place: () => ZONES[S.zone].name, sfx: k => sfx[k] && sfx[k](), audio: audioInit, toast: (m, ms = 4500) => toast(m, [], ms), push: () => mpPush(true), grab: photoGrab,
  enter(P) { freeLock(); for (const k in keys) keys[k] = false; JOY.x = JOY.y = 0; if (document.activeElement) document.activeElement.blur(); P.old = [WP.yaw, WP.pitch, WP.whV]; P.fresh = true; if (innerHeight > innerWidth) P.dist = 4.2; if (WP.sit && WP.sit.fe) { WP.whV = true; P.dist = 5.2; WP.yaw = WP.av.g.rotation.y; } else if (WP.sit) { WP.yaw = WP.ry + .35; } WP.pitch = .16; CTX.photo = true; promptKey = '-'; $('#prompt').hidden = true; $('#setp').hidden = true; },
  leave(P) { CTX.photo = false; if (WORLD.Z) for (const n of WORLD.Z.npcs) if (n.lens) { n.lens = false; n.av.g.visible = true; } if (WP.av) WP.av.g.visible = MODE === 'world' && playing; if (RIDE.sc) RIDE.sc.g.visible = RIDE.on; WP.yaw = P.mode === 'me' ? P.old[0] : WP.yaw; WP.pitch = P.old[1]; WP.whV = P.old[2]; WP.camD = 0; if (MODE === 'world') { camera.fov = worldFov(); camera.updateProjectionMatrix(); } promptKey = '-'; cvEl.focus({ preventScroll: true }); layoutHud(); },
  view(m) { if (WP.sit && WP.sit.fe) WP.whV = m === 'me'; WP.yaw += PI; WP.pitch = m === 'me' ? .16 : .02; if (m === 'me') WP.yaw = angN(WP.yaw); },
  look(dx, dy, P) { const k = .0052 * S.sens / (P.mode === 'view' ? P.zoom : 1); WP.yaw -= dx * k; WP.pitch = clamp(WP.pitch + dy * k, P.mode === 'view' ? -1.25 : -.4, 1.2); } });

// test hooks (harmless in play)
window.__lockedIn = { get ROOM_() { return ROOM; }, peers_: l => peersChanged(l), openPlayer, openDelete, openBlocked, openReport, PLAY, get PH() { return PH; }, get CST() { return CST; }, WPx: () => WP, ensureParty, acceptParty, partyStart, MEM, GZ, CU, sfx, PUZZLES, buildMissionRoom, roomsFor, memRooms, memSong: () => A.want, walkStep, itemThumb, shadowState, trackState, blockedW, openShop, openGacha, gachaDraw, sellSpare, V3, get camera() { return camera; }, get renderer() { return renderer; }, trackSeek, MINI, eatTreat, getTreat, PEERS_: PEERS, SOC_: SOC, onDM_: onDM, openDaily, claimDaily, openEarly, earlyDue, earlyWin, openBind, shareDone, canShare, wearAll, expireTemps, openBag: () => openPocket(), _party: () => partyBar(), _spots: (mid, idx, seed) => { const R0 = R; R = buildMissionRoom(mid, idx, seed, {}); const old = [0, .9, -.9, 1.8].map(o => blocked(R.spawn.x + o, R.spawn.z)), nw = spawnSpots(4), f = freeFloor(), out = { old, now: nw.map(p => blocked(p[0], p[1])), at: nw.map(p => +Math.hypot(p[0] - R.spawn.x, p[1] - R.spawn.z).toFixed(1)), floor: f.length }; dispose(R.group); R = R0; CTX.R = R; return out; }, _build: (mid, idx, seed, cond, rot, see) => { const r = buildMissionRoom(mid, idx, seed, { ...(cond ? { cond } : {}), ...(rot ? { rot } : {}) }); const out = see ? see(r) : r.steps.map(s => s.res.mod + ":" + s.res.kind + ":" + s.res.ans); dispose(r.group); CTX.R = R; return out; }, MISSIONS, enterZone, openMission, startMission, act, drop, equip, hint, worldAct, newQuest, openPocket, sitOn, standUp, condAt, get calls() { return renderer.info.render.calls; }, get R() { return R; }, get MS() { return MS; }, finishMission, get Z() { return WORLD.Z; }, get MODE() { return MODE; }, PL, WP, S: () => S, SB, throwSnowball, PEERS, RIDE, setRide, NAV, setNav, setAuto, navRoute, AUTO, owns, openMyGifts, tryInteract: id => { const it = R && R.inter.find(x => x.id === id); if (it) tryInteract(it); return !!it; }, play: () => $('#playB').click(), backToWorld, SOC, PAV, openMap, BMV };
