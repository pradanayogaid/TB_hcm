export default function InfoField({ label, value }) {
  return (
    <div className="info-item">
      <small className="muted">{label}</small>
      <div>{value ?? '—'}</div>
    </div>
  );
}
