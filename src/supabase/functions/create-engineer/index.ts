import { createClient } from 'npm:@supabase/supabase-js@2';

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
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsFor(origin), 'Content-Type': 'application/json' },
  });

Deno.serve(async (req: Request) => {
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
    .select('role,workspace_id')
    .eq('id', user.id)
    .maybeSingle();
  // super_admin owns a workspace too (the single-manager case); both roles may add engineers
  const allowed = ['manager', 'super_admin', 'engineer'];
  if (!me || allowed.indexOf(me.role) === -1 || !me.workspace_id) return json({ error: 'forbidden' }, 403, origin);

  const { data: ws } = await admin
    .from('workspaces')
    .select('code')
    .eq('id', me.workspace_id)
    .maybeSingle();
  if (!ws?.code) return json({ error: 'مش عارف يقرا مساحة العمل.' }, 500, origin);

  let body: Record<string, string>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad request' }, 400, origin);
  }

  const name = String(body.name || '').trim();
  const regNo = String(body.reg_no || '').trim();
  const phone = String(body.phone || '').trim();
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  const trade = String(body.trade || '').trim().slice(0, 40);
  // role_type is what the caller picked: engineer (leads a team), craftsman, or laborer.
  const rawType = String(body.role_type || '').trim();
  const legacyKind = String(body.kind || 'engineer') === 'laborer' ? 'laborer' : 'engineer';
  let roleType = rawType === 'engineer' || rawType === 'craftsman' || rawType === 'laborer'
    ? rawType
    : (legacyKind === 'laborer' ? 'laborer' : 'engineer');
  const isTeamLead = me.role === 'manager' || me.role === 'super_admin';
  // a caller who is not a team lead never creates another team lead
  if (!isTeamLead && !rawType && legacyKind === 'engineer') roleType = 'craftsman';
  if (!isTeamLead && roleType === 'engineer') {
    return json({ error: 'المهندس بيضيف صنايعية وعمال بس، مش مهندسين.' }, 403, origin);
  }
  const kind = roleType === 'laborer' ? 'laborer' : 'engineer';
  const canAddPeople = roleType === 'engineer';

  if (name.length < 3) return json({ error: 'اكتب اسم المهندس كامل.' }, 400, origin);
  if (!regNo && kind === 'engineer') return json({ error: 'رقم السجل مطلوب.' }, 400, origin);
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    return json({ error: 'اسم المستخدم لازم ٣ حروف على الأقل، إنجليزي وأرقام ونقطة أو شرطة.' }, 400, origin);
  }
  if (password.length < 8) return json({ error: 'كلمة المرور لازم ٨ حروف على الأقل.' }, 400, origin);

  // usernames are unique inside the manager's workspace, not site-wide
  const { data: taken } = await admin
    .from('profiles')
    .select('id')
    .eq('workspace_id', me.workspace_id)
    .eq('username', username)
    .maybeSingle();
  if (taken) return json({ error: 'الاسم ده مستخدم عندك بالفعل، اختار غيره.' }, 400, origin);

  const email = `${username}@${ws.code}.mizan.app`;
  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createErr || !created?.user) {
    return json({ error: createErr?.message || 'مش عارف ينشئ الحساب.' }, 400, origin);
  }

  const { error: profErr } = await admin.from('profiles').insert({
    id: created.user.id,
    role: kind,
    name,
    reg_no: regNo,
    phone: phone || null,
    username,
    workspace_id: me.workspace_id,
    trade: trade || null,
    parent_id: user.id,
    can_add_people: canAddPeople,
  });
  if (profErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return json({ error: profErr.message }, 400, origin);
  }

  return json({ ok: true, id: created.user.id, username, workspace_code: ws.code }, 200, origin);
});
