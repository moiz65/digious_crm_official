// App.js - COMPLETE FIXED VERSION
import { companyName, loadBranding } from './utils/branding';
import React, { useEffect, useState } from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";

// Login & Signup
import LoginPage from "./components/LoginPage";
import SignUpPage from "./components/SignUpPage";
import ChangePasswordPage from "./components/ChangePasswordPage";
import ForgotPasswordPage from "./components/ForgotPasswordPage";
import VerifyOTPPage from "./components/VerifyOTPPage";
import UnauthorizedPage from "./pages/UnauthorizedPage";
import Announcements from "./pages/Announcements";
import CelebrationPopup from "./components/CelebrationPopup";

// Admin Pages
import Dashboard from "./pages/SuperAdmin/Dashboard";
import Attendance from "./pages/SuperAdmin/Attendance";
import ActivityTracker from "./pages/SuperAdmin/ActivityTracker";
import Employees from "./pages/SuperAdmin/Employee";
import AdminSalesManagement from "./pages/SuperAdmin/AdminSalesManagement";
import PayrollManagement from "./pages/SuperAdmin/PayrollManagement";
import AdminExpense from "./pages/Admin/AdminExpense";
import AdminAdvances from "./pages/Admin/AdminAdvances";
import AdminMemos from "./pages/Admin/AdminMemos";
import Customer from "./pages/SuperAdmin/Customer";
import Invoice from "./pages/SuperAdmin/Invoice";
import RolesManagement from "./pages/Admin/RolesManagement";
import AttendanceSettings from "./pages/SuperAdmin/AttendanceSettings";
import CompanySettings from "./pages/SuperAdmin/CompanySettings";
import BreakSettings from "./pages/SuperAdmin/BreakSettings";
import ZkDeviceSettings from "./pages/SuperAdmin/ZkDeviceSettings";
import LeavePolicySettings from "./pages/SuperAdmin/LeavePolicySettings";
import PayrollSettings from "./pages/SuperAdmin/PayrollSettings";
import PoliciesSettings from "./pages/SuperAdmin/PoliciesSettings";
import OrgStructureSettings from "./pages/SuperAdmin/OrgStructureSettings";
import HolidayCalendarSettings from "./pages/SuperAdmin/HolidayCalendarSettings";
import AdminSalesTiers from "./pages/SuperAdmin/AdminSalesTiers";
import AdminSalesQuarters from "./pages/SuperAdmin/AdminSalesQuarters";
import AdminSalesPerformance from "./pages/SuperAdmin/AdminSalesPerformance";
import SalesEmployeeAssignment from "./pages/SuperAdmin/SalesEmployeeAssignment";

// HR Pages
import HRDashboard from "./pages/HR/HRDashboard";
import HrAttendance from "./pages/HR/HrAttendance";
import HRMyAttendance from "./pages/HR/HRMyAttendance";
import EmployeeManagement from "./pages/HR/EmployeeManagement";
import EmployeeOnboarding from "./pages/HR/EmployeeOnboarding";
import Applications_and_Memos from "./pages/HR/Applications_and_Memos";
import HrMemos from "./pages/HR/HrMemos";
import HrReportsManagement from "./pages/HR/HrReportsManagement";
import AttendanceAdjustment from "./pages/HR/AttendanceAdjustment";
import DesktopMonitoring from "./pages/DesktopMonitoring";


// Employee Pages
import ProductionDashboard from "./pages/Employees/ProductionDashboard";
import BusinessUnitHeadDashboard from "./pages/Employees/BusinessUnitHeadDashboard";
import EmployeeAttendance from "./pages/Employees/EmployeeAtt";
import EmployeeDetails from "./pages/Employees/EmployeeDetails";
import ApplicationandMemoEmployees from "./pages/Employees/ApplicationandMemoEmployees";
import EmployeeMemos from "./pages/Employees/EmployeeMemos";
import EmployeePayroll from "./pages/Employees/EmployeePayroll";
import EmployeeAdvances from "./pages/Employees/EmployeeAdvances";
import Sales from "./pages/Employees/Sales";
import AttendanceCorrectionPage from "./components/AttendanceCorrectionPage";
import MySettings from "./pages/MySettings";

import { PasscodeProvider } from "../src/context/PasscodeContext";
import { ChatProvider } from "../src/context/ChatContext";
// import DesktopNotificationManager from "./components/DesktopNotificationManager";r
import DesktopNotificationManager from "./components/DesktopNotificationManager";
import { NotificationProvider } from "./components/Notifications";
import ChatDashboard from "./components/ChatDashboard";
import DesktopMonitor from "./components/DesktopMonitor";


