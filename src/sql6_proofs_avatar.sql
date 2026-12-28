drop policy if exists "proofs read" on storage.objects;
drop function if exists public.can_read_proof(text, text) cascade;

create or replace function public.can_read_proof(path text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.payments p
    where p.proof_path = path
      and (
        p.engineer_id = auth.uid()
        or (p.workspace_id = public.current_workspace() and (public.is_manager() or public.is_super_admin()))
      )
  );
$$;

create policy "proofs read" on storage.objects
  for select to authenticated
  using (bucket_id = 'proofs' and public.can_read_proof(name));

create or replace function public.admin_data()
returns jsonb language plpgsql stable as $$
begin
  if not public.is_super_admin() then
    raise exception 'super admin only' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'managers', coalesce((
        select jsonb_agg(row_json order by row_json->>'name')
        from (
          select jsonb_build_object(
            'id', p.id, 'name', p.name, 'username', p.username, 'suspended', p.suspended,
            'avatar_path', p.avatar_path,
            'workspace_id', w.id, 'code', w.code,
            'engineers', (select count(*) from public.profiles e where e.workspace_id = w.id and e.role = 'engineer'),
            'paid', (select coalesce(sum(pay.amount_cents), 0) from public.payments pay where pay.workspace_id = w.id and pay.status = 'confirmed'),
            'pending', (select coalesce(sum(pay.amount_cents), 0) from public.payments pay where pay.workspace_id = w.id and pay.status = 'pending'),
            'expenses', (select coalesce(sum(ex.amount_cents), 0) from public.expenses ex where ex.workspace_id = w.id)
          ) as row_json
          from public.profiles p join public.workspaces w on w.owner_id = p.id
        ) t
      ), '[]'::jsonb),
      'codes', coalesce((
        select jsonb_agg(to_jsonb(c) order by c.created_at desc)
        from (select mc.id, mc.code, mc.created_at, mc.used_at, u.name as used_by_name
              from public.manager_codes mc left join public.profiles u on u.id = mc.used_by) c
      ), '[]'::jsonb),
      'totals', (select jsonb_build_object(
        'managers', (select count(*) from public.workspaces),
        'engineers', (select count(*) from public.profiles where role = 'engineer'),
        'paid', (select coalesce(sum(amount_cents), 0) from public.payments where status = 'confirmed'),
        'pending', (select coalesce(sum(amount_cents), 0) from public.payments where status = 'pending')
      ))
    )
  );
end $$;
