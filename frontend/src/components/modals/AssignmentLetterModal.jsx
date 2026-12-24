import { TODAY, dmy, workDays } from '../../utils/dates';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export default function AssignmentLetterContent({ assignment, employee, project }) {
  const numPart = String(parseInt(String(assignment.id).replace(/\D/g, ''), 10) || 0).padStart(3, '0');
  const spkNo = `${numPart}/TB.SPK/${ROMAN[Number(TODAY.slice(5, 7)) - 1]}/${TODAY.slice(0, 4)}`;
  const hari = Math.max(1, workDays(assignment.start, assignment.end));

  return (
    <article className="assignment-letter-print">
      <div className="spk-letter">
        <div className="spk-topbar" />
        <header className="spk-head">
          <img src="/assets/logo-tekber.png" alt="Logo TekBer" />
          <div>
            <h1>CV. TEKNOLOGI BERJAYA</h1>
            <p>
              Office: Griya Pesona Asri Blok J No. 34 RT 005/RW 010 Kel. Medokan Ayu, Kec. Rungkut, Surabaya
              <br />
              Telp : 081331274649
              <br />
              Email : teknologiberjaya@gmail.com / cvtekber@gmail.com
              <br />
              NPWP : 0814 6130 8961 5000
            </p>
          </div>
        </header>
        <div className="spk-body">
          <h2>SURAT PERINTAH KERJA</h2>
          <p className="spk-no">No. {spkNo}</p>

          <p>Yang bertanda tangan di bawah ini:</p>
          <table className="spk-table">
            <tbody>
              <tr><td>Nama</td><td>:</td><td><strong>Selina Laili Salsabela</strong></td></tr>
              <tr><td>Jabatan</td><td>:</td><td>Admin Teknik</td></tr>
            </tbody>
          </table>

          <p>Dengan ini memberikan perintah kepada:</p>
          <table className="spk-table">
            <tbody>
              <tr><td>Nama</td><td>:</td><td><strong>{employee.name}</strong></td></tr>
              <tr><td>Jabatan</td><td>:</td><td>{employee.position || '—'}</td></tr>
            </tbody>
          </table>

          <p>
            Untuk melaksanakan pekerjaan {assignment.role} pada proyek {project.name}
            {project.client ? ` untuk ${project.client}` : ''} dengan ketentuan sebagai berikut:
          </p>
          <table className="spk-table">
            <tbody>
              <tr><td>Waktu pelaksanaan</td><td>:</td><td><strong>{hari} hari kerja</strong></td></tr>
              <tr><td>Tanggal pelaksanaan</td><td>:</td><td>{dmy(assignment.start)} s.d. {dmy(assignment.end)}</td></tr>
              <tr><td>Tempat pelaksanaan</td><td>:</td><td>{project.site}</td></tr>
            </tbody>
          </table>

          <p>
            Instruksi / Rincian pekerjaan:
            <br />
            {assignment.role} — {project.name}
          </p>
          <p>Demikian surat perintah kerja ini dibuat untuk dilaksanakan dengan penuh tanggung jawab.</p>

          <div className="spk-sign">
            <div>
              <p>Penerima Perintah,<br /><b>{employee.position || 'Karyawan'}</b></p>
              <div className="spk-sign-space" />
              <strong>{employee.name}</strong>
            </div>
            <div>
              <p>Surabaya, {dmy(TODAY)}<br />Pemberi Perintah,</p>
              <div className="spk-sign-space" />
              <strong>Selina Laili Salsabela</strong>
            </div>
          </div>
        </div>
        <div className="spk-bottombar" />
      </div>
    </article>
  );
}

export function printAssignmentLetter() {
  const cleanup = () => document.body.classList.remove('print-assignment-letter');
  document.body.classList.add('print-assignment-letter');
  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
}
