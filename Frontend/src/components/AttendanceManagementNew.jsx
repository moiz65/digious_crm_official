// AttendanceManagement.jsx - Filter by Employee Status (Active/Inactive)
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { endpoints } from "../config/api";
import PagePreloader from "./PagePreloader";
import { useTheme, tokens } from "../utils/theme";
import { DashboardHeader } from "../components/DashboardComponents";
import {
  CheckCircle,
  Clock,
  Download,
  Search,
  Eye,
  RefreshCw,
  Activity,
  Coffee,
  LogIn,
  LogOut,
  AlertCircle,
  Calendar,
  UserCheck,
  UserX,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  FilterX,
  Building2,
  UserCog,
  SlidersHorizontal,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000";

const formatTimeShort = (timeStr) => {
  if (!timeStr || timeStr === "N/A" || timeStr === "-") return "-";
  const parts = String(timeStr).split(":");
  if (parts.length >= 2) return `${parts[0]}:${parts[1]}`;
  return timeStr;
};

const formatMinutesShort = (mins) => {
  const n = Number(mins) || 0;
  if (n <= 0) return "0m";
  const h = Math.floor(n / 60);
  const m = Math.round(n % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

const formatLocalDateKey = (dateValue) => {
  if (typeof dateValue === "string" && /^\d{4}-\d{2}-\d{2}/.test(dateValue)) {
    return dateValue.slice(0, 10);
  }
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

// Months are compared as one number, so year changes need no special cases
const monthIndex = (month, year) => year * 12 + (month - 1);
const fromMonthIndex = (i) => ({ month: (i % 12) + 1, year: Math.floor(i / 12) });
const currentMonthIndex = () => monthIndex(new Date().getMonth() + 1, new Date().getFullYear());
const MONTHS_BACK = 36; // how far back the Monthly tab can go

const downloadCSV = (filename, rows) => {
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
};

/* ------------------------------------------------------------------ */
/* Theme                                                               */
/* ------------------------------------------------------------------ */

const pageExt = {
  light: {
    line: "border-[#DCE7F3]",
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
    sidebar: "bg-white border-r border-[#DCE7F3]",
    series: {
      present: "#059669",
      late: "#f59e0b",
      absent: "#e11d48",
      active: "#1670C9",
      avg: "#7c3aed",
    },
    pill: {
      present: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
      late: "bg-amber-50 text-amber-700 ring-amber-600/20",
      absent: "bg-rose-50 text-rose-700 ring-rose-600/20",
      ml: "bg-violet-50 text-violet-700 ring-violet-600/20",
      holiday: "bg-teal-50 text-teal-700 ring-teal-600/20",
      leave: "bg-sky-50 text-sky-700 ring-sky-600/20",
      neutral: "bg-slate-100 text-slate-600 ring-slate-500/20",
    },
    dot: {
      present: "bg-emerald-500",
      late: "bg-amber-500",
      absent: "bg-rose-500",
      ml: "bg-violet-500",
      holiday: "bg-teal-500",
      leave: "bg-sky-500",
      neutral: "bg-slate-400",
    },
    holidayRow: "bg-teal-50/60",
  },
  dark: {
    line: "border-white/[0.04]",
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
    sidebar: "bg-[#0B0F16] border-r border-[grey/[0.04]]",
    series: {
      present: "#199e70",
      late: "#c98500",
      absent: "#e0527a",
      active: "#38a3f5",
      avg: "#9085e9",
    },
    pill: {
      present: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
      late: "bg-amber-500/15 text-amber-300 ring-amber-400/20",
      absent: "bg-rose-500/15 text-rose-300 ring-rose-400/20",
      ml: "bg-violet-500/15 text-violet-300 ring-violet-400/20",
      holiday: "bg-teal-500/15 text-teal-300 ring-teal-400/20",
      leave: "bg-sky-500/15 text-sky-300 ring-sky-400/20",
      neutral: "bg-white/10 text-slate-300 ring-white/10",
    },
    dot: {
      present: "bg-emerald-400",
      late: "bg-amber-400",
      absent: "bg-rose-400",
      ml: "bg-violet-400",
      holiday: "bg-teal-400",
      leave: "bg-sky-400",
      neutral: "bg-slate-500",
    },
    holidayRow: "bg-teal-500/[0.07]",
  },
};

const useT = () => {
  const { theme, isDark } = useTheme();
  return { T: { ...tokens[theme], ...pageExt[theme] }, isDark };
};

const statusKey = (status) => {
  switch (status) {
    case "Present":
      return "present";
    case "Late":
    case "Present (Late)":
      return "late";
    case "Absent":
      return "absent";
    case "ML":
      return "ml";
    case "Paid Holiday":
      return "holiday";
    case "Leave":
    case "On Leave":
      return "leave";
    default:
      return "neutral";
  }
};

const isRecordAbsent = (r) =>
  !r.check_in_time || r.status === "Absent" || r.is_absent === true;

/* ------------------------------------------------------------------ */
/* Small shared pieces                                                 */
/* ------------------------------------------------------------------ */

const StatusPill = ({ status, T }) => {
  const k = statusKey(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${T.pill[k]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${T.dot[k]}`} />
      {status || "Unknown"}
    </span>
  );
};

const EmployeeStatusPill = ({ status, T }) => {
  const s = status || "Active";
  const k = s === "Active" ? "present" : s === "Inactive" ? "absent" : "neutral";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${T.pill[k]}`}
    >
      {s}
    </span>
  );
};

const Avatar = ({ name, size = "h-10 w-10" }) => (
  <span
    className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 text-sm font-bold text-white shadow-sm`}
  >
    {name?.charAt(0)?.toUpperCase() || "U"}
  </span>
);

const Switch = ({ checked, onChange, label, T }) => (
  <label
    className={`flex cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium ${T.soft} ${T.text}`}
  >
    <span className="min-w-0 truncate">{label}</span>
    <span className="relative inline-flex h-5 w-9 shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span className="absolute inset-0 rounded-full bg-slate-300 transition peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500/40 dark:bg-slate-600" />
      <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
    </span>
  </label>
);

const StatTile = ({ icon: Icon, color, value, label, hint, T }) => (
  <div className={`relative min-w-0 overflow-hidden rounded-3xl p-4 sm:p-5 ${T.card}`}>
    <span
      className="absolute -right-6 -top-6 h-24 w-24 rounded-full"
      style={{ background: `${color}14` }}
    />
    <div className="relative flex items-center justify-between gap-2">
      <p className={`truncate text-[11px] font-semibold uppercase tracking-wider ${T.muted}`}>{label}</p>
      <span className="shrink-0 rounded-2xl p-2.5" style={{ color, background: `${color}1F` }}>
        <Icon className="h-5 w-5" />
      </span>
    </div>
    <p className={`relative mt-2 text-3xl font-black tabular-nums sm:text-4xl ${T.title}`}>{value}</p>
    <p className={`relative mt-1 min-h-[1rem] truncate text-[11px] ${T.faint}`}>{hint}</p>
  </div>
);

const Th = ({ children, className = "" }) => (
  <th
    className={`whitespace-nowrap px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider lg:px-5 ${className}`}
  >
    {children}
  </th>
);

const EmptyRow = ({ colSpan, text, T }) => (
  <tr>
    <td colSpan={colSpan} className={`px-6 py-14 text-center text-sm ${T.muted}`}>
      {text}
    </td>
  </tr>
);

const EmptyCard = ({ text, T }) => (
  <div className={`rounded-2xl px-6 py-12 text-center text-sm ${T.card} ${T.muted}`}>{text}</div>
);

const FieldLabel = ({ icon: Icon, children, T }) => (
  <label className={`mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${T.muted}`}>
    {Icon && <Icon className="h-3.5 w-3.5" />}
    {children}
  </label>
);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const AttendanceManagement = () => {
  const { T } = useT();

  // Data
  const [attendanceData, setAttendanceData] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All Departments");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedActiveStatus, setSelectedActiveStatus] = useState("Active");

  // Date
  const [viewMode, setViewMode] = useState("today");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // Monthly detail
  const [selectedEmployeeForMonthly, setSelectedEmployeeForMonthly] = useState(null);
  const [monthlyAttendanceRecords, setMonthlyAttendanceRecords] = useState([]);
  const [monthlyHolidays, setMonthlyHolidays] = useState({
    month: null,
    year: null,
    entries: [],
  });
  const [showMonthlyDetail, setShowMonthlyDetail] = useState(false);
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [detailMonth, setDetailMonth] = useState(new Date().getMonth() + 1);
  const [detailYear, setDetailYear] = useState(new Date().getFullYear());

  // Misc
  const [liveUpdates, setLiveUpdates] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Layout state
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  // Refs
  const mountedRef = useRef(true);
  const monthlyRequestRef = useRef(0);

  const token = useMemo(() => localStorage.getItem("token"), []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /* ---------------------------- Fetchers ---------------------------- */

  const fetchAllEmployees = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/v1/employees?limit=1000`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (result.success && result.data) {
        const activeOnly = result.data.filter(
          (e) => String(e.status || "Active").toLowerCase() === "active",
        );
        if (mountedRef.current) setAllEmployees(activeOnly);
        return activeOnly;
      }
      return [];
    } catch (error) {
      console.error("Error fetching employees:", error);
      return [];
    }
  }, [token]);

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      let attendanceRecords = [];

      if (viewMode === "today") {
        const employees = await fetchAllEmployees();

        const attendancePromises = employees.map(async (employee) => {
          const empId = employee.id || employee._id;
          try {
            const response = await fetch(`${API_BASE}/api/v1/attendance/today/${empId}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const result = await response.json();
            if (result.success && result.data) {
              return {
                ...result.data,
                name: employee.name,
                email: employee.email,
                department: employee.department,
                employee_id: employee.employee_id || employee.id,
                _id: employee.id || employee._id,
                employee_status: employee.status || "Active",
              };
            }
            return {
              id: `absent-${employee.id || employee._id}`,
              employee_id: employee.employee_id || employee.id,
              _id: employee.id || employee._id,
              name: employee.name,
              email: employee.email,
              department: employee.department,
              employee_status: employee.status || "Active",
              attendance_date: new Date().toISOString().split("T")[0],
              check_in_time: null,
              check_out_time: null,
              status: "Absent",
              is_absent: true,
              late_by_minutes: 0,
              net_working_time_minutes: 0,
              total_breaks_taken: 0,
              total_break_duration_minutes: 0,
              on_time: 0,
              overtime_minutes: 0,
              breaks: [],
            };
          } catch (err) {
            console.error(`Error fetching attendance for ${employee.name}:`, err);
            return null;
          }
        });

        const results = await Promise.all(attendancePromises);
        attendanceRecords = results.filter((r) => r !== null);
        if (mountedRef.current) setAttendanceData(attendanceRecords);
      } else if (viewMode === "monthly") {
        const employees = await fetchAllEmployees();
        if (mountedRef.current) {
          setAttendanceData(
            employees.map((emp) => ({
              ...emp,
              _id: emp.id || emp._id,
              employee_status: emp.status || "Active",
              total_present: 0,
              total_absent: 0,
              total_late: 0,
              total_working_hours: 0,
            })),
          );
        }
      }
    } catch (error) {
      console.error("Error fetching attendance:", error);
      if (mountedRef.current) setAttendanceData([]);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [viewMode, token, fetchAllEmployees]);

  const fetchEmployeeMonthlyAttendance = useCallback(
    async (employee, month, year) => {
      const employeeId = employee?._id || employee?.id;
      let actualEmployeeId = employeeId;

      if (!actualEmployeeId) {
        const foundEmployee = allEmployees.find(
          (emp) => emp.employee_id === employee?.employee_id || emp.id === employee?._id,
        );
        if (foundEmployee) actualEmployeeId = foundEmployee.id || foundEmployee._id;
      }

      if (!actualEmployeeId) {
        console.error("No employee ID found in:", employee);
        setMonthlyAttendanceRecords([]);
        setShowMonthlyDetail(true);
        setMonthlyLoading(false);
        return;
      }

      const requestId = ++monthlyRequestRef.current;
      const m = month || detailMonth || selectedMonth;
      const y = year || detailYear || selectedYear;

      setMonthlyLoading(true);
      setMonthlyHolidays({ month: m, year: y, entries: [] });
      setShowMonthlyDetail(true);

      try {
        try {
          const calendarResponse = await fetch(endpoints.companyCalendar.byMonth(y, m));
          const calendarResult = await calendarResponse.json();
          if (
            calendarResponse.ok &&
            calendarResult.success &&
            requestId === monthlyRequestRef.current
          ) {
            setMonthlyHolidays({
              month: m,
              year: y,
              entries: (calendarResult.data || []).filter((entry) => entry.type === "holiday"),
            });
          }
        } catch (calendarError) {
          console.error("Error fetching company calendar:", calendarError);
        }

        const url = `${API_BASE}/api/v1/attendance/monthly/${actualEmployeeId}?year=${y}&month=${m}`;
        const response = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const result = await response.json();

        if (requestId !== monthlyRequestRef.current) return;

        if (result.success && result.data) {
          let records = [];
          if (Array.isArray(result.data)) records = result.data;
          else if (result.data.attendance) records = result.data.attendance;
          else if (result.data.records) records = result.data.records;
          else records = [result.data];
          setMonthlyAttendanceRecords(records.filter((r) => r != null));
        } else {
          console.warn("No attendance data found or API error:", result);
          setMonthlyAttendanceRecords([]);
        }
      } catch (error) {
        console.error("Error fetching monthly attendance:", error);
        if (requestId === monthlyRequestRef.current) setMonthlyAttendanceRecords([]);
      } finally {
        if (requestId === monthlyRequestRef.current) setMonthlyLoading(false);
      }
    },
    [selectedMonth, selectedYear, detailMonth, detailYear, token, allEmployees],
  );

  /* --------------------------- Effects ----------------------------- */

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  useEffect(() => {
    if (!autoRefresh || viewMode !== "today") return;
    const interval = setInterval(fetchAttendance, 30000);
    return () => clearInterval(interval);
  }, [fetchAttendance, autoRefresh, viewMode]);

  /* -------------------------- Derived data ------------------------- */

  const departments = useMemo(() => {
    const depts = new Set(attendanceData.map((r) => r.department).filter(Boolean));
    return ["All Departments", ...Array.from(depts)];
  }, [attendanceData]);

  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendanceData.filter((record) => {
      const matchesSearch =
        !q ||
        record.name?.toLowerCase().includes(q) ||
        record.email?.toLowerCase().includes(q) ||
        record.department?.toLowerCase().includes(q) ||
        (record.employee_id && String(record.employee_id).toLowerCase().includes(q));

      const matchesDepartment =
        selectedDepartment === "All Departments" || record.department === selectedDepartment;

      let matchesStatus = selectedStatus === "All";
      if (viewMode === "today" && selectedStatus !== "All") {
        if (selectedStatus === "Absent") matchesStatus = isRecordAbsent(record);
        else if (selectedStatus === "Late") matchesStatus = record.status === "Late";
        else if (selectedStatus === "ML") matchesStatus = record.status === "ML";
        else if (selectedStatus === "Leave")
          matchesStatus = record.status === "Leave" || record.status === "On Leave";
        else if (selectedStatus === "Present")
          matchesStatus = record.status === "Present" && !!record.check_in_time;
        else matchesStatus = record.status === selectedStatus;
      } else if (viewMode === "monthly") {
        matchesStatus = true;
      }

      let matchesActiveStatus = selectedActiveStatus === "All";
      if (selectedActiveStatus !== "All") {
        matchesActiveStatus = (record.employee_status || "Active") === selectedActiveStatus;
      }

      return matchesSearch && matchesDepartment && matchesStatus && matchesActiveStatus;
    });
  }, [attendanceData, searchQuery, selectedDepartment, selectedStatus, selectedActiveStatus, viewMode]);

  const stats = useMemo(() => {
    if (viewMode !== "today") return null;

    const s = attendanceData.reduce(
      (acc, r) => {
        const absent = isRecordAbsent(r);
        if (r.status === "Present" && r.check_in_time) acc.present++;
        if (absent) acc.absent++;
        if (r.check_out_time === null && r.status === "Present" && r.check_in_time) acc.active++;
        if (r.check_out_time !== null || absent) acc.inactive++;
        acc.totalBreaks += r.total_breaks_taken || 0;
        acc.totalWorkMinutes += r.net_working_time_minutes || 0;
        if (r.late_by_minutes > 0) acc.late++;
        if (r.on_time === 1) acc.onTime++;
        return acc;
      },
      { present: 0, absent: 0, active: 0, inactive: 0, totalBreaks: 0, totalWorkMinutes: 0, late: 0, onTime: 0 },
    );

    s.avgWorkingHours =
      attendanceData.length > 0
        ? (s.totalWorkMinutes / attendanceData.length / 60).toFixed(1)
        : "0.0";
    return s;
  }, [attendanceData, viewMode]);

  /* --------------------------- Handlers ---------------------------- */

  const goToPreviousDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    setSelectedDate(d);
  };
  const goToNextDay = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 1);
    setSelectedDate(d);
  };

  const getDateDisplay = () => {
    if (viewMode === "today") {
      return selectedDate.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }
    return new Date(selectedYear, selectedMonth - 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  const handleViewMonthlyAttendance = (employee) => {
    setSelectedEmployeeForMonthly(employee);
    setDetailMonth(selectedMonth);
    setDetailYear(selectedYear);
    fetchEmployeeMonthlyAttendance(employee, selectedMonth, selectedYear);
  };

  // Used by both the Monthly tab picker and the employee detail picker
  const handleDetailMonthChange = (month, year) => {
    const latest = currentMonthIndex();
    const index = Math.min(Math.max(monthIndex(month, year), latest - MONTHS_BACK), latest);
    ({ month, year } = fromMonthIndex(index));
    setSelectedMonth(month);
    setSelectedYear(year);
    setDetailMonth(month);
    setDetailYear(year);
    if (selectedEmployeeForMonthly) {
      fetchEmployeeMonthlyAttendance(selectedEmployeeForMonthly, month, year);
    }
  };

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (searchQuery) n++;
    if (selectedDepartment !== "All Departments") n++;
    if (selectedStatus !== "All" && viewMode === "today") n++;
    if (selectedActiveStatus !== "Active") n++;
    return n;
  }, [searchQuery, selectedDepartment, selectedStatus, selectedActiveStatus, viewMode]);

  const filtersActive = activeFilterCount > 0;

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedDepartment("All Departments");
    setSelectedStatus("All");
    setSelectedActiveStatus("Active");
  };

  const exportReport = () => {
    if (viewMode === "today") {
      downloadCSV(`attendance_${formatLocalDateKey(new Date())}.csv`, [
        [
          "Emp ID",
          "Name",
          "Email",
          "Department",
          "Date",
          "Check In",
          "Check Out",
          "Breaks",
          "Break Minutes",
          "Working Minutes",
          "Status",
          "Employee Status",
        ],
        ...filteredData.map((r) => [
          r.employee_id,
          r.name,
          r.email,
          r.department,
          r.attendance_date,
          formatTimeShort(r.check_in_time),
          formatTimeShort(r.check_out_time),
          r.total_breaks_taken || 0,
          r.total_break_duration_minutes || 0,
          r.net_working_time_minutes || 0,
          r.status,
          r.employee_status,
        ]),
      ]);
    } else {
      downloadCSV("employees.csv", [
        ["Emp ID", "Name", "Email", "Department", "Employee Status"],
        ...filteredData.map((e) => [
          e.employee_id || e.id,
          e.name,
          e.email,
          e.department,
          e.employee_status,
        ]),
      ]);
    }
  };

  const selectClass = `w-full rounded-2xl px-3.5 py-2.5 text-sm font-medium ${T.input}`;

  /* ---------------------------- Render ----------------------------- */

  const chips = [
    searchQuery && { label: `Search: ${searchQuery}`, clear: () => setSearchQuery("") },
    selectedDepartment !== "All Departments" && {
      label: selectedDepartment,
      clear: () => setSelectedDepartment("All Departments"),
    },
    viewMode === "today" && selectedStatus !== "All" && {
      label: `Status: ${selectedStatus}`,
      clear: () => setSelectedStatus("All"),
    },
    selectedActiveStatus !== "Active" && {
      label: `Employee: ${selectedActiveStatus}`,
      clear: () => setSelectedActiveStatus("Active"),
    },
  ].filter(Boolean);

  const heroBtn = `inline-flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${T.btnGhost}`;

  return (
    <div className={`min-h-screen ${T.page}`}>
      {/* ============ Header — same DashboardHeader used in SuperAdminDashboard ============ */}
      <DashboardHeader
        title="Attendance Management"
        subtitle={`${getDateDisplay()} • Showing ${filteredData.length} of ${attendanceData.length} records`}
      />

      {/* ============ Header card (view controls) ============ */}
      <header className="px-4 pt-5 sm:px-6 lg:px-10">
        <div className={`mx-auto rounded-3xl p-5 sm:p-6 ${T.card}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className={`flex items-center gap-2 text-xs font-medium ${T.muted}`}>
                <Calendar className="h-3.5 w-3.5" />
                {getDateDisplay()}
              </p>
              <p className={`mt-2 flex items-center gap-2 text-sm ${T.muted}`}>
                <Users className="h-4 w-4" />
                Showing {filteredData.length} of {attendanceData.length} records
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={fetchAttendance} disabled={loading} className={heroBtn} aria-label="Refresh">
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <button
                onClick={exportReport}
                disabled={filteredData.length === 0}
                aria-label="Export"
                className={`inline-flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${T.btnPrimary}`}
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div
              className={`inline-flex rounded-2xl p-1 ${T.seg}`}
              role="tablist"
              aria-label="View mode"
            >
              {[
                { id: "today", label: "Today" },
                { id: "monthly", label: "Monthly" },
              ].map((v) => (
                <button
                  key={v.id}
                  role="tab"
                  aria-selected={viewMode === v.id}
                  onClick={() => {
                    setViewMode(v.id);
                    setShowMonthlyDetail(false);
                    setSelectedEmployeeForMonthly(null);
                    setMonthlyAttendanceRecords([]);
                  }}
                  className={`rounded-xl px-5 py-2 text-sm font-semibold transition ${
                    viewMode === v.id ? T.segOn : T.segOff
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            {viewMode === "monthly" && !showMonthlyDetail && (
              <div className="flex max-w-full items-center gap-2">
                <button
                  onClick={() => handleDetailMonthChange(selectedMonth - 1, selectedYear)}
                  disabled={monthIndex(selectedMonth, selectedYear) <= currentMonthIndex() - MONTHS_BACK}
                  aria-label="Previous month"
                  className={heroBtn}
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <select
                  value={monthIndex(selectedMonth, selectedYear)}
                  onChange={(e) => {
                    const next = fromMonthIndex(Number(e.target.value));
                    handleDetailMonthChange(next.month, next.year);
                  }}
                  aria-label="Select month"
                  className={`min-w-0 rounded-2xl px-3.5 py-2.5 text-sm font-semibold ${T.input}`}
                >
                  {Array.from({ length: MONTHS_BACK + 1 }, (_, i) => currentMonthIndex() - i).map((i) => {
                    const { month, year } = fromMonthIndex(i);
                    return (
                      <option key={i} value={i}>
                        {new Date(year, month - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" })}
                      </option>
                    );
                  })}
                </select>
                <button
                  onClick={() => handleDetailMonthChange(selectedMonth + 1, selectedYear)}
                  disabled={monthIndex(selectedMonth, selectedYear) >= currentMonthIndex()}
                  aria-label="Next month"
                  className={heroBtn}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {viewMode === "today" && (
              <div className="flex items-center gap-2">
                <button onClick={goToPreviousDay} aria-label="Previous day" className={heroBtn}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className={`text-sm font-semibold ${T.title}`}>
                  {selectedDate.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                <button onClick={goToNextDay} aria-label="Next day" className={heroBtn}>
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button onClick={() => setSelectedDate(new Date())} className={heroBtn}>
                  Today
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ============ Content ============ */}
      <main className="mx-auto space-y-5 px-4 pb-10 pt-5 sm:px-6 lg:px-10">
        {viewMode === "today" && stats && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <StatTile T={T} icon={CheckCircle} color={T.series.present} value={stats.onTime}
              label="On Time" hint={`Avg ${stats.avgWorkingHours}h worked`} />
            <StatTile T={T} icon={AlertCircle} color={T.series.late} value={stats.late} label="Late" />
            <StatTile T={T} icon={UserX} color={T.series.absent} value={stats.absent}
              label="Absent" hint={`of ${attendanceData.length} employees`} />
            <StatTile T={T} icon={Activity} color={T.series.active} value={stats.active} label="Working now" />
          </div>
        )}

        {/* Filter toolbar */}
        <section className={`rounded-3xl p-3 sm:p-4 ${T.card}`}>
          <div className="flex gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className={`pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 ${T.muted}`} />
              <input
                type="text"
                placeholder="Search name, email, department or ID..."
                aria-label="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full rounded-2xl py-2.5 pl-11 pr-3 text-sm font-medium ${T.input}`}
              />
            </div>
            <button
              onClick={() => setFilterDrawerOpen((v) => !v)}
              aria-expanded={filterDrawerOpen}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold transition ${
                filterDrawerOpen ? T.btnPrimary : T.btnGhost
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[11px] font-bold text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {filterDrawerOpen && (
            <div className={`mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3 ${T.line}`}>
              <div>
                <FieldLabel T={T} icon={Building2}>Department</FieldLabel>
                <select value={selectedDepartment} onChange={(e) => setSelectedDepartment(e.target.value)} className={selectClass}>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>
              {viewMode === "today" && (
                <div>
                  <FieldLabel T={T} icon={Activity}>Attendance Status</FieldLabel>
                  <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className={selectClass}>
                    <option>All</option>
                    <option>Present</option>
                    <option>Absent</option>
                    <option>Late</option>
                    <option>ML</option>
                    <option>Leave</option>
                  </select>
                </div>
              )}
              <div>
                <FieldLabel T={T} icon={UserCog}>Employee Status</FieldLabel>
                <select value={selectedActiveStatus} onChange={(e) => setSelectedActiveStatus(e.target.value)} className={selectClass}>
                  <option value="All">All</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              {viewMode === "today" && (
                <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2 lg:col-span-3">
                  <Switch T={T} checked={liveUpdates} onChange={setLiveUpdates} label="Live Updates" />
                  <Switch T={T} checked={autoRefresh} onChange={setAutoRefresh} label="Auto Refresh" />
                </div>
              )}
            </div>
          )}

          {filtersActive && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <span key={c.label} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${T.soft} ${T.text}`}>
                  {c.label}
                  <button onClick={c.clear} aria-label={`Remove ${c.label}`}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
              <button onClick={clearFilters} className={`inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-70 ${T.muted}`}>
                <FilterX className="h-3.5 w-3.5" />
                Clear all
              </button>
            </div>
          )}
        </section>

        {viewMode === "today" ? (
          <AttendanceTable data={filteredData} loading={loading} onViewDetails={setSelectedEmployee} />
        ) : showMonthlyDetail ? (
          <MonthlyAttendanceDetail
            employee={selectedEmployeeForMonthly}
            records={monthlyAttendanceRecords}
            holidays={
              monthlyHolidays.month === detailMonth && monthlyHolidays.year === detailYear
                ? monthlyHolidays.entries
                : []
            }
            loading={monthlyLoading}
            onBack={() => {
              setShowMonthlyDetail(false);
              setMonthlyAttendanceRecords([]);
              setMonthlyHolidays({ month: null, year: null, entries: [] });
              setSelectedEmployeeForMonthly(null);
            }}
            detailMonth={detailMonth}
            detailYear={detailYear}
            onMonthChange={handleDetailMonthChange}
          />
        ) : (
          <EmployeeList employees={filteredData} loading={loading} onViewMonthly={handleViewMonthlyAttendance} />
        )}
      </main>

      {selectedEmployee && (
        <EmployeeDetailModal
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Employee list (monthly view)                                        */
/* ------------------------------------------------------------------ */

const EmployeeList = ({ employees, loading, onViewMonthly }) => {
  const { T } = useT();

  if (loading) {
    return <PagePreloader loading={true} variant="table" message="Loading employees..." />;
  }

  const ViewBtn = ({ employee }) => (
    <button
      onClick={() => onViewMonthly(employee)}
      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition md:w-auto ${T.btnGhost}`}
    >
      <Eye className="h-4 w-4" style={{ color: T.series.active }} />
      View Attendance
    </button>
  );

  return (
    <>
      <div className="space-y-3 md:hidden">
        {employees.length === 0 ? (
          <EmptyCard T={T} text="No employees found" />
        ) : (
          employees.map((employee) => (
            <div key={employee.id || employee._id} className={`rounded-3xl p-4 ${T.card}`}>
              <div className="flex items-center gap-3">
                <Avatar name={employee.name} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-semibold ${T.title}`}>
                    {employee.name || "Unknown"}
                  </p>
                  <p className={`truncate text-xs ${T.muted}`}>
                    {employee.department || "-"} • ID {employee.employee_id || employee.id || "-"}
                  </p>
                </div>
                <EmployeeStatusPill T={T} status={employee.employee_status} />
              </div>
              <p className={`mt-3 truncate text-sm ${T.text}`}>{employee.email || "-"}</p>
              <div className="mt-3">
                <ViewBtn employee={employee} />
              </div>
            </div>
          ))
        )}
      </div>

      <div className={`hidden overflow-hidden rounded-3xl md:block ${T.card}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className={T.thead}>
              <tr>
                <Th>Emp ID</Th>
                <Th>Employee</Th>
                <Th>Department</Th>
                <Th>Email</Th>
                <Th>Status</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className={`divide-y ${T.line}`}>
              {employees.length === 0 ? (
                <EmptyRow T={T} colSpan={6} text="No employees found" />
              ) : (
                employees.map((employee) => (
                  <tr
                    key={employee.id || employee._id}
                    className={`transition-colors ${T.rowHover}`}
                  >
                    <td
                      className={`whitespace-nowrap px-4 py-3.5 text-sm tabular-nums lg:px-5 ${T.text}`}
                    >
                      {employee.employee_id || employee.id || "-"}
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={employee.name} />
                        <span className={`truncate font-semibold ${T.title}`}>
                          {employee.name || "Unknown"}
                        </span>
                      </div>
                    </td>
                    <td className={`px-4 py-3.5 text-sm lg:px-5 ${T.text}`}>
                      {employee.department || "-"}
                    </td>
                    <td
                      className={`max-w-[220px] truncate px-4 py-3.5 text-sm lg:px-5 ${T.text}`}
                    >
                      {employee.email || "-"}
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <EmployeeStatusPill T={T} status={employee.employee_status} />
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <ViewBtn employee={employee} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Monthly attendance detail                                           */
/* ------------------------------------------------------------------ */

const MonthlyAttendanceDetail = ({
  employee,
  records,
  holidays,
  loading,
  onBack,
  detailMonth,
  detailYear,
  onMonthChange,
}) => {
  const { T } = useT();

  const displayRecords = useMemo(() => {
    const recordsByDate = new Map(
      records.map((record) => [formatLocalDateKey(record.attendance_date), record]),
    );

    holidays.forEach((holiday) => {
      const key = formatLocalDateKey(holiday.date);
      if (!key) return;
      const record = recordsByDate.get(key);
      recordsByDate.set(
        key,
        record
          ? {
              ...record,
              is_company_holiday: true,
              holiday_name: holiday.name,
              status: "Paid Holiday",
            }
          : {
              attendance_date: key,
              check_in_time: null,
              check_out_time: null,
              net_working_time_minutes: 0,
              total_breaks_taken: 0,
              total_break_duration_minutes: 0,
              is_company_holiday: true,
              holiday_name: holiday.name,
              status: "Paid Holiday",
            },
      );
    });

    const daysInMonth = new Date(detailYear, detailMonth, 0).getDate();
    const today = formatLocalDateKey(new Date());
    return Array.from({ length: daysInMonth }, (_, index) => {
      const date = `${detailYear}-${String(detailMonth).padStart(2, "0")}-${String(
        index + 1,
      ).padStart(2, "0")}`;
      const existing = recordsByDate.get(date);
      if (existing) return { ...existing, attendance_date: date };
      const isFuture = date > today;
      return {
        attendance_date: date,
        check_in_time: null,
        check_out_time: null,
        net_working_time_minutes: 0,
        total_breaks_taken: 0,
        total_break_duration_minutes: 0,
        is_absent: !isFuture,
        status: isFuture ? "Upcoming" : "Absent",
      };
    });
  }, [records, holidays, detailMonth, detailYear]);

  const stats = useMemo(() => {
    const completedDays = displayRecords.filter(
      (record) => record.status !== "Upcoming" && !record.is_company_holiday,
    );
    if (completedDays.length === 0) {
      return { present: 0, absent: 0, late: 0, totalWorkMinutes: 0, avgHours: "0.0" };
    }
    const s = completedDays.reduce(
      (acc, r) => {
        if (r.status === "Present" || r.status === "Present (Late)") acc.present++;
        if (r.status === "Absent") acc.absent++;
        if (r.status === "Present (Late)" || r.late_by_minutes > 0) acc.late++;
        acc.totalWorkMinutes += r.net_working_time_minutes || 0;
        return acc;
      },
      { present: 0, absent: 0, late: 0, totalWorkMinutes: 0 },
    );
    s.avgHours = (s.totalWorkMinutes / completedDays.length / 60).toFixed(1);
    return s;
  }, [displayRecords]);

  const goToPreviousMonth = () => onMonthChange(detailMonth - 1, detailYear);
  const goToNextMonth = () => onMonthChange(detailMonth + 1, detailYear);
  const latestMonth = currentMonthIndex();
  const latestYear = fromMonthIndex(latestMonth).year;
  const firstYear = fromMonthIndex(latestMonth - MONTHS_BACK).year;

  const exportMonth = () =>
    downloadCSV(
      `attendance_${(employee?.name || "employee").replace(/\s+/g, "_")}_${detailYear}_${detailMonth}.csv`,
      [
        [
          "Date",
          "Check In",
          "Check Out",
          "Working Minutes",
          "Breaks",
          "Break Minutes",
          "Status",
          "Late By (min)",
        ],
        ...displayRecords.map((r) => [
          formatLocalDateKey(r.attendance_date),
          formatTimeShort(r.check_in_time),
          formatTimeShort(r.check_out_time),
          r.net_working_time_minutes || 0,
          r.total_breaks_taken || 0,
          r.total_break_duration_minutes || 0,
          r.status,
          r.late_by_minutes || 0,
        ]),
      ],
    );

  if (loading) {
    return <PagePreloader loading={true} variant="table" message="Loading attendance records..." />;
  }

  const rowKey = (r) => r.id || r._id || formatLocalDateKey(r.attendance_date);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={onBack}
          className={`inline-flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${T.btnGhost}`}
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Employees
        </button>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar name={employee?.name} />
          <h2 className={`truncate text-base font-bold sm:text-lg lg:text-xl ${T.title}`}>
            {employee?.name}&apos;s Attendance
          </h2>
        </div>
      </div>

      <div className={`flex flex-col gap-3 rounded-2xl p-4 sm:p-5 ${T.card}`}>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`flex items-center gap-2 text-sm font-semibold ${T.text}`}>
            <Calendar className="h-4 w-4" style={{ color: T.series.active }} />
            Select Month
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={goToPreviousMonth}
              aria-label="Previous month"
              className={`rounded-lg p-2 ${T.btnGhost}`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <select
              value={detailMonth}
              onChange={(e) => onMonthChange(parseInt(e.target.value, 10), detailYear)}
              aria-label="Month"
              className={`rounded-lg px-3 py-2 text-sm font-medium ${T.input}`}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m} disabled={monthIndex(m, detailYear) > latestMonth}>
                  {new Date(2024, m - 1).toLocaleDateString("en-US", { month: "long" })}
                </option>
              ))}
            </select>
            <select
              value={detailYear}
              onChange={(e) => onMonthChange(detailMonth, parseInt(e.target.value, 10))}
              aria-label="Year"
              className={`rounded-lg px-3 py-2 text-sm font-medium ${T.input}`}
            >
              {Array.from({ length: latestYear - firstYear + 1 }, (_, i) => firstYear + i).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <button
              onClick={goToNextMonth}
              disabled={monthIndex(detailMonth, detailYear) >= latestMonth}
              aria-label="Next month"
              className={`rounded-lg p-2 disabled:opacity-50 ${T.btnGhost}`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="flex items-center gap-3 sm:ml-auto">
            <span className={`hidden text-sm sm:inline ${T.muted}`}>
              {displayRecords.length} days
            </span>
            <button
              onClick={exportMonth}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold ${T.btnPrimary}`}
            >
              <Download className="h-4 w-4" />
              CSV
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatTile T={T} icon={UserCheck} color={T.series.present} value={stats.present} label="Present" />
        <StatTile T={T} icon={UserX} color={T.series.absent} value={stats.absent} label="Absent" />
        <StatTile T={T} icon={AlertCircle} color={T.series.late} value={stats.late} label="Late" />
        <StatTile
          T={T}
          icon={Clock}
          color={T.series.avg}
          value={`${stats.avgHours}h`}
          label="Avg Hours"
        />
      </div>

      <div className="space-y-3 md:hidden">
        {displayRecords.map((r) => (
          <div
            key={rowKey(r)}
            className={`rounded-3xl p-4 ${T.card} ${r.is_company_holiday ? T.holidayRow : ""}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className={`text-sm font-semibold ${T.title}`}>
                  {formatDate(r.attendance_date)}
                </p>
                {r.is_company_holiday && r.holiday_name && (
                  <p className={`mt-0.5 text-xs font-semibold ${T.text}`}>{r.holiday_name}</p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <StatusPill T={T} status={r.status} />
                {r.late_by_minutes > 0 && (
                  <span className="text-[11px] font-medium" style={{ color: T.series.late }}>
                    {r.late_by_minutes}m late
                  </span>
                )}
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
              {[
                { l: "In", v: r.check_in_time ? formatTimeShort(r.check_in_time) : "—" },
                { l: "Out", v: r.check_out_time ? formatTimeShort(r.check_out_time) : "—" },
                { l: "Worked", v: formatMinutesShort(r.net_working_time_minutes || 0) },
              ].map((x) => (
                <div key={x.l} className={`rounded-lg py-2 ${T.soft}`}>
                  <dt
                    className={`text-[10px] font-semibold uppercase tracking-wider ${T.muted}`}
                  >
                    {x.l}
                  </dt>
                  <dd className={`text-sm font-semibold tabular-nums ${T.title}`}>{x.v}</dd>
                </div>
              ))}
            </dl>
            {(r.total_breaks_taken || 0) > 0 && (
              <p className={`mt-2 flex items-center gap-1.5 text-xs ${T.muted}`}>
                <Coffee className="h-3.5 w-3.5" />
                {r.total_breaks_taken} break{r.total_breaks_taken > 1 ? "s" : ""}
                {r.total_break_duration_minutes > 0 && ` (${r.total_break_duration_minutes}m)`}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className={`hidden overflow-hidden rounded-3xl md:block ${T.card}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px]">
            <thead className={T.thead}>
              <tr>
                <Th>Date</Th>
                <Th>Check In</Th>
                <Th>Check Out</Th>
                <Th>Working Hours</Th>
                <Th>Breaks</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody className={`divide-y ${T.line}`}>
              {displayRecords.length === 0 ? (
                <EmptyRow
                  T={T}
                  colSpan={6}
                  text="No attendance records found for this period"
                />
              ) : (
                displayRecords.map((r) => (
                  <tr
                    key={rowKey(r)}
                    className={`transition-colors ${
                      r.is_company_holiday ? T.holidayRow : T.rowHover
                    }`}
                  >
                    <td className={`whitespace-nowrap px-4 py-3.5 text-sm lg:px-5 ${T.text}`}>
                      {formatDate(r.attendance_date)}
                      {r.is_company_holiday && r.holiday_name && (
                        <div className={`mt-0.5 text-xs font-semibold ${T.title}`}>
                          {r.holiday_name}
                        </div>
                      )}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3.5 text-sm tabular-nums lg:px-5 ${T.text}`}
                    >
                      {r.check_in_time ? formatTimeShort(r.check_in_time) : "—"}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3.5 text-sm tabular-nums lg:px-5 ${T.text}`}
                    >
                      {r.check_out_time ? formatTimeShort(r.check_out_time) : "—"}
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3.5 text-sm font-medium tabular-nums lg:px-5 ${T.title}`}
                    >
                      {formatMinutesShort(r.net_working_time_minutes || 0)}
                    </td>
                    <td className={`whitespace-nowrap px-4 py-3.5 text-sm lg:px-5 ${T.text}`}>
                      <span className="inline-flex items-center gap-2">
                        <Coffee className="h-4 w-4" style={{ color: T.series.active }} />
                        {r.total_breaks_taken || 0}
                        {r.total_break_duration_minutes > 0 &&
                          ` (${r.total_break_duration_minutes}m)`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill T={T} status={r.status} />
                        {r.late_by_minutes > 0 && (
                          <span
                            className="whitespace-nowrap text-xs font-medium"
                            style={{ color: T.series.late }}
                          >
                            {r.late_by_minutes}m late
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Today's attendance table                                            */
/* ------------------------------------------------------------------ */

const AttendanceTable = ({ data, loading, onViewDetails }) => {
  const { T } = useT();

  if (loading) {
    return <PagePreloader loading={true} variant="table" message="Loading attendance records..." />;
  }

  const dateOf = (r) => {
    if (!r.attendance_date) return "-";
    const d = new Date(r.attendance_date);
    return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString("en-CA");
  };

  return (
    <>
      <div className="space-y-3 md:hidden">
        {data.length === 0 ? (
          <EmptyCard T={T} text="No attendance records found" />
        ) : (
          data.map((r) => (
            <div key={r.id || r._id} className={`rounded-3xl p-4 ${T.card}`}>
              <div className="flex items-center gap-3">
                <Avatar name={r.name} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-semibold ${T.title}`}>{r.name || "Unknown"}</p>
                  <p className={`truncate text-xs ${T.muted}`}>
                    {r.department || "-"} • ID {r.employee_id || "-"}
                  </p>
                </div>
                <StatusPill T={T} status={r.status} />
              </div>

              <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                <div className={`rounded-lg py-2 ${T.soft}`}>
                  <dt
                    className={`flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${T.muted}`}
                  >
                    <LogIn className="h-3 w-3" style={{ color: T.series.present }} /> In
                  </dt>
                  <dd className={`text-sm font-semibold tabular-nums ${T.title}`}>
                    {r.check_in_time ? formatTimeShort(r.check_in_time) : "—"}
                  </dd>
                </div>
                <div className={`rounded-lg py-2 ${T.soft}`}>
                  <dt
                    className={`flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${T.muted}`}
                  >
                    <LogOut className="h-3 w-3" style={{ color: T.series.active }} /> Out
                  </dt>
                  <dd className={`text-sm font-semibold tabular-nums ${T.title}`}>
                    {r.check_out_time ? formatTimeShort(r.check_out_time) : "—"}
                  </dd>
                </div>
                <div className={`rounded-lg py-2 ${T.soft}`}>
                  <dt
                    className={`flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${T.muted}`}
                  >
                    <Coffee className="h-3 w-3" style={{ color: T.series.late }} /> Breaks
                  </dt>
                  <dd className={`text-sm font-semibold tabular-nums ${T.title}`}>
                    {r.total_breaks_taken || 0}
                    <span className={`ml-1 text-[11px] font-normal ${T.muted}`}>
                      {(r.total_break_duration_minutes || 0) > 0
                        ? `${r.total_break_duration_minutes}m`
                        : ""}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className={`text-xs ${T.muted}`}>{dateOf(r)}</span>
                <button
                  onClick={() => onViewDetails(r)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold ${T.btnGhost}`}
                >
                  <Eye className="h-4 w-4" style={{ color: T.series.active }} />
                  View
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <div className={`hidden overflow-hidden rounded-3xl md:block ${T.card}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead className={T.thead}>
              <tr>
                <Th>Emp ID</Th>
                <Th>Employee</Th>
                <Th>Date</Th>
                <Th>Check In/Out</Th>
                <Th>Breaks</Th>
                <Th>Status</Th>
                <Th>Employee Status</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody className={`divide-y ${T.line}`}>
              {data.length === 0 ? (
                <EmptyRow T={T} colSpan={8} text="No attendance records found" />
              ) : (
                data.map((r) => (
                  <tr key={r.id || r._id} className={`transition-colors ${T.rowHover}`}>
                    <td
                      className={`whitespace-nowrap px-4 py-3.5 text-sm tabular-nums lg:px-5 ${T.text}`}
                    >
                      {r.employee_id || "-"}
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} />
                        <div className="min-w-0">
                          <p className={`max-w-[220px] truncate font-semibold ${T.title}`}>
                            {r.name || "Unknown"}
                          </p>
                          <p className={`max-w-[220px] truncate text-xs ${T.muted}`}>
                            {r.email || "Unknown"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td
                      className={`whitespace-nowrap px-4 py-3.5 text-sm tabular-nums lg:px-5 ${T.text}`}
                    >
                      {dateOf(r)}
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <div className="space-y-1 text-sm tabular-nums">
                        <p className={`flex items-center gap-2 whitespace-nowrap ${T.text}`}>
                          <LogIn
                            className="h-4 w-4 shrink-0"
                            style={{ color: T.series.present }}
                          />
                          {r.check_in_time ? formatTimeShort(r.check_in_time) : "—"}
                        </p>
                        <p className={`flex items-center gap-2 whitespace-nowrap ${T.text}`}>
                          <LogOut className="h-4 w-4 shrink-0" style={{ color: T.series.active }} />
                          {r.check_out_time ? formatTimeShort(r.check_out_time) : "—"}
                        </p>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 lg:px-5">
                      <p className={`flex items-center gap-2 text-sm font-semibold ${T.title}`}>
                        <Coffee className="h-4 w-4" style={{ color: T.series.active }} />
                        {r.total_breaks_taken || 0}
                      </p>
                      <p className={`mt-0.5 text-xs ${T.muted}`}>
                        {(r.total_break_duration_minutes || 0) > 0
                          ? `${r.total_break_duration_minutes}m`
                          : "0m"}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <StatusPill T={T} status={r.status} />
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <EmployeeStatusPill T={T} status={r.employee_status} />
                    </td>
                    <td className="px-4 py-3.5 lg:px-5">
                      <button
                        onClick={() => onViewDetails(r)}
                        className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition ${T.btnGhost}`}
                      >
                        <Eye className="h-4 w-4" style={{ color: T.series.active }} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ */
/* Employee detail modal                                               */
/* ------------------------------------------------------------------ */

const EmployeeDetailModal = ({ employee, onClose }) => {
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

  const tiles = [
    {
      label: "Check In",
      value: formatTimeShort(employee.check_in_time),
      icon: LogIn,
      color: T.series.present,
    },
    {
      label: "Check Out",
      value: formatTimeShort(employee.check_out_time),
      icon: LogOut,
      color: T.series.active,
    },
    {
      label: "Total Breaks",
      value: employee.total_breaks_taken || 0,
      icon: Coffee,
      color: T.series.late,
    },
    {
      label: "Working Time",
      value: formatMinutesShort(employee.net_working_time_minutes || 0),
      icon: Clock,
      color: T.series.avg,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Employee details"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-7 ${T.card}`}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className={`text-lg font-bold sm:text-xl ${T.title}`}>Employee Details</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className={`rounded-lg p-2 transition hover:opacity-70 ${T.muted}`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className={`flex items-center gap-3 rounded-2xl p-4 sm:gap-4 ${T.soft}`}>
          <Avatar name={employee.name} size="h-12 w-12 sm:h-14 sm:w-14" />
          <div className="min-w-0 flex-1">
            <p className={`truncate text-base font-bold sm:text-lg ${T.title}`}>
              {employee.name}
            </p>
            <p className={`truncate text-sm ${T.muted}`}>{employee.email}</p>
            <p className={`mt-0.5 truncate text-xs ${T.faint}`}>
              {employee.department || "-"} • {employee.attendance_date}
            </p>
          </div>
          <StatusPill T={T} status={employee.status} />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {tiles.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className={`rounded-2xl border p-4 ${T.line}`}>
              <p
                className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider ${T.muted}`}
              >
                <Icon className="h-3.5 w-3.5" style={{ color }} />
                {label}
              </p>
              <p className={`mt-1.5 text-lg font-bold tabular-nums sm:text-xl ${T.title}`}>{value}</p>
            </div>
          ))}
        </div>

        {employee.late_by_minutes > 0 && (
          <p
            className="mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium"
            style={{ color: T.series.late, background: `${T.series.late}1F` }}
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            Checked in {employee.late_by_minutes} minutes late
          </p>
        )}
      </div>
    </div>
  );
};

export default AttendanceManagement;