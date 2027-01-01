// API Configuration Utility
// Centralized API endpoint configuration

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";
const API_VERSION = process.env.REACT_APP_API_VERSION || "v1";
const API_PREFIX = `/api/${API_VERSION}`;
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || API_BASE_URL;
export const config = {
  API_BASE_URL,
  API_VERSION,
  API_PREFIX,
  FULL_API_URL: `${API_BASE_URL}${API_PREFIX}`,
  SOCKET_URL,
  ENVIRONMENT: process.env.REACT_APP_ENV || "development",
  APP_NAME: process.env.REACT_APP_NAME || "Digious CRM",
  APP_VERSION: process.env.REACT_APP_VERSION || "1.0.0",
  ENABLE_ANALYTICS: process.env.REACT_APP_ENABLE_ANALYTICS === "true",
  ENABLE_DEBUG: process.env.REACT_APP_ENABLE_DEBUG === "true",
};

// API Endpoints
export const endpoints = {
  // Auth endpoints
  auth: {
    login: `${config.FULL_API_URL}/auth/login`,
    logout: `${config.FULL_API_URL}/auth/logout`,
    register: `${config.FULL_API_URL}/auth/register`,
    changePassword: `${config.FULL_API_URL}/auth/password`,
    verifyToken: `${config.FULL_API_URL}/auth/verify`,
    ipInfo: `${config.FULL_API_URL}/auth/ip-info`,
    forgotPassword: `${config.FULL_API_URL}/auth/forgot-password`,
    verifyOtp: `${config.FULL_API_URL}/auth/verify-otp`,
    resetPassword: `${config.FULL_API_URL}/auth/reset-password`,
  },

  // Employee endpoints
  employees: {
    base: `${config.FULL_API_URL}/employees`,
    getById: (id) => `${config.FULL_API_URL}/employees/${id}`,
    create: `${config.FULL_API_URL}/employees`,
    update: (id) => `${config.FULL_API_URL}/employees/${id}`,
    delete: (id) => `${config.FULL_API_URL}/employees/${id}`,
    getNextId: `${config.FULL_API_URL}/next-employee-id`,
    checkIdAvailability: (numericId) =>
      `${config.FULL_API_URL}/check-employee-id/${numericId}`,
  },

  // Attendance endpoints
  attendance: {
    checkIn: `${config.FULL_API_URL}/attendance/check-in`,
    checkOut: `${config.FULL_API_URL}/attendance/check-out`,
    today: (employeeId) =>
      `${config.FULL_API_URL}/attendance/today/${employeeId}`,
    monthly: (employeeId, year, month) =>
      `${config.FULL_API_URL}/attendance/monthly/${employeeId}?year=${year}&month=${month}`,
    all: `${config.FULL_API_URL}/attendance/all`,
    status: (employeeId) =>
      `${config.FULL_API_URL}/attendance/status/${employeeId}`,
    generateAbsent: `${config.FULL_API_URL}/attendance/generate-absent`,
    base: `${config.FULL_API_URL}/attendance`,

    // Absence Management endpoints
    absentToday: `${config.FULL_API_URL}/attendance/absent-today`,
    absentByDate: (date) =>
      `${config.FULL_API_URL}/attendance/absent-by-date?date=${date}`,
    absentByRange: (startDate, endDate) =>
      `${config.FULL_API_URL}/attendance/absent-by-range?start_date=${startDate}&end_date=${endDate}`,
    absentSummary: (startDate, endDate) =>
      `${config.FULL_API_URL}/attendance/absent-summary${startDate && endDate ? `?start_date=${startDate}&end_date=${endDate}` : ""}`,
    allWithAbsent: `${config.FULL_API_URL}/attendance/all-with-absent`,

    // Break endpoints
    breakStart: `${config.FULL_API_URL}/attendance/break-start`,
    breakEnd: `${config.FULL_API_URL}/attendance/break-end`,
    breakProgress: `${config.FULL_API_URL}/attendance/break-progress`,
    ongoingBreaks: (employeeId) =>
      `${config.FULL_API_URL}/attendance/ongoing-breaks/${employeeId}`,
    todayBreaks: (employeeId) =>
      `${config.FULL_API_URL}/attendance/today-breaks/${employeeId}`,
    breakSummary: `${config.FULL_API_URL}/attendance/break-summary`,

    // HR Direct Update (no approval required)
    update: (id) => `${config.FULL_API_URL}/attendance/${id}`,
    hrCreate: `${config.FULL_API_URL}/attendance/hr-create`,
  },

  companyCalendar: {
    base: `${config.FULL_API_URL}/company-calendar`,
    byMonth: (year, month) =>
      `${config.FULL_API_URL}/company-calendar?year=${year}&month=${month}`,
    byDate: (date) => `${config.FULL_API_URL}/company-calendar/${date}`,
  },

  // Rules endpoints
  rules: {
    base: `${config.FULL_API_URL}/rules`,
    byId: (id) => `${config.FULL_API_URL}/rules/${id}`,
    breakRules: `${config.FULL_API_URL}/rules/break-rules`,
    workingHours: `${config.FULL_API_URL}/rules/working-hours`,
  },

  // Super Admin system settings (Phase 0+)
  settings: {
    company: `${config.FULL_API_URL}/settings/company`,
    companyPublic: `${config.FULL_API_URL}/settings/company/public`,
    attendance: `${config.FULL_API_URL}/settings/attendance`,
    zkDevices: `${config.FULL_API_URL}/settings/zk-devices`,
    zkDeviceActive: `${config.FULL_API_URL}/settings/zk-devices/active`,
    zkDeviceTest: `${config.FULL_API_URL}/settings/zk-devices/test-connection`,
    zkDeviceById: (id) => `${config.FULL_API_URL}/settings/zk-devices/${id}`,
    leavePolicy: `${config.FULL_API_URL}/settings/leave-policy`,
    leaveAllotments: `${config.FULL_API_URL}/settings/leave-allotments`,
    leaveAllotmentById: (employeeId) =>
      `${config.FULL_API_URL}/settings/leave-allotments/${employeeId}`,
    payroll: `${config.FULL_API_URL}/settings/payroll`,
    policies: `${config.FULL_API_URL}/settings/policies`,
    policyById: (id) => `${config.FULL_API_URL}/settings/policies/${id}`,
    departments: `${config.FULL_API_URL}/settings/departments`,
    departmentById: (id) => `${config.FULL_API_URL}/settings/departments/${id}`,
    designations: `${config.FULL_API_URL}/settings/designations`,
    designationById: (id) => `${config.FULL_API_URL}/settings/designations/${id}`,
    subDepartments: `${config.FULL_API_URL}/settings/sub-departments`,
    subDepartmentById: (id) =>
      `${config.FULL_API_URL}/settings/sub-departments/${id}`,
  },

  // Employee announcements (birthdays, Employee of the Month)
  announcements: {
    base: `${config.FULL_API_URL}/announcements`,
    birthdays: (month) => `${config.FULL_API_URL}/announcements/birthdays?month=${month}`,
    employees: `${config.FULL_API_URL}/announcements/employees`,
    winners: `${config.FULL_API_URL}/announcements/employee-of-month`,
    winnerById: (id) => `${config.FULL_API_URL}/announcements/employee-of-month/${id}`,
  },

  // Roles & permissions (Phase 3)
  roles: {
    base: `${config.FULL_API_URL}/roles`,
    byId: (id) => `${config.FULL_API_URL}/roles/${id}`,
    permissions: `${config.FULL_API_URL}/roles/permissions`,
    rolePermissions: (id) => `${config.FULL_API_URL}/roles/${id}/permissions`,
    usersWithRoles: `${config.FULL_API_URL}/roles/users/with-roles`,
    assignUserRoles: (userId) =>
      `${config.FULL_API_URL}/roles/users/${userId}/roles`,
  },

  // System Info endpoints
  systemInfo: {
    record: `${config.FULL_API_URL}/system-info/record`,
    getByUser: (userId) => `${config.FULL_API_URL}/system-info/user/${userId}`,
  },

  // Activities endpoints
  activities: {
    base: `${config.FULL_API_URL}/activities`,
    getByUser: (userId) => `${config.FULL_API_URL}/activities/user/${userId}`,
  },

  // Leave Management endpoints
  leaves: {
    resetYear: `${config.FULL_API_URL}/leaves/resetYear`,
    requests: `${config.FULL_API_URL}/leaves/requests`,
    create: `${config.FULL_API_URL}/leaves/create`,
    approve: (id) => `${config.FULL_API_URL}/leaves/${id}/approve`,
    reject: (id) => `${config.FULL_API_URL}/leaves/${id}/reject`,
    balances: `${config.FULL_API_URL}/leaves/balances`,
    types: `${config.FULL_API_URL}/leaves/types`,
    calendar: `${config.FULL_API_URL}/leaves/calendar`,
    employeeBalance: (employeeId) =>
      `${config.FULL_API_URL}/leaves/employee/${employeeId}/leaveBalance`,
    all: `${config.FULL_API_URL}/leaves/all`,
    statistics: `${config.FULL_API_URL}/leaves/statistics`,
  },

  // Health check
  health: `${API_BASE_URL}/api/health`,

  // Advances & Loans
  advances: {
    base: `${config.FULL_API_URL}/advances`,
    mine: `${config.FULL_API_URL}/advances/mine`,
    getById: (id) => `${config.FULL_API_URL}/advances/${id}`,
    summary: `${config.FULL_API_URL}/advances/summary`,
  },

  // Applications endpoints
  applications: {
    base: `${config.FULL_API_URL}/applications`,
    getById: (id) => `${config.FULL_API_URL}/applications/${id}`,
    getByEmployee: (employeeId) =>
      `${config.FULL_API_URL}/applications/employee/${employeeId}`,
    create: `${config.FULL_API_URL}/applications`,
    update: (id) => `${config.FULL_API_URL}/applications/${id}`,
    updateStatus: (id) => `${config.FULL_API_URL}/applications/${id}/status`,
    delete: (id) => `${config.FULL_API_URL}/applications/${id}`,
    addDocument: (id) => `${config.FULL_API_URL}/applications/${id}/documents`,
    getStats: (employeeId) =>
      `${config.FULL_API_URL}/applications/stats/${employeeId}`,
    getAll: `${config.FULL_API_URL}/applications/all`,
    searchEmployees: `${config.FULL_API_URL}/applications/employees/search`,
    assignedToMe: `${config.FULL_API_URL}/applications/assigned-to-me`,
    approve: (id) => `${config.FULL_API_URL}/applications/${id}/approve`,
    reject: (id) => `${config.FULL_API_URL}/applications/${id}/reject`,
    withdraw: (id) => `${config.FULL_API_URL}/applications/${id}/withdraw`,
    withdrawAssignment: (id) =>
      `${config.FULL_API_URL}/applications/${id}/withdraw-assignment`,
    updatePriority: (id) =>
      `${config.FULL_API_URL}/applications/${id}/priority`,
    approvalLog: (id) =>
      `${config.FULL_API_URL}/applications/${id}/approval-log`,
    assignees: (id) => `${config.FULL_API_URL}/applications/${id}/assignees`,
  },

  // Memos endpoints
  memos: {
    base: `${config.FULL_API_URL}/memos`,
    getAll: `${config.FULL_API_URL}/memos/all`,
    getByEmployee: (employeeId) =>
      `${config.FULL_API_URL}/memos/employee/${employeeId}`,
    getById: (id) => `${config.FULL_API_URL}/memos/${id}`,
    create: `${config.FULL_API_URL}/memos`,
    update: (id) => `${config.FULL_API_URL}/memos/${id}`,
    delete: (id) => `${config.FULL_API_URL}/memos/${id}`,
    departments: `${config.FULL_API_URL}/memos/departments`,
  },

  // Checkout Missing Management endpoints
  checkoutMissing: `${config.FULL_API_URL}/checkout-missing`,

  // Adjustment endpoints
  adjustments: {
    approvedTickets: `${config.FULL_API_URL}/adjustments/approved-tickets`,
    tickets: `${config.FULL_API_URL}/adjustments/tickets`,
    employeeData: (employeeId) =>
      `${config.FULL_API_URL}/adjustments/employee-data/${employeeId}`,
    updateAttendance: (id) =>
      `${config.FULL_API_URL}/adjustments/attendance/${id}`,
    addAttendance: `${config.FULL_API_URL}/adjustments/attendance`,
    updateLeaves: (employeeId) =>
      `${config.FULL_API_URL}/adjustments/leaves/${employeeId}`,
    updateAbsent: (id) => `${config.FULL_API_URL}/adjustments/absent/${id}`,
    addAbsent: `${config.FULL_API_URL}/adjustments/absent`,
    deleteAbsent: (id) => `${config.FULL_API_URL}/adjustments/absent/${id}`,
    convertAbsentToPaidLeave: (id) =>
      `${config.FULL_API_URL}/adjustments/absent/${id}/convert-to-paid-leave`,
    resolveCheckoutMissing: (id) =>
      `${config.FULL_API_URL}/adjustments/checkout-missing/${id}`,
    closeTicket: (applicationId) =>
      `${config.FULL_API_URL}/adjustments/close-ticket/${applicationId}`,
    ignoreTicket: (applicationId) =>
      `${config.FULL_API_URL}/adjustments/ignore-ticket/${applicationId}`,
    log: (applicationId) =>
      `${config.FULL_API_URL}/adjustments/log/${applicationId}`,
  },

  // Sales endpoints
  sales: {
    base: `${config.FULL_API_URL}/sales`,
    getAll: `${config.FULL_API_URL}/sales`,
    mySales: `${config.FULL_API_URL}/sales/my-sales`,
    summary: `${config.FULL_API_URL}/sales/summary`,
    getById: (id) => `${config.FULL_API_URL}/sales/${id}`,
    create: `${config.FULL_API_URL}/sales`,
    update: (id) => `${config.FULL_API_URL}/sales/${id}`,
    delete: (id) => `${config.FULL_API_URL}/sales/${id}`,
    categories: `${config.FULL_API_URL}/sales/categories`,
    createCategory: `${config.FULL_API_URL}/sales/categories`,
    updateCategory: (id) => `${config.FULL_API_URL}/sales/categories/${id}`,
    deleteCategory: (id) => `${config.FULL_API_URL}/sales/categories/${id}`,
  },

  // Invoice endpoints
  invoices: {
    base: `${config.FULL_API_URL}/invoices`,
    getAll: `${config.FULL_API_URL}/invoices`,
    stats: `${config.FULL_API_URL}/invoices/stats`,
    getById: (id) => `${config.FULL_API_URL}/invoices/${id}`,
    create: `${config.FULL_API_URL}/invoices`,
    send: (id) => `${config.FULL_API_URL}/invoices/${id}/send`,
    update: (id) => `${config.FULL_API_URL}/invoices/${id}`,
    updateStatus: (id) => `${config.FULL_API_URL}/invoices/${id}/status`,
    delete: (id) => `${config.FULL_API_URL}/invoices/${id}`,
  },

  // Client endpoints (customers mapped for invoice UI)
  clients: {
    base: `${config.FULL_API_URL}/clients`,
    getAll: `${config.FULL_API_URL}/clients`,
    create: `${config.FULL_API_URL}/clients`,
  },

  // Customer endpoints
  customers: {
    base: `${config.FULL_API_URL}/customers`,
    getAll: `${config.FULL_API_URL}/customers`,
    getById: (id) => `${config.FULL_API_URL}/customers/${id}`,
    history: (id) => `${config.FULL_API_URL}/customers/${id}/history`,
    update: (id) => `${config.FULL_API_URL}/customers/${id}`,
    delete: (id) => `${config.FULL_API_URL}/customers/${id}`,
    sync: `${config.FULL_API_URL}/customers/sync`,
  },

  // Sales Target endpoints
  salesTargets: {
    getAll: `${config.FULL_API_URL}/sales-targets/all`,
    summary: `${config.FULL_API_URL}/sales-targets/summary`,
    get: (employeeId) => `${config.FULL_API_URL}/sales-targets/${employeeId}`,
    set: (employeeId) => `${config.FULL_API_URL}/sales-targets/${employeeId}`,
    history: (employeeId, year) =>
      `${config.FULL_API_URL}/sales-targets/${employeeId}/history?year=${year}`,
  },

  // Payroll endpoints
  payroll: {
    getMonthly: (year, month) =>
      `${config.FULL_API_URL}/payroll/${year}/${month}`,
    generate: `${config.FULL_API_URL}/payroll/generate`,
    updateStatus: (id) => `${config.FULL_API_URL}/payroll/${id}/status`,
    bulkStatus: `${config.FULL_API_URL}/payroll/bulk-status`,
    getPayslip: (id) => `${config.FULL_API_URL}/payroll/${id}/payslip`,
    editPayroll: (id) => `${config.FULL_API_URL}/payroll/${id}/edit`,
    myPayroll: `${config.FULL_API_URL}/payroll/my-payroll`,
    myPayslip: (id) => `${config.FULL_API_URL}/payroll/my-payslip/${id}`,
  },

  // Attendance Correction endpoints
  attendanceCorrections: {
    create: `${config.FULL_API_URL}/attendance-corrections`,
    my: `${config.FULL_API_URL}/attendance-corrections/my`,
    counts: `${config.FULL_API_URL}/attendance-corrections/counts`,
    tagged: `${config.FULL_API_URL}/attendance-corrections/tagged`,
    taggedAction: (id) =>
      `${config.FULL_API_URL}/attendance-corrections/tagged/${id}`,
    all: `${config.FULL_API_URL}/attendance-corrections/all`,
    hrAction: (id) => `${config.FULL_API_URL}/attendance-corrections/hr/${id}`,
    getById: (id) => `${config.FULL_API_URL}/attendance-corrections/${id}`,
    logs: (id) => `${config.FULL_API_URL}/attendance-corrections/${id}/logs`,
  },

  zkTime: {
    connect: `${API_BASE_URL}/zkTime/connect`,
    syncToday: `${API_BASE_URL}/zkTime/sync-today`, // Will be used as /sync-today/:userId
    deviceInfo: `${API_BASE_URL}/zkTime/device-info`,
    deviceTime: `${API_BASE_URL}/zkTime/device-time`,
  },

  // Managed Leave endpoints
  managedLeaves: {
    create: `${config.FULL_API_URL}/managed-leaves`,
    my: `${config.FULL_API_URL}/managed-leaves/my`,
    counts: `${config.FULL_API_URL}/managed-leaves/counts`,
    balance: `${config.FULL_API_URL}/managed-leaves/balance`,
    tagged: `${config.FULL_API_URL}/managed-leaves/tagged`,
    taggedAction: (id) => `${config.FULL_API_URL}/managed-leaves/tagged/${id}`,
    all: `${config.FULL_API_URL}/managed-leaves/all`,
    hrAction: (id) => `${config.FULL_API_URL}/managed-leaves/hr/${id}`,
    getById: (id) => `${config.FULL_API_URL}/managed-leaves/${id}`,
    logs: (id) => `${config.FULL_API_URL}/managed-leaves/${id}/logs`,
  },

  chat: {
    identity: `${config.FULL_API_URL}/chat/identity`,
    conversations: `${config.FULL_API_URL}/chat/conversations`,
    history: (userId) => `${config.FULL_API_URL}/chat/history/${userId}`,
    send: `${config.FULL_API_URL}/chat/message`,
    upload: `${config.FULL_API_URL}/chat/upload`,
    markRead: `${config.FULL_API_URL}/chat/mark-read`,
    unreadCount: `${config.FULL_API_URL}/chat/unread-count`,
    search: `${config.FULL_API_URL}/chat/search`,
    delete: (id) => `${config.FULL_API_URL}/chat/message/${id}`,
    download: (id) => `${config.FULL_API_URL}/chat/download/${id}`,
    users: `${config.FULL_API_URL}/chat/users`,
  },
};

