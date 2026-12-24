// Daftar halaman yang sudah dipindah ke React: { idHalaman: Komponen }.
// Id halaman = id menu di mesin HCM (mis. 'workforce-calendar'). Halaman yang tidak terdaftar tetap digambar mesin lama.
import WorkforceCalendar from './WorkforceCalendar.jsx';

import Employees, { EmployeeDetail } from './Employees.jsx';

import AttendanceToday from './AttendanceToday.jsx';
import AttendanceSchedule from './AttendanceSchedule.jsx';
import AttendanceLocation from './AttendanceLocation.jsx';
import { AttendanceCorrection, AttendanceRecap } from './AttendanceReports.jsx';
import LeaveRecap from './LeaveRecap.jsx';
import OfferingLetters from './OfferingLetters.jsx';
import EmployeeContracts from './EmployeeContracts.jsx';
import EmployeeDocuments from './EmployeeDocuments.jsx';
import EmployeeHistory from './EmployeeHistory.jsx';
import EmployeeOffboarding from './EmployeeOffboarding.jsx';
import { TimesheetDaily, OvertimeRequests } from './TimesheetPages.jsx';
import { OvertimeRecap, ProjectTimesheet, ProductionTimesheet, OvertimeApproval } from './TimesheetRecaps.jsx';
import SalaryComponents from './SalaryComponents.jsx';
import SalaryPeriods from './SalaryPeriods.jsx';
import SalaryCalc from './SalaryCalc.jsx';
import SalaryAdjustments from './SalaryAdjustments.jsx';
import SalaryApproval from './SalaryApproval.jsx';
import SalaryPayments from './SalaryPayments.jsx';
import Payslips from './Payslips.jsx';
import SalaryMaster from './SalaryMaster.jsx';
import LaborAllocation from './LaborAllocation.jsx';
import PayrollBatch from './PayrollBatch.jsx';
import PayrollBatchApproval from './PayrollBatchApproval.jsx';
import SalaryHistory from './SalaryHistory.jsx';

export default {
  'attendance-today': AttendanceToday,
  'attendance-schedule': AttendanceSchedule,
  'attendance-location': AttendanceLocation,
  'attendance-correction': AttendanceCorrection,
  'attendance-recap': AttendanceRecap,
  'leave-recap': LeaveRecap,
  'offering-letters': OfferingLetters,
  'employee-contracts': EmployeeContracts,
  'employee-documents': EmployeeDocuments,
  'employee-history': EmployeeHistory,
  'employee-offboarding': EmployeeOffboarding,
  'timesheet-daily': TimesheetDaily,
  'overtime-requests': OvertimeRequests,
  'overtime-recap': OvertimeRecap,
  'timesheet-project': ProjectTimesheet,
  'timesheet-production': ProductionTimesheet,
  'overtime-approval': OvertimeApproval,
  'salary-components': SalaryComponents,
  'salary-periods': SalaryPeriods,
  'salary-calc': SalaryCalc,
  'salary-adjustments': SalaryAdjustments,
  'salary-approval': SalaryApproval,
  'salary-payments': SalaryPayments,
  'payslips': Payslips,
  'salary-history': SalaryHistory,
  'salary-master': SalaryMaster,
  'labor-allocation': LaborAllocation,
  'payroll-batch': PayrollBatch,
  'payroll-batch-approval': PayrollBatchApproval,
  'employee-directory': Employees,
  'employee-detail': EmployeeDetail,
  'workforce-calendar': WorkforceCalendar,
};

