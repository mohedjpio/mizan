-- Mizan: projects and budgets (layer 3 after tree and float) -- APPLIED live 2026-12-25
-- A project has a budget. A payment the manager records comes out of the project budget.
-- A payment an engineer records for his own people comes out of his float, not the project budget.

create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name         text not null,
  budget_cents bigint not null default 0 check (budget_cents >= 0),
  archived     boolean not null default false,
  created_at   timestamptz not null default now()
);

create index if not exists projects_ws_idx on public.projects(workspace_id, created_at desc);

-- who recorded the payment (manager or engineer); existing rows are zero
alter table public.payments add column if not exists created_by uuid default auth.uid();
alter table public.payments add column if not exists project_id uuid references public.projects(id) on delete set null;
create index if not exists payments_project_idx on public.payments(project_id);

alter table public.projects enable row level security;

drop policy if exists "projects workspace read"  on public.projects;
drop policy if exists "projects manager write"   on public.projects;

create policy "projects workspace read" on public.projects
  for select using (workspace_id = public.current_workspace());

create policy "projects manager write" on public.projects
  for all using (workspace_id = public.current_workspace() and (public.is_manager() or public.is_super_admin()))
  with check (workspace_id = public.current_workspace() and (public.is_manager() or public.is_super_admin()));

-- Per project: budget, spent from the project budget, and what engineers paid out of their float.
-- spent = payments tagged to the project recorded by the manager/super admin.
-- engineer_paid = payments tagged to the project recorded by an engineer (float, not budget).
create or replace function public.projects_summary() returns jsonb language sql stable as $$
  with ws as (select public.current_workspace() as id)
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', pr.id,
    'name', pr.name,
    'budget_cents', pr.budget_cents,
    'archived', pr.archived,
    'created_at', pr.created_at,
    'spent_cents', coalesce((
      select sum(pay.amount_cents) from public.payments pay
      left join public.profiles payer on payer.id = pay.created_by
      where pay.project_id = pr.id
        and (payer.role in ('manager','super_admin') or pay.created_by is null)
    ), 0),
    'engineer_paid_cents', coalesce((
      select sum(pay.amount_cents) from public.payments pay
      join public.profiles payer on payer.id = pay.created_by
      where pay.project_id = pr.id and payer.role = 'engineer'
    ), 0)
  ) order by pr.created_at desc), '[]'::jsonb)
  from public.projects pr, ws where pr.workspace_id = ws.id;
$$;
grant execute on function public.projects_summary() to authenticated;
