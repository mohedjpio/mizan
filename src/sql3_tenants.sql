-- ميزان — multi-tenant migration: workspaces, ownership columns, tenant-scoped RLS
-- Run once on the existing project. Backfills the current manager into his own workspace.

-- 1. workspaces ---------------------------------------------------------
create table if not exists public.workspaces (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique,
  name       text,
  owner_id   uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.workspaces enable row level security;

-- 2. ownership columns --------------------------------------------------
alter table public.profiles add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.payments add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;
alter table public.expenses add column if not exists workspace_id uuid references public.workspaces(id) on delete cascade;

-- 3. helpers ------------------------------------------------------------
create or replace function public.current_workspace()
returns uuid language sql stable security definer set search_path = public as $$
  select workspace_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'manager');
$$;

-- 4. backfill the existing manager and his data -------------------------
insert into public.workspaces (code, name, owner_id)
select 'mz' || substr(md5(random()::text || clock_timestamp()::text), 1, 5), coalesce(p.name, 'مساحة العمل'), p.id
from public.profiles p
where p.role = 'manager'
  and not exists (select 1 from public.workspaces w where w.owner_id = p.id);

update public.profiles p set workspace_id = w.id
from public.workspaces w
where w.owner_id = p.id and p.workspace_id is null;

update public.profiles e set workspace_id = w.id
from public.workspaces w
where e.role = 'engineer' and e.workspace_id is null;

update public.payments pay set workspace_id = pr.workspace_id
from public.profiles pr where pr.id = pay.engineer_id and pay.workspace_id is null;

update public.expenses ex set workspace_id = pr.workspace_id
from public.profiles pr where pr.id = ex.engineer_id and ex.workspace_id is null;

-- 5. new rows inherit the workspace from the engineer -------------------
create or replace function public.set_workspace()
returns trigger language plpgsql as $$
begin
  if new.workspace_id is null then
    select workspace_id into new.workspace_id from public.profiles where id = new.engineer_id;
  end if;
  return new;
end $$;

drop trigger if exists payments_workspace_trg on public.payments;
create trigger payments_workspace_trg before insert on public.payments
  for each row execute function public.set_workspace();

drop trigger if exists expenses_workspace_trg on public.expenses;
create trigger expenses_workspace_trg before insert on public.expenses
  for each row execute function public.set_workspace();

-- 6. usernames: unique per workspace (managers stay globally unique) -----
alter table public.profiles drop constraint if exists profiles_username_key;
create unique index if not exists profiles_ws_username_idx on public.profiles(workspace_id, username);
create unique index if not exists profiles_manager_username_idx on public.profiles(username) where role = 'manager';

-- 7. RLS: tenant isolation ---------------------------------------------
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

create policy "profiles read own" on public.profiles
  for select using (id = auth.uid());

create policy "profiles manager read" on public.profiles
  for select using (public.is_manager() and workspace_id = public.current_workspace());

create policy "profiles manager write" on public.profiles
  for update using (public.is_manager() and workspace_id = public.current_workspace())
  with check (public.is_manager() and workspace_id = public.current_workspace());

create policy "payments engineer read" on public.payments
  for select using (engineer_id = auth.uid());

create policy "payments manager read" on public.payments
  for select using (public.is_manager() and workspace_id = public.current_workspace());

create policy "payments manager insert" on public.payments
  for insert with check (public.is_manager() and workspace_id = public.current_workspace());

create policy "payments engineer confirm" on public.payments
  for update using (engineer_id = auth.uid() and status = 'pending')
  with check (engineer_id = auth.uid() and status = 'confirmed');

create policy "expenses engineer read" on public.expenses
  for select using (engineer_id = auth.uid());

create policy "expenses manager read" on public.expenses
  for select using (public.is_manager() and workspace_id = public.current_workspace());

create policy "expenses engineer write" on public.expenses
  for insert with check (engineer_id = auth.uid());

-- workspace row: a manager may read his own workspace (for the invite link)
drop policy if exists "workspace owner read" on public.workspaces;
create policy "workspace owner read" on public.workspaces
  for select using (owner_id = auth.uid());

-- 8. grants -------------------------------------------------------------
grant select on public.workspaces to authenticated;
grant select on public.profiles, public.payments, public.expenses to authenticated;
grant insert, update on public.payments to authenticated;
grant insert on public.expenses to authenticated;
revoke update on public.payments from authenticated;
grant update (status, confirmed_at) on public.payments to authenticated;

-- 9. tenant-scoped data functions ---------------------------------------
create or replace function public.manager_data()
returns jsonb language plpgsql stable as $$
declare ws uuid;
begin
  if not public.is_manager() then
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

create or replace function public.engineer_data()
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'payments', coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc)
                          from public.payments p where p.engineer_id = auth.uid()), '[]'::jsonb),
    'expenses', coalesce((select jsonb_agg(to_jsonb(e) order by e.spent_at desc)
                          from public.expenses e where e.engineer_id = auth.uid()), '[]'::jsonb)
  );
$$;

grant execute on function public.manager_data() to authenticated;
grant execute on function public.engineer_data() to authenticated;
