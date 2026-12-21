-- Locked In: Singapore: lets the S$2 "Ad-free" purchase be recorded (it has no fish, and its pack name is 'noads').
-- Supabase > SQL Editor > New query > paste this > Run. Safe to run more than once.
alter table public.purchases drop constraint if exists purchases_pack_check;
alter table public.purchases add constraint purchases_pack_check check (pack ~ '^(f[0-9]{3,5}|noads)$');
alter table public.purchases drop constraint if exists purchases_fish_check;
alter table public.purchases add constraint purchases_fish_check check (fish between 0 and 100000);
