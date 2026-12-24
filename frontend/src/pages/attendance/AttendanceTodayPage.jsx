import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import DataTable from '../../components/common/DataTable';
import { clockAttendance } from '../../api/attendance';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { day } from '../../utils/dates';

function ClockInLocationForm({ locations, onDone }) {
  const { showToast } = useToast();
  const [locationId, setLocationId] = useState(String(locations[0]?.id || ''));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await clockAttendance({ location_id: locationId });
      showToast(res?.message || 'Absensi tercatat.');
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
        <label className="field full">
          Lokasi Kerja
          <select className="select" required value={locationId} onChange={(e) => setLocationId(e.target.value)}>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function AttendanceTodayPage() {
  const { att, syncAttendance } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncAttendance().catch((err) => showToast(err.message));
  }, [syncAttendance, showToast]);

  const todayRows = (att.attendances || []).filter(
    (a) => String(a.date).slice(0, 10) === String(att.today).slice(0, 10)
  );

  const handleClock = async () => {
    const mine = todayRows.find((a) => String(a.employee_id) === String(att.me));
    if (mine && mine.clock_out) return showToast('Absensi hari ini sudah lengkap.');

    if (mine && !mine.clock_out) {
      try {
        const res = await clockAttendance({});
        await syncAttendance(att.today?.slice(0, 7));
        showToast(res?.message || 'Absen pulang tercatat.');
      } catch (err) {
        showToast(err.message);
      }
      return;
    }

    const activeLocations = (att.locations || []).filter((l) => l.status === 'Aktif');
    if (!activeLocations.length) {
      return showToast('Belum ada lokasi kerja aktif. Hubungi HRD.');
    }

    openModal({
      title: 'Pilih Lokasi Kerja untuk Absen Masuk',
      body: (
        <ClockInLocationForm
          locations={activeLocations}
          onDone={async () => {
            closeModal();
            await syncAttendance(att.today?.slice(0, 7));
          }}
        />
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
          cols={['Karyawan', 'Tanggal', 'Masuk', 'Pulang', 'Terlambat', 'Lokasi']}
          rows={todayRows.map((a) => [
            <div key="w"><b>{a.employee?.name}</b><div className="muted">{a.employee?.code}</div></div>,
            day(a.date),
            a.clock_in || '—',
            a.clock_out || '—',
            a.late_minutes ? `${a.late_minutes} mnt` : '—',
            a.location_name || 'Koreksi',
          ])}
        />
      </Panel>
    </>
  );
}
