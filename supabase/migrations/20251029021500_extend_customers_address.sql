-- Extend customers table with structured address fields

alter table if exists public.customers
  add column if not exists city text,
  add column if not exists district text,
  add column if not exists postal_code text;

