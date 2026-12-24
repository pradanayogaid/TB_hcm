export default function Panel({ title, sub, extra, children }) {
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <div className="panel-title">{title}</div>
          {sub && <div className="panel-sub">{sub}</div>}
        </div>
        {extra}
      </div>
      {children}
    </section>
  );
}
