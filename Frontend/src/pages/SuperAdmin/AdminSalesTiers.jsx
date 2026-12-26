// Frontend/src/pages/Sales/SalesTiers.jsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Award,
  DollarSign,
  Target,
  Users,
  X,
  RefreshCw,
  Power,
  LayoutGrid,
  List,
  AlertCircle,
  Percent,
  Search,
  ChevronDown,
} from "lucide-react";
import toast from "react-hot-toast";
import { tierService, salesEmployeeService } from "../../services/salesTierService";
import Sidebar from "../../components/Sidebar";
import { confirmDialog } from "../../utils/confirm";
import { useTheme, tokens } from "../../utils/theme";
import { DashboardHeader } from "../../components/DashboardComponents";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const DEFAULT_COLOR = "#3B82F6";
const SWATCHES = ["#3B82F6", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444", "#EC4899", "#06B6D4", "#64748B"];

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
const fmtNum = (v) => num(v).toLocaleString("en-US", { maximumFractionDigits: 2 });
const fmtCompact = (v) => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(num(v));
const fmtRs = (v) => `Rs ${fmtNum(v)}`;
const fmtUsd = (v) => `$${fmtNum(v)}`;

// Prefer the backend's message over axios' generic "Request failed with status code 400"
const errMsg = (err, fallback) =>
  err?.response?.data?.message || err?.response?.data?.error || err?.data?.message || err?.message || fallback;

const safeColor = (c) => {
  const s = String(c || "").trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return s;
  const short = s.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/i);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`;
  return DEFAULT_COLOR;
};

const readableOn = (hex) => {
  const c = safeColor(hex).slice(1);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 160 ? "#0f172a" : "#ffffff";
};

const isActive = (tier) => tier.is_active === undefined || tier.is_active === true || tier.is_active === 1 || tier.is_active === "1";

const tierGradient = (color) => `linear-gradient(135deg, ${safeColor(color)}, ${safeColor(color)}cc)`;

const quarterlyOf = (tier) => (tier.quarterly_target_usd != null ? tier.quarterly_target_usd : num(tier.monthly_target_usd) * 3);

const SORTS = {
  level: { label: "Level: low to high", fn: (a, b) => num(a.level) - num(b.level) },
  levelDesc: { label: "Level: high to low", fn: (a, b) => num(b.level) - num(a.level) },
  salary: { label: "Highest salary", fn: (a, b) => num(b.base_salary_pkr) - num(a.base_salary_pkr) },
  target: { label: "Highest target", fn: (a, b) => num(b.monthly_target_usd) - num(a.monthly_target_usd) },
  name: { label: "Name: A to Z", fn: () => 0 },
};

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

const pageExt = {
  light: {
    line: "border-[#DCE7F3]",
    soft: "bg-[#F5F9FE]",
    track: "bg-[#E3EDF8]",
    input:
      "bg-white border border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 outline-none focus:border-[#1670C9] focus:ring-2 focus:ring-[#1670C9]/20",
    thead: "bg-[#F5F9FE] text-slate-500",
    rowHover: "hover:bg-[#F5F9FE]",
    seg: "bg-[#EAF2FB]",
    segOn: "bg-white text-[#1670C9] shadow-sm",
    segOff: "text-slate-500 hover:text-slate-800",
    btnPrimary: "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-[#CBDAEA] bg-white text-slate-700 hover:bg-[#F5F9FE]",
    btnDanger: "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
    errorBox: "border-rose-200 bg-rose-50 text-rose-700",
    warnBox: "border-amber-200 bg-amber-50 text-amber-800",
    fieldError: "text-rose-600",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1670C9]",
    series: { tiers: "#1670C9", active: "#059669", team: "#7c3aed", target: "#d97706", salary: "#059669" },
    pillOn: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    pillOff: "bg-slate-100 text-slate-600 ring-slate-500/20",
  },
  dark: {
    line: "border-white/[0.08]",
    soft: "bg-white/[0.03]",
    track: "bg-white/10",
    input:
      "bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20",
    thead: "bg-white/[0.03] text-slate-400",
    rowHover: "hover:bg-white/[0.04]",
    seg: "bg-white/[0.06]",
    segOn: "bg-[#11151D] text-sky-300 shadow-sm",
    segOff: "text-slate-400 hover:text-slate-100",
    btnPrimary: "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]",
    btnDanger: "border border-rose-400/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
    errorBox: "border-rose-400/20 bg-rose-500/10 text-rose-300",
    warnBox: "border-amber-400/20 bg-amber-500/10 text-amber-300",
    fieldError: "text-rose-400",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
    series: { tiers: "#38a3f5", active: "#199e70", team: "#9085e9", target: "#e0a020", salary: "#199e70" },
    pillOn: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
    pillOff: "bg-white/10 text-slate-300 ring-white/10",
  },
};

const useT = () => {
  const { theme } = useTheme();
  return useMemo(() => ({ ...tokens[theme], ...pageExt[theme] }), [theme]);
};

/* ------------------------------------------------------------------ */
/* Shared pieces (all at module level, so they never remount)          */
/* ------------------------------------------------------------------ */

const KpiTile = ({ icon: Icon, color, label, value, hint, T }) => (
  <div className={`min-w-0 rounded-2xl p-3.5 sm:p-5 ${T.card}`}>
    <div className="flex items-center justify-between gap-2">
      <p className={`min-w-0 text-[10px] font-semibold uppercase tracking-wider sm:text-xs ${T.muted}`}>{label}</p>
      <span className="shrink-0 rounded-xl p-2" style={{ color, background: `${color}1F` }}>
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </span>
    </div>
    <p className={`mt-2 truncate text-xl font-bold tabular-nums sm:text-2xl ${T.title}`} title={String(value)}>
      {value}
    </p>
    <p className={`mt-0.5 truncate text-xs ${T.faint}`} title={hint}>
      {hint}
    </p>
  </div>
);

const StatusPill = ({ active, T }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
      active ? T.pillOn : T.pillOff
    }`}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`} />
    {active ? "Active" : "Inactive"}
  </span>
);

const Th = ({ children, className = "" }) => (
  <th scope="col" className={`px-4 py-3.5 text-[11px] font-semibold uppercase tracking-wider ${className || "text-left"}`}>
    {children}
  </th>
);

const TierActions = ({ T, tier, busyId, onEdit, onToggle, onDelete, compact }) => {
  const active = isActive(tier);
  const disabled = busyId != null;
  const base = `inline-flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 md:h-10 ${T.focus}`;
  return (
    <div className={`flex items-center gap-2 ${compact ? "justify-end" : ""}`}>
      <button
        type="button"
        onClick={() => onEdit(tier)}
        disabled={disabled}
        title="Edit"
        aria-label={`Edit ${tier.name}`}
        className={`${base} ${compact ? "w-10" : "flex-1"} ${T.btnGhost}`}
      >
        <Edit className="h-4 w-4" /> {!compact && "Edit"}
      </button>
      <button
        type="button"
        onClick={() => onToggle(tier)}
        disabled={disabled}
        title={active ? "Deactivate" : "Activate"}
        aria-label={`${active ? "Deactivate" : "Activate"} ${tier.name}`}
        className={`${base} w-11 md:w-10 ${T.btnGhost}`}
      >
        {busyId === tier.id ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Power className={`h-4 w-4 ${active ? "text-emerald-600" : ""}`} />}
      </button>
      <button
        type="button"
        onClick={() => onDelete(tier)}
        disabled={disabled}
        title="Delete"
        aria-label={`Delete ${tier.name}`}
        className={`${base} w-11 md:w-10 ${T.btnDanger}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
};

