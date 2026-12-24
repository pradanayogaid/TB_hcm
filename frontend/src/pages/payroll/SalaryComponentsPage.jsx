import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import BpjsSettingsContent from '../../components/modals/BpjsSettingsModal';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';

export default function SalaryComponentsPage() {
  const { state, canManage } = useHcm();
  const { openModal, closeModal } = useModal();

  return (
    <ListPageLayout
      group="PAYROLL MANAGEMENT"
      title="Komponen Gaji"
      sub="Komponen pendapatan dan potongan yang dipakai pada perhitungan gaji."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Pengaturan BPJS Ketenagakerjaan',
                body: <BpjsSettingsContent onClose={closeModal} />,
              })
            }
          >
            <Icon name="sliders" /> Pengaturan BPJS
          </button>
        ) : null
      }
      stats={[
        { label: 'Pendapatan', value: state.components.filter((c) => c.type === 'Earning').length, sub: 'komponen' },
        { label: 'Potongan', value: state.components.filter((c) => c.type === 'Deduction').length, sub: 'komponen' },
      ]}
      cols={['Komponen', 'Tipe', 'Besaran', 'Kena Pajak', 'Status']}
      rows={state.components.map((c) => [
        <b key="n">{c.name}</b>,
        <Badge key="t" color={c.type === 'Earning' ? 'green' : 'red'}>{c.type}</Badge>,
        c.amount,
        c.taxable,
        <Badge key="s">{c.status}</Badge>,
      ])}
    />
  );
}
