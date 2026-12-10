-- Bellix Google auth, private user data, and team management.
-- Storage is private; user-owned rows are scoped to auth.uid().
begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  avatar_url text,
  phone text,
  phone_country_code text,
  country_code text,
  status text not null default 'active' check (status in ('active','blocked')),
  profile_completed boolean not null default false,
  login_count integer not null default 0 check (login_count >= 0),
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  event text not null,
  country_code text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_log_user_time_idx on public.activity_log(user_id, created_at desc);
create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  email text not null unique,
  role text not null check (role in ('owner','admin','editor','viewer')),
  status text not null default 'invited' check (status in ('invited','active','removed')),
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists team_members_one_owner_idx on public.team_members(role) where role='owner' and status <> 'removed';
create table if not exists public.user_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  item_type text not null default 'item',
  storage_path text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists user_items_user_time_idx on public.user_items(user_id, created_at desc);
create table if not exists public.admin_notification_settings (
  id integer primary key default 1 check (id=1),
  signup_alerts boolean not null default true,
  login_alerts boolean not null default true,
  item_alerts boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.admin_notification_settings(id) values (1) on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.activity_log enable row level security;
alter table public.team_members enable row level security;
alter table public.user_items enable row level security;
alter table public.admin_notification_settings enable row level security;
revoke all on public.profiles, public.activity_log, public.team_members, public.user_items, public.admin_notification_settings from anon, authenticated;
grant select on public.profiles to authenticated;
grant update(name,phone,phone_country_code,profile_completed) on public.profiles to authenticated;
grant select on public.activity_log to authenticated;
grant select on public.team_members to authenticated;
grant select, insert, update, delete on public.user_items to authenticated;
grant all on public.profiles, public.activity_log, public.team_members, public.user_items, public.admin_notification_settings to service_role;
grant usage, select on sequence public.activity_log_id_seq to service_role;
create policy profiles_own_read on public.profiles for select to authenticated using (id=auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated using (id=auth.uid()) with check (id=auth.uid());
create policy activity_own_read on public.activity_log for select to authenticated using (user_id=auth.uid());
create policy team_self_read on public.team_members for select to authenticated using (user_id=auth.uid() or lower(email)=lower(coalesce(auth.jwt()->>'email','')));
create policy items_own_select on public.user_items for select to authenticated using (user_id=auth.uid());
create policy items_own_insert on public.user_items for insert to authenticated with check (user_id=auth.uid());
create policy items_own_update on public.user_items for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy items_own_delete on public.user_items for delete to authenticated using (user_id=auth.uid());

insert into storage.buckets(id,name,public) values ('user-items','user-items',false) on conflict (id) do update set public=false;
create policy user_items_storage_read on storage.objects for select to authenticated using (bucket_id='user-items' and (storage.foldername(name))[1]=auth.uid()::text);
create policy user_items_storage_insert on storage.objects for insert to authenticated with check (bucket_id='user-items' and (storage.foldername(name))[1]=auth.uid()::text);
create policy user_items_storage_update on storage.objects for update to authenticated using (bucket_id='user-items' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='user-items' and (storage.foldername(name))[1]=auth.uid()::text);
create policy user_items_storage_delete on storage.objects for delete to authenticated using (bucket_id='user-items' and (storage.foldername(name))[1]=auth.uid()::text);

create or replace function public.create_profile_for_auth_user() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,email,name,avatar_url)
  values(new.id, coalesce(new.email,''), new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do update set email=excluded.email, name=coalesce(profiles.name,excluded.name), avatar_url=coalesce(profiles.avatar_url,excluded.avatar_url), updated_at=now();
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users for each row execute function public.create_profile_for_auth_user();
commit;
