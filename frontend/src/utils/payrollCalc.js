import { TODAY, daysLeft, periodFromDate } from './dates';

export function allowanceFor(e) {
  return Number(e?.allowance ?? 1000000);
}

export function deductionFor(e) {
  const bpjs = Number(e?.demoBpjs ?? 180000);
  const pph = Number(e?.demoPph ?? 125000);
  return { bpjs, pph, total: bpjs + pph };
}

export function payrollFor(state, e, period) {
  const batch = state.batches?.[period];
  if (batch && !batch.rows?.[e.id]) {
    return {
      base: 0, allow: 0, bpjs: 0, pph: 0, other: 0,
      gross: 0, deduction: 0, net: 0, employer: 0, status: 'Tidak tersedia',
    };
  }
  if (batch?.rows?.[e.id]) {
    const r = batch.rows[e.id];
    return { ...r, status: batch.paid?.[e.id] ? 'Dibayar' : batch.status };
  }
  const d = deductionFor(e);
  const adjustments = (state.adjustments || []).filter(
    (a) => a.emp === e.id && a.status === 'Disetujui' && (a.period || 'Desember 2026') === period
  );
  const extra = adjustments.filter((a) => a.amount > 0).reduce((a, b) => a + b.amount, 0);
  const other = -adjustments.filter((a) => a.amount < 0).reduce((a, b) => a + b.amount, 0);
  const allow = allowanceFor(e) + extra;
  const gross = (Number(e.base) || 0) + allow;
  const deduction = d.total + other;
  return {
    base: Number(e.base) || 0,
    allow,
    bpjs: d.bpjs,
    pph: d.pph,
    other,
    gross,
    deduction,
    net: gross - deduction,
    employer: Number(e.employer ?? 250000),
    status: 'Draft',
  };
}

export function payrollTotals(state, period) {
  const batch = state.batches?.[period];
  const rows = batch
    ? Object.values(batch.rows || {})
    : (state.employees || []).filter((e) => e.status === 'Aktif').map((e) => payrollFor(state, e, period));
  return {
    gross: rows.reduce((a, r) => a + Number(r.gross || 0), 0),
    deduction: rows.reduce((a, r) => a + Number(r.deduction || 0), 0),
    net: rows.reduce((a, r) => a + Number(r.net || 0), 0),
    count: rows.length,
  };
}

export function approvedHours(state, empId, period) {
  return (state.timesheets || []).filter(
    (t) => t.emp === empId && t.status === 'Disetujui' && (!period || periodFromDate(t.date) === period)
  );
}

export function buildAlloc(state, period, rows) {
  const out = [];
  Object.entries(rows || {}).forEach(([id, r]) => {
    const costs = Number(r.gross || 0) + Number(r.employer || 0);
    const times = approvedHours(state, id, period);
    const total = times.reduce((a, t) => a + Number(t.hours || 0), 0);
    const base = Math.max(160, total);
    const grouped = {};
    times.forEach((t) => {
      grouped[t.project] = (grouped[t.project] || 0) + Number(t.hours || 0);
    });
    let allocated = 0;
    Object.entries(grouped)
      .filter(([p]) => p !== 'INT-2026')
      .forEach(([p, h]) => {
        const amount = Math.round((costs * h) / base);
        allocated += amount;
        out.push({ emp: id, project: p, hours: h, amount });
      });
    const nonInternalHours = Object.entries(grouped)
      .filter(([p]) => p !== 'INT-2026')
      .reduce((a, [, h]) => a + h, 0);
    out.push({
      emp: id,
      project: 'INT-2026',
      hours: Math.max(0, base - nonInternalHours),
      amount: costs - allocated,
    });
  });
  return out;
}

export function getAllocRows(state, payPeriod) {
  if (state.batches?.[payPeriod]?.allocation?.length) {
    return state.batches[payPeriod].allocation;
  }
  const rows = Object.fromEntries(
    (state.employees || [])
      .filter((e) => e.status === 'Aktif')
      .map((e) => [e.id, payrollFor(state, e, payPeriod)])
  );
  return buildAlloc(state, payPeriod, rows);
}

export function activeAssignment(state, empId, date = TODAY) {
  return (state.assignments || []).filter(
    (a) => a.emp === empId && a.status === 'Aktif' && a.start <= date && a.end >= date
  );
}

export function availability(state, e) {
  if ((state.leaves || []).some((l) => l.emp === e.id && l.status === 'Disetujui' && l.start <= TODAY && l.end >= TODAY)) {
    return 'Cuti';
  }
  if (activeAssignment(state, e.id).length) return 'Ditugaskan';
  return e.status === 'Aktif' ? 'Tersedia' : 'Tidak aktif';
}

export function certStatus(c) {
  if (c.expiry < TODAY) return 'Kedaluwarsa';
  const left = daysLeft(c.expiry);
  if (left !== null && left <= 90) return 'Akan Berakhir';
  return 'Valid';
}
