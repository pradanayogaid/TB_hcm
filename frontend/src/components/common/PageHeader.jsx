export default function PageHeader({ group, title, sub, actions }) {
  return (
    <div className="page-head">
      <div>
        {group && <div className="crumb">{group}</div>}
        <h1>{title}</h1>
        {sub && <p className="subtitle">{sub}</p>}
      </div>
      <div className="head-actions">
        {actions || <span className="demo-watermark">Data simulasi untuk presentasi</span>}
      </div>
    </div>
  );
}
