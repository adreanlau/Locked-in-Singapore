-- Locked In: Singapore — friends list.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to run again: it skips anything that already exists.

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
