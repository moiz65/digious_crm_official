// InvoiceManagement.jsx — Professional revamp: theme tokens follow the app theme (isDark), bugs fixed.
// Rendered inside the existing app layout — it does NOT render its own Sidebar.
import React, {
  useState, useEffect, useRef, useCallback, useMemo,
} from "react";
import pdfLogo from "../digious_logo.png";
import { endpoints, apiRequest } from "../config/api";
import PagePreloader from "./PagePreloader";
import { useTheme } from "../utils/theme";
import {
  CheckCircle, Download, Search, Calendar, TrendingUp, AlertCircle,
  BarChart3, X, ChevronLeft, ChevronRight, Users, FileText, DollarSign,
  Printer, Send, Edit, Trash2, Plus, Receipt, Mail, Phone, MapPin,
  Check, AlertTriangle, UserPlus, Building2, RefreshCw, Eye, Zap,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════════════════
   THEME TOKENS (driven by useTheme().isDark from the app layout)
   ═══════════════════════════════════════════════════════════════════════════ */
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
.adv{
  --bg:#EDF0F6; --surface:#FFFFFF; --surface2:#F5F7FB; --hover:#F0F3F9; --line:#DCE2EC;
  --ink:#10172A; --muted:#5A6479; --faint:#8992A6;
  --accent:#2B50E6; --accent-ink:#FFFFFF; --accent-soft:#E7ECFF;
  --s-active:#12986A; --s-on_hold:#D98E06; --s-pending_approval:#2D8AD9; --s-completed:#8992A6; --s-cancelled:#DC4A5A; --s-orange:#E4672B;
  --backdrop:rgba(10,14,24,.55);
  --shadow:0 1px 2px rgba(16,23,42,.06),0 8px 24px -12px rgba(16,23,42,.12);
  --shadow-lg:0 24px 60px -20px rgba(16,23,42,.35);
  color-scheme:light;
  font-family:'Manrope',system-ui,-apple-system,'Segoe UI',sans-serif;
  background:var(--bg); color:var(--ink);
}
.adv[data-theme="dark"]{
  --bg:#0A0D13; --surface:#11161F; --surface2:#161C28; --hover:#1A2131; --line:#222A39;
  --ink:#E8ECF4; --muted:#9AA4B8; --faint:#6A7488;
  --accent:#7D99FF; --accent-ink:#0A1024; --accent-soft:#18213F;
  --s-active:#2FCB8B; --s-on_hold:#F2B13C; --s-pending_approval:#5BA8F0; --s-completed:#7D869A; --s-cancelled:#F0707E; --s-orange:#F58A52;
  --backdrop:rgba(0,0,0,.7);
  --shadow:0 1px 0 rgba(255,255,255,.03) inset,0 10px 30px -14px rgba(0,0,0,.7);
  --shadow-lg:0 30px 70px -20px rgba(0,0,0,.8);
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
.a-input::placeholder{color:var(--faint)}
.a-input:focus{outline:2px solid var(--accent);outline-offset:-1px;border-color:transparent}
.a-input:disabled{background:var(--surface2);color:var(--faint);cursor:not-allowed}
.a-input[aria-invalid="true"]{border-color:var(--s-cancelled)}
.a-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:.5rem .875rem;border-radius:8px;font-size:.875rem;font-weight:600;transition:background .15s,filter .15s,border-color .15s,color .15s;cursor:pointer}
.a-btn:hover:not(:disabled){background:var(--hover)} .a-btn:disabled{opacity:.55;cursor:not-allowed}
.a-btn-primary{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.a-btn-primary:hover:not(:disabled){background:var(--accent);filter:brightness(1.08)}
.a-btn-danger:hover:not(:disabled){color:var(--s-cancelled);border-color:var(--s-cancelled)}
.a-btn-danger-solid{background:var(--s-cancelled);color:#fff;border-color:transparent}
.a-btn-danger-solid:hover:not(:disabled){background:var(--s-cancelled);filter:brightness(1.08)}
.a-icon-btn{padding:.45rem}
.a-pill{display:inline-flex;align-items:center;gap:.375rem;padding:.2rem .65rem;border-radius:999px;font-size:.72rem;font-weight:700;white-space:nowrap;color:var(--c);background:color-mix(in srgb,var(--c) 14%,transparent)}
.a-pill>i{width:6px;height:6px;border-radius:999px;background:var(--c);display:inline-block}
.a-th{position:sticky;top:0;z-index:1}
.adv button:focus-visible,.adv select:focus-visible,.adv input:focus-visible,.adv textarea:focus-visible,.adv a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.a-track::-webkit-scrollbar{height:8px;width:8px}
.a-track::-webkit-scrollbar-thumb{background:var(--line);border-radius:8px}
.a-modal-backdrop{background:var(--backdrop);backdrop-filter:blur(3px)}
.a-modal{box-shadow:var(--shadow-lg)}
.a-tab{position:relative;display:inline-flex;align-items:center;gap:.5rem;padding:.75rem .25rem;font-size:.8125rem;font-weight:600;color:var(--muted);white-space:nowrap;border-bottom:2px solid transparent;margin-bottom:-1px;transition:color .15s,border-color .15s}
.a-tab:hover{color:var(--ink)}
.a-tab[aria-pressed="true"]{color:var(--accent);border-color:var(--accent)}
.a-tab .a-count{background:var(--surface2);color:var(--muted);border-radius:999px;padding:.05rem .45rem;font-size:.6875rem}
.a-tab[aria-pressed="true"] .a-count{background:var(--accent-soft);color:var(--accent)}
.a-row{cursor:pointer}
.a-row:hover td{background:var(--hover)}
.a-seg{display:flex;height:8px;border-radius:999px;overflow:hidden;background:var(--surface2);border:1px solid var(--line)}
@keyframes a-slide{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
.a-slide{animation:a-slide .2s ease-out}
@media (prefers-reduced-motion:reduce){.a-slide{animation:none}}
@keyframes a-pop{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}
.a-pop{animation:a-pop .16s ease-out}
@media (prefers-reduced-motion:reduce){.a-pop{animation:none}.adv .animate-spin{animation:none}}
`;

/* ═══════════════════════════════════════════════════════════════════════════
   UTILITIES
   ═══════════════════════════════════════════════════════════════════════════ */
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const formatCurrency = (amount) =>
  `Rs. ${num(amount).toLocaleString("en-PK", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

const parseDateOnly = (dateString) => {
  if (!dateString) return null;
  const str = String(dateString).split("T")[0].split(" ")[0];
  const [year, month, day] = str.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
};

const getLocalDateString = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const toDateInputValue = (dateString) => {
  if (!dateString) return "";
  const str = String(dateString).split("T")[0].split(" ")[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const date = parseDateOnly(dateString);
  return date ? getLocalDateString(date) : "";
};

const addDaysToDateString = (dateString, days) => {
  const date = parseDateOnly(dateString) || new Date();
  date.setDate(date.getDate() + days);
  return getLocalDateString(date);
};

const formatDate = (dateString) => {
  const date = parseDateOnly(dateString);
  if (!date) return "-";
  return date.toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
};

const itemAmount = (item) =>
  item.amount != null && item.amount !== "" ? num(item.amount) : num(item.quantity) * num(item.unit_price);

const balanceOf = (inv) => {
  if (inv.status === "Paid" || inv.status === "Cancelled") return 0;
  return Math.max(0, num(inv.total_amount) - num(inv.paid_amount));
};

// Days past due (0 when not past due). Settled / non-billable invoices never count.
const daysOverdue = (inv) => {
  if (["Paid", "Cancelled", "Draft"].includes(inv.status)) return 0;
  const due = parseDateOnly(inv.due_date);
  const today = parseDateOnly(getLocalDateString());
  if (!due || !today || due >= today) return 0;
  return Math.round((today - due) / 86400000);
};

const STATUS_COLOR = {
  Paid: "var(--s-active)",
  Unpaid: "var(--s-orange)",
  Overdue: "var(--s-cancelled)",
  "Partially Paid": "var(--s-on_hold)",
  Cancelled: "var(--s-completed)",
  Draft: "var(--s-completed)",
  Sent: "var(--s-pending_approval)",
};
const getStatusColor = (s) => STATUS_COLOR[s] || "var(--s-completed)";

// Print window has no CSS variables, so it needs literal colours.
const STATUS_PRINT = {
  Paid: ["#d1fae5", "#047857"], Unpaid: ["#ffedd5", "#c2410c"], Overdue: ["#fee2e2", "#b91c1c"],
  "Partially Paid": ["#fef3c7", "#b45309"], Cancelled: ["#f1f5f9", "#334155"],
  Draft: ["#f3f4f6", "#374151"], Sent: ["#dbeafe", "#1d4ed8"],
};

const PRIORITY_COLOR = { High: "var(--s-cancelled)", Medium: "var(--s-on_hold)", Low: "var(--s-active)" };
const getPriorityColor = (p) => PRIORITY_COLOR[p] || "var(--s-completed)";
const getPriorityIcon = (p) => {
  if (p === "High") return <AlertTriangle size={12} />;
  if (p === "Medium") return <Zap size={12} />;
  return <Check size={12} />;
};

const csvCell = (v) => {
  let s = v == null ? "" : String(v);
  // Neutralise spreadsheet formula injection for text cells.
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

let uidCounter = 0;
const uid = () => `row-${++uidCounter}`;
const blankItem = () => ({ _id: uid(), description: "", amount: "" });

const STATUS_FILTERS = ["All", "Paid", "Unpaid", "Overdue", "Partially Paid", "Draft", "Sent", "Cancelled"];
const PENDING_STATUSES = ["Unpaid", "Overdue", "Partially Paid", "Sent"];

const computeStats = (list) => {
  const s = { count: list.length, billed: 0, collected: 0, outstanding: 0, pendingCount: 0, paidCount: 0, overdueCount: 0, overdueAmount: 0 };
  for (const inv of list) {
    if (inv.status === "Cancelled" || inv.status === "Draft") continue; // not billable
    const total = num(inv.total_amount);
    s.billed += total;
    if (inv.status === "Paid") {
      s.paidCount++;
      s.collected += total;
    } else {
      const paid = inv.status === "Partially Paid" ? Math.min(total, num(inv.paid_amount)) : 0;
      s.collected += paid;
      s.outstanding += Math.max(0, total - paid);
      if (PENDING_STATUSES.includes(inv.status)) s.pendingCount++;
      if (inv.status === "Overdue" || daysOverdue(inv) > 0) {
        s.overdueCount++;
        s.overdueAmount += Math.max(0, total - paid);
      }
    }
  }
  s.rate = s.billed > 0 ? (s.collected / s.billed) * 100 : 0;
  return s;
};

/* ═══════════════════════════════════════════════════════════════════════════
   COMPANY DETAILS
   ═══════════════════════════════════════════════════════════════════════════ */
const COMPANY_DETAILS = {
// ==================== COMPANY DETAILS ====================
const DEFAULT_COMPANY_DETAILS = {
  name: "Digious Solutions",
  phone: "(+92) 33 127 38475",
  email: "digious.info@gmail.com",
  website: "www.digioussolutions.com",
  address: "B-71 Block D, North Nazimabad, Karachi",
  logo: "../assets/digious_logo.png",
  pdf_logo: pdfLogo,
  bank: {
    bankName: "Meezan Bank",
    accountTitle: "DIGIOUS SOLUTIONS",
    accountNumber: "99060107878756",
    iban: "PK49MEZN0099060107878756",
  },
};

/* ═══════════════════════════════════════════════════════════════════════════
   SMALL SHARED UI
   ═══════════════════════════════════════════════════════════════════════════ */
const StatusPill = ({ status }) => (
  <span className="a-pill" style={{ "--c": getStatusColor(status) }}>
    <i />{status}
  </span>
);

const PriorityPill = ({ priority }) => (
  <span className="a-pill" style={{ "--c": getPriorityColor(priority) }}>
    {getPriorityIcon(priority)} {priority || "Medium"}
  </span>
);

const Toast = ({ kind, children, onClose }) => {
  const color = kind === "error" ? "var(--s-cancelled)" : "var(--s-active)";
  const Icon = kind === "error" ? AlertCircle : CheckCircle;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className="a-card a-pop pointer-events-auto flex items-start gap-3 px-4 py-3 text-sm font-medium"
      style={{ borderColor: color, color }}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />
      <span className="min-w-0 flex-1 break-words">{children}</span>
      <button onClick={onClose} aria-label="Dismiss" className="shrink-0"><X size={16} /></button>
    </div>
  );
};

// Only the top-most modal reacts to Escape; body scroll is locked while any is open.
const modalStack = [];
const Modal = ({ onClose, children, maxWidth = "max-w-3xl", label, closeOnBackdrop = true, variant = "dialog" }) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const token = Symbol("modal");
    modalStack.push(token);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && modalStack[modalStack.length - 1] === token) closeRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const i = modalStack.indexOf(token);
      if (i > -1) modalStack.splice(i, 1);
      if (modalStack.length === 0) document.body.style.overflow = prevOverflow;
    };
  }, []);

  const drawer = variant === "drawer";
  return (
    <div
      className={`a-modal-backdrop fixed inset-0 z-50 flex ${drawer ? "justify-end" : "items-center justify-center p-4"}`}
      onMouseDown={(e) => { if (closeOnBackdrop && e.target === e.currentTarget) onClose(); }}
    >
      <div role="dialog" aria-modal="true" aria-label={label}
        className={drawer
          ? `a-modal a-slide relative h-full w-full overflow-y-auto border-l ${maxWidth}`
          : `a-card a-modal a-pop relative max-h-[92vh] w-full overflow-y-auto ${maxWidth}`}
        style={drawer ? { background: "var(--surface)", borderColor: "var(--line)" } : undefined}>
        {children}
      </div>
    </div>
  );
};

const ModalHeader = ({ icon: Icon, title, subtitle, onClose }) => (
  <div className="a-line sticky top-0 z-10 flex items-center gap-3 border-b px-5 py-4" style={{ background: "var(--surface)" }}>
    {Icon && <div className="a-soft a-accent flex h-10 w-10 items-center justify-center rounded-xl"><Icon size={18} /></div>}
    <div className="min-w-0">
      <h2 className="a-ink truncate text-lg font-extrabold tracking-tight">{title}</h2>
      {subtitle && <p className="a-muted truncate text-xs">{subtitle}</p>}
    </div>
    <button onClick={onClose} aria-label="Close" className="a-btn a-icon-btn ml-auto"><X size={16} /></button>
  </div>
);

const Field = ({ label, required, error, children }) => (
  <label className="block">
    <span className="a-ink mb-1.5 block text-sm font-semibold">
      {label} {required && <span className="a-accent">*</span>}
    </span>
    {children}
    {error && <span role="alert" className="mt-1 block text-xs font-medium" style={{ color: "var(--s-cancelled)" }}>{error}</span>}
  </label>
);

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */
const InvoiceManagement = () => {
  const { isDark } = useTheme();
  const theme = isDark ? "dark" : "light";

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [showCreateCustomerModal, setShowCreateCustomerModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [invoiceToSettle, setInvoiceToSettle] = useState(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [newlyAddedClient, setNewlyAddedClient] = useState(null);
  const [sendingInvoiceId, setSendingInvoiceId] = useState(null);
  const [companyDetails, setCompanyDetails] = useState(() => ({
    ...DEFAULT_COMPANY_DETAILS,
    bank: { ...DEFAULT_COMPANY_DETAILS.bank },
  }));

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedPriority, setSelectedPriority] = useState("All");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [showDateFilters, setShowDateFilters] = useState(false);
  const [statsViewMode, setStatsViewMode] = useState("all");

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const successTimer = useRef(null);
  useEffect(() => () => { if (successTimer.current) clearTimeout(successTimer.current); }, []);

  const flashSuccess = useCallback((msg, ms = 3500) => {
    setSuccessMessage(msg);
    if (successTimer.current) clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => setSuccessMessage(""), ms);
  }, []);

  /* ── Fetch ────────────────────────────────────────────────────────────── */
  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest(`${endpoints.invoices.getAll}?limit=1000`);
      setInvoices(result?.success && Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      console.error("Error fetching invoices:", err);
      setError(err.message || "Failed to load invoices");
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchClients = useCallback(async () => {
    try {
      const result = await apiRequest(`${endpoints.clients.getAll}?limit=1000`);
      setClients(result?.success && Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      console.error("Error fetching clients:", err);
      setClients([]);
    }
  }, []);

  useEffect(() => { fetchInvoices(); fetchClients(); }, [fetchInvoices, fetchClients]);

  /* ── Filtering ────────────────────────────────────────────────────────── */
  const hasRange = Boolean(dateRange.start || dateRange.end);

  const baseFilteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const startDate = parseDateOnly(dateRange.start);
    const endDate = parseDateOnly(dateRange.end);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await apiRequest(endpoints.settings.company);
        if (cancelled || !result?.success || !result.data) return;
        const data = result.data;
        setCompanyDetails((prev) => ({
          ...prev,
          name: data.company_name || prev.name,
          phone: data.phone || prev.phone,
          email: data.email || prev.email,
          website: data.website
            ? String(data.website).replace(/^https?:\/\//, "")
            : prev.website,
          address: data.address || prev.address,
          bank: {
            ...prev.bank,
            name: data.bank_name || prev.bank.name,
            bankName: data.bank_name || prev.bank.bankName,
            accountTitle: data.bank_account_title || prev.bank.accountTitle,
            accountNumber: data.bank_account_number || prev.bank.accountNumber,
            iban: data.bank_iban || prev.bank.iban,
          },
        }));
      } catch (err) {
        console.error("Company branding fallback:", err.message || err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ==================== FILTERING ====================
  const filteredData = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchesSearch =
        !q ||
        invoice.invoice_number?.toLowerCase().includes(q) ||
        invoice.client_name?.toLowerCase().includes(q) ||
        invoice.client_email?.toLowerCase().includes(q) ||
        invoice.client_phone?.toLowerCase().includes(q) ||
        invoice.project_title?.toLowerCase().includes(q);
      if (!matchesSearch) return false;

      if (selectedPriority !== "All" && invoice.priority !== selectedPriority) return false;

      const d = parseDateOnly(invoice.issue_date);
      if (hasRange) {
        // Either bound may be used on its own.
        if (!d) return false;
        if (startDate && d < startDate) return false;
        if (endDate && d > endDate) return false;
        return true;
      }
      return !d || (d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear);
    });
  }, [invoices, searchQuery, selectedPriority, dateRange, hasRange, selectedMonth, selectedYear]);

  const filteredData = useMemo(
    () => (selectedStatus === "All" ? baseFilteredData : baseFilteredData.filter((inv) => inv.status === selectedStatus)),
    [baseFilteredData, selectedStatus]
  );

  const statusCounts = useMemo(
    () => baseFilteredData.reduce((acc, inv) => { acc[inv.status] = (acc[inv.status] || 0) + 1; return acc; }, { All: baseFilteredData.length }),
    [baseFilteredData]
  );

  // Back to page 1 only when the user changes a filter (not when a row is deleted).
  useEffect(() => { setCurrentPage(1); },
    [searchQuery, selectedStatus, selectedPriority, dateRange, selectedMonth, selectedYear]);

  /* ── Stats ────────────────────────────────────────────────────────────── */
  const allTimeStats = useMemo(() => computeStats(invoices), [invoices]);

  const periodStats = useMemo(() => {
    const startDate = parseDateOnly(dateRange.start);
    const endDate = parseDateOnly(dateRange.end);
    return computeStats(invoices.filter((inv) => {
      const d = parseDateOnly(inv.issue_date);
      if (!d) return false;
      if (hasRange) return (!startDate || d >= startDate) && (!endDate || d <= endDate);
      return d.getMonth() + 1 === selectedMonth && d.getFullYear() === selectedYear;
    }));
  }, [invoices, selectedMonth, selectedYear, dateRange, hasRange]);

  const yearlyStats = useMemo(
    () => computeStats(invoices.filter((inv) => parseDateOnly(inv.issue_date)?.getFullYear() === selectedYear)),
    [invoices, selectedYear]
  );

  /* ── Navigation ───────────────────────────────────────────────────────── */
  const goToPreviousMonth = () => {
    if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear((y) => y - 1); }
    else setSelectedMonth((m) => m - 1);
  };
  const goToNextMonth = () => {
    if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear((y) => y + 1); }
    else setSelectedMonth((m) => m + 1);
  };
  const getDateDisplay = () =>
    new Date(selectedYear, selectedMonth - 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const getStatsDateDisplay = () =>
    hasRange
      ? `${dateRange.start ? formatDate(dateRange.start) : "Any"} – ${dateRange.end ? formatDate(dateRange.end) : "Any"}`
      : getDateDisplay();

  const resetFilters = () => {
    setSearchQuery(""); setSelectedStatus("All"); setSelectedPriority("All");
    setDateRange({ start: "", end: "" });
    setSelectedMonth(new Date().getMonth() + 1);
    setSelectedYear(new Date().getFullYear());
  };

  /* ── Export ───────────────────────────────────────────────────────────── */
  const exportToCSV = () => {
    const headers = ["Invoice #", "Client", "Email", "Project", "Issue Date", "Due Date", "Total", "Paid", "Balance", "Status", "Priority"];
    const rows = filteredData.map((inv) => [
      inv.invoice_number, inv.client_name, inv.client_email, inv.project_title,
      formatDate(inv.issue_date), formatDate(inv.due_date),
      num(inv.total_amount), inv.status === "Paid" ? num(inv.total_amount) : num(inv.paid_amount), balanceOf(inv),
      inv.status, inv.priority,
    ]);
    const csv = [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const slug = getStatsDateDisplay().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
    const a = document.createElement("a");
    a.href = url;
    a.download = `invoices_${slug}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* ── CRUD ─────────────────────────────────────────────────────────────── */
  const handleCreateInvoice = async (payload) => {
    setActionLoading(true); setError("");
    try {
      const result = await apiRequest(endpoints.invoices.create, { method: "POST", body: JSON.stringify(payload) });
      if (!(result?.success && result.data)) throw new Error(result?.message || "Failed to create invoice");
      setInvoices((prev) => [result.data, ...prev]);
      setShowCreateModal(false);
      flashSuccess("Invoice created successfully!");
    } catch (err) { setError(err.message || "Failed to create invoice"); }
    finally { setActionLoading(false); }
  };

  const handleUpdateInvoice = async (payload) => {
    if (!editingInvoice?.id) return;
    setActionLoading(true); setError("");
    try {
      const result = await apiRequest(endpoints.invoices.update(editingInvoice.id), { method: "PUT", body: JSON.stringify(payload) });
      if (!(result?.success && result.data)) throw new Error(result?.message || "Failed to update invoice");
      setInvoices((prev) => prev.map((inv) => (inv.id === result.data.id ? result.data : inv)));
      setSelectedInvoice((cur) => (cur?.id === result.data.id ? result.data : cur));
      setEditingInvoice(null);
      setShowCreateModal(false);
      flashSuccess("Invoice updated successfully!");
    } catch (err) { setError(err.message || "Failed to update invoice"); }
    finally { setActionLoading(false); }
  };

  const handleSettleInvoice = async () => {
    if (!invoiceToSettle?.id) return;
    setActionLoading(true); setError("");
    try {
      const result = await apiRequest(endpoints.invoices.updateStatus(invoiceToSettle.id), {
        method: "PATCH",
        body: JSON.stringify({ status: "Paid", paid_amount: num(invoiceToSettle.total_amount) }),
      });
      if (!(result?.success && result.data)) throw new Error(result?.message || "Failed to mark invoice as fully paid");
      setInvoices((prev) => prev.map((inv) => (inv.id === result.data.id ? result.data : inv)));
      setSelectedInvoice((cur) => (cur?.id === result.data.id ? result.data : cur));
      setInvoiceToSettle(null);
      flashSuccess("Invoice marked as paid!");
    } catch (err) { setError(err.message || "Failed to mark invoice as fully paid"); }
    finally { setActionLoading(false); }
  };

  const handleDeleteInvoice = async () => {
    if (!invoiceToDelete?.id) return;
    setActionLoading(true); setError("");
    try {
      const result = await apiRequest(endpoints.invoices.delete(invoiceToDelete.id), { method: "DELETE" });
      if (result && result.success === false) throw new Error(result.message || "Failed to delete invoice");
      setInvoices((prev) => prev.filter((i) => i.id !== invoiceToDelete.id));
      setInvoiceToDelete(null);
      flashSuccess("Invoice deleted successfully!");
    } catch (err) { setError(err.message || "Failed to delete invoice"); }
    finally { setActionLoading(false); }
  };

  const addCustomer = async (newCustomer) => {
    setActionLoading(true); setError("");
    try {
      const result = await apiRequest(endpoints.clients.create, {
        method: "POST",
        body: JSON.stringify({
          name: newCustomer.name, email: newCustomer.email,
          phone: newCustomer.phone, address: newCustomer.address,
        }),
      });
      const client = result?.client || {
        id: result?.data?.id,
        name: result?.data?.client_name || newCustomer.name,
        email: result?.data?.client_email || newCustomer.email,
        phone: result?.data?.client_phone || newCustomer.phone,
        address: result?.data?.client_address || newCustomer.address,
      };
      if (client.id) {
        setClients((prev) => (prev.some((c) => c.id === client.id) ? prev : [...prev, client]));
        setNewlyAddedClient(client);
      } else {
        await fetchClients();
      }
      setShowCreateCustomerModal(false);
      flashSuccess("Customer added.");
    } catch (err) { setError(err.message || "Failed to create customer"); }
    finally { setActionLoading(false); }
  };

  const handleSendInvoice = async (invoice) => {
    if (!invoice?.client_email) { setError("This client has no email address."); return; }
    setSendingInvoiceId(invoice.id);
    setError("");
    try {
      const result = await apiRequest(endpoints.invoices.send(invoice.id), {
        method: "POST",
        body: JSON.stringify({ email: invoice.client_email, invoice_number: invoice.invoice_number }),
      });
      if (!result?.success) throw new Error(result?.message || "Failed to send invoice");
      flashSuccess(`Invoice #${invoice.invoice_number} sent to ${invoice.client_email}`, 4500);
    } catch (err) { setError(err.message || "Failed to send invoice via email"); }
    finally { setSendingInvoiceId(null); }
  };

  const openCreateModal = () => { setEditingInvoice(null); setShowCreateModal(true); };
  const openEditModal = (invoice) => { setEditingInvoice(invoice); setShowCreateModal(true); setShowDetailModal(false); };
  const closeCreateModal = () => { setShowCreateModal(false); setEditingInvoice(null); setNewlyAddedClient(null); };
  const closeDetailModal = () => { setShowDetailModal(false); setSelectedInvoice(null); };

  const anyFilterActive =
    searchQuery || selectedStatus !== "All" || selectedPriority !== "All" || hasRange;

  /* ── Analytics cards ──────────────────────────────────────────────────── */
  const st = statsViewMode === "all" ? allTimeStats : periodStats;
  const period = statsViewMode === "all" ? "All time" : getStatsDateDisplay();

  /* ── Render ───────────────────────────────────────────────────────────── */
  return (
    <div className="adv min-h-screen" data-theme={theme}>
      <style>{THEME_CSS}</style>

      {/* Toasts sit above modals so errors are never hidden behind an overlay */}
      <div className="pointer-events-none fixed right-4 top-4 z-[70] flex w-[min(92vw,26rem)] flex-col gap-2">
        {error && <Toast kind="error" onClose={() => setError("")}>{error}</Toast>}
        {successMessage && <Toast kind="success" onClose={() => setSuccessMessage("")}>{successMessage}</Toast>}
      </div>

      <div className="mx-auto flex flex-col gap-5 p-4 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <p className="a-accent text-xs font-bold uppercase tracking-[0.14em]">Billing</p>
            <h1 className="a-ink mt-1 text-2xl font-extrabold tracking-tight sm:text-[1.75rem]">Invoices</h1>
            <p className="a-muted mt-1 text-sm">
              {invoices.length} invoices across {clients.length} clients
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => { fetchInvoices(); fetchClients(); }} disabled={loading} className="a-btn" aria-label="Refresh data">
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button onClick={exportToCSV} disabled={filteredData.length === 0} className="a-btn">
              <Download size={15} /> Export CSV
            </button>
            <button onClick={openCreateModal} className="a-btn a-btn-primary">
              <Plus size={16} /> New invoice
            </button>
          </div>
        </header>

        {/* Summary band */}
        {(() => {
          const unpaidNotLate = Math.max(0, st.outstanding - st.overdueAmount);
          const seg = (v) => (st.billed > 0 ? Math.max(0, (v / st.billed) * 100) : 0);
          const stats = [
            ["Invoices", st.count, `${yearlyStats.count} in ${selectedYear}`, FileText],
            ["Billed", formatCurrency(st.billed), `${formatCurrency(yearlyStats.billed)} in ${selectedYear}`, DollarSign],
            ["Pending", st.pendingCount, `${formatCurrency(st.outstanding)} outstanding`, AlertCircle],
            ["Overdue", st.overdueCount, formatCurrency(st.overdueAmount), AlertTriangle],
          ];
          return (
            <section className="a-card overflow-hidden" aria-label="Summary">
              <div className="a-line flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3">
                <div className="flex items-center gap-2">
                  <BarChart3 size={16} className="a-accent" />
                  <h2 className="a-ink text-sm font-bold">Overview</h2>
                  <span className="a-muted text-xs">&bull; {period}</span>
                </div>
                <div className="a-surface2 a-line inline-flex rounded-lg border p-0.5" role="group" aria-label="Summary period">
                  {[["all", "All time"], ["monthly", "Selected period"]].map(([id, label]) => (
                    <button key={id} onClick={() => setStatsViewMode(id)} aria-pressed={statsViewMode === id}
                      className={`rounded-md px-3 py-1 text-xs font-semibold transition ${statsViewMode === id ? "a-soft a-accent" : "a-muted a-hover"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,2fr)]">
                <div className="a-line border-b p-5 lg:border-b-0 lg:border-r">
                  <p className="a-muted text-xs font-semibold uppercase tracking-wider">Collected</p>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className="a-ink text-3xl font-extrabold tracking-tight">{formatCurrency(st.collected)}</span>
                    <span className="text-sm font-bold" style={{ color: "var(--s-active)" }}>{st.rate.toFixed(1)}%</span>
                  </div>
                  <div className="a-seg mt-4" role="img"
                    aria-label={`Collected ${st.rate.toFixed(0)} percent, outstanding ${formatCurrency(unpaidNotLate)}, overdue ${formatCurrency(st.overdueAmount)}`}>
                    <div style={{ width: `${seg(st.collected)}%`, background: "var(--s-active)" }} />
                    <div style={{ width: `${seg(unpaidNotLate)}%`, background: "var(--s-on_hold)" }} />
                    <div style={{ width: `${seg(st.overdueAmount)}%`, background: "var(--s-cancelled)" }} />
                  </div>
                  <div className="a-muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {[["Collected", "var(--s-active)"], ["Outstanding", "var(--s-on_hold)"], ["Overdue", "var(--s-cancelled)"]].map(([l, c]) => (
                      <span key={l} className="inline-flex items-center gap-1.5"><i className="inline-block h-2 w-2 rounded-full" style={{ background: c }} />{l}</span>
                    ))}
                  </div>
                </div>
                <dl className="a-divide grid grid-cols-2 sm:grid-cols-4 sm:divide-x">
                  {stats.map(([label, value, hint, Icon]) => (
                    <div key={label} className="a-line min-w-0 border-b p-5 sm:border-b-0">
                      <dt className="a-muted flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
                        <Icon size={13} /> {label}
                      </dt>
                      <dd className="a-ink mt-2 break-words text-xl font-extrabold">{value}</dd>
                      <dd className="a-faint mt-1 text-xs">{hint}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          );
        })()}

        {/* Invoice list: toolbar + tabs + table in one panel */}
        <section className="a-card overflow-hidden" aria-label="Invoice list">
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
            <div className="relative w-full lg:max-w-sm lg:flex-1">
              <Search className="a-faint pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
              <input type="search" placeholder="Search invoice, client or project" value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)} className="a-input pl-9" aria-label="Search invoices" />
            </div>
            <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
              <div className={`a-surface2 a-line flex items-center gap-1 rounded-lg border p-0.5 ${hasRange ? "opacity-50" : ""}`}
                title={hasRange ? "Month navigation is paused while a date range is active" : undefined}>
                <button onClick={goToPreviousMonth} disabled={hasRange} aria-label="Previous month" className="a-hover a-muted rounded-md p-1.5"><ChevronLeft size={15} /></button>
                <span className="a-ink min-w-[8rem] px-1 text-center text-sm font-semibold">{getDateDisplay()}</span>
                <button onClick={goToNextMonth} disabled={hasRange} aria-label="Next month" className="a-hover a-muted rounded-md p-1.5"><ChevronRight size={15} /></button>
              </div>
              <button onClick={() => setShowDateFilters((v) => !v)} aria-expanded={showDateFilters}
                className={`a-btn ${showDateFilters || hasRange ? "a-soft a-accent" : ""}`}>
                <Calendar size={14} /> Date range
              </button>
              <select value={selectedPriority} onChange={(e) => setSelectedPriority(e.target.value)} className="a-input !w-auto" aria-label="Filter by priority">
                <option value="All">All priorities</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              {anyFilterActive && (
                <button onClick={resetFilters} className="a-btn a-btn-danger"><X size={14} /> Clear</button>
              )}
            </div>
          </div>

          {showDateFilters && (
            <div className="a-surface2 a-line grid gap-3 border-t p-4 sm:grid-cols-2">
              {[["start", "From date"], ["end", "To date"]].map(([key, label]) => (
                <label key={key} className="a-muted text-xs font-semibold">
                  {label}
                  <input type="date" value={dateRange[key]}
                    min={key === "end" ? dateRange.start || undefined : undefined}
                    max={key === "start" ? dateRange.end || undefined : undefined}
                    onChange={(e) => setDateRange((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="a-input mt-1.5" />
                </label>
              ))}
            </div>
          )}

          <div className="a-line a-track flex gap-5 overflow-x-auto border-b px-4" role="group" aria-label="Filter by status">
            {STATUS_FILTERS.map((s) => (
              <button key={s} onClick={() => setSelectedStatus(s)} aria-pressed={selectedStatus === s} className="a-tab">
                {s}<span className="a-count">{statusCounts[s] || 0}</span>
              </button>
            ))}
          </div>

          <InvoiceTable
            data={filteredData}
            loading={loading}
            onViewDetails={(invoice) => { setSelectedInvoice(invoice); setShowDetailModal(true); }}
            onEditInvoice={openEditModal}
            onSettleInvoice={setInvoiceToSettle}
            onDeleteInvoice={setInvoiceToDelete}
            onSendInvoice={handleSendInvoice}
            sendingInvoiceId={sendingInvoiceId}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            itemsPerPage={itemsPerPage}
        {showDetailModal && selectedInvoice && (
          <InvoiceDetailModal
            invoice={selectedInvoice}
            companyDetails={companyDetails}
            onEdit={() => openEditModal(selectedInvoice)}
            onSend={() => handleSendInvoice(selectedInvoice)}
            isSending={sendingInvoiceId === selectedInvoice.id}
            onClose={() => {
              setShowDetailModal(false);
              setSelectedInvoice(null);
            }}
          />
        </section>
      </div>

      {/* Modals */}
      {showCreateModal && (
        <CreateInvoiceModal
          key={editingInvoice?.id ?? "new"}
          onClose={closeCreateModal}
          clients={clients}
          invoice={editingInvoice}
          onSave={editingInvoice ? handleUpdateInvoice : handleCreateInvoice}
          onAddCustomer={() => setShowCreateCustomerModal(true)}
          loading={actionLoading}
          preselectedClient={newlyAddedClient}
          onPreselectedConsumed={() => setNewlyAddedClient(null)}
        />
      )}
      {showCreateCustomerModal && (
        <CreateCustomerModal onClose={() => setShowCreateCustomerModal(false)} onSave={addCustomer} loading={actionLoading} />
      )}
      {showDetailModal && selectedInvoice && (
        <InvoiceDetailModal
          invoice={selectedInvoice}
          onEdit={() => openEditModal(selectedInvoice)}
          onSend={() => handleSendInvoice(selectedInvoice)}
          isSending={sendingInvoiceId === selectedInvoice.id}
          onClose={closeDetailModal}
        />
      )}
      {invoiceToSettle && (
        <SettleInvoiceModal
          invoice={invoiceToSettle} loading={actionLoading}
          onConfirm={handleSettleInvoice} onClose={() => setInvoiceToSettle(null)}
        />
      )}
      {invoiceToDelete && (
        <DeleteConfirmModal
          invoice={invoiceToDelete} loading={actionLoading}
          onConfirm={handleDeleteInvoice} onClose={() => setInvoiceToDelete(null)}
        />
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   PRINT STYLES (separate window, so literal colours only)
   ═══════════════════════════════════════════════════════════════════════════ */
const PRINT_STYLES = `
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; font-size: 11px; line-height: 1.4; }
  .bw-invoice { width: 100%; max-width: 190mm; margin: 20px auto 0; padding: 0; }
  .bw-invoice table { width: 100%; border-collapse: collapse; }
  .bw-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 16px; }
  .bw-header-left { display: flex; gap: 12px; align-items: flex-start; }
  .bw-logo { width: 140px; height: 80px; object-fit: contain; }
  .bw-header-right { text-align: right; }
  .bw-title { font-size: 26px; font-weight: 800; letter-spacing: 3px; margin: 0; color: #1e3a8a; }
  .bw-inv-no { font-size: 12px; font-weight: 700; margin-top: 4px; font-family: monospace; }
  .bw-info { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
  .bw-box { border: 1px solid #000; padding: 10px 12px; }
  .bw-box-title { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #000; padding-bottom: 4px; margin-bottom: 6px; }
  .bw-box-row { display: grid; grid-template-columns: 90px 1fr; gap: 4px; font-size: 10px; margin-bottom: 3px; }
  .status-badge { display: block; width: 100%; text-align: center; padding: 2px 7px; border-radius: 9999px; font-weight: 600; }
  .bw-client-name { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
  .bw-client-line { font-size: 10px; margin-bottom: 2px; }
  .bw-items { width: 100%; margin-bottom: 14px; }
  .bw-items thead th { background: #f1f5f9; color: #000; font-size: 10px; text-transform: uppercase; letter-spacing: 0.5px; padding: 7px 8px; text-align: left; border: 1px solid #000; }
  .bw-items thead th.center { text-align: center; }
  .bw-items thead th.right { text-align: right; }
  .bw-items tbody td { padding: 6px 8px; font-size: 10.5px; border: 1px solid #000; vertical-align: top; }
  .bw-items tbody td.center { text-align: center; }
  .bw-items tbody td.right { text-align: right; }
  .bw-items tbody tr:nth-child(even) td { background: #f4f4f4; }
  .bw-totals-wrap { display: flex; justify-content: flex-end; margin-bottom: 14px; }
  .bw-totals { width: 55%; }
  .bw-totals td { padding: 5px 8px; font-size: 10.5px; border: 1px solid #000; }
  .bw-totals .lbl { background: #fff; font-weight: 600; width: 55%; }
  .bw-totals .val { text-align: right; }
  .bw-totals .grand td { font-size: 13px; font-weight: 800; background: #f1f5f9; color: #000; }
  .bw-totals .balance td { background: #f1f5f9; font-weight: 800; font-size: 12px; }
  .bw-bank { border: 1.5px solid #000; padding: 10px 12px; margin-bottom: 14px; }
  .bw-bank-title { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; border-bottom: 1px solid #000; padding-bottom: 4px; margin-bottom: 6px; }
  .bw-bank-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4px 16px; font-size: 10px; }
  .bw-notes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px; }
  .bw-note-box { border: 1px solid #000; padding: 8px 10px; font-size: 9.5px; white-space: pre-wrap; }
  .bw-note-box h5 { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; margin: 0 0 4px 0; }
  .bw-notice { text-align: center; padding: 6px; font-size: 9px; font-style: italic; margin-bottom: 12px; }
  .bw-footer { border-top: 2px solid #000; padding-top: 8px; text-align: center; font-size: 9px; color: #111; }
  .bw-footer .line1 { font-weight: 600; margin-bottom: 2px; }
  .bw-footer .line2 { margin-bottom: 2px; }
  .bw-footer .thanks { font-size: 11px; font-weight: 700; margin-bottom: 3px; }
  .bw-footer a { color: inherit; text-decoration: underline; }
`;

/* ═══════════════════════════════════════════════════════════════════════════
   INVOICE DETAIL MODAL
   ═══════════════════════════════════════════════════════════════════════════ */
const InvoiceDetailModal = ({ invoice, onClose, onEdit, onSend, isSending }) => {
// ==================== INVOICE DETAIL MODAL ====================
const InvoiceDetailModal = ({
  invoice,
  onClose,
  onEdit,
  onSend,
  isSending,
  companyDetails = DEFAULT_COMPANY_DETAILS,
}) => {
  const handlePrint = () => {
    const printArea = document.getElementById("invoice-print-content");
    if (!printArea) return;
    const w = window.open("", "_blank", "width=900,height=1200");
    if (!w) { alert("Please allow pop-ups to print the invoice."); return; }
    w.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8" /><title></title><style>${PRINT_STYLES}</style></head><body>${printArea.innerHTML}</body></html>`
    );
    w.document.title = `Invoice ${invoice.invoice_number}`;
    w.document.close();
    w.focus();
    // Wait for the logo to load before opening the print dialog.
    const pending = Array.from(w.document.images)
      .filter((img) => !img.complete)
      .map((img) => new Promise((res) => { img.onload = res; img.onerror = res; }));
    Promise.all(pending).then(() => setTimeout(() => w.print(), 150));
  };

  const total = num(invoice.total_amount);
  const paid = invoice.status === "Paid" ? total : num(invoice.paid_amount);
  const balance = balanceOf(invoice);
  const isPartiallyPaid = invoice.status === "Partially Paid";
  const late = daysOverdue(invoice);
  const [badgeBg, badgeFg] = STATUS_PRINT[invoice.status] || ["#f1f5f9", "#334155"];
  const items = invoice.items || [];

  return (
    <>
      {/* Hidden print layout */}
      <div id="invoice-print-content" className="hidden">
        <div className="bw-invoice">
          <div className="bw-header">
            <div className="bw-header-left">
              <img className="bw-logo" src={COMPANY_DETAILS.pdf_logo || COMPANY_DETAILS.logo} alt={COMPANY_DETAILS.name}
                onError={(e) => { e.target.style.display = "none"; }} />
              <img
                className="bw-logo"
                src={companyDetails.pdf_logo || companyDetails.logo}
                alt={companyDetails.name}
                onError={(e) => { e.target.style.display = "none"; }}
              />
            </div>
            <div className="bw-header-right">
              <h2 className="bw-title">INVOICE</h2>
              <div className="bw-inv-no">#{invoice.invoice_number}</div>
            </div>
          </div>

          <div className="bw-info">
            <div className="bw-box">
              <div className="bw-box-title">Bill To</div>
              <div className="bw-client-name">{invoice.client_name}</div>
              <div className="bw-client-line">Email: {invoice.client_email || "-"}</div>
              {invoice.client_phone && <div className="bw-client-line">Phone: {invoice.client_phone}</div>}
              {invoice.client_address && <div className="bw-client-line">Address: {invoice.client_address}</div>}
            </div>
            <div className="bw-box">
              <div className="bw-box-title">Invoice Details</div>
              <div className="bw-box-row"><strong>Issue Date:</strong><span>{formatDate(invoice.issue_date)}</span></div>
              <div className="bw-box-row"><strong>Due Date:</strong><span>{formatDate(invoice.due_date)}</span></div>
              <div className="bw-box-row"><strong>Project:</strong><span>{invoice.project_title || "-"}</span></div>
              <div className="bw-box-row">
                <strong>Status:</strong>
                <span className="status-badge" style={{ background: badgeBg, color: badgeFg }}>{invoice.status}</span>
              </div>
            </div>
          </div>

          <table className="bw-items">
            <thead>
              <tr>
                <th style={{ width: "5%" }} className="center">#</th>
                <th>Description</th>
                <th style={{ width: "20%" }} className="right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id ?? idx}>
                  <td className="center">{idx + 1}</td>
                  <td>{item.description || "Service"}</td>
                  <td className="right">{formatCurrency(itemAmount(item))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="bw-totals-wrap">
            <table className="bw-totals">
              <tbody>
                <tr><td className="lbl">Subtotal</td><td className="val">{formatCurrency(invoice.subtotal || total)}</td></tr>
                {num(invoice.tax_amount) > 0 && <tr><td className="lbl">Tax</td><td className="val">{formatCurrency(invoice.tax_amount)}</td></tr>}
                {num(invoice.discount_amount) > 0 && <tr><td className="lbl">Discount</td><td className="val">-{formatCurrency(invoice.discount_amount)}</td></tr>}
                <tr className="grand"><td className="lbl">Total</td><td className="val">{formatCurrency(total)}</td></tr>
                {isPartiallyPaid && (
                  <>
                    <tr><td className="lbl">Amount Paid</td><td className="val">{formatCurrency(paid)}</td></tr>
                    <tr className="balance"><td className="lbl">Balance Due</td><td className="val">{formatCurrency(balance)}</td></tr>
                  </>
                )}
              </tbody>
            </table>
          </div>

          <div className="bw-bank">
            <div className="bw-bank-title">Payment / Bank Details</div>
            <div className="bw-bank-grid">
              <div><strong>Bank:</strong> {companyDetails.bank.bankName}</div>
              <div><strong>Account Title:</strong> {companyDetails.bank.accountTitle}</div>
              <div><strong>Account Number:</strong> {companyDetails.bank.accountNumber}</div>
              <div><strong>IBAN:</strong> {companyDetails.bank.iban}</div>
            </div>
          </div>

          {(invoice.notes || invoice.terms) && (
            <div className="bw-notes">
              {invoice.notes && <div className="bw-note-box"><h5>Notes</h5><div>{invoice.notes}</div></div>}
              {invoice.terms && <div className="bw-note-box"><h5>Terms &amp; Conditions</h5><div>{invoice.terms}</div></div>}
            </div>
          )}

          <div className="bw-notice">This is a computer generated invoice and does not require a signature.</div>

          <div className="bw-footer">
            <div className="thanks">Thank you for your business!</div>
            <div className="line1">For queries, contact {COMPANY_DETAILS.email} | {COMPANY_DETAILS.phone}</div>
            <div className="line1">Address: {COMPANY_DETAILS.address}</div>
            <div className="line2">Please quote invoice #{invoice.invoice_number} in your payment reference.</div>
            <div>© {new Date().getFullYear()} All rights reserved. <a href={`https://${COMPANY_DETAILS.website}`}>{COMPANY_DETAILS.name}</a></div>
            <div className="line1">
              For queries, contact {companyDetails.email} | {companyDetails.phone}
            </div>
            <div className="line1">
              Address: {companyDetails.address}
            </div>
            <div className="line2">
              Please quote invoice #{invoice.invoice_number} in your payment reference.
            </div>
            <div>
              © {new Date().getFullYear()} All rights reserved.{" "}
              <a href={`https://${companyDetails.website}`}>{companyDetails.name}</a>
            </div>
          </div>
        </div>
      </div>

      {/* On-screen modal */}
      <Modal onClose={onClose} variant="drawer" maxWidth="max-w-2xl" label={`Invoice ${invoice.invoice_number}`}>
        <div className="a-line sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4" style={{ background: "var(--surface)" }}>
          <div className="flex items-center gap-3">
            <div className="a-soft a-accent flex h-11 w-11 items-center justify-center rounded-xl"><Receipt size={20} /></div>
            <div>
              <h2 className="a-ink text-lg font-extrabold tracking-tight">Invoice details</h2>
              <p className="a-muted text-xs">#{invoice.invoice_number}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={onEdit} className="a-btn"><Edit size={14} /> Edit</button>
            <button onClick={onSend} disabled={isSending || !invoice.client_email} className="a-btn"
              title={invoice.client_email ? "Email this invoice to the client" : "Client has no email address"}>
              {isSending ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
              {isSending ? "Sending…" : "Send"}
            </button>
            <button onClick={handlePrint} className="a-btn a-btn-primary"><Printer size={14} /> Print / PDF</button>
            <button onClick={onClose} aria-label="Close" className="a-btn a-icon-btn"><X size={16} /></button>
          </div>
        </div>

        <div className="space-y-6 p-6">
          <div className="a-line flex flex-col justify-between gap-6 border-b pb-6 md:flex-row md:items-start">
            {/* white plate keeps a dark-on-transparent logo legible in dark mode */}
            <div className="self-start rounded-xl bg-white p-2">
              <img src={COMPANY_DETAILS.pdf_logo || COMPANY_DETAILS.logo} alt={COMPANY_DETAILS.name}
                className="h-20 w-[200px] object-contain" onError={(e) => { e.target.style.display = "none"; }} />
            </div>
            <div className="md:text-right">
              <div className="a-accent text-4xl font-black tracking-tight">INVOICE</div>
              <div className="a-muted mt-2 font-mono text-xs">#{invoice.invoice_number}</div>
              <div className="a-muted text-xs">Issued: {formatDate(invoice.issue_date)}</div>
              <div className="a-muted text-xs">
                Due: {formatDate(invoice.due_date)}
                {late > 0 && <span className="ml-2 font-semibold" style={{ color: "var(--s-cancelled)" }}>{late}d overdue</span>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="a-surface2 a-line rounded-xl border p-5">
              <div className="mb-3 flex items-center gap-2">
                <Users size={15} className="a-accent" />
                <h3 className="a-ink text-sm font-semibold">Client</h3>
          {/* Modal Body */}
          <div className="p-8 space-y-6">

            {/* Company + Invoice Header */}
            <div className="flex flex-col md:flex-row justify-between items-start gap-6 pb-6 border-b border-slate-200">
              <div className="flex items-center gap-4">
                <img
                  src={companyDetails.pdf_logo || companyDetails.logo}
                  alt={companyDetails.name}
                  className="w-[220px] h-24 object-contain"
                  onError={(e) => { e.target.style.display = "none"; }}
                />
                <div>
                  {/* <h3 className="text-lg font-bold text-slate-800">
                    {companyDetails.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    {companyDetails.address}
                  </p>
                  <p className="text-xs text-slate-600">
                    {companyDetails.phone} • {companyDetails.email}
                  </p> */}
                </div>
              </div>
              <div className="text-right">
                <div className="text-4xl font-black bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  INVOICE
                </div>
                <div className="text-xs text-slate-500 mt-2 font-mono">
                  #{invoice.invoice_number}
                </div>
                <div className="text-xs text-slate-500">
                  Issued: {formatDate(invoice.issue_date)}
                </div>
                <div className="text-xs text-slate-500">
                  Due: {formatDate(invoice.due_date)}
                </div>
              </div>
              <p className="a-ink text-lg font-bold">{invoice.client_name}</p>
              {invoice.client_email && <p className="a-muted mt-2 flex items-center gap-2 text-sm"><Mail size={12} /> {invoice.client_email}</p>}
              {invoice.client_phone && <p className="a-muted mt-1 flex items-center gap-2 text-sm"><Phone size={12} /> {invoice.client_phone}</p>}
              {invoice.client_address && (
                <p className="a-muted a-line mt-3 flex items-start gap-2 border-t pt-3 text-sm">
                  <MapPin size={12} className="mt-0.5 shrink-0" /> {invoice.client_address}
                </p>
              )}
            </div>

            <div className="a-surface2 a-line rounded-xl border p-5">
              <div className="mb-3 flex items-center gap-2">
                <Calendar size={15} className="a-accent" />
                <h3 className="a-ink text-sm font-semibold">Project</h3>
              </div>
              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="a-muted">Title</span>
                  <span className="a-ink text-right font-semibold">{invoice.project_title || "-"}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="a-muted">Priority</span>
                  <PriorityPill priority={invoice.priority} />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="a-muted">Status</span>
                  <StatusPill status={invoice.status} />
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="a-ink mb-3 flex items-center gap-2 text-sm font-bold">
              <FileText size={15} className="a-accent" /> Invoice items
            </h3>
            <div className="a-line overflow-hidden rounded-xl border">
              <table className="w-full text-sm">
                <thead className="a-surface2">
                  <tr>
                    <th className="a-muted px-4 py-3 text-left text-xs font-semibold uppercase">Description</th>
                    <th className="a-muted w-36 px-4 py-3 text-right text-xs font-semibold uppercase">Amount</th>
                  </tr>
                </thead>
                <tbody className="a-divide divide-y">
                  {items.length === 0 && (
                    <tr><td colSpan={2} className="a-muted px-4 py-6 text-center">No items on this invoice.</td></tr>
                  )}
                  {items.map((item, idx) => (
                    <tr key={item.id ?? idx} className="a-hover">
                      <td className="a-ink px-4 py-3">{item.description}</td>
                      <td className="a-ink px-4 py-3 text-right font-bold">{formatCurrency(itemAmount(item))}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="a-surface2 a-line border-t-2">
                  {num(invoice.tax_amount) > 0 && (
                    <tr>
                      <td className="a-muted px-4 py-2 text-right text-sm">Tax</td>
                      <td className="a-ink px-4 py-2 text-right font-semibold">{formatCurrency(invoice.tax_amount)}</td>
                    </tr>
                  )}
                  {num(invoice.discount_amount) > 0 && (
                    <tr>
                      <td className="a-muted px-4 py-2 text-right text-sm">Discount</td>
                      <td className="a-ink px-4 py-2 text-right font-semibold">-{formatCurrency(invoice.discount_amount)}</td>
                    </tr>
                  )}
                  <tr>
                    <td className="a-ink px-4 py-3 text-right font-bold">Total</td>
                    <td className="a-accent px-4 py-3 text-right text-xl font-black">{formatCurrency(total)}</td>
                  </tr>
                  {isPartiallyPaid && (
                    <>
                      <tr>
                        <td className="a-muted px-4 py-2 text-right text-sm">Paid</td>
                        <td className="px-4 py-2 text-right font-semibold" style={{ color: "var(--s-active)" }}>{formatCurrency(paid)}</td>
                      </tr>
                      <tr>
                        <td className="a-muted px-4 py-2 text-right text-sm">Balance</td>
                        <td className="px-4 py-2 text-right font-semibold" style={{ color: "var(--s-on_hold)" }}>{formatCurrency(balance)}</td>
                      </tr>
                    </>
                  )}
                </tfoot>
              </table>
            </div>
          </div>

          <div className="a-surface2 a-line rounded-xl border p-5">
            <div className="mb-3 flex items-center gap-2">
              <Building2 size={15} className="a-accent" />
              <h3 className="a-ink text-sm font-semibold">Payment / bank details</h3>
            {/* Bank Details */}
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
              <div className="flex items-center gap-2 mb-3">
                <Building2 className="h-4 w-4 text-slate-700" />
                <h4 className="text-sm font-semibold text-slate-700">Payment / Bank Details</h4>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div><span className="text-slate-500">Bank:</span> <strong className="text-slate-800">{companyDetails.bank.bankName}</strong></div>
                <div><span className="text-slate-500">Account Title:</span> <strong className="text-slate-800">{companyDetails.bank.accountTitle}</strong></div>
                <div><span className="text-slate-500">Account #:</span> <strong className="text-slate-800 font-mono">{companyDetails.bank.accountNumber}</strong></div>
                <div><span className="text-slate-500">IBAN:</span> <strong className="text-slate-800 font-mono">{companyDetails.bank.iban}</strong></div>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div><span className="a-muted">Bank:</span> <strong className="a-ink">{COMPANY_DETAILS.bank.bankName}</strong></div>
              <div><span className="a-muted">Account title:</span> <strong className="a-ink">{COMPANY_DETAILS.bank.accountTitle}</strong></div>
              <div><span className="a-muted">Account #:</span> <strong className="a-ink font-mono">{COMPANY_DETAILS.bank.accountNumber}</strong></div>
              <div><span className="a-muted">IBAN:</span> <strong className="a-ink break-all font-mono">{COMPANY_DETAILS.bank.iban}</strong></div>
            </div>
          </div>

          {(invoice.notes || invoice.terms) && (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {invoice.notes && (
                <div className="a-surface2 a-line rounded-xl border p-4">
                  <h4 className="a-muted mb-2 text-xs font-bold uppercase">Notes</h4>
                  <p className="a-ink whitespace-pre-wrap text-sm">{invoice.notes}</p>
                </div>
              )}
              {invoice.terms && (
                <div className="a-surface2 a-line rounded-xl border p-4">
                  <h4 className="a-muted mb-2 text-xs font-bold uppercase">Terms &amp; conditions</h4>
                  <p className="a-ink whitespace-pre-wrap text-sm">{invoice.terms}</p>
                </div>
              )}
            </div>
          )}

          <div className="a-muted a-line rounded-lg border border-dashed py-2 text-center text-xs italic">
            This is a computer generated invoice and does not require a signature.
          </div>

          <div className="a-line flex justify-end gap-3 border-t pt-4">
            <button onClick={onClose} className="a-btn">Close</button>
            <button onClick={handlePrint} className="a-btn a-btn-primary"><Printer size={14} /> Print invoice</button>
          </div>
        </div>
      </Modal>
    </>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   INVOICE TABLE
   ═══════════════════════════════════════════════════════════════════════════ */
const COLUMNS = [
  ["Invoice", "invoice_number", ""], ["Client", "client_name", ""], ["Dates", "issue_date", ""],
  ["Amount", "total_amount", "text-right"], ["Status", "status", ""], ["", null, "text-right"],
];

const InvoiceTable = ({
  data, loading, onViewDetails, onEditInvoice, onSettleInvoice,
  onDeleteInvoice, onSendInvoice, sendingInvoiceId,
  currentPage, setCurrentPage, itemsPerPage,
}) => {
  const [sort, setSort] = useState({ key: null, dir: "asc" });

  const sortedData = useMemo(() => {
    if (!sort.key) return data;
    const numeric = sort.key === "total_amount";
    return [...data].sort((x, y) => {
      const r = numeric
        ? num(x[sort.key]) - num(y[sort.key])
        : String(x[sort.key] ?? "").localeCompare(String(y[sort.key] ?? ""), undefined, { numeric: true, sensitivity: "base" });
      return sort.dir === "asc" ? r : -r;
    });
  }, [data, sort]);

  const toggleSort = (key) => {
    setSort((p) => ({ key, dir: p.key === key && p.dir === "asc" ? "desc" : "asc" }));
    setCurrentPage(1);
  };

  if (loading) return <PagePreloader loading={true} variant="table" message="Loading invoices..." />;

  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="a-soft a-accent mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"><FileText size={26} /></div>
        <h3 className="a-ink text-lg font-bold">No invoices found</h3>
        <p className="a-muted mt-1 text-sm">Try adjusting your filters or create a new invoice.</p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(data.length / itemsPerPage));
  const page = Math.min(Math.max(1, currentPage), totalPages); // stays valid after deletes
  const startIndex = (page - 1) * itemsPerPage;
  const paginatedData = sortedData.slice(startIndex, startIndex + itemsPerPage);

  const SendButton = ({ invoice }) => {
    const isSending = sendingInvoiceId === invoice.id;
    const disabled = !invoice.client_email || (sendingInvoiceId !== null && !isSending);
    const label = !invoice.client_email ? "Client has no email" : isSending ? "Sending..." : "Send invoice via email";
    return (
      <button onClick={() => onSendInvoice(invoice)} disabled={disabled} className="a-btn a-icon-btn" title={label} aria-label={label}>
        {isSending ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />}
      </button>
    );
  };

  const Actions = ({ invoice }) => (
    <div className="flex gap-1.5">
      {invoice.status === "Partially Paid" && (
        <button onClick={() => onSettleInvoice(invoice)} className="a-btn a-icon-btn" title="Settle remaining balance" aria-label="Settle remaining balance">
          <CheckCircle size={15} />
        </button>
      )}
      <SendButton invoice={invoice} />
      <button onClick={() => onViewDetails(invoice)} className="a-btn a-icon-btn" title="View details" aria-label="View details"><Eye size={15} /></button>
      <button onClick={() => onEditInvoice(invoice)} className="a-btn a-icon-btn" title="Edit invoice" aria-label="Edit invoice"><Edit size={15} /></button>
      <button onClick={() => onDeleteInvoice(invoice)} className="a-btn a-btn-danger a-icon-btn" title="Delete invoice" aria-label="Delete invoice"><Trash2 size={15} /></button>
    </div>
  );

  return (
    <div>
      {/* Mobile cards */}
      <div className="space-y-3 p-4 md:hidden">
        {paginatedData.map((invoice) => {
          const late = daysOverdue(invoice);
          return (
            <div key={invoice.id} className="a-surface2 a-line rounded-xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="a-ink truncate font-semibold">{invoice.client_name}</p>
                  <p className="a-muted truncate text-xs">{invoice.invoice_number} • {invoice.project_title}</p>
                </div>
                <StatusPill status={invoice.status} />
              </div>
              <p className="a-ink mt-3 text-lg font-black">{formatCurrency(invoice.total_amount)}</p>
              {invoice.status === "Partially Paid" && (
                <p className="text-xs" style={{ color: "var(--s-on_hold)" }}>
                  Paid {formatCurrency(invoice.paid_amount)} • Due {formatCurrency(balanceOf(invoice))}
                </p>
              )}
              <p className="a-muted mt-1 text-xs">
                Issued {formatDate(invoice.issue_date)} • Due {formatDate(invoice.due_date)}
                {late > 0 && <span className="ml-1 font-semibold" style={{ color: "var(--s-cancelled)" }}>({late}d overdue)</span>}
              </p>
              <div className="a-line mt-3 flex justify-end border-t pt-3"><Actions invoice={invoice} /></div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block">
        <div className="a-track overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="a-line border-b">
                {COLUMNS.map(([h, key, align], i) => (
                  <th key={h || i} scope="col"
                    aria-sort={key && sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
                    className={`a-muted a-th a-surface2 px-5 py-2.5 text-[11px] font-bold uppercase tracking-wider ${align || "text-left"}`}>
                    {key ? (
                      <button type="button" onClick={() => toggleSort(key)} className="inline-flex items-center gap-1 uppercase tracking-wider hover:opacity-80">
                        {h}
                        <span className={sort.key === key ? "a-accent" : "a-faint"} aria-hidden="true">
                          {sort.key === key ? (sort.dir === "asc" ? "↑" : "↓") : "↕"}
                        </span>
                      </button>
                    ) : <span className="sr-only">{h || "Actions"}</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="a-divide divide-y">
              {paginatedData.map((invoice) => {
                const late = daysOverdue(invoice);
                const total = num(invoice.total_amount);
                const pct = Math.min(100, Math.max(0, (num(invoice.paid_amount) / (total || 1)) * 100));
                return (
                  <tr key={invoice.id} className="a-row" onClick={() => onViewDetails(invoice)}>
                    <td className="px-5 py-3.5">
                      <button type="button" onClick={(e) => { e.stopPropagation(); onViewDetails(invoice); }} className="a-ink font-mono text-sm font-bold hover:underline">
                        {invoice.invoice_number}
                      </button>
                      <div className="a-muted mt-0.5 max-w-[16rem] truncate text-xs">{invoice.project_title || "-"}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="a-soft a-accent flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold">
                          {(invoice.client_name || "C").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="a-ink max-w-[14rem] truncate text-sm font-semibold">{invoice.client_name}</div>
                          <div className="a-muted max-w-[14rem] truncate text-xs">{invoice.client_email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-sm">
                      <div className="a-ink">{formatDate(invoice.issue_date)}</div>
                      <div className="a-muted text-xs">
                        Due {formatDate(invoice.due_date)}
                        {late > 0 && <span className="ml-1 font-semibold" style={{ color: "var(--s-cancelled)" }}>&bull; {late}d late</span>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="a-ink font-bold">{formatCurrency(total)}</div>
                      {invoice.status === "Partially Paid" && (
                        <>
                          <div className="mt-0.5 text-xs font-semibold" style={{ color: "var(--s-on_hold)" }}>{formatCurrency(balanceOf(invoice))} due</div>
                          <div className="a-seg ml-auto mt-1 w-24" style={{ height: 5 }} role="progressbar"
                            aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Paid percentage">
                            <div style={{ width: `${pct}%`, background: "var(--s-active)" }} />
                          </div>
                        </>
                      )}
                    </td>
                    <td className="px-5 py-3.5"><StatusPill status={invoice.status} /></td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}><div className="flex justify-end"><Actions invoice={invoice} /></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {data.length > itemsPerPage && (
        <div className="a-line a-surface2 flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
          <div className="a-muted text-sm">
            Showing {startIndex + 1}&ndash;{Math.min(startIndex + itemsPerPage, data.length)} of {data.length}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setCurrentPage(Math.max(1, page - 1))} disabled={page === 1} className="a-btn">Previous</button>
            <span className="a-muted px-2 text-sm font-semibold">Page {page} of {totalPages}</span>
            <button onClick={() => setCurrentPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="a-btn">Next</button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   CLIENT SEARCH SELECT
   ═══════════════════════════════════════════════════════════════════════════ */
const ClientSearchSelect = ({
  clients, value, onChange, initialClient = null,
  preselectedClient = null, onPreselectedConsumed,
}) => {
  const containerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const consumedRef = useRef(onPreselectedConsumed);
  consumedRef.current = onPreselectedConsumed;

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState(null);

  // Selected client is derived — no sync effects, so no render loops.
  const selected = useMemo(() => {
    if (!value) return null;
    const same = (c) => c && String(c.id) === String(value);
    if (same(picked)) return picked;
    return clients.find(same) || (same(initialClient) ? initialClient : null);
  }, [value, picked, clients, initialClient]);

  const applyClient = useCallback((client) => {
    if (!client?.id) return;
    setPicked(client);
    onChangeRef.current(client.id, client);
    setQuery("");
    setOpen(false);
    setResults([]);
  }, []);

  useEffect(() => {
    if (preselectedClient?.id) {
      applyClient(preselectedClient);
      consumedRef.current?.();
    }
  }, [preselectedClient, applyClient]);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false; // ignore stale responses from earlier keystrokes
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const params = new URLSearchParams({ limit: "15" });
        if (query.trim()) params.set("search", query.trim());
        const result = await apiRequest(`${endpoints.clients.getAll}?${params}`);
        if (!cancelled) setResults(result?.success && Array.isArray(result.data) ? result.data : []);
      } catch {
        if (!cancelled) {
          const q = query.trim().toLowerCase();
          setResults(
            clients.filter((c) => !q || c.name?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q) || c.phone?.toLowerCase().includes(q)).slice(0, 15)
          );
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, query.trim() ? 280 : 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, open, clients]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const clearSelection = () => {
    setPicked(null);
    onChangeRef.current("", null);
    setQuery("");
    setResults([]);
  };

  return (
    <div ref={containerRef} className="relative">
      {selected ? (
        <div className="a-soft a-line flex items-center gap-3 rounded-xl border px-4 py-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold"
            style={{ background: "var(--accent)", color: "var(--accent-ink)" }}>
            {(selected.name || "?").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="a-ink truncate font-semibold">{selected.name}</div>
            <div className="a-muted truncate text-sm">{selected.email}</div>
            {selected.phone && <div className="a-faint truncate text-xs">{selected.phone}</div>}
          </div>
          <button type="button" onClick={clearSelection} className="a-btn a-icon-btn" title="Change client" aria-label="Change client"><X size={14} /></button>
        </div>
      ) : (
        <>
          <div className="relative">
            <Search className="a-faint pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              placeholder="Search client by name, email, or phone..."
              aria-label="Search clients"
              aria-expanded={open}
              autoComplete="off"
              onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); } }}
              className="a-input pl-10 pr-10"
            />
            <button type="button" onClick={() => setOpen((p) => !p)}
              className="a-faint absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 hover:opacity-80" title="Browse clients" aria-label="Browse clients">
              <ChevronRight size={14} className={`transition-transform ${open ? "rotate-90" : ""}`} />
            </button>
          </div>
          {open && (
            <div className="a-card absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto">
              {searching ? (
                <div className="a-muted flex items-center gap-2 px-4 py-3 text-sm">
                  <RefreshCw size={14} className="animate-spin" /> Searching clients...
                </div>
              ) : results.length > 0 ? (
                results.map((client) => (
                  <button key={client.id} type="button" onMouseDown={(e) => { e.preventDefault(); applyClient(client); }}
                    className="a-hover a-line flex w-full items-center gap-3 border-b px-4 py-3 text-left last:border-0">
                    <div className="a-surface2 a-muted flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold">
                      {(client.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="a-ink truncate font-medium">{client.name}</div>
                      <div className="a-muted truncate text-sm">{client.email}</div>
                    </div>
                    {client.phone && <span className="a-faint shrink-0 text-xs">{client.phone}</span>}
                  </button>
                ))
              ) : (
                <div className="a-muted px-4 py-6 text-center text-sm">
                  {query.trim() ? "No clients match your search" : "No clients found"}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   CREATE / EDIT INVOICE MODAL
   ═══════════════════════════════════════════════════════════════════════════ */
const NO_PAYMENT_STATUSES = ["Unpaid", "Draft", "Sent", "Cancelled"];

const CreateInvoiceModal = ({
  onClose, clients, invoice = null, onSave, onAddCustomer, loading = false,
  preselectedClient = null, onPreselectedConsumed,
}) => {
  const isEditing = Boolean(invoice?.id);
  const today = getLocalDateString();

  // Tax / discount aren't editable here — keep whatever the invoice already has.
  const tax = num(invoice?.tax_amount);
  const discount = num(invoice?.discount_amount);

  const [formData, setFormData] = useState(() => ({
    client_id: invoice?.customer_id || invoice?.client_id || "",
    project_title: invoice?.project_title || "",
    issue_date: invoice?.issue_date ? toDateInputValue(invoice.issue_date) : today,
    due_date: invoice?.due_date ? toDateInputValue(invoice.due_date) : addDaysToDateString(today, 30),
    items: invoice?.items?.length > 0
      ? invoice.items.map((item) => ({ _id: uid(), description: item.description || "", amount: itemAmount(item) || "" }))
      : [blankItem()],
    notes: invoice?.notes || "",
    terms: invoice?.terms || "",
    priority: invoice?.priority || "Medium",
    status: invoice?.status || "Sent",
    paid_amount: invoice?.paid_amount != null && invoice.paid_amount !== "" ? num(invoice.paid_amount) : 0,
  }));
  const [errors, setErrors] = useState({});

  const initialClient = invoice
    ? {
        id: invoice.customer_id || invoice.client_id,
        name: invoice.client_name, email: invoice.client_email, phone: invoice.client_phone,
      }
    : null;

  const set = (patch) => setFormData((f) => ({ ...f, ...patch }));

  const subtotal = useMemo(
    () => Math.round((formData.items.reduce((sum, it) => sum + num(it.amount), 0) + Number.EPSILON) * 100) / 100,
    [formData.items]
  );
  const total = Math.max(0, Math.round((subtotal + tax - discount) * 100) / 100);

  const addItem = () => set({ items: [...formData.items, blankItem()] });
  const removeItem = (id) => set({ items: formData.items.filter((it) => it._id !== id) });
  const updateItem = (id, field, value) =>
    set({ items: formData.items.map((it) => (it._id === id ? { ...it, [field]: value } : it)) });

  const handleStatusChange = (status) => {
    setErrors((e) => ({ ...e, payment: undefined }));
    let paid = num(formData.paid_amount);
    if (status === "Paid") paid = total;
    else if (NO_PAYMENT_STATUSES.includes(status)) paid = 0;
    set({ status, paid_amount: paid });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (!formData.client_id) next.client = "Select a client.";
    if (!formData.project_title.trim()) next.project = "Enter a project title.";
    const issue = parseDateOnly(formData.issue_date);
    const due = parseDateOnly(formData.due_date);
    if (issue && due && due < issue) next.due = "Due date can't be before the issue date.";

    const filled = formData.items.filter((it) => it.description.trim() || num(it.amount) > 0);
    if (filled.length === 0) next.items = "Add at least one item with an amount.";
    else if (filled.some((it) => !it.description.trim())) next.items = "Every item needs a description.";
    else if (filled.some((it) => num(it.amount) <= 0)) next.items = "Every item needs an amount greater than zero.";

    let paidAmount = num(formData.paid_amount);
    if (formData.status === "Paid") paidAmount = total;
    else if (formData.status === "Partially Paid") {
      if (paidAmount <= 0 || paidAmount >= total) {
        next.payment = total > 0
          ? "Enter an amount greater than zero and less than the invoice total."
          : "Add an invoice item with an amount greater than zero before recording a partial payment.";
      }
    } else if (NO_PAYMENT_STATUSES.includes(formData.status)) paidAmount = 0;
    else paidAmount = Math.min(Math.max(0, paidAmount), total); // Overdue

    setErrors(next);
    if (Object.keys(next).length) return;

    onSave({
      client_id: parseInt(formData.client_id, 10),
      project_title: formData.project_title.trim(),
      issue_date: formData.issue_date,
      due_date: formData.due_date,
      items: filled.map((it) => ({
        description: it.description.trim(),
        quantity: 1,
        unit_price: num(it.amount),
        amount: num(it.amount),
      })),
      notes: formData.notes,
      terms: formData.terms,
      priority: formData.priority,
      tax_amount: tax,
      discount_amount: discount,
      status: formData.status,
      paid_amount: paidAmount,
    });
  };

  const remaining = Math.max(0, total - num(formData.paid_amount));

  return (
    <Modal onClose={onClose} closeOnBackdrop={false} maxWidth="max-w-3xl" label={isEditing ? "Edit invoice" : "New invoice"}>
      <ModalHeader
        icon={Receipt}
        title={isEditing ? "Edit invoice" : "New invoice"}
        subtitle={isEditing ? `#${invoice.invoice_number}` : "Fill in the invoice details."}
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="a-ink text-sm font-semibold">Client <span className="a-accent">*</span></span>
            <button type="button" onClick={onAddCustomer} className="a-accent inline-flex items-center gap-1 text-sm font-semibold hover:underline">
              <UserPlus size={14} /> Add new customer
            </button>
          </div>
          <ClientSearchSelect
            clients={clients}
            value={formData.client_id}
            initialClient={initialClient}
            preselectedClient={preselectedClient}
            onPreselectedConsumed={onPreselectedConsumed}
            onChange={(clientId) => { set({ client_id: clientId }); setErrors((er) => ({ ...er, client: undefined })); }}
          />
          {errors.client && <p role="alert" className="mt-1 text-xs font-medium" style={{ color: "var(--s-cancelled)" }}>{errors.client}</p>}
        </div>

        <Field label="Project title" required error={errors.project}>
          <input type="text" value={formData.project_title} aria-invalid={Boolean(errors.project)}
            onChange={(e) => set({ project_title: e.target.value })}
            className="a-input" placeholder="e.g., Website Development" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Issue date" required>
            <input type="date" required value={formData.issue_date}
              onChange={(e) => set({ issue_date: e.target.value })} className="a-input" />
          </Field>
          <Field label="Due date" required error={errors.due}>
            <input type="date" required min={formData.issue_date || undefined} value={formData.due_date}
              aria-invalid={Boolean(errors.due)}
              onChange={(e) => set({ due_date: e.target.value })} className="a-input" />
          </Field>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="a-ink text-sm font-semibold">Invoice items</span>
            <button type="button" onClick={addItem} className="a-accent inline-flex items-center gap-1 text-sm font-semibold hover:underline">
              <Plus size={14} /> Add item
            </button>
          </div>
          <div className="a-muted mb-1 hidden gap-3 px-1 text-[11px] font-semibold uppercase tracking-wider md:grid md:grid-cols-[1fr_160px_44px]">
            <div>Description</div><div className="text-right">Amount (Rs.)</div><div />
          </div>
          <div className="space-y-3">
            {formData.items.map((item, index) => (
              <div key={item._id} className="a-surface2 a-line grid grid-cols-1 items-center gap-3 rounded-xl border p-3 md:grid-cols-[1fr_160px_44px]">
                <input type="text" placeholder="Description" aria-label={`Item ${index + 1} description`} value={item.description}
                  onChange={(e) => updateItem(item._id, "description", e.target.value)} className="a-input" />
                <input type="number" min="0" step="0.01" placeholder="0" aria-label={`Item ${index + 1} amount`} value={item.amount}
                  onChange={(e) => updateItem(item._id, "amount", e.target.value)} className="a-input text-right" />
                <div className="flex justify-center">
                  {formData.items.length > 1 ? (
                    <button type="button" onClick={() => removeItem(item._id)} className="a-btn a-btn-danger a-icon-btn" title="Remove item" aria-label={`Remove item ${index + 1}`}>
                      <Trash2 size={14} />
                    </button>
                  ) : <span className="h-8 w-8" />}
                </div>
              </div>
            ))}
          </div>
          {errors.items && <p role="alert" className="mt-2 text-xs font-medium" style={{ color: "var(--s-cancelled)" }}>{errors.items}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority">
            <select value={formData.priority} onChange={(e) => set({ priority: e.target.value })} className="a-input">
              <option>High</option><option>Medium</option><option>Low</option>
            </select>
          </Field>
          <Field label="Status">
            <select value={formData.status} onChange={(e) => handleStatusChange(e.target.value)} className="a-input">
              <option>Sent</option><option>Draft</option><option>Unpaid</option><option>Paid</option>
              <option>Partially Paid</option><option>Overdue</option><option>Cancelled</option>
            </select>
          </Field>
        </div>

        {["Partially Paid", "Paid", "Overdue"].includes(formData.status) && (
          <div className="a-surface2 a-line rounded-xl border p-4">
            <label className="a-ink mb-1.5 block text-sm font-semibold" htmlFor="paid-amount">
              Amount paid {formData.status === "Partially Paid" && <span style={{ color: "var(--s-cancelled)" }}>*</span>}
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <span className="a-muted absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium">Rs.</span>
                <input id="paid-amount" type="number" min="0" step="0.01" max={total > 0 ? total : undefined}
                  value={formData.status === "Paid" ? total : formData.paid_amount}
                  disabled={formData.status === "Paid"}
                  aria-invalid={Boolean(errors.payment)}
                  onChange={(e) => {
                    setErrors((er) => ({ ...er, payment: undefined }));
                    set({ paid_amount: e.target.value === "" ? "" : Number(e.target.value) });
                  }}
                  className="a-input pl-10" placeholder="How much has been paid?" />
              </div>
              <div className="a-muted whitespace-nowrap text-sm">
                Remaining:{" "}
                <span className="font-semibold" style={{ color: "var(--s-cancelled)" }}>
                  {formatCurrency(formData.status === "Paid" ? 0 : remaining)}
                </span>
              </div>
            </div>
            {errors.payment && <p role="alert" className="mt-2 text-sm font-medium" style={{ color: "var(--s-cancelled)" }}>{errors.payment}</p>}
          </div>
        )}

        <Field label="Notes">
          <textarea rows="2" value={formData.notes} onChange={(e) => set({ notes: e.target.value })}
            className="a-input resize-none" placeholder="Additional notes..." />
        </Field>
        <Field label="Terms & conditions">
          <textarea rows="2" value={formData.terms} onChange={(e) => set({ terms: e.target.value })}
            className="a-input resize-none" placeholder="Payment terms..." />
        </Field>

        <div className="a-surface2 a-line space-y-2 rounded-xl border p-4">
          {(tax > 0 || discount > 0) && (
            <>
              <div className="a-muted flex justify-between text-sm"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
              {tax > 0 && <div className="a-muted flex justify-between text-sm"><span>Tax</span><span>{formatCurrency(tax)}</span></div>}
              {discount > 0 && <div className="a-muted flex justify-between text-sm"><span>Discount</span><span>-{formatCurrency(discount)}</span></div>}
            </>
          )}
          <div className="flex items-center justify-between">
            <span className="a-muted text-sm font-semibold">Invoice total</span>
            <span className="a-accent text-2xl font-extrabold">{formatCurrency(total)}</span>
          </div>
        </div>

        <div className="a-line flex justify-end gap-2 border-t pt-4">
          <button type="button" onClick={onClose} className="a-btn">Cancel</button>
          <button type="submit" disabled={loading} className="a-btn a-btn-primary">
            {loading ? (isEditing ? "Saving…" : "Creating…") : (isEditing ? "Save changes" : "Create invoice")}
          </button>
        </div>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   CREATE CUSTOMER MODAL
   ═══════════════════════════════════════════════════════════════════════════ */
const CreateCustomerModal = ({ onClose, onSave, loading = false }) => {
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", address: "" });
  const set = (patch) => setFormData((f) => ({ ...f, ...patch }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      name: formData.name.trim(), email: formData.email.trim(),
      phone: formData.phone.trim(), address: formData.address.trim(),
    });
  };

  return (
    <Modal onClose={onClose} closeOnBackdrop={false} maxWidth="max-w-md" label="Add new customer">
      <ModalHeader icon={UserPlus} title="Add new customer" onClose={onClose} />
      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        <Field label="Customer name" required>
          <input type="text" required autoFocus value={formData.name} onChange={(e) => set({ name: e.target.value })}
            className="a-input" placeholder="Enter customer name" />
        </Field>
        <Field label="Email address" required>
          <input type="email" required value={formData.email} onChange={(e) => set({ email: e.target.value })}
            className="a-input" placeholder="customer@example.com" />
        </Field>
        <Field label="Phone number">
          <input type="tel" value={formData.phone} onChange={(e) => set({ phone: e.target.value })}
            className="a-input" placeholder="+92 300 1234567" />
        </Field>
        <Field label="Address">
          <textarea rows="2" value={formData.address} onChange={(e) => set({ address: e.target.value })}
            className="a-input resize-none" placeholder="Customer address" />
        </Field>
        <div className="a-line flex justify-end gap-2 border-t pt-4">
          <button type="button" onClick={onClose} className="a-btn">Cancel</button>
          <button type="submit" disabled={loading} className="a-btn a-btn-primary">
            {loading ? "Creating…" : "Add customer"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   SETTLE + DELETE MODALS
   ═══════════════════════════════════════════════════════════════════════════ */
const SettleInvoiceModal = ({ invoice, loading, onConfirm, onClose }) => {
  const total = num(invoice.total_amount);
  const paid = num(invoice.paid_amount);
  const balance = Math.max(0, total - paid);

  return (
    <Modal onClose={onClose} maxWidth="max-w-md" label="Mark invoice as paid">
      <ModalHeader icon={CheckCircle} title="Mark invoice as paid"
        subtitle={`#${invoice.invoice_number} • ${invoice.client_name}`} onClose={onClose} />
      <div className="p-5">
        <p className="a-muted mb-4 text-sm">Confirm that the remaining payment has been received. The invoice will be marked as fully paid.</p>
        <dl className="a-surface2 a-line space-y-2 rounded-xl border p-4 text-sm">
          <div className="flex justify-between"><dt className="a-muted">Total</dt><dd className="a-ink font-semibold">{formatCurrency(total)}</dd></div>
          <div className="flex justify-between"><dt className="a-muted">Already paid</dt><dd className="font-semibold" style={{ color: "var(--s-active)" }}>{formatCurrency(paid)}</dd></div>
          <div className="a-line flex justify-between border-t pt-2">
            <dt className="a-ink font-semibold">Balance to settle</dt>
            <dd className="font-extrabold" style={{ color: "var(--s-on_hold)" }}>{formatCurrency(balance)}</dd>
          </div>
        </dl>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} disabled={loading} className="a-btn">Cancel</button>
          <button onClick={onConfirm} disabled={loading} className="a-btn a-btn-primary">
            <CheckCircle size={14} /> {loading ? "Settling…" : "Mark as paid"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

const DeleteConfirmModal = ({ invoice, loading, onConfirm, onClose }) => (
  <Modal onClose={onClose} maxWidth="max-w-md" label="Delete invoice">
    <ModalHeader icon={AlertTriangle} title="Delete invoice?"
      subtitle={`#${invoice.invoice_number} • ${invoice.client_name}`} onClose={onClose} />
    <div className="p-5">
      <p className="a-muted text-sm">This action cannot be undone. The invoice and its items will be permanently removed.</p>
      <div className="mt-4 flex justify-end gap-2">
        <button onClick={onClose} disabled={loading} className="a-btn">Cancel</button>
        <button onClick={onConfirm} disabled={loading} className="a-btn a-btn-danger-solid">
          <Trash2 size={14} /> {loading ? "Deleting…" : "Delete invoice"}
        </button>
      </div>
    </div>
  </Modal>
);

export default InvoiceManagement;