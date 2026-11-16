-- =====================================================================
-- CafeConnect | Migration 003 | Phase 3
-- Card recovery, "delete my data", marketing-consent control.
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- ---------- Tiny table used only to slow down guessing attacks ----------
create table public.recovery_attempts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now()
);
create index recovery_attempts_time_idx on public.recovery_attempts (created_at);
alter table public.recovery_attempts enable row level security;
revoke all on public.recovery_attempts from anon, authenticated;

-- ---------- Helper: tidy an Indian mobile number (null if invalid) ----------
create or replace function public.normalize_in_phone(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when d ~ '^[6-9][0-9]{9}$' then '+91' || d end
  from (
    select case
      when char_length(r) = 12 and left(r, 2) = '91' then substr(r, 3)
      when char_length(r) = 11 and left(r, 1) = '0' then substr(r, 2)
      else r
    end as d
    from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as r) a
  ) b;
$$;

-- ---------- get_my_card: now also returns café slug and consent ----------
create or replace function public.get_my_card(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'membership_code', m.membership_code,
    'customer_name', c.name,
    'cafe_name', ca.name,
    'cafe_slug', ca.slug,
    'stamps', m.stamps,
    'stamps_required', ca.stamps_required,
    'marketing_consent', m.marketing_consent
  )
  from public.memberships m
  join public.customers c on c.id = m.customer_id
  join public.cafes ca on ca.id = m.cafe_id
  where m.access_token_hash = encode(sha256(convert_to(p_token::text, 'UTF8')), 'hex')
    and m.status = 'active'
    and ca.is_active
  limit 1;
$$;

-- ---------- recover_card: membership ID + the phone OR email used ----------
create or replace function public.recover_card(
  p_slug text,
  p_code text,
  p_phone text default null,
  p_email text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_phone text := public.normalize_in_phone(p_phone);
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_token uuid := gen_random_uuid();
  v_m record;
begin
  if v_code !~ '^CC-[A-Z0-9]{8}$' then
    return jsonb_build_object('status', 'error', 'code', 'invalid_code');
  end if;
  if v_phone is null and v_email is null then
    return jsonb_build_object('status', 'error', 'code', 'contact_required');
  end if;

  delete from public.recovery_attempts where created_at < now() - interval '1 day';
  if (select count(*) from public.recovery_attempts
      where created_at > now() - interval '5 minutes') >= 60 then
    return jsonb_build_object('status', 'error', 'code', 'rate_limited');
  end if;
  insert into public.recovery_attempts default values;

  select m.id as membership_id, m.membership_code, m.stamps, m.marketing_consent,
         c.name as customer_name, ca.name as cafe_name, ca.slug as cafe_slug,
         ca.stamps_required
  into v_m
  from public.memberships m
  join public.customers c on c.id = m.customer_id
  join public.cafes ca on ca.id = m.cafe_id
  where m.membership_code = v_code
    and ca.slug = lower(btrim(coalesce(p_slug, '')))
    and ca.is_active
    and m.status = 'active'
    and (
      (v_phone is not null and c.phone_normalized = v_phone) or
      (v_email is not null and c.email_normalized = v_email)
    );

  -- Same answer for every kind of failure, so nothing is revealed.
  if not found then
    return jsonb_build_object('status', 'error', 'code', 'not_found');
  end if;

  -- New secret key. Any older phone/browser stops working (good if a phone was lost).
  update public.memberships
  set access_token_hash = encode(sha256(convert_to(v_token::text, 'UTF8')), 'hex')
  where id = v_m.membership_id;

  return jsonb_build_object(
    'status', 'recovered',
    'membership_code', v_m.membership_code,
    'customer_name', v_m.customer_name,
    'cafe_name', v_m.cafe_name,
    'cafe_slug', v_m.cafe_slug,
    'stamps', v_m.stamps,
    'stamps_required', v_m.stamps_required,
    'marketing_consent', v_m.marketing_consent,
    'access_token', v_token
  );
end;
$$;

-- ---------- delete_my_membership: the customer erases their own data ----------
create or replace function public.delete_my_membership(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m public.memberships%rowtype;
begin
  select * into v_m from public.memberships
  where access_token_hash = encode(sha256(convert_to(p_token::text, 'UTF8')), 'hex');
  if not found then
    return false;
  end if;

  delete from public.memberships where id = v_m.id;

  -- Remove the person entirely if they have no other cafe membership.
  if not exists (select 1 from public.memberships where customer_id = v_m.customer_id) then
    delete from public.customers where id = v_m.customer_id;
  end if;

  -- Record THAT a deletion happened, but no personal details.
  insert into public.audit_logs (cafe_id, action, entity_type)
  values (v_m.cafe_id, 'membership_deleted_by_customer', 'membership');

  return true;
end;
$$;

-- ---------- set_marketing_consent: turn offers on or off ----------
create or replace function public.set_marketing_consent(p_token uuid, p_value boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  update public.memberships
  set marketing_consent = coalesce(p_value, false),
      marketing_consent_at = case when coalesce(p_value, false) then now() else null end
  where access_token_hash = encode(sha256(convert_to(p_token::text, 'UTF8')), 'hex')
    and status = 'active'
  returning id into v_id;
  return v_id is not null;
end;
$$;

-- ---------- Permissions for the new functions ----------
revoke execute on function public.normalize_in_phone(text) from public, anon, authenticated;

revoke execute on function public.recover_card(text, text, text, text) from public;
revoke execute on function public.delete_my_membership(uuid) from public;
revoke execute on function public.set_marketing_consent(uuid, boolean) from public;
grant execute on function public.recover_card(text, text, text, text) to anon, authenticated;
grant execute on function public.delete_my_membership(uuid) to anon, authenticated;
grant execute on function public.set_marketing_consent(uuid, boolean) to anon, authenticated;
