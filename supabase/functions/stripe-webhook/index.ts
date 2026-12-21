// Locked In: Singapore — Stripe tells this function when a payment goes through; it records the fish.
// Paste into Supabase: Edge Functions > Deploy a new function > Via Editor, name it "stripe-webhook",
// and turn OFF "Verify JWT" for it (Stripe can't sign in; the Stripe signature check below protects it).
// Secrets needed: STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.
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
const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '');
const WHSEC = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SERVICE_KEY') ?? '');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ok = () => new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  const sig = req.headers.get('Stripe-Signature') ?? '';
  const body = await req.text();
  let event: Stripe.Event;
  try { event = await stripe.webhooks.constructEventAsync(body, sig, WHSEC, undefined, Stripe.createSubtleCryptoProvider()); }
  catch (_) { return new Response('Bad signature', { status: 400 }); }

  // card / Apple Pay / Google Pay finish at once; PayNow and other bank payments may finish a little later
  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.async_payment_succeeded') return ok();
  const s = event.data.object as Stripe.Checkout.Session;
  if (s.payment_status !== 'paid') return ok(); // not paid yet: async_payment_succeeded will come later
  const uid = s.metadata?.uid ?? s.client_reference_id ?? '', pack = s.metadata?.pack ?? '', p = PACKS[pack];
  if (!UUID.test(uid) || !p || s.amount_total !== p.cents || s.currency !== 'sgd') { console.error('stripe-webhook: unexpected session', s.id); return ok(); }

  const { count, error: ce } = await admin.from('purchases').select('id', { count: 'exact', head: true }).eq('user_id', uid).eq('pack', pack);
  if (ce) { console.error(ce); return new Response('db error', { status: 500 }); } // Stripe will retry
  const fish = p.fish + (count ? 0 : Math.round(p.fish * p.first / 100));
  const { error } = await admin.from('purchases').insert({ user_id: uid, pack, fish, amount_cents: s.amount_total, currency: s.currency, stripe_session: s.id });
  if (error && error.code !== '23505') { console.error(error); return new Response('db error', { status: 500 }); } // 23505 = already recorded
  return ok();
});
