-- =====================================================================
-- CafeConnect | Migration 005 | NOVA (single cafe) + Phase 5 offers
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- ---------- Part 1: remove the demo cafes, create NOVA ----------
delete from public.cafes where is_demo;

-- Tidy: remove any customer records left without a membership
delete from public.customers c
where not exists (select 1 from public.memberships m where m.customer_id = c.id);

insert into public.cafes
  (slug, name, welcome_message, address, opening_hours,
   loyalty_title, stamps_required, loyalty_reward, setup_status)
values
  ('nova', 'NOVA',
   'Welcome to NOVA! Join our membership, collect 7 stamps and enjoy a free pastry or coffee.',
   'Yeswanthpur, Platform Road, Bangalore',
   '9 AM to 11 PM',
   'NOVA Stamps', 7, 'A free pastry or coffee', 'active')
on conflict (slug) do nothing;

-- Make the temporary email the owner of NOVA
insert into public.cafe_admins (user_id, cafe_id, role)
select u.id, c.id, 'cafe_owner'
from auth.users u
join public.cafes c on c.slug = 'nova'
where lower(u.email) = lower('faizaanf045@gmail.com')
on conflict do nothing;

-- ---------- Part 2: offers, owners can manage their own ----------
alter table public.offers
  add constraint offers_image_url_check
  check (image_url is null or (char_length(image_url) <= 500 and image_url ~* '^https://[^[:space:]]+$'));

-- Customers see an offer only while it is published and inside its dates (India time)
drop policy if exists "Anyone can view live offers" on public.offers;
create policy "Anyone can view live offers" on public.offers
  for select to anon, authenticated
  using (
    is_published
    and (starts_at is null or starts_at <= (now() at time zone 'Asia/Kolkata')::date)
    and (ends_at is null or ends_at >= (now() at time zone 'Asia/Kolkata')::date)
    and exists (select 1 from public.cafes c where c.id = offers.cafe_id and c.is_active)
  );

create policy "Owners add offers" on public.offers
  for insert to authenticated with check (public.is_cafe_owner(cafe_id));
create policy "Owners edit offers" on public.offers
  for update to authenticated
  using (public.is_cafe_owner(cafe_id)) with check (public.is_cafe_owner(cafe_id));
create policy "Owners delete offers" on public.offers
  for delete to authenticated using (public.is_cafe_owner(cafe_id));

-- ---------- Part 3: a safe place for offer pictures ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('offer-images', 'offer-images', true, 2097152,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Each cafe's pictures live in a folder named after its ID.
create or replace function public.can_manage_cafe_files(p_folder text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_folder ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then (public.is_super_admin() or public.is_cafe_owner(p_folder::uuid))
    else false
  end;
$$;
revoke execute on function public.can_manage_cafe_files(text) from public, anon;
grant execute on function public.can_manage_cafe_files(text) to authenticated;

create policy "Owners view their offer images" on storage.objects
  for select to authenticated
  using (bucket_id = 'offer-images'
         and public.can_manage_cafe_files((storage.foldername(name))[1]));
create policy "Owners upload their offer images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'offer-images'
              and public.can_manage_cafe_files((storage.foldername(name))[1]));
create policy "Owners delete their offer images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'offer-images'
         and public.can_manage_cafe_files((storage.foldername(name))[1]));
