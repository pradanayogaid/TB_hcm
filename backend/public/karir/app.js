(() => {
  'use strict';

  const API = '/api/public/recruitment';
  const jobsEl = document.getElementById('jobs');
  const countEl = document.getElementById('job-count');
  const filtersEl = document.getElementById('job-filters');
  const searchEl = document.getElementById('job-search');
  const vacancySelect = document.getElementById('vacancy-select');
  const applicationForm = document.getElementById('application-form');
  const applicationResult = document.getElementById('application-result');
  const trackingForm = document.getElementById('tracking-form');
  const trackingResult = document.getElementById('tracking-result');

  let vacancies = [];
  let activeDepartment = 'Semua';
  let lastTrackingToken = '';
  let searchText = '';

  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);

  async function ensureCsrfToken() {
    await fetch('/sanctum/csrf-cookie', {
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json' }
    });
    const cookie = document.cookie.split('; ').find(v => v.startsWith('XSRF-TOKEN='));
    return cookie ? decodeURIComponent(cookie.substring('XSRF-TOKEN='.length)) : '';
  }

  async function request(path, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const headers = options.body
      ? { 'Content-Type': 'application/json', 'Accept': 'application/json' }
      : { 'Accept': 'application/json' };

    if (options.body && !['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const token = await ensureCsrfToken();
      if (token) headers['X-XSRF-TOKEN'] = token;
    }

    const response = await fetch(API + path, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      credentials: 'same-origin'
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const validationMessage = data.errors
        ? Object.values(data.errors).flat()[0]
        : null;
      throw new Error(data.message || validationMessage || 'Permintaan gagal. Silakan coba lagi.');
    }

    return data;
  }

  function formatDate(value) {
    if (!value || value === '-') return '-';
    const parts = String(value).slice(0, 10).split('-');
    if (parts.length !== 3) return escapeHtml(value);

    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (Number.isNaN(date.getTime())) return escapeHtml(value);

    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  function getDepartments() {
    return ['Semua', ...new Set(vacancies.map(job => job.dept).filter(Boolean))];
  }

  function renderFilters() {
    filtersEl.innerHTML = getDepartments().map(department => `
      <button type="button"
        class="${department === activeDepartment ? 'active' : ''}"
        data-department="${escapeHtml(department)}">
        ${escapeHtml(department)}
      </button>
    `).join('');
  }

  function getFilteredVacancies() {
    return vacancies.filter(job => {
      const departmentMatch = activeDepartment === 'Semua' || job.dept === activeDepartment;
      const searchable = [
        job.title, job.dept, job.location, job.code, job.summary
      ].join(' ').toLowerCase();
      return departmentMatch && searchable.includes(searchText);
    });
  }

  function renderVacancyOptions() {
    const previousValue = vacancySelect.value;

    vacancySelect.innerHTML = '<option value="">Pilih lowongan</option>' +
      vacancies.map(job => `
        <option value="${escapeHtml(job.code)}">
          ${escapeHtml(job.title)} — ${escapeHtml(job.location)}
        </option>
      `).join('');

    if (vacancies.some(job => job.code === previousValue)) {
      vacancySelect.value = previousValue;
    }
  }

  function renderJobs() {
    const filtered = getFilteredVacancies();
    countEl.textContent = `${filtered.length} dari ${vacancies.length} posisi`;

    if (!filtered.length) {
      jobsEl.innerHTML = '<div class="empty">Tidak ada lowongan yang sesuai dengan pencarian Anda.</div>';
      return;
    }

    jobsEl.innerHTML = filtered.map((job, index) => `
      <article class="job-card">
        <div class="job-top">
          <div>
            <h3>${escapeHtml(job.title)}</h3>
            <div class="job-tags">
              <span class="department-tag">${escapeHtml(job.dept || 'Umum')}</span>
              <span>${escapeHtml(job.type || '-')}</span>
              <span>${escapeHtml(job.location || '-')}</span>
              <span>Penutupan: ${escapeHtml(formatDate(job.closing))}</span>
            </div>
          </div>
          <span class="job-code">${escapeHtml(job.code)}</span>
        </div>

        <p>${escapeHtml(job.summary || 'Kesempatan bergabung bersama tim TekBer.')}</p>

        <div class="job-actions">
          <button class="text-button" type="button" data-detail="${index}" aria-expanded="false">
            Lihat detail ↓
          </button>
          <button class="btn btn-primary" type="button" data-apply="${escapeHtml(job.code)}">
            Lamar posisi →
          </button>
        </div>

        <div class="job-detail" id="job-detail-${index}">
          ${job.description ? `<p>${escapeHtml(job.description)}</p>` : ''}
          ${job.requirements ? `<h4>Persyaratan</h4><p>${escapeHtml(job.requirements)}</p>` : ''}
          ${job.benefits ? `<h4>Benefit</h4><p>${escapeHtml(job.benefits)}</p>` : ''}
          ${!job.description && !job.requirements && !job.benefits
            ? '<p>Informasi detail posisi dapat ditanyakan kepada tim rekrutmen.</p>'
            : ''}
        </div>
      </article>
    `).join('');
  }

  filtersEl.addEventListener('click', event => {
    const button = event.target.closest('[data-department]');
    if (!button) return;

    activeDepartment = button.dataset.department;
    renderFilters();
    renderJobs();
  });

  searchEl.addEventListener('input', () => {
    searchText = searchEl.value.trim().toLowerCase();
    renderJobs();
  });

  jobsEl.addEventListener('click', event => {
    const detailButton = event.target.closest('[data-detail]');
    const applyButton = event.target.closest('[data-apply]');

    if (detailButton) {
      const detail = document.getElementById(`job-detail-${detailButton.dataset.detail}`);
      if (!detail) return;

      const isOpen = detail.classList.toggle('open');
      detailButton.textContent = isOpen ? 'Tutup detail ↑' : 'Lihat detail ↓';
      detailButton.setAttribute('aria-expanded', String(isOpen));
    }

    if (applyButton) {
      vacancySelect.value = applyButton.dataset.apply;
      document.getElementById('lamar').scrollIntoView({ behavior: 'smooth' });
      window.setTimeout(() => vacancySelect.focus(), 350);
    }
  });

  applicationForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!applicationForm.reportValidity()) return;

    const button = document.getElementById('submit-application');
    const body = Object.fromEntries(new FormData(applicationForm).entries());

    button.disabled = true;
    button.textContent = 'Mengirim...';
    applicationResult.hidden = true;

    try {
      const result = await request('/applications', {
        method: 'POST',
        body
      });

      applicationResult.className = 'message';
      applicationResult.innerHTML = `
        <strong>Lamaran berhasil diterima.</strong>
        <p>Nomor lamaran: <strong>${escapeHtml(result.application_code)}</strong></p>
        <p>Simpan token rahasia berikut. Token ini diperlukan untuk memeriksa status lamaran dan hanya ditampilkan saat ini.</p>
        <code class="token-value">${escapeHtml(result.tracking_token)}</code>
        <button type="button" class="text-button" id="copy-token">Salin token</button>
        <p>Jangan bagikan token ini kepada orang lain.</p>
      `;
      applicationResult.hidden = false;

      const copyButton = document.getElementById('copy-token');
      copyButton.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(result.tracking_token);
          copyButton.textContent = 'Token berhasil disalin';
        } catch {
          copyButton.textContent = 'Pilih dan salin token secara manual';
        }
      });

      applicationForm.reset();
      applicationResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) {
      applicationResult.className = 'message error-message';
      applicationResult.innerHTML = `<strong>Lamaran belum berhasil dikirim.</strong><p>${escapeHtml(error.message)}</p>`;
      applicationResult.hidden = false;
    } finally {
      button.disabled = false;
      button.innerHTML = 'Kirim Lamaran <span>→</span>';
    }
  });

  function renderTrackingResult(result) {
    const stages = ['Screening', 'Interview', 'Offering', 'Diterima'];
    const currentStage = String(result.stage || '');
    const isRejected = currentStage === 'Ditolak';
    const currentIndex = stages.indexOf(currentStage);

    const timeline = stages.map((stage, index) => {
      const done = isRejected ? false : currentIndex >= index;
      return `<li class="${done ? 'done' : ''}">${stage}</li>`;
    }).join('');

    const offering = result.offering;
    const offeringCard = offering ? `
      <div class="status-card" id="offering-card">
        <h3>Offering Letter ${escapeHtml(offering.number || '')}</h3>
        <p>Posisi: <strong>${escapeHtml(offering.position_title || '')}</strong></p>
        <p>Tanggal bergabung: <strong>${escapeHtml(formatDate(offering.join_date))}</strong></p>
        <p>Gaji: <strong>Rp ${Number(offering.salary || 0).toLocaleString('id-ID')}</strong></p>
        ${offering.allowance ? `<p>Tunjangan / fasilitas: <strong>${escapeHtml(offering.allowance)}</strong></p>` : ''}
        ${offering.contract_type ? `<p>Kontrak: <strong>${escapeHtml(offering.contract_type)}</strong></p>` : ''}
        ${offering.work_location ? `<p>Lokasi kerja: <strong>${escapeHtml(offering.work_location)}</strong></p>` : ''}
        ${offering.work_time ? `<p>Waktu kerja: <strong>${escapeHtml(offering.work_time)}</strong></p>` : ''}
        <p>Berlaku hingga: <strong>${escapeHtml(formatDate(offering.valid_until))}</strong></p>
        <p>Status penawaran: <strong>${escapeHtml(offering.status)}</strong></p>
        ${offering.rejection_reason ? `<p>Alasan penolakan: <em>${escapeHtml(offering.rejection_reason)}</em></p>` : ''}
        ${offering.status === 'Terkirim' ? `
          <label for="offering-reason">Alasan (wajib jika menolak)</label>
          <textarea id="offering-reason" rows="2" placeholder="Tulis alasan bila menolak penawaran"></textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="btn btn-primary" data-offering="terima">Setuju &amp; Tanda Tangan Kontrak</button>
            <button type="button" class="btn" data-offering="tolak">Tolak Penawaran</button>
          </div>` : ''}
      </div>` : '';

    trackingResult.innerHTML = `
      <div class="status-card">
        <p>Nomor lamaran: <strong>${escapeHtml(result.application_code)}</strong></p>
        <p>Nama: <strong>${escapeHtml(result.name)}</strong></p>
        <p>Posisi: <strong>${escapeHtml(result.vacancy)}</strong></p>
        <p>Tanggal melamar: <strong>${escapeHtml(formatDate(result.applied))}</strong></p>
        <p>Tahap seleksi: <strong>${escapeHtml(currentStage)}</strong></p>
        <p>Status: <strong>${escapeHtml(result.status)}</strong></p>
        ${isRejected
          ? '<div class="status-rejected">Proses seleksi untuk lamaran ini telah selesai.</div>'
          : `<ol class="status-timeline">${timeline}</ol>`}
      </div>
      ${offeringCard}
    `;
  }

  trackingResult.addEventListener('click', async event => {
    const button = event.target.closest('[data-offering]');
    if (!button || !lastTrackingToken) return;

    const decision = button.dataset.offering;
    const reason = (document.getElementById('offering-reason')?.value || '').trim();

    if (decision === 'tolak' && !reason) {
      document.getElementById('offering-reason')?.focus();
      return;
    }

    const question = decision === 'terima'
      ? 'Setuju dengan penawaran dan tanda tangan kontrak?'
      : 'Tolak penawaran ini?';
    if (!window.confirm(question)) return;

    button.disabled = true;
    try {
      const result = await request('/offering-response', {
        method: 'POST',
        body: { tracking_token: lastTrackingToken, decision, reason }
      });
      renderTrackingResult(result);
    } catch (error) {
      button.disabled = false;
      window.alert(error.message);
    }
  });

  trackingForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!trackingForm.reportValidity()) return;

    const button = document.getElementById('track-button');
    const token = new FormData(trackingForm).get('tracking_token').trim();
    lastTrackingToken = token;

    button.disabled = true;
    button.textContent = 'Memeriksa...';
    trackingResult.textContent = '';

    try {
      const result = await request('/application-status', {
        method: 'POST',
        body: { tracking_token: token }
      });

      renderTrackingResult(result);
    } catch (error) {
      trackingResult.innerHTML = `<div class="error">${escapeHtml(error.message)}</div>`;
    } finally {
      button.disabled = false;
      button.textContent = 'Periksa Status';
    }
  });

  async function init() {
    document.getElementById('year').textContent = new Date().getFullYear();

    try {
      const data = await request('/vacancies');
      vacancies = Array.isArray(data) ? data : [];

      renderFilters();
      renderVacancyOptions();
      renderJobs();
    } catch (error) {
      countEl.textContent = 'Tidak tersedia';
      jobsEl.innerHTML = `<div class="error">Gagal memuat lowongan: ${escapeHtml(error.message)}</div>`;
      vacancySelect.innerHTML = '<option value="">Lowongan belum dapat dimuat</option>';
    }
  }

  init();
})();
