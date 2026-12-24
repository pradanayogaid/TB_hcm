import Icon from './Icon';
import { exportTableToCsv } from '../../utils/csv';
import { useToast } from '../../context/ToastContext';

export default function SearchToolbar({ value, onChange, extra, csvName = 'data-hcm' }) {
  const { showToast } = useToast();

  const handleExport = () => {
    if (exportTableToCsv(csvName)) {
      showToast('CSV diekspor.');
    } else {
      showToast('Tidak ada tabel untuk diekspor.');
    }
  };

  return (
    <div className="toolbar">
      <input
        id="rowSearch"
        className="input"
        type="search"
        placeholder="Cari nama, nomor, departemen, atau keterangan..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <div className="toolbar-right">
        {extra}
        <button type="button" className="btn small" onClick={handleExport}>
          <Icon name="download" /> Export CSV
        </button>
        <button type="button" className="btn small" onClick={() => window.print()}>
          <Icon name="printer" /> Cetak
        </button>
      </div>
    </div>
  );
}
