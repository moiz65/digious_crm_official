import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { endpoints, getAuthHeaders } from '../config/api';
import { useTheme, tokens } from '../utils/theme';
import {
  X,
  Edit3,
  Clock,
  User,
  Search,
  CheckCircle,
  AlertCircle,
  Send,
  ArrowRight,
  Loader2,
} from 'lucide-react';

const pageExt = {
  light: {
    line: 'border-[#DCE7F3]',
    soft: 'bg-[#F5F9FE]',
    hover: 'hover:bg-[#EAF4FF]',
    input: 'bg-white border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 focus:border-[#1670C9] focus:ring-[#1670C9]/20',
    avatar: 'bg-[#E8F1FB] text-[#1670C9]',
    summary: 'bg-[#EAF4FF] border-[#BFDFFF]',
    picked: 'bg-emerald-50 border-emerald-200',
    dropdown: 'bg-white border-[#DCE7F3]',
  },
  dark: {
    line: 'border-white/[0.08]',
    soft: 'bg-white/[0.03]',
    hover: 'hover:bg-white/[0.06]',
    input: 'bg-[#11151D] border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20',
    avatar: 'bg-sky-400/10 text-sky-300',
    summary: 'bg-sky-400/10 border-sky-400/25',
    picked: 'bg-emerald-400/10 border-emerald-400/25',
    dropdown: 'bg-[#161B25] border-white/10',
  },
};

const STATUS_OPTIONS = ['Present', 'Late', 'Absent', 'On Leave', 'Half Day', 'Paid Leave'];

const STATUS_TONES = { Present: 'emerald', Late: 'amber', Absent: 'rose' };