const TierCard = ({ T, tier, count, maxEmployees, employeesUnavailable, ...actions }) => {
  const color = safeColor(tier.color);
  const active = isActive(tier);
  return (
    <article className={`relative flex min-w-0 flex-col overflow-hidden rounded-2xl transition duration-200 hover:-translate-y-0.5 hover:shadow-lg ${T.card}`}>
      <div className="h-1.5" style={{ background: active ? tierGradient(color) : "#94a3b8" }} />
      <div className={`flex flex-1 flex-col p-4 sm:p-5 ${active ? "" : "opacity-75"}`}>
        <div className="flex items-start gap-3">
          <span
            className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl leading-none shadow-sm"
            style={{ background: tierGradient(color), color: readableOn(color) }}
          >
            <span className="text-[9px] font-semibold tracking-wider opacity-80">LVL</span>
            <span className="mt-0.5 text-lg font-bold tabular-nums">{tier.level}</span>
          </span>
          <div className="min-w-0 flex-1">
            <h3 className={`truncate text-lg font-bold ${T.title}`} title={tier.name}>
              {tier.name}
            </h3>
            <p className={`line-clamp-2 min-h-[2.5rem] break-words text-sm ${T.muted}`}>{tier.description || "No description"}</p>
          </div>
        </div>

        <div className="mt-3">
          <StatusPill T={T} active={active} />
        </div>

        <div className={`mt-4 rounded-xl p-4 ${T.soft}`}>
          <p className={`text-[11px] font-semibold uppercase tracking-wider ${T.muted}`}>Base salary / month</p>
          <p className={`mt-1 break-words text-2xl font-bold tabular-nums ${T.title}`}>{fmtRs(tier.base_salary_pkr)}</p>
        </div>

        <dl className={`mt-2 divide-y text-sm`}>
          {[
            ["Monthly target", fmtUsd(tier.monthly_target_usd)],
            ["Quarterly target", fmtUsd(quarterlyOf(tier))],
            ["Commission", `${fmtNum(tier.commission_rate)}%`],
          ].map(([label, value], i) => (
            <div key={label} className={`flex items-baseline justify-between gap-3 py-2.5 ${i ? `border-t ${T.line}` : ""}`} style={{ borderTopWidth: i ? 1 : 0 }}>
              <dt className={T.muted}>{label}</dt>
              <dd className={`min-w-0 break-words text-right font-semibold tabular-nums ${T.text}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mb-4 mt-2">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className={`flex items-center gap-1.5 ${T.muted}`}>
              <Users className="h-4 w-4" /> Employees
            </span>
            <span className={`font-bold tabular-nums ${T.title}`}>{employeesUnavailable ? "—" : count}</span>
          </div>
          <div className={`h-1.5 overflow-hidden rounded-full ${T.track}`} aria-hidden="true">
            <div className="h-full rounded-full transition-all" style={{ width: `${employeesUnavailable ? 0 : (count / maxEmployees) * 100}%`, background: color }} />
          </div>
        </div>

        <div className="mt-auto">
          <TierActions T={T} tier={tier} {...actions} />
        </div>
      </div>
    </article>
  );
};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const Modal = ({ T, title, subtitle, onClose, children, footer, initialFocusId, returnFocusTo }) => {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.getElementById(initialFocusId)?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      if (returnFocusTo?.isConnected) returnFocusTo.focus();
    };
  }, [initialFocusId, returnFocusTo]);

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
        className={`flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl shadow-2xl supports-[height:100dvh]:max-h-[94dvh] sm:rounded-3xl ${T.card}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-4 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-lg bg-white/20 p-2">
              <Award className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{title}</h2>
              {subtitle && <p className="truncate text-sm text-blue-100">{subtitle}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2.5 transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className={`shrink-0 border-t px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 ${T.line} ${T.soft}`}>{footer}</div>}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Award, DollarSign, Target, Loader, X, Users } from 'lucide-react';
import { tierService, salesEmployeeService } from '../../services/salesTierService';
import toast from 'react-hot-toast';
import PageLayout from '../../components/PageLayout';

const AdminSalesTiers = () => {
  const T = useT();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("sales-tiers");

  const [tiers, setTiers] = useState([]);
  const [salesEmployees, setSalesEmployees] = useState([]);
  const [employeesUnavailable, setEmployeesUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [loadedOnce, setLoadedOnce] = useState(false);

  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("level");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState("cards");
  const [modal, setModal] = useState(null); // null = closed, { tier, trigger }
  const [busyId, setBusyId] = useState(null);

  const mountedRef = useRef(true);
  const requestRef = useRef(0);
  const actionLock = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchData = useCallback(async () => {
    const id = ++requestRef.current;
    const stale = () => !mountedRef.current || id !== requestRef.current;
    setRefreshing(true);
    try {
      const [tiersRes, empRes] = await Promise.allSettled([tierService.getAll(true), salesEmployeeService.getAll()]);
      if (stale()) return; // a newer request has started; drop this response

      if (tiersRes.status === "fulfilled") {
        setTiers(Array.isArray(tiersRes.value?.data) ? tiersRes.value.data : []);
        setLoadedOnce(true);
        setError(null);
      } else {
        setError(errMsg(tiersRes.reason, "Failed to load tiers"));
      }
      if (empRes.status === "fulfilled") {
        setSalesEmployees(Array.isArray(empRes.value?.data) ? empRes.value.data : []);
        setEmployeesUnavailable(false);
      } else {
        setEmployeesUnavailable(true);
      }
    } finally {
      if (!stale()) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const countByTier = useMemo(() => {
    const map = {};
    salesEmployees.forEach((e) => {
      if (e.current_tier_id != null) map[e.current_tier_id] = (map[e.current_tier_id] || 0) + 1;
    });
    return map;
  }, [salesEmployees]);
  const employeeCount = (tierId) => countByTier[tierId] || 0;
  const maxEmployees = Math.max(1, ...Object.values(countByTier));

  const visibleTiers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tiers
      .filter((t) => statusFilter === "all" || isActive(t) === (statusFilter === "active"))
      .filter((t) => !q || `${t.name || ""} ${t.description || ""}`.toLowerCase().includes(q))
      .sort((a, b) => SORTS[sortBy].fn(a, b) || String(a.name || "").localeCompare(String(b.name || "")));
  }, [tiers, statusFilter, query, sortBy]);

  const activeTiers = useMemo(() => tiers.filter(isActive), [tiers]);
  const activeCount = activeTiers.length;
  const topTier = activeTiers.reduce((best, t) => (!best || num(t.monthly_target_usd) > num(best.monthly_target_usd) ? t : best), null);
  const salaries = activeTiers.map((t) => num(t.base_salary_pkr));
  const minSalary = Math.min(...salaries);
  const maxSalary = Math.max(...salaries);
  const salaryRange = !salaries.length ? "—" : minSalary === maxSalary ? fmtCompact(minSalary) : `${fmtCompact(minSalary)} – ${fmtCompact(maxSalary)}`;
  const assignedCount = salesEmployees.filter((e) => e.current_tier_id != null).length;

  const openModal = (tier) => setModal({ tier, trigger: document.activeElement });
  const closeModal = useCallback(() => setModal(null), []);

  const payloadOf = (t, overrides = {}) => ({
    name: String(t.name || "").trim(),
    level: parseInt(t.level, 10) || 1,
    base_salary_pkr: num(t.base_salary_pkr),
    monthly_target_usd: num(t.monthly_target_usd),
    commission_rate: num(t.commission_rate),
    color: safeColor(t.color),
    description: String(t.description || "").trim(),
    is_active: isActive(t),
    ...overrides,
  });

  const toggleActive = async (tier) => {
    if (actionLock.current) return;
    actionLock.current = true; // taken before the confirm, so a double click can't open two
    try {
      const next = !isActive(tier);
      const count = employeeCount(tier.id);
      if (!next && employeesUnavailable) {
        if (!(await confirmDialog(`Employee counts couldn't be loaded, so "${tier.name}" may have people on it. Deactivate anyway?`))) return;
      } else if (!next && count > 0) {
        if (!(await confirmDialog(`${count} employee(s) are on "${tier.name}". Deactivate it anyway?`))) return;
      }
      setBusyId(tier.id);
      await tierService.update(tier.id, payloadOf(tier, { is_active: next }));
      toast.success(`"${tier.name}" ${next ? "activated" : "deactivated"}`);
      await fetchData();
    } catch (err) {
      toast.error(errMsg(err, "Failed to update tier"));
    } finally {
      actionLock.current = false;
      if (mountedRef.current) setBusyId(null);
    }
  };

  const deleteTier = async (tier) => {
    if (actionLock.current) return;
    const count = employeeCount(tier.id);
    if (!employeesUnavailable && count > 0) {
      toast.error(`Cannot delete. ${count} employee(s) are on this tier. Deactivate it instead.`);
      return;
    }
    actionLock.current = true;
    try {
      if (!(await confirmDialog(`Delete "${tier.name}" tier? This cannot be undone.`))) return;
      setBusyId(tier.id);
      await tierService.delete(tier.id);
      toast.success("Tier deleted");
      await fetchData();
    } catch (err) {
      toast.error(errMsg(err, "Failed to delete tier"));
    } finally {
      actionLock.current = false;
      if (mountedRef.current) setBusyId(null);
    }
  };

  const handleSaved = () => {
    closeModal();
    fetchData();
  };

  const actionProps = { busyId, onEdit: openModal, onToggle: toggleActive, onDelete: deleteTier };
  const loadFailed = !!error && !loadedOnce;
  const resetFilters = () => {
    setStatusFilter("all");
    setQuery("");
  };

  return (
    <div className={`flex h-screen supports-[height:100dvh]:h-[100dvh] ${T.page}`}>
      <Sidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={activeItem} setActiveItem={setActiveItem} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header — same DashboardHeader used in SuperAdminDashboard */}
        <DashboardHeader
          title="Sales Tiers"
          subtitle="Manage salary, targets and commission for your sales team"
        />

        {/* Slim toolbar: refresh + create tier */}
        <div className={`flex items-center justify-end gap-2 border-b px-4 py-2.5 pl-14 lg:px-6 lg:pl-6 ${T.line} ${T.card}`}>
          <button
            type="button"
            onClick={fetchData}
            disabled={refreshing}
            aria-label="Refresh"
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition disabled:opacity-60 ${T.btnGhost} ${T.focus}`}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
  if (loading) {
    return (
      <PageLayout title="Sales Tiers" subtitle="Configure salary tiers and sales targets" activeItem="sales-tiers">
        <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title="Sales Tiers"
      subtitle="Configure salary tiers and sales targets"
      activeItem="sales-tiers"
      actions={
        <>
          <button
            type="button"
            onClick={() => openModal(null)}
            disabled={loading || loadFailed}
            className={`flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${T.btnPrimary} ${T.focus}`}
          >
            <Plus className="h-4 w-4" /> Create Tier
          </button>
        </>
      }
    >

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto space-y-5 px-4 pb-10 pt-4 sm:space-y-6 sm:px-6 md:pt-6 lg:px-8">
            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <KpiTile T={T} icon={Award} color={T.series.tiers} label="Total tiers" value={tiers.length} hint={`${activeCount} active`} />
              <KpiTile
                T={T}
                icon={Users}
                color={T.series.team}
                label="Sales employees"
                value={employeesUnavailable ? "—" : salesEmployees.length}
                hint={employeesUnavailable ? "Couldn't load" : `${assignedCount} assigned`}
              />
              <KpiTile T={T} icon={Target} color={T.series.target} label="Highest target" value={topTier ? fmtUsd(topTier.monthly_target_usd) : "—"} hint={topTier ? `${topTier.name} / month` : "No active tiers"} />
              <KpiTile T={T} icon={DollarSign} color={T.series.salary} label="Salary range" value={salaryRange} hint="PKR / month, active tiers" />
            </div>

            {/* Toolbar */}
            <div className={`flex flex-col gap-3 rounded-2xl p-3 xl:flex-row xl:items-center ${T.card}`}>
              <div className="relative min-w-0 flex-1">
                <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tiers…"
                  aria-label="Search tiers"
                  className={`h-11 w-full rounded-xl pl-10 pr-3 text-base sm:text-sm ${T.input}`}
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className={`grid grid-cols-3 rounded-xl p-1 sm:flex-1 xl:flex-none ${T.seg}`} role="group" aria-label="Filter by status">
                  {[
                    { id: "all", label: "All", n: tiers.length },
                    { id: "active", label: "Active", n: activeCount },
                    { id: "inactive", label: "Inactive", n: tiers.length - activeCount },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={statusFilter === s.id}
                      onClick={() => setStatusFilter(s.id)}
                      className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition sm:px-3 ${T.focus} ${statusFilter === s.id ? T.segOn : T.segOff}`}
                    >
                      {s.label}
                      <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums ${T.runningChip}`}>{s.n}</span>
                    </button>
                  ))}
                </div>

                <div className="relative sm:w-52">
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort tiers" className={`h-11 w-full appearance-none rounded-xl pl-3.5 pr-9 text-base sm:text-sm ${T.input}`}>
                    {Object.entries(SORTS).map(([id, s]) => (
                      <option key={id} value={id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
                </div>

                <div className={`hidden shrink-0 rounded-xl p-1 md:flex ${T.seg}`} role="group" aria-label="View">
                  {[
                    { id: "cards", label: "Cards", icon: LayoutGrid },
                    { id: "table", label: "Compare", icon: List },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setView(id)}
                      aria-pressed={view === id}
                      aria-label={label}
                      title={label}
                      className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${T.focus} ${view === id ? T.segOn : T.segOff}`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {error && (
              <div role="alert" className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${T.errorBox}`}>
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 break-words">{error}</span>
                <button type="button" onClick={fetchData} disabled={refreshing} className="shrink-0 p-2 text-xs font-semibold underline-offset-2 hover:underline">
                  Retry
                </button>
              </div>
            )}
            {employeesUnavailable && !error && (
              <div role="status" className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${T.warnBox}`}>
                <AlertCircle className="h-4 w-4 shrink-0" />
                Employee counts couldn't be loaded, so they're hidden. Try refreshing.
              </div>
            )}

            {/* Content */}
            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading tiers">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`animate-pulse space-y-4 rounded-2xl p-5 ${T.card}`}>
                    <div className={`h-12 w-2/3 rounded-xl ${T.track}`} />
                    <div className={`h-20 rounded-xl ${T.track}`} />
                    <div className={`h-24 rounded-xl ${T.track}`} />
                    <div className={`h-11 rounded-xl ${T.track}`} />
                  </div>
                ))}
              </div>
            ) : visibleTiers.length === 0 ? (
              <div className={`rounded-2xl px-6 py-16 text-center ${T.card}`}>
                <span className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${T.soft}`}>
                  <Award className={`h-8 w-8 ${T.faint}`} />
                </span>
                <h3 className={`mb-1 text-lg font-semibold ${T.title}`}>
                  {loadFailed ? "Couldn't load tiers" : tiers.length === 0 ? "No tiers yet" : "No matching tiers"}
                </h3>
                <p className={`mx-auto mb-5 max-w-sm text-sm ${T.muted}`}>
                  {loadFailed
                    ? "Something went wrong while loading. Please try again."
                    : tiers.length === 0
                      ? "Create your first sales tier to get started."
                      : "Try a different search or status filter."}
                </p>
                <button
                  type="button"
                  onClick={loadFailed ? fetchData : tiers.length === 0 ? () => openModal(null) : resetFilters}
                  className={`inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold ${loadFailed || tiers.length === 0 ? T.btnPrimary : T.btnGhost} ${T.focus}`}
                >
                  {loadFailed ? "Try again" : tiers.length === 0 ? "Create first tier" : "Clear filters"}
                </button>
              </div>
            ) : (
              <>
                <div className={`grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 ${view === "table" ? "md:hidden" : ""}`}>
                  {visibleTiers.map((tier) => (
                    <TierCard
                      key={tier.id}
                      T={T}
                      tier={tier}
                      count={employeeCount(tier.id)}
                      maxEmployees={maxEmployees}
                      employeesUnavailable={employeesUnavailable}
                      {...actionProps}
                    />
                  ))}
                </div>

                {view === "table" && (
                  <div className={`hidden overflow-hidden rounded-2xl md:block ${T.card}`}>
                    <div className="overflow-x-auto">
                      <table className="min-w-full">
                        <caption className="sr-only">Sales tiers comparison</caption>
                        <thead className={T.thead}>
                          <tr>
                            <Th>Tier</Th>
                            <Th className="text-right">Base salary</Th>
                            <Th className="text-right">Monthly target</Th>
                            <Th className="text-right">Quarterly target</Th>
                            <Th className="text-right">Commission</Th>
                            <Th className="text-right">Employees</Th>
                            <Th>Status</Th>
                            <Th className="text-right">Actions</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {visibleTiers.map((tier) => (
                            <tr key={tier.id} className={`border-t transition-colors ${T.line} ${T.rowHover}`}>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <span
                                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
                                    style={{ background: tierGradient(tier.color), color: readableOn(tier.color) }}
                                    title={`Level ${tier.level}`}
                                  >
                                    {tier.level}
                                  </span>
                                  <div className="min-w-[110px]">
                                    <p className={`max-w-[220px] truncate text-sm font-semibold ${T.title}`}>{tier.name}</p>
                                    <p className={`max-w-[220px] truncate text-xs ${T.muted}`}>{tier.description || "—"}</p>
                                  </div>
                                </div>
                              </td>
                              <td className={`whitespace-nowrap px-4 py-3 text-right text-sm font-semibold tabular-nums ${T.text}`}>{fmtRs(tier.base_salary_pkr)}</td>
                              <td className={`whitespace-nowrap px-4 py-3 text-right text-sm tabular-nums ${T.text}`}>{fmtUsd(tier.monthly_target_usd)}</td>
                              <td className={`whitespace-nowrap px-4 py-3 text-right text-sm tabular-nums ${T.text}`}>{fmtUsd(quarterlyOf(tier))}</td>
                              <td className={`px-4 py-3 text-right text-sm tabular-nums ${T.text}`}>{fmtNum(tier.commission_rate)}%</td>
                              <td className={`px-4 py-3 text-right text-sm tabular-nums ${T.text}`}>{employeesUnavailable ? "—" : employeeCount(tier.id)}</td>
                              <td className="px-4 py-3">
                                <StatusPill T={T} active={isActive(tier)} />
                              </td>
                              <td className="px-4 py-3">
                                <TierActions T={T} tier={tier} compact {...actionProps} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {modal && <TierModal T={T} tier={modal.tier} trigger={modal.trigger} tiers={tiers} onClose={closeModal} onSaved={handleSaved} />}
    </div>
        )}

        {/* Modal */}
        {showModal && (
          <TierModal
            editTier={editTier}
            formData={formData}
            setFormData={setFormData}
            onSave={handleSave}
            onClose={() => setShowModal(false)}
          />
        )}
    </PageLayout>
  );
};

/* ------------------------------------------------------------------ */
/* Tier modal                                                          */
/* ------------------------------------------------------------------ */

const buildForm = (tier, tiers) => {
  if (!tier) {
    const nextLevel = tiers.length ? Math.floor(Math.max(0, ...tiers.map((t) => num(t.level)))) + 1 : 1;
    return {
      name: "",
      level: String(nextLevel),
      base_salary_pkr: "",
      monthly_target_usd: "",
      commission_rate: "0",
      color: DEFAULT_COLOR,
      description: "",
      is_active: true,
    };
  }
  return {
    name: tier.name || "",
    level: String(tier.level ?? 1),
    base_salary_pkr: String(tier.base_salary_pkr ?? ""),
    monthly_target_usd: String(tier.monthly_target_usd ?? ""),
    commission_rate: String(tier.commission_rate ?? 0),
    color: safeColor(tier.color),
    description: tier.description || "",
    is_active: isActive(tier),
  };
};

const FIELD_IDS = {
  name: "tier-name",
  level: "tier-level",
  base_salary_pkr: "tier-salary",
  monthly_target_usd: "tier-target",
  commission_rate: "tier-commission",
};

const FieldError = ({ T, id, message }) =>
  message ? (
    <p id={id} role="alert" className={`mt-1 text-xs ${T.fieldError}`}>
      {message}
    </p>
  ) : null;

// Stop the mouse wheel from silently changing a focused number field
const blurOnWheel = (e) => e.currentTarget.blur();

const TierModal = ({ T, tier, trigger, tiers, onClose, onSaved }) => {
  const isEdit = !!tier;
  const [form, setForm] = useState(() => buildForm(tier, tiers));
  const initialSnapshot = useRef(JSON.stringify(form));
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const savingRef = useRef(false);
  const confirmingRef = useRef(false);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const dirty = JSON.stringify(form) !== initialSnapshot.current;

  const errors = useMemo(() => {
    const e = {};
    const name = form.name.trim();
    if (!name) e.name = "Tier name is required";
    else if (tiers.some((t) => t.id !== tier?.id && String(t.name).trim().toLowerCase() === name.toLowerCase()))
      e.name = "A tier with this name already exists";

    const level = Number(form.level);
    if (form.level === "" || !Number.isInteger(level) || level < 1) e.level = "Level must be a whole number, 1 or higher";
    else {
      const clash = tiers.find((t) => t.id !== tier?.id && num(t.level) === level);
      if (clash) e.level = `Level ${level} is already used by "${clash.name}"`;
    }

    if (form.base_salary_pkr === "" || num(form.base_salary_pkr) <= 0) e.base_salary_pkr = "Enter a base salary greater than 0";
    if (form.monthly_target_usd === "" || num(form.monthly_target_usd) <= 0) e.monthly_target_usd = "Enter a monthly target greater than 0";

    const commission = num(form.commission_rate);
    if (form.commission_rate === "" || commission < 0 || commission > 100) e.commission_rate = "Commission must be between 0 and 100";
    return e;
  }, [form, tiers, tier]);

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const requestClose = useCallback(async () => {
    if (savingRef.current || confirmingRef.current) return;
    if (!dirtyRef.current) return onClose();
    confirmingRef.current = true;
    let ok = false;
    try {
      ok = await confirmDialog("Discard your changes?");
    } finally {
      // released a tick later, so the Escape that dismissed the confirm doesn't reopen it
      setTimeout(() => {
        confirmingRef.current = false;
      }, 0);
    }
    if (ok) onClose();
  }, [onClose]);

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (savingRef.current) return;
    setShowErrors(true);
    const firstBad = Object.keys(FIELD_IDS).find((k) => errors[k]);
    if (firstBad) {
      toast.error(errors[firstBad]);
      document.getElementById(FIELD_IDS[firstBad])?.focus();
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        level: Number(form.level),
        base_salary_pkr: num(form.base_salary_pkr),
        monthly_target_usd: num(form.monthly_target_usd),
        commission_rate: num(form.commission_rate),
        color: safeColor(form.color),
        description: form.description.trim(),
        is_active: form.is_active,
      };
      if (isEdit) {
        await tierService.update(tier.id, payload);
        toast.success("Tier updated successfully");
      } else {
        await tierService.create(payload);
        toast.success("Tier created successfully");
      }
      onSaved();
    } catch (err) {
      toast.error(errMsg(err, "Failed to save tier"));
      savingRef.current = false;
      setSaving(false);
    }
  };

  const color = safeColor(form.color);
  const monthly = num(form.monthly_target_usd);
  const err = (k) => (showErrors ? errors[k] : undefined);
  const field = (k) => ({
    id: FIELD_IDS[k],
    value: form[k],
    onChange: (e) => set(k, e.target.value),
    disabled: saving,
    "aria-invalid": !!err(k),
    "aria-describedby": err(k) ? `${FIELD_IDS[k]}-error` : undefined,
    className: `h-11 w-full rounded-xl px-4 text-base sm:text-sm ${T.input} ${err(k) ? "!border-rose-500 focus:!ring-rose-500/20" : ""}`,
  });
  const numeric = { type: "number", inputMode: "decimal", min: "0", step: "any", onWheel: blurOnWheel };
  const labelCls = `mb-1.5 block text-sm font-semibold ${T.text}`;
  const errorFor = (k) => <FieldError T={T} id={`${FIELD_IDS[k]}-error`} message={err(k)} />;

  return (
    <Modal
      T={T}
      title={isEdit ? "Edit Tier" : "Create New Tier"}
      subtitle={isEdit ? tier.name : "Define salary, target and commission"}
      onClose={requestClose}
      initialFocusId="tier-name"
      returnFocusTo={trigger}
      footer={
        <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
          <button type="button" onClick={requestClose} disabled={saving} className={`h-11 rounded-xl px-6 text-sm font-semibold transition disabled:opacity-50 ${T.btnGhost}`}>
            Cancel
          </button>
          <button
            type="submit"
            form="tier-form"
            disabled={saving || (isEdit && !dirty)}
            className={`flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition disabled:opacity-50 ${T.btnPrimary}`}
          >
            {saving && <RefreshCw className="h-4 w-4 animate-spin" />}
            {saving ? "Saving…" : isEdit ? "Update Tier" : "Create Tier"}
          </button>
        </div>
      }
    >
      <form id="tier-form" onSubmit={handleSubmit} noValidate className="space-y-5 p-5 sm:p-6">
        {/* Live preview */}
        <div className="flex items-center gap-3 rounded-2xl p-4" style={{ background: tierGradient(color), color: readableOn(color) }}>
          <Award className="h-9 w-9 shrink-0 opacity-85" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-wider opacity-80">LEVEL {form.level || "—"}</p>
            <p className="truncate text-lg font-bold">{form.name.trim() || "Tier name"}</p>
            <p className="break-words text-xs opacity-90">
              {fmtRs(form.base_salary_pkr)} salary · {fmtUsd(monthly)} / month · {fmtUsd(monthly * 3)} / quarter
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className={labelCls} htmlFor="tier-name">
              Tier name <span className="text-rose-500">*</span>
            </label>
            <input {...field("name")} type="text" placeholder="e.g., Bronze, Silver, Gold" maxLength={50} />
            {errorFor("name")}
          </div>

          <div>
            <label className={labelCls} htmlFor="tier-level">
              Level <span className="text-rose-500">*</span> <span className={`text-xs font-normal ${T.muted}`}>(1 = lowest)</span>
            </label>
            <input {...field("level")} {...numeric} inputMode="numeric" min="1" step="1" />
            {errorFor("level")}
          </div>

          <div>
            <label className={labelCls} htmlFor="tier-salary">
              Base salary (PKR) <span className="text-rose-500">*</span>
            </label>
            <input {...field("base_salary_pkr")} {...numeric} placeholder="20000" />
            {errorFor("base_salary_pkr")}
          </div>

          <div>
            <label className={labelCls} htmlFor="tier-target">
              Monthly target (USD) <span className="text-rose-500">*</span>
            </label>
            <input {...field("monthly_target_usd")} {...numeric} placeholder="500" />
            {errorFor("monthly_target_usd")}
          </div>

          <div>
            <label className={labelCls} htmlFor="tier-commission">
              Commission rate (%) <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input {...field("commission_rate")} {...numeric} max="100" />
              <Percent className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
            </div>
            {errorFor("commission_rate")}
          </div>
        </div>

        <div>
          <span className={labelCls}>Colour</span>
          <div className="flex flex-wrap items-center gap-3">
            {SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                disabled={saving}
                onClick={() => set("color", c)}
                aria-label={`Use colour ${c}`}
                aria-pressed={color.toLowerCase() === c.toLowerCase()}
                className={`h-9 w-9 rounded-full transition ${T.focus} ${color.toLowerCase() === c.toLowerCase() ? "scale-110 shadow-[0_0_0_3px_rgba(148,163,184,0.7)]" : "hover:scale-110"}`}
                style={{ background: c }}
              />
            ))}
            <input type="color" value={color} disabled={saving} onChange={(e) => set("color", e.target.value)} aria-label="Custom colour" className="h-9 w-11 cursor-pointer rounded-lg border-0 bg-transparent p-0" />
          </div>
        </div>

        <div>
          <label className={labelCls} htmlFor="tier-desc">
            Description
          </label>
          <textarea
            id="tier-desc"
            rows="3"
            value={form.description}
            disabled={saving}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Optional description…"
            className={`w-full resize-none rounded-xl px-4 py-2.5 text-base sm:text-sm ${T.input}`}
          />
        </div>

        <label className={`flex cursor-pointer items-center justify-between gap-4 rounded-xl p-4 ${T.soft}`}>
          <span>
            <span className={`block text-sm font-semibold ${T.title}`}>Active</span>
            <span className={`text-xs ${T.muted}`}>Inactive tiers can't be assigned to new employees.</span>
          </span>
          <span className="relative inline-flex h-6 w-11 shrink-0">
            <input type="checkbox" checked={form.is_active} disabled={saving} onChange={(e) => set("is_active", e.target.checked)} className="peer sr-only" />
            <span className="absolute inset-0 rounded-full bg-slate-300 transition peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500/40" />
            <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
          </span>
        </label>
      </form>
    </Modal>
  );
};

export default AdminSalesTiers;