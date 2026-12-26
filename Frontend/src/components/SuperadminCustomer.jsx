import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Users, DollarSign, TrendingUp, RefreshCw, Search, Eye, X, Calendar,
  Mail, Phone, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  ArrowUpDown, Loader2, Clock, Briefcase, Tag, CreditCard, FileText,
  User, AlertCircle, Download, Check,
} from "lucide-react";
import { endpoints, getAuthHeaders } from "../config/api";
import { useTheme, tokens } from "../utils/theme";
import ProtectedModule from "./ProtectedModule";
import { DashboardHeader } from "./DashboardComponents";

/* ------------------------------------------------------------------ */
/* Constants & helpers                                                 */
/* ------------------------------------------------------------------ */

const PAGE_SIZE = 25;

const SORT_OPTIONS = [
  { value: "created_at", label: "Newest added" },
  { value: "client_name", label: "Name" },
  { value: "client_email", label: "Email" },
  { value: "total_projects", label: "Projects" },
  { value: "total_spent", label: "Total spent" },
  { value: "last_sale_date", label: "Last sale" },
];

const SEGMENTS = [
  { id: "all", label: "All" },
  { id: "repeat", label: "Returning" },
  { id: "new", label: "One-time" },
];

const parseDate = (value) => {
  if (!value) return null;
  if (typeof value === "string") {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00)/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  }
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDate = (value) => {
  const d = parseDate(value);
  if (!d) return "—";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

const localDateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const num = (v) => Number(v) || 0;
const projectsOf = (c) => num(c.total_projects);
const initialOf = (name) => (name || "?").trim().charAt(0).toUpperCase() || "?";
const normStatus = (status) => String(status || "").toLowerCase().trim().replace(/[\s_]+/g, "-");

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

const fetchJson = async (url, opts) => {
  const res = await fetch(url, opts);
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) {
    if (res.status === 401) throw new Error(data?.message || "Your session has expired. Please log in again.");
    if (res.status === 403) throw new Error(data?.message || "You don't have permission to view this.");
    throw new Error(data?.message || `Request failed (${res.status})`);
  }
  return data ?? {};
};

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

const pageExt = {
  light: {
    line: "border-[#DCE7F3]",
    rowDivider: "border-b border-[#E2E8F0] last:border-b-0",
    rowDividerTop: "border-t border-[#E2E8F0] first:border-t-0",
    soft: "bg-[#F5F9FE]",
    track: "bg-[#E3EDF8]",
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
    errorBox: "border-rose-200 bg-rose-50 text-rose-700",
    okBox: "border-emerald-200 bg-emerald-50 text-emerald-700",
    link: "text-[#1670C9] hover:underline",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1670C9]",
    series: {
      customers: "#1670C9",
      revenue: "#059669",
      projects: "#7c3aed",
      repeat: "#f59e0b",
      danger: "#e11d48",
    },
    status: {
      completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      "in-progress": "bg-sky-50 text-sky-700 ring-sky-600/20",
      pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
      cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
      neutral: "bg-slate-100 text-slate-600 ring-slate-500/20",
    },
    repeatBadge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    tagPurple: "bg-violet-50 text-violet-700 ring-violet-600/20",
    tagTeal: "bg-teal-50 text-teal-700 ring-teal-600/20",
    tagIndigo: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
    tagGray: "bg-slate-100 text-slate-600 ring-slate-500/20",
    sortOn: "text-[#1670C9]",
    paidText: "text-emerald-600",
    dividerColor: "#E2E8F0",
  },
  dark: {
    line: "border-white/[0.08]",
    rowDivider: "border-b border-[#242B36] last:border-b-0",
    rowDividerTop: "border-t border-[#242B36] first:border-t-0",
    soft: "bg-white/[0.03]",
    track: "bg-white/10",
    input:
      "bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20",
    thead: "bg-[#1b2029] text-slate-400",
    rowHover: "hover:bg-white/[0.04]",
    seg: "bg-white/[0.06]",
    segOn: "bg-[#11151D] text-sky-300 shadow-sm",
    segOff: "text-slate-400 hover:text-slate-100",
    btnPrimary:
      "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md shadow-blue-500/25 hover:brightness-110",
    btnGhost: "border border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/[0.08]",
    errorBox: "border-rose-400/20 bg-rose-500/10 text-rose-300",
    okBox: "border-emerald-400/20 bg-emerald-500/10 text-emerald-300",
    link: "text-sky-300 hover:underline",
    focus: "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
    series: {
      customers: "#38a3f5",
      revenue: "#199e70",
      projects: "#9085e9",
      repeat: "#c98500",
      danger: "#e0527a",
    },
    status: {
      completed: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
      "in-progress": "bg-sky-500/15 text-sky-300 ring-sky-400/20",
      pending: "bg-amber-500/15 text-amber-300 ring-amber-400/20",
      cancelled: "bg-rose-500/15 text-rose-300 ring-rose-400/20",
      neutral: "bg-white/10 text-slate-300 ring-white/10",
    },
    repeatBadge: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
    tagPurple: "bg-violet-500/15 text-violet-300 ring-violet-400/20",
    tagTeal: "bg-teal-500/15 text-teal-300 ring-teal-400/20",
    tagIndigo: "bg-indigo-500/15 text-indigo-300 ring-indigo-400/20",
    tagGray: "bg-white/10 text-slate-300 ring-white/10",
    sortOn: "text-sky-300",
    paidText: "text-emerald-300",
    dividerColor: "#242B36",
  },
};

