import './employee-directory.css';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { apiUrl } from '../api';

const fields = {
  'Identitas': {name:'Nama',email:'Email',phone:'Telepon',gender:'Jenis kelamin',nik:'NIK',birth_place:'Tempat lahir',birth_date:'Tanggal lahir',blood_type:'Golongan darah',address:'Alamat',education:'Pendidikan',major:'Jurusan',disc_character:'DISC',note:'Keterangan'},
  'Kepegawaian': { company:'Perusahaan',position_id:'Jabatan',manager_id:'Atasan',join_date:'Tanggal bergabung',employment_type:'Tipe karyawan',payroll_scheme:'Tipe Kontrak',contract_end:'Akhir kontrak',status:'Status',work_location:'Lokasi kerja'},
  'Payroll dan BPJS': {base_salary:'Gaji pokok',employer_contribution:'Iuran perusahaan',payroll_category:'Kategori payroll',payroll_location:'Lokasi payroll',payroll_kkb_daily_rate:'Tarif harian KKB',payroll_tb_daily_rate:'Tarif harian TB',npwp:'NPWP',coretax:'Coretax',coretax_status:'Status Coretax',ptkp:'Status PTKP',bank_name:'Bank',bank_account_number:'Nomor rekening',bpjs_number:'Nomor BPJS',bpjs_jkk:'JKK',bpjs_jkm:'JKM',bpjs_jht:'JHT',bpjs_jp:'JP',bpjs_jkp:'JKP'},
};
const choices = {company:['CV. Teknologi Berjaya','PT. Kompas Konstruksi Berjaya'],coretax:['Terdaftar','Belum Terdaftar'],gender:['Laki-laki','Perempuan'],employment_type:['Tetap','Kontrak','Magang'],status:['Aktif','Cuti Panjang','Nonaktif'],payroll_scheme:['Kontrak 1 Tahun','Kontrak 3 Bulan'],payroll_category:['KKB','TB'],payroll_location:['WS','LK'],ptkp:['TK/0','TK/1','TK/2','TK/3','K/0','K/1','K/2','K/3']};
const hiddenPayrollFields = new Set(['base_salary', 'employer_contribution', 'payroll_category', 'payroll_location', 'payroll_kkb_daily_rate', 'payroll_tb_daily_rate', 'coretax_status']);
const bpjsPrograms = ['bpjs_jkk', 'bpjs_jkm', 'bpjs_jht', 'bpjs_jp', 'bpjs_jkp'];
const dateInputValue = value => {
  if (!value) return '';
  const raw = String(value).trim();
  const iso = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!iso) return '';
  const [, year, month, day] = iso;
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day)
    ? `${year}-${month}-${day}` : '';
};
const required = ['name','email','position_id','join_date','employment_type'];
const numeric = ['base_salary','employer_contribution','payroll_kkb_daily_rate','payroll_tb_daily_rate'];
const endpoint = id => '/api/employees/' + encodeURIComponent(id);
const groups = Object.entries(fields);
const valueFor = (row, key) => key === 'position_id' ? row.position?.title : key === 'manager_id' ? row.manager?.name : typeof row[key] === 'boolean' ? (row[key] ? 'Ya' : 'Tidak') : row[key];

