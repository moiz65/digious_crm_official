// components/EmployeesProfile.jsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Users,
  CheckCircle,
  XCircle,
  Search,
  Edit,
  Eye,
  Plus,
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Download,
  Target,
  Building,
  Award,
  RefreshCw,
  Mail,
  Phone,
  X,
  Save,
  Lock,
  Trash2,
  Copy,
  Briefcase,
  Calendar,
  Database,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  FilterX,
  Upload,
} from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { confirmDialog } from "../utils/confirm";
import { endpoints } from "../config/api";
import { useTheme, tokens } from "../utils/theme";
import Employee_onboarding_compo from "../components/Employee_onboarding_compo";
import { DashboardHeader } from "../components/DashboardComponents";

/* ------------------------------------------------------------------ */
/* Constants & helpers                                                 */
/* ------------------------------------------------------------------ */

const API_ROOT = process.env.REACT_APP_API_URL || "http://localhost:5000";
const PAGE_SIZE = 25;
const MAX_IMAGE_BYTES = 1024 * 1024; // 1 MB

const SORT_OPTIONS = [
  { value: "recent", label: "Recently added" },
  { value: "name", label: "Name A–Z" },
  { value: "code", label: "Employee ID" },
  { value: "joined", label: "Joining date (newest)" },
  { value: "department", label: "Department" },
];

const DEPARTMENTS = ["HR", "Sales", "Supporting Staff", "Production", "Digital Marketing", "Operations"];

const DESIGNATIONS = [
  "Internee", "Operations Manager", "Sr. Sales Executive", "HR Intern", "HR Manager", "Sales Executive",
  "Business Unit Head", "Bidder", "Team Lead Sales", "Team Lead Development", "Production Manager",
  "Sr. Graphics Designer", "Jr. Graphics Designer", "Animation Artist", "SEO Executive", "SEO Speacialist",
  "Social Media Marketer", "Office Boy", "Support Staff", "Sr. Developer", "Jr.Developer",
];

const SUB_DEPARTMENTS = [
  "Design - Sales", "Sales Team", "Bidding", "HR Operations", "Recruitment", "Development", "Graphics Design",
  "Animation", "SEO", "Social Media", "Operations", "Support Staff", "Production", "Management",
  "Digital Marketing", "Administration",
];

const getToken = () => localStorage.getItem("token") || localStorage.getItem("authToken") || "";
const authHeaders = (json = true) => ({
  ...(json ? { "Content-Type": "application/json" } : {}),
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
});

const fetchJson = async (url, opts) => {
  const res = await fetch(url, opts);
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body */
  }
  if (!res.ok) {
    if (res.status === 401) throw new Error(data?.message || "Your session has expired. Please log in again.");
    if (res.status === 403) throw new Error(data?.message || "You don't have permission to do that.");
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data ?? {};
// import {
//   Phone,
//   Copy,
//   Edit,
//   RefreshCw,
//   Trash2,
//   DollarSign,
//   X,
// } from "lucide-react";
import { useCallback } from "react";
import { useOrgNames } from '../hooks/useOrgNames';

// Utility function to format sales amounts (thousands/millions)
const formatSalesAmount = (val) => {
  if (!val || val === 0) return "$0";
  if (val >= 1000000)
    return `$${(val / 1000000).toFixed(1).replace(/\.0$/, "")}M`;
  if (val >= 1000) return `$${(val / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `$${Math.round(val).toLocaleString()}`;
};

const num = (v) => Number(v) || 0;

const parseDate = (value) => {
  if (!value) return null;
  if (typeof value === "string") {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00)/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};
const formatDate = (value, long = false) => {
  const d = parseDate(value);
  if (!d) return "—";
  return d.toLocaleDateString(long ? "en-US" : "en-GB", {
    day: long ? "numeric" : "2-digit",
    month: long ? "long" : "short",
    year: "numeric",
  });
};
const toInputDate = (value) => {
  const d = parseDate(value);
  if (!d) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const localDateKey = () => toInputDate(new Date());

const initialsOf = (name) =>
  (name || "?")
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

const orDash = (v) => (v !== null && v !== undefined && String(v).trim() !== "" ? v : "—");
const formatMoney = (v, prefix) => `${prefix}${num(v).toLocaleString()}`;
const telHref = (phone) => `tel:${String(phone || "").replace(/[^\d+]/g, "")}`;
const employeeCodeOf = (e) => e.employeeCode || `EMP-${String(e.id).padStart(4, "0")}`;

const csvCell = (v) => {
  let s = String(v ?? "");
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};
const downloadCSV = (filename, rows) => {
  const csv = `\uFEFF${rows.map((r) => r.map(csvCell).join(",")).join("\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
};

const copyText = async (text, label) => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    toast.success(`${label} copied to clipboard`);
  } catch {
    toast.error(`Couldn't copy ${label.toLowerCase()}`);
  }
};

const normalizeEmployee = (emp) => ({
  id: emp.id,
  name: emp.name || "",
  employeeCode: emp.employee_id || "",
  email: emp.email || "",
  phone: emp.phone || "",
  address: emp.address || "",
  cnic: emp.cnic || "",
  role: emp.role || "",
  designation: emp.designation || "",
  department: emp.department || "",
  subDepartment: emp.sub_department || "",
  status: String(emp.status || "").toLowerCase() === "active" ? "active" : "inactive",
  joinDate: emp.join_date || null,
  photo: emp.profile_photo || emp.profile_picture || null,
  baseSalary: num(emp.base_salary),
  totalSalary: num(emp.total_salary),
  allowances: Array.isArray(emp.allowances) ? emp.allowances : [],
  resources: Array.isArray(emp.resources) ? emp.resources : [],
  target: num(emp.sales_target),
  achieved: num(emp.sales_achieved),
  salesCount: parseInt(emp.sales_count, 10) || 0,
});

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

const pageExt = {
  light: {
    line: "border-[#DCE7F3]",
    rowDivider: "border-[#E5EAF1]",
    soft: "bg-[#F5F9FE]",
    track: "bg-[#E3EDF8]",
    input:
      "bg-white border border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 outline-none focus:border-[#1670C9] focus:ring-2 focus:ring-[#1670C9]/20 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed read-only:bg-slate-100 read-only:text-slate-500",
    thead: "bg-[#F5F9FE] text-slate-500",
    rowHover: "hover:bg-[#F5F9FE]",
    rowSelected: "bg-[#EAF2FB]",
    seg: "bg-[#EAF2FB]",
    segOn: "bg-white text-[#1670C9] shadow-sm",
    segOff: "text-slate-500 hover:text-slate-800",
    btnPrimary: "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-[#CBDAEA] bg-white text-slate-700 hover:bg-[#F5F9FE]",
    btnDanger: "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
    btnGreen: "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    errorBox: "border-rose-200 bg-rose-50 text-rose-700",
    warnBox: "border-amber-200 bg-amber-50 text-amber-800",
    infoBox: "border-sky-200 bg-sky-50 text-sky-800",
    link: "text-[#1670C9] hover:underline",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1670C9]",
    series: { total: "#1670C9", active: "#059669", inactive: "#e11d48", dept: "#7c3aed", sales: "#059669", warn: "#f59e0b" },
    pillOn: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    pillOff: "bg-rose-50 text-rose-700 ring-rose-600/20",
    tags: [
      "bg-blue-50 text-blue-700 ring-blue-600/20",
      "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      "bg-violet-50 text-violet-700 ring-violet-600/20",
      "bg-orange-50 text-orange-700 ring-orange-600/20",
      "bg-teal-50 text-teal-700 ring-teal-600/20",
      "bg-pink-50 text-pink-700 ring-pink-600/20",
    ],
    tagGray: "bg-slate-100 text-slate-600 ring-slate-500/20",
  },
  dark: {
    line: "border-white/[0.08]",
    rowDivider: "border-[#2a2f3a]",
    soft: "bg-white/[0.03]",
    track: "bg-white/10",
    input:
      "bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 disabled:opacity-60 disabled:cursor-not-allowed read-only:opacity-70",
    thead: "bg-[#1b2029] text-slate-400",
    rowHover: "hover:bg-white/[0.04]",
    rowSelected: "bg-white/[0.07]",
    seg: "bg-white/[0.06]",
    segOn: "bg-[#11151D] text-sky-300 shadow-sm",
    segOff: "text-slate-400 hover:text-slate-100",
    btnPrimary: "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]",
    btnDanger: "border border-rose-400/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
    btnGreen: "border border-emerald-400/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
    errorBox: "border-rose-400/20 bg-rose-500/10 text-rose-300",
    warnBox: "border-amber-400/20 bg-amber-500/10 text-amber-300",
    infoBox: "border-sky-400/20 bg-sky-500/10 text-sky-300",
    link: "text-sky-300 hover:underline",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
    series: { total: "#38a3f5", active: "#199e70", inactive: "#e0527a", dept: "#9085e9", sales: "#199e70", warn: "#c98500" },
    pillOn: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
    pillOff: "bg-rose-500/15 text-rose-300 ring-rose-400/20",
    tags: [
      "bg-blue-500/15 text-blue-300 ring-blue-400/20",
      "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
      "bg-violet-500/15 text-violet-300 ring-violet-400/20",
      "bg-orange-500/15 text-orange-300 ring-orange-400/20",
      "bg-teal-500/15 text-teal-300 ring-teal-400/20",
      "bg-pink-500/15 text-pink-300 ring-pink-400/20",
    ],
    tagGray: "bg-white/10 text-slate-300 ring-white/10",
  },
};

