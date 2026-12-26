import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { endpoints, getAuthHeaders, getCurrentEmployeeId } from '../config/api';
import PagePreloader from './PagePreloader';
import { DashboardHeader } from './DashboardComponents'; // ⚠ PATH — fix if needed
import { useTheme, tokens } from '../utils/theme';
import {
  FileText, Plus, Search, Edit3, Trash2, X, Users, Building,
  CheckCircle, AlertTriangle, RefreshCw, Calendar, Megaphone, Shield, Star, Info,
} from 'lucide-react';

// ─── Page-level classes on top of theme.js tokens ────────────
const pageExt = {
  light: {
    shell: 'bg-white border border-[#DCE7F3] shadow-[0_1px_3px_rgba(16,36,60,0.06)]',
    pane: 'bg-white',
    work: 'bg-[#EFF4FA]',
    sheet: 'bg-white border border-[#DCE7F3] shadow-[0_1px_3px_rgba(16,36,60,0.06)]',
    line: 'border-[#DCE7F3]',
    rowHover: 'hover:bg-[#F3F8FE]',
    rowActive: 'bg-[#EAF4FF] border-l-[#1670C9]',
    accent: 'text-[#1670C9]',
    accentSolid: 'bg-[#1670C9] text-white hover:bg-[#115FAC]',
    accentSoft: 'bg-[#EAF4FF] text-[#0F5FAE]',
    input: 'bg-white border border-[#CBDAEA] text-[#10243C] placeholder:text-[#5D718A] outline-none focus:border-[#1670C9] focus:ring-2 focus:ring-[#1670C9]/20',
    ghost: 'bg-white border border-[#CBDAEA] text-[#334960] hover:bg-[#F3F8FE]',
    danger: 'bg-white border border-rose-200 text-rose-700 hover:bg-rose-50',
  },
  dark: {
    shell: 'bg-[#11151D] border border-white/[0.08]',
    pane: 'bg-[#11151D]',
    work: 'bg-[#0A0D13]',
    sheet: 'bg-[#11151D] border border-white/[0.08]',
    line: 'border-white/[0.08]',
    rowHover: 'hover:bg-white/[0.04]',
    rowActive: 'bg-sky-400/10 border-l-sky-400',
    accent: 'text-sky-400',
    accentSolid: 'bg-sky-400 text-slate-950 hover:bg-sky-300',
    accentSoft: 'bg-sky-400/10 text-sky-300',
    input: 'bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20',
    ghost: 'bg-white/[0.03] border border-white/10 text-slate-200 hover:bg-white/[0.07]',
    danger: 'border border-rose-400/30 text-rose-300 hover:bg-rose-400/10',
  },
};

// ─── Badges ──────────────────────────────────────────────────
const BADGE_TONES = {
  slate: ['bg-slate-100 text-slate-700', 'bg-white/5 text-slate-300'],
  blue: ['bg-blue-50 text-blue-700', 'bg-sky-400/10 text-sky-300'],
  purple: ['bg-violet-50 text-violet-700', 'bg-violet-400/10 text-violet-300'],
  orange: ['bg-orange-50 text-orange-700', 'bg-orange-400/10 text-orange-300'],
  green: ['bg-emerald-50 text-emerald-700', 'bg-emerald-400/10 text-emerald-300'],
  pink: ['bg-pink-50 text-pink-700', 'bg-pink-400/10 text-pink-300'],
  red: ['bg-rose-50 text-rose-700', 'bg-rose-400/10 text-rose-300'],
};

const CATEGORY_TONES = {
  general: 'slate', policy: 'blue', announcement: 'purple', warning: 'orange',
  appreciation: 'green', event: 'pink', other: 'slate',
};

const PRIORITY_TONES = { low: 'slate', medium: 'blue', high: 'orange', urgent: 'red' };

const CATEGORY_ICONS = {
  general: Info,
  policy: Shield,
  announcement: Megaphone,
  warning: AlertTriangle,
  appreciation: Star,
  event: Calendar,
  other: FileText,
};

