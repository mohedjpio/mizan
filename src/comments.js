/* ميزان — تعليقات على الدفعة: مدير والمستلم بيتكلموا على الدفعة نفسها.
   القراءة والكتابة محكومة بـRLS: اللي يشوف الدفعة يشوف تعليقاتها، ومحدش يمسح غير تعليقه. */
(function () {
  const U = window.UI;
  const { h, icon, dateTime } = U;
  const cache = {};

  function card(paymentId) {
    return `<section class="card comments" data-comments="${paymentId}">
      <div class="card-head"><div><h2 class="card-title">تعليقات على الدفعة</h2><p class="card-sub">أي سؤال أو توضيح يخص الدفعة دي — بدل ما يتوه في واتساب.</p></div><span class="chip-soft" data-comments-count>…</span></div>
      <div class="comment-list" data-comment-list><p class="field-hint">بنجيب التعليقات…</p></div>
      <form class="comment-form" data-comment-form>
        <textarea name="body" rows="2" maxlength="2000" placeholder="اكتب تعليق…" required></textarea>
        <button class="btn btn-primary" type="submit">${icon('check', 'ico-xs')} إرسال</button>
      </form>
      <p class="field-hint">نص عادي بس — مفيش مرفقات، ومحدش يمسح تعليق حد تاني.</p>
    </section>`;
  }

  function nameOf(state, c) {
    if (c.author_name) return c.author_name;
    if (state && state.user && String(state.user.id) === String(c.author_id)) return state.user.name || 'أنا';
    const ppl = [].concat(state && state.engineers || [], state && state.laborers || []);
    const hit = ppl.find((p) => String(p.id) === String(c.author_id));
    return hit ? hit.name : 'طرف تاني';
  }

  function rows(state, list) {
    if (!list.length) return '<p class="field-hint">مفيش تعليقات لسه — اكتب أول واحد.</p>';
    return list.map((c) => {
      const mine = state && state.user && String(state.user.id) === String(c.author_id);
      return `<div class="comment${mine ? ' is-mine' : ''}">
        <div class="comment-head"><b>${h(nameOf(state, c))}</b><span>${dateTime(c.created_at)}</span>${mine ? `<button class="comment-del" type="button" data-comment-del="${c.id}" aria-label="حذف">${icon('bag', 'ico-xs')}</button>` : ''}</div>
        <p class="comment-body">${h(c.body)}</p>
      </div>`;
    }).join('');
  }

  async function fetchList(paymentId) {
    const sb = window.SB || window.sb;
    const { data, error } = await sb.from('payment_comments')
      .select('id,payment_id,author_id,author_name,body,created_at')
      .eq('payment_id', paymentId)
      .order('created_at', { ascending: true });
    if (error) return { error: error.message, list: [] };
    return { list: data || [] };
  }

  async function paint(state, paymentId) {
    const box = document.querySelector('[data-comments="' + paymentId + '"]');
    if (!box) return;
    const listEl = box.querySelector('[data-comment-list]');
    const countEl = box.querySelector('[data-comments-count]');
    const res = await fetchList(paymentId);
    cache[paymentId] = res.list;
    if (res.error) { listEl.innerHTML = '<p class="field-hint">مش عارف يجيب التعليقات: ' + h(res.error) + '</p>'; return; }
    listEl.innerHTML = rows(state, res.list);
    if (countEl) countEl.textContent = res.list.length ? res.list.length + ' تعليق' : 'مفيش تعليقات';
  }

  function bind(state, rerender) {
    document.querySelectorAll('[data-comments]').forEach((box) => {
      const paymentId = box.getAttribute('data-comments');
      paint(state, paymentId);

      const form = box.querySelector('[data-comment-form]');
      if (form && !form.dataset.bound) {
        form.dataset.bound = '1';
        form.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const fd = new FormData(form);
          const body = String(fd.get('body') || '').trim();
          if (!body) return;
          const btn = form.querySelector('button[type="submit"]');
          btn.disabled = true;
          const sb = window.SB || window.sb;
          const { error } = await sb.from('payment_comments').insert({
            payment_id: Number(paymentId),
            author_id: state.user.id,
            author_name: state.user.name || '',
            body,
          });
          btn.disabled = false;
          if (error) { alert('مش عارف يبعت التعليق: ' + error.message); return; }
          form.reset();
          await paint(state, paymentId);
        });
      }

      box.querySelectorAll('[data-comment-del]').forEach((b) => {
        if (b.dataset.bound) return;
        b.dataset.bound = '1';
        b.addEventListener('click', async () => {
          const id = b.getAttribute('data-comment-del');
          const sb = window.SB || window.sb;
          const { error } = await sb.from('payment_comments').delete().eq('id', id);
          if (error) { alert('مش عارف يمسح التعليق: ' + error.message); return; }
          await paint(state, paymentId);
        });
      });
    });
  }

  window.COMMENTS = { card, bind, paint };
})();
