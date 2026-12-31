import React, { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import AttendanceCorrectionModal from "./AttendanceCorrectionModal";
import { endpoints } from "../config/api";
import { getBreakElapsedSeconds } from "../utils/breakTimer";
import { useTheme, tokens } from "../utils/theme";
import { calculateProductivityMinutes } from "../utils/productivity";
import {
  emitDesktopMonitorEvent,
  DESKTOP_MONITOR_EVENTS,
} from "../utils/desktopMonitoringEvents";
import EmployeeSidebar from "./EmployeeSidebar";
import { DashboardHeader, RoleBasedNav } from "./DashboardComponents";
import { useAuth } from "../context/AuthContext";
import {
  LogIn,
  LogOut,
  User,
  Activity,
  AlertTriangle,
  Utensils,
  Cigarette,
  Hourglass,
  Flame,
  CalendarDays,
  Coffee,
  ArrowUpRight,
  Sun,
  Moon,
} from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  DefaultTooltipContent,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

/* ------------------------------------------------------------------ */
/* helpers                                                            */
/* ------------------------------------------------------------------ */

const getPakistanDate = () => {
  // Pakistan Standard Time (UTC+5)
  const now = new Date();
  const pkt = new Date(now.getTime() + (5 * 60 + now.getTimezoneOffset()) * 60000);
  return pkt;
};

const productivitySeries = [
  { key: "workingMinutes", label: "Working Hours", color: "#2563eb" },
  { key: "productiveMinutes", label: "Productive", color: "#16a34a" },
  { key: "unproductiveMinutes", label: "Unproductive", color: "#e11d48" },
];

const parseAttendanceDate = (dateStr) => {
  if (typeof dateStr === "string" && dateStr.includes("-")) {
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(dateStr);
};

const formatTimeDisplay = (minutes) => {
  if (!minutes || minutes === 0) return "0m";
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
};

const formatElapsedTime = (seconds) => {
  if (!seconds) return "0:00";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
};

const formatRemainingTime = (seconds) => {
  if (!seconds || seconds <= 0) return "0s";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  if (mins === 0) return `${secs}s left`;
  return `${mins}m ${secs}s left`;
};

const SHIFT_TARGET_MINUTES = 9 * 60;

const BREAK_TYPES = [
  { type: "Smoke", label: "Smoke", icon: Cigarette, maxPerDay: 9, duration: 5 },
  { type: "Dinner", label: "Dinner", icon: Utensils, maxPerDay: 1, duration: 45 },
  { type: "Washroom", label: "Washroom", icon: User, maxPerDay: null, duration: 10 },
  { type: "Prayer", label: "Prayer", icon: Activity, maxPerDay: null, duration: 10 },
];

/* ------------------------------------------------------------------ */
/* presentational pieces                                              */
/* ------------------------------------------------------------------ */

const Ring = ({
  size = 140,
  stroke = 12,
  progress = 0,
  color = "#3b82f6",
  track = "rgba(0,0,0,0.08)",
  children,
}) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(1, progress));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
};

const Card = ({ t, className = "", children }) => (
  <div className={`rounded-3xl border ${t.card} ${className}`}>{children}</div>
);

const SectionTitle = ({ t, icon: Icon, children, right }) => (
  <div className="mb-4 flex items-center justify-between gap-2">
    <div className="flex items-center gap-2">
      {Icon && (
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-600 text-white shadow-sm shadow-blue-500/30">
          <Icon className="h-3.5 w-3.5" />
        </span>
      )}
      <h3 className={`text-sm font-semibold tracking-tight ${t.title}`}>{children}</h3>
    </div>
    {right}
  </div>
);

// Solid card colours, same in light and dark mode (white text on top)
const CARD_COLORS = {
  amber: "bg-gradient-to-br from-[#047d75] to-blue-800",
  blue: "bg-gradient-to-br from-[#047d75] to-blue-800",
  rose: "bg-gradient-to-br from-[#047d75] to-blue-800",
  emerald: "bg-gradient-to-br from-[#047d75] to-blue-800",
};

// Colour of each break button (keys of CARD_COLORS)
const BREAK_TONES = { Smoke: "rose", Dinner: "amber", Washroom: "blue", Prayer: "emerald" };

// Light mode: white stat cards, blue break buttons. Dark mode keeps CARD_COLORS.
const LIGHT_BREAK_COLOR = "bg-gradient-to-br from-[#1a7ad6] to-[#115fac]";

