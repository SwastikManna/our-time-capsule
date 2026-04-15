alter table public.capsules
  add column if not exists custom_hero_brightness numeric,
  add column if not exists custom_hero_overlay_opacity numeric,
  add column if not exists custom_hero_title_color text;

alter table public.capsules
  drop constraint if exists capsules_custom_hero_brightness_check;

alter table public.capsules
  add constraint capsules_custom_hero_brightness_check
  check (
    custom_hero_brightness is null
    or (custom_hero_brightness >= 0.4 and custom_hero_brightness <= 1.8)
  );

alter table public.capsules
  drop constraint if exists capsules_custom_hero_overlay_opacity_check;

alter table public.capsules
  add constraint capsules_custom_hero_overlay_opacity_check
  check (
    custom_hero_overlay_opacity is null
    or (custom_hero_overlay_opacity >= 0 and custom_hero_overlay_opacity <= 1)
  );
