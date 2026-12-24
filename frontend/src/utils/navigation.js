export function getNavGroups(userRole) {
  const isAdminOrHrd = ['admin', 'hrd'].includes(userRole);

  const groups = [
    {
      id: 'dashboard',
      label: 'DASHBOARD',
      icon: 'layout',
      items: [
        ['overview', 'Dashboard HCM', 'layout'],
        ['dash-attendance', 'Dashboard Kehadiran', 'clock'],
        ['dash-recruitment', 'Dashboard Rekrutmen', 'briefcase'],
      ],
    },
    {
      id: 'employee',
      label: 'EMPLOYEE MANAGEMENT',
      icon: 'users',
      items: [
        ['employee-directory', 'Direktori Karyawan', 'users'],
        ['offering-letters', 'Offering Letter', 'file'],
        ['employee-contracts', 'Kontrak Kerja', 'file'],
        ['employee-documents', 'Dokumen Karyawan', 'folder'],
        ['employee-history', 'Riwayat Kerja', 'history'],
        ['employee-offboarding', 'Pengakhiran Kerja', 'user-minus'],
      ],
    },
    {
      id: 'organization',
      label: 'ORGANIZATION',
      icon: 'building',
      items: [
        ['departments', 'Departemen & Divisi', 'building'],
        ['positions', 'Jabatan & Level', 'briefcase'],
        ['org-structure', 'Struktur Organisasi', 'sitemap'],
        ['job-descriptions', 'Job Description', 'clipboard'],
        ['approval-hierarchy', 'Hierarki Persetujuan', 'git-branch'],
      ],
    },
    {
      id: 'attendance',
      label: 'ATTENDANCE',
      icon: 'clock',
      items: [
        ['attendance-today', 'Absensi Hari Ini', 'clock'],
        ['attendance-schedule', 'Jadwal & Shift', 'calendar'],
        ['attendance-location', 'Lokasi Kerja', 'map-pin'],
        ['attendance-correction', 'Koreksi Absensi', 'edit'],
        ['attendance-recap', 'Rekap Absensi', 'list'],
        ['performance-analysis', 'Analisis Performa Kerja', 'chart'],
      ],
    },
    {
      id: 'leave',
      label: 'LEAVE MANAGEMENT',
      icon: 'calendar',
      items: [
        ['leave-requests', 'Pengajuan Cuti & Izin', 'calendar'],
        ['leave-balance', 'Saldo Cuti', 'wallet'],
        ['leave-types', 'Jenis Cuti', 'layers'],
        ['leave-calendar', 'Kalender Cuti', 'calendar'],
      ],
    },
    {
      id: 'workforce',
      label: 'PROJECT WORKFORCE',
      icon: 'briefcase',
      items: [
        ['workforce-requests', 'Kebutuhan Personel', 'clipboard'],
        ['workforce-assignments', 'Penugasan Personel', 'briefcase'],
        ['workforce-availability', 'Ketersediaan Personel', 'users'],
        ['workforce-calendar', 'Kalender Penugasan', 'calendar'],
        ['workforce-history', 'Riwayat Penugasan', 'history'],
      ],
    },
    {
      id: 'timesheet',
      label: 'TIMESHEET & OVERTIME',
      icon: 'timer',
      items: [
        ['timesheet-daily', 'Timesheet Harian', 'clipboard'],
        ['overtime-requests', 'Pengajuan Lembur', 'timer'],
        ['timesheet-approval', 'Persetujuan Timesheet', 'check'],
        ['overtime-recap', 'Rekap Lembur', 'chart'],
        ['timesheet-project', 'Timesheet Proyek', 'briefcase'],
        ['timesheet-production', 'Timesheet Produksi', 'building'],
        ['overtime-approval', 'Persetujuan Lembur', 'check'],
      ],
    },
    {
      id: 'competency',
      label: 'COMPETENCY & CERTIFICATION',
      icon: 'shield',
      items: [
        ['skill-matrix', 'Skill Matrix', 'chart'],
        ['competency-register', 'Kompetensi Karyawan', 'users'],
        ['certification-register', 'Register Sertifikasi', 'file'],
        ['certification-expiry', 'Masa Berlaku Sertifikasi', 'clock'],
        ['training-history', 'Riwayat Pelatihan', 'history'],
      ],
    },
    {
      id: 'payroll',
      label: 'PAYROLL MANAGEMENT',
      icon: 'wallet',
      items: [
        ['salary-components', 'Komponen Gaji', 'list'],
        ['salary-periods', 'Periode Penggajian', 'calendar'],
        ['salary-calc', 'Perhitungan Gaji', 'calculator'],
        ['salary-adjustments', 'Penyesuaian Gaji', 'sliders'],
        ['salary-approval', 'Persetujuan Gaji', 'check'],
        ['salary-payments', 'Catatan Pembayaran', 'banknote'],
        ['payslips', 'Slip Gaji', 'file'],
        ['salary-history', 'Riwayat Gaji', 'history'],
        ['salary-master', 'Gaji Karyawan', 'wallet'],
        ['labor-allocation', 'Alokasi Biaya Tenaga Kerja', 'chart'],
        ['payroll-batch', 'Approval & Integrasi Payroll', 'check'],
        ['payroll-batch-approval', 'Approval Payroll Batch', 'check'],
      ],
    },
    {
      id: 'recruitment',
      label: 'RECRUITMENT',
      icon: 'briefcase',
      items: [
        ['job-vacancies', 'Lowongan Kerja', 'briefcase'],
        ['applicants', 'Pelamar', 'users'],
        ['recruitment-selections', 'Tahapan Seleksi', 'git-branch'],
        ['recruitment-history', 'Riwayat Rekrutmen', 'history'],
      ],
    },
    {
      id: 'hradmin',
      label: 'HR ADMINISTRATION',
      icon: 'shield',
      items: [
        ['announcements', 'Pengumuman', 'megaphone'],
        ['warnings', 'Surat Peringatan', 'alert'],
        ['discipline', 'Riwayat Kedisiplinan', 'history'],
        ['policies', 'Kebijakan Perusahaan', 'shield'],
        ['assignment-letters', 'Surat Penugasan', 'file'],
      ],
    },
    {
      id: 'reports',
      label: 'REPORTS & ANALYTICS',
      icon: 'chart',
      items: [
        ['report-employees', 'Laporan Karyawan', 'users'],
        ['report-attendance', 'Laporan Absensi', 'clock'],
        ['report-leave', 'Laporan Cuti', 'calendar'],
        ['report-overtime', 'Laporan Lembur', 'timer'],
        ['report-payroll', 'Laporan Gaji', 'wallet'],
        ['report-recruitment', 'Laporan Rekrutmen', 'briefcase'],
        ['report-manhour', 'Laporan Man-hour', 'clock'],
        ['report-utilization', 'Ketersediaan & Utilisasi', 'chart'],
        ['report-labor', 'Biaya Tenaga Kerja Proyek', 'wallet'],
      ],
    },
    {
      id: 'settings',
      label: 'SETTINGS & INTEGRATION',
      icon: 'settings',
      items: [
        ['settings-hr', 'Konfigurasi HR', 'settings'],
        ['settings-attendance', 'Aturan Absensi', 'clock'],
        ['settings-leave', 'Kebijakan Cuti', 'calendar'],
        ['settings-calendar', 'Kalender Kerja', 'calendar'],
        ['settings-approval', 'Alur Persetujuan', 'git-branch'],
        ...(isAdminOrHrd ? [['audit-log', 'Audit Log', 'history']] : []),
        ['settings-payroll', 'Konfigurasi Payroll', 'calculator'],
        ['settings-roles', 'Hak Akses (Konsep)', 'shield'],
        ['integration-status', 'Integrasi ERP', 'git-branch'],
      ],
    },
    {
      id: 'portal',
      label: 'PORTAL PENGGUNA',
      icon: 'user',
      items: [
        ['ess', 'Employee Self Service', 'user'],
      ],
    },
  ];

  return groups;
}

