-- Run only in a disposable Supabase project after applying the auth/team migration.
-- The transaction rolls back the two synthetic auth users and all fixture rows.
begin;
insert into auth.users(id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
values
 ('a0000000-0000-4000-8000-000000000001','authenticated','authenticated','rls-a@example.test','',now(),'{}','{}',now(),now()),
 ('b0000000-0000-4000-8000-000000000002','authenticated','authenticated','rls-b@example.test','',now(),'{}','{}',now(),now())
on conflict (id) do nothing;
insert into public.user_items(id,user_id,name,item_type) values
 ('a1000000-0000-4000-8000-000000000001','a0000000-0000-4000-8000-000000000001','A private row','test'),
 ('b1000000-0000-4000-8000-000000000002','b0000000-0000-4000-8000-000000000002','B private row','test')
on conflict (id) do nothing;
insert into storage.objects(bucket_id,name) values
 ('user-items','a0000000-0000-4000-8000-000000000001/private-a.txt'),
 ('user-items','b0000000-0000-4000-8000-000000000002/private-b.txt')
on conflict (bucket_id,name) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated","email":"rls-a@example.test"}',true);
do $$ begin
  if (select count(*) from public.user_items) <> 1 then raise exception 'RLS failure: user A can see another user item'; end if;
  if not exists(select 1 from public.user_items where id='a1000000-0000-4000-8000-000000000001') then raise exception 'RLS failure: user A cannot read own item'; end if;
  if (select count(*) from storage.objects where bucket_id='user-items') <> 1 then raise exception 'Storage RLS failure: user A can see another user file'; end if;
  if not exists(select 1 from storage.objects where bucket_id='user-items' and name like 'a0000000-0000-4000-8000-000000000001/%') then raise exception 'Storage RLS failure: user A cannot read own file'; end if;
end $$;
select set_config('request.jwt.claim.sub','b0000000-0000-4000-8000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"b0000000-0000-4000-8000-000000000002","role":"authenticated","email":"rls-b@example.test"}',true);
do $$ begin
  if (select count(*) from public.user_items) <> 1 then raise exception 'RLS failure: user B can see another user item'; end if;
  if not exists(select 1 from public.user_items where id='b1000000-0000-4000-8000-000000000002') then raise exception 'RLS failure: user B cannot read own item'; end if;
  if (select count(*) from storage.objects where bucket_id='user-items') <> 1 then raise exception 'Storage RLS failure: user B can see another user file'; end if;
  if not exists(select 1 from storage.objects where bucket_id='user-items' and name like 'b0000000-0000-4000-8000-000000000002/%') then raise exception 'Storage RLS failure: user B cannot read own file'; end if;
end $$;
rollback;
