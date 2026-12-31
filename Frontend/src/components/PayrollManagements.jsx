// PayrollManagements.jsx — revamped: bug fixes, dark-mode safe, CSV export, pagination, validation
import React, {
  useState, useEffect, useCallback, useMemo, useRef,
} from "react";
import {
  DollarSign, Download, Search, Calendar, TrendingUp, TrendingDown,
  Users, Clock, FileText, X, Eye, EyeOff, Printer, Mail, CheckCircle,
  AlertCircle, RefreshCw, Banknote, MinusCircle, Percent as PercentIcon,
  Edit3, Gift, PlusCircle, Save, Target, Loader2, ChevronLeft, ChevronRight,
} from "lucide-react";
import PagePreloader from "./PagePreloader";
import toast from "react-hot-toast";
import { useTheme } from "../utils/theme";
import {
  getMonthlyPayroll,
  generatePayroll as generatePayrollAPI,
  updatePayrollStatus as updateStatusAPI,
  bulkUpdatePayrollStatus,
  getPayslip,
  editPayrollRecord as editPayrollAPI,
} from "../services/payrollService";
import ProtectedModule from "./ProtectedModule";
import { DashboardHeader } from "../components/DashboardComponents";

// ─── Styles ────────────────────────────────────────────────────────────────
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
.adv{
  --bg:#EDF0F6; --surface:#FFFFFF; --surface2:#F5F7FB; --hover:#F0F3F9; --line:#DCE2EC;
  --ink:#10172A; --muted:#5A6479; --faint:#8992A6;
  --accent:#2B50E6; --accent-ink:#FFFFFF; --accent-soft:#E7ECFF;
  --s-active:#12986A; --s-on_hold:#D98E06; --s-pending_approval:#2D8AD9; --s-completed:#8992A6; --s-cancelled:#DC4A5A;
  --purple:#7C4DDB;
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
  --purple:#A98BF2;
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
.a-input.is-invalid{border-color:var(--s-cancelled)}
.a-input::placeholder{color:var(--faint)}
.a-input:focus{outline:2px solid var(--accent);outline-offset:-1px;border-color:transparent}
.a-input:disabled{background:var(--surface2);color:var(--faint);cursor:not-allowed}
.a-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:.5rem .875rem;border-radius:8px;font-size:.875rem;font-weight:600;transition:background .15s,filter .15s;white-space:nowrap}
.a-btn:hover:not(:disabled){background:var(--hover)}
.a-btn:disabled{opacity:.55;cursor:not-allowed}
.a-btn-sm{padding:.35rem .6rem;font-size:.75rem;border-radius:7px}
.a-btn-primary{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.a-btn-primary:hover:not(:disabled){background:var(--accent);filter:brightness(1.08)}
.a-btn-ghost{border-color:transparent;background:transparent}
.adv button:focus-visible,.adv select:focus-visible,.adv input:focus-visible,.adv textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.a-track::-webkit-scrollbar{height:8px;width:8px}
.a-track::-webkit-scrollbar-thumb{background:var(--line);border-radius:8px}

/* Semantic tones — work in light and dark */
.tone-ok{--t:var(--s-active)} .tone-warn{--t:var(--s-on_hold)} .tone-info{--t:var(--s-pending_approval)}
.tone-bad{--t:var(--s-cancelled)} .tone-mute{--t:var(--s-completed)} .tone-accent{--t:var(--accent)} .tone-purple{--t:var(--purple)}
.t-text{color:var(--t)}
.t-dot{background:var(--t)}
.chip{display:inline-flex;align-items:center;gap:.25rem;padding:.125rem .5rem;border-radius:999px;font-size:.6875rem;font-weight:700;color:var(--t);background:color-mix(in srgb,var(--t) 13%,transparent)}
.chip-sq{border-radius:6px;padding:.1rem .4rem}
.tint{background:color-mix(in srgb,var(--t) 10%,transparent);color:var(--t);border:1px solid color-mix(in srgb,var(--t) 28%,transparent)}
.tint-solid{background:var(--t);color:#fff;border-color:transparent}
.status-select{width:100%;border-radius:8px;padding:.3rem .45rem;font-size:.75rem;font-weight:700;cursor:pointer;color:var(--t);background:color-mix(in srgb,var(--t) 12%,transparent);border:1px solid color-mix(in srgb,var(--t) 28%,transparent)}
.status-select option{background:var(--surface);color:var(--ink)}
.pill{display:inline-flex;align-items:center;gap:.4rem;padding:.35rem .7rem;border-radius:999px;font-size:.75rem;font-weight:700;border:1px solid var(--line);background:var(--surface);color:var(--muted);transition:all .15s}
.pill:hover{background:var(--hover)}
.pill[aria-pressed="true"]{background:var(--accent-soft);color:var(--accent);border-color:color-mix(in srgb,var(--accent) 40%,transparent)}
.th{padding:.8rem .75rem;text-align:left;font-size:.6875rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.modal-head{background:var(--accent);color:var(--accent-ink)}
.modal-head-warn{background:var(--s-on_hold);color:#fff}
.sticky-foot{position:sticky;bottom:0;background:var(--surface);border-top:1px solid var(--line)}

@media print{
  body *{visibility:hidden !important}
  .payslip-container,.payslip-container *{visibility:visible !important}
  .payslip-container{position:fixed !important;inset:0 !important;max-height:none !important;max-width:none !important;overflow:visible !important;box-shadow:none !important;border:0 !important;border-radius:0 !important}
  .no-print{display:none !important}
  .modal-head{background:#fff !important;color:#000 !important;border-bottom:2px solid #000}
}
`;

// ─── Helpers ───────────────────────────────────────────────────────────────
const toNum = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const formatCurrency = (amount) => {
  const rounded = Math.round(toNum(amount));
  return `${rounded < 0 ? "-" : ""}Rs. ${Math.abs(rounded).toLocaleString("en-PK")}`;
};

const periodLabel = (year, month) =>
  new Date(year, (month || 1) - 1).toLocaleDateString("en-PK", { month: "long", year: "numeric" });

const isSalesDept = (dept) => String(dept || "").trim().toLowerCase() === "sales";

// total_deductions + advance/loan (single source of truth for every screen)
const getAllDeductions = (r) => toNum(r.total_deductions) + toNum(r.advance_deduction);

const STATUS_OPTIONS = ["pending", "processing", "success", "failed"];
const STATUS_TONE = { pending: "tone-warn", processing: "tone-info", success: "tone-ok", failed: "tone-bad" };
const STATUS_LABEL = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "—");
const PAGE_SIZE = 25;
const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000";

const csvCell = (v) => {
  const s = v == null ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const exportCSV = (rows, year, month) => {
  const header = [
    "Employee Code", "Employee", "Department", "Designation", "Base Salary", "Allowances",
    "Gross Salary", "Present Days", "Absent Days", "Late Days", "Paid Leave Days",
    "Absent Deduction", "Late Deduction", "Advance/Loan Deduction", "Total Deductions",
    "Commission (PKR)", "Bonus", "Adjustment", "Net Salary", "Status",
  ];
  const lines = rows.map((r) => [
    r.employee_code, r.employee_name, r.department, r.designation,
    toNum(r.base_salary), toNum(r.total_allowances), toNum(r.gross_salary),
    toNum(r.present_days), toNum(r.absent_days), toNum(r.late_days), toNum(r.leave_days),
    toNum(r.absent_deduction), toNum(r.late_deduction), toNum(r.advance_deduction),
    getAllDeductions(r), toNum(r.commission_amount_pkr), toNum(r.bonus),
    toNum(r.adjustment), toNum(r.net_salary), r.status,
  ]);
  const csv = [header, ...lines].map((l) => l.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `payroll-${year}-${String(month).padStart(2, "0")}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Shared sales-target loader (aborts on unmount / param change)
const useSalesTarget = (enabled, employeeId, month, year) => {
  const [target, setTarget] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !employeeId) return undefined;
    const ctrl = new AbortController();
    setLoading(true);
    (async () => {
      try {
        const token = localStorage.getItem("token");
        const m = month || new Date().getMonth() + 1;
        const y = year || new Date().getFullYear();
        const res = await fetch(
          `${API_BASE}/api/v1/sales-targets/${employeeId}?month=${m}&year=${y}`,
          { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, signal: ctrl.signal },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        setTarget(json.success && json.data ? json.data : null);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Error fetching sales target:", err);
          setTarget(null);
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();
    return () => ctrl.abort();
  }, [enabled, employeeId, month, year]);

  return { target, loading };
};

// Accessible modal shell: Esc to close, scroll lock, click-outside, dialog semantics
const Modal = ({ onClose, label, maxWidth = "max-w-2xl", z = "z-[60]", className = "", children }) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center ${z} p-4`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`a-card a-track w-full ${maxWidth} max-h-[90vh] overflow-y-auto ${className}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};

// ─── Main component ────────────────────────────────────────────────────────
const PayrollManagements = () => {
  const { isDark } = useTheme();
  const theme = isDark ? "dark" : "light";

  const now = new Date();
  const [payrollData, setPayrollData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedRecords, setSelectedRecords] = useState([]);
  const [page, setPage] = useState(1);
  const [error, setError] = useState(null);
  const [hideAmounts, setHideAmounts] = useState(false);

  const [showBulkActionModal, setShowBulkActionModal] = useState(false);
  const [showGenerateConfirm, setShowGenerateConfirm] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const requestId = useRef(0);

  const yearOptions = useMemo(() => {
    const y = new Date().getFullYear();
    return [y - 3, y - 2, y - 1, y, y + 1];
  }, []);

  // ── Fetch (guards against out-of-order responses) ──
  const fetchPayroll = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await getMonthlyPayroll(selectedYear, selectedMonth);
      if (id !== requestId.current) return;
      setPayrollData(data?.records || []);
    } catch (err) {
      if (id !== requestId.current) return;
      console.error("Failed to fetch payroll:", err);
      setError(err.message || "Failed to load payroll data");
      setPayrollData([]);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => { fetchPayroll(); }, [fetchPayroll]);

  // Reset selection & pagination whenever the visible set changes
  useEffect(() => {
    setSelectedRecords([]);
    setPage(1);
  }, [searchQuery, selectedStatus, selectedMonth, selectedYear]);

  const isMonthNotEnded = useMemo(() => {
    const n = new Date();
    return selectedYear * 100 + selectedMonth >= n.getFullYear() * 100 + (n.getMonth() + 1);
  }, [selectedMonth, selectedYear]);

  // ── Actions ──
  const runGenerate = async () => {
    setShowGenerateConfirm(false);
    setGenerating(true);
    setError(null);
    try {
      const result = await generatePayrollAPI(selectedMonth, selectedYear);
      await fetchPayroll();
      const n = result?.processed;
      toast.success(
        typeof n === "number"
          ? `Payroll generated for ${n} employee${n === 1 ? "" : "s"}.`
          : "Payroll generated.",
      );
    } catch (err) {
      console.error("Failed to generate payroll:", err);
      setError(err.message || "Failed to generate payroll");
      toast.error(err.message || "Failed to generate payroll");
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerate = () => {
    if (payrollData.length > 0) setShowGenerateConfirm(true);
    else runGenerate();
  };

  const handleUpdateStatus = useCallback(async (id, status) => {
    let previous;
    setPayrollData((prev) => prev.map((r) => {
      if (r.id !== id) return r;
      previous = r.status;
      return { ...r, status };
    }));
    if (previous === status) return;
    try {
      await updateStatusAPI(id, status);
      toast.success(`Status set to ${status}`);
    } catch (err) {
      console.error("Failed to update status:", err);
      setPayrollData((prev) => prev.map((r) => (r.id === id ? { ...r, status: previous } : r)));
      toast.error(err.message || "Failed to update status");
    }
  }, []);

  const handleBulkUpdate = async (status) => {
    setBulkBusy(true);
    try {
      await bulkUpdatePayrollStatus(selectedRecords, status);
      const ids = new Set(selectedRecords);
      setPayrollData((prev) => prev.map((r) => (ids.has(r.id) ? { ...r, status } : r)));
      toast.success(`${selectedRecords.length} record${selectedRecords.length === 1 ? "" : "s"} marked ${status}`);
      setSelectedRecords([]);
      setShowBulkActionModal(false);
    } catch (err) {
      console.error("Bulk update failed:", err);
      toast.error(err.message || "Bulk update failed");
    } finally {
      setBulkBusy(false);
    }
  };

  const handleViewPayslip = async (record) => {
    try {
      const data = await getPayslip(record.id);
      setSelectedEmployee({ ...record, ...data });
    } catch (err) {
      console.error("Payslip fetch failed, using table data:", err);
      toast("Showing summary data — full payslip could not be loaded.", { icon: "⚠️" });
      setSelectedEmployee(record);
    }
  };

  // Returns true on success so the modal knows whether it may close
  const handleSaveEdit = async (id, data) => {
    try {
      const result = await editPayrollAPI(id, data);
      const pick = (r, k) => result?.[k] ?? data?.[k] ?? r[k];
      setPayrollData((prev) => prev.map((r) => (r.id !== id ? r : {
        ...r,
        bonus: pick(r, "bonus"), bonus_reason: pick(r, "bonus_reason"),
        adjustment: pick(r, "adjustment"), adjustment_reason: pick(r, "adjustment_reason"),
        net_sales: pick(r, "net_sales"), commission_percentage: pick(r, "commission_percentage"),
        commission_amount_usd: pick(r, "commission_amount_usd"),
        commission_amount_pkr: pick(r, "commission_amount_pkr"),
        dollar_conversion_rate: pick(r, "dollar_conversion_rate"),
        net_salary: pick(r, "net_salary"),
      })));
      setEditingRecord(null);
      toast.success("Payroll updated successfully!");
      return true;
    } catch (err) {
      console.error("Failed to edit payroll:", err);
      toast.error(err.message || "Failed to update payroll");
      return false;
    }
  };

  // ── Derived data ──
  const stats = useMemo(() => {
    const byStatus = Object.fromEntries(STATUS_OPTIONS.map((s) => [s, { count: 0, amount: 0 }]));
    let totalPayroll = 0, totalDeductions = 0, absentDed = 0, lateDed = 0, advDed = 0;
    payrollData.forEach((r) => {
      const net = toNum(r.net_salary);
      totalPayroll += net;
      totalDeductions += getAllDeductions(r);
      absentDed += toNum(r.absent_deduction);
      lateDed += toNum(r.late_deduction);
      advDed += toNum(r.advance_deduction);
      if (byStatus[r.status]) {
        byStatus[r.status].count += 1;
        byStatus[r.status].amount += net;
      }
    });
    return {
      totalPayroll, totalDeductions, absentDed, lateDed, advDed, byStatus,
      totalEmployees: payrollData.length,
      avgSalary: payrollData.length ? totalPayroll / payrollData.length : 0,
    };
  }, [payrollData]);

  const filteredPayroll = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return payrollData.filter((r) => {
      const matchesSearch = !q
        || r.employee_name?.toLowerCase().includes(q)
        || String(r.employee_code || "").toLowerCase().includes(q)
        || r.department?.toLowerCase().includes(q);
      const matchesStatus = selectedStatus === "All" || r.status === selectedStatus;
      return matchesSearch && matchesStatus;
    });
  }, [payrollData, searchQuery, selectedStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredPayroll.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedPayroll = useMemo(
    () => filteredPayroll.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredPayroll, safePage],
  );

  const selectedSet = useMemo(() => new Set(selectedRecords), [selectedRecords]);
  const allSelected = filteredPayroll.length > 0 && filteredPayroll.every((r) => selectedSet.has(r.id));
  const someSelected = selectedRecords.length > 0 && !allSelected;

  const toggleSelectAll = () => setSelectedRecords(allSelected ? [] : filteredPayroll.map((r) => r.id));
  const toggleSelectOne = (id) =>
    setSelectedRecords((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));

  const money = (v) => (hideAmounts ? "Rs. ••••••" : formatCurrency(v));
  const livePayslip = selectedEmployee
    ? { ...selectedEmployee, status: payrollData.find((r) => r.id === selectedEmployee.id)?.status ?? selectedEmployee.status }
    : null;

  const handleExport = () => {
    if (!filteredPayroll.length) { toast.error("Nothing to export."); return; }
    exportCSV(filteredPayroll, selectedYear, selectedMonth);
    toast.success(`Exported ${filteredPayroll.length} record${filteredPayroll.length === 1 ? "" : "s"}.`);
  };

  // ── Render ──
  return (
    <div className="adv flex h-[100dvh] flex-col overflow-hidden" data-theme={theme}>
      <style>{THEME_CSS}</style>

      {/* Header — always visible, outside the protection gate */}
      <DashboardHeader
        title="Payroll Management"
        subtitle={`${periodLabel(selectedYear, selectedMonth)} • ${payrollData.length} employee${payrollData.length === 1 ? "" : "s"}`}
      />

      {/* Protected content area — sits below header with proper margin */}
      <div className="min-h-0 flex-1 overflow-hidden">
        <ProtectedModule
          moduleName="payroll"
          title="Payroll Management"
          description="Sensitive salary and payment information. Access requires security verification."
        >
          <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
            {/* Action toolbar */}
            <div className="a-surface a-line flex flex-wrap items-center gap-3 border-b px-4 py-3 lg:px-6">
              <button
                onClick={() => setHideAmounts((v) => !v)}
                className="a-btn"
                aria-pressed={hideAmounts}
                title={hideAmounts ? "Show amounts" : "Hide amounts"}
              >
                {hideAmounts ? <EyeOff size={15} /> : <Eye size={15} />}
                <span className="hidden md:inline">{hideAmounts ? "Show amounts" : "Hide amounts"}</span>
              </button>
              <button onClick={fetchPayroll} className="a-btn" disabled={loading} aria-label="Refresh">
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button onClick={handleExport} className="a-btn" disabled={loading || !filteredPayroll.length}>
                <Download size={15} />
                <span className="hidden sm:inline">Export CSV</span>
              </button>
              <button
                onClick={handleGenerate}
                disabled={generating || loading || isMonthNotEnded}
                title={isMonthNotEnded ? "Payroll can be generated only after the month has ended" : "Generate payroll"}
                className="a-btn a-btn-primary ml-auto"
              >
                {generating ? <Loader2 size={15} className="animate-spin" /> : <Banknote size={15} />}
                {generating ? "Generating…" : "Generate payroll"}
              </button>
            </div>

            <main className="a-track flex-1 overflow-y-auto">
              <div className="flex flex-col gap-4 p-4 lg:p-6">
                {isMonthNotEnded && (
                  <div className="a-card tone-warn flex items-start gap-3 p-4 text-sm" style={{ borderColor: "var(--t)" }}>
                    <Calendar size={18} className="t-text mt-0.5 flex-shrink-0" />
                    <p className="a-ink">
                      <span className="font-bold">{periodLabel(selectedYear, selectedMonth)} hasn't ended yet.</span>{" "}
                      <span className="a-muted">
                        Payroll can only be generated after the month is complete. Salary for this month is issued around the 5th of the following month.
                      </span>
                    </p>
                  </div>
                )}

                {error && (
                  <div role="alert" className="a-card tone-bad flex items-center gap-3 p-4 text-sm" style={{ borderColor: "var(--t)" }}>
                    <AlertCircle size={18} className="t-text flex-shrink-0" />
                    <span className="a-ink">{error}</span>
                    <button onClick={fetchPayroll} className="a-btn a-btn-sm ml-auto">Retry</button>
                    <button onClick={() => setError(null)} aria-label="Dismiss" className="a-muted p-1"><X size={16} /></button>
                  </div>
                )}

                {/* KPI cards */}
                <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Payroll summary">
                  <KpiCard
                    tone="tone-accent" icon={<Users size={16} />} label="Total net payroll"
                    value={money(stats.totalPayroll)}
                    sub={`${stats.totalEmployees} employees · avg ${money(stats.avgSalary)}`}
                  />
                  <KpiCard
                    tone="tone-ok" icon={<CheckCircle size={16} />} label="Paid"
                    value={money(stats.byStatus.success.amount)}
                    sub={`${stats.byStatus.success.count} record${stats.byStatus.success.count === 1 ? "" : "s"}`}
                  />
                  <KpiCard
                    tone="tone-warn" icon={<Clock size={16} />} label="Pending"
                    value={money(stats.byStatus.pending.amount + stats.byStatus.processing.amount)}
                    sub={`${stats.byStatus.pending.count} pending · ${stats.byStatus.processing.count} processing`}
                  />
                  <KpiCard
                    tone="tone-bad" icon={<MinusCircle size={16} />} label="Total deductions"
                    value={money(stats.totalDeductions)}
                    sub={`Absent ${money(stats.absentDed)} · Late ${money(stats.lateDed)} · Adv ${money(stats.advDed)}`}
                  />
                </section>

                {/* Toolbar */}
                <section className="a-card p-4">
                  <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(parseInt(e.target.value, 10))}
                        className="a-input !w-auto"
                        aria-label="Month"
                      >
                        {Array.from({ length: 12 }, (_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {new Date(2000, i).toLocaleDateString("en-PK", { month: "long" })}
                          </option>
                        ))}
                      </select>
                      <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(parseInt(e.target.value, 10))}
                        className="a-input !w-auto"
                        aria-label="Year"
                      >
                        {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                    </div>

                    <div className="relative flex-1">
                      <Search className="a-faint pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search by name, code or department…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="a-input with-icon"
                        aria-label="Search payroll"
                      />
                    </div>

                    {selectedRecords.length > 0 && (
                      <div className="flex items-center gap-2">
                        <span className="chip tone-accent">{selectedRecords.length} selected</span>
                        <button onClick={() => setShowBulkActionModal(true)} className="a-btn a-btn-primary a-btn-sm">Bulk actions</button>
                        <button onClick={() => setSelectedRecords([])} className="a-btn a-btn-sm">Clear</button>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                    <button className="pill" aria-pressed={selectedStatus === "All"} onClick={() => setSelectedStatus("All")}>
                      All <span className="opacity-70">{payrollData.length}</span>
                    </button>
                    {STATUS_OPTIONS.map((s) => (
                      <button
                        key={s}
                        className="pill"
                        aria-pressed={selectedStatus === s}
                        onClick={() => setSelectedStatus(s)}
                      >
                        <span className={`${STATUS_TONE[s]} t-dot h-2 w-2 rounded-full`} />
                        {STATUS_LABEL(s)} <span className="opacity-70">{stats.byStatus[s].count}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <PayrollTable
                  data={pagedPayroll}
                  allFiltered={filteredPayroll}
                  loading={loading}
                  onViewPayslip={handleViewPayslip}
                  onUpdateStatus={handleUpdateStatus}
                  onEditPayroll={setEditingRecord}
                  selectedSet={selectedSet}
                  allSelected={allSelected}
                  someSelected={someSelected}
                  onToggleAll={toggleSelectAll}
                  onToggleOne={toggleSelectOne}
                  page={safePage}
                  totalPages={totalPages}
                  onPage={setPage}
                  hasFilters={Boolean(searchQuery) || selectedStatus !== "All"}
                  canGenerate={!isMonthNotEnded}
                />
              </div>
            </main>
          </div>
        </ProtectedModule>
      </div>

      {livePayslip && (
        <PaySlipModal
          payroll={livePayslip}
          onClose={() => setSelectedEmployee(null)}
          onUpdateStatus={handleUpdateStatus}
          onEditPayroll={(r) => { setSelectedEmployee(null); setEditingRecord(r); }}
        />
      )}
      {editingRecord && (
        <EditPayrollModal
          record={editingRecord}
          onClose={() => setEditingRecord(null)}
          onSave={handleSaveEdit}
        />
      )}
      {showBulkActionModal && (
        <BulkActionModal
          onClose={() => !bulkBusy && setShowBulkActionModal(false)}
          onUpdateStatus={handleBulkUpdate}
          selectedCount={selectedRecords.length}
          busy={bulkBusy}
        />
      )}
      {showGenerateConfirm && (
        <Modal onClose={() => setShowGenerateConfirm(false)} label="Regenerate payroll" maxWidth="max-w-md" z="z-[70]">
          <div className="p-6">
            <div className="tone-warn mb-3 flex items-center gap-2">
              <AlertCircle className="t-text h-5 w-5" />
              <h3 className="a-ink text-lg font-bold">Regenerate payroll?</h3>
            </div>
            <p className="a-muted text-sm">
              Records already exist for {periodLabel(selectedYear, selectedMonth)}. Regenerating recalculates them
              from attendance and may overwrite manual bonuses, adjustments or commission edits.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="a-btn" onClick={() => setShowGenerateConfirm(false)}>Cancel</button>
              <button className="a-btn a-btn-primary" onClick={runGenerate}>Regenerate</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

// ─── KPI card ──────────────────────────────────────────────────────────────
const KpiCard = ({ tone, icon, label, value, sub }) => (
  <div className={`a-card ${tone} p-4`}>
    <div className="flex items-center gap-2">
      <span className="tint flex h-7 w-7 items-center justify-center rounded-lg">{icon}</span>
      <p className="a-muted text-xs font-bold">{label}</p>
    </div>
    <p className="a-ink mt-3 truncate text-2xl font-extrabold tracking-tight">{value}</p>
    <p className="a-faint mt-1 truncate text-xs" title={sub}>{sub}</p>
  </div>
);

// ─── Table ─────────────────────────────────────────────────────────────────
const PayrollTable = ({
  data, allFiltered, loading, onViewPayslip, onUpdateStatus, onEditPayroll,
  selectedSet, allSelected, someSelected, onToggleAll, onToggleOne,
  page, totalPages, onPage, hasFilters, canGenerate,
}) => {
  const headerCheckRef = useRef(null);
  useEffect(() => {
    if (headerCheckRef.current) headerCheckRef.current.indeterminate = someSelected;
  }, [someSelected]);

  if (loading) {
    return <PagePreloader loading={true} variant="table" message="Loading payroll data..." />;
  }

  const totalNet = allFiltered.reduce((s, r) => s + toNum(r.net_salary), 0);
  const from = allFiltered.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const to = Math.min(page * PAGE_SIZE, allFiltered.length);

  return (
    <div className="a-card overflow-hidden">
      <div className="a-track overflow-x-auto">
        <table className="w-full min-w-[1200px] table-auto">
          <thead className="a-surface2 a-line border-b">
            <tr>
              <th className="w-12 px-3 py-3">
                <input
                  ref={headerCheckRef}
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleAll}
                  aria-label="Select all filtered records"
                  className="h-4 w-4 cursor-pointer rounded"
                  style={{ accentColor: "var(--accent)" }}
                />
              </th>
              <th className="th w-[210px]">Employee</th>
              <th className="th w-[120px]">Base salary</th>
              <th className="th w-[120px]">Gross salary</th>
              <th className="th w-[150px]">Attendance</th>
              <th className="th w-[170px]">Deductions</th>
              <th className="th w-[120px]">Net salary</th>
              <th className="th w-[120px]">Bonus / Adj</th>
              <th className="th w-[130px]">Status</th>
              <th className="th w-[150px]">Actions</th>
            </tr>
          </thead>
          <tbody className="a-divide divide-y">
            {data.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-6 py-14 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Users className="a-faint h-10 w-10" />
                    <p className="a-ink text-lg font-bold">{hasFilters ? "No matching records" : "No payroll records"}</p>
                    <p className="a-muted text-sm">
                      {hasFilters
                        ? "Try a different search or status filter."
                        : canGenerate
                          ? "Click “Generate payroll” to create records for this month."
                          : "Payroll for this month can be generated once the month has ended."}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((r) => {
                const tone = STATUS_TONE[r.status] || "tone-mute";
                const bonus = toNum(r.bonus);
                const adj = toNum(r.adjustment);
                return (
                  <tr key={r.id} className="a-hover transition-colors duration-150" aria-selected={selectedSet.has(r.id)}>
                    <td className="w-12 px-3 py-3">
                      <input
                        type="checkbox"
                        checked={selectedSet.has(r.id)}
                        onChange={() => onToggleOne(r.id)}
                        aria-label={`Select ${r.employee_name}`}
                        className="h-4 w-4 cursor-pointer rounded"
                        style={{ accentColor: "var(--accent)" }}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="a-soft a-accent flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-extrabold">
                          {(r.employee_name || "?").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="a-ink truncate text-sm font-bold" title={r.employee_name}>{r.employee_name}</div>
                          <div className="a-muted truncate text-xs">
                            {r.employee_code || `ID: ${r.employee_id}`}
                            {r.department ? ` \u2022 ${r.department}` : ""}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="a-ink block text-sm font-semibold">{formatCurrency(r.base_salary)}</span>
                      <span className="a-faint text-xs">{formatCurrency(r.daily_rate)}/day</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="a-accent block text-sm font-semibold">{formatCurrency(r.gross_salary)}</span>
                      {toNum(r.total_allowances) > 0 && (
                        <span className="a-faint text-xs">+{formatCurrency(r.total_allowances)} allow.</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="chip chip-sq tone-ok" title="Present">P:{toNum(r.present_days)}</span>
                        {toNum(r.absent_days) > 0 && (
                          <span className="chip chip-sq tone-bad" title="Unpaid absent (deducted)">A:{r.absent_days}</span>
                        )}
                        {toNum(r.late_days) > 0 && (
                          <span className="chip chip-sq tone-warn" title={`Late (${r.late_deduction_days ?? 0} day deduction)`}>L:{r.late_days}</span>
                        )}
                        {toNum(r.leave_days) > 0 && (
                          <span className="chip chip-sq tone-info" title="Paid leaves (no deduction)">PL:{r.leave_days}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="a-ink block text-sm font-semibold">{formatCurrency(getAllDeductions(r))}</span>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {toNum(r.absent_deduction) > 0 && (
                          <span className="chip chip-sq tone-bad" title="Absent deduction">A:{formatCurrency(r.absent_deduction)}</span>
                        )}
                        {toNum(r.late_deduction) > 0 && (
                          <span className="chip chip-sq tone-warn" title={`${r.late_days} lates = ${r.late_deduction_days} day(s)`}>L:{formatCurrency(r.late_deduction)}</span>
                        )}
                        {toNum(r.advance_deduction) > 0 && (
                          <span className="chip chip-sq tone-purple" title="Advance / loan deduction">Adv:{formatCurrency(r.advance_deduction)}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="a-accent block text-base font-extrabold">{formatCurrency(r.net_salary)}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="space-y-0.5">
                        {bonus > 0 && (
                          <span className="tone-ok t-text block text-xs font-semibold">
                            +{formatCurrency(bonus)} <span className="a-faint font-medium">bonus</span>
                          </span>
                        )}
                        {adj !== 0 && (
                          <span className={`${adj > 0 ? "tone-info" : "tone-bad"} t-text block text-xs font-semibold`}>
                            {adj > 0 ? "+" : ""}{formatCurrency(adj)} <span className="a-faint font-medium">adj</span>
                          </span>
                        )}
                        {bonus <= 0 && adj === 0 && <span className="a-faint text-xs">—</span>}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={r.status}
                        onChange={(e) => onUpdateStatus(r.id, e.target.value)}
                        aria-label={`Status for ${r.employee_name}`}
                        className={`status-select ${tone}`}
                      >
                        {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABEL(s)}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => onViewPayslip(r)} className="a-btn a-btn-sm tone-accent tint" title="View pay slip">
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        <button onClick={() => onEditPayroll(r)} className="a-btn a-btn-sm tone-warn tint" title="Edit bonus / adjustment">
                          <Edit3 className="h-3.5 w-3.5" /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {allFiltered.length > 0 && (
        <div className="a-surface2 a-line flex flex-col gap-2 border-t px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <span className="a-muted">
            Showing <span className="a-ink font-bold">{from}–{to}</span> of{" "}
            <span className="a-ink font-bold">{allFiltered.length}</span> records
            <span className="mx-2 a-faint">|</span>
            Total net: <span className="a-accent font-bold">{formatCurrency(totalNet)}</span>
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button className="a-btn a-btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
                <ChevronLeft size={14} />
              </button>
              <span className="a-muted text-xs font-semibold">Page {page} of {totalPages}</span>
              <button className="a-btn a-btn-sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─── Pay slip ──────────────────────────────────────────────────────────────
const PaySlipModal = ({ payroll, onClose, onUpdateStatus, onEditPayroll }) => {
  const isSales = isSalesDept(payroll.department);

  const commissionPKR = toNum(payroll.commission_amount_pkr)
    || (toNum(payroll.net_sales) * toNum(payroll.commission_percentage) / 100) * toNum(payroll.dollar_conversion_rate);
  const bonus = toNum(payroll.bonus);
  const adj = toNum(payroll.adjustment);
  const email = payroll.employee_email || payroll.email;
  const period = periodLabel(payroll.year, payroll.month);

  const handleEmail = () => {
    if (!email) return;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Pay Slip for ${period}`)}`;
  };

  const attendance = [
    ["Working days", payroll.working_days ?? payroll.days_in_month ?? 0, "tone-accent"],
    ["On-time present", toNum(payroll.present_days), "tone-ok"],
    ["Unpaid absent", toNum(payroll.absent_days), "tone-bad"],
    ["Late", toNum(payroll.late_days), "tone-warn"],
    ["Paid leaves", toNum(payroll.leave_days), "tone-info"],
    ["Total paid leave", toNum(payroll.paid_leave_days), "tone-purple"],
  ];

  return (
    <Modal onClose={onClose} label={`Pay slip for ${payroll.employee_name}`} maxWidth="max-w-4xl" className="payslip-container">
      <div className="modal-head sticky top-0 z-10 rounded-t-[14px] p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-lg bg-white/20 p-2"><FileText className="h-6 w-6" /></div>
            <div>
              <h2 className="text-xl font-extrabold">Pay slip</h2>
              <p className="text-sm opacity-80">{payroll.employee_name} &bull; {period}</p>
            </div>
          </div>
          <div className="no-print flex items-center gap-1">
            <button onClick={() => window.print()} className="rounded-lg p-2 hover:bg-white/20" title="Print / save as PDF" aria-label="Print">
              <Printer className="h-5 w-5" />
            </button>
            <button
              onClick={handleEmail} disabled={!email}
              className="rounded-lg p-2 hover:bg-white/20 disabled:opacity-40"
              title={email ? "Email" : "No email on file"} aria-label="Email"
            >
              <Mail className="h-5 w-5" />
            </button>
            <button onClick={onClose} className="rounded-lg p-2 hover:bg-white/20" aria-label="Close"><X className="h-6 w-6" /></button>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <div className="a-surface2 grid grid-cols-2 gap-4 rounded-xl p-4 md:grid-cols-3">
          {[
            ["Employee ID", payroll.employee_code || payroll.employee_id],
            ["Department", payroll.department || "-"],
            ["Designation", payroll.designation || "-"],
            ["Bank", payroll.bank_name ? `${payroll.bank_name} - ****${String(payroll.account_number || "").slice(-4)}` : "-"],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="a-faint text-xs">{k}</p>
              <p className="a-ink font-semibold">{v}</p>
            </div>
          ))}
          <div>
            <p className="a-faint text-xs">Status</p>
            <span className={`chip ${STATUS_TONE[payroll.status] || "tone-mute"} mt-0.5 !text-xs`}>{STATUS_LABEL(payroll.status)}</span>
          </div>
          <div>
            <p className="a-faint text-xs">Daily rate (base/30)</p>
            <p className="a-ink font-semibold">{formatCurrency(payroll.daily_rate)}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {attendance.map(([label, value, tone]) => (
            <div key={label} className={`${tone} tint rounded-lg p-3 text-center`}>
              <p className="text-xs">{label}</p>
              <p className="text-lg font-extrabold">{value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Earnings */}
          <div className="space-y-3">
            <h3 className="a-ink flex items-center gap-2 font-bold">
              <TrendingUp className="a-accent h-4 w-4" /> Earnings (PKR)
            </h3>
            <div className="space-y-2">
              <Row label="Base salary" value={formatCurrency(payroll.base_salary)} />
              {Array.isArray(payroll.allowances) && payroll.allowances.length > 0 ? (
                payroll.allowances.map((a, i) => (
                  <Row key={i} label={a.name} value={formatCurrency(a.amount)} sub />
                ))
              ) : toNum(payroll.total_allowances) > 0 ? (
                <Row label="Total allowances" value={formatCurrency(payroll.total_allowances)} />
              ) : null}

              <div className="tone-accent tint mt-2 flex justify-between rounded-lg px-3 py-3">
                <span className="a-ink font-bold">Gross salary</span>
                <span className="font-extrabold">{formatCurrency(payroll.gross_salary)}</span>
              </div>

              {isSales && commissionPKR > 0 && (
                <div className="tone-ok tint flex justify-between rounded-lg px-3 py-2">
                  <div>
                    <span className="flex items-center gap-1 text-sm font-semibold"><DollarSign className="h-3.5 w-3.5" /> Sales commission</span>
                    {toNum(payroll.net_sales) > 0 && (
                      <div className="mt-0.5 text-[10px] opacity-80">
                        Net sales: ${toNum(payroll.net_sales).toLocaleString()} × {toNum(payroll.commission_percentage)}% × Rs.{toNum(payroll.dollar_conversion_rate) || 280}
                      </div>
                    )}
                  </div>
                  <span className="font-bold">+{formatCurrency(commissionPKR)}</span>
                </div>
              )}

              {bonus > 0 && (
                <div className="a-line flex justify-between border-b py-2">
                  <div>
                    <span className="tone-ok t-text flex items-center gap-1 text-sm"><Gift className="h-3.5 w-3.5" /> Bonus</span>
                    {payroll.bonus_reason && <div className="a-faint mt-0.5 text-[10px]">({payroll.bonus_reason})</div>}
                  </div>
                  <span className="tone-ok t-text font-semibold">+{formatCurrency(bonus)}</span>
                </div>
              )}

              {adj !== 0 && (
                <div className="a-line flex justify-between border-b py-2">
                  <span className="tone-info t-text flex items-center gap-1 text-sm">
                    <PlusCircle className="h-3.5 w-3.5" /> Adjustment
                    {payroll.adjustment_reason && <span className="a-faint ml-1 text-xs">({payroll.adjustment_reason})</span>}
                  </span>
                  <span className={`${adj > 0 ? "tone-info" : "tone-bad"} t-text font-semibold`}>
                    {adj > 0 ? "+" : ""}{formatCurrency(adj)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Deductions */}
          <div className="space-y-3">
            <h3 className="a-ink flex items-center gap-2 font-bold">
              <TrendingDown className="h-4 w-4" style={{ color: "var(--s-cancelled)" }} /> Deductions (PKR)
            </h3>
            <div className="space-y-2">
              {toNum(payroll.absent_deduction) > 0 && (
                <Row
                  label={`Unpaid absent (${payroll.absent_days} day${toNum(payroll.absent_days) !== 1 ? "s" : ""})`}
                  value={formatCurrency(payroll.absent_deduction)} tone="tone-bad"
                />
              )}
              {toNum(payroll.late_deduction) > 0 && (
                <Row
                  label={`Late (${payroll.late_days} late${toNum(payroll.late_days) !== 1 ? "s" : ""} = ${payroll.late_deduction_days} day${toNum(payroll.late_deduction_days) !== 1 ? "s" : ""})`}
                  value={formatCurrency(payroll.late_deduction)} tone="tone-warn"
                />
              )}
              {toNum(payroll.leave_deduction) > 0 && (
                <Row
                  label={payroll.unpaid_leave_days != null ? `Unpaid leave (${payroll.unpaid_leave_days} days)` : "Unpaid leave"}
                  value={formatCurrency(payroll.leave_deduction)} tone="tone-purple"
                />
              )}
              {toNum(payroll.advance_deduction) > 0 && (
                <Row label="Advance / loan deduction" value={formatCurrency(payroll.advance_deduction)} tone="tone-purple" />
              )}
              {getAllDeductions(payroll) === 0 && <p className="a-faint py-2 text-sm">No deductions this month</p>}
              <div className="tone-bad tint mt-2 flex justify-between rounded-lg px-3 py-3">
                <span className="a-ink font-bold">Total deductions</span>
                <span className="font-extrabold">{formatCurrency(getAllDeductions(payroll))}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="a-soft rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="a-accent text-sm font-semibold">Net salary (PKR)</p>
              <p className="a-accent text-3xl font-extrabold">{formatCurrency(payroll.net_salary)}</p>
              <p className="a-muted mt-1 text-xs">
                Base ({formatCurrency(payroll.base_salary)}) + Allowances ({formatCurrency(payroll.total_allowances)})
                {isSales && commissionPKR > 0 && ` + Commission (${formatCurrency(commissionPKR)})`}
                {bonus > 0 && ` + Bonus (${formatCurrency(bonus)})`}
                {adj !== 0 && ` ${adj > 0 ? "+" : "−"} Adj (${formatCurrency(Math.abs(adj))})`}
                {` − Deductions (${formatCurrency(payroll.total_deductions)})`}
                {toNum(payroll.advance_deduction) > 0 && ` − Advance/Loan (${formatCurrency(payroll.advance_deduction)})`}
              </p>
            </div>
            <button onClick={() => onEditPayroll(payroll)} className="a-btn no-print tone-warn tint">
              <Edit3 className="h-4 w-4" /> Edit
            </button>
          </div>
        </div>

        {payroll.notes && (
          <div className="a-surface2 rounded-xl p-4">
            <p className="a-faint mb-1 text-xs">Notes</p>
            <p className="a-ink text-sm">{payroll.notes}</p>
          </div>
        )}

        <div className="a-line no-print flex justify-end gap-3 border-t pt-4">
          <button onClick={onClose} className="a-btn">Close</button>
          {payroll.status === "pending" && (
            <button
              onClick={() => { onUpdateStatus(payroll.id, "success"); onClose(); }}
              className="a-btn tone-ok tint-solid"
            >
              <CheckCircle className="h-4 w-4" /> Mark as success
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};

const Row = ({ label, value, sub, tone }) => (
  <div className={`a-line flex justify-between border-b ${sub ? "py-1 pl-4" : "py-2"} ${tone || ""}`}>
    <span className={`${sub ? "a-muted text-xs" : "a-muted text-sm"}`}>{label}</span>
    <span className={`${sub ? "a-muted text-xs" : tone ? "t-text font-semibold" : "a-ink font-semibold"}`}>{value}</span>
  </div>
);

// ─── Bulk actions ──────────────────────────────────────────────────────────
const BulkActionModal = ({ onClose, onUpdateStatus, selectedCount, busy }) => (
  <Modal onClose={onClose} label="Bulk update status" maxWidth="max-w-md">
    <div className="p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="a-ink text-xl font-extrabold">Bulk update status</h3>
        <button onClick={onClose} disabled={busy} className="a-hover rounded-lg p-2" aria-label="Close">
          <X className="a-muted h-5 w-5" />
        </button>
      </div>
      <p className="a-muted mb-4 text-sm">
        Update payment status for {selectedCount} selected record{selectedCount !== 1 ? "s" : ""}.
      </p>
      <div className="mb-4 grid grid-cols-2 gap-3">
        {STATUS_OPTIONS.map((s) => (
          <button
            key={s}
            disabled={busy}
            onClick={() => onUpdateStatus(s)}
            className={`a-btn py-3 ${STATUS_TONE[s]} tint`}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {STATUS_LABEL(s)}
          </button>
        ))}
      </div>
      <button onClick={onClose} disabled={busy} className="a-btn w-full py-3">Cancel</button>
    </div>
  </Modal>
);

// ─── Edit payroll ──────────────────────────────────────────────────────────
const Field = ({ label, icon, hint, error, children }) => (
  <div>
    <label className="a-ink mb-2 flex items-center gap-2 text-sm font-semibold">{icon}{label}</label>
    {children}
    {error ? <p className="mt-1 text-xs" style={{ color: "var(--s-cancelled)" }}>{error}</p>
      : hint ? <p className="a-faint mt-1 text-xs">{hint}</p> : null}
  </div>
);

const EditPayrollModal = ({ record, onClose, onSave }) => {
  const [bonus, setBonus] = useState(String(record.bonus ?? 0));
  const [bonusReason, setBonusReason] = useState(record.bonus_reason || "");
  const [adjustment, setAdjustment] = useState(String(record.adjustment ?? 0));
  const [adjustmentReason, setAdjustmentReason] = useState(record.adjustment_reason || "");
  const [netSales, setNetSales] = useState(String(record.net_sales ?? 0));
  const [commissionPct, setCommissionPct] = useState(String(record.commission_percentage ?? 0));
  const [rate, setRate] = useState(String(record.dollar_conversion_rate ?? 280));
  const [saving, setSaving] = useState(false);

  const isSales = isSalesDept(record.department);
  const { target: salesTarget, loading: targetLoading } =
    useSalesTarget(isSales, record.employee_id, record.month, record.year);

  const grossSalary = toNum(record.gross_salary);
  const totalDeductions = toNum(record.total_deductions);
  const advanceDeduction = toNum(record.advance_deduction);

  const commissionUSD = isSales ? toNum(netSales) * (toNum(commissionPct) / 100) : 0;
  const commissionPKR = isSales ? commissionUSD * (toNum(rate) || 280) : 0;

  const previewNet = grossSalary + toNum(bonus) + commissionPKR + toNum(adjustment) - totalDeductions - advanceDeduction;

  const errors = {};
  if (toNum(bonus) < 0) errors.bonus = "Bonus cannot be negative.";
  if (isSales) {
    if (toNum(netSales) < 0) errors.netSales = "Net sales cannot be negative.";
    if (toNum(commissionPct) < 0 || toNum(commissionPct) > 100) errors.commission = "Enter a value between 0 and 100.";
    if (toNum(rate) <= 0) errors.rate = "Rate must be greater than 0.";
  }
  const hasErrors = Object.keys(errors).length > 0;

  const handleSave = async () => {
    if (hasErrors) return;
    setSaving(true);
    const payload = {
      bonus: toNum(bonus),
      bonus_reason: bonusReason.trim() || null,
      adjustment: toNum(adjustment),
      adjustment_reason: adjustmentReason.trim() || null,
    };
    if (isSales) {
      payload.net_sales = toNum(netSales);
      payload.commission_percentage = toNum(commissionPct);
      payload.commission_amount_usd = commissionUSD;
      payload.commission_amount_pkr = commissionPKR;
      payload.dollar_conversion_rate = toNum(rate) || 280;
      payload.month = record.month;
      payload.year = record.year;
    }
    const ok = await onSave(record.id, payload);
    if (!ok) setSaving(false);
  };

  const targetPct = salesTarget && toNum(salesTarget.monthly_target) > 0
    ? Math.min(100, Math.round((toNum(salesTarget.achieved) / toNum(salesTarget.monthly_target)) * 100))
    : 0;

  return (
    <Modal onClose={() => !saving && onClose()} label={`Edit payroll for ${record.employee_name}`} z="z-[70]">
      <div className="modal-head sticky top-0 z-10 rounded-t-[14px] p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-white/20 p-2"><Edit3 className="h-5 w-5" /></div>
            <div>
              <h2 className="text-lg font-extrabold">Edit payroll</h2>
              <p className="text-sm opacity-90">{record.employee_name} &bull; {periodLabel(record.year, record.month)}</p>
            </div>
          </div>
          <button onClick={onClose} disabled={saving} className="rounded-lg p-2 hover:bg-white/20" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="space-y-5 p-6">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="a-surface2 rounded-lg p-3">
            <p className="a-faint text-xs">Gross salary</p>
            <p className="a-ink text-lg font-extrabold">{formatCurrency(grossSalary)}</p>
          </div>
          <div className="tone-bad tint rounded-lg p-3">
            <p className="text-xs">Deductions</p>
            <p className="text-lg font-extrabold">{formatCurrency(totalDeductions + advanceDeduction)}</p>
            {advanceDeduction > 0 && <p className="mt-0.5 text-[10px] opacity-80">incl. {formatCurrency(advanceDeduction)} adv/loan</p>}
          </div>
          <div className="tone-accent tint rounded-lg p-3">
            <p className="text-xs">Current net</p>
            <p className="text-lg font-extrabold">{formatCurrency(record.net_salary)}</p>
          </div>
        </div>

        {isSales && (
          <>
            <div className="tone-purple tint rounded-xl p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-bold"><Target className="h-4 w-4" /> Monthly sales target</h3>
                {targetLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              </div>
              {salesTarget ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      ["Target", `$${toNum(salesTarget.monthly_target).toLocaleString()}`, null],
                      ["Achieved", `$${toNum(salesTarget.achieved).toLocaleString()}`, `${toNum(salesTarget.sales_count)} sales`],
                      ["Remaining", `$${Math.max(0, toNum(salesTarget.remaining)).toLocaleString()}`, null],
                    ].map(([k, v, s]) => (
                      <div key={k} className="a-surface rounded-lg p-2 text-center">
                        <p className="a-faint text-[10px]">{k}</p>
                        <p className="a-ink text-sm font-extrabold">{v}</p>
                        {s && <p className="a-faint text-[9px]">({s})</p>}
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs"><span>Target progress</span><span>{targetPct}%</span></div>
                    <div className="h-2 w-full rounded-full" style={{ background: "color-mix(in srgb,var(--t) 22%,transparent)" }}>
                      <div className="t-dot h-2 rounded-full transition-all duration-500" style={{ width: `${targetPct}%` }} />
                    </div>
                  </div>
                  {salesTarget.exceeded && (
                    <div className="tone-ok tint flex items-center gap-2 rounded-lg p-2">
                      <CheckCircle className="h-4 w-4" />
                      <span className="text-xs font-semibold">Target exceeded by ${Math.abs(toNum(salesTarget.remaining)).toLocaleString()}!</span>
                    </div>
                  )}
                  {salesTarget.notes && (
                    <div className="tone-warn tint rounded-lg p-2 text-[11px]">Note: {salesTarget.notes}</div>
                  )}
                </div>
              ) : (
                <div className="a-surface rounded-lg py-4 text-center">
                  <Target className="a-faint mx-auto mb-2 h-8 w-8" />
                  <p className="a-muted text-sm">{targetLoading ? "Loading target…" : "No target set for this month"}</p>
                  {!targetLoading && <p className="a-faint mt-1 text-xs">Set a target in Sales Management</p>}
                </div>
              )}
            </div>

            <div className="tone-accent tint rounded-xl p-4">
              <h3 className="mb-3 flex items-center gap-2 font-bold"><DollarSign className="h-4 w-4" /> Sales commission calculation</h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Net sales ($)" icon={<TrendingUp className="a-accent h-4 w-4" />} hint="Total sales in USD for this month" error={errors.netSales}>
                  <input type="number" min="0" step="100" value={netSales} onChange={(e) => setNetSales(e.target.value)}
                    className={`a-input text-lg font-medium ${errors.netSales ? "is-invalid" : ""}`} />
                </Field>
                <Field label="Commission (%)" icon={<PercentIcon className="h-4 w-4" style={{ color: "var(--s-active)" }} />} hint="Rate on net sales" error={errors.commission}>
                  <input type="number" min="0" max="100" step="0.5" value={commissionPct} onChange={(e) => setCommissionPct(e.target.value)}
                    className={`a-input text-lg font-medium ${errors.commission ? "is-invalid" : ""}`} />
                </Field>
                <Field label="USD to PKR rate" icon={<DollarSign className="h-4 w-4" style={{ color: "var(--purple)" }} />} hint="Conversion rate" error={errors.rate}>
                  <input type="number" min="0" step="1" value={rate} onChange={(e) => setRate(e.target.value)}
                    className={`a-input text-lg font-medium ${errors.rate ? "is-invalid" : ""}`} />
                </Field>
              </div>

              {commissionUSD > 0 && !hasErrors && (
                <div className="tone-ok tint mt-3 space-y-2 rounded-lg p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Commission (USD)</span>
                    <span className="text-lg font-extrabold">${commissionUSD.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-xs opacity-80">
                    <span>${toNum(netSales).toLocaleString()} × {toNum(commissionPct)}%</span>
                  </div>
                  <div className="my-1 border-t" style={{ borderColor: "color-mix(in srgb,var(--t) 30%,transparent)" }} />
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Commission (PKR)</span>
                    <span className="text-xl font-extrabold">{formatCurrency(commissionPKR)}</span>
                  </div>
                  <div className="flex justify-between text-xs opacity-80">
                    <span>${commissionUSD.toLocaleString(undefined, { maximumFractionDigits: 2 })} × Rs. {toNum(rate)}</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        <Field label="Bonus amount (PKR)" icon={<Gift className="h-4 w-4" style={{ color: "var(--s-active)" }} />}
          hint="Extra amount given as a bonus (e.g. performance, Eid)" error={errors.bonus}>
          <input type="number" min="0" step="100" value={bonus} onChange={(e) => setBonus(e.target.value)}
            className={`a-input text-lg font-medium ${errors.bonus ? "is-invalid" : ""}`} />
        </Field>

        <Field label="Bonus reason" icon={<FileText className="h-4 w-4" style={{ color: "var(--s-active)" }} />}>
          <input type="text" value={bonusReason} onChange={(e) => setBonusReason(e.target.value)}
            placeholder="e.g. Performance bonus, Eid bonus, Quarterly incentive…" className="a-input" />
        </Field>

        <Field label="Adjustment (PKR)" icon={<PlusCircle className="a-accent h-4 w-4" />}
          hint="Correction or extra amount (negative values reduce pay)">
          <input type="number" step="100" value={adjustment} onChange={(e) => setAdjustment(e.target.value)}
            className="a-input text-lg font-medium" />
        </Field>

        <Field label="Adjustment reason (optional)">
          <input type="text" value={adjustmentReason} onChange={(e) => setAdjustmentReason(e.target.value)}
            placeholder="e.g. Overtime payment, Travel reimbursement…" className="a-input" />
        </Field>

        <div className="tone-accent tint rounded-xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Updated net salary</span>
            <span className="text-2xl font-extrabold">{formatCurrency(previewNet)}</span>
          </div>
          <p className="mt-1 text-xs opacity-80">
            {formatCurrency(grossSalary)} + {formatCurrency(toNum(bonus))} (bonus)
            {isSales && commissionPKR > 0 && ` + ${formatCurrency(commissionPKR)} (commission)`}
            {toNum(adjustment) !== 0 && ` ${toNum(adjustment) > 0 ? "+" : "−"} ${formatCurrency(Math.abs(toNum(adjustment)))} (adj)`}
            {` − ${formatCurrency(totalDeductions)} (deductions)`}
            {advanceDeduction > 0 && ` − ${formatCurrency(advanceDeduction)} (advance/loan)`}
          </p>
          {previewNet < 0 && (
            <p className="mt-2 text-xs font-semibold" style={{ color: "var(--s-cancelled)" }}>
              Warning: this results in a negative net salary.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onClose} disabled={saving} className="a-btn">Cancel</button>
          <button onClick={handleSave} disabled={saving || hasErrors} className="a-btn a-btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default PayrollManagements;