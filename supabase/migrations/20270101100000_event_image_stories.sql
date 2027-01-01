-- Per-photo story details: every picture in a memory can carry a short caption and an emotion.
alter table public.event_images add column if not exists caption text;
alter table public.event_images add column if not exists emotion text;
alter table public.event_images add column if not exists sort_order integer not null default 0;

-- Keep the existing photo sequence: order each event's photos by when they were added.
with ordered as (
  select id, (row_number() over (partition by event_id order by created_at, id) - 1)::integer as pos
  from public.event_images
)
update public.event_images ei
set sort_order = ordered.pos
from ordered
where ei.id = ordered.id;
