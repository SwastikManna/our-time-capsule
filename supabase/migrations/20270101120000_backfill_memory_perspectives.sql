-- Give memories created before perspectives a credited creator and seed their side
-- from the old description and cover emotion, so nothing reads as "pending" unexpectedly.
update public.events e
set created_by = (
  select cm.user_id
  from public.capsule_members cm
  where cm.capsule_id = e.capsule_id
  order by
    case cm.role when 'owner' then 0 when 'admin' then 1 else 2 end,
    cm.joined_at
  limit 1
)
where e.created_by is null;

insert into public.event_perspectives (event_id, user_id, emotion, story)
select
  e.id,
  e.created_by,
  (
    select ei.emotion
    from public.event_images ei
    where ei.event_id = e.id
    order by ei.sort_order asc, ei.created_at asc
    limit 1
  ),
  e.description
from public.events e
where e.created_by is not null
  and not exists (
    select 1 from public.event_perspectives ep where ep.event_id = e.id
  );
