-- =====================================================================
-- CafeConnect | Seed 002 | Two SAMPLE cafes for testing (marked is_demo)
-- Before real launch you can remove them with:
--   delete from public.cafes where is_demo;
-- =====================================================================
insert into public.cafes
  (slug, name, tagline, welcome_message, address, phone, opening_hours,
   loyalty_title, loyalty_description, stamps_required, loyalty_reward, is_demo)
values
  ('dailybrew', 'Daily Brew', 'Slow mornings, honest coffee',
   'Welcome to Daily Brew! Join our membership to collect stamps and unlock rewards on every visit.',
   'Sample address, Indiranagar, Bengaluru', '+91 00000 00000',
   'Every day, 8:00 AM to 10:00 PM',
   'Brew Stamps', 'Earn one stamp for every drink you buy.', 8, 'Your 9th drink is on us', true),
  ('coffeecorner', 'Coffee Corner', 'Your neighbourhood corner',
   'Welcome to Coffee Corner! Become a member and enjoy special treats, just for regulars.',
   'Sample address, Koramangala, Bengaluru', '+91 00000 00000',
   'Mon to Sat, 7:30 AM to 9:30 PM',
   'Corner Card', 'Collect a stamp with every order above ₹150.', 6, 'A free signature coffee', true)
on conflict (slug) do nothing;

insert into public.offers (cafe_id, title, description, is_published)
select id, 'Weekend pastry pairing',
       'Add any pastry to your coffee for ₹99 on Saturdays and Sundays.', true
from public.cafes c
where c.slug = 'dailybrew'
  and not exists (select 1 from public.offers o where o.cafe_id = c.id);

insert into public.offers (cafe_id, title, description, is_published)
select id, 'Member morning special',
       'Members get 10% off before 10 AM on weekdays.', true
from public.cafes c
where c.slug = 'coffeecorner'
  and not exists (select 1 from public.offers o where o.cafe_id = c.id);
