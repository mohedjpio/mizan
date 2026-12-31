/* ميزان — in-app notifications: list, unread badge, live updates, push settings card */
(function () {
  const U = window.UI;
  const { h, icon, pageHead, empty } = U;

  const state = { items: [], unread: 0, status: { supported: false, permission: 'default', subscribed: false, ios: false, standalone: false }, busy: false, error: '', notice: '' };

  function rel(iso) {
    const t = new Date(iso).getTime();
    if (isNaN(t)) return '';
    const d = Math.max(0, Date.now() - t);
    const m = Math.floor(d / 60000);
    const en = document.documentElement.getAttribute('lang') === 'en';
    if (m < 1) return en ? 'now' : 'دلوقتي';
    if (m < 60) return en ? m + (m === 1 ? ' minute ago' : ' minutes ago') : 'من ' + m + ' دقيقة';
    const hrs = Math.floor(m / 60);
    if (hrs < 24) return en ? hrs + (hrs === 1 ? ' hour ago' : ' hours ago') : 'من ' + hrs + ' ساعة';
    const days = Math.floor(hrs / 24);
    if (days === 1) return en ? 'yesterday' : 'امبارح';
    if (days < 30) return en ? days + ' days ago' : 'من ' + days + ' يوم';
    const dt = new Date(iso);
    return dt.getDate() + '/' + (dt.getMonth() + 1) + '/' + dt.getFullYear();
  }

  function kindIcon(kind) {
    if (kind === 'payment_new') return 'clock';
    if (kind === 'payment_confirmed') return 'check';
    if (kind === 'expense_new') return 'bag';
    return 'bell';
  }

  async function refresh() {
    const sb = window.__sb;
    if (!sb) return;
    const { data } = await sb
      .from('notifications')
      .select('id,kind,title,body,url,read_at,created_at')
      .order('created_at', { ascending: false })
      .limit(40);
    state.items = data || [];
    state.unread = state.items.filter((n) => !n.read_at).length;
  }

  async function refreshStatus() {
    const P = window.PUSH;
    if (!P) return;
    state.status.supported = P.supported();
    state.status.ios = P.isIOS();
    state.status.standalone = P.standalone();
    state.status.permission = P.permission();
    try {
      const sub = await P.current();
      state.status.subscribed = !!sub;
    } catch (e) { state.status.subscribed = false; }
  }

  async function markAllRead() {
    const sb = window.__sb;
    if (!sb || !state.unread) return;
    const ids = state.items.filter((n) => !n.read_at).map((n) => n.id);
    state.unread = 0;
    paintBadges();
    if (!ids.length) return;
    const { error } = await sb.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids);
    if (!error) state.items = state.items.map((n) => (n.read_at ? n : Object.assign({}, n, { read_at: new Date().toISOString() })));
  }

  function paintBadges() {
    document.querySelectorAll('[data-bell-badge]').forEach((el) => {
      const n = state.unread;
      if (n > 0) { el.textContent = n > 9 ? '9+' : String(n); el.removeAttribute('hidden'); }
      else { el.textContent = ''; el.setAttribute('hidden', 'hidden'); }
    });
  }

  function badge() {
    const n = state.unread;
    return `<span class="bell-badge" data-bell-badge${n > 0 ? '' : ' hidden'}>${n > 9 ? '9+' : (n || '')}</span>`;
  }

  function page() {
    const rows = state.items.length
      ? state.items.map((n) => `<a class="notif-row${n.read_at ? '' : ' is-unread'}" href="${h(n.url || '#/notifications')}">
          <span class="notif-ico">${icon(kindIcon(n.kind), 'ico')}</span>
          <span class="notif-body"><strong>${h(n.title)}</strong>${n.body ? `<small>${h(n.body)}</small>` : ''}<em>${h(rel(n.created_at))}</em></span>
          ${n.read_at ? '' : '<span class="notif-dot" aria-label="جديد"></span>'}
        </a>`).join('')
      : empty({ iconName: 'bell', title: 'مفيش إشعارات لسه', text: 'لما يحصل جديد على دفعاتك أو مصروفاتك هيظهر هنا.' });

    return `${pageHead({
      title: 'الإشعارات',
      subtitle: state.unread ? `${state.unread} إشعار جديد` : 'كل حاجة متابعة',
      actions: state.items.length ? `<button class="btn btn-quiet btn-sm" type="button" data-notif-read-all>علّم الكل مقروء</button>` : '',
    })}
      <section class="card"><div class="rows notif-rows">${rows}</div></section>`;
  }

  function settingsCard() {
    const s = state.status;
    const P = window.PUSH;
    let body = '';
    if (!s.supported) {
      body = `<p class="push-note">المتصفح ده مش بيدعم الإشعارات. جرّب Chrome على أندرويد أو Safari على الآيفون بعد ما تضيف ميزان للشاشة الرئيسية.</p>`;
    } else if (s.ios && !s.standalone) {
      body = `<p class="push-note">على الآيفون: اضغط زرار المشاركة في Safari، اختار «إضافة إلى الشاشة الرئيسية»، وبعدها افتح ميزان من الأيقونة وفعّل الإشعارات من هنا.</p>
        <div class="push-actions"><button class="btn btn-quiet btn-sm" type="button" data-push-enable>فعّل الإشعارات</button></div>`;
    } else if (s.permission === 'denied') {
      body = `<p class="push-note">الإشعارات مقفولة من إعدادات المتصفح. افتح إعدادات الموقع في المتصفح واسمح بالإشعارات، وبعدها ارجع هنا.</p>`;
    } else if (s.subscribed) {
      body = `<p class="push-note push-on">${icon('check', 'ico-xs')} الإشعارات مفعّلة على الجهاز ده.</p>
        <div class="push-actions"><button class="btn btn-quiet btn-sm" type="button" data-push-disable>إيقاف على الجهاز ده</button></div>`;
    } else {
      body = `<p class="push-note">فعّل الإشعارات عشان تعرف أول ما تيجي دفعة جديدة أو تتأكد دفعة، من غير ما تفتح التطبيق.</p>
        <div class="push-actions"><button class="btn btn-primary btn-sm" type="button" data-push-enable>${icon('bell', 'ico-xs')} فعّل الإشعارات</button></div>`;
    }
    return `<section class="card form-card push-card">
      <div class="card-head"><div><h2 class="card-title">الإشعارات</h2><p class="card-sub">دفعة جديدة، تأكيد استلام، أو مصروف — على الموبايل مباشرة.</p></div></div>
      ${state.error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(state.error)}</div></div>` : ''}
      ${state.notice ? `<div class="flash flash-inline">${icon('check', 'ico')}<span>${h(state.notice)}</span></div>` : ''}
      ${body}
      <p class="push-note push-fine">الإشعارات بتوصل على الجهاز ده بس. لو دخلت من جهاز تاني، فعّلها من الإعدادات عليه كمان.</p>
    </section>`;
  }

  async function onEnable(render) {
    state.error = '';
    state.notice = '';
    state.busy = true;
    const res = await window.PUSH.enable();
    state.busy = false;
    if (!res || !res.ok) {
      state.error = res && res.reason === 'denied'
        ? 'المتصفح رفض الإشعارات. لازم تسمح بيها من إعدادات الموقع.'
        : res && res.reason === 'unsupported'
          ? 'المتصفح ده مش بيدعم الإشعارات.'
          : 'مش عارف يفعّل الإشعارات دلوقتي. جرّب تاني.';
      await refreshStatus();
      render();
      return;
    }
    state.notice = 'الإشعارات اتفعّلت على الجهاز ده.';
    await refreshStatus();
    await window.PUSH.flush();
    render();
  }

  async function onDisable(render) {
    state.error = '';
    state.notice = '';
    await window.PUSH.disable();
    state.notice = 'الإشعارات اتوقفت على الجهاز ده.';
    await refreshStatus();
    render();
  }

  function bind(root, render) {
    const en = root.querySelector('[data-push-enable]');
    if (en) en.addEventListener('click', () => { en.disabled = true; onEnable(render); });
    const dis = root.querySelector('[data-push-disable]');
    if (dis) dis.addEventListener('click', () => { dis.disabled = true; onDisable(render); });
    const readAll = root.querySelector('[data-notif-read-all]');
    if (readAll) readAll.addEventListener('click', () => { markAllRead().then(() => render()); });
  }

  window.NOTIFY = { state, refresh, refreshStatus, page, settingsCard, bind, badge, markAllRead, paintBadges };
})();
