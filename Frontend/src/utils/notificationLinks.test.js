import { notificationLink } from './notificationLinks';

test('links follow the role, and unknown pages give null', () => {
  expect(notificationLink('payroll', 'Development')).toBe('/employee/payroll');
  expect(notificationLink('application', 'HR')).toBe('/hr/applications-memos');
  expect(notificationLink('memo', 'admin')).toBe('/admin/memos');
  expect(notificationLink('policy', 'Sales')).toBeNull();
});
