/* ميزان — engineer screens */
(function () {
  const U = window.UI;
  const { h, icon, money, moneyHtml, countOf, dateTime, dateShort, statusPill, pageHead, empty, METHODS } = U;

  const inProj = (state, x) => !state.engProject || String(x.project_id) === String(state.engProject);
  const myProjects = (state) => {
    const mine = (state.projectMembers || []).filter((m) => String(m.profile_id) === String(state.user.id)).map((m) => String(m.project_id));
    const all = state.projects || [];
    return mine.length ? all.filter((p) => mine.indexOf(String(p.id)) >= 0) : all;
  };
  const projName = (state, pid) => {
    const p = (state.projects || []).find((x) => String(x.id) === String(pid));
    return p ? p.name : '';
  };
  function projBar(state) {
    const list = myProjects(state);
    if (!list.length) return '';
    const btn = (label, val, on) => `<button class="chip ${on ? 'is-on' : ''}" type="button" data-eng-proj="${val}">${h(label)}</button>`;
    return `<div class="chips eng-proj-bar">${btn('كل المشاريع', '', !state.engProject)}${list.map((p) => btn(p.name, p.id, String(state.engProject) === String(p.id))).join('')}</div>`;
  }

  function totals(state) {
    const me = String(state.user.id);
    const p = state.payments.filter((x) => String(x.engineer_id) === me && inProj(state, x));
    const e = state.expenses.filter((x) => String(x.engineer_id) === me && inProj(state, x));
    const sum = (arr) => arr.reduce((s, x) => s + x.amount_cents, 0);
    return {
      total: sum(p),
      confirmed: sum(p.filter((x) => x.status === 'confirmed')),
      pending: sum(p.filter((x) => x.status === 'pending')),
      count: p.length,
      pendingCount: p.filter((x) => x.status === 'pending').length,
      expenses: sum(e),
      expensesCount: e.length,
    };
  }

  function payRow(p) {
    const m = METHODS[p.method] || METHODS.cash;
    return `<div class="row pay-row">
      <span class="row-ico" style="--m:${m.color};--mt:${m.tint}">${icon(m.icon, 'ico')}</span>
      <div class="row-body"><div class="row-title"><a class="row-link" href="#/payments/${p.id}">${h(p.note || 'دفعة')}</a></div>
        <div class="row-meta"><span>${dateTime(p.created_at)}</span><span class="dot"></span><span>${h(m.label)}</span>${p.comments_count ? `<a class="row-comments" href="#/payments/${p.id}">${icon('receipt', 'ico-xs')} ${p.comments_count} تعليق</a>` : ''}</div></div>
      <div class="row-end"><span class="row-amount">${moneyHtml(p.amount_cents)}</span>${statusPill(p.status)}
        ${p.status === 'pending' ? `<button class="btn btn-primary btn-sm" type="button" data-confirm="${p.id}">تم التأكيد</button>` : ''}</div>
    </div>`;
  }

  function pendingCard(p) {
    const m = METHODS[p.method] || METHODS.cash;
    return `<article class="pay-card">
      <div class="pay-card-top"><span class="row-ico" style="--m:${m.color};--mt:${m.tint}">${icon(m.icon, 'ico')}</span>
        <div class="pay-card-main"><a class="row-link" href="#/payments/${p.id}"><strong>${moneyHtml(p.amount_cents)}</strong></a><span class="pay-card-meta">${h(m.label)} · ${dateTime(p.created_at)}${p.comments_count ? ' · ' + p.comments_count + ' تعليق' : ''}</span>${p.confirmed_amount_cents != null ? `<span class="pay-card-rev">${icon('alert', 'ico-xs')} المبلغ اتعدل — اللي أكدته قبل كده كان ${money(p.confirmed_amount_cents)} ج.م</span>` : ''}</div>${statusPill('pending')}</div>
      ${p.note ? `<p class="pay-card-note">${h(p.note)}</p>` : ''}
      ${p.proof_path ? `<button type="button" class="proof-open proof-open-lg" data-proof-open="proofs/${h(p.proof_path)}" aria-label="إثبات التحويل"><img class="proof-thumb" data-media="proofs/${h(p.proof_path)}" alt="إثبات التحويل"></button>` : ''}
      <button class="btn btn-primary btn-block" type="button" data-confirm="${p.id}">${icon('check', 'ico-xs')} تم التأكيد</button>
    </article>`;
  }

  function expenseRow(e, state) {
    state = state || { projects: [] };
    return `<div class="row exp-row"><span class="row-ico rose">${icon('bag', 'ico')}</span>
      <div class="row-body"><div class="row-title">${h(e.description)}</div><div class="row-meta"><span>${dateShort(e.spent_at)}</span>${e.project_id ? `<span class="dot"></span><span class="proj-tag">${h(projName(state, e.project_id))}</span>` : ''}</div></div>
      <div class="row-end"><span class="row-amount rose">${moneyHtml(e.amount_cents)}</span></div></div>`;
  }

  function home(state) {
    const t = totals(state);
    const hasTeam = (state.engineers || []).length > 0;
    const f = hasTeam ? U.floatOf(state, state.user.id, state.engProject) : { received: 0, spent: 0, inHand: 0, pending: 0, kids: 0 };
    const pending = state.payments.filter((p) => String(p.engineer_id) === String(state.user.id) && p.status === 'pending' && !p.deleted_at && inProj(state, p)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const recent = state.payments.filter((p) => String(p.engineer_id) === String(state.user.id) && p.status === 'confirmed' && !p.deleted_at && inProj(state, p)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 4);
    const exps = [...state.expenses].filter((x) => String(x.engineer_id) === String(state.user.id) && !x.deleted_at && inProj(state, x)).sort((a, b) => new Date(b.spent_at) - new Date(a.spent_at)).slice(0, 3);
    return `${pageHead({ eyebrow: 'صفحتك', title: `أهلاً، ${state.user.name.split(' ')[0]}`, subtitle: hasTeam ? 'كل دفعة مستلمة وكل مصروف بتسجله، في مكان واحد.' : 'كل دفعة مستلمة، ومين لسه مستني تأكيدك.', actions: hasTeam ? `<a class="btn btn-primary" href="#/me/expenses/new">${icon('plus', 'ico-xs')} سجل مصروف</a>` : '' })}
      ${projBar(state)}
      <section class="hero-card">
        <div class="hero-main"><span class="hero-label">إجمالي اللي استلمته</span><div class="hero-value">${moneyHtml(t.total)}</div><span class="hero-sub">${countOf(t.count, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])} من مدير المشروع</span></div>
        <div class="hero-stats"><div><span>مؤكد</span><b>${money(t.confirmed)} <small>ج.م</small></b></div><div><span>مستني تأكيدك</span><b class="warn">${money(t.pending)} <small>ج.م</small></b></div>${hasTeam ? `<div><span>مصروفاتك</span><b>${money(t.expenses)} <small>ج.م</small></b></div>` : ''}</div>
      </section>
      ${hasTeam ? `<section class="card float-card">
        <div class="card-head"><div><h2 class="card-title">العهدة</h2><p class="card-sub">المؤكد بس: اللي استلمته ناقص اللي دفعته لناسك${state.engProject ? ' — على ' + h(projName(state, state.engProject)) + ' بس' : ''}.</p></div><a class="link-more" href="#/engineers">${icon('users', 'ico-xs')} الفريق</a></div>
        <div class="profile-kpis"><div><span>استلمت</span><b>${moneyHtml(f.received)}</b></div><div><span>صرفت على ناسك</span><b>${moneyHtml(f.spent)}</b></div><div><span>في اليد</span><b class="${f.inHand < 0 ? 'warn' : 'ok'}">${moneyHtml(f.inHand)}</b></div></div>
        ${U.floatPending(f)}
        ${f.pending ? `<div class="float-note">${icon('clock', 'ico-xs')} منهم ${money(f.pending)} ج.م لسه مستني تأكيد الاستلام.</div>` : ''}
        ${f.inHand < 0 ? `<div class="float-note warn">${icon('alert', 'ico-xs')} صرفت أكتر من اللي استلمته بـ ${money(Math.abs(f.inHand))} ج.م.</div>` : ''}
      </section>` : ''}
      <section class="section-block">
        <div class="section-head"><h2>مستني تأكيدك ${pending.length ? `<span class="count-pill">${pending.length}</span>` : ''}</h2><p>راجع المبلغ وأكد إنك استلمته.</p></div>
        ${pending.length ? `<div class="pay-cards">${pending.map(pendingCard).join('')}</div>` : `<div class="card">${empty({ iconName: 'check', title: 'كله متأكد', text: 'مفيش دفعات مستنية تأكيد منك دلوقتي.' })}</div>`}
      </section>
      <div class="grid ${hasTeam ? 'grid-2' : ''}">
        <section class="card"><div class="card-head"><div><h2 class="card-title">آخر الدفعات المؤكدة</h2><p class="card-sub">آخر ${countOf(recent.length, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])}</p></div><a class="link-more" href="#/me/payments">الكل ${icon('chevron', 'ico-xs')}</a></div><div class="rows">${recent.length ? recent.map(payRow).join('') : empty({ title: 'مفيش دفعات مؤكدة لسه' })}</div></section>
        ${hasTeam ? `<section class="card"><div class="card-head"><div><h2 class="card-title">مصروفاتك</h2><p class="card-sub">${countOf(t.expensesCount, ['مصروف', 'مصروفين', 'مصروفات', 'مصروف'])} بإجمالي ${money(t.expenses)} ج.م</p></div><a class="link-more" href="#/me/expenses/new">${icon('plus', 'ico-xs')} جديد</a></div><div class="rows">${exps.length ? exps.map((e) => expenseRow(e, { state })).join('') : `<div class="mini-empty">${icon('bag', 'ico')}<span>سجّل مصروفك وهيتحفظ بالتاريخ، ومدير المشروع هيشوفه.</span><a class="btn btn-quiet btn-sm" href="#/me/expenses/new">سجل مصروف</a></div>`}</div></section>` : ''}
      </div>`;
  }

  function payments(state) {
    const t = totals(state);
    const list = state.payments.filter((p) => String(p.engineer_id) === String(state.user.id) && !p.deleted_at && inProj(state, p)).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return `${pageHead({ title: 'دفعاتي', subtitle: `إجمالي ${money(t.total)} ج.م — ${countOf(t.pendingCount, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])} مستنية تأكيدك.`, actions: list.length ? `<button class="btn btn-quiet btn-sm export-btn" type="button" data-export="my-payments">${icon('download', 'ico-xs')} تصدير CSV</button>` : '' })}
      <section class="card"><div class="rows">${list.length ? list.map(payRow).join('') : empty({ title: 'مفيش دفعات لسه', text: 'لما مدير المشروع يسجل لك دفعة هتظهر هنا.' })}</div></section>`;
  }

  function expenses(state) {
    const list = state.expenses.filter((x) => String(x.engineer_id) === String(state.user.id) && !x.deleted_at && inProj(state, x)).sort((a, b) => new Date(b.spent_at) - new Date(a.spent_at));
    const total = list.reduce((s, e) => s + e.amount_cents, 0);
    return `${pageHead({ title: 'مصروفاتي', subtitle: `${countOf(list.length, ['مصروف', 'مصروفين', 'مصروفات', 'مصروف'])} بإجمالي ${money(total)} ج.م`, actions: `<a class="btn btn-primary" href="#/me/expenses/new">${icon('plus', 'ico-xs')} سجل مصروف</a>` })}
      <section class="card"><div class="rows">${list.length ? list.map((e) => expenseRow(e, { state })).join('') : empty({ iconName: 'bag', title: 'مفيش مصروفات', text: 'سجّل أول مصروف صرفته على الشغل.' })}</div></section>`;
  }

  function expenseForm(state, error) {
    const today = new Date().toISOString().slice(0, 10);
    const d = state.expDraft || {};
    const av = (k) => h(d[k] === undefined || d[k] === null ? '' : d[k]);
    return `${pageHead({ title: 'تسجيل مصروف', subtitle: 'اكتب المبلغ وصرفته على إيه — مدير المشروع هيشوفه.', actions: `<a class="btn btn-quiet" href="#/me/expenses">${icon('arrow', 'ico-xs')} رجوع</a>` })}
      <form class="card form-card" data-form="expense">
        ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
        ${(function () {
          const list = myProjects(state);
          if (!list.length) return '';
          const cur = d.project_id || state.engProject || '';
          return `<label class="field"><span class="field-label">المشروع</span><span class="input-wrap">${icon('grid', 'ico input-ico')}<select name="project_id" required><option value="" disabled ${cur ? '' : 'selected'}>اختار المشروع</option>${list.map((p) => `<option value="${p.id}" ${String(p.id) === String(cur) ? 'selected' : ''}>${h(p.name)}</option>`).join('')}</select></span></label>`;
        })()}
        <label class="field"><span class="field-label">المبلغ</span><span class="amount-wrap"><input name="amount" inputmode="decimal" placeholder="0" value="${av('amount')}" required autocomplete="off"><span class="amount-cur">ج.م</span></span>
          <span class="quick-amounts">${[100, 250, 500, 1000].map((v) => `<button class="quick" type="button" data-amount="${v}">${money(v * 100)}</button>`).join('')}</span></label>
        <label class="field"><span class="field-label">صرفتها على إيه</span><textarea name="description" rows="3" placeholder="مثال: مواصلات زيارة الموقع — ٣ أيام" required>${av('description')}</textarea></label>
        <label class="field"><span class="field-label">التاريخ</span><span class="input-wrap"><input type="date" name="spent_at" value="${d.spent_at ? av('spent_at') : today}" max="${today}" required></span></label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} تسجيل المصروف</button><a class="btn btn-quiet" href="#/me/expenses">إلغاء</a></div>
      </form>`;
  }

  window.Engineer = { home, payments, expenses, expenseForm, totals };
})();
