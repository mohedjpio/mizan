-- ميزان — perf pass: single-round-trip data functions + indexes

create index if not exists payments_engineer_status_idx on public.payments(engineer_id, status);
create index if not exists expenses_spent_idx on public.expenses(spent_at desc);
create index if not exists profiles_role_idx on public.profiles(role);

create or replace function public.manager_data()
returns jsonb
language plpgsql
stable
as $$
begin
  if not public.is_manager() then
    raise exception 'manager only' using errcode = '42501';
  end if;
  return (
    select jsonb_build_object(
      'engineers', coalesce((select jsonb_agg(to_jsonb(p) order by p.name)
                             from public.profiles p where p.role = 'engineer'), '[]'::jsonb),
      'payments', coalesce((select jsonb_agg(to_jsonb(pay) order by pay.created_at desc)
                            from public.payments pay), '[]'::jsonb),
      'expenses', coalesce((select jsonb_agg(to_jsonb(e) order by e.spent_at desc)
                            from public.expenses e), '[]'::jsonb)
    )
  );
end $$;

create or replace function public.engineer_data()
returns jsonb
language sql
stable
as $$
  select jsonb_build_object(
    'payments', coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc)
                          from public.payments p where p.engineer_id = auth.uid()), '[]'::jsonb),
    'expenses', coalesce((select jsonb_agg(to_jsonb(e) order by e.spent_at desc)
                          from public.expenses e where e.engineer_id = auth.uid()), '[]'::jsonb)
  );
$$;

grant execute on function public.manager_data() to authenticated;
grant execute on function public.engineer_data() to authenticated;
