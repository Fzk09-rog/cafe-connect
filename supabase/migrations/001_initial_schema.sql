-- =====================================================================
-- CafeConnect  |  Migration 001  |  Phase 2
-- Tables, security rules (RLS), and the two public functions.
-- Run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- ---------- Helper: keeps "updated_at" correct automatically ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- 1. cafes ----------
create table public.cafes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  name text not null check (char_length(name) between 2 and 80),
  tagline text check (char_length(tagline) <= 120),
  welcome_message text check (char_length(welcome_message) <= 500),
  address text check (char_length(address) <= 300),
  phone text check (char_length(phone) <= 30),
  website text check (char_length(website) <= 200),
  opening_hours text check (char_length(opening_hours) <= 200),
  logo_url text,
  cover_image_url text,
  latitude numeric(9,6) check (latitude between -90 and 90),
  longitude numeric(9,6) check (longitude between -180 and 180),
  loyalty_title text not null default 'Loyalty Stamps' check (char_length(loyalty_title) <= 60),
  loyalty_description text check (char_length(loyalty_description) <= 300),
  stamps_required integer not null default 8 check (stamps_required between 3 and 20),
  loyalty_reward text check (char_length(loyalty_reward) <= 150),
  is_active boolean not null default true,
  is_demo boolean not null default false,
  setup_status text not null default 'trial'
    check (setup_status in ('trial', 'active', 'paused', 'ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 2. customers (one identity, reused across cafes) ----------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  phone_normalized text check (phone_normalized ~ '^\+91[6-9][0-9]{9}$'),
  email_normalized text check (char_length(email_normalized) <= 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index customers_phone_unique on public.customers (phone_normalized)
  where phone_normalized is not null;
create unique index customers_email_unique on public.customers (email_normalized)
  where email_normalized is not null;

-- ---------- 3. memberships (customer <-> cafe) ----------
create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  customer_id uuid not null references public.customers (id) on delete cascade,
  membership_code text not null unique,
  status text not null default 'active' check (status in ('active', 'suspended', 'cancelled')),
  stamps integer not null default 0 check (stamps >= 0),
  access_token_hash text not null unique,
  privacy_consent_at timestamptz not null,
  privacy_policy_version text not null default 'v1',
  marketing_consent boolean not null default false,
  marketing_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cafe_id, customer_id)
);
create index memberships_cafe_idx on public.memberships (cafe_id, created_at desc);
create index memberships_customer_idx on public.memberships (customer_id);

-- ---------- 4. cafe_admins (who may log in, and for which cafe) ----------
create table public.cafe_admins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cafe_id uuid references public.cafes (id) on delete cascade,
  role text not null check (role in ('super_admin', 'cafe_owner')),
  created_at timestamptz not null default now(),
  check (
    (role = 'super_admin' and cafe_id is null) or
    (role = 'cafe_owner' and cafe_id is not null)
  )
);
create unique index cafe_admins_owner_unique on public.cafe_admins (user_id, cafe_id)
  where cafe_id is not null;
create unique index cafe_admins_super_unique on public.cafe_admins (user_id)
  where role = 'super_admin';
create index cafe_admins_cafe_idx on public.cafe_admins (cafe_id);

-- ---------- 5. offers ----------
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  description text check (char_length(description) <= 400),
  image_url text,
  starts_at date,
  ends_at date,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at >= starts_at)
);
create index offers_cafe_idx on public.offers (cafe_id, is_published);

-- ---------- 6. visits ----------
create table public.visits (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  visited_at timestamptz not null default now(),
  stamps_added integer not null default 1 check (stamps_added >= 0),
  recorded_by uuid references auth.users (id) on delete set null,
  note text check (char_length(note) <= 200)
);
create index visits_membership_idx on public.visits (membership_id, visited_at desc);
create index visits_cafe_idx on public.visits (cafe_id, visited_at desc);

