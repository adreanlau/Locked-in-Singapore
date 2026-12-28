// Supabase Realtime multiplayer. Gives main.js the same small interface the Claude "room" capability has:
// presence(state), onPeers(fn), peers(), connected(), onConnection(fn), close().
//  - Presence, one channel for the whole world: who is here, their look, area and mission. Only sent when one of those changes.
//  - Broadcast, one channel for each area: movement and chat. Players in another area or in a mission don't get it.
// Every message counts once for the sender and once for everyone who gets it, and the free plan allows 100 a second in all. So a
// kitty only says something when the others would otherwise draw it in the wrong place: everybody carries a kitty on along its last
// known direction (see `ahead`), and the more kitties are about, the longer the pause between two messages.
// Nothing is stored in a database: no tables, no rows.
import { angN } from './ang.js';

export const cleanWorld = w => (String(w || '').toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 24)) || 'public';

const BUDGET = 55, GAP_MIN = 250, GAP_MAX = 2600; // messages a second we aim for (all players together), pause between two of ours
export const LEAD = 3; // carry a kitty on for this many seconds without news, then wait
// where a kitty is, `age` seconds after it said "I'm at p, going w": w = [speed x, speed z, turn a second], so it follows curves too
export const ahead = (p, w, age) => {
  const t = Math.min(LEAD, age), o = w[2] || 0; if (Math.abs(o) < .05) return [p[0] + w[0] * t, p[1] + w[1] * t];
  const s = Math.sin(o * t) / o, c = (1 - Math.cos(o * t)) / o; return [p[0] + w[0] * s + w[1] * c, p[1] + w[1] * s - w[0] * c];
};

