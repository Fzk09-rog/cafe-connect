-- =====================================================================
-- CafeConnect | Migration 007 | Let the secure sending function read what it needs
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================
-- Newer Supabase projects do not give the server-side role automatic access to
-- new tables. These lines give it ONLY the access the send-push function needs.
-- (This role is used only inside Supabase's servers, never by the website.)

grant usage on schema public to service_role;

grant select on public.cafe_admins to service_role;                 -- check who is allowed to send
grant select on public.memberships to service_role;                 -- check who still accepts offers
grant select, delete on public.notification_subscriptions to service_role;  -- find and clean up phones
grant select, insert on public.push_campaigns to service_role;      -- daily limit + message log
