// AdminAdvances.jsx — revamped: bug fixes, validation, safer actions, polished UI
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import toast from "react-hot-toast";
import Sidebar from "../../components/Sidebar";
import { confirmDialog } from "../../utils/confirm";
import { useTheme } from "../../utils/theme";
import { DashboardHeader } from "../../components/DashboardComponents";
import {
  Search, Plus, Pencil, Trash2, X, RefreshCw, AlertCircle, PauseCircle, PlayCircle,
  Ban, Users, Sun, Moon, ChevronLeft, Banknote, Clock, CheckCircle, Loader2,
} from "lucide-react";

// ─── Theme tokens (no Tailwind dark-mode config needed) ───────────────────
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
.adv{
  --bg:#EDF0F6; --surface:#FFFFFF; --surface2:#F5F7FB; --hover:#F0F3F9; --line:#DCE2EC;
  --ink:#10172A; --muted:#5A6479; --faint:#8992A6;
  --accent:#2B50E6; --accent-ink:#FFFFFF; --accent-soft:#E7ECFF;
  --s-active:#12986A; --s-on_hold:#D98E06; --s-pending_approval:#2D8AD9; --s-completed:#8992A6; --s-cancelled:#DC4A5A;
  --shadow:0 1px 2px rgba(16,23,42,.06),0 8px 24px -12px rgba(16,23,42,.12);
  color-scheme:light;
  font-family:'Manrope',system-ui,-apple-system,'Segoe UI',sans-serif;
  background:var(--bg); color:var(--ink);
}
.adv[data-theme="dark"]{
  --bg:#0A0D13; --surface:#11161F; --surface2:#161C28; --hover:#1A2131; --line:#222A39;
  --ink:#E8ECF4; --muted:#9AA4B8; --faint:#6A7488;
  --accent:#7D99FF; --accent-ink:#0A1024; --accent-soft:#18213F;
  --s-active:#2FCB8B; --s-on_hold:#F2B13C; --s-pending_approval:#5BA8F0; --s-completed:#7D869A; --s-cancelled:#F0707E;
  --shadow:0 1px 0 rgba(255,255,255,.03) inset,0 10px 30px -14px rgba(0,0,0,.7);
  color-scheme:dark;
}
.adv *{ font-variant-numeric:tabular-nums; }
.a-bg{background:var(--bg)} .a-surface{background:var(--surface)} .a-surface2{background:var(--surface2)}
.a-soft{background:var(--accent-soft)}
.a-line{border-color:var(--line)} .a-divide>*+*{border-color:var(--line)}
.a-ink{color:var(--ink)} .a-muted{color:var(--muted)} .a-faint{color:var(--faint)} .a-accent{color:var(--accent)}
.a-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow)}
.a-hover:hover{background:var(--hover)}
.a-input{width:100%;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:.5rem .75rem;font-size:.875rem}
.a-input.with-icon{padding-left:2.25rem}
.a-input::placeholder{color:var(--faint)}
.a-input:focus{outline:2px solid var(--accent);outline-offset:-1px;border-color:transparent}
.a-input:disabled{background:var(--surface2);color:var(--faint);cursor:not-allowed}
.a-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:.5rem .875rem;border-radius:8px;font-size:.875rem;font-weight:600;transition:background .15s,filter .15s;white-space:nowrap}
.a-btn:hover:not(:disabled){background:var(--hover)} .a-btn:disabled{opacity:.55;cursor:not-allowed}
.a-btn-primary{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.a-btn-primary:hover:not(:disabled){background:var(--accent);filter:brightness(1.08)}
.a-btn-danger:hover:not(:disabled){color:var(--s-cancelled);border-color:var(--s-cancelled)}
.a-btn-success:hover:not(:disabled){color:var(--s-active);border-color:var(--s-active)}
.adv button:focus-visible,.adv select:focus-visible,.adv input:focus-visible,.adv textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.a-track::-webkit-scrollbar{height:8px;width:8px}
.a-track::-webkit-scrollbar-thumb{background:var(--line);border-radius:8px}
.kpi-label{font-size:.75rem;font-weight:600;color:var(--muted)}
`;

// ─── Helpers ──────────────────────────────────────────────────────────────
const API_BASE = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api/${process.env.REACT_APP_API_VERSION || "v1"}`
  : "http://localhost:5000/api/v1";

const getToken = () => localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const apiFetch = async (url, opts = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  try {
    const { headers, ...rest } = opts;
    const r = await fetch(url, {
      ...rest,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}`, ...(headers || {}) },
      signal: controller.signal,
    });
    const text = await r.text();
    if (r.status === 401) return { success: false, message: "Your session has expired. Please sign in again." };
    if (!text.trim()) return { success: false, message: `Empty response (${r.status})` };
    try { return JSON.parse(text); }
    catch { return { success: false, message: `Server error (${r.status})` }; }
  } catch (err) {
    if (err.name === "AbortError") return { success: false, message: "Request timed out - please try again" };
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
};

const toNum = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

const formatCurrency = (amount) => {
  const rounded = Math.round(toNum(amount));
  return `${rounded < 0 ? "-" : ""}Rs. ${Math.abs(rounded).toLocaleString("en-PK")}`;
};

// Local-time date helpers (toISOString shifts dates back a day in UTC+ time zones such as Pakistan)
const toYMD = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const parseDate = (v) => {
  if (!v) return null;
  if (v instanceof Date) return isNaN(v) ? null : v;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v));
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v);
  return isNaN(d) ? null : d;
};
const toInputDate = (v) => { const d = parseDate(v); return d ? toYMD(d) : ""; };
const formatDate = (v) => {
  const d = parseDate(v);
  return d ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";
};

const addMonthsYMD = (ymd, n) => {
  const d = new Date(ymd + "T00:00:00");
  const day = d.getDate();
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(day, last));
  return toYMD(t);
};

const TYPE_LABELS = { advance: "Advance", short_term_loan: "Short-term loan", long_term_loan: "Long-term loan" };
const TYPE_SHORT = { advance: "Advance", short_term_loan: "Short-term", long_term_loan: "Long-term" };
const STATUS_LABELS = {
  active: "Active", on_hold: "On hold", pending_approval: "Pending approval", completed: "Completed", cancelled: "Cancelled",
};
const STATUS_ORDER = ["active", "on_hold", "pending_approval", "completed", "cancelled"];
const REASON_OPTIONS = [
  "Medical Emergency", "Personal Needs", "Education", "House Rent / Deposit",
  "Family Emergency", "Wedding / Event", "Vehicle Purchase", "Home Renovation", "Other",
];
const START_OPTIONS = [
  { value: "same_month", label: "Same month as disbursement", desc: "Deduct from this month's payroll" },
  { value: "next_month", label: "Next month", desc: "Start with the following month's payroll" },
  { value: "grace_period", label: "After a grace period", desc: "Wait a set number of months first" },
  { value: "custom", label: "Custom date", desc: "Pick the exact start date" },
];
const SORT_OPTIONS = [
  { value: "default", label: "Default order" },
  { value: "amount", label: "Amount (high → low)" },
  { value: "balance", label: "Balance (high → low)" },
  { value: "progress", label: "Progress (low → high)" },
  { value: "name", label: "Employee (A → Z)" },
];
const MONTH_NAMES = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const makeDefaultForm = () => ({
  employee_id: "",
  type: "advance",
  amount: "",
  repayment_months: "1",
  disbursement_date: toYMD(new Date()),
  repayment_start_option: "same_month",
  repayment_start_date: "",
  grace_period_months: "1",
  reason: "",
  reason_custom: "",
  notes: "",
});

// First month deductions begin, as {y, m} (m is 0-based)
const computeFirstMonth = (form) => {
  if (!form.disbursement_date) return null;
  const disb = new Date(form.disbursement_date + "T00:00:00");
  const norm = (y, m) => { const d = new Date(y, m, 1); return { y: d.getFullYear(), m: d.getMonth() }; };
  switch (form.repayment_start_option) {
    case "same_month": return norm(disb.getFullYear(), disb.getMonth());
    case "next_month": return norm(disb.getFullYear(), disb.getMonth() + 1);
    case "grace_period": return norm(disb.getFullYear(), disb.getMonth() + (parseInt(form.grace_period_months, 10) || 0));
    case "custom": {
      if (!form.repayment_start_date) return null;
      const c = new Date(form.repayment_start_date + "T00:00:00");
      return norm(c.getFullYear(), c.getMonth());
    }
    default: return null;
  }
};

const buildSchedule = (f) => {
  const disbDate = f.disbursement_date;
  switch (f.repayment_start_option) {
    case "same_month": return { start: disbDate, grace: 0 };
    case "next_month": return { start: addMonthsYMD(disbDate, 1), grace: 0 };
    case "grace_period": return { start: null, grace: parseInt(f.grace_period_months, 10) || 0 };
    case "custom": return { start: f.repayment_start_date || null, grace: 0 };
    default: return { start: disbDate, grace: 0 };
  }
};

// Returns an error message, or null when the form is valid
const validateForm = (f, locked) => {
  if (locked) return null;
  if (!f.employee_id) return "Select an employee.";
  if (!(parseFloat(f.amount) > 0)) return "Enter a total amount greater than 0.";
  const m = Number(f.repayment_months);
  if (!Number.isInteger(m) || m < 1 || m > 60) return "Repayment period must be a whole number between 1 and 60 months.";
  if (!f.disbursement_date) return "Choose a disbursement date.";
  if (f.repayment_start_option === "grace_period") {
    const g = Number(f.grace_period_months);
    if (!Number.isInteger(g) || g < 1 || g > 24) return "Grace period must be between 1 and 24 months.";
  }
  if (f.repayment_start_option === "custom") {
    if (!f.repayment_start_date) return "Pick a deduction start date.";
    if (f.repayment_start_date < f.disbursement_date) return "Deductions cannot start before the disbursement date.";
  }
  return null;
};

const progressOf = (a) => {
  const amt = toNum(a.amount);
  return amt > 0 ? Math.max(0, Math.min(100, Math.round((toNum(a.total_repaid) / amt) * 100))) : 0;
};

const statusVar = (s) => `var(--s-${s})`;

// ─── Small UI pieces ──────────────────────────────────────────────────────
const StatusDot = ({ status, children }) => (
  <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: statusVar(status) }}>
    <span className="h-2 w-2 rounded-full" style={{ background: statusVar(status) }} />
    {children || STATUS_LABELS[status] || status}
  </span>
);

const TypeChip = ({ type }) => (
  <span className="a-surface2 a-line a-muted inline-block rounded-md border px-1.5 py-0.5 text-[11px] font-semibold">
    {TYPE_SHORT[type] || type}
  </span>
);

const Avatar = ({ name, size = 36 }) => (
  <span className="a-soft a-accent flex flex-shrink-0 items-center justify-center rounded-full font-bold"
    style={{ width: size, height: size, fontSize: size * 0.38 }}>
    {name?.charAt(0)?.toUpperCase() || "?"}
  </span>
);

const ProgressBar = ({ pct, status, height = 6 }) => (
  <div className="a-surface2 a-line overflow-hidden rounded-full border" style={{ height }}
    role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-full rounded-full transition-all"
      style={{ width: `${Math.min(Math.max(pct, 0), 100)}%`, background: status === "active" ? "var(--accent)" : statusVar(status) }} />
  </div>
);

const Field = ({ label, required, hint, children }) => (
  <div>
    <label className="a-ink mb-1.5 block text-sm font-semibold">
      {label}{required && <span className="a-accent"> *</span>}
    </label>
    {children}
    {hint && <p className="a-faint mt-1 text-xs">{hint}</p>}
  </div>
);

// Sidebar owns the global theme; this is a quick light/dark switch kept in sync via useTheme
const ThemeToggle = ({ value, onChange }) => (
  <div role="group" aria-label="Theme" className="a-surface a-line inline-flex rounded-lg border p-0.5">
    {[["light", Sun, "Light"], ["dark", Moon, "Dark"]].map(([k, Icon, label]) => (
      <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k} title={`${label} theme`}
        className={`rounded-md p-1.5 transition ${value === k ? "a-soft a-accent" : "a-faint a-hover"}`}>
        <Icon size={15} />
      </button>
    ))}
  </div>
);

const Timeline = ({ installments, advanceStatus }) => {
  const live = advanceStatus === "active";
  const paused = advanceStatus === "on_hold";
  const closed = advanceStatus === "cancelled" || advanceStatus === "completed";
  const nextId = live ? installments.find((i) => i.status !== "deducted" && i.status !== "skipped")?.id : undefined;
  return (
    <div className="a-track flex gap-2 overflow-x-auto pb-2">
      {installments.map((i) => {
        const done = i.status === "deducted";
        const skipped = i.status === "skipped" || (closed && !done);
        const next = i.id === nextId;
        const label = done ? "Deducted" : skipped ? "Skipped" : next ? "Next up" : paused ? "Paused" : "Scheduled";
        return (
          <div key={i.id}
            className={`min-w-[104px] flex-shrink-0 rounded-xl border p-3 ${done ? "a-soft" : "a-surface2"} ${skipped ? "opacity-50" : ""}`}
            style={{ borderColor: done || next ? "var(--accent)" : "var(--line)", boxShadow: next ? "0 0 0 2px var(--accent-soft)" : "none" }}>
            <p className="a-faint text-[11px] font-semibold">#{i.installment_no}</p>
            <p className="a-ink mt-0.5 text-sm font-bold">{MONTH_NAMES[i.month]} {i.year}</p>
            <p className={`a-muted mt-1 text-xs font-semibold ${skipped ? "line-through" : ""}`}>{formatCurrency(i.amount)}</p>
            <p className="mt-2 text-[11px] font-bold"
              style={{ color: done ? "var(--accent)" : next ? "var(--s-on_hold)" : "var(--faint)" }}>
              {label}
            </p>
          </div>
        );
      })}
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────
const AdminAdvances = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("advances");

  const { isDark, setTheme } = useTheme();
  const theme = isDark ? "dark" : "light";

  // Data
  const [advances, setAdvances] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Selection / detail
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  // Form modal
  const [formMode, setFormMode] = useState(null); // 'create' | 'edit' | null
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);
  const [form, setForm] = useState(makeDefaultForm);
  const [editForm, setEditForm] = useState(() => ({ ...makeDefaultForm(), status: "active" }));

  const listReq = useRef(0);
  const detailReq = useRef(0);

  // ─── Fetchers (each guarded against stale responses / thrown errors) ─────
  const fetchAdvances = useCallback(async () => {
    const id = ++listReq.current;
    setLoading(true); setError(null);
    try {
      const params = new URLSearchParams();
      if (filterType !== "all") params.append("type", filterType);
      const data = await apiFetch(`${API_BASE}/advances?${params}`);
      if (id !== listReq.current) return;
      if (data.success) setAdvances(data.data || []);
      else setError(data.message || "Failed to load advances");
    } catch (err) {
      if (id === listReq.current) setError(err.message || "Network error");
    } finally {
      if (id === listReq.current) setLoading(false);
    }
  }, [filterType]);

  const fetchEmployees = useCallback(async () => {
    try {
      const data = await apiFetch(`${API_BASE}/advances/employees`);
      if (data.success) setEmployees(data.data || []);
    } catch (err) { console.error("Failed to load employees:", err); }
  }, []);

  const fetchSummary = useCallback(async () => {
    try {
      const data = await apiFetch(`${API_BASE}/advances/summary`);
      if (data.success) setSummary(data.data || {});
    } catch (err) { console.error("Failed to load summary:", err); }
  }, []);

  const loadDetail = useCallback(async (id) => {
    const req = ++detailReq.current;
    if (!id) { setDetail(null); setDetailLoading(false); return; }
    setDetailLoading(true);
    try {
      const data = await apiFetch(`${API_BASE}/advances/${id}`);
      if (req !== detailReq.current) return;
      if (data.success) setDetail(data.data);
      else setError(data.message || "Failed to load details");
    } catch (err) {
      if (req === detailReq.current) setError(err.message || "Network error");
    } finally {
      if (req === detailReq.current) setDetailLoading(false);
    }
  }, []);

  useEffect(() => { fetchAdvances(); }, [fetchAdvances]);
  useEffect(() => { fetchEmployees(); fetchSummary(); }, [fetchEmployees, fetchSummary]);
  useEffect(() => { setDetail(null); loadDetail(selectedId); }, [selectedId, loadDetail]);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchAdvances(), fetchSummary(), selectedId ? loadDetail(selectedId) : null]);
  }, [fetchAdvances, fetchSummary, loadDetail, selectedId]);

  // Close the mobile detail overlay with Esc
  useEffect(() => {
    if (!mobileDetailOpen || formMode) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setMobileDetailOpen(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileDetailOpen, formMode]);

  // ─── Computed ───────────────────────────────────────────────────────────
  const composition = useMemo(() => {
    const rows = STATUS_ORDER.map((s) => ({ s, count: 0, amount: 0 }));
    advances.forEach((a) => {
      const r = rows.find((x) => x.s === a.status);
      if (r) { r.count += 1; r.amount += toNum(a.amount); }
    });
    return { rows, total: rows.reduce((t, r) => t + r.amount, 0) };
  }, [advances]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = advances.filter((a) => {
      if (filterStatus !== "all" && a.status !== filterStatus) return false;
      return !q
        || a.employee_name?.toLowerCase().includes(q)
        || String(a.employee_code || "").toLowerCase().includes(q)
        || a.reason?.toLowerCase().includes(q)
        || a.notes?.toLowerCase().includes(q);
    });
    const sorters = {
      amount: (a, b) => toNum(b.amount) - toNum(a.amount),
      balance: (a, b) => toNum(b.remaining_balance) - toNum(a.remaining_balance),
      progress: (a, b) => progressOf(a) - progressOf(b),
      name: (a, b) => String(a.employee_name || "").localeCompare(String(b.employee_name || "")),
    };
    return sorters[sortBy] ? [...list].sort(sorters[sortBy]) : list;
  }, [advances, searchQuery, filterStatus, sortBy]);

  // Keep a valid selection (desktop shows the first match automatically)
  useEffect(() => {
    if (loading) return;
    if (!filtered.some((a) => a.id === selectedId)) {
      setSelectedId(filtered[0]?.id ?? null);
      if (!filtered.length) setMobileDetailOpen(false);
    }
  }, [filtered, selectedId, loading]);

  const recoveredPct = (() => {
    const rec = toNum(summary.total_recovered);
    const rem = toNum(summary.total_remaining);
    return rec + rem > 0 ? Math.round((rec / (rec + rem)) * 100) : 0;
  })();

  const activeCount = composition.rows.find((r) => r.s === "active")?.count || 0;

  // ─── Handlers ───────────────────────────────────────────────────────────
  const openCreate = () => { setForm(makeDefaultForm()); setFormError(null); setFormMode("create"); };

  const handleCreate = async (e) => {
    e.preventDefault();
    const problem = validateForm(form, false);
    if (problem) { setFormError(problem); return; }
    setSaving(true); setFormError(null);
    try {
      const { start, grace } = buildSchedule(form);
      const body = {
        employee_id: +form.employee_id,
        type: form.type,
        amount: +form.amount,
        repayment_months: +form.repayment_months,
        disbursement_date: form.disbursement_date,
        repayment_start_date: start,
        grace_period_months: grace,
        reason: form.reason === "Other" ? (form.reason_custom.trim() || "Other") : (form.reason || null),
        notes: form.notes,
      };
      const data = await apiFetch(`${API_BASE}/advances`, { method: "POST", body: JSON.stringify(body) });
      if (data.success) {
        // make sure the new record is visible
        setFilterStatus("all"); setSearchQuery("");
        if (filterType !== "all" && filterType !== form.type) setFilterType("all");
        else await fetchAdvances();
        fetchSummary();
        setFormMode(null);
        if (data.data?.id) setSelectedId(data.data.id);
        toast.success("Advance / loan created.");
      } else setFormError(data.message || "Failed to create");
    } catch (err) { setFormError(err.message || "Network error"); }
    finally { setSaving(false); }
  };

  const openEdit = () => {
    if (!detail) return;
    const a = detail;
    const repayDate = toInputDate(a.repayment_start_date);
    let option = "same_month";
    if (repayDate) option = "custom";
    else if (toNum(a.grace_period_months) > 0) option = "grace_period";
    const knownReason = REASON_OPTIONS.includes(a.reason);
    setEditForm({
      employee_id: String(a.employee_id || ""),
      type: a.type || "advance",
      amount: String(a.amount ?? ""),
      repayment_months: String(a.repayment_months || "1"),
      disbursement_date: toInputDate(a.disbursement_date) || toInputDate(a.start_date),
      repayment_start_option: option,
      repayment_start_date: repayDate,
      grace_period_months: String(Math.max(1, toNum(a.grace_period_months) || 1)),
      reason: a.reason ? (knownReason ? a.reason : "Other") : "",
      reason_custom: a.reason && !knownReason ? a.reason : "",
      notes: a.notes || "",
      status: a.status || "active",
    });
    setFormError(null);
    setFormMode("edit");
  };

  const handleEditSave = async (e) => {
    e.preventDefault();
    if (!detail) return;
    const locked = detail.installments?.some((i) => i.status === "deducted") || false;
    const u = editForm;
    const problem = validateForm(u, locked);
    if (problem) { setFormError(problem); return; }
    setSaving(true); setFormError(null);
    try {
      const reason = u.reason === "Other" ? (u.reason_custom.trim() || "Other") : (u.reason || null);
      let body;
      if (locked) {
        // Core terms are locked once deductions have started
        body = { type: u.type, reason, notes: u.notes, status: u.status };
      } else {
        const s = buildSchedule(u);
        body = {
          employee_id: +u.employee_id,
          type: u.type,
          amount: +u.amount,
          repayment_months: +u.repayment_months,
          disbursement_date: u.disbursement_date,
          repayment_start_date: s.start,
          grace_period_months: s.grace,
          reason,
          notes: u.notes,
          status: u.status,
        };
      }
      const data = await apiFetch(`${API_BASE}/advances/${detail.id}`, { method: "PUT", body: JSON.stringify(body) });
      if (data.success) {
        await refreshAll();
        setFormMode(null);
        toast.success("Changes saved.");
      } else setFormError(data.message || "Failed to update");
    } catch (err) { setFormError(err.message || "Network error"); }
    finally { setSaving(false); }
  };

  const updateStatus = async (id, status, successMsg) => {
    setActionBusy(true);
    try {
      const data = await apiFetch(`${API_BASE}/advances/${id}`, { method: "PUT", body: JSON.stringify({ status }) });
      if (data.success) { toast.success(successMsg); await refreshAll(); }
      else toast.error(data.message || "Action failed");
    } catch (err) { toast.error(err.message || "Network error"); }
    finally { setActionBusy(false); }
  };

  const handleCancel = async (id) => {
    if (!await confirmDialog("Cancel this advance/loan? Remaining installments will be skipped.", { confirmText: "Cancel Advance", type: "warning" })) return;
    updateStatus(id, "cancelled", "Advance cancelled.");
  };

  const handleToggleHold = async (adv) => {
    const newStatus = adv.status === "on_hold" ? "active" : "on_hold";
    const msg = newStatus === "on_hold"
      ? "Put this advance on hold? Deductions will be paused."
      : "Resume this advance? Deductions will restart.";
    if (!await confirmDialog(msg, { type: "warning" })) return;
    updateStatus(adv.id, newStatus, newStatus === "on_hold" ? "Advance put on hold." : "Advance resumed.");
  };

  const handleApprove = async (adv) => {
    if (!await confirmDialog("Approve this advance/loan? Payroll deductions will begin per the schedule.", { confirmText: "Approve", type: "warning" })) return;
    updateStatus(adv.id, "active", "Advance approved.");
  };

  const handleDelete = async (adv) => {
    const repaid = toNum(adv.total_repaid);
    const msg = repaid > 0
      ? `${formatCurrency(repaid)} has already been repaid through payroll. Deleting this record removes its history and cannot be undone.`
      : "Delete this advance/loan? This cannot be undone.";
    if (!await confirmDialog(msg, { confirmText: "Delete", type: "danger" })) return;
    setActionBusy(true);
    try {
      const data = await apiFetch(`${API_BASE}/advances/${adv.id}`, { method: "DELETE" });
      if (data.success) {
        setSelectedId(null); setDetail(null); setMobileDetailOpen(false);
        await Promise.all([fetchAdvances(), fetchSummary()]);
        toast.success("Advance deleted.");
      } else toast.error(data.message || "Failed to delete");
    } catch (err) { toast.error(err.message || "Network error"); }
    finally { setActionBusy(false); }
  };

  const pickAdvance = (id) => { setSelectedId(id); setMobileDetailOpen(true); };

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="adv flex h-[100dvh] overflow-hidden" data-theme={theme}>
      <style>{THEME_CSS}</style>

      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header — same DashboardHeader used in SuperAdminDashboard */}
        <DashboardHeader
          title="Advances & Loans"
          subtitle="Money owed by employees and how payroll recovers it"
        />

        {/* Slim toolbar: search + theme toggle + refresh + new */}
        <div className="a-surface a-line flex flex-wrap items-center gap-3 border-b px-4 py-2.5 pl-14 lg:px-6 lg:pl-6">
          <div className="relative order-last w-full md:order-none md:w-72">
            <Search className="a-faint pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input type="text" placeholder="Search employee, code or reason" value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)} className="a-input with-icon" aria-label="Search" />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle value={theme} onChange={setTheme} />
            <button onClick={refreshAll} disabled={loading} className="a-btn" aria-label="Refresh">
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button onClick={openCreate} className="a-btn a-btn-primary">
              <Plus size={16} /> New
            </button>
          </div>
        </div>

        <main className="flex-1 overflow-y-auto lg:overflow-hidden">
          <div className="flex h-full flex-col gap-4 p-4 lg:p-6">
            {error && (
              <div role="alert" className="flex flex-shrink-0 items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium"
                style={{ borderColor: "var(--s-cancelled)", color: "var(--s-cancelled)", background: "var(--surface)" }}>
                <AlertCircle size={18} className="flex-shrink-0" />
                <span>{error}</span>
                <button onClick={refreshAll} className="a-btn ml-auto !px-2.5 !py-1 !text-xs">Retry</button>
                <button onClick={() => setError(null)} aria-label="Dismiss"><X size={16} /></button>
              </div>
            )}

            {/* Portfolio band */}
            <section className="a-card grid flex-shrink-0 gap-6 p-5 lg:grid-cols-[minmax(260px,340px)_1fr]" aria-label="Portfolio summary">
              <div>
                <p className="kpi-label">Outstanding balance</p>
                <p className="a-ink mt-1 text-3xl font-extrabold tracking-tight">{formatCurrency(summary.total_remaining)}</p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex-1"><ProgressBar pct={recoveredPct} status="active" height={6} /></div>
                  <span className="a-muted text-xs font-semibold">{recoveredPct}% recovered</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                  <div><p className="a-faint">Recovered</p><p className="a-ink text-sm font-bold">{formatCurrency(summary.total_recovered)}</p></div>
                  <div><p className="a-faint">Due this month</p><p className="text-sm font-bold" style={{ color: "var(--s-on_hold)" }}>{formatCurrency(summary.pending_this_month)}</p></div>
                  <div><p className="a-faint">Active</p><p className="a-ink text-sm font-bold">{activeCount}</p></div>
                </div>
              </div>

              <div className="min-w-0">
                <div className="mb-2 flex items-baseline justify-between">
                  <p className="a-muted text-xs font-semibold">Portfolio by status · {formatCurrency(composition.total)} total value</p>
                  {filterStatus !== "all" && (
                    <button onClick={() => setFilterStatus("all")} className="a-accent text-xs font-semibold hover:underline">Clear filter</button>
                  )}
                </div>
                <div className="flex h-3.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Amount by status">
                  {composition.total === 0 ? <div className="a-surface2 h-full w-full" /> : composition.rows.filter((r) => r.amount > 0).map((r) => (
                    <button key={r.s} onClick={() => setFilterStatus(filterStatus === r.s ? "all" : r.s)}
                      title={`${STATUS_LABELS[r.s]}: ${formatCurrency(r.amount)}`} aria-label={`Filter ${STATUS_LABELS[r.s]}`}
                      className="h-full transition-opacity"
                      style={{ width: `${(r.amount / composition.total) * 100}%`, background: statusVar(r.s), opacity: filterStatus === "all" || filterStatus === r.s ? 1 : 0.25 }} />
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
                  {composition.rows.map((r) => {
                    const on = filterStatus === r.s;
                    return (
                      <button key={r.s} onClick={() => setFilterStatus(on ? "all" : r.s)} aria-pressed={on}
                        className={`rounded-lg border px-3 py-2 text-left transition ${on ? "a-soft" : "a-hover"}`}
                        style={{ borderColor: on ? statusVar(r.s) : "var(--line)" }}>
                        <StatusDot status={r.s} />
                        <p className="a-ink mt-1 text-sm font-bold">{r.count}<span className="a-faint ml-1.5 text-xs font-medium">{formatCurrency(r.amount)}</span></p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Workspace: list + detail */}
            <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
              {/* List */}
              <section className="a-card flex flex-col lg:w-[400px] lg:flex-shrink-0 lg:overflow-hidden">
                <div className="a-line flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
                  <p className="a-ink text-sm font-bold">{filtered.length} <span className="a-muted font-medium">of {advances.length}</span></p>
                  <div className="flex gap-2">
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort" className="a-input !w-auto !py-1.5">
                      {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <select value={filterType} onChange={(e) => setFilterType(e.target.value)} aria-label="Filter by type" className="a-input !w-auto !py-1.5">
                      <option value="all">All types</option>
                      <option value="advance">Advance</option>
                      <option value="short_term_loan">Short-term loan</option>
                      <option value="long_term_loan">Long-term loan</option>
                    </select>
                  </div>
                </div>
                <ul className="a-track a-divide divide-y lg:flex-1 lg:overflow-y-auto">
                  {loading ? (
                    <li className="py-14 text-center"><RefreshCw className="a-accent mx-auto mb-2 h-6 w-6 animate-spin" /><p className="a-muted text-sm">Loading…</p></li>
                  ) : filtered.length === 0 ? (
                    <li className="px-6 py-14 text-center">
                      <Banknote className="a-faint mx-auto mb-2 h-8 w-8" />
                      <p className="a-ink text-sm font-semibold">{advances.length ? "Nothing matches" : "No advances or loans yet"}</p>
                      <p className="a-muted mt-0.5 text-xs">{advances.length ? "Clear a filter or search to see more." : "Create the first one with the New button."}</p>
                    </li>
                  ) : filtered.map((a) => {
                    const sel = a.id === selectedId;
                    const pct = progressOf(a);
                    return (
                      <li key={a.id}>
                        <button onClick={() => pickAdvance(a.id)} aria-current={sel ? "true" : undefined}
                          className={`w-full px-4 py-3.5 text-left transition ${sel ? "a-soft" : "a-hover"}`}
                          style={{ boxShadow: sel ? "inset 3px 0 0 var(--accent)" : "none" }}>
                          <div className="flex items-center gap-3">
                            <Avatar name={a.employee_name} />
                            <div className="min-w-0 flex-1">
                              <p className="a-ink truncate text-sm font-bold">{a.employee_name}</p>
                              <p className="a-muted truncate text-xs">{a.employee_code}{a.department ? ` · ${a.department}` : ""}</p>
                            </div>
                            <div className="text-right">
                              <p className="a-ink text-sm font-extrabold">{formatCurrency(a.amount)}</p>
                              <p className="a-faint text-[11px]">{formatCurrency(a.monthly_deduction)}/mo</p>
                            </div>
                          </div>
                          <div className="mt-2.5 flex items-center gap-2">
                            <TypeChip type={a.type} />
                            <StatusDot status={a.status} />
                            <div className="ml-auto flex w-24 items-center gap-1.5">
                              <div className="flex-1"><ProgressBar pct={pct} status={a.status} height={4} /></div>
                              <span className="a-muted w-8 text-right text-[11px] font-semibold">{pct}%</span>
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* Detail */}
              <section className={`${mobileDetailOpen ? "fixed inset-0 z-40 flex" : "hidden lg:flex"} a-bg min-w-0 flex-1 flex-col overflow-y-auto p-4 lg:static lg:z-auto lg:bg-transparent lg:p-0`}>
                {!selectedId ? (
                  <div className="a-card flex flex-1 flex-col items-center justify-center p-10 text-center">
                    <Banknote className="a-faint mb-3 h-10 w-10" />
                    <p className="a-ink font-bold">Select an advance or loan</p>
                    <p className="a-muted mt-1 text-sm">Its repayment timeline and actions will show here.</p>
                  </div>
                ) : !detail ? (
                  <div className="a-card flex flex-1 items-center justify-center p-10">
                    <div className="text-center">
                      <button onClick={() => setMobileDetailOpen(false)} className="a-btn mb-4 lg:hidden"><ChevronLeft size={16} /> Back</button>
                      <RefreshCw className="a-accent mx-auto h-6 w-6 animate-spin" />
                    </div>
                  </div>
                ) : (
                  <DetailPane
                    advance={detail} refreshing={detailLoading} busy={actionBusy}
                    onBack={() => setMobileDetailOpen(false)}
                    onEdit={openEdit}
                    onHold={() => handleToggleHold(detail)}
                    onApprove={() => handleApprove(detail)}
                    onCancel={() => handleCancel(detail.id)}
                    onDelete={() => handleDelete(detail)}
                  />
                )}
              </section>
            </div>
          </div>
        </main>
      </div>

      {formMode === "create" && (
        <AdvanceFormModal mode="create" formId="advance-create-form" form={form} setForm={setForm}
          employees={employees} saving={saving} error={formError}
          onClose={() => setFormMode(null)} onSubmit={handleCreate} />
      )}
      {formMode === "edit" && detail && (
        <AdvanceFormModal mode="edit" formId="advance-edit-form" advance={detail} form={editForm} setForm={setEditForm}
          employees={employees} saving={saving} error={formError}
          onClose={() => setFormMode(null)} onSubmit={handleEditSave} />
      )}
    </div>
  );
};

// ─── Detail pane ───────────────────────────────────────────────────────────
const DetailPane = ({ advance, refreshing, busy, onBack, onEdit, onHold, onApprove, onCancel, onDelete }) => {
  const pct = progressOf(advance);
  const installments = advance.installments || [];
  const deducted = installments.filter((i) => i.status === "deducted").length;
  const total = installments.length;
  const canHold = advance.status === "active" || advance.status === "on_hold";
  const canCancel = ["active", "on_hold", "pending_approval"].includes(advance.status);
  const pending = advance.status === "pending_approval";

  const facts = [
    ["Type", TYPE_LABELS[advance.type] || advance.type],
    ["Disbursed", formatDate(advance.disbursement_date || advance.start_date)],
    ["First deduction", formatDate(advance.repayment_start_date || advance.start_date)],
    ["Last deduction", formatDate(advance.end_date)],
    ["Repayment period", `${advance.repayment_months} month${toNum(advance.repayment_months) === 1 ? "" : "s"}`],
    ...(toNum(advance.grace_period_months) > 0 ? [["Grace period", `${advance.grace_period_months} months`]] : []),
    ["Approved by", advance.approved_by_name || "—"],
    ["Reason", advance.reason || "—"],
  ];

  return (
    <div className={`flex flex-col gap-4 ${refreshing ? "opacity-80" : ""}`}>
      <div className="a-card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={onBack} className="a-btn !p-2 lg:hidden" aria-label="Back to list"><ChevronLeft size={16} /></button>
          <Avatar name={advance.employee_name} size={44} />
          <div className="min-w-0 flex-1">
            <h2 className="a-ink truncate text-lg font-extrabold tracking-tight">{advance.employee_name}</h2>
            <p className="a-muted truncate text-xs">{advance.employee_code}{advance.department ? ` · ${advance.department}` : ""}</p>
          </div>
          <StatusDot status={advance.status} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {pending && (
            <button onClick={onApprove} disabled={busy} className="a-btn a-btn-primary"><CheckCircle size={15} /> Approve</button>
          )}
          <button onClick={onEdit} disabled={busy} className="a-btn"><Pencil size={15} /> Edit</button>
          {canHold && (
            <button onClick={onHold} disabled={busy} className="a-btn">
              {advance.status === "on_hold" ? <><PlayCircle size={15} /> Resume</> : <><PauseCircle size={15} /> Put on hold</>}
            </button>
          )}
          {canCancel && <button onClick={onCancel} disabled={busy} className="a-btn a-btn-danger"><Ban size={15} /> Cancel</button>}
          <button onClick={onDelete} disabled={busy} className="a-btn a-btn-danger ml-auto">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} Delete
          </button>
        </div>
      </div>

      {/* Balance */}
      <div className="a-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kpi-label">Remaining balance</p>
            <p className="a-ink mt-1 text-4xl font-extrabold tracking-tight">{formatCurrency(advance.remaining_balance)}</p>
            <p className="a-muted mt-1 text-sm">of {formatCurrency(advance.amount)} · {pct}% repaid</p>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div><p className="a-faint text-xs">Per month</p><p className="a-ink font-bold">{formatCurrency(advance.monthly_deduction)}</p></div>
            <div><p className="a-faint text-xs">Repaid</p><p className="font-bold" style={{ color: "var(--s-active)" }}>{formatCurrency(advance.total_repaid)}</p></div>
          </div>
        </div>
        <div className="mt-4"><ProgressBar pct={pct} status={advance.status} height={10} /></div>
      </div>

      {/* Timeline */}
      {total > 0 && (
        <div className="a-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="a-ink flex items-center gap-2 text-sm font-bold"><Clock size={15} className="a-accent" /> Repayment timeline</h3>
            <span className="a-muted text-xs font-semibold">{deducted} of {total} deducted</span>
          </div>
          <Timeline installments={installments} advanceStatus={advance.status} />
        </div>
      )}

      {/* Facts */}
      <div className="a-card p-5">
        <h3 className="a-ink mb-3 text-sm font-bold">Details</h3>
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {facts.map(([k, v]) => (
            <div key={k} className="a-line flex items-baseline justify-between gap-4 border-b pb-2 text-sm">
              <dt className="a-muted">{k}</dt>
              <dd className="a-ink text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        {advance.notes && (
          <div className="mt-4">
            <p className="a-muted text-xs font-semibold">Notes</p>
            <p className="a-ink mt-1 whitespace-pre-wrap text-sm">{advance.notes}</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Employee picker (combobox with keyboard support) ──────────────────────
const EmployeePicker = ({ employees, value, onChange, disabled }) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);

  const selected = value ? employees.find((e) => e.id === +value) : null;
  const q = query.trim().toLowerCase();
  const results = useMemo(
    () => employees
      .filter((e) => String(e.name || "").toLowerCase().includes(q) || String(e.employee_code || "").toLowerCase().includes(q))
      .slice(0, 8),
    [employees, q],
  );

  useEffect(() => {
    const handler = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => { setActive(0); }, [q]);

  const choose = (emp) => { onChange(String(emp.id)); setQuery(""); setOpen(false); };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter" && open && results[active]) { e.preventDefault(); choose(results[active]); }
    else if (e.key === "Escape" && open) { e.nativeEvent.stopPropagation(); setOpen(false); }
  };

  if (selected || (value && disabled)) {
    return (
      <div className="a-input flex items-center gap-3 !py-1.5" style={disabled ? { background: "var(--surface2)" } : undefined}>
        <Avatar name={selected?.name} size={26} />
        <span className="min-w-0 flex-1">
          <span className="a-ink block truncate text-sm font-semibold">{selected?.name || "Employee"}</span>
          {selected && <span className="a-muted block truncate text-xs">{selected.employee_code} · {selected.department}</span>}
        </span>
        {!disabled && (
          <button type="button" onClick={() => onChange("")} className="a-muted a-hover rounded-md p-1" aria-label="Change employee">
            <X size={14} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={wrapRef}>
      <Users className="a-faint pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
      <input
        type="text" role="combobox" aria-expanded={open} aria-autocomplete="list" aria-controls="emp-listbox"
        placeholder="Search by name or code" value={query} autoComplete="off"
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)} onKeyDown={onKeyDown}
        className="a-input with-icon"
      />
      {open && (
        <div id="emp-listbox" role="listbox" className="a-card a-track absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto">
          {results.length === 0 ? (
            <div className="a-muted px-3 py-3 text-sm">No employees found</div>
          ) : results.map((emp, i) => (
            <button key={emp.id} type="button" role="option" aria-selected={i === active}
              className={`a-line flex w-full items-center gap-3 border-b px-3 py-2 text-left last:border-0 ${i === active ? "a-soft" : "a-hover"}`}
              onMouseEnter={() => setActive(i)} onMouseDown={(e) => { e.preventDefault(); choose(emp); }}>
              <Avatar name={emp.name} size={28} />
              <span>
                <span className="a-ink block text-sm font-semibold">{emp.name}</span>
                <span className="a-muted block text-xs">{emp.employee_code} · {emp.department}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Create / Edit modal (form + live schedule preview) ────────────────────
const AdvanceFormModal = ({ mode, formId, advance, form, setForm, employees, saving, error, onClose, onSubmit }) => {
  const isEdit = mode === "edit";
  const hasDeductions = isEdit && (advance?.installments?.some((i) => i.status === "deducted") || false);

  const initialRef = useRef(JSON.stringify(form));
  const downOnBackdrop = useRef(false);

  const requestClose = useCallback(async () => {
    if (saving) return;
    if (JSON.stringify(form) !== initialRef.current) {
      if (!await confirmDialog("Discard your unsaved changes?", { confirmText: "Discard", type: "warning" })) return;
    }
    onClose();
  }, [saving, form, onClose]);

  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, []);

  const months = parseInt(form.repayment_months, 10) || 0;
  const amountNum = parseFloat(form.amount) || 0;
  const monthlyPreview = amountNum > 0 && months > 0 ? Math.round((amountNum / months) * 100) / 100 : 0;
  const firstMonth = computeFirstMonth(form);
  const firstDeduction = firstMonth ? `${MONTH_NAMES[firstMonth.m + 1]} ${firstMonth.y}` : null;

  const preview = useMemo(() => {
    if (!firstMonth || !months || months > 60) return [];
    return Array.from({ length: months }, (_, i) => {
      const d = new Date(firstMonth.y, firstMonth.m + i, 1);
      return { n: i + 1, label: `${MONTH_NAMES[d.getMonth() + 1]} ${d.getFullYear()}` };
    });
  }, [firstMonth?.y, firstMonth?.m, months]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && downOnBackdrop.current) requestClose(); }}
    >
      <div className="a-card relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden" role="dialog" aria-modal="true"
        aria-label={isEdit ? "Edit advance or loan" : "New advance or loan"}>
        <header className="a-line flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="a-ink text-lg font-extrabold tracking-tight">{isEdit ? "Edit advance / loan" : "New advance / loan"}</h2>
            <p className="a-muted text-xs">
              {isEdit
                ? (hasDeductions ? "Deductions have started, so core terms are locked." : "Saving regenerates the installment schedule.")
                : "Set the amount and when payroll starts recovering it."}
            </p>
          </div>
          <button onClick={requestClose} aria-label="Close" className="a-btn !p-2"><X size={16} /></button>
        </header>

        <div className="grid flex-1 overflow-y-auto lg:grid-cols-[1fr_340px] lg:overflow-hidden">
          <form id={formId} onSubmit={onSubmit} noValidate className="a-track space-y-5 p-6 lg:overflow-y-auto">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border p-3 text-sm font-medium"
                style={{ borderColor: "var(--s-cancelled)", color: "var(--s-cancelled)" }}>
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />{error}
              </div>
            )}
            {hasDeductions && (
              <div className="flex items-start gap-2 rounded-lg border p-3 text-sm"
                style={{ borderColor: "var(--s-on_hold)", color: "var(--s-on_hold)" }}>
                <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                Employee, amount, months, disbursement date and schedule can't change after a deduction.
              </div>
            )}

            <Field label="Employee" required>
              <EmployeePicker employees={employees} value={form.employee_id} disabled={hasDeductions}
                onChange={(id) => set({ employee_id: id })} />
            </Field>

            <Field label="Type" required>
              <div className="a-surface2 a-line grid grid-cols-3 gap-0.5 rounded-lg border p-0.5" role="group" aria-label="Type">
                {[["advance", "Advance"], ["short_term_loan", "Short-term"], ["long_term_loan", "Long-term"]].map(([val, label]) => (
                  <button key={val} type="button" onClick={() => set({ type: val })} aria-pressed={form.type === val}
                    className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${form.type === val ? "a-soft a-accent" : "a-muted a-hover"}`}>
                    {label}
                  </button>
                ))}
              </div>
            </Field>

            {isEdit && (
              <Field label="Status">
                <select value={form.status} onChange={(e) => set({ status: e.target.value })} className="a-input">
                  {STATUS_ORDER.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </Field>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Total amount" required>
                <div className="relative">
                  <span className="a-faint absolute left-3 top-1/2 -translate-y-1/2 text-sm">Rs.</span>
                  <input type="number" inputMode="decimal" placeholder="0" value={form.amount} onChange={(e) => set({ amount: e.target.value })}
                    disabled={hasDeductions} step="1" min="1" className="a-input !pl-11" />
                </div>
              </Field>
              <Field label="Repay over (months)" required hint="Between 1 and 60 months.">
                <input type="number" inputMode="numeric" placeholder="e.g. 6" value={form.repayment_months}
                  onChange={(e) => set({ repayment_months: e.target.value })}
                  disabled={hasDeductions} min="1" max="60" step="1" className="a-input" />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Disbursement date" required hint="When the money was given.">
                <input type="date" value={form.disbursement_date} onChange={(e) => set({ disbursement_date: e.target.value })}
                  disabled={hasDeductions} className="a-input" />
              </Field>
              <Field label="Reason">
                <select value={form.reason} onChange={(e) => set({ reason: e.target.value, reason_custom: "" })} className="a-input">
                  <option value="">Select a reason</option>
                  {REASON_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
                {form.reason === "Other" && (
                  <input type="text" placeholder="Describe the reason" className="a-input mt-2" maxLength={200}
                    value={form.reason_custom} onChange={(e) => set({ reason_custom: e.target.value })} />
                )}
              </Field>
            </div>

            {!hasDeductions && (
              <Field label="When should deductions start?" required>
                <div className="grid gap-2 sm:grid-cols-2">
                  {START_OPTIONS.map((opt) => {
                    const on = form.repayment_start_option === opt.value;
                    return (
                      <label key={opt.value} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition ${on ? "a-soft" : "a-hover"}`}
                        style={{ borderColor: on ? "var(--accent)" : "var(--line)" }}>
                        <input type="radio" name={`${formId}-start`} value={opt.value} checked={on}
                          onChange={() => set({ repayment_start_option: opt.value })} className="mt-0.5" style={{ accentColor: "var(--accent)" }} />
                        <span>
                          <span className="a-ink block text-sm font-semibold">{opt.label}</span>
                          <span className="a-muted block text-xs">{opt.desc}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                {form.repayment_start_option === "grace_period" && (
                  <div className="mt-3">
                    <label className="a-muted mb-1 block text-sm">Grace period (months)</label>
                    <input type="number" min="1" max="24" step="1" value={form.grace_period_months}
                      onChange={(e) => set({ grace_period_months: e.target.value })} className="a-input !w-32" />
                  </div>
                )}
                {form.repayment_start_option === "custom" && (
                  <div className="mt-3">
                    <label className="a-muted mb-1 block text-sm">Deduction start date</label>
                    <input type="date" value={form.repayment_start_date} min={form.disbursement_date}
                      onChange={(e) => set({ repayment_start_date: e.target.value })} className="a-input" />
                  </div>
                )}
              </Field>
            )}

            <Field label="Notes">
              <textarea rows="3" placeholder="Terms or extra details" value={form.notes}
                onChange={(e) => set({ notes: e.target.value })} className="a-input resize-none" />
            </Field>
          </form>

          {/* Live preview */}
          <aside className="a-surface2 a-line a-track border-t p-6 lg:overflow-y-auto lg:border-l lg:border-t-0">
            <p className="kpi-label">Repayment plan</p>
            <p className="a-ink mt-1 text-3xl font-extrabold tracking-tight">{monthlyPreview > 0 ? formatCurrency(monthlyPreview) : "—"}</p>
            <p className="a-muted text-xs">per month, deducted from payroll</p>

            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div><dt className="a-faint text-xs">First deduction</dt><dd className="a-ink font-bold">{firstDeduction || "—"}</dd></div>
              <div><dt className="a-faint text-xs">Last deduction</dt><dd className="a-ink font-bold">{preview.length ? preview[preview.length - 1].label : "—"}</dd></div>
            </dl>

            <p className="a-muted mb-2 mt-5 text-xs font-semibold">
              {hasDeductions ? "Current schedule (locked)" : `Schedule${preview.length ? ` · ${preview.length} installments` : ""}`}
            </p>
            {hasDeductions ? (
              <Timeline installments={advance.installments} advanceStatus={advance.status} />
            ) : preview.length === 0 ? (
              <p className="a-faint text-sm">Enter an amount, months and a start to preview the schedule.</p>
            ) : (
              <ol className="grid grid-cols-2 gap-1.5">
                {preview.map((p) => (
                  <li key={p.n} className="a-surface a-line flex items-center justify-between rounded-md border px-2 py-1.5 text-xs">
                    <span className="a-faint font-semibold">#{p.n}</span>
                    <span className="a-ink font-semibold">{p.label}</span>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </div>

        <footer className="a-line a-surface2 flex justify-end gap-2 border-t px-6 py-3">
          <button type="button" onClick={requestClose} disabled={saving} className="a-btn">Cancel</button>
          <button type="submit" form={formId} disabled={saving} className="a-btn a-btn-primary">
            {saving && <Loader2 size={15} className="animate-spin" />}
            {saving ? (isEdit ? "Saving…" : "Creating…") : (isEdit ? "Save changes" : "Create advance / loan")}
          </button>
        </footer>
      </div>
    </div>
  );
};

export default AdminAdvances;