// ميزان — create-manager: sign-up requires a single-use access code issued by the super admin.
// The code is claimed atomically, then the manager, his profile and his workspace are created.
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

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
function newCode(): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let out = 'mz';
  for (let i = 0; i < bytes.length; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsFor(req.headers.get('Origin')) });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, origin);

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: 'طلب غير صالح.' }, 400, origin);
  }

  const code = String(payload.code ?? '').trim().toUpperCase();
  const name = String(payload.name ?? '').trim();
  const username = String(payload.username ?? '').trim().toLowerCase();
  const password = String(payload.password ?? '');
  const phone = String(payload.phone ?? '').trim() || null;

  if (!code) return json({ error: 'اكتب كود الدخول اللي وصلك.' }, 400, origin);
  if (name.length < 3) return json({ error: 'اكتب الاسم بالكامل.' }, 400, origin);
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {
    return json({ error: 'اسم المستخدم لازم يكون حروف إنجليزي وأرقام (٣ حروف على الأقل).' }, 400, origin);
  }
  if (password.length < 8) return json({ error: 'كلمة المرور لازم ٨ حروف على الأقل.' }, 400, origin);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  // claim the code atomically: one code, one manager, one use
  const { data: claimed, error: claimErr } = await admin
    .from('manager_codes')
    .update({ used_at: new Date().toISOString() })
    .eq('code', code)
    .is('used_at', null)
    .select('id')
    .maybeSingle();

  if (claimErr) return json({ error: 'مش عارف يتحقق من الكود دلوقتي. جرّب تاني.' }, 500, origin);
  if (!claimed) return json({ error: 'الكود غلط أو مستخدم قبل كده. كلّم مسؤول التطبيق.' }, 401, origin);

  const release = async () => {
    await admin.from('manager_codes').update({ used_at: null, used_by: null }).eq('id', claimed.id);
  };

  const { data: taken } = await admin
    .from('profiles')
    .select('id')
    .eq('username', username)
    .in('role', ['manager', 'super_admin'])
    .maybeSingle();
  if (taken) {
    await release();
    return json({ error: 'اسم المستخدم ده متاخد. جرّب اسم تاني.' }, 409, origin);
  }

  const email = `${username}@mizan.app`;
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createErr || !created?.user) {
    await release();
    return json({ error: 'مش عارف يعمل الحساب: ' + (createErr?.message ?? 'unknown') }, 400, origin);
  }
  const userId = created.user.id;

  const { error: profileErr } = await admin.from('profiles').insert({
    id: userId,
    role: 'manager',
    name,
    username,
    phone,
  });
  if (profileErr) {
    await admin.auth.admin.deleteUser(userId);
    await release();
    return json({ error: 'مش عارف يحفظ بيانات الحساب: ' + profileErr.message }, 400, origin);
  }

  let workspace: { id: string; code: string } | null = null;
  for (let attempt = 0; attempt < 5 && !workspace; attempt++) {
    const wsCode = newCode();
    const { data: ws, error: wsErr } = await admin
      .from('workspaces')
      .insert({ code: wsCode, name, owner_id: userId })
      .select('id, code')
      .single();
    if (!wsErr && ws) workspace = ws as { id: string; code: string };
    else if (wsErr && !/duplicate|unique/i.test(wsErr.message)) break;
  }

  if (!workspace) {
    await admin.from('profiles').delete().eq('id', userId);
    await admin.auth.admin.deleteUser(userId);
    await release();
    return json({ error: 'مش عارف يجهّز مساحة العمل. جرّب تاني.' }, 500, origin);
  }

  const { error: linkErr } = await admin
    .from('profiles')
    .update({ workspace_id: workspace.id })
    .eq('id', userId);
  if (linkErr) {
    await admin.from('workspaces').delete().eq('id', workspace.id);
    await admin.from('profiles').delete().eq('id', userId);
    await admin.auth.admin.deleteUser(userId);
    await release();
    return json({ error: 'مش عارف يربط الحساب بمساحة العمل.' }, 500, origin);
  }

  await admin.from('manager_codes').update({ used_by: userId }).eq('id', claimed.id);

  return json({ ok: true, username, role: 'manager', workspace_code: workspace.code }, 200, origin);
});
