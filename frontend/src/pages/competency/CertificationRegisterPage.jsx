import { useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { createCertificate } from '../../api/workforce';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { TODAY, fmtDate } from '../../utils/dates';
import { certStatus } from '../../utils/payrollCalc';

function CertificateForm({ employees, certificates, onDone }) {
  const { showToast } = useToast();
  const [empCode, setEmpCode] = useState(employees[0]?.id || '');
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [issuer, setIssuer] = useState('');
  const [issued, setIssued] = useState(TODAY);
  const [expiry, setExpiry] = useState('2027-12-07');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (expiry < issued) return showToast('Masa berlaku tidak valid.');
    if (certificates.some((c) => c.number === number && c.issuer === issuer)) {
      return showToast('Nomor sertifikat sudah ada.');
    }
    setSaving(true);
    try {
      await createCertificate({ emp: empCode, name, number, issuer, issued, expiry });
      showToast('Sertifikasi tersimpan.');
      onDone();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">
          Karyawan
          <select className="select" value={empCode} onChange={(e) => setEmpCode(e.target.value)}>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.position}</option>)}
          </select>
        </label>
        <label className="field">Nama sertifikat<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Nomor sertifikat<input className="input" required value={number} onChange={(e) => setNumber(e.target.value)} /></label>
        <label className="field">Penerbit<input className="input" required value={issuer} onChange={(e) => setIssuer(e.target.value)} /></label>
        <label className="field">Tanggal terbit<input className="input" type="date" required value={issued} onChange={(e) => setIssued(e.target.value)} /></label>
        <label className="field">Berlaku sampai<input className="input" type="date" required value={expiry} onChange={(e) => setExpiry(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function CertificationRegisterPage() {
  const { state, emp, canManage, syncWorkforce } = useHcm();
  const { openModal, closeModal } = useModal();

  return (
    <ListPageLayout
      group="COMPETENCY & CERTIFICATION"
      title="Register Sertifikasi"
      sub="Dokumen dan masa berlaku kompetensi."
      actions={
        canManage ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Tambah Sertifikat',
                body: (
                  <CertificateForm
                    employees={state.employees}
                    certificates={state.certificates}
                    onDone={async () => {
                      closeModal();
                      await syncWorkforce();
                    }}
                  />
                ),
              })
            }
          >
            <Icon name="plus" /> Tambah Sertifikat
          </button>
        ) : null
      }
      cols={['Karyawan', 'Sertifikat', 'Nomor', 'Penerbit', 'Terbit', 'Berlaku sampai', 'Status']}
      rows={state.certificates.map((c) => {
        const st = certStatus(c);
        const color = st === 'Valid' ? 'green' : st === 'Kedaluwarsa' ? 'red' : 'orange';
        return [
          <AvatarCell employee={emp(c.emp)} key="e" />,
          c.name,
          c.number,
          c.issuer,
          fmtDate(c.issued),
          fmtDate(c.expiry),
          <Badge key="s" color={color}>{st}</Badge>,
        ];
      })}
    />
  );
}
