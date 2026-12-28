// Music + sound effects. Each place in the world (and the Wonder Vault) plays its own song from music/*.mp3,
// looped with a smooth crossfade; escape rooms and sound effects are synthesised with Web Audio.
export const A = { ctx: null, song: null, want: null, step: 0, next: 0, amb: [], vol: { music: .55, sfx: .8 }, muted: false, heat: .3 };
const PI = Math.PI;
const mf = n => 440 * 2 ** ((n - 69) / 12);

export function audioInit() {
  if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  try { A.ctx = new C(); } catch (e) { return; }
  const c = A.ctx;
  A.master = c.createGain(); A.master.connect(c.destination);
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.connect(A.master);
  A.mus = c.createGain(); A.fx = c.createGain(); A.ambG = c.createGain();
  A.mus.connect(comp); A.fx.connect(comp); A.ambG.connect(comp);
  const len = c.sampleRate * 2.6 | 0, ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
  A.rev = c.createConvolver(); A.rev.buffer = ir; A.rev.connect(comp);
  A.sendM = c.createGain(); A.sendM.gain.value = .32; A.mus.connect(A.sendM); A.sendM.connect(A.rev);
  A.sendF = c.createGain(); A.sendF.gain.value = .14; A.fx.connect(A.sendF); A.sendF.connect(A.rev);
  const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  A.noise = nb;
  setVol();
  setInterval(tick, 25);
  A.trk = c.createGain(); A.trk.connect(comp); setVol();
  document.addEventListener('visibilitychange', () => { if (!A.ctx) return; if (document.hidden) { A.ctx.suspend(); for (const d of TR.decks) d.el.pause(); } else { A.ctx.resume(); trackKick(); } });
  if (A.want) playSong(A.want);
}
// Phones only let a page make sound after a touch: every touch / click / key resumes audio and (re)starts the song.
export function unlockAudio() { audioInit(); if (!A.ctx) return; if (A.ctx.state !== 'running') A.ctx.resume().catch(() => { }); trackKick(true); }

/* ---------- songs from files, looped with a crossfade ---------- */
const TRACKS = { gardens: 'music/gardens.mp3', punggol: 'music/punggol.mp3', amk: 'music/amk.mp3', ecp: 'music/ecp.mp3', changi: 'music/changi.mp3', poppiloo: 'music/poppiloo.mp3', vault: 'music/vault.mp3' };
const XF = 3.2;      // the songs fade out over their last ~3 s: the next pass starts there and they overlap
const TR = { decks: [], cur: null, name: null, failed: {} };
function deck() {
  const el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous'; el.setAttribute('playsinline', '');
  const d = { el, g: null, busy: false };
  try { const src = A.ctx.createMediaElementSource(el); d.g = A.ctx.createGain(); d.g.gain.value = 0; src.connect(d.g); d.g.connect(A.trk); } catch (e) { d.g = null; }
  el.addEventListener('error', () => { if (TR.cur === d && TR.name) { TR.failed[TR.name] = 1; const n = TR.name; TR.name = null; TR.cur = null; A.song = null; playSong(n); } });
  return d;
}
function decks() { if (!TR.decks.length) TR.decks = [deck(), deck()]; return TR.decks; }
function ramp(d, to, sec) { const t = A.ctx.currentTime; if (d.g) { d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(d.g.gain.value, t); d.g.gain.linearRampToValueAtTime(to, t + sec); } else d.el.volume = to; }
function startDeck(d, url, fadeIn) {
  if (d.el.getAttribute('src') !== url) d.el.src = url;
  try { d.el.currentTime = 0; } catch (e) { }
  d.busy = true; if (d.g) { d.g.gain.cancelScheduledValues(A.ctx.currentTime); d.g.gain.setValueAtTime(0, A.ctx.currentTime); }
  const p = d.el.play(); if (p && p.catch) p.catch(() => { }); ramp(d, 1, fadeIn);
}
function stopDeck(d, sec) { if (!d || !d.busy) return; ramp(d, 0, sec); d.busy = false; clearTimeout(d.st); d.st = setTimeout(() => { if (!d.busy) d.el.pause(); }, sec * 1000 + 80); }
function playTrack(name) {
  if (TR.name === name && TR.cur) return trackKick();
  const [a, b] = decks(), next = TR.cur === a ? b : a, old = TR.cur;
  TR.name = name; TR.cur = next; clearTimeout(next.st);
  startDeck(next, TRACKS[name], old ? 1.2 : 1.8); if (old) stopDeck(old, 1.4);
}
function stopTrack(sec = 1.2) { if (TR.cur) stopDeck(TR.cur, sec); TR.cur = null; TR.name = null; }
// keep it going: a blocked play() is retried on the next touch, and near the end the next pass starts underneath
function trackKick(gesture) {
  if (!TR.cur) return; const d = TR.cur;
  if (d.el.paused && A.ctx && (gesture || A.ctx.state === 'running')) { const p = d.el.play(); if (p && p.catch) p.catch(() => { }); }
  if (gesture) for (const o of TR.decks) if (o !== d && !o.busy && o.el.getAttribute('src')) { const q = o.el.play(); if (q && q.then) q.then(() => { if (!o.busy) o.el.pause(); }, () => { }); } // unlock the spare deck too
}
// for tests: what the song player is doing
export function trackState() { return { name: TR.name, decks: TR.decks.map(d => ({ src: d.el.getAttribute('src'), t: +d.el.currentTime.toFixed(2), dur: +(d.el.duration || 0).toFixed(1), paused: d.el.paused, busy: d.busy, g: d.g ? +d.g.gain.value.toFixed(2) : null, cur: d === TR.cur })), ctx: A.ctx && A.ctx.state, failed: Object.keys(TR.failed) }; }
export function trackSeek(sec) { if (TR.cur && TR.cur.el.duration) TR.cur.el.currentTime = TR.cur.el.duration - sec; }
function trackTick() {
  const d = TR.cur; if (!d || !d.el.duration || !isFinite(d.el.duration) || d.el.paused) return;
  const sp = TR.decks[0] === d ? TR.decks[1] : TR.decks[0], url = TRACKS[TR.name];
  if (!sp.busy && sp.el.getAttribute('src') !== url && d.el.currentTime >= d.el.duration - XF - 25) { sp.el.src = url; sp.el.load(); } // fetch the next pass early
  if (d.el.currentTime >= d.el.duration - XF) { const [a, b] = TR.decks, nx = d === a ? b : a; TR.cur = nx; clearTimeout(nx.st); startDeck(nx, TRACKS[TR.name], .9); stopDeck(d, XF); }
}

