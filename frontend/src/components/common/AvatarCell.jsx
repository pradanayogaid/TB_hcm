import { initials } from '../../utils/format';

export default function AvatarCell({ employee }) {
  const e = employee || { id: '—', name: '—', position: '—', p: 1 };
  return (
    <div className="cell-main">
      <span className={`avatar-sm p${e.p || 1}`}>{initials(e.name)}</span>
      <div className="cell-txt">
        <b>{e.name}</b>
        <span className="muted">
          {e.id} · {e.position}
        </span>
      </div>
    </div>
  );
}
