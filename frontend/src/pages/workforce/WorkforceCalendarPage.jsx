import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import DataTable from '../../components/common/DataTable';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { activeAssignment } from '../../utils/payrollCalc';
import { pageToPath } from '../../utils/navigation';

const DAYS = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 7).padStart(2, '0')}`);

export default function WorkforceCalendarPage() {
  const { state, project } = useHcm();
  const navigate = useNavigate();

  const rows = state.employees.map((e) => [
    <AvatarCell employee={e} key="e" />,
    ...DAYS.map((d) => {
      const leave = state.leaves.some((l) => l.emp === e.id && l.status === 'Disetujui' && l.start <= d && l.end >= d);
      if (leave) return <Badge key={d} color="orange">C</Badge>;
      const asg = activeAssignment(state, e.id, d)[0];
      if (asg) {
        return (
          <span key={d} title={project(asg.project).name}>
            <Badge color="blue">P</Badge>
          </span>
        );
      }
      return '—';
    }),
  ]);

  return (
    <>
      <PageHeader
        group="PROJECT WORKFORCE"
        title="Kalender Penugasan"
        sub="Jadwal 7–20 Desember 2026"
        actions={
          <button
            type="button"
            className="btn primary"
            onClick={() => navigate(pageToPath('workforce-assignments'))}
          >
            Kelola Penugasan
          </button>
        }
      />
      <Panel title="Jadwal Personel" sub="P = proyek / produksi; C = cuti.">
        <DataTable cols={['Karyawan', ...DAYS.map((d) => d.slice(-2))]} rows={rows} />
      </Panel>
    </>
  );
}
