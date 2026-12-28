/* ميزان — media: signed URLs for private storage, client-side square compression, uploads */
(function () {
  const M = window.MIZAN;
  const sb = () => window.__sb || (window.__sb = window.supabase.createClient(M.SUPABASE_URL, M.SUPABASE_KEY));
  async function ready() {
    const c = sb();
    const { data } = await c.auth.getSession();
    return { c, session: data && data.session };
  }
  const memo = {};
  const TTL = 50 * 60 * 1000;

  async function sign(bucket, path) {
    if (!bucket || !path) return '';
    const k = bucket + '/' + path;
    const hit = memo[k];
    if (hit && Date.now() - hit.at < TTL) return hit.url;
    const { c } = await ready();
    const { data } = await c.storage.from(bucket).createSignedUrl(path, 3600);
    if (!data || !data.signedUrl) return '';
    memo[k] = { url: data.signedUrl, at: Date.now() };
    return data.signedUrl;
  }

  function toInitials(img) {
    if (img.getAttribute('data-fallback') === '1') return;
    img.setAttribute('data-fallback', '1');
    const name = (img.getAttribute('alt') || '').trim();
    const initials = name.split(/\s+/).slice(0, 2).map((p) => p.charAt(0)).join('') || '؟';
    const span = document.createElement('span');
    span.className = img.className;
    span.textContent = initials;
    span.setAttribute('data-avatar-fallback', '1');
    if (img.parentNode) img.parentNode.replaceChild(span, img);
  }

  async function hydrate(root) {
    const imgs = Array.prototype.slice.call((root || document).querySelectorAll('img[data-media]:not([data-signed])'));
    await Promise.all(imgs.map(async (img) => {
      const raw = img.getAttribute('data-media') || '';
      const idx = raw.indexOf('/');
      if (idx < 1) { toInitials(img); return; }
      img.setAttribute('data-signed', '1');
      img.addEventListener('error', () => toInitials(img), { once: true });
      const url = await sign(raw.slice(0, idx), raw.slice(idx + 1));
      if (url) img.src = url;
      else toInitials(img);
    }));
  }

  /* signed URLs expire after an hour: re-sign periodically and when the tab comes back */
  const REFRESH_EVERY = 40 * 60 * 1000;
  function refreshAll() {
    const now = Date.now();
    Object.keys(memo).forEach((k) => { if (now - (memo[k].at || 0) > REFRESH_EVERY) delete memo[k]; });
    const imgs = Array.prototype.slice.call(document.querySelectorAll('img[data-media][data-signed]'));
    if (!imgs.length) return;
    imgs.forEach((img) => img.removeAttribute('data-signed'));
    hydrate(document);
  }
  setInterval(refreshAll, REFRESH_EVERY);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshAll(); });

  function forget(bucket, path) { delete memo[bucket + '/' + path]; }

  async function upload(bucket, path, blob, opts) {
    const { c, session } = await ready();
    if (!session) throw new Error('no session');
    const { error } = await c.storage.from(bucket).upload(path, blob, {
      upsert: !!(opts && opts.upsert), contentType: 'image/jpeg', cacheControl: '3600',
    });
    if (error) throw error;
    forget(bucket, path);
  }

  /* centre-crop to a square and downscale */
  function compress(file, size, quality, opts) {
    const square = !opts || opts.square !== false;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read failed'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('decode failed'));
        img.onload = () => {
          const c = document.createElement('canvas');
          const ctx = c.getContext('2d');
          if (square) {
            const s = Math.min(img.width, img.height);
            c.width = size; c.height = size;
            ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
          } else {
            const k = Math.min(1, size / Math.max(img.width, img.height));
            c.width = Math.round(img.width * k) || 1;
            c.height = Math.round(img.height * k) || 1;
            ctx.drawImage(img, 0, 0, c.width, c.height);
          }
          c.toBlob((b) => (b ? resolve(b) : reject(new Error('encode failed'))), 'image/jpeg', quality || 0.82);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  window.MEDIA = { sign, hydrate, upload, compress, forget, refreshAll };
})();
