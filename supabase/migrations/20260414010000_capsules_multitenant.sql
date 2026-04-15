create extension if not exists pgcrypto;

do $$
begin
  if not exists (
    select 1 from pg_type where typname = 'capsule_type'
  ) then
    create type public.capsule_type as enum ('couple', 'group');
  end if;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.capsules (
  id uuid not null default gen_random_uuid() primary key,
  name text not null,
  type public.capsule_type not null default 'couple',
  invite_code text not null unique,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists public.capsule_members (
  id uuid not null default gen_random_uuid() primary key,
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member',
  joined_at timestamp with time zone not null default now(),
  unique (capsule_id, user_id)
);

alter table public.events
  add column if not exists capsule_id uuid references public.capsules(id) on delete cascade;

create or replace function public.generate_capsule_invite_code()
returns text
language plpgsql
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

alter table public.capsules
  alter column invite_code set default public.generate_capsule_invite_code();

create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql set search_path = public;

drop trigger if exists update_capsules_updated_at on public.capsules;
create trigger update_capsules_updated_at
before update on public.capsules
for each row execute function public.update_updated_at_column();

drop trigger if exists update_profiles_updated_at on public.profiles;
create trigger update_profiles_updated_at
before update on public.profiles
for each row execute function public.update_updated_at_column();

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do update
  set email = excluded.email,
      display_name = coalesce(public.profiles.display_name, excluded.display_name),
      updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
after insert on auth.users
for each row execute procedure public.handle_new_user_profile();

insert into public.profiles (id, email, display_name)
select
  u.id,
  lower(u.email),
  coalesce(u.raw_user_meta_data ->> 'display_name', split_part(lower(u.email), '@', 1))
from auth.users u
where u.email is not null
on conflict (id) do update
set email = excluded.email;

with legacy_capsule as (
  insert into public.capsules (name, type, invite_code, created_by)
  select
    'Our First Capsule',
    'couple'::public.capsule_type,
    public.generate_capsule_invite_code(),
    (
      select p.id
      from public.profiles p
      where exists (
        select 1
        from public.allowed_users au
        where lower(au.email) = lower(p.email)
      )
      order by p.created_at
      limit 1
    )
  where exists (select 1 from public.events where capsule_id is null)
  returning id
)
update public.events
set capsule_id = legacy_capsule.id
from legacy_capsule
where public.events.capsule_id is null;

insert into public.capsule_members (capsule_id, user_id, role)
select
  c.id,
  p.id,
  case
    when row_number() over (partition by c.id order by p.created_at, p.email) = 1 then 'owner'
    else 'member'
  end
from public.capsules c
join public.profiles p
  on exists (
    select 1
    from public.allowed_users au
    where lower(au.email) = lower(p.email)
  )
where c.name = 'Our First Capsule'
on conflict (capsule_id, user_id) do nothing;

alter table public.events
  alter column capsule_id set not null;

create or replace function public.is_capsule_member(target_capsule_id uuid)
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
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_capsule_owner(target_capsule_id uuid)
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
      and user_id = auth.uid()
      and role = 'owner'
  );
$$;

