alter table public.capsules
  add column if not exists custom_navbar_text_color text,
  add column if not exists custom_page_navbar_text_colors jsonb,
  add column if not exists custom_hero_mist_opacity double precision;