export function connectSupabase(client, world, me) {
  const base = 'lockedin-v5-' + cleanWorld(world), now = () => performance.now(), opt = { broadcast: { self: false, ack: false } };
  const ch = client.channel(base, { config: { presence: { key: me }, ...opt } });
  const live = {}, metas = {}; // peer id -> last broadcast state, last presence (as text)
  let state = null, isUp = false, closed = false;
  const peerFns = [], connFns = [];

  /* ---------- who is here ---------- */
  const metaOf = (ps, k) => (ps[k] && ps[k][ps[k].length - 1]) || {};
  const list = () => {
    const ps = ch.presenceState(), out = [];
    for (const k of Object.keys(ps)) {
      if (typeof k !== 'string' || k.length > 40) continue;
      const meta = metaOf(ps, k), isMe = k === me;
      // no news from their area channel yet: listed, but not drawn anywhere (_t missing)
      out.push({ peer: k, isMe, sameTab: isMe, kind: 'viewer', guest: false, presence: isMe ? state || {} : Object.assign({}, meta, live[k] || {}) });
    }
    return out;
  };
  const emit = () => { const peers = list(); peerFns.forEach(f => { try { f({ peers }); } catch (e) { console.error(e); } }); };
  const setUp = v => { if (v === isUp) return; isUp = v; connFns.forEach(f => { try { f(v); } catch (e) { } }); };
  const synced = () => {
    const ps = ch.presenceState();
    for (const k of Object.keys(live)) if (!ps[k] && now() - live[k]._t > 8000) delete live[k];
    for (const k of Object.keys(ps)) { const m = metaOf(ps, k), j = JSON.stringify([m.L, m.z, m.m, m.n, m.rc]); if (metas[k] === j) continue; metas[k] = j; const l = live[k]; if (!l) continue; delete l.L; if (m.z !== zone || (m.m && m.rc !== 1)) delete live[k]; }
    for (const k of Object.keys(metas)) if (!ps[k]) delete metas[k];
    emit();
  };

  // presence: at most 4 times in 30 s (the server's limit is 5), the latest state always gets there
  let ident = '', trackT = null; const tracks = [];
  const track = () => {
    if (!state || !isUp || trackT) return;
    const s = state, id = { v: s.v, n: s.n, u: s.u, L: s.L, z: s.z, m: s.m, rc: s.k || s.c ? 1 : undefined }, j = JSON.stringify(id); if (j === ident) return;
    const t = now(); while (tracks.length && t - tracks[0] > 30500) tracks.shift();
    if (tracks.length >= 4) { trackT = setTimeout(() => { trackT = null; track(); }, tracks[0] + 30600 - t); return; }
    tracks.push(t); ident = j; Promise.resolve(ch.track(id)).catch(() => { ident = ''; });
  };

  /* ---------- movement in this area ---------- */
  let zone = '', zch = null, zUp = false, zoneT = null, zoneAt = -1e9, last = null, lastT = -1e9, sendT = null, sendAt = 0, idleT = null, lookSent = '', hiT = null;
  const crowd = () => { // [others in my area, messages one round of news costs]
    const ps = ch.presenceState(), n = {}; let load = 0, here = 0;
    for (const k of Object.keys(ps)) { const m = metaOf(ps, k); if (k !== me && m.z && (!m.m || m.rc === 1)) n[m.z] = (n[m.z] || 0) + 1; }
    for (const z of Object.keys(n)) if (z !== zone) load += n[z] * n[z] * .5; // elsewhere: say half of them are walking
    here = Math.max(n[zone] || 0, Object.keys(live).length); let walk = 1; for (const k of Object.keys(live)) if (live[k].mv) walk++;
    return [here, load + walk * (here + 1)];
  };
  const gap = () => { const [n, load] = crowd(); const fast = state && state.w && Math.hypot(state.w[0], state.w[1]) > 8; return n ? Math.min(fast ? GAP_MAX / 2 : GAP_MAX, Math.max(GAP_MIN, 1000 * load / BUDGET)) : 1e4; }; // alone: only keep in touch
  const say = p => { if (zch && zUp) Promise.resolve(zch.send({ type: 'broadcast', event: 'st', payload: Object.assign({ id: me }, p) })).catch(() => { }); };
  const later = ms => { const at = now() + ms; if (sendT && sendAt <= at + 5) return; clearTimeout(sendT); sendAt = at; sendT = setTimeout(() => { sendT = null; plan(); }, ms); };
  const send = hi => {
    const s = state; if (!s || !zUp) return; clearTimeout(sendT); sendT = null; const b = {};
    for (const k of Object.keys(s)) if (s[k] && k !== 'v' && k !== 'n' && k !== 'u' && k !== 'z' && k !== 'm' && k !== 'L') b[k] = s[k]; // the rest is in presence
    const L = JSON.stringify(s.L); if (L !== lookSent) { if (lookSent) b.L = s.L; lookSent = L; } if (hi) b.hi = 1;
    const stopped = last && last.mv && !s.mv; last = s; lastT = now(); say(b); keep(stopped);
  };
  // standing still: say so once more shortly after stopping (in case that message got lost), then only now and then
  const keep = soon => { clearTimeout(idleT); idleT = setTimeout(() => { if (zUp) send(); }, soon ? 1500 : 12000 + 1500 * crowd()[0] + Math.random() * 4000); };
  const sig = s => JSON.stringify([s.mv, s.si, s.ss, s.rd, s.s, s.st, s.fw, s.wi, s.sb, s.tr, s.L, s.k ? s.k[0] + 1 : 0, s.c, s.sa, s.po, s.ph, s.fe]);
  function plan() {
    if (!state || !zUp) return; if (!last) return send(true);
    const s = state, dt = now() - lastT;
    if (sig(s) !== sig(last)) { const g = Math.min(700, Math.max(150, gap() * .27)); if (dt >= g) send(); else later(g - dt); return; } // started, stopped, sat down, chatted...: (nearly) right away
    if (s.k && last.k) { // racing: tell where the kart is when the others would draw it too far off
      const v = last.k[3], e = Math.abs(s.k[1] - last.k[1] - v * Math.min(LEAD, dt / 1000)) + Math.abs(s.k[2] - last.k[2]) * .8, g = e > 1.6 || (v > 0 && dt > 2400) ? Math.max(420, gap() * Math.min(1, 3 / Math.max(.1, e))) : 0;
      if (g) { if (dt >= g) send(); else later(g - dt); } return;
    }
    const w = last.w || [0, 0], q = ahead(last.p, w, dt / 1000), err = Math.hypot(s.p[0] - q[0], s.p[1] - q[1]), turn = Math.abs(angN(s.p[2] - last.p[2] - (w[2] || 0) * Math.min(LEAD, dt / 1000)));
    // (the further off, the sooner)
    const off = err > .25 + .06 * Math.hypot(w[0], w[1]) || s.sy !== last.sy || (s.mv && dt > (LEAD - .3) * 1000), g = off ? Math.max(GAP_MIN, gap() * Math.min(1.2, Math.max(.45, 1.5 / Math.max(.1, err)))) : turn > .5 ? gap() * 1.5 : 0;
    if (g) { if (dt >= g) send(); else later(g - dt); }
  }
  const leave = () => { clearTimeout(sendT); clearTimeout(idleT); clearTimeout(hiT); sendT = hiT = null; if (zch) { say({ bye: 1 }); client.removeChannel(zch); } zch = null; zUp = false; last = null; lookSent = ''; for (const k of Object.keys(live)) delete live[k]; };
  const area = () => state && state.z && (!state.m || state.k || state.c) ? String(state.z) : ''; // (racing a kart and riding the roller coaster happen out on the map too: k, c)
  const setZone = () => {
    const z = area(); if (z === zone || closed) return;
    if (zch) { leave(); zone = ''; emit(); } if (!z || zoneT) return;
    const join = () => { // walking in and out of a portal quickly joins only once
      zoneT = null; const z2 = area(); if (closed || !z2 || z2 === zone) return;
      if (client.getChannels().some(c => c.topic === 'realtime:' + base + '.' + z2)) { zoneT = setTimeout(join, 250); return; } // still saying goodbye to this very area: the old line has to be closed first
      zone = z2; zoneAt = now(); const c = zch = client.channel(base + '.' + zone, { config: opt });
      c.on('broadcast', { event: 'st' }, ({ payload: d }) => {
        if (c !== zch || !d || typeof d.id !== 'string' || d.id === me || d.id.length > 40 || JSON.stringify(d).length > 2048) return;
        if (d.bye) { delete live[d.id]; emit(); return; }
        const o = live[d.id], st = Object.assign({}, d, { v: 4, z: zone, m: d.k ? 'Kitty Kart' : d.c ? 'Whisker Whoosh' : null, _t: now() }); delete st.id; if (!st.L && o && o.L) st.L = o.L; if (!st.L) delete st.L; live[d.id] = st; emit();
        if (d.hi && !hiT) { const n = crowd()[0], t = now(); hiT = setTimeout(() => { hiT = null; if (lastT < t) send(); }, 80 + Math.random() * Math.min(5000, 1000 * n * n / BUDGET)); } // a newcomer: show them where we stand
      }).subscribe(st => { if (c !== zch || closed) return; if (st === 'SUBSCRIBED') { zUp = true; last = null; plan(); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') zUp = false; });
    };
    zoneT = setTimeout(join, Math.max(0, 1500 - (now() - zoneAt)));
  };

  ch.on('presence', { event: 'sync' }, synced)
    .on('presence', { event: 'leave' }, ({ key }) => { if (!ch.presenceState()[key]) delete live[key]; emit(); })
    .subscribe(status => {
      if (closed) return;
      if (status === 'SUBSCRIBED') { setUp(true); ident = ''; track(); }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') setUp(false);
    });

  return {
    world: cleanWorld(world),
    presence(s) { state = s; track(); setZone(); plan(); return Promise.resolve(); },
    onPeers(fn) { peerFns.push(fn); },
    onConnection(fn) { connFns.push(fn); },
    peers: list,
    connected: () => isUp,
    close() { closed = true; clearTimeout(trackT); clearTimeout(zoneT); leave(); setUp(false); try { ch.untrack(); } catch (e) { } client.removeChannel(ch); },
  };
}
