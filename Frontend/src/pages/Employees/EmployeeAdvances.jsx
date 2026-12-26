import React, { useState, useEffect, useCallback } from "react";
import EmployeeSidebar from "../../components/EmployeeSidebar";
import { DashboardHeader } from "../../components/DashboardComponents";
import {
  Banknote,
  RefreshCw,
  Eye,
  X,
  Calendar,
  Loader2,
  AlertCircle,
  Sun,
  Moon,
  Menu,
  Wallet,
  CheckCircle2,
  Layers,
} from "lucide-react";
import { config } from "../../config/api";
import { useTheme, tokens } from "../../utils/theme";

const API_BASE = `${config.FULL_API_URL}/advances`;

const getToken = () =>
  localStorage.getItem("token") || localStorage.getItem("authToken") || "";

const apiFetch = async (url) => {
  const r = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
  });
  const text = await r.text();
  if (!text.trim()) return { success: false, message: `Empty response (${r.status})` };
  try {
    return JSON.parse(text);
  } catch {
    return { success: false, message: `Server error (${r.status})` };
  }
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    minimumFractionDigits: 0,
  })
    .format(amount || 0)
    .replace("PKR", "Rs.");

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const TYPE_LABELS = {
  advance: "Advance",
  short_term_loan: "Short-Term Loan",
  long_term_loan: "Long-Term Loan",
};

/* Badge colours work in both themes via Tailwind `dark:` (html.dark is set by theme.js) */
const TYPE_COLORS = {
  advance: "bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  short_term_loan: "bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  long_term_loan: "bg-violet-100 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
};
const STATUS_COLORS = {
  active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  completed: "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300",
  cancelled: "bg-rose-100 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  on_hold: "bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  pending_approval: "bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
};
const STATUS_LABELS = {
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
  on_hold: "On Hold",
  pending_approval: "Pending Approval",
};
const INSTALLMENT_COLORS = {
  deducted: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  skipped: "bg-slate-100 text-slate-500 dark:bg-white/[0.07] dark:text-slate-400",
  pending: "bg-amber-100 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
};
const MONTH_NAMES = [
  "",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "on_hold", label: "On Hold" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "pending_approval", label: "Pending" },
];

