// ميزان — admin-account: the super admin suspends or reactivates a manager.
// Suspension flips profiles.suspended (RLS refuses reads and writes) and bans the auth user (no login).
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ALLOWED_ORIGINS = [
  'https://mizan-f1z.pages.dev',
  'http://localhost:4173',
  'http://localhost:5173',
  'http://localhost:8080',
  'http://127.0.0.1:4173',
];
// معاينات Cloudflare Pages لنفس المشروع بس
const PREVIEW_ORIGIN = /^https:\/\/[a-z0-9-]+\.mizan-f1z\.pages\.dev$/;
const allowedOrigin = (origin: string | null) => !!origin && (ALLOWED_ORIGINS.indexOf(origin) >= 0 || PREVIEW_ORIGIN.test(origin));
function corsFor(origin: string | null) {
  const h: Record<string, string> = {
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
  if (allowedOrigin(origin)) h["Access-Control-Allow-Origin"] = origin as string;
  return h;
}

const json = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsFor(origin), 'Content-Type': 'application/json' } });

const BAN = '876000h';

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsFor(req.headers.get('Origin')) });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, origin);

  const token = (req.headers.get('Authorization') || '').replace('Bearer ', '').trim();
  if (!token) return json({ error: 'unauthorized' }, 401, origin);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  const { data: authData, error: authErr } = await admin.auth.getUser(token);
  const user = authData?.user;
  if (authErr || !user) return json({ error: 'unauthorized' }, 401, origin);

  const { data: me } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();
  if (!me || me.role !== 'super_admin') return json({ error: 'forbidden' }, 403, origin);

  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad request' }, 400, origin);
  }

  const action = String(body.action || '');
  const profileId = String(body.profile_id || '');
  if (!['suspend', 'activate'].includes(action)) return json({ error: 'bad action' }, 400, origin);
  if (!/^[0-9a-f-]{36}$/i.test(profileId)) return json({ error: 'bad profile' }, 400, origin);
  if (profileId === user.id) return json({ error: 'مش ممكن تعلّق حسابك انت.' }, 400, origin);

  const { data: target } = await admin
    .from('profiles')
    .select('id,role,suspended')
    .eq('id', profileId)
    .maybeSingle();
  if (!target) return json({ error: 'الحساب مش موجود.' }, 404, origin);
  if (target.role !== 'manager') return json({ error: 'الحساب ده مش مدير.' }, 400, origin);

  const suspend = action === 'suspend';

  const { error: flagErr } = await admin
    .from('profiles')
    .update({ suspended: suspend })
    .eq('id', profileId);
  if (flagErr) return json({ error: 'مش عارف يحدّث الحساب: ' + flagErr.message }, 500, origin);

  const { error: banErr } = await admin.auth.admin.updateUserById(profileId, {
    ban_duration: suspend ? BAN : 'none',
  });
  if (banErr) {
    await admin.from('profiles').update({ suspended: !suspend }).eq('id', profileId);
    return json({ error: 'مش عارف يوقف الدخول: ' + banErr.message }, 500, origin);
  }

  return json({ ok: true, profile_id: profileId, suspended: suspend }, 200, origin);
});
