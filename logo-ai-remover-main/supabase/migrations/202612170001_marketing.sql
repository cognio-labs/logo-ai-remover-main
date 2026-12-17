-- Global Marketing Center: consent-based subscribers, campaigns and deliveries.
--
-- Rules enforced here, not only in the app:
--   * Nobody receives a campaign on a channel they have not confirmed.
--   * One delivery per campaign per subscriber (duplicate prevention).
--   * At most `weekly_limit` (default 1) campaigns per subscriber in any rolling 7 days,
--     across all channels, claimed atomically so overlapping scheduler runs cannot double-send.
--   * Only the service role can read or write; personal data is never exposed to anon/authenticated.
begin;

create schema if not exists bellix;
grant usage on schema bellix to service_role;

create table if not exists bellix.marketing_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text,
  phone_number text,
  country text check (country ~ '^[A-Z]{2}$'),
  language text not null default 'en' check (language in ('en','es','fr','de','pt','ar','ja','ko')),
  timezone text check (timezone is null or length(timezone) between 1 and 64),
  subscription_channels text[] not null default '{}'
    check (subscription_channels <@ array['email','sms','whatsapp','push']::text[]),
  consent_status text not null default 'pending' check (consent_status in ('pending','confirmed','unsubscribed')),
  consent_timestamp timestamptz,
  unsubscribe_timestamp timestamptz,
  weekly_limit smallint not null default 1 check (weekly_limit between 1 and 3),
  source text not null default 'website' check (length(source) <= 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketing_subscribers_email_format check (email is null or (email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254)),
  constraint marketing_subscribers_phone_format check (phone_number is null or phone_number ~ '^\+[1-9][0-9]{6,14}$')
);
create unique index if not exists marketing_subscribers_email_key on bellix.marketing_subscribers (email) where email is not null;
create unique index if not exists marketing_subscribers_phone_key on bellix.marketing_subscribers (phone_number) where phone_number is not null;
create index if not exists marketing_subscribers_country_idx on bellix.marketing_subscribers (country);

