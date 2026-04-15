alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists full_name text,
  add column if not exists username text unique,
  add column if not exists date_of_birth date,
  add column if not exists bio text,
  add column if not exists phone text;

alter table public.capsules
  add column if not exists cover_image_url text,
  add column if not exists last_activity_at timestamp with time zone default now();

