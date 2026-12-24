import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import SerlokMap from '../../components/common/SerlokMap';
import {
  createLocationRequest,
  decideLocationRequest,
  deleteLocation,
  saveLocation,
} from '../../api/attendance';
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
        {
          name,
          latitude: Number(latitude),
          longitude: Number(longitude),
          radius: Number(radius),
          payroll_location: payrollLocation,
          status,
        },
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
  const [reason, setReason] = useState('');
  const [coords, setCoords] = useState({ latitude: null, longitude: null, accuracy: null });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (coords.latitude == null || coords.longitude == null) {
      return showToast('Titik lokasi belum dipilih pada peta.');
    }
    setSaving(true);
    try {
      await createLocationRequest({
        name,
        latitude: Number(coords.latitude.toFixed(7)),
        longitude: Number(coords.longitude.toFixed(7)),
        accuracy: coords.accuracy ? Math.round(coords.accuracy) : null,
        reason,
      });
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
        <label className="field">Alasan / Keterangan<input className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <SerlokMap draggable onChange={setCoords} />
        <p className="muted serlok-wrap">
          Geser marker ke titik lokasi kerja Anda. Koordinat diambil dari GPS perangkat, tanpa mengetik manual.
        </p>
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

  const openViewMap = (r) => {
    openModal({
      title: `Titik Lokasi — ${r.name}`,
      body: (
        <div>
          <p className="muted" style={{ marginBottom: 10 }}>
            {r.employee?.name || 'Karyawan'} · {r.status}
            {r.accuracy ? ` · akurasi ±${Math.round(r.accuracy)} m` : ''}
          </p>
          <SerlokMap
            latitude={Number(r.latitude)}
            longitude={Number(r.longitude)}
            accuracy={r.accuracy}
            draggable={false}
          />
        </div>
      ),
    });
  };

  const openDecideRequest = (req, status) => {
    let payrollLoc = 'WS';
    let radius = 100;
    openModal({
      title: 'Keputusan Pengajuan Lokasi',
      body:
        status === 'Disetujui' ? (
          <div className="formgrid">
            <p className="serlok-wrap">Tentukan lokasi payroll (WS/LK) dan radius absensi:</p>
            <label className="field">
              Lokasi Payroll
              <select className="select" defaultValue="WS" onChange={(e) => { payrollLoc = e.target.value; }}>
                <option value="WS">WS</option>
                <option value="LK">LK</option>
              </select>
            </label>
            <label className="field">
              Radius (meter)
              <input className="input" type="number" defaultValue={100} min="10" onChange={(e) => { radius = Number(e.target.value); }} />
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
              await decideLocationRequest(req.id, {
                status,
                ...(status === 'Disetujui' ? { payroll_location: payrollLoc, radius } : {}),
              });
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

  const openDeleteLocation = (l) => {
    openModal({
      title: 'Hapus Lokasi Kerja',
      body: <p>Lokasi <b>{l.name}</b> akan dihapus permanen. Lanjutkan?</p>,
      footer: (
        <button
          type="button"
          className="btn primary"
          onClick={async () => {
            try {
              await deleteLocation(l.id);
              closeModal();
              await syncAttendance();
              showToast('Lokasi kerja dihapus.');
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

  const rows = [
    ...(att.locations || []).map((l) => [
      l.name,
      `${l.latitude}, ${l.longitude}`,
      `${l.radius} m`,
      l.payroll_location || 'WS',
      <Badge key="s">{l.status}</Badge>,
      canManage ? (
        <span key="a">
          <button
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
          {' · '}
          <button type="button" className="link" onClick={() => openDeleteLocation(l)}>
            Hapus
          </button>
        </span>
      ) : (
        '—'
      ),
    ]),
    ...(att.location_requests || []).map((r) => [
      <div key="n">{r.name}<br /><small>{r.employee?.name || 'Karyawan'}</small></div>,
      <div key="c">
        {r.latitude}, {r.longitude}
        {r.accuracy ? <><br /><small>Akurasi ±{Math.round(r.accuracy)} m</small></> : null}
      </div>,
      '—',
      '—',
      <Badge key="s">{r.status}</Badge>,
      <span key="a">
        <button type="button" className="link" onClick={() => openViewMap(r)}>Lihat Peta</button>
        {r.status === 'Menunggu' && canManage && (
          <>
            {' · '}
            <button type="button" className="link" onClick={() => openDecideRequest(r, 'Disetujui')}>Setujui</button>
            {' · '}
            <button type="button" className="link" onClick={() => openDecideRequest(r, 'Ditolak')}>Tolak</button>
          </>
        )}
      </span>,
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