const ThemeToggle = ({ t, isDark, toggle }) => (
  <button
    onClick={toggle}
    aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
    title={isDark ? "Light mode" : "Dark mode"}
    className={`p-2.5 rounded-xl ${t.iconBtn}`}
  >
    {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
  </button>
);

const ViewModal = ({ advance, onClose, t, isDark }) => {
  if (!advance) return null;
  const progress =
    advance.amount > 0
      ? Math.round((Number(advance.total_repaid || 0) / Number(advance.amount)) * 100)
      : 0;

  const divider = isDark ? "divide-white/[0.06] border-white/[0.08]" : "divide-[#E6EEF7] border-[#DCE7F3]";
  const subtle = isDark ? "bg-white/[0.03] border border-white/[0.06]" : "bg-[#F5F9FE] border border-[#E0EAF5]";

  const barColor =
    advance.status === "completed"
      ? "bg-emerald-500"
      : advance.status === "cancelled"
        ? "bg-rose-400"
        : advance.status === "on_hold"
          ? "bg-amber-400"
          : isDark
            ? "bg-sky-400"
            : "bg-[#1670C9]";

  const Stat = ({ label, value, tone }) => (
    <div className={`p-3 rounded-xl ${subtle}`}>
      <p className={`text-xs ${t.faint}`}>{label}</p>
      <p className={`text-lg font-bold tabular-nums ${tone || (isDark ? "text-slate-50" : "text-[#10243C]")}`}>
        {value}
      </p>
    </div>
  );

  const Field = ({ label, children }) => (
    <div>
      <p className={`text-xs mb-1 ${t.faint}`}>{label}</p>
      {children}
    </div>
  );

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${t.card} rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div
          className={`${t.hero.wrap} px-6 py-5 rounded-t-2xl flex items-center justify-between sticky top-0 z-10`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/15 rounded-lg">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold">
                {TYPE_LABELS[advance.type] || "Advance / Loan"}
              </h2>
              <p className={`${t.hero.sub} text-sm`}>View only — repayment details</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat label="Total Amount" value={formatCurrency(advance.amount)} />
            <Stat
              label="Monthly Deduction"
              value={formatCurrency(advance.monthly_deduction)}
              tone={t.tones.blue}
            />
            <Stat label="Repaid" value={formatCurrency(advance.total_repaid)} tone={t.tones.emerald} />
            <Stat
              label="Remaining"
              value={formatCurrency(advance.remaining_balance)}
              tone={t.tones.amber}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className={`text-sm font-medium ${t.muted}`}>Repayment Progress</span>
              <span className={`text-sm font-bold tabular-nums ${t.tones.blue}`}>{progress}%</span>
            </div>
            <div className={`h-3 rounded-full overflow-hidden ${t.track}`}>
              <div
                className={`h-full rounded-full transition-all ${barColor}`}
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
          </div>

          <div className={`grid grid-cols-2 gap-4 p-4 rounded-xl ${subtle}`}>
            <Field label="Status">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[advance.status]}`}
              >
                {STATUS_LABELS[advance.status] || advance.status}
              </span>
            </Field>
            <Field label="Type">
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-semibold ${TYPE_COLORS[advance.type]}`}
              >
                {TYPE_LABELS[advance.type]}
              </span>
            </Field>
            <Field label="Disbursement Date">
              <p className={`font-semibold text-sm ${t.text}`}>
                {formatDate(advance.disbursement_date || advance.start_date)}
              </p>
            </Field>
            <Field label="1st Deduction Date">
              <p className={`font-semibold text-sm ${t.text}`}>
                {formatDate(advance.repayment_start_date || advance.start_date)}
              </p>
            </Field>
            <Field label="End Date">
              <p className={`font-semibold text-sm ${t.text}`}>{formatDate(advance.end_date)}</p>
            </Field>
            <Field label="Repayment Period">
              <p className={`font-semibold text-sm ${t.text}`}>{advance.repayment_months} months</p>
            </Field>
          </div>

          {advance.reason && (
            <div className={`p-4 rounded-xl border ${t.banner}`}>
              <p className="text-xs font-semibold mb-1 opacity-80">Reason</p>
              <p className="text-sm">{advance.reason}</p>
            </div>
          )}

          {advance.installments?.length > 0 && (
            <div>
              <h3 className={`mb-3 flex items-center gap-2 ${t.title}`}>
                <Calendar className={`h-4 w-4 ${t.tones.blue}`} />
                Installment Schedule ({advance.installments.length} months)
              </h3>
              <div className={`border rounded-xl overflow-hidden ${divider.split(" ")[1]} ${divider.split(" ")[2]}`}>
                <table className="w-full">
                  <thead className={isDark ? "bg-white/[0.04]" : "bg-[#F1F6FC]"}>
                    <tr>
                      {["#", "Month", "Amount", "Status"].map((h) => (
                        <th
                          key={h}
                          className={`px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wide ${t.muted}`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${divider.split(" ")[0]}`}>
                    {advance.installments.map((inst) => (
                      <tr
                        key={inst.id}
                        className={`transition-colors ${
                          isDark ? "hover:bg-white/[0.03]" : "hover:bg-[#F7FBFF]"
                        } ${inst.status === "deducted" ? (isDark ? "bg-emerald-400/[0.04]" : "bg-emerald-50/60") : ""} ${
                          inst.status === "skipped" ? "opacity-50" : ""
                        }`}
                      >
                        <td className={`px-4 py-3 text-sm ${t.muted}`}>{inst.installment_no}</td>
                        <td className={`px-4 py-3 text-sm font-medium ${t.text}`}>
                          {MONTH_NAMES[inst.month]} {inst.year}
                        </td>
                        <td className={`px-4 py-3 text-sm font-semibold tabular-nums ${t.text}`}>
                          {formatCurrency(inst.amount)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${
                              INSTALLMENT_COLORS[inst.status] || INSTALLMENT_COLORS.pending
                            }`}
                          >
                            {inst.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className={`flex justify-end pt-3 border-t ${isDark ? "border-white/[0.08]" : "border-[#E6EEF7]"}`}>
            <button onClick={onClose} className={`px-6 py-2 rounded-lg text-sm font-semibold ${t.iconBtn}`}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const EmployeeAdvances = () => {
  const { theme, isDark, toggle } = useTheme();
  const t = tokens[theme];

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("advances");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [advances, setAdvances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchAdvances = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch(`${API_BASE}/mine`);
      if (data.success) setAdvances(data.data || []);
      else setError(data.message || "Failed to load advances");
    } catch (err) {
      setError(err.message || "Failed to load advances");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAdvances();
  }, [fetchAdvances]);

  const openView = async (adv) => {
    const data = await apiFetch(`${API_BASE}/${adv.id}`);
    if (data.success) setSelected(data.data);
    else setError(data.message || "Failed to load details");
  };

  const filtered = advances.filter(
    (a) => statusFilter === "all" || a.status === statusFilter,
  );

  const activeBalance = advances
    .filter((a) => a.status === "active" || a.status === "on_hold")
    .reduce((sum, a) => sum + (parseFloat(a.remaining_balance) || 0), 0);

  const activeCount = advances.filter((a) => a.status === "active").length;
  const completedCount = advances.filter((a) => a.status === "completed").length;

  const rowDivider = isDark ? "divide-white/[0.06]" : "divide-[#E6EEF7]";
  const sectionBorder = isDark ? "border-white/[0.08]" : "border-[#E6EEF7]";

  const StatCard = ({ icon: Icon, label, value, tone }) => (
    <div className={`${t.card} rounded-2xl p-5`}>
      <div className="flex items-center justify-between">
        <p className={`text-xs font-semibold uppercase tracking-wide ${t.faint}`}>{label}</p>
        <Icon className={`h-4 w-4 ${tone}`} />
      </div>
      <p className={`text-2xl font-bold mt-2 tabular-nums ${tone}`}>{value}</p>
    </div>
  );

  return (
    <div className={`flex h-screen ${t.page}`}>
      <EmployeeSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader
          title="My Advances & Loans"
          subtitle="View your advance and loan repayment status"
        />

        <header className={`lg:hidden p-4 ${t.topbar}`}>
          <div className="flex items-center justify-between">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Open menu"
              className={`p-2 rounded-lg ${t.iconBtn}`}
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className={`text-lg ${t.title}`}>Advances & Loans</h1>
            <ThemeToggle t={t} isDark={isDark} toggle={toggle} />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
          {/* Hero */}
          <section className={`relative overflow-hidden rounded-2xl p-6 md:p-7 ${t.hero.wrap}`}>
            <div className={`pointer-events-none absolute -top-16 -right-10 h-56 w-56 rounded-full ${t.hero.glowA}`} />
            <div className={`pointer-events-none absolute -bottom-20 left-10 h-48 w-48 rounded-full ${t.hero.glowB}`} />
            <div className="relative flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${t.hero.pill}`}>
                  <Wallet className="h-3.5 w-3.5" /> Outstanding balance
                </span>
                {loading ? (
                  <div className={`mt-3 h-10 w-56 rounded-lg ${t.hero.skeleton}`} />
                ) : (
                  <p className="mt-3 text-3xl md:text-4xl font-extrabold tracking-tight tabular-nums">
                    {formatCurrency(activeBalance)}
                  </p>
                )}
                <p className={`mt-1 text-sm ${t.hero.sub}`}>
                  Across {activeCount} active {activeCount === 1 ? "record" : "records"}
                </p>
              </div>
              <div className="hidden lg:block">
                <ThemeToggle t={t} isDark={isDark} toggle={toggle} />
              </div>
            </div>
          </section>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard icon={Layers} label="Total Records" value={advances.length} tone={t.tones.blue} />
            <StatCard icon={Banknote} label="Active Loans" value={activeCount} tone={t.tones.emerald} />
            <StatCard icon={CheckCircle2} label="Completed" value={completedCount} tone={t.tones.amber} />
          </div>

          {/* List */}
          <div className={`${t.card} rounded-2xl overflow-hidden`}>
            <div className={`px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3 ${sectionBorder}`}>
              <div className="flex items-center gap-2">
                <Banknote className={`h-5 w-5 ${t.tones.blue}`} />
                <h2 className={t.title}>Your Advances & Loans</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className={`flex flex-wrap rounded-xl ${t.seg}`} role="tablist">
                  {FILTERS.map((f) => (
                    <button
                      key={f.value}
                      role="tab"
                      aria-selected={statusFilter === f.value}
                      onClick={() => setStatusFilter(f.value)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        statusFilter === f.value ? t.segOn : t.segOff
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={fetchAdvances}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold ${t.iconBtn}`}
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
                </button>
              </div>
            </div>

            {error && (
              <div
                className={`mx-5 mt-4 flex items-center gap-2 p-3 rounded-xl text-sm border ${
                  isDark
                    ? "bg-rose-400/10 border-rose-400/20 text-rose-300"
                    : "bg-[#FFF1F3] border-[#FBCBD3] text-[#D11F45]"
                }`}
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {loading ? (
              <div className={`flex items-center justify-center py-16 gap-2 ${t.muted}`}>
                <Loader2 className="h-5 w-5 animate-spin" /> Loading…
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 px-4">
                <Banknote className={`h-10 w-10 mx-auto mb-3 ${t.faint} opacity-50`} />
                <p className={`font-medium ${t.muted}`}>No advances or loans found</p>
                <p className={`text-sm mt-1 ${t.faint}`}>
                  When admin assigns you an advance or loan, it will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className={isDark ? "bg-white/[0.03]" : "bg-[#F5F9FE]"}>
                    <tr>
                      {[
                        "Type",
                        "Amount",
                        "Monthly",
                        "Repaid",
                        "Remaining",
                        "Status",
                        "Disbursed",
                        "",
                      ].map((h) => (
                        <th
                          key={h || "actions"}
                          className={`px-4 py-3 text-left text-xs font-bold uppercase tracking-wide ${t.muted}`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${rowDivider}`}>
                    {filtered.map((adv) => (
                      <tr
                        key={adv.id}
                        className={`transition-colors ${
                          isDark ? "hover:bg-white/[0.03]" : "hover:bg-[#F7FBFF]"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${TYPE_COLORS[adv.type]}`}
                          >
                            {TYPE_LABELS[adv.type] || adv.type}
                          </span>
                          {adv.reason && (
                            <p className={`text-xs mt-1 truncate max-w-[140px] ${t.faint}`}>
                              {adv.reason}
                            </p>
                          )}
                        </td>
                        <td className={`px-4 py-3 text-sm font-semibold tabular-nums ${isDark ? "text-slate-100" : "text-[#10243C]"}`}>
                          {formatCurrency(adv.amount)}
                        </td>
                        <td className={`px-4 py-3 text-sm font-medium tabular-nums ${t.tones.blue}`}>
                          {formatCurrency(adv.monthly_deduction)}
                        </td>
                        <td className={`px-4 py-3 text-sm font-medium tabular-nums ${t.tones.emerald}`}>
                          {formatCurrency(adv.total_repaid)}
                        </td>
                        <td className={`px-4 py-3 text-sm font-medium tabular-nums ${t.tones.amber}`}>
                          {formatCurrency(adv.remaining_balance)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[adv.status]}`}
                          >
                            {STATUS_LABELS[adv.status] || adv.status}
                          </span>
                        </td>
                        <td className={`px-4 py-3 text-sm ${t.muted}`}>
                          {formatDate(adv.disbursement_date || adv.start_date)}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => openView(adv)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors ${t.tones.blue} ${
                              isDark ? "hover:bg-white/[0.06]" : "hover:bg-[#EAF4FF]"
                            }`}
                          >
                            <Eye className="h-4 w-4" /> View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>

      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className={`absolute inset-y-0 left-0 w-64 shadow-xl ${isDark ? "bg-[#11151D]" : "bg-white"}`}>
            <EmployeeSidebar
              isCollapsed={false}
              setIsCollapsed={() => setIsMobileMenuOpen(false)}
              activeItem={activeItem}
              setActiveItem={setActiveItem}
            />
          </div>
        </div>
      )}

      {selected && (
        <ViewModal advance={selected} onClose={() => setSelected(null)} t={t} isDark={isDark} />
      )}
    </div>
  );
};

export default EmployeeAdvances;