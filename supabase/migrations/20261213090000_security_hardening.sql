-- Security hardening: private photo storage, scoped storage policies, owner-claim fix,
-- invite-code throttling, function privileges, indexes, and RLS performance.

-- 1. Private bucket for memory photos ------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memory-photos', 'memory-photos', false, 20971520,
  array['image/jpeg','image/png','image/webp','image/gif','image/heic','image/heif','image/avif'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- The public bucket now only holds avatars and page backgrounds: cap size and allowed types.
update storage.buckets
set file_size_limit = 10485760,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif']
where id = 'event-images';

drop policy if exists "Authenticated users can read event-images storage" on storage.objects;
drop policy if exists "Authenticated users can upload event-images storage" on storage.objects;
drop policy if exists "Authenticated users can update event-images storage" on storage.objects;
drop policy if exists "Authenticated users can delete event-images storage" on storage.objects;

create policy "Capsule members can read memory photos" on storage.objects
for select to authenticated
using (bucket_id = 'memory-photos' and exists (
  select 1 from public.events e
  where e.id::text = (storage.foldername(name))[1] and public.is_capsule_member(e.capsule_id)));

create policy "Capsule members can upload memory photos" on storage.objects
for insert to authenticated
with check (bucket_id = 'memory-photos' and exists (
  select 1 from public.events e
  where e.id::text = (storage.foldername(name))[1] and public.is_capsule_member(e.capsule_id)));

create policy "Capsule members can update memory photos" on storage.objects
for update to authenticated
using (bucket_id = 'memory-photos' and exists (
  select 1 from public.events e
  where e.id::text = (storage.foldername(name))[1] and public.is_capsule_member(e.capsule_id)))
with check (bucket_id = 'memory-photos' and exists (
  select 1 from public.events e
  where e.id::text = (storage.foldername(name))[1] and public.is_capsule_member(e.capsule_id)));

create policy "Capsule members can delete memory photos" on storage.objects
for delete to authenticated
using (bucket_id = 'memory-photos' and exists (
  select 1 from public.events e
  where e.id::text = (storage.foldername(name))[1] and public.is_capsule_member(e.capsule_id)));

create policy "Read public app images" on storage.objects
for select to authenticated
using (bucket_id = 'event-images' and (storage.foldername(name))[1] in ('profile-images', 'capsule-page-bg'));

create policy "Write own avatar or owned capsule background" on storage.objects
for insert to authenticated
with check (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role = 'owner'))));

create policy "Update own avatar or owned capsule background" on storage.objects
for update to authenticated
using (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role = 'owner'))))
with check (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role = 'owner'))));

create policy "Delete own avatar or owned capsule background" on storage.objects
for delete to authenticated
using (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role = 'owner'))));

-- 2. Only a capsule's creator can claim its first owner membership --------------------------
create or replace function public.can_claim_capsule_ownership(target_capsule_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.capsules c
    where c.id = target_capsule_id and c.created_by = (select auth.uid())
  ) and not exists (
    select 1 from public.capsule_members m where m.capsule_id = target_capsule_id
  );
$$;

drop policy if exists "Users can create own owner membership" on public.capsule_members;
create policy "Creators can claim first ownership" on public.capsule_members
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and role = 'owner'
  and public.can_claim_capsule_ownership(capsule_id)
);

-- 3. Invite codes: throttle guessing and serialize joins -------------------------------------
create table if not exists public.capsule_join_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index if not exists capsule_join_attempts_user_time_idx
  on public.capsule_join_attempts (user_id, attempted_at desc);
create index if not exists capsule_join_attempts_time_idx
  on public.capsule_join_attempts (attempted_at);
alter table public.capsule_join_attempts enable row level security;
create policy "No direct access to join attempts" on public.capsule_join_attempts
for all to anon, authenticated using (false) with check (false);

