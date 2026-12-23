create table if not exists public.shelf_items (
  id text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  product jsonb not null,
  added_at timestamptz not null default now(),
  notes text,
  primary key (user_id, id)
);

create index if not exists shelf_items_user_added_idx
  on public.shelf_items (user_id, added_at);

alter table public.shelf_items enable row level security;

drop policy if exists "Users can read own shelf items" on public.shelf_items;
create policy "Users can read own shelf items"
  on public.shelf_items for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own shelf items" on public.shelf_items;
create policy "Users can create own shelf items"
  on public.shelf_items for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own shelf items" on public.shelf_items;
create policy "Users can update own shelf items"
  on public.shelf_items for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own shelf items" on public.shelf_items;
create policy "Users can delete own shelf items"
  on public.shelf_items for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.shelf_items to authenticated;

create table if not exists public.routines (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  period text not null check (period in ('am', 'pm')),
  slots jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists routines_user_created_idx
  on public.routines (user_id, created_at);

alter table public.routines enable row level security;

drop policy if exists "Users can read own routines" on public.routines;
create policy "Users can read own routines"
  on public.routines for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own routines" on public.routines;
create policy "Users can create own routines"
  on public.routines for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own routines" on public.routines;
create policy "Users can update own routines"
  on public.routines for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own routines" on public.routines;
create policy "Users can delete own routines"
  on public.routines for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.routines to authenticated;
