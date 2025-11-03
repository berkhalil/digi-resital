create or replace function public.has_role(target_role text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = target_role
  );
$$;

grant execute on function public.has_role(text) to authenticated, service_role;

drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles"
  on public.profiles
  using (public.has_role('admin'))
  with check (public.has_role('admin'));

drop policy if exists "Admins see all customers" on public.customers;
create policy "Admins see all customers"
  on public.customers
  for select using (public.has_role('admin'));

drop policy if exists "Admins see all documents" on public.documents;
create policy "Admins see all documents"
  on public.documents
  for select using (public.has_role('admin'));

drop policy if exists "Admins see all signature requests" on public.signature_requests;
create policy "Admins see all signature requests"
  on public.signature_requests
  for select using (public.has_role('admin'));

drop policy if exists "Admins view all signatures" on public.signatures;
create policy "Admins view all signatures"
  on public.signatures
  for select using (public.has_role('admin'));

drop policy if exists "Admins read audit logs" on public.audit_logs;
create policy "Admins read audit logs"
  on public.audit_logs
  for select using (public.has_role('admin'));

drop policy if exists "Admins manage reset requests" on public.reset_requests;
create policy "Admins manage reset requests"
  on public.reset_requests
  using (public.has_role('admin'))
  with check (public.has_role('admin'));
