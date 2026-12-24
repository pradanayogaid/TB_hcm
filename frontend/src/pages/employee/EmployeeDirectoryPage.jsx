import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import EmployeeFormContent from '../../components/modals/EmployeeFormModal';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { contractReminderDaysLeft, fmtDate } from '../../utils/dates';
import { pageToPath } from '../../utils/navigation';

export default function EmployeeDirectoryPage() {
  const { state, canManage } = useHcm();
  const { openModal, closeModal } = useModal();
  const navigate = useNavigate();
  const [typeFilter, setTypeFilter] = useState('Semua');

  const cols = [
    'Karyawan',
    'Departemen',
    'Jabatan',
    'Tipe',
    'Bergabung',
    'Status',
    'Pengingat Kontrak',
    ...(canManage ? ['Rekening Bank'] : []),
    'Aksi',
  ];

  const rows = state.employees
    .filter((e) => typeFilter === 'Semua' || e.type === typeFilter)
    .map((e) => {
      const d = contractReminderDaysLeft(e.contractEnd);
      const warning =
        d !== null && d >= 0 && d <= 6 ? (
          <Badge color="orange">{d === 0 ? 'Berakhir hari ini' : `H-${d}`}</Badge>
        ) : (
          '—'
        );

      return [
        <AvatarCell employee={e} key="a" />,
        e.dept,
        e.position,
        <Badge key="t">{e.type}</Badge>,
        fmtDate(e.join),
        <Badge key="s">{e.status}</Badge>,
        warning,
        ...(canManage ? [e.bank || '—'] : []),
        <button
          type="button"
          className="link"
          key="d"
          onClick={() => navigate(pageToPath('employee-detail', e.id))}
        >
          Detail
        </button>,
      ];
    });

  return (
    <ListPageLayout
      group="EMPLOYEE MANAGEMENT"
      title="Direktori Karyawan"
      sub="Profil, kontrak, dokumen, dan riwayat kerja karyawan dalam satu direktori."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Karyawan',
                body: <EmployeeFormContent onClose={closeModal} />,
              })
            }
          >
            <Icon name="plus" /> Tambah Karyawan
          </button>
        ) : null
      }
      extraToolbar={
        <select
          id="employeeTypeFilter"
          className="input"
          style={{ maxWidth: 160 }}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          {['Semua', 'Tetap', 'Kontrak', 'Magang'].map((v) => (
            <option key={v} value={v}>
              {v === 'Semua' ? 'Semua Tipe' : v}
            </option>
          ))}
        </select>
      }
      stats={[
        { label: 'Total', value: state.employees.length, sub: 'karyawan' },
        { label: 'Tetap', value: state.employees.filter((e) => e.type === 'Tetap').length, sub: 'karyawan' },
        { label: 'Kontrak', value: state.employees.filter((e) => e.type === 'Kontrak').length, sub: 'karyawan' },
        { label: 'Magang', value: state.employees.filter((e) => e.type === 'Magang').length, sub: 'karyawan' },
      ]}
      cols={cols}
      rows={rows}
    />
  );
}
