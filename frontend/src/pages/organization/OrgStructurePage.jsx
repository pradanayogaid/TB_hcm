import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import StatLine from '../../components/common/StatLine';
import Icon from '../../components/common/Icon';
import { useHcm } from '../../context/HcmContext';
import { initials } from '../../utils/format';
import { pageToPath } from '../../utils/navigation';

export default function OrgStructurePage() {
  const { state } = useHcm();
  const navigate = useNavigate();

  const divisions = state.divisions.length
    ? state.divisions
    : [...new Set(state.departments.map((d) => d.division))];
  const deptCount = state.departments.length || 1;

  return (
    <>
      <PageHeader
        group="ORGANIZATION"
        title="Struktur Organisasi"
        sub="Hierarki departemen dan anggota tim."
        actions={
          <button type="button" className="btn" onClick={() => navigate(pageToPath('approval-hierarchy'))}>
            <Icon name="git-branch" /> Hierarki Persetujuan
          </button>
        }
      />

      <StatLine
        stats={[
          { label: 'Departemen', value: state.departments.length, sub: 'unit organisasi' },
          { label: 'Divisi', value: divisions.length, sub: divisions.join(', ') },
          { label: 'Total Karyawan', value: state.employees.length, sub: 'aktif' },
          { label: 'Rasio Span', value: `1 : ${(state.employees.length / deptCount).toFixed(1)}`, sub: 'rata-rata per departemen' },
        ]}
      />

      <div className="org-top">
        <div className="org-card head">
          <b>Direktur Utama</b>
          <small>CV Teknologi Berjaya</small>
        </div>
      </div>

      <Panel title="Departemen & Anggota" sub="Kepala departemen dan anggota yang terdaftar.">
        <div className="org-grid">
          {state.departments.map((d) => {
            const members = state.employees.filter((e) => e.dept === d.name);
            return (
              <div className="org-unit" key={d._id || d.name}>
                <div className="org-unit-head">
                  <b>{d.name}</b>
                  <small>
                    Kepala: {d.head} · {members.length} anggota
                  </small>
                </div>
                <div className="org-unit-body">
                  {members.length > 0 ? (
                    members.map((e) => (
                      <span className="chip" key={e.id}>
                        {initials(e.name)} · {e.name}
                      </span>
                    ))
                  ) : (
                    <span className="muted">Belum ada anggota</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </>
  );
}
