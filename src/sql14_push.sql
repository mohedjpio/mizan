-- ميزان — دفع الإشعارات لحظيًا من السيرفر (pg_net) بدل ما يستنى فتح التطبيق
-- 1) فعّل pg_net
create extension if not exists pg_net;

-- 2) السر المشترك بين الداتابيز والدالة، متخزّن في الـvault (مش في الكود)
--    أنشئه مرة واحدة:  select vault.create_secret('<PUSH_INTERNAL_SECRET>', 'push_internal_secret', 'internal push trigger secret');
--    ونفس القيمة في: supabase secrets set PUSH_INTERNAL_SECRET=<...>

-- 3) الدالة اللي بتنده push-send بعد كل إشعار جديد — best effort، أي فشل مش بيأثر على الإشعار
create or replace function public.push_on_notification() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_secret text;
begin
  begin
    select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_internal_secret' limit 1;
    if v_secret is null then return null; end if;
    perform net.http_post(
      url := 'https://qnisitvzwaebmcqjjqfc.supabase.co/functions/v1/push-send',
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-mizan-push-secret', v_secret),
      body := jsonb_build_object('notification_id', new.id),
      timeout_milliseconds := 5000
    );
  exception when others then null;
  end;
  return null;
end $$;

drop trigger if exists push_on_notification_trg on public.notifications;
create trigger push_on_notification_trg after insert on public.notifications
for each row execute function public.push_on_notification();
