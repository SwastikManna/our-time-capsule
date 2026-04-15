alter table public.capsules
  add column if not exists custom_page_navbar_colors jsonb,
  add column if not exists custom_page_background_opacities jsonb;
