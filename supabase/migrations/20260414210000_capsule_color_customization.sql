alter table public.capsules
  add column if not exists custom_navbar_color text,
  add column if not exists custom_background_color text,
  add column if not exists custom_text_color text,
  add column if not exists custom_background_opacity numeric;

alter table public.capsules
  drop constraint if exists capsules_custom_background_opacity_check;

alter table public.capsules
  add constraint capsules_custom_background_opacity_check
  check (
    custom_background_opacity is null
    or (custom_background_opacity >= 0 and custom_background_opacity <= 1)
  );
