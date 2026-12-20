-- 0007: Storage buckets and policies (DATA_MODEL 10). F1 needs product-images,
-- marketing-assets and exports. payment-proofs arrives with F3.
-- Public buckets serve reads through their public URL; only admins may write.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images',   'product-images',   true,  8388608,  array['image/jpeg', 'image/png', 'image/webp']),
  ('marketing-assets', 'marketing-assets', true,  8388608,  array['image/jpeg', 'image/png', 'image/webp']),
  ('exports',          'exports',          false, 10485760, array['text/csv'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "admin read public buckets" on storage.objects for select to authenticated
  using (bucket_id in ('product-images', 'marketing-assets') and public.is_admin());

create policy "admin insert public buckets" on storage.objects for insert to authenticated
  with check (bucket_id in ('product-images', 'marketing-assets') and public.admin_role_is('owner', 'editor'));

create policy "admin update public buckets" on storage.objects for update to authenticated
  using (bucket_id in ('product-images', 'marketing-assets') and public.admin_role_is('owner', 'editor'))
  with check (bucket_id in ('product-images', 'marketing-assets') and public.admin_role_is('owner', 'editor'));

create policy "admin delete public buckets" on storage.objects for delete to authenticated
  using (bucket_id in ('product-images', 'marketing-assets') and public.admin_role_is('owner', 'editor'));

-- exports has no policy on purpose: only the server (service role) reads and writes it.
