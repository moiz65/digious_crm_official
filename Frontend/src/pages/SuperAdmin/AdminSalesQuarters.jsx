// Frontend/src/pages/Sales/SalesQuarters.jsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Plus,
  Calendar,
  Edit,
  Trash2,
  Play,
  Eye,
  X,
  CheckCircle,
  RefreshCw,
  AlertCircle,
  Search,
  ChevronDown,
  Clock,
  Lock,
  TrendingUp,
  TrendingDown,
  Minus,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { quarterService } from "../../services/salesTierService";
import Sidebar from "../../components/Sidebar";
import { confirmDialog } from "../../utils/confirm";
import { useTheme, tokens } from "../../utils/theme";
import { DashboardHeader } from "../../components/DashboardComponents";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};
const fmtUsd = (v) => `$${num(v).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const fmtPct = (v) => (Number.isFinite(parseFloat(v)) ? `${parseFloat(v).toFixed(1)}%` : "—");

const errMsg = (err, fallback) =>
  err?.response?.data?.message || err?.response?.data?.error || err?.data?.message || err?.message || fallback;

const pad = (n) => String(n).padStart(2, "0");
const toYmd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// "2026-04-01" stays as is. A full timestamp is converted to the LOCAL calendar day,
// because split("T") on "2026-03-31T19:00:00.000Z" (1 April in Pakistan) gives 31 March.
const dateKey = (value) => {
  if (!value) return "";
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : toYmd(d);
};
const parseKey = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const fmtDate = (value) => {
  const key = dateKey(value);
  return key ? parseKey(key).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Not set";
};
const nextDay = (key) => {
  const d = parseKey(key);
  d.setDate(d.getDate() + 1);
  return toYmd(d);
};
const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / 86400000);

const STATUSES = ["Upcoming", "Active", "Completed", "Evaluated"];
const statusOf = (q) => {
  const raw = String(q.status || "Upcoming");
  return STATUSES.find((s) => s.toLowerCase() === raw.toLowerCase()) || raw;
};
const titleOf = (q) => `${q.quarter_name || "Quarter"} ${q.year || ""}`.trim();

const timelineOf = (q) => {
  const start = dateKey(q.start_date);
  const end = dateKey(q.end_date);
  if (!start || !end || end < start) return { pct: 0, label: "Dates incomplete" };
  const today = toYmd(new Date());
  const total = daysBetween(start, end) + 1;
  const plural = (n) => `${n} day${n === 1 ? "" : "s"}`;
  if (today < start) return { pct: 0, label: `Starts in ${plural(daysBetween(today, start))}` };
  if (today > end) return { pct: 100, label: `Ended · ${plural(total)}` };
  const left = daysBetween(today, end);
  return { pct: ((total - left) / total) * 100, label: left ? `${plural(left)} left` : "Ends today" };
};

const changeOf = (p) => {
  const c = String(p.tier_change || p.projected_change || "SAME").toUpperCase();
  return c === "UPGRADE" || c === "DOWNGRADE" ? c : "SAME";
};
const rowsOf = (data) => {
  const rows = Array.isArray(data) ? data : data?.results || data?.preview || [];
  return Array.isArray(rows) ? rows : [];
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
    fieldError: "text-rose-600",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1670C9]",
    status: {
      Upcoming: "bg-slate-100 text-slate-600 ring-slate-500/20",
      Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      Completed: "bg-amber-50 text-amber-800 ring-amber-600/20",
      Evaluated: "bg-violet-50 text-violet-700 ring-violet-600/20",
    },
    change: {
      UPGRADE: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      DOWNGRADE: "bg-rose-50 text-rose-700 ring-rose-600/20",
      SAME: "bg-slate-100 text-slate-600 ring-slate-500/20",
    },
    good: "text-emerald-600",
    bad: "text-rose-600",
  },
  dark: {
    line: "border-white/[0.08]",
    soft: "bg-white/[0.03]",
    track: "bg-white/10",
    input:
      "bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 [color-scheme:dark]",
    thead: "bg-white/[0.03] text-slate-400",
    rowHover: "hover:bg-white/[0.04]",
    seg: "bg-white/[0.06]",
    segOn: "bg-[#11151D] text-sky-300 shadow-sm",
    segOff: "text-slate-400 hover:text-slate-100",
    btnPrimary: "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]",
    btnDanger: "border border-rose-400/20 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20",
    errorBox: "border-rose-400/20 bg-rose-500/10 text-rose-300",
    fieldError: "text-rose-400",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
    status: {
      Upcoming: "bg-white/10 text-slate-300 ring-white/10",
      Active: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
      Completed: "bg-amber-500/15 text-amber-300 ring-amber-400/20",
      Evaluated: "bg-violet-500/15 text-violet-300 ring-violet-400/20",
    },
    change: {
      UPGRADE: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
      DOWNGRADE: "bg-rose-500/15 text-rose-300 ring-rose-400/20",
      SAME: "bg-white/10 text-slate-300 ring-white/10",
    },
    good: "text-emerald-400",
    bad: "text-rose-400",
  },
};

const useT = () => {
  const { theme } = useTheme();
  return useMemo(() => ({ ...tokens[theme], ...pageExt[theme] }), [theme]);
};

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

const KpiTile = ({ icon: Icon, color, label, value, hint, T }) => (
  <div className={`min-w-0 rounded-2xl p-3.5 sm:p-5 ${T.card}`}>
    <div className="flex items-center justify-between gap-2">
      <p className={`min-w-0 text-[10px] font-semibold uppercase tracking-wider sm:text-xs ${T.muted}`}>{label}</p>
      <span className="shrink-0 rounded-xl p-2" style={{ color, background: `${color}1F` }}>
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </span>
    </div>
    <p className={`mt-2 text-xl font-bold tabular-nums sm:text-2xl ${T.title}`}>{value}</p>
    <p className={`mt-0.5 truncate text-xs ${T.faint}`}>{hint}</p>
  </div>
);

const Pill = ({ className, children }) => (
  <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${className}`}>
    {children}
  </span>
);

