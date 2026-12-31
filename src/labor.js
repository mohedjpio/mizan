/* ميزان — العامل: أجر يومي (work entries). Manager records days, the laborer confirms. */
(function () {
  const U = window.UI;
  const { h, icon, money, moneyHtml, countOf, dateShort, dateTime, avatar, statusPill, pageHead, kpi, empty } = U;

  const days = (v) => {
    const n = Number(v) || 0;
    return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, '');
  };

  function entriesOf(state, laborerId) {
    return (state.workEntries || [])
      .filter((w) => String(w.laborer_id) === String(laborerId))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }

  function totals(list) {
    const sum = (f) => list.reduce((s, x) => s + Number(f(x) || 0), 0);
    const total = sum((x) => x.total_cents);
    const confirmed = sum((x) => (x.status === 'confirmed' ? x.total_cents : 0));
    return {
      days: sum((x) => x.days),
      total,
      confirmed,
      pending: total - confirmed,
      pendingCount: list.filter((x) => x.status === 'pending').length,
      count: list.length,
    };
  }

  function row(w, opts) {
    opts = opts || {};
    const range = w.from_date ? `${dateShort(w.from_date)}${w.to_date && w.to_date !== w.from_date ? ' → ' + dateShort(w.to_date) : ''}` : dateShort(w.created_at);
    return `<div class="row work-row">
      <span class="row-ico" style="--m:#0f766e;--mt:#e6f6f2">${icon('calendar', 'ico')}</span>
      <div class="row-body">
        <div class="row-title">${opts.showLaborer ? h(w.laborer_name || 'عامل') : `${days(w.days)} يوم × ${money(w.rate_cents)} ج.م`}</div>
        <div class="row-meta"><span>${range}</span><span class="dot"></span><span>${opts.showLaborer ? `${days(w.days)} يوم` : h(w.note || 'أيام عمل')}</span>${opts.showLaborer && w.note ? `<span class="dot"></span><span class="row-note">${h(w.note)}</span>` : ''}
          ${opts.manage && w.status === 'pending' ? `<a class="row-edit" href="#/laborers/${w.laborer_id}/work/${w.id}/edit">تعديل الأيام</a>` : ''}
        </div>
      </div>
      <div class="row-end"><span class="row-amount">${moneyHtml(w.total_cents)}</span>${statusPill(w.status)}${w.proof_path ? `<button type="button" class="proof-open" data-proof-open="proofs/${h(w.proof_path)}" aria-label="إثبات"><img class="proof-mini" data-media="proofs/${h(w.proof_path)}" alt="إثبات"></button>` : ''}</div>
    </div>`;
  }

  /* ---------- manager: one laborer ---------- */
  function detail(state, id) {
    const p = (state.laborers || []).find((x) => String(x.id) === String(id));
    if (!p) return empty({ title: 'العامل مش موجود' });
    const list = entriesOf(state, p.id);
    const t = totals(list);
    return `${pageHead({
      title: p.name,
      subtitle: p.trade ? p.trade : 'عامل بأجر يومي',
      actions: `<a class="btn btn-primary" href="#/laborers/${p.id}/work/new">${icon('plus', 'ico-xs')} تسجيل أيام</a><a class="btn btn-quiet" href="#/engineers">${icon('arrow', 'ico-xs')} رجوع</a><button class="btn btn-quiet btn-danger" type="button" data-soft-del="person:${h(p.id)}:${h(p.name)}">${icon('bag', 'ico-xs')} حذف من الفريق</button>`,
    })}
      <div class="kpi-grid">
        ${kpi({ label: 'إجمالي اليوميات', value: moneyHtml(t.total), sub: `${days(t.days)} يوم في ${countOf(t.count, ['سجل', 'سجلين', 'سجلات', 'سجل'])}`, iconName: 'calendar', tone: 'k1' })}
        ${kpi({ label: 'مؤكد', value: moneyHtml(t.confirmed), sub: 'استلمه العامل', iconName: 'check', tone: 'k3' })}
        ${kpi({ label: 'مستني تأكيد', value: moneyHtml(t.pending), sub: `${countOf(t.pendingCount, ['سجل', 'سجلين', 'سجلات', 'سجل'])} لسه`, iconName: 'clock', tone: 'k2' })}
      </div>
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">سجلات الأيام</h2><p class="card-sub">كل سجل: عدد الأيام × سعر اليوم = الإجمالي.</p></div><a class="btn btn-quiet btn-sm" href="#/laborers/${p.id}/work/new">${icon('plus', 'ico-xs')} تسجيل أيام</a></div>
        <div class="rows">${list.length ? list.map((w) => row(w, { manage: true })).join('') : empty({ iconName: 'calendar', title: 'مفيش أيام مسجلة لسه', text: 'سجّل أول عدد أيام وسعر اليوم، والعامل هيأكد الاستلام من صفحته.', action: `<a class="btn btn-primary btn-sm" href="#/laborers/${p.id}/work/new">تسجيل أيام</a>` })}</div>
      </section>`;
  }

  /* ---------- manager: record / edit days ---------- */
  function workForm(state, laborerId, entry) {
    const p = (state.laborers || []).find((x) => String(x.id) === String(laborerId));
    if (!p) return empty({ title: 'العامل مش موجود' });
    const isEdit = !!entry;
    const today = new Date().toISOString().slice(0, 10);
    const d = entry ? days(entry.days) : '';
    const r = entry ? (Number(entry.rate_cents) / 100).toFixed(2).replace(/\.00$/, '') : '';
    return `${pageHead({
      title: isEdit ? 'تعديل الأيام' : 'تسجيل أيام عمل',
      subtitle: isEdit ? 'عدّل عدد الأيام أو سعر اليوم قبل ما العامل يأكد.' : `${p.name} — الأيام هتفضل "مستني تأكيد" لحد ما العامل يأكد من صفحته.`,
      actions: `<a class="btn btn-quiet" href="#/laborers/${p.id}">${icon('arrow', 'ico-xs')} رجوع</a>`,
    })}
      <form class="card form-card" data-form="work" data-laborer="${p.id}"${isEdit ? ` data-entry="${entry.id}" data-proof-path="${h(entry.proof_path || '')}"` : ''}>
        ${state.formError ? `<div class="alert">${icon('alert', 'ico')}<div>${h(state.formError)}</div></div>` : ''}
        <div class="form-grid">
          <label class="field"><span class="field-label">عدد الأيام</span><span class="input-wrap">${icon('calendar', 'ico input-ico')}<input name="days" inputmode="decimal" placeholder="مثال: 6" value="${h(d)}" required></span></label>
          <label class="field"><span class="field-label">سعر اليوم (ج.م)</span><span class="input-wrap">${icon('cash', 'ico input-ico')}<input name="rate" inputmode="decimal" placeholder="مثال: 350" value="${h(r)}" required></span></label>
          <label class="field"><span class="field-label">من تاريخ <small>(اختياري)</small></span><span class="input-wrap">${icon('calendar', 'ico input-ico')}<input type="date" name="from_date" value="${h(entry && entry.from_date ? entry.from_date : today)}"></span></label>
          <label class="field"><span class="field-label">إلى تاريخ <small>(اختياري)</small></span><span class="input-wrap">${icon('calendar', 'ico input-ico')}<input type="date" name="to_date" value="${h(entry && entry.to_date ? entry.to_date : today)}"></span></label>
        </div>
        <div class="work-total" data-work-total>الإجمالي: —</div>
        <label class="field"><span class="field-label">صورة إثبات <small>(اختيارية)</small></span>${isEdit && entry.proof_path ? `<button type="button" class="proof-open proof-open-lg" data-proof-open="proofs/${h(entry.proof_path)}" aria-label="الإثبات"><img class="proof-thumb" data-media="proofs/${h(entry.proof_path)}" alt="إثبات"></button>` : ''}<span class="input-wrap">${icon('receipt', 'ico input-ico')}<input type="file" name="proof" accept="image/*" data-proof-input></span></label>
        <label class="field"><span class="field-label">ملاحظة <small>(بتظهر للعامل)</small></span><textarea name="note" rows="2" placeholder="مثال: أيام الأسبوع الأول — موقع سموحة">${entry && entry.note ? h(entry.note) : ''}</textarea></label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} ${isEdit ? 'حفظ التعديل' : 'تسجيل الأيام'}</button><a class="btn btn-quiet" href="#/laborers/${p.id}">إلغاء</a></div>
      </form>`;
  }

  /* ---------- laborer's own screens ---------- */
  function payRow(p) {
    const m = U.METHODS[p.method] || U.METHODS.cash;
    return `<div class="row pay-row">
      <span class="row-ico" style="--m:${m.color};--mt:${m.tint}">${icon(m.icon, 'ico')}</span>
      <div class="row-body">
        <div class="row-title">${money(p.amount_cents)} ج.م</div>
        <div class="row-meta"><span>${dateShort(p.created_at)}</span><span class="dot"></span><span>${h(m.label)}</span>${p.note ? `<span class="dot"></span><span class="row-note">${h(p.note)}</span>` : ''}</div>
      </div>
      <div class="row-end"><span class="row-amount">${moneyHtml(p.amount_cents)}</span>${statusPill(p.status)}${p.proof_path ? `<button type="button" class="proof-open" data-proof-open="proofs/${h(p.proof_path)}" aria-label="إثبات التحويل"><img class="proof-mini" data-media="proofs/${h(p.proof_path)}" alt="إثبات"></button>` : ''}${p.status === 'pending' ? `<button class="btn btn-primary btn-sm" type="button" data-confirm="${p.id}">${icon('check', 'ico-xs')} تم التأكيد</button>` : ''}</div>
    </div>`;
  }

  function home(state) {
    const list = (state.workEntries || []).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const t = totals(list);
    const pending = list.filter((x) => x.status === 'pending');
    const confirmed = list.filter((x) => x.status === 'confirmed');
    const pays = (state.payments || []).filter((p) => !p.deleted_at).slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const paysPending = pays.filter((p) => p.status === 'pending');
    const paysConfirmed = pays.filter((p) => p.status === 'confirmed');
    const paySum = (arr) => arr.reduce((s, p) => s + Number(p.amount_cents || 0), 0);
    return `${pageHead({ title: `أهلاً، ${state.user.name.split(' ')[0]}`, subtitle: 'أيامك ويومياتك — أكّد الاستلام أول ما تستلم.' })}
      <section class="hero">
        <div class="hero-row"><span class="hero-label">إجمالي اليوميات</span></div>
        <div class="amount"><b>${money(t.total)}</b><span>ج.م</span></div>
        <div class="hero-split"><span><i class="k teal"></i> مؤكد <b>${money(t.confirmed)}</b></span><span class="sep"></span><span><i class="k orange"></i> مستني <b>${money(t.pending)}</b></span></div>
      </section>
      ${pays.length ? `<section class="card"><div class="card-head"><div><h2 class="card-title">دفعات اتبعتتلك</h2><p class="card-sub">${countOf(pays.length, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])} — مؤكد ${money(paySum(paysConfirmed))} ج.م، ومستني تأكيدك ${money(paySum(paysPending))} ج.م.</p></div></div>
        <div class="rows">${pays.map((p) => payRow(p)).join('')}</div></section>` : ''}
      ${pending.length ? `<section class="card"><div class="card-head"><div><h2 class="card-title">مستني تأكيد</h2><p class="card-sub">${countOf(pending.length, ['سجل', 'سجلين', 'سجلات', 'سجل'])} — راجع الأيام وأكّد الاستلام.</p></div></div>
        <div class="pay-cards">${pending.map((w) => `<article class="pay-card">
          <div class="pay-card-top"><span class="row-ico" style="--m:#0f766e;--mt:#e6f6f2">${icon('calendar', 'ico')}</span>
            <div class="pay-card-main"><strong>${moneyHtml(w.total_cents)}</strong><span class="pay-card-meta">${days(w.days)} يوم × ${money(w.rate_cents)} ج.م · ${dateShort(w.from_date || w.created_at)}</span></div>${statusPill('pending')}</div>
          ${w.note ? `<p class="pay-card-note">${h(w.note)}</p>` : ''}
          ${w.proof_path ? `<button type="button" class="proof-open proof-open-lg" data-proof-open="proofs/${h(w.proof_path)}" aria-label="إثبات"><img class="proof-thumb" data-media="proofs/${h(w.proof_path)}" alt="إثبات"></button>` : ''}
          <button class="btn btn-primary btn-block" type="button" data-confirm-work="${w.id}">${icon('check', 'ico-xs')} تم التأكيد</button>
        </article>`).join('')}</div></section>` : ''}
      <section class="card"><div class="card-head"><div><h2 class="card-title">سجل الأيام</h2><p class="card-sub">${countOf(list.length, ['سجل', 'سجلين', 'سجلات', 'سجل'])}</p></div></div>
        <div class="rows">${list.length ? list.map((w) => row(w, {})).join('') : empty({ iconName: 'calendar', title: 'مفيش أيام مسجلة لسه', text: 'لما مدير المشروع يسجل أيامك هتظهر هنا.' })}</div>
      </section>
      ${confirmed.length ? '' : ''}`;
  }

  function statement(state, p, list) {
    const t = totals(list);
    const month = state.statementMonth || new Date().toISOString().slice(0, 7);
    const inMonth = list.filter((w) => String(w.from_date || w.created_at).slice(0, 7) === month);
    const mt = totals(inMonth);
    const rowsHtml = inMonth.length
      ? inMonth.map((w) => `<div class="trow stmt-row"><span>${dateShort(w.from_date || w.created_at)}</span><span>${days(w.days)}</span><span>${money(w.rate_cents)}</span><span>${money(w.total_cents)}</span><span>${w.status === 'confirmed' ? 'مؤكد' : 'مستني'}</span></div>`).join('')
      : '<div class="trow stmt-row"><span>—</span><span>—</span><span>—</span><span>—</span><span>مفيش أيام</span></div>';
    return `<section class="card statement">
        <div class="statement-head">
          <div class="statement-brand"><img src="./favicon.svg" width="38" height="38" alt="ميزان"><div><strong>ميزان</strong><span>حسابات الفريق</span></div></div>
          <div class="statement-title"><h2>بيان يوميات عامل</h2><p>${h(U.dateShort(new Date()))}</p></div>
        </div>
        <div class="statement-meta">
          <div><span>العامل</span><b>${h(p.name)}</b></div>
          <div><span>النوع</span><b>عامل بأجر يومي</b></div>
          <div><span>الشهر</span><b>${h(month)}</b></div>
        </div>
        <div class="statement-kpis">
          <div><span>أيام الشهر</span><b>${days(mt.days)}</b></div>
          <div><span>إجمالي الشهر</span><b>${money(mt.total)} ج.م</b></div>
          <div><span>مؤكد</span><b class="ok">${money(mt.confirmed)} ج.م</b></div>
          <div><span>مستني تأكيد</span><b class="warn">${money(mt.pending)} ج.م</b></div>
        </div>
        <h3 class="statement-h">تفصيل الأيام</h3>
        <div class="table statement-table">
          <div class="thead"><span>التاريخ</span><span>الأيام</span><span>سعر اليوم</span><span>الإجمالي</span><span>الحالة</span></div>
          ${rowsHtml}
        </div>
        <div class="statement-foot">الإجمالي الكلي: ${days(t.days)} يوم — ${money(t.total)} ج.م · مؤكد ${money(t.confirmed)} ج.م · مستني ${money(t.pending)} ج.م</div>
      </section>`;
  }

  window.LABOR = { row, detail, workForm, home, statement, entriesOf, totals, days };
})();
