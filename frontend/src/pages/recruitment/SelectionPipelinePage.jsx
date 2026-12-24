import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Panel from '../../components/common/Panel';
import Badge from '../../components/common/Badge';
import Icon from '../../components/common/Icon';
import { useHcm } from '../../context/HcmContext';
import { initials } from '../../utils/format';
import { pageToPath } from '../../utils/navigation';

const STAGES = ['Screening', 'Interview', 'Offering', 'Diterima', 'Ditolak'];

export default function SelectionPipelinePage() {
  const { state, vac } = useHcm();
  const navigate = useNavigate();

  return (
    <>
      <PageHeader
        group="RECRUITMENT"
        title="Tahapan Seleksi"
        sub="Pipeline rekrutmen sederhana — pendaftaran mandiri dan kelanjutan tahapan seleksi."
        actions={
          <button type="button" className="btn primary" onClick={() => navigate(pageToPath('applicants'))}>
            <Icon name="plus" /> Kelola Pelamar
          </button>
        }
      />

      <Panel title="Ringkasan Pipeline" sub="Jumlah kandidat per tahap seleksi.">
        <div className="statline">
          {STAGES.map((st) => (
            <div className="mini" key={st}>
              {st}
              <b>{state.applicants.filter((a) => a.stage === st).length}</b>
              <small>kandidat</small>
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid3">
        {STAGES.map((st) => {
          const list = state.applicants.filter((a) => a.stage === st);
          return (
            <Panel
              key={st}
              title={
                <>
                  {st} <Badge color="gray">{list.length}</Badge>
                </>
              }
              extra={
                <button type="button" className="link" onClick={() => navigate(pageToPath('applicants'))}>
                  Semua →
                </button>
              }
            >
              {list.length > 0 ? (
                list.map((a) => (
                  <div className="listrow" key={a.id}>
                    <span className={`avatar-sm p${(String(a.id).charCodeAt(String(a.id).length - 1) % 6) + 1}`}>
                      {initials(a.name)}
                    </span>
                    <div style={{ flex: 1 }}>
                      <strong>{a.name}</strong>
                      <small>
                        {vac(a.vacancy)?.title || a.vacancy_title || ''} · Skor {a.score}
                      </small>
                    </div>
                    {st === 'Ditolak' ? (
                      <Badge>Ditolak</Badge>
                    ) : (
                      <button type="button" className="link" onClick={() => navigate(pageToPath('applicants'))}>
                        Detail
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="muted" style={{ padding: '8px 0' }}>Tidak ada kandidat.</div>
              )}
            </Panel>
          );
        })}
      </div>
    </>
  );
}
