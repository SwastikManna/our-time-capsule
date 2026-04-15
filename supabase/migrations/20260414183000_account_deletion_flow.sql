create or replace function public.delete_current_user_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  owned_capsule record;
  replacement_owner uuid;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  for owned_capsule in
    select cm.capsule_id
    from public.capsule_members cm
    where cm.user_id = auth.uid()
      and cm.role = 'owner'
  loop
    select cm.user_id
    into replacement_owner
    from public.capsule_members cm
    where cm.capsule_id = owned_capsule.capsule_id
      and cm.user_id <> auth.uid()
    order by cm.joined_at asc
    limit 1;

    if replacement_owner is not null then
      update public.capsule_members
      set role = 'owner'
      where capsule_id = owned_capsule.capsule_id
        and user_id = replacement_owner;
    else
      delete from public.capsules
      where id = owned_capsule.capsule_id;
    end if;

    replacement_owner := null;
  end loop;

  delete from auth.users
  where id = auth.uid();
end;
$$;