const useT = () => {
  const { theme, isDark } = useTheme();
  return { T: { ...tokens[theme], ...pageExt[theme] }, isDark };
};

const deptTag = (T, dept) => {
  if (!dept) return T.tagGray;
  let h = 0;
  for (let i = 0; i < dept.length; i += 1) h = (h * 31 + dept.charCodeAt(i)) % T.tags.length;
  return T.tags[h];
};

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

const Avatar = ({ src, name, size = "h-10 w-10", text = "text-sm", className = "" }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return src && !failed ? (
    <img
      src={src}
      alt=""
      onError={() => setFailed(true)}
      className={`${size} shrink-0 rounded-full object-cover shadow-sm ${className}`}
    />
  ) : (
    <span
      aria-hidden="true"
      className={`flex ${size} ${text} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 font-bold text-white shadow-sm ${className}`}
    >
      {initialsOf(name)}
    </span>
  );
};

const StatusPill = ({ status, T }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
      status === "active" ? T.pillOn : T.pillOff
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${status === "active" ? "bg-emerald-500" : "bg-rose-500"}`} />
    {status === "active" ? "Active" : "Inactive"}
  </span>
);

const KpiTile = ({ icon: Icon, color, label, value, hint, T }) => (
  <div className={`flex items-center gap-4 rounded-2xl p-4 sm:p-5 ${T.card}`}>
    <span className="rounded-xl p-3" style={{ color, background: `${color}1F` }}>
      <Icon className="h-6 w-6" />
    </span>
    <div className="min-w-0">
      <p className={`text-xs font-semibold uppercase tracking-wider ${T.muted}`}>{label}</p>
      <p className={`truncate text-2xl tabular-nums sm:text-3xl ${T.title}`}>{value}</p>
      {hint && <p className={`truncate text-xs ${T.faint}`}>{hint}</p>}
    </div>
  </div>
);

const Banner = ({ kind = "error", children, onClose, action, T }) => (
  <div
    role={kind === "error" ? "alert" : "status"}
    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
      kind === "error" ? T.errorBox : kind === "warn" ? T.warnBox : T.infoBox
    }`}
  >
    <AlertCircle className="h-4 w-4 shrink-0" />
    <span className="min-w-0 flex-1">{children}</span>
    {action}
    {onClose && (
      <button onClick={onClose} aria-label="Dismiss" className="shrink-0 hover:opacity-70">
        <X className="h-4 w-4" />
      </button>
    )}
  </div>
);

const Th = ({ children, className = "" }) => (
  <th scope="col" className={`px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider ${className}`}>
    {children}
  </th>
);