// Helper function to build URL with query parameters
export const buildUrl = (baseUrl, params = {}) => {
  const url = new URL(baseUrl);
  Object.keys(params).forEach((key) => {
    if (params[key] !== null && params[key] !== undefined) {
      url.searchParams.append(key, params[key]);
    }
  });
  return url.toString();
};

// Helper function to get auth headers
export const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
};

// Helper function to decode JWT and extract user info
export const getDecodedToken = () => {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    // JWT format: header.payload.signature
    const payload = token.split(".")[1];
    const decoded = JSON.parse(atob(payload));
    return decoded;
  } catch (error) {
    console.error("Error decoding token:", error);
    return null;
  }
};

// Helper function to get current employee ID from token
export const getCurrentEmployeeId = () => {
  const decoded = getDecodedToken();
  return decoded?.employeeId || null;
};

// API request helper with error handling and timeout
export const apiRequest = async (url, options = {}) => {
  // Create AbortController for timeout (30s default, configurable)
  const timeout = options.timeout || 30000;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: options.signal || controller.signal,
      headers: {
        ...getAuthHeaders(),
        ...options.headers,
      },
    });

    clearTimeout(timeoutId);

    // Handle non-JSON responses
    const contentType = response.headers.get("content-type");
    if (!contentType || !contentType.includes("application/json")) {
      throw new Error("Server returned non-JSON response");
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || `HTTP error! status: ${response.status}`);
    }

    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === "AbortError") {
      throw new Error("Request timed out - please try again");
    }
    console.error("API Request Error:", error);
    throw error;
  }
};

// Debug logger (only logs in development)
export const debugLog = (...args) => {
  if (config.ENABLE_DEBUG) {
    console.log("[DEBUG]", ...args);
  }
};

export { API_BASE_URL, SOCKET_URL };

export default config;
