-- Bellix Daily Credits & Admin Allowlist Migration
-- Run this file in the Supabase SQL Editor as project owner.
-- Safe to re-run (idempotent; preserves existing admin settings and usage rows).

begin;

-- 1. Global application settings (stores configurable daily_limit, default 4)
create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (key, value)
values ('daily_limit', '4'::jsonb)
on conflict (key) do nothing;

-- 2. Per-user and per-guest daily credit usage
-- Note: Guests are identified by an HMAC-hashed anon_key (SHA-256 of IP + signed cookie id).
-- Raw IP addresses are never stored. Guests can still evade via VPN/incognito; logged-in users get the reliable limit.
create table if not exists public.credit_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null,
  anon_key text null,
  usage_date date not null,
  used integer not null default 0 check (used >= 0),
  bonus integer not null default 0 check (bonus >= 0),
  updated_at timestamptz not null default now(),
  constraint credit_usage_identity_chk check (
    (user_id is not null and anon_key is null) or
    (user_id is null and anon_key is not null)
  ),
  constraint credit_usage_user_date_uniq unique (user_id, usage_date),
  constraint credit_usage_anon_date_uniq unique (anon_key, usage_date)
);

create index if not exists credit_usage_date_idx
  on public.credit_usage (usage_date desc, updated_at desc);

