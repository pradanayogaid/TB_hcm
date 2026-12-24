import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import StatLine from '../../components/common/StatLine';
import Icon from '../../components/common/Icon';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';
import { pageToPath } from '../../utils/navigation';

export default function CareersPortalPage() {
  const { state, openVacancies } = useHcm();
  const navigate = useNavigate();
  const open = openVacancies();

  return (
    <>
      <PageHeader
        group="PORTAL PENGGUNA"
        title="Portal Lowongan Publik"
        sub="Pratinjau halaman portal rekrutmen untuk melihat lowongan yang dibuka dari HCM."
        actions={
          <button type="button" className="btn primary" onClick={() => navigate(pageToPath('job-vacancies'))}>
            <Icon name="briefcase" /> Kelola Lowongan
          </button>
        }
      />

      <div className="hero">
        <h2>Bergabung dengan TekBer</h2>
        <p>
          Kami membangun solusi engineering dan automation. Temukan posisi yang sesuai dengan keahlian Anda dan ikuti proses seleksi secara transparan melalui portal ini.
        </p>
        <div className="hero-tags">
          <span>Engineering</span>
          <span>Finance &amp; Tax</span>
          <span>Produksi</span>
          <span>People &amp; Culture</span>
          <span>Full-time · Kontrak</span>
        </div>
      </div>

      <StatLine
        stats={[
          { label: 'Lowongan Dibuka', value: open.length, sub: 'posisi tersedia' },
          { label: 'Total Pelamar', value: state.applicants.length, sub: 'tercatat' },
          { label: 'Kandidat Diterima', value: state.applicants.filter((a) => a.stage === 'Diterima').length, sub: 'proses selesai' },
          { label: 'Lokasi Kerja', value: state.locations.filter((l) => l.status === 'Aktif').length, sub: 'lokasi aktif' },
        ]}
      />

      <Panel title="Lowongan Tersedia" sub="Daftar lowongan aktif yang dipublikasikan.">
        {open.length > 0 ? (
          <div className="vacancy-grid">
            {open.map((v) => (
              <div className="vacancy" key={v.code}>
                <h3>{v.title}</h3>
                <div className="muted">{v.code} · {v.dept}</div>
                <div className="vmeta">
                  <span>{v.type}</span>
                  <span>{v.location}</span>
                  <span>Ditutup {fmtDate(v.closing)}</span>
                  <span>{v.applicants} pelamar</span>
                </div>
                <button
                  type="button"
                  className="btn primary small"
                  onClick={() => navigate(pageToPath('applicants'))}
                >
                  <Icon name="arrow-right" /> Lihat Pelamar
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="muted">Belum ada lowongan dibuka.</div>
        )}
      </Panel>
    </>
  );
}
