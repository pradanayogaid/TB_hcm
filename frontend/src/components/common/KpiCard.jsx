import Icon from './Icon';

export default function KpiCard({ label, value, icon, delta, desc, tone = '' }) {
  return (
    <article className="kpi">
      <div className="kpi-head">
        {label}
        <span className={`kpi-icon ${tone}`.trim()}>
          <Icon name={icon} />
        </span>
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-bottom">
        <span className={`trend ${tone === 'red' ? 'bad' : ''}`.trim()}>{delta}</span>
        {desc}
      </div>
    </article>
  );
}