const useT = () => {
  const { theme, isDark } = useTheme();
  return { T: { ...tokens[theme], ...pageExt[theme] }, isDark };
};

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

const Avatar = ({ name, size = "h-10 w-10", text = "text-sm" }) => (
  <span
    aria-hidden="true"
    className={`flex ${size} ${text} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 font-bold text-white shadow-sm`}
  >
    {initialOf(name)}
  </span>
);

const StatusPill = ({ status, T }) => {
  const cls = T.status[normStatus(status)] || T.status.neutral;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${cls}`}
    >
      {String(status || "unknown").replace(/[-_]/g, " ")}
    </span>
  );
};

const TagChip = ({ children, cls, icon: Icon, title }) => (
  <span
    title={title}
    className={`inline-flex max-w-[11rem] items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}
  >
    {Icon && <Icon className="h-3 w-3 shrink-0" />}
    <span className="truncate">{children}</span>
  </span>
);

const TagList = ({ items = [], cls, icon, T, max = 2 }) => {
  const unique = [...new Set(items.filter(Boolean))];
  if (!unique.length) return <span className={`text-xs ${T.faint}`}>—</span>;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {unique.slice(0, max).map((item) => (
        <TagChip key={item} cls={cls} icon={icon}>
          {item}
        </TagChip>
      ))}
      {unique.length > max && (
        <TagChip cls={T.tagGray} title={unique.slice(max).join(", ")}>
          +{unique.length - max}
        </TagChip>
      )}
    </div>
  );
};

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

