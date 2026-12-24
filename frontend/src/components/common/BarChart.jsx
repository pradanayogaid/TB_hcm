export default function BarChart({ values, labels, secondary }) {
  const max = Math.max(...values, ...(secondary || [0]), 1) * 1.08;
  return (
    <>
      <div className="chart">
        {values.map((v, i) => (
          <div className="barbox" key={i}>
            <div className="bar" style={{ height: `${Math.max(4, (v / max) * 100)}%` }} title={String(v)} />
            {secondary && (
              <div
                className="bar light"
                style={{ height: `${Math.max(3, (secondary[i] / max) * 100)}%` }}
                title={String(secondary[i])}
              />
            )}
          </div>
        ))}
      </div>
      <div className="chartlabel">
        {labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </div>
    </>
  );
}