// ✅ Wrapper component for ChatDashboard
const ChatDashboardWrapper = () => {
  const location = useLocation();
  const publicRoutes = [
    "/login",
    "/signup",
    "/forgot-password",
    "/verify-otp",
    "/change-password",
    "/unauthorized",
  ];

  // ✅ ONLY show ChatDashboard on non-public routes
  if (publicRoutes.includes(location.pathname)) {
    return null;
  }

  return (
    <ProtectedRoute>
      <ChatDashboard />
    </ProtectedRoute>
  );
};

function AppContent() {
  // Re-render everything under here when the company name changes.
  const [brand, setBrand] = useState(companyName);
  useEffect(() => {
    const sync = () => setBrand(companyName());
    window.addEventListener('branding:changed', sync);
    loadBranding();
    return () => window.removeEventListener('branding:changed', sync);
  }, []);
  useEffect(() => { document.title = `${brand} CRM`; }, [brand]);
  return (
    <ChatProvider>
      <NotificationProvider>
      <div className="App">
        <Routes>
          {/* ✅ Public routes - FIRST */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/verify-otp" element={<VerifyOTPPage />} />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />

          <Route
            path="/my-settings"
            element={
              <ProtectedRoute>
                <MySettings />
              </ProtectedRoute>
            }
          />

          <Route
            path="/announcements"
            element={
              <ProtectedRoute>
                <Announcements />
              </ProtectedRoute>
            }
          />

          {/* Admin Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute requiredRole="admin">
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sales"
            element={
              <ProtectedRoute requiredRole="admin">
                  <AdminSalesManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sales-tiers"
            element={
              <ProtectedRoute requiredRole="admin">
                  <AdminSalesTiers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sales-quarters"
            element={
              <ProtectedRoute requiredRole="admin">
                  <AdminSalesQuarters />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sales-performance"
            element={
              <ProtectedRoute requiredRole="admin">
                  <AdminSalesPerformance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sales-employees"
            element={
              <ProtectedRoute requiredRole="admin">
                  <SalesEmployeeAssignment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expenses"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminExpense />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operations-manager/expenses"
            element={
              <ProtectedRoute
                requiredRole="employee"
                requiredDesignation="Operations Manager"
              >
                <AdminExpense />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payroll"
            element={
              <ProtectedRoute requiredRole="admin">
                  <PayrollManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/advances"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminAdvances />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/customers"
            element={
              <ProtectedRoute requiredRole="admin">
                  <Customer />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/attendance"
            element={
              <ProtectedRoute requiredRole="admin">
                <Attendance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/employees"
            element={
              <ProtectedRoute requiredRole="admin">
                <Employees />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/applications"
            element={
              <ProtectedRoute requiredRole="admin">
                <Applications_and_Memos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/activity"
            element={
              <ProtectedRoute requiredRole="admin">
                <ActivityTracker />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/desktop-monitor"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <DesktopMonitoring />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/memos"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminMemos />
              </ProtectedRoute>
            }
          />
          <Route path="/admin/invoice" element={<Invoice />} />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <Navigate to="/admin/settings/company" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/company"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <CompanySettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/attendance"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <AttendanceSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/breaks"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <BreakSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/zk-devices"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <ZkDeviceSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/leave-policy"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <LeavePolicySettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/payroll"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <PayrollSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/policies"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <PoliciesSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/org"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <OrgStructureSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings/holidays"
            element={
              <ProtectedRoute requiredRole={["admin", "superadmin", "super admin"]}>
                <HolidayCalendarSettings />
              </ProtectedRoute>
            }
          />

          {/* HR Routes */}
          <Route
            path="/hr/dashboard"
            element={
              <ProtectedRoute requiredRole="hr">
                <HRDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/employee-management"
            element={
              <ProtectedRoute requiredRole="hr">
                <EmployeeManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/desktop-monitor"
            element={
              <ProtectedRoute requiredRole="hr">
                <DesktopMonitoring />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operations-manager/desktop-monitor"
            element={
              <ProtectedRoute requiredRole="employee" requiredDesignation="Operations Manager">
                <DesktopMonitoring />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/onboarding"
            element={
              <ProtectedRoute requiredRole="hr">
                <EmployeeOnboarding />
              </ProtectedRoute>
            }
          />
          {/* <Route
            path="/hr/attendance"
            element={
              <ProtectedRoute requiredRole="hr">
                <HrAttendance initialTab="overview" />
              </ProtectedRoute>
            }
          /> */}
          <Route
            path="/hr/attendance/employee"
            element={
              <ProtectedRoute requiredRole="hr">
                <HrAttendance initialTab="employees" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/attendance/overview"
            element={
              <ProtectedRoute requiredRole="hr">
                <HrAttendance initialTab="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/attendance/calendar"
            element={
              <ProtectedRoute requiredRole="hr">
                <HrAttendance initialTab="calendar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/my-attendance"
            element={
              <ProtectedRoute requiredRole="hr">
                <HRMyAttendance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/attendance-adjustment"
            element={
              <ProtectedRoute requiredRole="hr">
                <AttendanceAdjustment />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/applications"
            element={<Navigate to="/hr/applications-memos" replace />}
          />
          <Route
            path="/hr/applications-memos"
            element={
              <ProtectedRoute requiredRole="hr">
                <Applications_and_Memos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/memos"
            element={
              <ProtectedRoute requiredRole="hr">
                <HrMemos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/reports-management"
            element={
              <ProtectedRoute requiredRole="hr">
                <HrReportsManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/employees"
            element={
              <ProtectedRoute requiredRole="hr">
                <EmployeeManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hr/user-roles"
            element={<Navigate to="/admin/roles" replace />}
          />
          <Route
            path="/hr/role-management"
            element={<Navigate to="/admin/roles" replace />}
          />
          <Route
            path="/hr/settings"
            element={<Navigate to="/admin/settings/company" replace />}
          />
          <Route
            path="/hr/attendance-corrections"
            element={
              <ProtectedRoute requiredRole="hr">
                <AttendanceCorrectionPage />
              </ProtectedRoute>
            }
          />

          {/* Employee Routes */}
          <Route
            path="/employee/dashboard"
            element={
              <ProtectedRoute requiredRole="employee">
                <ProductionDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/operations-manager/dashboard"
            element={
              <ProtectedRoute
                requiredRole="employee"
                requiredDesignation="Operations Manager"
              >
                <BusinessUnitHeadDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/attendance"
            element={
              <ProtectedRoute requiredRole="employee">
                <EmployeeAttendance />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/sales"
            element={
              <ProtectedRoute requiredRole="employee">
                  <Sales />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/profile"
            element={
              <ProtectedRoute requiredRole="employee">
                  <EmployeeDetails />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/hr/profile"
            element={
              <ProtectedRoute requiredRole="hr">
                <PasscodeProvider>
                  <EmployeeDetails />
                </PasscodeProvider>
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/applications"
            element={
              <ProtectedRoute requiredRole="employee">
                <ApplicationandMemoEmployees />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/memos"
            element={
              <ProtectedRoute requiredRole="employee">
                <EmployeeMemos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/payroll"
            element={
              <ProtectedRoute requiredRole="employee">
                  <EmployeePayroll />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/advances"
            element={
              <ProtectedRoute requiredRole="employee">
                <EmployeeAdvances />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/hr/payroll"
            element={
              <ProtectedRoute requiredRole="hr">
                <PasscodeProvider>
                  <EmployeePayroll />
                </PasscodeProvider>
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/settings"
            element={<Navigate to="/employee/dashboard" replace />}
          />
          <Route
            path="/employee/attendance-corrections"
            element={
              <ProtectedRoute requiredRole="employee">
                <AttendanceCorrectionPage />
              </ProtectedRoute>
            }
          />

          {/* Legacy routes */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/hrattendance" element={<HrAttendance />} />
          <Route path="/activity-tracker" element={<ActivityTracker />} />
          <Route path="/testdashboard" element={<ActivityTracker />} />
          <Route path="/employeeattendance" element={<EmployeeAttendance />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/add-employees" element={<EmployeeOnboarding />} />
          <Route path="/employeedetails" element={<EmployeeDetails />} />
          <Route
            path="/application-memos"
            element={<Navigate to="/employee/applications" replace />}
          />
          <Route
            path="/applications-memos"
            element={<Navigate to="/employee/applications" replace />}
          />
          <Route
            path="/sales"
            element={
                <AdminSalesManagement />
            }
          />

          <Route
            path="/admin/roles"
            element={
              <ProtectedRoute requiredRole="admin">
                <RolesManagement />
              </ProtectedRoute>
            }
          />

          {/* Default redirect - LAST */}
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>

        {/* ChatDashboard ONLY on protected routes */}
        <ChatDashboardWrapper />
        <DesktopMonitor />
        {/* <DesktopNotificationManager /> */}
        <DesktopNotificationManager />
        <CelebrationPopup />
      </div>
      </NotificationProvider>
    </ChatProvider>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <PasscodeProvider>
          <AppContent />
        </PasscodeProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: "#333",
              color: "#fff",
              borderRadius: "8px",
              fontSize: "14px",
            },
            success: {
              style: { background: "#16a34a" },
              iconTheme: { primary: "#fff", secondary: "#16a34a" },
            },
            error: {
              style: { background: "#dc2626" },
              iconTheme: { primary: "#fff", secondary: "#dc2626" },
            },
          }}
        />
      </AuthProvider>
    </Router>
  );
}

export default App;