export const HIDDEN_MENU_GROUPS = new Set(['organization', 'workforce', 'competency']);
export const HIDDEN_MENU_ITEMS = new Set(['performance-analysis']);

export function buildNavMeta(userRole) {
  const groups = getNavGroups(userRole);
  const meta = {};
  groups.forEach((g) => {
    g.items.forEach(([id, title, icon]) => {
      meta[id] = { title, group: g.label, icon, gid: g.id };
    });
  });

  meta['employee-detail'] = { title: 'Detail Karyawan', group: 'EMPLOYEE MANAGEMENT', icon: 'users', gid: 'employee' };
  meta['employee-onboarding'] = { title: 'Penerimaan Karyawan', group: 'EMPLOYEE MANAGEMENT', icon: 'user-plus', gid: 'employee' };
  meta['leave-approval'] = { title: 'Persetujuan Cuti', group: 'LEAVE MANAGEMENT', icon: 'check', gid: 'leave' };
  if (['admin', 'hrd'].includes(userRole)) {
    meta['accounts'] = { title: 'Manajemen User', group: 'SETTINGS & INTEGRATION', icon: 'users', gid: 'settings' };
  }
  return meta;
}

const SLUG_MAP = {
  overview: '/dashboard',
  'employee-directory': '/direktori-karyawan',
  applicants: '/pelamar',
  'job-vacancies': '/lowongan',
};

export function pageToPath(page, param) {
  if (page === 'employee-detail') {
    return param ? `/direktori-karyawan/${encodeURIComponent(param)}` : '/direktori-karyawan';
  }
  return SLUG_MAP[page] || `/${page}`;
}

export function pathToPage(pathname) {
  const segments = String(pathname || '/')
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });

  if (segments.length === 0 || segments[0] === 'dashboard') {
    return { page: 'overview' };
  }
  if (segments[0] === 'direktori-karyawan') {
    return segments[1] ? { page: 'employee-detail', param: segments[1] } : { page: 'employee-directory' };
  }
  if (segments[0] === 'pelamar') return { page: 'applicants' };
  if (segments[0] === 'lowongan') return { page: 'job-vacancies' };
  return { page: segments[0] };
}
