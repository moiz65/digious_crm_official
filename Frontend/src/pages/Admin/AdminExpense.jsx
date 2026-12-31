import React, { useState, useEffect, useCallback, useRef } from "react";
import Sidebar from "../../components/Sidebar";
import EmployeeSidebar from "../../components/EmployeeSidebar";
import { useAuth } from "../../context/AuthContext";
import { confirmDialog } from "../../utils/confirm";
import { useTheme, tokens } from "../../utils/theme";
import { DashboardHeader } from "../../components/DashboardComponents";
import {
  DollarSign,
  Search,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  X,
  RefreshCw,
  Receipt,
  TrendingUp,
  TrendingDown,
  Calendar,
  Tag,
  CheckCircle,
  XCircle,
  LayoutList,
  Check,
  Wallet,
  ChevronLeft,
  ChevronRight,
  FilterX,
} from "lucide-react";

import ProtectedModule from "../../components/ProtectedModule";
import PaymentTypes from "./PaymentTypes";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const API_BASE = process.env.REACT_APP_API_URL
  ? `${process.env.REACT_APP_API_URL}/api/${process.env.REACT_APP_API_VERSION || "v1"}`
  : "http://localhost:5000/api/v1";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 0,
  })
    .format(amount || 0)
    .replace("PKR", "Rs.");

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (timeStr) => {
  if (!timeStr) return "";
  const [h, m] = timeStr.split(":");
  const d = new Date();
  d.setHours(+h, +m);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const fmtExpenseId = (id) => `#EXP-${String(id).padStart(3, "0")}`;
const getToken = () => localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const apiFetch = async (url, opts = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  try {
    const r = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
      },
      signal: controller.signal,
      ...opts,
    });
    clearTimeout(timeoutId);
    const text = await r.text();
    if (!text.trim()) return { success: false, message: `Empty response (${r.status})` };
    try {
      return JSON.parse(text);
    } catch {
      return { success: false, message: `Server error (${r.status})` };
    }
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      return { success: false, message: "Request timed out - please try again" };
    }
    throw err;
  }
};

const COLORS = [
  "#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444",
  "#EC4899", "#06B6D4", "#84CC16", "#F97316", "#6366F1",
];
const getRandomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

const PAYMENT_TYPES = [
  { value: "Bank Account", label: "Bank Account" },
  { value: "PayPal", label: "PayPal" },
  { value: "Cash", label: "Cash" },
  { value: "Credit Card", label: "Credit Card" },
];

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* ------------------------------------------------------------------ */
/* Theme (same approach as the HR dashboard: theme.js tokens + extras) */
/* ------------------------------------------------------------------ */

const pageExt = {
  light: {
    line: "border-[#DCE7F3]", divide: "divide-[#DCE7F3]",
    soft: "bg-[#F5F9FE]",
    input:
      "bg-white border border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 outline-none focus:border-[#1670C9] focus:ring-2 focus:ring-[#1670C9]/20",
    thead: "bg-[#F5F9FE] text-slate-500",
    rowHover: "hover:bg-[#F5F9FE]",
    seg: "bg-[#EAF2FB]",
    segOn: "bg-white text-[#1670C9] shadow-sm",
    segOff: "text-slate-500 hover:text-slate-800",
    btnPrimary:
      "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-[#CBDAEA] bg-white text-slate-700 hover:bg-[#F5F9FE]",
    btnDanger: "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
    errorBox: "border-rose-200 bg-rose-50 text-rose-700",
    okBox: "border-emerald-200 bg-emerald-50 text-emerald-700",
    iconBlue: "text-blue-600 hover:bg-blue-50",
    iconAmber: "text-amber-600 hover:bg-amber-50",
    iconRose: "text-rose-600 hover:bg-rose-50",
    iconGreen: "text-emerald-600 hover:bg-emerald-50",
    series: { month: "#1670C9", prev: "#059669", today: "#f59e0b", avg: "#7c3aed", up: "#e11d48", down: "#059669" },
    pillOn: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    pillOff: "bg-slate-100 text-slate-600 ring-slate-500/20",
    dd: "shadow-xl shadow-slate-900/10",
  },
  dark: {
    line: "border-white/[0.08]", divide: "divide-white/[0.08]",
    soft: "bg-white/[0.03]",
    input:
      "bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20",
    thead: "bg-white/[0.03] text-slate-400",
    rowHover: "hover:bg-white/[0.04]",
    seg: "bg-white/[0.06]",
    segOn: "bg-[#11151D] text-sky-300 shadow-sm",
    segOff: "text-slate-400 hover:text-slate-100",
    btnPrimary:
      "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]",
    btnDanger: "border border-rose-400/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
    errorBox: "border-rose-400/20 bg-rose-500/10 text-rose-300",
    okBox: "border-emerald-400/20 bg-emerald-500/10 text-emerald-300",
    iconBlue: "text-sky-300 hover:bg-white/10",
    iconAmber: "text-amber-300 hover:bg-white/10",
    iconRose: "text-rose-300 hover:bg-white/10",
    iconGreen: "text-emerald-300 hover:bg-white/10",
    series: { month: "#38a3f5", prev: "#199e70", today: "#c98500", avg: "#9085e9", up: "#e0527a", down: "#199e70" },
    pillOn: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
    pillOff: "bg-white/10 text-slate-300 ring-white/10",
    dd: "shadow-2xl shadow-black/50",
  },
};

const useT = () => {
  const { theme, isDark } = useTheme();
  return { T: { ...tokens[theme], ...pageExt[theme] }, isDark };
};

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

const Th = ({ children, className = "" }) => (
  <th className={`px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider ${className}`}>
    {children}
  </th>
);

const CategoryChip = ({ name, color, T }) => (
  <span
    className="inline-flex max-w-full items-center truncate rounded-full px-2.5 py-1 text-xs font-semibold"
    style={
      color
        ? { background: `${color}22`, color }
        : undefined
    }
  >
    {color ? null : null}
    <span className={color ? "" : `${T.muted}`}>{name || "—"}</span>
  </span>
);