const Field = ({ label, required, hint, children, className = "", T }) => (
  <div className={className}>
    <label className={`mb-1.5 block text-sm font-semibold ${T.text}`}>
      {label} {required && <span className="text-rose-500">*</span>}
      {children}
    </label>
    {hint && <p className={`mt-1 text-xs ${T.muted}`}>{hint}</p>}
  </div>
);

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const Modal = ({ T, title, subtitle, onClose, maxWidth = "max-w-4xl", icon, children, footer }) => {
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previouslyFocused = document.activeElement;
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      previouslyFocused?.focus?.();
    };
  }, []);

  const trapFocus = (e) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const nodes = dialogRef.current.querySelectorAll(FOCUSABLE);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const Icon = icon;
  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onKeyDown={trapFocus}
        className={`flex max-h-[94vh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl ${T.card}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-4 text-white sm:px-6">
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
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        {footer && <div className={`shrink-0 border-t px-5 py-3 sm:px-6 ${T.line} ${T.soft}`}>{footer}</div>}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const EmployeeProfile = () => {
  const { T } = useT();
  const navigate = useNavigate(); // eslint-disable-line no-unused-vars

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [busy, setBusy] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const [selected, setSelected] = useState(() => new Set());
  const [filters, setFilters] = useState({ department: "all", status: "active", search: "" });
  const [sortBy, setSortBy] = useState("recent");
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  const abortRef = useRef(null);
  const busyRef = useRef(false);
  const listTopRef = useRef(null);

  const fetchEmployees = useCallback(async (silent = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (!silent) {
      setRefreshing(true);
      setError(null);
    }
    try {
      const data = await fetchJson(`${endpoints.employees.base}?include_inactive=true`, {
        headers: authHeaders(false),
        signal: controller.signal,
      });
      if (data.success === false) throw new Error(data.message || "Failed to load employees");
      setEmployees((data.data || []).map(normalizeEmployee));
      setLastUpdated(new Date());
    } catch (err) {
      if (err.name === "AbortError") return;
      console.error("Error fetching employees:", err);
      if (!silent) setError(err.message || "Failed to load employees");
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
    const id = setInterval(() => {
      if (!document.hidden && !busyRef.current) fetchEmployees(true);
    }, 60000);
    return () => {
      clearInterval(id);
      abortRef.current?.abort();
    };
  }, [fetchEmployees]);

  const departments = useMemo(
    () => [...new Set(employees.map((e) => e.department).filter(Boolean))].sort(),
    [employees],
  );

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    const list = employees.filter((e) => {
      if (filters.department !== "all" && e.department !== filters.department) return false;
      if (filters.status !== "all" && e.status !== filters.status) return false;
      if (!q) return true;
      return [e.name, e.email, e.employeeCode, e.designation, e.department, e.subDepartment, e.phone].some((v) =>
        String(v || "").toLowerCase().includes(q),
      );
    });
    const sorted = [...list];
    switch (sortBy) {
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "code":
        sorted.sort((a, b) => (a.employeeCode || "").localeCompare(b.employeeCode || "", undefined, { numeric: true }));
        break;
      case "joined":
        sorted.sort((a, b) => (parseDate(b.joinDate)?.getTime() || 0) - (parseDate(a.joinDate)?.getTime() || 0));
        break;
      case "department":
        sorted.sort((a, b) => a.department.localeCompare(b.department) || a.name.localeCompare(b.name));
        break;
      default:
        sorted.sort((a, b) => b.id - a.id);
    }
    return sorted;
  }, [employees, filters, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };
  const filtersActive = filters.search || filters.department !== "all" || filters.status !== "active";
  const clearFilters = () => {
    setFilters({ department: "all", status: "active", search: "" });
    setPage(1);
  };
  const goToPage = (p) => {
    setPage(p);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectedVisible = filtered.filter((e) => selected.has(e.id));
  const allSelected = filtered.length > 0 && selectedVisible.length === filtered.length;
  const someSelected = selectedVisible.length > 0 && !allSelected;

  const toggleOne = (id) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) filtered.forEach((e) => next.delete(e.id));
      else filtered.forEach((e) => next.add(e.id));
      return next;
    });

  const activeCount = employees.filter((e) => e.status === "active").length;
  const inactiveCount = employees.length - activeCount;
  const pct = (n) => (employees.length ? Math.round((n / employees.length) * 100) : 0);

  const changeStatus = async (ids, next) => {
    if (!ids.length || busyRef.current) return;
    const verb = next === "active" ? "Activate" : "Deactivate";
    if (!(await confirmDialog(`${verb} ${ids.length} employee${ids.length > 1 ? "s" : ""}?`))) return;

    busyRef.current = true;
    setBusy(true);
    try {
      const results = await Promise.allSettled(
        ids.map((id) =>
          fetchJson(`${endpoints.employees.base}/${id}`, {
            method: "PUT",
            headers: authHeaders(),
            body: JSON.stringify({ status: next === "active" ? "Active" : "Inactive" }),
          }),
        ),
      );
      const ok = results.filter((r) => r.status === "fulfilled" && r.value?.success !== false).length;
      const failed = ids.length - ok;
      if (ok) toast.success(`${ok} employee${ok > 1 ? "s" : ""} ${next === "active" ? "activated" : "deactivated"}`);
      if (failed) {
        const firstErr = results.find((r) => r.status === "rejected")?.reason?.message;
        toast.error(`${failed} update${failed > 1 ? "s" : ""} failed${firstErr ? `: ${firstErr}` : ""}`);
      }
      setSelected(new Set());
      await fetchEmployees(true);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const exportEmployees = (list, label) => {
    if (!list.length) return;
    downloadCSV(`employees_${label}_${localDateKey()}.csv`, [
      ["Employee ID", "Name", "Email", "Phone", "Department", "Sub-Department", "Designation", "Joining Date", "Status"],
      ...list.map((e) => [
        employeeCodeOf(e),
        e.name,
        e.email,
        e.phone,
        e.department,
        e.subDepartment,
        e.designation,
        e.joinDate ? formatDate(e.joinDate) : "",
        e.status === "active" ? "Active" : "Inactive",
      ]),
    ]);
    toast.success(`Exported ${list.length} employee${list.length > 1 ? "s" : ""}`);
  };

  if (showOnboarding) {
    return (
      <div className={`min-h-screen ${T.page}`}>
        <div className={`sticky top-0 z-20 border-b px-4 py-3 backdrop-blur-md sm:px-6 ${T.line} ${T.card}`}>
          <button
            onClick={() => {
              setShowOnboarding(false);
              fetchEmployees();
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${T.btnGhost} ${T.focus}`}
          >
            <ArrowLeft className="h-4 w-4" />
            Back to employees
          </button>
        </div>
        <Employee_onboarding_compo />
      </div>
    );
  }

  const ContactLinks = ({ e }) => (
    <div className="flex items-center gap-1">
      {e.phone ? (
        <a
          href={telHref(e.phone)}
          title={e.phone}
          aria-label={`Call ${e.name}`}
          className={`rounded-lg p-2 transition ${T.muted} hover:bg-emerald-500/10 hover:text-emerald-600 ${T.focus}`}
        >
          <Phone className="h-4 w-4" />
        </a>
      ) : null}
      {e.email ? (
        <a
          href={`mailto:${e.email}`}
          title={e.email}
          aria-label={`Email ${e.name}`}
          className={`rounded-lg p-2 transition ${T.muted} hover:bg-sky-500/10 hover:text-sky-600 ${T.focus}`}
        >
          <Mail className="h-4 w-4" />
        </a>
      ) : null}
      {!e.phone && !e.email && <span className={`text-xs ${T.faint}`}>—</span>}
    </div>
  );

  const StatusButton = ({ e }) => (
    <button
      onClick={() => changeStatus([e.id], e.status === "active" ? "inactive" : "active")}
      disabled={busy}
      title={e.status === "active" ? "Click to deactivate" : "Click to activate"}
      className={`rounded-full transition disabled:opacity-50 ${T.focus}`}
    >
      <StatusPill T={T} status={e.status} />
    </button>
  );

  return (
    <div className={`min-h-screen ${T.page}`}>
      {/* Header — same DashboardHeader used in SuperAdminDashboard */}
      <DashboardHeader
        title="Employee Profiles"
        subtitle={`Manage your teams, salaries and assigned resources${lastUpdated ? ` • Updated ${lastUpdated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : ""}`}
      />

      <div className="mx-auto space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Action toolbar */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            onClick={() => fetchEmployees()}
            disabled={refreshing}
            aria-label="Refresh"
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${T.btnGhost} ${T.focus}`}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => exportEmployees(filtered, "all")}
            disabled={filtered.length === 0}
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${T.btnGhost} ${T.focus}`}
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
          <button
            onClick={() => setShowOnboarding(true)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${T.btnPrimary} ${T.focus}`}
          >
            <Plus className="h-4 w-4" />
            Add Employee
          </button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <KpiTile T={T} icon={Users} color={T.series.total} label="Total Employees" value={employees.length} hint="All records" />
          <KpiTile T={T} icon={CheckCircle} color={T.series.active} label="Active" value={activeCount} hint={`${pct(activeCount)}% of team`} />
          <KpiTile T={T} icon={XCircle} color={T.series.inactive} label="Inactive" value={inactiveCount} hint={`${pct(inactiveCount)}% of team`} />
          <KpiTile T={T} icon={Building} color={T.series.dept} label="Departments" value={departments.length} hint="With employees" />
        </div>

        {/* Toolbar */}
        <section ref={listTopRef} className={`scroll-mt-4 rounded-2xl p-4 sm:p-5 ${T.card}`}>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
            <div className="relative">
              <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
              <input
                type="text"
                role="searchbox"
                aria-label="Search employees"
                placeholder="Search name, email, ID, designation…"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                className={`w-full rounded-xl py-2.5 pl-10 pr-9 text-sm font-medium ${T.input}`}
              />
              {filters.search && (
                <button
                  onClick={() => updateFilter("search", "")}
                  aria-label="Clear search"
                  className={`absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-70 ${T.muted}`}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <select
              aria-label="Department"
              value={filters.department}
              onChange={(e) => updateFilter("department", e.target.value)}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium ${T.input}`}
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <select
              aria-label="Sort by"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium ${T.input}`}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>

            <div className={`inline-flex rounded-xl p-1 ${T.seg}`} role="tablist" aria-label="Status">
              {[
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "inactive", label: "Inactive" },
              ].map((s) => (
                <button
                  key={s.id}
                  role="tab"
                  aria-selected={filters.status === s.id}
                  onClick={() => updateFilter("status", s.id)}
                  className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${T.focus} ${
                    filters.status === s.id ? T.segOn : T.segOff
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${T.runningChip}`} aria-live="polite">
              {filtered.length} of {employees.length} employees
            </span>
            {filtersActive && (
              <button
                onClick={clearFilters}
                className={`flex items-center gap-1.5 text-sm font-medium transition hover:opacity-70 ${T.text}`}
              >
                <FilterX className="h-4 w-4" /> Reset filters
              </button>
            )}
          </div>
        </section>

        {/* Bulk bar */}
        {selectedVisible.length > 0 && (
          <div className={`flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 ${T.card}`} role="region" aria-label="Bulk actions">
            <span className={`text-sm font-semibold ${T.title}`}>{selectedVisible.length} selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => changeStatus(selectedVisible.map((e) => e.id), "active")}
                disabled={busy}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition disabled:opacity-50 ${T.btnGreen}`}
              >
                <CheckCircle className="h-4 w-4" /> Activate
              </button>
              <button
                onClick={() => changeStatus(selectedVisible.map((e) => e.id), "inactive")}
                disabled={busy}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition disabled:opacity-50 ${T.btnDanger}`}
              >
                <XCircle className="h-4 w-4" /> Deactivate
              </button>
              <button
                onClick={() => exportEmployees(selectedVisible, "selected")}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${T.btnGhost}`}
              >
                <Download className="h-4 w-4" /> Export
              </button>
            </div>
            <button
              onClick={() => setSelected(new Set())}
              className={`ml-auto text-sm font-medium transition hover:opacity-70 ${T.muted}`}
            >
              Clear selection
            </button>
          </div>
        )}

        {error && (
          <Banner
            T={T}
            onClose={() => setError(null)}
            action={
              <button onClick={() => fetchEmployees()} className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold underline-offset-2 hover:underline">
                Retry
              </button>
            }
          >
            {error}
          </Banner>
        )}

        {/* List */}
        {loading ? (
          <div className={`flex items-center justify-center gap-3 rounded-2xl py-20 ${T.card}`} role="status">
            <RefreshCw className={`h-6 w-6 animate-spin ${T.tones.blue}`} />
            <span className={T.muted}>Loading employees…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className={`rounded-2xl px-6 py-16 text-center ${T.card}`}>
            <span className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${T.soft}`}>
              <Users className={`h-8 w-8 ${T.faint}`} />
            </span>
            <h3 className={`mb-1 text-lg font-semibold ${T.title}`}>
              {error && employees.length === 0 ? "Couldn't load employees" : "No employees found"}
            </h3>
            <p className={`mx-auto mb-5 max-w-sm text-sm ${T.muted}`}>
              {error && employees.length === 0
                ? "Something went wrong while loading. Please try again."
                : filtersActive
                  ? "Try adjusting your search or filters."
                  : "Employees you add will appear here."}
            </p>
            {filtersActive && (
              <button onClick={clearFilters} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${T.btnGhost}`}>
                <FilterX className="h-4 w-4" /> Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className={`space-y-3 transition-opacity ${refreshing ? "opacity-60" : "opacity-100"}`}>
            {/* Phones: 2-column cards */}
            <div className="grid grid-cols-2 gap-3 md:hidden">
              {pageItems.map((e) => (
                <div key={e.id} className={`flex flex-col rounded-2xl p-3 ${T.card} ${selected.has(e.id) ? T.rowSelected : ""}`}>
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={selected.has(e.id)}
                      onChange={() => toggleOne(e.id)}
                      aria-label={`Select ${e.name}`}
                      className="mt-1 h-4 w-4 shrink-0 accent-blue-600"
                    />
                    <Avatar src={e.photo} name={e.name} size="h-9 w-9" text="text-xs" />
                    <div className="ml-auto">
                      <StatusButton e={e} />
                    </div>
                  </div>

                  <div className="mt-2 min-w-0">
                    <button
                      onClick={() => setViewing(e)}
                      className={`block max-w-full truncate text-left text-sm font-semibold ${T.title} ${T.focus}`}
                    >
                      {e.name || "Unnamed"}
                    </button>
                    <p className={`truncate text-xs ${T.muted}`}>{e.email || "—"}</p>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {e.department && (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${deptTag(T, e.department)}`}>
                        {e.department}
                      </span>
                    )}
                    <span className={`truncate text-[11px] ${T.muted}`}>{orDash(e.designation)}</span>
                  </div>

                  <p className={`mt-2 truncate text-[11px] ${T.muted}`}>
                    {employeeCodeOf(e)} • {formatDate(e.joinDate)}
                  </p>

                  <div
                    className="mt-2 flex items-center justify-between gap-1 pt-2"
                    style={{ borderTop: "1px solid var(--line, #222A39)" }}
                  >
                    <ContactLinks e={e} />
                    <div className="flex items-center gap-0.5">
                      <button onClick={() => setViewing(e)} aria-label={`View ${e.name}`} className={`rounded-lg p-1.5 ${T.muted} hover:bg-sky-500/10 hover:text-sky-600`}>
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => setEditing(e)} aria-label={`Edit ${e.name}`} className={`rounded-lg p-1.5 ${T.muted} hover:bg-amber-500/10 hover:text-amber-600`}>
                        <Edit className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Tablet / desktop: table */}
            <div className={`hidden overflow-hidden rounded-2xl md:block ${T.card}`}>
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <caption className="sr-only">Employees</caption>
                  <thead className={T.thead}>
                    <tr>
                      <Th className="w-10">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          ref={(el) => el && (el.indeterminate = someSelected)}
                          onChange={toggleAll}
                          aria-label="Select all employees in the current results"
                          className="h-4 w-4 accent-blue-600"
                        />
                      </Th>
                      <Th>Employee</Th>
                      <Th>ID</Th>
                      <Th className="hidden lg:table-cell">Designation</Th>
                      <Th>Department</Th>
                      <Th>Contact</Th>
                      <Th className="hidden xl:table-cell">Joined</Th>
                      <Th>Status</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((e, idx) => (
                      <tr
                        key={e.id}
                        className={`transition-colors ${selected.has(e.id) ? T.rowSelected : T.rowHover}`}
                        style={{
                          borderBottom:
                            idx === pageItems.length - 1
                              ? "none"
                              : "1px solid var(--line, #222A39)",
                        }}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selected.has(e.id)}
                            onChange={() => toggleOne(e.id)}
                            aria-label={`Select ${e.name}`}
                            className="h-4 w-4 accent-blue-600"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar src={e.photo} name={e.name} />
                            <div className="min-w-0">
                              <button onClick={() => setViewing(e)} className={`block max-w-[200px] truncate text-left text-sm font-semibold hover:underline ${T.title} ${T.focus}`}>
                                {e.name || "Unnamed"}
                              </button>
                              <p className={`max-w-[200px] truncate text-xs ${T.muted}`}>{e.email || "—"}</p>
                            </div>
                          </div>
                        </td>
                        <td className={`px-4 py-3 font-mono text-sm ${T.text}`}>{employeeCodeOf(e)}</td>
                        <td className={`hidden px-4 py-3 text-sm lg:table-cell ${T.text}`}>{orDash(e.designation)}</td>
                        <td className="px-4 py-3">
                          {e.department ? (
                            <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${deptTag(T, e.department)}`}>
                              {e.department}
                            </span>
                          ) : (
                            <span className={`text-xs ${T.faint}`}>—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <ContactLinks e={e} />
                        </td>
                        <td className={`hidden whitespace-nowrap px-4 py-3 text-sm xl:table-cell ${T.text}`}>{formatDate(e.joinDate)}</td>
                        <td className="px-4 py-3">
                          <StatusButton e={e} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => setViewing(e)} title="View profile" aria-label={`View ${e.name}`} className={`rounded-lg p-2 transition ${T.muted} hover:bg-sky-500/10 hover:text-sky-600 ${T.focus}`}>
                              <Eye className="h-4 w-4" />
                            </button>
                            <button onClick={() => setEditing(e)} title="Edit" aria-label={`Edit ${e.name}`} className={`rounded-lg p-2 transition ${T.muted} hover:bg-amber-500/10 hover:text-amber-600 ${T.focus}`}>
                              <Edit className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {filtered.length > PAGE_SIZE && (
              <nav aria-label="Pagination" className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5 ${T.card}`}>
                <div className="flex items-center gap-2">
                  <button onClick={() => goToPage(currentPage - 1)} disabled={currentPage === 1} aria-label="Previous page" className={`rounded-lg p-2 transition disabled:opacity-40 ${T.btnGhost}`}>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className={`px-2 text-sm font-medium tabular-nums ${T.text}`}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button onClick={() => goToPage(currentPage + 1)} disabled={currentPage === totalPages} aria-label="Next page" className={`rounded-lg p-2 transition disabled:opacity-40 ${T.btnGhost}`}>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <p className={`text-sm tabular-nums ${T.muted}`}>
                  {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filtered.length)} of {filtered.length}
                </p>
              </nav>
            )}
          </div>
        )}
      </div>

      {viewing && (
        <ProfileDetailModal
          T={T}
          employee={viewing}
          onClose={() => setViewing(null)}
          onEdit={() => {
            setEditing(viewing);
            setViewing(null);
          }}
        />
      )}

      {editing && (
        <EditEmployeeModal
          T={T}
          employee={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            fetchEmployees(true);
          }}
        />
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Edit employee modal                                                 */
/* ------------------------------------------------------------------ */

const optionsWithCurrent = (options, current) => (!current || options.includes(current) ? options : [current, ...options]);

const buildForm = (employee) => {
  const parts = (employee.name || "").trim().split(/\s+/);
  return {
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" "),
    phone: employee.phone || "",
    cnic: employee.cnic || "",
    address: employee.address || "",
    department: employee.department || "",
    subDepartment: employee.subDepartment || "",
    designation: employee.designation || "",
    status: employee.status || "active",
    joinDate: toInputDate(employee.joinDate),
    baseSalary: String(employee.baseSalary || 0),
    photo: employee.photo || "",
    allowances: (employee.allowances || []).map((a) => ({
      id: a.id || null,
      allowance_name: a.allowance_name || "",
      allowance_amount: String(a.allowance_amount ?? ""),
    })),
    resources: (employee.resources || []).map((r) => ({
      resource_name: r.resource_name || "",
      resource_serial: r.resource_serial || "",
    })),
  };
};

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const EditEmployeeModal = ({ T, employee, onClose, onSaved }) => {
  const [form, setForm] = useState(() => buildForm(employee));
  const initialSnapshot = useRef(JSON.stringify(buildForm(employee)));
  const [imageFile, setImageFile] = useState(null);
  const [activeTab, setActiveTab] = useState("basic");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const isSales = employee.department === "Sales";
  const dirty = JSON.stringify(form) !== initialSnapshot.current || !!imageFile;

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const requestClose = async () => {
    if (saving) return;
    if (dirty && !(await confirmDialog("You have unsaved changes. Discard them?"))) return;
    onClose();
  };

  const [allTiers, setAllTiers] = useState([]);
  const [employeeTier, setEmployeeTier] = useState(null);
  const [selectedTierId, setSelectedTierId] = useState("");
  const [tiersLoading, setTiersLoading] = useState(false);
  const [tierSaving, setTierSaving] = useState(false);

  const fetchAllTiers = useCallback(async () => {
    try {
      setTiersLoading(true);
      const data = await fetchJson(`${API_ROOT}/api/v1/sales-tiers/tiers`, { headers: authHeaders(false) });
      if (data.success) setAllTiers(data.data || []);
    } catch (err) {
      console.error("Error fetching tiers:", err);
    } finally {
      setTiersLoading(false);
    }
  }, []);

  const fetchEmployeeTier = useCallback(async () => {
    try {
      const now = new Date();
      const data = await fetchJson(
        `${API_ROOT}/api/v1/sales-targets/${employee.id}?month=${now.getMonth() + 1}&year=${now.getFullYear()}`,
        { headers: authHeaders(false) },
      );
      const tier = data?.data?.tier;
      if (data.success && tier) {
        setEmployeeTier({
          id: tier.id,
          name: tier.name,
          level: tier.level,
          monthly_target_usd: num(tier.monthly_target_usd),
          quarterly_target_usd: num(tier.quarterly_target_usd),
          base_salary_pkr: num(tier.base_salary_pkr),
          color: tier.color || "#1670C9",
        });
        setSelectedTierId(String(tier.id));
      } else {
        setEmployeeTier(null);
        setSelectedTierId("");
      }
    } catch (err) {
      console.error("Error fetching employee tier:", err);
    }
  }, [employee.id]);

  useEffect(() => {
    if (!isSales) return;
    setTiersLoading(true);
    Promise.all([fetchAllTiers(), fetchEmployeeTier()]).finally(() => setTiersLoading(false));
  }, [isSales, fetchAllTiers, fetchEmployeeTier]);

  const handleTierSave = async () => {
    if (!selectedTierId) {
      toast.error("Please select a tier");
      return;
    }
    if (employeeTier && parseInt(selectedTierId, 10) === employeeTier.id) {
      toast("Same tier is already assigned", { icon: "ℹ️" });
      return;
    }
    setTierSaving(true);
    try {
      const data = await fetchJson(`${API_ROOT}/api/v1/sales-tiers/employees`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          employee_id: employee.id,
          tier_id: parseInt(selectedTierId, 10),
          joined_date: localDateKey(),
        }),
      });
      if (data.success) {
        toast.success(`Tier "${data.data?.tier_name || "selected"}" assigned`);
        await fetchEmployeeTier();
      } else {
        toast.error(data.message || "Failed to assign tier");
      }
    } catch (err) {
      toast.error(err.message || "Failed to assign tier");
    } finally {
      setTierSaving(false);
    }
  };

  const [salesTarget, setSalesTarget] = useState({ monthly_target: employee.target || 0, notes: "" });
  const [targetMode, setTargetMode] = useState("manual");
  const [targetSaving, setTargetSaving] = useState(false);
  const [historyYear, setHistoryYear] = useState(new Date().getFullYear());
  const [salesHistory, setSalesHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (employeeTier && employee.target > 0 && Math.abs(employee.target - employeeTier.monthly_target_usd) < 0.01) {
      setTargetMode("tier");
    }
  }, [employeeTier, employee.target]);

  const fetchSalesHistory = useCallback(
    async (year) => {
      setHistoryLoading(true);
      try {
        const data = await fetchJson(endpoints.salesTargets.history(employee.id, year), { headers: authHeaders(false) });
        setSalesHistory(data.success ? data.data || [] : []);
      } catch (err) {
        console.error("Error fetching sales history:", err);
        setSalesHistory([]);
      } finally {
        setHistoryLoading(false);
      }
    }, [employee.id], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    if (activeTab === "salesTarget") fetchSalesHistory(historyYear);
  }, [activeTab, historyYear, fetchSalesHistory]);

  const handleUseTierTarget = async () => {
    if (!employeeTier) {
      toast.error("No tier assigned to this employee");
      return;
    }
    if (targetMode === "tier") return;
    setTargetMode("tier");
    setTargetSaving(true);
    try {
      const now = new Date();
      const data = await fetchJson(endpoints.salesTargets.set(employee.id), {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          month: now.getMonth() + 1,
          year: now.getFullYear(),
          use_tier_target: true,
          notes: salesTarget.notes || "",
        }),
      });
      if (data.success) {
        toast.success(`Target set from "${employeeTier.name}" tier ($${employeeTier.monthly_target_usd})`);
        fetchSalesHistory(historyYear);
      } else {
        setTargetMode("manual");
        toast.error(data.message || "Failed to save tier target");
      }
    } catch (err) {
      setTargetMode("manual");
      toast.error(err.message || "Failed to save tier target");
    } finally {
      setTargetSaving(false);
    }
  };

  const handleManualTargetSave = async () => {
    const value = parseFloat(salesTarget.monthly_target);
    if (!value || value <= 0) {
      toast.error("Please enter a valid target amount");
      return;
    }
    setTargetSaving(true);
    try {
      const now = new Date();
      const data = await fetchJson(endpoints.salesTargets.set(employee.id), {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({
          month: now.getMonth() + 1,
          year: now.getFullYear(),
          monthly_target: value,
          notes: salesTarget.notes || "",
        }),
      });
      if (data.success) {
        toast.success("Custom target saved");
        fetchSalesHistory(historyYear);
      } else {
        toast.error(data.message || "Failed to save target");
      }
    } catch (err) {
      toast.error(err.message || "Error saving sales target");
    } finally {
      setTargetSaving(false);
    }
  };

  const tierLocksSalary = isSales && !!employeeTier;
  const baseSalary = tierLocksSalary ? employeeTier.base_salary_pkr : num(form.baseSalary);
  const totalAllowances = form.allowances.reduce((s, a) => s + num(a.allowance_amount), 0);
  const totalSalary = baseSalary + totalAllowances;

  const updateRow = (key, index, field, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    }));
  const removeRow = (key, index) => setForm((prev) => ({ ...prev, [key]: prev[key].filter((_, i) => i !== index) }));

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image must be smaller than 1 MB");
      return;
    }
    try {
      const preview = await fileToBase64(file);
      setImageFile(file);
      set("photo", preview);
    } catch {
      toast.error("Couldn't read that image");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const name = `${form.firstName} ${form.lastName}`.trim();
    if (!name) {
      toast.error("Name is required");
      setActiveTab("basic");
      return;
    }
    if (form.cnic && !/^\d{5}-?\d{7}-?\d$/.test(form.cnic.trim())) {
      toast.error("CNIC must look like XXXXX-XXXXXXX-X");
      setActiveTab("basic");
      return;
    }

    setSaving(true);
    try {
      const allowances = form.allowances
        .filter((a) => a.allowance_name.trim() || num(a.allowance_amount) > 0)
        .map((a) => ({
          id: a.id || null,
          allowance_name: a.allowance_name.trim(),
          allowance_amount: num(a.allowance_amount),
        }));
      const resources = form.resources
        .filter((r) => r.resource_name.trim() || r.resource_serial.trim())
        .map((r) => ({ resource_name: r.resource_name.trim(), resource_serial: r.resource_serial.trim() }));
      const allowanceTotal = allowances.reduce((s, a) => s + a.allowance_amount, 0);

      const payload = {
        name,
        email: employee.email,
        phone: form.phone.trim(),
        address: form.address.trim(),
        cnic: form.cnic.trim(),
        designation: form.designation,
        department: form.department,
        sub_department: form.subDepartment,
        status: form.status === "active" ? "Active" : "Inactive",
        join_date: form.joinDate,
        profile_picture: form.photo,
        salary: { base_salary: baseSalary, total_salary: baseSalary + allowanceTotal },
        allowances,
        dynamic_resources: resources,
        ...(employee.role ? { role: employee.role } : {}),
      };

      const data = await fetchJson(`${endpoints.employees.base}/${employee.id}`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const response = await fetch(
        `${endpoints.employees.base}/${employee.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
          body: JSON.stringify(updatedEmployee),
        }
      );

      const data = await response.json();

      if (data.success) {
        toast.success("Employee details updated");
        onSaved();
      } else {
        toast.error(data.message || "Failed to update employee");
      }
    } catch (err) {
      console.error("Error updating employee:", err);
      toast.error(err.message || "Failed to update employee");
    } finally {
      setSaving(false);
    }
  };

  const input = `w-full rounded-xl px-4 py-2.5 text-sm ${T.input}`;
  const tabs = [
    { id: "basic", label: "Basic Information" },
    { id: "salary", label: "Salary & Allowances" },
    { id: "resources", label: "Resources" },
    ...(isSales ? [{ id: "salesTarget", label: "Sales Target" }] : []),
  ];
  // ═══════════════════════════════════════════════════════════
  // ALLOWANCES HANDLERS
  // ═══════════════════════════════════════════════════════════
  const handleAddAllowance = () => {
    setFormData((prev) => ({
      ...prev,
      allowances: [
        ...prev.allowances,
        { allowance_name: "", allowance_amount: 0 },
      ],
    }));
  };

  const handleRemoveAllowance = (index) => {
    setFormData((prev) => ({
      ...prev,
      allowances: prev.allowances.filter((_, i) => i !== index),
    }));
  };

  const handleAllowanceChange = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      allowances: prev.allowances.map((allowance, i) =>
        i === index ? { ...allowance, [field]: value } : allowance
      ),
    }));
  };

  // ═══════════════════════════════════════════════════════════
  // RESOURCES HANDLERS
  // ═══════════════════════════════════════════════════════════
  const handleAddResource = () => {
    setFormData((prev) => ({
      ...prev,
      resources: [
        ...prev.resources,
        { resource_name: "", resource_serial: "" },
      ],
    }));
  };

  const handleRemoveResource = (index) => {
    setFormData((prev) => ({
      ...prev,
      resources: prev.resources.filter((_, i) => i !== index),
    }));
  };

  const handleResourceChange = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      resources: prev.resources.map((resource, i) =>
        i === index ? { ...resource, [field]: value } : resource
      ),
    }));
  };

  // ═══════════════════════════════════════════════════════════
  // CONSTANTS
  // ═══════════════════════════════════════════════════════════
  const departments = useOrgNames('departments', [
    "HR",
    "Sales",
    "Supporting Staff",
    "Production",
    "Digital Marketing",
    "Operations",
  ]);

  const designations = useOrgNames('designations', [
    "Internee",
    "Operations Manager",
    "Sr. Sales Executive",
    "HR Intern",
    "HR Manager",
    "Sales Executive",
    "Business Unit Head",
    "Bidder",
    "Team Lead Sales",
    "Team Lead Development",
    "Production Manager",
    "Sr. Graphics Designer",
    "Jr. Graphics Designer",
    "Animation Artist",
    "SEO Executive",
    "SEO Speacialist",
    "Social Media Marketer",
    "Office Boy",
    "Support Staff",
    "Sr. Developer",
    "Jr.Developer",
  ]);

  const activeTarget = targetMode === "tier" ? employeeTier?.monthly_target_usd || 0 : num(salesTarget.monthly_target);
  const achieved = num(employee.achieved);
  const remaining = activeTarget - achieved;
  const progress = activeTarget > 0 ? Math.min((achieved / activeTarget) * 100, 100) : 0;

  return (
    <Modal
      T={T}
      title="Edit Employee"
      subtitle={`${employeeCodeOf(employee)}${dirty ? " • Unsaved changes" : ""}`}
      icon={Edit}
      onClose={requestClose}
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={requestClose} disabled={saving} className={`rounded-xl px-6 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${T.btnGhost}`}>
            Cancel
          </button>
          <button
            type="submit"
            form="edit-employee-form"
            disabled={saving || !dirty}
            className={`flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${T.btnPrimary}`}
          >
            {saving ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" /> Save Changes
              </>
            )}
          </button>
        </div>
      }
    >
      {/* Tabs */}
      <div className={`sticky top-0 z-10 overflow-x-auto border-b px-3 sm:px-6 [&::-webkit-scrollbar]:hidden ${T.line} ${T.card}`}>
        <div className="flex min-w-max gap-1" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${T.focus} ${
                activeTab === t.id ? "border-blue-600 text-blue-600" : `border-transparent ${T.muted} hover:opacity-80`
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <form
        id="edit-employee-form"
        onSubmit={handleSubmit}
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "submit") e.preventDefault();
        }}
        className="p-5 sm:p-6"
      >
        {/* ───────── BASIC ───────── */}
        {activeTab === "basic" && (
          <div className="space-y-5">
            <div className={`flex flex-wrap items-center gap-4 rounded-2xl p-4 ${T.soft}`}>
              <Avatar src={form.photo} name={`${form.firstName} ${form.lastName}`} size="h-20 w-20" text="text-2xl" />
              <div className="min-w-0 flex-1">
                <h3 className={`font-semibold ${T.title}`}>Profile image</h3>
                <p className={`text-sm ${T.muted}`}>JPG or PNG, under 1 MB. Small square images work best.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => fileInputRef.current?.click()} className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold ${T.btnPrimary}`}>
                    <Upload className="h-4 w-4" /> Upload
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                  <button
                    type="button"
                    onClick={() => {
                      set("photo", "");
                      setImageFile(null);
                    }}
                    disabled={!form.photo}
                    className={`rounded-lg px-3.5 py-2 text-sm font-semibold disabled:opacity-50 ${T.btnGhost}`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field T={T} label="First Name" required>
                <input type="text" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="Last Name">
                <input type="text" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="Employee ID">
                <input type="text" value={employeeCodeOf(employee)} readOnly className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="Joining Date" required>
                <input type="date" value={form.joinDate} onChange={(e) => set("joinDate", e.target.value)} required className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="Email" hint="Email can't be changed here.">
                <input type="email" value={employee.email} readOnly className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="Phone Number" required>
                <input type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} required className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="CNIC" required>
                <input type="text" value={form.cnic} onChange={(e) => set("cnic", e.target.value)} required placeholder="XXXXX-XXXXXXX-X" className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="Address" required>
                <input type="text" value={form.address} onChange={(e) => set("address", e.target.value)} required className={`${input} mt-1.5 font-normal`} />
              </Field>
              <Field T={T} label="Department" required>
                <select value={form.department} onChange={(e) => set("department", e.target.value)} required className={`${input} mt-1.5 font-normal`}>
                  <option value="">Select Department</option>
                  {optionsWithCurrent(DEPARTMENTS, form.department).map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </Field>
              <Field T={T} label="Sub-Department">
                <select value={form.subDepartment} onChange={(e) => set("subDepartment", e.target.value)} className={`${input} mt-1.5 font-normal`}>
                  <option value="">Select Sub-Department</option>
                  {optionsWithCurrent(SUB_DEPARTMENTS, form.subDepartment).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field T={T} label="Designation" required>
                <select value={form.designation} onChange={(e) => set("designation", e.target.value)} required className={`${input} mt-1.5 font-normal`}>
                  <option value="">Select Designation</option>
                  {optionsWithCurrent(DESIGNATIONS, form.designation).map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </Field>
              <Field T={T} label="Status" required>
                <select value={form.status} onChange={(e) => set("status", e.target.value)} required className={`${input} mt-1.5 font-normal`}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </Field>
            </div>
          </div>
        )}

        {/* ───────── SALARY ───────── */}
        {activeTab === "salary" && (
          <div className="space-y-6">
            {isSales && (
              <section className={`rounded-2xl border p-5 ${T.line} ${T.soft}`}>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className={`flex items-center gap-2 font-semibold ${T.title}`}>
                    <Award className="h-5 w-5" style={{ color: T.series.total }} /> Employee Tier
                  </h3>
                  {employeeTier && (
                    <span className="rounded-full px-3 py-1 text-xs font-bold text-white" style={{ background: employeeTier.color }}>
                      LEVEL {employeeTier.level}
                    </span>
                  )}
                </div>

                {tiersLoading ? (
                  <p className={`py-3 text-center text-sm ${T.muted}`}>
                    <RefreshCw className="mr-2 inline h-4 w-4 animate-spin" /> Loading tiers…
                  </p>
                ) : (
                  <div className="space-y-3">
                    <Field T={T} label="Select Tier">
                      <select value={selectedTierId} onChange={(e) => setSelectedTierId(e.target.value)} className={`${input} mt-1.5 font-normal`}>
                        <option value="">— No tier (manual base salary) —</option>
                        {allTiers
                          .filter((t) => t.is_active)
                          .sort((a, b) => a.level - b.level)
                          .map((tier) => (
                            <option key={tier.id} value={tier.id}>
                              {tier.name} — Rs {num(tier.base_salary_pkr).toLocaleString()} / ${num(tier.monthly_target_usd).toLocaleString()}/mo
                            </option>
                          ))}
                      </select>
                    </Field>

                    {(() => {
                      const t = allTiers.find((x) => x.id === parseInt(selectedTierId, 10));
                      if (!t) return null;
                      return (
                        <div
                          className="flex items-center justify-between rounded-xl p-3 text-sm text-white"
                          style={{ background: `linear-gradient(135deg, ${t.color || "#1670C9"}, ${t.color || "#1670C9"}dd)` }}
                        >
                          <div>
                            <p className="font-bold">{t.name}</p>
                            <p className="text-xs text-white/80">Level {t.level}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-xs text-white/80">Base Salary</p>
                            <p className="font-bold">Rs {num(t.base_salary_pkr).toLocaleString()}</p>
                          </div>
                        </div>
                      );
                    })()}

                    <div className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs ${employeeTier ? T.infoBox : T.warnBox}`}>
                      {employeeTier ? <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                      <span>
                        {employeeTier
                          ? "Base salary is locked to the assigned tier. Change the tier to change the base salary."
                          : "No tier assigned. You can set the base salary manually below."}
                      </span>
                    </div>

                    {selectedTierId && (!employeeTier || parseInt(selectedTierId, 10) !== employeeTier.id) && (
                      <button
                        type="button"
                        onClick={handleTierSave}
                        disabled={tierSaving}
                        className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50 ${T.btnPrimary}`}
                      >
                        {tierSaving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                        {tierSaving ? "Saving tier…" : "Save tier assignment"}
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field T={T} label="Base Salary (PKR)" required hint={tierLocksSalary ? `Managed by the "${employeeTier.name}" tier` : undefined}>
                <input
                  type="number"
                  min="0"
                  value={tierLocksSalary ? employeeTier.base_salary_pkr : form.baseSalary}
                  onChange={(e) => set("baseSalary", e.target.value)}
                  readOnly={tierLocksSalary}
                  disabled={tierLocksSalary}
                  required
                  className={`${input} mt-1.5 font-normal`}
                />
              </Field>
              <Field T={T} label="Total Salary (PKR)" hint="Base salary + allowances">
                <input type="text" value={totalSalary.toLocaleString()} readOnly className={`${input} mt-1.5 font-normal`} />
              </Field>
            </div>

            <section>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className={`font-semibold ${T.title}`}>Allowances</h3>
                <button
                  type="button"
                  onClick={() => set("allowances", [...form.allowances, { id: null, allowance_name: "", allowance_amount: "" }])}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold ${T.btnGreen}`}
                >
                  <Plus className="h-4 w-4" /> Add Allowance
                </button>
              </div>
              {form.allowances.length === 0 ? (
                <p className={`rounded-xl border border-dashed py-6 text-center text-sm ${T.line} ${T.muted}`}>No allowances. Use “Add Allowance” to add one.</p>
              ) : (
                <div className="space-y-3">
                  {form.allowances.map((a, i) => (
                    <div key={i} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <Field T={T} label="Allowance Name" className="flex-1">
                        <input type="text" value={a.allowance_name} onChange={(e) => updateRow("allowances", i, "allowance_name", e.target.value)} placeholder="e.g., Travel Allowance" className={`${input} mt-1.5 font-normal`} />
                      </Field>
                      <Field T={T} label="Amount (PKR)" className="flex-1">
                        <input type="number" min="0" value={a.allowance_amount} onChange={(e) => updateRow("allowances", i, "allowance_amount", e.target.value)} className={`${input} mt-1.5 font-normal`} />
                      </Field>
                      <button type="button" onClick={() => removeRow("allowances", i)} aria-label="Remove allowance" className={`rounded-xl px-3.5 py-2.5 ${T.btnDanger}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ───────── RESOURCES ───────── */}
        {activeTab === "resources" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className={`font-semibold ${T.title}`}>Assigned Resources</h3>
              <button
                type="button"
                onClick={() => set("resources", [...form.resources, { resource_name: "", resource_serial: "" }])}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold ${T.btnPrimary}`}
              >
                <Plus className="h-4 w-4" /> Add Resource
              </button>
            </div>
            {form.resources.length === 0 ? (
              <p className={`rounded-xl border border-dashed py-10 text-center text-sm ${T.line} ${T.muted}`}>No resources assigned yet.</p>
            ) : (
              form.resources.map((r, i) => (
                <div key={i} className={`grid grid-cols-1 gap-4 rounded-2xl p-4 md:grid-cols-[1fr_1fr_auto] md:items-end ${T.soft}`}>
                  <Field T={T} label="Resource Name">
                    <input type="text" value={r.resource_name} onChange={(e) => updateRow("resources", i, "resource_name", e.target.value)} placeholder="e.g., Laptop, Monitor" className={`${input} mt-1.5 font-normal`} />
                  </Field>
                  <Field T={T} label="Serial Number">
                    <input type="text" value={r.resource_serial} onChange={(e) => updateRow("resources", i, "resource_serial", e.target.value)} placeholder="Serial number" className={`${input} mt-1.5 font-normal`} />
                  </Field>
                  <button type="button" onClick={() => removeRow("resources", i)} className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${T.btnDanger}`}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* ───────── SALES TARGET ───────── */}
        {activeTab === "salesTarget" && isSales && (
          <div className="space-y-6">
            {employeeTier ? (
              <div className="rounded-2xl p-5 text-white shadow-lg" style={{ background: `linear-gradient(135deg, ${employeeTier.color}, ${employeeTier.color}dd)` }}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-lg font-bold">
                    <Award className="h-6 w-6" /> Assigned Tier: {employeeTier.name}
                  </h3>
                  <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">LEVEL {employeeTier.level}</span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-white/70">Base Salary</p>
                    <p className="text-base font-bold sm:text-lg">Rs {employeeTier.base_salary_pkr.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-white/70">Monthly</p>
                    <p className="text-base font-bold sm:text-lg">${employeeTier.monthly_target_usd.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-white/70">Quarterly</p>
                    <p className="text-base font-bold sm:text-lg">${employeeTier.quarterly_target_usd.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className={`rounded-2xl border border-dashed p-5 text-center ${T.warnBox}`}>
                <AlertCircle className="mx-auto mb-2 h-9 w-9" />
                <p className="font-semibold">No tier assigned</p>
                <p className="text-sm">
                  Open the <strong>Salary &amp; Allowances</strong> tab to assign a tier first.
                </p>
              </div>
            )}

            {/* Target source */}
            <section className={`rounded-2xl border p-5 ${T.line} ${T.soft}`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className={`flex items-center gap-2 font-semibold ${T.title}`}>
                  <Target className="h-5 w-5" style={{ color: T.series.total }} /> Target Source
                </h3>
                {targetSaving && (
                  <span className="flex items-center gap-1 text-xs" style={{ color: T.series.total }}>
                    <RefreshCw className="h-3 w-3 animate-spin" /> Saving…
                  </span>
                )}
              </div>
              <div role="radiogroup" aria-label="Target source" className="space-y-3">
                <button
                  type="button"
                  role="radio"
                  aria-checked={targetMode === "tier"}
                  disabled={!employeeTier || targetSaving}
                  onClick={handleUseTierTarget}
                  className={`flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${T.focus} ${
                    targetMode === "tier" ? "border-blue-500 bg-blue-500/10" : `${T.line} ${T.card}`
                  }`}
                >
                  <Award className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span className="flex-1">
                    <span className={`block font-semibold ${T.title}`}>
                      Use tier target {employeeTier && <span className="ml-1 text-xs font-semibold text-blue-600">${employeeTier.monthly_target_usd}/mo</span>}
                    </span>
                    <span className={`text-xs ${T.muted}`}>Saves immediately and follows the tier if it changes.</span>
                  </span>
                  {targetMode === "tier" && <CheckCircle className="h-5 w-5 shrink-0 text-blue-600" />}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={targetMode === "manual"}
                  onClick={() => setTargetMode("manual")}
                  className={`flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition ${T.focus} ${
                    targetMode === "manual" ? "border-violet-500 bg-violet-500/10" : `${T.line} ${T.card}`
                  }`}
                >
                  <Edit className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
                  <span className="flex-1">
                    <span className={`block font-semibold ${T.title}`}>Manual override</span>
                    <span className={`text-xs ${T.muted}`}>Set a custom target for this month only.</span>
                  </span>
                  {targetMode === "manual" && <CheckCircle className="h-5 w-5 shrink-0 text-violet-600" />}
                </button>
              </div>
            </section>

            {/* Overview */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className={`rounded-xl border p-4 text-center ${T.line}`}>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">Monthly Target</p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${T.title}`}>${activeTarget.toLocaleString()}</p>
                <p className={`text-xs ${T.muted}`}>{targetMode === "tier" ? "From tier" : "Manual"}</p>
              </div>
              <div className={`rounded-xl border p-4 text-center ${T.line}`}>
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: achieved >= activeTarget && activeTarget > 0 ? T.series.active : T.series.warn }}>
                  Achieved
                </p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${T.title}`}>${achieved.toLocaleString()}</p>
                <p className={`text-xs ${T.muted}`}>From {employee.salesCount} sale{employee.salesCount !== 1 ? "s" : ""}</p>
              </div>
              <div className={`rounded-xl border p-4 text-center ${T.line}`}>
                <p className={`text-xs font-semibold uppercase tracking-wider ${T.muted}`}>Remaining</p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${T.title}`}>
                  {activeTarget <= 0 ? "—" : remaining <= 0 ? "Target met!" : `$${remaining.toLocaleString()}`}
                </p>
              </div>
            </div>

            {activeTarget > 0 && (
              <div>
                <div className={`mb-1.5 flex justify-between text-sm ${T.muted}`}>
                  <span>Progress</span>
                  <span className="font-semibold tabular-nums">{progress.toFixed(0)}%</span>
                </div>
                <div className={`h-3 overflow-hidden rounded-full ${T.track}`}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${progress}%`, background: progress >= 100 ? T.series.active : progress >= 50 ? T.series.total : T.series.warn }}
                  />
                </div>
              </div>
            )}

            {/* History */}
            <section className={`border-t pt-4 ${T.line}`}>
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className={`flex items-center gap-2 font-semibold ${T.title}`}>
                  <BarChart3 className="h-5 w-5" style={{ color: T.series.dept }} /> Sales History
                </h3>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setHistoryYear((y) => y - 1)} aria-label="Previous year" className={`rounded-lg p-1.5 ${T.btnGhost}`}>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className={`min-w-[3rem] text-center text-sm font-semibold tabular-nums ${T.text}`}>{historyYear}</span>
                  <button
                    type="button"
                    onClick={() => setHistoryYear((y) => y + 1)}
                    disabled={historyYear >= new Date().getFullYear()}
                    aria-label="Next year"
                    className={`rounded-lg p-1.5 disabled:opacity-30 ${T.btnGhost}`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {historyLoading ? (
                <p className={`py-6 text-center text-sm ${T.muted}`}>
                  <RefreshCw className="mr-2 inline h-4 w-4 animate-spin" /> Loading history…
                </p>
              ) : salesHistory.length === 0 ? (
                <p className={`py-6 text-center text-sm ${T.faint}`}>No history for {historyYear}.</p>
              ) : (
                <div className={`overflow-x-auto rounded-xl border ${T.line}`}>
                  <table className="w-full text-sm">
                    <thead className={T.thead}>
                      <tr>
                        <Th>Month</Th>
                        <Th className="text-right">Target</Th>
                        <Th className="text-right">Achieved</Th>
                        <Th className="text-right">Remaining</Th>
                        <Th className="text-center">Sales</Th>
                        <Th className="text-center">Status</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {salesHistory.map((row, idx) => (
                        <tr
                          key={row.month}
                          className={row.is_current ? T.rowSelected : ""}
                          style={{
                            borderBottom:
                              idx === salesHistory.length - 1
                                ? "none"
                                : "1px solid var(--line, #222A39)",
                          }}
                        >
                          <td className={`whitespace-nowrap px-4 py-2.5 font-medium ${T.title}`}>
                            {row.month_name}
                            {row.is_current && <span className="ml-1.5 rounded-full bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600">Now</span>}
                          </td>
                          <td className={`px-4 py-2.5 text-right tabular-nums ${T.text}`}>{row.target_set ? `$${num(row.monthly_target).toLocaleString()}` : <span className={`text-xs ${T.faint}`}>Not set</span>}</td>
                          <td className={`px-4 py-2.5 text-right tabular-nums ${T.text}`}>{row.is_future ? "—" : `$${num(row.achieved).toLocaleString()}`}</td>
                          <td className="px-4 py-2.5 text-right tabular-nums">
                            {row.is_future || !row.target_set ? (
                              <span className={T.faint}>—</span>
                            ) : row.remaining <= 0 ? (
                              <span className="text-xs font-semibold text-emerald-600">Met ✓</span>
                            ) : (
                              <span className="font-medium text-amber-600">${num(row.remaining).toLocaleString()}</span>
                            )}
                          </td>
                          <td className={`px-4 py-2.5 text-center ${T.text}`}>{row.is_future ? "—" : row.sales_count ?? 0}</td>
                          <td className="px-4 py-2.5 text-center">
                            {row.is_future ? (
                              <span className={`text-xs ${T.faint}`}>Upcoming</span>
                            ) : row.hit_target ? (
                              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${T.pillOn}`}>Hit</span>
                            ) : row.target_set ? (
                              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${T.warnBox}`}>In progress</span>
                            ) : (
                              <span className={`text-xs ${T.faint}`}>No target</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Save */}
            <section className={`border-t pt-4 ${T.line}`}>
              {targetMode === "tier" ? (
                <div className={`rounded-xl border p-4 text-center ${T.infoBox}`}>
                  <p className="flex items-center justify-center gap-2 font-semibold">
                    <CheckCircle className="h-5 w-5" /> Target is managed by the tier
                  </p>
                  <p className="mt-1 text-xs">Changes to “{employeeTier?.name}” will automatically reflect here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Field T={T} label="Custom Target Amount ($)" required>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={salesTarget.monthly_target}
                        onChange={(e) => setSalesTarget((p) => ({ ...p, monthly_target: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleManualTargetSave();
                        }}
                        placeholder="e.g., 5000"
                        className={`${input} mt-1.5 font-normal`}
                      />
                    </Field>
                    <Field T={T} label="Notes (optional)">
                      <input type="text" value={salesTarget.notes} onChange={(e) => setSalesTarget((p) => ({ ...p, notes: e.target.value }))} placeholder="e.g., Q3 special target" className={`${input} mt-1.5 font-normal`} />
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={handleManualTargetSave}
                    disabled={targetSaving || !(parseFloat(salesTarget.monthly_target) > 0)}
                    className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50 ${T.btnPrimary}`}
                  >
                    {targetSaving ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {targetSaving ? "Saving…" : "Save custom target"}
                  </button>
                </div>
              )}
            </section>
          </div>
        )}
      </form>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Profile detail modal                                                */
/* ------------------------------------------------------------------ */

const ProfileDetailModal = ({ T, employee, onClose, onEdit }) => {
  const isSales = employee.department === "Sales";
  const [salesTarget, setSalesTarget] = useState(null);
  const [loadingTarget, setLoadingTarget] = useState(false);

  useEffect(() => {
    if (!isSales) {
      setSalesTarget(null);
      return undefined;
    }
    let cancelled = false;
    setLoadingTarget(true);
    const now = new Date();
    fetchJson(`${API_ROOT}/api/v1/sales-targets/${employee.id}?month=${now.getMonth() + 1}&year=${now.getFullYear()}`, {
      headers: authHeaders(false),
    })
      .then((res) => {
        if (!cancelled) setSalesTarget(res.success ? res.data || null : null);
      })
      .catch((err) => console.error("Error fetching sales target:", err))
      .finally(() => !cancelled && setLoadingTarget(false));
    return () => {
      cancelled = true;
    };
  }, [employee.id, isSales]);

  const targetAmount = num(salesTarget?.monthly_target);
  const targetAchieved = num(salesTarget?.achieved);
  const targetPct = targetAmount > 0 ? Math.min(100, Math.round((targetAchieved / targetAmount) * 100)) : 0;

  const Row = ({ label, children }) => (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:gap-4">
      <dt className={`text-sm sm:w-28 sm:shrink-0 ${T.muted}`}>{label}</dt>
      <dd className={`min-w-0 break-words text-sm font-medium ${T.title}`}>{children}</dd>
    </div>
  );

  const Section = ({ icon: Icon, title, children }) => (
    <section className={`rounded-2xl p-4 sm:p-5 ${T.soft}`}>
      <h3 className={`mb-4 flex items-center gap-2 text-sm font-semibold ${T.title}`}>
        <Icon className="h-4 w-4" /> {title}
      </h3>
      {children}
    </section>
  );

  return (
    <Modal
      T={T}
      title="Employee Profile"
      subtitle={employeeCodeOf(employee)}
      icon={Briefcase}
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button onClick={onClose} className={`rounded-xl px-6 py-2.5 text-sm font-semibold ${T.btnGhost}`}>Close</button>
          <button onClick={onEdit} className={`flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold ${T.btnPrimary}`}>
            <Edit className="h-4 w-4" /> Edit
          </button>
        </div>
      }
    >
      <div className="space-y-6 p-5 sm:p-6">
        {/* Header */}
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <Avatar src={employee.photo} name={employee.name} size="h-24 w-24" text="text-2xl" className="ring-4 ring-blue-500/20" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <h3 className={`text-2xl font-bold ${T.title}`}>{employee.name || "Unnamed"}</h3>
              <StatusPill T={T} status={employee.status} />
            </div>
            <div className={`mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm sm:justify-start ${T.muted}`}>
              <span className="flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> {orDash(employee.designation)}</span>
              <span className="flex items-center gap-1.5"><Building className="h-4 w-4" /> {orDash(employee.department)}</span>
              <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" /> Joined {formatDate(employee.joinDate, true)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <Section icon={Mail} title="Contact Information">
              <dl className="space-y-4">
                <Row label="Email">
                  {employee.email ? (
                    <>
                      <a href={`mailto:${employee.email}`} className={T.link}>{employee.email}</a>
                      <button type="button" onClick={() => copyText(employee.email, "Email")} aria-label="Copy email" className={`ml-2 rounded p-1 align-middle ${T.muted} hover:opacity-70`}>
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    "—"
                  )}
                </Row>
                <Row label="Phone">
                  {employee.phone ? (
                    <>
                      <a href={telHref(employee.phone)} className={T.link}>{employee.phone}</a>
                      <button type="button" onClick={() => copyText(employee.phone, "Phone number")} aria-label="Copy phone number" className={`ml-2 rounded p-1 align-middle ${T.muted} hover:opacity-70`}>
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    "—"
                  )}
                </Row>
                <Row label="Address">{orDash(employee.address)}</Row>
                <Row label="CNIC">{orDash(employee.cnic)}</Row>
              </dl>
            </Section>

            <Section icon={Briefcase} title="Job Information">
              <dl className="space-y-4">
                <Row label="Designation">{orDash(employee.designation)}</Row>
                <Row label="Department">{orDash(employee.department)}</Row>
                <Row label="Sub-department">{orDash(employee.subDepartment)}</Row>
                <Row label="Joined">{formatDate(employee.joinDate, true)}</Row>
              </dl>
            </Section>
          </div>

          <div className="space-y-6">
            <Section icon={DollarSign} title="Salary Information (PKR)">
              <div className="space-y-3 text-sm">
                <div
                  className="flex items-center justify-between pb-3"
                  style={{ borderBottom: "1px solid var(--line, #222A39)" }}
                >
                  <span className={T.muted}>Base Salary</span>
                  <span className={`font-semibold tabular-nums ${T.title}`}>PKR {employee.baseSalary.toLocaleString()}</span>
                </div>
                <div
                  className="pb-3"
                  style={{ borderBottom: "1px solid var(--line, #222A39)" }}
                >
                  <p className={`mb-2 ${T.muted}`}>Allowances</p>
                  {employee.allowances.length > 0 ? (
                    <ul className="space-y-1.5">
                      {employee.allowances.map((a, i) => (
                        <li key={a.id ?? i} className="flex items-center justify-between gap-3">
                          <span className={T.text}>{a.allowance_name || "Allowance"}</span>
                          <span className={`font-semibold tabular-nums ${T.title}`}>PKR {num(a.allowance_amount).toLocaleString()}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={T.faint}>No allowances</p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className={`font-semibold ${T.title}`}>Total Salary</span>
                  <span className="text-xl font-bold tabular-nums" style={{ color: T.series.active }}>
                    PKR {employee.totalSalary.toLocaleString()}
                  </span>
                </div>
              </div>
            </Section>

            <Section icon={Database} title={`Assigned Resources${employee.resources.length ? ` (${employee.resources.length})` : ""}`}>
              {employee.resources.length > 0 ? (
                <div className={`overflow-hidden rounded-xl border ${T.line}`}>
                  <table className="w-full text-sm">
                    <thead className={T.thead}>
                      <tr>
                        <Th>#</Th>
                        <Th>Resource</Th>
                        <Th>Serial</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {employee.resources.map((r, i) => (
                        <tr
                          key={i}
                          style={{
                            borderBottom:
                              i === employee.resources.length - 1
                                ? "none"
                                : "1px solid var(--line, #222A39)",
                          }}
                        >
                          <td className={`px-4 py-2.5 ${T.muted}`}>{i + 1}</td>
                          <td className={`px-4 py-2.5 font-medium ${T.title}`}>{r.resource_name || "Unnamed resource"}</td>
                          <td className={`px-4 py-2.5 ${T.text}`}>{orDash(r.resource_serial)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className={`py-6 text-center text-sm ${T.muted}`}>No resources assigned</p>
              )}
            </Section>
          </div>
        </div>

        {/* Sales target (sales only) */}
        {isSales && (
          <section className={`rounded-2xl border p-4 sm:p-5 ${T.line}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className={`flex items-center gap-2 font-semibold ${T.title}`}>
                <Target className="h-5 w-5" style={{ color: T.series.total }} />
                Sales Target — {new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })}
              </h3>
              {salesTarget?.exceeded && (
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${T.pillOn}`}>Target exceeded</span>
              )}
            </div>

            {loadingTarget ? (
              <p className={`py-4 text-center text-sm ${T.muted}`}>
                <RefreshCw className="mr-2 inline h-4 w-4 animate-spin" /> Loading target…
              </p>
            ) : salesTarget ? (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { label: "Monthly Target", value: `$${targetAmount.toLocaleString()}`, color: T.series.total },
                    { label: "Achieved", value: `$${targetAchieved.toLocaleString()}`, color: T.series.active },
                    { label: "Remaining", value: `$${Math.max(0, num(salesTarget.remaining)).toLocaleString()}`, color: T.series.warn },
                  ].map((t) => (
                    <div key={t.label} className={`rounded-xl p-4 ${T.soft}`}>
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: t.color }}>{t.label}</p>
                      <p className={`mt-1 text-2xl font-bold tabular-nums ${T.title}`}>{t.value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <div className={`mb-1.5 flex justify-between text-sm ${T.muted}`}>
                    <span>Progress</span>
                    <span className="font-semibold tabular-nums">{targetPct}%</span>
                  </div>
                  <div className={`h-2.5 overflow-hidden rounded-full ${T.track}`}>
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${targetPct}%`, background: T.series.total }} />
                  </div>
                </div>
                {num(salesTarget.sales_count) > 0 && (
                  <p className={`mt-3 text-sm ${T.muted}`}>
                    {salesTarget.sales_count} sale{salesTarget.sales_count !== 1 ? "s" : ""} this month
                  </p>
                )}
                {salesTarget.notes && (
                  <p className={`mt-3 rounded-lg border px-3 py-2 text-sm ${T.warnBox}`}>Note: {salesTarget.notes}</p>
                )}
              </>
            ) : (
              <p className={`py-4 text-center text-sm ${T.faint}`}>No target set for this month.</p>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
};

export default EmployeeProfile;