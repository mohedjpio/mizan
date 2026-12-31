/* ميزان — manager screens (client-rendered, same markup as the server version) */
(function () {
  const U = window.UI;
  const { h, icon, money, moneyHtml, countOf, dateTime, dateShort, dateLong, avatar, statusPill, pageHead, kpi, empty, bars, donut, METHODS, isEn } = U;

  const TRADE_GROUPS = [
    { label: 'تشطيبات', items: ['نقاش', 'محار', 'جبس بورد', 'ديكور', 'سيراميك', 'مبلط', 'باركيه', 'ورق حائط', 'رخام وجرانيت', 'عزل', 'ترميم'] },
    { label: 'كهرباء', items: ['كهربائي', 'كهربائي توزيع', 'فني إضاءة', 'فني إنتركم', 'فني كاميرات مراقبة', 'فني شبكات'] },
    { label: 'سباكة', items: ['سباك', 'فني صرف', 'فني غاز', 'فني مضخات'] },
    { label: 'نجارة', items: ['نجار', 'نجار موبيليا', 'نجار مسلح', 'نجار أبواب وشبابيك'] },
    { label: 'ألمنيوم وحديد', items: ['ألوميتال', 'حداد', 'حداد مسلح', 'زجاج'] },
    { label: 'حفر وخرسانة', items: ['عامل حفر', 'فني خرسانة', 'سائق لودر', 'سائق حفار', 'مشرف موقع'] },
    { label: 'تكييف ومصاعد', items: ['فني تكييف وتبريد', 'فني مصاعد', 'فني غلايات'] },
    { label: 'تشغيل وصيانة', items: ['صيانة عامة', 'فني كهرباء صناعية', 'فني ميكانيكا', 'لحام', 'فني ورشة', 'فني طلمبات'] },
    { label: 'خدمات', items: ['أمن', 'سائق', 'عامل نظافة', 'عمالة عامة', 'خدمة', 'أمين مخزن'] },
    { label: 'مهني', items: ['مهندس', 'مساح', 'فني معمل', 'مراقب جودة'] },
  ];
  const TRADES = TRADE_GROUPS.reduce((a, g) => a.concat(g.items), []);
  const tradeOptions = (selected) => TRADE_GROUPS.map((g) => `<optgroup label="${h(g.label)}">${g.items.map((t) => `<option value="${h(t)}" ${selected === t ? 'selected' : ''}>${h(t)}</option>`).join('')}</optgroup>`).join('');
  const tradeTag = (t) => (t ? `<span class="trade-tag">${h(t)}</span>` : '');

  function paymentRow(p, opts) {
    opts = opts || {};
    const m = METHODS[p.method] || METHODS.cash;
    const title = opts.showEngineer ? h(p.engineer_name || p.profiles?.name || '') : h(p.note || 'دفعة');
    const byName = opts.showEngineer ? recorderName(opts.state, p) : '';
    return `<div class="row pay-row">
      <span class="row-ico" style="--m:${m.color};--mt:${m.tint}">${icon(m.icon, 'ico')}</span>
      <div class="row-body">
        <div class="row-title row-title-av">${opts.showEngineer ? avatar(p.engineer_name || '؟', 'xs', p.engineer_avatar ? 'avatars/' + p.engineer_avatar : '') : ''}<span>${title}</span>${opts.showEngineer ? tradeTag(p.engineer_trade) : ''}</div>
        <div class="row-meta"><span>${dateTime(p.created_at)}</span><span class="dot"></span><span>${h(m.label)}</span>${p.project_name ? `<span class="dot"></span><span class="proj-tag">${icon('grid', 'ico-xs')} ${h(p.project_name)}</span>` : ''}${p.note && opts.showEngineer ? `<span class="dot"></span><span class="row-note">${h(p.note)}</span>` : ''}${p.comments_count ? `<a class="row-comments" href="#/payments/${p.id}">${icon('receipt', 'ico-xs')} ${p.comments_count} تعليق</a>` : ''}${opts.showEngineer && p.status === 'pending' && p.confirmed_amount_cents != null ? `<span class="row-rev">${icon('alert', 'ico-xs')} معدّلة — محتاجة تأكيد</span>` : ''}${byName ? `<span class="by-tag">${icon('user', 'ico-xs')} سجّلها ${h(byName)}</span>` : ''}${opts.showEngineer ? `<a class="row-edit" href="#/payments/${p.id}">تفاصيل</a>` : ''}</div>
      </div>
      <div class="row-end"><span class="row-amount">${moneyHtml(p.amount_cents)}</span>${p.status === 'pending' && p.confirmed_amount_cents != null ? `<span class="was-amount">كان ${money(p.confirmed_amount_cents)}</span>` : ''}${statusPill(p.status)}${p.proof_path ? `<button type="button" class="proof-open" data-proof-open="proofs/${h(p.proof_path)}" aria-label="إثبات التحويل"><img class="proof-mini" data-media="proofs/${h(p.proof_path)}" alt="إثبات"></button>` : ''}</div>
    </div>`;
  }

  function canDeleteExpense(state, e) {
    if (!state || !state.user || e.deleted_at) return false;
    const r = state.user.role;
    if (r === 'manager' || r === 'super_admin') return true;
    return String(e.engineer_id) === String(state.user.id);
  }

  function expenseRow(e, opts) {
    opts = opts || {};
    return `<div class="row exp-row">
      <span class="row-ico rose">${icon('bag', 'ico')}</span>
      <div class="row-body">
        <div class="row-title">${h(e.description)}${opts.showEngineer && recorderName(opts.state, e) ? ` <span class="by-tag">${icon('user', 'ico-xs')} سجّلها ${h(recorderName(opts.state, e))}</span>` : ''}</div>
        <div class="row-meta">${opts.showEngineer ? `<span>${h(e.engineer_name || '')}</span>${e.engineer_trade ? tradeTag(e.engineer_trade) : ''}<span class="dot"></span>` : ''}<span>${dateShort(e.spent_at)}</span>${e.project_id ? `<span class="dot"></span><span class="proj-tag">${icon('grid', 'ico-xs')} ${h(projectName(opts.state, e.project_id))}</span>` : ''}</div>
      </div>
      <div class="row-end"><span class="row-amount rose">${moneyHtml(e.amount_cents)}</span>${canDeleteExpense(opts.state, e) ? `<button class="btn btn-quiet btn-sm btn-danger" type="button" data-soft-del="expense:${h(e.id)}:${h(e.description)}">${icon('bag', 'ico-xs')} حذف</button>` : ''}</div>
    </div>`;
  }

  function stats(state) {
    const p = state.payments, e = state.expenses;
    const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
    const confirmed = sum(p.filter((x) => x.status === 'confirmed'), (x) => x.amount_cents);
    const pending = sum(p.filter((x) => x.status === 'pending'), (x) => x.amount_cents);
    const total = confirmed + pending;
    return {
      total, confirmed, pending, expenses: sum(e, (x) => x.amount_cents),
      paymentsCount: p.length,
      pendingCount: p.filter((x) => x.status === 'pending').length,
      confirmedCount: p.filter((x) => x.status === 'confirmed').length,
      expensesCount: e.length,
      max: p.length ? Math.max(...p.map((x) => x.amount_cents)) : 0,
      avg: p.length ? Math.round(total / p.length) : 0,
    };
  }

  function hero(s) {
    const t = s.total || 1;
    const cp = (s.confirmed / t) * 100, pp = (s.pending / t) * 100;
    return `<section class="hero">
      <div class="hero-row"><span class="hero-label">إجمالي المدفوع للفريق</span><a class="chip-btn" href="#/payments">كل الدفعات</a></div>
      <div class="amount"><b>${money(s.total)}</b><span>ج.م</span></div>
      <div class="hero-split">
        <span><i class="k teal"></i> مؤكد <b>${money(s.confirmed)}</b></span><span class="sep"></span>
        <span><i class="k orange"></i> مستني <b>${money(s.pending)}</b></span>
      </div>
      <div class="bar"><i class="base" style="width:${cp.toFixed(1)}%"></i><i class="ot" style="width:${pp.toFixed(1)}%"></i></div>
      <div class="bar-cap"><span>مؤكد ${Math.round(cp)}%</span><span>معلّق ${Math.round(pp)}%</span></div>
    </section>`;
  }

  function kpis(s) {
    return `<div class="kpi-grid">
      ${kpi({ label: 'مؤكد من المهندسين', value: moneyHtml(s.confirmed), sub: countOf(s.confirmedCount, ['دفعة', 'دفعتين', 'دفعات', 'دفعة']), iconName: 'check', tone: 'k1' })}
      ${kpi({ label: 'مستني تأكيد', value: moneyHtml(s.pending), sub: `${countOf(s.pendingCount, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])} لسه`, iconName: 'clock', tone: 'k2' })}
      ${kpi({ label: 'مصروفات الفريق', value: moneyHtml(s.expenses), sub: countOf(s.expensesCount, ['مصروف', 'مصروفين', 'مصروفات', 'مصروف']), iconName: 'bag', tone: 'k4' })}
    </div>`;
  }

  function perEngineer(state) {
    return state.engineers.map((eng) => {
      const own = state.payments.filter((p) => p.engineer_id === eng.id);
      const exp = state.expenses.filter((e) => e.engineer_id === eng.id);
      return {
        ...eng,
        total: own.reduce((s, p) => s + p.amount_cents, 0),
        confirmed: own.filter((p) => p.status === 'confirmed').reduce((s, p) => s + p.amount_cents, 0),
        pending: own.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount_cents, 0),
        pending_count: own.filter((p) => p.status === 'pending').length,
        expenses: exp.reduce((s, e) => s + e.amount_cents, 0),
      };
    });
  }

  function weekly(state, weeks) {
    const now = new Date();
    const startOfWeek = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 1) % 7)); return x; };
    const cur = startOfWeek(now);
    const out = [];
    for (let i = weeks - 1; i >= 0; i--) {
      const s = new Date(cur.getTime() - i * 7 * 864e5);
      const e = new Date(s.getTime() + 7 * 864e5);
      out.push({ label: `${s.getDate()}/${s.getMonth() + 1}`, value: 0, s, e });
    }
    state.payments.forEach((p) => {
      const t = new Date(p.created_at).getTime();
      for (const b of out) if (t >= b.s.getTime() && t < b.e.getTime()) { b.value += p.amount_cents; break; }
    });
    return out;
  }

  function methodTotals(state) {
    return Object.entries(METHODS).map(([k, m]) => ({
      key: k, label: m.label, color: m.color,
      value: state.payments.filter((p) => p.method === k).reduce((s, p) => s + p.amount_cents, 0),
    }));
  }

  function legend(ms, total) {
    return `<ul class="legend">${ms.map((m) => `<li><span class="legend-dot" style="background:${m.color}"></span><span class="legend-name">${h(m.label)}</span><span class="legend-val">${money(m.value)}</span><span class="legend-pct">${total ? Math.round((m.value / total) * 100) : 0}%</span></li>`).join('')}</ul>`;
  }

  function dashboard(state) {
    const s = stats(state);
    const engs = perEngineer(state);
    const max = Math.max(...engs.map((e) => e.total), 1);
    const recent = [...state.payments].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5);
    const floats = state.engineers.map((e) => ({ eng: e, f: U.floatOf(state, e.id) })).filter((x) => x.f.kids > 0);
    const floatTotal = floats.reduce((sum, x) => sum + x.f.inHand, 0);
    const floatRows = floats.slice(0, 4).map((x) => `<a class="row" href="#/engineers/${x.eng.id}"><span class="row-ico">${icon('wallet', 'ico')}</span><div class="row-body"><div class="row-title">${h(x.eng.name)}</div><div class="row-meta"><span>استلم ${money(x.f.received)}</span><span class="dot"></span><span>صرف ${money(x.f.spent)}</span></div></div><div class="row-end"><span class="row-amount ${x.f.inHand < 0 ? 'warn' : ''}">${moneyHtml(x.f.inHand)}</span></div></a>`).join('');
    return `${pageHead({ eyebrow: dateLong(new Date()), title: `أهلاً، ${state.user.name.split(' ')[0]}`, subtitle: 'دي حسابات الفريق لحد دلوقتي — المدفوع، اللي مستني تأكيد، ومصروفات المهندسين.', actions: `<a class="btn btn-primary" href="#/payments/new">${icon('plus', 'ico-xs')} تسجيل دفعة</a>` })}
      ${kpis(s)}
      ${floats.length ? `<section class="card float-card">
        <div class="card-head"><div><h2 class="card-title">العهد في اليد</h2><p class="card-sub">إجمالي ${money(floatTotal)} ج.م في يد ${countOf(floats.length, ['مهندس', 'مهندسين', 'مهندسين', 'مهندس'])} — المؤكد اللي استلموه ناقص المؤكد اللي دفعوه لناسهم.${(function () { const pi = floats.reduce((s, x) => s + (x.f.pendingIn || 0), 0); const po = floats.reduce((s, x) => s + (x.f.pendingOut || 0), 0); return (pi || po) ? ` <b>مستني تأكيد: ${money(pi)} داخل، ${money(po)} خارج.</b>` : ''; })()}</p></div><a class="link-more" href="#/engineers">الفريق ${icon('chevron', 'ico-xs')}</a></div>
        <div class="rows">${floatRows}</div>
      </section>` : ''}
      <div class="grid grid-2-1">
        <section class="card"><div class="card-head"><div><h2 class="card-title">الدفعات آخر ٨ أسابيع</h2><p class="card-sub">إجمالي كل أسبوع</p></div><span class="chip-soft">${icon('chart', 'ico-xs')} ${money(s.total)} ج.م</span></div>${bars(weekly(state, 8))}</section>
        <section class="card"><div class="card-head"><div><h2 class="card-title">طرق الدفع</h2><p class="card-sub">توزيع الإجمالي</p></div></div>${donut(methodTotals(state), s.total, 'إجمالي المدفوع')}${legend(methodTotals(state), s.total)}</section>
      </div>
      <div class="grid grid-2">
        <section class="card"><div class="card-head"><div><h2 class="card-title">المهندسين</h2><p class="card-sub">${countOf(engs.length, ['مهندس', 'مهندسين', 'مهندسين', 'مهندس'])}</p></div><a class="link-more" href="#/engineers">الكل ${icon('chevron', 'ico-xs')}</a></div>
          <div class="bar-list">${engs.length ? engs.map((e) => `<div class="bar-row"><div class="bar-head"><span class="bar-name">${avatar(e.name, 'xs', e.avatar_path ? 'avatars/' + e.avatar_path : '')}<span>${h(e.name)}</span></span><span class="bar-val">${money(e.total)} <small>ج.م</small></span></div><div class="bar-track"><span class="bar-fill" style="width:${Math.max(Math.round((e.total / max) * 100), e.total > 0 ? 4 : 0)}%"></span></div></div>`).join('') : empty({ iconName: 'users', title: 'مفيش مهندسين لسه', action: '<a class="btn btn-primary btn-sm" href="#/engineers/new">إضافة مهندس</a>' })}</div>
        </section>
        <section class="card"><div class="card-head"><div><h2 class="card-title">آخر الدفعات</h2><p class="card-sub">أحدث ${countOf(recent.length, ['حركة', 'حركتين', 'حركات', 'حركة'])}</p></div><a class="link-more" href="#/payments">الكل ${icon('chevron', 'ico-xs')}</a></div>
          <div class="rows">${recent.length ? recent.map((p) => paymentRow(p, { showEngineer: true })).join('') : empty({ title: 'مفيش دفعات لسه' })}</div>
        </section>
      </div>`;
  }

  function teamList(state) {
    const engs = perEngineer(state).map((e) => Object.assign({}, e, { kind: 'engineer' }));
    const labs = (state.laborers || []).map((l) => {
      const list = (state.workEntries || []).filter((w) => String(w.laborer_id) === String(l.id));
      const total = list.reduce((x, w) => x + Number(w.total_cents || 0), 0);
      const conf = list.filter((w) => w.status === 'confirmed').reduce((x, w) => x + Number(w.total_cents || 0), 0);
      return Object.assign({}, l, {
        kind: 'laborer',
        total,
        pending: total - conf,
        pending_count: list.filter((w) => w.status === 'pending').length,
        days: list.reduce((x, w) => x + Number(w.days || 0), 0),
        expenses: 0,
      });
    });
    return engs.concat(labs);
  }

  function engFiltered(state) {
    const f = (state.filters && state.filters.team) || { q: '', trade: 'all' };
    const q = String(f.q || '').trim().toLowerCase();
    return teamList(state).filter((e) => {
      if (f.trade && f.trade !== 'all' && (e.trade || '') !== f.trade) return false;
      if (!q) return true;
      return String(e.name || '').toLowerCase().includes(q) || String(e.reg_no || '').includes(q) || String(e.trade || '').toLowerCase().includes(q) || String(e.phone || '').includes(q);
    });
  }

  function engGrid(state, list) {
    if (!list.length) {
      if (!teamList(state).length) return `<div class="card">${empty({ iconName: 'users', title: 'مفيش حد في الفريق لسه', text: 'ضيف أول واحد واديه اسم المستخدم وكلمة المرور.', action: '<a class="btn btn-primary" href="#/engineers/new">إضافة شخص</a>' })}</div>`;
      return `<div class="card">${empty({ iconName: 'search', title: 'مفيش نتايج', text: 'جرّب تغيّر البحث أو الصنعة.' })}</div>`;
    }
    return `<div class="eng-grid">${list.map((e) => {
      const isLab = e.kind === 'laborer';
      const href = isLab ? '#/laborers/' + e.id : '#/engineers/' + e.id;
      const sub = isLab ? 'عامل بأجر يومي' + (e.trade ? ' · ' + h(e.trade) : '') : (e.trade ? h(e.trade) : 'من غير صنعة') + (e.reg_no ? ' · سجل ' + h(e.reg_no) : '');
      const stats = isLab
        ? `<div><span>الأيام</span><b>${Number(e.days || 0)}</b></div><div><span>اليوميات</span><b>${money(e.total)}</b></div><div><span>معلّق</span><b class="warn">${money(e.pending)}</b></div>`
        : `<div><span>إجمالي اللي استلمه</span><b>${money(e.total)}</b></div><div><span>معلّق</span><b class="warn">${money(e.pending)}</b></div><div><span>مصروفات</span><b>${money(e.expenses)}</b></div>`;
      return `<a class="eng-card" href="${href}">
        <div class="eng-top">${avatar(e.name, 'lg', e.avatar_path ? 'avatars/' + e.avatar_path : '')}<div class="eng-id"><strong>${h(e.name)}${isLab ? ' <span class="trade-tag">عامل</span>' : ''}</strong><small>${sub}</small></div><span class="eng-arrow">${icon('chevron', 'ico')}</span></div>
        <div class="eng-stats">${stats}</div>
        ${personProjects(state, e.id).length ? `<div class="eng-projs">${personProjects(state, e.id).map((pid) => `<span class="proj-chip">${h(projectName(state, pid))}</span>`).join('')}</div>` : ''}
        ${e.pending_count ? `<div class="eng-foot">${icon('clock', 'ico-xs')} ${countOf(e.pending_count, ['سجل', 'سجلين', 'سجلات', 'سجل'])} مستني تأكيد</div>` : ''}
      </a>`;
    }).join('')}</div>`;
  }

  function refreshEngineers(state) {
    const box = document.getElementById('eng-grid-wrap');
    if (box) box.innerHTML = engGrid(state, engFiltered(state));
    const sub = document.querySelector('.page-head .sub');
    if (sub) sub.textContent = engSub(state, engFiltered(state));
  }

  function engSub(state, list) {
    return isEn() ? `${countOf(list.length, ['شخص', 'شخص', 'أشخاص', 'شخص'])} on the team` : `${countOf(list.length, ['شخص', 'اتنين', 'أشخاص', 'شخص'])} في الفريق`;
  }

  function engineers(state) {
    const engs = engFiltered(state);
    const ws = state.workspace;
    const wsLink = ws && ws.code ? `${location.origin}${location.pathname}#/w/${ws.code}` : '';
    return `${pageHead({ title: 'الفريق', subtitle: engSub(state, engs), actions: `<a class="btn btn-primary" href="#/engineers/new">${icon('plus', 'ico-xs')} إضافة شخص</a>` })}
      ${wsLink ? `<section class="card"><div class="card-head"><div><h2 class="card-title">رابط دخول المهندسين</h2><p class="card-sub">ابعت الرابط ده لمهندسينك، يدخلوا منه باسم المستخدم وكلمة المرور اللي انت حددتهم.</p></div><span class="chip-soft">${icon('key', 'ico-xs')} مساحة ${h(ws.code)}</span></div>
        <div class="field"><span class="input-wrap">${icon('users', 'ico input-ico')}<input value="${h(wsLink)}" readonly onclick="this.select()"></span></div></section>` : ''}
      <div class="search-bar">
        <label class="input-wrap search-wrap">${icon('search', 'ico input-ico')}<input type="search" data-fteam-q value="${h((state.filters.team || {}).q || '')}" placeholder="دوّر بالاسم أو رقم السجل أو الصنعة" autocomplete="off" spellcheck="false"></label>
        <label class="date-field"><span class="date-lbl">الصنعة</span><select data-fteam-trade>${['all'].concat(TRADES).map((t) => `<option value="${t}" ${((state.filters.team || {}).trade || 'all') === t ? 'selected' : ''}>${t === 'all' ? 'كل الصنايع' : h(t)}</option>`).join('')}</select></label>
      </div>
      <div id="eng-grid-wrap">${engGrid(state, engs)}</div>`;
  }

  function engineerForm(state, error) {
    const d = state.engDraft || {};
    const v = (k) => h(d[k] || '');
    return `${pageHead({ title: 'إضافة شخص للفريق', subtitle: (state.user && state.user.role === 'engineer') ? 'صنايعي أو عامل — انت اللي بتحدد الصنعة واسم المستخدم وكلمة المرور.' : 'مهندس أو صنايعي — انت اللي بتحدد الصنعة واسم المستخدم وكلمة المرور.', actions: `<a class="btn btn-quiet" href="#/engineers">${icon('arrow', 'ico-xs')} رجوع</a>` })}
      <form class="card form-card" data-form="engineer">
        ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
        <div class="form-grid">
          <label class="field"><span class="field-label">النوع</span><span class="input-wrap">${icon('users', 'ico input-ico')}<select name="kind" data-kind-select>${(state.user && state.user.role === 'engineer')
            ? `<option value="craftsman" ${d.kind === 'laborer' ? '' : 'selected'}>صنايعي — بأجر بالمبلغ</option><option value="laborer" ${d.kind === 'laborer' ? 'selected' : ''}>عامل — بأجر يومي</option>`
            : `<option value="engineer" ${d.kind === 'engineer' || !d.kind ? 'selected' : ''}>مهندس — بيضيف صنايعية وعمال تحته</option><option value="craftsman" ${d.kind === 'craftsman' ? 'selected' : ''}>صنايعي — بأجر بالمبلغ</option><option value="laborer" ${d.kind === 'laborer' ? 'selected' : ''}>عامل — بأجر يومي</option>`}</select></span></label>
          <label class="field"><span class="field-label">الاسم بالكامل</span><span class="input-wrap">${icon('user', 'ico input-ico')}<input name="name" placeholder="مثال: أحمد حسن" value="${v('name')}" required></span></label>
          <label class="field"><span class="field-label">رقم السجل</span><span class="input-wrap">${icon('receipt', 'ico input-ico')}<input name="reg_no" placeholder="مثال: 1042" value="${v('reg_no')}" required></span></label>
          <label class="field"><span class="field-label">الصنعة</span><span class="input-wrap">${icon('bag', 'ico input-ico')}<select name="trade" data-trade-select required><option value="" disabled ${d.trade ? '' : 'selected'}>اختار الصنعة</option>${tradeOptions(d.trade)}</select><small class="field-hint" data-trade-hint>الصنعة مطلوبة للمهندس والصنيعي.</small></span></label>
          <label class="field"><span class="field-label">رقم الموبايل <small>(اختياري)</small></span><span class="input-wrap">${icon('phone', 'ico input-ico')}<input name="phone" placeholder="01xxxxxxxxx" value="${v('phone')}"></span></label>
          <div class="field"><span class="field-label">المشاريع <small>(اختياري — أكتر من واحد)</small></span>
            <div class="chips">${(state.projects || []).length ? state.projects.map((pr) => `<button class="chip ${(d.projects || []).some((x) => String(x) === String(pr.id)) ? 'is-on' : ''}" type="button" data-proj-pick="${pr.id}">${h(pr.name)}</button>`).join('') : '<span class="field-hint">مفيش مشاريع لسه — تقدر تضيفه لأي مشروع بعدين من صفحته.</span>'}</div>
          </div>
          <div class="form-sep"><span>بيانات الدخول</span></div>
          <label class="field"><span class="field-label">اسم المستخدم</span><span class="input-wrap">${icon('user', 'ico input-ico')}<input name="username" placeholder="ahmed.hassan" autocapitalize="none" value="${v('username')}" required></span><small class="field-hint">حروف إنجليزي وأرقام ونقطة، من غير مسافات.</small></label>
          <label class="field"><span class="field-label">كلمة المرور</span><span class="input-wrap">${icon('lock', 'ico input-ico')}<input name="password" type="text" placeholder="8 حروف على الأقل" value="${v('password')}" required minlength="8"><button class="eye" type="button" data-gen-pass title="توليد">${icon('key', 'ico')}</button></span><small class="field-hint">ادّيها له، ويقدر يغيّرها من صفحته.</small></label>
        </div>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} إضافة الشخص</button><a class="btn btn-quiet" href="#/engineers">إلغاء</a></div>
      </form>`;
  }

  function personProjectsCard(state, personId) {
    const mine = personProjects(state, personId);
    const all = state.projects || [];
    if (!all.length) return '';
    return `<section class="card">
      <div class="card-head"><div><h2 class="card-title">المشاريع</h2><p class="card-sub">اضغط على مشروع تضيفه أو تشيله — بيتحفظ فورًا.</p></div></div>
      <div class="chips">${all.map((pr) => `<button class="chip ${mine.some((x) => String(x) === String(pr.id)) ? 'is-on' : ''}" type="button" data-person-proj="${personId}" data-project="${pr.id}">${h(pr.name)}</button>`).join('')}</div>
    </section>`;
  }

  function engineerDetail(state, id) {
    const eng = perEngineer(state).find((e) => String(e.id) === String(id));
    if (!eng) return empty({ title: 'المهندس مش موجود' });
    const fe = state.filters.eng;
    const pays = FILTERS.payments(state.payments.filter((p) => p.engineer_id === eng.id && !p.deleted_at).sort(byNewest('created_at')), fe);
    const exps = FILTERS.expenses(state.expenses.filter((e) => e.engineer_id === eng.id && !e.deleted_at).sort(byNewest('spent_at')), fe);
    return `${pageHead({ title: eng.name, subtitle: eng.reg_no ? `رقم السجل ${eng.reg_no}` : '', actions: `<a class="btn btn-primary" href="#/payments/new?engineer=${eng.id}">${icon('plus', 'ico-xs')} تسجيل دفعة</a><a class="btn btn-quiet" href="#/engineers/${eng.id}/statement">${icon('print', 'ico-xs')} بيان الشهر</a><button class="btn btn-quiet btn-danger" type="button" data-soft-del="person:${h(eng.id)}:${h(eng.name)}">${icon('bag', 'ico-xs')} حذف من الفريق</button>` })}
      <section class="card profile-card">
        <div class="profile-main">${avatar(eng.name, 'xl', eng.avatar_path ? 'avatars/' + eng.avatar_path : '')}<div><h2>${h(eng.name)}</h2><div class="profile-meta">${eng.trade ? `<span>${icon('bag', 'ico-xs')} ${h(eng.trade)}</span>` : '<span>من غير صنعة</span>'}<span>${icon('user', 'ico-xs')} ${h(eng.username)}</span>${eng.phone ? `<span>${icon('phone', 'ico-xs')} ${h(eng.phone)}</span>` : ''}${eng.reg_no ? `<span>${icon('receipt', 'ico-xs')} سجل ${h(eng.reg_no)}</span>` : ''}</div></div></div>
        <div class="profile-kpis"><div><span>إجمالي اللي استلمه</span><b>${moneyHtml(eng.total)}</b></div><div><span>معلّق</span><b class="warn">${moneyHtml(eng.pending)}</b></div><div><span>مصروفات</span><b>${moneyHtml(eng.expenses)}</b></div></div>
      <form class="trade-form" data-form="trade" data-id="${eng.id}">
        <label class="date-field"><span class="date-lbl">الصنعة</span><select name="trade" required><option value="" disabled ${eng.trade ? '' : 'selected'}>اختار الصنعة</option>${tradeOptions(eng.trade)}</select></label>
        <button class="btn btn-quiet btn-sm" type="submit">${icon('check', 'ico-xs')} حفظ الصنعة</button>
      </form>
      </section>
      ${personProjectsCard(state, eng.id)}
      ${(function () {
        const f = U.floatOf(state, eng.id);
        if (!f.kids) return '';
        return `<section class="card float-card">
          <div class="card-head"><div><h2 class="card-title">العهدة</h2><p class="card-sub">المؤكد بس: اللي استلمه ناقص اللي دفعه للناس اللي تحته (${countOf(f.kids, ['شخص', 'شخصين', 'أشخاص', 'شخص'])}).</p></div></div>
          <div class="profile-kpis"><div><span>استلم</span><b>${moneyHtml(f.received)}</b></div><div><span>صرف على ناسه</span><b>${moneyHtml(f.spent)}</b></div><div><span>في اليد</span><b class="${f.inHand < 0 ? 'warn' : 'ok'}">${moneyHtml(f.inHand)}</b></div></div>
          ${U.floatPending(f)}
          ${f.pending ? `<div class="float-note">${icon('clock', 'ico-xs')} منهم ${money(f.pending)} ج.م لسه مستني تأكيد الاستلام.</div>` : ''}
          ${f.inHand < 0 ? `<div class="float-note warn">${icon('alert', 'ico-xs')} صرف أكتر من اللي استلم بـ ${money(Math.abs(f.inHand))} ج.م.</div>` : ''}
        </section>`;
      })()}
      ${searchBar('data-feng', state.filters.eng, '')}
      <div class="grid grid-2">
        <section class="card"><div class="card-head"><div><h2 class="card-title">الدفعات</h2><p class="card-sub">${countOf(pays.length, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])}</p></div></div><div class="rows" id="eng-pay-rows">${engPayRows(pays)}</div></section>
        <section class="card"><div class="card-head"><div><h2 class="card-title">مصروفاته</h2><p class="card-sub">${countOf(exps.length, ['مصروف', 'مصروفين', 'مصروفات', 'مصروف'])}</p></div></div><div class="rows" id="eng-exp-rows">${engExpRows(exps)}</div></section>
      </div>`;
  }

  /* صفحة الدفعة: التفاصيل + خيط التعليقات */
  function refused(kind) {
    const what = kind === 'work' ? 'يومية العامل دي' : 'الدفعة دي';
    return `${pageHead({ title: 'مش مسموح', subtitle: 'التعديل للي سجّل السجل بس.', actions: `<a class="btn btn-quiet" href="#/payments">${icon('arrow', 'ico-xs')} رجوع</a>` })}
      <section class="card">${empty({ iconName: 'lock', title: 'مش مسموح تعدّل ' + what, text: 'اللي سجّل الدفعة أو اليومية هو اللي يقدر يعدّلها. انت تقدر تأكد الاستلام أو ترفض، وبس.' })}</section>`;
  }

  function paymentDetail(state, id) {
    const pay = (state.payments || []).find((p) => String(p.id) === String(id));
    if (!pay) return empty({ iconName: 'receipt', title: 'الدفعة مش موجودة', text: 'يمكن اتحذفت أو مش من مساحتك.' });
    const m = METHODS[pay.method] || METHODS.cash;
    const isMgr = state.user && (state.user.role === 'manager' || state.user.role === 'super_admin');
    const mine = state.user && String(state.user.id) === String(pay.engineer_id);
    const line = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
    const canDel = !pay.deleted_at && (isMgr || mine);
    return `${pageHead({ title: 'دفعة', subtitle: h(pay.engineer_name || '') + (pay.note ? ' — ' + h(pay.note) : ''), actions: `<a class="btn btn-quiet" href="#/payments">${icon('arrow', 'ico-xs')} الدفعات</a>${canDel ? `<button class="btn btn-quiet btn-danger" type="button" data-soft-del="payment:${h(pay.id)}:${money(pay.amount_cents)} ج.م">${icon('bag', 'ico-xs')} حذف الدفعة</button>` : ''}` })}
      ${pay.deleted_at ? `<div class="card"><div class="float-note">${icon('alert', 'ico-xs')} الدفعة دي في الأرشيف — مش ظاهرة في القوايم، وفلوسها لسه محسوبة في الميزانية والعهدة. ترجّعها من تبويب الأرشيف.</div></div>` : ''}
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">${money(pay.amount_cents)} ج.م</h2><p class="card-sub">${h(m.label)} · ${dateTime(pay.created_at)}</p></div>${statusPill(pay.status)}</div>
        <div class="kv-list">
          ${pay.project_name ? line('المشروع', h(pay.project_name)) : ''}
          ${pay.confirmed_at ? line('اتأكدت في', dateTime(pay.confirmed_at)) : ''}
          ${pay.confirmed_amount_cents != null && pay.confirmed_amount_cents !== pay.amount_cents ? line('المؤكد قبل التعديل', money(pay.confirmed_amount_cents) + ' ج.م') : ''}
          ${pay.note ? line('سبب المبلغ', h(pay.note)) : ''}
        </div>
        ${pay.proof_path ? `<button type="button" class="proof-open proof-open-lg" data-proof-open="proofs/${h(pay.proof_path)}"><img class="proof-thumb" data-media="proofs/${h(pay.proof_path)}" alt="إثبات"></button>` : ''}
        <div class="form-actions">
          ${isMgr ? `<a class="btn btn-quiet" href="#/payments/${pay.id}/edit">${icon('check', 'ico-xs')} تعديل</a>` : ''}
          ${mine && pay.status === 'pending' ? `<button class="btn btn-primary" type="button" data-confirm="${pay.id}">${icon('check', 'ico-xs')} تم التأكيد</button>` : ''}
        </div>
      </section>
      ${window.COMMENTS ? window.COMMENTS.card(pay.id) : ''}`;
  }

  function paymentForm(state, error, pay) {
    const sel = pay ? pay.engineer_id : (state.preselect || '');
    const isEdit = !!pay;
    const amountVal = pay ? money(pay.amount_cents) : '';
    const methodNow = pay ? pay.method : Object.keys(METHODS)[0];
    const existingProof = pay && pay.proof_path ? pay.proof_path : '';
    const floatObj = (!isEdit && state.user && state.user.role === 'engineer') ? U.floatOf(state, state.user.id) : null;
    const floatAvail = floatObj ? floatObj.inHand : null;
    const projects = state.projects || [];
    const projSel = pay && pay.project_id ? String(pay.project_id) : String(state.preselectProject || '');
    const projRequired = projects.length > 0;
    const people = (state.engineers || []).map((e) => Object.assign({}, e, { kind: 'engineer' }))
      .concat((state.laborers || []).map((l) => Object.assign({}, l, { kind: 'laborer' })));
    return `${pageHead({ title: isEdit ? 'تعديل دفعة' : 'تسجيل دفعة', subtitle: isEdit ? (pay.status === 'confirmed' ? 'الدفعة مؤكدة — أي تعديل في المبلغ بيرجّعها للتأكيد من جديد.' : 'عدّل المبلغ أو الطريقة أو الملاحظة، أو احذف الدفعة.') : 'المبلغ هيفضل «مستني تأكيد» لحد ما المستلم يأكد الاستلام من صفحته.', actions: `<a class="btn btn-quiet" href="#/payments">${icon('arrow', 'ico-xs')} الدفعات</a>` })}
      <form class="card form-card" data-form="payment"${isEdit ? ` data-payment-id="${pay.id}" data-proof-path="${h(existingProof)}"` : ''}${floatAvail === null ? '' : ` data-float-avail="${floatAvail}"`}>
        ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
        ${pay && pay.status === 'confirmed' ? `<div class="flash flash-inline is-warn">${icon('alert', 'ico')}<span>الدفعة دي مؤكدة من المستلم. أي تعديل في المبلغ أو الطريقة أو التاريخ بيرجّعها «مستني تأكيد»، والمستلم لازم يأكد الأرقام الجديدة بنفسه.</span></div>` : ''}
        ${pay && pay.status === 'pending' && pay.confirmed_amount_cents != null ? `<div class="flash flash-inline is-warn">${icon('alert', 'ico')}<span>المبلغ المؤكد قبل التعديل: <b>${money(pay.confirmed_amount_cents)} ج.م</b> — المطلوب تأكيده دلوقتي: <b>${money(pay.amount_cents)} ج.م</b>.</span></div>` : ''}
        <label class="field"><span class="field-label">المشروع</span><span class="input-wrap">${icon('grid', 'ico input-ico')}<select name="project_id" data-proj-select${projRequired ? ' required' : ''}>${projects.length ? `<option value="" ${projSel ? '' : 'selected'} ${projRequired ? 'disabled' : ''}>${projRequired ? 'اختار المشروع' : 'من غير مشروع'}</option>${projects.map((p) => `<option value="${p.id}" data-left="${Number(p.budget_cents) - Number(p.spent_cents)}" data-pending="${Number(p.pending_spent_cents || 0)}" ${String(p.id) === projSel ? 'selected' : ''}>${h(p.name)}${Number(p.budget_cents) > 0 && !(state.user && state.user.role === 'engineer') ? ` — متاح ${money(Number(p.budget_cents) - Number(p.spent_cents))} ج.م` : ''}</option>`).join('')}` : '<option value="">مفيش مشاريع — الدفعة هتتسجل من غير مشروع</option>'}</select></span></label>
        <label class="field"><span class="field-label">المستلم</span><span class="input-wrap">${icon('users', 'ico input-ico')}<select name="engineer_id" data-eng-select required><option value="" disabled ${sel ? '' : 'selected'}>اختار المستلم</option>${people.map((e) => `<option value="${e.id}" data-kind="${e.kind}" ${String(e.id) === String(sel) ? 'selected' : ''}>${h(e.name)}${e.trade ? ' — ' + h(e.trade) : ''}${e.kind === 'laborer' ? ' — عامل' : (e.reg_no ? ` — سجل ${h(e.reg_no)}` : '')}</option>`).join('')}</select></span></label>
        <p class="field-hint" data-proj-hint hidden></p>
        <p class="field-hint" data-eng-hint>اختار المشروع الأول — قايمة الأشخاص بتتقصر على فريق المشروع، وتقدر تختار أي حد من «باقي الفريق».</p>
        <label class="field"><span class="field-label">المبلغ</span><span class="amount-wrap"><input name="amount" inputmode="decimal" placeholder="0" value="${h(amountVal)}" required autocomplete="off"><span class="amount-cur">ج.م</span></span>
          <span class="quick-amounts">${[500, 1000, 5000, 10000].map((v) => `<button class="quick" type="button" data-amount="${v}">${money(v * 100)}</button>`).join('')}</span>
          ${floatAvail !== null ? `<small class="field-hint">العهدة الباقية في إيدك: ${money(floatAvail)} ج.م</small>` : ''}</label>
        <div class="wb-warn" data-wb-warn hidden></div>
        <div class="field"><span class="field-label">طريقة الدفع</span><div class="method-grid">
          ${Object.entries(METHODS).map(([k, m], i) => `<label class="method-opt"><input type="radio" name="method" value="${k}" ${(isEdit ? methodNow === k : i === 0) ? 'checked' : ''}><span class="method-inner" style="--m:${m.color};--mt:${m.tint}"><span class="method-ico">${icon(m.icon, 'ico')}</span><span class="method-text"><b>${h(m.label)}</b><small>${k === 'cash' ? 'استلم كاش' : k === 'wallet' ? 'محفظة موبايل' : 'تحويل إنستاباي'}</small></span></span></label>`).join('')}
        </div></div>
        <label class="field"><span class="field-label">صورة التحويل <small>(${isEdit && existingProof ? 'استبدال اختياري' : 'مطلوبة للمحفظة وإنستاباي'})</small></span>${isEdit && existingProof ? `<button type="button" class="proof-open proof-open-lg" data-proof-open="proofs/${h(existingProof)}" aria-label="إثبات التحويل"><img class="proof-thumb" data-media="proofs/${h(existingProof)}" alt="إثبات التحويل"></button>` : ''}<span class="input-wrap">${icon('receipt', 'ico input-ico')}<input type="file" name="proof" accept="image/*" data-proof-input></span><small class="field-hint">سكرين شوت التحويل — المهندس بيشوفها قبل ما يأكد الاستلام.</small></label>
        <label class="field"><span class="field-label">سبب المبلغ <small>(بيظهر للمهندس)</small></span><textarea name="note" rows="3" placeholder="مثال: دفعة أولى عن أعمال التصميم — فيلا سموحة">${pay && pay.note ? h(pay.note) : ''}</textarea></label>
        <div class="meta-line">${icon('calendar', 'ico-xs')}<span>التاريخ والوقت بيتسجلوا تلقائي: <b>${dateTime(new Date())}</b></span></div>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} ${isEdit ? (pay.status === 'confirmed' ? 'حفظ وإرسال للتأكيد' : 'حفظ التعديلات') : 'تسجيل الدفعة'}</button><a class="btn btn-quiet" href="#/payments">إلغاء</a>${isEdit && pay.status !== 'confirmed' && pay.confirmed_amount_cents == null ? `<button class="btn btn-quiet btn-danger" type="button" data-soft-del="payment:${h(pay.id)}:${money(pay.amount_cents)} ج.م">${icon('bag', 'ico-xs')} حذف الدفعة</button>` : ''}</div>
      </form>`;
  }

  const projMembers = (state, pid) => (state.projectMembers || []).filter((m) => String(m.project_id) === String(pid)).map((m) => String(m.profile_id));
  const personProjects = (state, uid) => (state.projectMembers || []).filter((m) => String(m.profile_id) === String(uid)).map((m) => String(m.project_id));
  const projectName = (state, pid) => { const p = ((state && state.projects) || []).find((x) => String(x.id) === String(pid)); return p ? p.name : ''; };

  const chip = (label, on, attrs) => `<button class="chip ${on ? 'is-on' : ''}" type="button" ${attrs}>${h(label)}</button>`;
  const byNewest = (k) => (a, b) => new Date(b[k]) - new Date(a[k]);
  const recorderName = (state, row) => {
    const id = row && row.created_by;
    if (!id || !state || !state.user) return '';
    if (String(id) === String(state.user.id)) return '';
    const u = (state.engineers || []).concat(state.laborers || []).find((x) => String(x.id) === String(id));
    return u ? u.name : '';
  };

  function searchBar(kind, f, withExport, trades) {
    const tradeSel = trades ? `<label class="date-field"><span class="date-lbl">الصنعة</span><select ${kind}-trade>${['all'].concat(trades).map((t) => `<option value="${h(t)}" ${(f.trade || 'all') === t ? 'selected' : ''}>${t === 'all' ? 'كل الصنايع' : h(t)}</option>`).join('')}</select></label>` : '';
    return `<div class="search-bar">
      <label class="input-wrap search-wrap">${icon('search', 'ico input-ico')}<input type="search" ${kind}-q value="${h(f.q || '')}" placeholder="دوّر بالاسم أو المبلغ أو الملاحظة" autocomplete="off" spellcheck="false"></label>
      ${tradeSel}
      <label class="date-field"><span class="date-lbl">من</span><input type="date" ${kind}-from value="${h(f.from || '')}" aria-label="من تاريخ"></label>
      <label class="date-field"><span class="date-lbl">إلى</span><input type="date" ${kind}-to value="${h(f.to || '')}" aria-label="إلى تاريخ"></label>
      ${withExport ? `<button class="btn btn-quiet btn-sm export-btn" type="button" data-export="${withExport}">${icon('download', 'ico-xs')} تصدير CSV</button>` : ''}
    </div>`;
  }

  function payRows(state, list) {
    if (!list.length) {
      if (!state.payments.length) return empty({ iconName: 'receipt', title: 'مفيش دفعات لسه', text: 'سجّل أول دفعة لمهندس من الفريق.', action: '<a class="btn btn-primary btn-sm" href="#/payments/new">تسجيل دفعة</a>' });
      return empty({ iconName: 'search', title: 'مفيش نتايج', text: 'جرّب تغيّر البحث أو الفلتر أو مدى التاريخ.' });
    }
    return list.map((p) => paymentRow(p, { showEngineer: true, state })).join('');
  }

  function paySub(list, state) {
    const total = list.reduce((s, p) => s + p.amount_cents, 0);
    const uid = state && state.user ? String(state.user.id) : '';
    const mine = list.filter((p) => !p.created_by || String(p.created_by) === uid);
    const engs = list.filter((p) => p.created_by && String(p.created_by) !== uid);
    const split = engs.length
      ? ` — منك ${money(mine.reduce((a, p) => a + p.amount_cents, 0))} ج.م، ومن المهندسين ${money(engs.reduce((a, p) => a + p.amount_cents, 0))} ج.م`
      : '';
    return isEn() ? `${countOf(list.length, ['payment', 'payments', 'payments', 'payments'])} shown — total ${money(total)} EGP` : `${countOf(list.length, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])} معروضة — إجمالي ${money(total)} ج.م${split}`;
  }

  function payments(state) {
    const f = state.filters.payments;
    const list = FILTERS.payments([...state.payments].filter((p) => !p.deleted_at).sort(byNewest('created_at')), f);
    return `${pageHead({ title: 'الدفعات', subtitle: paySub(list, state), actions: `<a class="btn btn-primary" href="#/payments/new">${icon('plus', 'ico-xs')} تسجيل دفعة</a>` })}
      <div class="filter-bar">
        <div class="chips">${chip('الكل', f.status === 'all', 'data-fpay-status="all"')}${chip('مستني تأكيد', f.status === 'pending', 'data-fpay-status="pending"')}${chip('مؤكد', f.status === 'confirmed', 'data-fpay-status="confirmed"')}</div>
        <div class="chips">${chip('كل الطرق', f.method === 'all', 'data-fpay-method="all"')}${Object.entries(METHODS).map(([k, m]) => chip(m.label, f.method === k, `data-fpay-method="${k}"`)).join('')}</div>
      </div>
      ${searchBar('data-fpay', f, 'payments', TRADES)}
      <section class="card"><div class="rows" id="pay-rows">${payRows(state, list)}</div></section>`;
  }

  function refreshPayments(state) {
    const f = state.filters.payments;
    const list = FILTERS.payments([...state.payments].filter((p) => !p.deleted_at).sort(byNewest('created_at')), f);
    const box = document.getElementById('pay-rows');
    if (box) box.innerHTML = payRows(state, list);
    const sub = document.querySelector('.page-head .sub');
    if (sub) sub.textContent = paySub(list, state);
  }

  function analytics(state) {
    const s = stats(state);
    const engs = perEngineer(state);
    const cp = s.total ? (s.confirmed / s.total) * 100 : 0;
    return `${pageHead({ title: 'التحليلات', subtitle: 'الصورة الكاملة: فين بتروح الفلوس، مين استلم إيه، وإيه اللي لسه معلّق.' })}
      ${kpis(s)}
      <section class="card"><div class="card-head"><div><h2 class="card-title">حركة الدفعات آخر ١٢ أسبوع</h2><p class="card-sub">إجمالي كل أسبوع</p></div><span class="chip-soft">${icon('chart', 'ico-xs')} ${money(s.total)} ج.م إجمالي</span></div>${bars(weekly(state, 12))}</section>
      <div class="grid grid-2">
        <section class="card"><div class="card-head"><div><h2 class="card-title">طرق الدفع</h2><p class="card-sub">إجمالي وتوزيع</p></div></div>${donut(methodTotals(state), s.total, 'إجمالي المدفوع')}${legend(methodTotals(state), s.total)}</section>
        <section class="card"><div class="card-head"><div><h2 class="card-title">معلّق مقابل مؤكد</h2><p class="card-sub">حالة تأكيد المهندسين</p></div></div>
          <div class="split-block"><div class="split-nums"><div><span class="legend-dot" style="background:#0f766e"></span><span>مؤكد</span><b>${money(s.confirmed)} ج.م</b></div><div><span class="legend-dot" style="background:#f59e0b"></span><span>معلّق</span><b>${money(s.pending)} ج.م</b></div></div>
          <div class="split"><span class="split-a" style="width:${cp.toFixed(1)}%"></span></div><div class="split-caption">${cp.toFixed(0)}% من إجمالي المدفوع اتأكد، والباقي ${(100 - cp).toFixed(0)}% لسه مستني.</div></div>
          <div class="mini-stats"><div><span>متوسط الدفعة</span><b>${money(s.avg)} ج.م</b></div><div><span>أكبر دفعة</span><b>${money(s.max)} ج.م</b></div><div><span>عدد الدفعات</span><b>${s.paymentsCount}</b></div></div>
        </section>
      </div>
      <section class="card"><div class="card-head"><div><h2 class="card-title">تفصيل المهندسين</h2><p class="card-sub">المستلم، المعلّق، والمصروفات</p></div></div>
        <div class="table"><div class="thead"><span>المهندس</span><span>المستلم</span><span>مؤكد</span><span>معلّق</span><span>مصروفات</span></div>
        ${engs.map((e) => `<a class="trow" href="#/engineers/${e.id}"><span class="cell-name">${avatar(e.name, 'xs', e.avatar_path ? 'avatars/' + e.avatar_path : '')}<span>${h(e.name)}<small>${e.reg_no ? 'سجل ' + h(e.reg_no) : ''}</small></span></span><span data-label="المستلم">${money(e.total)}</span><span data-label="مؤكد" class="ok">${money(e.confirmed)}</span><span data-label="معلّق" class="warn">${money(e.pending)}</span><span data-label="مصروفات">${money(e.expenses)}</span></a>`).join('')}
        </div>
      </section>`;
  }

  function expRows(state, list) {
    if (!list.length) {
      if (!state.expenses.length) return empty({ iconName: 'bag', title: 'مفيش مصروفات لسه', text: 'لما أي مهندس يسجل مصروف هيظهر هنا.' });
      return empty({ iconName: 'search', title: 'مفيش نتايج', text: 'جرّب تغيّر البحث أو مدى التاريخ.' });
    }
    return list.map((e) => expenseRow(e, { showEngineer: true, state })).join('');
  }

  function expSub(list) {
    const total = list.reduce((s, e) => s + e.amount_cents, 0);
    return isEn() ? `${countOf(list.length, ['مصروف', 'مصروف', 'مصروفات', 'مصروف'])} totalling ${money(total)} EGP` : `${countOf(list.length, ['مصروف', 'مصروفين', 'مصروفات', 'مصروف'])} بإجمالي ${money(total)} ج.م`;
  }

  const expTabs = (state, active) => {
    const invs = state.invoices || [];
    return `<div class="chips tabs-row">
      <a class="chip ${active === 'expenses' ? 'is-on' : ''}" href="#/expenses">${icon('bag', 'ico-xs')} المصروفات</a>
      <a class="chip ${active === 'invoices' ? 'is-on' : ''}" href="#/expenses/invoices">${icon('receipt', 'ico-xs')} الفواتير${invs.length ? ` (${invs.length})` : ''}</a>
    </div>`;
  };

  function expenses(state) {
    const f = state.filters.expenses;
    const list = FILTERS.expenses([...state.expenses].filter((e) => !e.deleted_at).sort(byNewest('spent_at')), f);
    return `${pageHead({ title: 'مصروفات الفريق', subtitle: expSub(list), actions: `<a class="btn btn-primary" href="#/expenses/new">${icon('plus', 'ico-xs')} تسجيل مصروف</a>` })}
      ${expTabs(state, 'expenses')}
      ${searchBar('data-fexp', f, 'expenses')}
      <section class="card"><div class="rows" id="exp-rows">${expRows(state, list)}</div></section>`;
  }

  /* ---------- الفواتير ---------- */
  function invoiceRow(inv, state) {
    const proj = projectName(state, inv.project_id);
    return `<div class="row inv-row">
      <button type="button" class="proof-open inv-thumb" data-proof-open="invoices/${h(inv.photo_path)}" aria-label="صورة الفاتورة"><img class="proof-thumb" data-media="invoices/${h(inv.photo_path)}" alt="صورة الفاتورة"></button>
      <div class="row-body">
        <div class="row-title">${h(inv.item)}</div>
        <div class="row-meta"><span class="inv-reason">${h(inv.reason)}</span><span class="dot"></span><span>${dateShort(inv.invoice_date)}</span>${proj ? `<span class="dot"></span><span class="proj-tag">${icon('grid', 'ico-xs')} ${h(proj)}</span>` : ''}<span class="dot"></span><span class="inv-has-photo">${icon('check', 'ico-xs')} بصورة</span></div>
      </div>
      <div class="row-end"><span class="row-amount rose">${moneyHtml(inv.amount_cents)}</span></div>
    </div>`;
  }

  function invoices(state) {
    const list = (state.invoices || []).slice().sort(byNewest('invoice_date'));
    const total = list.reduce((s, i) => s + Number(i.amount_cents || 0), 0);
    return `${pageHead({ title: 'الفواتير', subtitle: list.length ? `${countOf(list.length, ['فاتورة', 'فاتورتين', 'فواتير', 'فاتورة'])} بإجمالي ${money(total)} ج.م — كل فاتورة بصورتها.` : 'كل فاتورة بصورتها، والبند بيتكتب بإيدك.', actions: `<a class="btn btn-primary" href="#/expenses/invoices/new">${icon('plus', 'ico-xs')} إضافة فاتورة</a>` })}
      ${expTabs(state, 'invoices')}
      <section class="card"><div class="rows">${list.length ? list.map((i) => invoiceRow(i, state)).join('') : empty({ iconName: 'receipt', title: 'مفيش فواتير لسه', text: 'ضيف أول فاتورة: البند، سبب الفاتورة، المبلغ، وصورة الفاتورة (إلزامية).', action: '<a class="btn btn-primary btn-sm" href="#/expenses/invoices/new">إضافة فاتورة</a>' })}</div></section>`;
  }

  function invoiceForm(state, error) {
    const today = new Date().toISOString().slice(0, 10);
    const projects = state.projects || [];
    return `${pageHead({ title: 'إضافة فاتورة', subtitle: 'اكتب البند بإيدك، اكتب سبب الفاتورة، وارفع صورتها — الصورة إلزامية.', actions: `<a class="btn btn-quiet" href="#/expenses/invoices">${icon('arrow', 'ico-xs')} الفواتير</a>` })}
      <form class="card form-card" data-form="invoice">
        ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
        <label class="field"><span class="field-label">البند</span><span class="input-wrap">${icon('receipt', 'ico input-ico')}<input name="item" placeholder="مثال: أسمنت — ٢٠ شيكارة" required autocomplete="off" maxlength="140"></span><small class="field-hint">نص حر — اكتب اللي في الفاتورة زي ما هو.</small></label>
        <label class="field"><span class="field-label">سبب الفاتورة</span><textarea name="reason" rows="3" placeholder="مثال: توريد مواد لموقع سموحة — دفعة أولى" required maxlength="400"></textarea></label>
        <label class="field"><span class="field-label">المبلغ</span><span class="amount-wrap"><input name="amount" inputmode="decimal" placeholder="0" required autocomplete="off"><span class="amount-cur">ج.م</span></span>
          <span class="quick-amounts">${[500, 1000, 5000, 10000].map((v) => `<button class="quick" type="button" data-amount="${v}">${money(v * 100)}</button>`).join('')}</span></label>
        <label class="field"><span class="field-label">تاريخ الفاتورة</span><span class="input-wrap">${icon('calendar', 'ico input-ico')}<input type="date" name="invoice_date" value="${today}" max="${today}" required></span></label>
        ${projects.length ? `<label class="field"><span class="field-label">المشروع <small>(اختياري)</small></span><span class="input-wrap">${icon('grid', 'ico input-ico')}<select name="project_id"><option value="">من غير مشروع</option>${projects.map((p) => `<option value="${h(p.id)}">${h(p.name)}</option>`).join('')}</select></span></label>` : ''}
        <label class="field"><span class="field-label">صورة الفاتورة <small>(إلزامية)</small></span><span class="input-wrap">${icon('receipt', 'ico input-ico')}<input type="file" name="photo" accept="image/*" data-invoice-input required></span><small class="field-hint">مفيش فاتورة بتتحفظ من غير صورة. الصورة بتتخزن في مساحة خاصة وبتظهر للمدير بس.</small></label>
        <div class="inv-preview" data-inv-preview hidden></div>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} حفظ الفاتورة</button><a class="btn btn-quiet" href="#/expenses/invoices">إلغاء</a></div>
      </form>`;
  }

  // المدير بيسجل مصروف لأي حد في الفريق (مش بس لنفسه)
  function expenseForm(state, error) {
    const today = new Date().toISOString().slice(0, 10);
    const d = state.expDraft || {};
    const av = (k) => h(d[k] === undefined || d[k] === null ? '' : d[k]);
    const people = teamList(state);
    const sel = d.engineer_id || '';
    return `${pageHead({ title: 'تسجيل مصروف', subtitle: 'سجّل مصروف لأي حد في الفريق — بيظهر في صفحته وفي حساب الفريق.', actions: `<a class="btn btn-quiet" href="#/expenses">${icon('arrow', 'ico-xs')} رجوع</a>` })}
      <form class="card form-card" data-form="manager-expense">
        ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
        <label class="field"><span class="field-label">لمين</span><span class="input-wrap">${icon('users', 'ico input-ico')}<select name="engineer_id" required><option value="" disabled ${sel ? '' : 'selected'}>اختار الشخص</option>${people.map((p) => `<option value="${p.id}" ${String(p.id) === String(sel) ? 'selected' : ''}>${h(p.name)}${p.trade ? ' — ' + h(p.trade) : ''}${p.kind === 'laborer' ? ' (عامل)' : ''}</option>`).join('')}</select></span></label>
        ${(function () {
          const ps = state.projects || [];
          if (!ps.length) return '';
          return `<label class="field"><span class="field-label">المشروع</span><span class="input-wrap">${icon('grid', 'ico input-ico')}<select name="project_id" required><option value="" disabled ${d.project_id ? '' : 'selected'}>اختار المشروع</option>${ps.map((pr) => `<option value="${pr.id}" ${String(pr.id) === String(d.project_id || '') ? 'selected' : ''}>${h(pr.name)}</option>`).join('')}</select></span></label>`;
        })()}
        <label class="field"><span class="field-label">المبلغ</span><span class="amount-wrap"><input name="amount" inputmode="decimal" placeholder="0" value="${av('amount')}" required autocomplete="off"><span class="amount-cur">ج.م</span></span>
          <span class="quick-amounts">${[100, 250, 500, 1000].map((v) => `<button class="quick" type="button" data-amount="${v}">${money(v * 100)}</button>`).join('')}</span></label>
        <label class="field"><span class="field-label">صرفتها على إيه</span><textarea name="description" rows="3" placeholder="مثال: مواصلات زيارة الموقع — ٣ أيام" required>${av('description')}</textarea></label>
        <label class="field"><span class="field-label">التاريخ</span><span class="input-wrap"><input type="date" name="spent_at" value="${d.spent_at ? av('spent_at') : today}" max="${today}" required></span></label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} تسجيل المصروف</button><a class="btn btn-quiet" href="#/expenses">إلغاء</a></div>
      </form>`;
  }

  function refreshExpenses(state) {
    const f = state.filters.expenses;
    const list = FILTERS.expenses([...state.expenses].filter((e) => !e.deleted_at).sort(byNewest('spent_at')), f);
    const box = document.getElementById('exp-rows');
    if (box) box.innerHTML = expRows(state, list);
    const sub = document.querySelector('.page-head .sub');
    if (sub) sub.textContent = expSub(list);
  }

  function engPayRows(list) {
    return list.length ? list.map((p) => paymentRow(p)).join('') : empty({ iconName: 'receipt', title: 'مفيش دفعات', text: 'مفيش دفعات مطابقة للفلتر.' });
  }
  function engExpRows(list) {
    return list.length ? list.map((e) => expenseRow(e, { showEngineer: false, state })).join('') : empty({ iconName: 'bag', title: 'مفيش مصروفات', text: 'مفيش مصروفات مطابقة للفلتر.' });
  }

  function refreshEngineer(state) {
    const id = String((location.hash.replace(/^#/, '').split('?')[0].split('/')[2] || ''));
    const f = state.filters.eng;
    const pays = FILTERS.payments(state.payments.filter((p) => String(p.engineer_id) === id).sort(byNewest('created_at')), f);
    const exps = FILTERS.expenses(state.expenses.filter((e) => String(e.engineer_id) === id).sort(byNewest('spent_at')), f);
    const a = document.getElementById('eng-pay-rows'); if (a) a.innerHTML = engPayRows(pays);
    const b = document.getElementById('eng-exp-rows'); if (b) b.innerHTML = engExpRows(exps);
  }

  function monthLabel(month) {
    try {
      const d = new Date(month + '-01T12:00:00');
      const loc = document.documentElement.getAttribute('lang') === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn-ca-gregory';
      return new Intl.DateTimeFormat(loc, { timeZone: 'Africa/Cairo', month: 'long', year: 'numeric' }).format(d);
    } catch (e) { return month; }
  }

  function statement(state, id) {
    // المهندس يقدر يفتح بيان حسابه هو كمان، مش بس بيان اللي تحته
    const self = state.user && String(state.user.id) === String(id) ? state.user : null;
    const eng = perEngineer(state).find((e) => String(e.id) === String(id)) || (self ? Object.assign({}, self, {
      total: state.payments.filter((p) => String(p.engineer_id) === String(id)).reduce((s, p) => s + p.amount_cents, 0),
      confirmed: state.payments.filter((p) => String(p.engineer_id) === String(id) && p.status === 'confirmed').reduce((s, p) => s + p.amount_cents, 0),
      pending: state.payments.filter((p) => String(p.engineer_id) === String(id) && p.status !== 'confirmed').reduce((s, p) => s + p.amount_cents, 0),
      expenses: state.expenses.filter((e) => String(e.engineer_id) === String(id)).reduce((s, e) => s + e.amount_cents, 0),
    }) : null);
    if (!eng) return empty({ title: 'المهندس مش موجود' });
    const month = state.statementMonth || new Date().toISOString().slice(0, 7);
    const pays = state.payments.filter((p) => String(p.engineer_id) === eng.id && String(p.created_at || '').slice(0, 7) === month).sort(byNewest('created_at'));
    const exps = state.expenses.filter((e) => String(e.engineer_id) === eng.id && String(e.spent_at || '').slice(0, 7) === month);
    const total = pays.reduce((s, p) => s + p.amount_cents, 0);
    const conf = pays.filter((p) => p.status === 'confirmed').reduce((s, p) => s + p.amount_cents, 0);
    const pend = total - conf;
    const expTotal = exps.reduce((s, e) => s + e.amount_cents, 0);
    const stFloat = U.floatOf(state, eng.id);
    const byMethod = Object.entries(METHODS).map(([k, m]) => ({ label: m.label, color: m.color, value: pays.filter((p) => p.method === k).reduce((s, p) => s + p.amount_cents, 0) })).filter((x) => x.value > 0);
    const methodRows = byMethod.length
      ? byMethod.map((m) => `<div class="stmt-m"><span class="legend-dot" style="background:${m.color}"></span><span>${h(m.label)}</span><b>${money(m.value)} ج.م</b></div>`).join('')
      : '<p class="stmt-empty">مفيش دفعات في الشهر ده.</p>';
    const payTable = pays.length
      ? pays.map((p) => `<div class="trow stmt-row"><span>${dateShort(p.created_at)}</span><span>${money(p.amount_cents)}</span><span>${h((METHODS[p.method] || {}).label || p.method)}</span><span>${p.status === 'confirmed' ? 'مؤكد' : 'مستني'}</span><span class="stmt-note">${h((p.project_name ? p.project_name + ' — ' : '') + (p.note || '—'))}</span></div>`).join('')
      : '<div class="trow stmt-row"><span>—</span><span>—</span><span>—</span><span>—</span><span class="stmt-note">مفيش دفعات</span></div>';
    return `<div class="no-print">${pageHead({ title: 'بيان حساب', subtitle: eng.name + ' — ' + monthLabel(month), actions: `<a class="btn btn-quiet" href="#/engineers/${eng.id}">${icon('arrow', 'ico-xs')} رجوع للمهندس</a>` })}</div>
      <section class="card statement">
        <div class="statement-head">
          <div class="statement-brand"><img src="./favicon.svg" width="38" height="38" alt="ميزان"><div><strong>ميزان</strong><span>حسابات الفريق</span></div></div>
          <div class="statement-title"><h2>بيان حساب مهندس</h2><p>${h(monthLabel(month))}</p></div>
        </div>
        <div class="statement-meta">
          <div><span>المهندس</span><b>${h(eng.name)}</b></div>
          <div><span>الصنعة</span><b>${h(eng.trade || '—')}</b></div>
          <div><span>رقم السجل</span><b>${h(eng.reg_no || '—')}</b></div>
          <div><span>تاريخ الطباعة</span><b>${dateShort(new Date())}</b></div>
        </div>
        <div class="statement-kpis">
          <div><span>إجمالي الدفعات</span><b>${money(total)} ج.م</b></div>
          <div><span>مؤكد</span><b class="ok">${money(conf)} ج.م</b></div>
          <div><span>مستني تأكيد</span><b class="warn">${money(pend)} ج.م</b></div>
          <div><span>مصروفات</span><b class="rose">${money(expTotal)} ج.م</b></div>
          ${stFloat.kids ? `<div><span>في اليد (مؤكد)</span><b class="${stFloat.inHand < 0 ? 'warn' : 'ok'}">${money(stFloat.inHand)} ج.م</b></div>` : ''}
          ${stFloat.kids && stFloat.pendingOut ? `<div><span>مستني تأكيد (خارج)</span><b class="warn">${money(stFloat.pendingOut)} ج.م</b></div>` : ''}
        </div>
        <h3 class="statement-h">الدفعات</h3>
        <div class="table statement-table">
          <div class="thead"><span>التاريخ</span><span>المبلغ</span><span>الطريقة</span><span>الحالة</span><span>ملاحظة</span></div>
          ${payTable}
        </div>
        <h3 class="statement-h">التوزيع بالطريقة</h3>
        <div class="statement-methods">${methodRows}</div>
        <div class="statement-foot">اتولد من ميزان — ${dateLong(new Date())}</div>
      </section>
      <div class="no-print statement-actions">
        <label class="date-field"><span class="date-lbl">الشهر</span><input type="month" data-fstmt-month value="${month}" aria-label="الشهر"></label>
        <button class="btn btn-primary" type="button" data-print>${icon('print', 'ico-xs')} طباعة / حفظ PDF</button>
      </div>`;
  }

  window.Manager = { refused, dashboard, paymentDetail, engineers, engineerForm, engineerDetail, paymentForm, payments, analytics, expenses, expenseForm, invoices, invoiceForm, invoiceRow, statement, paymentRow, expenseRow, perEngineer, stats, refreshPayments, refreshExpenses, refreshEngineer, refreshEngineers, TRADES };
})();