const ActiveBadge = ({ active, T }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
      active ? T.pillOn : T.pillOff
    }`}
  >
    {active ? "Active" : "Inactive"}
  </span>
);

const IconBtn = ({ onClick, title, className, children }) => (
  <button onClick={onClick} title={title} aria-label={title} className={`inline-flex items-center justify-center rounded-lg p-2 transition ${className}`}>
    {children}
  </button>
);

const KpiTile = ({ icon: Icon, color, label, value, hint, hintIcon: HintIcon, visible, onToggle, onClick, T }) => (
  <div
    onClick={onClick}
    className={`rounded-2xl p-4 sm:p-5 ${T.card} ${onClick ? "cursor-pointer transition hover:-translate-y-0.5" : ""}`}
  >
    <div className="flex items-start justify-between gap-2">
      <span className="rounded-xl p-3" style={{ color, background: `${color}1F` }}>
        <Icon className="h-5 w-5" />
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label={visible ? "Hide value" : "Show value"}
        className={`rounded-lg p-1.5 transition hover:opacity-70 ${T.muted}`}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
    <p className={`mt-4 text-xs font-semibold uppercase tracking-wider ${T.muted}`}>{label}</p>
    <p className={`mt-1 truncate text-2xl tabular-nums sm:text-[28px] ${T.title}`}>{visible ? value : "****"}</p>
    <p className={`mt-1.5 flex items-center gap-1.5 truncate text-xs ${T.muted}`}>
      {HintIcon && visible && <HintIcon className="h-3.5 w-3.5 shrink-0" />}
      {visible ? hint : "**"}
    </p>
  </div>
);

const Banner = ({ kind, children, onClose, T }) => (
  <div
    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
      kind === "error" ? T.errorBox : T.okBox
    }`}
  >
    {kind === "error" ? <X className="h-4 w-4 shrink-0" /> : <Check className="h-4 w-4 shrink-0" />}
    <span className="min-w-0 flex-1">{children}</span>
    <button onClick={onClose} aria-label="Dismiss" className="shrink-0 hover:opacity-70">
      <X className="h-4 w-4" />
    </button>
  </div>
);

