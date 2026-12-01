-- Complete Bellix daily credits and admin schema. Run as project owner.
-- One pool of 4 credits, with tool caps of 3 background, 3 image and 2 video.
begin;

create table if not exists public.bellix_daily_removal_usage (
  user_id uuid not null,
  usage_day date not null,
  used integer not null default 0 check (used >= 0),
  request_ids uuid[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_day)
);

create table if not exists public.bellix_daily_video_usage (
  user_id uuid not null,
  usage_day date not null,
  used integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_day)
);

create table if not exists public.bellix_daily_image_watermark_usage (
  user_id uuid not null,
  usage_day date not null,
  used integer not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_day)
);

create table if not exists public.bellix_anonymous_sessions (
  user_id uuid primary key,
  ip_hash text not null unique check (ip_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.bellix_daily_credit_reservations (
  request_id uuid primary key,
  user_id uuid not null,
  feature text not null,
  usage_day date not null,
  status text not null default 'reserved' check (status in ('reserved', 'completed', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  settled_at timestamptz
);
alter table public.bellix_daily_credit_reservations
  drop constraint if exists bellix_daily_credit_reservations_feature_check,
  add constraint bellix_daily_credit_reservations_feature_check
    check (feature in ('background-remover', 'image-watermark', 'video-processing'));

create table if not exists public.bellix_admin_settings (
  id integer primary key check (id = 1),
  daily_limit integer not null default 3 check (daily_limit between 0 and 1000),
  video_daily_limit integer not null default 2 check (video_daily_limit between 0 and 1000),
  reset_timezone text not null default 'Asia/Kolkata' check (reset_timezone = 'Asia/Kolkata'),
  reset_time time not null default '00:00:00' check (reset_time = '00:00:00'),
  updated_at timestamptz not null default now()
);
alter table public.bellix_admin_settings
  add column if not exists video_daily_limit integer not null default 2 check (video_daily_limit between 0 and 1000),
  add column if not exists image_watermark_daily_limit integer not null default 3 check (image_watermark_daily_limit between 0 and 1000),
  add column if not exists reset_timezone text not null default 'Asia/Kolkata',
  add column if not exists reset_time time not null default '00:00:00',
  alter column daily_limit set default 3;
alter table public.bellix_admin_settings alter column video_daily_limit set default 2;
-- Set the new allowances once when upgrading. Reruns preserve admin edits.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'bellix_admin_settings'
      and column_name = 'total_daily_limit'
  ) then
    alter table public.bellix_admin_settings
      add column total_daily_limit integer not null default 4 check (total_daily_limit between 0 and 1000);
    update public.bellix_admin_settings
    set daily_limit = 3, image_watermark_daily_limit = 3, video_daily_limit = 2, updated_at = now();
  end if;
end;
$$;
insert into public.bellix_admin_settings(id) values (1) on conflict (id) do nothing;

create table if not exists public.bellix_admin_allowlist (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create index if not exists bellix_daily_removal_day_idx on public.bellix_daily_removal_usage (usage_day desc);
create index if not exists bellix_daily_video_day_idx on public.bellix_daily_video_usage (usage_day desc);
create index if not exists bellix_daily_image_watermark_day_idx on public.bellix_daily_image_watermark_usage (usage_day desc);
create index if not exists bellix_credit_active_user_day_idx on public.bellix_daily_credit_reservations (user_id, usage_day, created_at) where status = 'reserved';
create index if not exists bellix_credit_reservations_user_day_idx on public.bellix_daily_credit_reservations (user_id, feature, usage_day, status);
create index if not exists bellix_credit_reservations_day_status_idx on public.bellix_daily_credit_reservations (usage_day, status);
create index if not exists bellix_admin_allowlist_created_idx on public.bellix_admin_allowlist (created_at desc);

alter table public.bellix_daily_removal_usage enable row level security;
alter table public.bellix_daily_video_usage enable row level security;
alter table public.bellix_daily_image_watermark_usage enable row level security;
alter table public.bellix_anonymous_sessions enable row level security;
alter table public.bellix_daily_credit_reservations enable row level security;
alter table public.bellix_admin_settings enable row level security;
alter table public.bellix_admin_allowlist enable row level security;

revoke all on public.bellix_daily_removal_usage from anon, authenticated;
revoke all on public.bellix_daily_video_usage from anon, authenticated;
revoke all on public.bellix_daily_image_watermark_usage from public, anon, authenticated;
revoke all on public.bellix_anonymous_sessions from anon, authenticated;
revoke all on public.bellix_daily_credit_reservations from anon, authenticated;
revoke all on public.bellix_admin_settings from anon, authenticated;
revoke all on public.bellix_admin_allowlist from anon, authenticated;
grant all on public.bellix_daily_removal_usage, public.bellix_daily_video_usage,
  public.bellix_daily_image_watermark_usage,
  public.bellix_anonymous_sessions, public.bellix_daily_credit_reservations,
  public.bellix_admin_settings, public.bellix_admin_allowlist to service_role;

drop policy if exists bellix_daily_removal_service_only on public.bellix_daily_removal_usage;
create policy bellix_daily_removal_service_only on public.bellix_daily_removal_usage for all to service_role using (true) with check (true);
drop policy if exists bellix_daily_video_service_only on public.bellix_daily_video_usage;
create policy bellix_daily_video_service_only on public.bellix_daily_video_usage for all to service_role using (true) with check (true);
drop policy if exists bellix_daily_image_watermark_service_only on public.bellix_daily_image_watermark_usage;
create policy bellix_daily_image_watermark_service_only on public.bellix_daily_image_watermark_usage for all to service_role using (true) with check (true);
drop policy if exists bellix_anonymous_sessions_service_only on public.bellix_anonymous_sessions;
create policy bellix_anonymous_sessions_service_only on public.bellix_anonymous_sessions for all to service_role using (true) with check (true);
drop policy if exists bellix_credit_reservations_service_only on public.bellix_daily_credit_reservations;
create policy bellix_credit_reservations_service_only on public.bellix_daily_credit_reservations for all to service_role using (true) with check (true);
drop policy if exists bellix_admin_settings_service_only on public.bellix_admin_settings;
create policy bellix_admin_settings_service_only on public.bellix_admin_settings for all to service_role using (true) with check (true);
drop policy if exists bellix_admin_allowlist_service_only on public.bellix_admin_allowlist;
create policy bellix_admin_allowlist_service_only on public.bellix_admin_allowlist for all to service_role using (true) with check (true);

create or replace function public.bellix_resolve_anonymous_session(p_ip_hash text, p_proposed_user_id uuid)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_user_id uuid;
begin
  if p_ip_hash !~ '^[a-f0-9]{64}$' then raise exception 'invalid anonymous session fingerprint'; end if;
  insert into public.bellix_anonymous_sessions(user_id, ip_hash)
  values (p_proposed_user_id, p_ip_hash)
  on conflict (ip_hash) do update set last_seen_at = now()
  returning user_id into v_user_id;
  return v_user_id;
end;
$$;

create or replace function public.bellix_credit_snapshot(p_user_id uuid, p_feature text, p_day date)
returns jsonb language plpgsql set search_path = pg_catalog, public, pg_temp as $$
declare
  v_settings public.bellix_admin_settings%rowtype;
  v_limit integer;
  v_used integer;
  v_reserved integer;
  v_total_used integer;
  v_total_reserved integer;
  v_feature_remaining integer;
  v_total_remaining integer;
begin
  if p_feature is null or p_feature not in ('background-remover', 'image-watermark', 'video-processing') then
    raise exception 'invalid feature';
  end if;

  select * into strict v_settings from public.bellix_admin_settings where id = 1;
  v_limit := case p_feature
    when 'background-remover' then v_settings.daily_limit
    when 'image-watermark' then v_settings.image_watermark_daily_limit
    else v_settings.video_daily_limit
  end;

  select coalesce(sum(u.used) filter (where u.feature = p_feature), 0),
         coalesce(sum(u.used), 0)
    into v_used, v_total_used
  from (
    select 'background-remover' as feature, used from public.bellix_daily_removal_usage
      where user_id = p_user_id and usage_day = p_day
    union all
    select 'image-watermark', used from public.bellix_daily_image_watermark_usage
      where user_id = p_user_id and usage_day = p_day
    union all
    select 'video-processing', used from public.bellix_daily_video_usage
      where user_id = p_user_id and usage_day = p_day
  ) u;

  select count(*) filter (where feature = p_feature), count(*)
    into v_reserved, v_total_reserved
  from public.bellix_daily_credit_reservations
  where user_id = p_user_id and usage_day = p_day and status = 'reserved'
    and created_at > clock_timestamp() - interval '15 minutes';

  v_feature_remaining := greatest(0, v_limit - v_used - v_reserved);
  v_total_remaining := greatest(0, v_settings.total_daily_limit - v_total_used - v_total_reserved);
  return jsonb_build_object(
    'used', v_used, 'reserved', v_reserved, 'limit', v_limit,
    'remaining', least(v_feature_remaining, v_total_remaining),
    'feature_remaining', v_feature_remaining, 'total_remaining', v_total_remaining,
    'total_used', v_total_used, 'total_reserved', v_total_reserved, 'total_limit', v_settings.total_daily_limit,
    'reset_at', (p_day + 1)::timestamp at time zone 'Asia/Kolkata',
    'reset_timezone', 'Asia/Kolkata', 'reset_time', '00:00'
  );
end;
$$;

create or replace function public.bellix_daily_credit_status(p_user_id uuid, p_feature text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
begin
  return public.bellix_credit_snapshot(p_user_id, p_feature, (clock_timestamp() at time zone 'Asia/Kolkata')::date);
end;
$$;

create or replace function public.bellix_reserve_daily_credit(p_user_id uuid, p_feature text, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare v_day date; v_snapshot jsonb;
begin
  -- Serialize all tools for this user, including settlement.
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 2468));
  v_day := (clock_timestamp() at time zone 'Asia/Kolkata')::date;
  v_snapshot := public.bellix_credit_snapshot(p_user_id, p_feature, v_day);
  if exists (select 1 from public.bellix_daily_credit_reservations where request_id = p_request_id) then
    return v_snapshot || jsonb_build_object('allowed', false, 'reason', 'duplicate_request');
  end if;
  if (v_snapshot->>'remaining')::integer = 0 then
    return v_snapshot || jsonb_build_object('allowed', false, 'reason',
      case when (v_snapshot->>'total_remaining')::integer = 0 then 'shared_limit' else 'tool_limit' end);
  end if;

  insert into public.bellix_daily_credit_reservations(request_id, user_id, feature, usage_day, created_at)
  values (p_request_id, p_user_id, p_feature, v_day, clock_timestamp())
  on conflict (request_id) do nothing;
  if not found then
    return v_snapshot || jsonb_build_object('allowed', false, 'reason', 'duplicate_request');
  end if;
  return public.bellix_credit_snapshot(p_user_id, p_feature, v_day)
    || jsonb_build_object('allowed', true, 'status', 'reserved');
end;
$$;

create or replace function public.bellix_settle_daily_credit(p_request_id uuid, p_success boolean, p_cancelled boolean default false)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare
  r public.bellix_daily_credit_reservations%rowtype;
  v_status text;
  v_table text;
  v_used integer;
begin
  select * into r from public.bellix_daily_credit_reservations where request_id = p_request_id;
  if not found then return jsonb_build_object('settled', false, 'reason', 'reservation_not_found'); end if;

  perform pg_advisory_xact_lock(hashtextextended(r.user_id::text, 2468));
  select * into r from public.bellix_daily_credit_reservations where request_id = p_request_id for update;
  if not found then return jsonb_build_object('settled', false, 'reason', 'reservation_not_found'); end if;
  if r.status <> 'reserved' then return jsonb_build_object('settled', true, 'status', r.status); end if;

  v_status := case
    when p_cancelled then 'cancelled'
    when p_success and r.created_at > clock_timestamp() - interval '15 minutes' then 'completed'
    else 'failed'
  end;
  if v_status = 'completed' then
    v_table := case r.feature
      when 'background-remover' then 'bellix_daily_removal_usage'
      when 'image-watermark' then 'bellix_daily_image_watermark_usage'
      when 'video-processing' then 'bellix_daily_video_usage'
    end;
    execute format('insert into public.%I as usage(user_id, usage_day, used)
        values ($1, $2, 1)
        on conflict (user_id, usage_day) do update set used = usage.used + 1, updated_at = clock_timestamp()
        returning used', v_table)
      into v_used using r.user_id, r.usage_day;
  end if;
  update public.bellix_daily_credit_reservations
    set status = v_status, settled_at = clock_timestamp() where request_id = p_request_id;
  return jsonb_build_object('settled', true, 'status', v_status, 'used', v_used);
end;
$$;

revoke all on function public.bellix_credit_snapshot(uuid, text, date) from public, anon, authenticated, service_role;

revoke all on function public.bellix_resolve_anonymous_session(text, uuid) from public, anon, authenticated;
revoke all on function public.bellix_daily_credit_status(uuid, text) from public, anon, authenticated;
revoke all on function public.bellix_reserve_daily_credit(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.bellix_settle_daily_credit(uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public.bellix_resolve_anonymous_session(text, uuid) to service_role;
grant execute on function public.bellix_daily_credit_status(uuid, text) to service_role;
grant execute on function public.bellix_reserve_daily_credit(uuid, text, uuid) to service_role;
grant execute on function public.bellix_settle_daily_credit(uuid, boolean, boolean) to service_role;

notify pgrst, 'reload schema';
commit;
