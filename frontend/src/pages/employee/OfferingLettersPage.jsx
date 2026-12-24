import { useEffect, useState } from 'react';
import ListPageLayout from '../../components/common/ListPageLayout';
import Badge from '../../components/common/Badge';
import InfoField from '../../components/common/InfoField';
import Icon from '../../components/common/Icon';
import { createOfferingLetter, deleteOfferingLetter, sendOfferingLetter } from '../../api/recruitment';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { useToast } from '../../context/ToastContext';
import { fmtDate, fmtDateTime, todayLocalIso } from '../../utils/dates';

function OfferingCreateForm({ candidates, vac, onDone }) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);
  const [applicantId, setApplicantId] = useState(String(candidates[0]?.serverId || ''));
  const [joinDate, setJoinDate] = useState(todayLocalIso());
  const [salary, setSalary] = useState('');
  const [contractType, setContractType] = useState('3 Bulan');
  const [workLocation, setWorkLocation] = useState('WFA (Work From Anywhere)');
  const [workTime, setWorkTime] = useState('Full Time');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const letter = await createOfferingLetter({
        applicant_id: Number(applicantId),
        join_date: joinDate,
        salary: Number(String(salary).replace(/\D/g, '') || 0),
        contract_type: contractType,
        work_location: workLocation,
        work_time: workTime,
      });
      showToast(`Offering letter ${letter.number || ''} dibuat (Draft).`);
      onDone();
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="formgrid">
        <label className="field">
          Pelamar
          <select className="select" required value={applicantId} onChange={(e) => setApplicantId(e.target.value)}>
            {candidates.map((a) => (
              <option key={a.serverId} value={a.serverId}>
                {a.name} — {vac(a.vacancy)?.title || a.vacancy} ({a.stage})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Tanggal Bergabung
          <input className="input" type="date" required value={joinDate} onChange={(e) => setJoinDate(e.target.value)} />
        </label>
        <label className="field">
          Gaji (Rp)
          <input
            className="input"
            type="text"
            inputMode="numeric"
            placeholder="8.500.000"
            required
            value={salary}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '');
              setSalary(digits ? Number(digits).toLocaleString('id-ID') : '');
            }}
          />
        </label>
        <label className="field">
          PKWT
          <select className="select" value={contractType} onChange={(e) => setContractType(e.target.value)}>
            {['3 Bulan', '6 Bulan', '1 Tahun', '2 Tahun'].map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Lokasi Kerja
          <select className="select" value={workLocation} onChange={(e) => setWorkLocation(e.target.value)}>
            <option value="WFA (Work From Anywhere)">WFA (Work From Anywhere)</option>
          </select>
        </label>
        <label className="field">
          Waktu Kerja
          <select className="select" value={workTime} onChange={(e) => setWorkTime(e.target.value)}>
            {['Half Time', 'Full Time', 'Freelance'].map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="muted" style={{ marginTop: 10 }}>
        Nomor surat, posisi (dari lowongan), tunjangan, tanggal surat, dan masa berlaku digenerate otomatis.
      </p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan Offering Letter'}
        </button>
      </div>
    </form>
  );
}

