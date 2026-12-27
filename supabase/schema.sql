-- Run in the Supabase SQL editor. All client operations run as the caller.
begin;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check (length(trim(full_name)) between 1 and 80),
 class_level int not null check (class_level between 8 and 12),
 board text not null default 'CBSE' check (board in ('CBSE','ICSE','State Board')),
 preferred_books jsonb not null default '[]' check (jsonb_typeof(preferred_books)='array'),
 created_at timestamptz not null default now(),
 workspace jsonb not null default '{}' check (jsonb_typeof(workspace)='object'),
 revision uuid not null default gen_random_uuid()
);
alter table public.profiles add column if not exists subjects jsonb default '[]'::jsonb;
create table if not exists public.vault_questions (
 id text not null check (length(id) between 1 and 250),
 user_id uuid not null references auth.users(id) on delete cascade,
 payload jsonb not null check (jsonb_typeof(payload)='object' and payload ? 'id' and payload->>'id' is not distinct from id),
 created_at timestamptz not null default now(),
 position int not null default 0,
 primary key(user_id,id)
);
create table if not exists public.test_attempts (
 id text not null check (length(id) between 1 and 250),
 user_id uuid not null references auth.users(id) on delete cascade,
 payload jsonb not null check (jsonb_typeof(payload)='object' and payload ? 'id' and payload->>'id' is not distinct from id),
 created_at timestamptz not null default now(),
 position int not null default 0,
 primary key(user_id,id)
);
create table if not exists public.upload_batches (
 id text not null check (length(id) between 1 and 250),
 user_id uuid not null references auth.users(id) on delete cascade,
 payload jsonb not null check (jsonb_typeof(payload)='object' and payload ? 'id' and payload->>'id' is not distinct from id),
 created_at timestamptz not null default now(),
 position int not null default 0,
 primary key(user_id,id)
);

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
drop policy if exists own_rows on public.profiles;
create policy own_rows on public.profiles for all to authenticated
 using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

alter table public.vault_questions enable row level security;
revoke all on public.vault_questions from public, anon, authenticated;
grant select, insert, update, delete on public.vault_questions to authenticated;
drop policy if exists own_rows on public.vault_questions;
create policy own_rows on public.vault_questions for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter table public.test_attempts enable row level security;
revoke all on public.test_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.test_attempts to authenticated;
drop policy if exists own_rows on public.test_attempts;
create policy own_rows on public.test_attempts for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter table public.upload_batches enable row level security;
revoke all on public.upload_batches from public, anon, authenticated;
grant select, insert, update, delete on public.upload_batches to authenticated;
drop policy if exists own_rows on public.upload_batches;
create policy own_rows on public.upload_batches for all to authenticated
 using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- One consistent snapshot, independent of PostgREST list page size.
create or replace function public.read_workspace(owner_id uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
 select jsonb_build_object(
  'profile', jsonb_build_object('full_name',p.full_name,'class_level',p.class_level,
      'board',p.board,'preferred_books',p.preferred_books,'subjects',coalesce(p.subjects,'[]'::jsonb)),
  'revision',p.revision,
  'vault', p.workspace || jsonb_build_object('curriculum',2,
    'questions',coalesce((select jsonb_agg(payload order by position,id)
        from public.vault_questions where user_id=p.id),'[]'::jsonb),
    'attempts',coalesce((select jsonb_agg(payload order by position,id)
        from public.test_attempts where user_id=p.id),'[]'::jsonb),
    'batches',coalesce((select jsonb_agg(payload order by position,id)
        from public.upload_batches where user_id=p.id),'[]'::jsonb)
  )
 ) from public.profiles p where p.id = auth.uid() and p.id = owner_id;
$$;

-- Pin the intended owner even if another tab signs in between requests.
-- The version UUID makes retries of a committed save idempotent.
create or replace function public.save_workspace(owner_id uuid, expected uuid, version_id uuid,
 student jsonb, snapshot jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare current_version uuid;
begin
 if auth.uid() is null or owner_id is distinct from auth.uid() then
   raise exception 'Account changed' using errcode='42501';
 end if;
 if version_id is null or version_id is not distinct from expected or
    jsonb_typeof(snapshot->'questions') is distinct from 'array' or
    jsonb_typeof(snapshot->'attempts') is distinct from 'array' or
    jsonb_typeof(snapshot->'batches') is distinct from 'array' then
    raise exception 'Invalid snapshot' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(owner_id::text,0));
 select revision into current_version from public.profiles where id=owner_id for update;
 if current_version=version_id then return version_id; end if;
 if current_version is distinct from expected then
   raise exception 'Newer workspace available' using errcode='40001';
 end if;
 insert into public.profiles (id, full_name, class_level, board, preferred_books, subjects, revision, workspace)
 values(owner_id, student->>'full_name',(student->>'class_level')::integer,student->>'board',
  student->'preferred_books', coalesce(snapshot->'subjects', student->'subjects', '[]'::jsonb), version_id, snapshot - array['subjects','questions','attempts','batches','curriculum'])
 on conflict (id) do update set full_name=excluded.full_name, class_level=excluded.class_level,
  board=excluded.board, preferred_books=excluded.preferred_books, subjects=excluded.subjects, revision=excluded.revision,
  workspace=excluded.workspace;

 delete from public.vault_questions t where t.user_id=owner_id
   and not exists (select 1 from jsonb_array_elements(snapshot->'questions') item where item->>'id'=t.id);
 insert into public.vault_questions as t (user_id,id,payload,position)
   select owner_id,item->>'id',item,ord from jsonb_array_elements(snapshot->'questions') with ordinality as rows(item,ord)
 on conflict (user_id,id) do update set payload=excluded.payload,position=excluded.position
   where (t.payload,t.position) is distinct from (excluded.payload,excluded.position);

 delete from public.test_attempts t where t.user_id=owner_id
   and not exists (select 1 from jsonb_array_elements(snapshot->'attempts') item where item->>'id'=t.id);
 insert into public.test_attempts as t (user_id,id,payload,position)
   select owner_id,item->>'id',item,ord from jsonb_array_elements(snapshot->'attempts') with ordinality as rows(item,ord)
 on conflict (user_id,id) do update set payload=excluded.payload,position=excluded.position
   where (t.payload,t.position) is distinct from (excluded.payload,excluded.position);

 delete from public.upload_batches t where t.user_id=owner_id
   and not exists (select 1 from jsonb_array_elements(snapshot->'batches') item where item->>'id'=t.id);
 insert into public.upload_batches as t (user_id,id,payload,position)
   select owner_id,item->>'id',item,ord from jsonb_array_elements(snapshot->'batches') with ordinality as rows(item,ord)
 on conflict (user_id,id) do update set payload=excluded.payload,position=excluded.position
   where (t.payload,t.position) is distinct from (excluded.payload,excluded.position);
 return version_id;
end;
$$;
revoke all on function public.read_workspace(uuid), public.save_workspace(uuid,uuid,uuid,jsonb,jsonb) from public,anon;
grant execute on function public.read_workspace(uuid), public.save_workspace(uuid,uuid,uuid,jsonb,jsonb) to authenticated;
commit;
