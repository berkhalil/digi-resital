-- Additional schema for agent knowledge base and scraping workflows

create extension if not exists postgis;

-- Regions tracked by each agent (city/district/neighborhood polygons)
create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  city text not null,
  district text not null,
  neighborhood text,
  geometry geometry(MultiPolygon, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists regions_profile_idx on public.regions(profile_id);
create index if not exists regions_geometry_idx on public.regions using gist (geometry);

-- Contacts imported by the agent (vcf / manual entries)
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  full_name text not null,
  phone text,
  email text,
  source text not null default 'manual',
  kvkk_consent boolean not null default false,
  consent_obtained_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contacts_profile_idx on public.contacts(profile_id);
create unique index if not exists contacts_unique_phone_idx
  on public.contacts(profile_id, phone)
  where phone is not null;

-- Listings gathered via scraping (Sahibinden feed cache)
create table if not exists public.listings_external (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  source text not null default 'sahibinden',
  listing_identifier text not null,
  title text,
  description text,
  price numeric,
  currency text,
  location jsonb not null default '{}'::jsonb,
  media jsonb not null default '[]'::jsonb,
  url text,
  contact_name text,
  contact_phone text,
  published_at timestamptz,
  fetched_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create unique index if not exists listings_external_uq
  on public.listings_external(profile_id, source, listing_identifier);
create index if not exists listings_external_profile_idx
  on public.listings_external(profile_id);

-- Listings captured manually from the agent or their contacts
create table if not exists public.listings_manual (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  title text not null,
  description text,
  price numeric,
  currency text,
  status text not null default 'draft',
  location jsonb not null default '{}'::jsonb,
  url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists listings_manual_profile_idx
  on public.listings_manual(profile_id);

-- Market reports generated for clients
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  region_id uuid references public.regions(id) on delete set null,
  external_listing_id uuid references public.listings_external(id) on delete set null,
  manual_listing_id uuid references public.listings_manual(id) on delete set null,
  title text not null,
  summary text,
  comparables jsonb not null default '[]'::jsonb,
  pdf_path text,
  status text not null default 'draft',
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reports_profile_idx on public.reports(profile_id);

-- Notification center (in-app + push sync)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_profile_idx on public.notifications(profile_id);
create index if not exists notifications_unread_idx on public.notifications(profile_id) where read_at is null;

-- Web push subscriptions (browser endpoints)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null,
  auth text not null,
  p256dh text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create unique index if not exists push_subscriptions_endpoint_uq on public.push_subscriptions(endpoint);
create index if not exists push_subscriptions_profile_idx on public.push_subscriptions(profile_id);

-- Additional profile metadata for public bio pages
alter table public.profiles
  add column if not exists headline text,
  add column if not exists bio text,
  add column if not exists avatar_url text,
  add column if not exists cover_image_url text,
  add column if not exists slug text,
  add column if not exists expertise_tags text[],
  add column if not exists whatsapp text,
  add column if not exists instagram text,
  add column if not exists website text;

create unique index if not exists profiles_slug_key on public.profiles(slug) where slug is not null;

-- Scraping workflow bookkeeping
create table if not exists public.scrape_jobs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete cascade,
  region_id uuid references public.regions(id) on delete set null,
  source text not null default 'sahibinden',
  search_params jsonb not null,
  status text not null default 'pending' check (status in ('pending','running','success','failed')),
  scheduled_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  error text
);

create index if not exists scrape_jobs_status_idx on public.scrape_jobs(status);
create index if not exists scrape_jobs_profile_idx on public.scrape_jobs(profile_id);

create table if not exists public.scrape_results (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.scrape_jobs(id) on delete cascade,
  raw_payload jsonb not null default '{}'::jsonb,
  normalized_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists scrape_results_job_idx on public.scrape_results(job_id);

create table if not exists public.scrape_logs (
  id bigint generated by default as identity primary key,
  job_id uuid references public.scrape_jobs(id) on delete cascade,
  level text not null default 'info',
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists scrape_logs_job_idx on public.scrape_logs(job_id);

-- Row Level Security configuration
alter table public.regions enable row level security;
alter table public.contacts enable row level security;
alter table public.listings_external enable row level security;
alter table public.listings_manual enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.scrape_jobs enable row level security;
alter table public.scrape_results enable row level security;
alter table public.scrape_logs enable row level security;

-- Policies for regions
create policy "Agents manage own regions"
  on public.regions
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "Admins manage all regions"
  on public.regions
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Service role manages regions"
  on public.regions
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for contacts
create policy "Agents manage own contacts"
  on public.contacts
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "Admins view all contacts"
  on public.contacts
  for select using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Service role manages contacts"
  on public.contacts
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for external listings
create policy "Agents view own external listings"
  on public.listings_external
  for select using (profile_id = auth.uid());

create policy "Agents insert external listings for themselves"
  on public.listings_external
  for insert with check (profile_id = auth.uid());

create policy "Service role manages external listings"
  on public.listings_external
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for manual listings
create policy "Agents manage own manual listings"
  on public.listings_manual
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "Admins view all manual listings"
  on public.listings_manual
  for select using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Service role manages manual listings"
  on public.listings_manual
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for reports
create policy "Agents manage own reports"
  on public.reports
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "Admins view all reports"
  on public.reports
  for select using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

create policy "Service role manages reports"
  on public.reports
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for notifications
create policy "Agents manage own notifications"
  on public.notifications
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "Service role manages notifications"
  on public.notifications
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for push subscriptions
create policy "Agents manage own push subscriptions"
  on public.push_subscriptions
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());

create policy "Service role manages push subscriptions"
  on public.push_subscriptions
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for scrape jobs (agents can view their jobs, service role manages execution)
create policy "Agents view own scrape jobs"
  on public.scrape_jobs
  for select using (coalesce(profile_id, auth.uid()) = auth.uid());

create policy "Agents create scrape jobs"
  on public.scrape_jobs
  for insert with check (profile_id = auth.uid());

create policy "Service role manages scrape jobs"
  on public.scrape_jobs
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Policies for scrape results/logs (read-only to owners, managed by service role)
create policy "Agents view own scrape results"
  on public.scrape_results
  for select using (
    exists (
      select 1 from public.scrape_jobs j
      where j.id = scrape_results.job_id
        and coalesce(j.profile_id, auth.uid()) = auth.uid()
    )
  );

create policy "Service role manages scrape results"
  on public.scrape_results
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

create policy "Agents view own scrape logs"
  on public.scrape_logs
  for select using (
    exists (
      select 1 from public.scrape_jobs j
      where j.id = scrape_logs.job_id
        and coalesce(j.profile_id, auth.uid()) = auth.uid()
    )
  );

create policy "Service role manages scrape logs"
  on public.scrape_logs
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
