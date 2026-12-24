export default function StatLine({ stats }) {
  if (!stats || stats.length === 0) return null;
  return (
    <div className="statline">
      {stats.map((s, idx) => (
        <div className="mini" key={idx}>
          {s.label}
          <b>{s.value}</b>
          {s.sub && <small>{s.sub}</small>}
        </div>
      ))}
    </div>
  );
}