const Badge = ({ tone, dark, children }) => (
  <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium capitalize ${BADGE_TONES[tone || 'slate'][dark ? 1 : 0]}`}>
    {children}
  </span>
);

const CategoryBadge = ({ category, dark }) => (
  <Badge tone={CATEGORY_TONES[category]} dark={dark}>{category || 'general'}</Badge>
);

const PriorityBadge = ({ priority, dark }) => (
  <Badge tone={PRIORITY_TONES[priority || 'medium']} dark={dark}>
    {priority === 'urgent' && <AlertTriangle className="h-3 w-3" />}
    {priority || 'medium'}
  </Badge>
);

const fmtDate = (d) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// ══════════════════════════════════════════════════════════════
// MEMO READING PANE
// ══════════════════════════════════════════════════════════════
const MemoDetailView = ({ memo, onBack, isHR, onEdit, onDelete, T, dark }) => {
  if (!memo) return null;
  const Icon = CATEGORY_ICONS[memo.category] || FileText;
  const target = memo.target_type === 'department' ? memo.target_department : 'All Employees';
  const facts = [
    memo.effective_date && { label: 'Effective date', value: fmtDate(memo.effective_date) },
    memo.expiry_date && { label: 'Expiry date', value: fmtDate(memo.expiry_date) },
    { label: 'Target', value: target },
    { label: 'Status', value: memo.is_active ? 'Active' : 'Archived' },
  ].filter(Boolean);

  return (
    <>
      <header className={`flex items-center gap-3 border-b px-5 py-3 sm:px-7 ${T.line}`}>
        <span className={`rounded-lg p-2 ${T.accentSoft}`}><Icon className="h-4 w-4" /></span>
        <span className={`mr-auto text-sm font-semibold tabular-nums ${T.muted}`}>{memo.memo_number}</span>
        <button autoFocus onClick={onBack} aria-label="Close memo" className={`rounded-lg p-2 ${T.ghost}`}>
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7">
        <div className="flex flex-wrap gap-2">
          <CategoryBadge category={memo.category} dark={dark} />
          <PriorityBadge priority={memo.priority} dark={dark} />
        </div>
        <h2 className={`mt-3 break-words text-2xl ${T.title}`}>{memo.title}</h2>
        <p className={`mt-1.5 text-sm ${T.muted}`}>By {memo.created_by_name} &bull; {fmtDate(memo.created_at)}</p>

        <dl className={`mt-5 grid grid-cols-2 gap-4 rounded-xl p-4 ${T.work}`}>
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className={`text-xs ${T.muted}`}>{label}</dt>
              <dd className={`mt-0.5 text-sm font-semibold ${T.title}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <div className={`mt-6 whitespace-pre-wrap break-words text-[15px] leading-7 ${T.text}`}>{memo.content}</div>
      </div>

      {isHR && (
        <footer className={`flex justify-between gap-2 border-t px-5 py-4 sm:px-7 ${T.line}`}>
          <button onClick={() => onDelete(memo.id)} className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold ${T.danger}`}>
            <Trash2 className="h-4 w-4" /> Delete
          </button>
          <button onClick={() => onEdit(memo)} className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold ${T.accentSolid}`}>
            <Edit3 className="h-4 w-4" /> Edit memo
          </button>
        </footer>
      )}
    </>
  );
};

