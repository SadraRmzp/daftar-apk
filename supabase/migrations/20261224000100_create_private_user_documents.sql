-- Private per-user document storage for the Daftar Dakhlo app.
-- Every exposed row is scoped to the authenticated Supabase user.

create table if not exists public.user_documents (
  user_id uuid not null references auth.users (id) on delete cascade,
  document_key text not null,
  data jsonb not null,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint user_documents_pkey primary key (user_id, document_key),
  constraint user_documents_document_key_check
    check (
      document_key = 'meta'
      or document_key ~ '^m-[0-9]{4}-(0[1-9]|1[0-2])$'
    ),
  constraint user_documents_data_object_check
    check (pg_catalog.jsonb_typeof(data) = 'object')
);

create index if not exists user_documents_updated_at_idx
  on public.user_documents (updated_at desc);

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.set_user_documents_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.set_user_documents_updated_at()
  from public, anon, authenticated;

drop trigger if exists set_user_documents_updated_at
  on public.user_documents;

create trigger set_user_documents_updated_at
  before update on public.user_documents
  for each row
  execute function private.set_user_documents_updated_at();

alter table public.user_documents enable row level security;

-- Remove broad defaults, then grant only the operations required by the app.
revoke all on table public.user_documents from anon, authenticated;
grant select, delete on table public.user_documents to authenticated;
grant insert (user_id, document_key, data)
  on table public.user_documents to authenticated;
grant update (user_id, document_key, data)
  on table public.user_documents to authenticated;

drop policy if exists user_documents_select_own
  on public.user_documents;
create policy user_documents_select_own
  on public.user_documents
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists user_documents_insert_own
  on public.user_documents;
create policy user_documents_insert_own
  on public.user_documents
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists user_documents_update_own
  on public.user_documents;
create policy user_documents_update_own
  on public.user_documents
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists user_documents_delete_own
  on public.user_documents;
create policy user_documents_delete_own
  on public.user_documents
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

comment on table public.user_documents is
  'Private JSON documents owned by one Supabase Auth user. Access is enforced by RLS.';
comment on column public.user_documents.document_key is
  'The app data document key: meta or a Jalali month key such as m-1405-01.';
