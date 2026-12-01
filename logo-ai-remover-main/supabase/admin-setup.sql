-- Run after daily-credits.sql. Admin metadata is private to server/service-role access.
begin;

create table if not exists public.bellix_admin_settings (
  id integer primary key check (id = 1),
  daily_limit integer not null default 2 check (daily_limit between 0 and 1000),
  video_daily_limit integer not null default 3 check (video_daily_limit between 0 and 1000),
  reset_timezone text not null default 'Asia/Kolkata' check (reset_timezone = 'Asia/Kolkata'),
  reset_time time not null default '00:00:00' check (reset_time = '00:00:00'),
  updated_at timestamptz not null default now()
);

alter table public.bellix_admin_settings add column if not exists video_daily_limit integer not null default 3 check (video_daily_limit between 0 and 1000);
alter table public.bellix_admin_settings add column if not exists reset_timezone text not null default 'Asia/Kolkata';
alter table public.bellix_admin_settings add column if not exists reset_time time not null default '00:00:00';

create table if not exists public.bellix_admin_allowlist (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

insert into public.bellix_admin_settings (id, daily_limit, video_daily_limit, reset_timezone, reset_time)
values (1, 2, 3, 'Asia/Kolkata', '00:00:00')
on conflict (id) do nothing;

create index if not exists bellix_admin_allowlist_created_idx on public.bellix_admin_allowlist (created_at desc);
alter table public.bellix_admin_settings enable row level security;
alter table public.bellix_admin_allowlist enable row level security;
revoke all on public.bellix_admin_settings from anon, authenticated;
revoke all on public.bellix_admin_allowlist from anon, authenticated;
grant all on public.bellix_admin_settings, public.bellix_admin_allowlist to service_role;

drop policy if exists bellix_admin_settings_service_only on public.bellix_admin_settings;
create policy bellix_admin_settings_service_only on public.bellix_admin_settings for all to service_role using (true) with check (true);
drop policy if exists bellix_admin_allowlist_service_only on public.bellix_admin_allowlist;
create policy bellix_admin_allowlist_service_only on public.bellix_admin_allowlist for all to service_role using (true) with check (true);

commit;
