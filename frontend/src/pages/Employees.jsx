import { useEffect, useState } from 'react';
import { api } from '../api';

const fields = {
  'Identitas': {name:'Nama',email:'Email',phone:'Telepon',gender:'Jenis kelamin',nik:'NIK',birth_place:'Tempat lahir',birth_date:'Tanggal lahir',blood_type:'Golongan darah',address:'Alamat',education:'Pendidikan',major:'Jurusan',disc_character:'DISC',note:'Keterangan'},
  'Kepegawaian': { company:'Perusahaan',position_id:'Jabatan',manager_id:'Atasan',join_date:'Tanggal bergabung',employment_type:'Tipe karyawan',contract_end:'Akhir kontrak',status:'Status',work_location:'Lokasi kerja'},
  'Payroll dan BPJS': {base_salary:'Gaji pokok',employer_contribution:'Iuran perusahaan',payroll_scheme:'Skema payroll',payroll_category:'Kategori payroll',payroll_location:'Lokasi payroll',payroll_kkb_daily_rate:'Tarif harian KKB',payroll_tb_daily_rate:'Tarif harian TB',npwp:'NPWP',coretax:'Coretax',coretax_status:'Status Coretax',ptkp:'PTKP',bank_name:'Bank',bank_account_number:'Nomor rekening',bpjs_number:'Nomor BPJS',bpjs_jkk:'JKK',bpjs_jkm:'JKM',bpjs_jht:'JHT',bpjs_jp:'JP',bpjs_jkp:'JKP'},
};
const choices = {gender:['Laki-laki','Perempuan'],employment_type:['Tetap','Kontrak','Magang'],status:['Aktif','Cuti Panjang','Nonaktif'],payroll_scheme:['Kontrak 1 Tahun','Kontrak 3 Bulan'],payroll_category:['KKB','TB'],payroll_location:['WS','LK']};
const required = ['name','email','position_id','join_date','employment_type'];
const numeric = ['base_salary','employer_contribution','payroll_kkb_daily_rate','payroll_tb_daily_rate'];
const endpoint = id => '/api/employees/' + encodeURIComponent(id);
const groups = Object.entries(fields);
const valueFor = (row, key) => key === 'position_id' ? row.position?.title : key === 'manager_id' ? row.manager?.name : typeof row[key] === 'boolean' ? (row[key] ? 'Ya' : 'Tidak') : row[key];