export function setVol() {
  if (!A.ctx) return;
  const t = A.ctx.currentTime;
  A.master.gain.setTargetAtTime(A.muted ? 0 : 1, t, .05);
  A.mus.gain.setTargetAtTime(A.vol.music * .75, t, .1);
  if (A.trk) A.trk.gain.setTargetAtTime(A.vol.music * .62, t, .1); // the song files are mastered loud: sit them under the game sounds
  A.ambG.gain.setTargetAtTime(A.vol.sfx * .8, t, .1);
  A.fx.gain.setTargetAtTime(A.vol.sfx, t, .05);
}

function tone(t, f, d, o = {}) {
  const { type = 'sine', g = .15, a = .005, r = .25, lp = 0, q = .7, det = 0, out = A.mus, pluck = false, glide = 0 } = o;
  const c = A.ctx, osc = c.createOscillator(), v = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f, t); osc.detune.value = det;
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t + d);
  let n = osc;
  if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; fl.Q.value = q; osc.connect(fl); n = fl; }
  n.connect(v); v.connect(out);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a);
  if (pluck) v.gain.setTargetAtTime(0, t + a, d / 3);
  else { v.gain.setValueAtTime(g, t + Math.max(a, d)); v.gain.setTargetAtTime(0, t + Math.max(a, d), r / 3); }
  osc.start(t); osc.stop(t + a + d + r * 2 + .05);
}
function noiz(t, d, o = {}) {
  const { g = .1, f = 1000, type = 'bandpass', q = 1, out = A.fx, a = .002 } = o;
  const c = A.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), v = c.createGain();
  s.buffer = A.noise; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  s.connect(fl); fl.connect(v); v.connect(out);
  v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.setTargetAtTime(0, t + a, d / 3);
  s.start(t, Math.random() * 2); s.stop(t + a + d * 2 + .05);
}
const ep = (t, n, d, g) => { tone(t, mf(n), d, { g, pluck: 1 }); tone(t, mf(n) * 2, d * .5, { g: g * .22, pluck: 1 }); tone(t, mf(n) * 3.01, .09, { g: g * .07, pluck: 1, type: 'triangle' }); };
const pad = (t, n, d, g, lp = 900) => { for (const det of [-9, 9]) tone(t, mf(n), d, { type: 'sawtooth', g, a: d * .3, r: d * .4, lp, det }); };
const pl = (t, n, d, g, type = 'triangle', out) => tone(t, mf(n), d, { type, g, pluck: 1, out: out || A.mus });
const bass = (t, n, d, g) => { tone(t, mf(n), d, { type: 'triangle', g: g * .6, lp: 600, pluck: 1 }); tone(t, mf(n), d, { g, pluck: 1 }); };
const hat = (t, g = .02, f = 8000, d = .04) => noiz(t, d, { g, f, type: 'highpass', out: A.mus });
const kick = (t, g = .5) => tone(t, 130, .3, { g, pluck: 1, glide: 42 });
const snare = (t, g = .06) => noiz(t, .14, { g, f: 1800, type: 'bandpass', q: .8, out: A.mus });
const piano = (t, n, d, g) => { tone(t, mf(n), d, { g, pluck: 1 }); tone(t, mf(n) * 2, d * .4, { g: g * .3, pluck: 1, type: 'triangle' }); };
const lead = (t, n, d, g) => { tone(t, mf(n), d, { type: 'triangle', g, a: .04, r: .3, lp: 1600 }); tone(t, mf(n) * 2, d, { type: 'sine', g: g * .2, a: .05, r: .3 }); };

