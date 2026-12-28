// ميزان — push-send: delivers queued notifications as Web Push.
// Called by the app after a write and on load; safe to call repeatedly (pushed_at guards duplicates).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "jsr:@supabase/supabase-js@2";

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

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsFor(origin), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsFor(req.headers.get("Origin")) });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const pub = Deno.env.get("VAPID_PUBLIC_KEY") || "";
    const priv = Deno.env.get("VAPID_PRIVATE_KEY") || "";
    const subject = Deno.env.get("VAPID_SUBJECT") || "mailto:admin@mizan.app";
    if (!pub || !priv) return json({ error: "vapid keys missing" }, 500, origin);

    const auth = req.headers.get("Authorization") || "";
    const token = auth.replace(/^Bearer\s+/i, "");
    // نداء داخلي من الداتابيز (trigger بعد إنشاء الإشعار) بسر مشترك — من غير توكن مستخدم
    const internalSecret = Deno.env.get("PUSH_INTERNAL_SECRET") || "";
    const provided = req.headers.get("x-mizan-push-secret") || "";
    const isInternal = !!internalSecret && provided === internalSecret;

    const admin = createClient(url, service, { auth: { persistSession: false } });
    if (!isInternal) {
      if (!token) return json({ error: "unauthorized" }, 401, origin);
      const { data: userData, error: userErr } = await admin.auth.getUser(token);
      if (userErr || !userData || !userData.user) return json({ error: "unauthorized" }, 401, origin);
    }

    webpush.setVapidDetails(subject, pub, priv);

    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: rows, error } = await admin
      .from("notifications")
      .select("id,profile_id,title,body,url,created_at")
      .is("pushed_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .limit(30);
    if (error) return json({ error: error.message }, 500, origin);

    let sent = 0;
    const codes: number[] = [];
    let dead = 0;
    let noDevice = 0;
    const failures: string[] = [];

    for (const n of rows || []) {
      const { data: subs } = await admin
        .from("push_subscriptions")
        .select("id,endpoint,p256dh,auth")
        .eq("profile_id", n.profile_id);

      if (!subs || subs.length === 0) {
        noDevice++;
      } else {
        const payload = JSON.stringify({
          title: n.title,
          body: n.body || "",
          url: n.url || "./",
          tag: "mizan-" + n.id,
        });
        for (const s of subs) {
          try {
            const resp = await webpush.sendNotification(
              { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
              payload,
              { TTL: 3600, urgency: "high" },
            );
            sent++;
            codes.push(Number((resp as { statusCode?: number }).statusCode || 201));
            await admin
              .from("push_subscriptions")
              .update({ last_ok_at: new Date().toISOString() })
              .eq("id", s.id);
          } catch (e) {
            const code = (e as { statusCode?: number; status?: number }).statusCode ||
              (e as { status?: number }).status || 0;
            if (code === 404 || code === 410) {
              dead++;
              await admin.from("push_subscriptions").delete().eq("id", s.id);
            } else {
              failures.push(String(code) + ":" + String((e as Error).message || "").slice(0, 80));
            }
          }
        }
      }
      await admin.from("notifications").update({ pushed_at: new Date().toISOString() }).eq("id", n.id);
    }

    return json({ ok: true, queued: (rows || []).length, sent, dead, noDevice, codes, failures: failures.slice(0, 5) }, 200, origin);
  } catch (e) {
    return json({ error: String((e as Error).message || e) }, 500, origin);
  }
});
