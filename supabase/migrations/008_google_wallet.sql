-- =====================================================================
-- CafeConnect | Migration 008 | Google Wallet
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================
-- Lets the secure google-wallet function read the member's name and café
-- details and keep a record of which cards were saved to a wallet.
-- (Only used inside Supabase's servers, never by the website itself.)

grant select on public.customers to service_role;
grant select on public.cafes to service_role;
grant select, insert, update on public.wallet_passes to service_role;
