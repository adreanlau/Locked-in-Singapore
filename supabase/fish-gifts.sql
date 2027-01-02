-- Locked In: Singapore: golden fish as a present, from you (the owner) to any player.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run. Safe to run again.
--
-- Afterwards, one line sends a present (the player's in-game name, then how many fish):
--   select public.give_fish('THEIR_NAME', 1000);
-- The player sees a present on the screen the next time they are in the game.
-- Only this SQL editor can send. Players can only see and open their own presents, each one once.

create table if not exists public.fish_gifts (
  id         bigint generated always as identity primary key,
  recipient  uuid not null references auth.users (id) on delete cascade,
  fish       integer not null check (fish between 1 and 100000),
  from_name  text not null default 'ADrEX' check (char_length(from_name) between 1 and 24),
  claimed    boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists fish_gifts_recipient on public.fish_gifts (recipient) where not claimed;

alter table public.fish_gifts enable row level security;
revoke all on public.fish_gifts from anon, authenticated;
grant select on public.fish_gifts to authenticated;
grant update (claimed) on public.fish_gifts to authenticated;

drop policy if exists "fish gifts: see own" on public.fish_gifts;
create policy "fish gifts: see own" on public.fish_gifts for select to authenticated
  using ((select auth.uid()) = recipient);
-- opening a present: only your own, only once, never back
drop policy if exists "fish gifts: open own" on public.fish_gifts;
create policy "fish gifts: open own" on public.fish_gifts for update to authenticated
  using ((select auth.uid()) = recipient and claimed = false)
  with check ((select auth.uid()) = recipient and claimed = true);

create or replace function public.give_fish(player text, amount integer, from_who text default 'ADrEX')
returns text language plpgsql set search_path = '' as $$
declare who uuid; nm text;
begin
  select id, ign into who, nm from public.profiles where lower(ign) = lower(trim(player));
  if who is null then raise exception 'No player is called "%". Check the spelling of the in-game name.', player; end if;
  insert into public.fish_gifts (recipient, fish, from_name) values (who, amount, from_who);
  return format('Sent %s golden fish to %s', amount, nm);
end $$;
revoke all on function public.give_fish(text, integer, text) from public, anon, authenticated;
