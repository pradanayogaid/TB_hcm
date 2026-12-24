import { useMemo, useState } from 'react';
import PageHeader from './PageHeader';
import StatLine from './StatLine';
import Panel from './Panel';
import SearchToolbar from './SearchToolbar';
import DataTable from './DataTable';
import { extractText } from '../../utils/format';

export default function ListPageLayout({
  group,
  title,
  sub,
  actions,
  stats,
  panelTitle,
  panelSub = 'Gunakan pencarian untuk memfilter data.',
  extraToolbar,
  cols,
  rows,
  note,
  extraPanels,
}) {
  const [search, setSearch] = useState('');

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => r.map(extractText).join(' ').toLowerCase().includes(q));
  }, [rows, search]);

  return (
    <>
      <PageHeader group={group} title={title} sub={sub} actions={actions} />
      <StatLine stats={stats} />
      <Panel title={panelTitle || title} sub={panelSub}>
        <SearchToolbar value={search} onChange={setSearch} extra={extraToolbar} csvName={title} />
        <DataTable cols={cols} rows={filteredRows} />
      </Panel>
      {note && <p className="footnote">{note}</p>}
      {extraPanels}
    </>
  );
}
