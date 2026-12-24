-- pgTAP tests for per-user data isolation.
-- Run with: supabase test db

begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(12);

insert into auth.users (
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at
)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'rls-user-a@example.invalid',
    '',
    pg_catalog.now(),
    pg_catalog.now(),
    pg_catalog.now()
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'rls-user-b@example.invalid',
    '',
    pg_catalog.now(),
    pg_catalog.now(),
    pg_catalog.now()
  )
on conflict (id) do nothing;

set local role authenticated;
select pg_catalog.set_config(
  'request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000001',
  true
);

select extensions.lives_ok(
  $$ insert into public.user_documents (user_id, document_key, data)
     values (
       '10000000-0000-4000-8000-000000000001',
       'meta',
       '{"owner":"A"}'::jsonb
     ) $$,
  'User A can insert their own document'
);

select extensions.is(
  (select count(*)::integer from public.user_documents),
  1,
  'User A can read their own document'
);

select extensions.throws_ok(
  $ insert into public.user_documents (user_id, document_key, data)
     values (
       '20000000-0000-4000-8000-000000000002',
       'meta',
       '{"owner":"spoofed"}'::jsonb
     ) $,
  '42501',
  null,
  'User A cannot insert a document for User B'
);

select extensions.throws_ok(
  $ insert into public.user_documents (user_id, document_key, data)
     values (
       '10000000-0000-4000-8000-000000000001',
       'private-notes',
       '{"owner":"A"}'::jsonb
     ) $,
  '23514',
  null,
  'Only metadata and valid Jalali month document keys are accepted'
);

select extensions.throws_ok(
  $ insert into public.user_documents (user_id, document_key, data)
     values (
       '10000000-0000-4000-8000-000000000001',
       'm-1405-01',
       '[]'::jsonb
     ) $,
  '23514',
  null,
  'Document payloads must be JSON objects'
);

select pg_catalog.set_config(
  'request.jwt.claim.sub',
  '20000000-0000-4000-8000-000000000002',
  true
);

select extensions.is(
  (select count(*)::integer from public.user_documents),
  0,
  'User B cannot read User A documents'
);

select extensions.lives_ok(
  $$ insert into public.user_documents (user_id, document_key, data)
     values (
       '20000000-0000-4000-8000-000000000002',
       'meta',
       '{"owner":"B"}'::jsonb
     ) $$,
  'User B can insert their own document'
);

select pg_catalog.set_config(
  'request.jwt.claim.sub',
  '10000000-0000-4000-8000-000000000001',
  true
);

select extensions.is(
  (select count(*)::integer from public.user_documents),
  1,
  'User A still sees only their own row after User B writes'
);

select extensions.throws_ok(
  $$ update public.user_documents
     set user_id = '20000000-0000-4000-8000-000000000002'
     where document_key = 'meta' $$,
  '42501',
  null,
  'User A cannot reassign a document to User B'
);

select pg_catalog.set_config(
  'request.jwt.claim.sub',
  '20000000-0000-4000-8000-000000000002',
  true
);

select extensions.is(
  (select data ->> 'owner'
   from public.user_documents
   where document_key = 'meta'),
  'B',
  'User B document remains private and unchanged'
);

select extensions.is(
  (with deleted as (
     delete from public.user_documents
     where user_id = '10000000-0000-4000-8000-000000000001'
     returning 1
   )
   select count(*)::integer from deleted),
  0,
  'User B cannot delete User A documents'
);

reset role;
select extensions.ok(
  not pg_catalog.has_table_privilege('anon', 'public.user_documents', 'select'),
  'Anonymous users have no SELECT privilege'
);
select * from extensions.finish();

rollback;
