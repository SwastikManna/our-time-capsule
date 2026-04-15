alter table public.capsules
  add column if not exists hero_image_url text,
  add column if not exists hero_image_path text;
