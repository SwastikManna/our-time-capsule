-- Admin role for capsules.
-- An admin can rename the capsule and change how it looks (hero, colours, page backgrounds).
-- Only the owner can still: change roles, remove members, change invite access/code, or delete the capsule.
-- capsule_members.role is a plain text column, so 'admin' needs no schema change.

-- 1. Helper: owner or admin of a capsule
create or replace function public.is_capsule_admin(target_capsule_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.capsule_members
    where capsule_id = target_capsule_id
      and user_id = (select auth.uid())
      and role in ('owner', 'admin')
  );
$$;

revoke execute on function public.is_capsule_admin(uuid) from public, anon;
grant execute on function public.is_capsule_admin(uuid) to authenticated;

-- 2. Admins may update their capsule row (name and look) ...
drop policy if exists "Owners can update capsules" on public.capsules;
drop policy if exists "Owners and admins can update capsules" on public.capsules;
create policy "Owners and admins can update capsules" on public.capsules
for update to authenticated
using (public.is_capsule_admin(id))
with check (public.is_capsule_admin(id));

-- ... but only the owner may touch the sensitive columns.
create or replace function public.protect_capsule_owner_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Backend jobs (no signed-in user) and owners are unrestricted.
  if (select auth.uid()) is null or public.is_capsule_owner(old.id) then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.type is distinct from old.type
     or new.created_by is distinct from old.created_by
     or new.invite_code is distinct from old.invite_code
     or new.allow_member_invites is distinct from old.allow_member_invites then
    raise exception 'Only the capsule owner can change this';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_capsule_owner_fields on public.capsules;
create trigger protect_capsule_owner_fields
before update on public.capsules
for each row execute function public.protect_capsule_owner_fields();

-- 3. Only the owner can switch a member between member and admin
drop policy if exists "Owners can change member roles" on public.capsule_members;
create policy "Owners can change member roles" on public.capsule_members
for update to authenticated
using (
  public.is_capsule_owner(capsule_id)
  and role <> 'owner'
  and user_id <> (select auth.uid())
)
with check (
  public.is_capsule_owner(capsule_id)
  and role in ('member', 'admin')
);

-- Only the role may change: never move a membership to another capsule or person.
create or replace function public.capsule_members_role_only()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
     or new.capsule_id is distinct from old.capsule_id
     or new.user_id is distinct from old.user_id then
    raise exception 'Only the role of a membership can be changed';
  end if;
  return new;
end;
$$;

drop trigger if exists capsule_members_role_only on public.capsule_members;
create trigger capsule_members_role_only
before update on public.capsule_members
for each row execute function public.capsule_members_role_only();

-- 4. Admins can upload and replace page backgrounds, same as owners
drop policy if exists "Write own avatar or owned capsule background" on storage.objects;
create policy "Write own avatar or owned capsule background" on storage.objects
for insert to authenticated
with check (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role in ('owner', 'admin')))));

drop policy if exists "Update own avatar or owned capsule background" on storage.objects;
create policy "Update own avatar or owned capsule background" on storage.objects
for update to authenticated
using (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role in ('owner', 'admin')))))
with check (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role in ('owner', 'admin')))));

drop policy if exists "Delete own avatar or owned capsule background" on storage.objects;
create policy "Delete own avatar or owned capsule background" on storage.objects
for delete to authenticated
using (bucket_id = 'event-images' and (
  ((storage.foldername(name))[1] = 'profile-images' and (storage.foldername(name))[2] = (select auth.uid())::text)
  or ((storage.foldername(name))[1] = 'capsule-page-bg' and exists (
    select 1 from public.capsule_members m
    where m.capsule_id::text = (storage.foldername(name))[2] and m.user_id = (select auth.uid()) and m.role in ('owner', 'admin')))));
