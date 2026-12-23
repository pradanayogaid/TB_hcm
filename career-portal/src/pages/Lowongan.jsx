import React, { useEffect, useState } from 'react';
import { getVacancies } from '../lib/career.js';
import { formatDate } from '../lib/ui.js';
import ApplyButton from '../components/ApplyButton.jsx';
export default function Lowongan() {
  const [jobs, setJobs] = useState([]);
  const [status, setStatus] = useState('loading');
  const [query, setQuery] = useState('');
  const [dept, setDept] = useState('Semua');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    getVacancies().then(rows => { if (active) { setJobs(rows); setStatus('ready'); } })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [attempt]);
  const departments = ['Semua', ...new Set(jobs.map(job => job.dept).filter(Boolean))];
  const filtered = jobs.filter(job => (dept === 'Semua' || job.dept === dept) &&
    [job.title, job.location, job.dept, job.code].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="s bgl"><div className="wrap"><h1>Lowongan Kerja</h1>
    <div className="bar"><input aria-label="Cari lowongan" placeholder="Cari posisi, lokasi, atau kode" value={query} onChange={e => setQuery(e.target.value)} /></div>
    <div className="filters">{departments.map(d => <button key={d} className={d === dept ? 'on' : ''} aria-pressed={d === dept} onClick={() => setDept(d)}>{d}</button>)}</div>
    {status === 'loading' ? <p>Memuat lowongan...</p> : status === 'error' ? <p role="alert">Lowongan belum dapat dimuat. <button className="btn s" onClick={() => { setStatus('loading'); setAttempt(attempt + 1); }}>Coba lagi</button></p> :
      <div className="jobs">{filtered.length ? filtered.map(job => <article className="job" key={job.code}>
        <h3>{job.title}</h3><div className="tags"><span className="t">{job.dept || 'Umum'}</span><span>{job.type}</span><span>{job.location}</span><span>Ditutup: {formatDate(job.closing)}</span></div>
        <p>{job.summary}</p><div className="acts"><a className="btn o s" href={'/detail-lowongan.html?code=' + encodeURIComponent(job.code)}>Lihat detail</a><ApplyButton code={job.code} /></div>
      </article>) : <p className="empty">Tidak ada lowongan yang sesuai.</p>}</div>}
  </div></section>;
}