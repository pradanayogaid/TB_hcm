import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { getMe } from './api/auth';
import { ToastProvider } from './context/ToastContext';
import { ModalProvider } from './context/ModalContext';
import { HcmProvider } from './context/HcmContext';
import AppShell from './components/layout/AppShell';

import LoginPage from './pages/auth/LoginPage';
import ProfilePage from './pages/profile/ProfilePage';

// Dashboard
import DashboardOverviewPage from './pages/dashboard/DashboardOverviewPage';
import DashboardAttendancePage from './pages/dashboard/DashboardAttendancePage';
import DashboardRecruitmentPage from './pages/dashboard/DashboardRecruitmentPage';

// Employee Management
import EmployeeDirectoryPage from './pages/employee/EmployeeDirectoryPage';
import EmployeeDetailPage from './pages/employee/EmployeeDetailPage';
import OfferingLettersPage from './pages/employee/OfferingLettersPage';
import EmployeeContractsPage from './pages/employee/EmployeeContractsPage';
import EmployeeDocumentsPage from './pages/employee/EmployeeDocumentsPage';
import EmployeeHistoryPage from './pages/employee/EmployeeHistoryPage';
import EmployeeOnboardingPage from './pages/employee/EmployeeOnboardingPage';
import EmployeeOffboardingPage from './pages/employee/EmployeeOffboardingPage';

// Organization
import DepartmentsPage from './pages/organization/DepartmentsPage';
import PositionsPage from './pages/organization/PositionsPage';
import OrgStructurePage from './pages/organization/OrgStructurePage';
import JobDescriptionsPage from './pages/organization/JobDescriptionsPage';
import ApprovalHierarchyPage from './pages/organization/ApprovalHierarchyPage';

// Attendance
import AttendanceTodayPage from './pages/attendance/AttendanceTodayPage';
import AttendanceSchedulePage from './pages/attendance/AttendanceSchedulePage';
import AttendanceLocationPage from './pages/attendance/AttendanceLocationPage';
import AttendanceCorrectionPage from './pages/attendance/AttendanceCorrectionPage';
import AttendanceRecapPage from './pages/attendance/AttendanceRecapPage';
import PerformanceAnalysisPage from './pages/attendance/PerformanceAnalysisPage';

// Leave Management
import LeaveRequestsPage from './pages/leave/LeaveRequestsPage';
import LeaveBalancePage from './pages/leave/LeaveBalancePage';
import LeaveTypesPage from './pages/leave/LeaveTypesPage';
import LeaveCalendarPage from './pages/leave/LeaveCalendarPage';
import LeaveApprovalPage from './pages/leave/LeaveApprovalPage';

// Project Workforce
import WorkforceRequestsPage from './pages/workforce/WorkforceRequestsPage';
import WorkforceAssignmentsPage from './pages/workforce/WorkforceAssignmentsPage';
import WorkforceAvailabilityPage from './pages/workforce/WorkforceAvailabilityPage';
import WorkforceCalendarPage from './pages/workforce/WorkforceCalendarPage';
import WorkforceHistoryPage from './pages/workforce/WorkforceHistoryPage';

// Timesheet & Overtime
import TimesheetDailyPage from './pages/timesheet/TimesheetDailyPage';
import TimesheetProjectPage from './pages/timesheet/TimesheetProjectPage';
import TimesheetProductionPage from './pages/timesheet/TimesheetProductionPage';
import OvertimeRequestsPage from './pages/timesheet/OvertimeRequestsPage';
import TimesheetApprovalPage from './pages/timesheet/TimesheetApprovalPage';
import OvertimeApprovalPage from './pages/timesheet/OvertimeApprovalPage';
import OvertimeRecapPage from './pages/timesheet/OvertimeRecapPage';

