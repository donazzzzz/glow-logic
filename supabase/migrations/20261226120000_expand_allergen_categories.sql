alter table public.user_preferences
  drop constraint if exists user_preferences_excluded_allergens_valid;

alter table public.user_preferences
  add constraint user_preferences_excluded_allergens_valid check (
    excluded_allergens <@ array[
      'fragrance',
      'essential_oils',
      'drying_alcohol',
      'lanolin',
      'talc',
      'parabens',
      'sulfates',
      'bee_products',
      'dyes',
      'metals',
      'propylene_glycol'
    ]::text[]
  );
