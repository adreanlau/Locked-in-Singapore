// Supabase: one client for accounts (Auth), player profiles (the `profiles` table) and multiplayer (Realtime).
// The table and its security rules are in supabase/setup.sql.
import { createClient } from '@supabase/supabase-js';

export let sb = null;
export function initSupa(cfg) {
  sb = createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'lockedin.auth' },
    realtime: { params: { eventsPerSecond: 8 } },
  });
  return sb;
}

// password rule: 8+ characters with a letter, a number and a special character
export const pwChecks = pw => [
  [pw.length >= 8, 'At least 8 characters'],
  [/[A-Za-z]/.test(pw), 'At least one letter'],
  [/[0-9]/.test(pw), 'At least one number'],
  [/[^A-Za-z0-9]/.test(pw), 'At least one special character, like ! @ # ?'],
];
export const pwOK = pw => pwChecks(pw).every(c => c[0]);
export const emailOK = e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
// in-game name: what other players see. Letters, numbers and underscores, 3 to 16 long.
export const IGN_RE = /^[A-Za-z0-9_]{3,16}$/;

const here = () => location.origin + location.pathname;
function friendly(error) {
  const m = String((error && (error.message || error.error_description)) || error || '');
  if (/invalid login/i.test(m)) return 'Wrong email or password.';
  if (/not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox (and spam) for the link.';
  if (/already registered|already exists/i.test(m)) return 'That email already has an account. Sign in instead.';
  if (/manual linking/i.test(m)) return "Linking isn't switched on yet. Please try again another day.";
  if (/rate limit|too many/i.test(m)) return 'Too many tries. Please wait a few minutes and try again.';
  if (/password/i.test(m) && /weak|short|character|should/i.test(m)) return 'That password is too weak. Use 8+ characters with a letter, a number and a special character.';
  if (/failed to fetch|network/i.test(m)) return "Can't reach the game server. Check your internet connection.";
  return m || 'Something went wrong. Please try again.';
}
const wrap = async p => { try { const r = await p; if (r.error) return { error: friendly(r.error) }; return { data: r.data }; } catch (e) { return { error: friendly(e) }; } };

export const signUp = (email, password) => wrap(sb.auth.signUp({ email, password, options: { emailRedirectTo: here() } }));
export const signIn = (email, password) => wrap(sb.auth.signInWithPassword({ email, password }));
// Google / Facebook: goes to the provider's page and comes back here signed in
export const signInWith = provider => wrap(sb.auth.signInWithOAuth({ provider, options: { redirectTo: here(), queryParams: provider === 'google' ? { prompt: 'select_account' } : {} } }));
// add one of those to the account that is signed in now, even if its email is different (needs "Allow manual linking" on in Supabase)
export const linkWith = provider => wrap(sb.auth.linkIdentity({ provider, options: { redirectTo: here(), queryParams: provider === 'google' ? { prompt: 'select_account' } : {} } }));
export const myLogins = async () => { const r = await wrap(sb.auth.getUserIdentities()); return r.data ? (r.data.identities || []).map(i => i.provider) : null; };
// someone tapped Google by mistake and backed out before picking a name: remove that empty account, so the Google login is free to be
// linked to their real one (supabase/signin-tidy.sql; it never touches an account with a kitty)
export const dropEmpty = () => wrap(sb.rpc('drop_empty_account'));
// which of those are switched on in Supabase (Authentication -> Sign In / Providers). Only those get a button.
export async function loginProviders(cfg) {
  try { const r = await fetch(cfg.supabaseUrl + '/auth/v1/settings', { headers: { apikey: cfg.supabaseKey } }); const j = await r.json(); const e = j.external || {}; return ['google', 'facebook', 'discord'].filter(k => e[k]); } catch (e) { return []; }
}
export const signOut = () => wrap(sb.auth.signOut());
// sign out on this device only (signOut() above ends the account's sessions everywhere)
export const signOutHere = () => wrap(sb.auth.signOut({ scope: 'local' }));
export const sendReset = email => wrap(sb.auth.resetPasswordForEmail(email, { redirectTo: here() }));
export const setPassword = password => wrap(sb.auth.updateUser({ password }));
export const currentSession = async () => { const r = await wrap(sb.auth.getSession()); return r.data ? r.data.session : null; };

const COLS = 'id,ign,look,tokens,progress,created_at';
export const getProfile = uid => wrap(sb.from('profiles').select(COLS).eq('id', uid).maybeSingle());
export async function ignTaken(ign, uid) {
  const like = ign.replace(/[\\%_]/g, m => '\\' + m); // match the name exactly, ignoring case
  const r = await wrap(sb.from('profiles').select('id').ilike('ign', like).limit(2));
  if (r.error) return { error: r.error };
  return { data: (r.data || []).some(x => x.id !== uid) };
}
export async function createProfile(row) {
  const r = await wrap(sb.from('profiles').insert(row).select(COLS).single());
  if (r.error && /duplicate|unique|23505/i.test(r.error)) return { error: 'That name is taken. Try another one.' };
  return r;
}
export async function updateProfile(uid, patch) {
  const r = await wrap(sb.from('profiles').update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq('id', uid).select(COLS).single());
  if (r.error && /duplicate|unique|23505/i.test(r.error)) return { error: 'That name is taken. Try another one.' };
  return r;
}
// player feedback and problem reports (table from supabase/feedback.sql; a missing table just fails quietly)
export const sendFeedback = row => sb ? wrap(sb.from('feedback').insert(row)) : Promise.resolve({ error: 'offline' });
