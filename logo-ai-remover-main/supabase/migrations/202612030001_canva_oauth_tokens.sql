begin;

create schema if not exists bellix;
grant usage on schema bellix to service_role;

create table if not exists bellix.canva_oauth_tokens (
  id text primary key check (id = 'shared'),
  encrypted_payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table bellix.canva_oauth_tokens enable row level security;
revoke all on bellix.canva_oauth_tokens from public, anon, authenticated;
grant select, insert, update, delete on bellix.canva_oauth_tokens to service_role;

commit;
