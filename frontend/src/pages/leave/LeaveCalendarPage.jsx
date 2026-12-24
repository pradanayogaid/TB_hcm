import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import Icon from '../../components/common/Icon';
import { LeaveCreateForm } from './LeaveRequestsPage';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { TODAY } from '../../utils/dates';

function categoryOf(type) {
  if (/Sakit/i.test(type)) return 'sakit';
  if (/Izin/i.test(type)) return 'izin';
  return 'cuti';
}

const LABELS = { cuti: 'Cuti', izin: 'Izin', sakit: 'Sakit', libur: 'Libur' };

export default function LeaveCalendarPage() {
  const { state, emp, syncLeaves } = useHcm();
  const { openModal, closeModal } = useModal();
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const monthLabel = monthCursor.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = offset - 1; i >= 0; i--) cells.push({ day: prevDays - i, other: true, iso: null });
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, other: false, iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
  }
  let extra = 1;
  while (cells.length % 7 !== 0) cells.push({ day: extra++, other: true, iso: null });

  const openDayDetail = (iso) => {
    const leaves = state.leaves.filter((l) => l.start <= iso && iso <= l.end && l.status !== 'Ditolak');
    const holidays = state.holidays.filter((h) => h.date === iso && h.status === 'Aktif');
    const items = [
      ...leaves.map((l) => ({
        category: categoryOf(l.type),
        name: emp(l.emp).name,
        type: l.type,
        detail: l.no,
        status: l.status,
      })),
      ...holidays.map((h) => ({
        category: 'libur',
        name: h.name,
        type: 'Hari Libur',
        detail: h.type || 'Libur nasional',
        status: 'Aktif',
      })),
    ];

    openModal({
      title: `Detail Kalender — ${iso.split('-').reverse().join('/')}`,
      body: items.length ? (
        <div className="cal-detail-list">
          {items.map((item, idx) => (
            <div className="cal-detail-item" key={idx}>
              <span className={`cal-dot ${item.category}`} />
              <div className="cal-detail-info">
                <strong>{item.name}</strong>
                <small>{LABELS[item.category]} · {item.type}</small>
                <small>{item.detail} · {item.status}</small>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="muted">Tidak ada cuti, izin, sakit, atau libur pada tanggal ini.</div>
      ),
    });
  };

  return (
    <>
      <PageHeader
        group="LEAVE MANAGEMENT"
        title="Kalender Cuti"
        sub="Kalender cuti, izin, sakit, dan hari libur."
        actions={
          <button
            type="button"
            className="btn primary"
            onClick={() =>
              openModal({
                title: 'Ajukan Cuti / Izin',
                body: (
                  <LeaveCreateForm
                    employees={state.employees}
                    leaveTypes={state.leaveTypes}
                    balances={state.balances}
                    holidays={state.holidays}
                    onDone={async () => {
                      closeModal();
                      await syncLeaves();
                    }}
                  />
                ),
              })
            }
          >
            <Icon name="plus" /> Ajukan Cuti
          </button>
        }
      />

      <Panel title="Kalender">
        <div className="leave-calendar">
          <div className="leave-calendar-top">
            <strong>{monthLabel}</strong>
            <div className="leave-calendar-nav">
              <button
                type="button"
                className="calendar-nav-btn"
                aria-label="Bulan sebelumnya"
                onClick={() => setMonthCursor(new Date(year, month - 1, 1))}
              >
                ‹
              </button>
              <button
                type="button"
                className="calendar-today-btn"
                onClick={() => {
                  const n = new Date();
                  setMonthCursor(new Date(n.getFullYear(), n.getMonth(), 1));
                }}
              >
                Hari ini
              </button>
              <button
                type="button"
                className="calendar-nav-btn"
                aria-label="Bulan berikutnya"
                onClick={() => setMonthCursor(new Date(year, month + 1, 1))}
              >
                ›
              </button>
            </div>
          </div>

          <div className="legend leave-calendar-legend">
            <span><b className="legend-cuti" />Cuti</span>
            <span><b className="legend-izin" />Izin</span>
            <span><b className="legend-sakit" />Sakit</span>
            <span><b className="legend-libur" />Libur</span>
          </div>

          <div className="cal">
            <div className="cal-week">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="cal-grid">
              {cells.map((c, idx) => {
                if (c.other) {
                  return <div className="cal-day other" key={idx}><div className="dnum">{c.day}</div></div>;
                }
                const leaves = state.leaves.filter((l) => l.start <= c.iso && c.iso <= l.end && l.status !== 'Ditolak');
                const holidays = state.holidays.filter((h) => h.date === c.iso && h.status === 'Aktif');
                const categories = new Set([
                  ...leaves.map((l) => categoryOf(l.type)),
                  ...(holidays.length ? ['libur'] : []),
                ]);
                const dots = ['cuti', 'izin', 'sakit', 'libur'].filter((cat) => categories.has(cat));
                return (
                  <button
                    key={c.iso}
                    type="button"
                    className={`cal-day cal-day-button ${c.iso === TODAY ? 'today' : ''} ${dots.length ? 'has-events' : ''}`}
                    aria-label={`Lihat kejadian tanggal ${c.day}`}
                    onClick={() => openDayDetail(c.iso)}
                  >
                    <div className="dnum">{c.day}</div>
                    <div className="cal-dots">
                      {dots.map((cat) => <span key={cat} className={`cal-dot ${cat}`} title={cat} />)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Panel>
      <p className="footnote">Klik tanggal untuk melihat seluruh kejadian pada tanggal tersebut.</p>
    </>
  );
}
