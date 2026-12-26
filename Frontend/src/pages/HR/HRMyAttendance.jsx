import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import AttendanceCorrectionModal from "../../components/AttendanceCorrectionModal";
import { endpoints } from "../../config/api";
import { getPakistanDate } from "../../utils/timezone";
import { getBreakElapsedSeconds } from "../../utils/breakTimer";
import { useTheme, tokens } from "../../utils/theme";
import { emitDesktopMonitorEvent, DESKTOP_MONITOR_EVENTS } from "../../utils/desktopMonitoringEvents";
import HrSidebar from "../../components/HrSidebar";
import PagePreloader from "../../components/PagePreloader";
import HRAttendanceSync from "../../components/HRAttendanceSync";
import { DashboardHeader, RoleBasedNav } from "../../components/DashboardComponents";
import { useAuth } from "../../context/AuthContext";
import { LogIn, LogOut, User, Activity, AlertCircle, Timer, Utensils, Cigarette, Edit3 } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";

/* ---------- helpers ---------- */
const parseAttendanceDate = (d) => {
  if (typeof d === "string" && d.includes("-")) {
    const [y, m, day] = d.split("-").map(Number);
    return new Date(y, m - 1, day);
  }
  return new Date(d);
};
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const fmtMin = (m) => {
  if (!m) return "0m";
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  return h === 0 ? `${r}m` : r === 0 ? `${h}h` : `${h}h ${r}m`;
};
const fmtElapsed = (s) => {
  if (!s) return "0:00";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
};
const liveNetMinutes = (r) => {
  const inM = toMin(r.check_in_time);
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const gross = inM >= 21 * 60 || cur < inM ? 1440 - inM + cur : cur - inM;
  return Math.max(0, gross - (r.total_break_duration_minutes || 0));
};
const authFetch = (url, method = "GET", body) =>
  fetch(url, {
    method,
    headers: { Authorization: `Bearer ${localStorage.getItem("token")}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

/* ---------- static look-ups (tone classes carry their own dark: variants) ---------- */
const PILL = {
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  amber: "bg-amber-50 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  rose: "bg-rose-50 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  blue: "bg-sky-50 text-[#1263B3] dark:bg-sky-400/10 dark:text-sky-300",
  violet: "bg-violet-50 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  teal: "bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  slate: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
};
const BAR = {
  blue: "bg-[#1670C9] dark:bg-sky-400", amber: "bg-amber-500", rose: "bg-rose-500",
  emerald: "bg-emerald-500", violet: "bg-violet-500",
};
const toneText = (t, tone) =>
  ({ ...t.tones, violet: "text-violet-600 dark:text-violet-400", slate: t.muted })[tone] || t.text;

const STATUS_TONE = { Present: "emerald", Late: "amber", ML: "blue", Absent: "rose", "Paid Leave": "teal", "Uninformed Absent": "rose", Weekend: "slate" };
const STATUS_SHORT = { "Paid Leave": "PL", "Uninformed Absent": "UA", Present: "P", Late: "L", Absent: "A" };
const FILTERS = ["Present", "Late", "ML", "Absent", "Leave", "Paid Leave"];
const BREAKS = [
  { type: "Smoke", label: "Smoke", icon: Cigarette },
  { type: "Dinner", label: "Dinner", icon: Utensils },
  { type: "Washroom", label: "Washroom", icon: User },
  { type: "Prayer", label: "Prayer", icon: Activity },
];
const INACTIVITY = [["Smoke", "smoke"], ["Dinner", "dinner"], ["Washroom", "washroom"], ["Prayer", "prayer"]];
const PIE_COLORS = { Present: "#10b981", Late: "#f59e0b", Absent: "#ef4444", Leave: "#8b5cf6" };
const FIELD = "rounded-lg border border-[#D6E3F1] bg-white px-3 py-2 text-sm text-[#10243C] dark:border-white/10 dark:bg-[#11151D] dark:text-slate-100";
const DIVIDE = "divide-[#E6EEF7] dark:divide-white/[0.06]";
const ROW_TINT = {
  hol: "bg-teal-50/70 dark:bg-teal-400/[0.06]", wk: "bg-slate-100/60 dark:bg-white/[0.025]",
  abs: "bg-rose-50/80 dark:bg-rose-400/[0.06]", ml: "bg-sky-50/80 dark:bg-sky-400/[0.06]",
};

const Pill = ({ tone = "slate", className = "", children }) => (
  <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[tone]} ${className}`}>{children}</span>
);
const Stat = ({ t, label, value, sub, tone }) => (
  <div className="min-w-0 p-5">
    <p className={`text-xs ${t.muted}`}>{label}</p>
    <p className={`mt-1 text-2xl font-semibold tabular-nums ${toneText(t, tone)}`}>{value}</p>
    <p className={`mt-0.5 text-xs ${t.faint}`}>{sub}</p>
  </div>
);
const Bar_ = ({ t, tone, pct }) => (
  <div className={`h-1.5 overflow-hidden rounded-full ${t.track}`}>
    <div className={`h-full rounded-full transition-all duration-300 ${BAR[tone]}`} style={{ width: `${Math.min(100, pct)}%` }} />
  </div>
);

const HRMyAttendance = () => {
  const { user, role } = useAuth();
  const { theme, isDark } = useTheme();
  const t = tokens[theme];
  const h = t.hero;

  const [activeTab, setActiveTab] = useState("dashboard");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [currentPage, setCurrentPage] = useState(1);
  const [sidebarActiveItem, setSidebarActiveItem] = useState("my-attendance");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [attendanceData, setAttendanceData] = useState(null);
  const [monthlyAttendance, setMonthlyAttendance] = useState([]);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [activeBreaks, setActiveBreaks] = useState([]);
  const [breakTimers, setBreakTimers] = useState({});
  const [loading, setLoading] = useState(true);
  const [, setPendingCheckout] = useState(null);
  const [, setIsOverlapWindow] = useState(false);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionRecord, setCorrectionRecord] = useState(null);
  const [leaveSummary, setLeaveSummary] = useState({
    casual: { used: 0, total: 8 }, sick: { used: 0, total: 8 }, annual: { used: 0, total: 12 },
  });

  const RECORDS_PER_PAGE = new Date(selectedYear, selectedMonth, 0).getDate();
  const getEmployeeId = () => user?.employeeId || user?.employee_id || user?.id;

  useEffect(() => {
    const i = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        await Promise.all([fetchTodayAttendance(), fetchPendingCheckout(), fetchActiveBreaks(), fetchMonthlyAttendance(), fetchLeaveBalance()]);
      } catch (err) {
        console.error("Error fetching initial data:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    fetchMonthlyAttendance();
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    if (activeBreaks.length === 0) return undefined;
    const update = () => {
      const x = {};
      activeBreaks.forEach((b) => { x[b.id] = getBreakElapsedSeconds(b); });
      setBreakTimers(x);
    };
    update();
    const i = setInterval(update, 1000);
    return () => clearInterval(i);
  }, [activeBreaks]);

  const isInOverlapWindow = () => {
    const now = getPakistanDate ? getPakistanDate() : new Date();
    const total = now.getHours() * 60 + now.getMinutes();
    return total >= 9 * 60 && total < 21 * 60;
  };

  const fetchPendingCheckout = async () => {
    try {
      const employeeId = getEmployeeId();
      if (!employeeId) return setPendingCheckout(null);
      const res = await authFetch(`${endpoints.attendance.base}/pending-checkout?employee_id=${employeeId}`);
      const data = res.ok ? await res.json() : null;
      if (data?.success && data.data) {
        setPendingCheckout(data.data);
        setIsOverlapWindow(isInOverlapWindow());
      } else setPendingCheckout(null);
    } catch (e) {
      console.error("Error checking pending checkout:", e);
      setPendingCheckout(null);
    }
  };

  const fetchTodayAttendance = async () => {
    try {
      const employeeId = getEmployeeId();
      if (!employeeId) return;
      const data = await (await authFetch(endpoints.attendance.today(employeeId))).json();
      if (data.success && data.data) {
        setAttendanceData(data.data);
        setIsCheckedIn(data.isCheckedIn || (data.data.check_in_time && !data.data.check_out_time));
      }
    } catch (e) {
      console.error("Error fetching attendance:", e);
    }
  };

  const fetchMonthlyAttendance = async () => {
    try {
      const employeeId = getEmployeeId();
      if (!employeeId) return;
      const data = await (await authFetch(endpoints.attendance.monthly(employeeId, selectedYear, selectedMonth))).json();
      if (data.success) setMonthlyAttendance(data.data || []);
    } catch (e) {
      console.error("[ERROR] Error fetching monthly attendance:", e);
    }
  };

  const fetchActiveBreaks = async () => {
    try {
      const employeeId = getEmployeeId();
      if (!employeeId) return;
      const data = await (await authFetch(endpoints.attendance.ongoingBreaks(employeeId))).json();
      if (data.success) {
        const receivedAt = Date.now();
        setActiveBreaks((data.data || []).map((b) => ({ ...b, _durationReceivedAt: receivedAt })));
      }
    } catch (e) {
      console.error("Error fetching active breaks:", e);
    }
  };

  const fetchLeaveBalance = async () => {
    try {
      const employeeId = getEmployeeId();
      if (!employeeId) return;
      const data = await (await authFetch(endpoints.leaves.employeeBalance(employeeId))).json();
      if (data.success) {
        const pick = (k) => ({ used: data[k].used, total: data[k].total, remaining: data[k].remaining });
        setLeaveSummary({ casual: pick("casual"), sick: pick("sick"), annual: pick("annual") });
      }
    } catch (e) {
      console.error("[ERROR] Error fetching leave balance:", e);
    }
  };

  const refreshAfterPunch = async () => {
    await fetchTodayAttendance();
    await fetchPendingCheckout();
    await fetchMonthlyAttendance();
  };

  const handleCheckIn = async () => {
    try {
      const data = await (await authFetch(endpoints.attendance.checkIn, "POST", {
        employee_id: getEmployeeId(),
        email: user?.email || "hr@digious.com",
        name: user?.name || "HR Manager",
        device_info: "Web Browser",
      })).json();
      if (data.success) {
        setIsCheckedIn(true);
        await refreshAfterPunch();
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.CHECKED_IN);
        await fetchTodayAttendance();
        await fetchPendingCheckout();
        await fetchMonthlyAttendance();
      } else {
        if (data.data?.reason === "PENDING_CHECKOUT_EXISTS" && data.data?.pendingRecord) {
          setPendingCheckout(data.data.pendingRecord);
          setIsOverlapWindow(isInOverlapWindow());
        }
        toast.error(data.message || "Check-in failed");
      }
    } catch (e) {
      console.error("Check-in error:", e);
      toast.error("Failed to check in");
    }
  };

  const handleCheckOut = async () => {
    try {
      const data = await (await authFetch(endpoints.attendance.checkOut, "POST", { employee_id: getEmployeeId() })).json();
      if (data.success) {
        toast.success("Checked out successfully");
        setIsCheckedIn(false);
        await refreshAfterPunch();
      } else toast.error(data.message || "Check-out failed");
    } catch (e) {
      console.error("Check-out error:", e);
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.CHECKED_OUT);
        await fetchTodayAttendance();
        await fetchPendingCheckout();
        await fetchMonthlyAttendance();
      } else {
        console.error("[ERROR] Check-out failed:", data.message);
        toast.error(data.message || "Check-out failed");
      }
    } catch (error) {
      console.error("Check-out error:", error);
      toast.error("Failed to check out");
    }
  };

  const handleBreakStart = async (breakType) => {
    try {
      const data = await (await authFetch(endpoints.attendance.breakStart, "POST", {
        employee_id: getEmployeeId(),
        break_type: breakType,
        reason: `${breakType.charAt(0).toUpperCase() + breakType.slice(1)} break`,
      })).json();
      if (data.success) fetchActiveBreaks();
      else toast.error(data.message || "Failed to start break");
    } catch (e) {
      console.error("Start break error:", e);
      const token = localStorage.getItem("token");
      const response = await fetch(endpoints.attendance.breakStart, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employee_id: getEmployeeId(),
          break_type: breakType,
          reason: `${breakType.charAt(0).toUpperCase() + breakType.slice(1)} break`,
        }),
      });

      const data = await response.json();
      if (data.success) {
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.BREAK_STARTED);
        fetchActiveBreaks();
      } else {
        toast.error(data.message || "Failed to start break");
      }
    } catch (error) {
      console.error("Start break error:", error);
      toast.error("Failed to start break");
    }
  };

  const handleBreakEnd = async (breakId) => {
    try {
      const rec = activeBreaks.find((b) => b.id === breakId);
      if (!rec) return toast.error("Break record not found");
      const secs = breakTimers[breakId] ?? getBreakElapsedSeconds(rec);
      const data = await (await authFetch(endpoints.attendance.breakEnd, "PATCH", {
        employee_id: getEmployeeId(),
        break_type: rec.break_type,
        break_duration_minutes: Math.max(0, Math.floor(secs / 60)),
      })).json();
      if (data.success) {
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.BREAK_ENDED);
        fetchActiveBreaks();
        fetchTodayAttendance();
      } else toast.error(data.message || "Failed to end break");
    } catch (e) {
      console.error("End break error:", e);
      toast.error("Failed to end break");
    }
  };

  /* ---------- derived data ---------- */
  const a = attendanceData;
  const inDayWindow = a?.check_in_time ? toMin(a.check_in_time) >= 9 * 60 && toMin(a.check_in_time) < 21 * 60 : false;

  const getWorkedMinutes = () => {
    if (!a?.check_in_time) return 0;
    const inM = toMin(a.check_in_time);
    let outM;
    if (a.check_out_time) outM = toMin(a.check_out_time);
    else {
      const now = getPakistanDate ? getPakistanDate() : new Date();
      outM = now.getUTCHours() * 60 + now.getUTCMinutes();
    }
    return outM >= inM ? outM - inM : 1440 - inM + outM;
  };
  const worked = getWorkedMinutes();
  const workedLabel = `${Math.floor(worked / 60)}h ${worked % 60}m`;

  const statusText = !a?.check_in_time ? "Not checked in" : a?.check_out_time ? "Checked out" : inDayWindow ? "Present" : a?.status || "Present";
  const lateBy = inDayWindow ? 0 : a?.late_by_minutes || 0;

  const getMonthlyChartData = () => {
    const today = new Date();
    const days = {};
    for (let i = 1; i <= today.getDate(); i++) {
      days[new Date(today.getFullYear(), today.getMonth(), i).toLocaleDateString("en-US", { month: "short", day: "numeric" })] = 0;
    }
    monthlyAttendance
      .filter((r) => {
        const d = new Date(r.attendance_date);
        return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() <= today.getDate();
      })
      .forEach((r) => {
        const d = parseAttendanceDate(r.attendance_date);
        const mins = d.toDateString() === today.toDateString() && r.check_in_time && !r.check_out_time
          ? liveNetMinutes(r) : r.net_working_time_minutes || 0;
        days[d.toLocaleDateString("en-US", { month: "short", day: "numeric" })] = Math.floor(mins / 60);
      });
    const data = Object.entries(days).map(([date, hours]) => ({ date, hours }));
    return data.length ? data : [{ date: "No Data", hours: 0 }];
  };

  const statusCount = monthlyAttendance.reduce((acc, r) => ({ ...acc, [r.status]: (acc[r.status] || 0) + 1 }), {});
  const pieData = Object.entries(statusCount).map(([name, value]) => ({ name, value, color: PIE_COLORS[name] || "#6b7280" }));

  const monthTotal = monthlyAttendance.reduce((s, r) => s + (r.net_working_time_minutes || 0), 0);
  const monthBreak = monthlyAttendance.reduce((s, r) => s + (r.total_break_duration_minutes || 0), 0);
  const workDays = monthlyAttendance.filter((r) => r.status === "Present" || r.status === "Late").length;
  const avgMin = workDays ? monthTotal / workDays : 0;

  const filtered = monthlyAttendance.filter((r) => statusFilter === "All Status" || r.status === statusFilter);
  const sorted = [...filtered].sort((x, y) => new Date(y.attendance_date) - new Date(x.attendance_date));
  const totalPages = Math.ceil(sorted.length / RECORDS_PER_PAGE);
  const pageRows = sorted.slice((currentPage - 1) * RECORDS_PER_PAGE, currentPage * RECORDS_PER_PAGE);

  const shiftMonth = (delta) => {
    const d = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    setSelectedMonth(d.getMonth() + 1);
    setSelectedYear(d.getFullYear());
  };
  const rowStatus = (r) => {
    if (r.is_company_holiday && !r.check_in_time) return ["PL", "teal"];
    if (r.is_weekend && !r.check_in_time) return ["Weekend", "slate"];
    return [STATUS_SHORT[r.status] || r.status, STATUS_TONE[r.status] || "violet"];
  };
  const rowTint = (r) => r.is_company_holiday ? ROW_TINT.hol : r.is_weekend ? ROW_TINT.wk : r.is_absent ? ROW_TINT.abs : r.status === "ML" ? ROW_TINT.ml : "";

  const btn = `rounded-lg px-3.5 py-2 text-sm font-semibold ${t.iconBtn} disabled:cursor-not-allowed disabled:opacity-45`;
  const chip = (on) => `rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${on ? "bg-[#1670C9] text-white dark:bg-sky-400 dark:text-slate-950" : t.iconBtn}`;
  const dash = <span className={t.faint}>—</span>;
  const axis = { tick: { fill: t.chart.axis, fontSize: 11 }, stroke: t.chart.grid };
  const tip = { background: t.chart.tipBg, border: `1px solid ${t.chart.tipBorder}`, borderRadius: 10, color: t.chart.tipText };
  const ringR = 52, ringC = 2 * Math.PI * ringR;
  const hasInactivity = INACTIVITY.some(([, k]) => a?.[`${k}_inactivity_minutes`] > 0);

  /* ---------- render ---------- */
  return (
    <div className={`flex h-screen ${t.page}`}>
      <HrSidebar isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} activeItem={sidebarActiveItem} setActiveItem={setSidebarActiveItem} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <DashboardHeader title="My Attendance Dashboard" subtitle="Manage your daily attendance and working hours" role={role} currentTime={currentTime} />
        <RoleBasedNav role={role} />
        {loading ? (
          <PagePreloader loading={true} message="Loading your attendance data..." />
        ) : (
          <>
            <div className={`flex flex-wrap items-center justify-between gap-3 px-6 py-3 ${t.topbar}`}>
              <div role="tablist" aria-label="Attendance views" className={`grid grid-cols-2 gap-1 rounded-xl ${t.seg}`}>
                {[["dashboard", "Today"], ["sheet", "Records"]].map(([id, label]) => (
                  <button key={id} role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)}
                    className={`rounded-lg px-5 py-1.5 text-sm font-semibold transition ${activeTab === id ? t.segOn : t.segOff}`}>
                    {label}
                  </button>
                ))}
              </div>
              <HRAttendanceSync />
            </div>

            <main className="flex-1 overflow-y-auto p-4 md:p-6">
              {activeTab === "dashboard" && (
                <div className="mx-auto grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
                  {/* Left rail */}
                  <aside className="space-y-6 lg:sticky lg:top-0">
                    <section aria-label="Check in and out" className={`relative overflow-hidden rounded-2xl p-6 text-center ${h.wrap}`}>
                      <div className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full ${h.glowA}`} />
                      <div className={`pointer-events-none absolute -bottom-12 -left-8 h-36 w-36 rounded-full ${h.glowB}`} />
                      <div className="relative">
                        <p className={`text-sm ${h.sub}`}>
                          {currentTime.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "Asia/Karachi" })}
                        </p>
                        <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight">
                          {currentTime.toLocaleTimeString("en-US", { hour12: false, timeZone: "Asia/Karachi" })}
                        </p>

                        <div className="relative mx-auto mt-5 h-[132px] w-[132px]" role="img" aria-label={`${workedLabel} worked of 9 hours`}>
                          <svg viewBox="0 0 132 132" className="-rotate-90">
                            <circle cx="66" cy="66" r={ringR} fill="none" stroke={h.ringTrack} strokeWidth="9" />
                            <circle cx="66" cy="66" r={ringR} fill="none" stroke={h.ringColor} strokeWidth="9" strokeLinecap="round"
                              strokeDasharray={ringC} strokeDashoffset={ringC * (1 - Math.min(1, worked / 540))} style={{ transition: "stroke-dashoffset .6s" }} />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-xl font-bold tabular-nums">{workedLabel}</span>
                            <span className={`text-[11px] ${h.subFaint}`}>of 9h expected</span>
                          </div>
                        </div>

                        <span className={`mt-4 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${h.pill}`}>{statusText}</span>
                        <p className={`mt-1.5 text-xs ${h.pillSub}`}>
                          {a?.check_out_time ? `Out at ${a.check_out_time}` : a?.check_in_time ? `In at ${a.check_in_time}` : "Ready when you are"}
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-3">
                          <button onClick={handleCheckIn} disabled={!!(a?.check_in_time || a?.check_out_time)}
                            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${h.checkIn}`}>
                            <LogIn className="h-4 w-4" /> Check in
                          </button>
                          <button onClick={handleCheckOut} disabled={!a?.check_in_time || !!a?.check_out_time}
                            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${h.checkOut}`}>
                            <LogOut className="h-4 w-4" /> Check out
                          </button>
                        </div>
                      </div>
                    </section>

                    <section aria-label="Leave balance" className={`rounded-2xl p-6 ${t.card}`}>
                      <h2 className={`text-sm ${t.title}`}>Leave balance</h2>
                      <div className="mt-4 space-y-4">
                        {[["Casual", "casual", "blue"], ["Sick", "sick", "amber"], ["Annual", "annual", "emerald"]].map(([label, key, tone]) => {
                          const { used, total } = leaveSummary[key];
                          return (
                            <div key={key}>
                              <div className="mb-1.5 flex items-baseline justify-between text-sm">
                                <span className={t.muted}>{label}</span>
                                <span className={`font-semibold tabular-nums ${t.text}`}>{used}<span className={`font-normal ${t.faint}`}> of {total} used</span></span>
                              </div>
                              <Bar_ t={t} tone={tone} pct={total ? (used / total) * 100 : 0} />
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  </aside>

                  {/* Main column */}
                  <div className="min-w-0 space-y-6">
                    <section aria-label="Today at a glance" className={`grid grid-cols-2 rounded-2xl lg:grid-cols-4 lg:divide-x ${DIVIDE} ${t.card}`}>
                      <Stat t={t} label="Working hours" value={workedLabel} sub="Expected 9h 0m" tone="blue" />
                      <Stat t={t} label="Late by" value={`${lateBy}m`} sub="Minutes late" tone={lateBy ? "amber" : "emerald"} />
                      <Stat t={t} label="Breaks" value={a?.total_breaks_taken || 0} sub={`${fmtMin(a?.total_break_duration_minutes || 0)} total`} tone="violet" />
                      <Stat t={t} label="Inactivity" value={fmtMin(a?.total_inactivity_minutes || 0)} sub={a?.total_inactivity_minutes > 0 ? "Extra time away" : "No inactivity"} tone={a?.total_inactivity_minutes > 0 ? "rose" : "emerald"} />
                    </section>
                    {hasInactivity && (
                      <p className={`-mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${t.muted}`}>
                        <AlertCircle className={`h-3.5 w-3.5 ${t.tones.rose}`} />
                        {INACTIVITY.filter(([, k]) => a?.[`${k}_inactivity_minutes`] > 0).map(([l, k]) => (
                          <span key={k}>{l}: <b className={t.tones.rose}>{fmtMin(a[`${k}_inactivity_minutes`])}</b></span>
                        ))}
                      </p>
                    )}

                    <section aria-label="Break management" className={`rounded-2xl p-6 ${t.card}`}>
                      <div className="flex items-center justify-between">
                        <h2 className={`text-base ${t.title}`}>Breaks</h2>
                        {activeBreaks.length > 0 && (
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${t.runningChip}`}>{activeBreaks.length} active</span>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                        {BREAKS.map((bt) => {
                          const Icon = bt.icon;
                          const key = bt.type.toLowerCase();
                          const isActive = activeBreaks.some((b) => b.break_type === bt.type);
                          const dinnerMin = a?.dinner_break_duration_minutes || 0;
                          const smokeCount = a?.smoke_break_count || 0;
                          const limit = bt.type === "Smoke" ? smokeCount >= 9 && "Daily limit reached"
                            : bt.type === "Dinner" ? (a?.dinner_break_taken === true || dinnerMin >= 45) && "Already taken today" : false;
                          const disabled = !isCheckedIn || isActive || !!a?.check_out_time || !!limit;
                          const used = bt.type === "Smoke" ? `${smokeCount}/9 · ${fmtMin(a?.smoke_break_duration_minutes || 0)}`
                            : bt.type === "Dinner" ? `${fmtMin(dinnerMin)} / 45m`
                              : `${a?.[`${key}_break_count`] || 0}× · ${fmtMin(a?.[`${key}_break_duration_minutes`] || 0)}`;
                          return (
                            <button key={bt.type} onClick={() => handleBreakStart(bt.type)} disabled={disabled}
                              className={`relative rounded-xl p-3 text-left ${disabled ? t.tileOff : t.tile}`}>
                              <Icon className={`h-5 w-5 ${disabled ? t.tileIconOff : t.tileIcon}`} />
                              <p className="mt-2 text-sm font-medium">{bt.label}</p>
                              <p className={`text-xs ${disabled ? "" : t.tileNote}`}>{limit || used}</p>
                              {isActive && <span className="absolute right-2 top-2 h-2 w-2 animate-pulse rounded-full bg-amber-500" />}
                            </button>
                          );
                        })}
                      </div>
                      {activeBreaks.length > 0 && (
                        <p className={`mt-3 flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs ${t.banner}`}>
                          <AlertCircle className="h-3.5 w-3.5" /> End your current break before starting another.
                        </p>
                      )}

                      {activeBreaks.length > 0 && (
                        <div className="mt-5 space-y-3">
                          <h3 className={`flex items-center gap-1.5 text-sm font-semibold ${t.text}`}><Timer className={`h-4 w-4 ${t.muted}`} /> Current break</h3>
                          {activeBreaks.map((b) => {
                            const elapsed = breakTimers[b.id] || 0;
                            const max = b.break_type === "Dinner" ? 45 : b.break_type === "Smoke" ? 5 : 10;
                            const progress = Math.min(100, (elapsed / 60 / max) * 100);
                            const left = Math.max(0, (max - elapsed / 60) * 60);
                            const over = progress >= 100;
                            return (
                              <div key={b.id} className={`flex items-center gap-4 rounded-xl p-4 ${over ? t.breakOver : t.breakOk}`}>
                                <div className="min-w-0 flex-1">
                                  <div className="mb-2 flex items-center justify-between gap-3">
                                    <span className={`text-sm font-medium ${t.text}`}>{b.break_type} break</span>
                                    <span className="flex items-center gap-3">
                                      <span className={`text-sm font-semibold tabular-nums ${over ? t.tones.rose : t.tones.amber}`}>{fmtElapsed(elapsed)}</span>
                                      {b.break_type === "Dinner" && left > 0 && (
                                        <span className={`text-xs ${t.faint}`}>{Math.floor(left / 60) > 0 ? `${Math.floor(left / 60)}m ` : ""}{Math.floor(left % 60)}s left</span>
                                      )}
                                    </span>
                                  </div>
                                  <Bar_ t={t} tone={over ? "rose" : "amber"} pct={progress} />
                                  {over && <p className={`mt-2 text-xs ${t.tones.rose}`}>Break time exceeded. Extra time is counted as inactivity.</p>}
                                </div>
                                <button onClick={() => handleBreakEnd(b.id)} className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold ${t.endBtn}`}>End break</button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                      <section aria-label="Working hours this month" className={`rounded-2xl p-6 ${t.card}`}>
                        <h2 className={`mb-4 text-base ${t.title}`}>Working hours this month</h2>
                        <ResponsiveContainer width="100%" height={260}>
                          <BarChart data={getMonthlyChartData()}>
                            <CartesianGrid strokeDasharray="3 3" stroke={t.chart.grid} vertical={false} />
                            <XAxis dataKey="date" {...axis} />
                            <YAxis {...axis} unit="h" />
                            <Tooltip cursor={{ fill: t.chart.cursor }} formatter={(v) => `${v}h`} contentStyle={tip} />
                            <Bar dataKey="hours" name="Working hours" fill={t.chart.bar} radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </section>
                      <section aria-label="Status distribution" className={`rounded-2xl p-6 ${t.card}`}>
                        <h2 className={`mb-2 text-base ${t.title}`}>Status this month</h2>
                        {pieData.length ? (
                          <>
                            <ResponsiveContainer width="100%" height={170}>
                              <PieChart>
                                <Pie data={pieData} dataKey="value" innerRadius={42} outerRadius={72} stroke={isDark ? "#11151D" : "#ffffff"} strokeWidth={2}>
                                  {pieData.map((e) => <Cell key={e.name} fill={e.color} />)}
                                </Pie>
                                <Tooltip contentStyle={tip} />
                              </PieChart>
                            </ResponsiveContainer>
                            <ul className="mt-2 space-y-1.5 text-sm">
                              {pieData.map((e) => (
                                <li key={e.name} className="flex items-center justify-between">
                                  <span className={`flex items-center gap-2 ${t.muted}`}><span className="h-2.5 w-2.5 rounded-full" style={{ background: e.color }} />{e.name}</span>
                                  <span className={`font-semibold tabular-nums ${t.text}`}>{e.value}</span>
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : <p className={`mt-3 rounded-lg p-3 text-sm ${t.track} ${t.muted}`}>No attendance recorded this month.</p>}
                      </section>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "sheet" && (
                <div className="mx-auto space-y-6">
                  <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                    <div>
                      <h2 className={`text-2xl ${t.title}`}>Attendance records</h2>
                      <p className={`mt-1 text-sm ${t.muted}`}>
                        {filtered.length} {filtered.length === 1 ? "record" : "records"} in{" "}
                        {new Date(selectedYear, selectedMonth - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => shiftMonth(-1)} className={btn} aria-label="Previous month">←</button>
                      <select aria-label="Month" value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))} className={FIELD}>
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                          <option key={m} value={m}>{new Date(2026, m - 1).toLocaleDateString("en-US", { month: "short" })}</option>
                        ))}
                      </select>
                      <select aria-label="Year" value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} className={FIELD}>
                        {[2024, 2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
                      </select>
                      <button onClick={() => shiftMonth(1)} className={btn} aria-label="Next month">→</button>
                    </div>
                  </div>

                  <section aria-label="Monthly overview" className={`grid grid-cols-2 rounded-2xl lg:grid-cols-4 lg:divide-x ${DIVIDE} ${t.card}`}>
                    <Stat t={t} label="Total hours" value={`${Math.floor(monthTotal / 60)}h ${monthTotal % 60}m`} sub="This month" tone="blue" />
                    <Stat t={t} label="Average per day" value={`${Math.floor(avgMin / 60)}h ${Math.round(avgMin % 60)}m`} sub="Per work day" tone="violet" />
                    <Stat t={t} label="Work days" value={workDays} sub="Present or late" tone="emerald" />
                    <Stat t={t} label="Break time" value={`${Math.floor(monthBreak / 60)}h ${monthBreak % 60}m`} sub="Total this month" tone="amber" />
                  </section>

                  <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                    <button className={chip(statusFilter === "All Status")} aria-pressed={statusFilter === "All Status"} onClick={() => { setStatusFilter("All Status"); setCurrentPage(1); }}>
                      All ({monthlyAttendance.length})
                    </button>
                    {FILTERS.map((f) => (
                      <button key={f} className={chip(statusFilter === f)} aria-pressed={statusFilter === f} onClick={() => { setStatusFilter(f); setCurrentPage(1); }}>
                        {f} ({statusCount[f] || 0})
                      </button>
                    ))}
                  </div>

                  <section className={`overflow-hidden rounded-2xl ${t.card}`}>
                    <div className="overflow-x-auto">
                      <table className={`w-full text-sm ${t.text}`}>
                        <thead className={`text-left text-xs ${t.track} ${t.muted}`}>
                          <tr>
                            {["Date", "Check in", "Check out", "Status", "Working", "Breaks", "Late by", "Overtime"].map((x) => <th key={x} className="px-4 py-3 font-semibold">{x}</th>)}
                            <th className="px-4 py-3 text-center font-semibold">Action</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${DIVIDE}`}>
                          {pageRows.length === 0 ? (
                            <tr><td colSpan="9" className={`px-4 py-10 text-center ${t.muted}`}>No records match this month and filter. Try another status or month.</td></tr>
                          ) : pageRows.map((r) => {
                            const [label, tone] = rowStatus(r);
                            const skip = !r.check_in_time && (r.is_weekend || r.is_company_holiday);
                            return (
                              <tr key={r.id || `absent-${r.attendance_date}`} title={r.is_company_holiday ? r.holiday_title : undefined}
                                className={`${rowTint(r)} transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]`}>
                                <td className="whitespace-nowrap px-4 py-3">
                                  {parseAttendanceDate(r.attendance_date).toLocaleDateString("en-US", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}
                                  {r.is_company_holiday ? <Pill tone="teal" className="ml-2">{r.holiday_title || "Company holiday"}</Pill>
                                    : r.is_weekend ? <Pill className="ml-2">Weekend</Pill> : null}
                                </td>
                                <td className="px-4 py-3">{skip ? dash : !r.check_in_time ? <b className={t.tones.rose}>No check-in</b> : r.check_in_time}</td>
                                <td className="px-4 py-3">{skip || !r.check_in_time ? dash : r.check_out_time || "-"}</td>
                                <td className="px-4 py-3"><Pill tone={tone}>{label}</Pill></td>
                                <td className="px-4 py-3">{r.is_absent ? dash : r.net_working_time_minutes ? `${Math.floor(r.net_working_time_minutes / 60)}h ${r.net_working_time_minutes % 60}m` : "-"}</td>
                                <td className="px-4 py-3">{r.is_absent ? dash : `${r.total_breaks_taken || 0} (${r.total_break_duration_minutes || 0}m)`}</td>
                                <td className="px-4 py-3">{r.is_absent ? dash : r.late_by_minutes ? `${r.late_by_minutes}m` : "-"}</td>
                                <td className="px-4 py-3">{r.is_absent ? dash : r.overtime_minutes > 0 ? <Pill tone="blue">{Math.floor(r.overtime_minutes / 60)}h {r.overtime_minutes % 60}m</Pill> : <span className={t.faint}>-</span>}</td>
                                <td className="px-4 py-3 text-center">
                                  <button onClick={() => { setCorrectionRecord(r); setCorrectionModalOpen(true); }}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${t.iconBtn}`} title="Request attendance correction">
                                    <Edit3 className="h-3.5 w-3.5" /> Correct
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {totalPages > 1 && (
                      <div className={`flex flex-col gap-3 border-t p-4 md:flex-row md:items-center md:justify-between border-[#E6EEF7] dark:border-white/[0.06]`}>
                        <p className={`text-sm ${t.muted}`}>Page {currentPage} of {totalPages} · {filtered.length} records ({RECORDS_PER_PAGE} per page)</p>
                        <div className="flex flex-wrap gap-2">
                          <button className={btn} disabled={currentPage === 1} onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}>Previous</button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button key={p} className={chip(currentPage === p)} aria-pressed={currentPage === p} onClick={() => setCurrentPage(p)}>{p}</button>
                          ))}
                          <button className={btn} disabled={currentPage === totalPages} onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}>Next</button>
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </main>
          </>
        )}
      </div>

      <AttendanceCorrectionModal
        isOpen={correctionModalOpen}
        onClose={() => { setCorrectionModalOpen(false); setCorrectionRecord(null); }}
        record={correctionRecord}
        onSubmitted={() => fetchMonthlyAttendance()}
      />
    </div>
  );
};

export default HRMyAttendance;
export const EmployeeAttendancePage = HRMyAttendance;