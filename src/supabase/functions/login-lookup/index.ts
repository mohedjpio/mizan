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

const DOMAIN = 'mizan.app';
const GENERIC = { error: 'بيانات الدخول غلط.' };

// Finds the workspace a username belongs to and signs the user in, so an engineer
// who lost his workspace link can still log in from the normal login page.
// It only answers with a session after a correct password, so it does not reveal
// which usernames exist.
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsFor(req.headers.get('Origin')) });
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405, origin);

  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return json(GENERIC, 400, origin);
  }
  const username = String(body.username || '').trim().toLowerCase();
  const password = String(body.password || '');
  if (!username || !password) return json(GENERIC, 400, origin);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  // حد بسيط لمحاولات الدخول: لكل IP ولكل اسم مستخدم، في نافذة 5 دقايق.
  // مستخدم عادي مش هيحس بيه، وسكربت بيعدّد الأسماء هيتقفل بسرعة.
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const [ipHit, userHit] = await Promise.all([
    admin.rpc('rate_bump', { p_key: 'll:ip:' + ip, p_limit: 30, p_window_seconds: 300 }),
    admin.rpc('rate_bump', { p_key: 'll:user:' + username, p_limit: 8, p_window_seconds: 300 }),
  ]);
  const blocked = [ipHit.data, userHit.data].find((r: any) => r && r.allowed === false) as any;
  if (blocked) {
    return new Response(
      JSON.stringify({ error: 'محاولات دخول كتير في وقت قصير. استنى شوية وجرّب تاني.' }),
      { status: 429, headers: { ...corsFor(origin), 'Content-Type': 'application/json', 'Retry-After': String(blocked.retry_after || 120) } },
    );
  }

  const { data: people } = await admin
    .from('profiles')
    .select('username,role,workspace_id,workspaces(code)')
    .eq('username', username)
    .limit(5);

  if (!people || !people.length) return json(GENERIC, 401, origin);

  const anon = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { auth: { persistSession: false } },
  );

  for (const p of people as any[]) {
    const code = p.workspaces && p.workspaces.code ? String(p.workspaces.code) : '';
    const email = (p.role === 'manager' || p.role === 'super_admin' || !code)
      ? `${username}@${DOMAIN}`
      : `${username}@${code}.${DOMAIN}`;
    const { data, error } = await anon.auth.signInWithPassword({ email, password });
    if (!error && data && data.session) {
      return json({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        workspace_code: code,
      }, 200, origin);
    }
  }
  return json(GENERIC, 401, origin);
});
