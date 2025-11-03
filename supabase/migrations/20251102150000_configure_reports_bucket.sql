-- Ensure reports bucket exists and is public
insert into storage.buckets (id, name, public)
values ('reports', 'reports', true)
on conflict (id) do update set public = true;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Public read access for reports'
  ) then
    execute $sql$
      create policy "Public read access for reports"
        on storage.objects
        for select
        using (bucket_id = 'reports');
    $sql$;
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'Service role manages reports bucket'
  ) then
    execute $sql$
      create policy "Service role manages reports bucket"
        on storage.objects
        for all
        using (bucket_id = 'reports' and auth.role() = 'service_role')
        with check (bucket_id = 'reports' and auth.role() = 'service_role');
    $sql$;
  end if;
end
$$;
