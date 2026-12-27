<?php

namespace App\Support;

class HcmPagePermission
{
    public static function forPath(string $path): array
    {
        $path = preg_replace('#^api/#', '', $path);
        if ($path === 'attendance/clock') return ['attendance-today'];
        if ($path === 'attendance/payroll-inputs') return ['attendance-recap'];
        if ($path === 'attendance/annual') return ['attendance-recap'];
        if ($path === 'attendance' || str_starts_with($path, 'attendance/')) return ['attendance-today', 'schedules', 'work-locations', 'attendance-corrections', 'attendance-recap'];
        if ($path === 'leaves' || $path === 'leaves-hcm' || str_starts_with($path, 'leaves/')) return ['leave-requests', 'leave-recap', 'leave-types'];
        if ($path === 'timesheets' || $path === 'timesheets-hcm' || str_starts_with($path, 'timesheets/')) return ['overtime-requests', 'overtime-approval'];
        if ($path === 'overtimes' || str_starts_with($path, 'overtimes/')) return ['overtime-requests', 'overtime-approval'];
        if ($path === 'overtime-recap' || $path === 'overtime/recap') return ['overtime-recap'];
        if ($path === 'salary') return ['salary-components', 'employee-salary-components', 'salary-periods', 'salary-calc', 'payslips', 'salary-history'];
        if ($path === 'salary/overtime-calculation' || str_starts_with($path, 'salary/')) return ['salary-calc'];
        $rules = [
            'access-roles' => ['settings-roles'], 'accounts' => ['accounts'],
            'employees' => ['employees'], 'positions' => ['employees'], 'departments' => ['employees'], 'organization' => ['employees'],
            'records' => ['employee-documents'], 'documents' => ['employee-documents'], 'contracts' => ['contracts'],
            'histories' => ['work-history'], 'processes' => ['termination'], 'approval-flows' => ['settings-roles'],
            'corrections' => ['attendance-corrections'], 'locations' => ['work-locations'],
            'location-requests' => ['work-locations'], 'shifts' => ['schedules'], 'shift-assign' => ['schedules'],
            'leave-types' => ['leave-types'], 'leave-balances' => ['leave-recap'], 'holidays' => ['leave-types'],
            'overtime-projects' => ['overtime-requests'],
            'salary-components' => ['salary-components'], 'salary-employees' => ['employee-salary-components'],
            'payroll-periods' => ['salary-periods'], 'standalone-payroll-calculations' => ['salary-calc'],
            'salary-adjustments' => ['salary-calc'], 'payroll-batches' => ['salary-calc'],
            'issued-payslips' => ['payslips'], 'my-payslips' => ['payslips'], 'payroll-items' => ['payslips'], 'payroll-settings' => ['salary-components'],
            'recruitment-vacancies' => ['recruitment-jobs'], 'recruitment-applicants' => ['applicants'],
            'applicant-documents' => ['applicants'], 'applicant-profile-documents' => ['applicants'], 'applicant-photos' => ['applicants'],
            'offering-letters' => ['offering-letters'], 'paklarings' => ['offering-letters'],
            'announcements' => ['announcements'], 'policies' => ['company-policies'], 'warnings' => ['warning-letters'],
            'discipline-records' => ['discipline-history'], 'workforce' => ['employees'], 'projects' => ['employees'],
            'manpower-requests' => ['employees'], 'assignments' => ['employees'], 'skills' => ['employees'],
            'employee-skills' => ['employees'], 'certificates' => ['employees'], 'trainings' => ['employees'],
            'hcm-sync' => ['settings-roles'],
        ];
        foreach ($rules as $prefix => $permission) {
            if ($path === $prefix || str_starts_with($path, $prefix.'/')) {
                return $permission;
            }
        }

        return [];
    }
}
