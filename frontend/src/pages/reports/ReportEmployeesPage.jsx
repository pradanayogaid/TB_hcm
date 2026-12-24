import ListPageLayout from '../../components/common/ListPageLayout';
import { useHcm } from '../../context/HcmContext';
import { NUM } from '../../utils/format';

export default function ReportEmployeesPage() {
  const { state } = useHcm();

  const rows = state.departments.map((d) => {
    const list = state.employees.filter((e) => e.dept === d.name);
    return [
      d.name,
      NUM(list.length),
      NUM(list.filter((e) => e.type === 'Tetap').length),
      NUM(list.filter((e) => e.type === 'Kontrak').length),
      NUM(list.filter((e) => e.type === 'Magang').length),
      d.head,
    ];
  });

  return (
    <ListPageLayout
      group="REPORTS & ANALYTICS"
      title="Laporan Karyawan"
      sub="Rekap jumlah karyawan per departemen dan tipe kontrak."
      stats={[
        { label: 'Total Karyawan', value: state.employees.length, sub: 'aktif' },
        { label: 'Departemen', value: state.departments.length, sub: 'unit' },
      ]}
      cols={['Departemen', 'Total', 'Tetap', 'Kontrak', 'Magang', 'Kepala']}
      rows={rows}
    />
  );
}