// ══════════════════════════════════════════════════════════════
// CREATE / EDIT MEMO FORM
// ══════════════════════════════════════════════════════════════
const MemoForm = ({ memo, onSubmit, onCancel, departments, T }) => {
  const [form, setForm] = useState({
    title: memo?.title || '',
    content: memo?.content || '',
    category: memo?.category || 'general',
    priority: memo?.priority || 'medium',
    target_type: memo?.target_type || 'all',
    target_department: memo?.target_department || '',
    effective_date: memo?.effective_date ? memo.effective_date.split('T')[0] : '',
    expiry_date: memo?.expiry_date ? memo.expiry_date.split('T')[0] : '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error('Title and content are required');
      return;
    }
    if (form.target_type === 'department' && !form.target_department) {
      toast.error('Please select a department');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(form);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = `w-full rounded-lg px-3 py-2 text-sm ${T.input}`;
  const labelClass = `mb-1.5 block text-xs font-semibold ${T.title}`;

  return (
    <>
      <header className={`flex items-center justify-between gap-3 border-b px-5 py-3 sm:px-7 ${T.line}`}>
        <h2 className={`text-lg ${T.title}`}>{memo ? 'Edit Memo' : 'Create New Memo'}</h2>
        <button type="button" onClick={onCancel} aria-label="Close form" className={`rounded-lg p-2 ${T.ghost}`}>
          <X className="h-4 w-4" />
        </button>
      </header>

      <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-7">
        {/* Title */}
        <div>
          <label className={labelClass}>Title *</label>
          <input name="title" value={form.title} onChange={handleChange} className={inputClass} placeholder="Memo title" />
        </div>

        {/* Content */}
        <div>
          <label className={labelClass}>Content *</label>
          <textarea name="content" value={form.content} onChange={handleChange} rows={8} className={inputClass} placeholder="Write your memo here..." />
        </div>

        {/* Row: Category + Priority */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Category</label>
            <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
              <option value="general">General</option>
              <option value="policy">Policy</option>
              <option value="announcement">Announcement</option>
              <option value="warning">Warning</option>
              <option value="appreciation">Appreciation</option>
              <option value="event">Event</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange} className={inputClass}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>

        {/* Target */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Target Audience</label>
            <select name="target_type" value={form.target_type} onChange={handleChange} className={inputClass}>
              <option value="all">All Employees</option>
              <option value="department">Specific Department</option>
            </select>
          </div>
          {form.target_type === 'department' && (
            <div>
              <label className={labelClass}>Department *</label>
              <select name="target_department" value={form.target_department} onChange={handleChange} className={inputClass}>
                <option value="">Select Department</option>
                {departments.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
          )}
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Effective Date</label>
            <input type="date" name="effective_date" value={form.effective_date} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Expiry Date</label>
            <input type="date" name="expiry_date" value={form.expiry_date} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        </div>

        {/* Submit */}
        <div className={`flex justify-end gap-2 border-t px-5 py-4 sm:px-7 ${T.line}`}>
          <button type="submit" disabled={submitting} className={`order-2 flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-50 ${T.accentSolid}`}>
            {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
            {memo ? 'Update Memo' : 'Create Memo'}
          </button>
          <button type="button" onClick={onCancel} className={`rounded-lg px-5 py-2.5 text-sm font-semibold ${T.ghost}`}>
            Cancel
          </button>
        </div>
      </form>
    </>
  );
};

// ══════════════════════════════════════════════════════════════
// MAIN MEMO PAGE
// ══════════════════════════════════════════════════════════════
const MemosPage = () => {
  const { user, role } = useAuth();
  const isHR = role === 'hr' || role === 'admin';
  const employeeId = getCurrentEmployeeId();
  const { theme, isDark } = useTheme();
  const T = { ...tokens[theme], ...pageExt[theme] };

  const [view, setView] = useState('list');       // list | detail | create | edit
  const [memos, setMemos] = useState([]);
  const [selectedMemo, setSelectedMemo] = useState(null);
  const [editMemo, setEditMemo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [targetFilter, setTargetFilter] = useState('all');

  // ─── Fetch memos ──────────────────────────────────────────
  const fetchMemos = useCallback(async () => {
    setLoading(true);
    try {
      const url = isHR ? endpoints.memos.getAll : endpoints.memos.getByEmployee(employeeId);
      const res = await fetch(url, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setMemos(data.data || []);
    } catch (err) {
      console.error('Failed to fetch memos:', err);
      toast.error('Failed to load memos');
    } finally {
      setLoading(false);
    }
  }, [isHR, employeeId]);

  const fetchDepartments = useCallback(async () => {
    try {
      const res = await fetch(endpoints.memos.departments, { headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success) setDepartments(data.data || []);
    } catch (err) {
      console.error('Failed to fetch departments:', err);
    }
  }, []);

  useEffect(() => { fetchMemos(); fetchDepartments(); }, [fetchMemos, fetchDepartments]);

  // ─── CRUD handlers ────────────────────────────────────────
  const handleCreate = async (form) => {
    try {
      const res = await fetch(endpoints.memos.create, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Memo created successfully');
        setView('list');
        fetchMemos();
      } else {
        toast.error(data.message || 'Failed to create memo');
      }
    } catch (err) {
      toast.error('Failed to create memo');
    }
  };

  const handleUpdate = async (form) => {
    try {
      const res = await fetch(endpoints.memos.update(editMemo.id), {
        method: 'PUT',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Memo updated');
        setView('list');
        setEditMemo(null);
        fetchMemos();
      } else {
        toast.error(data.message || 'Failed to update memo');
      }
    } catch (err) {
      toast.error('Failed to update memo');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this memo?')) return;
    try {
      const res = await fetch(endpoints.memos.delete(id), {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Memo deleted');
        setView('list');
        fetchMemos();
      } else {
        toast.error(data.message || 'Failed to delete memo');
      }
    } catch (err) {
      toast.error('Failed to delete memo');
    }
  };

  const openEdit = (memo) => {
    setEditMemo(memo);
    setView('edit');
  };

  // ─── Filtering ─────────────────────────────────────────────
  const filtered = memos.filter(m => {
    if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
    if (targetFilter === 'all-employees' && m.target_type !== 'all') return false;
    if (targetFilter === 'department' && m.target_type !== 'department') return false;
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      return (
        (m.title || '').toLowerCase().includes(s) ||
        (m.content || '').toLowerCase().includes(s) ||
        (m.memo_number || '').toLowerCase().includes(s) ||
        (m.target_department || '').toLowerCase().includes(s)
      );
    }
    return true;
  });

  // ─── Stats ─────────────────────────────────────────────────
  const stats = {
    total: memos.length,
    active: memos.filter(m => m.is_active).length,
    urgent: memos.filter(m => m.priority === 'urgent' || m.priority === 'high').length,
    departments: new Set(memos.filter(m => m.target_type === 'department').map(m => m.target_department)).size,
  };

  // Escape closes the reading panel (not the form, so typing is never lost)
  useEffect(() => {
    if (view !== 'detail') return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { setSelectedMemo(null); setView('list'); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [view]);

  // ─── Render ────────────────────────────────────────────────
  if (loading && view === 'list') return <PagePreloader />;

  const isFormOpen = isHR && (view === 'create' || (view === 'edit' && !!editMemo));
  const isPanelOpen = isFormOpen || (view === 'detail' && !!selectedMemo);
  const closeDetail = () => { setSelectedMemo(null); setView('list'); };
  const openDetail = (memo) => { setSelectedMemo(memo); setView('detail'); };
  const isFiltered = !!searchTerm || categoryFilter !== 'all' || targetFilter !== 'all';

  const categories = ['all', ...Object.keys(CATEGORY_TONES)].map((key) => ({
    key,
    label: key === 'all' ? 'All memos' : key,
    Icon: key === 'all' ? FileText : CATEGORY_ICONS[key],
    count: key === 'all' ? memos.length : memos.filter((m) => m.category === key).length,
  }));
  const summary = [
    { label: 'Active', value: stats.active },
    { label: 'High / Urgent', value: stats.urgent },
    { label: 'Departments targeted', value: stats.departments },
  ];
  // Shared column template for the list header and rows
  const columns = 'md:grid md:grid-cols-[minmax(0,1fr)_8rem_9rem_6.5rem] md:items-center md:gap-4';
  return (
    <div className="w-full ">
          {/* ── Detail View ─────────────── */}
          {view === 'detail' && selectedMemo && (
            <MemoDetailView
              memo={selectedMemo}
              onBack={() => { setSelectedMemo(null); setView('list'); }}
              isHR={isHR}
              onEdit={openEdit}
              onDelete={handleDelete}
            />
          )}

          {/* ── Create Form ─────────────── */}
          {view === 'create' && isHR && (
            <MemoForm
              onSubmit={handleCreate}
              onCancel={() => setView('list')}
              departments={departments}
            />
          )}

  return (
    <div className={`w-full space-y-5 p-4 sm:p-6 ${T.text}`}>
      <DashboardHeader
        title="Memos"
        subtitle={isHR ? 'Manage company-wide and department memos' : 'View company memos relevant to you'}
      />

      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* ── Left rail ─────────────── */}
        <aside className="space-y-4 lg:w-60 lg:flex-shrink-0">
          {isHR && (
            <button onClick={() => setView('create')}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${T.accentSolid}`}>
              <Plus className="h-4 w-4" /> New Memo
            </button>
          )}

          <nav aria-label="Categories" className={`flex gap-1 overflow-x-auto rounded-2xl p-2 lg:flex-col ${T.shell}`}>
            {categories.map(({ key, label, Icon, count }) => {
              const active = categoryFilter === key;
              return (
                <button key={key} onClick={() => setCategoryFilter(key)} aria-pressed={active}
                  className={`flex flex-shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium capitalize ${active ? T.accentSoft : T.rowHover}`}>
                  <Icon className="h-4 w-4" />
                  <span className="whitespace-nowrap">{label}</span>
                  <span className={`ml-auto pl-2 text-xs tabular-nums ${active ? '' : T.faint}`}>{count}</span>
                </button>
              );
            })}
          </nav>

          <dl className={`hidden rounded-2xl px-5 py-2 lg:block ${T.shell}`}>
            {summary.map(({ label, value }) => (
              <div key={label} className={`flex items-center justify-between border-b py-3 last:border-b-0 ${T.line}`}>
                <dt className={`text-xs ${T.muted}`}>{label}</dt>
                <dd className={`text-lg tabular-nums ${T.title}`}>{value}</dd>
              </div>
            ))}
          </dl>
        </aside>

        {/* ── Memo list ─────────────── */}
        <section className={`min-w-0 flex-1 overflow-hidden rounded-2xl ${T.shell}`}>
          <div className={`flex flex-wrap items-center gap-2 border-b p-4 ${T.line}`}>
            <div className="relative min-w-[12rem] flex-1">
              <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.faint}`} />
              <input type="search" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search memos..." aria-label="Search memos"
                className={`w-full rounded-lg py-2 pl-9 pr-3 text-sm ${T.input}`} />
            </div>
            <select value={targetFilter} onChange={e => setTargetFilter(e.target.value)} aria-label="Target"
              className={`rounded-lg px-3 py-2 text-sm ${T.input}`}>
              <option value="all">All Targets</option>
              <option value="all-employees">All Employees</option>
              <option value="department">Department Only</option>
            </select>
            <button onClick={fetchMemos} title="Refresh" aria-label="Refresh" className={`rounded-lg p-2.5 ${T.ghost}`}>
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          {filtered.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <span className={`mb-4 inline-flex rounded-full p-4 ${T.accentSoft}`}><Megaphone className="h-7 w-7" /></span>
              <h3 className={`text-sm ${T.title}`}>No memos found</h3>
              <p className={`mt-1 text-sm ${T.muted}`}>
                {isFiltered && memos.length > 0 ? 'Try changing your search or filters.'
                  : isHR ? 'Create a new memo to get started' : 'No memos are available for you right now'}
              </p>
            </div>
          ) : (
            <>
              <div className={`hidden border-b px-5 py-2.5 text-xs font-semibold md:flex ${T.line} ${T.work} ${T.muted}`}>
                <div className={`flex-1 ${columns}`}>
                  <span>Memo</span><span>Priority</span><span>Audience</span><span>Date</span>
                </div>
                {isHR && <span className="w-20 flex-shrink-0 text-right">Actions</span>}
              </div>
              <ul>
                {filtered.map(memo => {
                  const Icon = CATEGORY_ICONS[memo.category] || FileText;
                  return (
                    <li key={memo.id} className={`flex items-center border-b px-5 last:border-b-0 ${T.line} ${T.rowHover}`}>
                      <button type="button" onClick={() => openDetail(memo)} className={`min-w-0 flex-1 py-4 text-left ${columns}`}>
                        <span className="flex min-w-0 items-start gap-3">
                          <span className={`mt-0.5 flex-shrink-0 rounded-lg p-2 ${T.accentSoft}`}><Icon className="h-4 w-4" /></span>
                          <span className="min-w-0">
                            <span className={`block truncate text-sm ${T.title}`}>{memo.title}</span>
                            <span className={`block truncate text-xs ${T.muted}`}>{memo.content}</span>
                            <span className="mt-1.5 flex items-center gap-2">
                              <span className={`whitespace-nowrap text-xs tabular-nums ${T.faint}`}>{memo.memo_number}</span>
                              <CategoryBadge category={memo.category} dark={isDark} />
                            </span>
                          </span>
                        </span>
                        {/* Columns on desktop, one wrapping line on mobile */}
                        <span className="mt-2 flex flex-wrap items-center gap-3 pl-11 md:contents">
                          <span><PriorityBadge priority={memo.priority} dark={isDark} /></span>
                          <span className={`flex min-w-0 items-center gap-1.5 text-xs ${T.muted}`}>
                            {memo.target_type === 'department'
                              ? <><Building className="h-3.5 w-3.5 flex-shrink-0" /><span className="truncate">{memo.target_department}</span></>
                              : <><Users className="h-3.5 w-3.5 flex-shrink-0" /> All</>}
                          </span>
                          <span className={`text-xs ${T.muted}`}>{fmtDate(memo.created_at)}</span>
                        </span>
                      </button>
                      {isHR && (
                        <div className="flex w-20 flex-shrink-0 justify-end gap-1">
                          <button onClick={() => openEdit(memo)} title="Edit" aria-label={`Edit ${memo.title}`} className={`rounded-lg p-2 ${T.ghost}`}>
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => handleDelete(memo.id)} title="Delete" aria-label={`Delete ${memo.title}`} className={`rounded-lg p-2 ${T.danger}`}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className={`border-t px-5 py-3 text-xs ${T.line} ${T.muted}`}>
                Showing {filtered.length} of {memos.length} memo{memos.length === 1 ? '' : 's'}
              </p>
            </>
          )}
        </section>
      </div>

      {/* ── Slide-in panel: read / create / edit ── */}
      {isPanelOpen && (
        <div className="fixed inset-0 z-[60] !mt-0 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40" onClick={isFormOpen ? undefined : closeDetail} />
          <div role="dialog" aria-modal="true" className={`relative flex h-full w-full max-w-xl flex-col shadow-2xl ${T.pane} ${T.text}`}>
            {view === 'detail' && selectedMemo && (
              <MemoDetailView memo={selectedMemo} onBack={closeDetail} isHR={isHR}
                onEdit={openEdit} onDelete={handleDelete} T={T} dark={isDark} />
            )}
            {view === 'create' && isHR && (
              <MemoForm onSubmit={handleCreate} onCancel={() => setView('list')} departments={departments} T={T} />
            )}
            {view === 'edit' && isHR && editMemo && (
              <MemoForm key={editMemo.id} memo={editMemo} onSubmit={handleUpdate}
                onCancel={() => { setEditMemo(null); setView('list'); }} departments={departments} T={T} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MemosPage;