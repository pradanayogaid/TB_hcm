import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import Icon from '../../components/common/Icon';
import EmployeeFormContent from '../../components/modals/EmployeeFormModal';
import PayslipContent, { PayslipPrintFooter } from '../../components/modals/PayslipModal';
import { getEmployee, mapEmployeeFromApi } from '../../api/employees';
import { getPayrollItem } from '../../api/payroll';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { FMT } from '../../utils/format';
import { fmtDate } from '../../utils/dates';
import { pageToPath } from '../../utils/navigation';

export default function EmployeeDetailPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { state, canManage, isPrivilegedPayroll, payrollItemsByPeriod, payPeriod, myPayslips } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  const [detailRow, setDetailRow] = useState(null);
  const [loading, setLoading] = useState(true);

  const empSummary = state.employees.find((x) => x.id === code);

  const loadDetail = async () => {
    if (!empSummary?._id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const r = await getEmployee(empSummary._id);
      setDetailRow(r);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [code, empSummary?._id]);

  const handleOpenPayslip = async () => {
    try {
      let item = null;
      if (isPrivilegedPayroll) {
        const findIn = (list) => (list || []).find((i) => i.employee && i.employee.code === code);
        item = findIn(payrollItemsByPeriod[payPeriod]);
        if (!item) {
          for (const p of state.periods) {
            item = findIn(payrollItemsByPeriod[p.period]);
            if (item) break;
          }
        }
        if (!item) throw new Error('Slip gaji karyawan ini belum tersedia. Hitung payroll periode terkait lebih dulu.');
      } else {
        item = myPayslips.find((s) => s.period?.name === payPeriod) || myPayslips[0] || null;
        if (!item) throw new Error('Belum ada slip gaji yang sudah dibayar untuk akun Anda.');
      }
      const slip = await getPayrollItem(item.id);
      openModal({
        title: `Slip Gaji — ${slip.employee?.name || ''}`,
        body: <PayslipContent slip={slip} />,
        footer: <PayslipPrintFooter />,
      });
    } catch (err) {
      showToast(err.message || 'Gagal membuka slip gaji.');
    }
  };

  const backBtn = (
    <button type="button" className="btn" onClick={() => navigate(pageToPath('employee-directory'))}>
      <Icon name="arrow-left" /> Kembali ke Direktori
    </button>
  );

  if (loading) {
    return (
      <>
        <PageHeader group="EMPLOYEE MANAGEMENT" title="Detail Karyawan" sub="Memuat data karyawan..." actions={backBtn} />
        <Panel title="Detail Karyawan"><div className="muted">Memuat...</div></Panel>
      </>
    );
  }

  if (!detailRow) {
    return (
      <>
        <PageHeader group="EMPLOYEE MANAGEMENT" title="Detail Karyawan" sub="Profil lengkap karyawan." actions={backBtn} />
        <Panel title="Detail Karyawan"><div className="muted">Pilih karyawan dari Direktori Karyawan.</div></Panel>
      </>
    );
  }

  const d = mapEmployeeFromApi(detailRow, empSummary ? empSummary.p - 1 : 0);
  const leaves = state.leaves.filter((l) => l.emp === d.id);

  return (
    <>
      <PageHeader
        group="EMPLOYEE MANAGEMENT"
        title={`Profil — ${d.name}`}
        sub={`${d.id} · ${d.dept} · ${d.position}`}
        actions={
          <>
            {backBtn}
            {canManage && (
              <button
                type="button"
                className="btn"
                onClick={() =>
                  openModal({
                    title: 'Ubah Karyawan',
                    body: <EmployeeFormContent employeeCode={d.id} onSaved={loadDetail} onClose={closeModal} />,
                  })
                }
              >
                <Icon name="edit" /> Lengkapi Data
              </button>
            )}
            <button type="button" className="btn" onClick={() => navigate(pageToPath('leave-requests'))}>
              <Icon name="calendar" /> Ajukan Cuti
            </button>
            <button type="button" className="btn primary" onClick={handleOpenPayslip}>
              <Icon name="file" /> Slip Gaji
            </button>
          </>
        }
      />

      <Panel title="Informasi Karyawan" sub="Profil, kontrak, dan data pribadi.">
        <div className="formgrid">
          <InfoField label="NO INDUK" value={d.id} />
          <InfoField label="Status" value={<Badge>{d.status}</Badge>} />
          <InfoField label="Departemen" value={d.dept} />
          <InfoField label="Jabatan" value={d.position} />
          <InfoField label="Email" value={d.email} />
          <InfoField label="Telepon" value={d.phone || '—'} />
          <InfoField label="Jenis Kelamin" value={d.gender || '—'} />
          <InfoField label="Tanggal Lahir" value={d.birth ? fmtDate(d.birth) : '—'} />
          <InfoField label="Atasan" value={d.manager} />
          <InfoField label="Lokasi Kerja" value={d.location || '—'} />
          <InfoField label="Tipe Kontrak" value={<Badge>{d.type}</Badge>} />
          <InfoField label="Bergabung" value={fmtDate(d.join)} />
          <InfoField label="Kontrak Berakhir" value={d.contractEnd === '-' ? 'Permanen' : fmtDate(d.contractEnd)} />
          <InfoField label="Company" value={detailRow.company || '—'} />
          <InfoField label="PTKP" value={detailRow.ptkp || '—'} />
          <InfoField label="CEK CORETAX" value={detailRow.coretax || '—'} />
          <InfoField label="NIK" value={detailRow.nik || '—'} />
          <InfoField label="Tempat Lahir" value={detailRow.birth_place || '—'} />
          <InfoField label="Pendidikan" value={detailRow.education || '—'} />
          <InfoField label="Jurusan" value={detailRow.major || '—'} />
          <InfoField label="Golongan Darah" value={detailRow.blood_type || '—'} />
          <InfoField label="Alamat" value={detailRow.address || '—'} />
          <InfoField label="Karakter (DISC)" value={detailRow.disc_character || '—'} />
          <InfoField label="Keterangan" value={detailRow.note || '—'} />
          {canManage && (
            <>
              <InfoField label="Gaji Pokok" value={FMT(d.base)} />
              <InfoField label="Bank" value={detailRow.bank_account || '—'} />
              <InfoField label="NPWP" value={detailRow.npwp || '—'} />
              <InfoField label="No. BPJS" value={detailRow.bpjs_number || '—'} />
            </>
          )}
        </div>
      </Panel>

      <Panel title="Riwayat Cuti Terakhir">
        {leaves.length > 0 ? (
          <DataTable
            cols={['Jenis', 'Periode', 'Hari', 'Status']}
            rows={leaves.slice(0, 3).map((l) => [
              l.type,
              `${fmtDate(l.start)} – ${fmtDate(l.end)}`,
              l.days,
              <Badge key="s">{l.status}</Badge>,
            ])}
          />
        ) : (
          <div className="muted">Belum ada pengajuan.</div>
        )}
      </Panel>
    </>
  );
}
