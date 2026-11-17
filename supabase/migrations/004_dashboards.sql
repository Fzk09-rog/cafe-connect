-- =====================================================================
-- CafeConnect | Migration 004 | Phase 4
-- Owner and admin dashboards: secure functions + extra hardening.
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- ---------- Hardening 1: owners can no longer read the raw customers table ----------
-- They get customer info only through owner_customers(), which hides the
-- phone and email of anyone who has not agreed to receive offers.
drop policy if exists "Owners can view their cafe customers" on public.customers;

-- ---------- Hardening 2: nobody on the website can read the secret key hashes ----------
revoke select on public.memberships from authenticated;
grant select (
  id, cafe_id, customer_id, membership_code, status, stamps,
  privacy_consent_at, privacy_policy_version,
  marketing_consent, marketing_consent_at, created_at, updated_at
) on public.memberships to authenticated;

-- =====================================================================
-- OWNER FUNCTIONS (each one checks the caller really owns that cafe)
-- =====================================================================

-- ---------- owner_customers: the member list for one cafe ----------
create or replace function public.owner_customers(p_cafe_id uuid)
returns table (
  membership_id uuid,
  membership_code text,
  customer_name text,
  status text,
  stamps integer,
  marketing_consent boolean,
  joined_at timestamptz,
  phone text,
  email text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (public.is_super_admin() or public.is_cafe_owner(p_cafe_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select m.id, m.membership_code, c.name, m.status, m.stamps,
         m.marketing_consent, m.created_at,
         case when m.marketing_consent then c.phone_normalized end,
         case when m.marketing_consent then c.email_normalized end
  from public.memberships m
  join public.customers c on c.id = m.customer_id
  where m.cafe_id = p_cafe_id
  order by m.created_at desc
  limit 5000;
end;
$$;

-- ---------- lookup_member: find a card by its ID (for the stamp desk) ----------
create or replace function public.lookup_member(p_cafe_id uuid, p_code text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_row record;
begin
  if not (public.is_super_admin() or public.is_cafe_owner(p_cafe_id)) then
    return jsonb_build_object('status', 'error', 'code', 'not_allowed');
  end if;
  if v_code !~ '^CC-[A-Z0-9]{8}$' then
    return jsonb_build_object('status', 'error', 'code', 'invalid_code');
  end if;

  select m.membership_code, m.stamps, m.status, c.name as customer_name,
         ca.stamps_required
  into v_row
  from public.memberships m
  join public.customers c on c.id = m.customer_id
  join public.cafes ca on ca.id = m.cafe_id
  where m.cafe_id = p_cafe_id and m.membership_code = v_code;

  if not found or v_row.status <> 'active' then
    return jsonb_build_object('status', 'error', 'code', 'not_found');
  end if;

  return jsonb_build_object(
    'status', 'found',
    'membership_code', v_row.membership_code,
    'customer_name', v_row.customer_name,
    'stamps', v_row.stamps,
    'stamps_required', v_row.stamps_required,
    'reward_ready', v_row.stamps >= v_row.stamps_required
  );
end;
$$;

-- ---------- add_stamp ----------
create or replace function public.add_stamp(p_cafe_id uuid, p_code text, p_count integer default 1)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_m record;
  v_new integer;
  v_added integer;
begin
  if not (public.is_super_admin() or public.is_cafe_owner(p_cafe_id)) then
    return jsonb_build_object('status', 'error', 'code', 'not_allowed');
  end if;
  if v_code !~ '^CC-[A-Z0-9]{8}$' then
    return jsonb_build_object('status', 'error', 'code', 'invalid_code');
  end if;
  if p_count is null or p_count < 1 or p_count > 5 then
    return jsonb_build_object('status', 'error', 'code', 'invalid_count');
  end if;

  select m.id, m.stamps, m.status, c.name as customer_name, ca.stamps_required
  into v_m
  from public.memberships m
  join public.customers c on c.id = m.customer_id
  join public.cafes ca on ca.id = m.cafe_id
  where m.cafe_id = p_cafe_id and m.membership_code = v_code
  for update of m;

  if not found or v_m.status <> 'active' then
    return jsonb_build_object('status', 'error', 'code', 'not_found');
  end if;
  if v_m.stamps >= v_m.stamps_required then
    return jsonb_build_object('status', 'error', 'code', 'reward_pending');
  end if;
  if exists (select 1 from public.visits
             where membership_id = v_m.id and stamps_added > 0
               and visited_at > now() - interval '10 seconds') then
    return jsonb_build_object('status', 'error', 'code', 'too_soon');
  end if;

  v_new := least(v_m.stamps + p_count, v_m.stamps_required);
  v_added := v_new - v_m.stamps;

  update public.memberships set stamps = v_new where id = v_m.id;
  insert into public.visits (membership_id, cafe_id, stamps_added, recorded_by)
  values (v_m.id, p_cafe_id, v_added, auth.uid());

  return jsonb_build_object(
    'status', 'ok',
    'customer_name', v_m.customer_name,
    'stamps', v_new,
    'stamps_required', v_m.stamps_required,
    'added', v_added,
    'reward_ready', v_new >= v_m.stamps_required
  );
end;
$$;

-- ---------- redeem_reward ----------
create or replace function public.redeem_reward(p_cafe_id uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_m record;
  v_new integer;
begin
  if not (public.is_super_admin() or public.is_cafe_owner(p_cafe_id)) then
    return jsonb_build_object('status', 'error', 'code', 'not_allowed');
  end if;
  if v_code !~ '^CC-[A-Z0-9]{8}$' then
    return jsonb_build_object('status', 'error', 'code', 'invalid_code');
  end if;

  select m.id, m.stamps, m.status, c.name as customer_name, ca.stamps_required
  into v_m
  from public.memberships m
  join public.customers c on c.id = m.customer_id
  join public.cafes ca on ca.id = m.cafe_id
  where m.cafe_id = p_cafe_id and m.membership_code = v_code
  for update of m;

  if not found or v_m.status <> 'active' then
    return jsonb_build_object('status', 'error', 'code', 'not_found');
  end if;
  if v_m.stamps < v_m.stamps_required then
    return jsonb_build_object('status', 'error', 'code', 'reward_not_ready');
  end if;

  v_new := v_m.stamps - v_m.stamps_required;
  update public.memberships set stamps = v_new where id = v_m.id;
  insert into public.visits (membership_id, cafe_id, stamps_added, recorded_by, note)
  values (v_m.id, p_cafe_id, 0, auth.uid(), 'Reward redeemed');
  insert into public.audit_logs (actor_user_id, cafe_id, action, entity_type, entity_id)
  values (auth.uid(), p_cafe_id, 'reward_redeemed', 'membership', v_m.id::text);

  return jsonb_build_object(
    'status', 'ok',
    'customer_name', v_m.customer_name,
    'stamps', v_new,
    'stamps_required', v_m.stamps_required,
    'reward_ready', v_new >= v_m.stamps_required
  );
end;
$$;

-- ---------- update_my_cafe: owners edit their café profile (limited fields) ----------
create or replace function public.update_my_cafe(
  p_cafe_id uuid,
  p_tagline text,
  p_welcome_message text,
  p_address text,
  p_phone text,
  p_website text,
  p_opening_hours text,
  p_latitude numeric,
  p_longitude numeric,
  p_loyalty_title text,
  p_loyalty_description text,
  p_loyalty_reward text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_website text := nullif(btrim(coalesce(p_website, '')), '');
  v_rows integer;
begin
  if not (public.is_super_admin() or public.is_cafe_owner(p_cafe_id)) then
    return jsonb_build_object('status', 'error', 'code', 'not_allowed');
  end if;
  if v_website is not null and v_website !~* '^https?://[^[:space:]]+$' then
    return jsonb_build_object('status', 'error', 'code', 'invalid_input');
  end if;

  begin
    update public.cafes set
      tagline = nullif(btrim(coalesce(p_tagline, '')), ''),
      welcome_message = nullif(btrim(coalesce(p_welcome_message, '')), ''),
      address = nullif(btrim(coalesce(p_address, '')), ''),
      phone = nullif(btrim(coalesce(p_phone, '')), ''),
      website = v_website,
      opening_hours = nullif(btrim(coalesce(p_opening_hours, '')), ''),
      latitude = p_latitude,
      longitude = p_longitude,
      loyalty_title = coalesce(nullif(btrim(coalesce(p_loyalty_title, '')), ''), 'Loyalty Stamps'),
      loyalty_description = nullif(btrim(coalesce(p_loyalty_description, '')), ''),
      loyalty_reward = nullif(btrim(coalesce(p_loyalty_reward, '')), '')
    where id = p_cafe_id;
    get diagnostics v_rows = row_count;
  exception when check_violation or numeric_value_out_of_range then
    return jsonb_build_object('status', 'error', 'code', 'invalid_input');
  end;

  if v_rows = 0 then
    return jsonb_build_object('status', 'error', 'code', 'not_found');
  end if;

  insert into public.audit_logs (actor_user_id, cafe_id, action, entity_type, entity_id)
  values (auth.uid(), p_cafe_id, 'cafe_profile_updated', 'cafe', p_cafe_id::text);

  return jsonb_build_object('status', 'ok');
end;
$$;

-- =====================================================================
-- SUPER ADMIN FUNCTIONS
-- =====================================================================

create or replace function public.admin_cafe_overview()
returns table (
  cafe_id uuid,
  slug text,
  name text,
  is_active boolean,
  is_demo boolean,
  setup_status text,
  stamps_required integer,
  members bigint,
  new_30d bigint,
  owners bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select c.id, c.slug, c.name, c.is_active, c.is_demo, c.setup_status, c.stamps_required,
         (select count(*) from public.memberships m where m.cafe_id = c.id),
         (select count(*) from public.memberships m
            where m.cafe_id = c.id and m.created_at > now() - interval '30 days'),
         (select count(*) from public.cafe_admins a
            where a.cafe_id = c.id and a.role = 'cafe_owner')
  from public.cafes c
  order by c.created_at desc;
end;
$$;

create or replace function public.admin_list_owners(p_cafe_id uuid)
returns table (admin_id uuid, email text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  return query
  select a.id, u.email::text
  from public.cafe_admins a
  join auth.users u on u.id = a.user_id
  where a.cafe_id = p_cafe_id and a.role = 'cafe_owner'
  order by a.created_at;
end;
$$;

create or replace function public.link_cafe_owner(p_cafe_id uuid, p_email text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_inserted uuid;
begin
  if not public.is_super_admin() then
    return jsonb_build_object('status', 'error', 'code', 'not_allowed');
  end if;
  if not exists (select 1 from public.cafes where id = p_cafe_id) then
    return jsonb_build_object('status', 'error', 'code', 'cafe_not_found');
  end if;

  select id into v_user_id from auth.users
  where lower(email) = lower(btrim(coalesce(p_email, '')))
  limit 1;
  if v_user_id is null then
    return jsonb_build_object('status', 'user_not_found');
  end if;

  insert into public.cafe_admins (user_id, cafe_id, role)
  values (v_user_id, p_cafe_id, 'cafe_owner')
  on conflict do nothing
  returning id into v_inserted;

  if v_inserted is null then
    return jsonb_build_object('status', 'already_linked');
  end if;

  insert into public.audit_logs (actor_user_id, cafe_id, action, entity_type, entity_id)
  values (auth.uid(), p_cafe_id, 'owner_linked', 'cafe_admin', v_inserted::text);

  return jsonb_build_object('status', 'linked');
end;
$$;

create or replace function public.unlink_cafe_owner(p_admin_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cafe uuid;
begin
  if not public.is_super_admin() then
    return false;
  end if;

  delete from public.cafe_admins
  where id = p_admin_id and role = 'cafe_owner'
  returning cafe_id into v_cafe;

  if v_cafe is null then
    return false;
  end if;

  insert into public.audit_logs (actor_user_id, cafe_id, action, entity_type, entity_id)
  values (auth.uid(), v_cafe, 'owner_unlinked', 'cafe_admin', p_admin_id::text);
  return true;
end;
$$;

-- =====================================================================
-- PERMISSIONS: only logged-in users may even try these functions
-- =====================================================================
revoke execute on function public.owner_customers(uuid) from public, anon;
revoke execute on function public.lookup_member(uuid, text) from public, anon;
revoke execute on function public.add_stamp(uuid, text, integer) from public, anon;
revoke execute on function public.redeem_reward(uuid, text) from public, anon;
revoke execute on function public.update_my_cafe(uuid, text, text, text, text, text, text, numeric, numeric, text, text, text) from public, anon;
revoke execute on function public.admin_cafe_overview() from public, anon;
revoke execute on function public.admin_list_owners(uuid) from public, anon;
revoke execute on function public.link_cafe_owner(uuid, text) from public, anon;
revoke execute on function public.unlink_cafe_owner(uuid) from public, anon;

grant execute on function public.owner_customers(uuid) to authenticated;
grant execute on function public.lookup_member(uuid, text) to authenticated;
grant execute on function public.add_stamp(uuid, text, integer) to authenticated;
grant execute on function public.redeem_reward(uuid, text) to authenticated;
grant execute on function public.update_my_cafe(uuid, text, text, text, text, text, text, numeric, numeric, text, text, text) to authenticated;
grant execute on function public.admin_cafe_overview() to authenticated;
grant execute on function public.admin_list_owners(uuid) to authenticated;
grant execute on function public.link_cafe_owner(uuid, text) to authenticated;
grant execute on function public.unlink_cafe_owner(uuid) to authenticated;
