/*
 * Recruitment CMS adapter.
 * Menjaga alur HCM; data lowongan disimpan melalui API.
 */
(function () {
  const endpoint = '/api/recruitment-vacancies';
  let loading = false;

  const send = (method, body, id) =>
    window.api(endpoint + (id ? '/' + encodeURIComponent(id) : ''),
      body === undefined ? { method } : { method, body });

  function mergeVacancies(rows) {
    if (!Array.isArray(rows) || !Array.isArray(state.vacancies)) return;

    const byCode = new Map(state.vacancies.map(v => [String(v.code), v]));
    rows.forEach(v => byCode.set(String(v.code), {
      ...byCode.get(String(v.code)),
      ...v
    }));

    state.vacancies = Array.from(byCode.values())
      .sort((a, b) => String(b.code).localeCompare(String(a.code)));
  }

  async function refreshVacancies() {
    if (loading) return;
    loading = true;
    try {
      const rows = await send('GET');
      if (!Array.isArray(rows)) throw new Error('Respons daftar lowongan tidak valid.');
      mergeVacancies(rows);
    } finally {
      loading = false;
    }
  }

  function cmsFields(v = {}) {
    const area = (name, label, value, required = false) =>
      fld(label,
        `<textarea class="textarea" name="${name}" ${required ? 'required' : ''}>${esc(value || '')}</textarea>`,
        true);

    const departments = state.departments.map(d => d.name).filter(Boolean);
    const departmentSelect = `<select class="select" name="dept" required><option value="">Pilih departemen</option>${departments.map(name => `<option value="${esc(name)}" ${name === v.dept ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>`;
    return `
      <div class="vacancy-form-sections">
        <fieldset class="employee-form-section"><legend>Kebutuhan Tim</legend><div class="formgrid">
          ${fld('Judul Lowongan *', txt('title', v.title || '', 'text', 'required maxlength="255"'))}
          ${fld('Departemen *', departmentSelect)}
          ${fld('Tipe *', sel('type', ['Full-time', 'Kontrak', 'Magang'], v.type || 'Full-time'))}
          ${fld('Lokasi *', txt('location', v.location || '', 'text', 'required maxlength="255"'))}
        </div></fieldset>
        <fieldset class="employee-form-section"><legend>Time Schedule</legend><div class="formgrid">
          ${fld('Tanggal Ditutup *', txt('closing', v.closing || '', 'date', 'required'))}
          ${fld('Status *', sel('status', ['Dibuka', 'Ditutup'], v.status || 'Dibuka'))}
        </div></fieldset>
        <fieldset class="employee-form-section"><legend>Deskripsi &amp; Persyaratan</legend><div class="formgrid">
          ${area('summary', 'Ringkasan Lowongan', v.summary)}
          ${area('description', 'Deskripsi Pekerjaan *', v.description, true)}
          ${area('requirements', 'Persyaratan', v.requirements)}
          ${area('benefits', 'Benefit dan Fasilitas', v.benefits)}
        </div></fieldset>
      </div>
`;
  }

  function openCmsForm(v = null) {
    const editing = !!v;
    formModal(
      editing ? 'Ubah Lowongan' : 'Buat Lowongan',
      cmsFields(v || {}),
      editing ? 'Simpan Perubahan' : 'Publikasikan',
      async data => {
        if (!data.title?.trim() || !data.dept?.trim() || !data.location?.trim() || !data.closing || !data.description?.trim()) {
          toast('Lengkapi semua kolom bertanda * sebelum menyimpan.');
          return;
        }
        if (data.closing < new Date().toISOString().slice(0, 10)) {
          toast('Tanggal ditutup tidak boleh sebelum hari ini.');
          return;
        }
        try {
          const result = editing
            ? await send('PUT', data, v.id)
            : await send('POST', data);

          mergeVacancies([result]);
          closeModal();
          if (typeof render === 'function') render();
          toast(editing ? 'Konten lowongan berhasil diperbarui.' :
            'Lowongan ' + data.title + ' berhasil disimpan.');
        } catch (error) {
          toast(error?.message || 'Gagal menyimpan konten lowongan.');
        }
      }
    );
  }

  const originalOpenForm = window.openForm;
  window.openForm = function (kind, prefill) {
    if (kind !== 'vacancy') {
      return originalOpenForm.apply(this, arguments);
    }
    openCmsForm();
  };

  const originalOpenDetail = window.openDetail;
  window.openDetail = function (type, id) {
    if (type !== 'vacancy') {
      return originalOpenDetail.apply(this, arguments);
    }

    const v = state.vacancies.find(x => String(x.code) === String(id) || String(x.id) === String(id));
    if (!v) return toast('Lowongan tidak ditemukan.');

    const apps = state.applicants.filter(a => a.vacancy === v.code)
      .sort((a, b) => String(b.applied_at || b.applied || '').localeCompare(String(a.applied_at || a.applied || '')))
      .slice(0, 5);
    const detail = (label, value) => `<div class="vacancy-detail-item"><span>${label}</span><strong>${value}</strong></div>`;
    const date = a => {
      const value = a.applied_at || a.applied;
      if (!value) return '—';
      const parsed = new Date(value);
      return Number.isNaN(parsed.getTime()) ? fmtDate(a.applied) : parsed.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    };
    const time = a => {
      if (!a.applied_at) return '—';
      const parsed = new Date(a.applied_at);
      return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false });
    };
    const content = `<div class="vacancy-detail-body">
      <div class="vacancy-detail-summary">
        <div><small>${esc(v.code)}</small><strong>${esc(v.title)}</strong></div>
        ${badge(v.status)}
      </div>
      <div class="vacancy-detail-grid">
        ${detail('Departemen', esc(v.dept))}${detail('Tipe Pekerjaan', esc(v.type))}
        ${detail('Lokasi', esc(v.location))}${detail('Total Pelamar', NUM(v.applicants))}
        ${detail('Tanggal Dibuka', fmtDate(v.opened))}${detail('Tanggal Ditutup', fmtDate(v.closing))}
      </div>
      <div class="vacancy-candidates-head"><div><h3>Kandidat Terkait</h3><p>Lima lamaran terbaru untuk lowongan ini.</p></div><button type="button" class="vacancy-candidates-link" id="vacancyApplicantsLink" title="Lihat semua pelamar" aria-label="Lihat semua pelamar">${icon('arrow-right')}</button></div>
      ${apps.length ? table(['Nama', 'Tanggal', 'Jam'], apps.map(a => [esc(a.name), date(a), time(a)])) : '<div class="vacancy-candidates-empty">Belum ada pelamar terdata.</div>'}
    </div>`;

    const footer = v.id
      ? `<button class="btn ${v.status === 'Dibuka' ? 'danger' : 'primary'}" id="cmsToggleVacancy">${v.status === 'Dibuka' ? 'Tutup Paksa' : 'Buka Lowongan'}</button><button class="btn" id="cmsEditVacancy">${icon('edit')} Edit</button>`
      : '';

    modal('Detail Lowongan', content, footer);
    const dialog = document.querySelector('#modalRoot .modal');
    dialog?.classList.add('employee-create-modal', 'vacancy-detail-modal');
    const titleWrap = dialog?.querySelector('.modal-title-wrap');
    titleWrap?.insertAdjacentHTML('afterbegin', `<span class="modal-title-icon">${icon('briefcase')}</span>`);
    dialog?.querySelector('.modal-foot [data-mclose]')?.remove();
    const applicantsLink = document.getElementById('vacancyApplicantsLink');
    if (applicantsLink) applicantsLink.onclick = () => { closeModal(); go('applicants'); };

    const editButton = document.getElementById('cmsEditVacancy');
    if (editButton) editButton.onclick = () => openCmsForm(v);
    const toggleButton = document.getElementById('cmsToggleVacancy');
    if (toggleButton) toggleButton.onclick = () => {
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const closingExpired = v.status !== 'Dibuka' && String(v.closing || '') < today;
      const nextStatus = v.status === 'Dibuka' ? 'Ditutup' : 'Dibuka';
      modal(nextStatus === 'Ditutup' ? 'Konfirmasi Tutup Lowongan' : 'Konfirmasi Buka Lowongan',
        `<div class="vacancy-confirm-body"><div class="vacancy-confirm-banner ${nextStatus === 'Ditutup' ? 'is-closing' : 'is-opening'}"><span>${icon(nextStatus === 'Ditutup' ? 'alert' : 'briefcase')}</span><div><strong>${nextStatus === 'Ditutup' ? 'Tutup lowongan sekarang?' : 'Buka kembali lowongan?'}</strong><p>${nextStatus === 'Ditutup' ? 'Lowongan tidak lagi menerima lamaran baru setelah ditutup.' : 'Pelamar dapat melihat lowongan dan mengirim lamaran setelah dibuka.'}</p></div></div><div class="vacancy-confirm-job"><small>${esc(v.code)}</small><strong>${esc(v.title)}</strong><span>${esc(v.dept)} · ${esc(v.type)}</span></div>${closingExpired ? `<label class="field vacancy-reopen-date">Tanggal penutupan baru *<input class="input" id="vacancyReopenClosing" type="text" inputmode="numeric" placeholder="dd/mm/yyyy" maxlength="10" autocomplete="off" required></label><p class="vacancy-confirm-note">Tanggal penutupan sebelumnya sudah lewat. Tentukan tanggal baru agar lowongan tampil di portal pelamar.</p>` : ''}</div>`,
        `<button class="btn ${nextStatus === 'Ditutup' ? 'danger' : 'primary'}" id="confirmVacancyStatus">${nextStatus === 'Ditutup' ? 'Tutup Lowongan' : 'Buka Lowongan'}</button>`);
      const confirmDialog = document.querySelector('#modalRoot .modal');
      confirmDialog?.classList.add('vacancy-confirm-modal');
      confirmDialog?.querySelector('.modal-foot [data-mclose]')?.remove();
      const confirmButton = document.getElementById('confirmVacancyStatus');
      if (confirmButton) confirmButton.onclick = async () => {
        const closingInput = document.getElementById('vacancyReopenClosing');
        if (closingInput && !closingInput.reportValidity()) return;
        let newClosing = null;
        if (closingInput) {
          const match = closingInput.value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
          if (!match) { closingInput.setCustomValidity('Gunakan format tanggal dd/mm/yyyy.'); closingInput.reportValidity(); return; }
          const [, day, month, year] = match;
          const parsed = new Date(Number(year), Number(month) - 1, Number(day));
          const now = new Date(); now.setHours(0, 0, 0, 0);
          if (parsed.getFullYear() !== Number(year) || parsed.getMonth() !== Number(month) - 1 || parsed.getDate() !== Number(day) || parsed < now) {
            closingInput.setCustomValidity('Masukkan tanggal yang valid dan tidak sebelum hari ini.'); closingInput.reportValidity(); return;
          }
          newClosing = `${year}-${month}-${day}`;
        }
        confirmButton.disabled = true;
        try {
          const result = await send('PUT', { status: nextStatus, ...(newClosing ? { closing: newClosing } : {}) }, v.id);
          mergeVacancies([result]);
          closeModal();
          render();
          toast(nextStatus === 'Ditutup' ? 'Lowongan berhasil ditutup.' : 'Lowongan berhasil dibuka.');
        } catch (error) {
          confirmButton.disabled = false;
          toast(error?.message || 'Gagal mengubah status lowongan.');
        }
      };
      const closingInput = document.getElementById('vacancyReopenClosing');
      if (closingInput) closingInput.addEventListener('input', () => {
        const digits = closingInput.value.replace(/\D/g, '').slice(0, 8);
        closingInput.value = digits.length > 4 ? `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}` : digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
        closingInput.setCustomValidity('');
      });
    };
  };

  const originalInit = window.init;
  if (typeof originalInit === 'function') {
    window.init = async function () {
      try {
        await refreshVacancies();
      } catch (error) {
        console.warn('Recruitment CMS belum tersambung:', error);
      }
      return originalInit.apply(this, arguments);
    };
  }
})();

/* --- Integrasi kandidat dan pipeline ke database --- */
(function () {
  const api = (path, options = {}) => window.api(path, options);
  const applicantsUrl = '/api/recruitment-applicants';
  const publicPrefix = '/api/public/recruitment';

  function mergeApplicants(rows) {
    if (!Array.isArray(rows) || !Array.isArray(state.applicants)) return;

    const byCode = new Map(
      state.applicants.map(a => [String(a.code || a.id), a])
    );

    rows.forEach(row => {
      const code = String(row.code);
      byCode.set(code, {
        ...byCode.get(code),
        ...row,
        id: code,
        code,
        serverId: row.id
      });
    });

    state.applicants = Array.from(byCode.values());
  }

  // Sinkronkan kandidat selesai ke Riwayat Rekrutmen tanpa mengubah data demo.
  function syncRecruitHistory() {
    if (!Array.isArray(state.recruitHistory)) return;

    const history = state.recruitHistory.filter(
      item => !item._recruitmentApplicantCode
    );

    const completed = (state.applicants || []).filter(
      applicant => ['Diterima', 'Ditolak'].includes(applicant.stage)
    );

    const seen = new Set();

    completed.forEach(applicant => {
      const code = String(applicant.code || applicant.id || '');
      if (!code || seen.has(code)) return;
      seen.add(code);

      history.push({
        _recruitmentApplicantCode: code,
        candidate: applicant.name,
        position: applicant.vacancy_title || applicant.vacancy || '-',
        vacancy: applicant.vacancy || '-',
        join: '-',
        source: applicant.source || '-',
        status: applicant.stage
      });
    });

    state.recruitHistory = history;
  }

  async function syncSeedVacancies() {
    const existing = await api('/api/recruitment-vacancies');
    const codes = new Set((Array.isArray(existing) ? existing : []).map(v => String(v.code)));

    for (const v of (state.vacancies || [])) {
      if (codes.has(String(v.code))) continue;

      try {
        await api('/api/recruitment-vacancies', {
          method: 'POST',
          body: {
            code: v.code,
            title: v.title,
            dept: v.dept,
            type: v.type,
            location: v.location,
            closing: v.closing,
            status: v.status,
            summary: v.summary || '',
            description: v.description || '',
            requirements: v.requirements || '',
            benefits: v.benefits || ''
          }
        });
        codes.add(String(v.code));
      } catch (error) {
        console.warn('[Recruitment] Sinkronisasi lowongan ' + v.code + ':', error);
      }
    }

  }

  async function loadApplicants() {
    const rows = await api(applicantsUrl);
    if (!Array.isArray(rows)) throw new Error('Respons kandidat tidak valid.');
    mergeApplicants(rows);
    syncRecruitHistory();
    window.__recruitApplicantsLive = true;
  }

  const oldInit = window.init;
  if (typeof oldInit === 'function') {
    window.init = async function () {
      const result = await oldInit.apply(this, arguments);

      try {
        await syncSeedVacancies();
        await loadApplicants();
        if (typeof render === 'function') render();
        console.log('[Recruitment] Kandidat dan lowongan tersinkron dengan server.');
      } catch (error) {
        window.__recruitApplicantsLive = false;
        console.warn('[Recruitment] Sinkronisasi kandidat gagal:', error);
        toast('Data Recruitment server belum tersambung; data demo tetap tersedia.');
      }

      return result;
    };
  }

  const oldOpenForm = window.openForm;
  window.openForm = function (kind, prefill) {
    if (kind !== 'applicant' || !window.__recruitApplicantsLive) {
      return oldOpenForm.apply(this, arguments);
    }

    prefill = prefill || {};
    const open = openVacancies();
    const vacancies = open.length ? open : state.vacancies;
    const options = vacancies.map(v =>
      `<option value="${esc(v.code)}" ${prefill.vacancy === v.code ? 'selected' : ''}>${esc(v.code)} — ${esc(v.title)}</option>`
    ).join('');

    const body = `<div class="applicant-form-sections"><fieldset class="employee-form-section"><legend>Data Pelamar</legend><div class="formgrid">
      ${fld('Nama Lengkap *', txt('name', '', 'text', 'required maxlength="255"'))}
      ${fld('Lowongan *', `<select class="select" name="vacancy" required>${options}</select>`)}
      ${fld('Email *', txt('email', '', 'email', 'required maxlength="255"'))}
      ${fld('Telepon *', txt('phone', '', 'tel', 'required maxlength="50"'))}
      ${fld('Sumber Lamaran', sel('source', ['Referensi Internal', 'Job Fair']))}
    </div></fieldset></div>`;

    return formModal('Tambah Pelamar', body, 'Simpan', async d => {
      try {
        const row = await api(applicantsUrl, {
          method: 'POST',
          body: {
            name: d.name,
            vacancy: d.vacancy,
            email: d.email,
            phone: d.phone,
            source: d.source
          }
        });

        mergeApplicants([row]);

        const vacancy = state.vacancies.find(v => v.code === d.vacancy);
        if (vacancy) vacancy.applicants = Number(row.vacancy_applicants ?? vacancy.applicants + 1);

        if (typeof persist === 'function') persist();
        closeModal();
        render();
        toast('Pelamar ' + d.name + ' tersimpan (' + row.code + ').');
      } catch (error) {
        toast(error?.message || 'Gagal menyimpan pelamar ke server.');
      }
    });
  };

  const oldSetStage = window.setStage;
  window.setStage = async function (id, stage) {
    const applicant = (state.applicants || []).find(
      a => String(a.id) === String(id) || String(a.code) === String(id)
    );

    if (!applicant || !applicant.serverId || !window.__recruitApplicantsLive) {
      return oldSetStage.apply(this, arguments);
    }

    try {
      const row = await api(
        applicantsUrl + '/' + encodeURIComponent(applicant.serverId) + '/stage',
        { method: 'PUT', body: { stage } }
      );

      Object.assign(applicant, {
        stage: row.stage,
        status: row.status,
        score: row.score
      });

      syncRecruitHistory();

      if (typeof persist === 'function') persist();
      closeModal();
      render();
      toast('Tahap pelamar tersimpan: ' + stage + '.');
    } catch (error) {
      toast(error?.message || 'Gagal memperbarui tahap seleksi.');
    }
  };

  const prevAct = act;
  act = function (a) {
    const cmd = String(a || '').split(':')[0];
    if (cmd === 'import-recruitment') {
      if (!window.__recruitApplicantsLive) return toast('Data recruitment server belum tersambung.');
      if (typeof window.__openImportModal !== 'function') return toast('Menu import belum tersedia.');
      return window.__openImportModal({
        title: 'Import Data Recruitment',
        url: '/api/recruitment-applicants/import',
        templateUrl: '/api/recruitment-applicants/import-template',
        help: 'Kolom: name, email, phone, vacancy (kode lowongan), source, score, stage, applied_at. Baris yang gagal tidak menggagalkan baris lain. Maksimal 5 MB / 2000 baris.',
        onDone: async () => { await loadApplicants(); if (typeof render === 'function') render(); }
      });
    }
    return prevAct(a);
  };
})();
