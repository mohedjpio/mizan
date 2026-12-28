/* ميزان — web push: registration, subscription, permission flow, dispatch flush.
   The VAPID public key is public by design; the private key lives only in a Supabase secret. */
(function () {
  const M = window.MIZAN;
  let reg = null;
  let uid = null;
  let busy = false;

  function supported() {
    return typeof navigator !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }
  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function standalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    } catch (e) { return false; }
  }
  function permission() {
    try { return Notification.permission; } catch (e) { return 'denied'; }
  }
  function b64ToBytes(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const s = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(s);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function keyOf(sub) {
    try { return sub && sub.toJSON ? sub.toJSON().keys.p256dh : ''; } catch (e) { return ''; }
  }

  async function register() {
    if (!supported()) return null;
    if (reg) return reg;
    try {
      reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      return reg;
    } catch (e) { return null; }
  }

  async function current() {
    if (!supported()) return null;
    if (!reg) await register();
    if (!reg) return null;
    try { return await reg.pushManager.getSubscription(); } catch (e) { return null; }
  }

  async function save(sub) {
    if (!window.__sb || !uid || !sub) return false;
    const json = sub.toJSON ? sub.toJSON() : {};
    const keys = json.keys || {};
    const row = {
      profile_id: uid,
      endpoint: sub.endpoint,
      p256dh: keys.p256dh || '',
      auth: keys.auth || '',
      ua: (navigator.userAgent || '').slice(0, 180),
    };
    const { error } = await window.__sb.from('push_subscriptions').upsert(row, { onConflict: 'endpoint' });
    if (error) {
      // upsert needs an update policy path; fall back to insert/update by hand
      const { data: found } = await window.__sb.from('push_subscriptions').select('id').eq('endpoint', sub.endpoint).maybeSingle();
      if (found && found.id) {
        await window.__sb.from('push_subscriptions').update({ profile_id: uid, p256dh: row.p256dh, auth: row.auth, ua: row.ua }).eq('id', found.id);
      } else {
        await window.__sb.from('push_subscriptions').insert(row);
      }
    }
    return true;
  }

  async function enable() {
    if (busy) return { ok: false, reason: 'busy' };
    busy = true;
    try {
      if (!supported()) return { ok: false, reason: 'unsupported' };
      if (!reg) await register();
      if (!reg) return { ok: false, reason: 'no-sw' };
      let perm = permission();
      if (perm === 'default') {
        perm = await Notification.requestPermission();
      }
      if (perm !== 'granted') return { ok: false, reason: perm === 'denied' ? 'denied' : 'dismissed' };
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64ToBytes(M.VAPID_PUBLIC_KEY),
        });
      }
      const saved = await save(sub);
      if (!saved) return { ok: false, reason: 'save' };
      return { ok: true, endpoint: sub.endpoint };
    } catch (e) {
      return { ok: false, reason: 'error', message: (e && e.message) || '' };
    } finally { busy = false; }
  }

  async function disable() {
    const sub = await current();
    if (sub) {
      try {
        if (window.__sb) await window.__sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
      } catch (e) {}
      try { await sub.unsubscribe(); } catch (e) {}
    } else if (window.__sb && uid) {
      try { await window.__sb.from('push_subscriptions').delete().eq('profile_id', uid); } catch (e) {}
    }
    return true;
  }

  /* ask the edge function to deliver anything queued in the last few minutes */
  async function flush() {
    if (!window.__sb) return null;
    try {
      const { data: { session } } = await window.__sb.auth.getSession();
      if (!session) return null;
      const res = await fetch(M.FUNCTIONS_URL + '/push-send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: '{}',
      });
      if (!res.ok) return null;
      return await res.json().catch(() => null);
    } catch (e) { return null; }
  }

  function setUser(user) { uid = user && user.id ? user.id : null; }

  window.PUSH = { supported, isIOS, standalone, permission, register, current, enable, disable, flush, setUser, keyOf };
})();
