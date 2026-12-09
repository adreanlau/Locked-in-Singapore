-- Locked In: Singapore — Wonder Vault gifts, and tester accounts.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to run again: it skips anything that already exists.

-- ---------- gifts: an item on its way from one player to another ----------
-- The sender adds a row; the receiver's game picks it up (even if they were offline), adds the item
-- to their wardrobe and deletes the row.
create table if not exists public.gifts (
  id bigint generated always as identity primary key,
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  item text not null check (item ~ '^(p[a-z]|rs)[0-9]{1,2}$'), -- clothes (pc1...) and rides (rs1...)
  created_at timestamptz not null default now(),
  check (sender <> recipient)
);
create index if not exists gifts_recipient on public.gifts (recipient);

alter table public.gifts enable row level security;
grant select, insert, delete on public.gifts to authenticated;

-- you see gifts you sent or are getting
drop policy if exists "gifts: see own" on public.gifts;
create policy "gifts: see own" on public.gifts for select to authenticated
  using ((select auth.uid()) in (sender, recipient));
-- you can only send as yourself
drop policy if exists "gifts: send" on public.gifts;
create policy "gifts: send" on public.gifts for insert to authenticated
  with check (sender = (select auth.uid()));
-- only the receiver can open (remove) a gift
drop policy if exists "gifts: open" on public.gifts;
create policy "gifts: open" on public.gifts for delete to authenticated
  using (recipient = (select auth.uid()));

-- ---------- testers: accounts that get unlimited golden fish in the Wonder Vault ----------
-- Only you can add people, from this SQL editor. Players can only check whether they themselves are on it.
create table if not exists public.testers (
  id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.testers enable row level security;
grant select on public.testers to authenticated;
drop policy if exists "testers: see self" on public.testers;
create policy "testers: see self" on public.testers for select to authenticated
  using (id = (select auth.uid()));

-- Make an account a tester: change YOUR_NAME to your in-game name (the one other players see), then Run.
insert into public.testers (id)
  select id from public.profiles where lower(ign) = lower('YOUR_NAME')
  on conflict do nothing;

-- To remove a tester later:
--   delete from public.testers where id = (select id from public.profiles where lower(ign) = lower('THEIR_NAME'));
