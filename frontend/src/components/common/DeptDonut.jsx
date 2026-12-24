const COLORS = ['#0b70ea', '#a8d3f8', '#ffb15e', '#9674e8', '#8bdfbc', '#f48fb1'];

export default function DeptDonut({ employees = [] }) {
  const map = {};
  employees.forEach((e) => {
    map[e.dept] = (map[e.dept] || 0) + 1;
  });
  const entries = Object.entries(map);
  const total = employees.length || 1;
  let acc = 0;
  const stops = entries
    .map(([, v], i) => {
      const from = (acc / total) * 100;
      acc += v;
      const to = (acc / total) * 100;
      return `${COLORS[i % COLORS.length]} ${from}% ${to}%`;
    })
    .join(',');

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
      <div
        className="donut"
        style={{ background: stops ? `conic-gradient(${stops})` : 'var(--line)' }}
      >
        <div className="donut-inner">
          {employees.length}
          <small>Karyawan</small>
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 140 }}>
        {entries.map(([k, v], i) => (
          <div className="colorline" key={k}>
            <span className="colored-label">
              <em style={{ background: COLORS[i % COLORS.length] }} />
              {k}
            </span>
            <b>{v}</b>
          </div>
        ))}
      </div>
    </div>
  );
}
