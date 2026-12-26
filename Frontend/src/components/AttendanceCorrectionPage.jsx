import React, { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { DashboardHeader, RoleBasedNav } from './DashboardComponents';
import { useAuth } from '../context/AuthContext';
import { endpoints, getAuthHeaders } from '../config/api';
import EmployeeSidebar from './EmployeeSidebar';
import HrSidebar from './HrSidebar';
import { useTheme, tokens } from '../utils/theme';
import {
  CheckCircle, XCircle, Clock, User, ArrowLeft, ArrowRight, Check, X,
  MessageSquare, Shield, FileText, Edit3, Tag, RefreshCw, Download, File,
  Paperclip, CalendarDays, ChevronLeft, ChevronRight, Plus, Briefcase, Heart,
  Palmtree, Search, Inbox, Sun, Moon, Send, Hourglass,
} from 'lucide-react';

/* ════════════════════════════════════════════════════════════
   Design notes
   • Layout: master–detail "queue". The list lives on the left, the
     selected ticket opens beside it (no full-page navigation).
   • Signature element: the workflow track (Submitted → Reviewer → HR
     [→ Applied]) – it shows where a ticket is stuck at a glance.
   • Accent + surfaces come from `tokens` in theme.js (blue on light,
     cyan on dark). `pageTokens` below only adds the extra surfaces
     this page needs (rows, inputs, chips, workflow nodes) — it never
     overrides anything theme.js already defines.
   ════════════════════════════════════════════════════════════ */

// ─── Helpers ────────────────────────────────────────────────
const fmt = (v, fallback = '—') => v || fallback;
const parseDate = (dateStr) => {
  if (typeof dateStr === 'string' && dateStr.includes('-')) {
    const parts = dateStr.split('T')[0].split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(dateStr);
};
const shortDate = (v) => parseDate(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const longDate = (v) =>
  parseDate(v).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const titleCase = (s = '') => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/* ════════════════════════════════════════════════════════════
   pageTokens — ONLY extra surfaces not in theme.js.
   For page / card / title / text / muted / faint / track / iconBtn
   / seg / segOn / segOff / tones we read from `tokens` directly.
   Everything here is aligned to the same slate + blue/cyan palette
   that theme.js uses, so light ↔ dark stay coherent.
   ════════════════════════════════════════════════════════════ */
const pageTokens = {
  light: {
    // surfaces
    surface: 'bg-white',
    panel: 'bg-white border border-slate-200',
    soft: 'bg-slate-50 border border-slate-200',

    // lines
    line: 'border-slate-200',
    lineSoft: 'border-slate-100',
    divider: 'divide-slate-100',

    // rows
    rowHover: 'hover:bg-slate-50',
    rowActive: 'bg-blue-50/80 border-l-blue-600',

    // accent (matches tokens.light.tileIcon = text-blue-600)
    accent: 'text-blue-600',
    accentStrong: 'text-blue-700',
    accentSolid: 'bg-blue-600 text-white hover:bg-blue-700',
    accentSoft: 'bg-blue-50 text-blue-700 border border-blue-100',
    accentRing: 'ring-2 ring-blue-500',
    accentBar: 'bg-blue-600',

    // inputs / plain-icon buttons
    input:
      'bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20',
    ghost: 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50',
    iconBtnPlain: 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors',

    // chips (segmented lives in tokens.seg/segOn/segOff)
    chipIdle: 'text-slate-500 hover:bg-slate-100 hover:text-slate-800',
    chipActive: 'bg-white text-blue-600 shadow-sm',

    // workflow track
    nodeIdle: 'bg-white border-2 border-slate-300',
    trackIdle: 'bg-slate-200',

    // misc
    quote: 'border-slate-300',
    okText: 'text-emerald-600',   // = tokens.light.tones.emerald
    badText: 'text-rose-600',     // = tokens.light.tones.rose
    overlay: 'bg-slate-900/40',
    emptyIcon: 'bg-slate-100 text-slate-400',
  },
  dark: {
    surface: 'bg-slate-900',
    panel: 'bg-slate-900 border border-slate-800',
    soft: 'bg-slate-900/60 border border-slate-800',

    line: 'border-slate-800',
    lineSoft: 'border-slate-800/70',
    divider: 'divide-slate-800',

    rowHover: 'hover:bg-slate-800/60',
    rowActive: 'bg-cyan-500/10 border-l-cyan-400',

    // accent (matches tokens.dark.tileIcon = text-cyan-400)
    accent: 'text-cyan-400',
    accentStrong: 'text-cyan-300',
    accentSolid: 'bg-cyan-500 text-slate-950 hover:bg-cyan-400',
    accentSoft: 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20',
    accentRing: 'ring-2 ring-cyan-400',
    accentBar: 'bg-cyan-400',

    input:
      'bg-slate-900 border border-slate-800 text-slate-100 placeholder:text-slate-500 outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20',
    ghost: 'bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800',
    iconBtnPlain: 'text-cyan-300 hover:bg-slate-800 hover:text-cyan-200 transition-colors',

    chipIdle: 'text-slate-400 hover:bg-slate-800 hover:text-slate-100',
    chipActive: 'bg-slate-950 text-cyan-300 shadow-sm',

    nodeIdle: 'bg-transparent border-2 border-slate-600',
    trackIdle: 'bg-slate-800',

    quote: 'border-slate-700',
    okText: 'text-emerald-400',   // = tokens.dark.tones.emerald
    badText: 'text-rose-400',     // = tokens.dark.tones.rose
    overlay: 'bg-black/60',
    emptyIcon: 'bg-slate-800 text-slate-500',
  },
};

// ─── Status badge ───────────────────────────────────────────
const StatusBadge = ({ status, t }) => {
  const dark = t === 'dark';
  const map = {
    open: dark ? 'text-amber-300 bg-amber-400/10' : 'text-amber-700 bg-amber-50',
    tagged_approved: dark ? 'text-sky-300 bg-sky-400/10' : 'text-sky-700 bg-sky-50',
    tagged_rejected: dark ? 'text-rose-300 bg-rose-400/10' : 'text-rose-700 bg-rose-50',
    hr_approved: dark ? 'text-emerald-300 bg-emerald-400/10' : 'text-emerald-700 bg-emerald-50',
    hr_rejected: dark ? 'text-rose-300 bg-rose-400/10' : 'text-rose-700 bg-rose-50',
    applied: dark ? 'text-teal-300 bg-teal-400/10' : 'text-teal-700 bg-teal-50',
  };
  const dots = {
    open: 'bg-amber-500', tagged_approved: 'bg-sky-500', tagged_rejected: 'bg-rose-500',
    hr_approved: 'bg-emerald-500', hr_rejected: 'bg-rose-500', applied: 'bg-teal-500',
  };
  const labels = {
    open: 'Pending review', tagged_approved: 'Reviewer approved', tagged_rejected: 'Reviewer rejected',
    hr_approved: 'HR approved', hr_rejected: 'HR rejected', applied: 'Applied',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ${map[status] || (dark ? 'text-slate-400 bg-white/5' : 'text-slate-600 bg-slate-100')}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status] || 'bg-slate-400'}`} />
      {labels[status] || status}
    </span>
  );
};

const LeaveTypeBadge = ({ type, t }) => {
  const dark = t === 'dark';
  const map = {
    casual: dark ? 'text-blue-300 bg-blue-400/10' : 'text-blue-700 bg-blue-50',
    sick: dark ? 'text-rose-300 bg-rose-400/10' : 'text-rose-700 bg-rose-50',
    annual: dark ? 'text-emerald-300 bg-emerald-400/10' : 'text-emerald-700 bg-emerald-50',
  };
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium capitalize ${map[type] || (dark ? 'text-slate-400 bg-white/5' : 'text-slate-600 bg-slate-100')}`}>
      {type}
    </span>
  );
};