const SONGS = {
  lobby: { bpm: 96, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[48, 60, 64, 67, 71], [45, 57, 60, 64, 67], [41, 57, 60, 64, 65], [43, 55, 59, 62, 67]][bar];
    if (st === 0) { pad(t, C[1], sd * 15.5, .016, 1100); pad(t, C[3], sd * 15.5, .012, 1100); }
    if (st % 2 === 0) { const ar = [1, 2, 3, 4, 3, 2, 3, 2]; pl(t, C[ar[st / 2]] + 12, .4, .04); }
    if (st === 0 || st === 6 || st === 10) bass(t, C[0], .5, .15);
    if (st % 4 === 2) hat(t, .013);
    if (st === 12 && bar % 2) pl(t, C[4] + 24, 1.4, .028, 'sine');
  } },
  study: { bpm: 84, swing: .64, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 55, 58, 61, 64]][bar];
    const nx = [43, 36, 45, 38][bar];
    if (st === 0 || st === 10) C.slice(1).forEach((n, i) => ep(t + i * .014, n, st ? .45 : 1.3, .032));
    if (st % 4 === 0) { const w = [C[0], C[0] + (bar === 0 ? 3 : 4), C[0] + 7, nx - 1][st / 4]; bass(t, w + 12, sd * 3.4, .16); }
    if (st % 4 === 0) hat(t, .014, 5000, .12);
    if (st % 4 === 2) hat(t, .008, 6000, .05);
    if (st === 4 || st === 12) noiz(t, .08, { g: .012, f: 2500, type: 'bandpass', q: .5, out: A.mus });
    const ph = bar === 0 ? [[2, 69, 3], [6, 72, 2], [8, 69, 2], [10, 67, 5]] : bar === 2 ? [[2, 64, 2], [4, 65, 2], [6, 67, 3], [10, 62, 6]] : [];
    for (const [p, n, l] of ph) if (p === st) lead(t, n, sd * l, .035);
    if (Math.random() < .3) noiz(t + Math.random() * sd, .004, { g: .02, f: 5000, type: 'highpass', out: A.ambG });
  } },
  lab: { bpm: 116, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 60, 64, 67], [40, 56, 59, 64]][bar];
    const ar = [1, 2, 3, 2, 1, 3, 2, 3][st % 8];
    const lp = 700 + 600 * Math.sin((s % 64) / 64 * PI * 2);
    tone(t, mf(C[ar] + 12), .12, { type: 'sawtooth', g: .026, pluck: 1, lp, q: 6 });
    if (st % 2 === 0) { tone(t, mf(C[0]), .16, { type: 'square', g: .03, lp: 320, pluck: 1 }); tone(t, mf(C[0] - 12), .2, { g: .1, pluck: 1 }); }
    if (st === 0 || st === 8 || (st === 11 && bar === 3)) kick(t, .32);
    if (st === 4 || st === 12) snare(t, .032);
    hat(t, st % 4 === 2 ? .012 : .005, 9000, .03);
    if (st === 0) { pad(t, C[1], sd * 16, .011, 700); pad(t, C[3], sd * 16, .009, 700); }
    if (Math.random() < .12) tone(t + Math.random() * sd, 500 + Math.random() * 700, .07, { g: .018, pluck: 1, glide: 1500, out: A.ambG });
  } },
  gardens: { bpm: 78, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[41, 60, 64, 67, 72], [43, 59, 62, 67, 71], [45, 60, 64, 69, 72], [40, 59, 64, 67, 71]][bar];
    if (st === 0) { pad(t, C[1], sd * 16, .014, 1400); pad(t, C[2], sd * 16, .012, 1400); pad(t, C[4], sd * 16, .008, 1800); tone(t, mf(C[0]), sd * 16, { g: .07, a: .8, r: 1.2 }); }
    if (st % 3 === 0) pl(t, C[1 + (s * 7 % 4)] + 12, 1.2, .022, 'sine');
    if (st === 8 && bar % 2 === 0) piano(t, C[4] + 12, 2.4, .03);
    if (Math.random() < .08) tone(t + Math.random() * sd, mf(84 + (Math.random() * 12 | 0)), .5, { g: .008, pluck: 1, out: A.ambG });
  } },
  punggol: { bpm: 82, swing: .6, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[45, 57, 60, 64, 67], [38, 57, 60, 62, 65], [43, 55, 59, 62, 67], [48, 55, 60, 64, 67]][bar];
    if (st === 0 || st === 7) C.slice(1).forEach((n, i) => ep(t + i * .012, n, st ? .5 : 1.4, .03));
    if (st === 0 || st === 10) kick(t, .28); if (st === 4 || st === 12) snare(t, .028); if (st % 2 === 0) hat(t, .009, 7000, .05);
    if (st % 4 === 0) bass(t, C[0] + (st === 8 ? 7 : 0), sd * 3, .14);
    const mel = [[[2, 72], [6, 74], [10, 76]], [[4, 77], [12, 76]], [[2, 74], [6, 71], [10, 67]], [[4, 72]]][bar];
    for (const [p, n] of mel) if (p === st) lead(t, n, sd * 3, .03);
  } },
  amk: { bpm: 104, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[48, 60, 64, 67], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67]][bar];
    if (st % 2 === 0) pl(t, C[1 + (st / 2) % 3] + 12, .25, .035, 'square');
    if (st === 0 || st === 6 || st === 8 || st === 14) bass(t, C[0], .3, .16);
    if (st === 0 || st === 8) kick(t, .3); if (st === 4 || st === 12) snare(t, .03); hat(t, st % 2 ? .006 : .011, 8000, .03);
    const mel = [[[0, 76], [3, 79], [6, 81], [10, 79]], [[0, 76], [4, 72]], [[0, 77], [3, 81], [6, 84], [10, 81]], [[0, 79], [6, 74], [8, 71]]][bar];
    for (const [p, n] of mel) if (p === st) tone(t, mf(n), sd * 2, { type: 'triangle', g: .035, a: .01, r: .15 });
  } },
  ecp: { bpm: 96, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[43, 62, 67, 71], [48, 64, 67, 72], [40, 64, 67, 71], [45, 64, 69, 72]][bar];
    const pat = [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1];
    if (pat[st]) tone(t, mf(C[1 + (s * 5 % 3)] + 12), .18, { type: 'sine', g: .05, pluck: 1 });
    if (pat[st]) tone(t, mf(C[1 + (s * 5 % 3)] + 24), .08, { type: 'sine', g: .012, pluck: 1 });
    if (st === 0 || st === 10) bass(t, C[0], .4, .15); if (st === 6) bass(t, C[0] + 7, .3, .12);
    if (st % 4 === 2) noiz(t, .05, { g: .02, f: 6000, type: 'highpass', out: A.mus });
    if (st === 4 || st === 12) noiz(t, .03, { g: .03, f: 3000, type: 'bandpass', q: 3, out: A.mus });
  } },
  changi: { bpm: 70, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[40, 59, 64, 66, 71], [36, 59, 64, 67, 71], [43, 59, 62, 67, 74], [38, 57, 62, 66, 69]][bar];
    if (st === 0) { pad(t, C[1], sd * 16, .013, 1000); pad(t, C[3], sd * 16, .011, 1200); tone(t, mf(C[0]), sd * 16, { g: .07, a: 1, r: 1.5 }); }
    if (st === 0 || st === 6 || st === 12) piano(t, C[4] + 12 - (st === 6 ? 5 : 0), 2, .03);
    if (st % 2 === 0) hat(t, .004, 9000, .03);
  } },
  tense: { bpm: 128, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[38, 50, 53, 57], [38, 50, 53, 58], [36, 48, 51, 55], [37, 49, 52, 56]][bar];
    tone(t, mf(C[0] + (st % 2 ? 12 : 0)), .12, { type: 'sawtooth', g: .035, lp: 500, pluck: 1 });
    if (st % 4 === 0) kick(t, .35); if (st === 4 || st === 12) snare(t, .035); hat(t, st % 2 ? .005 : .01, 9000, .025);
    if (st % 4 === 3) tone(t, mf(C[1 + (s / 4 % 3 | 0)] + 24), .12, { type: 'square', g: .015, lp: 3000, pluck: 1 });
    if (st === 0) pad(t, C[2] + 12, sd * 16, .01, 900);
  } },

  // cracking a picture safe: a racing pulse, a heartbeat, a ticking clock and strings that climb. A.heat (0..1) drives it:
  // calm-ish while you read the rules, faster and fuller with every heart lost and when only one thing is left to find
  crack: { get bpm() { return 134 + A.heat * 26; }, play(s, t, sd) {
    const h = A.heat, bar = (s / 16 | 0) % 8, st = s % 16, up = bar >> 2, C = [[33, 57, 60, 64], [33, 57, 60, 65], [29, 57, 60, 65], [32, 56, 59, 64]][bar % 4];
    // the driving bass: every sixteenth, jumping the octave
    tone(t, mf(C[0] + (st % 4 === 2 || st === 15 ? 12 : 0)), .1, { type: 'sawtooth', g: .05 + h * .018, lp: 420 + h * 700, q: 2, pluck: 1 });
    // heartbeat: lub-dub twice a bar
    if (st === 0 || st === 8) kick(t, .5); if (st === 3 || st === 11) kick(t, .3 + h * .12);
    // the clock
    if (st % 4 === 0) { noiz(t, .018, { g: .05, f: st % 8 ? 2700 : 3600, type: 'bandpass', q: 6, out: A.mus }); tone(t, st % 8 ? 1250 : 1650, .025, { type: 'square', g: .008, pluck: 1, lp: 4200 }); }
    hat(t, st % 2 ? .004 + h * .006 : .011, 9000, .025);
    if (h > .35 && (st === 4 || st === 12)) snare(t, .045 + h * .02); if (h > .6 && bar % 2 && st > 11) snare(t, .014 + (st - 12) * .01);
    // short nervous strings, climbing half a step at a time through the bar
    if (st % 2 === 0 || h > .7) tone(t, mf(C[1 + (st >> 1) % 3] + 12 + (up ? 12 : 0)), .07, { type: 'sawtooth', g: .012 + h * .008, lp: 1700 + h * 1500, pluck: 1 });
    if (st === 0) { pad(t, C[1], sd * 16, .012 + h * .008, 900 + h * 700); pad(t, C[3], sd * 16, .01 + h * .006, 1000 + h * 700); }
    if (h > .5 && st === 0 && bar % 4 === 3) tone(t, mf(64), sd * 16, { type: 'sawtooth', g: .012 + h * .01, a: sd * 13, r: .1, lp: 2600, glide: mf(76) });
    if (h > .8 && (st === 6 || st === 14)) tone(t, mf(81), .1, { type: 'square', g: .012, lp: 3200, pluck: 1 });
  } },

  // Wonder Vault: chill-hop shopping groove. Soft four-on-the-floor, swung hats, Rhodes stabs, a bouncy bass
  // and a sparkly bell hook, so it feels upbeat without getting loud.
  vault: { bpm: 102, swing: .58, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16, round = (s / 64 | 0) % 2;
    const C = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 64], [38, 53, 57, 60, 64], [43, 53, 57, 60, 62]][bar];
    if (st % 4 === 0) kick(t, st === 0 ? .3 : .22);
    if (bar === 3 && st === 14) kick(t, .16);
    if (st === 4 || st === 12) { snare(t, .03); noiz(t + .012, .05, { g: .02, f: 1400, type: 'bandpass', q: 1.2, out: A.mus }); }
    if (st % 4 === 2) hat(t, .012, 7000, .09); else hat(t, .0045, 9000, .025);
    if (st === 0) { C.slice(1).forEach((n, i) => ep(t + i * .012, n, 1.3, .026)); pad(t, C[2] + 12, sd * 15, .006, 1500); }
    if (st === 7 || st === 10) C.slice(1, 4).forEach((n, i) => ep(t + i * .01, n, .35, .02));
    const bl = { 0: [0, .45], 3: [12, .14], 6: [0, .3], 10: [7, .3], 13: [10, .16] }[st]; if (bl) bass(t, C[0] + bl[0], bl[1], .15);
    const mel = round ? [[[2, 76], [4, 79], [7, 81], [10, 79], [12, 76]], [[2, 74], [6, 76], [10, 71]], [[2, 77], [4, 76], [7, 74], [10, 72], [12, 74]], [[4, 72], [8, 74], [12, 79]]][bar]
      : [[[0, 72], [7, 76]], [[2, 74], [10, 71]], [[0, 69], [7, 72]], [[4, 74], [12, 67]]][bar];
    for (const [p, n] of mel) if (p === st) { tone(t, mf(n), .5, { type: 'triangle', g: .03, pluck: 1 }); tone(t, mf(n) * 2, .3, { type: 'sine', g: .012, pluck: 1 }); }
    if (st === 15 && bar % 2) [84, 88, 91, 96].forEach((n, i) => tone(t + i * sd * .25, mf(n), .25, { type: 'sine', g: .008, pluck: 1, out: A.mus }));
  } },

  light: { bpm: 64, play(s, t, sd) {
    const bar = (s / 16 | 0) % 4, st = s % 16;
    const C = [[38, 50, 53, 57], [34, 50, 53, 58], [31, 50, 55, 58], [33, 49, 52, 57]][bar];
    if (st === 0) { pad(t, C[1], sd * 16, .015, 600); pad(t, C[2], sd * 16, .013, 600); pad(t, C[3], sd * 16, .011, 700); tone(t, mf(C[0]), sd * 16, { g: .08, a: 1, r: 1.5 }); }
    const mel = [[[0, 69], [6, 72], [10, 74]], [[2, 70], [8, 69]], [[0, 67], [4, 70], [8, 74], [12, 72]], [[4, 69], [10, 73]]][bar];
    for (const [p, n] of mel) if (p === st) piano(t, n, 2.6, .045);
    if (st === 8 && bar % 2) piano(t, C[1] + 12, 3, .03);
  } }
};
SONGS.poppiloo = SONGS.ecp; // (only heard if the music file will not load)

