// DesktopMonitoring.jsx
import React, { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { config } from "../config/api";
import { useTheme } from "../utils/theme";
import Sidebar from "../components/Sidebar";
import HrSidebar from "../components/HrSidebar";
import EmployeeSidebar from "../components/EmployeeSidebar";
import { DashboardHeader } from "../components/DashboardComponents";
import {
  Monitor, RefreshCw, Search, Sun, Moon, Clock, Image as ImageIcon,
  AlertCircle, X, ChevronLeft, ChevronRight, Users, Eye,
} from "lucide-react";
import { getCurrentAttendanceDate } from "../utils/timezone";
import PageLayout from "../components/PageLayout";

const API_URL = `${config.FULL_API_URL}/desktop-monitor`;
const POLL_MS = 3000;

// ─── Shared theme tokens (identical to AdminAdvances) ─────────────────────
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
.adv{
  --bg:#EDF0F6; --surface:#FFFFFF; --surface2:#F5F7FB; --hover:#F0F3F9; --line:#DCE2EC;
  --ink:#10172A; --muted:#5A6479; --faint:#8992A6;
  --accent:#2B50E6; --accent-ink:#FFFFFF; --accent-soft:#E7ECFF;
  --s-active:#12986A; --s-on_hold:#D98E06; --s-pending_approval:#2D8AD9; --s-completed:#8992A6; --s-cancelled:#DC4A5A;
  --shadow:0 1px 2px rgba(16,23,42,.06),0 8px 24px -12px rgba(16,23,42,.12);
  color-scheme:light;
  font-family:'Manrope',system-ui,-apple-system,'Segoe UI',sans-serif;
  background:var(--bg); color:var(--ink);
}
.adv[data-theme="dark"]{
  --bg:#0A0D13; --surface:#11161F; --surface2:#161C28; --hover:#1A2131; --line:#222A39;
  --ink:#E8ECF4; --muted:#9AA4B8; --faint:#6A7488;
  --accent:#7D99FF; --accent-ink:#0A1024; --accent-soft:#18213F;
  --s-active:#2FCB8B; --s-on_hold:#F2B13C; --s-pending_approval:#5BA8F0; --s-completed:#7D869A; --s-cancelled:#F0707E;
  --shadow:0 1px 0 rgba(255,255,255,.03) inset,0 10px 30px -14px rgba(0,0,0,.7);
  color-scheme:dark;
}
.adv *{ font-variant-numeric:tabular-nums; }
.a-bg{background:var(--bg)} .a-surface{background:var(--surface)} .a-surface2{background:var(--surface2)}
.a-soft{background:var(--accent-soft)}
.a-line{border-color:var(--line)} .a-divide>*+*{border-color:var(--line)}
.a-ink{color:var(--ink)} .a-muted{color:var(--muted)} .a-faint{color:var(--faint)} .a-accent{color:var(--accent)}
.a-card{background:var(--surface);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow)}
.a-hover:hover{background:var(--hover)}
.a-input{width:100%;background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:8px;padding:.5rem .75rem;font-size:.875rem}
.a-input::placeholder{color:var(--faint)}
.a-input:focus{outline:2px solid var(--accent);outline-offset:-1px;border-color:transparent}
.a-input:disabled{background:var(--surface2);color:var(--faint);cursor:not-allowed}
.a-btn{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;border:1px solid var(--line);background:var(--surface);color:var(--ink);padding:.5rem .875rem;border-radius:8px;font-size:.875rem;font-weight:600;transition:background .15s}
.a-btn:hover{background:var(--hover)} .a-btn:disabled{opacity:.5;cursor:not-allowed}
.a-btn-primary{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.a-btn-primary:hover{background:var(--accent);filter:brightness(1.08)}
.adv button:focus-visible,.adv select:focus-visible,.adv input:focus-visible,.adv textarea:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.a-track::-webkit-scrollbar{height:8px;width:8px}
.a-track::-webkit-scrollbar-thumb{background:var(--line);border-radius:8px}
`;

// ─── Helpers ──────────────────────────────────────────────────────────────
const formatDuration = (value) => {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  if (seconds > 0 && seconds < 60) return `${seconds}s`;
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
};

const formatDate = (value) => {
  if (value === null || value === undefined || value === "") return "Unknown date";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
};

const formatSize = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "Size unknown";
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
};

const getEmployeeInitials = (name) => String(name || "")
  .trim().split(/\s+/).filter(Boolean).slice(0, 2)
  .map((part) => part.charAt(0).toUpperCase()).join("") || "E";

const toDateInput = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const daysAgo = (n) => {
  const date = new Date();
  date.setDate(date.getDate() - n);
  return toDateInput(date);
};

const PRESETS = [
  { label: "Today", from: 0, to: 0 },
  { label: "Yesterday", from: 1, to: 1 },
  { label: "7 days", from: 6, to: 0 },
  { label: "30 days", from: 29, to: 0 },
];

const STATUSES = {
  working: { key: "working", label: "Working now", color: "var(--s-active)" },
  idle: { key: "idle", label: "Idle", color: "var(--s-on_hold)" },
  paused: { key: "paused", label: "Paused", color: "var(--s-completed)" },
  disconnected: { key: "disconnected", label: "Disconnected", color: "var(--s-cancelled)" },
};

const getMonitoringStatus = (employee) => {
  const raw = employee.monitoringStatus || (employee.isWorking ? "working" : "disconnected");
  return STATUSES[String(raw).trim().toLowerCase()] || STATUSES.disconnected;
};

const getPhoto = (e) => e.profilePhoto || e.profile_photo || e.profile_picture;

// Fetch JSON without surfacing "Unexpected token <" when the server returns HTML.
const requestJson = async (url, token, signal, fallback) => {
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });
  const result = await response.json().catch((e) => {
    if (e.name === "AbortError") throw e;
    return null;
  });
  if (!response.ok || !result?.success) {
    if (response.status === 401) throw new Error("Your session has expired. Please sign in again.");
    if (response.status === 403) throw new Error("You don't have permission to view this data.");
    throw new Error(result?.message || `${fallback} (${response.status})`);
  }
  return result.data;
const getMonitoringStatus = (employee) => {
  const status = employee.monitoringStatus || (employee.isWorking ? "working" : "disconnected");
  const statuses = {
    working: { label: "Working now", className: "bg-green-50 text-green-700", dotClassName: "bg-green-500" },
    idle: { label: "Idle", className: "bg-amber-50 text-amber-700", dotClassName: "bg-amber-500" },
    break: { label: "On break", className: "bg-amber-50 text-amber-700", dotClassName: "bg-amber-500" },
    "checked-out": { label: "Checked out", className: "bg-slate-100 text-slate-600", dotClassName: "bg-slate-400" },
    paused: { label: "Paused", className: "bg-slate-100 text-slate-700", dotClassName: "bg-slate-400" },
    disconnected: { label: "Disconnected", className: "bg-slate-100 text-slate-500", dotClassName: "bg-slate-400" },
  };
  return statuses[status] || statuses.disconnected;
};

// ─── Small pieces ─────────────────────────────────────────────────────────
const Avatar = ({ employee, size = "h-10 w-10", text = "text-sm" }) => {
  const photo = getPhoto(employee);
  const [failed, setFailed] = useState(null);
  return (
    <span className={`relative flex ${size} ${text} shrink-0 items-center justify-center overflow-hidden rounded-full font-bold a-soft a-accent`}>
      {getEmployeeInitials(employee.name)}
      {photo && failed !== photo && (
        <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" onError={() => setFailed(photo)} />
      )}
    </span>
  );
};

const StatusPill = ({ status }) => (
  <span
    className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
    style={{ color: status.color, background: `color-mix(in srgb, ${status.color} 14%, transparent)` }}
  >
    <span className={`h-1.5 w-1.5 rounded-full ${status.key === "working" ? "animate-pulse" : ""}`} style={{ background: status.color }} aria-hidden="true" />
    {status.label}
  </span>
);

const ThemeToggle = ({ value, onChange }) => (
  <div role="group" aria-label="Theme" className="a-surface a-line inline-flex rounded-lg border p-0.5">
    {[["light", Sun, "Light"], ["dark", Moon, "Dark"]].map(([k, Icon, label]) => (
      <button key={k} type="button" onClick={() => onChange(k)} aria-pressed={value === k} aria-label={`${label} theme`}
        className={`rounded-md p-1.5 transition ${value === k ? "a-soft a-accent" : "a-faint a-hover"}`}>
        <Icon size={15} />
      </button>
    ))}
  </div>
);

const Empty = ({ icon: Icon, title, text }) => (
  <div className="px-6 py-14 text-center">
    <span className="a-surface2 a-faint mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full">
      <Icon size={22} />
    </span>
    <p className="a-ink text-sm font-semibold">{title}</p>
    <p className="a-muted mx-auto mt-1 max-w-xs text-xs">{text}</p>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────
const DesktopMonitoring = () => {
  const { role, token } = useAuth();
  const { isDark, setTheme } = useTheme();
  const theme = isDark ? "dark" : "light";

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("desktop-monitor");

  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState(() => daysAgo(0));
  const [toDate, setToDate] = useState(() => daysAgo(0));
  const [activeTab, setActiveTab] = useState("idle");
  const [reloadKey, setReloadKey] = useState(0);

  const { token } = useAuth();
  const activeItem = "desktop-monitor";
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [activity, setActivity] = useState(null);
  const [activityFromDate, setActivityFromDate] = useState(getCurrentAttendanceDate);
  const [activityToDate, setActivityToDate] = useState(getCurrentAttendanceDate);
  const [activeActivityTab, setActiveActivityTab] = useState("idle");
  const [loadingEmployees, setLoadingEmployees] = useState(true);
  const [employeesError, setEmployeesError] = useState("");
  // Result is tagged with the request it belongs to, so one employee's data
  // can never be rendered under another employee's name.
  const [activityState, setActivityState] = useState({ key: "", data: null, error: "" });

  const [preview, setPreview] = useState(null); // { screenshot, url, name }
  const [previewLoadingId, setPreviewLoadingId] = useState(null);
  const [previewError, setPreviewError] = useState("");
  const previewRequest = useRef(null);

  const normalizedRole = String(role || "").toLowerCase();
  const SidebarComponent = normalizedRole === "hr" ? HrSidebar : normalizedRole === "employee" ? EmployeeSidebar : Sidebar;

  const activeEmployees = useMemo(
    () => employees
      .filter((e) => String(e.status || "").trim().toLowerCase() === "active")
      .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""))),
    [employees],
  const activeEmployees = employees.filter(
    (employee) => String(employee.status || "").trim().toLowerCase() === "active",
  );

  const filteredEmployees = useMemo(() => {
    const search = employeeSearch.trim().toLowerCase();
    return activeEmployees.filter((e) =>
      (statusFilter === "all" || getMonitoringStatus(e).key === statusFilter) &&
      (!search || [e.name, e.employeeCode, e.department]
        .some((v) => String(v || "").toLowerCase().includes(search))));
  }, [activeEmployees, employeeSearch, statusFilter]);

  const statusCounts = useMemo(() => activeEmployees.reduce((acc, e) => {
    const key = getMonitoringStatus(e).key;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {}), [activeEmployees]);

  const selectedEmployee = activeEmployees.find((e) => String(e.employeeId) === String(employeeId));
  const selectedId = selectedEmployee ? String(selectedEmployee.employeeId) : "";
  const validRange = Boolean(fromDate && toDate && fromDate <= toDate);

  const requestKey = selectedId && validRange ? [selectedId, fromDate, toDate, reloadKey].join("|") : "";
  const activityReady = activityState.key === requestKey;
  const loadingActivity = Boolean(requestKey) && !activityReady;
  const activity = activityReady ? activityState.data : null;
  const activityError = activityReady ? activityState.error : "";
  const idleEvents = activity?.idleEvents || [];
  const screenshots = activity?.screenshots || [];

  // ─── Employees: poll while the tab is visible ───────────────────────────
  useEffect(() => {
    if (!token) {
      setLoadingEmployees(false);
      return undefined;
    }
    const controller = new AbortController();
    let inFlight = false;
    const load = async () => {
      if (inFlight || document.hidden) return;
      inFlight = true;
      try {
        const data = await requestJson(`${API_URL}/employees`, token, controller.signal, "Could not load employees");
        if (!Array.isArray(data)) throw new Error("Could not load employees.");
        setEmployees(data);
        setEmployeesError("");
        setLoadingEmployees(false);
      } catch (e) {
        if (e.name === "AbortError") return;
        setEmployeesError(e.message || "Could not load employees.");
        setLoadingEmployees(false);
      } finally {
        inFlight = false;
      }
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [token]);

  // ─── Activity ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!requestKey || !token) return undefined;
    const controller = new AbortController();
    const url = `${API_URL}/employees/${encodeURIComponent(selectedId)}/activity?from=${encodeURIComponent(fromDate)}&to=${encodeURIComponent(toDate)}`;
    requestJson(url, token, controller.signal, "Could not load monitoring activity")
      .then((data) => setActivityState({ key: requestKey, data, error: "" }))
      .catch((e) => {
        if (e.name !== "AbortError") {
          setActivityState({ key: requestKey, data: null, error: e.message || "Could not load monitoring activity." });
        }
      });
    return () => controller.abort();
  }, [requestKey, selectedId, fromDate, toDate, token]);

  // ─── Screenshot preview ─────────────────────────────────────────────────
  const closePreview = useCallback(() => {
    previewRequest.current?.abort();
    previewRequest.current = null;
    setPreviewLoadingId(null);
    setPreview(null);
  }, []);

  const openScreenshot = useCallback(async (screenshot, name) => {
    previewRequest.current?.abort();
    const controller = new AbortController();
    previewRequest.current = controller;
    setPreviewLoadingId(screenshot.id);
    setPreviewError("");
    try {
      const response = await fetch(`${API_URL}/screenshots/${encodeURIComponent(screenshot.id)}/content`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(result?.message || `Could not load screenshot (${response.status})`);
      }
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      setPreview({ screenshot, name, url: URL.createObjectURL(blob) });
    } catch (e) {
      if (e.name !== "AbortError") setPreviewError(e.message || "Could not load screenshot.");
    } finally {
      if (previewRequest.current === controller) {
        previewRequest.current = null;
        setPreviewLoadingId(null);
      }
    }
  }, [token]);

  const previewUrl = preview?.url;
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);
  useEffect(() => () => previewRequest.current?.abort(), []);

  // Close any open or pending preview when the employee or range changes.
  useEffect(() => {
    closePreview();
    setPreviewError("");
  }, [selectedId, fromDate, toDate, closePreview]);

  const previewIndex = preview ? screenshots.findIndex((s) => s.id === preview.screenshot.id) : -1;
  const stepPreview = useCallback((delta) => {
    const next = screenshots[previewIndex + delta];
    if (previewIndex >= 0 && next) openScreenshot(next, preview.name);
  }, [screenshots, previewIndex, preview, openScreenshot]);

  const previewOpen = Boolean(preview);
  useEffect(() => {
    if (!previewOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") closePreview();
      if (event.key === "ArrowLeft") stepPreview(-1);
      if (event.key === "ArrowRight") stepPreview(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [previewOpen, closePreview, stepPreview]);

  const error = previewError || employeesError;

  const tabClass = (tab) => `flex-1 rounded-md px-3 py-1.5 text-sm font-semibold transition ${
    activeTab === tab ? "a-soft a-accent" : "a-muted a-hover"
  }`;

  const cards = [
    { key: "all", label: "All active", color: "var(--accent)", count: activeEmployees.length },
    ...Object.values(STATUSES).map((s) => ({ ...s, count: statusCounts[s.key] || 0 })),
  ];

  // ─── Render ─────────────────────────────────────────────────────────────
  return (
    <div className="adv flex h-[100dvh] overflow-hidden" data-theme={theme}>
      <style>{THEME_CSS}</style>

      <SidebarComponent
        isCollapsed={sidebarCollapsed}
        setIsCollapsed={setSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header — same DashboardHeader used in SuperAdminDashboard */}
        <DashboardHeader
          title="Desktop Activity"
          subtitle="Idle periods and primary display screenshots, recorded after consent"
        />

        {/* Slim toolbar: live status + theme toggle */}
        <div className="a-surface a-line flex items-center gap-3 border-b px-4 py-2 pl-14 lg:px-6">
          <span className="a-muted hidden items-center gap-2 text-xs font-semibold md:flex">
            <span className="h-2 w-2 rounded-full" style={{ background: employeesError ? "var(--s-cancelled)" : "var(--s-active)" }} />
            {employeesError ? "Connection problem" : "Live"}
          </span>
          <div className="ml-auto">
            <ThemeToggle value={theme} onChange={setTheme} />
          </div>
        </div>

        <main className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 lg:p-6">
    <PageLayout
      title="Desktop Activity"
      subtitle="Idle periods and primary display screenshots, recorded after the employee consents"
      activeItem={activeItem}
    >
        <div className="space-y-6">
          {error && (
            <div role="alert" className="a-card flex items-center gap-3 px-4 py-3 text-sm font-medium"
              style={{ borderColor: "var(--s-cancelled)", color: "var(--s-cancelled)" }}>
              <AlertCircle size={18} className="flex-shrink-0" />
              <span className="min-w-0 flex-1">{error}</span>
              {previewError && (
                <button onClick={() => setPreviewError("")} aria-label="Dismiss"><X size={16} /></button>
              )}
            </div>
          )}

          {/* Status cards double as filters */}
          <div className="grid shrink-0 grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {cards.map((card) => (
              <button key={card.key} type="button" aria-pressed={statusFilter === card.key}
                onClick={() => setStatusFilter(card.key)}
                className="a-card p-4 text-left transition"
                style={statusFilter === card.key ? { borderColor: card.color, boxShadow: `0 0 0 1px ${card.color}` } : undefined}>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: card.color }} />
                  <span className="a-muted truncate text-xs font-semibold">{card.label}</span>
                </span>
                <span className="a-ink mt-2 block text-2xl font-extrabold">{loadingEmployees ? "–" : card.count}</span>
              </button>
            ))}
          </div>

          <div className="grid min-h-0 flex-1 gap-4 lg:min-h-[28rem] lg:grid-cols-[340px_minmax(0,1fr)]">
            {/* Employee list */}
            <section className="a-card flex min-h-0 flex-col overflow-hidden">
              <div className="a-line border-b p-3">
                <div className="relative">
                  <Search className="a-faint absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                  <input type="search" autoComplete="off" placeholder="Search name, code or department"
                    value={employeeSearch} onChange={(e) => setEmployeeSearch(e.target.value)}
                    disabled={loadingEmployees} className="a-input !pl-9" aria-label="Search employees" />
                </div>
                <p className="a-muted mt-2 text-xs">{filteredEmployees.length} of {activeEmployees.length} employees</p>
              </div>
              <div className="a-track min-h-0 flex-1 overflow-y-auto">
                {loadingEmployees ? (
                  <div className="flex items-center justify-center gap-2 py-14">
                    <RefreshCw className="a-accent h-5 w-5 animate-spin" />
                    <span className="a-muted text-sm">Loading employees…</span>
                  </div>
                ) : filteredEmployees.length ? (
                  <ul className="a-divide divide-y">
                    {filteredEmployees.map((employee) => {
                      const isSelected = String(employee.employeeId) === selectedId;
                      return (
                        <li key={employee.employeeId}>
                          <button type="button" aria-pressed={isSelected}
                            onClick={() => setEmployeeId(String(employee.employeeId))}
                            className={`flex w-full items-center gap-3 px-3 py-3 text-left transition ${isSelected ? "a-soft" : "a-hover"}`}
                            style={{ boxShadow: isSelected ? "inset 3px 0 0 var(--accent)" : "none" }}>
                            <Avatar employee={employee} />
                            <span className="min-w-0 flex-1">
                              <span className="a-ink block truncate text-sm font-semibold">{employee.name}</span>
                              <span className="a-muted block truncate text-xs">
                                {[employee.employeeCode, employee.department || "No department"].filter(Boolean).join(" · ")}
                              </span>
                              <span className="mt-1.5 block"><StatusPill status={getMonitoringStatus(employee)} /></span>
                            </span>
                            <ChevronRight size={16} className="a-faint shrink-0" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <Empty icon={Users} title="No employees found"
                    text={activeEmployees.length ? "Try another search or status filter." : "There are no active employees to show."} />
                )}
              </div>
            </section>

            {/* Detail: full-screen sheet on mobile, right pane on desktop */}
            <section className={`a-card min-h-0 flex-col overflow-hidden ${selectedEmployee ? "fixed inset-0 z-50 flex !rounded-none lg:static lg:z-auto lg:!rounded-[14px]" : "hidden lg:flex"}`}>
              {!selectedEmployee ? (
                <div className="flex flex-1 items-center justify-center">
                  <Empty icon={Monitor} title="Select an employee" text="Choose someone from the list to see their idle time and screenshots." />
                </div>
              ) : (
                <>
                  <div className="a-line flex items-center gap-3 border-b p-4">
                    <Avatar employee={selectedEmployee} size="h-12 w-12" text="text-base" />
                    <div className="min-w-0 flex-1">
                      <h2 className="a-ink truncate text-base font-extrabold tracking-tight">{selectedEmployee.name}</h2>
                      <p className="a-muted mt-0.5 truncate text-xs">
                        {[selectedEmployee.employeeCode, selectedEmployee.department || "No department"].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span className="hidden sm:block"><StatusPill status={getMonitoringStatus(selectedEmployee)} /></span>
                    <button type="button" className="a-btn !p-2" onClick={() => setReloadKey((k) => k + 1)}
                      disabled={loadingActivity || !validRange} aria-label="Refresh activity">
                      <RefreshCw size={16} className={loadingActivity ? "animate-spin" : ""} />
                    </button>
                    <button type="button" className="a-btn !p-2" onClick={() => setEmployeeId("")} aria-label="Close details">
                      <X size={16} />
                    </button>
                  </div>

                  <div className="a-line a-surface2 flex flex-wrap items-end gap-3 border-b p-4">
                    <div className="flex flex-wrap gap-1.5">
                      {PRESETS.map((p) => {
                        const on = fromDate === daysAgo(p.from) && toDate === daysAgo(p.to);
                        return (
                          <button key={p.label} type="button" aria-pressed={on}
                            onClick={() => { setFromDate(daysAgo(p.from)); setToDate(daysAgo(p.to)); }}
                            className={`a-btn !px-3 !py-1.5 !text-xs ${on ? "a-btn-primary" : ""}`}>
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:w-auto">
                      <label className="min-w-0">
                        <span className="a-muted mb-1 block text-[11px] font-semibold">From</span>
                        <input type="date" value={fromDate} max={toDate || daysAgo(0)}
                          onChange={(e) => setFromDate(e.target.value)} className="a-input min-w-0 !px-2 !py-1.5 !text-xs" />
                      </label>
                      <label className="min-w-0">
                        <span className="a-muted mb-1 block text-[11px] font-semibold">To</span>
                        <input type="date" value={toDate} min={fromDate || undefined} max={daysAgo(0)}
                          onChange={(e) => setToDate(e.target.value)} className="a-input min-w-0 !px-2 !py-1.5 !text-xs" />
                      </label>
                    </div>
                  </div>

                  <div role="tablist" aria-label="Employee activity" className="a-line flex gap-1 border-b p-2">
                    <button type="button" role="tab" aria-selected={activeTab === "idle"} onClick={() => setActiveTab("idle")} className={tabClass("idle")}>
                      <span className="inline-flex items-center gap-1.5"><Clock size={14} /> Idle time{activity ? ` (${idleEvents.length})` : ""}</span>
                    </button>
                    <button type="button" role="tab" aria-selected={activeTab === "screenshots"} onClick={() => setActiveTab("screenshots")} className={tabClass("screenshots")}>
                      <span className="inline-flex items-center gap-1.5"><ImageIcon size={14} /> Screenshots{activity ? ` (${screenshots.length})` : ""}</span>
                    </button>
                  </div>

                  <div role="tabpanel" className="a-track min-h-0 flex-1 overflow-y-auto p-4">
                    {previewError && <p className="mb-3 text-xs font-semibold lg:hidden" style={{ color: "var(--s-cancelled)" }}>{previewError}</p>}
                    {!validRange ? (
                      <Empty icon={AlertCircle} title="Invalid date range" text="Select a start date on or before the end date." />
                    ) : loadingActivity ? (
                      <div className="flex items-center justify-center gap-2 py-14">
                        <RefreshCw className="a-accent h-5 w-5 animate-spin" />
                        <span className="a-muted text-sm">Loading activity…</span>
                      </div>
                    ) : activityError ? (
                      <div>
                        <Empty icon={AlertCircle} title="Couldn't load activity" text={activityError} />
                        <div className="text-center">
                          <button type="button" className="a-btn" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
                    <div className="space-y-5 p-5">
                      <section aria-label="Employee information">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Employee details
                        </h4>
                        <dl className="mt-3 space-y-3 text-sm">
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-500">Department</dt>
                            <dd className="text-right font-medium text-slate-800">
                              {selectedEmployee.department || "Not specified"}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-500">Employment status</dt>
                            <dd className="font-medium text-slate-800">{selectedEmployee.status || "Active"}</dd>
                          </div>
                        </dl>
                      </section>

                      <section aria-label="Activity date filter">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Attendance date range
                        </h4>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <label className="min-w-0">
                            <span className="mb-1 block text-xs font-medium text-slate-600">From</span>
                            <input
                              type="date"
                              value={activityFromDate}
                              max={activityToDate || undefined}
                              onChange={(event) => {
                                setActivity(null);
                                setActivityFromDate(event.target.value);
                              }}
                              className="w-full min-w-0 rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                            />
                          </label>
                          <label className="min-w-0">
                            <span className="mb-1 block text-xs font-medium text-slate-600">To</span>
                            <input
                              type="date"
                              value={activityToDate}
                              min={activityFromDate || undefined}
                              onChange={(event) => {
                                setActivity(null);
                                setActivityToDate(event.target.value);
                              }}
                              className="w-full min-w-0 rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                            />
                          </label>
                        </div>
                      </div>
                    ) : activeTab === "idle" ? (
                      <>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl p-4" style={{ background: "color-mix(in srgb, var(--s-on_hold) 12%, transparent)" }}>
                            <p className="a-muted text-xs font-semibold">Total idle time</p>
                            <p className="mt-1 text-3xl font-extrabold" style={{ color: "var(--s-on_hold)" }}>{formatDuration(activity?.totalIdleSeconds)}</p>

                      <section
                        id="employee-activity-panel"
                        role="tabpanel"
                        aria-labelledby={activeActivityTab === "idle" ? "idle-activity-tab" : "screenshots-activity-tab"}
                        className="min-h-32"
                      >
                        {!validActivityDateRange ? (
                          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                            Choose a valid date range to view activity.
                          </p>
                        ) : loadingActivity ? (
                          <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                            Loading {activeActivityTab === "idle" ? "idle activity" : "screenshots"}...
                          </p>
                        ) : activeActivityTab === "idle" ? (
                          <div className="space-y-3">
                            <div className="rounded-xl bg-amber-50 p-4">
                              <p className="text-xs font-medium text-amber-700">
                                Unproductive hours in range
                              </p>
                              <p className="mt-1 text-2xl font-bold text-amber-900">
                                {formatDuration(activity?.totalInactivitySeconds)}
                              </p>
                              <p className="mt-1 text-xs text-amber-700">
                                Desktop idle: {formatDuration(activity?.totalIdleSeconds)}
                                {" · "}
                                Break duration: {formatDuration(activity?.breakDurationSeconds)}
                              </p>
                              <p className="mt-1 text-xs text-amber-700">
                                {idleEvents.length} idle {idleEvents.length === 1 ? "period" : "periods"}
                              </p>
                            </div>
                            <div className="rounded-xl bg-green-50 p-4">
                              <p className="text-xs font-medium text-green-700">
                                Productive hours in range
                              </p>
                              <p className="mt-1 text-2xl font-bold text-green-900">
                                {formatDuration(activity?.productiveSeconds)}
                              </p>
                              <p className="mt-1 text-xs text-green-700">
                                Working time minus breaks and desktop idle
                              </p>
                            </div>
                            <h4 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-400">
                              Idle periods
                            </h4>
                            {idleEvents.length ? (
                              <div className="mt-2 divide-y divide-slate-100">
                                {idleEvents.map((event) => (
                                  <div key={event.id} className="flex items-center justify-between gap-3 py-2.5">
                                    <p className="min-w-0 truncate text-xs text-slate-600">
                                      {formatDate(event.occurredAt)}
                                    </p>
                                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                                      {formatDuration(event.idleSeconds)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                                No idle periods recorded for this date range.
                              </p>
                            )}
                          </div>
                          <div className="a-surface2 rounded-xl p-4">
                            <p className="a-muted text-xs font-semibold">Idle periods</p>
                            <p className="a-ink mt-1 text-3xl font-extrabold">{idleEvents.length}</p>
                          </div>
                        </div>
                        {idleEvents.length ? (
                          <ul className="a-line a-divide mt-4 divide-y rounded-xl border">
                            {idleEvents.map((event) => (
                              <li key={event.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                <p className="a-ink min-w-0 truncate text-sm font-medium">{formatDate(event.occurredAt)}</p>
                                <span className="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
                                  style={{ color: "var(--s-on_hold)", background: "color-mix(in srgb, var(--s-on_hold) 14%, transparent)" }}>
                                  {formatDuration(event.idleSeconds)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <Empty icon={Clock} title="No idle periods" text="Nothing was recorded in this date range." />
                        )}
                      </>
                    ) : screenshots.length ? (
                      <ul className="a-line a-divide divide-y rounded-xl border">
                        {screenshots.map((screenshot) => (
                          <li key={screenshot.id} className="flex items-center gap-3 px-3 py-3">
                            <span className="a-soft a-accent flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"><ImageIcon size={18} /></span>
                            <div className="min-w-0 flex-1">
                              <p className="a-ink truncate text-sm font-semibold">{formatDate(screenshot.capturedAt)}</p>
                              <p className="a-muted mt-0.5 text-xs">{formatSize(screenshot.fileSize)}</p>
                            </div>
                            <button type="button" disabled={previewLoadingId === screenshot.id}
                              onClick={() => openScreenshot(screenshot, selectedEmployee.name)}
                              className="a-btn a-btn-primary shrink-0 !px-3 !py-1.5 !text-xs">
                              {previewLoadingId === screenshot.id
                                ? <><RefreshCw size={13} className="animate-spin" /> Loading</>
                                : <><Eye size={13} /> View</>}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <Empty icon={ImageIcon} title="No screenshots" text="Nothing was captured in this date range." />
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        </main>
      </div>

      {preview && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Screenshot preview"
          onMouseDown={(e) => { if (e.target === e.currentTarget) closePreview(); }}>
          <div className="pointer-events-none absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="a-card relative flex max-h-full max-w-6xl flex-col overflow-hidden">
            <div className="a-line flex items-center gap-3 border-b px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="a-ink truncate text-sm font-semibold">{preview.name}</p>
                <p className="a-muted text-xs">
                  {formatDate(preview.screenshot.capturedAt)}
                  {previewIndex >= 0 && ` · ${previewIndex + 1} of ${screenshots.length}`}
                </p>
              </div>
              <button type="button" className="a-btn !p-2" aria-label="Previous screenshot"
                disabled={previewIndex <= 0 || previewLoadingId !== null} onClick={() => stepPreview(-1)}>
                <ChevronLeft size={16} />
        </div>

      {previewUrl && preview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot preview"
          className="fixed inset-0 z-[11000] flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => { setPreview(null); setPreviewUrl(""); }}
        >
          <div
            className="max-h-full max-w-6xl rounded-xl bg-white p-4 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-sm font-medium text-slate-700">{formatDate(preview.capturedAt)}</p>
              <button
                type="button"
                onClick={() => { setPreview(null); setPreviewUrl(""); }}
                className="rounded-lg px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
              <button type="button" className="a-btn !p-2" aria-label="Next screenshot"
                disabled={previewIndex < 0 || previewIndex >= screenshots.length - 1 || previewLoadingId !== null} onClick={() => stepPreview(1)}>
                <ChevronRight size={16} />
              </button>
              <button type="button" className="a-btn !p-2" aria-label="Close" onClick={closePreview}>
                <X size={16} />
              </button>
            </div>
            <div className="a-surface2 min-h-0 p-2">
              <img src={preview.url} alt={`Primary display screenshot for ${preview.name}`}
                className="max-h-[75vh] max-w-full rounded-lg object-contain" />
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
};

export default DesktopMonitoring;