const Avatar = ({ name, size = 'md', T }) => {
  const sizes = { sm: 'h-7 w-7 text-[11px]', md: 'h-9 w-9 text-sm', lg: 'h-12 w-12 text-lg' };
  return (
    <div className={`${sizes[size]} ${T.accentSoft} flex flex-shrink-0 items-center justify-center rounded-full font-semibold`}>
      {name?.charAt(0)?.toUpperCase() || '?'}
    </div>
  );
};

// ─── Workflow track ─────────────────────────────────────────
const buildSteps = (ticket, withApplied = false) => {
  const tr = ticket.tagged_status;
  const hr = ticket.hr_status;
  const steps = [
    { label: 'Submitted', who: ticket.employee_name, state: 'done' },
    { label: 'Reviewer', who: ticket.tagged_employee_name, state: tr === 'approved' ? 'done' : tr === 'rejected' ? 'rejected' : 'current' },
    {
      label: 'HR', who: ticket.hr_action_by_name || 'HR team',
      state: hr === 'approved' ? 'done' : hr === 'rejected' ? 'rejected' : tr === 'approved' ? 'current' : tr === 'rejected' ? 'skipped' : 'upcoming',
    },
  ];
  if (withApplied) {
    steps.push({
      label: 'Applied', who: ticket.is_applied === 1 ? 'Leave deducted' : '',
      state: ticket.is_applied === 1 ? 'done' : tr === 'rejected' || hr === 'rejected' ? 'skipped' : hr === 'approved' ? 'current' : 'upcoming',
    });
  }
  return steps;
};

const waitingOn = (ticket) => {
  if (ticket.tagged_status === 'rejected') return `Closed — rejected by ${ticket.tagged_employee_name || 'reviewer'}`;
  if (ticket.hr_status === 'rejected') return 'Closed — rejected by HR';
  if (ticket.hr_status === 'approved') return 'Approved by HR';
  if (ticket.tagged_status === 'pending') return `Waiting on ${ticket.tagged_employee_name || 'reviewer'}`;
  return 'Waiting on HR';
};

