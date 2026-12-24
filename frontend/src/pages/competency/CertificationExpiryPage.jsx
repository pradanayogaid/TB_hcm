import ListPageLayout from '../../components/common/ListPageLayout';
import AvatarCell from '../../components/common/AvatarCell';
import Badge from '../../components/common/Badge';
import { useHcm } from '../../context/HcmContext';
import { fmtDate } from '../../utils/dates';
import { certStatus } from '../../utils/payrollCalc';

export default function CertificationExpiryPage() {
  const { state, emp } = useHcm();
  const expiring = state.certificates.filter((c) => certStatus(c) !== 'Valid');

  return (
    <ListPageLayout
      group="COMPETENCY & CERTIFICATION"
      title="Masa Berlaku Sertifikasi"
      sub="Sertifikat kedaluwarsa atau akan berakhir dalam 90 hari."
      cols={['Karyawan', 'Sertifikat', 'Nomor', 'Penerbit', 'Terbit', 'Berlaku sampai', 'Status']}
      rows={expiring.map((c) => {
        const st = certStatus(c);
        return [
          <AvatarCell employee={emp(c.emp)} key="e" />,
          c.name,
          c.number,
          c.issuer,
          fmtDate(c.issued),
          fmtDate(c.expiry),
          <Badge key="s" color={st === 'Kedaluwarsa' ? 'red' : 'orange'}>{st}</Badge>,
        ];
      })}
    />
  );
}
