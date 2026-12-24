import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Panel from '../../components/common/Panel';
import DataTable from '../../components/common/DataTable';
import Badge from '../../components/common/Badge';
import {
  cancelProcess,
  createPaklaring,
  createProcess,
  deleteDocument,
  deletePaklaring,
  rescheduleProcess,
  sendPaklaring,
  updateDocumentStatus,
  updateProcessChecklist,
} from '../../api/records';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { day, todayLocalIso } from '../../utils/dates';

function PaklaringForm({ employees, onDone }) {
  const { showToast } = useToast();
  const [employeeId, setEmployeeId] = useState(String(employees[0]?._id || ''));
  const [issueDate, setIssueDate] = useState(todayLocalIso());
  const [endDate, setEndDate] = useState(todayLocalIso());
  const [masaKerja, setMasaKerja] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createPaklaring({
        employee_id: employeeId,
        issue_date: issueDate,
        end_date: endDate,
        masa_kerja: masaKerja || null,
      });
      showToast('Paklaring berhasil dibuat.');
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
          <select className="select" required value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => <option key={e._id} value={e._id}>{e.id} - {e.name}</option>)}
          </select>
        </label>
        <label className="field">
          Tanggal Surat
          <input className="input" type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} />
        </label>
        <label className="field">
          Tanggal Akhir Kerja
          <input className="input" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </label>
        <label className="field full">
          Masa Kerja (kosongkan = otomatis)
          <input className="input" placeholder="contoh: 1 September 2026 s.d. 1 Desember 2026" value={masaKerja} onChange={(e) => setMasaKerja(e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function EmployeeOffboardingPage() {
  const { state, records, paklarings, canManage, syncRecords, syncPaklarings } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncRecords().catch(() => {});
    syncPaklarings().catch(() => {});
  }, [syncRecords, syncPaklarings]);

  const processes = records.processes.filter((p) => p.type === 'offboarding');
  const offeringDocs = records.documents.filter((d) => d.type === 'Offering Letter');
  const activeEmployees = state.employees.filter((e) => e._id);

  const openStartProcess = () => {
    let empId = String(activeEmployees[0]?._id || '');
    let date = todayLocalIso();
    let reason = '';
    openModal({
      title: 'Mulai Proses Pengakhiran Kerja',
      body: (
        <div className="formgrid">
          <label className="field">
            Karyawan
            <select className="select" defaultValue={empId} onChange={(e) => { empId = e.target.value; }}>
              {activeEmployees.map((e) => <option key={e._id} value={e._id}>{e.id} - {e.name}</option>)}
            </select>
          </label>
          <label className="field">
            Tanggal Keluar
            <input className="input" type="date" defaultValue={date} onChange={(e) => { date = e.target.value; }} />
          </label>
          <label className="field full">
            Alasan
            <input className="input" required onChange={(e) => { reason = e.target.value; }} />
          </label>
        </div>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await createProcess({ employee_id: empId, date, reason, type: 'offboarding' });
              closeModal();
              await syncRecords();
              showToast('Proses pengakhiran kerja dimulai.');
            } catch (err) {
              showToast(err.message);
            }
          }}
        >
          Simpan
        </button>
      ),
    });
  };

  const openSendPaklaring = (p) => {
    let email = p.employee?.email || '';
    openModal({
      title: 'Kirim Paklaring ke /karir',
      body: (
        <div className="formgrid">
          <label className="field full">
            Email akun /karir
            <div className="muted">Paklaring akan muncul di akun /karir dengan email ini.</div>
            <input className="input" type="email" defaultValue={email} onChange={(e) => { email = e.target.value; }} />
          </label>
        </div>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await sendPaklaring(p.id, email);
              closeModal();
              await syncPaklarings();
              showToast('Paklaring dikirim ke /karir.');
            } catch (err) {
              showToast(err.message);
            }
          }}
        >
          Kirim
        </button>
      ),
    });
  };

  return (
    <ListPageLayout
      group="EMPLOYEE MANAGEMENT"
      title="Pengakhiran Kerja"
      sub="Kelola proses pengakhiran kerja dan dokumen terkait."
      actions={
        canManage ? (
          <button type="button" className="btn primary" onClick={openStartProcess}>
            Mulai Proses
          </button>
        ) : null
      }
      cols={['Karyawan', 'Posisi', 'Tanggal', 'Alasan', 'Checklist', 'Status', 'Aksi']}
      rows={processes.map((p) => [
        <div key="w"><b>{p.employee?.name}</b><div className="muted">{p.employee?.code}</div></div>,
        p.employee?.position?.title || '—',
        day(p.date),
        p.reason || '—',
        `${p.checklist.filter((c) => c.done).length}/${p.checklist.length}`,
        <Badge key="s">{p.status}</Badge>,
        p.status === 'Selesai' ? (
          '—'
        ) : (
          <span key="a">
            <button
              type="button"
              className="link"
              onClick={async () => {
                const done = p.checklist.map((_, i) => i);
                try {
                  await updateProcessChecklist(p.id, done);
                  await syncRecords();
                  showToast('Checklist diselesaikan.');
                } catch (err) {
                  showToast(err.message);
                }
              }}
            >
              Selesaikan Checklist
            </button>
            {' · '}
            <button
              type="button"
              className="link"
              onClick={async () => {
                const d = window.prompt('Tanggal baru (YYYY-MM-DD):', String(p.date || '').slice(0, 10));
                if (!d) return;
                try {
                  await rescheduleProcess(p.id, d);
                  await syncRecords();
                  showToast('Tanggal diperbarui.');
                } catch (err) {
                  showToast(err.message);
                }
              }}
            >
              Ubah Tanggal
            </button>
            {' · '}
            <button
              type="button"
              className="link"
              onClick={async () => {
                if (!window.confirm('Batalkan proses ini?')) return;
                try {
                  await cancelProcess(p.id);
                  await syncRecords();
                  showToast('Proses dibatalkan.');
                } catch (err) {
                  showToast(err.message);
                }
              }}
            >
              Batalkan
            </button>
          </span>
        ),
      ])}
      extraPanels={
        <>
          <Panel title="Offering Letter" sub="Dokumen Offering Letter karyawan.">
            <DataTable
              cols={['Karyawan', 'Nomor', 'Diunggah', 'Status', 'Aksi']}
              rows={offeringDocs.map((d) => [
                <b key="n">{d.employee?.name}</b>,
                d.number || '—',
                day(d.created_at),
                <Badge key="s">{d.status}</Badge>,
                <span key="a">
                  <a className="link" href={`/api/documents/${d.id}/download`}>Unduh</a>{' '}
                  <button
                    type="button"
                    className="link"
                    onClick={async () => {
                      const next = window.prompt('Status (Menunggu / Terverifikasi / Perlu Perbarui):', d.status);
                      if (!next) return;
                      try {
                        await updateDocumentStatus(d.id, next);
                        await syncRecords();
                        showToast('Status diperbarui.');
                      } catch (err) {
                        showToast(err.message);
                      }
                    }}
                  >
                    Status
                  </button>{' '}
                  <button
                    type="button"
                    className="link"
                    onClick={async () => {
                      if (!window.confirm('Hapus dokumen ini?')) return;
                      try {
                        await deleteDocument(d.id);
                        await syncRecords();
                        showToast('Dokumen dihapus.');
                      } catch (err) {
                        showToast(err.message);
                      }
                    }}
                  >
                    Hapus
                  </button>
                </span>,
              ])}
            />
          </Panel>

          <Panel
            title="Paklaring"
            sub="Surat keterangan kerja; kirim manual ke portal /karir karyawan."
            extra={
              canManage ? (
                <button
                  type="button"
                  className="btn primary"
                  onClick={() =>
                    openModal({
                      title: 'Buat Paklaring',
                      body: (
                        <PaklaringForm
                          employees={activeEmployees}
                          onDone={async () => {
                            closeModal();
                            await syncPaklarings();
                          }}
                        />
                      ),
                    })
                  }
                >
                  Buat Paklaring
                </button>
              ) : null
            }
          >
            <DataTable
              cols={['Karyawan', 'Nomor', 'Tanggal', 'Masa Kerja', 'Status', 'Aksi']}
              rows={paklarings.map((p) => [
                <div key="w"><b>{p.employee?.name || '-'}</b><div className="muted">{p.employee?.code || ''}</div></div>,
                p.number,
                day(p.issue_date),
                p.masa_kerja,
                <Badge key="s">{p.status}</Badge>,
                <span key="a">
                  <a className="link" href={p.document_url} target="_blank" rel="noopener noreferrer">Lihat Paklaring</a>{' '}
                  {p.status === 'Draft' && (
                    <button type="button" className="link" onClick={() => openSendPaklaring(p)}>Kirim ke /karir</button>
                  )}{' '}
                  <button
                    type="button"
                    className="link"
                    onClick={async () => {
                      if (!window.confirm('Hapus paklaring ini?')) return;
                      try {
                        await deletePaklaring(p.id);
                        await syncPaklarings();
                        showToast('Paklaring dihapus.');
                      } catch (err) {
                        showToast(err.message);
                      }
                    }}
                  >
                    Hapus
                  </button>
                </span>,
              ])}
            />
          </Panel>
        </>
      }
    />
  );
}
