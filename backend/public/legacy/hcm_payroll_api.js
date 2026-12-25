/*
 * hcm_payroll_api.js
 * Adapter payroll HCM -> ERP HRD API.
 * Tidak mengubah markup, form, menu, atau workflow HCM.
 */
(function () {
  let live = false;
  let busy = false;
  let periodsByName = {};
  let itemsByPeriod = {};
  let batchesByPeriod = {};
  let adjustmentEmployees = [];

  const send = (method, path, body) =>
    window.api(path, body === undefined ? { method } : { method, body });

  const escPath = (v) => encodeURIComponent(String(v));

  function periodName(p) {
    return p && (p.name || p.period) || '';
  }

  function employeeCode(item) {
    return item && item.employee && item.employee.code
      ? String(item.employee.code) : '';
  }

  function localEmployee(code) {
    return state.employees.find(e => String(e.id) === String(code));
  }

  function localPeriod(name) {
    return state.periods.find(p => periodName(p) === name);
  }

  function localEmployeeId(item) {
    const e = localEmployee(employeeCode(item));
    return e ? String(e.id) : null;
  }

  function toastError(e) {
    toast(e && e.message ? e.message : 'Gagal memproses payroll ke server.');
  }

  function formatComponentAmount(c) {
    if (!c) return '—';
    if (c.calc === 'Gaji Pokok') return 'Sesuai kontrak';
    if (c.calc === 'Manual') return 'Input manual';
    const num = Number(c.value || 0);
    if (c.calc === 'Persen') return `${num}%`;
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(num);
  }

  async function refreshPayroll() {
    const data = await send('GET', '/api/salary');
    if (!data || !Array.isArray(data.periods) || !Array.isArray(data.items)) {
      throw new Error('Respons /api/salary tidak sesuai kontrak.');
    }

    if (Array.isArray(data.components)) {
      state.components = data.components.map(c => ({
        id: c.id,
        name: c.name,
        type: c.type,
        calc: c.calc,
        value: Number(c.value || 0),
        amount: formatComponentAmount(c),
        taxable: c.taxable || '—',
        employee_count: Number(c.employee_count ?? 0),
        employee_ids: Array.isArray(c.employee_ids) ? c.employee_ids : [],
        status: c.status || 'Aktif'
      }));
    }
    window.__salaryActiveEmployees = Array.isArray(data.active_employees) ? data.active_employees : [];

    periodsByName = {};
    itemsByPeriod = {};
    batchesByPeriod = {};

    data.periods.forEach(p => {
      periodsByName[p.name] = p;
    });

    // Ambil rincian untuk setiap periode dari endpoint salary yang sama.
    for (const p of data.periods) {
      const detail = await send('GET', '/api/salary?period=' + escPath(p.id));
      itemsByPeriod[p.name] = Array.isArray(detail.items) ? detail.items : [];

      // Endpoint index tidak memuat relasi payment.
      // Ambil detail slip agar tanggal dan referensi pembayaran akurat.
      await Promise.all(itemsByPeriod[p.name].map(async item => {
        const slip = await send('GET', `/api/payroll-items/${item.id}`);
        if (slip && slip.id) Object.assign(item, slip);
      }));
    }

    const adjustmentData = await send('GET', '/api/salary-adjustments');
    if (!adjustmentData || !Array.isArray(adjustmentData.requests)) {
      throw new Error('Respons /api/salary-adjustments tidak sesuai kontrak.');
    }
    adjustmentEmployees = Array.isArray(adjustmentData.employees) ? adjustmentData.employees : [];
    state.adjustments = adjustmentData.requests.map(row => ({
      id: row.code,
      pk: row.id,
      emp: row.employee && row.employee.code ? row.employee.code : '',
      period: row.period && row.period.name ? row.period.name : '',
      component: row.component,
      amount: Number(row.amount || 0),
      reason: row.reason,
      status: row.status,
      canDecide: !!row.can_decide,
      pendingLabel: row.pending_label || null
    }));

    const batches = await send('GET', '/api/payroll-batches');
    (Array.isArray(batches) ? batches : []).forEach(b => {
      const name = b.period && b.period.name;
      if (name) batchesByPeriod[name] = b;
    });

    for (const p of data.periods) {
      const name = p.name;
      const batch = batchesByPeriod[name];
      const items = itemsByPeriod[name] || [];
      const rows = {};
      const paid = {};

      items.forEach(item => {
        const id = localEmployeeId(item);
        if (!id) return;

        rows[id] = {
          net: Number(item.net || 0),
          gross: Number(item.gross || 0),
          deduction: Number(item.deduction || 0),
          employee_id: item.employee_id,
          payroll_item_id: item.id
        };

        if (item.payment_status === 'Dibayar') {
          const payment = item.payment || {};
          paid[id] = {
            date: payment.paid_on || '',
            ref: payment.reference || ''
          };
        }
      });

      if (batch) {
        state.batches[name] = {
          ...(state.batches[name] || {}),
          pk: batch.id,
          periodName: name,
          status: batch.status,
          journal: batch.posting_status,
          approvalProgress: Array.isArray(batch.approval_progress) ? batch.approval_progress : [],
          pendingApproval: batch.pending_approval || null,
          canDecide: batch.can_decide === true,
          rows,
          paid,
          allocation: []
        };
      } else {
        delete state.batches[name];
      }

      const lp = localPeriod(name);
      if (lp) {
        lp.status = p.status;
        lp.payDate = p.pay_date;
      } else {
        // periode baru dari server (mis. hasil Tambah Periode) belum ada di data lokal
        state.periods.unshift({ period: name, payDate: p.pay_date, status: p.status });
      }
    }

    live = true;
    window.__payrollItemsByPeriod = itemsByPeriod;
    window.__payrollLive = true;
    console.info('[hcm_payroll_api] payroll dimuat:', data.periods.length, 'periode');
    return data;
  }

  async function reloadAndRender(message) {
    await refreshPayroll();
    render();
    if (message) done(message);
  }

  async function run(work, message) {
    if (busy) return;
    busy = true;
    try {
      await work();
      await reloadAndRender(message);
    } catch (e) {
      toastError(e);
    } finally {
      busy = false;
    }
  }

  function currentPeriod() {
    const p = periodsByName[payPeriod];
    if (!p) throw new Error('Periode ' + payPeriod + ' belum tersedia di server.');
    return p;
  }

  // Periode demo HCM bisa belum ada di server; buat otomatis dari namanya
  // (contoh 'Desember 2026') lalu pakai data server yang baru.
  const MONTH_NAMES = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  async function ensureServerPeriod() {
    let p = periodsByName[payPeriod];
    if (p) return p;
    const lp = localPeriod(payPeriod);
    const parts = String(payPeriod).trim().split(/\s+/);
    const month = MONTH_NAMES.indexOf(parts[0]) + 1;
    const year = Number(parts[1] || String((lp && lp.payDate) || '').slice(0, 4));
    if (!month || !year) throw new Error('Nama periode ' + payPeriod + ' tidak dikenali.');
    const payDate = lp && /^\d{4}-\d{2}-\d{2}$/.test(lp.payDate || '')
      ? lp.payDate
      : year + '-' + String(month).padStart(2, '0') + '-26';
    try {
      await send('POST', '/api/payroll-periods', { year, month, pay_date: payDate });
      toast('Periode ' + payPeriod + ' dibuat otomatis di server.');
    } catch (e) {
      // 422 'Periode tersebut sudah ada.' -> lanjut pakai periode yang ada.
      if (!(e && e.data && /sudah ada/i.test(String(e.data.message || '')))) throw e;
    }
    await refreshPayroll();
    p = periodsByName[payPeriod];
    if (!p) throw new Error('Periode ' + payPeriod + ' gagal dibuat di server.');
    return p;
  }

  // Tetap gunakan modal proses payroll asli dari HCM.
  // Konfirmasi modal memanggil createBatch(); bagian ini mengalihkan penyimpanan.
  const previousCreateBatch = createBatch;
  createBatch = function () {
    if (!live) return previousCreateBatch();

    return run(async () => {
      const p = await ensureServerPeriod();
      // Backend membutuhkan status Dihitung sebelum snapshot.
      if (p.status === 'Draft') {
        await send('POST', `/api/payroll-periods/${p.id}/calculate`);
      }
      await send('POST', `/api/payroll-periods/${p.id}/batch`);
    }, 'Snapshot payroll berhasil dibuat.');
  };

  // Penyesuaian gaji tetap memakai form HCM, tetapi penyimpanan dan approval di backend.
  const previousOpenForm = openForm;
  openForm = function (kind, prefill) {
    if (kind !== 'adjustment' || !live) return previousOpenForm.apply(this, arguments);
    prefill = prefill || {};
    const body = `<div class="formgrid">
      ${fld('Karyawan', `<select class="select" name="emp">${empOptions(prefill.emp || 'EMP-001')}</select>`)}
      ${fld('Komponen', txt('component', '', 'text', 'required'))}
      ${fld('Nominal (Rp, negatif untuk potongan)', txt('amount', 500000, 'number', 'step="1000" required'))}
      ${fld('Alasan', `<textarea class="textarea" name="reason" required></textarea>`, true)}
    </div>`;
    return formModal('Tambah Penyesuaian Gaji', body, 'Simpan', d => {
      const period = periodsByName[payPeriod];
      const employee = adjustmentEmployees.find(e => String(e.code) === String(d.emp));
      if (!period) return toast('Periode payroll belum tersedia di server.');
      if (!employee) return toast('Karyawan belum terpetakan ke backend.');
      if (!d.component.trim() || !d.reason.trim() || !Number(d.amount)) return toast('Komponen, nominal, dan alasan wajib diisi.');
      return run(() => send('POST', '/api/salary-adjustments', {
        employee_id: Number(employee.id), payroll_period_id: Number(period.id),
        component: d.component.trim(), amount: Number(d.amount), reason: d.reason.trim()
      }), 'Penyesuaian gaji tersimpan dan masuk alur approval.');
    });
  };

  const previousDecide = decide;
  decide = function (kind, id, status) {
    if (kind !== 'adjustment' || !live) return previousDecide.apply(this, arguments);
    const row = state.adjustments.find(a => String(a.id) === String(id));
    if (!row || row.status !== 'Menunggu' || !row.pk) return toast('Penyesuaian belum tersinkron atau sudah diproses.');
    if (state.batches && state.batches[row.period || payPeriod]) return toast('Periode payroll sudah memiliki snapshot.');
    return run(
      () => send('PUT', `/api/salary-adjustments/${row.pk}/decision`, { status }),
      'Keputusan penyesuaian gaji dikirim ke backend.'
    );
  };

  const previousAct = act;
  act = function (action) {
    if (!live || typeof action !== 'string' || !action.startsWith('hcm:')) {
      return previousAct(action);
    }

    const [, cmd, id] = action.split(':');
    const batch = state.batches[payPeriod];

    if (cmd === 'approvepay') {
      const target = id
        ? Object.values(state.batches || {}).find(
            item => String(item.pk) === String(id)
          )
        : batch;

      if (
        !target ||
        target.status !== 'Direview' ||
        !target.pk ||
        target.canDecide !== true
      ) {
        return toast('Batch ini belum menunggu persetujuan Anda.');
      }

      const targetPeriod = target.periodName || payPeriod;
      const total = Object.values(target.rows || {}).reduce(
        (sum, row) => sum + Number(row.net || 0),
        0
      );

      return formModal(
        'Approval Payroll',
        `<p>Periode ${esc(targetPeriod)} · Tahap ${esc(target.pendingApproval || 'Persetujuan')} · ${FMT(total)} netto.</p>${fld('Konfirmasi review', '<input type="checkbox" required>')}`,
        'Setujui',
        () => run(
          () => send('PUT', `/api/payroll-batches/${target.pk}/decision`, { approve: true }),
          'Persetujuan payroll berhasil dicatat.'
        )
      );
    }

    if (cmd === 'postpay') {
      if (!batch || !batch.pk || batch.status !== 'Disetujui') {
        return toast('Batch belum disetujui seluruh tahap.');
      }

      return run(
        () => send('POST', `/api/payroll-batches/${batch.pk}/post-mock`),
        'Posting Accounting disimulasikan. Tidak ada jurnal nyata.'
      );
    }

    if (cmd === 'pay') {
      const row = batch && batch.rows && batch.rows[id];
      if (!batch || !row || batch.journal !== 'POSTED (MOCK)' || batch.paid[id]) return;

      return formModal(
        'Konfirmasi Pembayaran Manual',
        `<div class="formgrid">${info('Karyawan', esc(emp(id).name))}${info('Netto', FMT(row.net))}${fld('Tanggal pembayaran', txt('date', TODAY, 'date', 'required'))}${fld('Referensi transaksi', txt('ref', '', 'text', 'required'))}</div><p class="notice warning">Pencatatan pembayaran manual. Tidak mengirim uang.</p>`,
        'Konfirmasi',
        d => {
          if (!d.ref.trim()) return toast('Referensi wajib.');
          return run(
            () => send('POST', `/api/payroll-periods/${currentPeriod().id}/payments`, {
              employee_ids: [Number(row.employee_id)],
              paid_on: d.date,
              reference: d.ref.trim()
            }),
            'Pembayaran karyawan tercatat.'
          );
        }
      );
    }

    return previousAct(action);
  };

  const previousInit = init;
  init = function () {
    const result = previousInit.apply(this, arguments);
    refreshPayroll()
      .then(() => render())
      .catch(e => {
        console.warn('[hcm_payroll_api] gagal memuat payroll:', e && e.message);
        toast('Payroll memakai data lokal sementara: ' + (e && e.message || 'API gagal.'));
      });
    return result;
  };

  window.hcmReloadPayroll = () => refreshPayroll().then(() => render());
})();
