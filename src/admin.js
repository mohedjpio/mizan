/* ميزان — super admin screens: managers, their totals, access codes, suspend/activate */
(function () {
  const U = window.UI;
  const { h, icon, money, moneyHtml, pageHead, kpi, empty, avatar, countOf, dateShort, dateTime, bars, donut, METHODS } = U;

  const nf = (v) => new Intl.NumberFormat('en-US').format(Number(v) || 0);

  function statusPill(acc) {
    return acc.suspended
      ? '<span class="pill pill-warn">موقوف</span>'
      : '<span class="pill pill-ok">شغال</span>';
  }

  function managerCard(m) {
    return `<div class="eng-card is-static">
      <div class="eng-top">${avatar(m.name, 'lg', m.avatar_path ? 'avatars/' + m.avatar_path : '')}<div class="eng-id"><strong>${h(m.name)}</strong><small dir="ltr">${h(m.username)} · ${h(m.code)}</small></div>${statusPill(m)}</div>
      <div class="eng-stats">
        <div><span>مهندسين</span><b>${nf(m.engineers)}</b></div>
        <div><span>مدفوع</span><b>${money(m.paid)}</b></div>
        <div><span>معلّق</span><b class="warn">${money(m.pending)}</b></div>
      </div>
      <div class="eng-stats is-two">
        <div><span>مصروفات</span><b>${money(m.expenses)}</b></div>
        <div><span>كود المساحة</span><b dir="ltr">${h(m.code)}</b></div>
      </div>
      <div class="admin-actions">
        <button class="btn btn-quiet btn-sm" type="button" data-account="${h(m.id)}" data-action="${m.suspended ? 'activate' : 'suspend'}">${m.suspended ? 'تفعيل الحساب' : 'تعليق الحساب'}</button>
      </div>
    </div>`;
  }

  function codesCard(state) {
    const codes = state.adminCodes || [];
    const open = codes.filter((c) => !c.used_at).length;
    return `<section class="card">
      <div class="card-head">
        <div><h2 class="card-title">أكواد دخول المدراء</h2><p class="card-sub">كود واحد لكل مدير، بيتستخدم مرة واحدة وبس.</p></div>
        <button class="btn btn-primary" type="button" data-issue-code>${icon('plus', 'ico-xs')} إصدار كود</button>
      </div>
      ${state.adminCodeJustIssued ? `<div class="flash flash-inline">${icon('check', 'ico')}<span>كود جديد: <b dir="ltr" data-copy-src="${h(state.adminCodeJustIssued)}">${h(state.adminCodeJustIssued)}</b> <button class="btn btn-quiet btn-sm copy-btn" type="button" data-copy="${h(state.adminCodeJustIssued)}">نسخ</button> — ابعته للمدير، وهو بيدخل بيه مرة واحدة.</span></div>` : ''}
      ${codes.length ? `<div class="rows">${codes.slice(0, 20).map((c) => `<div class="row">
        <span class="row-ico">${icon('key', 'ico')}</span>
        <div class="row-body"><div class="row-title" dir="ltr" data-copy-src="${h(c.code)}">${h(c.code)}</div><div class="row-meta"><span>${dateShort(c.created_at)}</span><span class="dot"></span><span>${c.used_at ? `اتستخدم${c.used_by_name ? ' — ' + h(c.used_by_name) : ''}` : 'لسه متستخدمش'}</span></div></div>
        <div class="row-end">${c.used_at ? '<span class="pill pill-ok">مستخدم</span>' : '<span class="pill pill-warn">جاهز</span>'}<button class="btn btn-quiet btn-sm copy-btn" type="button" data-copy="${h(c.code)}" aria-label="نسخ الكود">${icon('key', 'ico-xs')} نسخ</button></div>
      </div>`).join('')}</div>` : empty({ iconName: 'key', title: 'مفيش أكواد لسه', text: 'اصدر أول كود وابعته للمدير اللي اشترك.' })}
      ${codes.length ? `<p class="card-sub">${open ? `${open} كود جاهز للاستخدام` : 'كل الأكواد اتستخدمت'}</p>` : ''}
    </section>`;
  }

  function personRow(title, sub, chips, right, ico) {
    return `<div class="row">
      <span class="row-ico">${icon(ico || 'users', 'ico')}</span>
      <div class="row-body"><div class="row-title is-wrap">${h(title)}</div>
        <div class="row-meta"><span>${h(sub)}</span>${chips && chips.length ? `<span class="dot"></span><span class="proj-tag">${icon('grid', 'ico-xs')} ${chips.map((c) => h(c)).join(' · ')}</span>` : ''}</div>
      </div>
      <div class="row-end">${right || ''}</div>
    </div>`;
  }

  function overviewCard(m) {
    return `<div class="eng-card is-static">
      <div class="eng-top">${avatar(m.name, 'lg')}<div class="eng-id"><strong>${h(m.name)}</strong><small dir="ltr">${h(m.username)}${m.workspace ? ' · ' + h(m.workspace) : ''}</small></div>${statusPill(m)}</div>
      <div class="eng-stats">
        <div><span>مشاريع</span><b>${nf(m.projects)}</b></div>
        <div><span>مهندسين</span><b>${nf(m.engineers)}</b></div>
        <div><span>عمال</span><b>${nf(m.workers)}</b></div>
      </div>
      <div class="eng-stats is-two">
        <div><span>اتصرف (مؤكد)</span><b>${money(m.confirmed_cents)}</b></div>
        <div><span>مستني تأكيد</span><b class="warn">${money(m.pending_cents)}</b></div>
      </div>
      <div class="admin-actions">
        <a class="btn btn-quiet btn-sm" href="#/admin/manager/${h(m.id)}">${icon('chevron', 'ico-xs')} افتح المساحة</a>
        <button class="btn btn-quiet btn-sm" type="button" data-account="${h(m.id)}" data-action="${m.suspended ? 'activate' : 'suspend'}">${m.suspended ? 'تفعيل الحساب' : 'تعليق الحساب'}</button>
      </div>
    </div>`;
  }

  /* ---------- الداشبورد: كل رقم باب، وكل رسم من الداتابيز ---------- */
  function wkLabel(wk) {
    const parts = String(wk || '').split('-');
    if (parts.length < 3) return '';
    return `${Number(parts[2])}/${Number(parts[1])}`;
  }

  function chartCard(title, sub, chip, body) {
    return `<section class="card"><div class="card-head"><div><h2 class="card-title">${h(title)}</h2><p class="card-sub">${h(sub)}</p></div>${chip || ''}</div>${body}</section>`;
  }

  function rankRows(items, fmt) {
    const max = Math.max(1, ...items.map((x) => Number(x.value) || 0));
    return `<div class="bar-list">${items.map((x) => {
      const v = Number(x.value) || 0;
      const w = v > 0 ? Math.max(Math.round((v / max) * 100), 4) : 0;
      return `<div class="bar-row"><div class="bar-head"><span class="bar-name">${h(x.name)}</span><span class="bar-val">${fmt(v)}${x.note ? ` <small>${h(x.note)}</small>` : ''}</span></div><div class="bar-track"><span class="bar-fill" style="width:${w}%"></span></div></div>`;
    }).join('')}</div>`;
  }

  function spendCard(c) {
    const series = c.series || [];
    const total = series.reduce((a, x) => a + Number(x.cents || 0), 0);
    const body = total > 0
      ? bars(series.map((x) => ({ label: wkLabel(x.wk), value: Number(x.cents) || 0 })))
      : empty({ iconName: 'chart', title: 'مفيش صرف مؤكد لسه', text: 'أول ما تتأكد دفعة، الأسبوع بتاعها يظهر هنا.' });
    return chartCard('الصرف المؤكد آخر ١٢ أسبوع', 'مجموع الدفعات المؤكدة في كل أسبوع، من أول أسبوع لآخر أسبوع.',
      `<span class="chip-soft">${icon('chart', 'ico-xs')} ${money(total)} ج.م</span>`, body);
  }

  function flowCard(c) {
    const f = c.flow || {};
    const conf = Number(f.confirmed_cents || 0);
    const pend = Number(f.pending_cents || 0);
    const tot = conf + pend;
    if (!tot) return chartCard('مؤكد مقابل معلّق', 'قد إيه من الفلوس اتأكد وقد إيه لسه مستني.', '', empty({ iconName: 'clock', title: 'مفيش دفعات لسه', text: 'لما تنسجل أول دفعة هتشوف هنا المعلّق والمؤكد.' }));
    const pct = (conf / tot) * 100;
    return chartCard('مؤكد مقابل معلّق', 'قد إيه من الفلوس اتأكد وقد إيه لسه مستني.', `<span class="chip-soft">${nf(f.confirmed_count || 0)} + ${nf(f.pending_count || 0)} دفعة</span>`,
      `<div class="split-block">
        <div class="split-nums"><div><span class="legend-dot" style="background:#0f766e"></span><span>مؤكد</span><b>${money(conf)} ج.م</b></div><div><span class="legend-dot" style="background:#f59e0b"></span><span>معلّق</span><b>${money(pend)} ج.م</b></div></div>
        <div class="split"><span class="split-a" style="width:${pct.toFixed(1)}%"></span></div>
        <div class="split-caption">${pct.toFixed(0)}% من إجمالي الدفعات اتأكد، و${(100 - pct).toFixed(0)}% لسه مستني تأكيد المهندس.</div>
      </div>
      <div class="mini-stats">
        <div><span>إجمالي مسجّل</span><b>${money(tot)} ج.م</b></div>
        <div><span>دفعات مؤكدة</span><b>${nf(f.confirmed_count || 0)}</b></div>
        <div><span>دفعات مستنية</span><b>${nf(f.pending_count || 0)}</b></div>
      </div>`);
  }

  function methodsCard(c) {
    const rows = c.methods || [];
    const total = rows.reduce((a, x) => a + Number(x.cents || 0), 0);
    if (!total) return chartCard('طرق الدفع', 'الفلوس المؤكدة اتجت منين.', '', empty({ iconName: 'cash', title: 'مفيش دفعات مؤكدة', text: 'أول ما تتأكد دفعة، طريقتها تظهر هنا.' }));
    const byKey = {};
    rows.forEach((r) => { byKey[r.method] = r; });
    const segs = Object.keys(METHODS).map((k) => ({
      label: METHODS[k].label, color: METHODS[k].color,
      value: Number((byKey[k] || {}).cents || 0), n: Number((byKey[k] || {}).n || 0),
    }));
    const legend = `<ul class="legend">${segs.map((s) => `<li><span class="legend-dot" style="background:${s.color}"></span><span class="legend-name">${h(s.label)}</span><span class="legend-val">${money(s.value)} ج.م</span><span class="legend-pct">${((s.value / total) * 100).toFixed(0)}%</span></li>`).join('')}</ul>`;
    return chartCard('طرق الدفع', 'الفلوس المؤكدة اتجت منين.', `<span class="chip-soft">${icon('cash', 'ico-xs')} ${money(total)} ج.م</span>`, donut(segs, total, 'إجمالي مؤكد') + legend);
  }

  function projectsCard(c) {
    const list = c.projects || [];
    const tt = c.projects_total || {};
    if (!list.length) return chartCard('الميزانية مقابل المصروف', 'كل مشروع استهلك قد إيه من ميزانيته.', '', empty({ iconName: 'grid', title: 'مفيش مشاريع لسه', text: 'أول ما يتعمل مشروع بميزانية، شريطه يظهر هنا.' }));
    const rows = list.map((p) => {
      const budget = Number(p.budget_cents || 0);
      const used = Number(p.used_cents || 0);
      const pct = budget > 0 ? (used / budget) * 100 : (used > 0 ? 100 : 0);
      const over = used > budget && budget > 0;
      const w = Math.min(Math.max(pct, used > 0 ? 3 : 0), 100);
      const fill = over ? 'background:linear-gradient(90deg,#fca5a5,#dc2626)' : '';
      return `<div class="bar-row">
        <div class="bar-head"><span class="bar-name">${h(p.name)}</span><span class="bar-val">${money(used)} <small>/ ${money(budget)}</small></span></div>
        <div class="bar-track"><span class="bar-fill" style="width:${w.toFixed(1)}%;${fill}"></span></div>
        <div class="row-meta" style="margin-top:6px"><span>${over ? 'تجاوز الميزانية بـ ' + money(used - budget) + ' ج.م' : 'فاضل ' + money(Number(p.remaining_cents || 0)) + ' ج.م'}</span><span class="dot"></span><span>${pct.toFixed(0)}%</span>${p.manager ? `<span class="dot"></span><span>مدير: ${h(p.manager)}</span>` : ''}</div>
      </div>`;
    }).join('');
    const cap = list.length < Number(tt.n || 0) ? `أكبر ${nf(list.length)} مشروع من ${nf(tt.n || 0)} — الأكبر ميزانية الأول` : `${nf(list.length)} مشروع`;
    return chartCard('الميزانية مقابل المصروف', cap, `<span class="chip-soft">${icon('grid', 'ico-xs')} ${money(tt.used_cents || 0)} من ${money(tt.budget_cents || 0)} ج.م</span>`, `<div class="bar-list">${rows}</div>`);
  }

  function managersSpendCard(c) {
    const list = c.managers_spend || [];
    if (!list.length) return chartCard('المدراء — الأكثر صرفًا', 'مرتبين بالمؤكد على مساحتهم.', '', empty({ title: 'مفيش مدراء' }));
    return chartCard('المدراء — الأكثر صرفًا', 'مرتبين بالمبلغ المؤكد على مساحة كل مدير.',
      `<span class="chip-soft">${icon('users', 'ico-xs')} ${nf(list.length)}</span>`,
      rankRows(list.map((m) => ({ name: m.name, value: Number(m.cents || 0), note: `· ${nf(m.people || 0)} شخص` })), (v) => `${money(v)} ج.م`));
  }

  function managersPeopleCard(c) {
    const list = c.managers_people || [];
    if (!list.length) return chartCard('المدراء — الأكثر ناسًا', 'عدد المهندسين والعمال في كل مساحة.', '', empty({ title: 'مفيش مدراء' }));
    return chartCard('المدراء — الأكثر ناسًا', 'عدد المهندسين والعمال في كل مساحة.',
      `<span class="chip-soft">${icon('users', 'ico-xs')} ${nf(list.length)}</span>`,
      rankRows(list.map((m) => ({ name: m.name, value: Number(m.people || 0), note: `· ${money(m.cents || 0)} ج.م` })), (v) => `${nf(v)} شخص`));
  }

  function engineersMoneyCard(c) {
    const list = c.engineers_money || [];
    if (!list.length) return chartCard('المهندسين — الأكثر فلوسًا', 'مرتبين بالمؤكد اللي استلمه كل مهندس.', '', empty({ title: 'مفيش مهندسين' }));
    return chartCard('المهندسين — الأكثر فلوسًا', 'مرتبين بالمبلغ المؤكد اللي استلمه كل مهندس.',
      `<span class="chip-soft">${icon('users', 'ico-xs')} ${nf(list.length)}</span>`,
      rankRows(list.map((e) => ({ name: e.name, value: Number(e.cents || 0), note: e.crew ? `· فريقه ${nf(e.crew)}` : '' })), (v) => `${money(v)} ج.م`));
  }

  function engineersCrewCard(c) {
    const list = c.engineers_crew || [];
    if (!list.length) return chartCard('المهندسين — أكبر فريق', 'عدد الناس التابعين لكل مهندس.', '', empty({ title: 'مفيش مهندسين' }));
    return chartCard('المهندسين — أكبر فريق', 'عدد الناس التابعين لكل مهندس.',
      `<span class="chip-soft">${icon('users', 'ico-xs')} ${nf(list.length)}</span>`,
      rankRows(list.map((e) => ({ name: e.name, value: Number(e.crew || 0), note: `· ${money(e.cents || 0)} ج.م` })), (v) => `${nf(v)} شخص`));
  }

  function dashboard(state) {
    const o = state.adminOverview || {};
    const t = o.totals || {};
    const c = state.adminCharts;
    const charts = c
      ? `${spendCard(c)}
        <div class="grid grid-2">${flowCard(c)}${methodsCard(c)}</div>
        ${projectsCard(c)}
        <div class="grid grid-2">${managersSpendCard(c)}${managersPeopleCard(c)}</div>
        <div class="grid grid-2">${engineersMoneyCard(c)}${engineersCrewCard(c)}</div>`
      : chartCard('بنجهّز الأرقام', 'الأرقام بتتحسب على السيرفر دلوقتي.', '', empty({ iconName: 'chart', title: 'لحظة…', text: 'بنحسب الصرف والحالات والميزانيات.' }));
    return `${pageHead({ title: 'الداشبورد', subtitle: 'النظام كله في شاشة واحدة — كل رقم باب تفتح منه التفاصيل، وكل رسم محسوب من الداتابيز نفسها.' })}
      <div class="kpi-grid">
        <a class="kpi-link" href="#/admin/managers">${kpi({ label: 'المدراء', value: nf(t.managers), sub: 'القايمة والأكواد والتعليق', iconName: 'users', tone: 'k1' })}</a>
        <a class="kpi-link" href="#/admin/projects">${kpi({ label: 'المشاريع', value: nf(t.projects), sub: `${nf(t.workspaces)} مساحة — اضغط للتفاصيل`, iconName: 'grid', tone: 'k2' })}</a>
        <a class="kpi-link" href="#/admin/engineers">${kpi({ label: 'المهندسين', value: nf(t.engineers), sub: 'اضغط تشوف كل مهندس ومشاريعه', iconName: 'users', tone: 'k3' })}</a>
        <a class="kpi-link" href="#/admin/workers">${kpi({ label: 'العمال', value: nf(t.workers), sub: 'اضغط تشوف كل عامل ومهندسه', iconName: 'bag', tone: 'k4' })}</a>
        <a class="kpi-link" href="#/admin/payments">${kpi({ label: 'الدفعات', value: nf(t.payments), sub: `المؤكد ${money(t.confirmed_cents)} ج.م`, iconName: 'receipt', tone: 'k2' })}</a>
      </div>
      ${charts}`;
  }

  /* ---------- شاشات القوائم (كل رقم باب) ---------- */
  const DIR = {
    projects: { title: 'المشاريع', sub: 'كل مشروع على النظام، بمديره ومساحته ومصروفه.' },
    engineers: { title: 'المهندسين', sub: 'كل مهندس، مديره، مشاريعه، وفريقه وفلوسه على كل مشروع.' },
    workers: { title: 'العمال', sub: 'كل عامل، مهندسه، مشروعه، ومديره.' },
    managers: { title: 'المدراء', sub: 'كل مدير ومساحته وإجمالياته — ومن هنا كمان أكواد الدخول والتعليق والتفعيل.' },
    payments: { title: 'الدفعات', sub: 'كل الدفعات على النظام، حالتها ومين سجّلها.' },
  };

  function dirRow(kind, r) {
    if (kind === 'projects') {
      return personRow(r.name, `مدير: ${r.manager || '—'} · مساحة ${r.workspace || '—'} · ميزانية ${money(r.budget_cents)} ج.م · ${nf(r.people)} على المشروع`,
        [], `<span class="chip-soft">اتصرف ${money(r.confirmed_cents)}</span>${Number(r.pending_cents) > 0 ? `<span class="chip-soft">مستني ${money(r.pending_cents)}</span>` : ''}`, 'grid');
    }
    if (kind === 'engineers') {
      const projs = (r.projects || []).map((p) => `${p.name}: ${money(p.confirmed_cents)}${Number(p.pending_cents) > 0 ? ' (+' + money(p.pending_cents) + ' معلّق)' : ''}`);
      return personRow(r.name, `${r.trade || 'من غير صنعة'} · مدير: ${r.manager || '—'} · فريقه ${nf(r.crew)}`, projs, '', 'users');
    }
    if (kind === 'workers') {
      return personRow(r.name, `${r.trade || 'عامل'} · مهندس: ${r.engineer || '—'} · مدير: ${r.manager || '—'}`, r.projects || [], '', 'bag');
    }
    if (kind === 'managers') {
      return `<div class="row">
        <span class="row-ico">${icon('users', 'ico')}</span>
        <div class="row-body">
          <div class="row-title is-wrap">${h(r.name)} ${r.suspended ? '<span class="pill pill-warn">موقوف</span>' : ''}</div>
          <div class="row-meta"><span dir="ltr">${h(r.username || '')}</span><span class="dot"></span><span>مساحة ${h(r.workspace || '—')}</span><span class="dot"></span><span>${nf(r.projects)} مشروع · ${nf(r.engineers)} مهندس · ${nf(r.workers)} عامل</span></div>
          <div class="row-meta"><span>اتصرف ${money(r.confirmed_cents)} ج.م</span><span class="dot"></span><span>مستني ${money(r.pending_cents)} ج.م</span></div>
        </div>
        <div class="row-end">
          <a class="btn btn-quiet btn-sm" href="#/admin/manager/${h(r.id)}">افتح</a>
          <button class="btn btn-quiet btn-sm" type="button" data-account="${h(r.id)}" data-action="${r.suspended ? 'activate' : 'suspend'}">${r.suspended ? 'تفعيل' : 'تعليق'}</button>
        </div>
      </div>`;
    }
    return personRow((r.note || 'دفعة') + ' — ' + money(r.amount_cents) + ' ج.م',
      `${r.engineer || '—'} · ${r.project || 'من غير مشروع'} · مساحة ${r.workspace || '—'} · سجّلها ${r.recorded_by || '—'} · ${dateShort(r.created_at)}`,
      [], r.status === 'confirmed' ? '<span class="pill pill-ok">مؤكد</span>' : '<span class="pill pill-warn">مستني</span>', 'receipt');
  }

  function directory(state, kind) {
    const d = DIR[kind] || DIR.projects;
    const isMgr = kind === 'managers';
    const l = state.adminList || { kind: kind, rows: [], total: 0, page: 0, q: '' };
    const rows = l.rows || [];
    const page = l.page || 0;
    const total = l.total || 0;
    const per = 50;
    const from = total ? page * per + 1 : 0;
    const to = Math.min(total, (page + 1) * per);
    return `${pageHead({ title: d.title, subtitle: d.sub, actions: `<a class="btn btn-quiet" href="#/admin">${icon('arrow', 'ico-xs')} الداشبورد</a>` })}
      <div class="kpi-grid">
        ${kpi({ label: 'الإجمالي', value: nf(total), sub: 'سجل مطابق للبحث', iconName: 'receipt', tone: 'k1' })}
      </div>
      ${isMgr ? codesCard(state) : ''}
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">بحث</h2><p class="card-sub">بالاسم أو المشروع أو المدير — النتايج من السيرفر.</p></div><span class="chip-soft">${nf(from)}–${nf(to)} من ${nf(total)}</span></div>
        <label class="input-wrap search-wrap">${icon('search', 'ico input-ico')}<input type="search" data-adm-q value="${h(l.q || '')}" placeholder="دوّر…" autocomplete="off" spellcheck="false"></label>
      </section>
      <section class="card">
        ${rows.length ? `<div class="rows">${rows.map((r) => dirRow(kind, r)).join('')}</div>` : empty({ iconName: 'search', title: 'مفيش نتايج', text: 'جرّب كلمة تانية.' })}
        ${total > per ? `<div class="form-actions">
          <button class="btn btn-quiet btn-sm" type="button" data-adm-page="${page - 1}" ${page <= 0 ? 'disabled' : ''}>${icon('arrow', 'ico-xs')} السابق</button>
          <button class="btn btn-quiet btn-sm" type="button" data-adm-page="${page + 1}" ${to >= total ? 'disabled' : ''}>التالي ${icon('chevron', 'ico-xs')}</button>
        </div>` : ''}
      </section>`;
  }

  function managerDetail(state, id) {
    const d = state.adminManagerDetail;
    if (!d || !d.manager) return `<div class="card">${empty({ iconName: 'users', title: 'المدير مش موجود', text: 'ارجع للداشبورد واختار مدير تاني.', action: '<a class="btn btn-primary" href="#/admin">الداشبورد</a>' })}</div>`;
    const m = d.manager;
    const projects = d.projects || [];
    const engineers = d.engineers || [];
    const workers = d.workers || [];
    const conf = projects.reduce((a, p) => a + Number(p.confirmed_cents || 0), 0);
    const pend = projects.reduce((a, p) => a + Number(p.pending_cents || 0), 0);
    return `${pageHead({ title: m.name, subtitle: `مساحة ${m.username} — قراءة بس من هنا.`, actions: `<a class="btn btn-quiet" href="#/admin">${icon('arrow', 'ico-xs')} الداشبورد</a>` })}
      <div class="kpi-grid">
        ${kpi({ label: 'المشاريع', value: nf(projects.length), sub: 'على المساحة', iconName: 'grid', tone: 'k1' })}
        ${kpi({ label: 'المهندسين', value: nf(engineers.length), sub: `${nf(workers.length)} عامل`, iconName: 'users', tone: 'k2' })}
        ${kpi({ label: 'اتصرف (مؤكد)', value: moneyHtml(conf), sub: 'على كل المشاريع', iconName: 'receipt', tone: 'k3' })}
        ${kpi({ label: 'مستني تأكيد', value: moneyHtml(pend), sub: 'لسه مش متخصوم', iconName: 'clock', tone: 'k4' })}
      </div>
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">المشاريع</h2><p class="card-sub">الميزانية والمصروف لكل مشروع.</p></div></div>
        ${projects.length ? `<div class="rows">${projects.map((p) => `<div class="row">
          <span class="row-ico">${icon('grid', 'ico')}</span>
          <div class="row-body"><div class="row-title is-wrap">${h(p.name)}</div>
            <div class="row-meta"><span>ميزانية ${money(p.budget_cents)} ج.م</span><span class="dot"></span><span>اتصرف ${money(p.confirmed_cents)} ج.م</span><span class="dot"></span><span>${nf(p.people)} على المشروع</span></div></div>
          <div class="row-end">${Number(p.pending_cents) > 0 ? `<span class="chip-soft">مستني ${money(p.pending_cents)}</span>` : ''}</div>
        </div>`).join('')}</div>` : empty({ title: 'مفيش مشاريع' })}
      </section>
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">المهندسين</h2><p class="card-sub">كل مهندس وفريقه ومشاريعه.</p></div></div>
        ${engineers.length ? `<div class="rows">${engineers.map((e) => personRow(e.name, `${e.trade || 'من غير صنعة'} · فريقه ${nf(e.crew)}`, e.projects || [], '', 'users')).join('')}</div>` : empty({ title: 'مفيش مهندسين' })}
      </section>
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">العمال</h2><p class="card-sub">كل عامل تابع لمين وعلى أي مشروع.</p></div></div>
        ${workers.length ? `<div class="rows">${workers.map((w) => personRow(w.name, `${w.trade || 'عامل'} · مهندس: ${w.engineer || '—'}`, w.projects || [], '', 'bag')).join('')}</div>` : empty({ title: 'مفيش عمال' })}
      </section>`;
  }

  function dashboardOld(state) {
    const t = state.adminTotals || {};
    const managers = state.adminManagers || [];
    return `${pageHead({ title: 'المدراء', subtitle: 'كل مساحة لوحدها، وانت اللي بتفتح الباب.' })}
      <div class="kpi-grid">
        ${kpi({ label: 'مدراء', value: nf(t.managers), sub: `${countOf(t.engineers || 0, ['مهندس', 'مهندسين', 'مهندسين', 'مهندس'])} إجمالي`, iconName: 'users', tone: 'k1' })}
        ${kpi({ label: 'إجمالي المدفوع', value: moneyHtml(t.paid), sub: 'عند كل المدراء', iconName: 'cash', tone: 'k2' })}
        ${kpi({ label: 'مستني تأكيد', value: moneyHtml(t.pending), sub: 'في كل المساحات', iconName: 'clock', tone: 'k3' })}
      </div>
      ${codesCard(state)}
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">حسابات المدراء</h2><p class="card-sub">اضغط تعليق عشان توقف حساب، وتفعيل عشان ترجّعه.</p></div></div>
        ${managers.length ? `<div class="eng-grid">${managers.map(managerCard).join('')}</div>` : empty({ iconName: 'users', title: 'مفيش مدراء لسه', text: 'اصدر كود وابعته لأول مدير.' })}
      </section>`;
  }

  /* ---------- سجل الأمان (super admin) ---------- */
  const SEV = { high: 'خطير', medium: 'متوسط', info: 'عادي' };
  const KIND = {
    payment_deleted: 'حذف دفعة', payment_amount_edited: 'تعديل مبلغ دفعة', payment_status_changed: 'تغيير حالة دفعة',
    expense_deleted: 'حذف مصروف', expense_edited: 'تعديل مصروف',
    work_entry_deleted: 'حذف يومية', work_entry_edited: 'تعديل يومية', work_entry_status_changed: 'تغيير حالة يومية',
    project_deleted: 'حذف مشروع', budget_changed: 'تعديل ميزانية',
    account_created: 'إنشاء حساب', role_changed: 'تغيير صلاحية', account_suspended: 'إيقاف حساب',
    account_activated: 'تنشيط حساب', permission_changed: 'تغيير إذن',
    manager_code_issued: 'إصدار كود مدير', manager_code_used: 'استخدام كود مدير',
    person_deleted: 'حذف شخص', person_restored: 'استرجاع شخص', person_created: 'إضافة شخص', person_edited: 'تعديل شخص',
    expense_restored: 'استرجاع مصروف', expense_created: 'إضافة مصروف',
    payment_restored: 'استرجاع دفعة', payment_created: 'إضافة دفعة',
    project_restored: 'استرجاع مشروع', project_created: 'إنشاء مشروع', project_edited: 'تعديل مشروع',
    invoice_created: 'إضافة فاتورة', invoice_deleted: 'حذف فاتورة', invoice_restored: 'استرجاع فاتورة',
    budget_restored: 'استرجاع ميزانية',
  };
  const ROLE_AR = { super_admin: 'مسؤول التطبيق', manager: 'مدير', engineer: 'مهندس', craftsman: 'فني', laborer: 'عامل' };

  function sevPill(sev) {
    const label = SEV[sev] || sev;
    if (sev === 'high') return `<span class="pill pill-warn">${label}</span>`;
    if (sev === 'medium') return `<span class="pill">${label}</span>`;
    return `<span class="pill pill-ok">${label}</span>`;
  }

  function secChip(label, on, attrs) {
    return `<button class="chip ${on ? 'is-on' : ''}" type="button" ${attrs}>${h(label)}</button>`;
  }

  function security(state) {
    const all = state.secEvents || [];
    const sev = state.secSev || 'all';
    const kind = state.secKind || 'all';
    const rows = all.filter((e) => (sev === 'all' || e.severity === sev) && (kind === 'all' || e.kind === kind));
    const highs = all.filter((e) => e.severity === 'high').length;
    const kinds = Array.from(new Set(all.map((e) => e.kind)));
    return `${pageHead({ title: 'سجل الأمان', subtitle: 'كل حركة حساسة على البيانات، مين عملها وامتى.' })}
      <div class="kpi-grid">
        ${kpi({ label: 'إجمالي الأحداث', value: nf(all.length), sub: 'آخر ٢٠٠ حدث', iconName: 'lock', tone: 'k1' })}
        ${kpi({ label: 'أحداث خطيرة', value: nf(highs), sub: 'حذف أو تعديل مبالغ وصلاحيات', iconName: 'alert', tone: 'k3' })}
      </div>
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">فلترة</h2><p class="card-sub">بالخطورة أو بنوع الحركة.</p></div><span class="chip-soft">${nf(rows.length)} حدث</span></div>
        <div class="chips">${secChip('الكل', sev === 'all', 'data-sec-sev="all"')}${['high', 'medium', 'info'].map((s) => secChip(SEV[s], sev === s, `data-sec-sev="${s}"`)).join('')}</div>
        <div class="chips">${secChip('كل الأنواع', kind === 'all', 'data-sec-kind="all"')}${kinds.map((k) => secChip(KIND[k] || k, kind === k, `data-sec-kind="${h(k)}"`)).join('')}</div>
      </section>
      <section class="card">
        <div class="card-head"><div><h2 class="card-title">الأحداث</h2><p class="card-sub">الأحدث الأول.</p></div></div>
        ${rows.length ? `<div class="rows">${rows.map((e) => `<div class="row">
          <span class="row-ico">${icon(e.severity === 'high' ? 'alert' : (e.severity === 'medium' ? 'lock' : 'check'), 'ico')}</span>
          <div class="row-body">
            <div class="row-title is-wrap">${h((e.detail && e.detail.label) || KIND[e.kind] || e.kind)}</div>
            <div class="row-meta"><span>${h(KIND[e.kind] || e.kind)}</span><span class="dot"></span><span>${e.actor_role ? h(ROLE_AR[e.actor_role] || e.actor_role) : 'غير معروف'}</span><span class="dot"></span><span>${dateTime(e.ts)}</span></div>
          </div>
          <div class="row-end">${sevPill(e.severity)}</div>
        </div>`).join('')}</div>` : empty({ iconName: 'lock', title: 'مفيش أحداث', text: 'أي حذف أو تعديل على المبالغ أو الصلاحيات هيظهر هنا.' })}
      </section>`;
  }

  window.Admin = { dashboard, managerDetail, directory, security };
})();
