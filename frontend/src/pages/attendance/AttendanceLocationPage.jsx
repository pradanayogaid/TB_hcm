import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import { createLocationRequest, decideLocationRequest, saveLocation } from '../../api/attendance';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';

function LocationForm({ existing, onDone }) {
  const { showToast } = useToast();
  const [name, setName] = useState(existing?.name || '');
  const [latitude, setLatitude] = useState(existing?.latitude ?? '');
  const [longitude, setLongitude] = useState(existing?.longitude ?? '');
  const [radius, setRadius] = useState(existing?.radius ?? 100);
  const [payrollLocation, setPayrollLocation] = useState(existing?.payroll_location || 'WS');
  const [status, setStatus] = useState(existing?.status || 'Aktif');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!existing && window.isSecureContext && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => {
          setLatitude(p.coords.latitude.toFixed(7));
          setLongitude(p.coords.longitude.toFixed(7));
        },
        () => {}
      );
    }
  }, [existing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveLocation(
        { name, latitude: Number(latitude), longitude: Number(longitude), radius: Number(radius), payroll_location: payrollLocation, status },
        existing?.id
      );
      showToast('Lokasi kerja tersimpan.');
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
        <label className="field">Nama<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Latitude<input className="input" type="number" step="any" required value={latitude} onChange={(e) => setLatitude(e.target.value)} /></label>
        <label className="field">Longitude<input className="input" type="number" step="any" required value={longitude} onChange={(e) => setLongitude(e.target.value)} /></label>
        <label className="field">Radius (meter)<input className="input" type="number" required value={radius} onChange={(e) => setRadius(e.target.value)} /></label>
        <label className="field">
          Lokasi Payroll (WS/LK)
          <select className="select" value={payrollLocation} onChange={(e) => setPayrollLocation(e.target.value)}>
            <option value="WS">WS</option>
            <option value="LK">LK</option>
          </select>
        </label>
        <label className="field">
          Status
          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

function LocationRequestForm({ onDone }) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (c) => {
        setLatitude(c.coords.latitude.toFixed(7));
        setLongitude(c.coords.longitude.toFixed(7));
      },
      () => {},
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createLocationRequest({ name, latitude: Number(latitude), longitude: Number(longitude), reason });
      showToast('Pengajuan titik lokasi terkirim.');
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
        <label className="field">Nama Lokasi<input className="input" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="field">Latitude GPS<input className="input" type="number" step="any" required value={latitude} onChange={(e) => setLatitude(e.target.value)} /></label>
        <label className="field">Longitude GPS<input className="input" type="number" step="any" required value={longitude} onChange={(e) => setLongitude(e.target.value)} /></label>
        <label className="field">Alasan / Keterangan<input className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>Simpan</button>
      </div>
    </form>
  );
}

export default function AttendanceLocationPage() {
  const { att, canManage, syncAttendance } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncAttendance().catch(() => {});
  }, [syncAttendance]);

  const openDecideRequest = (req, status) => {
    let payrollLoc = 'WS';
    openModal({
      title: 'Keputusan Pengajuan Lokasi',
      body:
        status === 'Disetujui' ? (
          <div className="formgrid">
            <label className="field full">
              Tentukan lokasi payroll (WS/LK)
              <select className="select" defaultValue="WS" onChange={(e) => { payrollLoc = e.target.value; }}>
                <option value="WS">WS</option>
                <option value="LK">LK</option>
              </select>
            </label>
          </div>
        ) : (
          <p>Apakah pengajuan titik lokasi ini akan ditolak?</p>
        ),
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await decideLocationRequest(req.id, { status, ...(status === 'Disetujui' ? { payroll_location: payrollLoc } : {}) });
              closeModal();
              await syncAttendance();
              showToast(`Pengajuan lokasi ${status.toLowerCase()}.`);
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

  const rows = [
    ...(att.locations || []).map((l) => [
      l.name,
      `${l.latitude}, ${l.longitude}`,
      `${l.radius} m`,
      l.payroll_location || 'WS',
      <Badge key="s">{l.status}</Badge>,
      canManage ? (
        <button
          key="e"
          type="button"
          className="link"
          onClick={() =>
            openModal({
              title: 'Ubah Lokasi Kerja',
              body: <LocationForm existing={l} onDone={async () => { closeModal(); await syncAttendance(); }} />,
            })
          }
        >
          Ubah
        </button>
      ) : (
        '—'
      ),
    ]),
    ...(att.location_requests || []).map((r) => [
      <div key="n">{r.name}<br /><small>{r.employee?.name || 'Karyawan'}</small></div>,
      `${r.latitude}, ${r.longitude}`,
      '—',
      '—',
      <Badge key="s">{r.status}</Badge>,
      r.status === 'Menunggu' && canManage ? (
        <span key="a">
          <button type="button" className="link" onClick={() => openDecideRequest(r, 'Disetujui')}>Setujui</button>
          {' · '}
          <button type="button" className="link" onClick={() => openDecideRequest(r, 'Ditolak')}>Tolak</button>
        </span>
      ) : (
        '—'
      ),
    ]),
  ];

  return (
    <ListPageLayout
      group="ATTENDANCE"
      title="Lokasi Kerja"
      sub="Lokasi master dan pengajuan titik lokasi dari karyawan."
      actions={
        <>
          {canManage && (
            <button
              type="button"
              className="btn primary"
              onClick={() =>
                openModal({
                  title: 'Tambah Lokasi Kerja',
                  body: <LocationForm onDone={async () => { closeModal(); await syncAttendance(); }} />,
                })
              }
            >
              Tambah Lokasi
            </button>
          )}
          {att.me && (
            <button
              type="button"
              className="btn"
              onClick={() =>
                openModal({
                  title: 'Ajukan Titik Lokasi Kerja',
                  body: <LocationRequestForm onDone={async () => { closeModal(); await syncAttendance(); }} />,
                })
              }
            >
              Ajukan Titik Lokasi
            </button>
          )}
        </>
      }
      cols={['Lokasi / Pengaju', 'Koordinat', 'Radius', 'Kategori Payroll', 'Status', 'Aksi']}
      rows={rows}
    />
  );
}
