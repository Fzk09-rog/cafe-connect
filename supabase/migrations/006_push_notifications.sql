-- =====================================================================
-- CafeConnect | Migration 006 | Phase 7 | Push notifications
-- Run ONCE in Supabase: SQL Editor -> New query -> paste -> Run.
-- =====================================================================

-- ---------- A log of messages the cafe has sent ----------
create table public.push_campaigns (
  id uuid primary key default gen_random_uuid(),
  cafe_id uuid not null references public.cafes (id) on delete cascade,
  sent_by uuid references auth.users (id) on delete set null,
  title text not null check (char_length(title) between 1 and 60),
  body text not null check (char_length(body) between 1 and 180),
  recipients integer not null default 0 check (recipients >= 0),
  delivered integer not null default 0 check (delivered >= 0),
  failed integer not null default 0 check (failed >= 0),
  created_at timestamptz not null default now()
);
create index push_campaigns_cafe_idx on public.push_campaigns (cafe_id, created_at desc);

alter table public.push_campaigns enable row level security;

create policy "Owners can view their cafe campaigns" on public.push_campaigns
  for select to authenticated using (public.is_cafe_owner(cafe_id));
create policy "Super admins can view campaigns" on public.push_campaigns
  for select to authenticated using (public.is_super_admin());

revoke all on public.push_campaigns from anon, authenticated;
grant select on public.push_campaigns to authenticated;
-- Nobody on the website can write to it: only the secure server function can.

-- ---------- Customer turns notifications ON for this phone ----------
create or replace function public.save_push_token(p_token uuid, p_fcm_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_m record;
  v_fcm text := btrim(coalesce(p_fcm_token, ''));
begin
  if char_length(v_fcm) < 20 or char_length(v_fcm) > 4096 then
    return false;
  end if;

  select m.id, m.cafe_id into v_m
  from public.memberships m
  join public.cafes ca on ca.id = m.cafe_id
  where m.access_token_hash = encode(sha256(convert_to(p_token::text, 'UTF8')), 'hex')
    and m.status = 'active' and ca.is_active;
  if not found then
    return false;
  end if;

  insert into public.notification_subscriptions (membership_id, cafe_id, fcm_token, is_active)
  values (v_m.id, v_m.cafe_id, v_fcm, true)
  on conflict (fcm_token) do update
    set membership_id = excluded.membership_id,
        cafe_id = excluded.cafe_id,
        is_active = true,
        updated_at = now();

  -- Keep at most 5 phones per membership
  delete from public.notification_subscriptions s
  where s.membership_id = v_m.id
    and s.id not in (
      select s2.id from public.notification_subscriptions s2
      where s2.membership_id = v_m.id
      order by s2.updated_at desc
      limit 5
    );

  return true;
end;
$$;

-- ---------- Customer turns notifications OFF for this phone ----------
create or replace function public.remove_push_token(p_token uuid, p_fcm_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  delete from public.notification_subscriptions s
  using public.memberships m
  where s.membership_id = m.id
    and m.access_token_hash = encode(sha256(convert_to(p_token::text, 'UTF8')), 'hex')
    and s.fcm_token = btrim(coalesce(p_fcm_token, ''));
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

-- ---------- Owner: how many customers can receive notifications ----------
create or replace function public.owner_push_stats(p_cafe_id uuid)
returns bigint
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_count bigint;
begin
  if not (public.is_super_admin() or public.is_cafe_owner(p_cafe_id)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  select count(distinct m.id) into v_count
  from public.notification_subscriptions s
  join public.memberships m on m.id = s.membership_id
  where s.cafe_id = p_cafe_id
    and s.is_active
    and m.marketing_consent
    and m.status = 'active';
  return v_count;
end;
$$;

-- ---------- Permissions ----------
revoke execute on function public.save_push_token(uuid, text) from public;
revoke execute on function public.remove_push_token(uuid, text) from public;
revoke execute on function public.owner_push_stats(uuid) from public, anon;
grant execute on function public.save_push_token(uuid, text) to anon, authenticated;
grant execute on function public.remove_push_token(uuid, text) to anon, authenticated;
grant execute on function public.owner_push_stats(uuid) to authenticated;
