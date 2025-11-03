create table if not exists public.signatures (
  id uuid primary key default gen_random_uuid(),
  signature_request_id uuid not null references public.signature_requests(id) on delete cascade,
  signed_by text not null,
  national_id text not null,
  signature_image_path text not null,
  signed_at timestamptz default now(),
  latitude double precision,
  longitude double precision
);
