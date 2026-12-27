import { api } from '../api';

export interface DashboardEmployee {
  id: number;
  name: string;
  code: string;
  status: string;
  employment_type?: string;
  position?: { department?: { name: string } };
}

export interface DashboardAttendance {
  id: number;
  employee_id: number;
  date: string;
  clock_in?: string;
  clock_out?: string;
  late_minutes?: number;
  employee?: { name: string; code: string };
}

export interface DashboardAttendanceResponse {
  today: string;
  attendances: DashboardAttendance[];
}

export async function loadDashboardData() {
  const [employees, attendance] = await Promise.all([
    api<DashboardEmployee[]>('/api/employees'),
    api<DashboardAttendanceResponse>('/api/attendance'),
  ]);
  return { employees, attendance };
}