export function setHeat(v) { A.heat = Math.max(0, Math.min(1, v)); }
export function playSong(name) {
  A.want = name;
  if (!A.ctx) return;
  if (name && TRACKS[name] && !TR.failed[name]) { A.song = null; playTrack(name); return; }   // a song file for this place
  if (TR.cur) stopTrack();
  if (A.song === SONGS[name]) return;
  A.song = SONGS[name] || null; A.step = 0; A.next = A.ctx.currentTime + .15;                  // synthesised music (rooms, or a file that failed)
}
function tick() {
  trackTick();
  if (!A.ctx || !A.song || A.ctx.state !== 'running') return;
  const sd = 60 / A.song.bpm / 4;
  if (A.next < A.ctx.currentTime - .5) A.next = A.ctx.currentTime + .05;
  while (A.next < A.ctx.currentTime + .15) {
    let t = A.next;
    if (A.song.swing && A.step % 4 === 2) t += sd * (A.song.swing - .5) * 2;
    try { A.song.play(A.step, t, sd); } catch (e) { }
    A.next += sd; A.step++;
  }
}

function loopNoise(type, f, q, g) {
  const c = A.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), v = c.createGain();
  s.buffer = A.noise; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; v.gain.value = g;
  s.connect(fl); fl.connect(v); v.connect(A.ambG); s.start();
  return { s, fl, v };
}
function lfo(param, rate, depth) {
  const c = A.ctx, o = c.createOscillator(), g = c.createGain();
  o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); o.start(); return o;
}
export function startAmb(kind) {
  stopAmb();
  if (!A.ctx) { A.wantAmb = kind; return; }
  const n = [];
  if (kind === 'study') { const f = loopNoise('lowpass', 320, .8, .05); n.push(f.s, lfo(f.v.gain, .7, .02)); }
  if (kind === 'lab') {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.frequency.value = 60; o.type = 'sawtooth'; g.gain.value = .006;
    const fl = A.ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 300; o.connect(fl); fl.connect(g); g.connect(A.ambG); o.start(); n.push(o);
  }
  if (kind === 'light') {
    const w = loopNoise('lowpass', 420, .7, .1); n.push(w.s, lfo(w.v.gain, .09, .07));
    const wind = loopNoise('bandpass', 650, 3, .035); n.push(wind.s, lfo(wind.fl.frequency, .05, 300));
    const rain = loopNoise('highpass', 5000, .5, .02); n.push(rain.s);
  }
  if (kind === 'night') { const f = loopNoise('bandpass', 4200, 6, .012); n.push(f.s, lfo(f.v.gain, 6, .01)); const w = loopNoise('lowpass', 300, .6, .03); n.push(w.s); }
  if (kind === 'city') { const f = loopNoise('lowpass', 500, .7, .05); n.push(f.s, lfo(f.v.gain, .13, .02)); }
  if (kind === 'beach') { const w = loopNoise('lowpass', 600, .7, .1); n.push(w.s, lfo(w.v.gain, .11, .08)); const h = loopNoise('highpass', 3000, .5, .01); n.push(h.s, lfo(h.v.gain, .11, .008)); }
  if (kind === 'airport') { const f = loopNoise('lowpass', 260, .8, .06); n.push(f.s); const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.frequency.value = 110; g.gain.value = .004; o.connect(g); g.connect(A.ambG); o.start(); n.push(o); }
  A.amb = n;
}
export function chime() { if (!A.ctx) return; const t = A.ctx.currentTime + .05; [76, 72, 79].forEach((n, i) => tone(t + i * .35, mf(n), .9, { g: .05, pluck: 1, out: A.fx })); }
export function stopAmb() { for (const o of A.amb) try { o.stop(); } catch (e) { } A.amb = []; A.wantAmb = null; }

