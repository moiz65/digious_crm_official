import React, { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { DashboardHeader, RoleBasedNav } from './DashboardComponents';
import { useAuth } from '../context/AuthContext';
import { endpoints, getAuthHeaders } from '../config/api';
import EmployeeSidebar from './EmployeeSidebar';
import HrSidebar from './HrSidebar';
import Sidebar from './Sidebar';
import { useTheme, tokens } from '../utils/theme';
import {
  CheckCircle, XCircle, Clock, ArrowLeft, ArrowRight, MessageSquare, Shield,
  Edit3, Tag, RefreshCw, X, Plus, AlertTriangle, ChevronRight, Send, Search,
  Inbox, Sun, Moon, FileText, Hourglass, CalendarDays,
} from 'lucide-react';

/* ════════════════════════════════════════════════════════════
   Layout: master–detail queue (list left, selected application
   opens beside it). The approval chain is a real sequence, so it
   is drawn as a numbered vertical stepper. Colours come from
   theme.js tokens, extended below with a few page-level layers.
   ════════════════════════════════════════════════════════════ */

// ─── Department → Application Types mapping ──────────────────
const DEPARTMENT_TYPES = {
  'Human Resources': [
    'Remote Work Request', 'Overtime Request', 'Resignation Letter',
    'Promotion Request', 'Transfer Request', 'Salary Revision',
    'Grievance Report', 'Other',
  ],
  'Finance': [
    'Expense Reimbursement', 'Advance Salary Request', 'Loan Request',
    'Invoice Approval', 'Budget Request', 'Payment Request',
    'Tax Query', 'Audit Request', 'Other',
  ],
  'Operations': [
    'Equipment Request', 'Vehicle Request', 'Maintenance Request',
    'Safety Report', 'Inventory Request', 'Site Visit Request',
    'Report Submission', 'Vendor Request', 'Other',
  ],
  'Administration': [
    'Travel Request', 'Stationery Request', 'Office Supplies',
    'Meeting Room Booking', 'Visitor Pass', 'Other',
  ],
  'IT Support': [
    'Hardware Request', 'Software Request', 'Access Request',
    'Technical Support', 'System Maintenance', 'Other',
  ],
  'Facilities': [
    'Maintenance Request', 'Repair Request', 'Cleaning Request',
    'Security Request', 'Other',
  ],
  'Sales': [
    'Sales Report', 'Client Visit Request', 'Target Revision',
    'Discount Approval', 'Material Request', 'Other',
  ],
  'Productions': [
    'Raw Material Request', 'Machine Maintenance', 'Production Report',
    'Quality Report', 'Shift Change Request', 'Other',
  ],
};

const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'urgent'];
const STATUS_FILTERS = ['all', 'pending', 'in-progress', 'approved', 'rejected', 'withdrawn'];

// ─── Helpers ─────────────────────────────────────────────────
const fmtDate = (dateStr, opts) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', opts || { month: 'short', day: 'numeric', year: 'numeric' });
};

const getCurrentMonthRange = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = String(new Date(year, now.getMonth() + 1, 0).getDate()).padStart(2, '0');
  return { start: `${year}-${month}-01`, end: `${year}-${month}-${lastDay}` };
};

const getApplicationDateKey = (application) => {
  const date = application.submission_date || application.created_at;
  if (!date) return '';
  const dateOnly = String(date).match(/^(\d{4}-\d{2}-\d{2})/);
  return dateOnly ? dateOnly[1] : '';
};

const titleCase = (s = '') => s.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const isClosed = (status) => status === 'approved' || status === 'rejected' || status === 'withdrawn';

// ─── Page-level layers on top of theme.js tokens ─────────────
const pageExt = {
  light: {
    // Tinted canvas + white cards, so each block reads as its own layer
    work: 'bg-[#EFF4FA]',
    surface: 'bg-white',
    queue: 'bg-white',
    band: 'bg-white',
    panel: 'bg-white border border-[#D6E3F1] shadow-lg',
    soft: 'bg-[#F7FAFE] border border-[#DCE7F3]',
    sectionCard: 'rounded-2xl border border-[#DCE7F3] bg-white p-5 shadow-[0_1px_3px_rgba(16,36,60,0.06)]',
    formCard: 'rounded-2xl border border-[#DCE7F3] bg-white p-5 shadow-[0_1px_3px_rgba(16,36,60,0.06)] sm:p-6',
    detailGap: 'space-y-4',
    line: 'border-[#DCE7F3]',
    lineSoft: 'border-[#E6EEF7]',
    divider: 'divide-[#E6EEF7]',
    rowHover: 'hover:bg-[#F3F8FE]',
    rowActive: 'bg-[#EAF4FF] border-l-[#1670C9]',
    accent: 'text-[#1670C9]',
    accentSolid: 'bg-[#1670C9] text-white shadow-sm shadow-[#1670C9]/25 hover:bg-[#115FAC]',
    accentSoft: 'bg-[#EAF4FF] text-[#0F5FAE] border border-[#C4DFF8]',
    accentRing: 'ring-2 ring-[#1670C9] !bg-[#EAF4FF]',
    input: 'bg-white border border-[#CBDAEA] text-[#10243C] placeholder:text-[#5D718A] outline-none focus:border-[#1670C9] focus:ring-2 focus:ring-[#1670C9]/20',
    ghost: 'bg-white border border-[#CBDAEA] text-[#334960] shadow-sm hover:bg-[#F3F8FE] hover:text-[#1263B3]',
    iconBtn: 'text-[#4A6078] hover:bg-[#EAF4FF] hover:text-[#1263B3]',
    chipIdle: 'bg-white text-[#4A6078] ring-1 ring-inset ring-[#D6E3F1] hover:bg-[#F3F8FE]',
    chipActive: 'bg-[#1670C9] text-white',
    segWrap: 'bg-[#E8F1FB]',
    segActive: 'bg-white text-[#1263B3] shadow-sm ring-1 ring-[#D6E3F1]',
    segIdle: 'text-[#4A6078] hover:text-[#10243C]',
    quote: 'border-[#8AC8FF]',
    okText: 'text-emerald-700',
    strike: '',
    emptyIcon: 'bg-[#E1EEFC] text-[#1670C9]',
    nodeIdle: 'bg-white border-2 border-[#B9CCE2] text-[#4A6078]',
    trackLine: 'bg-[#D6E3F1]',
  },
  dark: {
    work: 'bg-[#0A0D13]',
    surface: 'bg-[#11151D]',
    queue: 'bg-[#11151D]',
    band: 'bg-[#11151D]',
    panel: 'bg-[#11151D] border border-white/[0.08]',
    soft: 'bg-white/[0.03] border border-white/10',
    line: 'border-white/[0.08]',
    lineSoft: 'border-white/5',
    divider: 'divide-white/5',
    rowHover: 'hover:bg-white/[0.04]',
    rowActive: 'bg-sky-400/10 border-l-sky-400',
    accent: 'text-sky-400',
    accentSolid: 'bg-sky-400 text-slate-950 hover:bg-sky-300',
    accentSoft: 'bg-sky-400/10 text-sky-300 border border-sky-400/20',
    accentRing: 'ring-2 ring-sky-400',
    input: 'bg-white/[0.03] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20',
    ghost: 'bg-white/[0.03] border border-white/10 text-slate-200 hover:bg-white/[0.07]',
    iconBtn: 'text-slate-400 hover:bg-white/10 hover:text-slate-100',
    chipIdle: 'text-slate-400 ring-1 ring-inset ring-white/10 hover:bg-white/[0.06]',
    chipActive: 'bg-slate-100 text-slate-900',
    segWrap: 'bg-white/[0.06]',
    segActive: 'bg-white/10 text-white shadow-sm',
    segIdle: 'text-slate-400 hover:text-slate-100',
    quote: 'border-white/20',
    okText: 'text-emerald-400',
    emptyIcon: 'bg-white/5 text-slate-500',
    nodeIdle: 'bg-transparent border-2 border-slate-600 text-slate-400',
    trackLine: 'bg-white/10',
    sectionCard: '',
    formCard: '',
    detailGap: 'space-y-8',
    strike: 'line-through',
  },
};

