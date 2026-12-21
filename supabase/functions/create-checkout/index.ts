// Locked In: Singapore — opens a secure Stripe Checkout page for one fish pack.
// The game calls this with { pack: 'f500' } while the player is signed in. Prices live HERE (not in the
// game), so nobody can change what they pay. Paste into Supabase: Edge Functions > Deploy a new function
// > Via Editor, name it "create-checkout". Secrets needed: STRIPE_SECRET_KEY (and optionally GAME_URL).
import Stripe from 'npm:stripe@17';
import { createClient } from 'npm:@supabase/supabase-js@2';

const PACKS: Record<string, { fish: number; cents: number; first: number }> = {
  f500: { fish: 500, cents: 198, first: 10 },
  f1350: { fish: 1350, cents: 498, first: 20 },
  f2800: { fish: 2800, cents: 998, first: 30 },
  f5800: { fish: 5800, cents: 1998, first: 50 },
  f12000: { fish: 12000, cents: 3498, first: 10 },
  f25000: { fish: 25000, cents: 5998, first: 10 },
  f50000: { fish: 50000, cents: 9998, first: 10 },
  noads: { fish: 0, cents: 200, first: 0 }, // going ad-free (no fish)
};
const GAME_URL = Deno.env.get('GAME_URL') || 'https://locked-in-singapore.topaziq-zyntext-qervyn.workers.dev/';
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '');
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SERVICE_KEY') ?? '');
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  try {
    // who is buying: check the player's sign-in token
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
    const { data: { user } } = await admin.auth.getUser(token);
    if (!user) return json({ error: 'Please sign in first.' }, 401);
    const { pack } = await req.json().catch(() => ({}));
    const p = PACKS[pack as string];
    if (!p) return json({ error: 'Unknown fish pack.' }, 400);
    // first time buying this pack: show the bonus on the checkout page (the webhook adds it)
    const { count } = await admin.from('purchases').select('id', { count: 'exact', head: true }).eq('user_id', user.id).eq('pack', pack);
    if (pack === 'noads' && count) return json({ error: "You're already ad-free. Thank you!" }, 400);
    const bonus = count ? 0 : Math.round(p.fish * p.first / 100);
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ quantity: 1, price_data: { currency: 'sgd', unit_amount: p.cents, product_data: {
        name: pack === 'noads' ? 'Ad-free play' : `${p.fish.toLocaleString('en-SG')} golden fish${bonus ? ` + ${bonus.toLocaleString('en-SG')} first-buy bonus` : ''}`,
        description: pack === 'noads' ? 'Locked In: Singapore: no ads, and ×2 fish after every escape is instant. Forever, on your account.' : 'Locked In: Singapore in-game golden fish',
      } } }],
      client_reference_id: user.id,
      metadata: { uid: user.id, pack },
      payment_intent_data: { metadata: { uid: user.id, pack } },
      customer_email: user.email ?? undefined,
      success_url: `${GAME_URL}?paid=1`,
      cancel_url: `${GAME_URL}?paid=0`,
    });
    return json({ url: session.url });
  } catch (e) {
    console.error('create-checkout', e);
    return json({ error: 'Could not start the payment. Please try again.' }, 500);
  }
});
