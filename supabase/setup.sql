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

-- ---------- friends list (also in friends.sql) ----------

create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester uuid not null references auth.users(id) on delete cascade,
  addressee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
-- one friendship per pair of players, whichever of them asked first
create unique index if not exists friendships_pair
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

alter table public.friendships enable row level security;
grant select, insert, delete on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;

-- you only ever see requests you sent or received
drop policy if exists "friends: see own" on public.friendships;
create policy "friends: see own" on public.friendships for select to authenticated
  using (auth.uid() in (requester, addressee));
-- you can only send a request as yourself, and it starts as pending
drop policy if exists "friends: send" on public.friendships;
create policy "friends: send" on public.friendships for insert to authenticated
  with check (requester = auth.uid() and status = 'pending');
-- only the person who received a request can accept it
drop policy if exists "friends: accept" on public.friendships;
create policy "friends: accept" on public.friendships for update to authenticated
  using (addressee = auth.uid()) with check (status = 'accepted');
-- either player can decline, cancel or unfriend
drop policy if exists "friends: remove" on public.friendships;
create policy "friends: remove" on public.friendships for delete to authenticated
  using (auth.uid() in (requester, addressee));
