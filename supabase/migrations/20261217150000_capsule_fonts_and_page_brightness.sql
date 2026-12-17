-- Custom typography (font style + size) and per-page background brightness,
-- stored on the capsule like the other custom page settings so both members
-- always see the same look.

alter table public.capsules
  add column if not exists custom_page_background_brightness jsonb,
  add column if not exists custom_font_family text,
  add column if not exists custom_font_scale text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'capsules_custom_font_check'
  ) then
    alter table public.capsules
      add constraint capsules_custom_font_check
      check (
        (custom_font_family is null or custom_font_family in ('serif', 'script', 'sans'))
        and (custom_font_scale is null or custom_font_scale in ('compact', 'default', 'large'))
      );
  end if;
end $$;
