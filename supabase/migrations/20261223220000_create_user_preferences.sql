create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  excluded_allergens text[] not null default array[]::text[],
  constraint user_preferences_excluded_allergens_valid check (
    excluded_allergens <@ array[
      'fragrance',
      'essential_oils',
      'drying_alcohol',
      'lanolin',
      'talc'
    ]::text[]
  )
);

alter table public.user_preferences enable row level security;

drop policy if exists "Users can read own preferences" on public.user_preferences;
create policy "Users can read own preferences"
  on public.user_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create own preferences" on public.user_preferences;
create policy "Users can create own preferences"
  on public.user_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own preferences" on public.user_preferences;
create policy "Users can update own preferences"
  on public.user_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.user_preferences to authenticated;
