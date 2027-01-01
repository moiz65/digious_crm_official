import React, { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import { DashboardHeader } from "./DashboardComponents";
import { tokens, useTheme } from "../utils/theme";

const PAGES = {
  "company": [
    "Company Profile",
    "Name, timezone and contact details used across the CRM",
  ],
  "attendance-settings": [
    "Attendance Rules",
    "Check-in status, late grace, half-day window, overtime and weekly offs",
  ],
  "break-settings": [
    "Break Rules",
    "Allowed minutes per break type; drives break inactivity",
  ],
  "user-roles": [
    "Roles & Permissions",
    "Create roles, set permissions and assign them to employees",
  ],
  "zk-devices": [
    "ZK Device",
    "Connection settings for the active attendance device",
  ],
  "leave-policy": [
    "Leave Policy",
    "Default totals for new employees and per-person allotments",
  ],
  "payroll": [
    "Payroll Rules",
    "Divisors and deduction rules used when payroll is calculated",
  ],
  "policies": [
    "Company Policies",
    "Active company policies",
  ],
  "org": [
    "Organization",
    "Departments, designations and sub-departments used on onboarding",
  ],
  "holidays": [
    "Holiday Calendar",
    "Company holidays, marked as paid holidays",
  ],
};

// Matches Tailwind's lg breakpoint; below it the Sidebar is a drawer.
const MOBILE_QUERY = "(max-width: 1023.98px)";

export default function SettingsLayout({ activeTab, children }) {
  const { theme } = useTheme();
  const t = tokens[theme];
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => window.matchMedia(MOBILE_QUERY).matches,
  );
  // An unknown tab should not crash the page.
  const [title, subtitle] = PAGES[activeTab] ?? ["Settings", ""];

  // Keep the Sidebar state right when the window is resized or a tablet is rotated.
  useEffect(() => {
    const query = window.matchMedia(MOBILE_QUERY);
    const sync = (event) => setIsSidebarCollapsed(event.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  return (
    <div className={`flex h-[100dvh] overflow-hidden ${t.page}`}>
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeTab}
        setActiveItem={() => {}}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Room for the Sidebar's fixed mobile menu button */}
        <div className={`h-16 shrink-0 lg:hidden ${t.topbar}`} />
        <DashboardHeader title={title} subtitle={subtitle} />
        <main className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-4 sm:py-6 md:px-8 lg:py-8">
          <div className="w-full min-w-0">{children}</div>
        </main>
      </div>
    </div>
  );
}