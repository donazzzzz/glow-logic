create table if not exists public.products (
  id text primary key,
  legacy_code text not null,
  brand text not null,
  name text not null,
  category text not null check (category in ('skincare', 'makeup')),
  tier text not null check (tier in ('drugstore', 'high-end')),
  routine_step text not null,
  pao_months integer check (pao_months is null or pao_months >= 0),
  ingredients_raw text not null default '',
  data_source text not null check (data_source in (
    'Open Beauty Facts (ODbL)',
    'Makeup API',
    'Official brand/manufacturer',
    'Skinsort',
    'Incidecoder',
    'Manually added'
  )),
  source_notes text,
  needs_pack_verification boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.products
  add column if not exists source_notes text;

alter table public.products
  add column if not exists needs_pack_verification boolean not null default false;

create index if not exists products_category_idx on public.products (category);
create index if not exists products_brand_idx on public.products (brand);

alter table public.products enable row level security;

drop policy if exists "Products are readable by everyone" on public.products;
create policy "Products are readable by everyone"
  on public.products
  for select
  to anon, authenticated
  using (true);

grant select on public.products to anon, authenticated;
