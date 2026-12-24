import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import {
  createCorrection,
  decideCorrection,
  deleteCorrection,
  updateCorrectionReason,
} from '../../api/attendance';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { day } from '../../utils/dates';

function CorrectionForm({ activeLocations, onDone }) {
  const { showToast } = useToast();
  const [type, setType] = useState('Koreksi');
  const [locationId, setLocationId] = useState(String(activeLocations[0]?.id || ''));
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [clockIn, setClockIn] = useState('');
  const [clockOut, setClockOut] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const isDuty = type === 'Dinas Luar Kota';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isDuty && !activeLocations.length) {
      return showToast('Belum ada lokasi aktif yang disetujui HRD.');
    }
    setSaving(true);
    try {
      await createCorrection({
        type,
        location_id: isDuty ? locationId : undefined,
        date,
        end_date: isDuty ? endDate : undefined,
        clock_in: clockIn,
        clock_out: clockOut || undefined,
        reason,
      });
      showToast('Pengajuan koreksi tersimpan.');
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
          Jenis Pengajuan
          <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="Koreksi">Koreksi Absensi</option>
            <option value="Dinas Luar Kota">Dinas Luar Kota</option>
          </select>
        </label>
        {isDuty && (
          <label className="field">
            Lokasi Kerja
            <select className="select" required value={locationId} onChange={(e) => setLocationId(e.target.value)}>
              {activeLocations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
        )}
        <label className="field">
          {isDuty ? 'Tanggal Mulai' : 'Tanggal'}
          <input className="input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        {isDuty && (
          <label className="field">
            Tanggal Selesai
            <input className="input" type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
        )}
        <label className="field">
          Jam Masuk
          <input className="input" type="time" required value={clockIn} onChange={(e) => setClockIn(e.target.value)} />
        </label>
        <label className="field">
          Jam Pulang
          <input className="input" type="time" required={isDuty} value={clockOut} onChange={(e) => setClockOut(e.target.value)} />
        </label>
        <label className="field full">
          Alasan / Tujuan
          <input className="input" required value={reason} onChange={(e) => setReason(e.target.value)} />
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function AttendanceCorrectionPage() {
  const { att, canManage, syncAttendance } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncAttendance().catch(() => {});
  }, [syncAttendance]);

  const handleDecision = async (c, status) => {
    if (!window.confirm(`Tandai pengajuan sebagai ${status}?`)) return;
    try {
      await decideCorrection(c.id, status);
      await syncAttendance();
      showToast(`Pengajuan ${status.toLowerCase()}.`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const openReasonModal = (c) => {
    let reasonText = c.reason || '';
    openModal({
      title: 'Keterangan Keterlambatan',
      body: (
        <div className="formgrid">
          <label className="field full">
            Keterangan telat (alasan keterlambatan)
            <input
              className="input"
              required
              defaultValue={reasonText}
              onChange={(e) => { reasonText = e.target.value; }}
            />
          </label>
        </div>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await updateCorrectionReason(c.id, reasonText);
              closeModal();
              await syncAttendance();
              showToast('Keterangan keterlambatan tersimpan.');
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

  const openDeleteModal = (c) => {
    openModal({
      title: 'Hapus Koreksi Absensi',
      body: (
        <p>
          Koreksi <b>{c.type || 'Koreksi'}</b> tanggal <b>{day(c.date || '')}</b> akan dihapus permanen. Lanjutkan?
        </p>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await deleteCorrection(c.id);
              closeModal();
              await syncAttendance();
              showToast('Koreksi absensi dihapus.');
            } catch (err) {
              showToast(err.message);
            }
          }}
        >
          Hapus
        </button>
      ),
    });
  };

  const activeLocations = (att.locations || []).filter((l) => l.status === 'Aktif');

  return (
    <ListPageLayout
      group="ATTENDANCE"
      title="Koreksi Absensi"
      sub="Koreksi dan dinas luar kota diputuskan atasan langsung atau HRD."
      actions={
        att.me ? (
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Ajukan Koreksi / Dinas Luar Kota',
                body: (
                  <CorrectionForm
                    activeLocations={activeLocations}
                    onDone={async () => {
                      closeModal();
                      await syncAttendance();
                    }}
                  />
                ),
              })
            }
          >
            Ajukan Koreksi / Dinas
          </button>
        ) : null
      }
      cols={['Karyawan', 'Jenis', 'Tanggal', 'Masuk', 'Pulang', 'Alasan', 'Status', 'Aksi']}
      rows={(att.corrections || []).map((c) => {
        const isOwnLate = c.type === 'Terlambat' && c.status === 'Menunggu' && String(c.employee_id) === String(att.me);
        const canDecide =
          !isOwnLate &&
          c.status === 'Menunggu' &&
          c.employee_id !== att.me &&
          (canManage || c.employee?.manager_id === att.me);

        const actions = [];
        if (isOwnLate) {
          actions.push(
            <button key="r" type="button" className="link" onClick={() => openReasonModal(c)}>
              Isi Keterangan
            </button>
          );
        } else if (canDecide) {
          actions.push(
            <button key="ok" type="button" className="link" onClick={() => handleDecision(c, 'Disetujui')}>
              Setujui
            </button>,
            <button key="no" type="button" className="link" onClick={() => handleDecision(c, 'Ditolak')}>
              Tolak
            </button>
          );
        }
        if (canManage) {
          actions.push(
            <button key="del" type="button" className="link" onClick={() => openDeleteModal(c)}>
              Hapus
            </button>
          );
        }

        return [
          <div key="w"><b>{c.employee?.name}</b><div className="muted">{c.employee?.code}</div></div>,
          c.type || 'Koreksi',
          c.end_date && c.end_date !== c.date ? `${day(c.date)} – ${day(c.end_date)}` : day(c.date),
          c.clock_in || '—',
          c.clock_out || '—',
          c.reason ? c.reason : <span key="m" className="muted">Belum ada keterangan</span>,
          <Badge key="s">{c.status}</Badge>,
          actions.length > 0 ? (
            <span key="a">
              {actions.map((el, idx) => (
                <span key={idx}>{idx > 0 ? ' · ' : ''}{el}</span>
              ))}
            </span>
          ) : (
            '—'
          ),
        ];
      })}
    />
  );
}
