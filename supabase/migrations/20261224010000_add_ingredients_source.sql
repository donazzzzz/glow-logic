alter table public.products
  add column if not exists ingredients_source text;

update public.products
set ingredients_source = data_source
where ingredients_source is null;

alter table public.products
  alter column ingredients_source set not null;

alter table public.products
  add constraint products_ingredients_source_check
  check (ingredients_source in (
    'Open Beauty Facts (ODbL)',
    'Makeup API',
    'Official brand/manufacturer',
    'Skinsort',
    'Incidecoder',
    'Manually added'
  ));