const WorkflowTrack = ({ steps, T }) => (
  <ol className="grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
    {steps.map((s, i) => {
      const last = i === steps.length - 1;
      const node =
        s.state === 'done' ? 'bg-emerald-500 text-white'
        : s.state === 'rejected' ? 'bg-rose-500 text-white'
        : s.state === 'current' ? `${T.nodeIdle} !border-amber-500`
        : T.nodeIdle;
      return (
        <li key={s.label} className="relative flex flex-col items-center text-center">
          {!last && (
            <span className={`absolute left-1/2 top-3 h-0.5 w-full ${steps[i + 1].state !== 'upcoming' && s.state === 'done' ? 'bg-emerald-500' : T.trackIdle}`} />
          )}
          <span className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full ${node} ${s.state === 'skipped' ? 'opacity-40' : ''}`}>
            {s.state === 'done' && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            {s.state === 'rejected' && <X className="h-3.5 w-3.5" strokeWidth={3} />}
            {s.state === 'current' && <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />}
          </span>
          <span className={`mt-2 text-xs font-semibold ${s.state === 'upcoming' || s.state === 'skipped' ? T.faint : T.title}`}>{s.label}</span>
          <span className={`mt-0.5 max-w-full truncate px-1 text-[11px] ${T.muted}`}>{s.who || '\u00A0'}</span>
        </li>
      );
    })}
  </ol>
);

// ─── Attachments slide-over ─────────────────────────────────
const FileSliderPanel = ({ isOpen, onClose, ticket, T }) => {
  const docs = [
    { id: 1, name: 'correction_request.pdf', size: '2.4 MB', date: '2026-03-27' },
    { id: 2, name: 'attendance_record.xlsx', size: '1.8 MB', date: '2026-03-27' },
    { id: 3, name: 'evidence.jpg', size: '845 KB', date: '2026-03-27' },
  ];
  return (
    <>
      {isOpen && <div className={`fixed inset-0 z-40 ${T.overlay} backdrop-blur-[2px]`} onClick={onClose} />}
      <aside className={`fixed bottom-0 right-0 top-0 z-50 flex h-screen w-[24rem] max-w-[100vw] flex-col ${T.panel} shadow-2xl transition-transform duration-300 ease-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className={`flex items-center justify-between border-b ${T.line} px-5 py-4`}>
          <div>
            <h2 className={`text-sm font-semibold ${T.title}`}>Attachments</h2>
            <p className={`text-xs ${T.muted}`}>Ticket {ticket?.ticket_number}</p>
          </div>
          <button onClick={onClose} className={`rounded-lg p-2 transition-colors ${T.iconBtnPlain}`} aria-label="Close attachments">
            <X className="h-4 w-4" />
          </button>
        </div>
        <ul className={`flex-1 divide-y overflow-y-auto ${T.divider}`}>
          {docs.map((doc) => (
            <li key={doc.id} className="flex items-center gap-3 px-5 py-3.5">
              <div className={`rounded-lg p-2 ${T.accentSoft}`}><File className="h-4 w-4" /></div>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm font-medium ${T.title}`}>{doc.name}</p>
                <p className={`text-xs ${T.muted}`}>{doc.size} • {shortDate(doc.date)}</p>
              </div>
              <button className={`rounded-lg p-2 transition-colors ${T.iconBtnPlain}`} aria-label={`Download ${doc.name}`}>
                <Download className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <div className={`border-t ${T.line} p-4`}>
          <button className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${T.accentSolid}`}>
            <Plus className="h-4 w-4" /> Add files
          </button>
        </div>
      </aside>
    </>
  );
};

// ─── Activity timeline ──────────────────────────────────────
const ActivityTimeline = ({ logs, T }) => {
  if (!logs.length) return null;
  return (
    <ol className="space-y-4">
      {logs.map((log) => {
        const a = log.action || '';
        const dot = a.includes('approved') ? 'bg-emerald-500' : a.includes('rejected') ? 'bg-rose-500'
          : a === 'created' ? 'bg-blue-500' : a === 'applied' ? 'bg-teal-500' : 'bg-slate-400';
        return (
          <li key={log.id} className="flex gap-3">
            <span className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${dot}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className={`text-sm ${T.text}`}>
                  <span className={`font-semibold ${T.title}`}>{log.action_by_name}</span>{' '}
                  <span className={T.muted}>{a.replace(/_/g, ' ')}</span>
                </p>
                <time className={`flex-shrink-0 text-xs ${T.faint}`}>{shortDate(log.created_at)}</time>
              </div>
              <p className={`text-xs ${T.faint}`}>{log.action_by_role}</p>
              {log.remarks && <p className={`mt-1.5 border-l-2 pl-2.5 text-xs italic ${T.quote} ${T.muted}`}>{log.remarks}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

// ─── Shared detail building blocks ──────────────────────────
const Section = ({ icon: Icon, title, T, children }) => (
  <section>
    <h3 className={`mb-3 flex items-center gap-2 border-b pb-2 text-sm font-semibold ${T.title} ${T.line}`}>
      {Icon && <Icon className={`h-4 w-4 ${T.accent}`} />} {title}
    </h3>
    {children}
  </section>
);

const DecisionCard = ({ title, icon: Icon, name, sub, status, remarks, empty, T, theme }) => (
  <div className={`rounded-xl p-4 ${T.soft}`}>
    <p className={`mb-2 flex items-center gap-1.5 text-xs font-medium ${T.muted}`}><Icon className="h-3.5 w-3.5" /> {title}</p>
    {name ? (
      <>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className={`truncate text-sm font-semibold ${T.title}`}>{name}</p>
            {sub && <p className={`truncate text-xs ${T.faint}`}>{sub}</p>}
          </div>
          {status && <StatusBadge status={status} t={theme} />}
        </div>
        {remarks && <p className={`mt-3 border-t pt-3 text-xs ${T.lineSoft} ${T.muted}`}><span className={`font-semibold ${T.text}`}>Remarks:</span> {remarks}</p>}
      </>
    ) : <p className={`text-sm italic ${T.faint}`}>{empty}</p>}
  </div>
);

const DecisionBar = ({ label, remarks, setRemarks, onAction, loading, T, theme }) => (
  <div className={`border-t ${T.line} ${T.surface} px-5 py-4 sm:px-8`}>
    <div className="mx-auto max-w-3xl">
      <label className={`mb-1.5 block text-xs font-semibold ${T.title}`}>{label}</label>
      <textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} rows={2} placeholder="Add remarks (optional)"
        className={`mb-3 w-full resize-none rounded-lg px-3 py-2 text-sm ${T.input}`} />
      <div className="flex justify-end gap-2">
        <button onClick={() => onAction('rejected')} disabled={loading}
          className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${theme === 'dark' ? 'border-rose-400/30 text-rose-300 hover:bg-rose-400/10' : 'border-rose-200 text-rose-700 hover:bg-rose-50'}`}>
          <XCircle className="h-4 w-4" /> Reject
        </button>
        <button onClick={() => onAction('approved')} disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50">
          <CheckCircle className="h-4 w-4" /> Approve
        </button>
      </div>
    </div>
  </div>
);

const DetailShell = ({ T, onBack, ticket, headline, subline, steps, extraAction, children, footer }) => (
  <div className="flex h-full min-h-0 w-full flex-col">
    <header className={`border-b ${T.line} ${T.surface} px-5 pb-5 pt-4 sm:px-8`}>
      <div className="mx-auto max-w-3xl">
        <div className="flex items-start gap-3">
          <button onClick={onBack} className={`-ml-2 mt-0.5 rounded-lg p-2 transition-colors ${T.iconBtnPlain}`} aria-label="Close ticket">
            <ArrowLeft className="h-4 w-4 lg:hidden" />
            <X className="hidden h-4 w-4 lg:block" />
          </button>
          <Avatar name={ticket.employee_name} size="lg" T={T} />
          <div className="min-w-0 flex-1">
            <p className={`text-xs font-medium ${T.muted}`}>{ticket.ticket_number}</p>
            <h2 className={`truncate text-xl font-semibold tracking-tight ${T.title}`}>{headline}</h2>
            <p className={`text-sm ${T.muted}`}>{subline}</p>
          </div>
          {extraAction}
        </div>
        <div className={`mt-4 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${T.accentSoft}`}>
          <Hourglass className="h-4 w-4 flex-shrink-0" /> {waitingOn(ticket)}
        </div>
        <div className="mt-5"><WorkflowTrack steps={steps} T={T} /></div>
      </div>
    </header>
    <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-8">{children}</div>
    </div>
    {footer}
  </div>
);

// ─── Correction ticket detail ───────────────────────────────
const TicketDetailView = ({ ticket, onBack, onAction, userRole, currentEmployeeId, onOpenFiles }) => {
  const { theme } = useTheme();
  const T = { ...tokens[theme], ...pageTokens[theme] };
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [logs, setLogs] = useState([]);

  useEffect(() => { if (ticket) { setRemarks(''); fetchLogs(); } }, [ticket]);

  const fetchLogs = async () => {
    if (!ticket) return;
    try {
      const res = await fetch(endpoints.attendanceCorrections.logs(ticket.id), { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setLogs(data.data || []);
      else toast.error('Failed to load activity logs');
    } catch (err) { toast.error('Failed to load activity logs'); }
  };

  const handleAction = async (action) => {
    setActionLoading(true);
    try {
      await onAction(ticket.id, action, remarks);
      toast.success(`Correction ticket ${action === 'approved' ? 'approved' : 'rejected'} successfully!`);
      onBack();
    } catch (err) { toast.error(`Failed to ${action} ticket`); }
    finally { setActionLoading(false); }
  };

  if (!ticket) return null;
  const isTaggedPerson = ticket.tagged_employee_id === currentEmployeeId;
  const canTaggedAct = isTaggedPerson && ticket.tagged_status === 'pending';
  const canHRAct = (userRole === 'hr' || userRole === 'admin') &&
    ticket.overall_status === 'tagged_approved' && ticket.hr_status === 'pending';

  const rows = [
    { field: 'Check in', original: ticket.original_check_in, corrected: ticket.corrected_check_in },
    { field: 'Check out', original: ticket.original_check_out, corrected: ticket.corrected_check_out },
    { field: 'Status', original: ticket.original_status, corrected: ticket.corrected_status },
    { field: 'Working time', original: ticket.original_working_minutes != null ? `${Math.floor(ticket.original_working_minutes / 60)}h ${ticket.original_working_minutes % 60}m` : null, corrected: null },
    { field: 'Late by', original: ticket.original_late_minutes ? `${ticket.original_late_minutes} min` : null, corrected: null },
  ];

  return (
    <DetailShell
      T={T} ticket={ticket} onBack={onBack}
      headline={ticket.employee_name}
      subline={longDate(ticket.attendance_date)}
      steps={buildSteps(ticket)}
      extraAction={
        <button onClick={onOpenFiles} className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${T.ghost}`}>
          <Paperclip className="h-3.5 w-3.5" /> Files
        </button>
      }
      footer={(canTaggedAct || canHRAct) && (
        <DecisionBar label={canTaggedAct ? 'Your review as tagged reviewer' : 'HR final decision'}
          remarks={remarks} setRemarks={setRemarks} onAction={handleAction} loading={actionLoading} T={T} theme={theme} />
      )}
    >
      <Section icon={Clock} title="What changes" T={T}>
        <div className={`divide-y overflow-hidden rounded-xl ${T.soft} ${T.divider}`}>
          {rows.map(({ field, original, corrected }) => (
            <div key={field} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 px-4 py-3 sm:grid-cols-[8rem_1fr_auto_1fr]">
              <span className={`text-xs font-medium ${T.muted}`}>{field}</span>
              <span className={`text-sm tabular-nums ${corrected ? `${T.faint} line-through decoration-rose-400/70` : T.title}`}>{fmt(original)}</span>
              <ArrowRight className={`hidden h-3.5 w-3.5 sm:block ${corrected ? T.faint : 'opacity-0'}`} />
              <span className={`col-start-2 text-sm font-semibold tabular-nums sm:col-start-auto ${corrected ? T.okText : T.faint}`}>
                {corrected || 'No change'}
              </span>
            </div>
          ))}
        </div>
      </Section>

      <Section icon={MessageSquare} title="Employee's reason" T={T}>
        <blockquote className={`border-l-2 pl-4 text-sm leading-relaxed ${T.quote} ${T.text}`}>{ticket.reason}</blockquote>
      </Section>

      <Section icon={Shield} title="Decisions" T={T}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <DecisionCard T={T} theme={theme} title="Tagged reviewer" icon={Tag}
            name={ticket.tagged_employee_name} sub={ticket.tagged_employee_email}
            status={ticket.tagged_status === 'approved' ? 'tagged_approved' : ticket.tagged_status === 'rejected' ? 'tagged_rejected' : 'open'}
            remarks={ticket.tagged_remarks} empty="Awaiting reviewer" />
          <DecisionCard T={T} theme={theme} title="HR decision" icon={Shield}
            name={ticket.hr_action_by_name} sub={ticket.hr_action_at && new Date(ticket.hr_action_at).toLocaleString()}
            status={ticket.hr_status === 'approved' ? 'hr_approved' : ticket.hr_status === 'rejected' ? 'hr_rejected' : 'open'}
            remarks={ticket.hr_remarks} empty="Awaiting HR action" />
        </div>
        {ticket.tagged_action_at && <p className={`mt-2 text-xs ${T.faint}`}>Reviewer acted {new Date(ticket.tagged_action_at).toLocaleString()}</p>}
      </Section>

      {logs.length > 0 && (
        <Section icon={Clock} title="Activity" T={T}>
          <ActivityTimeline logs={logs} T={T} />
        </Section>
      )}
    </DetailShell>
  );
};

// ─── Leave balance meters ───────────────────────────────────
const leaveMeta = {
  casual: { label: 'Casual', icon: Briefcase, bar: 'bg-blue-500' },
  sick: { label: 'Sick', icon: Heart, bar: 'bg-rose-500' },
  annual: { label: 'Annual', icon: Palmtree, bar: 'bg-emerald-500' },
};

const LeaveBalanceCards = ({ balance, selectedType, onSelect, compact = false }) => {
  const { theme } = useTheme();
  const T = { ...tokens[theme], ...pageTokens[theme] };
  return (
    <div className={`grid grid-cols-3 ${compact ? 'gap-2' : 'gap-3'}`}>
      {Object.entries(leaveMeta).map(([key, { label, icon: Icon, bar }]) => {
        const data = balance?.[key];
        const pct = data?.total ? Math.min(100, Math.round((data.used / data.total) * 100)) : 0;
        const active = selectedType === key;
        return (
          <button key={key} type="button" onClick={() => onSelect?.(key)} disabled={!onSelect}
            className={`rounded-xl p-3 text-left transition-all ${T.soft} ${active ? T.accentRing : ''} ${onSelect ? `cursor-pointer ${T.rowHover}` : 'cursor-default'}`}>
            <div className="flex items-center justify-between">
              <span className={`flex items-center gap-1.5 text-xs font-medium ${T.muted}`}><Icon className="h-3.5 w-3.5" />{label}</span>
              {active && <Check className={`h-3.5 w-3.5 ${T.accent}`} strokeWidth={3} />}
            </div>
            <p className={`mt-2 font-semibold tabular-nums ${T.title} ${compact ? 'text-xl' : 'text-2xl'}`}>
              {data?.remaining ?? '—'}<span className={`ml-1 text-xs font-normal ${T.faint}`}>left</span>
            </p>
            <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${T.track}`}>
              <div className={`h-full rounded-full ${bar}`} style={{ width: `${pct}%` }} />
            </div>
            <p className={`mt-1.5 text-[11px] tabular-nums ${T.faint}`}>{data?.used ?? '—'} of {data?.total ?? '—'} used</p>
          </button>
        );
      })}
    </div>
  );
};

// ─── Create leave request ───────────────────────────────────
const CreateLeaveTicketForm = ({ balance, onSubmit, onCancel, submitting }) => {
  const { theme } = useTheme();
  const T = { ...tokens[theme], ...pageTokens[theme] };
  const [leaveType, setLeaveType] = useState('');
  const [leaveScenario, setLeaveScenario] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [taggedEmployeeId, setTaggedEmployeeId] = useState('');
  const [taggedEmployeeName, setTaggedEmployeeName] = useState('');
  const [taggedEmployeeEmail, setTaggedEmployeeEmail] = useState('');
  const [employees, setEmployees] = useState([]);
  const [reviewerSearch, setReviewerSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredEmployees = employees.filter((emp) => {
    const q = reviewerSearch.toLowerCase();
    if (!q) return true;
    const name = (emp.name || emp.full_name || '').toLowerCase();
    const email = (emp.email || '').toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await fetch(endpoints.employees.base, { headers: getAuthHeaders() });
        const data = await res.json();
        if (data.success || Array.isArray(data.data)) {
          const list = data.data || [];
          setEmployees(list.filter((e) => String(e.status || 'Active').toLowerCase() === 'active'));
        }
      } catch (err) { toast.error('Failed to load employees'); }
    };
    fetchEmployees();
  }, []);

  const calculateDays = () => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end < start) return 0;
    let count = 0;
    const current = new Date(start);
    while (current <= end) { count++; current.setDate(current.getDate() + 1); }
    return count;
  };
  const totalDays = calculateDays();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!leaveType) return toast.error('Please select a leave type');
    if (!leaveScenario) return toast.error('Please select a scenario');
    if (!startDate || !endDate) return toast.error('Please select date range');
    if (totalDays <= 0) return toast.error('End date must be on or after start date');
    if (!reason.trim()) return toast.error('Please provide a reason');
    if (!taggedEmployeeId) return toast.error('Please select a reviewer');
    const remaining = balance?.[leaveType]?.remaining ?? 0;
    if (totalDays > remaining) return toast.error(`Insufficient ${leaveType} leave balance. Requested ${totalDays} days but only ${remaining} remaining.`);
    onSubmit({ leave_type: leaveType, leave_scenario: leaveScenario, start_date: startDate, end_date: endDate, reason, tagged_employee_id: taggedEmployeeId, tagged_employee_name: taggedEmployeeName, tagged_employee_email: taggedEmployeeEmail });
  };

  const clearReviewer = () => { setTaggedEmployeeId(''); setTaggedEmployeeName(''); setTaggedEmployeeEmail(''); };
  const labelCls = `mb-1.5 block text-xs font-semibold ${T.title}`;

  return (
    <form onSubmit={handleSubmit} className="flex h-full min-h-0 w-full flex-col">
      <header className={`flex items-center gap-3 border-b ${T.line} ${T.surface} px-5 py-4 sm:px-8`}>
        <button type="button" onClick={onCancel} className={`-ml-2 rounded-lg p-2 transition-colors ${T.iconBtnPlain}`} aria-label="Cancel">
          <ArrowLeft className="h-4 w-4 lg:hidden" /><X className="hidden h-4 w-4 lg:block" />
        </button>
        <div>
          <h2 className={`text-lg font-semibold tracking-tight ${T.title}`}>New leave request</h2>
          <p className={`text-xs ${T.muted}`}>It goes to your reviewer first, then HR.</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-3xl space-y-7">
          <div>
            <p className={labelCls}>Leave type</p>
            <LeaveBalanceCards balance={balance} selectedType={leaveType} onSelect={setLeaveType} />
          </div>

          <div>
            <p className={labelCls}>What are you requesting?</p>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[
                { key: 'mark_absent_as_leave', icon: ArrowLeft, title: 'Mark absence as paid leave', sub: 'Convert past uninformed absent days into paid leave' },
                { key: 'advance_leave', icon: CalendarDays, title: 'Advance leave request', sub: 'Ask for upcoming days off as paid leave' },
              ].map(({ key, icon: Icon, title, sub }) => (
                <button key={key} type="button" onClick={() => setLeaveScenario(key)}
                  className={`rounded-xl p-4 text-left transition-all ${T.soft} ${leaveScenario === key ? T.accentRing : T.rowHover}`}>
                  <span className={`flex items-center gap-2 text-sm font-semibold ${T.title}`}>
                    <Icon className={`h-4 w-4 ${T.accent}`} /> {title}
                  </span>
                  <span className={`mt-1 block text-xs ${T.muted}`}>{sub}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls}>Start date</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={`w-full rounded-lg px-3 py-2 text-sm ${T.input}`} />
            </div>
            <div>
              <label className={labelCls}>End date</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} min={startDate} className={`w-full rounded-lg px-3 py-2 text-sm ${T.input}`} />
            </div>
          </div>
          {totalDays > 0 && (
            <div className={`-mt-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${T.accentSoft}`}>
              <CalendarDays className="h-4 w-4" />
              {totalDays} day{totalDays > 1 ? 's' : ''} selected
              {leaveType && <span className="ml-auto text-xs font-normal">{balance?.[leaveType]?.remaining ?? 0} {leaveType} left</span>}
            </div>
          )}

          <div>
            <label className={labelCls}>Reason</label>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Explain why you need this leave"
              className={`w-full resize-none rounded-lg px-3 py-2 text-sm ${T.input}`} />
          </div>

          <div ref={searchRef} className="relative">
            <label className={labelCls}>Reviewer</label>
            <div className="relative">
              <input type="text" value={reviewerSearch}
                onChange={(e) => { setReviewerSearch(e.target.value); setShowSuggestions(true); if (taggedEmployeeId) clearReviewer(); }}
                onFocus={() => setShowSuggestions(true)} placeholder="Search by name or email"
                className={`w-full rounded-lg px-3 py-2 pr-10 text-sm ${T.input}`} />
              {taggedEmployeeId ? (
                <button type="button" onClick={() => { clearReviewer(); setReviewerSearch(''); setShowSuggestions(false); }}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 ${T.faint} transition-colors hover:text-rose-500`} aria-label="Clear reviewer">
                  <X className="h-4 w-4" />
                </button>
              ) : <User className={`absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.faint}`} />}
            </div>
            {taggedEmployeeId && (
              <div className={`mt-2 flex items-center gap-2.5 rounded-lg px-3 py-2 ${T.accentSoft}`}>
                <Avatar name={taggedEmployeeName} size="sm" T={T} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{taggedEmployeeName}</p>
                  <p className="truncate text-xs opacity-80">{taggedEmployeeEmail}</p>
                </div>
              </div>
            )}
            {showSuggestions && !taggedEmployeeId && (
              <div className={`absolute z-30 mt-1 max-h-56 w-full overflow-y-auto rounded-xl shadow-xl ${T.panel}`}>
                {filteredEmployees.length === 0 ? (
                  <div className={`px-4 py-3 text-sm ${T.faint}`}>No employees found</div>
                ) : filteredEmployees.slice(0, 20).map((emp) => (
                  <button key={emp.id} type="button" onClick={() => {
                    setTaggedEmployeeId(String(emp.id));
                    setTaggedEmployeeName(emp.name || emp.full_name || '');
                    setTaggedEmployeeEmail(emp.email || '');
                    setReviewerSearch(emp.name || emp.full_name || '');
                    setShowSuggestions(false);
                  }} className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${T.rowHover}`}>
                    <Avatar name={emp.name || emp.full_name} size="sm" T={T} />
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-medium ${T.title}`}>{emp.name || emp.full_name}</p>
                      <p className={`truncate text-xs ${T.muted}`}>{emp.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className={`flex justify-end gap-2 border-t ${T.line} ${T.surface} px-5 py-4 sm:px-8`}>
        <button type="button" onClick={onCancel} className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${T.ghost}`}>Cancel</button>
        <button type="submit" disabled={submitting}
          className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50 ${T.accentSolid}`}>
          <Send className="h-4 w-4" /> {submitting ? 'Submitting…' : 'Submit request'}
        </button>
      </footer>
    </form>
  );
};

// ─── Leave ticket detail ────────────────────────────────────
const LeaveTicketDetailView = ({ ticket, onBack, onAction, userRole, currentEmployeeId }) => {
  const { theme } = useTheme();
  const T = { ...tokens[theme], ...pageTokens[theme] };
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [logs, setLogs] = useState([]);

  useEffect(() => { if (ticket) { setRemarks(''); fetchLogs(); } }, [ticket]);

  const fetchLogs = async () => {
    if (!ticket) return;
    try {
      const res = await fetch(endpoints.managedLeaves.logs(ticket.id), { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setLogs(data.data || []);
      else toast.error('Failed to load leave activity logs');
    } catch (err) { toast.error('Failed to load leave activity logs'); }
  };

  const handleAction = async (action) => {
    setActionLoading(true);
    try {
      await onAction(ticket.id, action, remarks);
      toast.success(`Leave ticket ${action === 'approved' ? 'approved' : 'rejected'} successfully!`);
      onBack();
    } catch (err) { toast.error(`Failed to ${action} ticket`); }
    finally { setActionLoading(false); }
  };

  if (!ticket) return null;
  const isTaggedPerson = ticket.tagged_employee_id === currentEmployeeId;
  const canTaggedAct = isTaggedPerson && ticket.tagged_status === 'pending';
  const canHRAct = (userRole === 'hr' || userRole === 'admin') &&
    ticket.overall_status === 'tagged_approved' && ticket.hr_status === 'pending';
  const scenarioLabel = ticket.leave_scenario === 'mark_absent_as_leave' ? 'Mark absence as paid leave' : 'Advance leave request';
  const range = `${shortDate(ticket.start_date)}${ticket.start_date !== ticket.end_date ? ` – ${shortDate(ticket.end_date)}` : ''}`;

  return (
    <DetailShell
      T={T} ticket={ticket} onBack={onBack}
      headline={ticket.employee_name}
      subline={`${scenarioLabel} • ${range}`}
      steps={buildSteps(ticket, true)}
      extraAction={<LeaveTypeBadge type={ticket.leave_type} t={theme} />}
      footer={(canTaggedAct || canHRAct) && (
        <DecisionBar label={canTaggedAct ? 'Your review as tagged reviewer' : 'HR final decision'}
          remarks={remarks} setRemarks={setRemarks} onAction={handleAction} loading={actionLoading} T={T} theme={theme} />
      )}
    >
      <Section icon={CalendarDays} title="Leave details" T={T}>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
          {[
            { label: 'Type', value: <span className="capitalize">{ticket.leave_type}</span> },
            { label: 'Scenario', value: scenarioLabel },
            { label: 'Dates', value: range },
            { label: 'Total', value: `${ticket.total_days} day${ticket.total_days > 1 ? 's' : ''}` },
          ].map(({ label, value }) => (
            <div key={label}>
              <dt className={`text-xs ${T.muted}`}>{label}</dt>
              <dd className={`mt-0.5 text-sm font-semibold ${T.title}`}>{value}</dd>
            </div>
          ))}
        </dl>
        {ticket.balance_at_request != null && (
          <p className={`mt-4 text-xs ${T.faint}`}>Balance at time of request: <strong className={T.text}>{ticket.balance_at_request}</strong> {ticket.leave_type} leaves remaining</p>
        )}
      </Section>

      <Section icon={MessageSquare} title="Employee's reason" T={T}>
        <blockquote className={`border-l-2 pl-4 text-sm leading-relaxed ${T.quote} ${T.text}`}>{ticket.reason}</blockquote>
      </Section>

      <Section icon={Shield} title="Decisions" T={T}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <DecisionCard T={T} theme={theme} title="Tagged reviewer" icon={Tag}
            name={ticket.tagged_employee_name} sub={ticket.tagged_employee_email}
            status={ticket.tagged_status === 'approved' ? 'tagged_approved' : ticket.tagged_status === 'rejected' ? 'tagged_rejected' : 'open'}
            remarks={ticket.tagged_remarks} empty="Awaiting reviewer" />
          <DecisionCard T={T} theme={theme} title="HR decision" icon={Shield}
            name={ticket.hr_action_by_name} sub={ticket.hr_action_at && new Date(ticket.hr_action_at).toLocaleString()}
            status={ticket.hr_status === 'approved' ? 'hr_approved' : ticket.hr_status === 'rejected' ? 'hr_rejected' : 'open'}
            remarks={ticket.hr_remarks} empty="Awaiting HR action" />
        </div>
      </Section>

      {ticket.is_applied === 1 && (
        <div className={`flex items-start gap-3 rounded-xl p-4 ${theme === 'dark' ? 'border border-emerald-400/20 bg-emerald-400/10' : 'border border-emerald-200 bg-emerald-50'}`}>
          <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-500" />
          <div>
            <p className={`text-sm font-semibold ${theme === 'dark' ? 'text-emerald-200' : 'text-emerald-800'}`}>Leave applied</p>
            <p className={`mt-0.5 text-xs ${theme === 'dark' ? 'text-emerald-300/90' : 'text-emerald-700'}`}>
              {ticket.total_days} {ticket.leave_type} leave day{ticket.total_days > 1 ? 's' : ''} deducted. Attendance marked as "Paid Leave" with full 9-hour shift credit.
            </p>
            {ticket.applied_at && <p className={`mt-1 text-[11px] ${theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'}`}>Applied at {new Date(ticket.applied_at).toLocaleString()}</p>}
          </div>
        </div>
      )}

      {logs.length > 0 && (
        <Section icon={Clock} title="Activity" T={T}>
          <ActivityTimeline logs={logs} T={T} />
        </Section>
      )}
    </DetailShell>
  );
};

// ─── Shared empty state ─────────────────────────────────────
const EmptyState = ({ icon: Icon, title, message, T, action }) => (
  <div className="px-6 py-16 text-center">
    <div className={`mb-4 inline-flex rounded-full p-4 ${T.emptyIcon}`}><Icon className="h-7 w-7" /></div>
    <h3 className={`text-sm font-semibold ${T.title}`}>{title}</h3>
    <p className={`mx-auto mt-1 max-w-xs text-sm ${T.muted}`}>{message}</p>
    {action}
  </div>
);

// ─── Queue pane (left column) ───────────────────────────────
const STATUS_FILTERS = ['all', 'open', 'tagged_approved', 'tagged_rejected', 'hr_approved', 'hr_rejected', 'applied'];

const QueuePane = ({ T, tabs, activeTab, onTab, statusFilter, onStatus, header, loading, items, renderRow, empty, className = '' }) => (
  <section className={`min-h-0 w-full flex-col border-r lg:w-[27rem] lg:flex-shrink-0 ${T.line} ${T.surface} ${className}`}>
    <div className={`border-b ${T.line} p-3`}>
      <div className={`flex gap-1 rounded-xl p-1 ${T.segWrap}`}>
        {tabs.map(({ key, label, icon: Icon, count }) => (
          <button key={key} onClick={() => onTab(key)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${activeTab === key ? T.segActive : T.segIdle}`}>
            <Icon className="h-3.5 w-3.5" />
            <span className="truncate">{label}</span>
            {count > 0 && <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none text-white">{count}</span>}
          </button>
        ))}
      </div>
      {header}
      <div className="-mx-1 mt-3 flex gap-1 overflow-x-auto px-1 pb-1">
        {STATUS_FILTERS.map((s) => (
          <button key={s} onClick={() => onStatus(s)}
            className={`flex-shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${statusFilter === s ? T.chipActive : T.chipIdle}`}>
            {s === 'all' ? 'All' : titleCase(s)}
          </button>
        ))}
      </div>
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto">
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className={`h-7 w-7 animate-spin rounded-full border-2 border-t-transparent ${T.accent} border-current`} />
        </div>
      ) : items.length === 0 ? empty : (
        <ul>{items.map(renderRow)}</ul>
      )}
    </div>
  </section>
);

const rowShell = (T, active) =>
  `block w-full border-b border-l-2 px-4 py-3.5 text-left transition-colors ${T.lineSoft} ${active ? T.rowActive : `border-l-transparent ${T.rowHover}`}`;

const correctionSummary = (t) => {
  if (t.corrected_check_in) return `Check in ${fmt(t.original_check_in)} → ${t.corrected_check_in}`;
  if (t.corrected_check_out) return `Check out ${fmt(t.original_check_out)} → ${t.corrected_check_out}`;
  if (t.corrected_status) return `Status ${fmt(t.original_status)} → ${t.corrected_status}`;
  return 'No time change requested';
};

// ═════════════════════════════════════════════════════════════
// Main page
// ═════════════════════════════════════════════════════════════
const AttendanceCorrectionPage = () => {
  const { user, role } = useAuth();
  const { theme, isDark, toggle } = useTheme();
  const T = { ...tokens[theme], ...pageTokens[theme] };
  const currentEmployeeId = user?.employeeId || user?.employee_id || user?.id;
  const isHR = role === 'hr' || role === 'admin';

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState(isHR ? 'attendance-corrections' : 'corrections');
  const [moduleTab, setModuleTab] = useState('corrections');

  // Corrections state
  const [activeTab, setActiveTab] = useState('my');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [filterMonth, setFilterMonth] = useState(() => new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(() => new Date().getFullYear());
  const [ticketSearch, setTicketSearch] = useState('');
  const [debouncedTicketSearch, setDebouncedTicketSearch] = useState('');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [counts, setCounts] = useState({ my_open: 0, tagged_pending: 0, hr_pending: 0 });
  const [isFileSliderOpen, setIsFileSliderOpen] = useState(false);

  // Managed Leave state
  const [mlView, setMlView] = useState('list');
  const [mlActiveTab, setMlActiveTab] = useState('my');
  const [mlTickets, setMlTickets] = useState([]);
  const [mlLoading, setMlLoading] = useState(false);
  const [mlStatusFilter, setMlStatusFilter] = useState('all');
  const [mlSelectedTicket, setMlSelectedTicket] = useState(null);
  const [mlCounts, setMlCounts] = useState({ my_open: 0, tagged_pending: 0, hr_pending: 0 });
  const [leaveBalance, setLeaveBalance] = useState(null);
  const [mlSubmitting, setMlSubmitting] = useState(false);

  const renderSidebar = () => isHR
    ? <HrSidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={activeItem} setActiveItem={setActiveItem} />
    : <EmployeeSidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={activeItem} setActiveItem={setActiveItem} />;

  // ── Corrections data (unchanged) ──────────────────────────
  const fetchCounts = useCallback(async () => {
    try {
      const res = await fetch(endpoints.attendanceCorrections.counts, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setCounts(data.data);
    } catch (err) { toast.error('Failed to load correction counts'); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedTicketSearch(ticketSearch.trim()), 300);
    return () => clearTimeout(t);
  }, [ticketSearch]);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const searchQ = debouncedTicketSearch ? `&search=${encodeURIComponent(debouncedTicketSearch)}` : '';
      const monthParams = !debouncedTicketSearch && filterMonth != null && filterYear != null ? `&month=${filterMonth}&year=${filterYear}` : '';
      let url;
      if (activeTab === 'my') url = `${endpoints.attendanceCorrections.my}?status=${statusFilter}${monthParams}${searchQ}`;
      else if (activeTab === 'tagged') url = `${endpoints.attendanceCorrections.tagged}?status=${statusFilter === 'all' ? '' : statusFilter === 'open' ? 'pending' : 'reviewed'}${monthParams}${searchQ}`;
      else url = `${endpoints.attendanceCorrections.all}?status=${statusFilter}${monthParams}${searchQ}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setTickets(data.data || []);
    } catch (err) { toast.error('Failed to load correction tickets'); }
    finally { setLoading(false); }
  }, [activeTab, statusFilter, filterMonth, filterYear, debouncedTicketSearch]);

  useEffect(() => { fetchTickets(); fetchCounts(); }, [fetchTickets, fetchCounts]);

  const handleTaggedAction = async (ticketId, action, remarks) => {
    try {
      const res = await fetch(endpoints.attendanceCorrections.taggedAction(ticketId), { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify({ action, remarks }) });
      const data = await res.json();
      if (data.success) { toast.success(data.message); fetchTickets(); fetchCounts(); }
      else toast.error(data.message);
    } catch { toast.error('Failed to process action'); }
  };

  const handleHRAction = async (ticketId, action, remarks) => {
    try {
      const res = await fetch(endpoints.attendanceCorrections.hrAction(ticketId), { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify({ action, remarks }) });
      const data = await res.json();
      if (data.success) { toast.success(data.message); fetchTickets(); fetchCounts(); }
      else toast.error(data.message);
    } catch { toast.error('Failed to process action'); }
  };

  const handleAction = activeTab === 'tagged' ? handleTaggedAction : handleHRAction;
  const openDetail = (ticket) => setSelectedTicket(ticket);
  const backToList = () => { setSelectedTicket(null); fetchTickets(); fetchCounts(); };

  // ── Managed leave data (unchanged) ────────────────────────
  const fetchMlCounts = useCallback(async () => {
    try {
      const res = await fetch(endpoints.managedLeaves.counts, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setMlCounts(data.data);
    } catch (err) { toast.error('Failed to load managed leave counts'); }
  }, []);

  const fetchMlTickets = useCallback(async () => {
    setMlLoading(true);
    try {
      let url;
      if (mlActiveTab === 'my') url = `${endpoints.managedLeaves.my}?status=${mlStatusFilter}`;
      else if (mlActiveTab === 'tagged') url = `${endpoints.managedLeaves.tagged}?status=${mlStatusFilter === 'all' ? '' : mlStatusFilter === 'open' ? 'pending' : 'reviewed'}`;
      else url = `${endpoints.managedLeaves.all}?status=${mlStatusFilter}`;
      const res = await fetch(url, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setMlTickets(data.data || []);
    } catch (err) { toast.error('Failed to load leave tickets'); }
    finally { setMlLoading(false); }
  }, [mlActiveTab, mlStatusFilter]);

  const fetchLeaveBalance = useCallback(async () => {
    try {
      const res = await fetch(endpoints.managedLeaves.balance, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setLeaveBalance(data.data);
    } catch (err) { toast.error('Failed to load leave balance'); }
  }, []);

  useEffect(() => {
    if (moduleTab === 'managed_leave') { fetchMlTickets(); fetchMlCounts(); fetchLeaveBalance(); }
  }, [moduleTab, fetchMlTickets, fetchMlCounts, fetchLeaveBalance]);

  const handleMlTaggedAction = async (ticketId, action, remarks) => {
    try {
      const res = await fetch(endpoints.managedLeaves.taggedAction(ticketId), { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify({ action, remarks }) });
      const data = await res.json();
      if (data.success) { toast.success(data.message); fetchMlTickets(); fetchMlCounts(); fetchLeaveBalance(); }
      else toast.error(data.message);
    } catch { toast.error('Failed to process action'); }
  };

  const handleMlHRAction = async (ticketId, action, remarks) => {
    try {
      const res = await fetch(endpoints.managedLeaves.hrAction(ticketId), { method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify({ action, remarks }) });
      const data = await res.json();
      if (data.success) { toast.success(data.message); fetchMlTickets(); fetchMlCounts(); fetchLeaveBalance(); }
      else toast.error(data.message);
    } catch { toast.error('Failed to process action'); }
  };

  const handleMlAction = mlActiveTab === 'tagged' ? handleMlTaggedAction : handleMlHRAction;

  const handleCreateLeave = async (formData) => {
    setMlSubmitting(true);
    try {
      const res = await fetch(endpoints.managedLeaves.create, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify(formData) });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Leave ticket created');
        setMlView('list'); fetchMlTickets(); fetchMlCounts(); fetchLeaveBalance();
      } else toast.error(data.message || 'Failed to create leave ticket');
    } catch (err) { toast.error('Failed to create leave ticket'); }
    finally { setMlSubmitting(false); }
  };

  const openMlDetail = (ticket) => { setMlSelectedTicket(ticket); setMlView('detail'); };
  const backToMlList = () => { setMlView('list'); setMlSelectedTicket(null); fetchMlTickets(); fetchMlCounts(); fetchLeaveBalance(); };

  // ── Derived UI state ──────────────────────────────────────
  const isCorr = moduleTab === 'corrections';
  const hasDetail = isCorr ? !!selectedTicket : (mlView === 'create' || (mlView === 'detail' && !!mlSelectedTicket));
  const mlBadge = (mlCounts.my_open || 0) + (mlCounts.tagged_pending || 0) + (mlCounts.hr_pending || 0);

  const buildTabs = (c) => [
    { key: 'my', label: 'My requests', icon: Edit3, count: c.my_open },
    { key: 'tagged', label: 'Tagged to me', icon: Tag, count: c.tagged_pending },
    ...(isHR ? [{ key: 'hr', label: 'HR', icon: Shield, count: c.hr_pending }] : []),
  ];

  const changeModule = (m) => {
    setModuleTab(m);
    setSelectedTicket(null);
    setMlSelectedTicket(null);
    setMlView('list');
  };

  const monthLabel = filterMonth == null ? 'All months' : new Date(filterYear, filterMonth - 1).toLocaleString('en-US', { month: 'short', year: 'numeric' });

  const correctionHeader = (
    <div className="mt-3 space-y-2">
      <div className="relative">
        <Search className={`pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${T.faint}`} />
        <input type="text" value={ticketSearch} onChange={(e) => setTicketSearch(e.target.value)} placeholder="Search ticket number"
          className={`w-full rounded-lg py-2 pl-8 pr-8 text-xs ${T.input}`} />
        {ticketSearch && (
          <button type="button" onClick={() => setTicketSearch('')} className={`absolute right-2 top-1/2 -translate-y-1/2 p-0.5 ${T.faint}`} aria-label="Clear search">
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <div className={`flex flex-1 items-center justify-between rounded-lg px-1 py-0.5 ${T.soft}`}>
          <button type="button" disabled={filterMonth == null}
            onClick={() => {
              if (filterMonth == null) return;
              if (filterMonth === 1) { setFilterMonth(12); setFilterYear((y) => y - 1); } else setFilterMonth((m) => m - 1);
            }}
            className={`rounded-md p-1.5 disabled:pointer-events-none disabled:opacity-40 ${T.iconBtnPlain}`} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => { const now = new Date(); setFilterMonth(now.getMonth() + 1); setFilterYear(now.getFullYear()); }}
            className={`flex items-center gap-1.5 text-xs font-semibold ${T.text}`} title="Jump to current month">
            <CalendarDays className={`h-3.5 w-3.5 ${T.accent}`} /> {monthLabel}
          </button>
          <button type="button" disabled={filterMonth == null}
            onClick={() => {
              if (filterMonth == null) return;
              if (filterMonth === 12) { setFilterMonth(1); setFilterYear((y) => y + 1); } else setFilterMonth((m) => m + 1);
            }}
            className={`rounded-md p-1.5 disabled:pointer-events-none disabled:opacity-40 ${T.iconBtnPlain}`} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <button type="button" onClick={() => setFilterMonth(null)}
          className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${filterMonth == null ? T.chipActive : T.ghost}`}>
          All
        </button>
        <button onClick={() => { fetchTickets(); fetchCounts(); }} className={`rounded-lg p-2 transition-colors ${T.ghost}`} aria-label="Refresh">
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  const leaveHeader = (
    <div className="mt-3 space-y-3">
      <LeaveBalanceCards balance={leaveBalance} compact />
      <div className="flex gap-2">
        <button onClick={() => { setMlSelectedTicket(null); setMlView('create'); }}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${T.accentSolid}`}>
          <Plus className="h-3.5 w-3.5" /> New leave request
        </button>
        <button onClick={() => { fetchMlTickets(); fetchMlCounts(); fetchLeaveBalance(); }} className={`rounded-lg p-2 transition-colors ${T.ghost}`} aria-label="Refresh">
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  const renderCorrectionRow = (t) => (
    <li key={t.id}>
      <button onClick={() => openDetail(t)} className={rowShell(T, selectedTicket?.id === t.id)}>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm font-semibold tabular-nums ${T.title}`}>{t.ticket_number}</span>
          <StatusBadge status={t.overall_status} t={theme} />
        </div>
        <div className={`mt-1 flex items-center gap-2 text-xs ${T.muted}`}>
          {activeTab !== 'my' && (<><Avatar name={t.employee_name} size="sm" T={T} /><span className={`font-medium ${T.text}`}>{t.employee_name}</span></>)}
          <span>{parseDate(t.attendance_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </div>
        <p className={`mt-1.5 truncate text-xs tabular-nums ${T.okText}`}>{correctionSummary(t)}</p>
        <p className={`mt-1 text-[11px] ${T.faint}`}>Reviewer {t.tagged_employee_name} ({t.tagged_status}) • HR {t.hr_status}</p>
      </button>
    </li>
  );

  const renderLeaveRow = (t) => (
    <li key={t.id}>
      <button onClick={() => openMlDetail(t)} className={rowShell(T, mlView === 'detail' && mlSelectedTicket?.id === t.id)}>
        <div className="flex items-center justify-between gap-2">
          <span className={`text-sm font-semibold tabular-nums ${T.title}`}>{t.ticket_number}</span>
          <StatusBadge status={t.overall_status} t={theme} />
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <LeaveTypeBadge type={t.leave_type} t={theme} />
          <span className={`text-xs font-medium tabular-nums ${T.text}`}>
            {shortDate(t.start_date)}{t.start_date !== t.end_date && ` – ${shortDate(t.end_date)}`}
          </span>
          <span className={`text-xs ${T.muted}`}>{t.total_days} day{t.total_days > 1 ? 's' : ''}</span>
        </div>
        <p className={`mt-1.5 flex items-center gap-2 text-xs ${T.muted}`}>
          {mlActiveTab !== 'my' && (<><Avatar name={t.employee_name} size="sm" T={T} /><span className={`font-medium ${T.text}`}>{t.employee_name}</span></>)}
          <span>{t.leave_scenario === 'mark_absent_as_leave' ? 'Mark absent' : 'Advance leave'}</span>
        </p>
        <p className={`mt-1 text-[11px] ${T.faint}`}>Reviewer {t.tagged_employee_name} ({t.tagged_status}) • HR {t.hr_status}</p>
      </button>
    </li>
  );

  const emptyDetail = (
    <div className="flex flex-1 items-center justify-center">
      <EmptyState T={T} icon={isCorr ? FileText : CalendarDays}
        title={isCorr ? 'Select a ticket' : 'Select a request'}
        message={isCorr ? 'Pick a correction from the queue to see what changed, who has reviewed it, and what happens next.'
          : 'Pick a leave request from the queue, or start a new one.'}
        action={!isCorr && (
          <button onClick={() => setMlView('create')} className={`mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${T.accentSolid}`}>
            <Plus className="h-4 w-4" /> New leave request
          </button>
        )} />
    </div>
  );

  return (
    <>
      <div className={`flex h-screen ${T.page}`}>
        {renderSidebar()}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <DashboardHeader
            title={isCorr ? 'Attendance Corrections' : 'Managed Leave'}
            subtitle={isCorr ? 'Review and manage attendance correction requests' : 'Manage leave requests and balances'}
          />
          <RoleBasedNav role={role} />

          {/* Module switch */}
          <div className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6 ${T.line} ${T.surface}`}>
            <div className={`inline-flex rounded-xl p-1 ${T.segWrap}`}>
              {[
                { key: 'corrections', label: 'Attendance corrections', icon: FileText },
                { key: 'managed_leave', label: 'Managed leave', icon: CalendarDays },
              ].map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => changeModule(key)}
                  className={`relative flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition-all ${moduleTab === key ? T.segActive : T.segIdle}`}>
                  <Icon className="h-4 w-4" /> {label}
                  {key === 'managed_leave' && mlBadge > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none text-white">{mlBadge}</span>
                  )}
                </button>
              ))}
            </div>
            {/* <button onClick={toggle} title="Toggle theme" aria-label="Toggle theme"
              className={`rounded-lg p-2 transition-colors ${T.ghost}`}>
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button> */}
          </div>

          {/* Master / detail */}
          <div className="flex min-h-0 flex-1">
            {isCorr ? (
              <QueuePane T={T} tabs={buildTabs(counts)} activeTab={activeTab}
                onTab={(k) => { setActiveTab(k); setStatusFilter('all'); setSelectedTicket(null); }}
                statusFilter={statusFilter} onStatus={setStatusFilter}
                header={correctionHeader} loading={loading} items={tickets} renderRow={renderCorrectionRow}
                className={hasDetail ? 'hidden lg:flex' : 'flex'}
                empty={
                  <EmptyState icon={Inbox} title="No correction tickets" T={T}
                    message={debouncedTicketSearch
                      ? `No tickets match "${debouncedTicketSearch}". Try another ticket number.`
                      : filterMonth != null
                        ? `Nothing for ${new Date(filterYear, filterMonth - 1).toLocaleString('en-US', { month: 'long', year: 'numeric' })}. Try another month or All.`
                        : activeTab === 'my' ? "You haven't submitted any correction requests yet."
                        : activeTab === 'tagged' ? 'No correction requests are tagged to you.'
                        : 'No correction tickets to review.'} />
                } />
            ) : (
              <QueuePane T={T} tabs={buildTabs(mlCounts)} activeTab={mlActiveTab}
                onTab={(k) => { setMlActiveTab(k); setMlStatusFilter('all'); setMlSelectedTicket(null); setMlView('list'); }}
                statusFilter={mlStatusFilter} onStatus={setMlStatusFilter}
                header={leaveHeader} loading={mlLoading} items={mlTickets} renderRow={renderLeaveRow}
                className={hasDetail ? 'hidden lg:flex' : 'flex'}
                empty={
                  <EmptyState icon={CalendarDays} title="No leave requests" T={T}
                    message={mlActiveTab === 'my' ? "You haven't submitted any leave requests yet."
                      : mlActiveTab === 'tagged' ? 'No leave requests are tagged to you.'
                      : 'No leave requests to review.'} />
                } />
            )}

            <main className={`min-w-0 flex-1 flex-col ${T.page} ${hasDetail ? 'flex' : 'hidden lg:flex'}`}>
              {isCorr
                ? (selectedTicket ? (
                    <TicketDetailView ticket={selectedTicket} onBack={backToList} onAction={handleAction}
                      userRole={role} currentEmployeeId={currentEmployeeId} onOpenFiles={() => setIsFileSliderOpen(true)} />
                  ) : emptyDetail)
                : mlView === 'create' ? (
                    <CreateLeaveTicketForm onSubmit={handleCreateLeave} onCancel={() => setMlView('list')} submitting={mlSubmitting} balance={leaveBalance} />
                  ) : mlView === 'detail' && mlSelectedTicket ? (
                    <LeaveTicketDetailView ticket={mlSelectedTicket} onBack={backToMlList} onAction={handleMlAction}
                      userRole={role} currentEmployeeId={currentEmployeeId} />
                  ) : emptyDetail}
            </main>
          </div>
        </div>
      </div>
      <FileSliderPanel isOpen={isFileSliderOpen} onClose={() => setIsFileSliderOpen(false)} ticket={selectedTicket} T={T} />
    </>
  );
};

export default AttendanceCorrectionPage;