// AdvancedSalesManagement.jsx — Professional revamp.
// Rendered inside the existing app layout (no Sidebar here). Light/dark follows useTheme().isDark.
import React, {
  useState, useEffect, useRef, useCallback, useMemo, useLayoutEffect,
} from "react";
import toast from "react-hot-toast";
import { confirmDialog } from "../utils/confirm";
import { useTheme } from "../utils/theme";
import {
  TrendingUp, Clock, CheckCircle, AlertCircle, Calendar, CreditCard,
  Plus, Filter, Search, RefreshCw, X, Users, Trash2, Edit, Save, Mail,
  Phone, User, Loader2, ChevronDown, ChevronLeft, ChevronRight, ArrowUpDown, Globe,
  Palette, PenTool, Megaphone, Code, ShoppingCart, Layout, ShoppingBag, XCircle,
  RotateCcw, BarChart3,
} from "lucide-react";
import {
  getAllSales, createSale, updateSale, deleteSale as deleteSaleApi, getSalesCategories,
} from "../services/salesService";
import ProtectedModule from "./ProtectedModule";

/* ═══════════════════════════════════════════════════════════════════════════
   THEME TOKENS (driven by useTheme().isDark from the app layout)
   ═══════════════════════════════════════════════════════════════════════════ */
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
.adv{
  --bg:#EDF0F6; --surface:#FFFFFF; --surface2:#F5F7FB; --hover:#F0F3F9; --line:#DCE2EC;
  --ink:#10172A; --muted:#5A6479; --faint:#8992A6;
  --accent:#2B50E6; --accent-ink:#FFFFFF; --accent-soft:#E7ECFF;
  --s-green:#12986A; --s-amber:#D98E06; --s-blue:#2D8AD9; --s-gray:#8992A6; --s-red:#DC4A5A;
  --s-orange:#E4672B; --s-purple:#7C4DDB; --s-pink:#D6409F;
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
  --accent:#2B50E6; --accent-ink:#ffffff;
  --accent-soft:rgba(43,80,230,.22);
  --s-green:#2FCB8B; --s-amber:#F2B13C; --s-blue:#5BA8F0; --s-gray:#7D869A; --s-red:#F0707E;
  --s-orange:#F58A52; --s-purple:#A98BFF; --s-pink:#F077C4;
  --backdrop:rgba(0,0,0,.7);
  --shadow:0 1px 0 rgba(255,255,255,.03) inset,0 10px 30px -14px rgba(0,0,0,.7);
  --shadow-lg:0 30px 70px -20px rgba(0,0,0,.8);
  color-scheme:dark;
}
.adv *{ font-variant-numeric:tabular-nums; }
.a-surface{background:var(--surface)} .a-surface2{background:var(--surface2)} .a-soft{background:var(--accent-soft)}
.a-line{border-color:var(--line)} .a-divide>*+*{border-color:var(--line)}
.a-ink{color:var(--ink)} .a-muted{color:var(--muted)} .a-faint{color:var(--faint)} .a-accent{color:var(--accent)}
.a-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow)}
.a-hover:hover{background:var(--hover)}
.a-input{width:100%;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:.5rem .75rem;font-size:.875rem}
.a-input-sm{padding:.3rem .5rem;font-size:.75rem}
.a-input::placeholder{color:var(--faint)}
.a-input:focus{outline:2px solid var(--accent);outline-offset:-1px;border-color:transparent}
.a-input:disabled{background:var(--surface2);color:var(--faint);cursor:not-allowed}
.a-input[aria-invalid="true"]{border-color:var(--s-red)}
.a-num{-moz-appearance:textfield;appearance:textfield}
.a-num::-webkit-outer-spin-button,.a-num::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.a-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:.5rem .875rem;border-radius:8px;font-size:.875rem;font-weight:600;transition:background .15s,filter .15s,border-color .15s,color .15s;cursor:pointer}
.a-btn:hover:not(:disabled){background:var(--hover)} .a-btn:disabled{opacity:.55;cursor:not-allowed}
.a-btn-primary{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.a-btn-primary:hover:not(:disabled){background:var(--accent);filter:brightness(1.08)}
.a-btn-danger:hover:not(:disabled){color:var(--s-red);border-color:var(--s-red)}
.a-btn-ok{color:var(--s-green);border-color:var(--s-green)}
.a-icon-btn{padding:.4rem}
.a-pill{display:inline-flex;align-items:center;gap:.375rem;padding:.2rem .65rem;border-radius:999px;font-size:.72rem;font-weight:700;white-space:nowrap;color:var(--c);background:var(--surface2)}
@supports (background: color-mix(in srgb, red 10%, transparent)){
  .a-pill{background:color-mix(in srgb,var(--c) 16%,transparent)}
}
.adv[data-theme="dark"] .a-pill{background:color-mix(in srgb,var(--c) 26%,transparent)}
.a-th{position:sticky;top:0;z-index:1}
.adv button:focus-visible,.adv select:focus-visible,.adv input:focus-visible,.adv textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.a-track::-webkit-scrollbar{height:8px;width:8px}
.a-track::-webkit-scrollbar-thumb{background:var(--line);border-radius:8px}
.a-modal-backdrop{background:var(--backdrop);backdrop-filter:blur(3px)}
.a-modal{box-shadow:var(--shadow-lg)}
.a-seg{display:flex;height:8px;border-radius:999px;overflow:hidden;background:var(--surface2);border:1px solid var(--line);box-sizing:border-box}
.a-seg > div{flex:0 0 auto;min-width:0}
.a-row:hover td{background:var(--hover)}
.a-row[data-selected="true"] td{background:var(--accent-soft)}
.a-skel{background:linear-gradient(90deg,var(--surface2),var(--hover),var(--surface2));background-size:200% 100%;animation:a-shim 1.2s infinite;border-radius:6px}
@keyframes a-shim{from{background-position:200% 0}to{background-position:-200% 0}}
@keyframes a-pop{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:none}}
.a-pop{animation:a-pop .16s ease-out}
/* Dark-mode readability for soft-background text */
.adv[data-theme="dark"] .a-soft{ color:var(--ink); }
.adv[data-theme="dark"] .a-soft.a-accent{ color:#B9C6FF; }
@media (prefers-reduced-motion:reduce){.a-pop,.a-skel{animation:none}.adv .animate-spin{animation:none}}
`;

/* ═══════════════════════════════════════════════════════════════════════════
   CONSTANTS + HELPERS
   ═══════════════════════════════════════════════════════════════════════════ */
const ICON_MAP = { Globe, Palette, PenTool, Megaphone, Code, ShoppingCart, Layout };

const DEFAULT_CATEGORIES = [
  { id: "website-design", name: "Website Design", icon: Globe },
  { id: "logo-design", name: "Logo Design", icon: Palette },
  { id: "branding", name: "Branding", icon: PenTool },
  { id: "marketing", name: "Marketing", icon: Megaphone },
  { id: "development", name: "Development", icon: Code },
  { id: "ecommerce", name: "E-commerce", icon: ShoppingCart },
  { id: "graphic-design", name: "Graphic Design", icon: Layout },
  { id: "other", name: "Other", icon: Globe },
];

const ALL_STATUSES = ["pending", "in-progress", "completed", "cancelled", "refunded"];
const MERCHANTS = ["Stripe", "Ziffs PayPal", "Innovative PayPal", "Crypto", "Invoice", "CashApp"];
const PER_PAGE = 15;
// Sales in these states no longer owe money and have no live deadline.
const CLOSED = ["cancelled", "refunded"];

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2,
  }).format(num(amount));

const statusLabel = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).replace("-", " ") : "");

// "YYYY-MM-DD" (or ISO string) → local Date at midnight. Avoids UTC shifts.
const parseDateOnly = (value) => {
  if (!value) return null;
  const str = String(value).split("T")[0].split(" ")[0];
  const [y, m, d] = str.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
};
const toISODate = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};
const todayISO = () => toISODate(new Date());

const fmtDate = (value) => {
  const d = parseDateOnly(value);
  return d ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "\u2014";
};

const STATUS_CFG = {
  completed: { color: "var(--s-green)", Icon: CheckCircle },
  "in-progress": { color: "var(--s-blue)", Icon: TrendingUp },
  pending: { color: "var(--s-amber)", Icon: Clock },
  cancelled: { color: "var(--s-red)", Icon: XCircle },
  refunded: { color: "var(--s-purple)", Icon: RotateCcw },
};
const getStatusCfg = (s) => STATUS_CFG[s] || { color: "var(--s-gray)", Icon: Clock };

const CAT_STYLE = {
  "website-design": { color: "var(--s-blue)", Icon: Globe },
  "logo-design": { color: "var(--s-purple)", Icon: Palette },
  branding: { color: "var(--accent)", Icon: PenTool },
  marketing: { color: "var(--s-orange)", Icon: Megaphone },
  development: { color: "var(--s-green)", Icon: Code },
  ecommerce: { color: "var(--s-pink)", Icon: ShoppingCart },
  "graphic-design": { color: "var(--s-red)", Icon: Layout },
  other: { color: "var(--s-gray)", Icon: Globe },
};
const getCatStyle = (slug) => CAT_STYLE[slug] || { color: "var(--s-gray)", Icon: Globe };

// Whole days from today to the deadline; negative = overdue. Only for live sales.
const getDeadlineInfo = (deadline, status) => {
  if (!deadline || status === "completed" || CLOSED.includes(status)) return null;
  const due = parseDateOnly(deadline);
  if (!due) return null;
  const diff = Math.round((due - parseDateOnly(todayISO())) / 86400000);
  if (diff < 0) return { label: `Overdue ${Math.abs(diff)}d`, color: "var(--s-red)" };
  if (diff === 0) return { label: "Due today", color: "var(--s-orange)" };
  if (diff <= 7) return { label: `Due in ${diff}d`, color: "var(--s-orange)" };
  return { label: `${diff}d left`, color: "var(--s-green)" };
};

const sumBy = (rows, fn) => rows.reduce((t, r) => t + fn(r), 0);
// Remaining balance only counts sales that are still collectable.
const owed = (r) => (CLOSED.includes(r.status) ? 0 : Math.max(0, r.remainingBalance));

/* ═══════════════════════════════════════════════════════════════════════════
   SMALL SHARED UI
   ═══════════════════════════════════════════════════════════════════════════ */
const Pill = ({ color, Icon, children }) => (
  <span className="a-pill" style={{ "--c": color }}>
    {Icon && <Icon size={12} />}{children}
  </span>
);

const modalStack = [];
const Modal = ({ onClose, children, maxWidth = "max-w-3xl", label }) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const token = Symbol("modal");
    modalStack.push(token);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape" && modalStack[modalStack.length - 1] === token) closeRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      const i = modalStack.indexOf(token);
      if (i > -1) modalStack.splice(i, 1);
      if (modalStack.length === 0) document.body.style.overflow = prev;
    };
  }, []);
  return (
    <div className="a-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4">
      <div role="dialog" aria-modal="true" aria-label={label}
        className={`a-card a-modal a-pop relative max-h-[92vh] w-full overflow-y-auto ${maxWidth}`}>
        {children}
      </div>
    </div>
  );
};

const Field = ({ label, required, error, htmlFor, children }) => (
  <div>
    <label htmlFor={htmlFor} className="a-ink mb-1.5 block text-xs font-semibold">
      {label} {required && <span className="a-accent">*</span>}
    </label>
    {children}
    {error && <p role="alert" className="mt-1 text-xs font-medium" style={{ color: "var(--s-red)" }}>{error}</p>}
  </div>
);

const Section = ({ icon: Icon, title, children }) => (
  <div className="a-surface2 a-line rounded-xl border p-5">
    <h4 className="a-ink mb-4 flex items-center gap-2 text-sm font-bold">
      <Icon size={15} className="a-accent" /> {title}
    </h4>
    {children}
  </div>
);

const Avatar = ({ name, size = 28 }) => (
  <div className="a-soft a-accent flex shrink-0 items-center justify-center rounded-full text-xs font-bold"
    style={{ width: size, height: size }}>
    {name ? name.trim().charAt(0).toUpperCase() : "?"}
  </div>
);

const IndeterminateCheckbox = ({ checked, indeterminate, onChange, label }) => {
  const ref = useRef(null);
  useLayoutEffect(() => { if (ref.current) ref.current.indeterminate = Boolean(indeterminate); }, [indeterminate]);
  return (
    <input ref={ref} type="checkbox" checked={checked} onChange={onChange} aria-label={label}
      className="h-4 w-4 cursor-pointer rounded" style={{ accentColor: "var(--accent)" }} />
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════════ */
const AdvancedSalesManagement = () => {
  const { isDark } = useTheme();
  const theme = isDark ? "dark" : "light";

  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [employees, setEmployees] = useState([]);
  const [showForm, setShowForm] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [editErr, setEditErr] = useState("");

  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterMerchants, setFilterMerchants] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [page, setPage] = useState(1);

  // Period: daily | monthly | custom (custom only changes once "Apply" is pressed)
  const [dateRange, setDateRange] = useState("monthly");
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [customDraft, setCustomDraft] = useState({ start: "", end: "" });
  const [customApplied, setCustomApplied] = useState({ start: "", end: "" });
  const [showDatePicker, setShowDatePicker] = useState(false);

  const [showMerchantDropdown, setShowMerchantDropdown] = useState(false);
  const merchantRef = useRef(null);

  const [selectedIds, setSelectedIds] = useState(() => new Set());

  /* ── Outside click / Escape for merchant dropdown ────────────────────── */
  useEffect(() => {
    if (!showMerchantDropdown) return undefined;
    const onDown = (e) => {
      if (merchantRef.current && !merchantRef.current.contains(e.target)) setShowMerchantDropdown(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setShowMerchantDropdown(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [showMerchantDropdown]);

  /* ── Categories ──────────────────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    getSalesCategories()
      .then((data) => {
        if (cancelled || !Array.isArray(data) || data.length === 0) return;
        setCategories(data.map((c) => ({
          id: c.slug, dbId: c.id, name: c.name, icon: ICON_MAP[c.icon] || Globe, color: c.color,
        })));
      })
      .catch((e) => console.error("Failed to load categories", e));
    return () => { cancelled = true; };
  }, []);

  /* ── Employees (active, Sales department) ────────────────────────────── */
  useEffect(() => {
    const controller = new AbortController();
    const token = localStorage.getItem("token");
    fetch(`${process.env.REACT_APP_API_URL || "http://localhost:5000"}/api/v1/employees`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setEmployees(json.data.filter(
            (e) => e.department === "Sales" && String(e.status || "Active").toLowerCase() === "active",
          ));
        }
      })
      .catch((e) => { if (e.name !== "AbortError") console.error("Failed to load employees", e); });
    return () => controller.abort();
  }, []);

  /* ── Fetch sales (latest request wins) ───────────────────────────────── */
  const requestId = useRef(0);
  const fetchSales = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const filters = {};
      if (dateRange === "daily") {
        const d = toISODate(selectedDate); // local date — toISOString() shifts by timezone
        filters.from = d;
        filters.to = d;
      } else if (dateRange === "monthly") {
        const y = selectedDate.getFullYear();
        const m = selectedDate.getMonth();
        filters.from = toISODate(new Date(y, m, 1));
        filters.to = toISODate(new Date(y, m + 1, 0));
      } else if (dateRange === "custom" && customApplied.start && customApplied.end) {
        filters.from = customApplied.start;
        filters.to = customApplied.end;
      }
      const res = await getAllSales(filters);
      if (id !== requestId.current) return; // a newer request superseded this one
      setSales((res?.data || []).map((s) => ({
        id: s.id,
        employeeId: s.employee_id,
        employeeName: s.employee_name || "",
        employeeEmail: s.employee_email || "",
        clientName: s.client_name || "",
        clientEmail: s.client_email || "",
        clientPhone: s.client_phone || "",
        category: s.category_slug || "",
        categoryId: s.category_id,
        totalAmount: num(s.total_amount),
        upfrontPayment: num(s.upfront_payment),
        remainingBalance: num(s.remaining_balance),
        merchant: s.merchant || "",
        paymentMethod: s.payment_method || "",
        accountName: s.account_name || "",
        status: s.status || "pending",
        saleDate: s.sale_date ? String(s.sale_date).slice(0, 10) : "",
        deadline: s.deadline ? String(s.deadline).slice(0, 10) : "",
        notes: s.notes || "",
        projectDescription: s.project_description || "",
      })));
    } catch (err) {
      if (id !== requestId.current) return;
      setError(err?.message || "Failed to load sales data");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [dateRange, selectedDate, customApplied]);

  useEffect(() => { fetchSales(); }, [fetchSales]);

  /* ── Period navigation ───────────────────────────────────────────────── */
  const shiftMonth = (delta) =>
    // Day 1 on purpose: setMonth() on the 31st would overflow into the next month.
    setSelectedDate((d) => new Date(d.getFullYear(), d.getMonth() + delta, 1));
  const shiftDay = (delta) =>
    setSelectedDate((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + delta));

  const periodLabel = () => {
    if (dateRange === "custom") {
      return customApplied.start && customApplied.end
        ? `${fmtDate(customApplied.start)} – ${fmtDate(customApplied.end)}` : "Custom range";
    }
    if (dateRange === "daily") return fmtDate(toISODate(selectedDate));
    return selectedDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const customInvalid = !customDraft.start || !customDraft.end || customDraft.start > customDraft.end;
  const applyCustomRange = () => {
    if (customInvalid) return;
    setCustomApplied({ ...customDraft });
    setDateRange("custom");
    setShowDatePicker(false);
  };

  /* ── Filter + sort ───────────────────────────────────────────────────── */
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const dir = sortDir === "asc" ? 1 : -1;
    const ts = (v) => (v ? parseDateOnly(v)?.getTime() ?? 0 : 0);
    return sales
      .filter((s) => {
        if (filterStatus !== "all" && s.status !== filterStatus) return false;
        if (filterCategory !== "all" && s.category !== filterCategory) return false;
        if (filterMerchants.length > 0 && !filterMerchants.includes(s.merchant)) return false;
        if (q) {
          return [s.clientName, s.employeeName, s.projectDescription, s.merchant, s.clientEmail]
            .some((v) => (v || "").toLowerCase().includes(q));
        }
        return true;
      })
      .sort((a, b) => {
        let cmp;
        switch (sortField) {
          case "client": cmp = a.clientName.localeCompare(b.clientName); break;
          case "employee": cmp = a.employeeName.localeCompare(b.employeeName); break;
          case "amount": cmp = a.totalAmount - b.totalAmount; break;
          case "status": cmp = a.status.localeCompare(b.status); break;
          case "deadline":
            // Sales without a deadline always sort last, whichever direction.
            if (!a.deadline && !b.deadline) return 0;
            if (!a.deadline) return 1;
            if (!b.deadline) return -1;
            cmp = ts(a.deadline) - ts(b.deadline);
            break;
          default: cmp = ts(a.saleDate) - ts(b.saleDate);
        }
        return cmp * dir;
      });
  }, [sales, filterStatus, filterCategory, filterMerchants, searchQuery, sortField, sortDir]);

  const filterKey = `${filterStatus}|${filterCategory}|${filterMerchants.join(",")}|${searchQuery}|${dateRange}|${+selectedDate}|${customApplied.start}|${customApplied.end}`;
  useEffect(() => { setPage(1); }, [filterKey, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);

  /* ── Selection (always derived from what is currently visible) ───────── */
  const selectedRows = useMemo(() => filtered.filter((s) => selectedIds.has(s.id)), [filtered, selectedIds]);
  const hasSelection = selectedRows.length > 0;
  const pageAllSelected = pageRows.length > 0 && pageRows.every((s) => selectedIds.has(s.id));
  const pageSomeSelected = pageRows.some((s) => selectedIds.has(s.id));

  const toggleSelect = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  const togglePage = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (pageAllSelected) pageRows.forEach((s) => next.delete(s.id));
      else pageRows.forEach((s) => next.add(s.id));
      return next;
    });
  const selectAllMatching = () => setSelectedIds(new Set(filtered.map((s) => s.id)));
  const clearSelection = () => setSelectedIds(new Set());

  /* ── Summary (selection overrides the filtered set) ──────────────────── */
  const basis = hasSelection ? selectedRows : filtered;
  const stats = useMemo(() => {
    const active = basis.filter((r) => !CLOSED.includes(r.status));
    const refunded = basis.filter((r) => r.status === "refunded");
    const total = sumBy(active, (r) => r.totalAmount);
    const paid = sumBy(active, (r) => r.upfrontPayment);
    return {
      count: basis.length,
      total,
      paid,
      remaining: sumBy(basis, owed),
      completed: basis.filter((r) => r.status === "completed").length,
      refundedCount: refunded.length,
      refundedAmount: sumBy(refunded, (r) => r.upfrontPayment),
      paidPct: total > 0 ? (paid / total) * 100 : 0,
    };
  }, [basis]);

  /* ── Merchant filter ─────────────────────────────────────────────────── */
  const toggleMerchant = (m) =>
    setFilterMerchants((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));

  const anyFilter = filterStatus !== "all" || filterCategory !== "all" || filterMerchants.length > 0 || searchQuery;
  const resetFilters = () => {
    setFilterStatus("all"); setFilterCategory("all"); setFilterMerchants([]); setSearchQuery("");
  };

  const handleSort = (field) => {
    if (sortField === field) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortField(field); setSortDir(field === "date" ? "desc" : "asc"); }
  };

  /* ── Delete ──────────────────────────────────────────────────────────── */
  const handleDelete = async (id) => {
    if (!(await confirmDialog("Delete this sale? This cannot be undone."))) return;
    try {
      await deleteSaleApi(id);
      setSelectedIds((prev) => { const n = new Set(prev); n.delete(id); return n; });
      if (editingId === id) setEditingId(null);
      toast.success("Sale deleted");
      fetchSales();
    } catch (err) {
      toast.error("Failed to delete: " + (err?.message || "Unknown error"));
    }
  };

  /* ── Inline edit ─────────────────────────────────────────────────────── */
  const startEdit = (sale) => {
    setEditingId(sale.id);
    setEditErr("");
    setEditData({
      status: sale.status, merchant: sale.merchant, category: sale.category,
      totalAmount: sale.totalAmount, upfrontPayment: sale.upfrontPayment, deadline: sale.deadline,
    });
  };
  const cancelEdit = () => { setEditingId(null); setEditErr(""); };
  const onEditChange = (field, value) => { setEditData((p) => ({ ...p, [field]: value })); setEditErr(""); };

  const saveEdit = async (id) => {
    const total = num(editData.totalAmount);
    const upfront = num(editData.upfrontPayment);
    if (total <= 0) { setEditErr("Total must be greater than zero."); return; }
    if (upfront < 0) { setEditErr("Upfront can't be negative."); return; }
    if (upfront > total) { setEditErr("Upfront can't exceed the total."); return; }
    setSaving(true);
    try {
      const catEntry = categories.find((c) => c.id === editData.category);
      await updateSale(id, {
        status: editData.status,
        merchant: editData.merchant,
        category_id: catEntry?.dbId || null,
        category_slug: editData.category,
        total_amount: total,
        upfront_payment: upfront,
        deadline: editData.deadline || null,
      });
      setEditingId(null);
      toast.success("Sale updated");
      fetchSales();
    } catch (err) {
      toast.error("Failed to save: " + (err?.message || "Unknown error"));
    } finally {
      setSaving(false);
    }
  };

  /* ── Add sale ────────────────────────────────────────────────────────── */
  const handleAddSale = async (f) => {
    setSaving(true);
    try {
      const catEntry = categories.find((c) => c.id === f.category);
      await createSale({
        employee_id: f.employeeId || null,
        employee_name: f.employeeName || null,
        employee_email: f.employeeEmail || null,
        client_name: f.clientName.trim(),
        client_email: f.clientEmail || "",
        client_phone: f.clientPhone || "",
        project_description: f.projectDescription || "",
        category_id: catEntry?.dbId || null,
        category_slug: f.category || null,
        total_amount: num(f.totalAmount),
        upfront_payment: num(f.upfrontPayment),
        merchant: f.merchant || "",
        payment_method: f.paymentMethod || "",
        account_name: f.accountName || f.clientName.trim() || "",
        sale_date: f.saleDate || todayISO(),
        deadline: f.deadline || null,
        status: f.status || "pending",
        notes: f.notes || "",
      });
      toast.success("Sale added");
      setShowForm(false);
      fetchSales();
    } catch (err) {
      toast.error("Failed to add sale: " + (err?.message || "Unknown error"));
    } finally {
      setSaving(false);
    }
  };

  /* ── Render ──────────────────────────────────────────────────────────── */
  const sortAria = (f) => (sortField === f ? (sortDir === "asc" ? "ascending" : "descending") : undefined);
  const COLS = [
    ["Client", "client"], ["Employee", "employee"], ["Category", null], ["Amount", "amount"],
    ["Merchant", null], ["Status", "status"], ["Date", "date"], ["", null],
  ];

  const segPct = (v) => (stats.total > 0 ? Math.min(100, Math.max(0, (v / stats.total) * 100)) : 0);
  const paidPctClamped = segPct(stats.paid);
  const completedPct = stats.count ? Math.round((stats.completed / stats.count) * 100) : 0;
  const summary = [
    ["Sales", stats.count, hasSelection ? "selected" : "in this view", ShoppingBag, "var(--accent)"],
    ["Remaining", formatCurrency(stats.remaining), "still to collect", Clock, "var(--s-amber)"],
    ["Completed", stats.completed, `${completedPct}% of sales`, CheckCircle, "var(--s-green)"],
    ["Refunded", formatCurrency(stats.refundedAmount), `${stats.refundedCount} sale${stats.refundedCount === 1 ? "" : "s"}`, RotateCcw, "var(--s-purple)"],
  ];
  const RING = 2 * Math.PI * 42;

  return (
    <ProtectedModule
      moduleName="salesStats"
      title="Sales Management"
      description="Sensitive sales information. Access requires security verification."
    >
      <div className="adv min-h-screen" data-theme={theme}>
        <style>{THEME_CSS}</style>

        <div className="mx-auto flex flex-col gap-5 p-4 sm:p-6 lg:p-8">
          {/* Header */}
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="a-accent text-xs font-bold uppercase tracking-[0.14em]">Revenue</p>
              <h1 className="a-ink mt-1 text-2xl font-extrabold tracking-tight sm:text-[1.75rem]">Sales</h1>
              <p className="a-muted mt-1 text-sm">Manage and track all team sales</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={fetchSales} disabled={loading} className="a-btn">
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
              </button>
              <button onClick={() => setShowForm(true)} className="a-btn a-btn-primary">
                <Plus size={16} /> Add sale
              </button>
            </div>
          </header>

          {error && (
            <div role="alert" className="a-card flex items-center justify-between gap-3 px-4 py-3"
              style={{ borderColor: "var(--s-red)", color: "var(--s-red)" }}>
              <span className="flex items-center gap-2 text-sm font-medium"><AlertCircle size={18} /> {error}</span>
              <button onClick={fetchSales} className="a-btn"><RefreshCw size={14} /> Retry</button>
            </div>
          )}

          {/* Summary band */}
          <section aria-label="Summary">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 size={16} className="a-accent" />
                <h2 className="a-ink text-sm font-bold">Overview</h2>
                <span className="a-muted text-xs">&bull; {periodLabel()}</span>
              </div>
              {hasSelection && (
                <span className="a-soft a-accent rounded-full px-3 py-1 text-xs font-bold">
                  Showing {selectedRows.length} selected
                </span>
              )}
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)]">
              {/* Collection ring */}
              <div className="a-card flex flex-col items-center gap-6 p-6 sm:flex-row">
                <div className="relative h-36 w-36 shrink-0" role="img"
                  aria-label={`${stats.paidPct.toFixed(0)} percent of ${formatCurrency(stats.total)} collected`}>
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" style={{ stroke: "var(--surface2)" }} />
                    <circle cx="50" cy="50" r="42" fill="none" strokeWidth="10" strokeLinecap="round"
                      strokeDasharray={RING} strokeDashoffset={RING * (1 - paidPctClamped / 100)}
                      opacity={paidPctClamped > 0 ? 1 : 0}
                      style={{ stroke: "var(--s-green)", transition: "stroke-dashoffset .6s ease" }} />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="a-ink text-2xl font-extrabold">{stats.paidPct.toFixed(0)}%</span>
                    <span className="a-muted text-[11px] font-semibold">collected</span>
                  </div>
                </div>
                <div className="w-full min-w-0 flex-1">
                  <p className="a-muted text-xs font-semibold uppercase tracking-wider">Paid amount</p>
                  <p className="a-ink mt-1 break-words text-3xl font-extrabold tracking-tight">{formatCurrency(stats.paid)}</p>
                  <div className="a-line mt-4 flex items-center justify-between gap-3 border-t pt-3 text-sm">
                    <span className="a-muted">Total</span>
                    <span className="a-ink font-bold">{formatCurrency(stats.total)}</span>
                  </div>
                  <p className="a-faint mt-1 text-xs">Excludes cancelled and refunded</p>
                </div>
              </div>

              {/* Stat tiles */}
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {summary.map(([label, value, hint, Icon, color]) => (
                  <div key={label} className="a-card relative min-w-0 overflow-hidden p-5">
                    <span className="absolute inset-y-0 left-0 w-1" style={{ background: color }} />
                    <dt className="flex items-center justify-between gap-3">
                      <span className="a-muted text-xs font-semibold uppercase tracking-wider">{label}</span>
                      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center" style={{ color }}>
                        <span className="absolute inset-0 rounded-xl opacity-15" style={{ background: color }} />
                        <Icon size={17} className="relative" />
                      </span>
                    </dt>
                    <dd className="a-ink mt-2 break-words text-2xl font-extrabold tracking-tight">{value}</dd>
                    <dd className="a-faint mt-1 text-xs">{hint}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          {/* List panel */}
          <section className="a-card" aria-label="Sales list">
            {/* Period row */}
            <div className="a-line flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
              <div className="a-surface2 a-line inline-flex self-start rounded-lg border p-0.5" role="group" aria-label="Period">
                {[["daily", "Daily"], ["monthly", "Monthly"]].map(([k, label]) => (
                  <button key={k} onClick={() => { setDateRange(k); setShowDatePicker(false); }} aria-pressed={dateRange === k}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${dateRange === k ? "a-soft a-accent" : "a-muted a-hover"}`}>
                    {label}
                  </button>
                ))}
                <button onClick={() => setShowDatePicker((v) => !v)} aria-pressed={dateRange === "custom"} aria-expanded={showDatePicker}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${dateRange === "custom" ? "a-soft a-accent" : "a-muted a-hover"}`}>
                  Custom
                </button>
              </div>

              {dateRange !== "custom" && (
                <div className="a-surface2 a-line flex items-center gap-1 self-start rounded-lg border p-0.5">
                  <button onClick={() => (dateRange === "daily" ? shiftDay(-1) : shiftMonth(-1))}
                    aria-label={`Previous ${dateRange === "daily" ? "day" : "month"}`} className="a-hover a-muted rounded-md p-1.5">
                    <ChevronLeft size={15} />
                  </button>
                  <span className="a-ink min-w-[9rem] px-1 text-center text-sm font-semibold">{periodLabel()}</span>
                  <button onClick={() => (dateRange === "daily" ? shiftDay(1) : shiftMonth(1))}
                    aria-label={`Next ${dateRange === "daily" ? "day" : "month"}`} className="a-hover a-muted rounded-md p-1.5">
                    <ChevronRight size={15} />
                  </button>
                </div>
              )}
              {dateRange === "custom" && (
                <span className="a-soft a-accent inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold">
                  <Calendar size={12} /> {periodLabel()}
                </span>
              )}

              <p className="a-muted text-sm lg:ml-auto">
                {filtered.length} result{filtered.length !== 1 ? "s" : ""}
              </p>
            </div>

            {showDatePicker && (
              <div className="a-surface2 a-line flex flex-wrap items-end gap-3 border-b p-4">
                <div>
                  <label htmlFor="c-start" className="a-muted mb-1 block text-xs font-semibold">Start date</label>
                  <input id="c-start" type="date" value={customDraft.start} max={customDraft.end || undefined}
                    onChange={(e) => setCustomDraft((p) => ({ ...p, start: e.target.value }))} className="a-input" />
                </div>
                <div>
                  <label htmlFor="c-end" className="a-muted mb-1 block text-xs font-semibold">End date</label>
                  <input id="c-end" type="date" value={customDraft.end} min={customDraft.start || undefined}
                    onChange={(e) => setCustomDraft((p) => ({ ...p, end: e.target.value }))} className="a-input" />
                </div>
                <button onClick={applyCustomRange} disabled={customInvalid} className="a-btn a-btn-primary">Apply</button>
                <button onClick={() => setShowDatePicker(false)} className="a-btn">Cancel</button>
                {customDraft.start && customDraft.end && customDraft.start > customDraft.end && (
                  <p role="alert" className="w-full text-xs font-medium" style={{ color: "var(--s-red)" }}>
                    Start date must be on or before the end date.
                  </p>
                )}
              </div>
            )}

            {/* Filters */}
            <div className="flex flex-col gap-3 p-4 lg:flex-row lg:flex-wrap lg:items-center">
              <div className="relative w-full lg:w-72">
                <Search className="a-faint pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                <input type="search" placeholder="Search client, employee, project…" value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)} className="a-input pl-9" aria-label="Search sales" />
              </div>
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="a-input lg:!w-auto" aria-label="Filter by category">
                <option value="all">All categories</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="a-input lg:!w-auto" aria-label="Filter by status">
                <option value="all">All statuses</option>
                {ALL_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>

              <div className="relative" ref={merchantRef}>
                <button type="button" onClick={() => setShowMerchantDropdown((v) => !v)} aria-expanded={showMerchantDropdown}
                  aria-haspopup="listbox" className="a-btn w-full justify-between lg:min-w-[11rem]">
                  <span className="flex items-center gap-2">
                    <Filter size={14} className="a-faint" />
                    {filterMerchants.length === 0 ? "All merchants"
                      : filterMerchants.length === 1 ? filterMerchants[0] : `${filterMerchants.length} merchants`}
                  </span>
                  <ChevronDown size={14} className={`a-faint transition-transform ${showMerchantDropdown ? "rotate-180" : ""}`} />
                </button>
                {showMerchantDropdown && (
                  <div className="a-card a-pop absolute left-0 z-40 mt-2 w-64 overflow-hidden">
                    <div className="a-surface2 a-line flex items-center justify-between border-b px-3 py-2">
                      <button onClick={() => setFilterMerchants([...MERCHANTS])} className="a-accent text-xs font-semibold hover:underline">Select all</button>
                      <button onClick={() => setFilterMerchants([])} className="a-muted text-xs font-semibold hover:underline">Clear</button>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {MERCHANTS.map((m) => (
                        <label key={m} className="a-hover flex cursor-pointer items-center gap-3 px-4 py-2.5">
                          <input type="checkbox" checked={filterMerchants.includes(m)} onChange={() => toggleMerchant(m)}
                            className="h-4 w-4 rounded" style={{ accentColor: "var(--accent)" }} />
                          <span className="a-ink text-sm">{m}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {anyFilter && (
                <button onClick={resetFilters} className="a-btn a-btn-danger"><X size={14} /> Clear filters</button>
              )}
            </div>

            {/* Selection bar */}
            {hasSelection && (
              <div className="a-soft a-line flex flex-wrap items-center justify-between gap-2 border-y px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="a-accent font-bold">{selectedRows.length} selected</span>
                  {selectedRows.length < filtered.length && (
                    <button onClick={selectAllMatching} className="a-accent text-xs font-semibold hover:underline">
                      Select all {filtered.length} matching
                    </button>
                  )}
                  <button onClick={clearSelection} className="a-muted inline-flex items-center gap-1 text-xs font-semibold hover:underline">
                    <X size={12} /> Clear selection
                  </button>
                </div>
                <span className="a-muted text-xs">Overview now reflects the selection</span>
              </div>
            )}

            {/* Mobile cards */}
            <div className="space-y-3 p-4 md:hidden">
              {!loading && pageRows.map((sale) => {
                const st = getStatusCfg(sale.status);
                const dl = getDeadlineInfo(sale.deadline, sale.status);
                return (
                  <div key={sale.id} className="a-surface2 a-line rounded-xl border p-4">
                    <div className="flex items-start gap-3">
                      <input type="checkbox" checked={selectedIds.has(sale.id)} onChange={() => toggleSelect(sale.id)}
                        aria-label={`Select sale for ${sale.clientName}`} className="mt-1 h-4 w-4"
                        style={{ accentColor: "var(--accent)" }} />
                      <div className="min-w-0 flex-1">
                        <p className="a-ink truncate font-semibold">{sale.clientName}</p>
                        <p className="a-muted truncate text-xs">{sale.employeeName || "Unassigned"} &bull; {fmtDate(sale.saleDate)}</p>
                      </div>
                      <Pill color={st.color} Icon={st.Icon}>{statusLabel(sale.status)}</Pill>
                    </div>
                    <p className="a-ink mt-3 text-lg font-extrabold">{formatCurrency(sale.totalAmount)}</p>
                    <p className="a-muted text-xs">
                      Paid {formatCurrency(sale.upfrontPayment)} &bull; Remaining {formatCurrency(owed(sale))}
                    </p>
                    {dl && <div className="mt-2"><Pill color={dl.color}>{dl.label}</Pill></div>}
                    <div className="a-line mt-3 flex justify-end gap-1.5 border-t pt-3">
                      <button onClick={() => startEdit(sale)} className="a-btn a-icon-btn" aria-label="Edit sale"><Edit size={14} /></button>
                      <button onClick={() => handleDelete(sale.id)} className="a-btn a-btn-danger a-icon-btn" aria-label="Delete sale"><Trash2 size={14} /></button>
                    </div>
                  </div>
                );
              })}
              {editingId && (
                <p className="a-muted text-center text-xs">Inline editing is available on larger screens.</p>
              )}
            </div>

            {/* Desktop table */}
            <div className="a-track hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="a-line border-b">
                    <th scope="col" className="a-th a-surface2 w-10 px-4 py-2.5">
                      <IndeterminateCheckbox checked={pageAllSelected} indeterminate={pageSomeSelected && !pageAllSelected}
                        onChange={togglePage} label="Select all rows on this page" />
                    </th>
                    {COLS.map(([label, field], i) => (
                      <th key={label || i} scope="col" aria-sort={field ? sortAria(field) : undefined}
                        className="a-muted a-th a-surface2 px-4 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider">
                        {field ? (
                          <button type="button" onClick={() => handleSort(field)} className="inline-flex items-center gap-1 uppercase tracking-wider hover:opacity-80">
                            {label}
                            <ArrowUpDown size={11} className={sortField === field ? "a-accent" : "a-faint"} />
                          </button>
                        ) : (label || <span className="sr-only">Actions</span>)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="a-divide divide-y">
                  {loading && Array.from({ length: 6 }).map((_, i) => (
                    <tr key={`sk-${i}`}>
                      <td colSpan={COLS.length + 1} className="px-4 py-3"><div className="a-skel h-9 w-full" /></td>
                    </tr>
                  ))}
                  {!loading && pageRows.map((sale) => {
                    const st = getStatusCfg(sale.status);
                    const cat = getCatStyle(sale.category);
                    const dl = getDeadlineInfo(sale.deadline, sale.status);
                    const isEdit = editingId === sale.id;
                    const isSel = selectedIds.has(sale.id);
                    const pct = sale.totalAmount > 0 ? Math.min(100, (sale.upfrontPayment / sale.totalAmount) * 100) : 0;
                    const onKey = (e) => {
                      if (!isEdit) return;
                      if (e.key === "Enter" && e.target.tagName !== "SELECT") { e.preventDefault(); saveEdit(sale.id); }
                      if (e.key === "Escape") cancelEdit();
                    };
                    return (
                      <React.Fragment key={sale.id}>
                        <tr className="a-row" data-selected={isSel} onKeyDown={onKey}>
                          <td className="px-4 py-3">
                            <input type="checkbox" checked={isSel} onChange={() => toggleSelect(sale.id)}
                              aria-label={`Select sale for ${sale.clientName}`} className="h-4 w-4 cursor-pointer rounded"
                              style={{ accentColor: "var(--accent)" }} />
                          </td>

                          {/* Client */}
                          <td className="px-4 py-3">
                            <div className="a-ink max-w-[14rem] truncate font-semibold">{sale.clientName}</div>
                            <div className="a-muted mt-0.5 flex flex-col gap-0.5 text-xs">
                              {sale.clientEmail && (
                                <span className="flex items-center gap-1"><Mail size={11} className="a-faint shrink-0" />
                                  <span className="max-w-[12rem] truncate">{sale.clientEmail}</span></span>
                              )}
                              {sale.clientPhone && (
                                <span className="flex items-center gap-1"><Phone size={11} className="a-faint shrink-0" />{sale.clientPhone}</span>
                              )}
                            </div>
                          </td>

                          {/* Employee */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <Avatar name={sale.employeeName} />
                              <span className="a-ink max-w-[10rem] truncate font-medium">{sale.employeeName || "\u2014"}</span>
                            </div>
                          </td>

                          {/* Category */}
                          <td className="px-4 py-3">
                            {isEdit ? (
                              <select value={editData.category} onChange={(e) => onEditChange("category", e.target.value)}
                                className="a-input a-input-sm" aria-label="Category">
                                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                              </select>
                            ) : (
                              <Pill color={cat.color} Icon={cat.Icon}>
                                {categories.find((c) => c.id === sale.category)?.name || sale.category || "\u2014"}
                              </Pill>
                            )}
                          </td>

                          {/* Amount */}
                          <td className="whitespace-nowrap px-4 py-3">
                            {isEdit ? (
                              <div className="flex flex-col gap-1.5">
                                <input type="number" min="0" step="0.01" value={editData.totalAmount} aria-label="Total amount"
                                  onChange={(e) => onEditChange("totalAmount", e.target.value)} onWheel={(e) => e.target.blur()}
                                  className="a-input a-input-sm a-num w-28 text-right" placeholder="Total" />
                                <input type="number" min="0" step="0.01" value={editData.upfrontPayment} aria-label="Upfront payment"
                                  onChange={(e) => onEditChange("upfrontPayment", e.target.value)} onWheel={(e) => e.target.blur()}
                                  className="a-input a-input-sm a-num w-28 text-right" placeholder="Upfront" />
                              </div>
                            ) : (
                              <>
                                <div className="a-ink font-bold">{formatCurrency(sale.totalAmount)}</div>
                                <div className="mt-0.5 text-xs font-semibold" style={{ color: "var(--s-green)" }}>
                                  {formatCurrency(sale.upfrontPayment)} paid
                                </div>
                                <div className="a-seg mt-1 w-24" style={{ height: 5 }} role="progressbar"
                                  aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Paid percentage">
                                  <div style={{ width: `${pct}%`, background: "var(--s-green)" }} />
                                </div>
                              </>
                            )}
                          </td>

                          {/* Merchant */}
                          <td className="px-4 py-3">
                            {isEdit ? (
                              <select value={editData.merchant} onChange={(e) => onEditChange("merchant", e.target.value)}
                                className="a-input a-input-sm" aria-label="Merchant">
                                <option value="">None</option>
                                {MERCHANTS.map((m) => <option key={m} value={m}>{m}</option>)}
                              </select>
                            ) : (
                              <span className="a-muted text-xs">{sale.merchant || "\u2014"}</span>
                            )}
                          </td>

                          {/* Status + deadline */}
                          <td className="px-4 py-3">
                            {isEdit ? (
                              <div className="flex flex-col gap-1.5">
                                <select value={editData.status} onChange={(e) => onEditChange("status", e.target.value)}
                                  className="a-input a-input-sm" aria-label="Status">
                                  {ALL_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
                                </select>
                                <input type="date" value={editData.deadline || ""} aria-label="Deadline"
                                  onChange={(e) => onEditChange("deadline", e.target.value)} className="a-input a-input-sm" />
                              </div>
                            ) : (
                              <div className="flex flex-col items-start gap-1">
                                <Pill color={st.color} Icon={st.Icon}>{statusLabel(sale.status)}</Pill>
                                {dl && <Pill color={dl.color}>{dl.label}</Pill>}
                              </div>
                            )}
                          </td>

                          {/* Date */}
                          <td className="a-muted whitespace-nowrap px-4 py-3 text-xs">{fmtDate(sale.saleDate)}</td>

                          {/* Actions */}
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1.5">
                              {isEdit ? (
                                <>
                                  <button onClick={() => saveEdit(sale.id)} disabled={saving} className="a-btn a-btn-ok a-icon-btn" title="Save (Enter)" aria-label="Save changes">
                                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                                  </button>
                                  <button onClick={cancelEdit} disabled={saving} className="a-btn a-icon-btn" title="Cancel (Esc)" aria-label="Cancel editing"><X size={14} /></button>
                                </>
                              ) : (
                                <>
                                  <button onClick={() => startEdit(sale)} className="a-btn a-icon-btn" title="Edit" aria-label="Edit sale"><Edit size={14} /></button>
                                  <button onClick={() => handleDelete(sale.id)} className="a-btn a-btn-danger a-icon-btn" title="Delete" aria-label="Delete sale"><Trash2 size={14} /></button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                        {isEdit && editErr && (
                          <tr>
                            <td colSpan={COLS.length + 1} className="px-4 pb-3 pt-0">
                              <p role="alert" className="text-xs font-medium" style={{ color: "var(--s-red)" }}>{editErr}</p>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Empty */}
            {!loading && filtered.length === 0 && !error && (
              <div className="flex flex-col items-center px-6 py-16 text-center">
                <div className="a-soft a-accent mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"><ShoppingBag size={26} /></div>
                <h3 className="a-ink text-lg font-bold">No sales found</h3>
                <p className="a-muted mb-5 mt-1 text-sm">
                  {anyFilter ? "No sales match your filters." : "Nothing recorded for this period yet."}
                </p>
                {anyFilter ? (
                  <button onClick={resetFilters} className="a-btn"><X size={14} /> Clear filters</button>
                ) : (
                  <button onClick={() => setShowForm(true)} className="a-btn a-btn-primary"><Plus size={14} /> Add first sale</button>
                )}
              </div>
            )}

            {/* Pagination */}
            {!loading && filtered.length > PER_PAGE && (
              <div className="a-line a-surface2 flex flex-wrap items-center justify-between gap-3 rounded-b-[14px] border-t px-5 py-3">
                <span className="a-muted text-sm">
                  Showing {(safePage - 1) * PER_PAGE + 1}&ndash;{Math.min(safePage * PER_PAGE, filtered.length)} of {filtered.length}
                </span>
                <div className="flex items-center gap-2">
                  <button onClick={() => setPage(Math.max(1, safePage - 1))} disabled={safePage === 1} className="a-btn">Previous</button>
                  <span className="a-muted px-2 text-sm font-semibold">Page {safePage} of {totalPages}</span>
                  <button onClick={() => setPage(Math.min(totalPages, safePage + 1))} disabled={safePage === totalPages} className="a-btn">Next</button>
                </div>
              </div>
            )}
          </section>
        </div>

        {showForm && (
          <AddSaleModal
            categories={categories}
            employees={employees}
            saving={saving}
            onSubmit={handleAddSale}
            onClose={() => setShowForm(false)}
          />
        )}
      </div>
    </ProtectedModule>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   ADD SALE MODAL
   ═══════════════════════════════════════════════════════════════════════════ */
const empName = (e) => e?.name || `${e?.first_name || ""} ${e?.last_name || ""}`.trim();

const AddSaleModal = ({ categories, employees, saving, onSubmit, onClose }) => {
  const [form, setForm] = useState({
    employeeId: "", employeeName: "", employeeEmail: "",
    clientName: "", clientEmail: "", clientPhone: "", projectDescription: "",
    category: categories[0]?.id || "website-design",
    totalAmount: "", upfrontPayment: "",
    merchant: "Stripe", paymentMethod: "Credit Card", accountName: "",
    saleDate: todayISO(), deadline: "", status: "pending", notes: "",
  });
  const [errs, setErrs] = useState({});
  const [empQuery, setEmpQuery] = useState("");
  const [empOpen, setEmpOpen] = useState(false);
  const empRef = useRef(null);

  const selectedEmp = employees.find((e) => String(e.id) === String(form.employeeId));
  const q = empQuery.trim().toLowerCase();
  const filteredEmployees = employees.filter(
    (e) => !q || empName(e).toLowerCase().includes(q) || (e.email || "").toLowerCase().includes(q),
  );

  useEffect(() => {
    const onDown = (e) => { if (empRef.current && !empRef.current.contains(e.target)) setEmpOpen(false); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const set = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }));
    setErrs((p) => ({ ...p, [field]: null }));
  };

  const pickEmployee = (emp) => {
    setForm((p) => ({
      ...p,
      employeeId: emp ? emp.id : "",
      employeeName: emp ? empName(emp) : "",
      employeeEmail: emp?.email || "",
    }));
    setErrs((p) => ({ ...p, employeeId: null }));
    setEmpQuery("");
    setEmpOpen(false);
  };

  const total = num(form.totalAmount);
  const upfront = num(form.upfrontPayment);
  const remaining = Math.max(0, total - upfront);

  const validate = () => {
    const e = {};
    if (!form.employeeId) e.employeeId = "Select an employee";
    if (!form.clientName.trim()) e.clientName = "Client name is required";
    if (total <= 0) e.totalAmount = "Enter an amount greater than zero";
    if (upfront < 0) e.upfrontPayment = "Can't be negative";
    else if (upfront > total) e.upfrontPayment = "Cannot exceed the total";
    if (!form.saleDate) e.saleDate = "Sale date is required";
    if (form.deadline && form.saleDate && form.deadline < form.saleDate) e.deadline = "Deadline is before the sale date";
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (saving) return;
    if (validate()) onSubmit(form);
  };

  return (
    <Modal onClose={onClose} label="Add new sale">
      <div className="a-line sticky top-0 z-10 flex items-center justify-between gap-3 border-b px-6 py-4" style={{ background: "var(--surface)" }}>
        <div className="flex items-center gap-3">
          <div className="a-soft a-accent flex h-10 w-10 items-center justify-center rounded-xl"><ShoppingBag size={18} /></div>
          <div>
            <h3 className="a-ink text-lg font-extrabold tracking-tight">Add new sale</h3>
            <p className="a-muted text-xs">Record a sale and assign it to an employee</p>
          </div>
        </div>
        <button onClick={onClose} aria-label="Close" className="a-btn a-icon-btn"><X size={16} /></button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
        <Section icon={Users} title="Assign to employee *">
          <div className="relative" ref={empRef}>
            {selectedEmp ? (
              <div className="a-surface a-line flex items-center gap-3 rounded-lg border px-3 py-2.5">
                <Avatar name={empName(selectedEmp)} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="a-ink truncate text-sm font-semibold">{empName(selectedEmp)}</div>
                  <div className="a-muted truncate text-xs">{selectedEmp.email || selectedEmp.employee_id}</div>
                </div>
                <button type="button" onClick={() => pickEmployee(null)} className="a-btn a-icon-btn" aria-label="Change employee"><X size={14} /></button>
              </div>
            ) : (
              <>
                <Search className="a-faint pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                <input type="text" placeholder="Search employee by name or email…" value={empQuery} autoComplete="off"
                  aria-label="Search employee" aria-invalid={Boolean(errs.employeeId)}
                  onChange={(e) => { setEmpQuery(e.target.value); setEmpOpen(true); }}
                  onFocus={() => setEmpOpen(true)}
                  onKeyDown={(e) => { if (e.key === "Escape" && empOpen) { e.stopPropagation(); setEmpOpen(false); } }}
                  className="a-input pl-9" />
                {empOpen && (
                  <div className="a-card absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto">
                    {filteredEmployees.length > 0 ? filteredEmployees.map((emp) => (
                      <button key={emp.id} type="button" onMouseDown={(e) => { e.preventDefault(); pickEmployee(emp); }}
                        className="a-hover a-line flex w-full items-center gap-3 border-b px-4 py-2.5 text-left last:border-0">
                        <Avatar name={empName(emp)} size={30} />
                        <div className="min-w-0 flex-1">
                          <div className="a-ink truncate text-sm font-medium">{empName(emp)}</div>
                          <div className="a-muted truncate text-xs">{emp.email || emp.employee_id}</div>
                        </div>
                      </button>
                    )) : (
                      <div className="a-muted px-4 py-4 text-center text-sm">
                        {employees.length === 0 ? "No active Sales employees available" : "No employees found"}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          {errs.employeeId && <p role="alert" className="mt-1.5 text-xs font-medium" style={{ color: "var(--s-red)" }}>{errs.employeeId}</p>}
        </Section>

        <Section icon={User} title="Client information">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Client name" required error={errs.clientName} htmlFor="f-client">
              <input id="f-client" type="text" value={form.clientName} aria-invalid={Boolean(errs.clientName)}
                onChange={(e) => set("clientName", e.target.value)} placeholder="Acme Corp" className="a-input" />
            </Field>
            <Field label="Client email" htmlFor="f-email">
              <input id="f-email" type="email" value={form.clientEmail}
                onChange={(e) => set("clientEmail", e.target.value)} placeholder="client@company.com" className="a-input" />
            </Field>
            <Field label="Client phone" htmlFor="f-phone">
              <input id="f-phone" type="tel" value={form.clientPhone}
                onChange={(e) => set("clientPhone", e.target.value)} placeholder="+1 (555) 000-0000" className="a-input" />
            </Field>
            <Field label="Category" htmlFor="f-cat">
              <select id="f-cat" value={form.category} onChange={(e) => set("category", e.target.value)} className="a-input">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </div>
        </Section>

        <Section icon={Filter} title="Project details">
          <textarea rows={3} value={form.projectDescription} aria-label="Project description"
            onChange={(e) => set("projectDescription", e.target.value)}
            placeholder="Describe the project or service…" className="a-input mb-4 resize-none" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="Sale date" required error={errs.saleDate} htmlFor="f-sdate">
              <input id="f-sdate" type="date" value={form.saleDate} aria-invalid={Boolean(errs.saleDate)}
                onChange={(e) => set("saleDate", e.target.value)} className="a-input" />
            </Field>
            <Field label="Deadline" error={errs.deadline} htmlFor="f-deadline">
              <input id="f-deadline" type="date" value={form.deadline} min={form.saleDate || undefined}
                aria-invalid={Boolean(errs.deadline)} onChange={(e) => set("deadline", e.target.value)} className="a-input" />
            </Field>
            <Field label="Status" htmlFor="f-status">
              <select id="f-status" value={form.status} onChange={(e) => set("status", e.target.value)} className="a-input">
                {ALL_STATUSES.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </Field>
          </div>
        </Section>

        <Section icon={CreditCard} title="Payment details">
          <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <Field label="Total amount ($)" required error={errs.totalAmount} htmlFor="f-total">
              <input id="f-total" type="number" min="0" step="0.01" value={form.totalAmount} placeholder="0.00"
                aria-invalid={Boolean(errs.totalAmount)} onChange={(e) => set("totalAmount", e.target.value)}
                onWheel={(e) => e.target.blur()} className="a-input a-num" />
            </Field>
            <Field label="Upfront payment ($)" error={errs.upfrontPayment} htmlFor="f-upfront">
              <input id="f-upfront" type="number" min="0" step="0.01" value={form.upfrontPayment} placeholder="0.00"
                aria-invalid={Boolean(errs.upfrontPayment)} onChange={(e) => set("upfrontPayment", e.target.value)}
                onWheel={(e) => e.target.blur()} className="a-input a-num" />
            </Field>
            <Field label="Remaining balance" htmlFor="f-rem">
              <input id="f-rem" type="text" disabled value={formatCurrency(remaining)} className="a-input" />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Merchant" htmlFor="f-merchant">
              <select id="f-merchant" value={form.merchant} onChange={(e) => set("merchant", e.target.value)} className="a-input">
                <option value="">None</option>
                {MERCHANTS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Account name" htmlFor="f-acct">
              <input id="f-acct" type="text" value={form.accountName} onChange={(e) => set("accountName", e.target.value)}
                placeholder="Defaults to client name" className="a-input" />
            </Field>
          </div>
        </Section>

        <Field label="Notes" htmlFor="f-notes">
          <textarea id="f-notes" rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)}
            placeholder="Any additional notes…" className="a-input resize-none" />
        </Field>

        <div className="a-soft a-line flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
          <div className="flex flex-wrap gap-6">
            {[["Total", total, "var(--accent)"], ["Upfront", upfront, "var(--s-green)"], ["Remaining", remaining, "var(--s-amber)"]].map(([l, v, c]) => (
              <div key={l}>
                <p className="a-muted text-xs font-semibold">{l}</p>
                <p className="text-base font-extrabold" style={{ color: c }}>{formatCurrency(v)}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="a-btn">Cancel</button>
            <button type="submit" disabled={saving} className="a-btn a-btn-primary">
              {saving ? <><Loader2 size={14} className="animate-spin" /> Saving…</> : <><Plus size={14} /> Add sale</>}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default AdvancedSalesManagement;