const parseDate = (dateStr) => {
  if (typeof dateStr === 'string' && dateStr.includes('-')) {
    // Strip the time portion (e.g. 'T19:00:00.000Z') before splitting
    const [year, month, day] = dateStr.split('T')[0].split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(dateStr);
};

// Produces a clean 'YYYY-MM-DD' string from an attendance_date that may
// arrive as a full ISO timestamp ('2026-03-25T19:00:00.000Z' on UTC+5).
const normAttendanceDate = (dateStr) => {
  if (!dateStr) return dateStr;
  if (typeof dateStr === 'string' && dateStr.includes('-')) {
    return dateStr.split('T')[0]; // keep only the local-date portion
  }
  const d = new Date(dateStr);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

// The time input can return 'HH:MM' while the record has 'HH:MM:SS'
const normTime = (value) => (value && value.length === 5 ? `${value}:00` : value || '');

// ─── Correction Modal ─────────────────────────────────────────
// Shown when employee clicks "Correct" on an attendance row
const AttendanceCorrectionModal = ({ isOpen, onClose, record, onSubmitted }) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const t = tokens[theme];
  const ui = pageExt[theme];

  // Corrected values
  const [correctedCheckIn, setCorrectedCheckIn] = useState('');
  const [correctedCheckOut, setCorrectedCheckOut] = useState('');
  const [correctedStatus, setCorrectedStatus] = useState('');
  const [reason, setReason] = useState('');

  // Tag person
  const [employees, setEmployees] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedTagPerson, setSelectedTagPerson] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Start fresh each time the popup opens
  useEffect(() => {
    if (isOpen && record) {
      setCorrectedCheckIn(record.check_in_time || '');
      setCorrectedCheckOut(record.check_out_time || '');
      setCorrectedStatus(record.status || '');
      setReason('');
      setSelectedTagPerson(null);
      setEmployeeSearch('');
      setShowDropdown(false);
    }
  }, [isOpen, record]);

  // Fetch employee list for tagging
  useEffect(() => {
    if (!isOpen) return;
    const fetchEmployees = async () => {
      try {
        const res = await fetch(endpoints.employees.base, { headers: getAuthHeaders() });
        const data = await res.json();
        if (data.success || Array.isArray(data)) {
          const list = Array.isArray(data) ? data : (data.data || data.employees || []);
          // Filter out the current user; only Active employees for tagging
          const currentEmpId = user?.employeeId || user?.employee_id || user?.id;
          setEmployees(
            list.filter((e) => {
              const status = String(e.status || 'Active').toLowerCase();
              return e.id !== currentEmpId && status === 'active';
            }),
          );
        }
      } catch (err) {
        console.error('Failed to fetch employees:', err);
      }
    };
    fetchEmployees();
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !record) return null;

  const query = employeeSearch.toLowerCase();
  const filteredEmployees = employees.filter((e) =>
    [e.name, e.email, e.department].some((v) => String(v || '').toLowerCase().includes(query)),
  );

  const changes = [
    { field: 'Check In', from: record.check_in_time, to: correctedCheckIn, changed: normTime(correctedCheckIn) !== normTime(record.check_in_time) },
    { field: 'Check Out', from: record.check_out_time, to: correctedCheckOut, changed: normTime(correctedCheckOut) !== normTime(record.check_out_time) },
    { field: 'Status', from: record.status, to: correctedStatus, changed: correctedStatus !== (record.status || '') },
  ];
  const [checkInChange, checkOutChange, statusChange] = changes.map((c) => c.changed);
  const changed = changes.filter((c) => c.changed);

  // Keep the record's own status selectable even if it is not in the list
  const statusOptions =
    record.status && !STATUS_OPTIONS.includes(record.status) ? [record.status, ...STATUS_OPTIONS] : STATUS_OPTIONS;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (!reason.trim()) {
      toast.error('Please provide a reason for the correction');
      return;
    }
    if (!selectedTagPerson) {
      toast.error('Please tag a person for approval');
      return;
    }
    if (changed.length === 0) {
      toast.error('No changes detected. Please modify at least one field.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        attendance_id: record.id || null,
        attendance_date: normAttendanceDate(record.attendance_date),
        original_check_in: record.check_in_time || null,
        original_check_out: record.check_out_time || null,
        original_status: record.status || null,
        original_working_minutes: record.net_working_time_minutes || null,
        original_break_minutes: record.total_break_duration_minutes || null,
        original_late_minutes: record.late_by_minutes || null,
        original_overtime_minutes: record.overtime_minutes || null,
        corrected_check_in: checkInChange ? correctedCheckIn : null,
        corrected_check_out: checkOutChange ? correctedCheckOut : null,
        corrected_status: statusChange ? correctedStatus : null,
        reason: reason.trim(),
        tagged_employee_id: selectedTagPerson.id,
        tagged_employee_name: selectedTagPerson.name,
        tagged_employee_email: selectedTagPerson.email,
      };

      const res = await fetch(endpoints.attendanceCorrections.create, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        toast.success(`Correction ticket ${data.data.ticket_number} created!`);
        onSubmitted && onSubmitted();
        onClose();
      } else {
        toast.error(data.message || 'Failed to create correction ticket');
      }
    } catch (err) {
      console.error('Error creating correction:', err);
      toast.error('Failed to create correction ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const minutes = record.net_working_time_minutes;
  const current = [
    { label: 'Check In', value: record.check_in_time },
    { label: 'Check Out', value: record.check_out_time },
    { label: 'Status', value: record.status, tone: t.tones[STATUS_TONES[record.status]] },
    { label: 'Working Hours', value: minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : null },
  ];

  const inputClass = `h-11 w-full min-w-0 rounded-xl border px-3 text-sm outline-none focus:ring-2 ${ui.input}`;
  const labelClass = `mb-1.5 flex items-center gap-1.5 text-sm font-semibold ${t.text}`;
  const headingClass = `text-[11px] font-semibold uppercase tracking-wider ${t.muted}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Correct attendance"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className={`flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl ${t.card}`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between gap-3 border-b px-4 py-4 sm:px-6 ${ui.line}`}>
          <div className="flex min-w-0 items-center gap-3">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ui.avatar}`}>
              <Edit3 className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className={`text-lg ${t.title}`}>Correct Attendance</h2>
              <p className={`text-xs sm:text-sm ${t.muted}`}>
                {parseDate(record.attendance_date).toLocaleDateString('en-US', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                })}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={`rounded-lg p-2 ${t.muted} ${ui.hover}`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Current record */}
          <section>
            <h3 className={`mb-2 ${headingClass}`}>Current Record</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              {current.map(({ label, value, tone }) => (
                <div key={label} className={`min-w-0 rounded-xl border p-3 ${ui.soft} ${ui.line}`}>
                  <p className={`text-xs ${t.muted}`}>{label}</p>
                  <p className={`truncate text-sm tabular-nums ${tone ? `font-bold ${tone}` : t.title}`}>{value || 'N/A'}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Correction fields */}
          <section className="space-y-4">
            <h3 className={`flex items-center gap-2 ${headingClass}`}>
              <ArrowRight className="h-4 w-4" /> Corrected Values
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block min-w-0">
                <span className={labelClass}><Clock className="h-4 w-4" /> Check In</span>
                <input type="time" step="1" value={correctedCheckIn} onChange={(e) => setCorrectedCheckIn(e.target.value)} className={inputClass} />
              </label>
              <label className="block min-w-0">
                <span className={labelClass}><Clock className="h-4 w-4" /> Check Out</span>
                <input type="time" step="1" value={correctedCheckOut} onChange={(e) => setCorrectedCheckOut(e.target.value)} className={inputClass} />
              </label>
              <label className="block min-w-0">
                <span className={labelClass}><CheckCircle className="h-4 w-4" /> Status</span>
                <select value={correctedStatus} onChange={(e) => setCorrectedStatus(e.target.value)} className={inputClass}>
                  {!record.status && <option value="">Select status</option>}
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* Change summary */}
          {changed.length > 0 && (
            <div className={`rounded-xl border p-4 ${ui.summary}`}>
              <h3 className={`mb-2 text-sm ${t.title}`}>Changes Summary</h3>
              <div className="space-y-2">
                {changed.map((c) => (
                  <div key={c.field} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className={`w-24 font-medium ${t.text}`}>{c.field}:</span>
                    <span className={`line-through ${t.tones.rose}`}>{c.from || 'N/A'}</span>
                    <ArrowRight className={`h-3 w-3 ${t.tones.blue}`} />
                    <span className={`font-semibold ${t.tones.emerald}`}>{c.to || 'N/A'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reason */}
          <label className="block">
            <span className={labelClass}><AlertCircle className="h-4 w-4" /> Reason for Correction *</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Explain why this correction is needed..."
              className={`${inputClass} !h-auto resize-none py-2.5`}
            />
          </label>

          {/* Tag person */}
          <div>
            <span className={labelClass}><User className="h-4 w-4" /> Tag Person for Approval *</span>

            {selectedTagPerson ? (
              <div className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${ui.picked}`}>
                <div className="flex min-w-0 items-center gap-3">
                  <CheckCircle className={`h-5 w-5 shrink-0 ${t.tones.emerald}`} />
                  <div className="min-w-0">
                    <p className={`truncate text-sm ${t.title}`}>{selectedTagPerson.name}</p>
                    <p className={`break-all text-xs ${t.muted}`}>
                      {[selectedTagPerson.email, selectedTagPerson.department].filter(Boolean).join(' • ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setSelectedTagPerson(null); setEmployeeSearch(''); }}
                  aria-label="Remove tagged person"
                  className={`rounded-lg p-2 ${t.muted} ${ui.hover}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${t.muted}`} />
                  <input
                    type="text"
                    value={employeeSearch}
                    onChange={(e) => { setEmployeeSearch(e.target.value); setShowDropdown(true); }}
                    onFocus={() => setShowDropdown(true)}
                    // Enter here should not submit the correction
                    onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
                    placeholder="Search by name, email or department..."
                    aria-label="Search employees"
                    className={`${inputClass} !pl-9`}
                  />
                </div>

                {/* Sits in the page flow so the popup never cuts it off */}
                {showDropdown && employeeSearch.length > 0 && (
                  <div className={`mt-1 max-h-48 overflow-y-auto rounded-xl border shadow-lg ${ui.dropdown}`}>
                    {filteredEmployees.length === 0 ? (
                      <p className={`px-4 py-3 text-sm ${t.muted}`}>No employees found</p>
                    ) : (
                      filteredEmployees.slice(0, 10).map((emp) => (
                        <button
                          type="button"
                          key={emp.id}
                          onClick={() => {
                            setSelectedTagPerson(emp);
                            setShowDropdown(false);
                            setEmployeeSearch('');
                          }}
                          className={`flex w-full items-center gap-3 px-4 py-2 text-left ${ui.hover}`}
                        >
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${ui.avatar}`}>
                            {(emp.name || '?')[0]}
                          </span>
                          <span className="min-w-0">
                            <span className={`block truncate text-sm font-medium ${t.text}`}>{emp.name}</span>
                            <span className={`block truncate text-xs ${t.muted}`}>
                              {[emp.email, emp.department].filter(Boolean).join(' • ')}
                            </span>
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className={`flex gap-3 border-t px-4 py-4 sm:justify-end sm:px-6 ${ui.line}`}>
          <button type="button" onClick={onClose} className={`h-11 flex-1 rounded-xl px-5 text-sm font-semibold sm:flex-none ${t.iconBtn}`}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-semibold disabled:opacity-50 sm:flex-none ${t.endBtn}`}
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {submitting ? 'Submitting…' : 'Submit Correction'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AttendanceCorrectionModal;