import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import { useHcm } from '../../context/HcmContext';
import { SKILL_CATALOG } from '../../utils/defaultData';

export default function SkillMatrixPage() {
  const { state } = useHcm();

  const employeesWithSkills = state.employees.filter((e) => state.skills.some((s) => s.emp === e.id));

  return (
    <ListPageLayout
      group="COMPETENCY & CERTIFICATION"
      title="Skill Matrix"
      sub="1 Basic · 2 Intermediate · 3 Advanced · 4 Expert. — berarti belum tercatat."
      cols={['Karyawan', ...SKILL_CATALOG]}
      rows={employeesWithSkills.map((e) => [
        <AvatarCell employee={e} key="e" />,
        ...SKILL_CATALOG.map((k) => {
          const s = state.skills.find((x) => x.emp === e.id && x.skill === k);
          return s ? (
            <span key={k} className={`skill-level level-${s.level}`}>
              {s.level}
            </span>
          ) : (
            '—'
          );
        }),
      ])}
    />
  );
}
