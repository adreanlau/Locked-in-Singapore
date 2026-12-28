// Plays a long song inside the game's own sound engine (Web Audio), a few seconds at a time. An <audio> element would be simpler, but phones treat
// that like a music app: it shows up in the Dynamic Island and on the lock screen. Decoding a whole song at once would take 70 MB, so the mp3 is cut
// between its frames into pieces of about 8 s; neighbours overlap a little, are lined up by comparing their waves, and blend over 20 ms.
const PRE = 6, POST = 7, XF = .02, LEN = 2048;
const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], SR = [44100, 48000, 32000];

const SONGS = new Map();
function song(url) {
  let s = SONGS.get(url); if (s && !s.err) { SONGS.delete(url); SONGS.set(url, s); return s; }
  s = { d: new Uint8Array(3e6), got: 0, off: [], at: 0, sr: 0, spf: 1152, done: false, err: null }; SONGS.set(url, s);
  while (SONGS.size > 2) SONGS.delete(SONGS.keys().next().value); // (whoever still plays an older one keeps it)
  const add = u => { if (s.got + u.length > s.d.length) { const n = new Uint8Array(Math.max(s.d.length * 2, s.got + u.length)); n.set(s.d.subarray(0, s.got)); s.d = n; } s.d.set(u, s.got); s.got += u.length; frames(s); };
  (async () => { const r = await fetch(url); if (!r.ok) throw Error('song ' + r.status); if (r.body && r.body.getReader) { const q = r.body.getReader(); for (; ;) { const { done, value } = await q.read(); if (done) break; add(value); } } else add(new Uint8Array(await r.arrayBuffer())); if (s.off.length < 20) throw Error('not an mp3'); s.off.push(s.at); s.done = true; })().catch(e => { s.err = e; });
  return s;
}
function frames(s) { // where every mp3 frame begins
  const d = s.d; let p = s.at; if (!p && s.got > 10 && d[0] === 73 && d[1] === 68 && d[2] === 51) p = 10 + ((d[6] & 127) << 21 | (d[7] & 127) << 14 | (d[8] & 127) << 7 | d[9] & 127);
  while (p + 200 < s.got) {
    if (d[p] !== 255 || (d[p + 1] & 0xE6) !== 0xE2) { p++; continue; } const v = d[p + 1] >> 3 & 3, b = d[p + 2] >> 4, r = d[p + 2] >> 2 & 3; if (v === 1 || !b || b === 15 || r === 3) { p++; continue; }
    const m1 = v === 3, sr = SR[r] / (m1 ? 1 : v === 2 ? 2 : 4), n = Math.floor((m1 ? 144 : 72) * (m1 ? BR1 : BR2)[b] * 1000 / sr) + (d[p + 2] >> 1 & 1); if (p + n > s.got) break;
    if (!s.sr) { s.sr = sr; s.spf = m1 ? 1152 : 576; const x = p + 4 + (m1 ? ((d[p + 3] >> 6) === 3 ? 17 : 32) : ((d[p + 3] >> 6) === 3 ? 9 : 17)), t = String.fromCharCode(d[x], d[x + 1], d[x + 2], d[x + 3]); if (t === 'Xing' || t === 'Info') { p += n; continue; } } // (a header, no music in it)
    s.off.push(p); p += n;
  }
  s.at = p;
}
const decode = (c, buf) => new Promise((ok, no) => { const p = c.decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); });
// where in b does the piece t (2048 samples) sit? around `mid`, give or take `w`
function match(t, b, mid, w) {
  let best = -2, at = mid; const lo = Math.max(0, Math.round(mid - w)), hi = Math.min(b.length - LEN - 1, Math.round(mid + w)), sc = (j, st) => { let x = 0, y = 0, z = 0; for (let i = 0; i < LEN; i += st) { const p = t[i], q = b[j + i]; x += p * q; y += p * p; z += q * q; } return x / (Math.sqrt(y * z) + 1e-9); };
  const st = w > 100 ? 2 : 1; for (let j = lo; j <= hi; j += st) { const v = sc(j, 4); if (v > best) { best = v; at = j; } } let b2 = -2, a2 = at; for (let j = Math.max(lo, at - 3); j <= Math.min(hi, at + 3); j++) { const v = sc(j, 1); if (v > b2) { b2 = v; a2 = j; } } return [a2, b2];
}

