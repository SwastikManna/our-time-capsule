alter table public.capsules
  add column if not exists custom_page_background_images jsonb,
  add column if not exists custom_page_background_image_paths jsonb;