export default function Employees({ detail = false }) {
  const manage = window.hcmCan?.('employees') === true;
  const code = detail ? String(window.__hcmSelectedEmployee?.() || '') : '';
  const [rows, setRows] = useState(null);
  const [profile, setProfile] = useState(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [mode, setMode] = useState('manual');
  const [positions, setPositions] = useState([]);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const refresh = async () => {
    const mode = 'manual';
    const records = await api('/api/employees');
    if (detail) {
      const employee = records.find(row => String(row.code) === code);
      if (!employee) throw new Error('Karyawan tidak ditemukan.');
      setProfile(await api(endpoint(employee.id)));
    }
    setRows(records);
  };
  useEffect(() => {
    let active = true;
    setProfile(null);
    setError('');
    api('/api/employees').then(async records => {
      if (detail) {
        const employee = records.find(row => String(row.code) === code);
        if (!employee) throw new Error('Karyawan tidak ditemukan.');
        const record = await api(endpoint(employee.id));
        if (active) setProfile(record);
      }
      if (active) setRows(records);
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [code, detail]);

  async function run(action) {
    setBusy(true);
    setError('');
    setNotice('');
    try { await action(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }

  function savePtkpInline(employee, value) {
    const previous = employee.ptkp || '';
    setRows(current => current?.map(row => row.id === employee.id ? {...row, ptkp: value || null} : row));
    if (detail && profile?.id === employee.id) setProfile(current => current ? {...current, ptkp: value || null} : current);
    void run(async () => {
      try {
        const saved = await api(endpoint(employee.id) + '/ptkp', {method:'PUT',body:{ptkp:value || null}});
        setRows(current => current?.map(row => row.id === employee.id ? {...row, ptkp: saved.ptkp} : row));
        if (detail && profile?.id === employee.id) setProfile(current => current ? {...current, ptkp: saved.ptkp} : current);
        setNotice(`Status PTKP ${employee.name} tersimpan.`);
      } catch (failure) {
        setRows(current => current?.map(row => row.id === employee.id ? {...row, ptkp: previous || null} : row));
        if (detail && profile?.id === employee.id) setProfile(current => current ? {...current, ptkp: previous || null} : current);
        throw failure;
      }
    });
  }

  const start = employee => run(async () => {
    const [options, draft] = await Promise.all([api('/api/positions'), employee ? null : api('/api/employees/draft')]);
    setPositions(options);
    const currentPtkp = String(employee?.ptkp || '').trim().toUpperCase().replace(/\s/g, '');
    const ptkpMatch = currentPtkp.match(/^(TK|K)\/?([0-3])$/);
    const draftPayload = draft?.payload || {};
    const draftPositionId = draftPayload.position_id;
    const draftPositionTitle = options.find(item => String(item.id) === String(draftPositionId))?.title || (draftPositionId ? String(draftPositionId) : '');
    setForm(employee
      ? {...employee, position_id: employee.position?.title || '', ptkp: ptkpMatch ? `${ptkpMatch[1]}/${ptkpMatch[2]}` : employee.ptkp}
      : {employment_type:'Tetap',status:'Aktif', ...draftPayload, position_id: draftPositionTitle});
    setFile(null);
    setMode('manual');
  });
  const change = (key, value) => setForm(current => ({...current,[key]:value}));
  const payload = () => Object.fromEntries(groups.flatMap(([, group]) => Object.keys(group)).filter(key => !hiddenPayrollFields.has(key) && form[key] !== undefined && (key !== 'payroll_scheme' || form.employment_type === 'Kontrak')).map(key => [key, key.endsWith('_date') || key === 'contract_end' ? dateInputValue(form[key]) || null : form[key] === '' ? null : form[key]]));
  const save = event => {
    event.preventDefault();
    void run(async () => {
      if (mode === 'excel') {
        if (!file) throw new Error('Pilih file Excel atau CSV.');
        const body = new FormData();
        body.append('file', file);
        const result = await api('/api/employees/import', {method:'POST',body});
        setNotice([result.message, 'Berhasil: ' + result.imported, ...(result.failed || []).map(item => 'Baris ' + item.row + ': ' + (item.errors || []).join(', '))].filter(Boolean).join(' · '));
      } else {
        const employeePayload = payload();
        const savedPosition = await api('/api/positions/resolve', {method:'POST',body:{title:String(form.position_id || '').trim()}});
        employeePayload.position_id = savedPosition.id;
        const savedEmployee = await api(form.id ? endpoint(form.id) : '/api/employees', {method:form.id ? 'PUT' : 'POST',body:employeePayload});
        if (form.id) {
          const savedPtkp = await api(endpoint(form.id) + '/ptkp', {method:'PUT',body:{ptkp:employeePayload.ptkp ?? null}});
          if ((savedPtkp.ptkp ?? null) !== (employeePayload.ptkp ?? null)) throw new Error('Status PTKP belum berhasil tersimpan. Silakan coba lagi.');
        } else if ((savedEmployee.ptkp ?? null) !== (employeePayload.ptkp ?? null)) {
          throw new Error('Status PTKP belum berhasil tersimpan. Silakan coba lagi.');
        }
        setNotice('Data karyawan tersimpan.');
      }
      setForm(null);
      await refresh();
    });
  };

  const filtered = (rows || []).filter(row => (!status || row.status === status) && [row.code,row.name,row.email,row.position?.title,row.position?.department?.name].some(value => String(value ?? '').toLowerCase().includes(query.toLowerCase())));
  const exportCsv = () => {
    const columns = ['code','name','email','status'];
    const cell = value => {
      const text = String(value ?? '');
      const safe = /^[=+@-]/.test(text.trimStart()) ? String.fromCharCode(39) + text : text;
      return '"' + safe.replaceAll('"','""') + '"';
    };
    const csv = [columns.join(','), ...filtered.map(row => columns.map(key => cell(row[key])).join(','))].join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'karyawan.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  };
  const lastPage = Math.max(1, Math.ceil(filtered.length / 15));
  const currentPage = Math.min(page,lastPage);
  return <>
    <div className={detail ? "employee-directory employee-profile" : "employee-directory"}><div className="directory-shell mx-auto w-full max-w-[1440px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="directory-header flex flex-col gap-4 border-b border-slate-200 bg-gradient-to-r from-white to-slate-50 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div>
          <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-700">Master Data</span>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{detail ? 'Profil Karyawan' : 'Direktori Karyawan'}</h1>
          {!detail && <p className="mt-1 text-sm text-slate-500">Kelola data karyawan, jabatan, dan status PTKP.</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!detail && manage && <button className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-px hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={busy} onClick={() => start(null)}>Tambah Karyawan</button>}
          {detail && <a className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50" href="/direktori-karyawan">Kembali ke Direktori</a>}
        </div>
      </header>
      {error && !form && <p role="alert" className="mx-5 mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 sm:mx-7">{error}</p>}
      {notice && !form && <p role="status" className="mx-5 mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 sm:mx-7">{notice}</p>}
      {!detail && <>
        {rows && <section className="directory-stats" aria-label="Ringkasan karyawan">
          <div><span>Total karyawan</span><strong>{rows.length}</strong></div>
          <div><span>Aktif</span><strong>{rows.filter(row => row.status === 'Aktif').length}</strong></div>
          {manage && <div><span>PTKP belum diatur</span><strong>{rows.filter(row => row.status === 'Aktif' && !row.ptkp).length}</strong><small>Karyawan aktif</small></div>}
        </section>}
        <div className="directory-filters flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
          <label className="relative min-w-0 flex-1">
            <span aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
            <input className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100" aria-label="Cari karyawan" placeholder="Cari nama, NIK, jabatan, atau departemen" value={query} onChange={event => {setQuery(event.target.value);setPage(1);}}/>
          </label>
          <select className="min-w-44 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 shadow-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100" aria-label="Status karyawan" value={status} onChange={event => {setStatus(event.target.value);setPage(1);}}><option value="">Semua status</option>{choices.status.map(item => <option key={item}>{item}</option>)}</select>
          {manage && <button className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={!filtered.length} onClick={exportCsv}>Ekspor CSV</button>}
        </div>
        <div className="overflow-x-auto">
          <table className="directory-table w-full min-w-[850px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500"><tr>{['Karyawan','Jabatan','Departemen','PTKP','Status'].map(label => <th className="border-b border-slate-200 px-5 py-3.5 first:pl-7 last:pr-7" key={label}>{label}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice((currentPage-1)*15,currentPage*15).map(row => <tr key={row.id} className="transition-colors hover:bg-blue-50/40">
                <td><div className="directory-person">
                  <span className="directory-initials" aria-hidden="true">{String(row.name || '?').trim().split(/\s+/).slice(0, 2).map(word => word.charAt(0)).join('').toUpperCase()}</span>
                  <div>
                    <a href={'/direktori-karyawan/'+encodeURIComponent(row.code)}>{row.name}</a>
                    <small>{row.code}{row.email && <> · {row.email}</>}</small>
                  </div>
                </div></td>
                <td className="whitespace-nowrap px-5 py-4 text-slate-600">{row.position?.title || '—'}</td>
                <td className="whitespace-nowrap px-5 py-4 text-slate-600">{row.position?.department?.name || '—'}</td>
                <td className="whitespace-nowrap px-5 py-4">{manage ? <select className="min-w-28 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:opacity-50" aria-label={`Status PTKP ${row.name}`} value={row.ptkp || ''} disabled={busy} onChange={event=>savePtkpInline(row,event.target.value)}><option value="">Pilih PTKP</option>{choices.ptkp.map(item=><option key={item} value={item}>{item}</option>)}</select> : <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">{row.ptkp || 'Belum diatur'}</span>}</td>
                <td className="whitespace-nowrap px-5 py-4 pr-7"><span className={'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold '+(row.status==='Aktif'?'bg-emerald-50 text-emerald-700':row.status==='Nonaktif'?'bg-slate-100 text-slate-500':'bg-amber-50 text-amber-700')}><span className="size-1.5 rounded-full bg-current"/>{row.status}</span></td>
              </tr>)}
              {!filtered.length && <tr><td colSpan="5" className="px-6 py-14 text-center text-sm text-slate-500">{error ? 'Data karyawan gagal dimuat.' : rows ? 'Tidak ada karyawan yang cocok dengan filter.' : 'Memuat karyawan…'}</td></tr>}
            </tbody>
          </table>
        </div>
        <footer className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <span>Menampilkan {filtered.length ? (currentPage-1)*15+1 : 0}–{Math.min(currentPage*15,filtered.length)} dari {filtered.length} karyawan</span>
          {lastPage > 1 && <div className="flex items-center gap-2"><button className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" disabled={currentPage===1} onClick={() => setPage(currentPage-1)}>Sebelumnya</button><span className="min-w-16 text-center text-xs font-semibold text-slate-600">{currentPage} / {lastPage}</span><button className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40" disabled={currentPage===lastPage} onClick={() => setPage(currentPage+1)}>Berikutnya</button></div>}
        </footer>
      </>}      {detail && !profile && !error && <p>Memuat profil…</p>}
      {detail && profile && <>
        <section className="profile-overview"><div className="profile-identity"><div><h2>{profile.name}</h2><p>{profile.code} · {profile.position?.title || "Jabatan belum diatur"}</p></div><span className={profile.status === "Aktif" ? "profile-status is-active" : "profile-status"}>{profile.status}</span></div>
        {profile.has_profile_photo && <a href={endpoint(profile.id)+'/profile-photo'} target="_blank" rel="noreferrer"><img width="100" alt={'Foto '+profile.name} src={endpoint(profile.id)+'/profile-photo?updated='+encodeURIComponent(profile.updated_at || '')}/></a>}
        {manage && <div className="profile-actions">
          <button type="button" className="profile-action" disabled={busy} onClick={() => start(profile)}>Edit Karyawan</button>
          <label className="profile-action profile-upload">Unggah foto <input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={event => {const photo=event.target.files?.[0]; if (photo) void run(async () => {const body=new FormData();body.append('photo',photo);await api(endpoint(profile.id)+'/profile-photo',{method:'POST',body});await refresh();});}}/></label>
          <button type="button" className="profile-action profile-deactivate" disabled={busy || profile.status==='Nonaktif'} onClick={() => {if (window.confirm('Nonaktifkan '+profile.name+'?')) void run(async () => {await api(endpoint(profile.id)+'/deactivate',{method:'POST'});await refresh();});}}>Nonaktifkan</button>
        </div>}
        </section><div className="profile-sections">
        {groups.filter(([group]) => manage || group !== 'Payroll dan BPJS').map(([group,items]) => <section className="profile-section" key={group}><h3>{group}</h3><dl>{Object.entries(items).filter(([key]) => key !== 'payroll_scheme' || profile.employment_type === 'Kontrak').map(([key,label]) => <div key={key}><dt>{label}</dt><dd>{valueFor(profile,key) ?? '—'}</dd></div>)}</dl></section>)}
        </div>
      </>}
    </div>
    </div>
    {form && <div className="modalback employee-form-backdrop"><form onSubmit={save} className={form.id ? "modal employee-create-modal employee-edit-modal" : "modal employee-create-modal employee-add-modal"} role="dialog" aria-modal="true" aria-labelledby="employee-form-title">
      <div className="modal-head"><h2 id="employee-form-title">{form.id ? 'Edit Karyawan' : 'Tambah Karyawan'}</h2><button type="button" className="btn" disabled={busy} onClick={() => setForm(null)}>Tutup</button></div>
      <div className={form.id ? "employee-edit-content" : "employee-add-content"}>
      {!form.id && <div className="employee-form-tabs">{Object.entries({manual:'Input Manual',excel:'Import Excel'}).map(([key,label]) => <button type="button" key={key} disabled={busy} aria-pressed={mode===key} className={'emp-mode-btn '+(mode===key?'is-active':'')} onClick={() => {setMode(key);}}>{label}</button>)}</div>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {mode === 'manual' && groups.map(([group,items]) => <fieldset className="employee-form-section" key={group} disabled={busy}><legend>{group}</legend><div className="formgrid">{Object.entries(items).filter(([key]) => !hiddenPayrollFields.has(key) && !bpjsPrograms.includes(key) && (key !== 'payroll_scheme' || form.employment_type === 'Kontrak')).map(([key,label]) => {
        const options = key==='position_id' ? positions.map(item => [item.id,item.title]) : key==='manager_id' ? (rows||[]).filter(item=>item.id!==form.id).map(item=>[item.id,item.name]) : choices[key]?.map(item=>[item,item]);
        const value = form[key] ?? '';
        if (key === 'position_id') return <label key={key}>{label}<input className="input" required maxLength={255} value={value} onChange={event=>change(key,event.target.value)} placeholder="Ketik nama jabatan"/><small className="employee-position-manual-help">Jabatan baru otomatis disimpan sebagai posisi dengan level Staff.</small></label>;
        return <label key={key}>{label}{options ? <select className="select" required={required.includes(key)} value={value} onChange={event=>change(key,event.target.value)}><option value="">Pilih</option>{key !== 'coretax' && value && !options.some(([optionValue]) => String(optionValue) === String(value)) && <option value={value}>{value}</option>}{options.map(([id,name])=><option key={id} value={id}>{key === 'payroll_scheme' ? name.replace(/^Kontrak /, '') : name}</option>)}</select> : /^bpjs_j/.test(key) ? <input type="checkbox" checked={Boolean(value)} onChange={event=>change(key,event.target.checked)}/> : <input className="input" required={required.includes(key)} type={key.endsWith('_date') || key==='contract_end' ? 'date' : key==='email'?'email':numeric.includes(key)?'number':'text'} min={numeric.includes(key)?0:undefined} step={key.endsWith('_rate')?'0.01':undefined} value={typeof value==='string' && (key.endsWith('_date') || key==='contract_end')?value.slice(0,10):value} onChange={event=>change(key,event.target.value)}/>}</label>;
      })}
        {group === 'Payroll dan BPJS' && <div className="employee-bpjs-programs" role="group" aria-label="Kepesertaan program BPJS">
          <strong>Program BPJS</strong>
          <div>{bpjsPrograms.map(key => <label key={key}>
            <input type="checkbox" checked={Boolean(form[key])} onChange={event => change(key, event.target.checked)} />
            {items[key]}
          </label>)}</div>
        </div>}
      </div></fieldset>)}
      {mode==='excel' && <div className="formgrid"><a href={apiUrl('/api/employees/import-template')}>Unduh template impor</a><label>File Excel atau CSV<input type="file" required accept=".xlsx,.xls,.csv" onChange={event=>setFile(event.target.files?.[0])}/></label></div>}
      </div>
      <div className="modal-foot">{!form.id && mode==='manual' && <button type="button" className="btn" disabled={busy} onClick={()=>void run(async()=>{await api('/api/employees/draft',{method:'PUT',body:{payload:payload()}});setNotice('Draft tersimpan.');})}>Simpan Draft</button>}<button className="btn primary" disabled={busy}>{busy?'Memproses…':mode==='excel'?'Impor':'Simpan'}</button></div>
    </form></div>}
  </>;
}

export function EmployeeDetail() {
  return <Employees detail />;
}