const S0 = {
  step(t) { noiz(t, .06, { g: .09, f: 260 + Math.random() * 140, type: 'lowpass', q: 1.5 }); noiz(t, .03, { g: .015, f: 2500, type: 'bandpass' }); },
  pick(t) { tone(t, 660, .1, { type: 'triangle', g: .1, pluck: 1, out: A.fx }); tone(t + .07, 990, .16, { type: 'triangle', g: .09, pluck: 1, out: A.fx }); },
  drop(t) { noiz(t, .16, { g: .3, f: 170, type: 'lowpass' }); tone(t, 95, .15, { g: .18, pluck: 1, glide: 50, out: A.fx }); },
  click(t) { noiz(t, .015, { g: .14, f: 3800, type: 'bandpass', q: 3 }); },
  wrong(t) { tone(t, 220, .14, { type: 'square', g: .05, lp: 900, out: A.fx }); tone(t + .16, 160, .28, { type: 'square', g: .05, lp: 700, out: A.fx }); },
  unlock(t) { noiz(t, .05, { g: .3, f: 900, type: 'bandpass' }); noiz(t + .08, .04, { g: .25, f: 600, type: 'bandpass' }); tone(t + .1, 880, .3, { type: 'triangle', g: .07, pluck: 1, out: A.fx }); tone(t + .18, 1320, .5, { type: 'triangle', g: .06, pluck: 1, out: A.fx }); },
  creak(t) { tone(t, 150, .9, { type: 'sawtooth', g: .045, lp: 600, q: 9, glide: 92, out: A.fx }); tone(t + .1, 210, .7, { type: 'sawtooth', g: .02, lp: 900, q: 9, glide: 130, out: A.fx }); },
  coin(t) { tone(t, 1318, .09, { type: 'square', g: .035, pluck: 1, lp: 5000, out: A.fx }); tone(t + .08, 1760, .4, { type: 'square', g: .035, pluck: 1, lp: 5000, out: A.fx }); },
  win(t) { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => pl(t + i * .09, n, .7, .06, 'triangle', A.fx)); [60, 64, 67, 72].forEach(n => tone(t + .7, mf(n), 1.6, { type: 'sawtooth', g: .02, lp: 2000, a: .05, r: 1, out: A.fx })); },
  rank(t) { [72, 76, 79, 84, 88].forEach((n, i) => pl(t + i * .07, n, .9, .06, 'square', A.fx)); },
  page(t) { noiz(t, .22, { g: .07, f: 2600, type: 'bandpass', q: .5 }); },
  thunder(t) { noiz(t, 3.2, { g: .55, f: 130, type: 'lowpass', a: .08 }); noiz(t, .5, { g: .25, f: 700, type: 'lowpass' }); },
  ignite(t) { noiz(t, .2, { g: .25, f: 2400, type: 'bandpass' }); noiz(t + .12, .7, { g: .16, f: 500, type: 'lowpass' }); },
  scrape(t) { noiz(t, .16, { g: .07, f: 240, type: 'lowpass', q: 3 }); },
  switch(t) { noiz(t, .02, { g: .2, f: 2000, type: 'bandpass', q: 2 }); },
  buzz(t) { tone(t, 120, .1, { type: 'sawtooth', g: .012, lp: 2500, out: A.fx }); },
  door(t) { S0.creak(t); noiz(t + .9, .2, { g: .3, f: 200, type: 'lowpass' }); },
  glass(t) { tone(t, 2400, .3, { g: .03, pluck: 1, out: A.fx }); tone(t, 3610, .2, { g: .02, pluck: 1, out: A.fx }); },
  jam(t) { tone(t, 90, .5, { type: 'square', g: .06, lp: 500, out: A.fx }); noiz(t, .3, { g: .2, f: 300, type: 'lowpass' }); },
  // the picture safe: curtain swish open / shut, the countdown, a find, and running out of tries
  mOpen(t) { noiz(t, .4, { g: .1, f: 1500, type: 'bandpass', q: .8, a: .08 }); tone(t, 330, .3, { type: 'triangle', g: .04, glide: 760, out: A.fx }); },
  mShut(t) { noiz(t, .45, { g: .12, f: 900, type: 'bandpass', q: .8, a: .05 }); tone(t + .32, 110, .25, { g: .22, pluck: 1, glide: 55, out: A.fx }); },
  mTick(t, k = 0) { tone(t, k ? 1180 : 820, .09, { type: 'square', g: k ? .05 : .034, pluck: 1, lp: 4000, out: A.fx }); noiz(t, .015, { g: .08, f: 3000, type: 'bandpass', q: 3 }); },
  mYes(t, k = 1) { [659, 784, 988].forEach((f, i) => tone(t + i * .06, f * (1 + (k - 1) * .06), .26, { type: 'triangle', g: .08, pluck: 1, out: A.fx })); },
  mLose(t) { [440, 370, 311, 220].forEach((f, i) => tone(t + .15 + i * .16, f, .3, { type: 'triangle', g: .07, pluck: 1, lp: 2400, out: A.fx })); },
  tick(t) { tone(t, 1600, .03, { type: 'square', g: .02, pluck: 1, lp: 4000, out: A.fx }); },
  // wading in the sea: a soft slosh plus a few rising droplet blips (big = landing a jump in the water)
  wade(t, big = 0) { const v = big ? 1 : .6; noiz(t, big ? .45 : .16, { g: .1 * v, f: 700 + Math.random() * 300, type: 'lowpass', q: 1.2 }); noiz(t + .01, big ? .3 : .1, { g: .045 * v, f: 2400, type: 'bandpass', q: 1.1 });
    for (let i = 0; i < (big ? 7 : 3); i++) tone(t + .03 + Math.random() * (big ? .35 : .14), 600 + Math.random() * 900, .05, { type: 'sine', g: .018 * v, glide: 1500 + Math.random() * 900, out: A.fx }); },
  crunch(t) { noiz(t, .09, { g: .1, f: 700 + Math.random() * 300, type: 'bandpass', q: .9 }); noiz(t, .05, { g: .03, f: 3200, type: 'highpass' }); },
  pomf(t) { noiz(t, .18, { g: .16, f: 420, type: 'lowpass', q: 1 }); noiz(t, .08, { g: .05, f: 2400, type: 'bandpass', q: .8 }); },
  whoosh(t) { noiz(t, .6, { g: .12, f: 800, type: 'bandpass', q: .7, a: .2 }); },
  talk(t) { for (let i = 0; i < 4; i++) tone(t + i * .07, 300 + Math.random() * 250, .05, { type: 'triangle', g: .025, pluck: 1, out: A.fx }); },
  // a bubbly pop for notifications: a quick upward blip, a tiny click and a sparkle
  purr(t) { for (let i = 0; i < 30; i++) noiz(t + i * .045, .04, { g: .08, f: 150, type: 'lowpass', q: 2 }); tone(t + 1.45, 760, .35, { type: 'triangle', g: .05, glide: 520, out: A.fx }); },
  munch(t) { for (let i = 0; i < 3; i++) { noiz(t + i * .11, .05, { g: .13, f: 1300 + i * 260, type: 'bandpass', q: 1.4 }); tone(t + i * .11, 300 + i * 40, .05, { type: 'triangle', g: .05, pluck: 1, out: A.fx }); } },
  slurp(t) { noiz(t, .42, { g: .07, f: 1500, type: 'bandpass', q: 5, a: .1 }); tone(t, 260, .4, { type: 'triangle', g: .035, glide: 760, out: A.fx }); for (let i = 0; i < 3; i++) tone(t + .12 + i * .1, 420 + i * 130, .06, { type: 'sine', g: .05, glide: 900, out: A.fx }); },
  yum(t, k = 0) { (k ? [659, 784, 988] : [523, 784, 1047]).forEach((f, i) => tone(t + i * .1, f, .34, { type: 'triangle', g: .06, pluck: 1, out: A.fx })); },
  splash(t) { noiz(t, .35, { g: .12, f: 1600, type: 'bandpass', q: .8 }); tone(t, 1400, .08, { type: 'square', g: .02, pluck: 1, lp: 5000, out: A.fx }); },
  wish(t, v = 1) { [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => tone(t + i * .07, f, .6, { type: 'triangle', g: .045 * v, pluck: 1, out: A.fx })); tone(t + .45, 523, 1.1, { type: 'sine', g: .05 * v, pluck: 1, out: A.fx }); },
  xylo(t, i = 0) { const f = [523, 587, 659, 784, 880, 1047][i] || 523; tone(t, f, .7, { type: 'triangle', g: .09, pluck: 1, out: A.fx }); tone(t, f * 2, .25, { type: 'sine', g: .025, pluck: 1, out: A.fx }); },
  tada(t) { [523, 659, 784, 1047].forEach((f, i) => tone(t + i * .09, f, .6, { type: 'triangle', g: .07, pluck: 1, out: A.fx })); },
  pop(t) { tone(t, 420, .08, { g: .26, pluck: 1, glide: 1500, out: A.fx }); noiz(t, .012, { g: .1, f: 3200, type: 'bandpass', q: 2 }); tone(t + .07, 1975, .14, { type: 'triangle', g: .035, pluck: 1, out: A.fx }); },
  spin(t) { noiz(t, .6, { g: .05, f: 900, type: 'bandpass', q: 4 }); },
  // Wonder Vault purchase: a till bell, coins tumbling, then a happy little run
  buy(t) {
    noiz(t, .03, { g: .25, f: 3000, type: 'bandpass', q: 2 });
    tone(t + .02, 2093, .55, { type: 'triangle', g: .07, pluck: 1, out: A.fx }); tone(t + .02, 2637, .65, { type: 'triangle', g: .05, pluck: 1, out: A.fx });
    [0, .06, .12, .2, .26].forEach((d, i) => tone(t + .14 + d, 1568 + i * 220, .16, { type: 'square', g: .022, pluck: 1, lp: 5000, out: A.fx }));
    [72, 76, 79, 84].forEach((n, i) => pl(t + .45 + i * .08, n, .5, .05, 'triangle', A.fx));
  },
  // e-scooter: hop on (a bright rising chime) and the little fireworks it pops while riding
  scootOn(t) { tone(t, 520, .14, { type: 'triangle', g: .06, glide: 1040, out: A.fx }); [76, 80, 83, 88].forEach((n, i) => pl(t + .08 + i * .06, n, .3, .05, 'triangle', A.fx)); },
  scootOff(t) { tone(t, 900, .16, { type: 'triangle', g: .05, glide: 420, out: A.fx }); },
  miniPop(t, k = 1) { noiz(t, .1, { g: .1 * k, f: 1800, type: 'bandpass', q: 2 }); for (let i = 0; i < 7; i++) noiz(t + .06 + Math.random() * .35, .02, { g: (.03 + Math.random() * .05) * k, f: 3000 + Math.random() * 3000, type: 'bandpass', q: 2 }); },
  // Kitty Gacha show: card whooshes in, energy swells, ticks speed up, a tease when it turns Rare / Legendary, then the burst
  gWhoosh(t) { noiz(t, .5, { g: .16, f: 700, type: 'bandpass', q: .8, a: .12 }); tone(t, 220, .45, { type: 'sine', g: .05, glide: 900, out: A.fx }); },
  gSwell(t, d = 1.4) { tone(t, 110, d, { type: 'sawtooth', g: .022, a: d * .92, r: .08, lp: 1100, glide: 440, out: A.fx }); tone(t, 220, d, { type: 'sine', g: .05, a: d * .92, r: .08, glide: 990, out: A.fx }); tone(t, 330, d, { type: 'triangle', g: .018, a: d * .92, r: .08, glide: 1480, det: 8, out: A.fx }); noiz(t, d, { g: .06, f: 3000, type: 'highpass', a: d * .9 }); },
  gTick(t, k = 0) { tone(t, 880 + k * 1100, .07, { type: 'triangle', g: .03 + k * .02, pluck: 1, out: A.fx }); noiz(t, .01, { g: .05, f: 6000, type: 'highpass' }); },
  gFlip(t, rk = 0, i = 0) { noiz(t, .05, { g: .1, f: 2600, type: 'bandpass', q: 1 }); pl(t + .01, 76 + i, .3, .045, 'triangle', A.fx);
    if (rk >= 1) [79, 84, 88].forEach((n, j) => pl(t + .03 + j * .04, n + rk * 2, .6, .04, 'triangle', A.fx));
    if (rk >= 2) { tone(t, 90, .7, { g: .22, pluck: 1, glide: 40, out: A.fx }); [84, 88, 91, 96].forEach((n, j) => pl(t + .1 + j * .05, n, .8, .05, rk === 3 ? 'square' : 'triangle', A.fx)); } },
  gTease(t, lvl = 1) {
    if (lvl === 3) { noiz(t, 2, { g: .45, f: 160, type: 'lowpass', a: .03 }); tone(t, 55, 1.8, { g: .4, pluck: 1, glide: 28, out: A.fx }); [72, 76, 79, 84, 88, 91, 96, 100].forEach((n, i) => pl(t + .05 + i * .04, n, 1.1, .05, i % 2 ? 'square' : 'triangle', A.fx)); for (const n of [60, 67, 72, 76]) tone(t + .3, mf(n), 1.6, { type: 'sawtooth', g: .016, lp: 2600, a: .3, r: 1, det: 9, out: A.fx }); return; }
    if (lvl === 2) { tone(t, 72, 1.3, { g: .4, pluck: 1, glide: 34, out: A.fx }); noiz(t, 1.5, { g: .4, f: 220, type: 'lowpass', a: .02 }); noiz(t, .3, { g: .18, f: 5200, type: 'highpass' }); [84, 88, 91, 96].forEach((n, i) => pl(t + .06 + i * .05, n, .9, .055, 'triangle', A.fx)); }
    else { noiz(t, .25, { g: .14, f: 6500, type: 'highpass' }); [79, 83, 86, 91].forEach((n, i) => pl(t + i * .045, n, .8, .05, 'triangle', A.fx)); tone(t, 1568, 1.1, { g: .035, pluck: 1, out: A.fx }); }
  },
  gBurst(t, tier = 'c') {
    noiz(t, .9, { g: .45, f: 280, type: 'lowpass' }); tone(t, 120, .7, { g: .3, pluck: 1, glide: 42, out: A.fx }); noiz(t, .4, { g: .14, f: 4000, type: 'highpass' });
    for (let i = 0; i < 18; i++) noiz(t + .05 + Math.random() * 1, .03, { g: .03 + Math.random() * .05, f: 4000 + Math.random() * 4000, type: 'bandpass', q: 3 });
    if (tier === 'm') tier = 'l';
    const arp = tier === 'l' ? [67, 72, 76, 79, 84, 88, 91, 96] : tier === 'r' ? [72, 76, 79, 84, 88] : [72, 76, 79, 84];
    arp.forEach((n, i) => pl(t + .08 + i * .06, n, .8, .06, 'triangle', A.fx));
    const ch = tier === 'l' ? [60, 64, 67, 72, 76] : [60, 64, 67, 72], at = t + .1 + arp.length * .06;
    ch.forEach(n => tone(at, mf(n), tier === 'l' ? 2.2 : 1.3, { type: 'sawtooth', g: tier === 'l' ? .022 : .016, lp: 2400, a: .04, r: 1.2, det: 6, out: A.fx }));
    if (tier === 'l') { [79, 84, 88, 91].forEach((n, i) => pl(at + .35 + i * .09, n, 1, .05, 'square', A.fx)); tone(at, 65, 1.6, { g: .18, pluck: 1, out: A.fx }); }
  },
  // fireworks; v = loudness by distance, d = sound delay (light arrives first)
  // kitty car horn: two notes together, like a real car horn but a little higher and cuter
  horn(t, k = 1, v = 1) { const beep = (at, d) => { for (const f of [440, 554]) { tone(at, f, d, { type: 'sawtooth', g: .11 * v, lp: 2800, a: .008, r: .05, out: A.fx }); tone(at, f * 2, d, { type: 'square', g: .03 * v, lp: 3200, a: .008, r: .05, out: A.fx }); } };
    if (k === 0) beep(t, .16); else if (k === 1) { beep(t, .2); beep(t + .3, .38); } else beep(t, .7); },
  // a kitty jet spooling up and roaring down the runway (v = loudness by distance)
  jet(t, v = 1) { noiz(t, 6, { g: .22 * v, f: 420, type: 'lowpass', q: .7, a: 2.2 }); noiz(t + .4, 5, { g: .06 * v, f: 2600, type: 'bandpass', q: .6, a: 2.5 }); tone(t, 380, 5.5, { type: 'sawtooth', g: .012 * v, lp: 2200, a: 1.8, r: 1.5, glide: 1300, out: A.fx }); },
  // Whisker Whoosh: the launch, kitties going wheee (three voices, sliding up and back down), the brakes and the lap bar
  coGo(t, v = 1) { noiz(t, 2.6, { g: .3 * v, f: 700, type: 'bandpass', q: .6, a: 1.1 }); tone(t, 90, 2.2, { type: 'sawtooth', g: .05 * v, lp: 900, a: .3, glide: 420, out: A.fx }); [60, 64, 67, 72, 76, 79].forEach((n, i) => pl(t + i * .16, n + 12, .3, .05 * v, 'triangle', A.fx)); },
  coWhee(t, v = 1, k = 0) { for (let i = 0; i < 3; i++) { const f = [620, 760, 900][(i + k) % 3], a = t + i * .13, d = .95 + i * .12; tone(a, f, d * .45, { type: 'triangle', g: .055 * v, a: .06, glide: f * 1.75, out: A.fx }); tone(a + d * .4, f * 1.75, d * .75, { type: 'triangle', g: .05 * v, a: .03, glide: f * .95, out: A.fx }); } },
  coBrake(t, v = 1) { noiz(t, 1.3, { g: .13 * v, f: 2600, type: 'bandpass', q: 1.2, a: .1 }); tone(t, 300, 1.1, { type: 'sine', g: .04 * v, glide: 90, out: A.fx }); },
  coBar(t) { for (const d of [0, .07, .14]) noiz(t + d, .025, { g: .16, f: 1500 + d * 6000, type: 'bandpass', q: 3 }); tone(t + .18, 330, .1, { type: 'square', g: .03, pluck: 1, lp: 1800, out: A.fx }); },
  // the tick of a pedestrian crossing when the green man is on
  crossBeep(t, v = 1) { tone(t, 1250, .035, { type: 'square', g: .02 * v, pluck: 1, lp: 3000, out: A.fx }); noiz(t, .012, { g: .05 * v, f: 2600, type: 'bandpass', q: 3 }); },
  fwLaunch(t, v = 1) { noiz(t, 1, { g: .09 * v, f: 1700, type: 'bandpass', q: 3, a: .05 }); tone(t, 700, 1.2, { type: 'sine', g: .025 * v, glide: 2600, out: A.fx }); },
  fwBoom(t, v = 1, d = 0) { t += d; noiz(t, 2.4, { g: .55 * v, f: 150, type: 'lowpass' }); noiz(t, .3, { g: .35 * v, f: 1000, type: 'lowpass' }); tone(t, 75, .9, { g: .3 * v, pluck: 1, glide: 32, out: A.fx }); },
  fwCrackle(t, v = 1, d = 0) { t += d + .5; for (let i = 0; i < 16; i++) noiz(t + Math.random() * 1.2, .02, { g: (.05 + Math.random() * .1) * v, f: 2500 + Math.random() * 3000, type: 'bandpass', q: 2 }); },
};
export const sfx = {};
for (const k in S0) sfx[k] = (...a) => { if (A.ctx && A.ctx.state === 'running') try { S0[k](A.ctx.currentTime + .005, ...a); } catch (e) { } };