// Competency & Certification
import SkillMatrixPage from './pages/competency/SkillMatrixPage';
import CompetencyRegisterPage from './pages/competency/CompetencyRegisterPage';
import CertificationRegisterPage from './pages/competency/CertificationRegisterPage';
import CertificationExpiryPage from './pages/competency/CertificationExpiryPage';
import TrainingHistoryPage from './pages/competency/TrainingHistoryPage';

// Payroll Management
import SalaryComponentsPage from './pages/payroll/SalaryComponentsPage';
import SalaryPeriodsPage from './pages/payroll/SalaryPeriodsPage';
import SalaryCalcPage from './pages/payroll/SalaryCalcPage';
import SalaryAdjustmentsPage from './pages/payroll/SalaryAdjustmentsPage';
import SalaryApprovalPage from './pages/payroll/SalaryApprovalPage';
import SalaryPaymentsPage from './pages/payroll/SalaryPaymentsPage';
import PayslipsPage from './pages/payroll/PayslipsPage';
import SalaryHistoryPage from './pages/payroll/SalaryHistoryPage';
import SalaryMasterPage from './pages/payroll/SalaryMasterPage';
import LaborAllocationPage from './pages/payroll/LaborAllocationPage';
import PayrollBatchPage from './pages/payroll/PayrollBatchPage';
import PayrollBatchApprovalPage from './pages/payroll/PayrollBatchApprovalPage';

// Recruitment (Internal HCM)
import JobVacanciesPage from './pages/recruitment/JobVacanciesPage';
import ApplicantsPage from './pages/recruitment/ApplicantsPage';
import SelectionPipelinePage from './pages/recruitment/SelectionPipelinePage';
import RecruitmentHistoryPage from './pages/recruitment/RecruitmentHistoryPage';

// HR Administration
import AnnouncementsPage from './pages/hradmin/AnnouncementsPage';
import WarningsPage from './pages/hradmin/WarningsPage';
import DisciplinePage from './pages/hradmin/DisciplinePage';
import PoliciesPage from './pages/hradmin/PoliciesPage';
import AssignmentLettersPage from './pages/hradmin/AssignmentLettersPage';

// Reports & Analytics
import ReportEmployeesPage from './pages/reports/ReportEmployeesPage';
import ReportAttendancePage from './pages/reports/ReportAttendancePage';
import ReportLeavePage from './pages/reports/ReportLeavePage';
import ReportOvertimePage from './pages/reports/ReportOvertimePage';
import ReportPayrollPage from './pages/reports/ReportPayrollPage';
import ReportRecruitmentPage from './pages/reports/ReportRecruitmentPage';
import ReportManhourPage from './pages/reports/ReportManhourPage';
import ReportUtilizationPage from './pages/reports/ReportUtilizationPage';
import ReportLaborPage from './pages/reports/ReportLaborPage';

// Settings & Integration
import SettingsHrPage from './pages/settings/SettingsHrPage';
import SettingsAttendancePage from './pages/settings/SettingsAttendancePage';
import SettingsLeavePage from './pages/settings/SettingsLeavePage';
import SettingsCalendarPage from './pages/settings/SettingsCalendarPage';
import SettingsApprovalPage from './pages/settings/SettingsApprovalPage';
import SettingsPayrollPage from './pages/settings/SettingsPayrollPage';
import SettingsRolesPage from './pages/settings/SettingsRolesPage';
import IntegrationStatusPage from './pages/settings/IntegrationStatusPage';
import AuditLogPage from './pages/settings/AuditLogPage';
import AccountsPage from './pages/settings/AccountsPage';

// Portal
import EssPortalPage from './pages/portal/EssPortalPage';
import CareersPortalPage from './pages/portal/CareersPortalPage';