-- 3. Admin email allowlist (powers "Future admin email allowlist" & server-side admin verification)
create table if not exists public.admin_users (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create index if not exists admin_users_created_idx
  on public.admin_users (created_at desc);

-- 4. Lock down all tables with RLS enabled and no public/anon/authenticated access.
-- Only the server (service_role) may read or mutate these tables.
alter table public.app_settings enable row level security;
alter table public.credit_usage enable row level security;
alter table public.admin_users enable row level security;

revoke all on public.app_settings from public, anon, authenticated;
revoke all on public.credit_usage from public, anon, authenticated;
revoke all on public.admin_users from public, anon, authenticated;

grant all on public.app_settings, public.credit_usage, public.admin_users to service_role;

drop policy if exists app_settings_service_only on public.app_settings;
create policy app_settings_service_only
  on public.app_settings for all to service_role using (true) with check (true);

drop policy if exists credit_usage_service_only on public.credit_usage;
create policy credit_usage_service_only
  on public.credit_usage for all to service_role using (true) with check (true);

drop policy if exists admin_users_service_only on public.admin_users;
create policy admin_users_service_only
  on public.admin_users for all to service_role using (true) with check (true);

-- Helper: resolve daily_limit from app_settings (default 4 if row missing)
create or replace function public.get_configured_daily_limit()
returns integer
language plpgsql
stable
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_raw jsonb;
  v_limit integer;
begin
  select value into v_raw from public.app_settings where key = 'daily_limit';
  if v_raw is null then
    return 4;
  end if;
  v_limit := greatest(0, (v_raw #>> '{}')::integer);
  return v_limit;
exception
  when others then
    return 4;
end;
$$;

-- 5. Read current credit status without incrementing
create or replace function public.get_credit_status(
  p_user uuid default null,
  p_anon text default null,
  p_tz text default 'Asia/Kolkata',
  p_usage_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_tz text := coalesce(nullif(trim(p_tz), ''), 'Asia/Kolkata');
  v_date date;
  v_base_limit integer;
  v_used integer := 0;
  v_bonus integer := 0;
  v_effective_limit integer;
  v_remaining integer;
  v_resets_at timestamptz;
begin
  if (p_user is null and p_anon is null) or (p_user is not null and p_anon is not null) then
    raise exception 'exactly one of p_user or p_anon must be provided';
  end if;

  v_date := coalesce(p_usage_date, (clock_timestamp() at time zone v_tz)::date);
  v_resets_at := ((v_date + 1)::timestamp at time zone v_tz);
  v_base_limit := public.get_configured_daily_limit();

  if p_user is not null then
    select coalesce(used, 0), coalesce(bonus, 0)
      into v_used, v_bonus
    from public.credit_usage
    where user_id = p_user and usage_date = v_date;
  else
    select coalesce(used, 0), coalesce(bonus, 0)
      into v_used, v_bonus
    from public.credit_usage
    where anon_key = p_anon and usage_date = v_date;
  end if;

  v_used := coalesce(v_used, 0);
  v_bonus := coalesce(v_bonus, 0);
  v_effective_limit := greatest(0, v_base_limit + v_bonus);
  v_remaining := greatest(0, v_effective_limit - v_used);

  return jsonb_build_object(
    'used', v_used,
    'bonus', v_bonus,
    'base_limit', v_base_limit,
    'limit', v_effective_limit,
    'remaining', v_remaining,
    'resets_at', v_resets_at,
    'usage_date', v_date,
    'timezone', v_tz
  );
end;
$$;

-- 6. Atomically check limit + bonus and consume p_amount credits.
-- Uses advisory transaction lock + row lock so parallel requests cannot race past the limit.
create or replace function public.consume_credit(
  p_user uuid,
  p_anon text,
  p_amount integer default 1,
  p_tz text default 'Asia/Kolkata',
  p_usage_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_tz text := coalesce(nullif(trim(p_tz), ''), 'Asia/Kolkata');
  v_date date;
  v_lock_key text;
  v_base_limit integer;
  v_row public.credit_usage%rowtype;
  v_effective_limit integer;
  v_remaining integer;
  v_resets_at timestamptz;
begin
  if p_amount is null or p_amount < 1 then
    raise exception 'p_amount must be >= 1';
  end if;
  if (p_user is null and p_anon is null) or (p_user is not null and p_anon is not null) then
    raise exception 'exactly one of p_user or p_anon must be provided';
  end if;

  v_date := coalesce(p_usage_date, (clock_timestamp() at time zone v_tz)::date);
  v_resets_at := ((v_date + 1)::timestamp at time zone v_tz);
  v_lock_key := coalesce(p_user::text, 'anon:' || p_anon) || ':' || v_date::text;

  -- Serialize concurrent requests for the same identity + date
  perform pg_advisory_xact_lock(hashtextextended(v_lock_key, 9137));

  v_base_limit := public.get_configured_daily_limit();

  if p_user is not null then
    insert into public.credit_usage (user_id, anon_key, usage_date, used, bonus)
    values (p_user, null, v_date, 0, 0)
    on conflict (user_id, usage_date) do nothing;

    select * into strict v_row
    from public.credit_usage
    where user_id = p_user and usage_date = v_date
    for update;
  else
    insert into public.credit_usage (user_id, anon_key, usage_date, used, bonus)
    values (null, p_anon, v_date, 0, 0)
    on conflict (anon_key, usage_date) do nothing;

    select * into strict v_row
    from public.credit_usage
    where anon_key = p_anon and usage_date = v_date
    for update;
  end if;

  v_effective_limit := greatest(0, v_base_limit + v_row.bonus);
  if v_row.used + p_amount > v_effective_limit then
    v_remaining := greatest(0, v_effective_limit - v_row.used);
    return jsonb_build_object(
      'allowed', false,
      'used', v_row.used,
      'bonus', v_row.bonus,
      'base_limit', v_base_limit,
      'limit', v_effective_limit,
      'remaining', v_remaining,
      'resets_at', v_resets_at,
      'usage_date', v_date,
      'timezone', v_tz
    );
  end if;

  update public.credit_usage
  set used = used + p_amount,
      updated_at = clock_timestamp()
  where id = v_row.id
  returning * into strict v_row;

  v_remaining := greatest(0, v_effective_limit - v_row.used);
  return jsonb_build_object(
    'allowed', true,
    'used', v_row.used,
    'bonus', v_row.bonus,
    'base_limit', v_base_limit,
    'limit', v_effective_limit,
    'remaining', v_remaining,
    'resets_at', v_resets_at,
    'usage_date', v_date,
    'timezone', v_tz
  );
end;
$$;

-- 7. Refund credits when background processing fails or aborts
create or replace function public.refund_credit(
  p_user uuid,
  p_anon text,
  p_amount integer default 1,
  p_tz text default 'Asia/Kolkata',
  p_usage_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_tz text := coalesce(nullif(trim(p_tz), ''), 'Asia/Kolkata');
  v_date date;
  v_lock_key text;
  v_base_limit integer;
  v_row public.credit_usage%rowtype;
  v_effective_limit integer;
  v_resets_at timestamptz;
begin
  if p_amount is null or p_amount < 1 then
    raise exception 'p_amount must be >= 1';
  end if;
  if (p_user is null and p_anon is null) or (p_user is not null and p_anon is not null) then
    raise exception 'exactly one of p_user or p_anon must be provided';
  end if;

  v_date := coalesce(p_usage_date, (clock_timestamp() at time zone v_tz)::date);
  v_resets_at := ((v_date + 1)::timestamp at time zone v_tz);
  v_lock_key := coalesce(p_user::text, 'anon:' || p_anon) || ':' || v_date::text;

  perform pg_advisory_xact_lock(hashtextextended(v_lock_key, 9137));

  v_base_limit := public.get_configured_daily_limit();

  if p_user is not null then
    update public.credit_usage
    set used = greatest(0, used - p_amount),
        updated_at = clock_timestamp()
    where user_id = p_user and usage_date = v_date
    returning * into v_row;
  else
    update public.credit_usage
    set used = greatest(0, used - p_amount),
        updated_at = clock_timestamp()
    where anon_key = p_anon and usage_date = v_date
    returning * into v_row;
  end if;

  if not found then
    return jsonb_build_object(
      'refunded', false,
      'used', 0,
      'bonus', 0,
      'base_limit', v_base_limit,
      'limit', v_base_limit,
      'remaining', v_base_limit,
      'resets_at', v_resets_at,
      'usage_date', v_date,
      'timezone', v_tz
    );
  end if;

  v_effective_limit := greatest(0, v_base_limit + v_row.bonus);
  return jsonb_build_object(
    'refunded', true,
    'used', v_row.used,
    'bonus', v_row.bonus,
    'base_limit', v_base_limit,
    'limit', v_effective_limit,
    'remaining', greatest(0, v_effective_limit - v_row.used),
    'resets_at', v_resets_at,
    'usage_date', v_date,
    'timezone', v_tz
  );
end;
$$;

-- 8. Admin helpers: grant bonus credits or reset today's usage
create or replace function public.admin_grant_bonus_credit(
  p_user uuid,
  p_anon text,
  p_bonus integer,
  p_tz text default 'Asia/Kolkata',
  p_usage_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_tz text := coalesce(nullif(trim(p_tz), ''), 'Asia/Kolkata');
  v_date date;
  v_lock_key text;
  v_base_limit integer;
  v_row public.credit_usage%rowtype;
  v_effective_limit integer;
  v_resets_at timestamptz;
begin
  if p_bonus is null or p_bonus < 1 or p_bonus > 1000 then
    raise exception 'p_bonus must be between 1 and 1000';
  end if;
  if (p_user is null and p_anon is null) or (p_user is not null and p_anon is not null) then
    raise exception 'exactly one of p_user or p_anon must be provided';
  end if;

  v_date := coalesce(p_usage_date, (clock_timestamp() at time zone v_tz)::date);
  v_resets_at := ((v_date + 1)::timestamp at time zone v_tz);
  v_lock_key := coalesce(p_user::text, 'anon:' || p_anon) || ':' || v_date::text;

  perform pg_advisory_xact_lock(hashtextextended(v_lock_key, 9137));

  if p_user is not null then
    insert into public.credit_usage (user_id, anon_key, usage_date, used, bonus)
    values (p_user, null, v_date, 0, p_bonus)
    on conflict (user_id, usage_date) do update
      set bonus = credit_usage.bonus + p_bonus,
          updated_at = clock_timestamp()
    returning * into strict v_row;
  else
    insert into public.credit_usage (user_id, anon_key, usage_date, used, bonus)
    values (null, p_anon, v_date, 0, p_bonus)
    on conflict (anon_key, usage_date) do update
      set bonus = credit_usage.bonus + p_bonus,
          updated_at = clock_timestamp()
    returning * into strict v_row;
  end if;

  v_base_limit := public.get_configured_daily_limit();
  v_effective_limit := greatest(0, v_base_limit + v_row.bonus);
  return jsonb_build_object(
    'used', v_row.used,
    'bonus', v_row.bonus,
    'base_limit', v_base_limit,
    'limit', v_effective_limit,
    'remaining', greatest(0, v_effective_limit - v_row.used),
    'resets_at', v_resets_at,
    'usage_date', v_date,
    'timezone', v_tz
  );
end;
$$;

create or replace function public.admin_reset_credit_usage(
  p_user uuid,
  p_anon text,
  p_tz text default 'Asia/Kolkata',
  p_usage_date date default null
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, pg_temp
as $$
declare
  v_tz text := coalesce(nullif(trim(p_tz), ''), 'Asia/Kolkata');
  v_date date;
  v_lock_key text;
  v_base_limit integer;
  v_row public.credit_usage%rowtype;
  v_effective_limit integer;
  v_resets_at timestamptz;
begin
  if (p_user is null and p_anon is null) or (p_user is not null and p_anon is not null) then
    raise exception 'exactly one of p_user or p_anon must be provided';
  end if;

  v_date := coalesce(p_usage_date, (clock_timestamp() at time zone v_tz)::date);
  v_resets_at := ((v_date + 1)::timestamp at time zone v_tz);
  v_lock_key := coalesce(p_user::text, 'anon:' || p_anon) || ':' || v_date::text;

  perform pg_advisory_xact_lock(hashtextextended(v_lock_key, 9137));

  if p_user is not null then
    update public.credit_usage
    set used = 0,
        updated_at = clock_timestamp()
    where user_id = p_user and usage_date = v_date
    returning * into v_row;
  else
    update public.credit_usage
    set used = 0,
        updated_at = clock_timestamp()
    where anon_key = p_anon and usage_date = v_date
    returning * into v_row;
  end if;

  v_base_limit := public.get_configured_daily_limit();
  v_effective_limit := greatest(0, v_base_limit + coalesce(v_row.bonus, 0));
  return jsonb_build_object(
    'reset', true,
    'used', 0,
    'bonus', coalesce(v_row.bonus, 0),
    'base_limit', v_base_limit,
    'limit', v_effective_limit,
    'remaining', v_effective_limit,
    'resets_at', v_resets_at,
    'usage_date', v_date,
    'timezone', v_tz
  );
end;
$$;

-- Lock down all functions so only service_role (server) can execute them
revoke all on function public.get_configured_daily_limit() from public, anon, authenticated;
revoke all on function public.get_credit_status(uuid, text, text, date) from public, anon, authenticated;
revoke all on function public.consume_credit(uuid, text, integer, text, date) from public, anon, authenticated;
revoke all on function public.refund_credit(uuid, text, integer, text, date) from public, anon, authenticated;
revoke all on function public.admin_grant_bonus_credit(uuid, text, integer, text, date) from public, anon, authenticated;
revoke all on function public.admin_reset_credit_usage(uuid, text, text, date) from public, anon, authenticated;

grant execute on function public.get_configured_daily_limit() to service_role;
grant execute on function public.get_credit_status(uuid, text, text, date) to service_role;
grant execute on function public.consume_credit(uuid, text, integer, text, date) to service_role;
grant execute on function public.refund_credit(uuid, text, integer, text, date) to service_role;
grant execute on function public.admin_grant_bonus_credit(uuid, text, integer, text, date) to service_role;
grant execute on function public.admin_reset_credit_usage(uuid, text, text, date) to service_role;

notify pgrst, 'reload schema';

commit;
