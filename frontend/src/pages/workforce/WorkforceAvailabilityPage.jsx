import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { TODAY, fmtDate } from '../../utils/dates';
import { activeAssignment, availability, certStatus } from '../../utils/payrollCalc';

export default function WorkforceAvailabilityPage() {
  const { state, project } = useHcm();

  return (
    <ListPageLayout
      group="PROJECT WORKFORCE"
      title="Ketersediaan Personel"
      sub={`Kondisi pada tanggal ${fmtDate(TODAY)}`}
      stats={['Tersedia', 'Ditugaskan', 'Cuti'].map((label) => ({
        label,
        value: state.employees.filter((e) => availability(state, e) === label).length,
        sub: 'personel',
      }))}
      cols={['Karyawan', 'Departemen', 'Status', 'Penugasan aktif', 'Sertifikasi']}
      rows={state.employees.map((e) => {
        const activeList = activeAssignment(state, e.id);
        const certs = state.certificates.filter((c) => c.emp === e.id);
        return [
          <AvatarCell employee={e} key="e" />,
          e.dept,
          <Badge key="st">{availability(state, e)}</Badge>,
          activeList.map((a) => project(a.project).name).join(', ') || '—',
          certs.length > 0 ? (
            <span key="c" style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
              {certs.map((c) => <Badge key={c.id}>{certStatus(c)}</Badge>)}
            </span>
          ) : (
            'Belum tercatat'
          ),
        ];
      })}
    />
  );
}
