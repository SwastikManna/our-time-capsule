alter table public.capsules
  add column if not exists custom_page_backgrounds jsonb,
  add column if not exists custom_page_text_colors jsonb,
  add column if not exists custom_themes jsonb,
  add column if not exists active_custom_theme_name text;