create or replace function public.join_capsule_by_code(invite_code_input text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  caller uuid := auth.uid();
  target_capsule public.capsules%rowtype;
  member_count integer;
  recent_attempts integer;
begin
  if caller is null then
    raise exception 'You must be signed in';
  end if;

  delete from public.capsule_join_attempts where attempted_at < now() - interval '1 day';

  select count(*) into recent_attempts
  from public.capsule_join_attempts
  where user_id = caller and attempted_at > now() - interval '15 minutes';

  if recent_attempts >= 10 then
    raise exception 'Too many attempts. Please wait a few minutes and try again.';
  end if;

  insert into public.capsule_join_attempts (user_id) values (caller);

  select * into target_capsule
  from public.capsules
  where invite_code = upper(trim(invite_code_input))
  for update;

  -- Return null (not an exception) so the recorded attempt is kept.
  if target_capsule.id is null then
    return null;
  end if;

  if exists (
    select 1 from public.capsule_members
    where capsule_id = target_capsule.id and user_id = caller
  ) then
    return target_capsule.id;
  end if;

  select count(*) into member_count
  from public.capsule_members
  where capsule_id = target_capsule.id;

  if target_capsule.type = 'couple' and member_count >= 2 then
    raise exception 'This couple capsule already has two members';
  end if;

  insert into public.capsule_members (capsule_id, user_id, role)
  values (target_capsule.id, caller, 'member')
  on conflict (capsule_id, user_id) do nothing;

  return target_capsule.id;
end;
$$;

create or replace function public.generate_capsule_invite_code()
returns text
language plpgsql
set search_path = public, extensions
as $$
declare
  candidate text;
begin
  loop
    candidate := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
    exit when not exists (
      select 1 from public.capsules where invite_code = candidate
    );
  end loop;
  return candidate;
end;
$$;

-- 4. Function privileges: nothing here should be callable while signed out ---------------------
revoke execute on function public.join_capsule_by_code(text) from public, anon;
grant execute on function public.join_capsule_by_code(text) to authenticated;
revoke execute on function public.delete_current_user_account() from public, anon;
grant execute on function public.delete_current_user_account() to authenticated;
revoke execute on function public.is_capsule_member(uuid) from public, anon;
grant execute on function public.is_capsule_member(uuid) to authenticated;
revoke execute on function public.is_capsule_owner(uuid) from public, anon;
grant execute on function public.is_capsule_owner(uuid) to authenticated;
revoke execute on function public.can_claim_capsule_ownership(uuid) from public, anon;
grant execute on function public.can_claim_capsule_ownership(uuid) to authenticated;

-- Trigger-only and legacy helpers do not need to be callable by API roles at all.
do $$
declare
  fn regprocedure;
begin
  for fn in
    select p.oid::regprocedure
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('handle_new_user_profile', 'is_allowed_user')
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
  end loop;
end $$;

-- 5. Missing indexes on foreign keys --------------------------------------------------------
create index if not exists capsule_members_user_id_idx on public.capsule_members (user_id);
create index if not exists capsules_created_by_idx on public.capsules (created_by);
create index if not exists events_capsule_id_idx on public.events (capsule_id);
create index if not exists event_images_event_id_idx on public.event_images (event_id);

-- 6. Evaluate auth.uid() once per query instead of once per row -----------------------------
drop policy if exists "Authenticated users can create capsules" on public.capsules;
create policy "Authenticated users can create capsules" on public.capsules
for insert to authenticated with check (created_by = (select auth.uid()));

drop policy if exists "Members can view their capsules" on public.capsules;
create policy "Members can view their capsules" on public.capsules
for select to authenticated
using (public.is_capsule_member(id) or created_by = (select auth.uid()));

drop policy if exists "Users can leave own membership" on public.capsule_members;
create policy "Users can leave own membership" on public.capsule_members
for delete to authenticated
using (user_id = (select auth.uid()) or public.is_capsule_owner(capsule_id));

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
for insert to authenticated with check (id = (select auth.uid()));

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "Users can view relevant profiles" on public.profiles;
create policy "Users can view relevant profiles" on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or exists (
    select 1
    from public.capsule_members self_membership
    join public.capsule_members other_membership
      on self_membership.capsule_id = other_membership.capsule_id
    where self_membership.user_id = (select auth.uid())
      and other_membership.user_id = profiles.id
  )
);
