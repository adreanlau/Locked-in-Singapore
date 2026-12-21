-- Locked In: Singapore: lets the payment webhook record purchases (fixes "500 ERR" in Stripe).
-- Supabase > SQL Editor > New query > paste this > Run. Safe to run more than once.
grant usage on schema public to service_role;
grant select, insert on public.purchases to service_role;
