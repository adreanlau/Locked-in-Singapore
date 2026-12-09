-- Locked In: Singapore — let players gift e-scooters (Wonder Vault "Rides") as well as clothes.
-- Run this once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe to run again. It only widens which item codes a gift may carry: clothes (pc1, pe3, ...) and rides (rs1, rs2, ...).
alter table public.gifts drop constraint if exists gifts_item_check;
alter table public.gifts add constraint gifts_item_check check (item ~ '^(p[a-z]|rs)[0-9]{1,2}$');
