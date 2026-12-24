import { useEffect, useRef, useState } from 'react';

const fields = [
  ['base', 'Gaji pokok'],
  ['allowance', 'Tunjangan'],
  ['demoPph', 'PPh 21'],
  ['demoBpjs', 'Iuran karyawan'],
  ['employer', 'Iuran perusahaan'],
];
const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

function SalaryEditor({ employee, close }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(fields.map(([key]) => [key, Number(form.get(key))]));
    try {
      window.hcmSaveSalaryMaster(employee.id, values);
      close();
    } catch (failure) {
      setError(failure.message);
    }
  }

  return (
    <dialog ref={dialog} className="attendance-review-modal" aria-labelledby="salary-editor-title"
      onCancel={event => { event.preventDefault(); close(); }}>
      <h2 id="salary-editor-title">Ubah nominal gaji demo</h2>
      <p>{employee.name}</p>
      <form onSubmit={save}>
        <div className="attendance-review-details">
          {fields.map(([key, label]) => (
            <label key={key}>{label}
              <input className="input" name={key} type="number" min="0" step="1" required defaultValue={employee[key]} />
            </label>
          ))}
        </div>
        <p className="attendance-review-note">Nominal baru berlaku pada payroll yang belum memiliki snapshot.</p>
        {error && <p role="alert">{error}</p>}
        <div className="attendance-review-actions">
          <button type="button" className="attendance-secondary" onClick={close}>Batal</button>
          <button type="submit" className="attendance-primary">Simpan</button>
        </div>
      </form>
    </dialog>
  );
}

export default function SalaryMaster() {
  const [query, setQuery] = useState('');
  const [employee, setEmployee] = useState(null);
  const employees = window.hcmSalaryMasterRows();
  const search = query.trim().toLowerCase();
  const rows = employees.filter(row => [row.name, row.id].some(value =>
    String(value ?? '').toLowerCase().includes(search)
  ));

  return (
    <main className="attendance-today-page">
      <header className="attendance-today-heading">
        <div><h1>Gaji Karyawan</h1><p>Master nominal gaji simulasi.</p></div>
      </header>
      <section className="attendance-card" aria-label="Daftar gaji karyawan">
        <div className="attendance-card-heading">
          <p>{rows.length} dari {employees.length} karyawan</p>
          <label className="attendance-search">
            <input aria-label="Cari karyawan" placeholder="Cari nama atau kode karyawan"
              value={query} onChange={event => setQuery(event.target.value)} />
          </label>
        </div>
        <div className="attendance-table-scroll">
          <table className="attendance-table">
            <thead><tr><th>Karyawan</th>{fields.map(([key, label]) => <th key={key}>{label}</th>)}<th>Aksi</th></tr></thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.id}>
                  <td><strong>{row.name}</strong><small>{row.id}</small></td>
                  {fields.map(([key]) => <td key={key}>{rupiah.format(row[key])}</td>)}
                  <td><button type="button" className="attendance-row-action attendance-row-action-neutral"
                    onClick={() => setEmployee(row)}>Ubah nominal</button></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7} className="attendance-empty">
                {search ? 'Tidak ada karyawan yang cocok.' : 'Belum ada data karyawan.'}
              </td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {employee && <SalaryEditor employee={employee} close={() => setEmployee(null)} />}
    </main>
  );
}
