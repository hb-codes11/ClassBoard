-- Migration 050: Add Universal Human Values & Professional Ethics (UHVPE) across all active sections
begin;

insert into public.subjects (class_id, slug, name, short_name, display_order, is_active)
select
  c.id,
  'universal-human-values-professional-ethics',
  'Universal Human Values & Professional Ethics',
  'UHVPE',
  8,
  true
from public.classes c
where c.code in ('INTEL-1', 'INTEL-2', 'IBM-1', 'IBM-2', 'IBM-3', 'IBM-4')
  and c.is_active = true
on conflict (class_id, slug) do update
set
  name = excluded.name,
  short_name = excluded.short_name,
  display_order = excluded.display_order,
  is_active = true;

notify pgrst, 'reload schema';

commit;
