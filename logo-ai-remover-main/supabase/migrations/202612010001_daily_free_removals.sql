-- Bellix daily credits. Run this in the Supabase SQL Editor as project owner.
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

create table if not exists public.bellix_anonymous_sessions (
  user_id uuid primary key,
  ip_hash text not null unique check (ip_hash ~ '^[a-f0-9]{64}$'),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.bellix_daily_credit_reservations (
  request_id uuid primary key,
  user_id uuid not null,
  feature text not null check (feature in ('background-remover', 'video-processing')),
  usage_day date not null,
  status text not null default 'reserved' check (status in ('reserved', 'completed', 'failed', 'cancelled')),
  created_at timestamptz not null default now(),
  settled_at timestamptz
);

create table if not exists public.bellix_admin_settings (
  id integer primary key check (id = 1),
  daily_limit integer not null default 2 check (daily_limit between 0 and 1000),
  video_daily_limit integer not null default 3 check (video_daily_limit between 0 and 1000),
  reset_timezone text not null default 'Asia/Kolkata' check (reset_timezone = 'Asia/Kolkata'),
  reset_time time not null default '00:00:00' check (reset_time = '00:00:00'),
  updated_at timestamptz not null default now()
);
insert into public.bellix_admin_settings(id) values (1) on conflict (id) do nothing;
alter table public.bellix_admin_settings add column if not exists video_daily_limit integer not null default 3 check (video_daily_limit between 0 and 1000);

create table if not exists public.bellix_admin_allowlist (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create index if not exists bellix_daily_removal_day_idx on public.bellix_daily_removal_usage (usage_day desc);
create index if not exists bellix_daily_video_day_idx on public.bellix_daily_video_usage (usage_day desc);
create index if not exists bellix_credit_reservations_user_day_idx on public.bellix_daily_credit_reservations (user_id, feature, usage_day, status);
create index if not exists bellix_credit_reservations_day_status_idx on public.bellix_daily_credit_reservations (usage_day, status);
create index if not exists bellix_admin_allowlist_created_idx on public.bellix_admin_allowlist (created_at desc);

alter table public.bellix_daily_removal_usage enable row level security;
alter table public.bellix_daily_video_usage enable row level security;
alter table public.bellix_anonymous_sessions enable row level security;
alter table public.bellix_daily_credit_reservations enable row level security;
alter table public.bellix_admin_settings enable row level security;
alter table public.bellix_admin_allowlist enable row level security;

revoke all on public.bellix_daily_removal_usage from anon, authenticated;
revoke all on public.bellix_daily_video_usage from anon, authenticated;
revoke all on public.bellix_anonymous_sessions from anon, authenticated;
revoke all on public.bellix_daily_credit_reservations from anon, authenticated;
revoke all on public.bellix_admin_settings from anon, authenticated;
revoke all on public.bellix_admin_allowlist from anon, authenticated;
grant all on public.bellix_daily_removal_usage, public.bellix_daily_video_usage,
  public.bellix_anonymous_sessions, public.bellix_daily_credit_reservations,
  public.bellix_admin_settings, public.bellix_admin_allowlist to service_role;

drop policy if exists bellix_daily_removal_service_only on public.bellix_daily_removal_usage;
create policy bellix_daily_removal_service_only on public.bellix_daily_removal_usage for all to service_role using (true) with check (true);
drop policy if exists bellix_daily_video_service_only on public.bellix_daily_video_usage;
create policy bellix_daily_video_service_only on public.bellix_daily_video_usage for all to service_role using (true) with check (true);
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

create or replace function public.bellix_daily_credit_status(p_user_id uuid, p_feature text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_day date; v_limit integer; v_used integer := 0; v_reserved integer := 0; v_reset timestamptz;
begin
  if p_feature not in ('background-remover', 'video-processing') then raise exception 'invalid feature'; end if;
  v_day := (clock_timestamp() at time zone 'Asia/Kolkata')::date;
  v_reset := ((v_day + 1)::timestamp at time zone 'Asia/Kolkata');
  select case when p_feature = 'background-remover' then daily_limit else video_daily_limit end
    into v_limit from public.bellix_admin_settings where id = 1;
  if p_feature = 'background-remover' then
    select used into v_used from public.bellix_daily_removal_usage where user_id = p_user_id and usage_day = v_day;
  else
    select used into v_used from public.bellix_daily_video_usage where user_id = p_user_id and usage_day = v_day;
  end if;
  select count(*) into v_reserved from public.bellix_daily_credit_reservations
    where user_id = p_user_id and feature = p_feature and usage_day = v_day and status = 'reserved'
      and created_at > now() - interval '15 minutes';
  v_used := coalesce(v_used, 0);
  return jsonb_build_object('used', v_used, 'reserved', v_reserved,
    'remaining', greatest(0, v_limit - v_used - v_reserved), 'limit', v_limit,
    'reset_at', v_reset, 'reset_timezone', 'Asia/Kolkata', 'reset_time', '00:00');
end;
$$;

create or replace function public.bellix_reserve_daily_credit(p_user_id uuid, p_feature text, p_request_id uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_day date; v_limit integer; v_used integer := 0; v_pending integer; v_new boolean;
begin
  if p_feature not in ('background-remover', 'video-processing') then raise exception 'invalid feature'; end if;
  v_day := (clock_timestamp() at time zone 'Asia/Kolkata')::date;
  update public.bellix_daily_credit_reservations
    set status = 'failed', settled_at = now()
    where status = 'reserved' and created_at <= now() - interval '15 minutes';
  select case when p_feature = 'background-remover' then daily_limit else video_daily_limit end
    into v_limit from public.bellix_admin_settings where id = 1;

  insert into public.bellix_daily_credit_reservations(request_id, user_id, feature, usage_day)
    values (p_request_id, p_user_id, p_feature, v_day)
    on conflict (request_id) do nothing returning true into v_new;
  if not coalesce(v_new, false) then
    return jsonb_build_object('allowed', false, 'reason', 'duplicate_request');
  end if;

  if p_feature = 'background-remover' then
    insert into public.bellix_daily_removal_usage(user_id, usage_day) values (p_user_id, v_day) on conflict do nothing;
    select used into v_used from public.bellix_daily_removal_usage where user_id = p_user_id and usage_day = v_day for update;
  else
    insert into public.bellix_daily_video_usage(user_id, usage_day) values (p_user_id, v_day) on conflict do nothing;
    select used into v_used from public.bellix_daily_video_usage where user_id = p_user_id and usage_day = v_day for update;
  end if;

  select count(*) into v_pending from public.bellix_daily_credit_reservations
    where user_id = p_user_id and feature = p_feature and usage_day = v_day and status = 'reserved';
  if v_pending > v_limit - coalesce(v_used, 0) then
    update public.bellix_daily_credit_reservations set status = 'failed', settled_at = now() where request_id = p_request_id;
    return jsonb_build_object('allowed', false, 'used', coalesce(v_used, 0),
      'remaining', greatest(0, v_limit - coalesce(v_used, 0)), 'limit', v_limit);
  end if;
  return jsonb_build_object('allowed', true, 'used', coalesce(v_used, 0),
    'remaining', greatest(0, v_limit - coalesce(v_used, 0) - v_pending), 'limit', v_limit, 'status', 'reserved');
end;
$$;

create or replace function public.bellix_settle_daily_credit(p_request_id uuid, p_success boolean, p_cancelled boolean default false)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.bellix_daily_credit_reservations%rowtype; v_used integer; v_status text;
begin
  select * into r from public.bellix_daily_credit_reservations where request_id = p_request_id for update;
  if not found then return jsonb_build_object('settled', false, 'reason', 'reservation_not_found'); end if;
  if r.status <> 'reserved' then return jsonb_build_object('settled', true, 'status', r.status); end if;
  v_status := case when p_success then 'completed' when p_cancelled then 'cancelled' else 'failed' end;
  if p_success then
    if r.feature = 'background-remover' then
      update public.bellix_daily_removal_usage set used = used + 1, updated_at = now()
        where user_id = r.user_id and usage_day = r.usage_day returning used into v_used;
    else
      update public.bellix_daily_video_usage set used = used + 1, updated_at = now()
        where user_id = r.user_id and usage_day = r.usage_day returning used into v_used;
    end if;
  end if;
  update public.bellix_daily_credit_reservations set status = v_status, settled_at = now() where request_id = p_request_id;
  return jsonb_build_object('settled', true, 'status', v_status, 'used', v_used);
end;
$$;

revoke all on function public.bellix_resolve_anonymous_session(text, uuid) from public, anon, authenticated;
revoke all on function public.bellix_daily_credit_status(uuid, text) from public, anon, authenticated;
revoke all on function public.bellix_reserve_daily_credit(uuid, text, uuid) from public, anon, authenticated;
revoke all on function public.bellix_settle_daily_credit(uuid, boolean, boolean) from public, anon, authenticated;
grant execute on function public.bellix_resolve_anonymous_session(text, uuid) to service_role;
grant execute on function public.bellix_daily_credit_status(uuid, text) to service_role;
grant execute on function public.bellix_reserve_daily_credit(uuid, text, uuid) to service_role;
grant execute on function public.bellix_settle_daily_credit(uuid, boolean, boolean) to service_role;

commit;
