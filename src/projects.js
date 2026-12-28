/* ميزان — المشاريع والميزانيات */
(function () {
  const U = window.UI;
  const { h, icon, money, moneyHtml, countOf, pageHead, empty, kpi } = U;

  const num = (v) => Number(v || 0);

  function totals(state) {
    const ps = state.projects || [];
    const budget = ps.reduce((s, p) => s + num(p.budget_cents), 0);
    const spent = ps.reduce((s, p) => s + num(p.spent_cents), 0);
    const floatPaid = ps.reduce((s, p) => s + num(p.engineer_paid_cents), 0);
    const pending = ps.reduce((s, p) => s + num(p.pending_spent_cents), 0);
    return { count: ps.length, budget, spent, floatPaid, pending, left: budget - spent };
  }

  function card(p, state) {
    state = state || {};
    const budget = num(p.budget_cents);
    const spent = num(p.spent_cents);
    const pending = num(p.pending_spent_cents);
    const left = budget - spent;
    const leftIfConfirmed = budget - spent - pending;
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const over = left < 0;
    return `<article class="card project-card">
      <div class="card-head"><div><h2 class="card-title">${h(p.name)}</h2><p class="card-sub">${budget > 0 ? `ميزانية ${money(budget)} ج.م` : 'من غير ميزانية'}</p></div><div class="page-actions">${p.archived ? '<span class="pill pill-warn">مؤرشف</span>' : ''}${state.user && state.user.role === 'manager' ? `<button class="btn btn-quiet btn-sm btn-danger" type="button" data-soft-del="project:${h(p.id)}:${h(p.name)}">${icon('bag', 'ico-xs')} حذف</button>` : ''}</div></div>
      <div class="profile-kpis">
        <div><span>الميزانية</span><b>${moneyHtml(budget)}</b></div>
        <div><span>اتصرف</span><b>${moneyHtml(spent)}</b></div>
        <div><span>الباقي</span><b class="${over ? 'warn' : 'ok'}">${moneyHtml(left)}</b></div>
      </div>
      ${budget > 0 ? `<div class="proj-bar"><i class="${over ? 'over' : ''}" style="width:${pct}%"></i></div><div class="proj-cap"><span>${pct}% من الميزانية</span>${num(p.engineer_paid_cents) > 0 ? `<span>${money(num(p.engineer_paid_cents))} ج.م اتصرفوا من عهد المهندسين (مش من الميزانية)</span>` : ''}</div>` : ''}
      ${pending > 0 ? `<div class="float-note${leftIfConfirmed < 0 ? ' warn' : ''}">${icon('clock', 'ico-xs')} مستني تأكيد: <b>${money(pending)} ج.م</b> — لسه مش متخصومة من الميزانية.${leftIfConfirmed < 0 ? ` لو اتأكدت هتعدّي الميزانية بـ ${money(Math.abs(leftIfConfirmed))} ج.م.` : ` لو اتأكدت هيبقى الباقي ${money(leftIfConfirmed)} ج.م.`}</div>` : ''}
      ${over ? `<div class="float-note warn">${icon('alert', 'ico-xs')} المشروع عدّى ميزانيته بـ ${money(Math.abs(left))} ج.م (المؤكد بس).</div>` : ''}
      ${(function () {
        const ids = (state.projectMembers || []).filter((m) => String(m.project_id) === String(p.id)).map((m) => String(m.profile_id));
        if (!ids.length) return '<div class="float-note">محدش على المشروع ده لسه — ضيفه من صفحة الشخص.</div>';
        const ppl = [].concat(state.engineers || [], state.laborers || []);
        const rows = ids.map((id) => { const x = ppl.find((q) => String(q.id) === id); return x ? { name: x.name, id: id } : null; }).filter(Boolean);
        return `<div class="eng-projs"><span class="proj-cap">${icon('users', 'ico-xs')} ${rows.length} على المشروع:</span>${rows.map((r) => {
          const f = window.UI.floatOf(state, r.id, p.id);
          return `<span class="proj-chip">${h(r.name)}${f.kids || f.received || f.spent ? ` · ${money(f.inHand)} ج.م` : ''}</span>`;
        }).join('')}</div>`;
      })()}
    </article>`;
  }

  function list(state) {
    const t = totals(state);
    const ps = state.projects || [];
    return `${pageHead({ title: 'المشاريع', subtitle: 'كل مشروع بميزانيته، واللي اتصرف منه والباقي.', actions: `<a class="btn btn-primary" href="#/projects/new">${icon('plus', 'ico-xs')} مشروع جديد</a>` })}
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

  function form(state, error) {
    return `${pageHead({ title: 'مشروع جديد', subtitle: 'اسم المشروع والميزانية اللي مخصصها له.', actions: `<a class="btn btn-quiet" href="#/projects">${icon('arrow', 'ico-xs')} المشاريع</a>` })}
      <form class="card form-card" data-form="project">
        ${error ? `<div class="alert">${icon('alert', 'ico')}<div>${h(error)}</div></div>` : ''}
        <label class="field"><span class="field-label">اسم المشروع</span><span class="input-wrap">${icon('grid', 'ico input-ico')}<input name="name" placeholder="مثال: برج سموحة — المرحلة الأولى" required autocomplete="off"></span></label>
        <label class="field"><span class="field-label">الميزانية</span><span class="amount-wrap"><input name="budget" inputmode="decimal" placeholder="0" required autocomplete="off"><span class="amount-cur">ج.م</span></span>
          <span class="quick-amounts">${[10000, 50000, 100000, 500000].map((v) => `<button class="quick" type="button" data-amount="${v}">${money(v * 100)}</button>`).join('')}</span></label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} إضافة المشروع</button><a class="btn btn-quiet" href="#/projects">إلغاء</a></div>
      </form>`;
  }

  window.Projects = { list, form, totals };
})();
