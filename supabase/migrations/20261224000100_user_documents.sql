-- Private per-user document storage for cloud sync.
-- Each authenticated user can only access rows whose user_id matches auth.uid().

begin;

create table if not exists public.user_documents (
  user_id uuid not null references auth.users (id) on delete cascade,
  document_key text not null,
  document_data jsonb not null,
  version bigint not null default 1 check (version > 0),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint user_documents_document_key_check
    check (
      document_key = 'meta'
      or document_key ~ '^m-[0-9]{4}-(0[1-9]|1[0-2])$'
    ),
  constraint user_documents_document_data_object_check
    check (pg_catalog.jsonb_typeof(document_data) = 'object'),
  primary key (user_id, document_key)
);

comment on table public.user_documents is
  'Private app documents. Access is restricted to the owning authenticated user through RLS.';
comment on column public.user_documents.user_id is
  'References the Supabase Auth user UUID. Never use an email address as the ownership key.';
comment on column public.user_documents.document_key is
  'Application document key: meta or m-YYYY-MM for a Persian-calendar month.';
comment on column public.user_documents.document_data is
  'JSON document payload. The current app stores metadata and monthly transaction documents.';
comment on column public.user_documents.version is
  'Server-incremented version for optimistic concurrency checks.';

alter table public.user_documents enable row level security;
alter table public.user_documents force row level security;

revoke all on table public.user_documents from public, anon, authenticated;
grant select, delete on table public.user_documents to authenticated;
grant insert (user_id, document_key, document_data)
  on table public.user_documents to authenticated;
grant update (document_data)
  on table public.user_documents to authenticated;

drop policy if exists "Users can read their own documents" on public.user_documents;
create policy "Users can read their own documents"
  on public.user_documents
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own documents" on public.user_documents;
create policy "Users can create their own documents"
  on public.user_documents
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own documents" on public.user_documents;
create policy "Users can update their own documents"
  on public.user_documents
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own documents" on public.user_documents;
create policy "Users can delete their own documents"
  on public.user_documents
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.touch_user_document()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'user_id cannot be changed';
  end if;

  if new.document_key is distinct from old.document_key then
    raise exception 'document_key cannot be changed';
  end if;

  new.updated_at := pg_catalog.now();
  new.version := old.version + 1;
  return new;
end;
$$;

revoke all on function public.touch_user_document() from public, anon, authenticated;

drop trigger if exists touch_user_document_updated_at on public.user_documents;
create trigger touch_user_document_updated_at
  before update on public.user_documents
  for each row
  execute function public.touch_user_document();

commit;
