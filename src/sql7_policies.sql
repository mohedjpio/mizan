drop policy if exists "avatars read" on storage.objects;
drop policy if exists "avatars write own" on storage.objects;
drop policy if exists "avatars update own" on storage.objects;
drop policy if exists "proofs read" on storage.objects;

create policy "avatars read" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and public.can_read_file(((storage.foldername(name))[1])::uuid));

create policy "avatars write own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "avatars update own" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "proofs read" on storage.objects
  for select to authenticated
  using (bucket_id = 'proofs' and public.can_read_proof(name));
