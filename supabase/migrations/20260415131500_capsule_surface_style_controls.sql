alter table public.capsules
  add column if not exists custom_page_surface_colors jsonb,
  add column if not exists custom_page_surface_opacities jsonb;

