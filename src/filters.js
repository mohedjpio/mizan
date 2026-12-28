/* ميزان — search + date range filtering.
   Deliberately pure functions over in-memory arrays so the same shapes can later run
   on the server (manager_data paged RPC) without touching the screens. */
(function () {
  function norm(v) { return (v === null || v === undefined ? '' : String(v)).toLowerCase().trim(); }

  function dayStart(d) { return new Date(d + 'T00:00:00').getTime(); }
  function dayEnd(d) { return new Date(d + 'T23:59:59.999').getTime(); }

  function inRange(iso, from, to) {
    if (!from && !to) return true;
    const t = new Date(iso).getTime();
    if (isNaN(t)) return true;
    if (from && !isNaN(dayStart(from)) && t < dayStart(from)) return false;
    if (to && !isNaN(dayEnd(to)) && t > dayEnd(to)) return false;
    return true;
  }

  function hit(q, fields) {
    const s = norm(q);
    if (!s) return true;
    for (let i = 0; i < fields.length; i++) {
      const f = fields[i];
      if (f === null || f === undefined || f === '') continue;
      if (norm(f).indexOf(s) !== -1) return true;
    }
    return false;
  }

  const METHODS = { cash: 'كاش', wallet: 'محفظة', instapay: 'إنستاباي' };

  function payments(list, f) {
    f = f || {};
    return (list || []).filter((p) => {
      if (f.status && f.status !== 'all' && p.status !== f.status) return false;
      if (f.method && f.method !== 'all' && p.method !== f.method) return false;
      if (f.trade && f.trade !== 'all' && (p.engineer_trade || '') !== f.trade) return false;
      if (!inRange(p.created_at, f.from, f.to)) return false;
      return hit(f.q, [
        p.engineer_name, p.engineer_trade, p.note, METHODS[p.method] || p.method,
        (p.amount_cents / 100).toFixed(2), (p.amount_cents / 100).toString(),
      ]);
    });
  }

  function expenses(list, f) {
    f = f || {};
    return (list || []).filter((e) => {
      if (!inRange(e.spent_at, f.from, f.to)) return false;
      return hit(f.q, [e.description, e.engineer_name, (e.amount_cents / 100).toFixed(2), (e.amount_cents / 100).toString()]);
    });
  }

  function active(f) {
    if (!f) return false;
    return !!(f.q || f.from || f.to || (f.status && f.status !== 'all') || (f.method && f.method !== 'all') || (f.trade && f.trade !== 'all'));
  }

  function rangeText(f) {
    if (!f || (!f.from && !f.to)) return '';
    const a = f.from ? f.from.split('-').reverse().join('/') : '…';
    const b = f.to ? f.to.split('-').reverse().join('/') : '…';
    return a + ' — ' + b;
  }

  window.FILTERS = { payments, expenses, inRange, active, rangeText, METHODS };
})();
