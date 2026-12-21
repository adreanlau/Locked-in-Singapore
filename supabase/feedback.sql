-- Feedback and problem reports from the Settings panel. Run once in Dashboard -> SQL Editor. Safe to run again.
create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete set null,
  ign text check (char_length(ign) <= 32),
  kind text not null check (kind in ('bug', 'idea', 'payment', 'other')),
  message text not null check (char_length(message) between 3 and 2000),
  contact text check (char_length(contact) <= 120),
  version text check (char_length(version) <= 40),
  device text check (char_length(device) <= 300),
  place text check (char_length(place) <= 80)
);
alter table public.feedback enable row level security;
-- anyone playing (signed in or guest) can send a report; nobody can read them from the game (you read them in the dashboard)
drop policy if exists "send feedback" on public.feedback;
create policy "send feedback" on public.feedback for insert to anon, authenticated
  with check (user_id is null or user_id = (select auth.uid()));
grant insert on public.feedback to anon, authenticated;
grant all on public.feedback to service_role;
