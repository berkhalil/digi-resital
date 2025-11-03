alter table if exists public.profiles
  add column if not exists facebook text,
  add column if not exists twitter text,
  add column if not exists linkedin text;