// the Rain Vortex: a soft roar that grows as you walk up to it (fades out by itself when nobody calls for a second)
const WF = { n: null, at: 0 };
export function setFall(v) {
  if (!A.ctx || A.ctx.state !== 'running') return; const t = A.ctx.currentTime; WF.at = performance.now();
  if (!WF.n && v > 0) { WF.n = [loopNoise('lowpass', 700, .6, 0), loopNoise('bandpass', 1900, .5, 0)]; setInterval(() => { if (WF.n && performance.now() - WF.at > 1000) for (const o of WF.n) o.v.gain.setTargetAtTime(0, A.ctx.currentTime, .4); }, 500); }
  if (WF.n) { WF.n[0].v.gain.setTargetAtTime(v * .16, t, .3); WF.n[1].v.gain.setTargetAtTime(v * .05, t, .3); }
}
// the kart's little motor, or the hiss of skis on snow (fades out by itself when the race stops calling)
const MO = { o: null, at: 0 };
export function setMotor(v, ski = false, boost = 0, skid = 0) {
  if (!A.ctx || A.ctx.state !== 'running') return; const t = A.ctx.currentTime; MO.at = performance.now(); if (!MO.o && v <= 0) return;
  if (!MO.o) { const c = A.ctx, a = c.createOscillator(), b = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), n = loopNoise('bandpass', 1500, .7, 0); a.type = 'triangle'; b.type = 'sawtooth'; const bg = c.createGain(); bg.gain.value = .22; f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0; a.connect(f); b.connect(bg); bg.connect(f); f.connect(g); g.connect(A.fx); a.start(); b.start(); MO.o = { a, b, f, g, n };
    setInterval(() => { if (MO.o && performance.now() - MO.at > 400) { const q = A.ctx.currentTime; MO.o.g.gain.setTargetAtTime(0, q, .08); MO.o.n.v.gain.setTargetAtTime(0, q, .08); } }, 250); }
  const m = MO.o, hz = 62 + v * 150 + boost * 26; m.a.frequency.setTargetAtTime(hz, t, .07); m.b.frequency.setTargetAtTime(hz * 1.503, t, .07); m.f.frequency.setTargetAtTime(420 + v * 900, t, .1);
  m.g.gain.setTargetAtTime(ski || v <= 0 ? 0 : .045 + v * .03, t, .06); m.n.fl.frequency.setTargetAtTime(ski ? 900 + v * 1900 : 2300, t, .1); m.n.v.gain.setTargetAtTime(v <= 0 ? 0 : ski ? v * .16 : skid * .05, t, .06);
}
// weather on top of any ambience: a soft rain hiss and a winter wind, faded by setWeather(rain 0..1, wind 0..1)
const WS = { rain: null, wind: null };
export function setWeather(rain, wind) {
  if (!A.ctx) return; const t = A.ctx.currentTime;
  if (!WS.rain && rain > 0) { const r = loopNoise('highpass', 1800, .4, 0), r2 = loopNoise('lowpass', 900, .5, 0); WS.rain = [r, r2]; }
  if (!WS.wind && wind > 0) { const w = loopNoise('bandpass', 500, 2.5, 0); lfo(w.fl.frequency, .07, 220); WS.wind = [w]; }
  if (WS.rain) { WS.rain[0].v.gain.setTargetAtTime(rain * .05, t, .8); WS.rain[1].v.gain.setTargetAtTime(rain * .045, t, .8); }
  if (WS.wind) WS.wind[0].v.gain.setTargetAtTime(wind * .03, t, 1.2);
}
