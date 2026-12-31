-- Locked In: Singapore: blocking players, and "Delete my account" (Google Play asks for both).
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run. Safe to run again.

-- ---------- blocked players ----------
create table if not exists public.blocks (
  blocker uuid not null references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Player' check (char_length(name) <= 16),
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index if not exists blocks_blocked on public.blocks (blocked);
alter table public.blocks enable row level security;
grant select, insert, delete on public.blocks to authenticated;
-- you only ever see and change your own list: nobody can look up who blocked them
drop policy if exists "blocks: see own" on public.blocks;
create policy "blocks: see own" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
drop policy if exists "blocks: add own" on public.blocks;
create policy "blocks: add own" on public.blocks for insert to authenticated with check (blocker = (select auth.uid()));
drop policy if exists "blocks: remove own" on public.blocks;
create policy "blocks: remove own" on public.blocks for delete to authenticated using (blocker = (select auth.uid()));

-- true when `other` has blocked the player who is asking (used by the two rules below)
create or replace function public.blocked_by(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where blocker = other and blocked = auth.uid());
$$;
revoke all on function public.blocked_by(uuid) from public, anon;
grant execute on function public.blocked_by(uuid) to authenticated;

-- someone you blocked can't send you friend requests or gifts
drop policy if exists "friends: send" on public.friendships;
create policy "friends: send" on public.friendships for insert to authenticated
  with check (requester = (select auth.uid()) and status = 'pending' and not public.blocked_by(addressee));
drop policy if exists "gifts: send" on public.gifts;
create policy "gifts: send" on public.gifts for insert to authenticated
  with check (sender = (select auth.uid()) and not public.blocked_by(recipient));

-- ---------- delete my account ----------
-- Removes the caller's own login and, with it, everything tied to it: kitty, fish, progress, friends, gifts, blocks and
-- purchase rows. Their feedback messages go too. (Stripe and Google Play keep their own payment records.)
create or replace function public.delete_my_account() returns boolean
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return false; end if;
  delete from public.feedback where user_id = me;
  delete from auth.users where id = me;
  return found;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
