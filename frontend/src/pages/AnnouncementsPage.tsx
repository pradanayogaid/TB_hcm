import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import type { SessionUser } from '../session';
import { ArrowLeft, Bold, Eye, Heading2, Italic, Link2, List, ListOrdered, Megaphone, Save, Send } from 'lucide-react';
import './announcements-page.css';

type Announcement = {
  id: number;
  number: string;
  title: string;
  category: string;
  status: 'Draft' | 'Publikasi';
  content: string;
  author: string;
  date: string;
  recipient_employee_ids?: number[];
  broadcast_queued_at?: string | null;
};
type Recipient = { id: number; code: string; name: string; email: string };
type AnnouncementPayload = { announcements: Announcement[]; employees: Recipient[] };
type Draft = Pick<Announcement, 'title' | 'category' | 'content'> & { recipient_employee_ids: number[] };
const categories = ['Umum', 'Kebijakan', 'Payroll', 'Kesehatan', 'Operasional'];
const emptyDraft: Draft = { title: '', category: 'Umum', content: '', recipient_employee_ids: [] };

function inlineMarkdown(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    if (match[2]) parts.push(<strong key={index}>{match[2]}</strong>);
    else if (match[3]) parts.push(<em key={index}>{match[3]}</em>);
    else parts.push(<a key={index} href={match[5]} target="_blank" rel="noreferrer">{match[4]}</a>);
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function MarkdownPreview({ value }: { value: string }) {
  const lines = value.split('\n');
  const blocks: ReactNode[] = [];
  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) { index++; continue; }
    const listType = line.startsWith('- ') ? 'ul' : /^\d+\. /.test(line) ? 'ol' : null;
    if (listType) {
      const entries: string[] = [];
      while (index < lines.length) {
        const current = lines[index].trim();
        if (listType === 'ul' && current.startsWith('- ')) entries.push(current.slice(2));
        else if (listType === 'ol' && /^\d+\. /.test(current)) entries.push(current.replace(/^\d+\. /, ''));
        else break;
        index++;
      }
      const ListTag = listType;
      blocks.push(<ListTag key={`list-${index}`}>{entries.map((entry, itemIndex) => <li key={itemIndex}>{inlineMarkdown(entry)}</li>)}</ListTag>);
      continue;
    }
    if (line.startsWith('## ')) blocks.push(<h2 key={index}>{inlineMarkdown(line.slice(3))}</h2>);
    else if (line.startsWith('> ')) blocks.push(<blockquote key={index}>{inlineMarkdown(line.slice(2))}</blockquote>);
    else blocks.push(<p key={index}>{inlineMarkdown(line)}</p>);
    index++;
  }
  return <div className="ann-markdown-preview">{blocks.length ? blocks : <p className="ann-preview-placeholder">Format konten akan terlihat di sini.</p>}</div>;
}

