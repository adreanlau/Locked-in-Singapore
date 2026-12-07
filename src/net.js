// Supabase Realtime multiplayer. Gives main.js the same small interface the Claude "room" capability has:
// presence(state), onPeers(fn), peers(), connected(), onConnection(fn), close().
// Who is here comes from Realtime Presence (name, shirt, zone, mission); movement and chat go over
// Broadcast, throttled so a handful of friends stay well inside Supabase's free-tier message limits.
// Nothing is stored in a database: no tables, no rows.
import { createClient } from '@supabase/supabase-js';

const ID_KEY = 'lockedin.peer';
function myId() {
  let id = null; try { id = sessionStorage.getItem(ID_KEY); } catch (e) { }
  if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); try { sessionStorage.setItem(ID_KEY, id); } catch (e) { } }
  return id;
}
export const cleanWorld = w => (String(w || '').toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 24)) || 'public';

export function connectSupabase(cfg, world) {
  const client = createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 8 } } });
  const me = myId();
  const ch = client.channel('lockedin-v3-' + cleanWorld(world), { config: { presence: { key: me }, broadcast: { self: false, ack: false } } });
  const live = {}; // peer id -> last broadcast state
  let state = null, ident = '', isUp = false, closed = false, lastSend = 0, sendT = null;
  const peerFns = [], connFns = [];

  const list = () => {
    const ps = ch.presenceState(), out = [];
    for (const k of Object.keys(ps)) {
      if (typeof k !== 'string' || k.length > 40) continue;
      const meta = (ps[k] && ps[k][0]) || {};
      const isMe = k === me;
      out.push({ peer: k, isMe, sameTab: isMe, kind: 'viewer', guest: false, presence: isMe ? state || {} : Object.assign({}, meta, live[k] || {}) });
    }
    for (const k of Object.keys(live)) if (!ps[k]) delete live[k];
    return out;
  };
  const emit = () => { const peers = list(); peerFns.forEach(f => { try { f({ peers }); } catch (e) { console.error(e); } }); };
  const setUp = v => { if (v === isUp) return; isUp = v; connFns.forEach(f => { try { f(v); } catch (e) { } }); };

  const identity = s => ({ v: s.v, n: s.n, c: s.c, z: s.z, m: s.m });
  const track = () => { if (!state || !isUp) return; const id = JSON.stringify(identity(state)); if (id === ident) return; ident = id; ch.track(identity(state)).catch(() => { ident = ''; }); };
  const send = () => {
    sendT = null; if (!state || !isUp) return;
    lastSend = performance.now();
    ch.send({ type: 'broadcast', event: 'st', payload: { id: me, st: state } }).catch(() => { });
  };
  const queue = force => {
    if (sendT) return;
    const wait = Math.max(0, (force ? 120 : 220) - (performance.now() - lastSend));
    sendT = setTimeout(send, wait);
  };

  ch.on('presence', { event: 'sync' }, emit)
    .on('presence', { event: 'join' }, ({ key }) => { if (key !== me) queue(true); emit(); }) // say hello so newcomers see where we stand
    .on('presence', { event: 'leave' }, ({ key }) => { delete live[key]; emit(); })
    .on('broadcast', { event: 'st' }, ({ payload }) => {
      if (!payload || typeof payload.id !== 'string' || payload.id === me || payload.id.length > 40) return;
      const st = payload.st; if (!st || typeof st !== 'object' || JSON.stringify(st).length > 2048) return;
      live[payload.id] = st; emit();
    })
    .subscribe(status => {
      if (closed) return;
      if (status === 'SUBSCRIBED') { setUp(true); ident = ''; track(); queue(true); }
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') setUp(false);
    });

  return {
    world: cleanWorld(world),
    presence(s) { state = s; track(); queue(false); return Promise.resolve(); },
    onPeers(fn) { peerFns.push(fn); },
    onConnection(fn) { connFns.push(fn); },
    peers: list,
    connected: () => isUp,
    close() { closed = true; clearTimeout(sendT); setUp(false); try { ch.untrack(); } catch (e) { } client.removeChannel(ch); },
  };
}
