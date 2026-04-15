alter table public.capsules
  add column if not exists allow_member_invites boolean not null default false;

drop policy if exists "Users can view own profile" on public.profiles;

create policy "Users can view relevant profiles"
on public.profiles
for select
to authenticated
using (
  id = auth.uid()
  or exists (
    select 1
    from public.capsule_members self_membership
    join public.capsule_members other_membership
      on self_membership.capsule_id = other_membership.capsule_id
    where self_membership.user_id = auth.uid()
      and other_membership.user_id = profiles.id
  )
);
