-- supabase/schema.sql created "Admin full access" policies with USING (true) and no role,
-- which lets anyone holding the public anon key read and change these tables.
-- The server uses the service role, which bypasses RLS, so nothing needs them.
do $$
declare
  p record;
begin
  for p in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public' and policyname like 'Admin full access %'
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;
