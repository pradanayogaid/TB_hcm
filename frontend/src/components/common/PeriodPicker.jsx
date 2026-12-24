import { useHcm } from '../../context/HcmContext';

export default function PeriodPicker({ id = 'period' }) {
  const { state, payPeriod, setPayPeriod } = useHcm();
  return (
    <select
      id={id}
      className="period"
      aria-label="Periode payroll"
      value={payPeriod}
      onChange={(e) => setPayPeriod(e.target.value)}
    >
      {(state.periods || []).map((p) => (
        <option key={p.period} value={p.period}>
          {p.period}
        </option>
      ))}
    </select>
  );
}
