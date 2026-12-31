/* ميزان — نسخة كاملة من بيانات المساحة: JSON + CSV + صور الإثبات داخل ملف ZIP واحد.
   النطاق بيتحدد على السيرفر (RLS على الجداول وسياسة قراءة الملفات)، مش بفلترة في المتصفح. */
(function () {
  const U = window.UI;
  const { h, icon, money } = U;

  const TABLES = [
    { key: 'profiles', table: 'profiles', label: 'الأعضاء' },
    { key: 'workspaces', table: 'workspaces', label: 'المساحة' },
    { key: 'payments', table: 'payments', label: 'الدفعات' },
    { key: 'expenses', table: 'expenses', label: 'المصروفات' },
    { key: 'projects', table: 'projects', label: 'المشاريع' },
    { key: 'project_members', table: 'project_members', label: 'أعضاء المشاريع' },
    { key: 'work_entries', table: 'work_entries', label: 'اليوميات' },
    { key: 'notifications', table: 'notifications', label: 'الإشعارات' },
    { key: 'manager_codes', table: 'manager_codes', label: 'أكواد المدراء' },
    { key: 'security_events', table: 'security_events', label: 'سجل الأمان' },
  ];

  const CSV_COLS = {
    payments: ['id', 'created_at', 'engineer_id', 'amount_cents', 'method', 'status', 'note', 'project_id', 'confirmed_at', 'confirmed_amount_cents', 'revised_at', 'proof_path'],
    expenses: ['id', 'created_at', 'spent_at', 'engineer_id', 'amount_cents', 'description', 'project_id'],
    projects: ['id', 'created_at', 'name', 'budget_cents', 'archived'],
    work_entries: ['id', 'created_at', 'laborer_id', 'days', 'rate_cents', 'total_cents', 'from_date', 'to_date', 'status', 'note', 'confirmed_at', 'confirmed_total_cents'],
    profiles: ['id', 'created_at', 'name', 'username', 'role', 'trade', 'reg_no', 'phone', 'parent_id', 'workspace_id', 'suspended'],
  };

  /* ---------- ZIP (store, no compression) ---------- */
  let CRC_TABLE = null;
  function crcTable() {
    if (CRC_TABLE) return CRC_TABLE;
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    CRC_TABLE = t;
    return t;
  }
  function crc32(bytes) {
    const t = crcTable();
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = t[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function u16(n) { return [n & 0xff, (n >>> 8) & 0xff]; }
  function u32(n) { return [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]; }
  const enc = new TextEncoder();

  function zip(entries) {
    const chunks = [];
    const central = [];
    let offset = 0;
    entries.forEach((e) => {
      const nameBytes = enc.encode(e.name);
      const data = e.bytes;
      const crc = crc32(data);
      const local = new Uint8Array([].concat([0x50, 0x4b, 0x03, 0x04], u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length), u16(0), Array.from(nameBytes)));
      chunks.push(local, data);
      central.push({ nameBytes, crc, size: data.length, offset });
      offset += local.length + data.length;
    });
    const centralChunks = [];
    let centralSize = 0;
    central.forEach((c) => {
      const head = new Uint8Array([].concat([0x50, 0x4b, 0x01, 0x02], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0), u32(c.crc), u32(c.size), u32(c.size), u16(c.nameBytes.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.offset), Array.from(c.nameBytes)));
      centralChunks.push(head);
      centralSize += head.length;
    });
    const eocd = new Uint8Array([].concat([0x50, 0x4b, 0x05, 0x06], u16(0), u16(0), u16(central.length), u16(central.length), u32(centralSize), u32(offset), u16(0)));
    const all = chunks.concat(centralChunks, [eocd]);
    const total = all.reduce((s, a) => s + a.length, 0);
    const out = new Uint8Array(total);
    let p = 0;
    all.forEach((a) => { out.set(a, p); p += a.length; });
    return out;
  }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvText(rows, cols) {
    const head = cols.join(',');
    const body = rows.map((r) => cols.map((c) => csvCell(r[c])).join(',')).join('\r\n');
    return '\ufeff' + head + '\r\n' + body + '\r\n';
  }

  /* ---------- fetch ---------- */
  async function fetchTables() {
    const sb = window.SB || window.sb;
    const out = {};
    for (const t of TABLES) {
      try {
        const { data, error } = await sb.from(t.table).select('*');
        out[t.key] = error ? { error: error.message, rows: [] } : (data || []);
      } catch (e) {
        out[t.key] = { error: String(e && e.message ? e.message : e), rows: [] };
      }
    }
    return out;
  }

  async function listProofs(workspaceId) {
    const sb = window.SB || window.sb;
    if (!workspaceId) return [];
    const { data, error } = await sb.storage.from('proofs').list(String(workspaceId), { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
    if (error || !data) return [];
    return data.filter((f) => f && f.name && f.id).map((f) => ({ name: f.name, size: f.metadata && f.metadata.size ? Number(f.metadata.size) : 0, path: String(workspaceId) + '/' + f.name }));
  }

  function fmtBytes(n) {
    if (!n) return '0';
    if (n < 1024 * 1024) return Math.round(n / 1024) + ' ك.ب';
    return (n / (1024 * 1024)).toFixed(1) + ' ميجا';
  }

  /* ---------- UI ---------- */
  function settingsCard(state) {
    // النسخة الكاملة للمدير/مسؤول التطبيق بس — المهندس شايف جزء من المساحة مش كلها
    if (!state.user || (state.user.role !== 'manager' && state.user.role !== 'super_admin')) return '';
    return `<section class="card form-card">
      <div class="card-head"><div><h2 class="card-title">نسخة كاملة من البيانات</h2><p class="card-sub">ملف واحد بتنزّله وتحتفظ بيه بنفسك: كل جداول مساحتك + صور إثبات التحويل. يفتح على أي جهاز من غير ميزان.</p></div></div>
      <div class="info-rows" data-backup-info>
        <div class="info-row"><span>المحتوى</span><strong>الدفعات والمصروفات والمشاريع واليوميات والأعضاء والإشعارات + صور الإثبات (JSON وCSV وصور)</strong></div>
        <div class="info-row"><span>الحجم</span><strong data-backup-size>جاري الحساب…</strong></div>
      </div>
      <div class="form-actions">
        <button class="btn btn-primary" type="button" data-backup-run>${icon('download', 'ico-xs')} تنزيل النسخة الكاملة</button>
      </div>
      <p class="field-hint" data-backup-status>الملف بيتجهّز على الجهاز من بياناتك اللي السيرفر مسموح ليك بيها — مساحتك بس.</p>
    </section>`;
  }

  let busy = false;

  async function refreshInfo() {
    const sizeEl = document.querySelector('[data-backup-size]');
    if (!sizeEl || busy) return;
    const st = window.APP_STATE;
    const ws = st && st.user ? st.user.workspace_id : null;
    const files = await listProofs(ws);
    const bytes = files.reduce((s, f) => s + f.size, 0);
    const pays = (st && st.payments ? st.payments.length : 0);
    const exps = (st && st.expenses ? st.expenses.length : 0);
    const sizeLine = `${pays} دفعة، ${exps} مصروف، ${files.length} صورة إثبات — حوالي ${fmtBytes(bytes + 200 * 1024)}`;
    sizeEl.textContent = (window.I18N && window.I18N.lang() === 'en') ? window.I18N.tr(sizeLine) : sizeLine;
  }

  async function run() {
    if (busy) return;
    busy = true;
    const btn = document.querySelector('[data-backup-run]');
    const status = document.querySelector('[data-backup-status]');
    const say = (t) => { if (status) status.textContent = t; };
    if (btn) btn.disabled = true;
    try {
      const st = window.APP_STATE;
      const sb = window.SB || window.sb;
      const ws = st && st.user ? st.user.workspace_id : null;
      say('بنجمع الجداول…');
      const tables = await fetchTables();

      say('بنجهّز الصور…');
      const files = await listProofs(ws);
      const payById = {};
      (tables.payments || []).forEach((p) => { payById[String(p.id)] = p; });
      const proofPathToPay = {};
      (tables.payments || []).forEach((p) => { if (p.proof_path) proofPathToPay[String(p.proof_path)] = p; });

      const entries = [];
      const exportedAt = new Date().toISOString();
      const payload = {
        app: 'mizan',
        format: 'mizan-backup-1',
        exported_at: exportedAt,
        workspace_id: ws || null,
        tables: {},
      };
      TABLES.forEach((t) => {
        const rows = tables[t.key];
        payload.tables[t.key] = Array.isArray(rows) ? rows : [];
        if (Array.isArray(rows) && rows.error) payload.tables[t.key + '_error'] = rows.error;
      });
      entries.push({ name: 'data.json', bytes: enc.encode(JSON.stringify(payload, null, 2)) });

      Object.keys(CSV_COLS).forEach((k) => {
        const rows = Array.isArray(tables[k]) ? tables[k] : [];
        entries.push({ name: 'csv/' + k + '.csv', bytes: enc.encode(csvText(rows, CSV_COLS[k])) });
      });

      const readme = [
        'نسخة كاملة من بيانات مساحة ميزان',
        '================================',
        'تاريخ التصدير: ' + exportedAt,
        'معرّف المساحة: ' + (ws || '—'),
        '',
        'المحتوى:',
        '- data.json : كل الجداول كما هي في قاعدة البيانات (أرقام المبالغ بالقرش: 100 قرش = 1 جنيه).',
        '- csv/ : نفس بيانات الدفعات والمصروفات والمشاريع واليوميات والأعضاء بصيغة تفتح في Excel.',
        '- proofs/ : صور إثبات التحويل، واسم كل صورة بيبدأ برقم الدفعة اللي تخصها.',
        '',
        'المبالغ: كل المبالغ محفوظة بالقرش (amount_cents). اقسم على 100 تطلع بالجنيه.',
        'الحالات: pending = مستني تأكيد المستلم، confirmed = المستلم أكد الاستلام.',
        'الأعمدة confirmed_amount_cents / confirmed_total_cents بتحفظ آخر مبلغ أكده المستلم فعلاً.',
        '',
        'الملف ده خارج من مساحتك انت بس — مفيش أي بيانات من مساحة تانية جواه.',
      ].join('\n');
      entries.push({ name: 'README.txt', bytes: enc.encode(readme) });

      let done = 0;
      for (const f of files) {
        const pay = proofPathToPay[String(f.path)];
        const label = pay ? String(pay.id) + '-' + f.name : f.name;
        say(`بننزّل الصور… ${done + 1} من ${files.length}`);
        try {
          const { data, error } = await sb.storage.from('proofs').download(f.path);
          if (error || !data) { done++; continue; }
          const buf = new Uint8Array(await data.arrayBuffer());
          entries.push({ name: 'proofs/' + label, bytes: buf });
        } catch (e) { /* ملف مش مقروء — منكمّل */ }
        done++;
        if (done % 5 === 0) await new Promise((r) => setTimeout(r, 0));
      }

      say('بنضغط الملف…');
      const zipBytes = zip(entries);
      const blob = new Blob([zipBytes], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = exportedAt.slice(0, 10);
      a.href = url;
      a.download = 'mizan-backup-' + stamp + '.zip';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(url); if (a.parentNode) a.remove(); }, 2000);
      say(`تم — الملف فيه ${entries.length} ملف (${files.length} صورة) وحجمه ${fmtBytes(zipBytes.length)}.`);
      window.__lastBackup = {
        entries: entries.map((e) => ({ name: e.name, size: e.bytes.length })),
        bytes: zipBytes.length,
        payload: payload,
        csvPayments: new TextDecoder().decode(entries.find((e) => e.name === 'csv/payments.csv').bytes),
        proofFiles: files.length,
        zip: zipBytes,
      };
    } catch (e) {
      say('حصل خطأ أثناء التجهيز: ' + (e && e.message ? e.message : 'حاول تاني'));
    } finally {
      busy = false;
      if (btn) btn.disabled = false;
    }
  }

  function bind() {
    const btn = document.querySelector('[data-backup-run]');
    if (btn) btn.addEventListener('click', run);
    if (document.querySelector('[data-backup-info]')) refreshInfo();
  }

  window.BACKUP = { settingsCard, bind, run, refreshInfo, zip, csvText, _tables: TABLES };
})();
