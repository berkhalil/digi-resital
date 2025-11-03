alter table if exists public.documents
  add column if not exists signature_page integer default 0,
  add column if not exists signature_x double precision,
  add column if not exists signature_y_from_top double precision,
  add column if not exists signature_width double precision,
  add column if not exists signature_height double precision;
