import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import AssignmentLetterContent, { printAssignmentLetter } from '../../components/modals/AssignmentLetterModal';
import { useHcm } from '../../context/HcmContext';
import { useModal } from '../../context/ModalContext';
import { fmtDate } from '../../utils/dates';

export default function AssignmentLettersPage() {
  const { state, emp, project } = useHcm();
  const { openModal } = useModal();

  const openLetter = (a) => {
    const e = emp(a.emp);
    const p = project(a.project);
    openModal({
      title: 'Pratinjau Surat Penugasan',
      body: <AssignmentLetterContent assignment={a} employee={e} project={p} />,
      footer: (
        <button type="button" className="btn primary" onClick={printAssignmentLetter}>
          Cetak Surat
        </button>
      ),
    });
  };

  return (
    <ListPageLayout
      group="HR ADMINISTRATION"
      title="Surat Penugasan"
      sub="Referensi penugasan personel; pratinjau surat perintah kerja dapat dicetak."
      cols={['Referensi', 'Karyawan', 'Proyek', 'Periode', 'Aksi']}
      rows={state.assignments.map((a) => [
        a.id,
        <AvatarCell employee={emp(a.emp)} key="e" />,
        <div key="p"><b>{a.project}</b><br /><small className="muted">{project(a.project).name}</small></div>,
        `${fmtDate(a.start)} — ${fmtDate(a.end)}`,
        <button key="l" type="button" className="btn small" onClick={() => openLetter(a)}>
          Lihat Surat
        </button>,
      ])}
    />
  );
}
