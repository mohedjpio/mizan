/* ميزان — الأرشيف: كل حاجة اتحذفت من مكانها، بترجع بمزاج صاحبها */
(function () {
  const U = window.UI;
  const { h, icon, money, moneyHtml, pageHead, empty, kpi, dateTime, statusPill } = U;

  const who = (x) => (x.deleted_by ? `حذفه ${x.deleted_by}` : 'مش معروف مين حذفه');
  const when = (x) => (x.deleted_at ? dateTime(x.deleted_at) : '');

  function row(ico, title, meta, end, icoTone) {
    return `<div class="row">
      <span class="row-ico"${icoTone ? ` style="--m:${icoTone[0]};--mt:${icoTone[1]}"` : ''}>${icon(ico, 'ico')}</span>
      <div class="row-body"><div class="row-title is-wrap">${title}</div><div class="row-meta">${meta}</div></div>
      <div class="row-end">${end}</div>
    </div>`;
  }

  function projRow(x, canRestore) {
    const meta = [
      x.workspace ? `<span>مساحة ${h(x.workspace)}</span>` : '',
      `<span>ميزانية ${money(x.budget_cents)} ج.م</span>`,
      `<span>اتصرف ${money(x.spent_cents)} ج.م</span>`,
      `<span class="dot"></span><span>${h(who(x))}</span>`,
      `<span class="dot"></span><span>${h(when(x))}</span>`,
    ].filter(Boolean).join('');
    return row('grid', h(x.name), meta, canRestore ? `<button class="btn btn-quiet btn-sm" type="button" data-restore="project:${h(x.id)}:${h(x.name)}">${icon('arrow', 'ico-xs')} رجّع</button>` : '');
  }

  function personRow(x, canRestore, isLaborer) {
    const meta = [
      x.trade ? `<span>${h(x.trade)}</span>` : '',
      isLaborer && x.engineer ? `<span>مهندسه ${h(x.engineer)}</span>` : '',
      x.workspace ? `<span>مساحة ${h(x.workspace)}</span>` : '',
      `<span class="dot"></span><span>${h(who(x))}</span>`,
      `<span class="dot"></span><span>${h(when(x))}</span>`,
    ].filter(Boolean).join('');
    return row(isLaborer ? 'bag' : 'users', h(x.name), meta,
      canRestore ? `<button class="btn btn-quiet btn-sm" type="button" data-restore="person:${h(x.id)}:${h(x.name)}">${icon('arrow', 'ico-xs')} رجّع</button>` : '');
  }

  function payRow(x, canRestore) {
    const meta = [
      `<span>${h(x.engineer || '—')}</span>`,
      `<span>${h(x.project || 'من غير مشروع')}</span>`,
      x.workspace ? `<span>مساحة ${h(x.workspace)}</span>` : '',
      `<span class="dot"></span><span>${h(who(x))}</span>`,
      `<span class="dot"></span><span>${h(when(x))}</span>`,
      `<span class="dot"></span><span class="by-tag">${icon('check', 'ico-xs')} بيتحسب في الميزانية والعهدة</span>`,
    ].filter(Boolean).join('');
    return row('receipt', `${money(x.amount_cents)} ج.م${x.note ? ' — ' + h(x.note) : ''}`, meta,
      `${statusPill(x.status)}${canRestore ? `<button class="btn btn-quiet btn-sm" type="button" data-restore="payment:${h(x.id)}:${money(x.amount_cents)} ج.م">${icon('arrow', 'ico-xs')} رجّع</button>` : ''}`);
  }

  function expRow(x, canRestore) {
    const meta = [
      `<span>${h(x.engineer || '—')}</span>`,
      `<span>${h(x.description || '')}</span>`,
      x.workspace ? `<span>مساحة ${h(x.workspace)}</span>` : '',
      `<span class="dot"></span><span>${h(who(x))}</span>`,
      `<span class="dot"></span><span>${h(when(x))}</span>`,
      `<span class="dot"></span><span class="by-tag">${icon('check', 'ico-xs')} بيتحسب في المصروفات</span>`,
    ].filter(Boolean).join('');
    return row('bag', `${money(x.amount_cents)} ج.م`, meta,
      `${canRestore ? `<button class="btn btn-quiet btn-sm" type="button" data-restore="expense:${h(x.id)}:${money(x.amount_cents)} ج.م">${icon('arrow', 'ico-xs')} رجّع</button>` : ''}`);
  }

  function section(title, sub, iconName, list, render, canRestore) {
    const rows = (list || []).map((x) => render(x, canRestore)).join('');
    return `<section class="card">
      <div class="card-head"><div><h2 class="card-title">${h(title)}</h2><p class="card-sub">${h(sub)}</p></div><span class="chip-soft">${icon(iconName, 'ico-xs')} ${list ? list.length : 0}</span></div>
      ${rows ? `<div class="rows">${rows}</div>` : `<div class="mini-empty">${icon(iconName, 'ico')}<span>مفيش حاجة محذوفة هنا.</span></div>`}
    </section>`;
  }

  function view(state) {
    const a = state.archive || {};
    const canRestore = !!(state.user && state.user.role !== 'super_admin');
    const counts = ['projects', 'engineers', 'laborers', 'payments', 'expenses'].map((k) => (a[k] || []).length);
    const total = counts.reduce((x, y) => x + y, 0);
    const isAdmin = state.user && state.user.role === 'super_admin';
    return `${pageHead({ title: 'الأرشيف', subtitle: isAdmin ? 'كل اللي اتحذف في كل المساحات — قراءة بس من هنا.' : 'كل حاجة اتحذفت من مكانها، ومين حذفها وامتى. ترجّعها تاني وكل حاجتها معاها.' })}
      <div class="kpi-grid">
        ${kpi({ label: 'في الأرشيف', value: String(total), sub: 'عنصر محذوف', iconName: 'bag', tone: 'k1' })}
        ${kpi({ label: 'مشاريع', value: String(counts[0]), sub: 'متاحة للرجوع', iconName: 'grid', tone: 'k2' })}
        ${kpi({ label: 'ناس', value: String(counts[1] + counts[2]), sub: 'مهندسين وعمال', iconName: 'users', tone: 'k3' })}
        ${kpi({ label: 'فلوس', value: String(counts[3] + counts[4]), sub: 'دفعات ومصروفات', iconName: 'receipt', tone: 'k4' })}
      </div>
      ${total === 0 ? `<section class="card">${empty({ iconName: 'bag', title: 'الأرشيف فاضي', text: 'أي حاجة تحذفها من مكانها هتظهر هنا، وتقدر ترجّعها في أي وقت.' })}</section>` : ''}
      ${section('المشاريع', 'المشاريع اللي اتحذفت من قايمة المشاريع.', 'grid', a.projects, projRow, canRestore)}
      ${section('المهندسين', 'المهندسين اللي اتشالوا من الفريق.', 'users', a.engineers, (x, c) => personRow(x, c, false), canRestore)}
      ${section('العمال والصنايعية', 'الناس اللي كانت تحت مهندس واتشالت.', 'bag', a.laborers, (x, c) => personRow(x, c, true), canRestore)}
      ${section('الدفعات', 'دفعات اتحذفت من القوايم — فلوسها لسه محسوبة في الميزانية والعهدة.', 'receipt', a.payments, payRow, canRestore)}
      ${section('المصروفات', 'مصروفات اتحذفت من القوايم — لسه محسوبة في حساب صاحبها.', 'bag', a.expenses, expRow, canRestore)}`;
  }

  window.Archive = { view };
})();
