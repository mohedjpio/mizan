/* ميزان — المشاريع والميزانيات + بادجيت الصنايعي (سرّي) + صفحة تفاصيل المشروع */
(function () {
  const U = window.UI;
  const { h, icon, money, moneyHtml, countOf, pageHead, empty, kpi, avatar, statusPill, dateShort } = U;

  const num = (v) => Number(v || 0);
  const canSeeBudgets = (state) => !!(state && state.user && (state.user.role === 'manager' || state.user.role === 'super_admin'));
  const byNewest = (k) => (a, b) => new Date(b[k]) - new Date(a[k]);

  function totals(state) {
    const ps = state.projects || [];
    const budget = ps.reduce((s, p) => s + num(p.budget_cents), 0);
    const spent = ps.reduce((s, p) => s + num(p.spent_cents), 0);
    const floatPaid = ps.reduce((s, p) => s + num(p.engineer_paid_cents), 0);
    const pending = ps.reduce((s, p) => s + num(p.pending_spent_cents), 0);
    return { count: ps.length, budget, spent, floatPaid, pending, left: budget - spent };
  }

  /* ---------- people + بادجيت ---------- */
  const peopleOf = (state) => [].concat(state.engineers || [], state.laborers || []);
  const memberIds = (state, pid) => (state.projectMembers || [])
    .filter((m) => String(m.project_id) === String(pid)).map((m) => String(m.profile_id));
  const budgetOf = (state, pid, personId) => (state.workerBudgets || [])
    .find((b) => String(b.project_id) === String(pid) && String(b.profile_id) === String(personId)) || null;
  function paidTo(state, pid, personId) {
    return (state.payments || [])
      .filter((p) => !p.deleted_at && String(p.project_id) === String(pid) && String(p.engineer_id) === String(personId))
      .reduce((s, p) => s + num(p.amount_cents), 0);
  }
  function projectWorkers(state, pid) {
    const ids = memberIds(state, pid);
    const ppl = peopleOf(state);
    return ids.map((id) => ppl.find((q) => String(q.id) === id)).filter((x) => x && x.role === 'laborer');
  }

  /* ---------- card ---------- */
  function card(p, state) {
    state = state || {};
    const budget = num(p.budget_cents);
    const spent = num(p.spent_cents);
    const pending = num(p.pending_spent_cents);
    const left = budget - spent;
    const leftIfConfirmed = budget - spent - pending;
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const over = left < 0;
    const workers = canSeeBudgets(state) ? projectWorkers(state, p.id) : [];
    return `<article class="card project-card is-openable" data-open-project="${h(p.id)}">
      <div class="card-head"><div><h2 class="card-title"><a class="card-link" href="#/projects/${h(p.id)}">${h(p.name)}</a></h2><p class="card-sub">${budget > 0 ? `ميزانية ${money(budget)} ج.م` : 'من غير ميزانية'}</p></div><div class="page-actions">${p.archived ? '<span class="pill pill-warn">مؤرشف</span>' : ''}${state.user && state.user.role === 'manager' ? `<button class="btn btn-quiet btn-sm btn-danger" type="button" data-soft-del="project:${h(p.id)}:${h(p.name)}">${icon('bag', 'ico-xs')} حذف</button>` : ''}<a class="btn btn-quiet btn-sm" href="#/projects/${h(p.id)}">${icon('chevron', 'ico-xs')} التفاصيل</a></div></div>
      <div class="profile-kpis">
        <div><span>الميزانية</span><b>${moneyHtml(budget)}</b></div>
        <div><span>اتصرف</span><b>${moneyHtml(spent)}</b></div>
        <div><span>الباقي</span><b class="${over ? 'warn' : 'ok'}">${moneyHtml(left)}</b></div>
      </div>
      ${budget > 0 ? `<div class="proj-bar"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div><div class="proj-cap"><span>${pct}% من الميزانية</span>${num(p.engineer_paid_cents) > 0 ? `<span>${money(num(p.engineer_paid_cents))} ج.م اتصرفوا من عهد المهندسين (مش من الميزانية)</span>` : ''}</div>` : ''}
      ${pending > 0 ? `<div class="float-note${leftIfConfirmed < 0 ? ' warn' : ''}">${icon('clock', 'ico-xs')} مستني تأكيد: <b>${money(pending)} ج.م</b> — لسه مش متخصومة من الميزانية.${leftIfConfirmed < 0 ? ` لو اتأكدت هتعدّي الميزانية بـ ${money(Math.abs(leftIfConfirmed))} ج.م.` : ` لو اتأكدت هيبقى الباقي ${money(leftIfConfirmed)} ج.م.`}</div>` : ''}
      ${over ? `<div class="float-note warn">${icon('alert', 'ico-xs')} المشروع عدّى ميزانيته بـ ${money(Math.abs(left))} ج.م (المؤكد بس).</div>` : ''}
      ${workers.length ? `<div class="eng-projs"><span class="proj-cap">${icon('users', 'ico-xs')} صنايعية ببادجيت:</span>${workers.map((w) => {
        const b = budgetOf(state, p.id, w.id);
        if (!b) return '';
        const paid = paidTo(state, p.id, w.id);
        const wLeft = num(b.budget_cents) - paid;
        return `<span class="proj-chip${wLeft < 0 ? ' is-over' : ''}">${h(w.name)} · ${money(num(b.budget_cents))}${wLeft < 0 ? ` (عدّى ${money(-wLeft)})` : ''}</span>`;
      }).join('')}</div>` : ''}
      ${(function () {
        const ids = memberIds(state, p.id);
        if (!ids.length) return '<div class="float-note">محدش على المشروع ده لسه — ضيفه من صفحة المشروع.</div>';
        const ppl = peopleOf(state);
        const rows = ids.map((id) => { const x = ppl.find((q) => String(q.id) === id); return x ? { name: x.name, id: id, role: x.role } : null; }).filter(Boolean);
        return `<div class="eng-projs"><span class="proj-cap">${icon('users', 'ico-xs')} ${rows.length} على المشروع:</span>${rows.map((r) => {
          if (r.role === 'laborer' && canSeeBudgets(state)) return `<span class="proj-chip">${h(r.name)}</span>`;
          const f = window.UI.floatOf(state, r.id, p.id);
          return `<span class="proj-chip">${h(r.name)}${f.kids || f.received || f.spent ? ` · ${money(f.inHand)} ج.م` : ''}</span>`;
        }).join('')}</div>`;
      })()}
    </article>`;
  }

  function list(state) {
    const t = totals(state);
    const ps = state.projects || [];
    return `${pageHead({ title: 'المشاريع', subtitle: 'كل مشروع بميزانيته، واللي اتصرف منه والباقي. دوس على أي مشروع تفتح تفاصيله.', actions: `<a class="btn btn-primary" href="#/projects/new">${icon('plus', 'ico-xs')} مشروع جديد</a>` })}
      <div class="kpi-grid">
        ${kpi({ label: 'إجمالي الميزانيات', value: moneyHtml(t.budget), sub: countOf(t.count, ['مشروع', 'مشروعين', 'مشاريع', 'مشروع']), iconName: 'grid', tone: 'k1' })}
        ${kpi({ label: 'اتصرف من الميزانيات', value: moneyHtml(t.spent), sub: t.pending > 0 ? `مستني تأكيد: ${money(t.pending)} ج.م` : 'المؤكد بس — دفعات المدير للمهندسين', iconName: 'receipt', tone: 'k2' })}
        ${kpi({ label: 'الباقي', value: moneyHtml(t.left), sub: t.left < 0 ? 'عدّيتوا الميزانية' : 'متاح للصرف', iconName: 'check', tone: t.left < 0 ? 'k4' : 'k3' })}
      </div>
      ${(function () {
        const loose = (state.payments || []).filter((p) => !p.project_id && !p.deleted_at);
        if (!loose.length) return '';
        const total = loose.reduce((a, p) => a + Number(p.amount_cents || 0), 0);
        return `<section class="card"><div class="card-head"><div><h2 class="card-title">دفعات من غير مشروع</h2><p class="card-sub">${countOf(loose.length, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])} بإجمالي ${money(total)} ج.م — مش محسوبة على أي مشروع، فمش ظاهرة في ميزانية حد.</p></div><a class="link-more" href="#/payments">افتح الدفعات ${icon('chevron', 'ico-xs')}</a></div><div class="float-note">${icon('alert', 'ico-xs')} افتح الدفعة وحدد مشروعها عشان تتحسب صح.</div></section>`;
      })()}
      ${ps.length ? `<div class="grid grid-2">${ps.map((x) => card(x, state)).join('')}</div>` : `<div class="card">${empty({ iconName: 'grid', title: 'مفيش مشاريع لسه', text: 'أضف أول مشروع بميزانيته، وبعدها الدفعات هتتخصم منه.', action: `<a class="btn btn-primary" href="#/projects/new">${icon('plus', 'ico-xs')} مشروع جديد</a>` })}</div>`}`;
  }

  /* ---------- تفاصيل المشروع ---------- */
  function detail(state, id) {
    const p = (state.projects || []).find((x) => String(x.id) === String(id));
    if (!p) {
      return `<div class="card">${empty({ iconName: 'grid', title: 'المشروع مش موجود', text: 'ممكن يكون اتحذف، أو مش في مساحتك.', action: '<a class="btn btn-primary" href="#/projects">رجوع للمشاريع</a>' })}</div>`;
    }
    const manager = canSeeBudgets(state);
    const budget = num(p.budget_cents);
    const spent = num(p.spent_cents);
    const pending = num(p.pending_spent_cents);
    const left = budget - spent;
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const over = left < 0;
    const pays = (state.payments || []).filter((x) => !x.deleted_at && String(x.project_id) === String(id)).sort(byNewest('created_at'));
    const exps = (state.expenses || []).filter((x) => !x.deleted_at && String(x.project_id) === String(id)).sort(byNewest('spent_at'));
    const invs = (state.invoices || []).filter((x) => String(x.project_id) === String(id)).sort(byNewest('invoice_date'));
    const ppl = peopleOf(state);
    const members = memberIds(state, id).map((mid) => ppl.find((q) => String(q.id) === mid)).filter(Boolean);
    const workers = manager ? members.filter((x) => x.role === 'laborer') : [];
    const freeLaborers = (state.laborers || []).filter((l) => memberIds(state, id).indexOf(String(l.id)) < 0);

    const statusPills = [
      p.archived ? '<span class="pill pill-warn">مؤرشف</span>' : '<span class="pill pill-ok">شغّال</span>',
      over ? '<span class="pill pill-warn">عدّى الميزانية</span>' : '',
    ].join(' ');

    return `${pageHead({
      title: p.name,
      subtitle: `مشروع من ${dateShort(p.created_at)} · ${countOf(members.length, ['شخص', 'شخصين', 'أشخاص', 'شخص'])} على المشروع`,
      actions: `<a class="btn btn-quiet" href="#/projects">${icon('arrow', 'ico-xs')} كل المشاريع</a><a class="btn btn-primary" href="#/payments/new?project=${h(p.id)}">${icon('plus', 'ico-xs')} تسجيل دفعة</a>`,
    })}
      <div class="detail-status">${statusPills}</div>
      <div class="kpi-grid kpi-4">
        ${kpi({ label: 'الميزانية', value: moneyHtml(budget), sub: budget > 0 ? 'المبلغ المخصص للمشروع' : 'من غير ميزانية', iconName: 'grid', tone: 'k1' })}
        ${kpi({ label: 'اتصرف (مؤكد)', value: moneyHtml(spent), sub: countOf(pays.filter((x) => x.status === 'confirmed').length, ['دفعة', 'دفعتين', 'دفعات', 'دفعة']), iconName: 'receipt', tone: 'k2' })}
        ${kpi({ label: 'مستني تأكيد', value: moneyHtml(pending), sub: 'مش متخصومة من الميزانية لسه', iconName: 'clock', tone: 'k2' })}
        ${kpi({ label: 'الباقي', value: moneyHtml(left), sub: over ? `عدّى بـ ${money(Math.abs(left))} ج.م` : 'متاح للصرف', iconName: 'check', tone: over ? 'k4' : 'k3' })}
      </div>
      ${budget > 0 ? `<section class="card"><div class="proj-bar"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div><div class="proj-cap"><span>${pct}% من الميزانية اتصرف</span><span>${money(spent)} من ${money(budget)} ج.م</span></div>${over ? `<div class="float-note warn">${icon('alert', 'ico-xs')} المشروع عدّى ميزانيته بـ ${money(Math.abs(left))} ج.م.</div>` : ''}</section>` : ''}

      <section class="card">
        <div class="card-head"><div><h2 class="card-title">الفريق على المشروع</h2><p class="card-sub">${members.length ? `${countOf(members.length, ['شخص', 'شخصين', 'أشخاص', 'شخص'])} — مهندسين وصنايعية.` : 'محدش على المشروع ده لسه.'}</p></div><a class="link-more" href="#/engineers">الفريق كله ${icon('chevron', 'ico-xs')}</a></div>
        <div class="rows">
          ${members.length ? members.map((m) => {
            const isWorker = m.role === 'laborer';
            const b = manager && isWorker ? budgetOf(state, id, m.id) : null;
            const paid = manager && isWorker ? paidTo(state, id, m.id) : 0;
            const wLeft = b ? num(b.budget_cents) - paid : 0;
            const f = isWorker ? null : window.UI.floatOf(state, m.id, id);
            return `<a class="row" href="#/${isWorker ? 'laborers' : 'engineers'}/${h(m.id)}">
              <span class="row-ico">${avatar(m.name, 'sm', m.avatar_path ? 'avatars/' + m.avatar_path : '')}</span>
              <div class="row-body"><div class="row-title">${h(m.name)}${isWorker ? ' <small class="tag-soft">عامل</small>' : ''}</div>
                <div class="row-meta">${m.trade ? `<span>${h(m.trade)}</span>` : `<span>${isWorker ? 'عامل بأجر يومي' : 'مهندس'}</span>`}${f ? `<span class="dot"></span><span>عهدة ${money(f.inHand)} ج.م</span>` : ''}${b ? `<span class="dot"></span><span class="wb-line">بادجيت ${money(num(b.budget_cents))} ج.م · اتبعتله ${money(paid)} ج.م</span>` : ''}</div>
              </div>
              <div class="row-end">${b ? `<span class="row-amount ${wLeft < 0 ? 'warn' : 'ok'}">${money(wLeft)} ج.م</span>` : (f ? `<span class="row-amount">${money(f.inHand)} ج.م</span>` : '')}</div>
            </a>`;
          }).join('') : empty({ iconName: 'users', title: 'مفيش حد على المشروع', text: manager ? 'ضيف صنايعي ببادجيت من تحت، أو اربط مهندس بالمشروع من صفحته.' : 'المدير هيربط الفريق بالمشروع.' })}
        </div>
        ${manager ? `<form class="wb-form" data-form="worker-budget" data-project="${h(p.id)}">
          <div class="wb-form-head">${icon('users', 'ico-xs')} <b>بادجيت صنايعي على المشروع</b> <small>سري — بيظهر لك انت والمدير بس، الصنايعي مش بيشوفه.</small></div>
          <div class="wb-form-row">
            <label class="field"><span class="field-label">الصنايعي</span><span class="input-wrap"><select name="profile_id" required><option value="" disabled selected>اختار الصنايعي</option>${(state.laborers || []).map((l) => `<option value="${h(l.id)}">${h(l.name)}${l.trade ? ' — ' + h(l.trade) : ''}${memberIds(state, id).indexOf(String(l.id)) >= 0 ? ' (على المشروع)' : ''}</option>`).join('')}</select></span></label>
            <label class="field"><span class="field-label">البادجيت (ج.م)</span><span class="amount-wrap"><input name="budget" inputmode="decimal" placeholder="0" required autocomplete="off"><span class="amount-cur">ج.م</span></span></label>
            <div class="wb-form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} حفظ البادجيت</button></div>
          </div>
          ${freeLaborers.length === 0 && !(state.laborers || []).length ? `<p class="field-hint">مفيش صنايعية في الفريق لسه — ضيفهم من صفحة الفريق الأول.</p>` : `<p class="field-hint">لو الصنايعي مش على المشروع، هيتضاف عليه أوتوماتيك. البادجيت ده للمدير بس ومش بيتبعت للصنايعي في أي استعلام.</p>`}
        </form>` : ''}
        ${manager && workers.length ? `<div class="wb-list">${workers.map((w) => {
          const b = budgetOf(state, id, w.id);
          if (!b) return '';
          const paid = paidTo(state, id, w.id);
          const wLeft = num(b.budget_cents) - paid;
          return `<div class="wb-row">
            <span class="wb-name">${h(w.name)}</span>
            <span class="wb-nums">بادجيت <b>${money(num(b.budget_cents))}</b> ج.م · اتبعتله <b>${money(paid)}</b> ج.م · الباقي <b class="${wLeft < 0 ? 'warn' : 'ok'}">${money(wLeft)}</b> ج.م</span>
            <span class="wb-acts"><button class="btn btn-quiet btn-sm" type="button" data-wb-edit="${h(w.id)}" data-wb-amount="${num(b.budget_cents)}">تعديل</button><button class="btn btn-quiet btn-sm btn-danger" type="button" data-wb-remove="${h(w.id)}">شيل</button></span>
          </div>`;
        }).join('')}</div>` : ''}
      </section>

      <div class="grid grid-2">
        <section class="card"><div class="card-head"><div><h2 class="card-title">الدفعات</h2><p class="card-sub">${pays.length ? `${countOf(pays.length, ['دفعة', 'دفعتين', 'دفعات', 'دفعة'])} على المشروع ده.` : 'مفيش دفعات على المشروع ده لسه.'}</p></div><a class="link-more" href="#/payments">كل الدفعات ${icon('chevron', 'ico-xs')}</a></div>
          <div class="rows">${pays.length ? pays.map((pay) => window.Manager.paymentRow(pay, { showEngineer: true, state })).join('') : empty({ iconName: 'receipt', title: 'مفيش دفعات', text: 'سجّل دفعة وحدد المشروع ده عشان تتحسب على ميزانيته.', action: `<a class="btn btn-primary btn-sm" href="#/payments/new?project=${h(p.id)}">تسجيل دفعة</a>` })}</div>
        </section>
        <section class="card"><div class="card-head"><div><h2 class="card-title">المصروفات</h2><p class="card-sub">${exps.length ? `${countOf(exps.length, ['مصروف', 'مصروفين', 'مصروفات', 'مصروف'])} على المشروع ده.` : 'مفيش مصروفات على المشروع ده لسه.'}</p></div><a class="link-more" href="#/expenses">كل المصروفات ${icon('chevron', 'ico-xs')}</a></div>
          <div class="rows">${exps.length ? exps.map((e) => window.Manager.expenseRow(e, { showEngineer: true, state })).join('') : empty({ iconName: 'bag', title: 'مفيش مصروفات', text: 'المصروفات اللي بتتسجل على المشروع ده هتظهر هنا.' })}</div>
        </section>
      </div>

      <section class="card"><div class="card-head"><div><h2 class="card-title">الفواتير</h2><p class="card-sub">${invs.length ? `${countOf(invs.length, ['فاتورة', 'فاتورتين', 'فواتير', 'فاتورة'])} على المشروع ده.` : 'مفيش فواتير مربوطة بالمشروع ده.'}</p></div><a class="link-more" href="#/expenses/invoices">كل الفواتير ${icon('chevron', 'ico-xs')}</a></div>
        <div class="rows">${invs.length ? invs.map((inv) => window.Manager.invoiceRow(inv, state)).join('') : empty({ iconName: 'receipt', title: 'مفيش فواتير', text: 'ضيف فاتورة بصورتها من صفحة الفواتير.' })}</div>
      </section>`;
  }

  /* ---------- مشروع جديد (+ صنايعي ببادجيت، اختياري) ---------- */
  function form(state, error) {
    const laborers = state.laborers || [];
    return `${pageHead({ title: 'مشروع جديد', subtitle: 'اسم المشروع والميزانية اللي مخصصها له، ولو عايز: صنايعي ببادجيت سري.', actions: `<a class="btn btn-quiet" href="#/projects">${icon('arrow', 'ico-xs')} المشاريع</a>` })}
      <form class="card form-card" data-form="project">
        ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
        <label class="field"><span class="field-label">اسم المشروع</span><span class="input-wrap">${icon('grid', 'ico input-ico')}<input name="name" placeholder="مثال: برج سموحة — المرحلة الأولى" required autocomplete="off"></span></label>
        <label class="field"><span class="field-label">الميزانية</span><span class="amount-wrap"><input name="budget" inputmode="decimal" placeholder="0" required autocomplete="off"><span class="amount-cur">ج.م</span></span>
          <span class="quick-amounts">${[10000, 50000, 100000, 500000].map((v) => `<button class="quick" type="button" data-amount="${v}">${money(v * 100)}</button>`).join('')}</span></label>
        <div class="wb-form wb-form-inline">
          <div class="wb-form-head">${icon('lock', 'ico-xs')} <b>صنايعي ببادجيت</b> <small>(اختياري) — البادجيت سري، بيظهر للمالك والمدير بس.</small></div>
          ${laborers.length ? `<div class="wb-form-row">
            <label class="field"><span class="field-label">الصنايعي</span><span class="input-wrap"><select name="worker_id"><option value="">من غير صنايعي</option>${laborers.map((l) => `<option value="${h(l.id)}">${h(l.name)}${l.trade ? ' — ' + h(l.trade) : ''}</option>`).join('')}</select></span></label>
            <label class="field"><span class="field-label">البادجيت (ج.م)</span><span class="amount-wrap"><input name="worker_budget" inputmode="decimal" placeholder="0" autocomplete="off"><span class="amount-cur">ج.م</span></span></label>
          </div>
          <p class="field-hint">الصنايعي هيتضاف لفريق المشروع، والبادجيت بيظهر لك بس — مش بيتبعتله في أي استعلام، ومش بيظهر في واجهته.</p>`
            : `<p class="field-hint">مفيش صنايعية في الفريق لسه. ضيفهم من صفحة الفريق، وبعدها تقدر تحدد لهم بادجيت على المشروع.</p>`}
        </div>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} إضافة المشروع</button><a class="btn btn-quiet" href="#/projects">إلغاء</a></div>
      </form>`;
  }

  window.Projects = { list, form, detail, totals, budgetOf, paidTo, memberIds, projectWorkers };
})();
