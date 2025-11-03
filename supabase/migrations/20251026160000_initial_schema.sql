-- Initial schema for digi-imza no-code project

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  role text not null check (role in ('admin', 'agent')),
  full_name text,
  phone text,
  created_at timestamptz default now()
);

-- customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references public.profiles(id) not null,
  first_name text not null,
  last_name text not null,
  national_id text not null,
  email text,
  phone text,
  address text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references public.profiles(id) not null,
  customer_id uuid references public.customers(id) on delete set null,
  title text not null,
  file_path text not null,
  status text not null default 'draft',
  signature_request_id uuid,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- signature requests
create table if not exists public.signature_requests (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  request_token text unique not null,
  verification_method text not null check (verification_method in ('email','sms')),
  expires_at timestamptz,
  completed_at timestamptz,
  audit_trail jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- signatures
create table if not exists public.signatures (
  id uuid primary key default gen_random_uuid(),
  signature_request_id uuid references public.signature_requests(id) on delete cascade,
  signed_by text not null,
  national_id text not null,
  signature_image_path text not null,
  signed_at timestamptz default now(),
  ip_address text,
  user_agent text
);

-- audit logs
create table if not exists public.audit_logs (
  id bigserial primary key,
  entity_type text not null,
  entity_id uuid,
  actor_id uuid,
  action text not null,
  metadata jsonb,
  created_at timestamptz default now()
);

-- password reset requests
create table if not exists public.reset_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  status text not null default 'pending',
  token text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.documents enable row level security;
alter table public.signature_requests enable row level security;
alter table public.signatures enable row level security;
alter table public.audit_logs enable row level security;
alter table public.reset_requests enable row level security;

-- Policies
create policy "Profiles are self accessible"
  on public.profiles
  for select using (id = auth.uid());

create policy "Admins manage profiles"
  on public.profiles
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
  with check (exists (
    select 1
    from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Agents manage own customers"
  on public.customers
  using (agent_id = auth.uid())
  with check (agent_id = auth.uid());

create policy "Admins see all customers"
  on public.customers
  for select using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Agents manage own documents"
  on public.documents
  using (agent_id = auth.uid())
  with check (agent_id = auth.uid());

create policy "Admins see all documents"
  on public.documents
  for select using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Agents manage own signature requests"
  on public.signature_requests
  using (
    exists (
      select 1
      from public.documents d
      where d.id = signature_requests.document_id
        and d.agent_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.documents d
      where d.id = signature_requests.document_id
        and d.agent_id = auth.uid()
    )
  );

create policy "Admins see all signature requests"
  on public.signature_requests
  for select using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Agents view own signatures"
  on public.signatures
  for select using (
    exists (
      select 1
      from public.signature_requests sr
      join public.documents d on d.id = sr.document_id
      where sr.id = signatures.signature_request_id
        and d.agent_id = auth.uid()
    )
  );

create policy "Admins view all signatures"
  on public.signatures
  for select using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Agents insert audit logs"
  on public.audit_logs
  for insert with check (auth.uid() is not null);

create policy "Admins read audit logs"
  on public.audit_logs
  for select using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Agents manage their reset requests"
  on public.reset_requests
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Admins manage reset requests"
  on public.reset_requests
  using (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- Updated timestamps
create or replace function public.update_timestamp()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_customers_timestamp
before update on public.customers
for each row execute procedure public.update_timestamp();

create trigger update_documents_timestamp
before update on public.documents
for each row execute procedure public.update_timestamp();

create trigger update_reset_requests_timestamp
before update on public.reset_requests
for each row execute procedure public.update_timestamp();
