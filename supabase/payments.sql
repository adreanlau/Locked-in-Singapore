-- Locked In: Singapore — fish top-ups with Stripe.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run. Safe to run again.
--
-- Every paid Stripe checkout becomes one row here. Only the payment server (the stripe-webhook Edge Function,
-- using the service role) can add rows. Players can read their own rows and mark them collected once, which
-- is when the game adds the fish to their account. A collected row can never be un-collected.

create table if not exists public.purchases (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users (id) on delete cascade,
  pack            text not null check (pack ~ '^(f[0-9]{3,5}|noads)$'),
  fish            integer not null check (fish between 0 and 100000),
  amount_cents    integer not null check (amount_cents >= 0),
  currency        text not null default 'sgd',
  stripe_session  text not null unique,           -- the same payment can never be counted twice
  claimed         boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists purchases_user on public.purchases (user_id, claimed);

alter table public.purchases enable row level security;
grant select on public.purchases to authenticated;
grant update (claimed) on public.purchases to authenticated;
-- the payment webhook (server only) records purchases. Newer Supabase projects give tables no default permissions.
grant select, insert on public.purchases to service_role;

drop policy if exists "purchases: see own" on public.purchases;
create policy "purchases: see own" on public.purchases for select to authenticated
  using ((select auth.uid()) = user_id);

-- players may only flip their own unclaimed rows to claimed (never back)
drop policy if exists "purchases: collect own" on public.purchases;
create policy "purchases: collect own" on public.purchases for update to authenticated
  using ((select auth.uid()) = user_id and claimed = false)
  with check ((select auth.uid()) = user_id and claimed = true);
-- no insert or delete policy for players: only the payment server adds rows
