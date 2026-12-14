// Padanan komponen UI HCM (markup dan class CSS sama dengan helper lama: header, panel, table, badge, avatarCell).
import { legacy } from '../legacy/globals';

export const initials = name =>
  String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => (w[0] ? w[0].toUpperCase() : '')).join('');

export function PageHead({ title, sub, actions }) {
  const group = legacy.groupOf(legacy.current);
  return (
    <div className="page-head">
      <div>
        {group && <div className="crumb">{group}</div>}
        <h1>{title}</h1>
        {sub && <p className="subtitle">{sub}</p>}
      </div>
      <div className="head-actions">{actions || <span className="demo-watermark">Data simulasi untuk presentasi</span>}</div>
    </div>
  );
}

export function Panel({ title, sub, extra, children }) {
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

export function DataTable({ cols, rows }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.length
            ? rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)
            : <tr><td colSpan={cols.length} className="empty">Belum ada data dalam tampilan ini</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export const Badge = ({ color = '', children }) => <span className={'badge ' + color}>{children}</span>;

export function AvatarCell({ e }) {
  return (
    <div className="cell-main">
      <span className={'avatar-sm p' + (e.p || 1)}>{initials(e.name)}</span>
      <div className="cell-txt"><b>{e.name}</b><span className="muted">{e.id} · {e.position}</span></div>
    </div>
  );
}