export default function AnnouncementsPage({ user }: { user: SessionUser }) {
  const navigate = useNavigate();
  const location = useLocation();
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const [items, setItems] = useState<Announcement[]>([]);
  const [employees, setEmployees] = useState<Recipient[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [previewMode, setPreviewMode] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Semua status');
  const path = location.pathname;
  const editingId = path.match(/^\/announcements\/(\d+)\/edit$/)?.[1] || null;
  const detailId = path.match(/^\/announcements\/(\d+)$/)?.[1] || null;
  const editorOpen = path === '/announcements/new' || Boolean(editingId || detailId);

  async function refresh() {
    setLoading(true);
    setError('');
    try {
      const data = await api<AnnouncementPayload>('/api/hr-admin');
      setItems(Array.isArray(data.announcements) ? data.announcements : []);
      setEmployees(Array.isArray(data.employees) ? data.employees : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengumuman gagal dimuat.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  useEffect(() => {
    if (path === '/announcements/new') {
      setDraft(emptyDraft);
      setError('');
      setPreviewMode(false);
    }
  }, [path]);

  useEffect(() => {
    const itemId = editingId || detailId;
    if (itemId) {
      const item = items.find(row => String(row.id) === itemId);
      if (item) {
        setDraft({ title: item.title, category: item.category, content: item.content || '', recipient_employee_ids: item.recipient_employee_ids || [] });
      }
    }
  }, [editingId, detailId, items]);

  const filtered = useMemo(() => items.filter(item => {
    const matchText = [item.number, item.title, item.category, item.author]
      .some(value => String(value || '').toLowerCase().includes(query.trim().toLowerCase()));
    return matchText && (filter === 'Semua status' || item.status === filter);
  }), [items, query, filter]);
  const publishedCount = items.filter(item => item.status === 'Publikasi').length;
  const draftCount = items.filter(item => item.status === 'Draft').length;
  const currentItem = (editingId || detailId) ? items.find(item => String(item.id) === (editingId || detailId)) : undefined;
  const isHistory = Boolean(detailId);
  const selectedRecipients = employees.filter(employee => draft.recipient_employee_ids.includes(employee.id));

  function insertMarkdown(before: string, after = '') {
    const field = editorRef.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selected = field.value.slice(start, end) || 'teks';
    const replacement = `${before}${selected}${after}`;
    const next = field.value.slice(0, start) + replacement + field.value.slice(end);
    setDraft(current => ({ ...current, content: next }));
    requestAnimationFrame(() => {
      field.focus();
      field.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function prefixLines(prefix: string) {
    const field = editorRef.current;
    if (!field) return;
    const start = field.selectionStart;
    const end = field.selectionEnd;
    const selected = field.value.slice(start, end) || 'Tulis item';
    const replacement = selected.split('\n').map(line => `${prefix}${line}`).join('\n');
    setDraft(current => ({ ...current, content: field.value.slice(0, start) + replacement + field.value.slice(end) }));
    requestAnimationFrame(() => { field.focus(); field.setSelectionRange(start, start + replacement.length); });
  }

  async function save(status: Announcement['status']) {
    if (!draft.title.trim() || !draft.content.trim()) {
      setError('Judul dan isi pengumuman wajib diisi.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const editing = Boolean(editingId);
      const result = await api<{ queued_recipients: number }>(editing ? `/api/announcements/${editingId}` : '/api/announcements', {
        method: editing ? 'PUT' : 'POST',
        body: { ...draft, title: draft.title.trim(), content: draft.content.trim(), status },
      });
      await refresh();
      setNotice(status === 'Draft'
        ? 'Draft pengumuman berhasil disimpan.'
        : result?.queued_recipients
          ? `Pengumuman dipublikasikan dan email masuk ke antrean untuk ${result.queued_recipients} penerima.`
          : 'Pengumuman berhasil dipublikasikan.');
      navigate('/announcements');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pengumuman gagal disimpan.');
    } finally {
      setBusy(false);
    }
  }

  return <main className="ann-page">
    {editorOpen ? <>
      <div className="ann-editor-topline">
        <button type="button" className="ann-back" onClick={() => navigate('/announcements')}><ArrowLeft size={16} />Kembali ke Pengumuman</button>
        <span className="ann-editor-state">{isHistory ? 'Riwayat pengumuman' : editingId ? 'Mengedit draft' : 'Pengumuman baru'}</span>
      </div>
      <div className="ann-editor-heading"><div><span className="ann-eyebrow">HR ADMINISTRATION</span><h1>{isHistory ? 'Riwayat Pengumuman' : editingId ? 'Edit Draft Pengumuman' : 'Buat Pengumuman'}</h1><p>{isHistory ? 'Pengumuman ini sudah dipublikasikan. Halaman ini hanya menampilkan riwayat pengiriman.' : 'Tulis informasi, pilih penerima email, lalu publikasikan dari halaman ini.'}</p></div></div>
      <div className="ann-editor-layout">
        <section className="ann-editor-card">
          {isHistory ? <><div className="ann-readonly-field"><span>Judul pengumuman</span><strong>{draft.title}</strong></div><div className="ann-readonly-field"><span>Kategori</span><strong>{draft.category}</strong></div></> : <><label className="ann-field"><span>Judul pengumuman <b>*</b></span><input maxLength={150} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} placeholder="Contoh: Informasi jadwal libur akhir tahun" /></label><label className="ann-field"><span>Kategori</span><select value={draft.category} onChange={event => setDraft({ ...draft, category: event.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></label></>}
          <div className="ann-field"><span>Isi pengumuman {isHistory ? '' : <b>*</b>}</span>
            {!isHistory && <div className="ann-toolbar" role="toolbar" aria-label="Format isi pengumuman">
              <button type="button" title="Tebal" aria-label="Tebal" onClick={() => insertMarkdown('**', '**')}><Bold size={16} /></button>
              <button type="button" title="Miring" aria-label="Miring" onClick={() => insertMarkdown('*', '*')}><Italic size={16} /></button>
              <span />
              <button type="button" title="Subjudul" aria-label="Subjudul" onClick={() => prefixLines('## ')}><Heading2 size={16} /></button>
              <button type="button" title="Daftar poin" aria-label="Daftar poin" onClick={() => prefixLines('- ')}><List size={16} /></button>
              <button type="button" title="Daftar bernomor" aria-label="Daftar bernomor" onClick={() => prefixLines('1. ')}><ListOrdered size={16} /></button>
              <button type="button" title="Tautan" aria-label="Tautan" onClick={() => insertMarkdown('[', '](https://)')}><Link2 size={16} /></button>
              <span />
              <button type="button" className={previewMode ? 'is-active' : ''} title="Pratinjau" aria-label="Pratinjau" onClick={() => setPreviewMode(value => !value)}><Eye size={16} /></button>
              <span className="ann-markdown-hint">Format sederhana</span>
            </div>}
            {isHistory || previewMode ? <MarkdownPreview value={draft.content} /> : <textarea ref={editorRef} maxLength={5000} rows={18} value={draft.content} onChange={event => setDraft({ ...draft, content: event.target.value })} placeholder="Tulis isi pengumuman di sini. Jelaskan informasi, tanggal penting, dan tindakan yang perlu dilakukan karyawan." />}
            {!isHistory && <small className="ann-editor-help">Maksimal 5.000 karakter. Toolbar membantu format teks, daftar, dan tautan.</small>}
          </div>
        </section>
        <aside className="ann-editor-side">
          <section className="ann-side-card ann-recipient-card"><h2><Megaphone size={17} />{isHistory ? 'Riwayat penerima' : 'Penerima email'}</h2><p>{isHistory ? 'Daftar penerima yang dipilih saat pengumuman dipublikasikan.' : 'Pilih karyawan aktif yang akan menerima email saat pengumuman dipublikasikan.'}</p>{!isHistory && <div className="ann-recipient-toolbar"><strong>{selectedRecipients.length} dipilih</strong><div><button type="button" onClick={() => setDraft(current => ({ ...current, recipient_employee_ids: employees.map(employee => employee.id) }))}>Pilih semua</button><button type="button" onClick={() => setDraft(current => ({ ...current, recipient_employee_ids: [] }))}>Kosongkan</button></div></div>}<div className="ann-recipient-list">{(isHistory ? selectedRecipients : employees).map(employee => <label key={employee.id}><input type="checkbox" disabled={isHistory} checked={draft.recipient_employee_ids.includes(employee.id)} onChange={event => setDraft(current => ({ ...current, recipient_employee_ids: event.target.checked ? [...current.recipient_employee_ids, employee.id] : current.recipient_employee_ids.filter(id => id !== employee.id) }))} /><span><strong>{employee.name}</strong><small>{employee.email}</small></span></label>)}{(isHistory ? selectedRecipients : employees).length === 0 && <small>{isHistory ? 'Riwayat penerima tidak tersedia.' : 'Belum ada karyawan aktif dengan email dan akun aktif.'}</small>}</div><small>{isHistory ? `Status email: ${currentItem?.broadcast_queued_at ? 'masuk antrean ' + currentItem.broadcast_queued_at : 'belum tercatat di antrean'}.` : 'Setiap penerima mendapat email terpisah. Pengumuman yang dipublikasikan tetap tampil di portal.'}</small></section>
          <section className="ann-side-card ann-preview-card"><h2><Eye size={17} />Ringkasan konten</h2><strong>{draft.title.trim() || 'Judul pengumuman'}</strong><p>{draft.content.trim() || 'Isi pengumuman yang ditulis akan terlihat oleh karyawan setelah dipublikasikan.'}</p></section>
        </aside>
      </div>
      {error && <p className="ann-error" role="alert">{error}</p>}
      {!isHistory && <div className="ann-editor-actions"><button type="button" className="ann-secondary" disabled={busy} onClick={() => save('Draft')}><Save size={16} />Simpan Draft</button><button type="button" className="ann-primary" disabled={busy || !draft.recipient_employee_ids.length} onClick={() => save('Publikasi')}><Send size={16} />{busy ? 'Menyimpan...' : 'Publikasikan & Kirim Email'}</button></div>}
    </> : <>
      <div className="ann-list-heading"><div><span className="ann-eyebrow">HR ADMINISTRATION</span><h1>Pengumuman</h1><p>Kelola informasi yang dibagikan kepada seluruh karyawan.</p></div><button type="button" className="ann-primary" onClick={() => navigate('/announcements/new')}><span aria-hidden="true">+</span>Buat Pengumuman</button></div>
      <section className="ann-stats"><article><span>Total pengumuman</span><strong>{items.length}</strong></article><article><span>Dipublikasikan</span><strong>{publishedCount}</strong></article><article><span>Draft</span><strong>{draftCount}</strong></article></section>
      {notice && <div className="ann-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Tutup pemberitahuan">×</button></div>}
      {error && <p className="ann-error" role="alert">{error}</p>}
      <section className="ann-list-card"><header><div><h2>Daftar Pengumuman</h2><p>{filtered.length} dari {items.length} pengumuman</p></div><div className="ann-filters"><input aria-label="Cari pengumuman" placeholder="Cari judul, nomor, kategori..." value={query} onChange={event => setQuery(event.target.value)} /><select aria-label="Filter status" value={filter} onChange={event => setFilter(event.target.value)}><option>Semua status</option><option>Draft</option><option>Publikasi</option></select></div></header>
        <div className="ann-table-scroll"><table><thead><tr><th>Pengumuman</th><th>Kategori</th><th>Tanggal</th><th>Penulis</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><strong>{item.title}</strong><small>{item.number}</small></td><td>{item.category}</td><td>{item.date || '—'}</td><td>{item.author || user.name}</td><td><span className={`ann-status ${item.status === 'Publikasi' ? 'is-published' : 'is-draft'}`}>{item.status}</span></td><td><button type="button" className="ann-row-action" onClick={() => navigate(item.status === 'Draft' ? `/announcements/${item.id}/edit` : `/announcements/${item.id}`)}>{item.status === 'Draft' ? 'Edit Draft' : 'Lihat Riwayat'}</button></td></tr>)}{!loading && filtered.length === 0 && <tr><td colSpan={6} className="ann-empty">{items.length ? 'Tidak ada pengumuman yang cocok dengan filter.' : 'Belum ada pengumuman. Klik Buat Pengumuman untuk mulai menulis.'}</td></tr>}{loading && <tr><td colSpan={6} className="ann-empty">Memuat pengumuman...</td></tr>}</tbody></table></div>
      </section>
    </>}
  </main>;
}
