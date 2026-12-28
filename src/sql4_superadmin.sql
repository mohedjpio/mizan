-- ميزان — super admin layer: role, suspension, manager access codes
-- Promotes the existing owner account; keeps every workspace and row intact.

-- 1. role + suspension --------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('super_admin','manager','engineer'));
alter table public.profiles add column if not exists suspended boolean not null default false;

-- the existing owner becomes the super admin (keeps his workspace and data)
update public.profiles set role = 'super_admin' where username = 'mohamed' and role = 'manager';

-- 2. helpers ------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'super_admin');
$$;

-- a signed-in user may read/write only while neither he nor his workspace owner is suspended
create or replace function public.is_active_user()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((
    select not me.suspended
       and coalesce((select not owner.suspended
                     from public.workspaces w
                     join public.profiles owner on owner.id = w.owner_id
                     where w.id = me.workspace_id), true)
    from public.profiles me where me.id = auth.uid()
  ), false);
$$;

-- 3. access codes -------------------------------------------------------
create table if not exists public.manager_codes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  used_at    timestamptz,
  used_by    uuid references public.profiles(id) on delete set null
);

alter table public.manager_codes enable row level security;

drop policy if exists "codes super admin read" on public.manager_codes;
create policy "codes super admin read" on public.manager_codes
  for select using (public.is_super_admin());

grant select on public.manager_codes to authenticated;

create or replace function public.issue_manager_code()
returns text language plpgsql security definer set search_path = public as $$
declare c text; i int;
begin
  if not public.is_super_admin() then
    raise exception 'super admin only' using errcode = '42501';
  end if;
  for i in 1..10 loop
    c := 'MZ-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4))
             || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 9, 4));
    begin
      insert into public.manager_codes (code, created_by) values (c, auth.uid());
      return c;
    exception when unique_violation then continue;
    end;
  end loop;
  raise exception 'تعذر توليد كود، جرّب تاني';
end $$;

grant execute on function public.issue_manager_code() to authenticated;

-- 4. RLS: suspension + super admin --------------------------------------
drop policy if exists "profiles read own" on public.profiles;
drop policy if exists "profiles manager read" on public.profiles;
drop policy if exists "profiles manager write" on public.profiles;
drop policy if exists "payments engineer read" on public.payments;
drop policy if exists "payments manager read" on public.payments;
drop policy if exists "payments manager insert" on public.payments;
drop policy if exists "payments engineer confirm" on public.payments;
drop policy if exists "expenses engineer read" on public.expenses;
drop policy if exists "expenses manager read" on public.expenses;
drop policy if exists "expenses engineer write" on public.expenses;
drop policy if exists "workspace owner read" on public.workspaces;

create policy "profiles read own" on public.profiles
  for select using (id = auth.uid());

create policy "profiles manager read" on public.profiles
  for select using ((public.is_manager() or public.is_super_admin())
                    and workspace_id = public.current_workspace()
                    and public.is_active_user());

create policy "profiles manager write" on public.profiles
  for update using ((public.is_manager() or public.is_super_admin())
                    and workspace_id = public.current_workspace()
                    and public.is_active_user())
  with check ((public.is_manager() or public.is_super_admin())
              and workspace_id = public.current_workspace()
              and public.is_active_user());

create policy "profiles super admin read" on public.profiles
  for select using (public.is_super_admin());

create policy "profiles super admin update" on public.profiles
  for update using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "payments engineer read" on public.payments
  for select using (engineer_id = auth.uid() and public.is_active_user());

create policy "payments manager read" on public.payments
  for select using ((public.is_manager() or public.is_super_admin())
                    and workspace_id = public.current_workspace()
                    and public.is_active_user());

create policy "payments manager insert" on public.payments
  for insert with check ((public.is_manager() or public.is_super_admin())
                         and workspace_id = public.current_workspace()
                         and public.is_active_user());

create policy "payments engineer confirm" on public.payments
  for update using (engineer_id = auth.uid() and status = 'pending' and public.is_active_user())
  with check (engineer_id = auth.uid() and status = 'confirmed' and public.is_active_user());

create policy "expenses engineer read" on public.expenses
  for select using (engineer_id = auth.uid() and public.is_active_user());

create policy "expenses manager read" on public.expenses
  for select using ((public.is_manager() or public.is_super_admin())
                    and workspace_id = public.current_workspace()
                    and public.is_active_user());

create policy "expenses engineer write" on public.expenses
  for insert with check (engineer_id = auth.uid() and public.is_active_user());

create policy "workspace owner read" on public.workspaces
  for select using (owner_id = auth.uid());

create policy "workspace super admin read" on public.workspaces
  for select using (public.is_super_admin());

-- 5. super admin overview ----------------------------------------------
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
            'id', p.id,
            'name', p.name,
            'username', p.username,
            'suspended', p.suspended,
            'workspace_id', w.id,
            'code', w.code,
            'engineers', (select count(*) from public.profiles e where e.workspace_id = w.id and e.role = 'engineer'),
            'paid', (select coalesce(sum(pay.amount_cents), 0) from public.payments pay where pay.workspace_id = w.id and pay.status = 'confirmed'),
            'pending', (select coalesce(sum(pay.amount_cents), 0) from public.payments pay where pay.workspace_id = w.id and pay.status = 'pending'),
            'expenses', (select coalesce(sum(ex.amount_cents), 0) from public.expenses ex where ex.workspace_id = w.id)
          ) as row_json
          from public.profiles p
          join public.workspaces w on w.owner_id = p.id
        ) t
      ), '[]'::jsonb),
      'codes', coalesce((
        select jsonb_agg(to_jsonb(c) order by c.created_at desc)
        from (
          select mc.id, mc.code, mc.created_at, mc.used_at, u.name as used_by_name
          from public.manager_codes mc
          left join public.profiles u on u.id = mc.used_by
        ) c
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

grant execute on function public.admin_data() to authenticated;

-- 6. manager screens also work for the super admin inside his own workspace --
create or replace function public.manager_data()
returns jsonb language plpgsql stable as $$
declare ws uuid;
begin
  if not (public.is_manager() or public.is_super_admin()) then
    raise exception 'manager only' using errcode = '42501';
  end if;
  ws := public.current_workspace();
  return (
    select jsonb_build_object(
      'workspace', (select jsonb_build_object('code', w.code, 'name', w.name) from public.workspaces w where w.id = ws),
      'engineers', coalesce((select jsonb_agg(to_jsonb(p) order by p.name)
                             from public.profiles p where p.role = 'engineer' and p.workspace_id = ws), '[]'::jsonb),
      'payments', coalesce((select jsonb_agg(to_jsonb(pay) order by pay.created_at desc)
                            from public.payments pay where pay.workspace_id = ws), '[]'::jsonb),
      'expenses', coalesce((select jsonb_agg(to_jsonb(e) order by e.spent_at desc)
                            from public.expenses e where e.workspace_id = ws), '[]'::jsonb)
    )
  );
end $$;

grant execute on function public.manager_data() to authenticated;
