-- Locked In: Singapore — gift emails.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run. Safe to run again.
-- Gifts are deleted from public.gifts as soon as they are opened, so every new gift is also copied into
-- gift_log here. The gift-email Edge Function reads from this table, so a fake call can't make it email anyone,
-- and emailed_at makes sure each gift sends at most one email. Players can't read or change this table.

create table if not exists public.gift_log (
  id bigint generated always as identity primary key,
  gift_id bigint,
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  item text not null,
  created_at timestamptz not null default now(),
  emailed_at timestamptz,
  status text
);
create index if not exists gift_log_recipient on public.gift_log (recipient, emailed_at);
alter table public.gift_log enable row level security; -- no policies: only the Edge Function (service role) can use it
revoke all on public.gift_log from anon, authenticated;

create or replace function public.log_gift() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.gift_log (gift_id, sender, recipient, item) values (new.id, new.sender, new.recipient, new.item);
  return new;
end $$;
revoke all on function public.log_gift() from public, anon, authenticated;

drop trigger if exists gifts_log on public.gifts;
create trigger gifts_log after insert on public.gifts for each row execute function public.log_gift();

-- After running this: Database > Webhooks > Create a new hook
--   Name: gift_email · Table: gift_log · Events: Insert · Type: Supabase Edge Functions · Function: gift-email · Method: POST
