// Friends, the lobby (who is online in any world), direct messages (invites, nudges) and parties.
// Friend requests live in the `friendships` table so they survive going offline; everything else is
// Supabase Realtime: presence for "who is here" and broadcast for messages. Nothing else is stored.
import { sb } from './supa.js';

const okId = v => typeof v === 'string' && v.length <= 64;
const small = v => { try { return JSON.stringify(v).length <= 2048; } catch (e) { return false; } };

// A presence + broadcast channel. onSync gets [{key, meta}], onMsg gets (event, payload).
function chan(name, key, onSync, onMsg, events) {
  let up = false, state = null, closed = false;
  const ch = sb.channel(name, { config: { presence: { key }, broadcast: { self: false, ack: false } } });
  const list = () => { const ps = ch.presenceState(), out = []; for (const k of Object.keys(ps)) { if (!okId(k)) continue; const m = ps[k] && ps[k][ps[k].length - 1]; if (m && typeof m === 'object') out.push({ key: k, meta: m }); } return out; };
  ch.on('presence', { event: 'sync' }, () => onSync(list()));
  for (const ev of events) ch.on('broadcast', { event: ev }, ({ payload }) => { if (payload && typeof payload === 'object' && small(payload)) onMsg(ev, payload); });
  ch.subscribe(st => { if (closed) return; if (st === 'SUBSCRIBED') { up = true; if (state) ch.track(state).catch(() => { }); onSync(list()); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') up = false; });
  return {
    track(s) { state = s; if (up) ch.track(s).catch(() => { }); },
    send(ev, payload) { if (!up) return false; ch.send({ type: 'broadcast', event: ev, payload }).catch(() => { }); return true; },
    list, up: () => up,
    close() { closed = true; try { ch.untrack(); } catch (e) { } sb.removeChannel(ch); },
  };
}

// ---------- lobby: everyone signed in, any world ----------
export function joinLobby(me, tab, on) {
  const c = chan('lockedin-lobby-v1', me.id.slice(0, 36) + '~' + tab, list => on.change(list.map(x => x.meta).filter(m => okId(m.u))), (ev, p) => { if (ev === 'dm' && p.to === me.id && okId(p.from) && p.from !== me.id) on.dm(p); }, ['dm']);
  return {
    track: s => c.track(Object.assign({ u: me.id }, s)),
    dm: (to, msg) => c.send('dm', Object.assign({}, msg, { to, from: me.id })),
    list: () => c.list().map(x => x.meta),
    up: c.up, close: c.close,
  };
}

// ---------- one device per account: the newest sign-in wins ----------
// Every signed-in game joins a channel only this account knows the name of (a hash of its id and email, so other
// players can't join it to kick someone). When another copy of the game joins it later, this copy gives way:
// onKicked(sameBrowser) is called. A copy that comes back after losing its connection and finds another copy there
// also gives way, because that one signed in while it was away.
export async function guardAccount(user, tab, dev, onKicked) {
  let name = String(user.id);
  try { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lockedin-acct|' + user.id + '|' + (user.email || ''))); name = [...new Uint8Array(h)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { }
  let closed = false, gone = false, epoch = 0, mine = false;
  const ch = sb.channel('lockedin-acct-' + name, { config: { presence: { key: tab } } });
  const give = d => { if (gone || closed) return; gone = true; onKicked(d === dev); };
  ch.on('presence', { event: 'join' }, ({ key, newPresences }) => {
    if (closed || gone) return;
    if (key === tab) { mine = true; return; }
    const m = newPresences && newPresences[newPresences.length - 1], d = m && typeof m.d === 'string' ? m.d : '';
    if (!mine) { if (epoch > 1) give(d); return; } // already here when we came (first time: we are the newest)
    give(d); // joined after us: the newer one wins
  });
  ch.subscribe(st => { if (closed) return; if (st === 'SUBSCRIBED') { epoch++; mine = false; ch.track({ d: dev }).catch(() => { }); } });
  return { close() { closed = true; try { ch.untrack(); } catch (e) { } sb.removeChannel(ch); } };
}

// ---------- party: up to 4 players who enter missions together ----------
export const PARTY_MAX = 4;
export function joinParty(pid, me, tab, on) {
  const joined = Date.now();
  const c = chan('lockedin-party-' + pid, me.id.slice(0, 36) + '~' + tab, list => {
    const byU = new Map(); for (const { meta } of list) if (okId(meta.u) && !byU.has(meta.u)) byU.set(meta.u, meta); // one entry per player
    on.members([...byU.values()].sort((a, b) => (a.j || 0) - (b.j || 0)));
  }, (ev, p) => on.ev(p), ['ev']);
  c.track({ u: me.id, n: me.ign, j: joined });
  return { pid, send: p => c.send('ev', p), track: extra => c.track(Object.assign({ u: me.id, n: me.ign, j: joined }, extra)), up: c.up, close: c.close };
}
// ---------- races ----------
// a waiting room at a kart garage or ski hut, or one race: who is in it, and short messages
export function joinRace(name, key, meta, on) {
  const topic = 'lockedin-race2-' + name; // (2: from 3.29 on; older copies of the game can't mix in)
   let c = null, shut = false, m = meta, n = 0;
  const open = () => { // leaving and coming straight back: wait until the old connection has let go
    if (shut) return; if (n++ < 40 && sb.getChannels().some(q => q.topic === 'realtime:' + topic)) return setTimeout(open, 100);
    c = chan(topic, key.slice(0, 48), list => { if (!shut) on.list(list.map(q => q.meta).filter(q => okId(q.u))); }, (ev, p) => { if (!shut) on.ev(p); }, ['ev']); c.track(m);
  }; open();
  return { send: p => !!c && c.send('ev', p), track(x) { m = Object.assign({}, m, x); if (c) c.track(m); }, up: () => !!c && c.up(), close() { shut = true; if (c) c.close(); } };
}
export const newPartyId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

// ---------- friends (database) ----------
const r = async p => { try { const x = await p; return x.error ? { error: x.error.message || 'Something went wrong.' } : { data: x.data }; } catch (e) { return { error: "Can't reach the game server." }; } };
export async function loadFriends(myId) {
  const f = await r(sb.from('friendships').select('id,requester,addressee,status'));
  if (f.error) return f;
  const rows = (f.data || []).filter(x => x.requester === myId || x.addressee === myId);
  const ids = [...new Set(rows.map(x => x.requester === myId ? x.addressee : x.requester))];
  let names = {};
  if (ids.length) { const p = await r(sb.from('profiles').select('id,ign,look').in('id', ids)); if (p.error) return p; for (const x of p.data || []) names[x.id] = x; }
  return {
    data: rows.map(x => {
      const other = x.requester === myId ? x.addressee : x.requester, pr = names[other] || {};
      return { id: x.id, uid: other, ign: pr.ign || 'Player', look: pr.look, status: x.status, incoming: x.addressee === myId };
    })
  };
}
export async function findPlayer(ign) {
  const like = ign.replace(/[\\%_]/g, m => '\\' + m);
  const p = await r(sb.from('profiles').select('id,ign').ilike('ign', like).limit(1));
  if (p.error) return p; return { data: (p.data || [])[0] || null };
}
export async function sendRequest(myId, toId) {
  const x = await r(sb.from('friendships').insert({ requester: myId, addressee: toId }));
  if (x.error && /duplicate|unique|23505/i.test(x.error)) return { error: "You're already friends, or a request is waiting." };
  return x;
}
export const acceptRequest = id => r(sb.from('friendships').update({ status: 'accepted' }).eq('id', id));
export const removeFriendship = id => r(sb.from('friendships').delete().eq('id', id));

// ---------- Wonder Vault gifts (database, see supabase/gifts.sql) ----------
// a missing table means gifts.sql has not been run yet
const missing = e => /gifts|testers/i.test(e || '') && /exist|could not find|schema cache|not found/i.test(e || '');
const rr = async p => { const x = await r(p); if (x.error && missing(x.error)) x.missing = true; if (x.error && /gifts_item_check|check constraint/i.test(x.error)) x.oldCheck = true; return x; };
export const giftsFor = myId => rr(sb.from('gifts').select('id,sender,item').eq('recipient', myId).order('id').limit(50));
export const sendGiftRow = (myId, toId, item) => rr(sb.from('gifts').insert({ sender: myId, recipient: toId, item }));
// golden fish as a present from the owner (see supabase/fish-gifts.sql). Opening one works only once: -1 means it was open already, or it failed
export const fishGifts = myId => rr(sb.from('fish_gifts').select('id,fish,from_name').eq('recipient', myId).eq('claimed', false).order('id').limit(20));
export async function openFishGift(id) { const x = await r(sb.from('fish_gifts').update({ claimed: true }).eq('id', id).eq('claimed', false).select('id,fish')); return x.data && x.data[0] ? x.data[0].fish | 0 : -1; }
export const openGifts = ids => rr(sb.from('gifts').delete().in('id', ids));
export const sentTo = (myId, toId) => rr(sb.from('gifts').select('item').eq('sender', myId).eq('recipient', toId));
export async function ownedBy(uid) { const x = await r(sb.from('profiles').select('progress').eq('id', uid).maybeSingle()); const p = x.data && x.data.progress; return Array.isArray(p && p.own) ? p.own : []; }
export async function namesOf(ids) { const x = await r(sb.from('profiles').select('id,ign').in('id', ids)); const o = {}; for (const p of x.data || []) o[p.id] = p.ign; return o; }
export async function isTester(myId) { const x = await rr(sb.from('testers').select('id').eq('id', myId).maybeSingle()); return !!(x.data && x.data.id); }

// ---------- leaderboard: everyone ranked by escape-room stars, then by how many rooms they have cleared ----------
// (golden fish are not used: you spend those). Rows carry the mission log so the game can recount the stars itself.
export const LB_TOP = 50;
const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0) ? Math.min(Math.floor(v), 1e7) : 0;
export async function topPlayers() {
  const x = await r(sb.from('profiles').select('id,ign,look,ms:progress->ms,earned:progress->earned').order('progress->st', { ascending: false, nullsFirst: false }).order('progress->sc', { ascending: false, nullsFirst: false }).order('ign').limit(LB_TOP));
  if (x.error) return x;
  return { data: (x.data || []).map(p => ({ id: p.id, ign: String(p.ign || '').slice(0, 16), look: p.look, ms: p.ms && typeof p.ms === 'object' ? p.ms : {}, fish: num(p.earned) })).filter(p => p.ign) };
}
// ---------- the kart leaderboard of one track: the fastest whole races. progress.kr = { map: [race, best lap, first lap] } ----------
export async function kartTop(zone, n = 30) {
  if (!/^[a-z]+$/.test(zone)) return { data: [] }; const k = `progress->kr->${zone}`, x = await r(sb.from('profiles').select(`id,ign,look,kr:${k}`).not(`${k}->0`, 'is', null).order(`${k}->0`, { ascending: true }).order('ign').limit(n));
  return x.error ? x : { data: (x.data || []).map(p => ({ id: p.id, ign: String(p.ign || '').slice(0, 16), look: p.look, kr: p.kr })).filter(p => p.ign) };
}
// how many players are ahead of these stars and cleared rooms (your place is that + 1)
export async function aheadOf(st, sc) {
  st |= 0; sc |= 0;
  try { const x = await sb.from('profiles').select('id', { count: 'exact', head: true }).or(`progress->st.gt.${st},and(progress->st.eq.${st},progress->sc.gt.${sc})`); return x.error ? null : x.count; } catch (e) { return null; }
}

// ---------- fish top-ups (Stripe): open checkout, then collect paid fish ----------
export async function startCheckout(pack) {
  try { const x = await sb.functions.invoke('create-checkout', { body: { pack } }); if (x.error || !x.data || !x.data.url) return { error: (x.data && x.data.error) || "Couldn't open the payment page. Please try again." }; return { url: x.data.url }; }
  catch (e) { return { error: "Can't reach the payment server." }; }
}
export const myPurchases = () => rr(sb.from('purchases').select('id,pack,fish,claimed').order('created_at').limit(200));
// mark one paid row collected; only succeeds once, so fish can't be collected twice
export async function collectPurchase(id) { const x = await r(sb.from('purchases').update({ claimed: true }).eq('id', id).eq('claimed', false).select('id,fish')); return x.data && x.data[0] ? x.data[0].fish | 0 : -1; } // -1: not collected (already, or failed)
