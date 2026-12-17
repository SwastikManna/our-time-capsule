-- Shared capsule theme: the chosen mood (prebuilt or 'custom') lives on the
-- capsule itself so both members always see the same look, and realtime
-- pushes changes to the other member's screen without a reload.

alter table public.capsules
  add column if not exists theme_mood text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'capsules_theme_mood_check'
  ) then
    alter table public.capsules
      add constraint capsules_theme_mood_check
      check (
        theme_mood is null
        or theme_mood in (
          'soft-love',
          'azure-skies',
          'golden-memories',
          'night-nostalgia',
          'crimson-velvet',
          'custom'
        )
      );
  end if;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.capsules;
exception
  when duplicate_object then null;
end $$;
