-- Whole-memory deletes remove the event row before cleaning up its photo files, so the
-- storage delete policy can no longer look the capsule up through the event. A short-lived
-- cleanup marker (created only by the memory's creator or a capsule admin while the event
-- still exists) lets that same manager finish removing the files.
create table if not exists public.memory_photo_cleanup (
  event_id uuid primary key,
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  requested_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.memory_photo_cleanup enable row level security;

drop policy if exists "Requesters can read their cleanup markers" on public.memory_photo_cleanup;
create policy "Requesters can read their cleanup markers"
on public.memory_photo_cleanup
for select
to authenticated
using (requested_by = (select auth.uid()));

drop policy if exists "Memory creators and admins can request cleanup" on public.memory_photo_cleanup;
create policy "Memory creators and admins can request cleanup"
on public.memory_photo_cleanup
for insert
to authenticated
with check (
  requested_by = (select auth.uid())
  and exists (
    select 1 from public.events e
    where e.id = memory_photo_cleanup.event_id
      and e.capsule_id = memory_photo_cleanup.capsule_id
      and public.is_capsule_member(e.capsule_id)
      and (e.created_by = (select auth.uid()) or public.is_capsule_admin(e.capsule_id))
  )
);

drop policy if exists "Requesters can refresh their cleanup markers" on public.memory_photo_cleanup;
create policy "Requesters can refresh their cleanup markers"
on public.memory_photo_cleanup
for update
to authenticated
using (requested_by = (select auth.uid()))
with check (requested_by = (select auth.uid()));

drop policy if exists "Requesters can clear their cleanup markers" on public.memory_photo_cleanup;
create policy "Requesters can clear their cleanup markers"
on public.memory_photo_cleanup
for delete
to authenticated
using (requested_by = (select auth.uid()));

-- Storage checks SELECT visibility before deleting, so let the cleanup requester keep
-- seeing the filenames of a deleted memory until their manager finishes the cleanup.
drop policy if exists "Cleanup requesters can read memory photos" on storage.objects;
create policy "Cleanup requesters can read memory photos"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'memory-photos'
  and exists (
    select 1 from public.memory_photo_cleanup c
    where c.event_id::text = (storage.foldername(storage.objects.name))[1]
      and c.requested_by = (select auth.uid())
  )
);

-- Memory photos may be removed by the memory's creator/admin, by the member who uploaded
-- the file (their own side's photos), or by a manager finishing a whole-memory delete.
drop policy if exists "Capsule members can delete memory photos" on storage.objects;
create policy "Memory managers and photo owners can delete memory photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'memory-photos'
  and (
    exists (
      select 1 from public.events e
      where e.id::text = (storage.foldername(storage.objects.name))[1]
        and public.is_capsule_member(e.capsule_id)
        and (
          e.created_by = (select auth.uid())
          or public.is_capsule_admin(e.capsule_id)
          or storage.objects.owner_id = (select auth.uid())::text
        )
    )
    or exists (
      select 1 from public.memory_photo_cleanup c
      where c.event_id::text = (storage.foldername(storage.objects.name))[1]
        and c.requested_by = (select auth.uid())
    )
  )
);
