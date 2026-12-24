import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_HCM_STATE } from '../utils/defaultData';
import { contractReminderDaysLeft, daysLeft, periodFromDate } from '../utils/dates';
import { FMT } from '../utils/format';
import { useToast } from './ToastContext';
import * as employeesApi from '../api/employees';
import * as organizationApi from '../api/organization';
import * as recordsApi from '../api/records';
import * as attendanceApi from '../api/attendance';
import * as leaveApi from '../api/leave';
import * as timesheetApi from '../api/timesheet';
import * as payrollApi from '../api/payroll';
import * as workforceApi from '../api/workforce';
import * as recruitmentApi from '../api/recruitment';
import * as hrAdminApi from '../api/hrAdmin';
import * as accountsApi from '../api/accounts';
import * as auditApi from '../api/audit';

const HcmContext = createContext(null);

export function HcmProvider({ user, children }) {
  const { showToast } = useToast();
  const [state, setState] = useState(DEFAULT_HCM_STATE);
  const [records, setRecords] = useState({ documents: [], contracts: [], histories: [], processes: [] });
  const [paklarings, setPaklarings] = useState([]);
  const [att, setAtt] = useState({
    attendances: [],
    corrections: [],
    shifts: [],
    locations: [],
    location_requests: [],
    daily_payroll_inputs: [],
    today: '',
    month: '',
    me: null,
  });
  const [contractReminders, setContractReminders] = useState([]);
  const [myPayslips, setMyPayslips] = useState([]);
  const [payrollItemsByPeriod, setPayrollItemsByPeriod] = useState({});
  const [periodsByName, setPeriodsByName] = useState({});
  const [adjustmentEmployees, setAdjustmentEmployees] = useState([]);
  const [liveFlags, setLiveFlags] = useState({
    workforce: false,
    leave: false,
    ts: false,
    payroll: false,
    recruit: false,
  });
  const [payPeriod, setPayPeriod] = useState('Desember 2026');
  const [essEmp, setEssEmp] = useState('EMP-001');

  const userRole = user?.role || '';
  const canManage = useMemo(() => ['admin', 'hrd'].includes(userRole), [userRole]);
  const isPrivilegedPayroll = useMemo(
    () => ['admin', 'hrd', 'finance', 'manajemen'].includes(userRole),
    [userRole]
  );

  const syncEmployees = useCallback(async () => {
    const rows = await employeesApi.getEmployees();
    const mapped = (Array.isArray(rows) ? rows : []).map(employeesApi.mapEmployeeFromApi);
    setState((prev) => {
      const balances = [...prev.balances];
      mapped.forEach((e) => {
        if (!balances.some((b) => b.emp === e.id)) {
          balances.push({ emp: e.id, quota: 12, used: 0, pending: 0 });
        }
      });
      return { ...prev, employees: mapped, balances };
    });
    if (mapped.length && !mapped.some((e) => e.id === essEmp)) {
      setEssEmp(mapped[0].id);
    }
    return mapped;
  }, [essEmp]);

  const syncOrganization = useCallback(async () => {
    const o = await organizationApi.getOrganization();
    setState((prev) => ({
      ...prev,
      divisions: (o.divisions || []).map((d) => d.name),
      departments: (o.departments || []).map((d) => ({
        _id: d.id,
        name: d.name,
        division: d.division?.name || '—',
        head: d.head?.name || '—',
        head_id: d.head_id,
        count: d.employees_count ?? 0,
        location: d.location || '—',
        status: d.status,
      })),
      positions: (o.positions || []).map((p) => ({
        _id: p.id,
        title: p.title,
        level: p.level,
        dept: p.department?.name || '—',
        department_id: p.department_id,
        count: p.employees_count ?? 0,
        status: p.status,
      })),
      jobdesc: (o.positions || []).map((p) => ({
        _id: p.id,
        title: p.title,
        dept: p.department?.name || '—',
        summary: p.job_summary || '',
        qualification: p.qualification || '',
        status: p.status,
      })),
      approvals: (o.approvals || []).map((a) => ({
        _id: a.id,
        type: a.type,
        l1: a.level1,
        l2: a.level2 || '—',
        l3: a.level3 || '—',
        status: a.status,
      })),
    }));
  }, []);

  const syncRecords = useCallback(async () => {
    if (!canManage) return;
    const data = await recordsApi.getRecords();
    setRecords({
      documents: data.documents || [],
      contracts: data.contracts || [],
      histories: data.histories || [],
      processes: data.processes || [],
    });
  }, [canManage]);

  const syncPaklarings = useCallback(async () => {
    if (!canManage) return;
    const data = await recordsApi.getPaklarings();
    setPaklarings(data.paklarings || []);
  }, [canManage]);

  const syncAttendance = useCallback(async (month) => {
    const data = await attendanceApi.getAttendance(month);
    setAtt(data);
    return data;
  }, []);

  const syncLeaves = useCallback(async () => {
    const d = await leaveApi.getLeavesHcm();
    setState((prev) => ({
      ...prev,
      leaves: Array.isArray(d.leaves) ? d.leaves : prev.leaves,
      balances: Array.isArray(d.balances) ? d.balances : prev.balances,
      leaveTypes: Array.isArray(d.leaveTypes) ? d.leaveTypes : prev.leaveTypes,
      holidays: Array.isArray(d.holidays) ? d.holidays : prev.holidays,
    }));
    setLiveFlags((f) => ({ ...f, leave: true }));
    return d;
  }, []);

  const syncTimesheets = useCallback(async () => {
    const d = await timesheetApi.getTimesheetsHcm();
    setState((prev) => ({
      ...prev,
      timesheets: Array.isArray(d.timesheets) ? d.timesheets : prev.timesheets,
      overtimes: Array.isArray(d.overtimes) ? d.overtimes : prev.overtimes,
    }));
    setLiveFlags((f) => ({ ...f, ts: true }));
    return d;
  }, []);

  const syncWorkforce = useCallback(async () => {
    const data = await workforceApi.getWorkforce();
    setState((prev) => ({
      ...prev,
      projects: Array.isArray(data.projects) ? data.projects : prev.projects,
      requests: Array.isArray(data.requests) ? data.requests : prev.requests,
      assignments: Array.isArray(data.assignments) ? data.assignments : prev.assignments,
      skills: Array.isArray(data.skills) ? data.skills : prev.skills,
      certificates: Array.isArray(data.certificates) ? data.certificates : prev.certificates,
      trainings: Array.isArray(data.trainings) ? data.trainings : prev.trainings,
    }));
    setLiveFlags((f) => ({ ...f, workforce: true }));
    return data;
  }, []);

  const syncPayroll = useCallback(async () => {
    if (!isPrivilegedPayroll) return null;
    const data = await payrollApi.getSalary();
    if (!data || !Array.isArray(data.periods) || !Array.isArray(data.items)) {
      throw new Error('Respons /api/salary tidak sesuai kontrak.');
    }

    const nextPeriodsByName = {};
    const nextItemsByPeriod = {};
    const nextBatchesByPeriod = {};

    data.periods.forEach((p) => {
      nextPeriodsByName[p.name] = p;
    });

    for (const p of data.periods) {
      const detail = await payrollApi.getSalary(p.id);
      const items = Array.isArray(detail.items) ? detail.items : [];
      await Promise.all(
        items.map(async (item) => {
          try {
            const slip = await payrollApi.getPayrollItem(item.id);
            if (slip && slip.id) Object.assign(item, slip);
          } catch {
            // abaikan kegagalan detail per item
          }
        })
      );
      nextItemsByPeriod[p.name] = items;
    }

    const adjustmentData = await payrollApi.getSalaryAdjustments();
    const adjEmployees = Array.isArray(adjustmentData.employees) ? adjustmentData.employees : [];
    const mappedAdjustments = (adjustmentData.requests || []).map((row) => ({
      id: row.code,
      pk: row.id,
      emp: row.employee?.code || '',
      period: row.period?.name || '',
      component: row.component,
      amount: Number(row.amount || 0),
      reason: row.reason,
      status: row.status,
      canDecide: !!row.can_decide,
      pendingLabel: row.pending_label || null,
    }));

    const batches = await payrollApi.getPayrollBatches();
    (Array.isArray(batches) ? batches : []).forEach((b) => {
      const name = b.period?.name;
      if (name) nextBatchesByPeriod[name] = b;
    });

    setPeriodsByName(nextPeriodsByName);
    setPayrollItemsByPeriod(nextItemsByPeriod);
    setAdjustmentEmployees(adjEmployees);

    setState((prev) => {
      const nextBatches = { ...prev.batches };
      const nextPeriods = [...prev.periods];

      for (const p of data.periods) {
        const name = p.name;
        const batch = nextBatchesByPeriod[name];
        const items = nextItemsByPeriod[name] || [];
        const rows = {};
        const paid = {};

        items.forEach((item) => {
          const code = item.employee?.code ? String(item.employee.code) : null;
          if (!code) return;
          rows[code] = {
            net: Number(item.net || 0),
            gross: Number(item.gross || 0),
            deduction: Number(item.deduction || 0),
            employee_id: item.employee_id,
            payroll_item_id: item.id,
          };
          if (item.payment_status === 'Dibayar') {
            const payment = item.payment || {};
            paid[code] = {
              date: payment.paid_on || '',
              ref: payment.reference || '',
            };
          }
        });

        if (batch) {
          nextBatches[name] = {
            ...(nextBatches[name] || {}),
            pk: batch.id,
            periodName: name,
            status: batch.status,
            journal: batch.posting_status,
            approvalProgress: Array.isArray(batch.approval_progress) ? batch.approval_progress : [],
            pendingApproval: batch.pending_approval || null,
            canDecide: batch.can_decide === true,
            rows,
            paid,
            allocation: [],
          };
        } else {
          delete nextBatches[name];
        }

        const existingPeriod = nextPeriods.find((lp) => lp.period === name);
        if (existingPeriod) {
          existingPeriod.status = p.status;
          existingPeriod.payDate = p.pay_date;
        } else {
          nextPeriods.unshift({ period: name, payDate: p.pay_date, status: p.status });
        }
      }

      return {
        ...prev,
        adjustments: mappedAdjustments,
        batches: nextBatches,
        periods: nextPeriods,
      };
    });

    setLiveFlags((f) => ({ ...f, payroll: true }));
    return data;
  }, [isPrivilegedPayroll]);

  const syncRecruitment = useCallback(async () => {
    if (!canManage) return;
    const [vacancies, applicants] = await Promise.all([
      recruitmentApi.getVacancies(),
      recruitmentApi.getApplicants(),
    ]);
    const mappedApplicants = (Array.isArray(applicants) ? applicants : []).map((row) => ({
      ...row,
      id: String(row.code || row.id),
      code: String(row.code || row.id),
      serverId: row.id,
    }));
    const completedHistory = mappedApplicants
      .filter((a) => ['Diterima', 'Ditolak'].includes(a.stage))
      .map((a) => ({
        _recruitmentApplicantCode: a.code,
        candidate: a.name,
        position: a.vacancy_title || a.vacancy || '-',
        vacancy: a.vacancy || '-',
        join: '-',
        source: a.source || '-',
        status: a.stage,
      }));
    setState((prev) => ({
      ...prev,
      vacancies: Array.isArray(vacancies) ? vacancies : prev.vacancies,
      applicants: mappedApplicants,
      recruitHistory: completedHistory,
    }));
    setLiveFlags((f) => ({ ...f, recruit: true }));
  }, [canManage]);

  const syncOfferingLetters = useCallback(async () => {
    if (!canManage) return;
    const data = await recruitmentApi.getOfferingLetters();
    setState((prev) => ({ ...prev, offeringLetters: data.offering_letters || [] }));
  }, [canManage]);

  const syncHrAdmin = useCallback(async () => {
    const data = await hrAdminApi.getHrAdmin();
    setState((prev) => ({
      ...prev,
      announcements: Array.isArray(data.announcements)
        ? data.announcements.map((item) => ({ ...item, id: String(item.id), date: item.date || '' }))
        : prev.announcements,
      policies: Array.isArray(data.policies) && data.policies.length ? data.policies : prev.policies,
      warnings: Array.isArray(data.warnings) ? data.warnings : prev.warnings,
      discipline: Array.isArray(data.discipline) ? data.discipline : prev.discipline,
    }));
  }, []);

  const syncAccounts = useCallback(async () => {
    if (!canManage) return;
    const data = await accountsApi.getAccounts();
    setState((prev) => ({ ...prev, accounts: data }));
  }, [canManage]);

  const syncAuditLogs = useCallback(async () => {
    if (!canManage) return;
    const rows = await auditApi.getAuditLogs();
    setState((prev) => ({ ...prev, auditLogs: Array.isArray(rows) ? rows : [] }));
  }, [canManage]);

  const syncContractReminders = useCallback(async () => {
    const rows = await employeesApi.getContractReminders();
    setContractReminders(Array.isArray(rows) ? rows : []);
    return rows;
  }, []);

  const syncMyPayslips = useCallback(async () => {
    try {
      const rows = await payrollApi.getMyPayslips();
      setMyPayslips(Array.isArray(rows) ? rows : []);
    } catch {
      setMyPayslips([]);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    const loaders = [
      syncEmployees().catch((err) => showToast('Data karyawan gagal dimuat: ' + err.message)),
      syncOrganization().catch(() => {}),
      syncContractReminders().catch(() => {}),
      syncMyPayslips(),
      syncLeaves().catch(() => {}),
      syncTimesheets().catch(() => {}),
      syncWorkforce().catch(() => {}),
      syncHrAdmin().catch(() => {}),
      syncAttendance().catch(() => {}),
    ];
    if (isPrivilegedPayroll) {
      loaders.push(syncPayroll().catch(() => {}));
    }
    if (canManage) {
      loaders.push(
        syncRecruitment().catch(() => {}),
        syncOfferingLetters().catch(() => {}),
        syncRecords().catch(() => {})
      );
    }
    Promise.allSettled(loaders);
  }, [
    user,
    canManage,
    isPrivilegedPayroll,
    syncEmployees,
    syncOrganization,
    syncContractReminders,
    syncMyPayslips,
    syncLeaves,
    syncTimesheets,
    syncWorkforce,
    syncHrAdmin,
    syncAttendance,
    syncPayroll,
    syncRecruitment,
    syncOfferingLetters,
    syncRecords,
    showToast,
  ]);

  const emp = useCallback(
    (id) =>
      state.employees.find((e) => e.id === id) || {
        id: id || '—',
        name: id || '—',
        position: '—',
        dept: '—',
        base: 0,
        p: 1,
      },
    [state.employees]
  );

  const project = useCallback(
    (id) => state.projects.find((p) => p.id === id) || { id, name: id || '—', site: '—', kind: 'Proyek' },
    [state.projects]
  );

  const vac = useCallback(
    (code) => state.vacancies.find((v) => v.code === code),
    [state.vacancies]
  );

  const expiringEmployees = useCallback(() => {
    return state.employees
      .filter((e) => {
        const d = daysLeft(e.contractEnd);
        return d !== null && d >= 0 && d <= 120;
      })
      .sort((a, b) => daysLeft(a.contractEnd) - daysLeft(b.contractEnd));
  }, [state.employees]);

  const openVacancies = useCallback(
    () => state.vacancies.filter((v) => v.status === 'Dibuka'),
    [state.vacancies]
  );

  const pendingList = useCallback(
    (limit) => {
      const items = [];
      state.leaves
        .filter((l) => l.status === 'Menunggu')
        .forEach((l) =>
          items.push({
            icon: 'calendar',
            title: `Pengajuan ${l.type}`,
            meta: `${emp(l.emp).name} · ${l.days} hari`,
            page: 'leave-requests',
            color: 'orange',
          })
        );
      state.overtimes
        .filter((o) => o.status === 'Menunggu')
        .forEach((o) =>
          items.push({
            icon: 'timer',
            title: 'Pengajuan Lembur',
            meta: `${emp(o.emp).name} · ${o.hours} jam`,
            page: 'timesheet-approval',
            color: 'purple',
          })
        );
      state.corrections
        .filter((c) => c.status === 'Menunggu')
        .forEach((c) =>
          items.push({
            icon: 'edit',
            title: 'Koreksi Absensi',
            meta: `${emp(c.emp).name} · ${c.type}`,
            page: 'attendance-correction',
            color: 'orange',
          })
        );
      state.timesheets
        .filter((t) => t.status === 'Menunggu')
        .forEach((t) =>
          items.push({
            icon: 'clipboard',
            title: 'Timesheet Baru',
            meta: `${emp(t.emp).name} · ${t.hours} jam`,
            page: 'timesheet-approval',
            color: 'purple',
          })
        );
      state.adjustments
        .filter((a) => a.status === 'Menunggu')
        .forEach((a) =>
          items.push({
            icon: 'sliders',
            title: 'Penyesuaian Gaji',
            meta: `${emp(a.emp).name} · ${FMT(a.amount)}`,
            page: 'salary-approval',
            color: 'orange',
          })
        );

      const contractRows = contractReminders.length
        ? contractReminders.map((e) => ({ employee: e, days: Number(e.days_remaining) }))
        : state.employees.map((e) => ({ employee: e, days: contractReminderDaysLeft(e.contractEnd) }));

      contractRows
        .filter((x) => Number.isInteger(x.days) && x.days >= 0 && x.days <= 6)
        .sort((a, b) => a.days - b.days)
        .forEach((x) =>
          items.push({
            icon: 'file',
            title: 'Kontrak segera berakhir',
            meta: `${x.employee.name} · ${x.days === 0 ? 'Berakhir hari ini' : `Sisa ${x.days} hari`}`,
            page: 'employee-directory',
            color: 'orange',
          })
        );

      return limit ? items.slice(0, limit) : items;
    },
    [state.leaves, state.overtimes, state.corrections, state.timesheets, state.adjustments, state.employees, contractReminders, emp]
  );

  const pendingCount = useMemo(
    () =>
      state.leaves.filter((l) => l.status === 'Menunggu').length +
      state.overtimes.filter((o) => o.status === 'Menunggu').length +
      state.corrections.filter((c) => c.status === 'Menunggu').length +
      state.timesheets.filter((t) => t.status === 'Menunggu').length +
      state.adjustments.filter((a) => a.status === 'Menunggu').length,
    [state.leaves, state.overtimes, state.corrections, state.timesheets, state.adjustments]
  );

  const value = {
    user,
    userRole,
    canManage,
    isPrivilegedPayroll,
    state,
    setState,
    records,
    paklarings,
    att,
    contractReminders,
    myPayslips,
    payrollItemsByPeriod,
    periodsByName,
    adjustmentEmployees,
    liveFlags,
    payPeriod,
    setPayPeriod,
    essEmp,
    setEssEmp,
    emp,
    project,
    vac,
    expiringEmployees,
    openVacancies,
    pendingList,
    pendingCount,
    syncEmployees,
    syncOrganization,
    syncRecords,
    syncPaklarings,
    syncAttendance,
    syncLeaves,
    syncTimesheets,
    syncPayroll,
    syncWorkforce,
    syncRecruitment,
    syncOfferingLetters,
    syncHrAdmin,
    syncAccounts,
    syncAuditLogs,
    syncContractReminders,
    syncMyPayslips,
    periodFromDate,
  };

  return <HcmContext.Provider value={value}>{children}</HcmContext.Provider>;
}

export function useHcm() {
  const ctx = useContext(HcmContext);
  if (!ctx) throw new Error('useHcm harus digunakan di dalam HcmProvider');
  return ctx;
}