// one play-through of a song. pump() has to be called often (it prepares the next piece about 6 s ahead)
export function makePass(c, out, url, from = 0) {
  const s = song(url), g = c.createGain(); g.gain.value = 0; g.connect(out);
  const p = { url, g, s, t0: null, k: 0, ok: 0, bad: 0, fit: [], busy: true, err: null, onstart: null }, nodes = new Set(); let work = false, tail = null, lag = null, dead = false;
  const N = () => Math.round(8 * s.sr / s.spf), sec = () => N() * s.spf / s.sr;
  p.dur = () => s.done ? (s.off.length - 1) * s.spf / s.sr : NaN; p.pos = () => p.t0 == null ? 0 : Math.max(0, c.currentTime - p.t0);
  p.ramp = (to, t) => { const n = c.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(to, n + t); };
  p.kill = () => { dead = true; p.busy = false; for (const q of nodes) try { q.stop(); q.disconnect(); } catch (e) { } nodes.clear(); g.disconnect(); tail = null; };
  p.pump = async () => {
    if (dead || work || p.err) return; if (s.err) { p.err = s.err; return; } if (!s.sr) return; if (from) { if (!s.done) return; p.k = Math.min(Math.floor(from / sec()), Math.floor(p.dur() / sec())); from = 0; }
    const n = N(), a = p.k * n, F = s.done ? s.off.length - 1 : s.off.length; if (s.done ? a >= F : a + n + POST >= F) return; if (p.t0 != null && p.t0 + p.k * sec() - c.currentTime > 6) return;
    work = true; const f0 = Math.max(0, a - PRE), f1 = Math.min(F, a + n + POST), end = s.done && f1 === F ? s.at : s.off[f1];
    try {
      const b = await decode(c, s.d.slice(s.off[f0], end).buffer); if (dead) return; const r = b.sampleRate / s.sr, ch = b.getChannelData(0), nom = (a - f0) * s.spf * r; let j = nom;
      if (tail) { let m = lag == null ? null : match(tail, ch, nom + lag, 24); if (!m || m[1] < .9) { const m2 = match(tail, ch, nom, 3200); if (!m || m2[1] > m[1] + .05) m = m2; } if (m[1] > .6) { j = m[0]; lag = j - nom; p.ok++; } else { j = nom + (lag || 0); p.bad++; } p.fit.push(+m[1].toFixed(3)); }
      const len = Math.min(n, F - a) * s.spf / s.sr, last = s.done && a + n >= F, now = c.currentTime; if (p.t0 == null) p.t0 = now + .06 - p.k * sec(); let T = p.t0 + p.k * sec(); if (T < now + .01) { p.t0 += now + .02 - T; T = now + .02; p.late = (p.late || 0) + 1; }
      const q = c.createBufferSource(), v = c.createGain(); q.buffer = b; q.connect(v); v.connect(g); if (p.ok + p.bad) { v.gain.setValueAtTime(0, T); v.gain.linearRampToValueAtTime(1, T + XF); } if (!last) { v.gain.setValueAtTime(1, T + len); v.gain.linearRampToValueAtTime(0, T + len + XF); }
      q.start(T, Math.max(0, j / b.sampleRate), len + (last ? 0 : XF)); nodes.add(q); q.onended = () => { nodes.delete(q); try { q.disconnect(); v.disconnect(); } catch (e) { } };
      const e = Math.round(j + n * s.spf * r); tail = !last && e + LEN < ch.length ? ch.slice(e, e + LEN) : null; p.k++; if (p.onstart) { const f = p.onstart; p.onstart = null; f(); }
    } catch (e) { if (!dead) p.err = e || Error('decode'); } finally { work = false; }
  };
  return p;
}