const Banner = ({ kind, children, onClose, action, T }) => (
  <div
    role={kind === "error" ? "alert" : "status"}
    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${
      kind === "error" ? T.errorBox : T.okBox
    }`}
  >
    {kind === "error" ? <AlertCircle className="h-4 w-4 shrink-0" /> : <Check className="h-4 w-4 shrink-0" />}
    <span className="min-w-0 flex-1">{children}</span>
    {action}
    <button onClick={onClose} aria-label="Dismiss" className="shrink-0 hover:opacity-70">
      <X className="h-4 w-4" />
    </button>
  </div>
);

const SortHeader = ({ column, label, sortBy, sortOrder, onSort, T, className = "" }) => {
  const active = sortBy === column;
  return (
    <th
      scope="col"
      aria-sort={active ? (sortOrder === "ASC" ? "ascending" : "descending") : "none"}
      className={`px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider ${className}`}
    >
      <button
        onClick={() => onSort(column)}
        className={`flex items-center gap-1 rounded uppercase tracking-wider transition hover:opacity-80 ${T.focus} ${
          active ? T.sortOn : ""
        }`}
      >
        {label}
        {active ? (
          sortOrder === "ASC" ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-50" />
        )}
      </button>
    </th>
  );
};

const PlainTh = ({ children, className = "" }) => (
  <th scope="col" className={`px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider ${className}`}>
    {children}
  </th>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const SuperadminCustomer = () => {
  const { T } = useT();
  const dividerColor = T.dividerColor;

  const [customers, setCustomers] = useState([]);
  const [stats, setStats] = useState({
    total_customers: 0,
    total_revenue: 0,
    total_projects: 0,
    repeat_customers: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("DESC");
  const [segment, setSegment] = useState("all");
  const [page, setPage] = useState(1);

  const [showHistory, setShowHistory] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [expandedMonths, setExpandedMonths] = useState({});

  const [isSyncing, setIsSyncing] = useState(false);

  const listAbort = useRef(null);
  const historyReq = useRef(0);
  const listTopRef = useRef(null);

  const fetchCustomers = useCallback(async () => {
    listAbort.current?.abort();
    const controller = new AbortController();
    listAbort.current = controller;

    setIsFetching(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append("search", searchQuery);
      if (sortBy) params.append("sort_by", sortBy);
      if (sortOrder) params.append("sort_order", sortOrder);

      const data = await fetchJson(`${endpoints.customers.getAll}?${params.toString()}`, {
        headers: getAuthHeaders(),
        signal: controller.signal,
      });

      setCustomers(Array.isArray(data.data) ? data.data : []);
      setStats(
        data.stats || { total_customers: 0, total_revenue: 0, total_projects: 0, repeat_customers: 0 },
      );
      setLastUpdated(new Date());
    } catch (err) {
      if (err.name === "AbortError") return;
      console.error("fetchCustomers error:", err);
      setError(err.message || "Failed to fetch customers");
    } finally {
      if (listAbort.current === controller) {
        setIsFetching(false);
        setIsLoading(false);
      }
    }
  }, [searchQuery, sortBy, sortOrder]);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  useEffect(() => () => listAbort.current?.abort(), []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const openHistory = async (customerId) => {
    const reqId = ++historyReq.current;
    setShowHistory(true);
    setIsLoadingHistory(true);
    setHistoryData(null);

    try {
      const data = await fetchJson(endpoints.customers.history(customerId), {
        headers: getAuthHeaders(),
      });
      if (reqId !== historyReq.current) return;
      setHistoryData(data);
    } catch (err) {
      if (reqId !== historyReq.current) return;
      console.error("openHistory error:", err);
      setHistoryData({ error: err.message || "Failed to fetch history" });
    } finally {
      if (reqId === historyReq.current) setIsLoadingHistory(false);
    }
  };

  const closeHistory = useCallback(() => {
    historyReq.current += 1;
    setShowHistory(false);
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    setError(null);
    try {
      const data = await fetchJson(endpoints.customers.sync, {
        method: "POST",
        headers: getAuthHeaders(),
      });
      setNotice(data.message || "Customers synced from sales records.");
      await fetchCustomers();
    } catch (err) {
      console.error("Sync error:", err);
      setError(err.message || "Sync failed");
    } finally {
      setIsSyncing(false);
    }
  };

  const toggleSort = (column) => {
    setPage(1);
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "ASC" ? "DESC" : "ASC"));
    } else {
      setSortBy(column);
      setSortOrder("DESC");
    }
  };

  const goToPage = (p) => {
    setPage(p);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const segmentCounts = useMemo(() => {
    const repeat = customers.filter((c) => projectsOf(c) > 1).length;
    return { all: customers.length, repeat, new: customers.length - repeat };
  }, [customers]);

  const visibleCustomers = useMemo(() => {
    if (segment === "repeat") return customers.filter((c) => projectsOf(c) > 1);
    if (segment === "new") return customers.filter((c) => projectsOf(c) <= 1);
    return customers;
  }, [customers, segment]);

  const maxSpent = useMemo(
    () => Math.max(1, ...visibleCustomers.map((c) => num(c.total_spent))),
    [visibleCustomers],
  );

  const totalPages = Math.max(1, Math.ceil(visibleCustomers.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = visibleCustomers.slice(pageStart, pageStart + PAGE_SIZE);

  const totalCustomers = num(stats.total_customers);
  const avgRevenue = totalCustomers > 0 ? num(stats.total_revenue) / totalCustomers : 0;
  const avgProjects = totalCustomers > 0 ? num(stats.total_projects) / totalCustomers : 0;
  const repeatRate = totalCustomers > 0 ? Math.round((num(stats.repeat_customers) / totalCustomers) * 100) : 0;

  const salesByMonth = useMemo(() => {
    if (!historyData?.sales?.length) return [];
    const groups = {};
    historyData.sales.forEach((sale) => {
      const d = parseDate(sale.sale_date) || parseDate(sale.created_at);
      const key = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` : "unknown";
      const label = d ? d.toLocaleDateString("en-US", { year: "numeric", month: "long" }) : "Unknown date";
      if (!groups[key]) groups[key] = { key, label, sales: [], total: 0 };
      groups[key].sales.push({ ...sale, _ts: d ? d.getTime() : 0 });
      groups[key].total += num(sale.total_amount);
    });
    return Object.values(groups)
      .map((g) => ({ ...g, sales: g.sales.sort((a, b) => b._ts - a._ts) }))
      .sort((a, b) => b.key.localeCompare(a.key));
  }, [historyData?.sales]);

  useEffect(() => {
    setExpandedMonths(salesByMonth[0] ? { [salesByMonth[0].key]: true } : {});
  }, [salesByMonth]);

  const allExpanded = salesByMonth.length > 0 && salesByMonth.every((m) => expandedMonths[m.key]);
  const toggleAllMonths = () =>
    setExpandedMonths(allExpanded ? {} : Object.fromEntries(salesByMonth.map((m) => [m.key, true])));
  const toggleMonth = (key) => setExpandedMonths((prev) => ({ ...prev, [key]: !prev[key] }));

  const exportCSV = () =>
    downloadCSV(`customers_${localDateKey()}.csv`, [
      ["Name", "Email", "Phone", "Projects", "Categories", "Payment Methods", "Total Spent", "Last Sale"],
      ...visibleCustomers.map((c) => [
        c.client_name,
        c.client_email,
        c.client_phone || "",
        projectsOf(c),
        (c.categories || []).join("; "),
        (c.payment_methods || []).join("; "),
        num(c.total_spent),
        c.last_sale_date ? formatDate(c.last_sale_date) : "",
      ]),
    ]);

  const SpendCell = ({ c }) => {
    const spent = num(c.total_spent);
    return (
      <div className="min-w-[110px]">
        <p className={`text-sm font-semibold tabular-nums ${T.title}`}>{formatCurrency(spent)}</p>
        <div className={`mt-1.5 h-1 overflow-hidden rounded-full ${T.track}`} aria-hidden="true">
          <div
            className="h-full rounded-full"
            style={{ width: `${Math.max(2, (spent / maxSpent) * 100)}%`, background: T.series.revenue }}
          />
        </div>
      </div>
    );
  };

  return (
    <ProtectedModule
      moduleName="admin_customers"
      title="Customer Management"
      description="Sensitive Customers information. Access requires security verification."
    >
      <div className={`min-h-screen ${T.page}`}>
        {/* Header — same DashboardHeader used in SuperAdminDashboard */}
        <DashboardHeader
          title="Customer Management"
          subtitle={`All clients from your sales records, automatically synced${lastUpdated ? ` • Updated ${lastUpdated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : ""}`}
        />

        <div className="mx-auto space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* Action toolbar */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              onClick={fetchCustomers}
              disabled={isFetching}
              aria-label="Refresh list"
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${T.btnGhost} ${T.focus}`}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching && !isSyncing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={exportCSV}
              disabled={visibleCustomers.length === 0}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${T.btnGhost} ${T.focus}`}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
            <button
              onClick={handleSync}
              disabled={isSyncing}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${T.btnPrimary} ${T.focus}`}
            >
              <RefreshCw className={`h-4 w-4 ${isSyncing ? "animate-spin" : ""}`} />
              {isSyncing ? "Syncing..." : "Sync from Sales"}
            </button>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
            <KpiTile T={T} icon={Users} color={T.series.customers} label="Total Customers"
              value={totalCustomers.toLocaleString()} hint={`${num(stats.repeat_customers)} returning`} />
            <KpiTile T={T} icon={DollarSign} color={T.series.revenue} label="Total Revenue"
              value={formatCurrency(stats.total_revenue)} hint={`${formatCurrency(avgRevenue)} per customer`} />
            <KpiTile T={T} icon={Briefcase} color={T.series.projects} label="Total Projects"
              value={num(stats.total_projects).toLocaleString()} hint={`${avgProjects.toFixed(1)} per customer`} />
            <KpiTile T={T} icon={TrendingUp} color={T.series.repeat} label="Repeat Customers"
              value={num(stats.repeat_customers).toLocaleString()} hint={`${repeatRate}% of customers`} />
          </div>

          {/* Toolbar */}
          <section ref={listTopRef} className={`scroll-mt-4 rounded-2xl p-4 sm:p-5 ${T.card}`}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search className={`pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
                <input
                  type="text"
                  role="searchbox"
                  aria-label="Search customers"
                  placeholder="Search by name, email or phone..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className={`w-full rounded-xl py-2.5 pl-10 pr-10 text-sm font-medium ${T.input}`}
                />
                {searchInput && (
                  <button
                    onClick={() => { setSearchInput(""); setSearchQuery(""); setPage(1); }}
                    aria-label="Clear search"
                    className={`absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-70 ${T.muted}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="cust-sort" className={`text-xs font-semibold uppercase tracking-wider ${T.muted}`}>
                  Sort
                </label>
                <select
                  id="cust-sort"
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                  className={`rounded-xl px-3 py-2.5 text-sm font-medium ${T.input}`}
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <button
                  onClick={() => { setSortOrder((p) => (p === "ASC" ? "DESC" : "ASC")); setPage(1); }}
                  aria-label={`Sort order: ${sortOrder === "ASC" ? "ascending" : "descending"}. Click to reverse`}
                  className={`flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${T.btnGhost} ${T.focus}`}
                >
                  {sortOrder === "ASC" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  {sortOrder === "ASC" ? "Asc" : "Desc"}
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className={`inline-flex rounded-xl p-1 ${T.seg}`} role="tablist" aria-label="Customer segment">
                {SEGMENTS.map((s) => (
                  <button
                    key={s.id}
                    role="tab"
                    aria-selected={segment === s.id}
                    onClick={() => { setSegment(s.id); setPage(1); }}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition ${T.focus} ${
                      segment === s.id ? T.segOn : T.segOff
                    }`}
                  >
                    {s.label}
                    <span className={`rounded-full px-1.5 text-xs font-bold tabular-nums ${T.runningChip}`}>
                      {segmentCounts[s.id]}
                    </span>
                  </button>
                ))}
              </div>

              <span className={`flex items-center gap-2 text-sm ${T.muted}`} aria-live="polite">
                {isFetching && !isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Showing {visibleCustomers.length} customer{visibleCustomers.length !== 1 ? "s" : ""}
                {searchQuery && ` matching "${searchQuery}"`}
              </span>
            </div>
          </section>

          {notice && <Banner kind="ok" T={T} onClose={() => setNotice(null)}>{notice}</Banner>}
          {error && (
            <Banner
              kind="error"
              T={T}
              onClose={() => setError(null)}
              action={
                <button onClick={fetchCustomers} className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold underline-offset-2 hover:underline">
                  Retry
                </button>
              }
            >
              {error}
            </Banner>
          )}

          {/* List */}
          {isLoading ? (
            <div className={`flex items-center justify-center gap-3 rounded-2xl py-20 ${T.card}`} role="status">
              <Loader2 className={`h-7 w-7 animate-spin ${T.tones.blue}`} />
              <span className={T.muted}>Loading customers...</span>
            </div>
          ) : visibleCustomers.length === 0 ? (
            <div className={`rounded-2xl px-6 py-16 text-center ${T.card}`}>
              <span className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full ${T.soft}`}>
                <Users className={`h-8 w-8 ${T.faint}`} />
              </span>
              <h3 className={`mb-1 text-lg font-semibold ${T.title}`}>
                {error && customers.length === 0 ? "Couldn't load customers" : "No customers found"}
              </h3>
              <p className={`mx-auto mb-5 max-w-sm text-sm ${T.muted}`}>
                {error && customers.length === 0
                  ? "Something went wrong while loading. Please try again."
                  : searchQuery || segment !== "all"
                    ? "Try adjusting your search or segment filter."
                    : "Customers will appear here automatically when sales are created."}
              </p>
              {error && customers.length === 0 ? (
                <button onClick={fetchCustomers} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${T.btnPrimary}`}>
                  <RefreshCw className="h-4 w-4" /> Try again
                </button>
              ) : searchQuery || segment !== "all" ? (
                <button
                  onClick={() => { setSearchInput(""); setSearchQuery(""); setSegment("all"); setPage(1); }}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${T.btnGhost}`}
                >
                  <X className="h-4 w-4" /> Clear filters
                </button>
              ) : (
                <button onClick={handleSync} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${T.btnPrimary}`}>
                  <RefreshCw className="h-4 w-4" /> Sync from Sales
                </button>
              )}
            </div>
          ) : (
            <div className={`space-y-3 transition-opacity ${isFetching ? "opacity-60" : "opacity-100"}`}>
              {/* Phones: cards */}
              <div className="space-y-3 md:hidden">
                {pageItems.map((c) => (
                  <div key={c.id} className={`rounded-2xl p-4 ${T.card}`}>
                    <div className="flex items-center gap-3">
                      <Avatar name={c.client_name} />
                      <div className="min-w-0 flex-1">
                        <p className={`truncate font-semibold ${T.title}`}>{c.client_name}</p>
                        <p className={`text-xs ${T.muted}`}>ID {c.id}</p>
                      </div>
                      <p className={`shrink-0 text-lg font-bold tabular-nums ${T.title}`}>
                        {formatCurrency(c.total_spent)}
                      </p>
                    </div>

                    <div className={`mt-3 space-y-1.5 text-sm ${T.text}`}>
                      {c.client_email && (
                        <p className="flex items-center gap-2 truncate">
                          <Mail className={`h-4 w-4 shrink-0 ${T.muted}`} />
                          <a href={`mailto:${c.client_email}`} className={`truncate ${T.link}`}>{c.client_email}</a>
                        </p>
                      )}
                      {c.client_phone && (
                        <p className="flex items-center gap-2">
                          <Phone className={`h-4 w-4 shrink-0 ${T.muted}`} />
                          <a href={`tel:${c.client_phone}`} className={T.link}>{c.client_phone}</a>
                        </p>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <TagChip cls={projectsOf(c) > 1 ? T.repeatBadge : T.tagGray} icon={Briefcase}>
                        {projectsOf(c)} project{projectsOf(c) !== 1 ? "s" : ""}
                      </TagChip>
                      <TagList items={c.categories || []} cls={T.tagPurple} icon={Tag} T={T} />
                      <TagList items={c.payment_methods || []} cls={T.tagTeal} icon={CreditCard} T={T} />
                    </div>

                    <div
                      className="mt-3 flex items-center justify-between gap-3 pt-3"
                      style={{ borderTop: `1px solid ${dividerColor}` }}
                    >
                      <span className={`flex items-center gap-1.5 text-xs ${T.muted}`}>
                        <Clock className="h-3.5 w-3.5" /> Last sale {formatDate(c.last_sale_date)}
                      </span>
                      <button
                        onClick={() => openHistory(c.id)}
                        className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${T.btnGhost} ${T.focus}`}
                      >
                        <Eye className="h-4 w-4" style={{ color: T.series.customers }} />
                        History
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Tablet / desktop: table */}
              <div className={`hidden overflow-hidden rounded-2xl md:block ${T.card}`}>
                <div className="overflow-x-auto">
                  <table className="min-w-full">
                    <caption className="sr-only">Customers</caption>
                    <thead className={T.thead}>
                      <tr>
                        <SortHeader T={T} column="client_name" label="Customer" sortBy={sortBy} sortOrder={sortOrder} onSort={toggleSort} />
                        <SortHeader T={T} column="client_email" label="Contact" sortBy={sortBy} sortOrder={sortOrder} onSort={toggleSort} />
                        <SortHeader T={T} column="total_projects" label="Projects" sortBy={sortBy} sortOrder={sortOrder} onSort={toggleSort} />
                        <PlainTh className="hidden lg:table-cell">Categories</PlainTh>
                        <PlainTh className="hidden xl:table-cell">Payment Method</PlainTh>
                        <SortHeader T={T} column="total_spent" label="Total Spent" sortBy={sortBy} sortOrder={sortOrder} onSort={toggleSort} />
                        <SortHeader T={T} column="last_sale_date" label="Last Sale" sortBy={sortBy} sortOrder={sortOrder} onSort={toggleSort} />
                        <PlainTh className="text-center">Actions</PlainTh>
                      </tr>
                    </thead>
                    <tbody>
                      {pageItems.map((c, idx) => (
                        <tr
                          key={c.id}
                          className={`transition-colors ${T.rowHover}`}
                          style={{
                            borderBottom:
                              idx === pageItems.length - 1
                                ? "none"
                                : `1px solid ${dividerColor}`,
                          }}
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <Avatar name={c.client_name} />
                              <div className="min-w-0">
                                <p className={`max-w-[200px] truncate text-sm font-semibold ${T.title}`}>{c.client_name}</p>
                                <p className={`text-xs ${T.muted}`}>ID {c.id}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className={`space-y-1 text-sm ${T.text}`}>
                              <p className="flex items-center gap-1.5">
                                <Mail className={`h-3.5 w-3.5 shrink-0 ${T.muted}`} />
                                {c.client_email ? (
                                  <a href={`mailto:${c.client_email}`} className={`max-w-[200px] truncate ${T.link}`}>
                                    {c.client_email}
                                  </a>
                                ) : (
                                  "—"
                                )}
                              </p>
                              <p className="flex items-center gap-1.5">
                                <Phone className={`h-3.5 w-3.5 shrink-0 ${T.muted}`} />
                                {c.client_phone ? (
                                  <a href={`tel:${c.client_phone}`} className={T.link}>{c.client_phone}</a>
                                ) : (
                                  "—"
                                )}
                              </p>
                            </div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`text-sm font-semibold tabular-nums ${T.title}`}>{projectsOf(c)}</span>
                            {projectsOf(c) > 1 && (
                              <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${T.repeatBadge}`}>
                                Repeat
                              </span>
                            )}
                          </td>
                          <td className="hidden px-5 py-3.5 lg:table-cell">
                            <TagList items={c.categories || []} cls={T.tagPurple} icon={Tag} T={T} />
                          </td>
                          <td className="hidden px-5 py-3.5 xl:table-cell">
                            <TagList items={c.payment_methods || []} cls={T.tagTeal} icon={CreditCard} T={T} />
                          </td>
                          <td className="px-5 py-3.5">
                            <SpendCell c={c} />
                          </td>
                          <td className={`px-5 py-3.5 text-sm ${T.text}`}>
                            <span className="flex items-center gap-1.5 whitespace-nowrap">
                              <Clock className={`h-3.5 w-3.5 ${T.muted}`} />
                              {formatDate(c.last_sale_date)}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <button
                              onClick={() => openHistory(c.id)}
                              title="View full client history"
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${T.btnGhost} ${T.focus}`}
                            >
                              <Eye className="h-3.5 w-3.5" style={{ color: T.series.customers }} />
                              History
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pagination */}
              {visibleCustomers.length > PAGE_SIZE && (
                <nav
                  aria-label="Pagination"
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 sm:px-5 ${T.card}`}
                >
                  <p className={`text-sm tabular-nums ${T.muted}`}>
                    {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, visibleCustomers.length)} of {visibleCustomers.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => goToPage(currentPage - 1)}
                      disabled={currentPage === 1}
                      aria-label="Previous page"
                      className={`rounded-lg p-2 transition disabled:opacity-40 ${T.btnGhost} ${T.focus}`}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className={`px-2 text-sm font-medium tabular-nums ${T.text}`}>
                      Page {currentPage} of {totalPages}
                    </span>
                    <button
                      onClick={() => goToPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                      aria-label="Next page"
                      className={`rounded-lg p-2 transition disabled:opacity-40 ${T.btnGhost} ${T.focus}`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </nav>
              )}
            </div>
          )}
        </div>

        {showHistory && (
          <HistoryModal
            T={T}
            dividerColor={dividerColor}
            loading={isLoadingHistory}
            data={historyData}
            months={salesByMonth}
            expandedMonths={expandedMonths}
            allExpanded={allExpanded}
            onToggleMonth={toggleMonth}
            onToggleAll={toggleAllMonths}
            onClose={closeHistory}
          />
        )}
      </div>
    </ProtectedModule>
  );
};

/* ------------------------------------------------------------------ */
/* History modal                                                       */
/* ------------------------------------------------------------------ */

const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])';

const HistoryModal = ({
  T, dividerColor, loading, data, months, expandedMonths, allExpanded,
  onToggleMonth, onToggleAll, onClose,
}) => {
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);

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

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    closeBtnRef.current?.focus();
    return () => previouslyFocused?.focus?.();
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

  const customer = data?.customer;
  const summary = data?.summary || {};
  const sales = data?.sales || [];

  const sumSales = (key) => sales.reduce((s, x) => s + num(x[key]), 0);
  const totalSales = summary.total_sales ?? sales.length;
  const totalSpent = summary.total_spent ?? sumSales("total_amount");
  const totalUpfront = summary.total_upfront ?? sumSales("upfront_payment");
  const totalRemaining = summary.total_remaining ?? Math.max(num(totalSpent) - num(totalUpfront), 0);
  const collectedPct = num(totalSpent) > 0 ? Math.min(100, Math.round((num(totalUpfront) / num(totalSpent)) * 100)) : 0;

  const summaryTiles = [
    { label: "Total Sales", value: num(totalSales).toLocaleString(), color: T.series.customers },
    { label: "Total Spent", value: formatCurrency(totalSpent), color: T.series.revenue },
    { label: "Paid Amount", value: formatCurrency(totalUpfront), color: T.series.repeat },
    { label: "Remaining", value: formatCurrency(totalRemaining), color: T.series.danger },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Client history"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={trapFocus}
        className={`flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl shadow-2xl sm:rounded-3xl ${T.card}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 bg-gradient-to-r from-blue-600 to-cyan-600 px-5 py-4 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {customer && <Avatar name={customer.client_name} size="h-11 w-11" text="text-lg" />}
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">
                {loading ? "Loading..." : customer?.client_name || "Client History"}
              </h2>
              {customer?.client_email && <p className="truncate text-sm text-blue-100">{customer.client_email}</p>}
            </div>
          </div>
          <button
            ref={closeBtnRef}
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-2 transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16" role="status">
              <Loader2 className={`h-7 w-7 animate-spin ${T.tones.blue}`} />
              <span className={T.muted}>Loading client history...</span>
            </div>
          ) : data?.error ? (
            <div className="py-16 text-center" style={{ color: T.series.danger }} role="alert">
              <AlertCircle className="mx-auto mb-3 h-10 w-10" />
              <p className="text-sm font-medium">{data.error}</p>
            </div>
          ) : data ? (
            <div className="space-y-6">
              <div>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {summaryTiles.map((t) => (
                    <div key={t.label} className={`rounded-2xl border p-4 ${T.line}`}>
                      <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: t.color }}>
                        {t.label}
                      </p>
                      <p className={`mt-1 truncate text-xl font-bold tabular-nums ${T.title}`}>{t.value}</p>
                    </div>
                  ))}
                </div>
                {num(totalSpent) > 0 && (
                  <div className="mt-3">
                    <div className={`mb-1.5 flex items-center justify-between text-xs ${T.muted}`}>
                      <span>Payment collected</span>
                      <span className="font-semibold tabular-nums">{collectedPct}%</span>
                    </div>
                    <div className={`h-2 overflow-hidden rounded-full ${T.track}`}>
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${collectedPct}%`, background: T.series.revenue }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <section className={`rounded-2xl p-4 sm:p-5 ${T.soft}`}>
                <h3 className={`mb-3 flex items-center gap-2 text-sm font-semibold ${T.title}`}>
                  <User className="h-4 w-4" /> Client Details
                </h3>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                  <div>
                    <dt className={T.muted}>Phone</dt>
                    <dd className={`font-medium ${T.title}`}>
                      {customer?.client_phone ? (
                        <a href={`tel:${customer.client_phone}`} className={T.link}>{customer.client_phone}</a>
                      ) : "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className={T.muted}>First sale</dt>
                    <dd className={`font-medium ${T.title}`}>{formatDate(customer?.first_sale_date)}</dd>
                  </div>
                  <div>
                    <dt className={T.muted}>Last sale</dt>
                    <dd className={`font-medium ${T.title}`}>{formatDate(customer?.last_sale_date)}</dd>
                  </div>
                </dl>

                {(summary.categories?.length > 0 || summary.merchants?.length > 0) && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {[...new Set(summary.categories || [])].map((cat) => (
                      <TagChip key={`c-${cat}`} cls={T.tagPurple}>{cat}</TagChip>
                    ))}
                    {[...new Set(summary.merchants || [])].map((m) => (
                      <TagChip key={`m-${m}`} cls={T.tagTeal}>{m}</TagChip>
                    ))}
                  </div>
                )}
                {summary.agents?.length > 0 && (
                  <p className={`mt-3 text-xs ${T.muted}`}>Agents worked with: {summary.agents.join(", ")}</p>
                )}
              </section>

              {summary.status_breakdown && Object.keys(summary.status_breakdown).length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {Object.entries(summary.status_breakdown).map(([status, count]) => (
                    <span
                      key={status}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                        T.status[normStatus(status)] || T.status.neutral
                      }`}
                    >
                      {String(status).replace(/[-_]/g, " ")}: {count}
                    </span>
                  ))}
                </div>
              )}

              <section>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className={`flex items-center gap-2 text-sm font-semibold ${T.title}`}>
                    <FileText className="h-4 w-4" /> Sales History ({sales.length})
                  </h3>
                  {months.length > 1 && (
                    <button onClick={onToggleAll} className={`rounded text-xs font-semibold ${T.link} ${T.focus}`}>
                      {allExpanded ? "Collapse all" : "Expand all"}
                    </button>
                  )}
                </div>

                {months.length > 0 ? (
                  <div className="space-y-2">
                    {months.map((month) => {
                      const open = !!expandedMonths[month.key];
                      return (
                        <div key={month.key} className={`overflow-hidden rounded-2xl border ${T.line}`}>
                          <button
                            onClick={() => onToggleMonth(month.key)}
                            aria-expanded={open}
                            className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${T.soft} ${T.rowHover} ${T.focus}`}
                          >
                            <span className="flex min-w-0 flex-wrap items-center gap-2">
                              {open ? (
                                <ChevronUp className={`h-4 w-4 ${T.muted}`} />
                              ) : (
                                <ChevronDown className={`h-4 w-4 ${T.muted}`} />
                              )}
                              <span className={`text-sm font-semibold ${T.title}`}>{month.label}</span>
                              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${T.runningChip}`}>
                                {month.sales.length} sale{month.sales.length !== 1 ? "s" : ""}
                              </span>
                            </span>
                            <span className={`shrink-0 text-sm font-semibold tabular-nums ${T.text}`}>
                              {formatCurrency(month.total)}
                            </span>
                          </button>

                          {open && (
                            <ul>
                              {month.sales.map((sale, i) => (
                                <li
                                  key={sale.id ?? `${month.key}-${i}`}
                                  className="px-4 py-3.5"
                                  style={{
                                    borderTop:
                                      i === 0
                                        ? "none"
                                        : `1px solid ${dividerColor}`,
                                  }}
                                >
                                  <div className="flex items-start justify-between gap-4">
                                    <div className="min-w-0 flex-1">
                                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                                        {sale.id != null && <span className={`font-mono text-xs ${T.muted}`}>#{sale.id}</span>}
                                        <StatusPill T={T} status={sale.status} />
                                        {sale.category_name && <TagChip cls={T.tagIndigo}>{sale.category_name}</TagChip>}
                                        {sale.merchant && <TagChip cls={T.tagGray}>{sale.merchant}</TagChip>}
                                      </div>
                                      {sale.project_description && (
                                        <p className={`mb-2 line-clamp-2 text-sm ${T.text}`}>{sale.project_description}</p>
                                      )}
                                      <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${T.muted}`}>
                                        <span className="flex items-center gap-1">
                                          <Calendar className="h-3 w-3" /> {formatDate(sale.sale_date || sale.created_at)}
                                        </span>
                                        {sale.employee_name && (
                                          <span className="flex items-center gap-1">
                                            <User className="h-3 w-3" /> {sale.employee_name}
                                          </span>
                                        )}
                                        {sale.payment_method && (
                                          <span className="flex items-center gap-1">
                                            <CreditCard className="h-3 w-3" /> {sale.payment_method}
                                          </span>
                                        )}
                                      </div>
                                      {sale.notes && <p className={`mt-1.5 text-xs italic ${T.faint}`}>Note: {sale.notes}</p>}
                                    </div>
                                    <div className="shrink-0 text-right tabular-nums">
                                      <p className={`text-sm font-bold ${T.title}`}>{formatCurrency(sale.total_amount)}</p>
                                      <p className={`text-xs ${T.paidText}`}>Paid: {formatCurrency(sale.upfront_payment)}</p>
                                    </div>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className={`py-8 text-center text-sm ${T.faint}`}>No sales records found</p>
                )}
              </section>
            </div>
          ) : null}
        </div>

        <div className={`flex shrink-0 justify-end border-t px-5 py-3 sm:px-6 ${T.line} ${T.soft}`}>
          <button onClick={onClose} className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition ${T.btnGhost} ${T.focus}`}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default SuperadminCustomer;