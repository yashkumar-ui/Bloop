-- One row per preference avoids overwriting unrelated changes from another device.
create table public.bloop_preferences (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 setting text not null check (setting in ('brightness','light','icons','zoom','seconds','hour24','reduce','solid','wallpaper','photo')),
 value jsonb not null check (octet_length(value::text) <= 160000),
 primary key (user_id,setting)
);
alter table public.bloop_preferences enable row level security;
revoke all on public.bloop_preferences from public, anon, authenticated;
grant select, insert, update on public.bloop_preferences to authenticated;
create policy own_preferences on public.bloop_preferences for all to authenticated
 using ((select auth.uid()) = user_id)
 with check ((select auth.uid()) = user_id);