// ─── Badges ──────────────────────────────────────────────────
const StatusBadge = ({ status, dark }) => {
  const map = {
    pending: dark ? 'text-amber-300 bg-amber-400/10' : 'text-amber-700 bg-amber-50 ring-1 ring-inset ring-amber-200',
    'in-progress': dark ? 'text-sky-300 bg-sky-400/10' : 'text-blue-700 bg-blue-50 ring-1 ring-inset ring-blue-200',
    approved: dark ? 'text-emerald-300 bg-emerald-400/10' : 'text-emerald-700 bg-emerald-50 ring-1 ring-inset ring-emerald-200',
    rejected: dark ? 'text-rose-300 bg-rose-400/10' : 'text-rose-700 bg-rose-50 ring-1 ring-inset ring-rose-200',
    withdrawn: dark ? 'text-slate-400 bg-white/5' : 'text-slate-600 bg-slate-100 ring-1 ring-inset ring-slate-200',
  };
  const dots = { pending: 'bg-amber-500', 'in-progress': 'bg-blue-500', approved: 'bg-emerald-500', rejected: 'bg-rose-500', withdrawn: 'bg-slate-400' };
  const labels = { pending: 'Pending', 'in-progress': 'In progress', approved: 'Approved', rejected: 'Rejected', withdrawn: 'Withdrawn' };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${map[status] || (dark ? 'text-slate-400 bg-white/5' : 'text-slate-600 bg-slate-100')}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status] || 'bg-slate-400'}`} />
      {labels[status] || status}
    </span>
  );
};

const PriorityBadge = ({ priority, dark }) => {
  const map = {
    low: dark ? 'text-slate-300 bg-white/5' : 'text-slate-600 bg-slate-100 ring-1 ring-inset ring-slate-200',
    medium: dark ? 'text-sky-300 bg-sky-400/10' : 'text-blue-700 bg-blue-50 ring-1 ring-inset ring-blue-200',
    high: dark ? 'text-orange-300 bg-orange-400/10' : 'text-orange-700 bg-orange-50 ring-1 ring-inset ring-orange-200',
    urgent: dark ? 'text-rose-300 bg-rose-400/10' : 'text-rose-700 bg-rose-50 ring-1 ring-inset ring-rose-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium capitalize ${map[priority] || map.medium}`}>
      {priority === 'urgent' && <AlertTriangle className="h-3 w-3" />}
      {priority || 'medium'}
    </span>
  );
};

const Avatar = ({ name, size = 'md', T }) => {
  const sizes = { sm: 'h-6 w-6 text-xs', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-lg' };
  return (
    <div className={`${sizes[size]} ${T.accentSoft} flex flex-shrink-0 items-center justify-center rounded-full font-semibold`}>
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  );
};

// ─── Compact assignee chain (list rows) ──────────────────────
const AssigneeChain = ({ assignees, currentStep, totalSteps, T }) => {
  if (!assignees || assignees.length === 0) return <span className={`text-xs ${T.faint}`}>No assignees</span>;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {assignees.map((a, i) => {
        const isDone = a.status === 'approved';
        const isRejected = a.status === 'rejected';
        const isSkipped = a.status === 'skipped';
        const isCurrent = a.step_order === currentStep && !isDone && !isRejected;
        const dot = isDone ? 'bg-emerald-500' : isRejected ? 'bg-rose-500' : isCurrent ? 'bg-blue-500 ring-2 ring-blue-500/25' : 'bg-slate-400/60';
        const txt = isCurrent ? `${T.accent} font-semibold`
          : isDone ? `${T.okText} ${T.strike}`
          : isRejected ? `text-rose-600 ${T.strike}`
          : isSkipped ? `${T.faint} line-through` : T.muted;
        return (
          <React.Fragment key={a.employee_id || i}>
            {i > 0 && <ChevronRight className={`h-3 w-3 flex-shrink-0 ${T.faint}`} />}
            <span className="flex items-center gap-1" title={`Step ${a.step_order}: ${a.employee_name} — ${a.status}`}>
              <span className={`h-2 w-2 flex-shrink-0 rounded-full ${dot}`} />
              <span className={`max-w-[84px] truncate text-xs ${txt}`}>{a.employee_name?.split(' ')[0]}</span>
            </span>
          </React.Fragment>
        );
      })}
      {currentStep > totalSteps && (
        <>
          <ChevronRight className={`h-3 w-3 flex-shrink-0 ${T.faint}`} />
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 flex-shrink-0 rounded-full bg-violet-500 ring-2 ring-violet-500/25" />
            <span className="text-xs font-semibold text-violet-500">HR final</span>
          </span>
        </>
      )}
    </div>
  );
};