export default function OfferingLettersPage() {
  const { state, canManage, vac, syncOfferingLetters } = useHcm();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();

  useEffect(() => {
    syncOfferingLetters().catch(() => {});
  }, [syncOfferingLetters]);

  const letters = state.offeringLetters || [];

  const handleSend = async (o) => {
    const name = o.applicant?.name || 'pelamar';
    if (!window.confirm(`Kirim offering letter ini ke ${name}?`)) return;
    try {
      await sendOfferingLetter(o.id);
      closeModal();
      await syncOfferingLetters();
      showToast('Offering letter dikirim.');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteOfferingLetter(id);
      closeModal();
      await syncOfferingLetters();
      showToast('Offering letter dihapus.');
    } catch (err) {
      showToast(err.message);
    }
  };

  const openDetail = (o) => {
    const a = o.applicant || {};
    const digits = String(a.phone || '').replace(/\D/g, '');
    const waPhone = digits.startsWith('0') ? '62' + digits.slice(1) : digits.startsWith('62') ? digits : digits.startsWith('8') ? '62' + digits : '';
    const waLink = /^62[1-9][0-9]{7,12}$/.test(waPhone)
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(`Halo ${a.name}, ada offering letter untuk posisi ${o.position_title}.`)}`
      : '';

    openModal({
      title: `Offering Letter — ${o.number}`,
      body: (
        <div className="formgrid">
          <InfoField label="Pelamar" value={a.name || '-'} />
          <InfoField label="Lowongan" value={o.vacancy_title || '-'} />
          <InfoField label="Posisi" value={o.position_title} />
          <InfoField label="Tanggal Surat" value={fmtDate(o.letter_date)} />
          <InfoField label="Bergabung" value={fmtDate(o.join_date)} />
          <InfoField label="Gaji" value={`Rp ${Number(o.salary || 0).toLocaleString('id-ID')}`} />
          <InfoField label="Tunjangan" value={o.allowance || '-'} />
          <InfoField label="Kontrak" value={o.contract_type || '-'} />
          <InfoField label="Lokasi" value={o.work_location || '-'} />
          <InfoField label="Waktu Kerja" value={o.work_time || '-'} />
          <InfoField label="Berlaku Hingga" value={fmtDate(o.valid_until)} />
          <InfoField label="Status" value={<Badge>{o.status}</Badge>} />
          {o.rejection_reason && <InfoField label="Alasan Ditolak" value={o.rejection_reason} />}
          {o.responded_at && <InfoField label="Direspons" value={fmtDateTime(o.responded_at)} />}
        </div>
      ),
      footer: (
        <>
          <a className="btn" href={o.document_url} target="_blank" rel="noopener noreferrer">Lihat Surat</a>
          {o.has_signature && (
            <a className="btn" href={`${o.document_url}?signed=0`} target="_blank" rel="noopener noreferrer">Surat Sebelum TTD</a>
          )}
          {o.status === 'Draft' && (
            <>
              <button type="button" className="btn primary" onClick={() => handleSend(o)}>Kirim ke Pelamar</button>
              <button type="button" className="btn" onClick={() => handleDelete(o.id)}>Hapus</button>
            </>
          )}
          {waLink && (
            <a className="btn" href={waLink} target="_blank" rel="noopener noreferrer">WhatsApp Pelamar</a>
          )}
          {a.email && <a className="btn" href={`mailto:${a.email}`}>Email Pelamar</a>}
        </>
      ),
    });
  };

  const openCreate = () => {
    const candidates = (state.applicants || []).filter((a) => a.serverId && a.stage === 'Offering');
    if (!candidates.length) {
      return showToast('Belum ada pelamar di tahap Offering. Set tahap pelamar ke Offering dulu di menu Pelamar.');
    }
    openModal({
      title: 'Buat Offering Letter',
      body: (
        <OfferingCreateForm
          candidates={candidates}
          vac={vac}
          onDone={async () => {
            closeModal();
            await syncOfferingLetters();
          }}
        />
      ),
    });
  };

  return (
    <ListPageLayout
      group="EMPLOYEE MANAGEMENT"
      title="Offering Letter"
      sub="Penawaran kerja untuk pelamar yang lolos seleksi."
      actions={
        canManage ? (
          <button type="button" className="btn primary" onClick={openCreate}>
            <Icon name="plus" /> Buat Offering Letter
          </button>
        ) : null
      }
      stats={[
        { label: 'Total', value: letters.length, sub: 'surat' },
        { label: 'Terkirim', value: letters.filter((o) => o.status === 'Terkirim').length, sub: 'menunggu jawaban' },
        { label: 'Disetujui', value: letters.filter((o) => o.status === 'Disetujui').length, sub: 'diterima' },
      ]}
      cols={['Nomor', 'Pelamar', 'Posisi', 'Tanggal Surat', 'Bergabung', 'Gaji', 'Status', 'Aksi']}
      rows={letters.map((o) => [
        <b key="n">{o.number}</b>,
        o.applicant?.name || '-',
        o.position_title,
        fmtDate(o.letter_date),
        fmtDate(o.join_date),
        `Rp ${Number(o.salary || 0).toLocaleString('id-ID')}`,
        <Badge key="s">{o.status}</Badge>,
        <span key="a">
          <button type="button" className="link" onClick={() => openDetail(o)}>Detail</button>
          {o.status === 'Draft' && (
            <>
              {' '}
              <button type="button" className="link" onClick={() => handleSend(o)}>Kirim</button>
            </>
          )}
        </span>,
      ])}
      note="Surat yang dikirim dapat dikonfirmasi setuju/tolak oleh pelamar pada portal karier."
    />
  );
}
