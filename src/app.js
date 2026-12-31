/* ميزان — boot, auth, router, data and actions */
(function () {
  const M = window.MIZAN;
  const U = window.UI;
  const { h, icon, money } = U;
  const sb = window.supabase.createClient(M.SUPABASE_URL, M.SUPABASE_KEY);
  window.SB = sb;
  window.__sb = sb;
  const app = document.getElementById('app');

  const state = {
    user: null, engineers: [], laborers: [], workEntries: [], payments: [], expenses: [], projects: [],
    filters: {
      payments: { status: 'all', method: 'all', q: '', from: '', to: '', trade: 'all' },
      expenses: { q: '', from: '', to: '' },
      eng: { q: '', from: '', to: '' },
      team: { q: '', trade: 'all' },
    },
    statementMonth: '', preselect: '', flash: '', flashWarn: false, flashRoute: null, loginUser: '', signupDraft: null, route: '/login',
    engDraft: null, expDraft: null, engProject: '',
    dataLoaded: false, loginNotice: '', workspaceCode: '', workspace: null,
    adminManagers: [], adminCodes: [], adminTotals: null, adminCodeJustIssued: '', passwordNotice: '',
    adminOverview: null, adminCharts: null, chartsLoaded: false,
    archive: null, archiveLoaded: false, deletedPeople: [],
    secEvents: [], secKind: 'all', secSev: 'all', secLoadedAt: 0,
    projectMembers: [], workerBudgets: [], invoices: [],
    preselectProject: '',
    photoError: '', photoBusy: false,
  };

  const FLASH = {
    payment: 'اتسجلت الدفعة وبقت مستنية تأكيد المهندس.',
    engineer: 'اتضاف الشخص للفريق، وبيانات الدخول جاهزة تسلمها له.',
    confirm: 'تم تأكيد استلام الدفعة.',
    expense: 'اتسجل المصروف.',
    paymentUpdated: 'اتحفظت تعديلات الدفعة.',
    paymentDeleted: 'اتحذفت الدفعة.',
    project: 'اتضاف المشروع بميزانيته.',
    workerBudget: 'اتحفظ بادجيت الصنايعي على المشروع (سري — بيظهر للمدير بس).',
    invoice: 'اتحفظت الفاتورة بصورتها.',
  };

  /* ---------- small caches: profile (localStorage) + data snapshot (sessionStorage) ---------- */
  const PROFILE_KEY = 'mizan.profile.v2';
  const DATA_KEY = 'mizan.data.v3.';
  const PROFILE_TTL = 15 * 60 * 1000;

  function readProfileCache(uid) {
    try {
      const c = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
      return c && c.id === uid ? c : null;
    } catch (e) { return null; }
  }
  function writeProfileCache(u) {
    try { localStorage.setItem(PROFILE_KEY, JSON.stringify(Object.assign({}, u, { _ts: Date.now() }))); } catch (e) {}
  }
  function clearProfileCache() {
    try { localStorage.removeItem(PROFILE_KEY); } catch (e) {}
  }
  function attachProjects() {
    const map = {};
    (state.projects || []).forEach((pr) => { map[pr.id] = pr.name; });
    (state.payments || []).forEach((pay) => { pay.project_name = pay.project_id ? (map[pay.project_id] || '') : ''; });
  }

  function saveData() {
    if (!state.user) return;
    try {
      sessionStorage.setItem(DATA_KEY + state.user.id, JSON.stringify({
        workspace: state.workspace, engineers: state.engineers, laborers: state.laborers, workEntries: state.workEntries, payments: state.payments, expenses: state.expenses,
        adminManagers: state.adminManagers, adminCodes: state.adminCodes, adminTotals: state.adminTotals,
        projects: state.projects, workerBudgets: state.workerBudgets, invoices: state.invoices,
      }));
    } catch (e) {}
  }
  function readData() {
    if (!state.user) return null;
    try { return JSON.parse(sessionStorage.getItem(DATA_KEY + state.user.id) || 'null'); } catch (e) { return null; }
  }
  function clearData() {
    if (!state.user) return;
    try { sessionStorage.removeItem(DATA_KEY + state.user.id); } catch (e) {}
  }

  const loginView = (error, notice) => `
    <div class="auth-shell">
      <section class="auth-brand"><div class="auth-brand-inner">
        <div class="auth-logo"><img class="brand-logo lg" src="./favicon.svg" alt="ميزان" width="56" height="56"><span class="auth-logo-text">${U.wordmark('wm-lg')}<small>حسابات الفريق</small></span></div>
        <h2>كل جنيه مسجّل،<br>وكل دفعة متأكدة.</h2>
        <p class="auth-lead">سجّل مدفوعات المهندسين بطريقتها، والمهندس نفسه يأكد الاستلام من صفحته. الحساب واضح للطرفين.</p>
        <ul class="auth-list">
          <li>${icon('check', 'ico')} دفعات كاش ومحفظة وإنستاباي في مكان واحد</li>
          <li>${icon('check', 'ico')} تأكيد الاستلام من صفحة المهندس</li>
          <li>${icon('check', 'ico')} تقارير وإجماليات لكل مهندس وكل طريقة دفع</li>
        </ul>
        <div class="auth-foot">ميزان · بيانات محفوظة على Supabase</div>
      </div></section>
      <section class="auth-form-wrap"><div class="auth-card">
        <div class="auth-card-head"><div class="auth-mini-brand"><img class="brand-logo sm" src="./favicon.svg" alt="ميزان" width="28" height="28"><span class="auth-mini-text">${U.wordmark('wm-xs')}<small>حسابات الفريق</small></span></div>
          <h1>تسجيل الدخول</h1><p>ادخل باسم المستخدم وكلمة المرور اللي جالك من مدير المشروع.</p>${state.workspaceCode ? `<p class="auth-hint">مساحة العمل: <b dir="ltr">${h(state.workspaceCode)}</b></p>` : ''}</div>
        ${notice ? `<div class="flash flash-inline">${icon('check', 'ico')}<span>${h(notice)}</span></div>` : ''}
        ${error ? `<div class="alert">${icon('alert', 'ico')}<span>${h(error)}</span></div>` : ''}
        <form class="form" data-form="login">
          <label class="field"><span class="field-label">اسم المستخدم</span><span class="input-wrap">${icon('user', 'ico input-ico')}<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: ahmed.hassan" value="${h(state.loginUser || '')}" required></span></label>
          <label class="field"><span class="field-label">كلمة المرور</span><span class="input-wrap">${icon('lock', 'ico input-ico')}<input name="password" type="password" autocomplete="current-password" placeholder="••••••••" required><button class="eye" type="button" data-toggle-password aria-label="إظهار">${icon('eye', 'ico')}</button></span></label>
          <button class="btn btn-primary btn-block" type="submit">دخول</button>
        </form>
        <p class="auth-hint">مش عندك حساب؟ اطلب من مدير المشروع يضيفك.${M.SIGNUP_ENABLED ? '<br><a class="auth-link" href="#/signup">إنشاء حساب مدير</a>' : ''}</p>
      </div></section>
    </div>`;

  const signupView = (error) => `
    <div class="auth-shell">
      <section class="auth-brand"><div class="auth-brand-inner">
        <div class="auth-logo"><img class="brand-logo lg" src="./favicon.svg" alt="ميزان" width="56" height="56"><span class="auth-logo-text">${U.wordmark('wm-lg')}<small>حسابات الفريق</small></span></div>
        <h2>حساب مدير جديد،<br>بكود الدخول بس.</h2>
        <p class="auth-lead">التسجيل هنا للمدرين فقط. من غير كود الدخول الصحيح الحساب مش بيتعمل.</p>
        <ul class="auth-list">
          <li>${icon('check', 'ico')} كل مدير بيدخل بكوده الخاص</li>
          <li>${icon('check', 'ico')} بيانات المهندسين بتتضاف من عند المدير</li>
          <li>${icon('check', 'ico')} نفس الصلاحيات: كل الدفعات والتقارير</li>
        </ul>
        <div class="auth-foot">ميزان · بيانات محفوظة على Supabase</div>
      </div></section>
      <section class="auth-form-wrap"><div class="auth-card">
        <div class="auth-card-head"><div class="auth-mini-brand"><img class="brand-logo sm" src="./favicon.svg" alt="ميزان" width="28" height="28"><span class="auth-mini-text">${U.wordmark('wm-xs')}<small>حسابات الفريق</small></span></div>
          <h1>إنشاء حساب مدير</h1><p>اعمل حسابك وابدأ تضيف مهندسينك ومدفوعاتك في مساحة خاصة بيك.</p></div>
        ${error ? `<div class="alert">${icon('alert', 'ico')}<span>${h(error)}</span></div>` : ''}
        <form class="form" data-form="signup">
          <label class="field"><span class="field-label">كود الدخول</span><span class="input-wrap">${icon('key', 'ico input-ico')}<input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="MZ-XXXX-XXXX" value="${h((state.signupDraft || {}).code || '')}" required></span><small class="field-hint">الكود اللي وصلك من مسؤول التطبيق، بيتستخدم مرة واحدة.</small></label>
          <label class="field"><span class="field-label">الاسم</span><span class="input-wrap">${icon('user', 'ico input-ico')}<input name="name" autocomplete="name" placeholder="مثال: محمد حسن" value="${h((state.signupDraft || {}).name || '')}" required></span></label>
          <label class="field"><span class="field-label">اسم المستخدم</span><span class="input-wrap">${icon('user', 'ico input-ico')}<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="مثال: mohamed.hassan" value="${h((state.signupDraft || {}).username || '')}" required></span></label>
          <label class="field"><span class="field-label">كلمة المرور</span><span class="input-wrap">${icon('lock', 'ico input-ico')}<input name="password" type="password" autocomplete="new-password" placeholder="8 حروف على الأقل" minlength="8" value="${h((state.signupDraft || {}).password || '')}" required><button class="eye" type="button" data-toggle-password aria-label="إظهار">${icon('eye', 'ico')}</button></span></label>
          <button class="btn btn-primary btn-block" type="submit">إنشاء الحساب</button>
        </form>
        <p class="auth-hint">عندك حساب؟ <a class="auth-link" href="#/login">تسجيل الدخول</a></p>
        <p class="auth-hint">كل مدير ليه مساحة لوحده، ومحدش بيشوف بيانات حد تاني.</p>
      </div></section>
    </div>`;

  const photoCard = () => `<section class="card photo-card">
      <div class="photo-row">
        ${U.avatar(state.user.name, 'xl', state.user.avatar_path ? 'avatars/' + state.user.avatar_path : '')}
        <div class="photo-text">
          <strong>صورتك</strong>
          <small>بتظهر للمهندسين اللي بتتعامل معاهم وفي قايمة المدراء.</small>
        </div>
        <label class="btn btn-quiet btn-sm photo-pick">تغيير الصورة<input type="file" accept="image/*" data-avatar-input hidden></label>
      </div>
      ${state.photoError ? `<div class="alert">${U.icon('alert', 'ico')}<div>${U.h(state.photoError)}</div></div>` : ''}
      ${state.photoBusy ? `<div class="card-sub">جاري الرفع…</div>` : ''}
    </section>`;

  const settingsView = (error, notice) => {
    const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const lang = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar';
    const role = state.user.role === 'super_admin' ? 'مسؤول التطبيق' : (state.user.role === 'manager' ? 'مدير المشروعات' : 'مهندس');
    return `${U.pageHead({ title: 'الإعدادات', subtitle: 'صورتك، كلمة المرور، والوضع واللغة — كله في مكان واحد.' })}
    ${photoCard()}
    ${window.NOTIFY ? window.NOTIFY.settingsCard() : ''}
    ${window.BACKUP ? window.BACKUP.settingsCard(state) : ''}
    <section class="card form-card">
      <div class="card-head"><div><h2 class="card-title">التفضيلات</h2><p class="card-sub">الوضع واللغة بيتحفظوا على الجهاز ده.</p></div></div>
      <div class="pref-row"><div class="pref-label"><strong>الوضع</strong><small>نهاري أو ليلي</small></div>
        <div class="prefs"><button class="btn btn-quiet btn-sm ${theme === 'light' ? 'is-on' : ''}" type="button" data-theme-set="light">${icon('spark', 'ico-xs')} نهاري</button><button class="btn btn-quiet btn-sm ${theme === 'dark' ? 'is-on' : ''}" type="button" data-theme-set="dark">${icon('spark', 'ico-xs')} ليلي</button></div></div>
      <div class="pref-row"><div class="pref-label"><strong>اللغة</strong><small>عربي أو إنجليزي</small></div>
        <div class="prefs"><button class="btn btn-quiet btn-sm ${lang === 'ar' ? 'is-on' : ''}" type="button" data-lang-set="ar">العربية</button><button class="btn btn-quiet btn-sm ${lang === 'en' ? 'is-on' : ''}" type="button" data-lang-set="en">English</button></div></div>
    </section>
    <section class="card form-card">
      <div class="card-head"><div><h2 class="card-title">الحساب</h2><p class="card-sub">بياناتك في ميزان.</p></div></div>
      <div class="info-rows">
        <div class="info-row"><span>الاسم</span><strong>${h(state.user.name || '')}</strong></div>
        <div class="info-row"><span>اسم المستخدم</span><strong>${h(state.user.username || '')}</strong></div>
        <div class="info-row"><span>الدور</span><strong>${h(role)}</strong></div>
      </div>
    </section>
    <form class="card form-card" data-form="password">
      <div class="card-head"><div><h2 class="card-title">كلمة المرور</h2><p class="card-sub">غيّرها وهنطلعك من أي جهاز تاني.</p></div></div>
      ${notice ? `<div class="flash flash-inline">${icon('check', 'ico')}<span>${h(notice)}</span></div>` : ''}
      ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
      <div class="form-grid">
        <label class="field"><span class="field-label">كلمة المرور الحالية</span><span class="input-wrap">${icon('lock', 'ico input-ico')}<input name="current" type="password" autocomplete="current-password" placeholder="••••••••" required><button class="eye" type="button" data-toggle-password aria-label="إظهار">${icon('eye', 'ico')}</button></span></label>
        <label class="field"><span class="field-label">كلمة المرور الجديدة</span><span class="input-wrap">${icon('key', 'ico input-ico')}<input name="next" type="password" autocomplete="new-password" placeholder="8 حروف على الأقل" minlength="8" required><button class="eye" type="button" data-toggle-password aria-label="إظهار">${icon('eye', 'ico')}</button></span><small class="field-hint">٨ حروف على الأقل.</small></label>
        <label class="field"><span class="field-label">تأكيد كلمة المرور</span><span class="input-wrap">${icon('key', 'ico input-ico')}<input name="confirm" type="password" autocomplete="new-password" placeholder="اكتبها تاني" minlength="8" required><button class="eye" type="button" data-toggle-password aria-label="إظهار">${icon('eye', 'ico')}</button></span></label>
      </div>
      <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} حفظ كلمة المرور</button></div>
    </form>
    <section class="card form-card">
      <div class="card-head"><div><h2 class="card-title">الخروج</h2><p class="card-sub">تقدر ترجع تدخل في أي وقت.</p></div></div>
      <div class="form-actions"><button class="btn btn-quiet" type="button" data-logout>${icon('logout', 'ico-xs')} خروج من الحساب</button></div>
    </section>`;
  };

  function captureFormValues() {
    const f = document.querySelector('.page [data-form]');
    if (!f) return null;
    const vals = {};
    f.querySelectorAll('input,select,textarea').forEach((el) => {
      if (!el.name || el.type === 'file' || el.type === 'password') return;
      if (el.type === 'radio' || el.type === 'checkbox') { if (el.checked) vals[el.name] = el.value; return; }
      if (el.value) vals[el.name] = el.value;
    });
    return { key: f.getAttribute('data-form'), route: state.route, vals };
  }

  function restoreFormValues(snap) {
    if (!snap || snap.route !== state.route) return;
    const f = document.querySelector('.page [data-form="' + snap.key + '"]');
    if (!f) return;
    Object.keys(snap.vals).forEach((name) => {
      f.querySelectorAll('[name="' + name + '"]').forEach((el) => {
        if (el.type === 'radio' || el.type === 'checkbox') el.checked = (el.value === snap.vals[name]);
        else if (!el.value) el.value = snap.vals[name];
      });
    });
  }

  function render() {
    const formSnap = captureFormValues();
    const r = state.route;
    // رسالة نجاح/تحذير بتخص الشاشة اللي ظهرت عليها بس، مش تفضل معاك لصفحة تانية
    if (state.flash && state.flashRoute && state.flashRoute !== r) { state.flash = ''; state.flashWarn = false; state.flashRoute = null; }
    if (!state.user) {
      app.innerHTML = (r === '/signup' && M.SIGNUP_ENABLED) ? signupView(state.formError) : loginView(state.loginError, state.loginNotice);
      if (window.I18N) window.I18N.apply(app);
      if (window.MEDIA) window.MEDIA.hydrate(app);
      bind();
      return;
    }
    const mgr = state.user.role === 'manager' || state.user.role === 'super_admin' || state.user.role === 'engineer';
    const soloEng = state.user.role === 'engineer' && state.user.can_add_people !== true;
    if (soloEng && r.indexOf('/engineers') === 0) { location.replace('#/me'); return; }
    let active = 'dashboard';
    let content = '';

    if (r === '/settings' || r === '/account/password') {
      active = 'settings';
      content = settingsView(state.formError, state.passwordNotice);
    } else if (state.user.role === 'super_admin' && r === '/security') {
      active = 'security';
      content = Admin.security(state);
    } else if (state.user.role === 'super_admin' && r === '/admin') {
      active = 'admin';
      content = Admin.dashboard(state);
    } else if (state.user.role === 'super_admin' && r === '/admin/managers') {
      active = 'admin-managers';
      content = Admin.directory(state, 'managers');
    } else if (state.user.role === 'super_admin' && r.startsWith('/admin/manager/')) {
      active = 'admin';
      content = Admin.managerDetail(state, r.split('/')[3]);
    } else if (state.user.role === 'super_admin' && /^\/admin\/(projects|engineers|workers|payments)$/.test(r)) {
      active = 'admin';
      content = Admin.directory(state, r.split('/')[2]);
    } else if (r === '/archive' && state.user && (state.user.role === 'manager' || state.user.role === 'engineer' || state.user.role === 'super_admin')) {
      active = 'archive';
      content = window.Archive.view(state);
    } else if (mgr) {
      if (r === '/engineers') { active = 'engineers'; content = Manager.engineers(state); }
      else if (r === '/engineers/new') { active = 'engineers'; content = Manager.engineerForm(state, state.formError); }
      else if (r.startsWith('/engineers/') && r.endsWith('/statement')) {
        active = 'engineers';
        const sid = r.split('/')[2];
        const lab = (state.laborers || []).find((x) => String(x.id) === String(sid));
        content = lab ? LABOR.statement(state, lab, LABOR.entriesOf(state, sid)) : Manager.statement(state, sid);
      }
      else if (r.startsWith('/engineers/')) {
        active = 'engineers';
        const pid = r.split('/')[2];
        const lab = (state.laborers || []).find((x) => String(x.id) === String(pid));
        content = lab ? LABOR.detail(state, pid) : Manager.engineerDetail(state, pid);
      }
      else if (r === '/projects') { active = 'projects'; content = Projects.list(state); }
      else if (r === '/projects/new') { active = 'projects'; content = Projects.form(state, state.formError); }
      else if (r.startsWith('/projects/')) { active = 'projects'; content = Projects.detail(state, r.split('/')[2]); }
      else if (r === '/payments/new') { active = 'payments'; content = Manager.paymentForm(state, state.formError); }
      else if (r.startsWith('/payments/') && r.endsWith('/edit')) {
        active = 'payments';
        const pid = r.split('/')[2];
        const pay = (state.payments || []).find((p) => String(p.id) === String(pid));
        const mineToEdit = pay && (!pay.created_by || String(pay.created_by) === String(state.user.id)
          || state.user.role === 'super_admin');
        content = !pay ? Manager.payments(state)
          : (mineToEdit ? Manager.paymentForm(state, state.formError, pay) : Manager.refused('payment'));
      }
      else if (r === '/payments') { active = 'payments'; content = Manager.payments(state); }
      else if (r.startsWith('/payments/') && !r.endsWith('/edit') && r !== '/payments/new') { active = 'payments'; content = Manager.paymentDetail(state, r.split('/')[2]); }
      else if (r === '/analytics') { active = 'analytics'; content = Manager.analytics(state); }
      else if (r === '/expenses') { active = 'expenses'; content = Manager.expenses(state); }
      else if (r === '/expenses/new') { active = 'expenses'; content = Manager.expenseForm(state, state.formError); }
      else if (r === '/expenses/invoices') { active = 'expenses'; content = Manager.invoices(state); }
      else if (r === '/expenses/invoices/new') { active = 'expenses'; content = Manager.invoiceForm(state, state.formError); }
      else if (r === '/notifications') { active = 'notifications'; content = window.NOTIFY.page(); }
      else if (r.startsWith('/laborers/') && r.endsWith('/work/new')) { active = 'engineers'; content = LABOR.workForm(state, r.split('/')[2]); }
      else if (r.startsWith('/laborers/') && r.endsWith('/edit')) { active = 'engineers'; content = (function () { const parts = r.split('/'); const entry = (state.workEntries || []).find((x) => String(x.id) === String(parts[4])); if (!entry) return LABOR.detail(state, parts[2]); const mineToEdit = !entry.created_by || String(entry.created_by) === String(state.user.id) || state.user.role === 'super_admin'; return mineToEdit ? LABOR.workForm(state, parts[2], entry) : Manager.refused('work'); })(); }
      else if (r.startsWith('/laborers/')) { active = 'engineers'; content = LABOR.detail(state, r.split('/')[2]); }
      else if (r === '/me/payments') { active = 'payments'; content = Engineer.payments(state); }
      else if (r === '/me/expenses') { active = 'expenses'; content = Engineer.expenses(state); }
      else if (r === '/me/expenses/new') { active = 'expenses'; content = Engineer.expenseForm(state, state.formError); }
      else if (state.user.role === 'engineer') { active = 'home'; content = Engineer.home(state); }
      else { content = Manager.dashboard(state); }
    } else if (state.user && state.user.role === 'laborer') {
      active = 'home';
      if (r === '/notifications') { active = 'notifications'; content = window.NOTIFY.page(); }
      else { content = LABOR.home(state); }
    } else {
      active = 'home';
      if (r === '/me/payments') { active = 'payments'; content = Engineer.payments(state); }
      else if (r === '/me/expenses') { active = 'expenses'; content = Engineer.expenses(state); }
      else if (r === '/me/expenses/new') { active = 'expenses'; content = Engineer.expenseForm(state, state.formError); }
      else if (r === '/notifications') { active = 'notifications'; content = window.NOTIFY.page(); }
      else { content = Engineer.home(state); }
    }
    const hasTeam = !!(state.user && (state.user.role === 'manager' || state.user.role === 'super_admin'
      || (state.user.role === 'engineer' && state.user.can_add_people === true)));
    app.innerHTML = U.shell(state.user, active, content, state.flash, { unread: window.NOTIFY ? window.NOTIFY.state.unread : 0, hasTeam, flashWarn: state.flashWarn });
    restoreFormValues(formSnap);
    if (window.I18N) window.I18N.apply(app);
    if (window.MEDIA) window.MEDIA.hydrate(app);
    bind();
    window.scrollTo({ top: 0 });
  }

  function applyData(d) {
    if (!d) return;
    if (d.workspace) state.workspace = d.workspace;
    if (d.adminManagers) state.adminManagers = d.adminManagers;
    if (d.adminCodes) state.adminCodes = d.adminCodes;
    if (d.adminTotals) state.adminTotals = d.adminTotals;
    if (Array.isArray(d.projects)) state.projects = d.projects;
    if (Array.isArray(d.projectMembers)) state.projectMembers = d.projectMembers;
    if (Array.isArray(d.workerBudgets)) state.workerBudgets = d.workerBudgets;
    if (Array.isArray(d.invoices)) state.invoices = d.invoices;
    if (state.user && state.user.role === 'engineer') {
      const allPeople = d.people || d.engineers || [];
      state.engineers = allPeople.filter((p) => !p.deleted_at);
      state.deletedPeople = allPeople.filter((p) => p.deleted_at);
      state.laborers = [];
      const nm = {};
      const tr = {};
      const av = {};
      allPeople.forEach((e) => { nm[e.id] = e.name; tr[e.id] = e.trade || ''; av[e.id] = e.avatar_path || ''; });
      nm[state.user.id] = state.user.name;
      tr[state.user.id] = state.user.trade || '';
      state.payments = (d.payments || []).map((p) => Object.assign({}, p, { engineer_name: nm[p.engineer_id] || '', engineer_trade: tr[p.engineer_id] || '', engineer_avatar: av[p.engineer_id] || '' }));
      state.expenses = (d.expenses || []).map((e) => Object.assign({}, e, { engineer_name: nm[e.engineer_id] || '', engineer_trade: tr[e.engineer_id] || '' }));
      state.workEntries = [];
    } else if (state.user && (state.user.role === 'manager' || state.user.role === 'super_admin')) {
      const allEng = d.engineers || [];
      const allLab = d.laborers || [];
      state.engineers = allEng.filter((p) => !p.deleted_at);
      state.laborers = allLab.filter((p) => !p.deleted_at);
      state.deletedPeople = allEng.filter((p) => p.deleted_at).concat(allLab.filter((p) => p.deleted_at));
      const lnames = {};
      allLab.forEach((x) => { lnames[x.id] = x.name; });
      state.workEntries = (d.work_entries || []).map((w) => Object.assign({}, w, { laborer_name: lnames[w.laborer_id] || '' }));
      const names = {};
      const avs = {};
      const trades = {};
      allEng.concat(allLab).forEach((e) => { names[e.id] = e.name; avs[e.id] = e.avatar_path || ''; trades[e.id] = e.trade || ''; });
      state.payments = (d.payments || []).map((p) => Object.assign({}, p, { engineer_name: names[p.engineer_id] || '', engineer_avatar: avs[p.engineer_id] || '', engineer_trade: trades[p.engineer_id] || '' }));
      state.expenses = (d.expenses || []).map((e) => Object.assign({}, e, { engineer_name: names[e.engineer_id] || '', engineer_trade: trades[e.engineer_id] || '' }));
    } else if (state.user && state.user.role === 'laborer') {
      state.workEntries = d.work_entries || d.workEntries || [];
      state.payments = d.payments || [];
    } else {
      state.engineers = [];
      state.payments = d.payments || [];
      state.expenses = d.expenses || [];
    }
    state.dataLoaded = true;
    attachProjects();
    saveData();
  }

  async function loadProfile(session) {
    if (!session) { state.user = null; return; }
    const cached = readProfileCache(session.user.id);
    if (cached && Date.now() - (cached._ts || 0) < PROFILE_TTL) { state.user = cached; return; }
    const { data, error } = await sb.from('profiles')
      .select('id,role,name,reg_no,phone,username,workspace_id,avatar_path,can_add_people,trade,deleted_at')
      .eq('id', session.user.id)
      .maybeSingle();
    if (error || !data) {
      stopLive();
      let st = null;
      try { const r = await sb.rpc('my_status'); st = r && r.data; } catch (e) {}
      await sb.auth.signOut();
      clearProfileCache();
      state.user = null;
      state.loginError = (st && st.deleted)
        ? 'الحساب ده اتشال من الفريق، فمش بيقدر يدخل. كلّم مدير المشروع لو ده حصل بالغلط.'
        : (st && st.suspended ? 'الحساب ده موقوف. كلّم مسؤول التطبيق.' : 'الحساب ده مش مربوط بتطبيق ميزان. كلّم مدير المشروع.');
      return;
    }
    if (data.deleted_at) {
      stopLive();
      await sb.auth.signOut();
      clearProfileCache();
      state.user = null;
      state.loginError = 'الحساب ده اتشال من الفريق، فمش بيقدر يدخل. كلّم مدير المشروع لو ده حصل بالغلط.';
      return;
    }
    state.user = data;
    if (!state.engProject) { try { state.engProject = localStorage.getItem('mizan.engProject') || ''; } catch (e) {} }
    writeProfileCache(data);
  }

  async function loadData(force) {
    if (!state.user) return;
    if (state.dataLoaded && !force) return;
    const isAdmin = state.user.role === 'super_admin';
    const fn = (state.user.role === 'manager' || isAdmin) ? 'manager_data'
      : (state.user.role === 'laborer' ? 'laborer_data' : 'engineer_data');
    const canProjects = state.user.role === 'manager' || isAdmin || state.user.role === 'engineer';
    const _r = await Promise.all([
      sb.rpc(fn),
      isAdmin ? loadAdmin() : Promise.resolve(null),
      canProjects ? sb.rpc('projects_summary') : Promise.resolve(null),
      canProjects ? sb.from('project_members').select('project_id,profile_id') : Promise.resolve(null),
      sb.from('payments').select('id,created_by,project_id'),
      (state.user.role === 'manager' || isAdmin) ? sb.from('expenses').select('id,created_by,project_id') : Promise.resolve(null),
      (state.user.role === 'manager' || isAdmin) ? sb.from('project_worker_budgets').select('project_id,profile_id,budget_cents') : Promise.resolve(null),
      (state.user.role === 'manager' || isAdmin) ? sb.from('invoices').select('id,project_id,item,reason,amount_cents,invoice_date,photo_path,created_at') : Promise.resolve(null),
    ]);
    const data = _r[0].data;
    const error = _r[0].error;
    const projRes = _r[2];
    if (error) {
      const msg = String(error.message || '') + ' ' + String(error.code || '');
      if (/JWT|401|invalid|expired/i.test(msg)) {
        await sb.auth.signOut();
        clearProfileCache();
        state.user = null;
        state.loginError = 'الجلسة انتهت. ادخل تاني.';
        return;
      }
      return;
    }
    applyData(data || {});
    if (projRes && !projRes.error) { state.projects = projRes.data || []; attachProjects(); saveData(); }
    const memRes = _r[3];
    if (memRes && !memRes.error && memRes.data) state.projectMembers = memRes.data;
    const stamp = (rows, list, key) => {
      if (!rows || rows.error || !rows.data) return list;
      const m = {}; const m2 = {};
      rows.data.forEach((r) => { m[String(r.id)] = r.created_by; if (r.project_id) m2[String(r.id)] = r.project_id; });
      return list.map((x) => Object.assign({}, x, { created_by: m[String(x.id)] || x.created_by || null, project_id: m2[String(x.id)] || x.project_id || null }));
    };
    state.payments = stamp(_r[4], state.payments || [], 'payments');
    state.expenses = stamp(_r[5], state.expenses || [], 'expenses');
    const wbRes = _r[6];
    if (wbRes && !wbRes.error && wbRes.data) state.workerBudgets = wbRes.data;
    const invRes = _r[7];
    if (invRes && !invRes.error && invRes.data) state.invoices = invRes.data;
    saveData();
  }

  async function loadAdminOverview() {
    const { data, error } = await sb.rpc('admin_overview');
    if (!error && data) state.adminOverview = data;
  }

  async function loadAdminDirectory(kind, q, page) {
    const per = 50;
    const { data, error } = await sb.rpc('admin_directory', { p_kind: kind, p_q: q || '', p_limit: per, p_offset: (page || 0) * per });
    state.adminList = (!error && data) ? { kind, q: q || '', page: page || 0, total: data.total || 0, rows: data.rows || [] }
      : { kind, q: q || '', page: page || 0, total: 0, rows: [] };
  }

  async function loadArchive() {
    const { data, error } = await sb.rpc('archive_items');
    state.archiveLoaded = true;
    if (!error && data) state.archive = data;
  }

  async function loadAdminCharts() {
    const { data, error } = await sb.rpc('admin_charts', { p_top: 8 });
    state.chartsLoaded = true;
    if (!error && data) state.adminCharts = data;
  }

  async function loadAdminManager(id) {
    const { data, error } = await sb.rpc('admin_manager_detail', { p_id: id });
    state.adminManagerDetail = (!error && data) ? data : null;
  }

  async function loadAdmin() {
    await loadAdminOverview();
    if (state.route === '/admin') await loadAdminCharts();
    if (state.route && state.route.indexOf('/admin/manager/') === 0) {
      await loadAdminManager(state.route.split('/')[3]);
    }
    if (state.route && /^\/admin\/(projects|engineers|workers|managers|payments)$/.test(state.route)) {
      const kind = state.route.split('/')[2];
      const cur = state.adminList || {};
      if (cur.kind !== kind || !state.adminListLoaded) {
        await loadAdminDirectory(kind, '', 0);
        state.adminListLoaded = true;
      }
    }
    const { data, error } = await sb.rpc('admin_data');
    if (error || !data) return;
    state.adminManagers = data.managers || [];
    state.adminCodes = data.codes || [];
    state.adminTotals = data.totals || null;
    const se = await sb.from('security_events')
      .select('id,ts,kind,severity,actor_id,actor_role,entity,entity_id,detail')
      .order('ts', { ascending: false }).limit(200);
    if (!se.error && se.data) { state.secEvents = se.data; state.secLoadedAt = Date.now(); }
  }

  /* ---------- live updates: Supabase Realtime + visibility-aware poll ---------- */
  let liveChannel = null;
  let liveTimer = null;
  let pollTimer = null;
  let refreshQueued = null;

  // أي صفحة فيها فورم مفتوح: مبنعملش تحديث خلفي وهي مفتوحة، عشان مايتمسحش اللي بيكتبه
  function isEditingForm() {
    return /\/(new|edit)$/.test(state.route || '');
  }

  function scheduleRefresh() {
    if (refreshQueued) return;
    refreshQueued = setTimeout(async () => {
      refreshQueued = null;
      if (!state.user || !state.dataLoaded) return;
      if (isEditingForm()) return;
      state.dataLoaded = false;
      await loadData(true);
      render();
    }, 700);
  }

  function startLive() {
    stopLive();
    try {
      liveChannel = sb.channel('mizan-live-' + (state.user ? state.user.id : 'anon'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, scheduleRefresh)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, scheduleRefresh)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, scheduleRefresh)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, () => {
          if (!window.NOTIFY) return;
          window.NOTIFY.refresh().then(() => {
            window.NOTIFY.paintBadges();
            if (state.route === '/notifications') render();
          });
        })
        .subscribe();
    } catch (e) {}
    pollTimer = setInterval(() => {
      if (!state.user || document.visibilityState !== 'visible') return;
      if (isEditingForm()) return;
      if (state.dataLoaded) { state.dataLoaded = false; loadData(true).then(render); }
    }, 30000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
  }

  function onVisible() {
    if (isEditingForm()) return;
    if (document.visibilityState === 'visible' && state.user && state.dataLoaded) {
      state.dataLoaded = false;
      loadData(true).then(render);
    }
  }

  function stopLive() {
    if (liveChannel) { try { sb.removeChannel(liveChannel); } catch (e) {} liveChannel = null; }
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (refreshQueued) { clearTimeout(refreshQueued); refreshQueued = null; }
    document.removeEventListener('visibilitychange', onVisible);
    window.removeEventListener('focus', onVisible);
  }

  function invalidate() { state.dataLoaded = false; clearData(); }

  function setFlash(text, warn) {
    state.flash = text || '';
    state.flashWarn = !!warn;
    state.flashRoute = state.route;
  }

  function go(route, flashKey) {
    state.formError = '';
    state.flash = flashKey ? (FLASH[flashKey] || '') : '';
    state.flashWarn = false;
    state.flashRoute = route;
    state.engDraft = null;
    state.expDraft = null;
    location.hash = '#' + route;
  }

  function parseRoute() {
    const raw = location.hash.replace(/^#/, '') || '';
    const [path, qs] = raw.split('?');
    const wsMatch = path.match(/^\/w\/([a-z0-9]{3,24})$/i);
    if (wsMatch) {
      state.workspaceCode = wsMatch[1].toLowerCase();
      state.route = '/login';
      state.preselect = '';
      return;
    }
    state.route = path || (state.user ? (state.user.role === 'super_admin' ? '/admin' : (state.user.role === 'manager' ? '/dashboard' : '/me')) : '/login');
    state.preselect = qs && qs.includes('engineer=') ? qs.split('engineer=')[1].split('&')[0] : '';
    state.preselectProject = qs && qs.includes('project=') ? qs.split('project=')[1].split('&')[0] : '';
  }

  async function route() {
    parseRoute();
    const publicRoute = !state.user;
    const signupOpen = !!M.SIGNUP_ENABLED;
    let target = null;
    if (publicRoute && state.route !== '/login' && !(state.route === '/signup' && signupOpen)) { target = '/login'; }
    if (!publicRoute && (state.route === '/login' || state.route === '/signup')) {
      target = state.user.role === 'super_admin' ? '/admin' : (state.user.role === 'manager' ? '/dashboard' : '/me');
    }
    // مسارات المسؤول الأعلى: أي حد تاني يروح لصفحته هو، مش يشوف عنوان الأدمن على بياناته
    if (!publicRoute && state.user.role !== 'super_admin' && /^\/(admin|security)(\/|$)/.test(state.route || '')) {
      target = state.user.role === 'manager' ? '/dashboard' : '/me';
    }
    if (target) {
      state.route = target;
      try { history.replaceState(null, '', '#' + target); } catch (e) { location.hash = '#' + target; }
    }
    if (state.user) {
      await loadData();
      if (window.PUSH) window.PUSH.setUser(state.user);
      if (window.NOTIFY) { await window.NOTIFY.refresh(); await window.NOTIFY.refreshStatus(); }
      startLive();
    } else { stopLive(); }
    render();
  }

  // رسائل التحقق بتاعت المتصفح بالإنجليزي — بنستبدلها برسائل عربية واضحة
  function arabicValidity(el) {
    const v = el.validity || {};
    if (v.valueMissing) return el.type === 'checkbox' ? 'لازم تختار ده.' : 'الحقل ده مطلوب.';
    if (v.tooShort) return `لازم ${el.minLength} حروف على الأقل.`;
    if (v.tooLong) return `الحد الأقصى ${el.maxLength} حرف.`;
    if (v.typeMismatch || v.patternMismatch) return 'الصيغة مش صحيحة.';
    if (v.rangeUnderflow) return 'القيمة أصغر من المسموح.';
    if (v.rangeOverflow) return 'القيمة أكبر من المسموح.';
    if (v.badInput) return 'اكتب قيمة صحيحة.';
    if (v.stepMismatch) return 'القيمة مش مضبوطة.';
    return 'راجع الحقل ده.';
  }

  document.addEventListener('invalid', (e) => {
    const el = e.target;
    if (el && typeof el.setCustomValidity === 'function') el.setCustomValidity(arabicValidity(el));
  }, true);
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el && typeof el.setCustomValidity === 'function') el.setCustomValidity('');
  }, true);

  window.APP_STATE = state;

  /* ---------- بادجيت الصنايعي في المشروع ----------
     الرقم ده محمي في قاعدة البيانات: الـRLS بيرجّعه للمدير/المالك بس.
     الصنايعي نفسه مبيوصلهوش أي استعلام، فمفيش حاجة هنا بتتنده لغير المدير. */
  function wbInfo(projectId, personId, extraCents) {
    if (!projectId || !personId) return null;
    if (!(state.user && (state.user.role === 'manager' || state.user.role === 'super_admin'))) return null;
    const b = (state.workerBudgets || []).find((x) => String(x.project_id) === String(projectId) && String(x.profile_id) === String(personId));
    if (!b) return null;
    const paid = (state.payments || [])
      .filter((p) => !p.deleted_at && String(p.project_id) === String(projectId) && String(p.engineer_id) === String(personId))
      .reduce((sum, p) => sum + Number(p.amount_cents || 0), 0);
    const budget = Number(b.budget_cents || 0);
    const total = paid + (extraCents || 0);
    const person = (state.laborers || []).find((l) => String(l.id) === String(personId)) || {};
    return { budget, paid, total, over: total - budget, who: person.name || 'الصنايعي' };
  }

  function wbBoxHtml(info, askConfirm) {
    const over = info.over > 0;
    const head = over
      ? icon('alert', 'ico-xs') + ' <b>تحذير:</b> الدفعة دي لـ' + U.h(info.who) + ' هتعدّي البادجيت المحدد له على المشروع ده.'
      : icon('lock', 'ico-xs') + ' بادجيت ' + U.h(info.who) + ' على المشروع ده: <b>' + U.money(info.budget) + ' ج.م</b>';
    const nums = over
      ? 'البادجيت <b>' + U.money(info.budget) + ' ج.م</b> · اتبعتله قبل كده <b>' + U.money(info.paid) + ' ج.م</b> · لو بعت <b>' + U.money(info.total - info.paid) + ' ج.م</b> الإجمالي هيبقى <b>' + U.money(info.total) + ' ج.م</b> — يعني هيعدّي البادجيت بـ <b>' + U.money(info.over) + ' ج.م</b>.'
      : 'اتبعتله قبل كده <b>' + U.money(info.paid) + ' ج.م</b> · لو بعت <b>' + U.money(info.total - info.paid) + ' ج.م</b> الإجمالي هيبقى <b>' + U.money(info.total) + ' ج.م</b> · الباقي من البادجيت <b>' + U.money(info.budget - info.total) + ' ج.م</b>.';
    const ask = askConfirm
      ? '<div class="wb-ask"><span>ده تحذير مش منع — تقدر تكمّل لو ده مقصود.</span><span class="wb-ask-btns"><button class="btn btn-primary btn-sm" type="button" data-wb-go>' + icon('check', 'ico-xs') + ' أيوه، كمّل الإرسال</button><button class="btn btn-quiet btn-sm" type="button" data-wb-back>رجوع</button></span></div>'
      : '';
    return '<div class="wb-inner">' + head + '<div class="wb-nums">' + nums + '</div>' + ask + '</div>';
  }

  function paintWb(form, info, askConfirm) {
    const box = form && form.querySelector('[data-wb-warn]');
    if (!box) return;
    if (!info) { box.hidden = true; box.innerHTML = ''; box.className = 'wb-warn'; return; }
    box.hidden = false;
    box.className = 'wb-warn' + (info.over > 0 ? ' is-over' : '');
    box.innerHTML = wbBoxHtml(info, askConfirm);
  }

  function bind() {
    if (window.BACKUP) window.BACKUP.bind();
    document.querySelectorAll('[data-toggle-password]').forEach((b) => b.addEventListener('click', () => {
      const i = b.parentElement.querySelector('input');
      i.type = i.type === 'password' ? 'text' : 'password';
    }));
    document.querySelectorAll('[data-gen-pass]').forEach((b) => b.addEventListener('click', () => {
      const i = b.parentElement.querySelector('input');
      const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
      let out = '';
      const bytes = new Uint32Array(10);
      crypto.getRandomValues(bytes);
      for (let k = 0; k < 10; k++) out += abc[bytes[k] % abc.length];
      i.value = out.slice(0, 4) + '-' + out.slice(4, 7) + '-' + out.slice(7);
      i.type = 'text';
      i.focus();
    }));
    document.querySelectorAll('[data-amount]').forEach((c) => c.addEventListener('click', () => {
      const form = c.closest('form');
      const i = form && form.querySelector('input[name="amount"], input[name="budget"], .amount-wrap input');
      if (i) { i.value = c.getAttribute('data-amount'); i.focus(); }
    }));
    document.querySelectorAll('[data-logout]').forEach((b) => b.addEventListener('click', async () => {
      await sb.auth.signOut();
      clearProfileCache();
      state.user = null;
      state.dataLoaded = false;
      state.loginError = '';
      state.loginNotice = '';
      location.hash = '#/login';
      render();
    }));
    document.querySelectorAll('[data-soft-del]').forEach((b) => b.addEventListener('click', async () => {
      const raw = b.getAttribute('data-soft-del') || '';
      const parts = raw.split(':');
      const kind = parts[0];
      const id = parts[1];
      const name = parts.slice(2).join(':');
      const what = { person: 'الشخص', project: 'المشروع', payment: 'الدفعة', expense: 'المصروف' }[kind] || 'العنصر';
      if (!window.confirm(`هتحذف ${what} «${name}» وتنقله للأرشيف؟ تقدر ترجّعه من تبويب الأرشيف في أي وقت.`)) return;
      b.disabled = true;
      const { data, error } = await sb.rpc('soft_delete', { p_kind: kind, p_id: id });
      if (error || !data || data.ok !== true) {
        b.disabled = false;
        state.formError = (data && data.error) || (error && error.message) || 'مش عارف يحذف.';
        setFlash(state.formError, true);
        render();
        return;
      }
      state.archive = null; state.archiveLoaded = false;
      invalidate();
      await loadData(true);
      const eng = state.user && state.user.role === 'engineer';
      const dest = { person: '/engineers', project: '/projects', payment: eng ? '/me/payments' : '/payments', expense: eng ? '/me/expenses' : '/expenses' }[kind] || '';
      setFlash('اتحذف ونقل للأرشيف. تقدر ترجّعه من تبويب الأرشيف.');
      if (dest && state.route !== dest) { state.flashRoute = dest; location.hash = '#' + dest; }
      else render();
    }));

    document.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', async () => {
      const raw = b.getAttribute('data-restore') || '';
      const parts = raw.split(':');
      const kind = parts[0];
      const id = parts[1];
      const name = parts.slice(2).join(':');
      if (!window.confirm(`هترجّع «${name}» تاني مكانه؟`)) return;
      b.disabled = true;
      const { data, error } = await sb.rpc('restore_item', { p_kind: kind, p_id: id });
      if (error || !data || data.ok !== true) {
        b.disabled = false;
        setFlash((data && data.error) || (error && error.message) || 'مش عارف يرجّع.', true);
        render();
        return;
      }
      state.archive = null; state.archiveLoaded = false;
      invalidate();
      await loadData(true);
      setFlash('رجع مكانه، وكل حاجته زي ما كانت.');
      render();
    }));

    document.querySelectorAll('[data-proof-open]').forEach((b) => b.addEventListener('click', async () => {
      const raw = b.getAttribute('data-proof-open') || '';
      const idx = raw.indexOf('/');
      if (idx < 1) return;
      const url = await window.MEDIA.sign(raw.slice(0, idx), raw.slice(idx + 1));
      if (!url) return;
      const box = document.createElement('div');
      box.className = 'lightbox';
      box.innerHTML = '<img alt="إثبات التحويل" src="' + url + '"><button type="button" class="lightbox-close" aria-label="إغلاق">×</button>';
      const close = () => box.remove();
      box.addEventListener('click', close);
      document.body.appendChild(box);
      const btn = box.querySelector('.lightbox-close');
      if (btn) btn.addEventListener('click', close);
    }));
    document.querySelectorAll('[data-confirm]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-confirm');
      b.disabled = true;
      const now = new Date().toISOString();
      const { error } = await sb.from('payments').update({ status: 'confirmed', confirmed_at: now }).eq('id', id);
      if (error) { b.disabled = false; state.formError = 'مش عارف يأكد الدفعة: ' + error.message; render(); return; }
      state.payments = state.payments.map((p) => (String(p.id) === String(id) ? Object.assign({}, p, { status: 'confirmed', confirmed_at: now }) : p));
      saveData();
      if (window.PUSH) window.PUSH.flush();
      setFlash(FLASH.confirm);
      render();
    }));
    document.querySelectorAll('[data-fpay-status]').forEach((c) => c.addEventListener('click', () => {
      state.filters.payments.status = c.getAttribute('data-fpay-status');
      render();
    }));
    document.querySelectorAll('[data-fpay-method]').forEach((c) => c.addEventListener('click', () => {
      state.filters.payments.method = c.getAttribute('data-fpay-method');
      render();
    }));
    const live = (sel, obj, key, fn) => document.querySelectorAll(sel).forEach((i) => {
      i.addEventListener(i.type === 'date' || i.type === 'month' ? 'change' : 'input', () => {
        obj[key] = i.value;
        fn();
      });
    });
    live('[data-fpay-q]', state.filters.payments, 'q', () => Manager.refreshPayments(state));
    live('[data-fpay-from]', state.filters.payments, 'from', () => Manager.refreshPayments(state));
    live('[data-fpay-to]', state.filters.payments, 'to', () => Manager.refreshPayments(state));
    live('[data-fexp-q]', state.filters.expenses, 'q', () => Manager.refreshExpenses(state));
    live('[data-fexp-from]', state.filters.expenses, 'from', () => Manager.refreshExpenses(state));
    live('[data-fexp-to]', state.filters.expenses, 'to', () => Manager.refreshExpenses(state));
    live('[data-feng-q]', state.filters.eng, 'q', () => Manager.refreshEngineer(state));
    live('[data-feng-from]', state.filters.eng, 'from', () => Manager.refreshEngineer(state));
    live('[data-feng-to]', state.filters.eng, 'to', () => Manager.refreshEngineer(state));
    live('[data-fstmt-month]', state, 'statementMonth', () => render());
    live('[data-fteam-q]', state.filters.team, 'q', () => Manager.refreshEngineers(state));
    document.querySelectorAll('[data-fteam-trade]').forEach((sel) => sel.addEventListener('change', () => {
      state.filters.team.trade = sel.value;
      Manager.refreshEngineers(state);
    }));
    document.querySelectorAll('[data-fpay-trade]').forEach((sel) => sel.addEventListener('change', () => {
      state.filters.payments.trade = sel.value;
      Manager.refreshPayments(state);
    }));
    const wf = document.querySelector('[data-form="work"]');
    if (wf) {
      const calc = () => {
        const d = Number(String((wf.querySelector('[name=days]') || {}).value || '').replace(',', '.'));
        const rt = Number(String((wf.querySelector('[name=rate]') || {}).value || '').replace(/,/g, ''));
        const out = wf.querySelector('[data-work-total]');
        if (out) out.textContent = (d > 0 && rt > 0) ? `الإجمالي: ${U.money(Math.round(d * rt * 100))} ج.م` : 'الإجمالي: —';
      };
      wf.querySelectorAll('[name=days],[name=rate]').forEach((i) => i.addEventListener('input', calc));
      calc();
      wf.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(wf);
        const laborerId = wf.getAttribute('data-laborer');
        const entryId = wf.getAttribute('data-entry') || '';
        const d = Number(String(fd.get('days') || '').replace(',', '.'));
        const rate = Math.round(Number(String(fd.get('rate') || '').replace(/,/g, '')) * 100);
        if (!d || d <= 0) { state.formError = 'اكتب عدد أيام صحيح.'; render(); return; }
        if (!rate || rate <= 0) { state.formError = 'اكتب سعر يوم صحيح.'; render(); return; }
        const btn = wf.querySelector('button[type="submit"]');
        btn.disabled = true;
        let proofPath = wf.getAttribute('data-proof-path') || null;
        const file = fd.get('proof');
        if (file && file.size) {
          try {
            const blob = await window.MEDIA.compress(file, 1400, 0.82, { square: false });
            const name = (state.user.workspace_id || 'w') + '/' + crypto.randomUUID() + '.jpg';
            await window.MEDIA.upload('proofs', name, blob);
            proofPath = name;
          } catch (err) {
            btn.disabled = false;
            state.formError = 'مش عارف يرفع الصورة: ' + (err && err.message ? err.message : '');
            render();
            return;
          }
        }
        const row = {
          laborer_id: laborerId,
          days: d,
          rate_cents: rate,
          from_date: String(fd.get('from_date') || '') || null,
          to_date: String(fd.get('to_date') || '') || null,
          note: String(fd.get('note') || '').trim() || null,
          proof_path: proofPath,
        };
        const q = entryId ? sb.from('work_entries').update(row).eq('id', entryId) : sb.from('work_entries').insert(row);
        const { error } = await q;
        if (error) { btn.disabled = false; state.formError = 'مش عارف يحفظ: ' + error.message; render(); return; }
        if (window.PUSH) window.PUSH.flush();
        invalidate();
        go('/laborers/' + laborerId, entryId ? '' : '');
      });
    }

    document.querySelectorAll('[data-confirm-work]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-confirm-work');
      b.disabled = true;
      const now = new Date().toISOString();
      const { error } = await sb.from('work_entries').update({ status: 'confirmed', confirmed_at: now }).eq('id', id);
      if (error) { b.disabled = false; state.formError = 'مش عارف يأكد: ' + error.message; render(); return; }
      state.workEntries = (state.workEntries || []).map((w) => (String(w.id) === String(id) ? Object.assign({}, w, { status: 'confirmed', confirmed_at: now }) : w));
      saveData();
      setFlash('تم تأكيد استلام اليومية.');
      if (window.PUSH) window.PUSH.flush();
      render();
    }));

    const kindSel = document.querySelector('[data-kind-select]');
    if (kindSel) {
      const tradeField = document.querySelector('[data-trade-select]');
      const hint = document.querySelector('[data-trade-hint]');
      const syncKind = () => {
        const isLab = kindSel.value === 'laborer';
        if (tradeField) tradeField.required = !isLab;
        if (hint) hint.textContent = isLab ? 'الصنعة اختيارية للعامل.' : 'الصنعة مطلوبة للمهندس والصنيعي.';
        const reg = document.querySelector('[data-form=engineer] [name=reg_no]');
        if (reg) reg.required = !isLab;
      };
      kindSel.addEventListener('change', syncKind);
      syncKind();
    }

    const tradeForm = document.querySelector('[data-form="trade"]');
    if (tradeForm) tradeForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = tradeForm.getAttribute('data-id');
      const val = String(new FormData(tradeForm).get('trade') || '');
      if (!val) { state.formError = 'اختار الصنعة.'; render(); return; }
      const btn = tradeForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      const { error } = await sb.from('profiles').update({ trade: val }).eq('id', id);
      if (error) { btn.disabled = false; state.formError = 'مش عارف يحفظ الصنعة: ' + error.message; render(); return; }
      state.engineers = state.engineers.map((x) => (String(x.id) === String(id) ? Object.assign({}, x, { trade: val }) : x));
      const tr = {};
      state.engineers.forEach((x) => { tr[x.id] = x.trade || ''; });
      state.payments = state.payments.map((x) => Object.assign({}, x, { engineer_trade: tr[x.engineer_id] || '' }));
      state.expenses = state.expenses.map((x) => Object.assign({}, x, { engineer_trade: tr[x.engineer_id] || '' }));
      saveData();
      setFlash('اتحفظت الصنعة.');
      render();
    });
    document.querySelectorAll('[data-export]').forEach((b) => b.addEventListener('click', () => {
      const what = b.getAttribute('data-export');
      if (what === 'payments') {
        const list = FILTERS.payments([...state.payments].filter((p) => !p.deleted_at).sort((a, z) => new Date(z.created_at) - new Date(a.created_at)), state.filters.payments);
        const floatMap = {};
        (state.engineers || []).forEach((e) => { floatMap[e.id] = U.floatOf(state, e.id); });
        EXPORT.payments(list, 'filtered', floatMap);
      } else if (what === 'my-payments') {
        const mine = (state.payments || []).filter((p) => String(p.engineer_id) === String(state.user.id) && !p.deleted_at).sort((a, z) => new Date(z.created_at) - new Date(a.created_at));
        const floatMap = {};
        floatMap[state.user.id] = U.floatOf(state, state.user.id);
        EXPORT.payments(mine, 'mine', floatMap);
      } else if (what === 'expenses') {
        const list = FILTERS.expenses([...state.expenses].filter((e) => !e.deleted_at).sort((a, z) => new Date(z.spent_at) - new Date(a.spent_at)), state.filters.expenses);
        EXPORT.expenses(list, 'filtered');
      }
    }));
    document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));
    if (window.NOTIFY) {
      window.NOTIFY.bind(app, render);
      if (state.route === '/notifications') window.NOTIFY.markAllRead();
    }

    document.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', () => {
      const next = b.getAttribute('data-theme-set') === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('mizan.theme', next); } catch (e) {}
      render();
    }));

    document.querySelectorAll('[data-lang-set]').forEach((b) => b.addEventListener('click', () => {
      const next = b.getAttribute('data-lang-set') === 'en' ? 'en' : 'ar';
      document.documentElement.setAttribute('lang', next);
      document.documentElement.setAttribute('dir', next === 'en' ? 'ltr' : 'rtl');
      try { localStorage.setItem('mizan.lang', next); } catch (e) {}
      render();
    }));

    document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem('mizan.theme', next); } catch (e) {}
      render();
    }));

    document.querySelectorAll('[data-lang-toggle]').forEach((b) => b.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('lang') === 'en' ? 'en' : 'ar';
      const next = cur === 'en' ? 'ar' : 'en';
      document.documentElement.setAttribute('lang', next);
      document.documentElement.setAttribute('dir', next === 'en' ? 'ltr' : 'rtl');
      try { localStorage.setItem('mizan.lang', next); } catch (e) {}
      render();
    }));

    const av = document.querySelector('[data-avatar-input]');
    if (av) av.addEventListener('change', async () => {
      const file = av.files && av.files[0];
      if (!file) return;
      state.photoError = '';
      state.photoBusy = true;
      render();
      try {
        const blob = await window.MEDIA.compress(file, 320, 0.82);
        const path = state.user.id + '/avatar.jpg';
        await window.MEDIA.upload('avatars', path, blob, { upsert: true });
        const { error } = await sb.from('profiles').update({ avatar_path: path }).eq('id', state.user.id);
        if (error) throw error;
        state.user = Object.assign({}, state.user, { avatar_path: path });
        writeProfileCache(state.user);
        window.MEDIA.forget('avatars', path);
      } catch (err) {
        state.photoError = 'مش عارف يرفع الصورة: ' + (err && err.message ? err.message : '');
      }
      state.photoBusy = false;
      render();
    });

    const pwForm = document.querySelector('[data-form="password"]');
    if (pwForm) pwForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(pwForm);
      const current = String(fd.get('current') || '');
      const next = String(fd.get('next') || '');
      const confirm = String(fd.get('confirm') || '');
      state.passwordNotice = '';
      if (next.length < 8) { state.formError = 'كلمة المرور الجديدة لازم ٨ حروف على الأقل.'; render(); return; }
      if (next !== confirm) { state.formError = 'كلمة المرور الجديدة وتأكيدها مش متطابقين.'; render(); return; }
      if (next === current) { state.formError = 'اختار كلمة مرور مختلفة عن القديمة.'; render(); return; }
      const btn = pwForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      const { data: { session } } = await sb.auth.getSession();
      const email = session && session.user ? session.user.email : '';
      const check = await sb.auth.signInWithPassword({ email, password: current });
      if (check.error) {
        btn.disabled = false;
        state.formError = 'كلمة المرور الحالية غلط.';
        render();
        return;
      }
      const { error } = await sb.auth.updateUser({ password: next });
      if (error) {
        btn.disabled = false;
        state.formError = 'مش عارف يغيّر كلمة المرور: ' + error.message;
        render();
        return;
      }
      await sb.auth.signOut({ scope: 'others' });
      btn.disabled = false;
      state.formError = '';
      state.passwordNotice = 'اتغيرت كلمة المرور، وطلعنا أي جهاز تاني كان داخل بحسابك.';
      render();
    });

    if (window.COMMENTS) window.COMMENTS.bind(state, render);

    const admQ = document.querySelector('[data-adm-q]');
    if (admQ) {
      let tmr = null;
      admQ.addEventListener('input', () => {
        clearTimeout(tmr);
        const kind = (state.route || '').split('/')[2];
        tmr = setTimeout(async () => {
          await loadAdminDirectory(kind, admQ.value.trim(), 0);
          render();
          const again = document.querySelector('[data-adm-q]');
          if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
        }, 350);
      });
    }
    document.querySelectorAll('[data-adm-page]').forEach((b) => b.addEventListener('click', async () => {
      const page = Number(b.getAttribute('data-adm-page'));
      if (isNaN(page) || page < 0) return;
      const kind = (state.route || '').split('/')[2];
      const q = (state.adminList && state.adminList.q) || '';
      b.disabled = true;
      await loadAdminDirectory(kind, q, page);
      render();
      window.scrollTo({ top: 0 });
    }));

    document.querySelectorAll('[data-eng-proj]').forEach((b) => b.addEventListener('click', () => {
      state.engProject = b.getAttribute('data-eng-proj') || '';
      try { localStorage.setItem('mizan.engProject', state.engProject); } catch (e) {}
      render();
    }));

    document.querySelectorAll('[data-proj-pick]').forEach((b) => b.addEventListener('click', () => {
      const pid = b.getAttribute('data-proj-pick');
      const d = state.engDraft || {};
      const cur = (d.projects || []).slice();
      const i = cur.findIndex((x) => String(x) === String(pid));
      if (i >= 0) cur.splice(i, 1); else cur.push(pid);
      state.engDraft = Object.assign({}, d, { projects: cur });
      b.classList.toggle('is-on');
    }));

    document.querySelectorAll('[data-person-proj]').forEach((b) => b.addEventListener('click', async () => {
      const personId = b.getAttribute('data-person-proj');
      const projectId = b.getAttribute('data-project');
      const on = b.classList.contains('is-on');
      b.disabled = true;
      if (on) {
        const { error } = await sb.from('project_members').delete().eq('project_id', projectId).eq('profile_id', personId);
        if (error) { b.disabled = false; alert('مش عارف يشيل المشروع: ' + error.message); return; }
        state.projectMembers = (state.projectMembers || []).filter((m) => !(String(m.project_id) === String(projectId) && String(m.profile_id) === String(personId)));
      } else {
        const { error } = await sb.from('project_members').insert({ project_id: projectId, profile_id: personId });
        if (error) { b.disabled = false; alert('مش عارف يضيف المشروع: ' + error.message); return; }
        state.projectMembers = (state.projectMembers || []).concat([{ project_id: projectId, profile_id: personId }]);
      }
      b.disabled = false;
      b.classList.toggle('is-on');
    }));

    document.querySelectorAll('[data-open-project]').forEach((cardEl) => {
      const open = (e) => {
        if (e.target && e.target.closest('button, a, input, select, textarea')) return;
        const id = cardEl.getAttribute('data-open-project');
        if (id) location.hash = '#/projects/' + id;
      };
      cardEl.addEventListener('click', open);
      cardEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open({ target: cardEl }); } });
    });

    document.querySelectorAll('[data-form="worker-budget"]').forEach((f) => {
      const projectId = f.getAttribute('data-project') || '';
      const sel = f.querySelector('select[name="profile_id"]');
      const amountEl = f.querySelector('input[name="budget"]');
      document.querySelectorAll('[data-wb-edit]').forEach((b) => b.addEventListener('click', () => {
        const pid = b.getAttribute('data-wb-edit');
        const amt = Number(b.getAttribute('data-wb-amount') || 0);
        if (sel) sel.value = pid;
        if (amountEl) { amountEl.value = U.money(amt); amountEl.focus(); }
        f.scrollIntoView({ block: 'center' });
      }));
      document.querySelectorAll('[data-wb-remove]').forEach((b) => b.addEventListener('click', async () => {
        const pid = b.getAttribute('data-wb-remove');
        if (!window.confirm('هتشيل بادجيت الصنايعي من المشروع؟ (الصنايعي هيفضل على المشروع)')) return;
        b.disabled = true;
        const { error } = await sb.from('project_worker_budgets').delete().eq('project_id', projectId).eq('profile_id', pid);
        if (error) { b.disabled = false; setFlash('مش عارف يشيل البادجيت: ' + error.message, true); render(); return; }
        const wb = await sb.from('project_worker_budgets').select('project_id,profile_id,budget_cents');
        if (!wb.error) state.workerBudgets = wb.data || [];
        setFlash('اتشال البادجيت.');
        render();
      }));
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(f);
        const profileId = String(fd.get('profile_id') || '');
        const cents = Math.round(Number(String(fd.get('budget') || '').replace(/,/g, '')) * 100);
        if (!profileId) { setFlash('اختار الصنايعي الأول.', true); render(); return; }
        if (!(cents >= 0)) { setFlash('اكتب بادجيت صحيح.', true); render(); return; }
        const btn = f.querySelector('button[type="submit"]');
        btn.disabled = true;
        const isMember = (state.projectMembers || []).some((m) => String(m.project_id) === String(projectId) && String(m.profile_id) === profileId);
        if (!isMember) {
          const { error } = await sb.from('project_members').insert({ project_id: projectId, profile_id: profileId });
          if (error) { btn.disabled = false; setFlash('مش عارف يضيف الصنايعي على المشروع: ' + error.message, true); render(); return; }
          state.projectMembers = (state.projectMembers || []).concat([{ project_id: projectId, profile_id: profileId }]);
        }
        const existing = (state.workerBudgets || []).some((x) => String(x.project_id) === String(projectId) && String(x.profile_id) === profileId);
        const q = existing
          ? sb.from('project_worker_budgets').update({ budget_cents: cents, updated_at: new Date().toISOString() }).eq('project_id', projectId).eq('profile_id', profileId)
          : sb.from('project_worker_budgets').insert({ workspace_id: state.user.workspace_id, project_id: projectId, profile_id: profileId, budget_cents: cents });
        const { error } = await q;
        if (error) { btn.disabled = false; setFlash('مش عارف يحفظ البادجيت: ' + error.message, true); render(); return; }
        const wb = await sb.from('project_worker_budgets').select('project_id,profile_id,budget_cents');
        if (!wb.error) state.workerBudgets = wb.data || [];
        saveData();
        setFlash(FLASH.workerBudget);
        render();
      });
    });

    const invForm = document.querySelector('[data-form="invoice"]');
    if (invForm) {
      const invInput = invForm.querySelector('[data-invoice-input]');
      const prev = invForm.querySelector('[data-inv-preview]');
      if (invInput && prev) invInput.addEventListener('change', () => {
        const f = invInput.files && invInput.files[0];
        if (!f) { prev.hidden = true; prev.innerHTML = ''; return; }
        const url = URL.createObjectURL(f);
        prev.hidden = false;
        prev.innerHTML = '<img alt="معاينة الفاتورة" src="' + url + '"><span>' + U.h(f.name) + '</span>';
      });
      invForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const showAlert = (msg) => {
          let el = invForm.querySelector('.alert');
          if (!el) { el = document.createElement('div'); el.className = 'alert'; el.innerHTML = U.icon('alert', 'ico') + '<div></div>'; invForm.insertBefore(el, invForm.firstChild); }
          const slot = el.querySelector('div');
          if (slot) slot.textContent = msg;
          el.scrollIntoView({ block: 'nearest' });
        };
        const fd = new FormData(invForm);
        const item = String(fd.get('item') || '').trim();
        const reason = String(fd.get('reason') || '').trim();
        const cents = Math.round(Number(String(fd.get('amount') || '').replace(/,/g, '')) * 100);
        const date = String(fd.get('invoice_date') || '');
        const photo = fd.get('photo');
        if (item.length < 2) { showAlert('اكتب البند — نص حر زي ما هو في الفاتورة.'); return; }
        if (reason.length < 2) { showAlert('اكتب سبب الفاتورة.'); return; }
        if (!cents || cents <= 0) { showAlert('اكتب مبلغ صحيح أكبر من صفر.'); return; }
        if (!photo || !photo.size) { showAlert('صورة الفاتورة إلزامية — مفيش فاتورة بتتحفظ من غير صورة.'); return; }
        const btn = invForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        let photoPath = '';
        try {
          const blob = await window.MEDIA.compress(photo, 1600, 0.85, { square: false });
          const name = (state.user.workspace_id || 'w') + '/' + crypto.randomUUID() + '.jpg';
          await window.MEDIA.upload('invoices', name, blob);
          photoPath = name;
        } catch (err) {
          btn.disabled = false;
          showAlert('مش عارف يرفع صورة الفاتورة: ' + (err && err.message ? err.message : ''));
          return;
        }
        const { error } = await sb.from('invoices').insert({
          workspace_id: state.user.workspace_id,
          project_id: String(fd.get('project_id') || '') || null,
          item, reason, amount_cents: cents, invoice_date: date, photo_path: photoPath,
        });
        if (error) { btn.disabled = false; showAlert('مش عارف يحفظ الفاتورة: ' + error.message); return; }
        invalidate();
        go('/expenses/invoices', 'invoice');
      });
    }

    (function bindProjectFirst() {
      const form = document.querySelector('[data-form="payment"]');
      if (!form) return;
      const projSel = form.querySelector('[data-proj-select]');
      const engSel = form.querySelector('[data-eng-select]');
      const hint = form.querySelector('[data-eng-hint]');
      const amountEl = form.querySelector('input[name="amount"]');
      const isEdit = !!form.getAttribute('data-payment-id');
      if (!projSel || !engSel) return;
      const allPeople = () => (state.engineers || []).map((e) => Object.assign({}, e, { kind: 'engineer' }))
        .concat((state.laborers || []).map((l) => Object.assign({}, l, { kind: 'laborer' })));
      const centsOf = () => Math.round(Number(String((amountEl && amountEl.value) || '').replace(/,/g, '')) * 100) || 0;
      const paint = () => {
        if (isEdit) return;
        paintWb(form, wbInfo(projSel.value, engSel.value, centsOf()), false);
      };
      const rebuild = () => {
        const pid = projSel.value;
        const members = pid ? (state.projectMembers || []).filter((m) => String(m.project_id) === String(pid)).map((m) => String(m.profile_id)) : null;
        const all = allPeople();
        const cur = engSel.value;
        const opt = (e) => `<option value="${e.id}" data-kind="${e.kind}" ${String(e.id) === String(cur) ? 'selected' : ''}>${U.h(e.name)}${e.trade ? ' — ' + U.h(e.trade) : ''}${e.kind === 'laborer' ? ' — عامل' : (e.reg_no ? ' — سجل ' + U.h(e.reg_no) : '')}</option>`;
        let html = `<option value="" disabled ${cur ? '' : 'selected'}>اختار المستلم</option>`;
        if (members && members.length) {
          const mine = all.filter((e) => members.indexOf(String(e.id)) >= 0);
          const rest = all.filter((e) => members.indexOf(String(e.id)) < 0);
          if (mine.length) html += `<optgroup label="فريق المشروع">${mine.map(opt).join('')}</optgroup>`;
          if (rest.length) html += `<optgroup label="باقي الفريق">${rest.map(opt).join('')}</optgroup>`;
        } else {
          html += all.map(opt).join('');
        }
        engSel.innerHTML = html;
        if (hint) hint.textContent = members && members.length
          ? 'فريق المشروع في الأول — لو محتاج حد براه اختاره من «باقي الفريق».'
          : 'اختار المشروع الأول — قايمة الأشخاص بتتقصر على فريق المشروع.';
      };
      const projHint = form.querySelector('[data-proj-hint]');
      const showProjHint = () => {
        if (!projHint) return;
        const o = projSel.options[projSel.selectedIndex];
        const pend = o && o.getAttribute('data-pending') ? Number(o.getAttribute('data-pending')) : 0;
        const left = o && o.getAttribute('data-left') !== null ? Number(o.getAttribute('data-left')) : null;
        if (!o || !o.value || left === null) { projHint.hidden = true; projHint.textContent = ''; return; }
        if (state.user && state.user.role === 'engineer') { projHint.hidden = false; projHint.textContent = 'المبلغ بيتخصم من عهدتك، مش من ميزانية المشروع.'; return; }
        projHint.hidden = false;
        projHint.textContent = 'المتاح في المشروع (المؤكد بس): ' + U.money(left) + ' ج.م'
          + (pend > 0 ? ' — وفي ' + U.money(pend) + ' ج.م مستنية تأكيد، مش متخصومة من الميزانية لسه.' : '.');
      };
      projSel.addEventListener('change', showProjHint);
      showProjHint();
      projSel.addEventListener('change', rebuild);
      rebuild();
      projSel.addEventListener('change', paint);
      engSel.addEventListener('change', paint);
      if (amountEl) amountEl.addEventListener('input', paint);
      paint();
    })();
    document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
      const val = b.getAttribute('data-copy') || '';
      const label = b.innerHTML;
      const ok = () => { b.innerHTML = U.icon('check', 'ico-xs') + ' اتنسخ'; b.classList.add('is-copied'); setTimeout(() => { b.innerHTML = label; b.classList.remove('is-copied'); }, 1800); };
      const selectIt = () => {
        const src = document.querySelector('[data-copy-src="' + val + '"]');
        if (!src) return;
        const r = document.createRange(); r.selectNodeContents(src);
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        b.innerHTML = U.icon('alert', 'ico-xs') + ' حدده وانسخه';
      };
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('no clipboard');
        await navigator.clipboard.writeText(val);
        ok();
      } catch (e) {
        selectIt();
      }
    }));
    document.querySelectorAll('[data-sec-sev]').forEach((b) => b.addEventListener('click', () => { state.secSev = b.getAttribute('data-sec-sev'); render(); }));
    document.querySelectorAll('[data-sec-kind]').forEach((b) => b.addEventListener('click', () => { state.secKind = b.getAttribute('data-sec-kind'); render(); }));
    if (state.route === '/archive' && state.user && !state.archiveLoaded) {
      loadArchive().then(() => { if (state.route === '/archive') render(); });
    }
    if (state.route === '/admin' && state.user && state.user.role === 'super_admin' && !state.chartsLoaded) {
      loadAdminCharts().then(() => { if (state.route === '/admin') render(); });
    }
    if (state.user && state.user.role === 'super_admin' && /^\/admin\/(projects|engineers|workers|managers|payments)$/.test(state.route || '')) {
      const kind = state.route.split('/')[2];
      const cur = state.adminList || {};
      if (cur.kind !== kind || !state.adminListLoaded) {
        state.adminListLoaded = true;
        loadAdminDirectory(kind, '', 0).then(() => { if (state.route === '/admin/' + kind) render(); });
      }
    }
    if (state.route && state.route.indexOf('/admin/manager/') === 0 && state.user && state.user.role === 'super_admin') {
      const mid = String(state.route.split('/')[3]);
      const cur = state.adminManagerDetail && state.adminManagerDetail.manager ? String(state.adminManagerDetail.manager.id) : '';
      if (cur !== mid && state.adminMgrTried !== mid) {
        state.adminMgrTried = mid;
        loadAdminManager(mid).then(() => { if ((state.route || '').indexOf('/admin/manager/') === 0) render(); });
      }
    }
    if (state.route === '/security' && state.user && state.user.role === 'super_admin' && Date.now() - (state.secLoadedAt || 0) > 15000) {
      state.secLoadedAt = Date.now();
      loadAdmin().then(() => { if (state.route === '/security') render(); });
    }

    const issue = document.querySelector('[data-issue-code]');
    if (issue) issue.addEventListener('click', async () => {
      issue.disabled = true;
      const { data, error } = await sb.rpc('issue_manager_code');
      issue.disabled = false;
      if (error || !data) { state.formError = 'مش عارف يصدر كود: ' + (error ? error.message : ''); render(); return; }
      state.adminCodeJustIssued = data;
      await loadAdmin();
      render();
    });

    document.querySelectorAll('[data-account]').forEach((b) => b.addEventListener('click', async () => {
      const id = b.getAttribute('data-account');
      const action = b.getAttribute('data-action');
      const ask = action === 'suspend'
        ? 'تعلّق حساب المدير ده؟ مش هيقدر يدخل لحد ما تفعّله تاني.'
        : 'ترجّع تفعّل الحساب ده؟ هيقدر يدخل تاني.';
      if (!window.confirm(ask)) return;
      b.disabled = true;
      const { data: { session } } = await sb.auth.getSession();
      let res;
      try {
        res = await fetch(`${M.FUNCTIONS_URL}/admin-account`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ action, profile_id: id }),
        });
      } catch (err) {
        b.disabled = false;
        state.formError = 'السيرفر مش متاح دلوقتي.';
        render();
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        b.disabled = false;
        state.formError = body.error || 'مش عارف ينفّذ الطلب.';
        render();
        return;
      }
      const label = action === 'suspend' ? 'إيقاف حساب مدير' : 'إعادة تنشيط حساب مدير';
      try {
        await sb.rpc('log_security', {
          p_kind: action === 'suspend' ? 'account_suspended' : 'account_activated',
          p_sev: 'high',
          p_entity: 'profile',
          p_entity_id: String(id),
          p_detail: { label },
        });
      } catch (e) {}
      await loadAdmin();
      render();
    }));

    const login = document.querySelector('[data-form="login"]');
    if (login) login.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(login);
      const username = String(fd.get('username') || '').trim().toLowerCase();
      const password = String(fd.get('password') || '');
      const btn = login.querySelector('button[type="submit"]');
      btn.disabled = true;
      state.loginUser = username;
      state.loginError = '';
      state.loginNotice = '';
      const email = state.workspaceCode ? `${username}@${state.workspaceCode}.${M.EMAIL_DOMAIN}` : `${username}@${M.EMAIL_DOMAIN}`;
      let { error } = await sb.auth.signInWithPassword({ email, password });
      // لو مفيش كود مساحة في الرابط: التطبيق يدوّر على مساحة المستخدم لوحده، عشان المهندس
      // اللي ضيّع رابط المساحة يقدر يدخل من صفحة الدخول العادية.
      if (error && !state.workspaceCode) {
        try {
          const r = await fetch(`${M.FUNCTIONS_URL}/login-lookup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password }),
          });
          if (r.ok) {
            const body = await r.json();
            if (body && body.access_token) {
              const set = await sb.auth.setSession({ access_token: body.access_token, refresh_token: body.refresh_token });
              error = set.error || null;
            }
          }
        } catch (e) {}
      }
      btn.disabled = false;
      if (error) {
        state.loginError = (error.message.includes('Invalid login') ? 'اسم المستخدم أو كلمة المرور غلط.' : 'مش عارف يدخل: ' + error.message);
        render();
        return;
      }
      state.loginUser = '';
      const { data: { session } } = await sb.auth.getSession();
      await loadProfile(session);
      if (!state.user) { render(); return; }
      state.dataLoaded = false;
      go(state.user.role === 'super_admin' ? '/admin' : (state.user.role === 'manager' ? '/dashboard' : '/me'));
    });

    const signup = document.querySelector('[data-form="signup"]');
    if (signup) signup.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(signup);
      const payload = {
        code: String(fd.get('code') || '').trim(),
        name: String(fd.get('name') || '').trim(),
        username: String(fd.get('username') || '').trim().toLowerCase(),
        password: String(fd.get('password') || ''),
      };
      const btn = signup.querySelector('button[type="submit"]');
      btn.disabled = true;
      state.formError = '';
      state.signupDraft = payload;
      let res;
      try {
        res = await fetch(`${M.FUNCTIONS_URL}/create-manager`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch (err) {
        btn.disabled = false;
        state.formError = 'السيرفر مش متاح دلوقتي. جرّب تاني.';
        render();
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        btn.disabled = false;
        state.formError = body.error || 'مش عارف يعمل الحساب.';
        render();
        return;
      }
      state.formError = '';
      state.signupDraft = null;
      state.loginNotice = 'اتعمل الحساب. ادخل باسم المستخدم وكلمة المرور.';
      location.hash = '#/login';
      render();
    });

    let payWbForced = false;
    const payForm = document.querySelector('[data-form="payment"]');
    if (payForm) payForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const showAlert = (msg) => {
        let el = payForm.querySelector('.alert');
        if (!el) {
          el = document.createElement('div');
          el.className = 'alert';
          el.innerHTML = U.icon('alert', 'ico') + '<div></div>';
          payForm.insertBefore(el, payForm.firstChild);
        }
        const slot = el.querySelector('div');
        if (slot) slot.textContent = msg;
        el.scrollIntoView({ block: 'nearest' });
      };
      const clearAlert = () => { const el = payForm.querySelector('.alert'); if (el) el.remove(); };
      clearAlert();
      state.formError = '';
      const fd = new FormData(payForm);
      const editId = payForm.getAttribute('data-payment-id') || '';
      const oldProof = payForm.getAttribute('data-proof-path') || '';
      const amount = Number(String(fd.get('amount') || '').replace(/,/g, ''));
      const cents = Math.round(amount * 100);
      if (!cents || cents <= 0) { showAlert('اكتب مبلغ صحيح أكبر من صفر.'); return; }
      let overdraftNote = '';
      let projectNote = '';
      const projField = payForm.querySelector('select[name=project_id]');
      if (!editId && projField && projField.value) {
        const opt = projField.options[projField.selectedIndex];
        const left = opt && opt.getAttribute('data-left') !== null ? Number(opt.getAttribute('data-left')) : null;
        const pendRaw = opt && opt.getAttribute('data-pending');
        const pend = pendRaw !== null && pendRaw !== '' ? Number(pendRaw) : 0;
        if (left !== null && !isNaN(left) && cents > left) {
          projectNote = pend > 0
            ? 'اتسجلت، بس هي أكبر من المتاح في ميزانية المشروع (' + U.money(left) + ' ج.م) بـ ' + U.money(cents - left) + ' ج.م. وفي ' + U.money(pend) + ' ج.م مستنية تأكيد — لو اتأكدت كلها هتعدّي الميزانية.'
            : (left < 0
              ? 'اتسجلت، بس ميزانية المشروع خلصت: عدّاها بـ ' + U.money(-left) + ' ج.م، والدفعة دي زوّدت.'
              : 'اتسجلت، بس دي أكبر من باقي ميزانية المشروع (' + U.money(left) + ' ج.م) بـ ' + U.money(cents - left) + ' ج.م.');
          if (window.MIZAN && window.MIZAN.BLOCK_PROJECT_OVERDRAFT) {
            showAlert('المبلغ أكبر من باقي ميزانية المشروع (' + U.money(left) + ' ج.م). قلل المبلغ أو زوّد الميزانية.');
            return;
          }
        }
      }
      // بادجيت الصنايعي في المشروع: تحذير واضح قبل الإرسال، مش منع
      const wb = !editId ? wbInfo(String(fd.get('project_id') || ''), String(fd.get('engineer_id') || ''), cents) : null;
      if (wb && wb.over > 0 && !payWbForced) {
        paintWb(payForm, wb, true);
        const goBtn = payForm.querySelector('[data-wb-go]');
        const backBtn = payForm.querySelector('[data-wb-back]');
        if (goBtn) goBtn.addEventListener('click', () => { payWbForced = true; payForm.requestSubmit(); }, { once: true });
        if (backBtn) backBtn.addEventListener('click', () => paintWb(payForm, wb, false), { once: true });
        const wbBox = payForm.querySelector('[data-wb-warn]');
        if (wbBox) wbBox.scrollIntoView({ block: 'nearest' });
        return;
      }
      const availRaw = payForm.getAttribute('data-float-avail');
      if (!editId && availRaw !== null && availRaw !== '') {
        const avail = Number(availRaw);
        if (cents > avail) {
          if (window.MIZAN && window.MIZAN.BLOCK_OVERDRAFT) {
            showAlert('المبلغ أكبر من العهدة الباقية (' + U.money(avail) + ' ج.م). قلل المبلغ أو استلم عهدة الأول.');
            return;
          }
          overdraftNote = avail < 0
            ? 'اتسجلت، بس العهدة خلصت: صرفت أكتر منها بـ ' + U.money(-avail) + ' ج.م، والدفعة دي زوّدت.'
            : 'اتسجلت، بس دي أكبر من العهدة الباقية في يدك (' + U.money(avail) + ' ج.م) بـ ' + U.money(cents - avail) + ' ج.م.';
          showAlert(overdraftNote);
        }
      }
      const btn = payForm.querySelector('button[type="submit"]');
      const method = String(fd.get('method') || 'cash');
      const proofFile = fd.get('proof');
      const hasFile = proofFile && proofFile.size;
      if (method !== 'cash' && !hasFile && !oldProof) {
        showAlert('لازم ترفق صورة التحويل مع دفعات المحفظة وإنستاباي.');
        return;
      }
      btn.disabled = true;
      let proofPath = method === 'cash' ? null : (oldProof || null);
      if (hasFile) {
        try {
          const blob = await window.MEDIA.compress(proofFile, 1400, 0.82, { square: false });
          const name = (state.user.workspace_id || 'w') + '/' + crypto.randomUUID() + '.jpg';
          await window.MEDIA.upload('proofs', name, blob);
          proofPath = name;
        } catch (err) {
          btn.disabled = false;
          showAlert('مش عارف يرفع صورة التحويل: ' + (err && err.message ? err.message : ''));
          return;
        }
      }
      const row = {
        engineer_id: fd.get('engineer_id'),
        amount_cents: cents,
        method,
        note: String(fd.get('note') || '').trim() || null,
        proof_path: proofPath,
        project_id: String(fd.get('project_id') || '') || null,
      };
      const q = editId ? sb.from('payments').update(row).eq('id', editId) : sb.from('payments').insert(row);
      const { error } = await q;
      if (error) { btn.disabled = false; showAlert((editId ? 'مش عارف يحفظ التعديل: ' : 'مش عارف يسجل الدفعة: ') + error.message); return; }
      payWbForced = false;
      if (oldProof && oldProof !== proofPath) { try { await sb.storage.from('proofs').remove([oldProof]); } catch (e) {} }
      if (window.PUSH) window.PUSH.flush();
      invalidate();
      const pj = await sb.rpc('projects_summary');
      if (!pj.error) { state.projects = pj.data || []; attachProjects(); }
      go('/payments', editId ? 'paymentUpdated' : 'payment');
      const warnNote = projectNote || overdraftNote;
      if (warnNote) { state.flash = warnNote; state.flashWarn = true; state.flashRoute = '/payments'; }
    });

    const mgrExpForm = document.querySelector('[data-form="manager-expense"]');
    if (mgrExpForm) mgrExpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(mgrExpForm);
      const cents = Math.round(Number(String(fd.get('amount') || '').replace(/,/g, '')) * 100);
      const description = String(fd.get('description') || '').trim();
      const engineerId = String(fd.get('engineer_id') || '');
      const keepDraft = () => {
        state.expDraft = { engineer_id: engineerId, amount: String(fd.get('amount') || ''), description, spent_at: String(fd.get('spent_at') || ''), project_id: String(fd.get('project_id') || '') };
      };
      const showAlert = (msg) => {
        let el = mgrExpForm.querySelector('.alert');
        if (!el) { el = document.createElement('div'); el.className = 'alert'; el.innerHTML = U.icon('alert', 'ico') + '<div></div>'; mgrExpForm.insertBefore(el, mgrExpForm.firstChild); }
        const slot = el.querySelector('div');
        if (slot) slot.textContent = msg;
        el.scrollIntoView({ block: 'nearest' });
      };
      if (!engineerId) { keepDraft(); showAlert('اختار الشخص اللي صرفتها عليه.'); return; }
      if (!cents || cents <= 0) { keepDraft(); showAlert('اكتب مبلغ صحيح أكبر من صفر.'); return; }
      if (description.length < 3) { keepDraft(); showAlert('اكتب صرفتها على إيه.'); return; }
      const btn = mgrExpForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      const { error } = await sb.from('expenses').insert({ engineer_id: engineerId, amount_cents: cents, description, spent_at: fd.get('spent_at'), project_id: String(fd.get('project_id') || '') || null });
      if (error) { btn.disabled = false; keepDraft(); showAlert('مش عارف يسجل المصروف: ' + error.message); return; }
      if (window.PUSH) window.PUSH.flush();
      state.expDraft = null;
      invalidate();
      go('/expenses', 'expense');
    });

    const expForm = document.querySelector('[data-form="expense"]');
    if (expForm) expForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(expForm);
      const cents = Math.round(Number(String(fd.get('amount') || '').replace(/,/g, '')) * 100);
      const description = String(fd.get('description') || '').trim();
      const keepExpDraft = () => {
        state.expDraft = { amount: String(fd.get('amount') || ''), description, spent_at: String(fd.get('spent_at') || '') };
      };
      if (!cents || cents <= 0) { keepExpDraft(); state.formError = 'اكتب مبلغ صحيح أكبر من صفر.'; render(); return; }
      if (description.length < 3) { keepExpDraft(); state.formError = 'اكتب صرفتها على إيه.'; render(); return; }
      const btn = expForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      const { error } = await sb.from('expenses').insert({ engineer_id: state.user.id, amount_cents: cents, description, spent_at: fd.get('spent_at') });
      if (error) { btn.disabled = false; keepExpDraft(); state.formError = 'مش عارف يسجل المصروف: ' + error.message; render(); return; }
      if (window.PUSH) window.PUSH.flush();
      invalidate();
      go('/me/expenses', 'expense');
    });

    const projForm = document.querySelector('[data-form="project"]');
    if (projForm) projForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(projForm);
      const name = String(fd.get('name') || '').trim();
      const cents = Math.round(Number(String(fd.get('budget') || '').replace(/,/g, '')) * 100);
      const showAlert = (msg) => {
        let el = projForm.querySelector('.alert');
        if (!el) {
          el = document.createElement('div');
          el.className = 'alert';
          el.innerHTML = U.icon('alert', 'ico') + '<div></div>';
          projForm.insertBefore(el, projForm.firstChild);
        }
        const slot = el.querySelector('div');
        if (slot) slot.textContent = msg;
        el.scrollIntoView({ block: 'nearest' });
      };
      if (name.length < 2) { showAlert('اكتب اسم المشروع.'); return; }
      if (!cents || cents < 0) { showAlert('اكتب ميزانية صحيحة.'); return; }
      const workerId = String(fd.get('worker_id') || '');
      const workerBudgetRaw = String(fd.get('worker_budget') || '').trim();
      const workerCents = workerBudgetRaw ? Math.round(Number(workerBudgetRaw.replace(/,/g, '')) * 100) : 0;
      if (workerId && !(workerCents > 0)) { showAlert('حدد بادجيت الصنايعي (أكبر من صفر) أو سيب الصنايعي من غير اختيار.'); return; }
      const btn = projForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      const ins = await sb.from('projects').insert({ workspace_id: state.user.workspace_id, name, budget_cents: cents }).select('id').single();
      const error = ins.error;
      if (error) { btn.disabled = false; showAlert('مش عارف يضيف المشروع: ' + error.message); return; }
      const newId = ins.data && ins.data.id;
      if (workerId && newId) {
        const pm = await sb.from('project_members').insert({ project_id: newId, profile_id: workerId });
        if (pm.error) { btn.disabled = false; showAlert('اتضاف المشروع، بس مش عارف يضيف الصنايعي على فريقه: ' + pm.error.message); return; }
        const wbIns = await sb.from('project_worker_budgets').insert({ workspace_id: state.user.workspace_id, project_id: newId, profile_id: workerId, budget_cents: workerCents });
        if (wbIns.error) { btn.disabled = false; showAlert('اتضاف المشروع، بس مش عارف يحفظ بادجيت الصنايعي: ' + wbIns.error.message); return; }
      }
      const pj = await sb.rpc('projects_summary');
      if (!pj.error) state.projects = pj.data || [];
      const wbAll = await sb.from('project_worker_budgets').select('project_id,profile_id,budget_cents');
      if (!wbAll.error) state.workerBudgets = wbAll.data || [];
      const memAll = await sb.from('project_members').select('project_id,profile_id');
      if (!memAll.error && memAll.data) state.projectMembers = memAll.data;
      invalidate();
      go('/projects', workerId ? 'workerBudget' : 'project');
    });

    const engForm = document.querySelector('[data-form="engineer"]');
    if (engForm) engForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(engForm);
      const payload = {
        code: String(fd.get('code') || '').trim(),
        name: String(fd.get('name') || '').trim(),
        reg_no: String(fd.get('reg_no') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        username: String(fd.get('username') || '').trim().toLowerCase(),
        password: String(fd.get('password') || ''),
        trade: String(fd.get('trade') || '').trim(),
        role_type: String(fd.get('kind') || 'engineer'),
        kind: String(fd.get('kind') || 'engineer') === 'laborer' ? 'laborer' : 'engineer',
      };
      const keepDraft = () => {
        state.engDraft = {
          kind: payload.role_type, name: payload.name, reg_no: payload.reg_no, phone: payload.phone,
          username: payload.username, password: payload.password, trade: payload.trade,
          projects: (state.engDraft && state.engDraft.projects) || [],
        };
      };
      if (payload.role_type !== 'laborer' && !payload.trade) { keepDraft(); state.formError = 'اختار الصنعة الأول.'; render(); return; }
      const btn = engForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      const { data: { session } } = await sb.auth.getSession();
      let res;
      try {
        res = await fetch(`${M.FUNCTIONS_URL}/create-engineer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify(payload),
        });
      } catch (err) {
        btn.disabled = false;
        keepDraft();
        state.formError = 'سيرفر إضافة المهندسين مش متاح دلوقتي.';
        render();
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        btn.disabled = false;
        keepDraft();
        state.formError = body.error || 'مش عارف يضيف المهندس.';
        render();
        return;
      }
      const created = await res.json().catch(() => ({}));
      const picks = (state.engDraft && state.engDraft.projects) || [];
      if (created && created.id && picks.length) {
        try {
          await sb.from('project_members').insert(picks.map((pid) => ({ project_id: pid, profile_id: created.id })));
        } catch (e) {}
      }
      state.engDraft = null;
      invalidate();
      state.dataLoaded = false;
      go('/engineers', 'engineer');
    });

    // أي نص بيتحط بعد الرسم (قوايم، تلميحات، أزرار مبنية بالكود) لازم يترجم هو كمان
    if (window.I18N) window.I18N.apply(app);
  }

  (async function boot() {
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      const cached = readProfileCache(session.user.id);
      if (cached && Date.now() - (cached._ts || 0) < PROFILE_TTL) {
        state.user = cached;
        const snap = readData();
        if (snap) { applyData(snap); state.dataLoaded = false; }
        parseRoute();
        render();
      }
      await loadProfile(session);
    }
    if (state.user) {
      const wanted = location.hash.replace(/^#/, '');
      state.route = wanted || (state.user.role === 'super_admin' ? '/admin' : (state.user.role === 'manager' ? '/dashboard' : '/me'));
    }
    window.addEventListener('hashchange', route);
    await route();
  })();
})();
