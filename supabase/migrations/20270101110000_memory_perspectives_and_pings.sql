-- Every member can write their own side of a memory, and gets pinged when someone adds one.
alter table public.events
  add column if not exists created_by uuid references public.profiles(id) on delete set null;

create table if not exists public.event_perspectives (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emotion text,
  story text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create index if not exists event_perspectives_event_id_idx on public.event_perspectives (event_id);

alter table public.event_images
  add column if not exists perspective_id uuid references public.event_perspectives(id) on delete cascade;

create index if not exists event_images_perspective_id_idx on public.event_images (perspective_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  type text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_id_idx on public.notifications (user_id, created_at desc);

alter table public.event_perspectives enable row level security;
alter table public.notifications enable row level security;

drop policy if exists "Capsule members can read perspectives" on public.event_perspectives;
create policy "Capsule members can read perspectives"
on public.event_perspectives
for select
to authenticated
using (
  exists (
    select 1 from public.events e
    where e.id = event_perspectives.event_id
      and public.is_capsule_member(e.capsule_id)
  )
);

drop policy if exists "Members can write own perspective" on public.event_perspectives;
create policy "Members can write own perspective"
on public.event_perspectives
for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.events e
    where e.id = event_perspectives.event_id
      and public.is_capsule_member(e.capsule_id)
  )
);

drop policy if exists "Members can update own perspective" on public.event_perspectives;
create policy "Members can update own perspective"
on public.event_perspectives
for update
to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.events e
    where e.id = event_perspectives.event_id
      and public.is_capsule_member(e.capsule_id)
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.events e
    where e.id = event_perspectives.event_id
      and public.is_capsule_member(e.capsule_id)
  )
);

drop policy if exists "Members can delete own perspective" on public.event_perspectives;
create policy "Members can delete own perspective"
on public.event_perspectives
for delete
to authenticated
using (user_id = auth.uid());

drop policy if exists "Users read own notifications" on public.notifications;
create policy "Users read own notifications"
on public.notifications
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "Users mark own notifications read" on public.notifications;
create policy "Users mark own notifications read"
on public.notifications
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists "Members can ping capsule members" on public.notifications;
create policy "Members can ping capsule members"
on public.notifications
for insert
to authenticated
with check (
  actor_id = auth.uid()
  and actor_id <> user_id
  and public.is_capsule_member(capsule_id)
  and exists (
    select 1 from public.capsule_members cm
    where cm.capsule_id = notifications.capsule_id
      and cm.user_id = notifications.user_id
  )
);

-- Keep everyone's voices and pings live.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'event_perspectives'
  ) then
    alter publication supabase_realtime add table public.event_perspectives;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

alter table public.event_perspectives replica identity full;
alter table public.notifications replica identity full;
