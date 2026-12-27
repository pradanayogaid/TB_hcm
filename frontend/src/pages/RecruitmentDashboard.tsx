import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BriefcaseBusiness, CalendarDays, CheckCircle2, Clock3, RefreshCw, Search, UserRoundCheck, UsersRound } from 'lucide-react';
import { api } from '../api';
import './dashboard-isolated.css';

type Vacancy = { id: number; code: string; title: string; dept?: string; type?: string; location?: string; applicants?: number; status?: string; closing?: string };
type Applicant = { id: number; code: string; name: string; vacancy_title?: string; stage?: string; status?: string; applied?: string };
type RecruitmentData = { vacancies: Vacancy[]; applicants: Applicant[] };
const stages = ['Screening', 'Interview', 'Offering', 'Diterima'] as const;
const dateLabel = (value?: string) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function RecruitmentDashboard() {
  const [data, setData] = useState<RecruitmentData>({ vacancies: [], applicants: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([api<Vacancy[]>('/api/recruitment-vacancies'), api<Applicant[]>('/api/recruitment-applicants')])
      .then(([vacancies, applicants]) => {
        if (active) setData({ vacancies: Array.isArray(vacancies) ? vacancies : [], applicants: Array.isArray(applicants) ? applicants : [] });
      }).catch((failure: unknown) => {
        if (active) setError(failure instanceof Error ? failure.message : 'Data rekrutmen gagal dimuat.');
      }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reload]);

  const openVacancies = data.vacancies.filter(vacancy => vacancy.status === 'Dibuka');
  const stageCounts = stages.map(stage => ({ stage, count: data.applicants.filter(applicant => applicant.stage === stage).length }));
  const stats = [
    { label: 'Lowongan Aktif', value: openVacancies.length, detail: 'Posisi sedang dibuka', icon: BriefcaseBusiness, color: 'blue' },
    { label: 'Total Pelamar', value: data.applicants.length, detail: 'Lamaran yang tercatat', icon: UsersRound, color: 'violet' },
    { label: 'Tahap Interview', value: stageCounts[1].count, detail: 'Kandidat dalam wawancara', icon: Clock3, color: 'amber' },
    { label: 'Diterima', value: stageCounts[3].count, detail: 'Kandidat lolos seleksi', icon: UserRoundCheck, color: 'green' },
  ] as const;
  const filteredApplicants = data.applicants.filter(applicant => `${applicant.name} ${applicant.code} ${applicant.vacancy_title || ''}`.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))).slice(0, 8);
  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return <main className="hcm-dashboard hcm-recruitment-dashboard">
    <header className="hcm-dashboard-heading"><div><span className="hcm-dashboard-eyebrow">RECRUITMENT / DASHBOARD</span><h1>Dashboard Rekrutmen</h1><p>Pantau lowongan, pelamar, dan proses seleksi dalam satu tampilan.</p></div><div className="hcm-dashboard-date"><CalendarDays size={17} aria-hidden="true" /><span>{today}</span></div></header>
    {loading ? <div className="hcm-dashboard-loading" role="status"><RefreshCw size={19} className="hcm-dashboard-spin" /> Memuat data rekrutmen…</div> : error ? <div className="hcm-dashboard-error" role="alert"><p>{error}</p><button type="button" onClick={() => setReload(value => value + 1)}>Coba lagi</button></div> : <>
      <section className="hcm-dashboard-stats" aria-label="Ringkasan rekrutmen">{stats.map(stat => <article key={stat.label} className="hcm-dashboard-stat"><div className={`hcm-dashboard-stat-icon is-${stat.color}`}><stat.icon size={20} strokeWidth={1.8} aria-hidden="true" /></div><span className="hcm-dashboard-stat-label">{stat.label}</span><strong>{stat.value}</strong><small>{stat.detail}</small></article>)}</section>
      <div className="hcm-dashboard-columns">
        <section className="hcm-dashboard-card"><div className="hcm-dashboard-card-head"><div><h2>Pipeline Seleksi</h2><p>Jumlah kandidat per tahap saat ini</p></div><CheckCircle2 size={19} aria-hidden="true" /></div><div className="hcm-dashboard-department-list">{stageCounts.map(({ stage, count }) => <div className="hcm-dashboard-department" key={stage}><div><span>{stage}</span><strong>{count} kandidat</strong></div><div className="hcm-dashboard-bar"><span style={{ width: `${data.applicants.length ? count / data.applicants.length * 100 : 0}%` }} /></div></div>)}</div></section>
        <section className="hcm-dashboard-card"><div className="hcm-dashboard-card-head"><div><h2>Lowongan Aktif</h2><p>Posisi yang terbuka untuk pelamar</p></div><Link to="/lowongan">Lihat semua <ArrowRight size={15} /></Link></div><div className="hcm-recruitment-vacancy-list">{openVacancies.slice(0, 5).map(vacancy => <div key={vacancy.id}><span className="hcm-recruitment-vacancy-icon"><BriefcaseBusiness size={17} /></span><span><strong>{vacancy.title}</strong><small>{[vacancy.dept, vacancy.location].filter(Boolean).join(' · ') || vacancy.code}</small></span><em>{vacancy.applicants || 0} pelamar</em></div>)}{!openVacancies.length && <p className="hcm-dashboard-empty">Belum ada lowongan aktif.</p>}</div></section>
      </div>
      <section className="hcm-dashboard-card hcm-recruitment-table-card"><div className="hcm-dashboard-card-head"><div><h2>Pelamar Terbaru</h2><p>Lamaran yang tercatat dalam sistem</p></div><Link to="/pelamar">Lihat semua <ArrowRight size={15} /></Link></div><div className="hcm-attendance-table-toolbar"><label><Search size={16} aria-hidden="true" /><input aria-label="Cari pelamar atau lowongan" placeholder="Cari pelamar atau lowongan…" value={query} onChange={event => setQuery(event.target.value)} /></label></div><div className="hcm-dashboard-table-wrap"><table><thead><tr><th>Pelamar</th><th>Lowongan</th><th>Tanggal Lamar</th><th>Tahap Seleksi</th><th>Status</th></tr></thead><tbody>{filteredApplicants.map(applicant => <tr key={applicant.id}><td><strong>{applicant.name}</strong><small>{applicant.code}</small></td><td>{applicant.vacancy_title || '—'}</td><td>{dateLabel(applicant.applied)}</td><td>{applicant.stage || '—'}</td><td><span className={applicant.stage === 'Diterima' ? 'hcm-dashboard-ontime' : 'hcm-recruitment-status'}>{applicant.status || '—'}</span></td></tr>)}{!filteredApplicants.length && <tr><td colSpan={5} className="hcm-dashboard-empty">{query ? 'Tidak ada hasil yang cocok.' : 'Belum ada pelamar.'}</td></tr>}</tbody></table></div></section>
    </>}
  </main>;
}