const Empty = ({ icon: Icon, title, text, T }) => (
  <div className="px-6 py-14 text-center">
    <Icon className={`mx-auto mb-3 h-10 w-10 ${T.faint}`} />
    <p className={`font-medium ${T.text}`}>{title}</p>
    <p className={`mt-1 text-sm ${T.muted}`}>{text}</p>
  </div>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const AdminExpense = () => {
  const { user } = useAuth();
  const { T } = useT();
  const isBusinessUnitHead = user?.designation?.trim().toLowerCase() === "operations manager";
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("expenses");

  // ── Tab ──
  const [activeTab, setActiveTab] = useState("expenses"); // "expenses" | "categories" | "payment-types"

  // ── Expenses state ──
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchRef = useRef(null);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [dateRange, setDateRange] = useState({ from: "", to: "" });
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [expenseForm, setExpenseForm] = useState({
    category_id: "",
    amount: "",
    payment_type: "Bank Account",
    note: "",
    expense_date: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);

  // ── Monthly summary state ──
  const [, setMonthlySummary] = useState([]);

  // Per-tile value visibility (amounts are hidden by default)
  const [visible, setVisible] = useState({ month: false, prev: false, today: false, avg: false });
  const toggleVisible = (key) => setVisible((prev) => ({ ...prev, [key]: !prev[key] }));

  // ── Category state ──
  const [showCatModal, setShowCatModal] = useState(false);
  const [selectedCat, setSelectedCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: "", description: "", color: "#3B82F6" });
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState(null);
  const [catSuccess, setCatSuccess] = useState(null);
  const [catSearch, setCatSearch] = useState("");
  const [paymentTypeFilter, setPaymentTypeFilter] = useState("All");
  const [paymentTypes, setPaymentTypes] = useState([]);

  /* ---------------------------- data ---------------------------- */

  const fetchCategories = useCallback(async () => {
    const data = await apiFetch(`${API_BASE}/expenses/categories`);
    if (data.success) setCategories(data.data || []);
  }, []);

  const fetchPaymentTypes = useCallback(async () => {
    try {
      const data = await apiFetch(`${API_BASE}/types/payment-types?include_inactive=true`);
      if (data.success) setPaymentTypes(data.data);
    } catch (err) {
      console.error("Error fetching payment types:", err);
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchCategories(), fetchPaymentTypes()]);
  }, [fetchCategories, fetchPaymentTypes]);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (dateRange.from) params.append("from", dateRange.from);
      if (dateRange.to) params.append("to", dateRange.to);
      if (selectedCategory !== "All") {
        const cat = categories.find((c) => c.name === selectedCategory);
        if (cat) params.append("category_id", cat.id);
      }
      const data = await apiFetch(`${API_BASE}/expenses?${params}`);
      if (data.success) {
        setExpenses(data.data || []);
      } else {
        setError(data.message || "Failed to load expenses");
        setExpenses([]);
      }
    } catch (err) {
      setError(err.message || "Network error");
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, [dateRange, selectedCategory, categories]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const fetchMonthlySummary = useCallback(async () => {
    try {
      const data = await apiFetch(`${API_BASE}/expenses/summary/monthly`);
      if (data.success) setMonthlySummary(data.data || []);
    } catch (err) {
      /* silent */
    }
  }, []);
  useEffect(() => {
    fetchMonthlySummary();
  }, [fetchMonthlySummary]);

  // Autocomplete suggestions
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSuggestions([]);
      return;
    }
    const q = searchQuery.toLowerCase().replace(/^#?exp-?/i, "").trim();
    const catSuggestions = categories
      .filter((c) => c.name.toLowerCase().includes(q))
      .map((c) => ({ type: "category", label: c.name, value: c.name, color: c.color }));
    const expSuggestions = expenses
      .filter((e) => {
        const rawId = String(e.id).padStart(3, "0");
        return (
          fmtExpenseId(e.id).toLowerCase().includes(q) ||
          rawId.includes(q) ||
          String(e.id).includes(q) ||
          (e.note && e.note.toLowerCase().includes(q))
        );
      })
      .slice(0, 4)
      .map((e) => ({
        type: "expense",
        label: e.note ? `${fmtExpenseId(e.id)} – ${e.note.slice(0, 30)}` : fmtExpenseId(e.id),
        value: String(e.id).padStart(3, "0"),
      }));
    setSuggestions([...catSuggestions, ...expSuggestions].slice(0, 8));
  }, [searchQuery, categories, expenses]);

  // Close suggestions on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSuggestions(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  /* --------------------------- expense CRUD ---------------------- */

  const handleSubmitExpense = async (e) => {
    e.preventDefault();
    if (!expenseForm.category_id || !expenseForm.amount) return;
    setSaving(true);
    setError(null);
    try {
      const body = {
        category_id: +expenseForm.category_id,
        amount: +expenseForm.amount,
        payment_type: expenseForm.payment_type || "Bank Account",
        note: expenseForm.note || "",
        expense_date: expenseForm.expense_date || new Date().toISOString().slice(0, 10),
      };

      const data = selectedExpense
        ? await apiFetch(`${API_BASE}/expenses/${selectedExpense.id}`, {
            method: "PUT",
            body: JSON.stringify(body),
          })
        : await apiFetch(`${API_BASE}/expenses`, {
            method: "POST",
            body: JSON.stringify(body),
          });
      if (data.success) {
        await fetchExpenses();
        await fetchMonthlySummary();
        closeExpenseModal();
      } else setError(data.message || "Failed to save");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!(await confirmDialog("Delete this expense?"))) return;
    const data = await apiFetch(`${API_BASE}/expenses/${id}`, { method: "DELETE" });
    if (data.success) {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      fetchMonthlySummary();
    } else setError(data.message || "Failed to delete");
  };

  const openAddExpense = () => {
    setSelectedExpense(null);
    setExpenseForm({
      category_id: "",
      amount: "",
      payment_type: "Bank Account",
      note: "",
      expense_date: new Date().toISOString().slice(0, 10),
    });
    setShowExpenseModal(true);
  };

  const openEditExpense = (expense) => {
    setSelectedExpense(expense);
    setExpenseForm({
      category_id: expense.category_id?.toString() || "",
      amount: expense.amount?.toString() || "",
      payment_type: expense.payment_type || "Bank Account",
      note: expense.note || "",
      expense_date: expense.expense_date
        ? expense.expense_date.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    });
    setShowExpenseModal(true);
  };

  const closeExpenseModal = () => {
    setShowExpenseModal(false);
    setSelectedExpense(null);
    setExpenseForm({
      category_id: "",
      amount: "",
      payment_type: "Bank Account",
      note: "",
      expense_date: new Date().toISOString().slice(0, 10),
    });
  };

  /* --------------------------- category CRUD --------------------- */

  const handleSubmitCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    setCatSaving(true);
    setCatError(null);
    try {
      const body = {
        name: catForm.name.trim(),
        description: catForm.description,
        color: selectedCat ? selectedCat.color : getRandomColor(),
      };
      const data = selectedCat
        ? await apiFetch(`${API_BASE}/expenses/categories/${selectedCat.id}`, {
            method: "PUT",
            body: JSON.stringify(body),
          })
        : await apiFetch(`${API_BASE}/expenses/categories`, {
            method: "POST",
            body: JSON.stringify(body),
          });
      if (data.success) {
        await fetchCategories();
        closeCatModal();
      } else setCatError(data.message || "Failed to save category");
    } catch (err) {
      setCatError(err.message);
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    const cat = categories.find((c) => c.id === id);
    if (!(await confirmDialog(`Permanently delete "${cat.name}"? This cannot be undone.`))) return;
    setCatError(null);
    setCatSuccess(null);
    const data = await apiFetch(`${API_BASE}/expenses/categories/${id}`, { method: "DELETE" });
    if (data.success) {
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setCatSuccess(`Category "${cat.name}" deleted permanently.`);
      setTimeout(() => setCatSuccess(null), 3000);
    } else {
      setCatError(data.message || "Failed to delete category");
    }
  };

  const handleToggleCategoryActive = async (cat) => {
    const data = await apiFetch(`${API_BASE}/expenses/categories/${cat.id}`, {
      method: "PUT",
      body: JSON.stringify({ is_active: cat.is_active ? 0 : 1 }),
    });
    if (data.success) fetchCategories();
  };

  const openAddCategory = () => {
    setSelectedCat(null);
    setCatForm({ name: "", description: "", color: "#3B82F6" });
    setShowCatModal(true);
  };
  const openEditCategory = (cat) => {
    setSelectedCat(cat);
    setCatForm({ name: cat.name, description: cat.description || "", color: cat.color || "#3B82F6" });
    setShowCatModal(true);
  };
  const closeCatModal = () => {
    setShowCatModal(false);
    setSelectedCat(null);
    setCatForm({ name: "", description: "", color: "#3B82F6" });
    setCatError(null);
  };

  /* ----------------------------- stats --------------------------- */

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().slice(0, 10);

  const sumOf = (list) => list.reduce((s, e) => s + parseFloat(e.amount || 0), 0);
  const totalExpenses = sumOf(expenses);
  const todayTotal = sumOf(expenses.filter((e) => e.expense_date === today));
  const yesterdayTotal = sumOf(expenses.filter((e) => e.expense_date === yesterdayStr));
  const averageExpense = expenses.length > 0 ? totalExpenses / expenses.length : 0;
  const todayChange =
    yesterdayTotal > 0
      ? (((todayTotal - yesterdayTotal) / yesterdayTotal) * 100).toFixed(1)
      : todayTotal > 0
        ? 100
        : 0;

  const isRangeSet = !!(dateRange.from || dateRange.to);

  const selectedMonthPfx = `${selectedYear}-${String(selectedMonth + 1).padStart(2, "0")}`;
  const selectedMonthTotal = sumOf(expenses.filter((e) => e.expense_date?.startsWith(selectedMonthPfx)));
  const prevMonthD = new Date(selectedYear, selectedMonth - 1, 1);
  const prevMonthPfx = `${prevMonthD.getFullYear()}-${String(prevMonthD.getMonth() + 1).padStart(2, "0")}`;
  const prevMonthList = expenses.filter((e) => e.expense_date?.startsWith(prevMonthPfx));
  const prevMonthTotal = sumOf(prevMonthList);
  const selMonthChange =
    prevMonthTotal > 0
      ? (((selectedMonthTotal - prevMonthTotal) / prevMonthTotal) * 100).toFixed(1)
      : selectedMonthTotal > 0
        ? 100
        : 0;

  const yearOptions = Array.from({ length: 6 }, (_, i) => now.getFullYear() - 2 + i);

  const clearDateRange = () => setDateRange({ from: "", to: "" });

  const goPrevMonth = () => {
    clearDateRange();
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else setSelectedMonth((m) => m - 1);
  };
  const goNextMonth = () => {
    clearDateRange();
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else setSelectedMonth((m) => m + 1);
  };

  /* ------------------------ client-side filter ------------------- */

  const filteredExpenses = expenses.filter((expense) => {
    const q = searchQuery.toLowerCase().replace(/^#?exp-?/i, "").trim();
    const expenseDate = String(expense.expense_date || "").slice(0, 10);
    const rawId = String(expense.id).padStart(3, "0");
    const matchSearch =
      !q ||
      fmtExpenseId(expense.id).toLowerCase().includes(q) ||
      rawId.includes(q) ||
      String(expense.id).includes(q) ||
      expense.category_name?.toLowerCase().includes(q) ||
      expense.note?.toLowerCase().includes(q);
    const matchCat = selectedCategory === "All" || expense.category_name === selectedCategory;
    const expensePaymentType = expense.payment_type || "Bank Account";
    const matchPaymentType = paymentTypeFilter === "All" || expensePaymentType === paymentTypeFilter;
    // Date range overrides month; otherwise scope to the selected month
    let matchDate = true;
    if (isRangeSet) {
      if (dateRange.from && expenseDate < dateRange.from) matchDate = false;
      if (dateRange.to && expenseDate > dateRange.to) matchDate = false;
    } else {
      matchDate = expenseDate.startsWith(selectedMonthPfx);
    }
    return matchSearch && matchCat && matchPaymentType && matchDate;
  });

  const filteredTotal = sumOf(filteredExpenses);
  const filteredCats = categories.filter(
    (c) =>
      !catSearch ||
      c.name.toLowerCase().includes(catSearch.toLowerCase()) ||
      (c.description || "").toLowerCase().includes(catSearch.toLowerCase()),
  );

  const filtersActive =
    !!searchQuery || selectedCategory !== "All" || paymentTypeFilter !== "All" || isRangeSet;
  const clearFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setPaymentTypeFilter("All");
    clearDateRange();
  };

  const paymentOptions = paymentTypes.length
    ? paymentTypes
        .filter((pt) => pt.is_active !== false)
        .map((pt) => ({
          value: pt.name || pt.value || pt.label,
          label: pt.name || pt.label || pt.value,
        }))
    : PAYMENT_TYPES;

  const labelClass = `mb-1.5 block text-xs font-semibold uppercase tracking-wider ${T.muted}`;
  const fieldClass = `w-full rounded-xl px-3 py-2.5 text-sm font-medium ${T.input}`;

  const tabs = [
    { id: "expenses", label: "Expenses", icon: LayoutList },
    { id: "categories", label: "Categories", icon: Tag, count: categories.length },
    { id: "payment-types", label: "Payment Types", icon: DollarSign, count: paymentTypes.length },
  ];

  /* ---------------------------- render -------------------------- */

  return (
    <div className={`flex h-screen ${T.page}`}>
      {isBusinessUnitHead ? (
        <EmployeeSidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          activeItem={activeItem}
          setActiveItem={setActiveItem}
        />
      ) : (
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          activeItem={activeItem}
          setActiveItem={setActiveItem}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header — same DashboardHeader used in SuperAdminDashboard */}
        <DashboardHeader
          title="Expense Management"
          subtitle={`${formatCurrency(filteredTotal)} total • ${filteredExpenses.length} records • ${categories.filter((c) => c.is_active).length} active categories`}
        />

        <ProtectedModule
          moduleName="expense"
          title="Expense Management"
          description="Sensitive expense information. Access requires security verification."
        >
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto space-y-6 px-4 pb-10 pt-4 sm:px-6 md:pt-6 lg:px-8">
              {/* Tabs + page actions */}
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              {/* Tabs */}
              <div className="min-w-0 max-w-full overflow-x-auto [&::-webkit-scrollbar]:hidden">
                <div className={`flex w-full rounded-xl p-1 sm:inline-flex sm:w-auto ${T.seg}`} role="tablist">
                  {tabs.map(({ id, label, icon: Icon, count }) => (
                    <button
                      key={id}
                      role="tab"
                      aria-selected={activeTab === id}
                      onClick={() => setActiveTab(id)}
                      className={`flex flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold sm:flex-none sm:gap-2 sm:text-sm transition sm:px-4 ${
                        activeTab === id ? T.segOn : T.segOff
                      }`}
                    >
                      <Icon className="hidden h-4 w-4 sm:block" />
                      {label}
                      {count !== undefined && (
                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold sm:px-2 sm:text-xs ${T.runningChip}`}>{count}</span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {activeTab !== "payment-types" && (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={fetchExpenses}
                    aria-label="Refresh"
                    className={`flex h-11 min-w-[44px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition sm:px-4 ${T.btnGhost}`}
                  >
                    <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                    <span className="hidden sm:inline">Refresh</span>
                  </button>
                  <button
                    onClick={activeTab === "expenses" ? openAddExpense : openAddCategory}
                    className={`flex h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition sm:flex-none ${T.btnPrimary}`}
                  >
                    <Plus className="h-4 w-4" />
                    {activeTab === "expenses" ? "Add Expense" : "Add Category"}
                  </button>
                </div>
              )}
              </div>

              {error && (
                <Banner kind="error" T={T} onClose={() => setError(null)}>
                  {error}
                </Banner>
              )}

              {/* ═════════════ EXPENSES TAB ═════════════ */}
              {activeTab === "expenses" && (
                <>
                  {/* KPI tiles */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
                    <KpiTile
                      T={T}
                      icon={Receipt}
                      color={T.series.month}
                      label={isRangeSet ? "Selected Range Total" : `${MONTH_NAMES[selectedMonth]} ${selectedYear}`}
                      value={formatCurrency(isRangeSet ? filteredTotal : selectedMonthTotal)}
                      hint={
                        isRangeSet
                          ? `${filteredExpenses.length} records`
                          : `${Math.abs(selMonthChange)}% vs prev month`
                      }
                      hintIcon={isRangeSet ? Receipt : selMonthChange >= 0 ? TrendingUp : TrendingDown}
                      visible={visible.month}
                      onToggle={() => toggleVisible("month")}
                      onClick={isRangeSet ? clearDateRange : undefined}
                    />
                    <KpiTile
                      T={T}
                      icon={Calendar}
                      color={T.series.prev}
                      label={
                        isRangeSet
                          ? "Date Range"
                          : `${MONTH_NAMES[prevMonthD.getMonth()]} ${prevMonthD.getFullYear()}`
                      }
                      value={isRangeSet ? `${filteredExpenses.length} found` : formatCurrency(prevMonthTotal)}
                      hint={
                        isRangeSet
                          ? `${dateRange.from || "Start"} → ${dateRange.to || "End"}`
                          : `${prevMonthList.length} records`
                      }
                      visible={visible.prev}
                      onToggle={() => toggleVisible("prev")}
                      onClick={
                        !isRangeSet
                          ? () => {
                              clearDateRange();
                              setSelectedMonth(prevMonthD.getMonth());
                              setSelectedYear(prevMonthD.getFullYear());
                            }
                          : undefined
                      }
                    />
                    <KpiTile
                      T={T}
                      icon={TrendingUp}
                      color={T.series.today}
                      label="Today"
                      value={formatCurrency(todayTotal)}
                      hint={`${Math.abs(todayChange)}% vs yesterday`}
                      hintIcon={todayChange >= 0 ? TrendingUp : TrendingDown}
                      visible={visible.today}
                      onToggle={() => toggleVisible("today")}
                    />
                    <KpiTile
                      T={T}
                      icon={Wallet}
                      color={T.series.avg}
                      label="Average Expense"
                      value={formatCurrency(averageExpense)}
                      hint={`across ${expenses.length} loaded records`}
                      visible={visible.avg}
                      onToggle={() => toggleVisible("avg")}
                    />
                  </div>

                  {/* Period + filters */}
                  <section className={`rounded-2xl ${T.card}`}>
                    <div className={`flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:px-5 ${T.line}`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className={`flex items-center gap-2 font-semibold ${T.title}`}>
                          <Calendar className="h-4 w-4" style={{ color: T.series.month }} />
                          {isRangeSet ? "Selected Range" : "Monthly Expenses"}
                        </h2>
                        {isRangeSet && (
                          <button
                            onClick={clearDateRange}
                            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${T.btnDanger}`}
                          >
                            <X className="h-3 w-3" /> Clear Range
                          </button>
                        )}
                      </div>

                      <div className="flex w-full items-center gap-2 sm:w-auto">
                        <button onClick={goPrevMonth} aria-label="Previous month" className={`rounded-lg p-2 ${T.btnGhost}`}>
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <select
                          value={selectedMonth}
                          onChange={(e) => {
                            clearDateRange();
                            setSelectedMonth(Number(e.target.value));
                          }}
                          aria-label="Month"
                          className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-sm font-semibold sm:flex-none ${T.input}`}
                        >
                          {MONTH_SHORT.map((m, i) => (
                            <option key={m} value={i}>{m}</option>
                          ))}
                        </select>
                        <select
                          value={selectedYear}
                          onChange={(e) => {
                            clearDateRange();
                            setSelectedYear(Number(e.target.value));
                          }}
                          aria-label="Year"
                          className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-sm font-semibold sm:flex-none ${T.input}`}
                        >
                          {yearOptions.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                        <button onClick={goNextMonth} aria-label="Next month" className={`rounded-lg p-2 ${T.btnGhost}`}>
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-4 p-4 sm:p-5">
                      <div className="grid grid-cols-2 gap-3 xl:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
                        {/* Search with autocomplete */}
                        <div ref={searchRef} className="relative col-span-2 xl:col-span-1">
                          <label className={labelClass} htmlFor="exp-search">Search</label>
                          <Search className={`pointer-events-none absolute bottom-3 left-3.5 h-4 w-4 ${T.muted}`} />
                          <input
                            id="exp-search"
                            type="text"
                            placeholder="ID, category, note…"
                            value={searchQuery}
                            onChange={(e) => {
                              setSearchQuery(e.target.value);
                              setShowSuggestions(true);
                            }}
                            onFocus={() => searchQuery && setShowSuggestions(true)}
                            className={`w-full rounded-xl py-2.5 pl-10 pr-9 text-sm font-medium ${T.input}`}
                          />
                          {searchQuery && (
                            <button
                              onClick={() => {
                                setSearchQuery("");
                                setSuggestions([]);
                                setShowSuggestions(false);
                              }}
                              aria-label="Clear search"
                              className={`absolute bottom-2.5 right-3 hover:opacity-70 ${T.muted}`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          )}
                          {showSuggestions && suggestions.length > 0 && (
                            <div className={`absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-xl ${T.card} ${T.dd}`}>
                              {suggestions.map((s, i) => (
                                <button
                                  key={i}
                                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${T.rowHover}`}
                                  onMouseDown={() => {
                                    setSearchQuery(s.value);
                                    setShowSuggestions(false);
                                  }}
                                >
                                  {s.type === "category" ? (
                                    <>
                                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color || "#6366f1" }} />
                                      <span className={`text-sm font-medium ${T.title}`}>{s.label}</span>
                                      <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] ${T.soft} ${T.muted}`}>Category</span>
                                    </>
                                  ) : (
                                    <>
                                      <Receipt className="h-4 w-4 shrink-0" style={{ color: T.series.month }} />
                                      <span className={`truncate text-sm ${T.text}`}>{s.label}</span>
                                      <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] ${T.soft} ${T.muted}`}>Expense</span>
                                    </>
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="col-span-2 min-w-0 sm:col-span-1">
                          <label className={labelClass} htmlFor="exp-cat">Category</label>
                          <select
                            id="exp-cat"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className={fieldClass}
                          >
                            <option value="All">All Categories</option>
                            {categories
                              .filter((c) => c.is_active)
                              .map((c) => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                              ))}
                          </select>
                        </div>

                        <div className="col-span-2 min-w-0 sm:col-span-1">
                          <label className={labelClass} htmlFor="exp-pay">Payment Type</label>
                          <select
                            id="exp-pay"
                            value={paymentTypeFilter}
                            onChange={(e) => setPaymentTypeFilter(e.target.value)}
                            className={fieldClass}
                          >
                            <option value="All">All Payment Types</option>
                            {paymentOptions.map((type) => (
                              <option key={type.value} value={type.value}>{type.label}</option>
                            ))}
                          </select>
                        </div>

                        <div className="min-w-0">
                          <label className={labelClass} htmlFor="exp-from">From</label>
                          <input
                            id="exp-from"
                            type="date"
                            value={dateRange.from}
                            onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
                            className={fieldClass}
                          />
                        </div>

                        <div className="min-w-0">
                          <label className={labelClass} htmlFor="exp-to">To</label>
                          <input
                            id="exp-to"
                            type="date"
                            value={dateRange.to}
                            onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
                            className={fieldClass}
                          />
                        </div>

                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${T.runningChip}`}>
                          {filteredExpenses.length} records
                        </span>
                        {filtersActive && (
                          <button
                            onClick={clearFilters}
                            className={`flex items-center gap-1.5 text-sm font-medium transition hover:opacity-70 ${T.text}`}
                          >
                            <FilterX className="h-4 w-4" /> Clear filters
                          </button>
                        )}
                      </div>
                    </div>
                  </section>

                  <ExpenseTable
                    data={filteredExpenses}
                    loading={loading}
                    filteredTotal={filteredTotal}
                    onView={(e) => {
                      setSelectedExpense(e);
                      setShowViewModal(true);
                    }}
                    onEdit={openEditExpense}
                    onDelete={handleDeleteExpense}
                  />
                </>
              )}

              {/* ═════════════ CATEGORIES TAB ═════════════ */}
              {activeTab === "categories" && (
                <>
                  {catError && (
                    <Banner kind="error" T={T} onClose={() => setCatError(null)}>{catError}</Banner>
                  )}
                  {catSuccess && (
                    <Banner kind="ok" T={T} onClose={() => setCatSuccess(null)}>{catSuccess}</Banner>
                  )}

                  <section className={`rounded-2xl p-4 sm:p-5 ${T.card}`}>
                    <div className="relative">
                      <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
                      <input
                        type="text"
                        placeholder="Search categories…"
                        value={catSearch}
                        onChange={(e) => setCatSearch(e.target.value)}
                        className={`w-full rounded-xl py-2.5 pl-10 pr-3 text-sm font-medium ${T.input}`}
                      />
                    </div>
                  </section>

                  {/* Phones: cards (2 columns) */}
                  <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 md:hidden">
                    {filteredCats.length === 0 ? (
                      <div className={`col-span-full rounded-2xl ${T.card}`}>
                        <Empty
                          T={T}
                          icon={Tag}
                          title="No categories found"
                          text={catSearch ? "Try a different search." : 'Click "Add Category" to create one.'}
                        />
                      </div>
                    ) : (
                      filteredCats.map((cat) => (
                        <div
                          key={cat.id}
                          className={`flex flex-col rounded-2xl p-3 ${T.card} ${!cat.is_active ? "opacity-60" : ""}`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white shadow"
                              style={{ background: cat.color || "#6366f1" }}
                            >
                              {cat.name.charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className={`truncate text-sm font-semibold ${T.title}`}>{cat.name}</p>
                              <p className={`text-[11px] ${T.muted}`}>ID #{cat.id}</p>
                            </div>
                            <ActiveBadge T={T} active={!!cat.is_active} />
                          </div>
                          <p className={`mb-3 mt-2 line-clamp-2 break-words text-xs ${T.text}`}>{cat.description || "—"}</p>
                          <div className={`mt-auto grid grid-cols-3 gap-2 border-t pt-2 ${T.line}`}>
                            <IconBtn
                              onClick={() => handleToggleCategoryActive(cat)}
                              title={cat.is_active ? "Deactivate" : "Activate"}
                              className={cat.is_active ? T.iconAmber : T.iconGreen}
                            >
                              {cat.is_active ? <XCircle size={14} /> : <CheckCircle size={14} />}
                            </IconBtn>
                            <IconBtn onClick={() => openEditCategory(cat)} title="Edit" className={T.iconBlue}>
                              <Edit size={14} />
                            </IconBtn>
                            <IconBtn onClick={() => handleDeleteCategory(cat.id)} title="Delete" className={T.iconRose}>
                              <Trash2 size={14} />
                            </IconBtn>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Tablet / desktop: table */}
                  <div className={`hidden overflow-hidden rounded-2xl md:block ${T.card}`}>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className={T.thead}>
                          <tr>
                            <Th>Category</Th>
                            <Th>Description</Th>
                            <Th>Status</Th>
                            <Th className="!text-right">Actions</Th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${T.divide}`}>
                          {filteredCats.length === 0 ? (
                            <tr>
                              <td colSpan="4">
                                <Empty
                                  T={T}
                                  icon={Tag}
                                  title="No categories found"
                                  text={catSearch ? "Try a different search." : 'Click "Add Category" to create one.'}
                                />
                              </td>
                            </tr>
                          ) : (
                            filteredCats.map((cat) => (
                              <tr
                                key={cat.id}
                                className={`transition-colors ${T.rowHover} ${!cat.is_active ? "opacity-60" : ""}`}
                              >
                                <td className="px-5 py-3.5">
                                  <div className="flex items-center gap-3">
                                    <span
                                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white shadow"
                                      style={{ background: cat.color || "#6366f1" }}
                                    >
                                      {cat.name.charAt(0).toUpperCase()}
                                    </span>
                                    <div>
                                      <p className={`text-sm font-semibold ${T.title}`}>{cat.name}</p>
                                      <p className={`text-xs ${T.muted}`}>ID #{cat.id}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className={`px-5 py-3.5 text-sm ${T.text}`}>
                                  {cat.description || <span className={T.faint}>—</span>}
                                </td>
                                <td className="px-5 py-3.5">
                                  <ActiveBadge T={T} active={!!cat.is_active} />
                                </td>
                                <td className="px-5 py-3.5">
                                  <div className="flex items-center justify-end gap-1">
                                    <IconBtn
                                      onClick={() => handleToggleCategoryActive(cat)}
                                      title={cat.is_active ? "Deactivate" : "Activate"}
                                      className={cat.is_active ? T.iconAmber : T.iconGreen}
                                    >
                                      {cat.is_active ? <XCircle size={16} /> : <CheckCircle size={16} />}
                                    </IconBtn>
                                    <IconBtn onClick={() => openEditCategory(cat)} title="Edit" className={T.iconBlue}>
                                      <Edit size={16} />
                                    </IconBtn>
                                    <IconBtn onClick={() => handleDeleteCategory(cat.id)} title="Delete" className={T.iconRose}>
                                      <Trash2 size={16} />
                                    </IconBtn>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {filteredCats.length > 0 && (
                    <p className={`flex flex-wrap gap-x-6 gap-y-1 px-1 text-sm ${T.muted}`}>
                      <span><strong className={T.title}>{categories.filter((c) => c.is_active).length}</strong> active</span>
                      <span><strong className={T.title}>{categories.filter((c) => !c.is_active).length}</strong> inactive</span>
                      <span><strong className={T.title}>{categories.length}</strong> total</span>
                    </p>
                  )}
                </>
              )}

              {/* ═════════════ PAYMENT TYPES TAB ═════════════ */}
              {activeTab === "payment-types" && (
                <PaymentTypes
                  paymentTypes={paymentTypes}
                  setPaymentTypes={setPaymentTypes}
                  fetchPaymentTypes={fetchPaymentTypes}
                />
              )}
            </div>
          </main>
        </ProtectedModule>
      </div>

      {showExpenseModal && (
        <ExpenseModal
          expense={selectedExpense}
          formData={expenseForm}
          setFormData={setExpenseForm}
          categories={categories}
          paymentTypes={paymentTypes}
          saving={saving}
          error={error}
          onClose={closeExpenseModal}
          onSubmit={handleSubmitExpense}
        />
      )}

      {showViewModal && selectedExpense && (
        <ViewExpenseModal
          expense={selectedExpense}
          onClose={() => {
            setShowViewModal(false);
            setSelectedExpense(null);
          }}
          onEdit={() => {
            setShowViewModal(false);
            openEditExpense(selectedExpense);
          }}
        />
      )}

      {showCatModal && (
        <CategoryModal
          category={selectedCat}
          formData={catForm}
          setFormData={setCatForm}
          saving={catSaving}
          error={catError}
          onClose={closeCatModal}
          onSubmit={handleSubmitCategory}
        />
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Expense list (cards on phones, table on larger screens)             */
/* ------------------------------------------------------------------ */

const ExpenseTable = ({ data, loading, onView, onEdit, onDelete, filteredTotal }) => {
  const { T } = useT();

  if (loading) {
    return (
      <div className={`flex items-center justify-center gap-3 rounded-2xl p-12 ${T.card}`}>
        <RefreshCw className={`h-6 w-6 animate-spin ${T.tones.blue}`} />
        <span className={`text-base ${T.muted}`}>Loading expenses…</span>
      </div>
    );
  }

  const Actions = ({ expense }) => (
    <div className="flex shrink-0 items-center justify-end gap-1">
      <IconBtn onClick={() => onView(expense)} title="View" className={T.iconBlue}>
        <Eye size={14} />
      </IconBtn>
      <IconBtn onClick={() => onEdit(expense)} title="Edit" className={T.iconAmber}>
        <Edit size={14} />
      </IconBtn>
      <IconBtn onClick={() => onDelete(expense.id)} title="Delete" className={T.iconRose}>
        <Trash2 size={14} />
      </IconBtn>
    </div>
  );

  return (
    <div className="space-y-3">
      {/* Phones: cards in 2-column grid */}
      <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:hidden">
        {data.length === 0 ? (
          <div className={`col-span-full rounded-2xl ${T.card}`}>
            <Empty T={T} icon={Receipt} title="No expense records" text='Click "Add Expense" to get started.' />
          </div>
        ) : (
          data.map((expense) => (
            <div key={expense.id} className={`rounded-2xl p-3 ${T.card}`}>
              <div className="flex h-full flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold" style={{ color: T.series.month }}>
                      {fmtExpenseId(expense.id)}
                    </p>
                    <p className={`text-[10px] leading-tight ${T.muted}`}>
                      {formatDate(expense.expense_date)}
                    </p>
                  </div>
                  <p className={`shrink-0 text-sm font-bold tabular-nums ${T.title}`}>
                    {formatCurrency(expense.amount)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <CategoryChip T={T} name={expense.category_name} color={expense.category_color} />
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${T.soft} ${T.text}`}>
                    {expense.payment_type || "N/A"}
                  </span>
                </div>

                <p className={`line-clamp-2 text-xs ${T.text}`}>
                  {expense.note || <i className={T.faint}>No note</i>}
                </p>

                <div className={`mt-auto flex items-center justify-between gap-1 border-t pt-2 ${T.line}`}>
                  <span className={`truncate text-[10px] ${T.muted}`}>By {expense.created_by_name || "—"}</span>
                  <Actions expense={expense} />
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Tablet / desktop: table */}
      <div className={`hidden overflow-hidden rounded-2xl lg:block ${T.card}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px]">
            <thead className={T.thead}>
              <tr>
                <Th>Expense</Th>
                <Th>Category</Th>
                <Th>Amount</Th>
                <Th>Payment Type</Th>
                <Th>Created By</Th>
                <Th>Note</Th>
                <Th className="!text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className={`divide-y ${T.divide}`}>
              {data.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <Empty T={T} icon={Receipt} title="No expense records" text='Click "Add Expense" to get started.' />
                  </td>
                </tr>
              ) : (
                data.map((expense) => (
                  <tr key={expense.id} className={`transition-colors ${T.rowHover}`}>
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-semibold" style={{ color: T.series.month }}>
                        {fmtExpenseId(expense.id)}
                      </p>
                      <p className={`text-xs ${T.muted}`}>
                        {formatDate(expense.expense_date)}
                        {expense.expense_time ? ` • ${formatTime(expense.expense_time)}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <CategoryChip T={T} name={expense.category_name} color={expense.category_color} />
                    </td>
                    <td className={`px-5 py-3.5 text-base font-bold tabular-nums ${T.title}`}>
                      {formatCurrency(expense.amount)}
                    </td>
                    <td className={`px-5 py-3.5 text-sm font-medium ${T.text}`}>{expense.payment_type || "N/A"}</td>
                    <td className={`px-5 py-3.5 text-sm font-medium ${T.text}`}>{expense.created_by_name || "—"}</td>
                    <td className="max-w-xs px-5 py-3.5">
                      <span className={`line-clamp-2 text-sm ${T.text}`}>
                        {expense.note || <i className={T.faint}>No note</i>}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <Actions expense={expense} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {data.length > 0 && (
        <div className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl px-4 py-4 sm:px-5 ${T.card}`}>
          <div>
            <p className={`text-sm font-semibold ${T.text}`}>Total Filtered Amount</p>
            <p className={`text-xs ${T.muted}`}>{data.length} transactions</p>
          </div>
          <p className="text-2xl font-bold tabular-nums sm:text-3xl" style={{ color: T.series.month }}>
            {formatCurrency(filteredTotal)}
          </p>
        </div>
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Modal shell (bottom sheet on phones, centered dialog on larger)     */
/* ------------------------------------------------------------------ */

const ModalShell = ({ title, subtitle, icon: Icon, onClose, maxWidth = "max-w-md", children }) => {
  const { T } = useT();

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`max-h-[92vh] w-full ${maxWidth} overflow-y-auto rounded-t-3xl shadow-2xl sm:rounded-3xl ${T.card}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-4 text-white sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            {Icon && (
              <span className="rounded-lg bg-white/20 p-2">
                <Icon className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{title}</h2>
              {subtitle && <p className="truncate text-sm text-blue-100">{subtitle}</p>}
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-2 transition hover:bg-white/20">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

const FieldLabel = ({ children, required, T }) => (
  <label className={`mb-1.5 block text-sm font-semibold ${T.text}`}>
    {children} {required && <span className="text-rose-500">*</span>}
  </label>
);

/* ------------------------------------------------------------------ */
/* Expense add / edit modal                                            */
/* ------------------------------------------------------------------ */

const ExpenseModal = ({
  expense,
  formData,
  setFormData,
  categories,
  saving,
  paymentTypes = [],
  error,
  onClose,
  onSubmit,
}) => {
  const { T } = useT();
  const [catSearch, setCatSearch] = useState("");
  const [showCatDropdown, setShowCatDropdown] = useState(false);
  const catInputRef = useRef(null);

  const filteredCats = categories.filter(
    (c) => c.is_active && c.name.toLowerCase().includes(catSearch.toLowerCase()),
  );
  const selectedCatName = formData.category_id
    ? categories.find((c) => c.id === +formData.category_id)?.name
    : "";

  useEffect(() => {
    const handler = (e) => {
      if (catInputRef.current && !catInputRef.current.contains(e.target)) setShowCatDropdown(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const field = `w-full rounded-xl px-4 py-3 text-sm ${T.input}`;
  const activePaymentTypes = paymentTypes.filter((pt) => pt.is_active !== false);

  return (
    <ModalShell
      title={expense ? "Edit Expense" : "Add New Expense"}
      subtitle={expense ? "Update expense details" : "Fill in the details to record"}
      icon={Receipt}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
        {error && <div className={`rounded-lg border px-3 py-2.5 text-sm ${T.errorBox}`}>{error}</div>}

        {/* Category with autocomplete */}
        <div ref={catInputRef}>
          <FieldLabel T={T} required>Category</FieldLabel>
          <div className="relative">
            <input
              type="text"
              placeholder="Search or select category…"
              value={catSearch || selectedCatName}
              onChange={(e) => {
                setCatSearch(e.target.value);
                setFormData({ ...formData, category_id: "" });
                setShowCatDropdown(true);
              }}
              onFocus={() => setShowCatDropdown(true)}
              className={`${field} pr-10`}
              required={!formData.category_id}
            />
            {(catSearch || formData.category_id) && (
              <button
                type="button"
                aria-label="Clear category"
                onClick={() => {
                  setCatSearch("");
                  setFormData({ ...formData, category_id: "" });
                  setShowCatDropdown(false);
                }}
                className={`absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-70 ${T.muted}`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {showCatDropdown && (
              <div className={`absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-xl ${T.card} ${T.dd}`}>
                {filteredCats.length === 0 ? (
                  <div className={`px-4 py-3 text-sm ${T.muted}`}>No categories found</div>
                ) : (
                  filteredCats.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      className={`flex w-full items-center gap-3 border-b px-4 py-2.5 text-left transition last:border-0 ${T.line} ${T.rowHover}`}
                      onMouseDown={() => {
                        setFormData({ ...formData, category_id: cat.id.toString() });
                        setCatSearch("");
                        setShowCatDropdown(false);
                      }}
                    >
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: cat.color || "#3B82F6" }} />
                      <span className={`flex-1 text-sm font-medium ${T.title}`}>{cat.name}</span>
                      <span className={`text-xs ${T.muted}`}>{cat.description ? cat.description.slice(0, 20) : ""}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Amount */}
        <div>
          <FieldLabel T={T} required>Amount</FieldLabel>
          <div className="relative">
            <span className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold ${T.muted}`}>
              PKR
            </span>
            <input
              type="number"
              placeholder="0"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className={`${field} pl-16`}
              required
              step="1"
              min="0"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* Payment type */}
          <div>
            <FieldLabel T={T} required>Payment Type</FieldLabel>
            <select
              value={formData.payment_type || "Bank Account"}
              onChange={(e) => setFormData({ ...formData, payment_type: e.target.value })}
              className={field}
              required
            >
              {activePaymentTypes.length > 0 ? (
                activePaymentTypes.map((type) => (
                  <option key={type.id} value={type.name}>{type.name}</option>
                ))
              ) : (
                PAYMENT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))
              )}
            </select>
          </div>

          {/* Date */}
          <div>
            <FieldLabel T={T} required>Expense Date</FieldLabel>
            <input
              type="date"
              value={formData.expense_date || ""}
              onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
              className={field}
              required
            />
          </div>
        </div>

        {/* Note */}
        <div>
          <FieldLabel T={T}>Note</FieldLabel>
          <textarea
            placeholder="Add a note (optional)"
            value={formData.note}
            onChange={(e) => setFormData({ ...formData, note: e.target.value })}
            className={`${field} resize-none`}
            rows="3"
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 rounded-xl py-3 text-sm font-semibold transition ${T.btnGhost}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`flex-1 rounded-xl py-3 text-sm font-semibold transition disabled:opacity-60 ${T.btnPrimary}`}
          >
            {saving ? "Saving…" : expense ? "Update" : "Create"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* ------------------------------------------------------------------ */
/* Expense view modal                                                  */
/* ------------------------------------------------------------------ */

const ViewExpenseModal = ({ expense, onClose, onEdit }) => {
  const { T } = useT();

  const Item = ({ label, children, className = "" }) => (
    <div className={className}>
      <p className={`text-xs font-semibold uppercase tracking-wider ${T.muted}`}>{label}</p>
      <div className={`mt-1 font-semibold ${T.title}`}>{children}</div>
    </div>
  );

  return (
    <ModalShell title="Expense Details" subtitle={fmtExpenseId(expense.id)} icon={Receipt} onClose={onClose} maxWidth="max-w-lg">
      <div className="space-y-4 p-5 sm:p-6">
        <div className={`grid grid-cols-2 gap-4 rounded-2xl p-4 ${T.soft}`}>
          <Item label="Date">{formatDate(expense.expense_date)}</Item>
          <Item label="Time">{formatTime(expense.expense_time) || "—"}</Item>
          <Item label="Created By">{expense.created_by_name || "—"}</Item>
          <Item label="Category">
            <CategoryChip T={T} name={expense.category_name} color={expense.category_color} />
          </Item>
          <Item label="Amount">
            <span className="text-xl font-bold tabular-nums" style={{ color: T.series.month }}>
              {formatCurrency(expense.amount)}
            </span>
          </Item>
          <Item label="Payment Type">{expense.payment_type || "Bank Account"}</Item>
        </div>

        <div className={`rounded-2xl p-4 ${T.soft}`}>
          <p className={`text-xs font-semibold uppercase tracking-wider ${T.muted}`}>Note</p>
          <p className={`mt-1 text-sm ${T.text}`}>{expense.note || <i className={T.faint}>No note provided</i>}</p>
        </div>

        <div className={`flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end ${T.line}`}>
          <button onClick={onClose} className={`rounded-xl px-6 py-2.5 text-sm font-semibold transition ${T.btnGhost}`}>
            Close
          </button>
          <button
            onClick={onEdit}
            className={`flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold transition ${T.btnPrimary}`}
          >
            <Edit size={15} /> Edit Expense
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ------------------------------------------------------------------ */
/* Category add / edit modal                                           */
/* ------------------------------------------------------------------ */

const CategoryModal = ({ category, formData, setFormData, saving, error, onClose, onSubmit }) => {
  const { T } = useT();
  const field = `w-full rounded-xl px-4 py-3 text-sm ${T.input}`;

  return (
    <ModalShell
      title={category ? "Edit Category" : "New Category"}
      subtitle={category ? "Update details" : "Create a new category"}
      icon={Tag}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6">
        {error && <div className={`rounded-lg border px-3 py-2.5 text-sm ${T.errorBox}`}>{error}</div>}

        <div>
          <FieldLabel T={T} required>Name</FieldLabel>
          <input
            type="text"
            placeholder="e.g. Marketing, Travel, Office…"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className={field}
            required
            maxLength={50}
          />
        </div>

        <div>
          <FieldLabel T={T}>Description</FieldLabel>
          <textarea
            placeholder="Brief description (optional)"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className={`${field} resize-none`}
            rows="3"
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 rounded-xl py-3 text-sm font-semibold transition ${T.btnGhost}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`flex-1 rounded-xl py-3 text-sm font-semibold transition disabled:opacity-60 ${T.btnPrimary}`}
          >
            {saving ? "Saving…" : category ? "Update" : "Create"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

export default AdminExpense;