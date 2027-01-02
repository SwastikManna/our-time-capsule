-- Enforce memory ownership in the database too: a memory's creator (or a capsule admin)
-- controls the shared shell and shared photos; every member controls only their own side.
drop policy if exists "Capsule members can create events" on public.events;
create policy "Capsule members can create events"
on public.events
for insert
to authenticated
with check (
  public.is_capsule_member(capsule_id)
  and created_by = (select auth.uid())
);

drop policy if exists "Capsule members can update events" on public.events;
create policy "Memory creators and admins can update events"
on public.events
for update
to authenticated
using (
  public.is_capsule_member(capsule_id)
  and (created_by = (select auth.uid()) or public.is_capsule_admin(capsule_id))
)
with check (
  public.is_capsule_member(capsule_id)
  and (created_by = (select auth.uid()) or public.is_capsule_admin(capsule_id))
);

drop policy if exists "Capsule members can delete events" on public.events;
create policy "Memory creators and admins can delete events"
on public.events
for delete
to authenticated
using (
  public.is_capsule_member(capsule_id)
  and (created_by = (select auth.uid()) or public.is_capsule_admin(capsule_id))
);

drop policy if exists "Capsule members can create event images" on public.event_images;
create policy "Capsule members can create event images"
on public.event_images
for insert
to authenticated
with check (
  (
    perspective_id is null
    and exists (
      select 1 from public.events e
      where e.id = event_images.event_id
        and public.is_capsule_member(e.capsule_id)
        and (e.created_by = (select auth.uid()) or public.is_capsule_admin(e.capsule_id))
    )
  )
  or exists (
    select 1
    from public.event_perspectives ep
    join public.events e on e.id = ep.event_id
    where ep.id = event_images.perspective_id
      and ep.event_id = event_images.event_id
      and ep.user_id = (select auth.uid())
      and public.is_capsule_member(e.capsule_id)
  )
);

drop policy if exists "Capsule members can update event images" on public.event_images;
create policy "Memory creators, admins and side owners can update event images"
on public.event_images
for update
to authenticated
using (
  (
    perspective_id is null
    and exists (
      select 1 from public.events e
      where e.id = event_images.event_id
        and public.is_capsule_member(e.capsule_id)
        and (e.created_by = (select auth.uid()) or public.is_capsule_admin(e.capsule_id))
    )
  )
  or exists (
    select 1
    from public.event_perspectives ep
    join public.events e on e.id = ep.event_id
    where ep.id = event_images.perspective_id
      and ep.event_id = event_images.event_id
      and ep.user_id = (select auth.uid())
      and public.is_capsule_member(e.capsule_id)
  )
)
with check (
  (
    perspective_id is null
    and exists (
      select 1 from public.events e
      where e.id = event_images.event_id
        and public.is_capsule_member(e.capsule_id)
        and (e.created_by = (select auth.uid()) or public.is_capsule_admin(e.capsule_id))
    )
  )
  or exists (
    select 1
    from public.event_perspectives ep
    join public.events e on e.id = ep.event_id
    where ep.id = event_images.perspective_id
      and ep.event_id = event_images.event_id
      and ep.user_id = (select auth.uid())
      and public.is_capsule_member(e.capsule_id)
  )
);

drop policy if exists "Capsule members can delete event images" on public.event_images;
create policy "Memory creators, admins and side owners can delete event images"
on public.event_images
for delete
to authenticated
using (
  (
    perspective_id is null
    and exists (
      select 1 from public.events e
      where e.id = event_images.event_id
        and public.is_capsule_member(e.capsule_id)
        and (e.created_by = (select auth.uid()) or public.is_capsule_admin(e.capsule_id))
    )
  )
  or exists (
    select 1
    from public.event_perspectives ep
    join public.events e on e.id = ep.event_id
    where ep.id = event_images.perspective_id
      and ep.event_id = event_images.event_id
      and ep.user_id = (select auth.uid())
      and public.is_capsule_member(e.capsule_id)
  )
);