create or replace function public.join_capsule_by_code(invite_code_input text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_capsule public.capsules%rowtype;
  member_count integer;
begin
  select *
  into target_capsule
  from public.capsules
  where invite_code = upper(trim(invite_code_input));

  if target_capsule.id is null then
    raise exception 'Invalid invite code';
  end if;

  if exists (
    select 1
    from public.capsule_members
    where capsule_id = target_capsule.id
      and user_id = auth.uid()
  ) then
    return target_capsule.id;
  end if;

  select count(*)
  into member_count
  from public.capsule_members
  where capsule_id = target_capsule.id;

  if target_capsule.type = 'couple' and member_count >= 2 then
    raise exception 'This couple capsule already has two members';
  end if;

  insert into public.capsule_members (capsule_id, user_id, role)
  values (target_capsule.id, auth.uid(), 'member')
  on conflict (capsule_id, user_id) do nothing;

  return target_capsule.id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.capsules enable row level security;
alter table public.capsule_members enable row level security;

drop policy if exists "Approved users can see own allowlist entry" on public.allowed_users;
drop policy if exists "Approved users can view events" on public.events;
drop policy if exists "Approved users can create events" on public.events;
drop policy if exists "Approved users can update events" on public.events;
drop policy if exists "Approved users can delete events" on public.events;
drop policy if exists "Approved users can view event images" on public.event_images;
drop policy if exists "Approved users can create event images" on public.event_images;
drop policy if exists "Approved users can update event images" on public.event_images;
drop policy if exists "Approved users can delete event images" on public.event_images;
drop policy if exists "Approved users can view event-images storage" on storage.objects;
drop policy if exists "Approved users can upload event-images storage" on storage.objects;
drop policy if exists "Approved users can update event-images storage" on storage.objects;
drop policy if exists "Approved users can delete event-images storage" on storage.objects;

create policy "Users can view own profile"
on public.profiles
for select
to authenticated
using (id = auth.uid());

create policy "Users can insert own profile"
on public.profiles
for insert
to authenticated
with check (id = auth.uid());

create policy "Users can update own profile"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "Members can view their capsules"
on public.capsules
for select
to authenticated
using (
  public.is_capsule_member(id)
  or created_by = auth.uid()
);

create policy "Authenticated users can create capsules"
on public.capsules
for insert
to authenticated
with check (created_by = auth.uid());

create policy "Owners can update capsules"
on public.capsules
for update
to authenticated
using (public.is_capsule_owner(id))
with check (public.is_capsule_owner(id));

create policy "Owners can delete capsules"
on public.capsules
for delete
to authenticated
using (public.is_capsule_owner(id));

create policy "Members can view members of same capsule"
on public.capsule_members
for select
to authenticated
using (public.is_capsule_member(capsule_id));

create policy "Users can create own owner membership"
on public.capsule_members
for insert
to authenticated
with check (
  user_id = auth.uid()
  and (
    role = 'owner'
    or public.is_capsule_member(capsule_id)
  )
);

create policy "Users can leave own membership"
on public.capsule_members
for delete
to authenticated
using (
  user_id = auth.uid()
  or public.is_capsule_owner(capsule_id)
);

create policy "Capsule members can view events"
on public.events
for select
to authenticated
using (public.is_capsule_member(capsule_id));

create policy "Capsule members can create events"
on public.events
for insert
to authenticated
with check (public.is_capsule_member(capsule_id));

create policy "Capsule members can update events"
on public.events
for update
to authenticated
using (public.is_capsule_member(capsule_id))
with check (public.is_capsule_member(capsule_id));

create policy "Capsule members can delete events"
on public.events
for delete
to authenticated
using (public.is_capsule_member(capsule_id));

create policy "Capsule members can view event images"
on public.event_images
for select
to authenticated
using (
  exists (
    select 1
    from public.events e
    where e.id = event_images.event_id
      and public.is_capsule_member(e.capsule_id)
  )
);

create policy "Capsule members can create event images"
on public.event_images
for insert
to authenticated
with check (
  exists (
    select 1
    from public.events e
    where e.id = event_images.event_id
      and public.is_capsule_member(e.capsule_id)
  )
);

create policy "Capsule members can update event images"
on public.event_images
for update
to authenticated
using (
  exists (
    select 1
    from public.events e
    where e.id = event_images.event_id
      and public.is_capsule_member(e.capsule_id)
  )
)
with check (
  exists (
    select 1
    from public.events e
    where e.id = event_images.event_id
      and public.is_capsule_member(e.capsule_id)
  )
);

create policy "Capsule members can delete event images"
on public.event_images
for delete
to authenticated
using (
  exists (
    select 1
    from public.events e
    where e.id = event_images.event_id
      and public.is_capsule_member(e.capsule_id)
  )
);

create policy "Authenticated users can read event-images storage"
on storage.objects
for select
to authenticated
using (bucket_id = 'event-images');

create policy "Authenticated users can upload event-images storage"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'event-images');

create policy "Authenticated users can update event-images storage"
on storage.objects
for update
to authenticated
using (bucket_id = 'event-images')
with check (bucket_id = 'event-images');

create policy "Authenticated users can delete event-images storage"
on storage.objects
for delete
to authenticated
using (bucket_id = 'event-images');
