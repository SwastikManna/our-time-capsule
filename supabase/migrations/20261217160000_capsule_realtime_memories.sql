-- Live memories: publish events and their images to Realtime so both capsule
-- members see new/edited/deleted memories without refreshing. Full replica
-- identity makes sure DELETE (and UPDATE) events carry the capsule_id /
-- event_id needed for filtered subscriptions and RLS checks.

do $$
begin
  alter publication supabase_realtime add table public.events;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.event_images;
exception
  when duplicate_object then null;
end $$;

alter table public.events replica identity full;
alter table public.event_images replica identity full;