// ─── Section wrapper ─────────────────────────────────────────
const Section = ({ icon: Icon, title, aside, T, children }) => (
  <section className={T.sectionCard}>
    <h3 className={`mb-3 flex items-center gap-2 border-b pb-2 text-sm ${T.title} ${T.line}`}>
      {Icon && <Icon className={`h-4 w-4 ${T.accent}`} />} {title}
      {aside && <span className={`ml-auto text-xs font-normal ${T.faint}`}>{aside}</span>}
    </h3>
    {children}
  </section>
);

// ══════════════════════════════════════════════════════════════
// Application Detail View
// ══════════════════════════════════════════════════════════════
const ApplicationDetailView = ({ application, onBack, onApprove, onReject, onWithdraw, isHR, currentEmployeeId, T, dark }) => {
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [detail, setDetail] = useState(application);

  useEffect(() => {
    if (application) {
      setDetail(application);
      setRemarks('');
      fetchDetail();
      fetchLogs();
      fetchAssignees();
    }
  }, [application]);

  const fetchDetail = async () => {
    try {
      const res = await fetch(endpoints.applications.getById(application.id), { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setDetail(data.data);
        if (data.data.assignees) setAssignees(data.data.assignees);
      }
    } catch (err) {
      console.error('Failed to fetch application detail:', err);
    }
  };

  const fetchLogs = async () => {
    try {
      const res = await fetch(endpoints.applications.approvalLog(application.id), { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setLogs(data.data || []);
    } catch (err) {
      console.error('Failed to fetch approval log:', err);
    }
  };

  const fetchAssignees = async () => {
    try {
      const res = await fetch(endpoints.applications.assignees(application.id), { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setAssignees(data.data || []);
    } catch (err) {
      console.error('Failed to fetch assignees:', err);
    }
  };

  const handleApprove = async () => {
    setActionLoading(true);
    try { await onApprove(application.id, remarks); onBack(); }
    finally { setActionLoading(false); }
  };

  const handleReject = async () => {
    if (!remarks.trim()) { toast.error('Rejection reason is required'); return; }
    setActionLoading(true);
    try { await onReject(application.id, remarks); onBack(); }
    finally { setActionLoading(false); }
  };

  const handleWithdraw = async () => {
    setActionLoading(true);
    try { await onWithdraw(application.id); onBack(); }
    finally { setActionLoading(false); }
  };

  if (!detail) return null;
  const app = detail;

  const isOwner = String(app.employee_id) === String(currentEmployeeId);
  const canWithdraw = isOwner && (app.status === 'pending' || app.status === 'in-progress');

  const currentAssignee = assignees.find(
    (a) => a.step_order === app.current_step && String(a.employee_id) === String(currentEmployeeId)
  );
  const isMyTurn = !!currentAssignee && !isClosed(app.status);

  const isHrDepartment = app.department === 'HR' || app.department === 'Human Resources';
  const awaitingHrFinal = isHR && !isHrDepartment && app.current_step > app.total_steps && !isClosed(app.status);
  const canAct = isMyTurn || awaitingHrFinal;

  // status line under the title
  const waitingAssignee = assignees.find((a) => a.step_order === app.current_step);
  const statusLine =
    app.status === 'approved' ? `Approved${app.approved_by ? ` by ${app.approved_by}` : ''}`
    : app.status === 'rejected' ? 'Closed — rejected'
    : app.status === 'withdrawn' ? 'Closed — withdrawn by applicant'
    : app.current_step > app.total_steps && !isHrDepartment ? 'Waiting on HR final approval'
    : waitingAssignee ? `Waiting on ${waitingAssignee.employee_name}` : 'In review';

  let meta = null;
  if (app.metadata) {
    try {
      const m = typeof app.metadata === 'string' ? JSON.parse(app.metadata) : app.metadata;
      if (m && Object.keys(m).length > 0) meta = m;
    } catch { /* ignore */ }
  }

  const stepTone = (a) => {
    const done = a.status === 'approved';
    const rej = a.status === 'rejected';
    const cur = a.step_order === app.current_step && !isClosed(app.status);
    return { done, rej, cur };
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <header className={`border-b ${T.line} ${T.band} px-5 pb-5 pt-4 sm:px-8`}>
        <div className="mx-auto max-w-3xl">
          <div className="flex items-start gap-3">
            <button onClick={onBack} className={`-ml-2 mt-0.5 rounded-lg p-2 transition-colors ${T.iconBtn}`} aria-label="Close application">
              <ArrowLeft className="h-4 w-4 lg:hidden" />
              <X className="hidden h-4 w-4 lg:block" />
            </button>
            <Avatar name={app.employee_name} size="lg" T={T} />
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-medium ${T.muted}`}>{app.application_number || `#${app.id}`}</p>
              <h2 className={`truncate text-xl ${T.title}`}>{app.subject || app.application_type}</h2>
              <p className={`text-sm ${T.muted}`}>{app.employee_name} • {app.department} • {app.application_type}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <StatusBadge status={app.status} dark={dark} />
              <PriorityBadge priority={app.priority} dark={dark} />
            </div>
          </div>
          <div className={`mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${T.accentSoft}`}>
            <Hourglass className="h-4 w-4 flex-shrink-0" /> {statusLine}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <div className={`mx-auto max-w-3xl ${T.detailGap}`}>
          <Section icon={FileText} title="Details" T={T}>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
              {[
                { label: 'Department', value: app.department },
                { label: 'Type', value: app.application_type },
                { label: 'Priority', value: <PriorityBadge priority={app.priority} dark={dark} /> },
                { label: 'Submitted', value: fmtDate(app.created_at, { month: 'long', day: 'numeric', year: 'numeric' }) },
                ...(meta?.start_date ? [{ label: 'From', value: fmtDate(meta.start_date) }] : []),
                ...(meta?.end_date ? [{ label: 'To', value: fmtDate(meta.end_date) }] : []),
                ...(meta?.total_days ? [{ label: 'Days', value: meta.total_days }] : []),
              ].map(({ label, value }) => (
                <div key={label}>
                  <dt className={`text-xs ${T.muted}`}>{label}</dt>
                  <dd className={`mt-0.5 text-sm font-semibold ${T.title}`}>{value}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section icon={MessageSquare} title="Request" T={T}>
            <h4 className={`mb-2 text-base ${T.title}`}>{app.subject}</h4>
            <blockquote className={`whitespace-pre-wrap border-l-2 pl-4 text-sm leading-relaxed ${T.quote} ${T.text}`}>{app.description}</blockquote>
          </Section>

          <Section
            icon={Shield}
            title="Approval chain"
            aside={`Step ${Math.min(app.current_step, app.total_steps)} of ${app.total_steps}${app.current_step > app.total_steps && !isHrDepartment ? ' + HR final' : ''}`}
            T={T}
          >
            <ol className="relative">
              {assignees.map((a, i) => {
                const { done, rej, cur } = stepTone(a);
                const isLast = i === assignees.length - 1 && (isHrDepartment || !(app.total_steps > 0));
                const node = done ? 'bg-emerald-500 text-white' : rej ? 'bg-rose-500 text-white' : cur ? `${T.nodeIdle} !border-amber-500 !text-amber-500` : T.nodeIdle;
                return (
                  <li key={a.employee_id || i} className="relative flex gap-4 pb-5 last:pb-0">
                    {!isLast && <span className={`absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-0.5 ${done ? 'bg-emerald-500' : T.trackLine}`} />}
                    <span className={`relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${node} ${a.status === 'skipped' ? 'opacity-40' : ''}`}>
                      {done ? <CheckCircle className="h-4 w-4" /> : rej ? <XCircle className="h-4 w-4" /> : a.step_order}
                    </span>
                    <div className={`min-w-0 flex-1 rounded-xl p-3 ${cur ? T.accentSoft : T.soft}`}>
                      <div className="flex items-center gap-2">
                        <p className={`text-sm font-semibold ${cur ? '' : T.title}`}>{a.employee_name}</p>
                        <span className={`text-xs font-medium capitalize ${done ? T.okText : rej ? 'text-rose-500' : cur ? '' : T.faint}`}>
                          {a.status || 'pending'}
                        </span>
                      </div>
                      {a.designation && <p className={`text-xs ${cur ? 'opacity-80' : T.muted}`}>{a.designation}{a.emp_department ? ` • ${a.emp_department}` : ''}</p>}
                      {a.notes && <p className={`mt-1 text-xs italic ${cur ? 'opacity-90' : T.muted}`}>&ldquo;{a.notes}&rdquo;</p>}
                      {a.action_date && <p className={`mt-0.5 text-xs ${T.faint}`}>{new Date(a.action_date).toLocaleString()}</p>}
                    </div>
                  </li>
                );
              })}

              {!isHrDepartment && app.total_steps > 0 && (
                <li className="relative flex gap-4">
                  <span className={`relative z-10 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                    app.status === 'approved' ? 'bg-emerald-500 text-white' : awaitingHrFinal ? 'bg-violet-500 text-white' : T.nodeIdle
                  }`}>
                    <Shield className="h-4 w-4" />
                  </span>
                  <div className={`min-w-0 flex-1 rounded-xl p-3 ${awaitingHrFinal ? (dark ? 'border border-violet-400/30 bg-violet-400/10 text-violet-200' : 'border border-violet-200 bg-violet-50 text-violet-800') : T.soft}`}>
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-semibold ${awaitingHrFinal ? '' : T.title}`}>HR final approval</p>
                      <span className={`text-xs font-medium ${app.status === 'approved' ? T.okText : awaitingHrFinal ? '' : T.faint}`}>
                        {app.status === 'approved' ? 'Approved' : awaitingHrFinal ? 'Awaiting' : app.status === 'rejected' ? 'Skipped' : 'Waiting'}
                      </span>
                    </div>
                    {app.approved_by && (
                      <p className={`text-xs ${T.muted}`}>Approved by {app.approved_by}{app.approved_date && ` on ${fmtDate(app.approved_date)}`}</p>
                    )}
                    {app.approval_notes && <p className={`mt-1 text-xs italic ${T.muted}`}>&ldquo;{app.approval_notes}&rdquo;</p>}
                  </div>
                </li>
              )}
            </ol>
          </Section>

          {app.status === 'rejected' && app.rejection_reason && (
            <div className={`flex items-start gap-3 rounded-xl p-4 ${dark ? 'border border-rose-400/20 bg-rose-400/10' : 'border border-rose-200 bg-rose-50'}`}>
              <XCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-rose-500" />
              <div>
                <p className={`text-sm font-semibold ${dark ? 'text-rose-200' : 'text-rose-800'}`}>Application rejected</p>
                <p className={`mt-0.5 text-sm ${dark ? 'text-rose-300' : 'text-rose-700'}`}>{app.rejection_reason}</p>
              </div>
            </div>
          )}

          {app.status === 'approved' && (
            <div className={`flex items-start gap-3 rounded-xl p-4 ${dark ? 'border border-emerald-400/20 bg-emerald-400/10' : 'border border-emerald-200 bg-emerald-50'}`}>
              <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-500" />
              <div>
                <p className={`text-sm font-semibold ${dark ? 'text-emerald-200' : 'text-emerald-800'}`}>Application approved</p>
                {app.approved_by && (
                  <p className={`mt-0.5 text-xs ${dark ? 'text-emerald-300' : 'text-emerald-700'}`}>
                    Approved by {app.approved_by}
                    {app.approved_date && ` on ${fmtDate(app.approved_date, { month: 'long', day: 'numeric', year: 'numeric' })}`}
                  </p>
                )}
              </div>
            </div>
          )}

          {logs.length > 0 && (
            <Section icon={Clock} title="Activity" T={T}>
              <ol className="space-y-4">
                {logs.map((log, i) => {
                  const dot = log.action === 'approved' ? 'bg-emerald-500' : log.action === 'rejected' ? 'bg-rose-500'
                    : log.action === 'created' ? 'bg-blue-500' : log.action === 'forwarded' ? 'bg-violet-500'
                    : log.action === 'withdrawn' ? 'bg-slate-500' : 'bg-slate-400';
                  return (
                    <li key={log.id || i} className="flex gap-3">
                      <span className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${dot}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className={`text-sm ${T.text}`}>
                            <span className={`font-semibold ${T.title}`}>{log.employee_name}</span>{' '}
                            <span className={`capitalize ${T.muted}`}>{log.action}</span>
                            {log.step_order && <span className={`ml-1 text-xs ${T.faint}`}>(step {log.step_order})</span>}
                          </p>
                          <time className={`flex-shrink-0 text-xs ${T.faint}`}>{new Date(log.action_date).toLocaleString()}</time>
                        </div>
                        {log.designation && <p className={`text-xs ${T.faint}`}>{log.designation}</p>}
                        {log.notes && <p className={`mt-1.5 border-l-2 pl-2.5 text-xs italic ${T.quote} ${T.muted}`}>&ldquo;{log.notes}&rdquo;</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Section>
          )}

          {canWithdraw && (
            <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 ${dark ? 'border border-orange-400/25 bg-orange-400/10' : 'border border-orange-200 bg-orange-50'}`}>
              <div>
                <p className={`text-sm font-semibold ${dark ? 'text-orange-200' : 'text-orange-800'}`}>Withdraw application</p>
                <p className={`text-xs ${dark ? 'text-orange-300/90' : 'text-orange-700'}`}>Stop the review if you no longer need this.</p>
              </div>
              <button onClick={handleWithdraw} disabled={actionLoading}
                className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${dark ? 'border-orange-400/30 text-orange-200 hover:bg-orange-400/10' : 'border-orange-300 bg-white text-orange-700 hover:bg-orange-100'}`}>
                <AlertTriangle className="h-4 w-4" /> Withdraw
              </button>
            </div>
          )}
        </div>
      </div>

      {canAct && (
        <div className={`border-t ${T.line} ${T.band} px-5 py-4 sm:px-8`}>
          <div className="mx-auto max-w-3xl">
            <label className={`mb-1.5 block text-xs font-semibold ${T.title}`}>
              {awaitingHrFinal ? 'HR final approval' : `Your review — step ${app.current_step}`}
            </label>
            <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2}
              placeholder="Add notes (required for rejection)"
              className={`mb-3 w-full resize-none rounded-lg px-3 py-2 text-sm ${T.input}`} />
            <div className="flex justify-end gap-2">
              <button onClick={handleReject} disabled={actionLoading}
                className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${dark ? 'border-rose-400/30 text-rose-300 hover:bg-rose-400/10' : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-50'}`}>
                <XCircle className="h-4 w-4" /> Reject
              </button>
              <button onClick={handleApprove} disabled={actionLoading}
                className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50">
                <CheckCircle className="h-4 w-4" /> Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// Create Application Form
// ══════════════════════════════════════════════════════════════
const CreateApplicationForm = ({ onSubmit, onCancel, submitting, T, dark }) => {
  const [department, setDepartment] = useState('');
  const [applicationType, setApplicationType] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [selectedAssignees, setSelectedAssignees] = useState([]);
  const [assigneeSearch, setAssigneeSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchRef = useRef(null);
  const searchTimerRef = useRef(null);

  const availableTypes = department ? (DEPARTMENT_TYPES[department] || []) : [];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchAssignees = (query) => {
    setAssigneeSearch(query);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (query.length < 2) { setSearchResults([]); return; }
    searchTimerRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`${endpoints.applications.searchEmployees}?q=${encodeURIComponent(query)}`, { headers: getAuthHeaders() });
        const data = await res.json();
        if (data.success) {
          const selectedIds = selectedAssignees.map((a) => String(a.employee_id));
          setSearchResults((data.data || []).filter((e) => !selectedIds.includes(String(e.employee_id))));
        }
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setSearching(false);
      }
    }, 300);
  };

  const addAssignee = (emp) => {
    setSelectedAssignees((prev) => [...prev, {
      employee_id: emp.employee_id,
      employee_name: emp.employee_name || emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`.trim(),
      designation: emp.designation || '',
      department: emp.department || '',
    }]);
    setAssigneeSearch('');
    setSearchResults([]);
    setShowSuggestions(false);
  };

  const removeAssignee = (empId) => {
    setSelectedAssignees((prev) => prev.filter((a) => String(a.employee_id) !== String(empId)));
  };

  const moveAssignee = (index, direction) => {
    const arr = [...selectedAssignees];
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= arr.length) return;
    [arr[index], arr[newIndex]] = [arr[newIndex], arr[index]];
    setSelectedAssignees(arr);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!department) { toast.error('Please select a department'); return; }
    if (!applicationType) { toast.error('Please select an application type'); return; }
    if (!subject.trim()) { toast.error('Please enter a subject'); return; }
    if (!description.trim()) { toast.error('Please enter a description'); return; }
    if (selectedAssignees.length === 0) { toast.error('Please add at least one assignee'); return; }

    onSubmit({
      department,
      application_type: applicationType,
      subject,
      description,
      priority,
      assignees: selectedAssignees.map((a, i) => ({
        employee_id: a.employee_id,
        employee_name: a.employee_name,
        step_order: i + 1,
      })),
    });
  };

  const label = `mb-1.5 block text-xs font-semibold ${T.title}`;
  const prioRing = { low: 'ring-slate-400', medium: 'ring-blue-500', high: 'ring-orange-500', urgent: 'ring-rose-500' };

  return (
    <form onSubmit={handleSubmit} className="flex h-full min-h-0 w-full flex-col">
      <header className={`flex items-center gap-3 border-b ${T.line} ${T.band} px-5 py-4 sm:px-8`}>
        <button type="button" onClick={onCancel} className={`-ml-2 rounded-lg p-2 transition-colors ${T.iconBtn}`} aria-label="Cancel">
          <ArrowLeft className="h-4 w-4 lg:hidden" /><X className="hidden h-4 w-4 lg:block" />
        </button>
        <div>
          <h2 className={`text-lg ${T.title}`}>New Application</h2>
          <p className={`text-xs ${T.muted}`}>It goes through your approval chain in order.</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <div className={`mx-auto max-w-3xl space-y-7 ${T.formCard}`}>
          <div>
            <label className={label}>Department</label>
            <select value={department} onChange={(e) => { setDepartment(e.target.value); setApplicationType(''); }}
              className={`w-full rounded-lg px-3 py-2 text-sm ${T.input}`}>
              <option value="">Select department</option>
              {Object.keys(DEPARTMENT_TYPES).map((dept) => <option key={dept} value={dept}>{dept}</option>)}
            </select>
          </div>

          {department && (
            <div>
              <label className={label}>Application type</label>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {availableTypes.map((type) => (
                  <button key={type} type="button" onClick={() => setApplicationType(type)}
                    className={`rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-all ${T.soft} ${applicationType === type ? `${T.accentRing} ${T.title}` : `${T.text} ${T.rowHover}`}`}>
                    {type}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className={label}>Subject</label>
            <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief subject line"
              className={`w-full rounded-lg px-3 py-2 text-sm ${T.input}`} />
          </div>

          <div>
            <label className={label}>Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4}
              placeholder="Provide details about your application"
              className={`w-full resize-none rounded-lg px-3 py-2 text-sm ${T.input}`} />
          </div>

          <div>
            <label className={label}>Priority</label>
            <div className="flex flex-wrap gap-2">
              {PRIORITY_OPTIONS.map((p) => (
                <button key={p} type="button" onClick={() => setPriority(p)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize transition-all ${T.soft} ${priority === p ? `ring-2 ${prioRing[p]} ${T.title}` : `${T.muted} ${T.rowHover}`}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={label}>
              Approval chain
              <span className={`ml-2 text-xs font-normal ${T.muted}`}>Step 1 reviews first</span>
            </label>

            {selectedAssignees.length > 0 && (
              <ol className="mb-3 space-y-2">
                {selectedAssignees.map((a, i) => (
                  <li key={a.employee_id} className={`flex items-center gap-3 rounded-xl p-3 ${T.soft}`}>
                    <span className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${T.accentSoft}`}>{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-sm font-semibold ${T.title}`}>{a.employee_name}</p>
                      {a.designation && <p className={`truncate text-xs ${T.muted}`}>{a.designation}{a.department ? ` • ${a.department}` : ''}</p>}
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-0.5">
                      <button type="button" onClick={() => moveAssignee(i, -1)} disabled={i === 0}
                        className={`rounded-md p-1.5 transition-colors disabled:opacity-30 ${T.iconBtn}`} aria-label="Move earlier">
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => moveAssignee(i, 1)} disabled={i === selectedAssignees.length - 1}
                        className={`rounded-md p-1.5 transition-colors disabled:opacity-30 ${T.iconBtn}`} aria-label="Move later">
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => removeAssignee(a.employee_id)}
                        className="rounded-md p-1.5 text-rose-500 transition-colors hover:bg-rose-500/10" aria-label="Remove assignee">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            <div ref={searchRef} className="relative">
              <div className="relative">
                <input type="text" value={assigneeSearch}
                  onChange={(e) => { handleSearchAssignees(e.target.value); setShowSuggestions(true); }}
                  onFocus={() => { if (assigneeSearch.length >= 2) setShowSuggestions(true); }}
                  placeholder="Search employee by name (min 2 characters)"
                  className={`w-full rounded-lg px-3 py-2 pr-10 text-sm ${T.input}`} />
                {searching ? (
                  <div className={`absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-current border-t-transparent ${T.accent}`} />
                ) : (
                  <Search className={`absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.faint}`} />
                )}
              </div>
              {showSuggestions && assigneeSearch.length >= 2 && (
                <div className={`absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl shadow-xl ${T.panel}`}>
                  {searchResults.length === 0 ? (
                    <div className={`px-4 py-3 text-sm ${T.faint}`}>{searching ? 'Searching…' : 'No employees found'}</div>
                  ) : searchResults.map((emp) => (
                    <button key={emp.employee_id} type="button" onClick={() => addAssignee(emp)}
                      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${T.rowHover}`}>
                      <Avatar name={emp.employee_name || emp.name} size="sm" T={T} />
                      <div className="min-w-0">
                        <p className={`truncate text-sm font-medium ${T.title}`}>{emp.employee_name || emp.name}</p>
                        <p className={`truncate text-xs ${T.muted}`}>{emp.designation || ''}{emp.department ? ` • ${emp.department}` : ''}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className={`flex justify-end gap-2 border-t ${T.line} ${T.band} px-5 py-4 sm:px-8`}>
        <button type="button" onClick={onCancel} className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${T.ghost}`}>Cancel</button>
        <button type="submit" disabled={submitting}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${T.accentSolid}`}>
          <Send className="h-4 w-4" /> {submitting ? 'Submitting…' : 'Submit application'}
        </button>
      </footer>
    </form>
  );
};

// ══════════════════════════════════════════════════════════════
// Main Page Component
// ══════════════════════════════════════════════════════════════
const ApplicationsPage = () => {
  const { user, role } = useAuth();
  const { theme, isDark, toggle } = useTheme();
  const T = { ...tokens[theme], ...pageExt[theme] };
  const currentEmployeeId = user?.employeeId || user?.employee_id || user?.id;
  const isAdmin = role === 'admin';
  const isHR = role === 'hr' || isAdmin;

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState(
    isAdmin ? 'applications-memos' : role === 'hr' ? 'applicationmemos' : 'applications',
  );

  // Views: 'list' | 'detail' | 'create'
  const [view, setView] = useState('list');
  const [activeTab, setActiveTab] = useState(isAdmin ? 'all' : 'my');
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState(getCurrentMonthRange);
  const [selectedApp, setSelectedApp] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const renderSidebar = () => {
    if (isAdmin) {
      return <Sidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={activeItem} setActiveItem={setActiveItem} />;
    }
    if (role === 'hr') {
      return <HrSidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={activeItem} setActiveItem={setActiveItem} />;
    }
    return <EmployeeSidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={activeItem} setActiveItem={setActiveItem} />;
  };

  const normalizeApps = (rows) =>
    (rows || []).map((app) => ({
      ...app,
      created_at: app.created_at || app.submission_date,
      employee_name: app.employee_name || app.applicant_name || app.name || 'Unknown',
    }));

  const filteredApplications = applications.filter((app) => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      [
        app.application_number, app.id, app.employee_name, app.department,
        app.application_type, app.subject, app.description, app.assigned_to,
        app.priority, app.status,
      ].some((value) => String(value || '').toLowerCase().includes(query));

    const dateKey = getApplicationDateKey(app);
    const matchesStartDate = !dateRange.start || (dateKey && dateKey >= dateRange.start);
    const matchesEndDate = !dateRange.end || (dateKey && dateKey <= dateRange.end);
    return matchesSearch && matchesStartDate && matchesEndDate;
  });

  // ── Fetch applications (unchanged) ────────────────────────
  const fetchApplications = useCallback(async () => {
    setLoading(true);
    try {
      let url;
      if (activeTab === 'my') {
        url = endpoints.applications.getByEmployee(currentEmployeeId);
      } else if (activeTab === 'assigned') {
        url = endpoints.applications.assignedToMe;
      } else {
        url = endpoints.applications.getAll;
      }

      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (activeTab === 'all') params.set('limit', '1000');

      const queryString = params.toString();
      const res = await fetch(`${url}${queryString ? `?${queryString}` : ''}`, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) {
        setApplications(normalizeApps(data.data));
      } else {
        setApplications([]);
      }
    } catch (err) {
      console.error('Failed to fetch applications:', err);
      toast.error('Failed to load applications');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter, currentEmployeeId]);

  useEffect(() => { fetchApplications(); }, [fetchApplications]);

  // ── Actions (unchanged) ───────────────────────────────────
  const handleApprove = async (appId, notes) => {
    try {
      const res = await fetch(endpoints.applications.approve(appId), {
        method: 'PATCH', headers: getAuthHeaders(), body: JSON.stringify({ approval_notes: notes }),
      });
      const data = await res.json();
      if (data.success) { toast.success(data.message || 'Application approved'); fetchApplications(); }
      else toast.error(data.message || 'Failed to approve');
    } catch { toast.error('Failed to approve application'); }
  };

  const handleReject = async (appId, reason) => {
    try {
      const res = await fetch(endpoints.applications.reject(appId), {
        method: 'PATCH', headers: getAuthHeaders(), body: JSON.stringify({ rejection_reason: reason }),
      });
      const data = await res.json();
      if (data.success) { toast.success(data.message || 'Application rejected'); fetchApplications(); }
      else toast.error(data.message || 'Failed to reject');
    } catch { toast.error('Failed to reject application'); }
  };

  const handleWithdraw = async (appId) => {
    try {
      const res = await fetch(endpoints.applications.withdraw(appId), { method: 'POST', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) { toast.success(data.message || 'Application withdrawn'); fetchApplications(); }
      else toast.error(data.message || 'Failed to withdraw');
    } catch { toast.error('Failed to withdraw application'); }
  };

  const handleCreate = async (formData) => {
    setSubmitting(true);
    try {
      const res = await fetch(endpoints.applications.create, {
        method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Application submitted');
        setView('list');
        fetchApplications();
      } else toast.error(data.message || 'Failed to submit application');
    } catch { toast.error('Failed to submit application'); }
    finally { setSubmitting(false); }
  };

  const openDetail = (app) => { setSelectedApp(app); setView('detail'); };
  const backToList = () => { setView('list'); setSelectedApp(null); fetchApplications(); };

  // ── Derived UI state ──────────────────────────────────────
  const hasDetail = view === 'create' || (view === 'detail' && !!selectedApp);
  const tabs = [
    { key: 'my', label: 'My applications', icon: Edit3 },
    { key: 'assigned', label: 'Assigned to me', icon: Tag },
    ...(isHR ? [{ key: 'all', label: 'All', icon: Shield }] : []),
  ];

  const rowShell = (active) =>
    `block w-full border-b border-l-2 px-4 py-3.5 text-left transition-colors ${T.lineSoft} ${active ? T.rowActive : `border-l-transparent ${T.rowHover}`}`;

  const emptyMessage = applications.length > 0
    ? 'Try changing your search or date range.'
    : activeTab === 'my' ? "You haven't submitted any applications yet."
    : activeTab === 'assigned' ? 'No applications are assigned to you.'
    : 'No applications to review.';

  return (
    <div className={`flex h-screen ${T.work} ${T.text} antialiased`}>
      {renderSidebar()}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <DashboardHeader
          title="Applications"
          subtitle={isAdmin ? 'View all company applications and submit as Super Admin' : 'Submit and track your applications'}
        />
        {!isAdmin && <RoleBasedNav role={role} />}

        {/* Action bar */}
        <div className={`flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${T.line} ${T.surface}`}>
          <p className={`text-sm ${T.muted}`}>
            <span className={`font-semibold tabular-nums ${T.title}`}>{filteredApplications.length}</span>{' '}
            application{filteredApplications.length === 1 ? '' : 's'} in view
          </p>
          <div className="flex items-center gap-2">
            {/* <button onClick={toggle} title="Toggle theme" aria-label="Toggle theme" className={`rounded-lg p-2 transition-colors ${T.ghost}`}>
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button> */}
            <button onClick={() => setView('create')}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${T.accentSolid}`}>
              <Plus className="h-4 w-4" /> New Application
            </button>
          </div>
        </div>

        {/* Master / detail */}
        <div className="flex min-h-0 flex-1">
          {/* Queue */}
          <section className={`min-h-0 w-full flex-col border-r lg:w-[28rem] lg:flex-shrink-0 ${T.line} ${T.queue} ${hasDetail ? 'hidden lg:flex' : 'flex'}`}>
            <div className={`border-b ${T.line} p-3`}>
              <div className={`flex gap-1 rounded-xl p-1 ${T.segWrap}`}>
                {tabs.map(({ key, label, icon: Icon }) => (
                  <button key={key} onClick={() => { setActiveTab(key); setStatusFilter('all'); }}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${activeTab === key ? T.segActive : T.segIdle}`}>
                    <Icon className="h-3.5 w-3.5" /> <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>

              <div className="mt-3 space-y-2">
                <div className="relative">
                  <Search className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${T.faint}`} />
                  <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search number, employee, subject"
                    className={`w-full rounded-lg py-2 pl-8 pr-3 text-xs ${T.input}`} />
                </div>
                <div className="flex items-center gap-2">
                  <input type="date" value={dateRange.start} aria-label="From date"
                    onChange={(e) => setDateRange((r) => ({ ...r, start: e.target.value }))}
                    className={`min-w-0 flex-1 rounded-lg px-2 py-1.5 text-xs ${T.input}`} />
                  <span className={`text-xs ${T.faint}`}>to</span>
                  <input type="date" value={dateRange.end} aria-label="To date"
                    onChange={(e) => setDateRange((r) => ({ ...r, end: e.target.value }))}
                    className={`min-w-0 flex-1 rounded-lg px-2 py-1.5 text-xs ${T.input}`} />
                  <button type="button" onClick={() => { setSearchQuery(''); setDateRange(getCurrentMonthRange()); }}
                    title="Reset to this month" aria-label="Reset to this month"
                    className={`rounded-lg p-2 transition-colors ${T.ghost}`}>
                    <CalendarDays className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={fetchApplications} aria-label="Refresh" className={`rounded-lg p-2 transition-colors ${T.ghost}`}>
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                {STATUS_FILTERS.map((s) => (
                  <button key={s} onClick={() => setStatusFilter(s)}
                    className={`flex-shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${statusFilter === s ? T.chipActive : T.chipIdle}`}>
                    {s === 'all' ? 'All' : titleCase(s)}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <div className={`h-7 w-7 animate-spin rounded-full border-2 border-current border-t-transparent ${T.accent}`} />
                </div>
              ) : filteredApplications.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <div className={`mb-4 inline-flex rounded-full p-4 ${T.emptyIcon}`}><Inbox className="h-7 w-7" /></div>
                  <h3 className={`text-sm ${T.title}`}>{applications.length > 0 ? 'No matching applications' : 'No applications found'}</h3>
                  <p className={`mx-auto mt-1 max-w-xs text-sm ${T.muted}`}>{emptyMessage}</p>
                  {activeTab === 'my' && applications.length === 0 && (
                    <button onClick={() => setView('create')}
                      className={`mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${T.accentSolid}`}>
                      <Plus className="h-4 w-4" /> Create application
                    </button>
                  )}
                </div>
              ) : (
                <ul>
                  {filteredApplications.map((app) => (
                    <li key={app.id}>
                      <button onClick={() => openDetail(app)} className={rowShell(view === 'detail' && selectedApp?.id === app.id)}>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-sm font-semibold tabular-nums ${T.title}`}>{app.application_number || `#${app.id}`}</span>
                          <StatusBadge status={app.status} dark={isDark} />
                        </div>
                        <p className={`mt-1 truncate text-sm font-medium ${T.text}`}>{app.subject}</p>
                        <div className={`mt-1 flex items-center gap-2 text-xs ${T.muted}`}>
                          {activeTab !== 'my' && (<><Avatar name={app.employee_name} size="sm" T={T} /><span className={`font-medium ${T.text}`}>{app.employee_name}</span></>)}
                          <span className="truncate">{app.application_type}</span>
                          <span className={`flex-shrink-0 ${T.faint}`}>{fmtDate(app.created_at, { month: 'short', day: 'numeric' })}</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          {app.assignees ? (
                            <AssigneeChain assignees={app.assignees} currentStep={app.current_step} totalSteps={app.total_steps} T={T} />
                          ) : (
                            <span className={`text-xs ${T.muted}`}>{app.assigned_to || '—'}</span>
                          )}
                          <PriorityBadge priority={app.priority} dark={isDark} />
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Detail */}
          <main className={`min-w-0 flex-1 flex-col ${T.work} ${hasDetail ? 'flex' : 'hidden lg:flex'}`}>
            {view === 'create' ? (
              <CreateApplicationForm onSubmit={handleCreate} onCancel={() => setView('list')} submitting={submitting} T={T} dark={isDark} />
            ) : view === 'detail' && selectedApp ? (
              <ApplicationDetailView
                application={selectedApp} onBack={backToList}
                onApprove={handleApprove} onReject={handleReject} onWithdraw={handleWithdraw}
                isHR={isHR} currentEmployeeId={currentEmployeeId} T={T} dark={isDark}
              />
            ) : (
              <div className="flex flex-1 items-center justify-center px-6 text-center">
                <div>
                  <div className={`mb-4 inline-flex rounded-full p-4 ${T.emptyIcon}`}><FileText className="h-7 w-7" /></div>
                  <h3 className={`text-sm ${T.title}`}>Select an application</h3>
                  <p className={`mx-auto mt-1 max-w-xs text-sm ${T.muted}`}>
                    Pick one from the list to see the request, who has reviewed it, and what happens next.
                  </p>
                  <button onClick={() => setView('create')}
                    className={`mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${T.accentSolid}`}>
                    <Plus className="h-4 w-4" /> New Application
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default ApplicationsPage;