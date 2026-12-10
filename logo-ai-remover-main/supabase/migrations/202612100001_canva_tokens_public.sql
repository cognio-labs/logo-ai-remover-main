-- Canva OAuth token store in the public schema (no extra exposed schema required).
create table if not exists public.canva_oauth_tokens (
  id text primary key check (id = 'shared'),
  encrypted_payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.canva_oauth_tokens enable row level security;
revoke all on public.canva_oauth_tokens from public, anon, authenticated;
grant select, insert, update, delete on public.canva_oauth_tokens to service_role;
