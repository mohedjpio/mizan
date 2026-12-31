/* ميزان — CSV export (UTF-8 + BOM so Arabic opens correctly in Excel) */
(function () {
  // العناوين والحالات بتتبع لغة الواجهة (CSV بالإنجليزي لما اللغة إنجليزي)
  const T = (s) => (window.I18N ? window.I18N.tr(s) : s);
  const METHODS = () => ({ cash: T('كاش'), wallet: T('محفظة'), instapay: T('إنستاباي') });
  const STATUS = () => ({ pending: T('مستني تأكيد'), confirmed: T('مؤكد') });

  function cell(v) {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function stamp(d) {
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes());
  }

  function dateOf(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  function timeOf(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function moneyOf(cents) { return (Number(cents || 0) / 100).toFixed(2); }

  function download(rows, filename) {
    const body = rows.map((r) => r.map(cell).join(',')).join('\r\n');
    const blob = new Blob(['\ufeff' + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); if (a.parentNode) a.remove(); }, 1500);
  }

  function payments(list, scope, floatMap) {
    const fl = floatMap || {};
    const rows = [['التاريخ', 'الوقت', 'الاسم', 'الصنعة', 'المشروع', 'المبلغ (ج.م)', 'طريقة الدفع', 'الحالة', 'ملاحظة', 'تاريخ التأكيد', 'في اليد (مؤكد)', 'مستني داخل', 'مستني خارج'].map(T)];
    const M = METHODS();
    const S = STATUS();
    list.forEach((p) => {
      rows.push([
        dateOf(p.created_at), timeOf(p.created_at), p.engineer_name || '', p.engineer_trade || '', p.project_name || '', moneyOf(p.amount_cents),
        M[p.method] || p.method || '', S[p.status] || p.status || '', p.note || '',
        p.confirmed_at ? dateOf(p.confirmed_at) : '',
        fl[p.engineer_id] === undefined ? '' : moneyOf(typeof fl[p.engineer_id] === 'number' ? fl[p.engineer_id] : fl[p.engineer_id].inHand),
        fl[p.engineer_id] === undefined || typeof fl[p.engineer_id] === 'number' ? '' : moneyOf(fl[p.engineer_id].pendingIn || 0),
        fl[p.engineer_id] === undefined || typeof fl[p.engineer_id] === 'number' ? '' : moneyOf(fl[p.engineer_id].pendingOut || 0),
      ]);
    });
    const total = list.reduce((s, p) => s + Number(p.amount_cents || 0), 0);
    rows.push(['', '', '', '', T('الإجمالي'), moneyOf(total), '', '', '', '', '', '', '']);
    download(rows, 'mizan-payments-' + (scope || 'all') + '-' + stamp(new Date()) + '.csv');
    return list.length;
  }

  function expenses(list, scope) {
    const rows = [['التاريخ', 'الاسم', 'الصنعة', 'المشروع', 'المبلغ (ج.م)', 'الوصف'].map(T)];
    list.forEach((e) => {
      rows.push([dateOf(e.spent_at), e.engineer_name || '', e.engineer_trade || '', e.project_name || '', moneyOf(e.amount_cents), e.description || '']);
    });
    const total = list.reduce((s, e) => s + Number(e.amount_cents || 0), 0);
    rows.push(['', T('الإجمالي'), '', '', moneyOf(total), '']);
    download(rows, 'mizan-expenses-' + (scope || 'all') + '-' + stamp(new Date()) + '.csv');
    return list.length;
  }

  window.EXPORT = { payments, expenses, moneyOf, dateOf, timeOf };
})();
