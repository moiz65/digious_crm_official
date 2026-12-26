import React, { useState, useEffect, useCallback } from "react";
import { Menu, X, ChevronRight, Sun, Moon, Home, User } from "lucide-react";
import EmployeeSidebar from "../../components/EmployeeSidebar";
import HrSidebar from "../../components/HrSidebar";
import EmployeePersonalProfile from "../../components/EmployeePersonalProfile";
import { useAuth } from "../../context/AuthContext";
import { useTheme, tokens } from "../../utils/theme";

/* ════════════════════════════════════════════════════════════
   Shell: Command Center (matches EmployeePersonalProfileV2 & Payroll)
   ─────────────────────────────────────────────────────────
   [ top app bar ]  (identity chip · breadcrumb · theme)
   [ sidebar ]      [ main ]
   • Sidebar: collapsible on desktop, drawer on mobile.
   • Main: heading + content slot.
   ════════════════════════════════════════════════════════════ */

const ext = {
  light: {
    work: "bg-slate-50",
    surface: "bg-white",
    line: "border-slate-200",
    accent: "text-blue-600",
    accentSoft: "bg-blue-50 text-blue-700 border border-blue-200",
    ghost: "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
    railBg: "bg-slate-50",
    overlay: "bg-slate-900/40",
  },
  dark: {
    work: "bg-slate-950",
    surface: "bg-slate-900",
    line: "border-slate-800",
    accent: "text-cyan-400",
    accentSoft: "bg-cyan-500/10 text-cyan-300 border border-cyan-500/20",
    ghost: "bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800",
    railBg: "bg-slate-900",
    overlay: "bg-slate-950/60",
  },
};

const useT = () => {
  const { theme, isDark, toggle } = useTheme();
  return { T: { ...tokens[theme], ...ext[theme] }, theme, isDark, toggle };
};

const Attendance = () => {
  const { T, isDark, toggle } = useT();
  const { user, role } = useAuth();
  const isHR = role === "hr" || role === "admin";
  const Sidebar = isHR ? HrSidebar : EmployeeSidebar;

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("profile");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [employeeId, setEmployeeId] = useState(null);

  // Load logged-in employee ID
  
  useEffect(() => {
    const loadEmployeeId = () => {
      try {
        const userData = localStorage.getItem("user");
        if (userData) {
          const u = JSON.parse(userData);
          const id = u.employeeId || u.employee_id || u.id;
          setEmployeeId(id);
        }
      } catch (e) {
        console.error("Error reading user from localStorage:", e);
      }
    };
    loadEmployeeId();
  }, []);

  const toggleMobileMenu = useCallback(() => setIsMobileMenuOpen((p) => !p), []);
  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);

  const displayName =
    user?.name || user?.full_name || user?.email?.split("@")[0] || "Employee";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`flex h-screen ${T.work} ${T.text} antialiased`}>

      {/* ─────── DESKTOP SIDEBAR ─────── */}
      <aside
        className={`hidden flex-shrink-0 flex-col border-r transition-[width] duration-200 lg:flex ${T.line} ${T.railBg} ${
          isSidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          setIsCollapsed={setIsSidebarCollapsed}
          activeItem={activeItem}
          setActiveItem={setActiveItem}
        />
      </aside>

      {/* ─────── MAIN COLUMN ─────── */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">

        {/* ── TOP APP BAR ── */}
        <header
          className={`sticky top-0 z-30 flex-shrink-0 border-b ${T.line} ${T.surface}/95 backdrop-blur`}
        >
          <div className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
            {/* Mobile menu button */}
            <button
              onClick={toggleMobileMenu}
              className={`rounded-lg p-2 lg:hidden ${T.ghost}`}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Identity chip */}
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`relative flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg text-xs font-bold ${T.accentSoft}`}
              >
                {initials}
              </div>
              <div className="min-w-0">
                <p className={`truncate text-sm font-semibold leading-tight ${T.title}`}>
                  {displayName}
                </p>
                <p className={`truncate text-[11px] leading-tight ${T.muted}`}>
                  {isHR ? "HR" : "Employee"} · Profile
                </p>
              </div>
            </div>

            <div
              className={`mx-1 hidden h-6 w-px sm:block ${
                isDark ? "bg-slate-800" : "bg-slate-200"
              }`}
            />

            {/* Breadcrumb */}
            <nav className={`hidden items-center gap-1.5 text-xs sm:flex ${T.faint}`}>
              <Home className="h-3 w-3" />
              <ChevronRight className="h-3 w-3" />
              <span className={`font-medium ${T.muted}`}>Profile</span>
            </nav>

            <div className="flex-1" />

            {/* Actions */}
            <div className="flex items-center gap-1.5">
              {/* <button
                onClick={toggle}
                className={`rounded-lg p-2 ${T.ghost}`}
                title="Toggle theme"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button> */}
            </div>
          </div>
        </header>

        {/* ── MAIN CONTENT ── */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto px-4 py-6 sm:px-6">

            {/* Page heading */}
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h1 className={`text-2xl font-bold tracking-tight ${T.title}`}>
                  My Profile
                </h1>
                <p className={`mt-0.5 text-sm ${T.muted}`}>
                  Personal and professional information about you.
                </p>
              </div>
              <span
                className={`hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold sm:inline-flex ${T.accentSoft}`}
              >
                <User className="h-3.5 w-3.5" /> Profile
              </span>
            </div>

            {/* Content slot */}
            <EmployeePersonalProfile employeeId={employeeId} />
          </div>
        </main>
      </div>

      {/* ─────── MOBILE DRAWER ─────── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className={`absolute inset-0 ${T.overlay}`}
            onClick={closeMobileMenu}
            aria-label="Close menu"
          />
          <div
            className={`absolute inset-y-0 left-0 flex w-64 flex-col ${T.surface} shadow-xl`}
          >
            <div
              className={`flex items-center justify-between border-b px-3 py-2.5 ${T.line}`}
            >
              <span className={`text-xs font-bold uppercase tracking-wider ${T.faint}`}>
                Menu
              </span>
              <button
                onClick={closeMobileMenu}
                className={`rounded-md p-1.5 ${T.ghost}`}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Sidebar
                isCollapsed={false}
                setIsCollapsed={setIsMobileMenuOpen}
                activeItem={activeItem}
                setActiveItem={setActiveItem}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Attendance;