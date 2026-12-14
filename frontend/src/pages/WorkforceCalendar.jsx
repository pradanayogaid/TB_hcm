import { legacy } from '../legacy/globals';
import { PageHead, Panel, DataTable, Badge, AvatarCell } from './ui.jsx';

// Halaman pertama yang sudah murni React (sebelumnya digambar hcm.js). Isi dan alur sama dengan versi lama.
const DAYS = Array.from({ length: 14 }, (_, i) => `2026-12-${String(i + 7).padStart(2, '0')}`);

export default function WorkforceCalendar() {
  const { state } = legacy;
  const rows = state.employees.map(e => [
    <AvatarCell key="e" e={e} />,
    ...DAYS.map(d => {
      const a = legacy.activeAssignment(e.id, d)[0];
      const onLeave = state.leaves.some(l => l.emp === e.id && l.status === 'Disetujui' && l.start <= d && l.end >= d);
      if (onLeave) return <Badge key={d} color="orange">C</Badge>;
      if (a) return <span key={d} title={legacy.project(a.project).name}><Badge color="blue">P</Badge></span>;
      return '—';
    }),
  ]);

  return (
    <>
      <PageHead
        title="Kalender Penugasan"
        sub="Jadwal 7–20 Desember 2026 · skenario demo"
        actions={<button className="btn primary" onClick={() => legacy.go('workforce-assignments')}>Kelola Penugasan</button>}
      />
      <Panel title="Jadwal Personel" sub="P = proyek / produksi; C = cuti.">
        <DataTable cols={['Karyawan', ...DAYS.map(d => d.slice(-2))]} rows={rows} />
      </Panel>
    </>
  );
}