const ChangePill = ({ T, change }) => {
  const Icon = { UPGRADE: TrendingUp, DOWNGRADE: TrendingDown, SAME: Minus }[change];
  return (
    <Pill className={T.change[change]}>
      <Icon className="h-3.5 w-3.5" /> {{ UPGRADE: "Upgrade", DOWNGRADE: "Downgrade", SAME: "Same" }[change]}
    </Pill>
  );
};

const QuarterCard = ({ T, quarter, busy, onPreview, onEvaluate, onEdit, onDelete }) => {
  const status = statusOf(quarter);
  const evaluated = status === "Evaluated";
  const { pct, label } = timelineOf(quarter);
  const disabled = busy != null;
  const is = (type) => busy?.type === type && busy?.id === quarter.id;
  const base = `inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 md:h-10 ${T.focus}`;

  return (
    <article data-testid="quarter-card" className={`flex min-w-0 flex-col rounded-2xl p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-5 ${T.card}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-600 text-base font-bold text-white shadow-sm">
          {quarter.quarter_name || "Q"}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={`truncate text-lg font-bold ${T.title}`}>{titleOf(quarter)}</h3>
          <p className={`flex items-center gap-1.5 text-xs ${T.muted}`}>
            <Clock className="h-3.5 w-3.5" /> {label}
          </p>
        </div>
        <Pill className={T.status[status] || T.status.Upcoming}>{status}</Pill>
      </div>

      <div className={`mt-4 h-1.5 overflow-hidden rounded-full ${T.track}`} aria-hidden="true">
        <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-600" style={{ width: `${pct}%` }} />
      </div>

      <dl className={`mt-4 space-y-2.5 rounded-xl p-3.5 text-sm ${T.soft}`}>
        {[
          ["Starts", quarter.start_date],
          ["Ends", quarter.end_date],
          ["Evaluation", quarter.evaluation_date],
        ].map(([name, value]) => (
          <div key={name} className="flex items-baseline justify-between gap-3">
            <dt className={T.muted}>{name}</dt>
            <dd className={`text-right font-semibold tabular-nums ${T.text}`}>{fmtDate(value)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-auto space-y-2 pt-4">
        <div className={`grid gap-2 ${evaluated ? "grid-cols-1" : "grid-cols-2"}`}>
          <button type="button" onClick={() => onPreview(quarter)} disabled={disabled} className={`${base} ${T.btnGhost}`}>
            {is("preview") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
            {evaluated ? "View details" : "Preview"}
          </button>
          {!evaluated && (
            <button type="button" onClick={() => onEvaluate(quarter)} disabled={disabled} className={`${base} ${T.btnPrimary}`}>
              {is("evaluate") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {is("evaluate") ? "Evaluating…" : "Evaluate"}
            </button>
          )}
        </div>
        {evaluated ? (
          <p className={`flex h-11 items-center justify-center gap-2 text-xs md:h-10 ${T.muted}`}>
            <Lock className="h-3.5 w-3.5" /> Evaluated quarters are locked
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onEdit(quarter)} disabled={disabled} className={`${base} ${T.btnGhost}`}>
              <Edit className="h-4 w-4" /> Edit
            </button>
            <button type="button" onClick={() => onDelete(quarter)} disabled={disabled} className={`${base} ${T.btnDanger}`}>
              {is("delete") ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const Modal = ({ T, title, subtitle, onClose, children, footer, wide, initialFocusId, returnFocusTo }) => {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onCloseRef.current();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    (document.getElementById(initialFocusId) || dialogRef.current?.querySelector(FOCUSABLE))?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      if (returnFocusTo?.isConnected && !returnFocusTo.disabled) returnFocusTo.focus();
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
        className={`flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl shadow-2xl supports-[height:100dvh]:max-h-[94dvh] sm:rounded-3xl ${wide ? "max-w-5xl" : "max-w-xl"} ${T.card}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-4 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-lg bg-white/20 p-2">
              <Calendar className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{title}</h2>
              {subtitle && <p className="truncate text-sm text-blue-100">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2.5 transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        <div className={`shrink-0 border-t px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-6 ${T.line} ${T.soft}`}>{footer}</div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Edit, Trash2, Play, Eye, Loader, X, CheckCircle } from 'lucide-react';
import { quarterService } from '../../services/salesTierService';
import toast from 'react-hot-toast';
import PageLayout from '../../components/PageLayout';

const AdminSalesQuarters = () => {
  const T = useT();

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("sales-quarters");

  const [quarters, setQuarters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [error, setError] = useState(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");

  const [form, setForm] = useState(null); // null = closed, { quarter, trigger }
  const [report, setReport] = useState(null); // null = closed, { data, quarter, mode, trigger }
  const [busy, setBusy] = useState(null); // null or { type, id }

  const mountedRef = useRef(true);
  const requestRef = useRef(0);
  const actionLock = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchQuarters = useCallback(async () => {
    const id = ++requestRef.current;
    const stale = () => !mountedRef.current || id !== requestRef.current;
    setRefreshing(true);
    try {
      const res = await quarterService.getAll();
      if (stale()) return;
      setQuarters(Array.isArray(res?.data) ? res.data : []);
      setLoadedOnce(true);
      setError(null);
    } catch (err) {
      if (!stale()) setError(errMsg(err, "Failed to load quarters"));
    } finally {
      if (!stale()) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchQuarters();
  }, [fetchQuarters]);

  const years = useMemo(() => [...new Set(quarters.map((q) => String(q.year)))].sort().reverse(), [quarters]);

  useEffect(() => {
    if (yearFilter !== "all" && !years.includes(yearFilter)) setYearFilter("all");
  }, [years, yearFilter]);

  const counts = useMemo(() => {
    const c = { all: quarters.length, Upcoming: 0, Active: 0, Completed: 0, Evaluated: 0 };
    quarters.forEach((q) => {
      c[statusOf(q)] = (c[statusOf(q)] || 0) + 1;
    });
    return c;
  }, [quarters]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return quarters
      .filter((x) => statusFilter === "all" || statusOf(x) === statusFilter)
      .filter((x) => yearFilter === "all" || String(x.year) === yearFilter)
      .filter((x) => !q || titleOf(x).toLowerCase().includes(q))
      .sort((a, b) => dateKey(b.start_date).localeCompare(dateKey(a.start_date)));
  }, [quarters, query, statusFilter, yearFilter]);

  // One action at a time. The lock is taken before any dialog or request, so double clicks do nothing.
  const runAction = async (type, quarter, fn) => {
    if (actionLock.current) return;
    actionLock.current = true;
    try {
      await fn((active) => setBusy(active ? { type, id: quarter.id } : null));
    } finally {
      actionLock.current = false;
      if (mountedRef.current) setBusy(null);
    }
  };

  const handlePreview = (quarter) => {
    const trigger = document.activeElement;
    return runAction("preview", quarter, async (setActive) => {
      setActive(true);
      try {
        const res = await quarterService.preview(quarter.id);
        if (!mountedRef.current) return;
        if (!res?.data) return toast.error("No preview data was returned");
        setReport({ data: res.data, quarter, trigger, mode: statusOf(quarter) === "Evaluated" ? "details" : "preview" });
      } catch (err) {
        toast.error(errMsg(err, "Failed to load preview"));
      }
    });
  };

  const handleEvaluate = (quarter) => {
    const trigger = document.activeElement;
    return runAction("evaluate", quarter, async (setActive) => {
      const end = dateKey(quarter.end_date);
      const early = end && end >= toYmd(new Date()) ? `WARNING: this quarter has not finished yet (it ends ${fmtDate(end)}), so sales are incomplete. ` : "";
      const ok = await confirmDialog(
        `${early}Evaluate ${titleOf(quarter)}? This calculates each employee's achievement, upgrades or downgrades tiers and updates salaries. This cannot be undone.`
      );
      if (!ok) return;
      setActive(true);
      try {
        const res = await quarterService.evaluate(quarter.id);
        toast.success(res?.message || `${titleOf(quarter)} evaluated`);
        if (mountedRef.current && res?.data) setReport({ data: res.data, quarter, trigger, mode: "results" });
      } catch (err) {
        toast.error(errMsg(err, "Evaluation failed. Check the quarter's status before trying again."));
      }
      // Also after a failure: a timed-out request may still have finished on the server
      await fetchQuarters();
    });
  };

  const handleDelete = (quarter) =>
    runAction("delete", quarter, async (setActive) => {
      if (!(await confirmDialog(`Delete ${titleOf(quarter)}? This cannot be undone.`))) return;
      setActive(true);
      try {
        await quarterService.delete(quarter.id);
        toast.success("Quarter deleted");
        await fetchQuarters();
      } catch (err) {
        toast.error(errMsg(err, "Failed to delete quarter"));
      }
    });

  const openForm = (quarter) => setForm({ quarter, trigger: document.activeElement });
  const closeForm = useCallback(() => setForm(null), []);
  const handleSaved = () => {
    closeForm();
    fetchQuarters();
  };

  const loadFailed = !!error && !loadedOnce;
  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setYearFilter("all");
  };

  return (
    <div className={`flex h-screen supports-[height:100dvh]:h-[100dvh] ${T.page}`}>
      <Sidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={activeItem} setActiveItem={setActiveItem} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header — same DashboardHeader used in SuperAdminDashboard */}
        <DashboardHeader
          title="Sales Quarters"
          subtitle="Manage evaluation periods, preview results and run tier reviews"
        />

        {/* Slim toolbar: refresh + create quarter */}
        <div className={`flex items-center justify-end gap-2 border-b px-4 py-2.5 pl-14 lg:px-6 lg:pl-6 ${T.line} ${T.card}`}>
          <button
            type="button"
            onClick={fetchQuarters}
            disabled={refreshing}
            aria-label="Refresh"
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition disabled:opacity-60 ${T.btnGhost} ${T.focus}`}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </button>
  if (loading) {
    return (
      <PageLayout title="Sales Quarters" subtitle="Manage quarterly evaluation periods" activeItem="sales-quarters">
        <div className="flex items-center justify-center h-64"><Loader className="w-8 h-8 animate-spin text-blue-500" /></div>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      title="Sales Quarters"
      subtitle="Manage quarterly evaluation periods"
      activeItem="sales-quarters"
      actions={
        <>
          <button
            type="button"
            onClick={() => openForm(null)}
            disabled={loading || loadFailed || busy != null}
            className={`flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 ${T.btnPrimary} ${T.focus}`}
          >
            <Plus className="h-4 w-4" /> Create Quarter
          </button>
        </>
      }
    >

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto space-y-5 px-4 pb-10 pt-4 sm:space-y-6 sm:px-6 md:pt-6 lg:px-8">
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <KpiTile T={T} icon={Calendar} color="#1670C9" label="Total quarters" value={counts.all} hint={`${counts.Upcoming} upcoming`} />
              <KpiTile T={T} icon={Clock} color="#059669" label="Active" value={counts.Active} hint="Currently running" />
              <KpiTile T={T} icon={AlertCircle} color="#d97706" label="Completed" value={counts.Completed} hint="Awaiting evaluation" />
              <KpiTile T={T} icon={CheckCircle} color="#7c3aed" label="Evaluated" value={counts.Evaluated} hint="Tiers and salaries applied" />
            </div>

            <div className={`flex flex-col gap-3 rounded-2xl p-3 xl:flex-row xl:items-center ${T.card}`}>
              <div className="relative min-w-0 flex-1">
                <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
                <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search quarters…" aria-label="Search quarters" className={`h-11 w-full rounded-xl pl-10 pr-3 text-base sm:text-sm ${T.input}`} />
              </div>
              <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
                <div className={`grid min-w-0 grid-cols-3 gap-1 rounded-xl p-1 sm:flex sm:flex-1 sm:gap-0 sm:overflow-x-auto xl:flex-none ${T.seg}`} role="group" aria-label="Filter by status">
                  {["all", ...STATUSES].map((s) => (
                    <button key={s} type="button" aria-pressed={statusFilter === s} onClick={() => setStatusFilter(s)} className={`flex h-9 min-w-0 items-center justify-center gap-1.5 rounded-lg px-1.5 text-xs font-semibold transition sm:shrink-0 sm:px-3 sm:text-sm ${T.focus} ${statusFilter === s ? T.segOn : T.segOff}`}>
                      {s === "all" ? "All" : s}
                      <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums ${T.runningChip} ${s === "all" ? "" : "hidden min-[420px]:inline"}`}>{counts[s]}</span>
                    </button>
                  ))}
                </div>
                <div className="relative sm:w-36 sm:shrink-0">
                  <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)} aria-label="Filter by year" className={`h-11 w-full appearance-none rounded-xl pl-3.5 pr-9 text-base sm:text-sm ${T.input}`}>
                    <option value="all">All years</option>
                    {years.map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                  <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
                </div>
              </div>
            </div>

            {error && (
              <div role="alert" className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${T.errorBox}`}>
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 break-words">{error}</span>
                <button type="button" onClick={fetchQuarters} disabled={refreshing} className="shrink-0 p-2 text-xs font-semibold underline-offset-2 hover:underline">
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 xl:grid-cols-3" role="status" aria-label="Loading quarters">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={`animate-pulse space-y-4 rounded-2xl p-5 ${T.card}`}>
                    <div className={`h-12 w-2/3 rounded-xl ${T.track}`} />
                    <div className={`h-28 rounded-xl ${T.track}`} />
                    <div className={`h-24 rounded-xl ${T.track}`} />
                  </div>
                ))}
              </div>
            ) : visible.length === 0 ? (
              <div className={`rounded-2xl px-6 py-16 text-center ${T.card}`}>
                <span className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${T.soft}`}>
                  <Calendar className={`h-8 w-8 ${T.faint}`} />
                </span>
                <h3 className={`mb-1 text-lg font-semibold ${T.title}`}>{loadFailed ? "Couldn't load quarters" : quarters.length === 0 ? "No quarters yet" : "No matching quarters"}</h3>
                <p className={`mx-auto mb-5 max-w-sm text-sm ${T.muted}`}>
                  {loadFailed ? "Something went wrong while loading. Please try again." : quarters.length === 0 ? "Create your first quarter to get started." : "Try a different search or filter."}
                </p>
                <button type="button" onClick={loadFailed ? fetchQuarters : quarters.length === 0 ? () => openForm(null) : resetFilters} className={`inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold ${loadFailed || quarters.length === 0 ? T.btnPrimary : T.btnGhost} ${T.focus}`}>
                  {loadFailed ? "Try again" : quarters.length === 0 ? "Create first quarter" : "Clear filters"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 xl:grid-cols-3">
                {visible.map((q) => (
                  <QuarterCard key={q.id} T={T} quarter={q} busy={busy} onPreview={handlePreview} onEvaluate={handleEvaluate} onEdit={openForm} onDelete={handleDelete} />
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      {form && <QuarterModal T={T} quarter={form.quarter} trigger={form.trigger} quarters={quarters} onClose={closeForm} onSaved={handleSaved} />}
      {report && <ReportModal T={T} {...report} onClose={() => setReport(null)} />}
    </div>
        {/* Preview/Result Modal */}
        {showPreview && previewData && (
          <PreviewModal
            data={previewData}
            onClose={() => {
              setShowPreview(false);
              setPreviewData(null);
            }}
          />
        )}
    </PageLayout>
  );
};

/* ------------------------------------------------------------------ */
/* Create / edit modal                                                 */
/* ------------------------------------------------------------------ */

const buildForm = (q) =>
  q
    ? {
        quarter_name: q.quarter_name || "Q1",
        year: String(q.year ?? new Date().getFullYear()),
        start_date: dateKey(q.start_date),
        end_date: dateKey(q.end_date),
        evaluation_date: dateKey(q.evaluation_date),
      }
    : {
        quarter_name: `Q${Math.floor(new Date().getMonth() / 3) + 1}`,
        year: String(new Date().getFullYear()),
        start_date: "",
        end_date: "",
        evaluation_date: "",
      };

const QuarterModal = ({ T, quarter, trigger, quarters, onClose, onSaved }) => {
  const isEdit = !!quarter;
  const [data, setData] = useState(() => buildForm(quarter));
  const initial = useRef(JSON.stringify(data));
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const savingRef = useRef(false);
  const confirmingRef = useRef(false);

  const dirty = JSON.stringify(data) !== initial.current;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const change = (key, value) =>
    setData((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "start_date" && value) {
        next.quarter_name = `Q${Math.ceil(Number(value.split("-")[1]) / 3)}`;
        next.year = value.split("-")[0];
      }
      // Follow the end date, unless the user picked their own evaluation date
      if (key === "end_date" && value && (!prev.evaluation_date || (prev.end_date && prev.evaluation_date === nextDay(prev.end_date)))) {
        next.evaluation_date = nextDay(value);
      }
      return next;
    });

  const errors = useMemo(() => {
    const e = {};
    const others = quarters.filter((q) => q.id !== quarter?.id);
    const year = Number(data.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) e.year = "Enter a year between 2000 and 2100";
    else if (others.some((q) => q.quarter_name === data.quarter_name && Number(q.year) === year)) e.quarter_name = `${data.quarter_name} ${year} already exists`;

    if (!data.start_date) e.start_date = "Start date is required";
    if (!data.end_date) e.end_date = "End date is required";
    else if (data.start_date && data.end_date < data.start_date) e.end_date = "End date can't be before the start date";
    else if (data.start_date) {
      const clash = others.find((q) => {
        const s = dateKey(q.start_date);
        const f = dateKey(q.end_date);
        return s && f && data.start_date <= f && data.end_date >= s;
      });
      if (clash) e.end_date = `These dates overlap with ${titleOf(clash)}`;
    }

    if (!data.evaluation_date) e.evaluation_date = "Evaluation date is required";
    else if (data.end_date && data.evaluation_date < data.end_date) e.evaluation_date = "Evaluation date can't be before the end date";
    return e;
  }, [data, quarters, quarter]);

  const requestClose = useCallback(async () => {
    if (savingRef.current || confirmingRef.current) return;
    if (!dirtyRef.current) return onClose();
    confirmingRef.current = true;
    let ok = false;
    try {
      ok = await confirmDialog("Discard your changes?");
    } finally {
      setTimeout(() => {
        confirmingRef.current = false;
      }, 0);
    }
    if (ok) onClose();
  }, [onClose]);

  const submit = async (ev) => {
    ev.preventDefault();
    if (savingRef.current) return;
    setShowErrors(true);
    const firstBad = ["quarter_name", "year", "start_date", "end_date", "evaluation_date"].find((k) => errors[k]);
    if (firstBad) {
      toast.error(errors[firstBad]);
      document.getElementById(`q-${firstBad}`)?.focus();
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const payload = { ...data, year: Number(data.year) };
      if (isEdit) {
        await quarterService.update(quarter.id, payload);
        toast.success("Quarter updated");
      } else {
        await quarterService.create(payload);
        toast.success("Quarter created");
      }
      onSaved();
    } catch (err) {
      toast.error(errMsg(err, "Failed to save quarter"));
      savingRef.current = false;
      setSaving(false);
    }
  };

  const err = (k) => (showErrors ? errors[k] : undefined);
  const field = (k) => ({
    id: `q-${k}`,
    value: data[k],
    onChange: (e) => change(k, e.target.value),
    disabled: saving,
    "aria-invalid": !!err(k),
    "aria-describedby": err(k) ? `q-${k}-error` : undefined,
    className: `block h-11 w-full min-w-0 appearance-none rounded-xl px-4 text-base sm:text-sm ${T.input} ${err(k) ? "!border-rose-500 focus:!ring-rose-500/20" : ""}`,
  });
  const label = (k, text) => (
    <label htmlFor={`q-${k}`} className={`mb-1.5 block text-sm font-semibold ${T.text}`}>
      {text} <span className="text-rose-500">*</span>
    </label>
  );
  const errorFor = (k) =>
    err(k) && (
      <p id={`q-${k}-error`} role="alert" className={`mt-1 text-xs ${T.fieldError}`}>
        {err(k)}
      </p>
    );

  return (
    <Modal
      T={T}
      title={isEdit ? "Edit Quarter" : "Create New Quarter"}
      subtitle={isEdit ? titleOf(quarter) : "Set the period and evaluation date"}
      onClose={requestClose}
      initialFocusId="q-start_date"
      returnFocusTo={trigger}
      footer={
        <div className="grid grid-cols-2 gap-3 sm:flex sm:justify-end">
          <button type="button" onClick={requestClose} disabled={saving} className={`h-11 rounded-xl px-6 text-sm font-semibold transition disabled:opacity-50 ${T.btnGhost}`}>
            Cancel
          </button>
          <button type="submit" form="quarter-form" disabled={saving || (isEdit && !dirty)} className={`flex h-11 items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold transition disabled:opacity-50 ${T.btnPrimary}`}>
            {saving && <RefreshCw className="h-4 w-4 animate-spin" />}
            {saving ? "Saving…" : isEdit ? "Update Quarter" : "Create Quarter"}
          </button>
        </div>
      }
    >
      <form id="quarter-form" onSubmit={submit} noValidate className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <div>
          {label("start_date", "Start date")}
          <input {...field("start_date")} type="date" />
          {errorFor("start_date")}
        </div>
        <div>
          {label("end_date", "End date")}
          <input {...field("end_date")} type="date" min={data.start_date || undefined} />
          {errorFor("end_date")}
        </div>
        <div>
          {label("quarter_name", "Quarter")}
          <div className="relative">
            <select {...field("quarter_name")}>
              {["Q1", "Q2", "Q3", "Q4"].map((q) => (
                <option key={q}>{q}</option>
              ))}
            </select>
            <ChevronDown className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
          </div>
          {errorFor("quarter_name")}
        </div>
        <div>
          {label("year", "Year")}
          <input {...field("year")} type="number" inputMode="numeric" onWheel={(e) => e.currentTarget.blur()} />
          {errorFor("year")}
        </div>
        <div className="sm:col-span-2">
          {label("evaluation_date", "Evaluation date")}
          <input {...field("evaluation_date")} type="date" min={data.end_date || undefined} />
          {errorFor("evaluation_date")}
          <p className={`mt-1 text-xs ${T.muted}`}>Filled in as the day after the end date. You can change it.</p>
        </div>
      </form>
    </Modal>
  );
};

/* ------------------------------------------------------------------ */
/* Preview / results modal                                             */
/* ------------------------------------------------------------------ */

const ReportModal = ({ T, data, quarter, mode, trigger, onClose }) => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const rows = useMemo(() => rowsOf(data), [data]);
  const counts = useMemo(() => {
    const c = { ALL: rows.length, UPGRADE: 0, DOWNGRADE: 0, SAME: 0 };
    rows.forEach((p) => {
      c[changeOf(p)] += 1;
    });
    return c;
  }, [rows]);
  const filtered = rows.filter(
    (p) => (filter === "ALL" || changeOf(p) === filter) && String(p.employee_name || `Emp #${p.employee_id}`).toLowerCase().includes(search.trim().toLowerCase())
  );

  const title = { results: "Evaluation Results", preview: "Evaluation Preview", details: "Quarter Details" }[mode];
  const nameOf = (p) => p.employee_name || `Emp #${p.employee_id}`;
  const tierOf = (p) => {
    const from = p.tier_at_start || p.current_tier || "—";
    return p.tier_at_end && p.tier_at_end !== from ? `${from} → ${p.tier_at_end}` : from;
  };
  const tone = (p) => (!Number.isFinite(parseFloat(p.achievement)) ? T.muted : parseFloat(p.achievement) >= 100 ? T.good : T.bad);
  const keyOf = (p) => p.id ?? p.employee_id ?? rows.indexOf(p);

  return (
    <Modal
      T={T}
      wide
      title={title}
      subtitle={`${titleOf(quarter)} · ${rows.length} employee${rows.length === 1 ? "" : "s"}`}
      onClose={onClose}
      returnFocusTo={trigger}
      footer={
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className={`h-11 w-full rounded-xl px-6 text-sm font-semibold sm:w-auto ${T.btnPrimary}`}>
            Close
          </button>
        </div>
      }
    >
      <div className="space-y-4 p-4 sm:p-6">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Filter by tier change">
          {[
            ["ALL", "All", Users],
            ["UPGRADE", "Upgrades", TrendingUp],
            ["DOWNGRADE", "Downgrades", TrendingDown],
            ["SAME", "No change", Minus],
          ].map(([id, label, Icon]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={`rounded-xl border p-3 text-left transition ${T.line} ${T.focus} ${filter === id ? "ring-2 ring-blue-500/50" : ""} ${T.soft}`}>
              <span className={`flex items-center gap-1.5 text-xs font-semibold ${T.muted}`}>
                <Icon className="h-3.5 w-3.5" /> {label}
              </span>
              <span className={`mt-1 block text-xl font-bold tabular-nums ${T.title}`}>{counts[id]}</span>
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee…" aria-label="Search employee" className={`h-11 w-full rounded-xl pl-10 pr-3 text-base sm:text-sm ${T.input}`} />
        </div>

        {filtered.length === 0 ? (
          <p className={`py-12 text-center text-sm ${T.muted}`}>No employees found</p>
        ) : (
          <>
            <ul className="space-y-3 md:hidden">
              {filtered.map((p) => (
                <li key={keyOf(p)} className={`rounded-xl border p-3.5 ${T.line}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className={`break-words text-sm font-semibold ${T.title}`}>{nameOf(p)}</p>
                      <p className={`break-words text-xs ${T.muted}`}>{tierOf(p)}</p>
                    </div>
                    <ChangePill T={T} change={changeOf(p)} />
                  </div>
                  <dl className={`mt-3 grid grid-cols-3 gap-2 rounded-lg p-2.5 text-xs ${T.soft}`}>
                    <div className="min-w-0">
                      <dt className={T.muted}>Sales</dt>
                      <dd className={`mt-0.5 break-words font-semibold tabular-nums ${T.text}`}>{fmtUsd(p.total_sales)}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className={T.muted}>Target</dt>
                      <dd className={`mt-0.5 break-words font-semibold tabular-nums ${T.text}`}>{fmtUsd(p.target)}</dd>
                    </div>
                    <div className="min-w-0 text-right">
                      <dt className={T.muted}>Achieved</dt>
                      <dd className={`mt-0.5 font-bold tabular-nums ${tone(p)}`}>{fmtPct(p.achievement)}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>

            <div className={`hidden overflow-x-auto rounded-xl border md:block ${T.line}`}>
              <table className="min-w-full">
                <thead className={T.thead}>
                  <tr>
                    {["Employee", "Tier", "Sales", "Target", "Achievement", "Change"].map((h, i) => (
                      <th key={h} scope="col" className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-wider ${i >= 2 && i <= 4 ? "text-right" : "text-left"}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
                    <tr key={keyOf(p)} className={`border-t ${T.line} ${T.rowHover}`}>
                      <td className={`px-4 py-3 text-sm font-semibold ${T.title}`}>{nameOf(p)}</td>
                      <td className={`px-4 py-3 text-sm ${T.muted}`}>{tierOf(p)}</td>
                      <td className={`px-4 py-3 text-right text-sm font-semibold tabular-nums ${T.text}`}>{fmtUsd(p.total_sales)}</td>
                      <td className={`px-4 py-3 text-right text-sm tabular-nums ${T.text}`}>{fmtUsd(p.target)}</td>
                      <td className={`px-4 py-3 text-right text-sm font-bold tabular-nums ${tone(p)}`}>{fmtPct(p.achievement)}</td>
                      <td className="px-4 py-3">
                        <ChangePill T={T} change={changeOf(p)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};

export default AdminSalesQuarters;