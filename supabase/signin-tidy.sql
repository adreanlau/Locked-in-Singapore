-- Run once in Supabase -> SQL Editor.
-- If someone taps "Continue with Google" by mistake and backs out before picking a name, this removes that empty
-- account, so their Google login can be linked to the account they already have.
-- It only ever removes the caller's own account, and never one that has a kitty (a row in profiles).
create or replace function public.drop_empty_account() returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or exists (select 1 from public.profiles where id = auth.uid()) then return false; end if;
  delete from auth.users where id = auth.uid();
  return found;
end $$;
revoke all on function public.drop_empty_account() from public, anon;
grant execute on function public.drop_empty_account() to authenticated;