function AdminHrdOnly({ role, children }) {
  if (!['admin', 'hrd'].includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

function AuthenticatedApp({ user }) {
  return (
    <ToastProvider>
      <ModalProvider>
        <HcmProvider user={user}>
          <AppShell>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardOverviewPage />} />
              <Route path="/overview" element={<DashboardOverviewPage />} />
              <Route path="/dash-attendance" element={<DashboardAttendancePage />} />
              <Route path="/dash-recruitment" element={<DashboardRecruitmentPage />} />

              {/* Profile */}
              <Route path="/profil-saya" element={<ProfilePage />} />

              {/* Employee Management */}
              <Route path="/direktori-karyawan" element={<EmployeeDirectoryPage />} />
              <Route path="/employee-directory" element={<EmployeeDirectoryPage />} />
              <Route path="/direktori-karyawan/:code" element={<EmployeeDetailPage />} />
              <Route path="/offering-letters" element={<OfferingLettersPage />} />
              <Route path="/employee-contracts" element={<EmployeeContractsPage />} />
              <Route path="/employee-documents" element={<EmployeeDocumentsPage />} />
              <Route path="/employee-history" element={<EmployeeHistoryPage />} />
              <Route path="/employee-onboarding" element={<EmployeeOnboardingPage />} />
              <Route path="/employee-offboarding" element={<EmployeeOffboardingPage />} />

              {/* Organization */}
              <Route path="/departments" element={<DepartmentsPage />} />
              <Route path="/positions" element={<PositionsPage />} />
              <Route path="/org-structure" element={<OrgStructurePage />} />
              <Route path="/job-descriptions" element={<JobDescriptionsPage />} />
              <Route path="/approval-hierarchy" element={<ApprovalHierarchyPage />} />

              {/* Attendance */}
              <Route path="/attendance-today" element={<AttendanceTodayPage />} />
              <Route path="/attendance-schedule" element={<AttendanceSchedulePage />} />
              <Route path="/attendance-location" element={<AttendanceLocationPage />} />
              <Route path="/attendance-correction" element={<AttendanceCorrectionPage />} />
              <Route path="/attendance-recap" element={<AttendanceRecapPage />} />
              <Route path="/performance-analysis" element={<PerformanceAnalysisPage />} />

              {/* Leave Management */}
              <Route path="/leave-requests" element={<LeaveRequestsPage />} />
              <Route path="/leave-balance" element={<LeaveBalancePage />} />
              <Route path="/leave-types" element={<LeaveTypesPage />} />
              <Route path="/leave-calendar" element={<LeaveCalendarPage />} />
              <Route path="/leave-approval" element={<LeaveApprovalPage />} />

              {/* Project Workforce */}
              <Route path="/workforce-requests" element={<WorkforceRequestsPage />} />
              <Route path="/workforce-assignments" element={<WorkforceAssignmentsPage />} />
              <Route path="/workforce-availability" element={<WorkforceAvailabilityPage />} />
              <Route path="/workforce-calendar" element={<WorkforceCalendarPage />} />
              <Route path="/workforce-history" element={<WorkforceHistoryPage />} />

              {/* Timesheet & Overtime */}
              <Route path="/timesheet-daily" element={<TimesheetDailyPage />} />
              <Route path="/timesheet-project" element={<TimesheetProjectPage />} />
              <Route path="/timesheet-production" element={<TimesheetProductionPage />} />
              <Route path="/overtime-requests" element={<OvertimeRequestsPage />} />
              <Route path="/timesheet-approval" element={<TimesheetApprovalPage />} />
              <Route path="/overtime-approval" element={<OvertimeApprovalPage />} />
              <Route path="/overtime-recap" element={<OvertimeRecapPage />} />

              {/* Competency & Certification */}
              <Route path="/skill-matrix" element={<SkillMatrixPage />} />
              <Route path="/competency-register" element={<CompetencyRegisterPage />} />
              <Route path="/certification-register" element={<CertificationRegisterPage />} />
              <Route path="/certification-expiry" element={<CertificationExpiryPage />} />
              <Route path="/training-history" element={<TrainingHistoryPage />} />

              {/* Payroll Management */}
              <Route path="/salary-components" element={<SalaryComponentsPage />} />
              <Route path="/salary-periods" element={<SalaryPeriodsPage />} />
              <Route path="/salary-calc" element={<SalaryCalcPage />} />
              <Route path="/salary-adjustments" element={<SalaryAdjustmentsPage />} />
              <Route path="/salary-approval" element={<SalaryApprovalPage />} />
              <Route path="/salary-payments" element={<SalaryPaymentsPage />} />
              <Route path="/payslips" element={<PayslipsPage />} />
              <Route path="/salary-history" element={<SalaryHistoryPage />} />
              <Route path="/salary-master" element={<SalaryMasterPage />} />
              <Route path="/labor-allocation" element={<LaborAllocationPage />} />
              <Route path="/payroll-batch" element={<PayrollBatchPage />} />
              <Route path="/payroll-batch-approval" element={<PayrollBatchApprovalPage />} />

              {/* Recruitment (Internal HCM) */}
              <Route path="/lowongan" element={<JobVacanciesPage />} />
              <Route path="/job-vacancies" element={<JobVacanciesPage />} />
              <Route path="/pelamar" element={<ApplicantsPage />} />
              <Route path="/applicants" element={<ApplicantsPage />} />
              <Route path="/recruitment-selections" element={<SelectionPipelinePage />} />
              <Route path="/recruitment-history" element={<RecruitmentHistoryPage />} />

              {/* HR Administration */}
              <Route path="/announcements" element={<AnnouncementsPage />} />
              <Route path="/warnings" element={<WarningsPage />} />
              <Route path="/discipline" element={<DisciplinePage />} />
              <Route path="/policies" element={<PoliciesPage />} />
              <Route path="/assignment-letters" element={<AssignmentLettersPage />} />

              {/* Reports & Analytics */}
              <Route path="/report-employees" element={<ReportEmployeesPage />} />
              <Route path="/report-attendance" element={<ReportAttendancePage />} />
              <Route path="/report-leave" element={<ReportLeavePage />} />
              <Route path="/report-overtime" element={<ReportOvertimePage />} />
              <Route path="/report-payroll" element={<ReportPayrollPage />} />
              <Route path="/report-recruitment" element={<ReportRecruitmentPage />} />
              <Route path="/report-manhour" element={<ReportManhourPage />} />
              <Route path="/report-utilization" element={<ReportUtilizationPage />} />
              <Route path="/report-labor" element={<ReportLaborPage />} />

              {/* Settings & Integration */}
              <Route path="/settings-hr" element={<SettingsHrPage />} />
              <Route path="/settings-attendance" element={<SettingsAttendancePage />} />
              <Route path="/settings-leave" element={<SettingsLeavePage />} />
              <Route path="/settings-calendar" element={<SettingsCalendarPage />} />
              <Route path="/settings-approval" element={<SettingsApprovalPage />} />
              <Route path="/settings-payroll" element={<SettingsPayrollPage />} />
              <Route path="/settings-roles" element={<SettingsRolesPage />} />
              <Route path="/integration-status" element={<IntegrationStatusPage />} />
              <Route
                path="/audit-log"
                element={
                  <AdminHrdOnly role={user.role}>
                    <AuditLogPage />
                  </AdminHrdOnly>
                }
              />
              <Route
                path="/accounts"
                element={
                  <AdminHrdOnly role={user.role}>
                    <AccountsPage />
                  </AdminHrdOnly>
                }
              />

              {/* Portal */}
              <Route path="/ess" element={<EssPortalPage />} />
              <Route path="/careers-portal" element={<CareersPortalPage />} />

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AppShell>
        </HcmProvider>
      </ModalProvider>
    </ToastProvider>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    getMe()
      .then((u) => setUser(u))
      .catch(() => setUser(null));
  }, []);

  if (user === undefined) {
    return <p style={{ padding: 24 }}>Memuat...</p>;
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={setUser} />}
      />
      <Route
        path="/*"
        element={user ? <AuthenticatedApp user={user} /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}