const MiniStat = ({ label, value, sub, tone, icon: Icon }) => {
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

  return (
    <div
      className={`min-w-0 rounded-3xl p-4 sm:p-5 ${
        isDark ? `text-white shadow-md ${CARD_COLORS[tone]}` : `border ${t.card}`
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-[10px] font-semibold uppercase tracking-[0.14em] sm:text-[11px] ${isDark ? "" : t.muted}`}>
          {label}
        </p>
        {Icon && (
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white ${
              isDark ? "bg-white/15" : LIGHT_BREAK_COLOR
            }`}
          >
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${isDark ? "" : t.title}`}>
        {value}
      </p>
      {sub && <p className={`mt-1 break-words text-[11px] sm:text-xs ${isDark ? "" : t.muted}`}>{sub}</p>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* main component                                                     */
/* ------------------------------------------------------------------ */

const EmployeeAttendanceDashboard = () => {
  const { user, role } = useAuth();
  const { isDark, toggle } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;
  const h = t.hero;
  const c = t.chart;

  const employeeId = user?.employeeId || user?.employee_id || user?.id;
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("dashboard");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [attendanceData, setAttendanceData] = useState(null);
  const [monthlyAttendance, setMonthlyAttendance] = useState([]);
  const [productivityAttendance, setProductivityAttendance] = useState([]);
  const [productivityMonth, setProductivityMonth] = useState(() => {
    const date = getPakistanDate();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
  const [isProductivityLoading, setIsProductivityLoading] = useState(true);
  const [productivityError, setProductivityError] = useState("");
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [activeBreaks, setActiveBreaks] = useState([]);
  const [breakTimers, setBreakTimers] = useState({});
  const [loading, setLoading] = useState(true);
  const [chartView, setChartView] = useState("weekly");
  const [productivityChartType, setProductivityChartType] = useState("bar");
  const [hiddenProductivitySeries, setHiddenProductivitySeries] = useState([]);
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [isOverlapWindow, setIsOverlapWindow] = useState(false);
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionRecord, setCorrectionRecord] = useState(null);
  const [isSmall, setIsSmall] = useState(
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );

  useEffect(() => {
    const onResize = () => setIsSmall(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const [leaveSummary, setLeaveSummary] = useState({
    casual: { used: 0, total: 8 },
    sick: { used: 0, total: 8 },
    annual: { used: 0, total: 12 },
  });

  const getEmployeeId = () => employeeId;

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([
      fetchTodayAttendance(),
      fetchPendingCheckout(),
      fetchActiveBreaks(),
      fetchMonthlyAttendance(),
      fetchLeaveBalance(),
    ]).catch((err) => console.error("Initial fetch error:", err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const attendanceRefresh = setInterval(() => {
      fetchTodayAttendance(false);
    }, 30000);
    return () => clearInterval(attendanceRefresh);
  }, [employeeId]);

  useEffect(() => {
    let active = true;
    const loadProductivityAttendance = async () => {
      setIsProductivityLoading(true);
      setProductivityError("");
      setProductivityAttendance([]);

      if (!employeeId || !/^\d{4}-\d{2}$/.test(productivityMonth)) {
        setIsProductivityLoading(false);
        return;
      }

      const [year, month] = productivityMonth.split("-").map(Number);
      try {
        const token = localStorage.getItem("token");
        const response = await fetch(
          endpoints.attendance.monthly(employeeId, year, month),
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const data = await response.json();
        if (!response.ok || !data.success || !Array.isArray(data.data)) {
          throw new Error(data.message || "Could not load productivity analytics.");
        }
        if (active) setProductivityAttendance(data.data);
      } catch (error) {
        console.error("Error fetching productivity attendance:", error);
        if (active) setProductivityError(error.message);
      } finally {
        if (active) setIsProductivityLoading(false);
      }
    };

    loadProductivityAttendance();
    return () => {
      active = false;
    };
  }, [employeeId, productivityMonth]);

  useEffect(() => {
    if (activeBreaks.length === 0) return;
    const updateTimers = () => {
      const newTimers = {};
      activeBreaks.forEach((b) => {
        newTimers[b.id] = getBreakElapsedSeconds(b);
      });
      setBreakTimers(newTimers);
    };
    updateTimers();
    const timerInterval = setInterval(updateTimers, 1000);
    return () => clearInterval(timerInterval);
  }, [activeBreaks]);

  const isInOverlapWindow = () => {
    const now = getPakistanDate();
    const total = now.getHours() * 60 + now.getMinutes();
    return total >= 9 * 60 && total < 21 * 60;
  };

  /* ------------------------- data fetching ------------------------- */

  const fetchPendingCheckout = async () => {
    try {
      const id = getEmployeeId();
      if (!id) {
        setPendingCheckout(null);
        return;
      }
      const response = await fetch(
        `${endpoints.attendance.base}/pending-checkout?employee_id=${id}`,
        { method: "GET", headers: authHeaders() },
      );
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setPendingCheckout(data.data);
          setIsOverlapWindow(isInOverlapWindow());
        } else {
          setPendingCheckout(null);
        }
      } else {
        setPendingCheckout(null);
      }
    } catch (error) {
      console.error("Error checking pending checkout:", error);
      setPendingCheckout(null);
    }
  };

  const fetchTodayAttendance = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const id = getEmployeeId();
      if (!id) {
        if (showLoading) setLoading(false);
        return;
      }

      const response = await fetch(endpoints.attendance.today(id), {
        headers: authHeaders(),
      });
      const data = await response.json();
      if (data.success && data.data) {
        const todayRecord = data.data;
        setAttendanceData(todayRecord);
        setMonthlyAttendance((records) =>
          records.map((record) =>
            String(record.attendance_date).slice(0, 10) ===
            String(todayRecord.attendance_date).slice(0, 10)
              ? { ...record, ...todayRecord }
              : record,
          ),
        );
        setIsCheckedIn(
          data.isCheckedIn ||
            (todayRecord.check_in_time && !todayRecord.check_out_time),
        );
      }
    } catch (error) {
      console.error("Error fetching attendance:", error);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  const fetchMonthlyAttendance = async () => {
    try {
      const id = getEmployeeId();
      if (!id) return;
      const currentMonth = getPakistanDate().getMonth() + 1;
      const currentYear = getPakistanDate().getFullYear();
      const response = await fetch(
        endpoints.attendance.monthly(id, currentYear, currentMonth),
        { headers: authHeaders() },
      );
      const data = await response.json();
      if (data.success) setMonthlyAttendance(data.data || []);
    } catch (error) {
      console.error("[ERROR] Error fetching monthly attendance:", error);
    }
  };

  const fetchActiveBreaks = async () => {
    try {
      const id = getEmployeeId();
      if (!id) return;
      const response = await fetch(endpoints.attendance.ongoingBreaks(id), {
        headers: authHeaders(),
      });
      const data = await response.json();
      if (data.success) {
        const receivedAt = Date.now();
        setActiveBreaks(
          (data.data || []).map((b) => ({ ...b, _durationReceivedAt: receivedAt })),
        );
      }
    } catch (error) {
      console.error("Error fetching active breaks:", error);
    }
  };

  const fetchLeaveBalance = async () => {
    try {
      const id = getEmployeeId();
      if (!id) return;
      const response = await fetch(endpoints.leaves.employeeBalance(id), {
        headers: authHeaders(),
      });
      const data = await response.json();
      if (data.success) {
        setLeaveSummary({
          casual: {
            used: data.casual.used,
            total: data.casual.total,
            remaining: data.casual.remaining,
          },
          sick: {
            used: data.sick.used,
            total: data.sick.total,
            remaining: data.sick.remaining,
          },
          annual: {
            used: data.annual.used,
            total: data.annual.total,
            remaining: data.annual.remaining,
          },
        });
      }
    } catch (error) {
      console.error("[ERROR] Error fetching leave balance:", error);
    }
  };

  /* --------------------------- handlers ---------------------------- */

  const handleCheckIn = async () => {
    try {
      const response = await fetch(endpoints.attendance.checkIn, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          employee_id: getEmployeeId(),
          email: user?.email || "hr@digious.com",
          name: user?.name || "HR Manager",
          device_info: "Web Browser",
        }),
      });
      const data = await response.json();
      if (data.success) {
        setIsCheckedIn(true);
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
    } catch (error) {
      console.error("Check-in error:", error);
      toast.error("Failed to check in");
    }
  };

  const handleCheckOut = async () => {
    try {
      const response = await fetch(endpoints.attendance.checkOut, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ employee_id: getEmployeeId() }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success("Checked out successfully");
        setIsCheckedIn(false);
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.CHECKED_OUT);
        await fetchTodayAttendance();
        await fetchPendingCheckout();
        await fetchMonthlyAttendance();
      } else {
        toast.error(data.message || "Check-out failed");
      }
    } catch (error) {
      console.error("Check-out error:", error);
      toast.error("Failed to check out");
    }
  };

  // Set while a start request is running, so two quick taps can't open two breaks
  const startingBreak = useRef(false);

  const handleBreakStart = async (breakType) => {
    // Only one break can be open at a time
    if (activeBreaks.length > 0) {
      toast.error(`End your ${activeBreaks[0].break_type} break first`);
      return;
    }
    if (startingBreak.current) return;
    startingBreak.current = true;
    try {
      const response = await fetch(endpoints.attendance.breakStart, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          employee_id: getEmployeeId(),
          break_type: breakType,
          reason: `${breakType.charAt(0).toUpperCase() + breakType.slice(1)} break`,
        }),
      });
      const data = await response.json();
      if (data.success) {
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.BREAK_STARTED);
        // Stay locked until the new break is on screen
        await fetchActiveBreaks();
      } else {
        toast.error(data.message || "Failed to start break");
      }
    } catch (error) {
      console.error("Start break error:", error);
      toast.error("Failed to start break");
    } finally {
      startingBreak.current = false;
    }
  };

  const handleBreakEnd = async (breakId) => {
    try {
      const id = getEmployeeId();
      const breakRecord = activeBreaks.find((b) => b.id === breakId);
      if (!breakRecord) {
        toast.error("Break record not found");
        return;
      }

      const durationSeconds = breakTimers[breakId] ?? getBreakElapsedSeconds(breakRecord);
      const duration = Math.max(0, Math.floor(durationSeconds / 60));

      const priorDinner = attendanceData?.dinner_break_duration_minutes || 0;
      const totalDinner =
        breakRecord.break_type === "Dinner" ? priorDinner + duration : duration;

      const maxDuration =
        breakRecord.break_type === "Dinner"
          ? 45
          : breakRecord.break_type === "Smoke"
            ? 5
            : 10;
      const maxSeconds = maxDuration * 60;

      const effectiveSeconds =
        breakRecord.break_type === "Dinner" ? totalDinner * 60 : durationSeconds;
      const remainingSeconds = Math.max(0, maxSeconds - effectiveSeconds);
      const overSeconds = Math.max(0, effectiveSeconds - maxSeconds);

      const response = await fetch(endpoints.attendance.breakEnd, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({
          employee_id: id,
          break_type: breakRecord.break_type,
          break_duration_minutes: totalDinner,
        }),
      });
      const data = await response.json();

      if (data.success) {
        if (overSeconds > 0) {
          toast.error(
            `Break ended! ${formatRemainingTime(overSeconds)} OVER time. Marked as inactivity.`,
            { duration: 5000 },
          );
        } else if (breakRecord.break_type === "Dinner" && remainingSeconds > 0) {
          toast.success(
            `Dinner ended! ${Math.floor(remainingSeconds / 60)}m remaining for later.`,
            { duration: 5000 },
          );
        } else {
          toast.success(
            `Break ended! ${formatRemainingTime(remainingSeconds)} remaining.`,
            { duration: 5000 },
          );
        }
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.BREAK_ENDED);
        fetchActiveBreaks();
        fetchTodayAttendance();
      } else {
        toast.error(data.message || "Failed to end break");
      }
    } catch (error) {
      console.error("End break error:", error);
      toast.error("Failed to end break");
    }
  };

  /* ------------------------- derived values ------------------------ */

  const getWorkingMinutes = () => {
    if (!attendanceData?.check_in_time) return 0;

    const [inH, inM] = attendanceData.check_in_time.split(":").map(Number);
    const inTotal = inH * 60 + inM;

    let outTotal = 0;
    if (attendanceData.check_out_time) {
      const [outH, outM] = attendanceData.check_out_time.split(":").map(Number);
      outTotal = outH * 60 + outM;
    } else {
      const now = getPakistanDate();
      outTotal = now.getHours() * 60 + now.getMinutes();
    }

    if (outTotal >= inTotal) return outTotal - inTotal;
    return 24 * 60 - inTotal + outTotal;
  };

  const getWorkingHours = () => {
    const total = getWorkingMinutes();
    return `${Math.floor(total / 60)}h ${total % 60}m`;
  };

  const getStatusText = () => {
    if (!attendanceData?.check_in_time) return "Not checked in";
    if (attendanceData?.check_out_time) return "Checked out";
    const [hour, min] = attendanceData.check_in_time.split(":").map(Number);
    const mins = hour * 60 + min;
    if (mins >= 9 * 60 && mins < 21 * 60) return "On shift";
    return attendanceData?.status === "Late" ? "On shift · late" : "On shift";
  };

  const getLateText = () => {
    if (attendanceData?.check_in_time) {
      const [hour, min] = attendanceData.check_in_time.split(":").map(Number);
      const mins = hour * 60 + min;
      if (mins >= 9 * 60 && mins < 21 * 60) return "0m";
    }
    return (attendanceData?.late_by_minutes || 0) + "m";
  };

  const calcLiveNetMinutes = (record) => {
    const [hh, mm] = record.check_in_time.split(":").map(Number);
    const inTotal = hh * 60 + mm;
    const now = getPakistanDate();
    const cur = now.getHours() * 60 + now.getMinutes();
    let gross;
    if (inTotal >= 21 * 60) gross = 24 * 60 - inTotal + cur;
    else gross = cur - inTotal >= 0 ? cur - inTotal : 24 * 60 - inTotal + cur;
    return Math.max(0, gross - (record.total_break_duration_minutes || 0));
  };

  const buildChartRows = (rows, labelOpts, filler) => {
    const today = getPakistanDate();
    const map = { ...filler };
    rows.forEach((record) => {
      const d = parseAttendanceDate(record.attendance_date);
      const key = d.toLocaleDateString("en-US", labelOpts);
      let raw = record.net_working_time_minutes || 0;
      if (
        d.toDateString() === today.toDateString() &&
        record.check_in_time &&
        !record.check_out_time
      ) {
        raw = calcLiveNetMinutes(record);
      }
      map[key] = {
        hours: Math.round((raw / 60) * 10) / 10,
        status: record.status,
        raw_minutes: raw,
      };
    });
    return Object.entries(map).map(([date, v]) => ({ date, ...v }));
  };

  const getWeeklyData = () => {
    const today = getPakistanDate();
    const dow = today.getDay();
    const diff = today.getDate() - dow + (dow === 0 ? -6 : 1);
    const start = new Date(getPakistanDate().setDate(diff));
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    end.setHours(23, 59, 59, 999);

    const opts = { weekday: "short", month: "numeric", day: "numeric" };
    const filler = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      filler[d.toLocaleDateString("en-US", opts)] = {
        hours: 0,
        status: "Absent",
        raw_minutes: 0,
      };
    }
    const rows = monthlyAttendance.filter((r) => {
      const d = parseAttendanceDate(r.attendance_date);
      return d >= start && d <= end;
    });
    return buildChartRows(rows, opts, filler);
  };

  const getMonthlyChartData = () => {
    const today = getPakistanDate();
    const opts = { month: "short", day: "numeric" };
    const filler = {};
    for (let i = 1; i <= today.getDate(); i++) {
      const d = new Date(today.getFullYear(), today.getMonth(), i);
      filler[d.toLocaleDateString("en-US", opts)] = {
        hours: 0,
        status: "Absent",
        raw_minutes: 0,
      };
    }
    const rows = monthlyAttendance.filter((r) => {
      const d = parseAttendanceDate(r.attendance_date);
      return (
        d.getFullYear() === today.getFullYear() &&
        d.getMonth() === today.getMonth() &&
        d.getDate() <= today.getDate()
      );
    });
    return buildChartRows(rows, opts, filler);
  };

  const getStatusDistribution = () => {
    const counts = monthlyAttendance.reduce((acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    }, {});
    const COLORS = { Present: "#10b981", Late: "#f59e0b", Absent: "#ef4444", Leave: "#8b5cf6" };
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value,
      color: COLORS[name] || "#64748b",
    }));
  };

  const getProductivityChartData = () => {
    const today = getPakistanDate();
    const [selectedYear, selectedMonth] = productivityMonth.split("-").map(Number);

    return productivityAttendance
      .filter((record) => {
        const recordDate = parseAttendanceDate(record.attendance_date);
        const inSelectedMonth =
          recordDate.getFullYear() === selectedYear &&
          recordDate.getMonth() === selectedMonth - 1;
        const isCurrentMonth =
          selectedYear === today.getFullYear() &&
          selectedMonth === today.getMonth() + 1;
        return (
          inSelectedMonth &&
          (!isCurrentMonth || recordDate.getDate() <= today.getDate())
        );
      })
      .map((record) => {
        const recordDate = parseAttendanceDate(record.attendance_date);
        const date = recordDate.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
        const totalBreakMinutes = Number(record.total_break_duration_minutes) || 0;
        const breakInactivityMinutes = Number(record.break_inactivity_minutes) || 0;
        const desktopIdleMinutes = Number(record.desktop_idle_minutes) || 0;
        const isCurrentSession =
          recordDate.toDateString() === today.toDateString() &&
          record.check_in_time &&
          !record.check_out_time;
        const grossMinutes = isCurrentSession
          ? calcLiveNetMinutes(record) + totalBreakMinutes
          : Number(record.gross_working_time_minutes) ||
            Number(record.net_working_time_minutes) + totalBreakMinutes + breakInactivityMinutes ||
            0;
        const { workingMinutes, productiveMinutes, unproductiveMinutes } =
          calculateProductivityMinutes({
            grossMinutes,
            breakMinutes: totalBreakMinutes,
            idleMinutes: desktopIdleMinutes,
          });

        return {
          date,
          workingMinutes,
          productiveMinutes,
          unproductiveMinutes,
        };
      });
  };

  /* ---------------------------- render ----------------------------- */

  const workedMinutes = getWorkingMinutes();
  const shiftProgress = workedMinutes / SHIFT_TARGET_MINUTES;
  const checkedInNow =
    isCheckedIn || (attendanceData?.check_in_time && !attendanceData?.check_out_time);
  const checkedOut = !!attendanceData?.check_out_time;
  const hasBreakActive = activeBreaks.length > 0;
  const statusDistribution = getStatusDistribution();
  const chartData =
    chartView === "monthly" ? getMonthlyChartData() : getWeeklyData();

  const tzTime = currentTime.toLocaleTimeString("en-US", {
    hourCycle: "h23",
    timeZone: "Asia/Karachi",
  });
  const tzDate = currentTime.toLocaleDateString("en-US", {
    timeZone: "Asia/Karachi",
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const leaveRows = [
    { key: "casual", label: "Casual", color: "#3b82f6" },
    { key: "sick", label: "Sick", color: "#06b6d4" },
    { key: "annual", label: "Annual", color: "#6366f1" },
  ];

  const inactivityParts = [
    ["Smoke", attendanceData?.smoke_inactivity_minutes],
    ["Dinner", attendanceData?.dinner_inactivity_minutes],
    ["Washroom", attendanceData?.washroom_inactivity_minutes],
    ["Prayer", attendanceData?.prayer_inactivity_minutes],
  ].filter(([, v]) => v > 0);

  const tipStyle = {
    backgroundColor: c.tipBg,
    border: `1px solid ${c.tipBorder}`,
    borderRadius: 12,
    fontSize: 12,
    color: c.tipText,
  };
  const axisTick = { fontSize: 11, fill: c.axis };

  const ThemeIcon = isDark ? Sun : Moon;
  const formatProductivityTooltip = (value, name) => [
    formatTimeDisplay(Math.round(value)),
    name,
  ];

  const renderProductivityTooltip = (props) => (
    <DefaultTooltipContent
      {...props}
      payload={(props.payload || []).map((entry) => ({
        ...entry,
        color:
          productivitySeries.find((series) => series.key === entry.dataKey)?.color ||
          entry.color,
      }))}
    />
  );

  const currentDate = getPakistanDate();
  const currentProductivityMonth = `${currentDate.getFullYear()}-${String(
    currentDate.getMonth() + 1,
  ).padStart(2, "0")}`;
  const productivityChartData = getProductivityChartData();

  return (
    <div className={`flex h-[100dvh] ${t.page}`}>
      <EmployeeSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* phone top bar */}
        <div
          className={`flex h-14 shrink-0 items-center justify-between border-b pl-16 pr-4 md:hidden ${t.topbar}`}
        >
          <span className={`text-sm font-semibold ${t.title}`}>My Dashboard</span>
          <button
            onClick={toggle}
            aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${t.iconBtn}`}
          >
            <ThemeIcon className="h-4 w-4" />
          </button>
        </div>

        <DashboardHeader
          title="My Dashboard"
          subtitle="Manage your daily attendance and working hours"
          role={role}
          currentTime={currentTime}
        />
        <RoleBasedNav role={role} />

        <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
          <div className="mx-auto space-y-4 sm:space-y-6">
            {/* pending checkout banner */}
            {pendingCheckout && isOverlapWindow && (
              <div
                className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm ${t.banner}`}
              >
                <AlertTriangle className="h-4 w-4 shrink-0" />
                You have an unfinished shift from a previous day. Check out of it
                before starting a new one.
              </div>
            )}

            {/* ============ HERO ============ */}
            <section
              className={`relative overflow-hidden rounded-3xl p-5 sm:rounded-[2rem] sm:p-8 md:p-10 ${h.wrap}`}
            >
              <div
                className={`pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl ${h.glowA}`}
              />
              <div
                className={`pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full blur-3xl ${h.glowB}`}
              />

              <div className="relative grid items-center gap-8 sm:gap-10 lg:grid-cols-[1.3fr_1fr]">
                {/* left: clock + actions */}
                <div>
                  <div
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${h.pill}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        checkedInNow
                          ? "animate-pulse bg-emerald-300"
                          : checkedOut
                            ? "bg-sky-300"
                            : "bg-white/40"
                      }`}
                    />
                    {getStatusText()}
                    {attendanceData?.check_in_time && (
                      <span className={h.pillSub}>
                        · in at {attendanceData.check_in_time}
                      </span>
                    )}
                  </div>

                  <p className={`mt-5 text-xs sm:mt-6 sm:text-sm ${h.sub}`}>
                    {tzDate} · Pakistan time
                  </p>
                  <p className="mt-1 font-mono text-5xl font-light tracking-tight tabular-nums sm:text-6xl md:text-7xl">
                    {tzTime}
                  </p>

                  {loading ? (
                    <div
                      className={`mt-8 h-14 w-72 max-w-full animate-pulse rounded-2xl ${h.skeleton}`}
                    />
                  ) : (
                    <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
                      <button
                        onClick={handleCheckIn}
                        disabled={!!attendanceData?.check_in_time || checkedOut}
                        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold transition disabled:cursor-not-allowed sm:flex-none ${h.checkIn}`}
                      >
                        <LogIn className="h-4 w-4" />
                        Check in
                      </button>
                      <button
                        onClick={handleCheckOut}
                        disabled={!attendanceData?.check_in_time || checkedOut}
                        className={`inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-semibold transition disabled:cursor-not-allowed sm:flex-none ${h.checkOut}`}
                      >
                        <LogOut className="h-4 w-4" />
                        Check out
                      </button>
                      {checkedOut && (
                        <span className={`self-center text-xs ${h.sub}`}>
                          Checked out at {attendanceData.check_out_time}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* right: shift ring */}
                <div className="flex items-center justify-center gap-6 lg:justify-end">
                  <Ring
                    size={isSmall ? 160 : 190}
                    stroke={isSmall ? 12 : 14}
                    progress={shiftProgress}
                    color={h.ringColor}
                    track={h.ringTrack}
                  >
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${h.sub}`}
                    >
                      Worked
                    </span>
                    <span className="mt-1 text-2xl font-semibold tabular-nums sm:text-3xl">
                      {getWorkingHours()}
                    </span>
                    <span className={`mt-1 text-[11px] ${h.subFaint}`}>of 9h shift</span>
                  </Ring>
                  <div className="hidden space-y-4 xl:block">
                    <div>
                      <p
                        className={`text-[10px] uppercase tracking-[0.16em] ${h.subFaint}`}
                      >
                        Progress
                      </p>
                      <p className="text-xl font-semibold tabular-nums">
                        {Math.min(100, Math.round(shiftProgress * 100))}%
                      </p>
                    </div>
                    <div>
                      <p
                        className={`text-[10px] uppercase tracking-[0.16em] ${h.subFaint}`}
                      >
                        Remaining
                      </p>
                      <p className="text-xl font-semibold tabular-nums">
                        {formatTimeDisplay(
                          Math.max(0, SHIFT_TARGET_MINUTES - workedMinutes),
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ============ KPI STRIP ============ */}
            <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              <MiniStat
                label="Late by"
                value={getLateText()}
                sub="Against shift start"
                tone="amber"
                icon={Hourglass}
              />
              <MiniStat
                label="Breaks today"
                value={attendanceData?.total_breaks_taken || 0}
                sub={`${formatTimeDisplay(
                  attendanceData?.total_break_duration_minutes || 0,
                )} total`}
                tone="blue"
                icon={Coffee}
              />
              <MiniStat
                label="Inactivity"
                value={formatTimeDisplay(
                  attendanceData?.total_inactivity_minutes || 0,
                )}
                sub={
                  inactivityParts.length > 0
                    ? inactivityParts
                        .map(([n, v]) => `${n} ${formatTimeDisplay(v)}`)
                        .join(" · ")
                    : "Nothing flagged"
                }
                tone={
                  attendanceData?.total_inactivity_minutes > 0 ? "rose" : "emerald"
                }
                icon={Flame}
              />
              <MiniStat
                label="Active breaks"
                value={activeBreaks.length}
                sub={hasBreakActive ? "Timer running" : "All clear"}
                tone={hasBreakActive ? "amber" : "blue"}
                icon={Activity}
              />
            </section>

            {/* ============ BREAKS + LEAVE ============ */}
            <section className="grid gap-4 sm:gap-6 lg:grid-cols-[1.4fr_1fr]">
              <Card t={t} className="min-w-0 p-4 sm:p-6">
                <SectionTitle
                  t={t}
                  icon={Coffee}
                  right={
                    hasBreakActive && (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${t.runningChip}`}
                      >
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
                        {activeBreaks.length} running
                      </span>
                    )
                  }
                >
                  Break control
                </SectionTitle>

                {hasBreakActive && (
                  <p className={`mb-3 rounded-xl border px-3 py-2 text-xs font-medium ${t.banner}`}>
                    End your {activeBreaks[0].break_type} break before starting another one.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                  {BREAK_TYPES.map((bt) => {
                    const Icon = bt.icon;
                    const activeBreak = activeBreaks.find(
                      (b) => b.break_type === bt.type,
                    );
                    const isActive = !!activeBreak;

                    let isLimitReached = false;
                    let note = `${bt.duration} min`;
                    let subNote = null;
                    let remaining = null;

                    if (isActive) {
                      const elapsed =
                        breakTimers[activeBreak.id] ??
                        getBreakElapsedSeconds(activeBreak);
                      const used =
                        bt.type === "Dinner"
                          ? (attendanceData?.dinner_break_duration_minutes || 0) * 60 + elapsed
                          : elapsed;
                      remaining = Math.max(0, bt.duration * 60 - used);
                      const over = remaining === 0;

                      note = over ? "Time exceeded" : formatRemainingTime(remaining);
                      subNote = over
                        ? `+${formatElapsedTime(used - bt.duration * 60)} over`
                        : `${formatElapsedTime(used)} / ${bt.duration}m`;
                    } else if (bt.type === "Smoke") {
                      const cnt = attendanceData?.smoke_break_count || 0;
                      isLimitReached = cnt >= 9;
                      note = `${cnt}/9 used`;
                      subNote = `${bt.duration} min each`;
                    } else if (bt.type === "Dinner") {
                      const usedMin = attendanceData?.dinner_break_duration_minutes || 0;
                      const totalMin = bt.duration;
                      const remainingMin = Math.max(0, totalMin - usedMin);

                      if (remainingMin === 0) {
                        isLimitReached = true;
                        note = "Limit reached";
                        subNote = `${usedMin}m / ${totalMin}m used`;
                      } else if (usedMin > 0) {
                        note = `${remainingMin}m left`;
                        subNote = `${usedMin}m / ${totalMin}m used`;
                      } else {
                        note = `${totalMin} min`;
                        subNote = "available";
                      }
                    } else if (bt.type === "Washroom") {
                      note = `${attendanceData?.washroom_break_count || 0}× today`;
                      subNote = `${bt.duration} min each`;
                    } else if (bt.type === "Prayer") {
                      note = `${attendanceData?.prayer_break_count || 0}× today`;
                      subNote = `${bt.duration} min each`;
                    }

                    const disabled =
                      !isCheckedIn ||
                      hasBreakActive ||
                      !!attendanceData?.check_out_time ||
                      isLimitReached;

                    return (
                      <button
                        key={bt.type}
                        onClick={() => handleBreakStart(bt.type)}
                        disabled={disabled}
                        className={`relative flex min-h-[96px] flex-col items-start justify-between rounded-2xl p-3.5 text-left transition sm:min-h-[112px] sm:p-4 ${
                          isDark ? CARD_COLORS[BREAK_TONES[bt.type]] : LIGHT_BREAK_COLOR
                        } text-white ${
                          !disabled
                            ? "hover:-translate-y-0.5 hover:shadow-md"
                            : `cursor-not-allowed ${isActive ? "" : isDark ? "opacity-60" : "opacity-75"}`
                        }`}
                      >
                        <div className="flex w-full items-start justify-between">
                          <Icon
                            className="h-5 w-5"
                          />
                          {isActive && (
                            <span
                              className={`h-2 w-2 animate-pulse rounded-full ${
                                remaining === 0 ? "bg-rose-200 ring-2 ring-white" : "bg-white"
                              }`}
                            />
                          )}
                        </div>
                        <span className="text-sm font-semibold">{bt.label}</span>

                        <div className="mt-auto w-full">
                          <span
                            className="block text-sm font-semibold tabular-nums leading-tight"
                          >
                            {note}
                          </span>
                          {subNote && (
                            <span
                              className="mt-0.5 block text-[10px] tabular-nums"
                            >
                              {subNote}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {hasBreakActive && (
                  <div className="mt-5 space-y-3">
                    {activeBreaks.map((b) => {
                      const elapsed = breakTimers[b.id] || 0;
                      const maxDuration =
                        b.break_type === "Dinner"
                          ? 45
                          : b.break_type === "Smoke"
                            ? 5
                            : 10;
                      const maxSeconds = maxDuration * 60;

                      const priorDinner =
                        attendanceData?.dinner_break_duration_minutes || 0;
                      const effectiveElapsed =
                        b.break_type === "Dinner"
                          ? priorDinner * 60 + elapsed
                          : elapsed;

                      const remainingSeconds = Math.max(
                        0,
                        maxSeconds - effectiveElapsed,
                      );
                      const overSeconds = Math.max(
                        0,
                        effectiveElapsed - maxSeconds,
                      );
                      const progress = Math.min(1, effectiveElapsed / maxSeconds);
                      const over = remainingSeconds === 0;

                      return (
                        <div
                          key={b.id}
                          className={`flex flex-wrap items-center gap-4 rounded-2xl p-4 sm:flex-nowrap sm:gap-5 ${
                            over ? t.breakOver : t.breakOk
                          }`}
                        >
                          <Ring
                            size={90}
                            stroke={8}
                            progress={progress}
                            color={over ? "#f43f5e" : "#f59e0b"}
                            track={t.ringTrack}
                          >
                            <span
                              className={`text-sm font-bold tabular-nums leading-tight ${
                                over ? "text-rose-500" : t.title
                              }`}
                            >
                              {over
                                ? `+${formatElapsedTime(overSeconds)}`
                                : formatElapsedTime(remainingSeconds)}
                            </span>
                            <span
                              className={`text-[9px] font-semibold uppercase tracking-wider ${
                                over ? "text-rose-500" : t.muted
                              }`}
                            >
                              {over ? "Over" : "Left"}
                            </span>
                          </Ring>

                          <div className="min-w-0 flex-1">
                            <p className={`text-sm font-semibold ${t.title}`}>
                              {b.break_type} break
                            </p>
                            {over ? (
                              <p className="mt-0.5 flex items-center gap-1 text-xs text-rose-500">
                                <AlertTriangle className="h-3 w-3" />
                                Exceeded by {formatElapsedTime(overSeconds)}. Extra
                                time is logged as inactivity.
                              </p>
                            ) : (
                              <p className={`mt-0.5 text-xs ${t.muted}`}>
                                {formatRemainingTime(remainingSeconds)} ·{" "}
                                {formatElapsedTime(effectiveElapsed)} of{" "}
                                {maxDuration}m used
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => handleBreakEnd(b.id)}
                            className={`w-full shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm transition sm:w-auto sm:py-2 ${t.endBtn}`}
                          >
                            End break
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {attendanceData?.dinner_inactivity_minutes > 0 && (
                  <p className="mt-4 flex items-center gap-1.5 text-xs text-rose-500">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {formatTimeDisplay(attendanceData.dinner_inactivity_minutes)} of
                    dinner overrun was marked as inactivity.
                  </p>
                )}
              </Card>

              <Card t={t} className="min-w-0 p-4 sm:p-6">
                <SectionTitle t={t} icon={CalendarDays}>
                  Leave balance
                </SectionTitle>
                <div className="space-y-5">
                  {leaveRows.map(({ key, label, color }) => {
                    const { used, total, remaining } = leaveSummary[key];
                    const pct = total ? (used / total) * 100 : 0;
                    return (
                      <div key={key}>
                        <div className="flex items-baseline justify-between">
                          <span className={`text-sm font-medium ${t.text}`}>
                            {label}
                          </span>
                          <span className={`text-sm tabular-nums ${t.faint}`}>
                            <span className={`text-lg font-semibold ${t.title}`}>
                              {used}
                            </span>{" "}
                            / {total}
                          </span>
                        </div>
                        <div
                          className={`mt-2 h-2 overflow-hidden rounded-full ${t.track}`}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{
                              width: `${Math.min(100, pct)}%`,
                              background: color,
                            }}
                          />
                        </div>
                        <p className={`mt-1 text-[11px] ${t.faint}`}>
                          {remaining ?? Math.max(0, total - used)} remaining
                        </p>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </section>

            {/* ============ CHARTS ============ */}
            <section className="grid gap-4 sm:gap-6 lg:grid-cols-[1.6fr_1fr]">
              <Card t={t} className="min-w-0 p-4 sm:p-6">
                <SectionTitle
                  t={t}
                  icon={ArrowUpRight}
                  right={
                    <div className={`flex rounded-xl p-1 ${t.seg}`}>
                      {["weekly", "monthly"].map((v) => (
                        <button
                          key={v}
                          onClick={() => setChartView(v)}
                          className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                            chartView === v ? t.segOn : t.segOff
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  }
                >
                  Working hours
                </SectionTitle>
                <ResponsiveContainer width="100%" height={isSmall ? 220 : 280}>
                  {chartView === "monthly" ? (
                    <AreaChart
                      data={chartData}
                      margin={{ left: -16, right: 8, top: 8 }}
                    >
                      <defs>
                        <linearGradient id="hoursFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={c.areaTop} stopOpacity={0.4} />
                          <stop offset="100%" stopColor={c.areaTop} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="2 4"
                        stroke={c.grid}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="date"
                        tick={axisTick}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={isSmall ? 24 : 12}
                      />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                      <Tooltip
                        formatter={(v) => [`${v}h`, "Worked"]}
                        contentStyle={tipStyle}
                        labelStyle={{ color: c.tipText }}
                        itemStyle={{ color: c.tipText }}
                      />
                      <Area
                        type="monotone"
                        dataKey="hours"
                        stroke={c.area}
                        strokeWidth={2}
                        fill="url(#hoursFill)"
                      />
                    </AreaChart>
                  ) : (
                    <BarChart
                      data={chartData}
                      margin={{ left: -16, right: 8, top: 8 }}
                    >
                      <CartesianGrid
                        strokeDasharray="2 4"
                        stroke={c.grid}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="date"
                        tick={{ ...axisTick, fontSize: isSmall ? 9 : 11 }}
                        axisLine={false}
                        tickLine={false}
                        interval={0}
                      />
                      <YAxis tick={axisTick} axisLine={false} tickLine={false} />
                      <Tooltip
                        formatter={(v) => [`${v}h`, "Worked"]}
                        contentStyle={tipStyle}
                        labelStyle={{ color: c.tipText }}
                        itemStyle={{ color: c.tipText }}
                        cursor={{ fill: c.cursor }}
                      />
                      <Bar dataKey="hours" fill={c.bar} radius={[8, 8, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </Card>

              <Card t={t} className="min-w-0 p-4 sm:p-6">
                <SectionTitle t={t} icon={Activity}>
                  This month
                </SectionTitle>
                {statusDistribution.length === 0 ? (
                  <div
                    className={`flex h-[240px] items-center justify-center text-sm ${t.faint}`}
                  >
                    No attendance recorded yet
                  </div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height={190}>
                      <PieChart>
                        <Pie
                          data={statusDistribution}
                          dataKey="value"
                          innerRadius={55}
                          outerRadius={80}
                          paddingAngle={3}
                          stroke="none"
                        >
                          {statusDistribution.map((e, i) => (
                            <Cell key={i} fill={e.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={tipStyle}
                          labelStyle={{ color: c.tipText }}
                          itemStyle={{ color: c.tipText }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <ul className="mt-2 space-y-2">
                      {statusDistribution.map((e) => (
                        <li
                          key={e.name}
                          className="flex items-center justify-between text-sm"
                        >
                          <span className={`flex items-center gap-2 ${t.muted}`}>
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ background: e.color }}
                            />
                            {e.name}
                          </span>
                          <span className={`font-semibold tabular-nums ${t.title}`}>
                            {e.value}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </Card>
            </section>

            {/* ============ PRODUCTIVITY ============ */}
            <div className="mt-8 space-y-6">
              <Card t={t} className="min-w-0 overflow-hidden p-4 sm:p-6">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className={`text-lg ${t.title}`}>
                      Daily Productivity
                    </h3>
                    <p className={`mt-1 text-sm ${t.muted}`}>
                      Compare working, productive, and unproductive time by day
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="productivity-month"
                      className={`text-sm font-medium ${t.text}`}
                    >
                      Month
                    </label>
                    <input
                      id="productivity-month"
                      type="month"
                      value={productivityMonth}
                      max={currentProductivityMonth}
                      onChange={(event) => {
                        if (/^\d{4}-\d{2}$/.test(event.target.value)) {
                          setProductivityMonth(event.target.value);
                        }
                      }}
                      className={`rounded-xl border px-3 py-2 text-sm shadow-sm outline-none transition focus:ring-4 ${
                        isDark
                          ? "border-white/10 bg-white/[0.04] text-slate-100 focus:border-sky-400 focus:ring-sky-400/25"
                          : "border-[#D6E3F1] bg-white text-[#10243C] focus:border-[#1670C9] focus:ring-[#1670C9]/20"
                      }`}
                    />
                    <div
                      className={`inline-flex gap-1 rounded-xl ${t.seg}`}
                      role="group"
                      aria-label="Daily productivity chart type"
                    >
                      {["bar", "line"].map((type) => (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={productivityChartType === type}
                          onClick={() => setProductivityChartType(type)}
                          className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                            productivityChartType === type ? t.segOn : t.segOff
                          }`}
                        >
                          {type === "bar" ? "Bar" : "Line"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                {productivityError ? (
                  <p role="alert" className={`py-12 text-center text-sm ${t.tones.rose}`}>
                    {productivityError}
                  </p>
                ) : isProductivityLoading ? (
                  <p role="status" className={`py-12 text-center text-sm ${t.muted}`}>
                    Loading productivity analytics...
                  </p>
                ) : productivityChartData.length === 0 ? (
                  <p className={`py-12 text-center text-sm ${t.muted}`}>
                    No productivity data for this month.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={340}>
                    {productivityChartType === "bar" ? (
                      <BarChart
                        data={productivityChartData}
                        margin={{ top: 12, right: 12, left: 8, bottom: 8 }}
                        barCategoryGap="24%"
                        barGap={3}
                      >
                        <defs>
                          <linearGradient
                            id="working-hours-gradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor="#60a5fa" />
                            <stop offset="100%" stopColor="#2563eb" />
                          </linearGradient>
                          <linearGradient
                            id="productive-time-gradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor="#4ade80" />
                            <stop offset="100%" stopColor="#16a34a" />
                          </linearGradient>
                          <linearGradient
                            id="unproductive-time-gradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop offset="0%" stopColor="#fb7185" />
                            <stop offset="100%" stopColor="#e11d48" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          stroke={c.grid}
                          strokeDasharray="4 4"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="date"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: c.axis, fontSize: 12 }}
                          minTickGap={16}
                        />
                        <YAxis
                          tickFormatter={(value) =>
                            formatTimeDisplay(Math.round(value))
                          }
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: c.axis, fontSize: 12 }}
                          width={58}
                        />
                        <Tooltip
                          cursor={{ fill: c.cursor, fillOpacity: 0.5 }}
                          formatter={formatProductivityTooltip}
                          content={renderProductivityTooltip}
                          contentStyle={tipStyle}
                          labelStyle={{ color: c.tipText, fontWeight: 700 }}
                          itemStyle={{ fontSize: 12 }}
                        />
                        <Bar
                          dataKey="workingMinutes"
                          hide={hiddenProductivitySeries.includes("workingMinutes")}
                          fill="url(#working-hours-gradient)"
                          name="Working Hours"
                          radius={[6, 6, 1, 1]}
                          maxBarSize={14}
                        />
                        <Bar
                          dataKey="productiveMinutes"
                          hide={hiddenProductivitySeries.includes("productiveMinutes")}
                          fill="url(#productive-time-gradient)"
                          name="Productive"
                          radius={[6, 6, 1, 1]}
                          maxBarSize={14}
                        />
                        <Bar
                          dataKey="unproductiveMinutes"
                          hide={hiddenProductivitySeries.includes(
                            "unproductiveMinutes",
                          )}
                          fill="url(#unproductive-time-gradient)"
                          name="Unproductive"
                          radius={[6, 6, 1, 1]}
                          maxBarSize={14}
                        />
                      </BarChart>
                    ) : (
                      <LineChart
                        data={productivityChartData}
                        margin={{ top: 12, right: 16, left: 8, bottom: 8 }}
                      >
                        <CartesianGrid
                          stroke={c.grid}
                          strokeDasharray="4 4"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="date"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: c.axis, fontSize: 12 }}
                          minTickGap={16}
                        />
                        <YAxis
                          tickFormatter={(value) =>
                            formatTimeDisplay(Math.round(value))
                          }
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: c.axis, fontSize: 12 }}
                          width={58}
                        />
                        <Tooltip
                          cursor={{ stroke: "#94a3b8", strokeDasharray: "4 4" }}
                          formatter={formatProductivityTooltip}
                          content={renderProductivityTooltip}
                          contentStyle={tipStyle}
                          labelStyle={{ color: c.tipText, fontWeight: 700 }}
                          itemStyle={{ fontSize: 12 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="workingMinutes"
                          hide={hiddenProductivitySeries.includes("workingMinutes")}
                          stroke="#3b82f6"
                          strokeWidth={3}
                          name="Working Hours"
                          dot={{ r: 2, fill: "#3b82f6", strokeWidth: 0 }}
                          activeDot={{ r: 6, stroke: c.tipBg, strokeWidth: 2 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="productiveMinutes"
                          hide={hiddenProductivitySeries.includes("productiveMinutes")}
                          stroke="#22c55e"
                          strokeWidth={3}
                          name="Productive"
                          dot={{ r: 2, fill: "#22c55e", strokeWidth: 0 }}
                          activeDot={{ r: 6, stroke: c.tipBg, strokeWidth: 2 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="unproductiveMinutes"
                          hide={hiddenProductivitySeries.includes(
                            "unproductiveMinutes",
                          )}
                          stroke="#ef4444"
                          strokeWidth={3}
                          name="Unproductive"
                          dot={{ r: 2, fill: "#ef4444", strokeWidth: 0 }}
                          activeDot={{ r: 6, stroke: c.tipBg, strokeWidth: 2 }}
                        />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                )}
                {!productivityError &&
                  !isProductivityLoading &&
                  productivityChartData.length > 0 && (
                    <div
                      className="flex flex-wrap justify-center gap-x-4 gap-y-2 pt-3"
                      role="group"
                      aria-label="Daily productivity series"
                    >
                      {productivitySeries.map(({ key, label, color }) => {
                        const visible = !hiddenProductivitySeries.includes(key);
                        return (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={visible}
                            onClick={() =>
                              setHiddenProductivitySeries((hidden) =>
                                hidden.includes(key)
                                  ? hidden.filter((item) => item !== key)
                                  : [...hidden, key],
                              )
                            }
                            className={`inline-flex items-center gap-2 rounded text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                              visible ? "" : "opacity-50 line-through"
                            }`}
                            style={{ color }}
                          >
                            <span
                              className="h-2 w-2 rounded-full bg-current"
                              aria-hidden="true"
                            />
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                <div className="mt-5 grid gap-3 pt-1 sm:grid-cols-3">
                  <div className={`rounded-xl border p-4 ${isDark ? "border-sky-400/20 bg-sky-400/10" : "border-blue-100 bg-blue-50/70"}`}>
                    <p className={`text-xs font-bold uppercase tracking-wide ${t.tones.blue}`}>
                      Working Hours
                    </p>
                    <p className={`mt-2 text-sm font-semibold ${t.title}`}>
                      Elapsed time from check-in to check-out
                    </p>
                    <p className={`mt-1 text-xs ${t.muted}`}>Gross tracked time</p>
                  </div>
                  <div className={`rounded-xl border p-4 ${isDark ? "border-emerald-400/20 bg-emerald-400/10" : "border-emerald-100 bg-emerald-50/70"}`}>
                    <p className={`text-xs font-bold uppercase tracking-wide ${t.tones.emerald}`}>
                      Productive Time
                    </p>
                    <p className={`mt-2 text-sm font-semibold ${t.title}`}>
                      Working Hours - Breaks - Idle Time
                    </p>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Productive time cannot be less than zero
                    </p>
                  </div>
                  <div className={`rounded-xl border p-4 ${isDark ? "border-rose-400/20 bg-rose-400/10" : "border-rose-100 bg-rose-50/70"}`}>
                    <p className={`text-xs font-bold uppercase tracking-wide ${t.tones.rose}`}>
                      Unproductive Time
                    </p>
                    <p className={`mt-2 text-sm font-semibold ${t.title}`}>
                      Breaks + Idle Time
                    </p>
                    <p className={`mt-1 text-xs ${t.muted}`}>
                      Total break duration plus desktop idle time
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </main>
      </div>

      <AttendanceCorrectionModal
        isOpen={correctionModalOpen}
        onClose={() => {
          setCorrectionModalOpen(false);
          setCorrectionRecord(null);
        }}
        record={correctionRecord}
        onSubmitted={() => fetchMonthlyAttendance()}
      />
    </div>
  );
};

export default EmployeeAttendanceDashboard;