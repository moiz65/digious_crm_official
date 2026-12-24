const PAGES = {
  award: { admin: '/announcements', hr: '/announcements', employee: '/announcements' },
  birthday: { admin: '/announcements', hr: '/announcements', employee: '/announcements' },
  application: { admin: '/admin/applications', hr: '/hr/applications-memos', employee: '/employee/applications' },
  leave: { admin: '/admin/attendance', hr: '/hr/attendance-corrections', employee: '/employee/attendance-corrections' },
  correction: { admin: '/admin/attendance', hr: '/hr/attendance-corrections', employee: '/employee/attendance-corrections' },
  attendance: { admin: '/admin/attendance', hr: '/hr/my-attendance', employee: '/employee/attendance' },
  'leave-record': { admin: '/admin/attendance', hr: '/hr/my-attendance', employee: '/employee/attendance' },
  holiday: { admin: '/admin/settings/holidays', hr: '/hr/attendance/calendar', employee: '/employee/attendance' },
  policy: { admin: '/admin/settings/policies' },
  memo: { admin: '/admin/memos', hr: '/hr/memos', employee: '/employee/memos' },
  payroll: { admin: '/admin/payroll', hr: '/employee/hr/payroll', employee: '/employee/payroll' },
  advance: { admin: '/admin/advances', hr: '/employee/hr/payroll', employee: '/employee/advances' },
  target: { employee: '/employee/sales' },
  onboarding: { admin: '/admin/employees', hr: '/hr/employee-management' },
};

/** Page for a notification type, or null when this role has none. */
export const notificationLink = (type, role) => {
  const r = String(role || '').toLowerCase();
  const group = r === 'admin' || r === 'super_admin' ? 'admin' : r === 'hr' ? 'hr' : 'employee';
  return PAGES[type]?.[group] || null;
};