-- Per-channel consent state. A subscriber can confirm email and never confirm WhatsApp.
create table if not exists bellix.email_subscribers (
  subscriber_id uuid primary key references bellix.marketing_subscribers(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','confirmed','unsubscribed','bounced')),
  confirm_sent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  provider_profile_id text,
  updated_at timestamptz not null default now()
);

create table if not exists bellix.sms_subscribers (
  subscriber_id uuid primary key references bellix.marketing_subscribers(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','confirmed','unsubscribed')),
  confirm_sent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists bellix.whatsapp_subscribers (
  subscriber_id uuid primary key references bellix.marketing_subscribers(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','confirmed','unsubscribed')),
  confirm_sent_at timestamptz,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists bellix.push_subscribers (
  subscriber_id uuid primary key references bellix.marketing_subscribers(id) on delete cascade,
  onesignal_subscription_id text not null unique check (length(onesignal_subscription_id) <= 128),
  status text not null default 'confirmed' check (status in ('confirmed','unsubscribed')),
  confirmed_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Append-only consent audit log. Survives subscriber deletion through identifier_hash.
create table if not exists bellix.marketing_consents (
  id bigint generated always as identity primary key,
  subscriber_id uuid references bellix.marketing_subscribers(id) on delete set null,
  identifier_hash text not null check (identifier_hash ~ '^[0-9a-f]{64}$'),
  channel text not null check (channel in ('email','sms','whatsapp','push','all')),
  action text not null check (action in ('requested','confirmed','unsubscribed','deleted','resubscribed')),
  source text not null check (length(source) <= 64),
  consent_text text check (length(consent_text) <= 2000),
  ip_hash text check (ip_hash is null or ip_hash ~ '^[0-9a-f]{64}$'),
  user_agent text check (length(user_agent) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists marketing_consents_subscriber_idx on bellix.marketing_consents (subscriber_id, created_at desc);

create or replace function bellix.marketing_consents_immutable() returns trigger
language plpgsql as $$
begin
  -- Only the ON DELETE SET NULL of subscriber_id may change a consent row.
  if tg_op = 'UPDATE' and (new.id, new.identifier_hash, new.channel, new.action, new.source,
      new.consent_text, new.ip_hash, new.user_agent, new.created_at)
      is not distinct from (old.id, old.identifier_hash, old.channel, old.action, old.source,
      old.consent_text, old.ip_hash, old.user_agent, old.created_at)
      and new.subscriber_id is null then
    return new;
  end if;
  raise exception 'marketing_consents is append-only';
end $$;
drop trigger if exists marketing_consents_no_update on bellix.marketing_consents;
create trigger marketing_consents_no_update before update on bellix.marketing_consents
  for each row execute function bellix.marketing_consents_immutable();

create table if not exists bellix.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  kind text not null default 'promotional' check (kind in ('promotional','product_update','educational','newsletter')),
  product text not null default 'general' check (product in ('image','video','general')),
  channel text not null check (channel in ('email','sms','whatsapp','push')),
  status text not null default 'draft'
    check (status in ('draft','approved','sending','paused','cancelled','completed')),
  -- {"en": {"subject": "...", "body": "...", "cta": "...", "url": "..."}, "es": {...}}
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  whatsapp_template text check (whatsapp_template is null or whatsapp_template ~ '^[a-z0-9_]{1,512}$'),
  target_countries text[],
  target_languages text[],
  starts_at timestamptz,
  ends_at timestamptz,
  send_window_start smallint not null default 10 check (send_window_start between 0 and 23),
  send_window_end smallint not null default 19 check (send_window_end between 1 and 24),
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (send_window_end > send_window_start),
  check (ends_at is null or starts_at is null or ends_at > starts_at),
  check (status not in ('approved','sending','completed') or (approved_at is not null and starts_at is not null))
);

create table if not exists bellix.campaign_deliveries (
  id bigint generated always as identity primary key,
  campaign_id uuid not null references bellix.marketing_campaigns(id) on delete cascade,
  subscriber_id uuid not null references bellix.marketing_subscribers(id) on delete cascade,
  channel text not null check (channel in ('email','sms','whatsapp','push')),
  status text not null default 'claimed'
    check (status in ('claimed','sent','delivered','failed','opened','clicked','bounced')),
  provider_message_id text,
  error text check (length(error) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (campaign_id, subscriber_id)
);
create index if not exists campaign_deliveries_subscriber_recent_idx on bellix.campaign_deliveries (subscriber_id, created_at desc);
create index if not exists campaign_deliveries_provider_idx on bellix.campaign_deliveries (provider_message_id) where provider_message_id is not null;

create table if not exists bellix.campaign_analytics (
  campaign_id uuid primary key references bellix.marketing_campaigns(id) on delete cascade,
  claimed integer not null default 0,
  sent integer not null default 0,
  delivered integer not null default 0,
  failed integer not null default 0,
  opened integer not null default 0,
  clicked integer not null default 0,
  bounced integer not null default 0,
  refreshed_at timestamptz not null default now()
);

create table if not exists bellix.social_media_posts (
  id uuid primary key default gen_random_uuid(),
  network text not null check (network in ('instagram','facebook','linkedin','x','threads','youtube','tiktok','pinterest')),
  product text not null default 'general' check (product in ('image','video','general')),
  caption text not null check (length(caption) between 1 and 3000),
  media_url text check (media_url is null or media_url ~ '^https://'),
  link_url text check (link_url is null or link_url ~ '^https://www\.bellix\.us/'),
  scheduled_for timestamptz,
  status text not null default 'draft' check (status in ('draft','approved','published','cancelled')),
  external_id text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'approved' or approved_at is not null)
);

create table if not exists bellix.marketing_deletion_requests (
  id bigint generated always as identity primary key,
  identifier_hash text not null check (identifier_hash ~ '^[0-9a-f]{64}$'),
  requested_at timestamptz not null default now(),
  completed_at timestamptz
);

-- updated_at maintenance
create or replace function bellix.marketing_touch() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['marketing_subscribers','email_subscribers','sms_subscribers','whatsapp_subscribers',
                           'push_subscribers','marketing_campaigns','campaign_deliveries','social_media_posts'] loop
    execute format('drop trigger if exists %I on bellix.%I', t || '_touch', t);
    execute format('create trigger %I before update on bellix.%I for each row execute function bellix.marketing_touch()', t || '_touch', t);
  end loop;
end $$;

-- Local hour for a subscriber; an unknown or invalid timezone falls back to UTC.
create or replace function bellix.marketing_local_hour(p_timezone text, p_at timestamptz default now())
returns integer language plpgsql stable as $$
begin
  return extract(hour from p_at at time zone coalesce(nullif(p_timezone, ''), 'UTC'))::integer;
exception when others then
  return extract(hour from p_at at time zone 'UTC')::integer;
end $$;

-- Subscribers eligible for a campaign right now: confirmed on the campaign channel, matching
-- the targeting, inside their local send window, not yet sent this campaign and under their
-- weekly limit. Read-only; the claim below re-checks everything under a lock.
create or replace function bellix.marketing_due_recipients(p_campaign uuid, p_limit integer default 200)
returns table (subscriber_id uuid, email text, phone_number text, language text, onesignal_subscription_id text)
language sql stable as $$
  select s.id, s.email, s.phone_number, s.language, p.onesignal_subscription_id
  from bellix.marketing_campaigns c
  join bellix.marketing_subscribers s on s.consent_status = 'confirmed'
  left join bellix.email_subscribers e on e.subscriber_id = s.id
  left join bellix.sms_subscribers m on m.subscriber_id = s.id
  left join bellix.whatsapp_subscribers w on w.subscriber_id = s.id
  left join bellix.push_subscribers p on p.subscriber_id = s.id
  where c.id = p_campaign
    and c.status in ('approved','sending')
    and c.starts_at <= now()
    and (c.ends_at is null or c.ends_at > now())
    and case c.channel
          when 'email' then e.status = 'confirmed' and s.email is not null
          when 'sms' then m.status = 'confirmed' and s.phone_number is not null
          when 'whatsapp' then w.status = 'confirmed' and s.phone_number is not null
          when 'push' then p.status = 'confirmed'
        end
    and (c.target_countries is null or s.country = any (c.target_countries))
    and (c.target_languages is null or s.language = any (c.target_languages))
    and bellix.marketing_local_hour(s.timezone) >= c.send_window_start
    and bellix.marketing_local_hour(s.timezone) < c.send_window_end
    and not exists (select 1 from bellix.campaign_deliveries d where d.campaign_id = c.id and d.subscriber_id = s.id)
    and (select count(*) from bellix.campaign_deliveries d
          where d.subscriber_id = s.id and d.status <> 'failed'
            and d.created_at > now() - interval '7 days') < s.weekly_limit
  order by s.created_at
  limit greatest(1, least(p_limit, 1000));
$$;

-- Atomically claim one delivery. Returns the delivery id, or null when the subscriber is no
-- longer eligible (already sent, over the weekly limit, unsubscribed, campaign not sendable).
create or replace function bellix.marketing_claim_delivery(p_campaign uuid, p_subscriber uuid)
returns bigint language plpgsql as $$
declare
  v_channel text;
  v_id bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_subscriber::text, 0));
  select c.channel into v_channel from bellix.marketing_campaigns c
   where c.id = p_campaign and c.status in ('approved','sending')
     and c.starts_at <= now() and (c.ends_at is null or c.ends_at > now());
  if v_channel is null then return null; end if;
  if not exists (select 1 from bellix.marketing_due_recipients(p_campaign, 1000) r where r.subscriber_id = p_subscriber) then
    return null;
  end if;
  insert into bellix.campaign_deliveries (campaign_id, subscriber_id, channel)
  values (p_campaign, p_subscriber, v_channel)
  on conflict (campaign_id, subscriber_id) do nothing
  returning id into v_id;
  return v_id;
end $$;

create or replace function bellix.marketing_refresh_analytics(p_campaign uuid) returns void
language sql as $$
  insert into bellix.campaign_analytics as a (campaign_id, claimed, sent, delivered, failed, opened, clicked, bounced, refreshed_at)
  select p_campaign,
    count(*) filter (where status = 'claimed'),
    count(*) filter (where status in ('sent','delivered','opened','clicked')),
    count(*) filter (where status in ('delivered','opened','clicked')),
    count(*) filter (where status = 'failed'),
    count(*) filter (where status in ('opened','clicked')),
    count(*) filter (where status = 'clicked'),
    count(*) filter (where status = 'bounced'),
    now()
  from bellix.campaign_deliveries where campaign_id = p_campaign
  on conflict (campaign_id) do update set
    claimed = excluded.claimed, sent = excluded.sent, delivered = excluded.delivered,
    failed = excluded.failed, opened = excluded.opened, clicked = excluded.clicked,
    bounced = excluded.bounced, refreshed_at = excluded.refreshed_at;
$$;

-- Right to erasure: removes personal data, keeps a hashed consent trail.
create or replace function bellix.marketing_delete_subscriber(p_subscriber uuid, p_identifier_hash text, p_source text)
returns boolean language plpgsql as $$
begin
  insert into bellix.marketing_consents (subscriber_id, identifier_hash, channel, action, source)
  values (p_subscriber, p_identifier_hash, 'all', 'deleted', p_source);
  delete from bellix.marketing_subscribers where id = p_subscriber;
  update bellix.marketing_deletion_requests set completed_at = now()
   where identifier_hash = p_identifier_hash and completed_at is null;
  return found or true;
end $$;

-- Retention: unconfirmed sign-ups after 30 days, delivery rows after 13 months,
-- consent records of erased or long-gone subscribers after 3 years.
create or replace function bellix.marketing_purge_expired() returns jsonb
language plpgsql as $$
declare v_pending integer; v_deliveries integer; v_consents integer;
begin
  delete from bellix.marketing_subscribers
   where consent_status = 'pending' and created_at < now() - interval '30 days';
  get diagnostics v_pending = row_count;
  delete from bellix.campaign_deliveries where created_at < now() - interval '13 months';
  get diagnostics v_deliveries = row_count;
  delete from bellix.marketing_consents where subscriber_id is null and created_at < now() - interval '3 years';
  get diagnostics v_consents = row_count;
  return jsonb_build_object('pending_removed', v_pending, 'deliveries_removed', v_deliveries, 'consents_removed', v_consents);
end $$;

-- Lock everything down to the service role.
do $$
declare t text;
begin
  foreach t in array array['marketing_subscribers','email_subscribers','sms_subscribers','whatsapp_subscribers',
                           'push_subscribers','marketing_consents','marketing_campaigns','campaign_deliveries',
                           'campaign_analytics','social_media_posts','marketing_deletion_requests'] loop
    execute format('alter table bellix.%I enable row level security', t);
    execute format('alter table bellix.%I force row level security', t);
    execute format('revoke all on bellix.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on bellix.%I to service_role', t);
  end loop;
end $$;

revoke all on function bellix.marketing_local_hour(text, timestamptz) from public;
revoke all on function bellix.marketing_due_recipients(uuid, integer) from public;
revoke all on function bellix.marketing_claim_delivery(uuid, uuid) from public;
revoke all on function bellix.marketing_refresh_analytics(uuid) from public;
revoke all on function bellix.marketing_delete_subscriber(uuid, text, text) from public;
revoke all on function bellix.marketing_purge_expired() from public;
grant execute on function bellix.marketing_local_hour(text, timestamptz) to service_role;
grant execute on function bellix.marketing_due_recipients(uuid, integer) to service_role;
grant execute on function bellix.marketing_claim_delivery(uuid, uuid) to service_role;
grant execute on function bellix.marketing_refresh_analytics(uuid) to service_role;
grant execute on function bellix.marketing_delete_subscriber(uuid, text, text) to service_role;
grant execute on function bellix.marketing_purge_expired() to service_role;
grant usage on all sequences in schema bellix to service_role;

commit;
