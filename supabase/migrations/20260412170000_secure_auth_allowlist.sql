create table if not exists public.allowed_users (
  id uuid not null default gen_random_uuid() primary key,
  email text not null unique,
  created_at timestamp with time zone not null default now()
);

alter table public.allowed_users enable row level security;

create or replace function public.is_allowed_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.allowed_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

drop policy if exists "Anyone can view events" on public.events;
drop policy if exists "Anyone can create events" on public.events;
drop policy if exists "Anyone can update events" on public.events;
drop policy if exists "Anyone can delete events" on public.events;

drop policy if exists "Anyone can view event images" on public.event_images;
drop policy if exists "Anyone can create event images" on public.event_images;
drop policy if exists "Anyone can delete event images" on public.event_images;

drop policy if exists "Anyone can view event images storage" on storage.objects;
drop policy if exists "Anyone can upload event images" on storage.objects;
drop policy if exists "Anyone can delete event images" on storage.objects;

create policy "Approved users can see own allowlist entry"
on public.allowed_users
for select
to authenticated
using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

create policy "Approved users can view events"
on public.events
for select
to authenticated
using (public.is_allowed_user());

create policy "Approved users can create events"
on public.events
for insert
to authenticated
with check (public.is_allowed_user());

create policy "Approved users can update events"
on public.events
for update
to authenticated
using (public.is_allowed_user())
with check (public.is_allowed_user());

create policy "Approved users can delete events"
on public.events
for delete
to authenticated
using (public.is_allowed_user());

create policy "Approved users can view event images"
on public.event_images
for select
to authenticated
using (public.is_allowed_user());

create policy "Approved users can create event images"
on public.event_images
for insert
to authenticated
with check (public.is_allowed_user());

create policy "Approved users can update event images"
on public.event_images
for update
to authenticated
using (public.is_allowed_user())
with check (public.is_allowed_user());

create policy "Approved users can delete event images"
on public.event_images
for delete
to authenticated
using (public.is_allowed_user());

create policy "Approved users can view event-images storage"
on storage.objects
for select
to authenticated
using (bucket_id = 'event-images' and public.is_allowed_user());

create policy "Approved users can upload event-images storage"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'event-images' and public.is_allowed_user());

create policy "Approved users can update event-images storage"
on storage.objects
for update
to authenticated
using (bucket_id = 'event-images' and public.is_allowed_user())
with check (bucket_id = 'event-images' and public.is_allowed_user());

create policy "Approved users can delete event-images storage"
on storage.objects
for delete
to authenticated
using (bucket_id = 'event-images' and public.is_allowed_user());
