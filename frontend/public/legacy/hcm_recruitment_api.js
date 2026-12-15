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

    return `
      <div class="formgrid">
        ${fld('Judul Lowongan', txt('title', v.title || '', 'text', 'required'))}
        ${fld('Departemen', sel('dept', state.departments.map(d => d.name), v.dept || state.departments[0]?.name || ''))}
        ${fld('Tipe', sel('type', ['Full-time', 'Kontrak', 'Magang'], v.type || 'Full-time'))}
        ${fld('Lokasi', txt('location', v.location || 'Jakarta', 'text', 'required'))}
        ${fld('Tanggal Ditutup', txt('closing', v.closing || '2027-01-31', 'date', 'required'))}
        ${fld('Status', sel('status', ['Dibuka', 'Ditutup'], v.status || 'Dibuka'))}
      </div>
      <div class="panel-title" style="margin:20px 0 10px">Konten CMS</div>
      <div class="formgrid">
        ${area('summary', 'Ringkasan Lowongan', v.summary)}
        ${area('description', 'Deskripsi Pekerjaan', v.description, true)}
        ${area('requirements', 'Persyaratan', v.requirements)}
        ${area('benefits', 'Benefit dan Fasilitas', v.benefits)}
      </div>
      <div class="panel-title" style="margin:20px 0 10px">SEO Portal Karier</div>
      <div class="formgrid">
        ${fld('Meta Title', txt('meta_title', v.meta_title || '', 'text'))}
        ${area('meta_description', 'Meta Description', v.meta_description)}
      </div>`;
  }

  function openCmsForm(v = null) {
    const editing = !!v;
    formModal(
      editing ? 'Edit Konten Lowongan' : 'Buka Lowongan — CMS',
      cmsFields(v || {}),
      editing ? 'Simpan Perubahan' : 'Publikasikan',
      async data => {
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

    const v = state.vacancies.find(x => String(x.code) === String(id));
    if (!v) return toast('Lowongan tidak ditemukan.');

    const apps = state.applicants.filter(a => a.vacancy === v.code);
    const content = `
      <div class="formgrid">
        ${info('Kode', esc(v.code))}
        ${info('Departemen', esc(v.dept))}
        ${info('Tipe', esc(v.type))}
        ${info('Lokasi', esc(v.location))}
        ${info('Dibuka', fmtDate(v.opened))}
        ${info('Ditutup', fmtDate(v.closing))}
        ${info('Pelamar', NUM(v.applicants))}
        ${info('Status', badge(v.status))}
        ${info('Visibilitas CMS', esc(v.visibility || (v.status === 'Dibuka' ? 'Published' : 'Archived')))}
      </div>
      <div class="panel-title" style="margin:18px 0 8px">Konten Publikasi</div>
      ${info('Ringkasan', esc(v.summary || 'Belum diisi'))}
      <div style="margin-top:12px">${info('Deskripsi Pekerjaan', esc(v.description || 'Belum diisi'))}</div>
      <div style="margin-top:12px">${info('Persyaratan', esc(v.requirements || 'Belum diisi'))}</div>
      <div style="margin-top:12px">${info('Benefit', esc(v.benefits || 'Belum diisi'))}</div>
      <div class="panel-title" style="margin:18px 0 8px">SEO</div>
      ${info('Meta Title', esc(v.meta_title || 'Belum diisi'))}
      <div style="margin-top:12px">${info('Meta Description', esc(v.meta_description || 'Belum diisi'))}</div>
      <div class="panel-title" style="margin:18px 0 8px">Kandidat Terkait</div>
      ${apps.length
        ? table(['Nama', 'Tahap', 'Skor'], apps.map(a => [esc(a.name), badge(a.stage, 'purple'), a.score]))
        : '<div class="muted">Belum ada pelamar terdata.</div>'}`;

    const footer = v.id
      ? '<button class="btn primary" id="cmsEditVacancy">Edit Konten CMS</button>'
      : '';

    modal('Lowongan — ' + esc(v.title), content, footer);

    const editButton = document.getElementById('cmsEditVacancy');
    if (editButton) editButton.onclick = () => openCmsForm(v);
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
            benefits: v.benefits || '',
            meta_title: v.meta_title || '',
            meta_description: v.meta_description || ''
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

    const body = `<div class="formgrid">
      ${fld('Nama Lengkap', txt('name', '', 'text', 'required'))}
      ${fld('Lowongan', `<select class="select" name="vacancy" required>${options}</select>`)}
      ${fld('Email', txt('email', '', 'email', 'required'))}
      ${fld('Telepon', txt('phone', '', 'tel', 'required'))}
      ${fld('Sumber', sel('source', ['Portal Karier', 'Referensi Internal', 'Job Fair', 'LinkedIn']))}
      ${fld('Skor Awal', txt('score', 70, 'number', 'min="0" max="100"'))}
    </div>`;

    return formModal('Tambah Pelamar', body, 'Simpan Pelamar', async d => {
      try {
        const row = await api(applicantsUrl, {
          method: 'POST',
          body: {
            name: d.name,
            vacancy: d.vacancy,
            email: d.email,
            phone: d.phone,
            source: d.source,
            score: Number(d.score) || 0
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
})();
