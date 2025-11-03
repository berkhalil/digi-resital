alter table if exists public.documents
  add column if not exists contract_type text,
  add column if not exists template_path text;
