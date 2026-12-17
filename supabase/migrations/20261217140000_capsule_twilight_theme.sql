-- Twilight Reverie becomes the couple default preset (the original sunset
-- artwork), alongside Rose Glow and the renamed presets. Existing capsules
-- with no shared mood yet keep the look they already had: Twilight Reverie
-- for couples, Azure Skies for groups.

alter table public.capsules
  drop constraint if exists capsules_theme_mood_check;

alter table public.capsules
  add constraint capsules_theme_mood_check
  check (
    theme_mood is null
    or theme_mood in (
      'twilight-reverie',
      'soft-love',
      'azure-skies',
      'golden-memories',
      'night-nostalgia',
      'crimson-velvet',
      'custom'
    )
  );

update public.capsules
set theme_mood = case when type = 'group' then 'azure-skies' else 'twilight-reverie' end
where theme_mood is null;