-- ---------- 7. notification_subscriptions (used from Phase 7) ----------
create table public.notification_subscriptions (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  fcm_token text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notif_membership_idx on public.notification_subscriptions (membership_id);
create index notif_cafe_idx on public.notification_subscriptions (cafe_id) where is_active;

-- ---------- 8. wallet_passes (used from Phase 8) ----------
create table public.wallet_passes (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  provider text not null check (provider in ('apple', 'google')),
  pass_identifier text not null,
  status text not null default 'issued' check (status in ('issued', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (membership_id, provider)
);

-- ---------- 9. audit_logs ----------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid,
  cafe_id uuid,
  action text not null,
  entity_type text,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_cafe_idx on public.audit_logs (cafe_id, created_at desc);

-- ---------- updated_at triggers ----------
create trigger cafes_updated before update on public.cafes
  for each row execute function public.set_updated_at();
create trigger customers_updated before update on public.customers
  for each row execute function public.set_updated_at();
create trigger memberships_updated before update on public.memberships
  for each row execute function public.set_updated_at();
create trigger offers_updated before update on public.offers
  for each row execute function public.set_updated_at();
create trigger notif_updated before update on public.notification_subscriptions
  for each row execute function public.set_updated_at();
create trigger wallet_updated before update on public.wallet_passes
  for each row execute function public.set_updated_at();

-- =====================================================================
-- ROLE CHECK FUNCTIONS (used by the security rules below)
-- =====================================================================
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.cafe_admins
    where user_id = auth.uid() and role = 'super_admin'
  );
$$;

create or replace function public.is_cafe_owner(p_cafe_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.cafe_admins
    where user_id = auth.uid() and role = 'cafe_owner' and cafe_id = p_cafe_id
  );
$$;

-- =====================================================================
-- PUBLIC FUNCTION 1: register_member
-- The ONLY way an anonymous visitor can write data.
-- =====================================================================
create or replace function public.register_member(
  p_slug text,
  p_name text,
  p_phone text default null,
  p_email text default null,
  p_marketing_consent boolean default false,
  p_privacy_consent boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cafe public.cafes%rowtype;
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := null;
  v_email text := null;
  v_digits text;
  v_customer_id uuid;
  v_customer_name text;
  v_token uuid := gen_random_uuid();
  v_code text;
  v_attempts integer := 0;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_membership public.memberships%rowtype;
  v_now timestamptz := now();
begin
  -- Validate input
  if char_length(v_name) < 2 or char_length(v_name) > 60 then
    return jsonb_build_object('status', 'error', 'code', 'invalid_name');
  end if;

  if p_privacy_consent is distinct from true then
    return jsonb_build_object('status', 'error', 'code', 'consent_required');
  end if;

  if p_phone is not null and btrim(p_phone) <> '' then
    v_digits := regexp_replace(p_phone, '[^0-9]', '', 'g');
    if char_length(v_digits) = 12 and left(v_digits, 2) = '91' then
      v_digits := substr(v_digits, 3);
    elsif char_length(v_digits) = 11 and left(v_digits, 1) = '0' then
      v_digits := substr(v_digits, 2);
    end if;
    if v_digits !~ '^[6-9][0-9]{9}$' then
      return jsonb_build_object('status', 'error', 'code', 'invalid_phone');
    end if;
    v_phone := '+91' || v_digits;
  end if;

  if p_email is not null and btrim(p_email) <> '' then
    v_email := lower(btrim(p_email));
    if char_length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
      return jsonb_build_object('status', 'error', 'code', 'invalid_email');
    end if;
  end if;

  -- Find the cafe
  select * into v_cafe from public.cafes
  where slug = lower(btrim(coalesce(p_slug, ''))) and is_active;
  if not found then
    return jsonb_build_object('status', 'error', 'code', 'cafe_not_found');
  end if;

  -- Simple abuse protection: max 20 sign-ups per cafe per 5 minutes
  if (select count(*) from public.memberships
      where cafe_id = v_cafe.id and created_at > now() - interval '5 minutes') >= 20 then
    return jsonb_build_object('status', 'error', 'code', 'rate_limited');
  end if;

  -- Find or create the customer
  if v_phone is not null then
    select id, name into v_customer_id, v_customer_name
    from public.customers where phone_normalized = v_phone;
  end if;
  if v_customer_id is null and v_email is not null then
    select id, name into v_customer_id, v_customer_name
    from public.customers where email_normalized = v_email;
  end if;
  if v_customer_id is null then
    insert into public.customers (name, phone_normalized, email_normalized)
    values (v_name, v_phone, v_email)
    on conflict do nothing
    returning id, name into v_customer_id, v_customer_name;
    if v_customer_id is null then
      select id, name into v_customer_id, v_customer_name
      from public.customers
      where (v_phone is not null and phone_normalized = v_phone)
         or (v_email is not null and email_normalized = v_email)
      limit 1;
    end if;
  end if;
  if v_customer_id is null then
    return jsonb_build_object('status', 'error', 'code', 'try_again');
  end if;

  -- Already a member of this cafe?  (We never reveal the existing card.)
  if exists (select 1 from public.memberships
             where cafe_id = v_cafe.id and customer_id = v_customer_id) then
    return jsonb_build_object('status', 'already_registered', 'cafe_name', v_cafe.name);
  end if;

  -- Create the membership with a unique ID
  loop
    v_attempts := v_attempts + 1;
    v_code := 'CC-' || (
      select string_agg(substr(v_alphabet, 1 + floor(random() * 32)::int, 1), '')
      from generate_series(1, 8)
    );
    begin
      insert into public.memberships (
        cafe_id, customer_id, membership_code, access_token_hash,
        privacy_consent_at, marketing_consent, marketing_consent_at
      ) values (
        v_cafe.id, v_customer_id, v_code,
        encode(sha256(convert_to(v_token::text, 'UTF8')), 'hex'),
        v_now, coalesce(p_marketing_consent, false),
        case when coalesce(p_marketing_consent, false) then v_now else null end
      )
      returning * into v_membership;
      exit;
    exception when unique_violation then
      if v_attempts >= 10 then
        return jsonb_build_object('status', 'error', 'code', 'try_again');
      end if;
    end;
  end loop;

  return jsonb_build_object(
    'status', 'created',
    'membership_code', v_membership.membership_code,
    'customer_name', v_customer_name,
    'cafe_name', v_cafe.name,
    'stamps', v_membership.stamps,
    'stamps_required', v_cafe.stamps_required,
    'access_token', v_token
  );
end;
$$;

-- =====================================================================
-- PUBLIC FUNCTION 2: get_my_card
-- Shows a card only to someone who holds its secret access token.
-- =====================================================================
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
    'stamps', m.stamps,
    'stamps_required', ca.stamps_required
  )
  from public.memberships m
  join public.customers c on c.id = m.customer_id
  join public.cafes ca on ca.id = m.cafe_id
  where m.access_token_hash = encode(sha256(convert_to(p_token::text, 'UTF8')), 'hex')
    and m.status = 'active'
    and ca.is_active
  limit 1;
$$;

-- =====================================================================
-- SECURITY: Row Level Security on every table
-- =====================================================================
alter table public.cafes enable row level security;
alter table public.customers enable row level security;
alter table public.memberships enable row level security;
alter table public.cafe_admins enable row level security;
alter table public.offers enable row level security;
alter table public.visits enable row level security;
alter table public.notification_subscriptions enable row level security;
alter table public.wallet_passes enable row level security;
alter table public.audit_logs enable row level security;

-- cafes
create policy "Anyone can view active cafes" on public.cafes
  for select to anon, authenticated using (is_active);
create policy "Super admins manage cafes" on public.cafes
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy "Owners can view their own cafe" on public.cafes
  for select to authenticated using (public.is_cafe_owner(id));

-- offers
create policy "Anyone can view live offers" on public.offers
  for select to anon, authenticated
  using (
    is_published
    and (starts_at is null or starts_at <= current_date)
    and (ends_at is null or ends_at >= current_date)
    and exists (select 1 from public.cafes c where c.id = offers.cafe_id and c.is_active)
  );
create policy "Super admins manage offers" on public.offers
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy "Owners can view their cafe offers" on public.offers
  for select to authenticated using (public.is_cafe_owner(cafe_id));

-- cafe_admins
create policy "Users can view their own admin record" on public.cafe_admins
  for select to authenticated using (user_id = auth.uid());
create policy "Super admins manage admin records" on public.cafe_admins
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- customers
create policy "Super admins can view customers" on public.customers
  for select to authenticated using (public.is_super_admin());
create policy "Owners can view their cafe customers" on public.customers
  for select to authenticated
  using (exists (
    select 1 from public.memberships m
    where m.customer_id = customers.id and public.is_cafe_owner(m.cafe_id)
  ));

-- memberships
create policy "Super admins can view memberships" on public.memberships
  for select to authenticated using (public.is_super_admin());
create policy "Owners can view their cafe memberships" on public.memberships
  for select to authenticated using (public.is_cafe_owner(cafe_id));

-- visits
create policy "Super admins can view visits" on public.visits
  for select to authenticated using (public.is_super_admin());
create policy "Owners can view their cafe visits" on public.visits
  for select to authenticated using (public.is_cafe_owner(cafe_id));

-- audit_logs
create policy "Super admins can view audit logs" on public.audit_logs
  for select to authenticated using (public.is_super_admin());

-- notification_subscriptions and wallet_passes: NO policies on purpose.
-- Nobody on the website can read them. Only secure server code can (later phases).

-- =====================================================================
-- PERMISSIONS: start from nothing, then grant only what is needed
-- =====================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant select on public.cafes, public.offers to anon;

grant select on public.cafes, public.offers, public.cafe_admins, public.customers,
  public.memberships, public.visits, public.audit_logs to authenticated;
grant insert, update, delete on public.cafes, public.offers, public.cafe_admins to authenticated;

grant execute on function public.register_member(text, text, text, text, boolean, boolean)
  to anon, authenticated;
grant execute on function public.get_my_card(uuid) to anon, authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.is_cafe_owner(uuid) to authenticated;
