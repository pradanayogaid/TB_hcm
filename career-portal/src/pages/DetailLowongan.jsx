import React, { useEffect, useState } from 'react';
import { getVacancies } from '../lib/career.js';
import { formatDate, lines } from '../lib/ui.js';
import ApplyButton from '../components/ApplyButton.jsx';
function List({ title, items }) {
  const values = lines(items);
  return values.length ? <><h2>{title}</h2><ul>{values.map((item, i) => <li key={i}>{item}</li>)}</ul></> : null;
}
export default function DetailLowongan() {
  const code = new URLSearchParams(location.search).get('code');
  const [job, setJob] = useState(null);
  const [status, setStatus] = useState(code ? 'loading' : 'missing');
  useEffect(() => {
    if (!code) return;
    let active = true;
    getVacancies().then(rows => { if (active) { const found = rows.find(row => row.code === code); setJob(found); setStatus(found ? 'ready' : 'missing'); } })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [code]);
  return <section className="s bgl"><div className="wrap"><a href="/lowongan.html">← Semua lowongan</a>
    <article className="card vacancy-detail">{status === 'loading' ? 'Memuat detail lowongan...' : status === 'error' ? 'Detail lowongan belum dapat dimuat.' : !job ? 'Lowongan tidak ditemukan atau sudah ditutup.' :
      <><h1>{job.title}</h1><div className="tags"><span>{job.dept}</span><span>{job.type}</span><span>{job.location}</span></div>
      <p>Periode {formatDate(job.opened)} – {formatDate(job.closing)}</p><p>{job.description || job.summary}</p>
      <List title="Persyaratan" items={job.requirements} /><List title="Benefit" items={job.benefits} /><ApplyButton code={job.code} /></>}
    </article></div></section>;
}