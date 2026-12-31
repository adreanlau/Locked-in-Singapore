// Playing nicely: blocking a player, reporting one, a gentle word filter, and deleting your own account.
// Blocks live in the `blocks` table (supabase/safety.sql) and in this browser, so they still work for guests and before
// the table exists. A blocked player's kitty, chat, invites and requests never reach you, and the database turns away
// their friend requests and gifts.
import { sb } from './supa.js';

const KEY = 'lis-blocks', MAX = 200, okU = u => typeof u === 'string' && u.length > 0 && u.length <= 64;
let who = 'guest', LIST = new Map(); // uid -> name
const store = () => { try { const j = JSON.parse(localStorage.getItem(KEY)); return j && typeof j === 'object' ? j : {}; } catch (e) { return {}; } };
const keep = () => { try { const j = store(); j[who] = [...LIST].slice(-MAX); localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) { } };
const read = k => { const a = store()[k]; return new Map((Array.isArray(a) ? a : []).filter(x => Array.isArray(x) && okU(x[0])).map(x => [x[0], String(x[1] || 'Player').slice(0, 16)])); };
LIST = read(who);

export const isBlocked = u => LIST.has(u);
export const blockedList = () => [...LIST].map(([u, n]) => ({ u, n }));
const uuid = u => /^[0-9a-f-]{36}$/i.test(u);

// signing in or out: whose list is it? An account's list also comes from the server, so it follows you to other devices
export async function blocksFor(id, changed) {
  who = id || 'guest'; LIST = read(who); changed();
  if (!id || !sb) return;
  try {
    const r = await sb.from('blocks').select('blocked,name').eq('blocker', id).limit(MAX);
    if (r.error || who !== id) return;
    const on = new Set(r.data.map(x => x.blocked)); for (const x of r.data) LIST.set(x.blocked, String(x.name || 'Player').slice(0, 16));
    const up = [...LIST].filter(([u]) => uuid(u) && !on.has(u)); // blocked while offline (or before the table was there)
    if (up.length) await sb.from('blocks').insert(up.map(([u, n]) => ({ blocker: id, blocked: u, name: n })));
    keep(); changed();
  } catch (e) { }
}
export async function block(u, n) {
  if (!okU(u)) return; LIST.set(u, String(n || 'Player').slice(0, 16)); keep();
  if (who !== 'guest' && uuid(u) && sb) try { await sb.from('blocks').insert({ blocker: who, blocked: u, name: LIST.get(u) }); } catch (e) { }
}
export async function unblock(u) {
  LIST.delete(u); keep();
  if (who !== 'guest' && uuid(u) && sb) try { await sb.from('blocks').delete().eq('blocker', who).eq('blocked', u); } catch (e) { }
}

// what a player said lately, kept only in memory: goes along with a report so we can see what happened
const SAID = new Map();
export function heard(u, text) { if (!okU(u) || !text) return; const a = SAID.get(u) || []; a.push(text); if (a.length > 6) a.shift(); SAID.delete(u); SAID.set(u, a); if (SAID.size > 40) SAID.delete(SAID.keys().next().value); }
export const saidBy = u => SAID.get(u) || [];

// rude words turn into "meow". Whole words only, so ordinary words that happen to contain one are left alone
const RUDE = ['f+u+c+k+(?:e[rd]s?|ing?|s)?', 'motherf\\w+', 's+h+i+t+(?:ty|s)?', 'bullshit', 'b[i1]tch(?:es|y)?', 'c[u]nts?', 'd[i1]ckhead', 'dicks?', 'pussy', 'assholes?', 'arseholes?', 'bastards?', 'whores?', 'sluts?', 'n[i1]gg(?:er|a)s?', 'f[a4]gg?(?:ot)?s?', 'retards?', 'rap(?:e|ist)', 'porn', 'nudes?', 'wank(?:er)?s?', 'cocks?', 'kys', 'wtf', 'stfu',
  'kan ?ni ?na\\w*', 'knn(?:b?ccb)?', 'ccb', 'chee ?bye', 'cheebai', 'lan ?jiao', 'lanjiao', 'pukimak', 'pundek', 'nabei'];
const RX = new RegExp('(^|[^\\p{L}\\p{N}])(?:' + RUDE.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
export const mild = t => String(t).replace(RX, '$1meow').replace(RX, '$1meow');
// a name can hide a word between underscores, digits or capitals, so look at its parts
const NAME_BAD = /fuck|nigg(?:er|a)|cunt|faggot|cheebye|pukimak|hitler|rapist|porn/i;
export const nameOK = n => { const parts = String(n).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\d]+/g, ' '); return !NAME_BAD.test(String(n).replace(/[_\d]/g, '')) && mild(parts) === parts && !/(^|_)(admin|moderator|support|zyntex)(_|\d|$)/i.test(n); };

// removes the account that is signed in, with everything in it (supabase/safety.sql). true: gone
export async function deleteAccount() {
  try { const r = await sb.rpc('delete_my_account'); if (r.error) return { error: /find|exist|schema/i.test(r.error.message || '') ? 'missing' : 'failed' }; return { ok: r.data === true }; } catch (e) { return { error: 'offline' }; }
}
export function forget(id) { try { const j = store(); delete j[id]; localStorage.setItem(KEY, JSON.stringify(j)); } catch (e) { } }
