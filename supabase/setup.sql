-- Locked In: Singapore — run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- It creates the player profiles table (in-game name, character look, tokens, mission progress)
-- and the security rules: everyone signed in can see names and looks; only you can change your own row.

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  ign         text not null check (ign ~ '^[A-Za-z0-9_]{3,16}$'),
  look        jsonb not null default '{}'::jsonb check (pg_column_size(look) < 2000),
  tokens      integer not null default 0 check (tokens between 0 and 1000000),
  progress    jsonb not null default '{}'::jsonb check (pg_column_size(progress) < 20000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- in-game names are unique, ignoring capital letters ("Max" and "max" count as the same)
create unique index if not exists profiles_ign_unique on public.profiles (lower(ign));

alter table public.profiles enable row level security;

-- newer Supabase projects don't expose new tables automatically: let signed-in players use this one
-- (row-level security below still limits each player to changing only their own row)
grant select, insert, update on public.profiles to authenticated;

drop policy if exists "profiles readable by players" on public.profiles;
create policy "profiles readable by players" on public.profiles
  for select to authenticated using (true);

drop policy if exists "players create own profile" on public.profiles;
create policy "players create own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = id);

drop policy if exists "players update own profile" on public.profiles;
create policy "players update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- no delete policy: deleting the account in Authentication → Users removes the profile too
