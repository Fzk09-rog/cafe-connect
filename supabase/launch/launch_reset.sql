-- LAUNCH-DAY CLEANUP
-- Deletes ALL customers (and their cards, stamps, visits and phone entries),
-- all sent-message history and test logs. Your café, offers, owner logins and
-- settings are NOT touched.
-- Run this ONCE, on launch day, after your last test. It cannot be undone.

delete from public.push_campaigns;
delete from public.customers;
delete from public.audit_logs;
delete from public.recovery_attempts;

-- Afterwards this should show zeros:
select
  (select count(*) from public.customers) as customers,
  (select count(*) from public.memberships) as memberships,
  (select count(*) from public.notification_subscriptions) as phones;
