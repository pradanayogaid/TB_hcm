import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import KpiCard from '../../components/common/KpiCard';
import Badge from '../../components/common/Badge';
import SearchToolbar from '../../components/common/SearchToolbar';
import DataTable from '../../components/common/DataTable';
import Icon from '../../components/common/Icon';
import { useHcm } from '../../context/HcmContext';
import { NUM, extractText, initials } from '../../utils/format';
import { fmtDate } from '../../utils/dates';
import { pageToPath } from '../../utils/navigation';

export default function DashboardRecruitmentPage() {
  const { state, openVacancies, vac } = useHcm();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const open = openVacancies();
  const totalApp = state.applicants.length;
  const interview = state.applicants.filter((a) => a.stage === 'Interview').length;
  const offering = state.applicants.filter((a) => a.stage === 'Offering').length;
  const hired = state.applicants.filter((a) => a.stage === 'Diterima').length;

  const vacancyRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.vacancies
      .map((v) => [
        v.code,
        <b key="t">{v.title}</b>,
        v.dept,
        v.type,
        NUM(v.applicants),
        fmtDate(v.closing),
        <Badge key="s">{v.status}</Badge>,
      ])
      .filter((row) => !q || row.map(extractText).join(' ').toLowerCase().includes(q));
  }, [state.vacancies, search]);

  return (
    <>
      <PageHeader
        group="DASHBOARD"
        title="Dashboard Rekrutmen"
        sub="Ringkasan lowongan, pelamar, dan tahapan seleksi."
        actions={
          <button type="button" className="btn primary" onClick={() => navigate(pageToPath('job-vacancies'))}>
            <Icon name="plus" /> Kelola Lowongan
          </button>
        }
      />

      <div className="kpis">
        <KpiCard label="LOWONGAN DIBUKA" value={NUM(open.length)} icon="briefcase" delta="Aktif" desc="menunggu kandidat" tone="green" />
        <KpiCard label="TOTAL PELAMAR" value={NUM(totalApp)} icon="users" delta="Aktif" desc="tercatat" />
        <KpiCard label="TAHAP INTERVIEW" value={NUM(interview)} icon="user" delta="Proses" desc="perlu jadwal" tone="orange" />
        <KpiCard label="OFFERING" value={NUM(offering)} icon="award" delta="Proses" desc="negosiasi" tone="purple" />
        <KpiCard label="DITERIMA" value={NUM(hired)} icon="check" delta="Selesai" desc="kandidat lolos" tone="green" />
      </div>

      <div className="cards-row">
        <Panel title="Pipeline Rekrutmen" sub="Jumlah kandidat per tahap.">
          <div style={{ display: 'grid', gap: 10 }}>
            {['Screening', 'Interview', 'Offering', 'Diterima'].map((st) => {
              const n = state.applicants.filter((a) => a.stage === st).length;
              const pct = totalApp ? Math.round((n / totalApp) * 100) : 0;
              return (
                <div key={st}>
                  <div className="listrow" style={{ padding: '6px 0' }}>
                    <strong>{st}</strong>
                    <b>{n}</b>
                  </div>
                  <div className="progress"><i style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel
          title="Lowongan Aktif"
          sub="Posisi yang sedang dibuka."
          extra={
            <button type="button" className="link" onClick={() => navigate(pageToPath('job-vacancies'))}>
              Kelola →
            </button>
          }
        >
          <div style={{ display: 'grid', gap: 12 }}>
            {open.length > 0 ? (
              open.map((v) => (
                <div key={v.code}>
                  <div className="listrow" style={{ padding: '6px 0' }}>
                    <div>
                      <strong>{v.title}</strong>
                      <small>{v.dept} · {v.location}</small>
                    </div>
                    <Badge>{v.status}</Badge>
                  </div>
                  <div className="progress">
                    <i style={{ width: `${Math.min(100, Math.round((Number(v.applicants || 0) / 30) * 100))}%` }} />
                  </div>
                </div>
              ))
            ) : (
              <div className="muted">Belum ada lowongan dibuka.</div>
            )}
          </div>
        </Panel>

        <Panel title="Pelamar Terbaru" sub="Kandidat yang baru masuk.">
          {state.applicants.slice(0, 5).map((a) => (
            <div className="listrow" key={a.id}>
              <span className={`avatar-sm p${(String(a.id).charCodeAt(String(a.id).length - 1) % 6) + 1}`}>
                {initials(a.name)}
              </span>
              <div style={{ flex: 1 }}>
                <strong>{a.name}</strong>
                <small>{vac(a.vacancy)?.title || a.vacancy_title || ''} · {a.stage}</small>
              </div>
              <Badge>{a.status}</Badge>
            </div>
          ))}
        </Panel>
      </div>

      <Panel title="Lowongan Kerja" sub="Daftar lowongan dan jumlah pelamar.">
        <SearchToolbar value={search} onChange={setSearch} csvName="dashboard-rekrutmen" />
        <DataTable cols={['Kode', 'Lowongan', 'Departemen', 'Tipe', 'Pelamar', 'Ditutup', 'Status']} rows={vacancyRows} />
      </Panel>
    </>
  );
}
