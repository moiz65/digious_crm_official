import React, { useState } from "react";
import Sidebar from "./Sidebar";
import { DashboardHeader } from "./DashboardComponents";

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

export default function SettingsLayout({ activeTab, children }) {
  // Sidebar is a drawer below lg, so start closed there
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => window.innerWidth < 1024,
  );
  const [title, subtitle] = PAGES[activeTab];

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeTab}
        setActiveItem={() => {}}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Room for the Sidebar's fixed mobile menu button */}
        <div className="lg:hidden h-16 shrink-0 bg-white" />
        <DashboardHeader title={title} subtitle={subtitle} />
        <main className="flex-1 overflow-y-auto px-4 py-10 md:px-8">
          <div className="w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
