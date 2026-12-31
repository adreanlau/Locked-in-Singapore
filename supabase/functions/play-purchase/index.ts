// Locked In: Singapore: checks a Google Play purchase with Google, records the fish, then uses the purchase up so the
// same pack can be bought again. The Android app calls this with { pack: 'f500', token: '…' } while the player is signed in.
// Paste into Supabase: Edge Functions > Deploy a new function > Via Editor, name it "play-purchase".
// Secret needed: GOOGLE_PLAY_KEY (the whole JSON key file of the Google service account that may see orders).
import { createClient } from 'npm:@supabase/supabase-js@2';

const PKG = 'com.lockedinsg.game';
// keep in step with stripe-webhook. The ids are also the product ids in Play Console.
const PACKS: Record<string, { fish: number; cents: number; first: number }> = {
  f500: { fish: 500, cents: 198, first: 10 },
  f1350: { fish: 1350, cents: 498, first: 20 },
  f2800: { fish: 2800, cents: 998, first: 30 },
  f5800: { fish: 5800, cents: 1998, first: 50 },
  f12000: { fish: 12000, cents: 3498, first: 10 },
  f25000: { fish: 25000, cents: 5998, first: 10 },
  f50000: { fish: 50000, cents: 9998, first: 10 },
};
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SERVICE_KEY') ?? '');
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// sign in to Google as the service account (kept for most of the hour it lasts)
const b64 = (x: string | Uint8Array) => { const u = typeof x === 'string' ? new TextEncoder().encode(x) : x; let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
let pass = { t: '', until: 0 };
async function google(): Promise<string> {
  const now = Math.floor(Date.now() / 1000); if (pass.until > now + 60) return pass.t;
  const k = JSON.parse(Deno.env.get('GOOGLE_PLAY_KEY') ?? '{}');
  const der = Uint8Array.from(atob(String(k.private_key).replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const body = `${b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64(JSON.stringify({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }))}`;
  const sig = new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body)));
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${body}.${b64(sig)}` }) });
  if (!r.ok) throw new Error('google sign-in ' + r.status);
  const j = await r.json(); pass = { t: j.access_token, until: now + (j.expires_in ?? 3600) }; return pass.t;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  try {
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return json({ error: 'Please sign in first.' }, 401);
    const { pack, token } = await req.json().catch(() => ({}));
    const p = Object.hasOwn(PACKS, String(pack)) ? PACKS[pack as string] : null;
    if (!p || typeof token !== 'string' || !/^[\w.-]{10,2000}$/.test(token)) return json({ error: 'Unknown purchase.' }, 400);

    const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PKG}/purchases/products/${pack}/tokens/${encodeURIComponent(token)}`;
    const head = { Authorization: `Bearer ${await google()}` };
    const g = await fetch(url, { headers: head });
    if (g.status === 400 || g.status === 404 || g.status === 410) return json({ error: 'Google does not know this purchase.' });
    if (!g.ok) throw new Error('google purchase ' + g.status);
    const b = await g.json();
    if (b.purchaseState === 2) return json({ pending: true }); // cash or slow payments: the app asks again later
    if (b.purchaseState !== 0) return json({ error: 'This purchase was cancelled.' });

    // one row per purchase, whoever sends it: the unique column stops the same one counting twice
    const id = 'play:' + (b.orderId || Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))), c => c.toString(16).padStart(2, '0')).join(''));
    const { data: had, error: he } = await admin.from('purchases').select('user_id').eq('stripe_session', id).maybeSingle();
    if (he) throw he;
    if (!had) {
      if (b.consumptionState === 1) return json({ error: 'This purchase was already used.' });
      const { count, error: ce } = await admin.from('purchases').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('pack', pack);
      if (ce) throw ce;
      const fish = p.fish + (count ? 0 : Math.round(p.fish * p.first / 100));
      const { error } = await admin.from('purchases').insert({ user_id: user.id, pack, fish, amount_cents: p.cents, currency: 'sgd', stripe_session: id });
      if (error && error.code !== '23505') throw error;
    }
    if (b.consumptionState !== 1) { const c = await fetch(url + ':consume', { method: 'POST', headers: head }); if (!c.ok) console.error('play-purchase: consume', c.status); } // the app sends it again next time
    return json({ ok: true });
  } catch (e) {
    console.error('play-purchase', e);
    return json({ error: 'later' }, 500);
  }
});
