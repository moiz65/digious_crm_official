// What each granted module opens: menu entries and the routes behind them. Everyone's own pages
// (dashboard, attendance, corrections, applications, memos, payroll, advance, profile) are not listed.
import {
  BarChart3, Banknote, Briefcase, CalendarCheck, ClipboardList, DollarSign, FileText, Receipt,
  Settings, Shield, TrendingUp, UserPlus, Users, Wallet,
} from 'lucide-react';

const page = (path, label, icon, needs) => ({ id: `module:${path}`, path, label, icon, needs, group: 'Workspace' });

// `needs`: permission prefixes that show the entry; none means any permission of the module.
const MANAGE = ['manage', 'create', 'edit', 'delete'];

export const MODULES = {
  hr: {
    label: 'HR (everything HR does)',
    routes: ['/hr'],
    pages: [
      page('/hr/dashboard', 'HR Dashboard', Briefcase),
      page('/hr/employee-management', 'Employees', Users),
      page('/hr/onboarding', 'Onboarding', UserPlus),
      page('/hr/attendance/overview', 'Team Attendance', CalendarCheck),
      page('/hr/attendance-corrections', 'Correction Requests', ClipboardList),
      page('/hr/applications-memos', 'Application Approvals', FileText),
      page('/hr/memos', 'Manage Memos', FileText),
      page('/hr/reports-management', 'Reports', BarChart3),
      page('/hr/desktop-monitor', 'Desktop Monitor', BarChart3),
    ],
  },
  sales: {
    label: 'Sales',
    routes: ['/employee/sales', '/admin/sales', '/admin/sales-tiers', '/admin/sales-quarters',
      '/admin/sales-performance', '/admin/sales-employees', '/admin/customers'],
    pages: [
      page('/employee/sales', 'Sales', DollarSign),
      page('/admin/sales', 'Sales Management', TrendingUp, ['manage']),
      page('/admin/customers', 'Customers', Users, ['manage']),
    ],
  },
  payroll: {
    label: 'Payroll & Advances',
    routes: ['/admin/payroll', '/admin/advances'],
    pages: [page('/admin/payroll', 'Payroll Management', Wallet), page('/admin/advances', 'Advance Management', Banknote)],
  },
  expenses: { label: 'Expenses', routes: ['/expenses'], pages: [page('/expenses', 'Expenses', Receipt)] },
  employees: {
    label: 'Employees',
    routes: ['/hr/employee-management', '/hr/employees', '/hr/onboarding'],
    pages: [
      page('/hr/employee-management', 'Employees', Users),
      page('/hr/onboarding', 'Onboarding', UserPlus, ['create', 'manage']),
    ],
  },
  attendance: {
    label: 'Team Attendance',
    routes: ['/hr/attendance', '/hr/attendance-adjustment'],
    pages: [page('/hr/attendance/overview', 'Team Attendance', CalendarCheck)],
  },
  leaves: {
    label: 'Leave Approvals',
    routes: ['/hr/applications-memos'],
    pages: [page('/hr/applications-memos', 'Application Approvals', FileText)],
  },
  memos: { label: 'Manage Memos', routes: ['/hr/memos'], pages: [page('/hr/memos', 'Manage Memos', FileText, MANAGE)] },
  reports: {
    label: 'Reports',
    routes: ['/hr/reports-management'],
    pages: [page('/hr/reports-management', 'Reports', BarChart3)],
  },
  settings: {
    label: 'Settings',
    routes: ['/admin/settings'],
    pages: [page('/admin/settings/company', 'Settings', Settings)],
  },
  roles: { label: 'Roles & Access', routes: ['/admin/roles'], pages: [page('/admin/roles', 'Roles', Shield)] },
};

// `access.permissions` is [{ name, module }] from GET /roles/me/access.
const allows = (access, moduleName, needs) =>
  access.permissions.some((p) => p.module === moduleName && (!needs || needs.includes(p.name.split('_')[0])));

/** Menu entries for the granted modules, minus paths the sidebar already has. */
export const grantedPages = (access, existing = []) => {
  if (!access) return [];
  const seen = new Set(existing.map((item) => item.path));
  return Object.entries(MODULES)
    .flatMap(([name, module]) => module.pages.filter((p) => allows(access, name, p.needs)))
    .filter((p) => !seen.has(p.path) && seen.add(p.path));
};

export const canOpen = (access, pathname) =>
  !!access && access.permissions.some(({ module }) =>
    MODULES[module]?.routes.some((route) => pathname === route || pathname.startsWith(`${route}/`)));
