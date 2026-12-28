-- ميزان — storage: profile photos + payment proofs, scoped per workspace

-- 1. buckets ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('proofs', 'proofs', false)
on conflict (id) do nothing;

-- 2. columns ------------------------------------------------------------
alter table public.profiles add column if not exists avatar_path text;
alter table public.payments add column if not exists proof_path text;

-- a user may only change his own photo path, never his role or workspace
drop policy if exists "profiles self update" on public.profiles;
create policy "profiles self update" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

revoke update on public.profiles from authenticated;
grant update (avatar_path, name, phone) on public.profiles to authenticated;

-- 3. helpers ------------------------------------------------------------
create or replace function public.can_read_file(owner uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select auth.uid() = owner
      or public.is_super_admin()
      or exists (
        select 1
        from public.profiles me
        join public.profiles other on other.workspace_id = me.workspace_id
        where me.id = auth.uid() and other.id = owner and me.workspace_id is not null
      );
$$;

create or replace function public.can_read_proof(ws text, pid text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.payments p
    where p.id::text = pid
      and (
        p.engineer_id = auth.uid()
        or (p.workspace_id::text = ws and (public.is_manager() or public.is_super_admin()))
      )
  );
$$;

-- 4. storage policies ---------------------------------------------------
drop policy if exists "avatars read" on storage.objects;
drop policy if exists "avatars write own" on storage.objects;
drop policy if exists "avatars update own" on storage.objects;
drop policy if exists "proofs write manager" on storage.objects;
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

create policy "proofs write manager" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'proofs'
    and (public.is_manager() or public.is_super_admin())
    and (storage.foldername(name))[1] = public.current_workspace()::text
  );

create policy "proofs read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'proofs'
    and public.can_read_proof((storage.foldername(name))[1], (storage.foldername(name))[2])
  );
