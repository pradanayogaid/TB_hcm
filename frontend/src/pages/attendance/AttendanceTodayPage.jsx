import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import DataTable from '../../components/common/DataTable';
import SerlokMap from '../../components/common/SerlokMap';
import { clockAttendance, deleteAttendance } from '../../api/attendance';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { day } from '../../utils/dates';

function toMins(t) {
  const [h, m] = String(t || '').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function ClockInSerlokForm({ locations, isLateIn, onDone }) {
  const { showToast } = useToast();
  const [locationId, setLocationId] = useState(String(locations[0]?.id || ''));
  const [reason, setReason] = useState('');
  const [coords, setCoords] = useState({ latitude: null, longitude: null, accuracy: null });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (coords.latitude == null || coords.longitude == null) {
      return showToast('Titik lokasi GPS belum terdeteksi. Klik peta atau izinkan GPS.');
    }
    setSaving(true);
    try {
      const res = await clockAttendance({
        intent: 'in',
        location_id: locationId,
        latitude: Number(coords.latitude.toFixed(7)),
        longitude: Number(coords.longitude.toFixed(7)),
        accuracy: coords.accuracy ? Math.round(coords.accuracy) : null,
        ...(isLateIn ? { reason } : {}),
      });
      showToast(res?.message || 'Absen masuk tercatat.');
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
          Lokasi Kerja
          <select className="select" required value={locationId} onChange={(e) => setLocationId(e.target.value)}>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </label>
        {isLateIn && (
          <label className="field">
            Keterangan telat
            <input
              className="input"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
        )}
        <SerlokMap draggable onChange={setCoords} />
        <p className="muted serlok-wrap">
          Marker mengikuti GPS perangkat. Geser marker bila perlu; absen hanya diterima di dalam radius lokasi terpilih.
        </p>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function AttendanceTodayPage() {
  const { state, att, canManage, syncAttendance } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncAttendance().catch((err) => showToast(err.message));
  }, [syncAttendance, showToast]);

  const todayRows = (att.attendances || []).filter(
    (a) => String(a.date).slice(0, 10) === String(att.today).slice(0, 10)
  );

  const handleClock = () => {
    const mine = todayRows.find((a) => String(a.employee_id) === String(att.me));
    if (mine && mine.clock_out) return showToast('Absensi hari ini sudah lengkap.');

    const myEmp = state.employees.find((e) => String(e._id) === String(att.me));
    const myShift =
      (att.shifts || []).find((s) => String(s.id) === String(myEmp?.shift_id || '')) ||
      (att.shifts || []).find((s) => s.status === 'Aktif');

    if (mine && !mine.clock_out) {
      openModal({
        title: 'Absen Pulang',
        body: (
          <div>
            <p>
              Absen masuk tercatat pukul <b>{mine.clock_in || '-'}</b>.
              {myShift && (
                <>
                  {' '}Jam pulang shift: <b>{String(myShift.end_time).slice(0, 5)}</b>.
                </>
              )}
            </p>
            <p className="muted">
              Absen pulang hanya dapat dilakukan setelah jam pulang shift. Sebelum jam pulang, absen pulang akan ditolak.
            </p>
          </div>
        ),
        footer: (
          <button
            type="button"
            className="btn primary"
            onClick={async () => {
              try {
                const res = await clockAttendance({ intent: 'out' });
                closeModal();
                await syncAttendance(att.today?.slice(0, 7));
                showToast(res?.message || 'Absen pulang tercatat.');
              } catch (err) {
                showToast(err.message);
              }
            }}
          >
            Absen Pulang
          </button>
        ),
      });
      return;
    }

    const activeLocations = (att.locations || []).filter((l) => l.status === 'Aktif');
    if (!activeLocations.length) {
      return showToast('Belum ada lokasi kerja aktif. Hubungi HRD.');
    }

    const jakartaHM = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
      .format(new Date())
      .replace(/^24:/, '00:');

    const isLateIn =
      !!myShift && toMins(jakartaHM) - toMins(myShift.start_time) > (Number(myShift.tolerance) || 0);

    openModal({
      title: 'Absen Masuk — Serlok Lokasi',
      body: (
        <ClockInSerlokForm
          locations={activeLocations}
          isLateIn={isLateIn}
          onDone={async () => {
            closeModal();
            await syncAttendance(att.today?.slice(0, 7));
          }}
        />
      ),
    });
  };

  const handleDelete = (a) => {
    openModal({
      title: 'Hapus Absensi',
      body: (
        <p>
          Absensi <b>{a.employee?.name || 'karyawan'}</b>
          {a.date ? <> tanggal <b>{day(a.date)}</b></> : null} akan dihapus permanen. Lanjutkan?
        </p>
      ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await deleteAttendance(a.id);
              closeModal();
              await syncAttendance();
              showToast('Absensi dihapus.');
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

  return (
    <>
      <PageHeader
        group="ATTENDANCE"
        title="Absensi Hari Ini"
        sub="Absen memakai lokasi perangkat dan harus di dalam radius lokasi kerja."
        actions={
          att.me ? (
            <button type="button" className="btn primary" onClick={handleClock}>
              Absen Masuk / Pulang
            </button>
          ) : null
        }
      />
      <Panel title={`Kehadiran ${day(att.today)}`} sub="Data dari server (WIB).">
        <DataTable
          cols={['Karyawan', 'Tanggal', 'Masuk', 'Pulang', 'Terlambat', 'Lokasi', 'Aksi']}
          rows={todayRows.map((a) => [
            <div key="w"><b>{a.employee?.name}</b><div className="muted">{a.employee?.code}</div></div>,
            day(a.date),
            a.clock_in || '—',
            a.clock_out || '—',
            a.late_minutes ? `${a.late_minutes} mnt` : '—',
            a.location_name || 'Koreksi',
            canManage ? (
              <button key="d" type="button" className="link" onClick={() => handleDelete(a)}>
                Hapus
              </button>
            ) : (
              '—'
            ),
          ])}
        />
      </Panel>
    </>
  );
}