export default function Employees({ detail = false }) {
  const manage = ['admin','hrd'].includes(window.userRole);
  const code = detail ? String(window.__hcmSelectedEmployee?.() || '') : '';
  const [rows, setRows] = useState(null);
  const [profile, setProfile] = useState(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [mode, setMode] = useState('manual');
  const [positions, setPositions] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const refresh = async () => {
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

  const start = employee => run(async () => {
    const [options, draft] = await Promise.all([api('/api/positions'), employee ? null : api('/api/employees/draft')]);
    setPositions(options);
    setForm(employee || {employment_type:'Tetap',status:'Aktif', ...draft?.payload});
    setFile(null);
    setMode('manual');
  });
  const change = (key, value) => setForm(current => ({...current,[key]:value}));
  const payload = () => Object.fromEntries(groups.flatMap(([, group]) => Object.keys(group)).filter(key => form[key] !== undefined && !(numeric.includes(key) && form[key] === '' && ['base_salary','employer_contribution'].includes(key))).map(key => [key, form[key] === '' ? null : (key.endsWith('_date') || key === 'contract_end') ? String(form[key]).slice(0,10) : form[key]]));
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
        await api(form.id ? endpoint(form.id) : '/api/employees', {method:form.id ? 'PUT' : 'POST',body:payload()});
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
    <div className="panel">
      <h2>{detail ? 'Profil Karyawan' : 'Direktori Karyawan'}</h2>
      {!detail && manage && <button className="btn primary" disabled={busy} onClick={() => start(null)}>Tambah Karyawan</button>}
      {detail && <a className="btn" href="/direktori-karyawan">Kembali ke Direktori</a>}
      {error && !form && <p role="alert">{error}</p>}
      {notice && !form && <p role="status">{notice}</p>}
      {!detail && <>
        <div className="row-actions">
          <input className="input" aria-label="Cari karyawan" placeholder="Cari karyawan" value={query} onChange={event => {setQuery(event.target.value);setPage(1);}}/>
          <select className="select" aria-label="Status karyawan" value={status} onChange={event => {setStatus(event.target.value);setPage(1);}}><option value="">Semua status</option>{choices.status.map(item => <option key={item}>{item}</option>)}</select>
        </div>
        {manage && <button className="btn" disabled={!filtered.length} onClick={exportCsv}>Ekspor CSV</button>}
        <div style={{overflowX:'auto'}}><table><thead><tr>{['No. Induk','Nama','Jabatan','Departemen','Status'].map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>
          {filtered.slice((currentPage-1)*15,currentPage*15).map(row => <tr key={row.id}><td>{row.code}</td><td><a href={'/direktori-karyawan/'+encodeURIComponent(row.code)}>{row.name}</a></td><td>{row.position?.title}</td><td>{row.position?.department?.name}</td><td>{row.status}</td></tr>)}
        </tbody></table></div>
        {!filtered.length && !error && <p>{rows ? 'Tidak ada karyawan.' : 'Memuat karyawan…'}</p>}
        {lastPage > 1 && <div className="row-actions"><button className="btn" disabled={currentPage===1} onClick={() => setPage(currentPage-1)}>Sebelumnya</button><span>{currentPage} / {lastPage}</span><button className="btn" disabled={currentPage===lastPage} onClick={() => setPage(currentPage+1)}>Berikutnya</button></div>}
      </>}
      {detail && !profile && !error && <p>Memuat profil…</p>}
      {detail && profile && <>
        <h3>{profile.name} · {profile.code}</h3>
        {profile.has_profile_photo && <a href={endpoint(profile.id)+'/profile-photo'} target="_blank" rel="noreferrer"><img width="100" alt={'Foto '+profile.name} src={endpoint(profile.id)+'/profile-photo?updated='+encodeURIComponent(profile.updated_at || '')}/></a>}
        {manage && <div className="row-actions">
          <button className="btn" disabled={busy} onClick={() => start(profile)}>Edit</button>
          <label>Unggah foto <input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" onChange={event => {const photo=event.target.files?.[0]; if (photo) void run(async () => {const body=new FormData();body.append('photo',photo);await api(endpoint(profile.id)+'/profile-photo',{method:'POST',body});await refresh();});}}/></label>
          <button className="btn" disabled={busy || profile.status==='Nonaktif'} onClick={() => {if (window.confirm('Nonaktifkan '+profile.name+'?')) void run(async () => {await api(endpoint(profile.id)+'/deactivate',{method:'POST'});await refresh();});}}>Nonaktifkan</button>
        </div>}
        {groups.filter(([group]) => manage || group !== 'Payroll dan BPJS').map(([group,items]) => <fieldset className="employee-form-section" key={group}><legend>{group}</legend><dl className="formgrid">{Object.entries(items).map(([key,label]) => <div key={key}><dt>{label}</dt><dd>{valueFor(profile,key) ?? '—'}</dd></div>)}</dl></fieldset>)}
      </>}
    </div>
    {form && <div className="modalback"><form onSubmit={save} className="modal employee-create-modal" role="dialog" aria-modal="true" aria-labelledby="employee-form-title">
      <div className="modal-head"><h2 id="employee-form-title">{form.id ? 'Edit Karyawan' : 'Tambah Karyawan'}</h2><button type="button" className="btn" disabled={busy} onClick={() => setForm(null)}>Tutup</button></div>
      {!form.id && <div className="employee-form-tabs">{Object.entries({manual:'Input Manual',excel:'Import Excel',recruitment:'Data Recruitment'}).map(([key,label]) => <button type="button" key={key} disabled={busy} aria-pressed={mode===key} className={'emp-mode-btn '+(mode===key?'is-active':'')} onClick={() => {setMode(key);if(key==='recruitment') void run(async () => setCandidates(await api('/api/recruitment-applicants')));}}>{label}</button>)}</div>}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {mode === 'manual' && groups.map(([group,items]) => <fieldset className="employee-form-section" key={group} disabled={busy}><legend>{group}</legend><div className="formgrid">{Object.entries(items).map(([key,label]) => {
        const options = key==='position_id' ? positions.map(item => [item.id,item.title]) : key==='manager_id' ? (rows||[]).filter(item=>item.id!==form.id).map(item=>[item.id,item.name]) : choices[key]?.map(item=>[item,item]);
        const value = form[key] ?? '';
        return <label key={key}>{label}{options ? <select className="select" required={required.includes(key)} value={value} onChange={event=>change(key,event.target.value)}><option value="">Pilih</option>{options.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select> : /^bpjs_j/.test(key) ? <input type="checkbox" checked={Boolean(value)} onChange={event=>change(key,event.target.checked)}/> : <input className="input" required={required.includes(key)} type={key.endsWith('_date') || key==='contract_end' ? 'date' : key==='email'?'email':numeric.includes(key)?'number':'text'} min={numeric.includes(key)?0:undefined} step={key.endsWith('_rate')?'0.01':undefined} value={typeof value==='string' && (key.endsWith('_date') || key==='contract_end')?value.slice(0,10):value} onChange={event=>change(key,event.target.value)}/>}</label>;
      })}</div></fieldset>)}
      {mode==='excel' && <div className="formgrid"><a href="/api/employees/import-template">Unduh template impor</a><label>File Excel atau CSV<input type="file" required accept=".xlsx,.xls,.csv" onChange={event=>setFile(event.target.files?.[0])}/></label></div>}
      {mode==='recruitment' && <div className="formgrid"><label>Pilih kandidat<select className="select" value="" onChange={event=>{const candidate=candidates.find(item=>String(item.id)===event.target.value);if(!candidate)return;setForm(current=>({...current,name:candidate.name,email:candidate.email,phone:candidate.phone,position_id:positions.find(item=>item.title.toLowerCase()===String(candidate.vacancy_title || candidate.vacancy || '').toLowerCase())?.id || current.position_id}));setMode('manual');}}><option value="">Pilih kandidat</option>{candidates.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>}
      <div className="modal-foot">{!form.id && mode==='manual' && <button type="button" className="btn" disabled={busy} onClick={()=>void run(async()=>{await api('/api/employees/draft',{method:'PUT',body:{payload:payload()}});setNotice('Draft tersimpan.');})}>Simpan Draft</button>}{mode!=='recruitment' && <button className="btn primary" disabled={busy}>{busy?'Memproses…':mode==='excel'?'Impor':'Simpan'}</button>}</div>
    </form></div>}
  </>;
}

export function EmployeeDetail() {
  return <Employees detail />;
}
