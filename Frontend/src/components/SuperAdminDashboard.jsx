import React, { useState, useEffect, useCallback } from "react";
import {
  DashboardHeader,
} from "../components/DashboardComponents";
import PagePreloader from "../components/PagePreloader";
import { useTheme, tokens } from "../utils/theme";
import toast from "react-hot-toast";
import {
  Users,
  DollarSign,
  Wallet,
  UserX,
  RefreshCw,
  Coffee,
  Timer,
  Eye,
  EyeOff,
  CheckCircle,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API = process.env.REACT_APP_API_URL || "http://localhost:5000";

// Page-level classes on top of theme.js tokens (same approach as the HR dashboard)
const pageExt = {
  light: {
    line: "border-[#DCE7F3]",
    soft: "bg-[#F5F9FE]",
    series: {
      employees: "#1670C9",
      sales: "#059669",
      absent: "#e11d48",
      expenses: "#f59e0b",
      target: "#CBD5E1",
    },
  },
  dark: {
    line: "border-white/[0.08]",
    soft: "bg-white/[0.03]",
    series: {
      employees: "#38a3f5",
      sales: "#199e70",
      absent: "#e0527a",
      expenses: "#c98500",
      target: "#475569",
    },
  },
};

const getInitials = (name) =>
  name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

const formatMoney = (v, prefix = "$") => {
  if (v >= 1000000) return `${prefix}${(v / 1000000).toFixed(1)}M`;
  if (v >= 10000) return `${prefix}${(v / 1000).toFixed(1)}K`;
  return `${prefix}${Math.round(v).toLocaleString()}`;
};

const getGreeting = (d) => {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

// Minutes since a "HH:MM[:SS]" start time, shown as "12m" or "1h 5m"
const getDuration = (startTime) => {
  if (!startTime) return "0m";
  if (typeof startTime === "string" && /^\d{2}:\d{2}/.test(startTime)) {
    const [h, m] = startTime.split(":").map(Number);
    const now = new Date();
    let diff = now.getHours() * 60 + now.getMinutes() - (h * 60 + m);
    if (diff < 0) diff += 24 * 60;
    return diff < 60 ? `${diff}m` : `${Math.floor(diff / 60)}h ${diff % 60}m`;
  }
  const start = new Date(startTime);
  if (isNaN(start.getTime())) return "0m";
  const diff = Math.floor((Date.now() - start) / 60000);
  return diff < 60 ? `${diff}m` : `${Math.floor(diff / 60)}h ${diff % 60}m`;
};
import { useLocation, useNavigate } from "react-router-dom";
import { endpoints } from "../config/api";
import toast from "react-hot-toast";
import BirthdayCard from "./BirthdayCard";

export function SuperAdminDashboard() {
  const { theme, isDark } = useTheme();
  const T = { ...tokens[theme], ...pageExt[theme] };

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState(new Date());

  const [dashboardData, setDashboardData] = useState({
    totalActiveEmployees: 0,
    monthlySalesRevenue: 0,
    absentToday: 0,
    monthlyExpenses: 0,
    salesTarget: 0,
    expenseTarget: 0,
  });

  const [employees, setEmployees] = useState([]);
  const [activeBreaks, setActiveBreaks] = useState([]);
  const [absentEmployeesList, setAbsentEmployeesList] = useState([]);

  const [visibleValues, setVisibleValues] = useState({
    activeEmployees: true,
    monthlySales: false,
    absentToday: true,
    monthlyExpenses: false,
  });

  const toggleValue = (key) =>
    setVisibleValues((prev) => ({ ...prev, [key]: !prev[key] }));

  /* ---------------------------- data ---------------------------- */

  const fetchDashboardData = useCallback(async () => {
    setRefreshing(true);
    try {
      const token = localStorage.getItem("token");
      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;
      const todayStr = now.toISOString().split("T")[0];

      const employeesRes = await fetch(`${API}/api/v1/employees?limit=1000`, { headers });
      const employeesData = await employeesRes.json();

      const attendanceRes = await fetch(`${API}/api/v1/attendance/all?limit=1000`, { headers });
      const attendanceData = await attendanceRes.json();

      // Sales: current month only
      const salesRes = await fetch(`${API}/api/v1/sales`, { headers });
      const salesDataRes = await salesRes.json();
      const currentMonthSales = (salesDataRes.data || []).filter((sale) => {
        const d = sale.sale_date || sale.created_at || sale.date;
        if (!d) return false;
        const sd = new Date(d);
        return sd.getMonth() + 1 === currentMonth && sd.getFullYear() === currentYear;
      });
      const monthlyRevenue = currentMonthSales.reduce(
        (sum, sale) => sum + (parseFloat(sale.upfront_payment) || 0),
        0,
      );

      // Absent employees straight from the backend
      const absentRes = await fetch(`${API}/api/v1/attendance/absent-today`, { headers });
      const absentData = await absentRes.json();
      setAbsentEmployeesList(absentData.absent_employees || []);
      const absentCount = absentData.absent_count || 0;

      // Expenses: current month only
      const expensesRes = await fetch(`${API}/api/v1/expenses?limit=10000`, { headers });
      const expensesData = await expensesRes.json();
      const currentMonthExpenses = (expensesData.data || []).filter((exp) => {
        const d = exp.expense_date || exp.date || exp.created_at;
        if (!d) return false;
        const ed = new Date(d);
        return ed.getMonth() + 1 === currentMonth && ed.getFullYear() === currentYear;
      });
      const monthlyExpenses = currentMonthExpenses.reduce(
        (sum, exp) => sum + (parseFloat(exp.amount) || 0),
        0,
      );

      const activeEmployees = (employeesData.data || []).filter((e) => e.status === "Active");
      const todayAttendance = (attendanceData.data || []).filter(
        (a) => a.attendance_date === todayStr,
      );

      // Sales targets per sales employee
      const salesTargetsData = await Promise.all(
        (employeesData.data || [])
          .filter((e) => e.department === "Sales" && e.status === "Active")
          .map(async (emp) => {
            try {
              const targetRes = await fetch(
                `${API}/api/v1/sales-targets/${emp.id}?month=${currentMonth}&year=${currentYear}`,
                { headers },
              );
              const targetData = await targetRes.json();
              return {
                employeeId: emp.id,
                target: targetData.data?.monthly_target || 0,
                achieved: targetData.data?.achieved || 0,
              };
            } catch {
              return { employeeId: emp.id, target: 0, achieved: 0 };
            }
          }),
      );
      const salesTargetMap = {};
      salesTargetsData.forEach((t) => {
        salesTargetMap[t.employeeId] = { target: t.target, achieved: t.achieved };
      });

      setDashboardData({
        totalActiveEmployees: activeEmployees.length,
        monthlySalesRevenue: monthlyRevenue,
        absentToday: absentCount,
        monthlyExpenses,
        salesTarget: salesTargetsData.reduce((sum, t) => sum + t.target, 0),
        expenseTarget: 250000,
      });

      setEmployees(
        (employeesData.data || []).map((emp) => ({
          id: emp.id,
          name: emp.name,
          email: emp.email,
          department: emp.department,
          position: emp.designation,
          status: emp.status === "Active" ? "active" : "inactive",
          checkInTime:
            todayAttendance.find((a) => a.employee_id === emp.employee_id)?.check_in_time || null,
          salesAchieved: salesTargetMap[emp.id]?.achieved || 0,
          salesTarget: salesTargetMap[emp.id]?.target || 0,
        })),
      );
      setLastSync(new Date());
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchActiveBreaks = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      const employeesRes = await fetch(`${API}/api/v1/employees?limit=1000`, { headers });
      const employeesData = await employeesRes.json();
      const activeEmployees = (employeesData.data || []).filter((e) => e.status === "Active");

      const allBreaks = await Promise.all(
        activeEmployees.map(async (employee) => {
          try {
            const breakRes = await fetch(
              `${API}/api/v1/attendance/ongoing-breaks/${employee.id}`,
              { headers },
            );
            const breakData = await breakRes.json();
            if (breakData.success && breakData.data?.length > 0) {
              return breakData.data.map((b) => ({
                id: b.id,
                employee_id: employee.id,
                employee_name: employee.name,
                break_type: b.break_type,
                break_start_time: b.break_start_time,
                break_duration_minutes: b.break_duration_minutes || 0,
                status: b.status,
                attendance_date: b.attendance_date,
              }));
            }
            return [];
          } catch (err) {
            console.error(`Error fetching breaks for ${employee.name}:`, err);
            return [];
          }
        }),
      );
      setActiveBreaks(allBreaks.flat());
    } catch (error) {
      console.error("Error fetching active breaks:", error);
      setActiveBreaks([]);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
    fetchActiveBreaks();
    const interval = setInterval(() => {
      fetchDashboardData();
      fetchActiveBreaks();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchDashboardData, fetchActiveBreaks]);

  /* --------------------------- derived -------------------------- */

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const userName = user?.name || user?.email || user?.username || "Super Admin";
  const now = new Date();
  const todayLabel = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const total = dashboardData.totalActiveEmployees;
  const present = Math.max(total - dashboardData.absentToday, 0);
  const ratePercent = total > 0 ? Math.round((present / total) * 100) : 0;
  const ringLength = 2 * Math.PI * 42;

  const salesPct =
    dashboardData.salesTarget > 0
      ? (dashboardData.monthlySalesRevenue / dashboardData.salesTarget) * 100
      : 0;
  const expensePct =
    dashboardData.expenseTarget > 0
      ? (dashboardData.monthlyExpenses / dashboardData.expenseTarget) * 100
      : 0;

  const salesTeam = employees
    .filter((e) => e.department === "Sales" && e.status === "active")
    .sort((a, b) => b.salesAchieved - a.salesAchieved);
  const progressOf = (e) => (e.salesTarget > 0 ? (e.salesAchieved / e.salesTarget) * 100 : 0);
  const chartData = salesTeam.map((e) => ({
    name: e.name?.split(" ")[0] || "—",
    fullName: e.name,
    achieved: e.salesAchieved,
    target: e.salesTarget,
  }));

  const tiles = [
    {
      key: "activeEmployees",
      label: "Active Employees",
      value: dashboardData.totalActiveEmployees,
      icon: Users,
      color: T.series.employees,
    },
    {
      key: "monthlySales",
      label: "Monthly Sales",
      value: formatMoney(dashboardData.monthlySalesRevenue),
      hint: monthLabel,
      icon: DollarSign,
      color: T.series.sales,
    },
    {
      key: "absentToday",
      label: "Absent Today",
      value: dashboardData.absentToday,
      icon: UserX,
      color: T.series.absent,
    },
    {
      key: "monthlyExpenses",
      label: "Monthly Expenses",
      value: `Rs ${dashboardData.monthlyExpenses.toLocaleString()}`,
      hint: monthLabel,
      icon: Wallet,
      color: T.series.expenses,
    },
  ];

  const SalesTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const d = payload[0].payload;
    return (
      <div className={`min-w-[180px] rounded-xl p-3 shadow-lg ${T.card}`}>
        <p className={`mb-2 text-sm font-semibold ${T.title}`}>{d.fullName}</p>
        <p className={`flex items-center gap-2 text-sm ${T.text}`}>
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: T.series.sales }} />
          Achieved
          <span className={`ml-auto font-semibold tabular-nums ${T.title}`}>${d.achieved.toLocaleString()}</span>
        </p>
        <p className={`mt-1 flex items-center gap-2 text-sm ${T.text}`}>
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: T.series.target }} />
          Target
          <span className={`ml-auto font-semibold tabular-nums ${T.title}`}>${d.target.toLocaleString()}</span>
        </p>
      </div>
    );
  };

  const Meter = ({ icon: Icon, label, color, pct, current, totalValue, format }) => (
    <div className={`rounded-xl border p-4 ${T.line}`}>
      <div className="flex items-center justify-between gap-3">
        <p className={`flex items-center gap-2 text-sm font-medium ${T.text}`}>
          <span className="rounded-lg p-1.5" style={{ color, background: `${color}1F` }}>
            <Icon className="h-4 w-4" />
          </span>
          {label}
        </p>
        <p className={`text-2xl tabular-nums ${T.title}`}>{Math.round(pct)}%</p>
      </div>
      <div className={`mt-3 h-2.5 overflow-hidden rounded-full ${T.soft}`}>
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.min(pct, 100)}%`, background: color }}
        />
      </div>
      <p className={`mt-2 text-xs tabular-nums ${T.muted}`}>
        {format(current)} of {format(totalValue)}
      </p>
    </div>
  );

  /* ---------------------------- render -------------------------- */

  return (
    // NOTE: add your Super Admin sidebar next to the content wrapper below if you use one,
    // exactly like <HrSidebar /> in the HR dashboard.
    <div className={`flex h-screen ${T.page}`}>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <DashboardHeader
          title="Executive Dashboard"
          subtitle="Real-time workforce analytics & insights"
        />

        <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <PagePreloader
            loading={loading && employees.length === 0}
            message="Loading dashboard data..."
          >
            <div className="w-full space-y-6">
              {/* ── Hero with attendance ring ── */}
              <section className={`relative overflow-hidden rounded-2xl p-6 md:p-8 ${T.hero.wrap}`}>
                <div className={`pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full ${T.hero.glowA}`} />
                <div className="relative flex flex-wrap items-center justify-between gap-6">
                  <div>
                    <p className={`text-sm ${T.hero.sub}`}>{todayLabel}</p>
                    <h2 className="mt-1 text-2xl font-bold md:text-3xl">
                      {getGreeting(now)}, {userName}
                    </h2>
                    <p className={`mt-2 max-w-md text-sm ${T.hero.sub}`}>
                      {present} of {total} active employees have checked in today
                      {activeBreaks.length > 0 ? `, ${activeBreaks.length} on break` : ""}.
                    </p>
                    <button
                      onClick={() => {
                        fetchDashboardData();
                        fetchActiveBreaks();
                      }}
                      disabled={refreshing}
                      className={`mt-5 flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${T.hero.checkIn}`}
                    >
                      <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                      Refresh
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="relative h-32 w-32">
                      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                        <circle cx="50" cy="50" r="42" fill="none" strokeWidth="9" stroke={T.hero.ringTrack} />
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          strokeWidth="9"
                          strokeLinecap="round"
                          stroke={T.hero.ringColor}
                          strokeDasharray={ringLength}
                          strokeDashoffset={ringLength * (1 - ratePercent / 100)}
                          opacity={ratePercent ? 1 : 0}
                        />
                      </svg>
                      <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold tabular-nums">
                        {ratePercent}%
      <div className="w-full px-8 py-6">
        <div className="mb-8">
          <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 p-6 text-white shadow-xl border border-indigo-500/30">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-white/15 rounded-2xl backdrop-blur-sm">
                  <Sparkles className="h-7 w-7 text-white" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-indigo-100/80">Welcome</p>
                  <h2 className="text-3xl font-bold mt-1">{greeting}</h2>
                  <p className="text-indigo-100 mt-1 text-sm">
                    Welcome to the Super Admin dashboard. Your organization overview is ready.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-sm font-medium border border-white/10">
                <ShieldCheck className="h-4 w-4 text-emerald-300" />
                Super Admin Access
              </div>
            </div>
          </div>
        </div>

        {/* KPI Cards Row */}
        <div className="relative">
          {/* Toggle Button for Values */}
          {/* Cards Grid */}
          <BirthdayCard />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
            {/* Active Employees Card */}
            <div className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition">
                      <Users className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-slate-600 font-medium">
                        Active Employees
                      </h3>
                      <span className="text-xl font-bold text-slate-800">
                        {visibleValues.activeEmployees
                          ? dashboardData.totalActiveEmployees
                          : "*****"}
                      </span>
                    </div>
                    <p className={`max-w-[7rem] text-sm font-semibold ${T.hero.sub}`}>Attendance today</p>
                  </div>
                </div>
              </section>

              {/* ── KPI tiles ── */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {tiles.map((tile) => {
                  const Icon = tile.icon;
                  const visible = visibleValues[tile.key];
                  return (
                    <div key={tile.key} className={`rounded-2xl p-4 sm:p-5 ${T.card}`}>
                      <div className="flex items-start justify-between gap-2">
                        <span className="rounded-xl p-3" style={{ color: tile.color, background: `${tile.color}1F` }}>
                          <Icon className="h-6 w-6" />
                        </span>
                        <button
                          onClick={() => toggleValue(tile.key)}
                          aria-label={visible ? "Hide value" : "Show value"}
                          className={`rounded-lg p-1.5 transition hover:opacity-70 ${T.muted}`}
                        >
                          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className={`mt-4 truncate text-2xl tabular-nums sm:text-3xl ${T.title}`}>
                        {visible ? tile.value : "*****"}
                      </p>
                      <p className={`mt-0.5 truncate text-xs font-medium ${T.muted}`}>
                        {tile.label}
                        {tile.hint ? ` • ${tile.hint}` : ""}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
                {/* ── Main column ── */}
                <div className="min-w-0 space-y-6">
                  {/* Monthly targets */}
                  <section className={`rounded-2xl ${T.card}`}>
                    <div className={`flex flex-wrap items-center justify-between gap-3 border-b p-5 ${T.line}`}>
                      <h2 className={`text-lg ${T.title}`}>Monthly Targets</h2>
                      <span className={`text-sm ${T.muted}`}>{monthLabel}</span>
                    </div>
                    <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
                      <Meter
                        icon={TrendingUp}
                        label="Sales vs target"
                        color={T.series.sales}
                        pct={salesPct}
                        current={dashboardData.monthlySalesRevenue}
                        totalValue={dashboardData.salesTarget}
                        format={(v) => formatMoney(v)}
                      />
                      <Meter
                        icon={Target}
                        label="Expenses vs budget"
                        color={T.series.expenses}
                        pct={expensePct}
                        current={dashboardData.monthlyExpenses}
                        totalValue={dashboardData.expenseTarget}
                        format={(v) => formatMoney(v, "Rs ")}
                      />
                    </div>
                  </section>

                  {/* Sales performance */}
                  <section className={`rounded-2xl ${T.card}`}>
                    <div className={`flex flex-wrap items-center justify-between gap-3 border-b p-5 ${T.line}`}>
                      <h2 className={`flex items-center gap-2 text-lg ${T.title}`}>
                        <Trophy className={`h-5 w-5 ${T.tones.blue}`} />
                        Sales Performance
                      </h2>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${T.runningChip}`}>
                        {salesTeam.length} on team
                      </span>
                    </div>

                    {salesTeam.length === 0 ? (
                      <div className="p-10 text-center">
                        <TrendingUp className={`mx-auto mb-3 h-10 w-10 ${T.faint}`} />
                        <p className={`font-medium ${T.text}`}>No sales data</p>
                        <p className={`mt-1 text-xs ${T.muted}`}>No sales employees found</p>
                      </div>
                    ) : (
                      <div className="p-5">
                        {/* Legend */}
                        <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1">
                          {[
                            { label: "Achieved", color: T.series.sales },
                            { label: "Target", color: T.series.target },
                          ].map((l) => (
                            <span key={l.label} className={`flex items-center gap-2 text-xs font-medium ${T.muted}`}>
                              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} />
                              {l.label}
                            </span>
                          ))}
                        </div>

                        {/* Chart */}
                        <div className="overflow-x-auto">
                          <div className="h-72" style={{ minWidth: Math.max(480, chartData.length * 80) }}>
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 8 }} barCategoryGap="25%">
                                <CartesianGrid vertical={false} stroke={T.chart.grid} />
                                <XAxis
                                  dataKey="name"
                                  interval={0}
                                  tickLine={false}
                                  axisLine={{ stroke: T.chart.grid }}
                                  tick={{ fontSize: 11, fill: T.chart.axis }}
                                />
                                <YAxis
                                  tickLine={false}
                                  axisLine={false}
                                  tick={{ fontSize: 11, fill: T.chart.axis }}
                                  tickFormatter={(v) => formatMoney(v, "")}
                                />
                                <Tooltip content={<SalesTooltip />} cursor={{ fill: T.chart.cursor }} />
                                <Bar dataKey="target" name="Target" fill={T.series.target} radius={[4, 4, 0, 0]} maxBarSize={22} />
                                <Bar dataKey="achieved" name="Achieved" fill={T.series.sales} radius={[4, 4, 0, 0]} maxBarSize={22} />
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </div>

                        {/* Ranking */}
                        <ul className={`mt-5 divide-y border-t ${T.line}`}>
                          {salesTeam.map((emp, i) => {
                            const progress = progressOf(emp);
                            return (
                              <li
                                key={emp.id}
                                className={`grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3.5 md:grid-cols-[1.5rem_minmax(0,1.2fr)_minmax(0,1fr)_8rem] ${T.line}`}
                              >
                                <span className={`text-sm font-semibold tabular-nums ${i < 3 ? T.tones.blue : T.faint}`}>{i + 1}</span>
                                <div className="flex min-w-0 items-center gap-3">
                                  <span className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold sm:flex ${T.runningChip}`}>
                                    {getInitials(emp.name)}
                                  </span>
                                  <div className="min-w-0">
                                    <p className={`truncate text-sm ${T.title}`}>{emp.name}</p>
                                    <p className={`truncate text-xs ${T.muted}`}>{emp.position}</p>
                                  </div>
                                </div>
                                <div className="order-last col-span-3 flex items-center gap-3 md:order-none md:col-span-1">
                                  <div className={`h-2 flex-1 overflow-hidden rounded-full ${T.soft}`}>
                                    <div
                                      className="h-full rounded-full transition-all duration-500"
                                      style={{ width: `${Math.min(progress, 100)}%`, background: T.series.sales }}
                                    />
                                  </div>
                                  <span className={`w-10 text-right text-xs font-semibold tabular-nums ${T.text}`}>
                                    {Math.round(progress)}%
                                  </span>
                                </div>
                                <div className="text-right tabular-nums">
                                  <p className={`text-sm font-semibold ${T.title}`}>${emp.salesAchieved.toLocaleString()}</p>
                                  <p className={`text-xs ${T.muted}`}>/ ${emp.salesTarget.toLocaleString()}</p>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </section>
                </div>

                {/* ── Side column: live status ── */}
                <aside className="space-y-6 xl:sticky xl:top-0">
                  {/* Not checked in */}
                  <div className={`overflow-hidden rounded-2xl ${T.card}`}>
                    <div className={`flex items-center justify-between border-b px-5 py-4 ${T.line}`}>
                      <h3 className={`flex items-center gap-2 ${T.title}`}>
                        <UserX className="h-4 w-4" style={{ color: T.series.absent }} /> Not Checked In
                      </h3>
                      <span
                        className="rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{ color: T.series.absent, background: `${T.series.absent}1F` }}
                      >
                        {absentEmployeesList.length}
                      </span>
                    </div>
                    <ul className="max-h-[22rem] overflow-y-auto">
                      {absentEmployeesList.length > 0 ? (
                        absentEmployeesList.map((emp) => (
                          <li key={emp.id} className={`flex items-center gap-3 border-b px-5 py-3.5 last:border-b-0 ${T.line}`}>
                            <span
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                              style={{ color: T.series.absent, background: `${T.series.absent}1F` }}
                            >
                              {getInitials(emp.name)}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className={`truncate text-sm ${T.title}`}>{emp.name}</p>
                              <p className={`truncate text-xs ${T.muted}`}>
                                {emp.department} • {emp.position}
                              </p>
                            </div>
                          </li>
                        ))
                      ) : (
                        <li className="p-8 text-center">
                          <CheckCircle className="mx-auto mb-3 h-10 w-10" style={{ color: T.series.sales }} />
                          <p className={`font-medium ${T.text}`}>All Present!</p>
                          <p className={`mt-1 text-xs ${T.muted}`}>Everyone checked in today</p>
                        </li>
                      )}
                    </ul>
                  </div>

                  {/* On break */}
                  <div className={`overflow-hidden rounded-2xl ${T.card}`}>
                    <div className={`flex items-center justify-between border-b px-5 py-4 ${T.line}`}>
                      <h3 className={`flex items-center gap-2 ${T.title}`}>
                        <Coffee className={`h-4 w-4 ${T.tones.amber}`} /> On Break
                      </h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${T.runningChip}`}>
                        {activeBreaks.length}
                      </span>
                    </div>
                    <ul className="max-h-[22rem] overflow-y-auto">
                      {activeBreaks.length > 0 ? (
                        activeBreaks.map((b) => {
                          const employee = employees.find((e) => e.id === b.employee_id);
                          const name = employee?.name || b.employee_name;
                          return (
                            <li key={b.id} className={`flex items-center gap-3 border-b px-5 py-3.5 last:border-b-0 ${T.line}`}>
                              <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${T.runningChip}`}>
                                {getInitials(name)}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className={`truncate text-sm ${T.title}`}>{name}</p>
                                <p className={`truncate text-xs ${T.muted}`}>
                                  {b.break_type || "Break"} • Started at {b.break_start_time?.slice(0, 5)}
                                </p>
                              </div>
                              <span className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${T.runningChip}`}>
                                <Timer className="h-3 w-3" />
                                {getDuration(b.break_start_time)}
                              </span>
                            </li>
                          );
                        })
                      ) : (
                        <li className="p-8 text-center">
                          <Coffee className={`mx-auto mb-3 h-10 w-10 ${T.faint}`} />
                          <p className={`font-medium ${T.text}`}>No breaks</p>
                          <p className={`mt-1 text-xs ${T.muted}`}>All employees are working</p>
                        </li>
                      )}
                    </ul>
                  </div>

                  <p className={`text-center text-xs ${T.faint}`}>
                    Auto-refreshes every 30s • Last sync {lastSync.toLocaleTimeString()}
                  </p>
                </aside>
              </div>
            </div>
          </PagePreloader>
        </div>
      </div>
    </div>
  );
}

export default SuperAdminDashboard;