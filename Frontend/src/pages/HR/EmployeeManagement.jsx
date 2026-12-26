// Frontend/src/pages/HR/EmployeeManagement.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import HrSidebar from '../../components/HrSidebar';
import { useAuth } from '../../context/AuthContext';
import { confirmDialog } from '../../utils/confirm';
import { config, endpoints } from '../../config/api';
import {
  DashboardHeader,
  RoleBasedNav,
} from "../../components/DashboardComponents";
import { 
  Users, Search, Plus, Edit, Trash2, Eye, Download,
  Mail, Phone, MapPin, Calendar, Briefcase, X, Loader,
  UserCheck, UserX
} from 'lucide-react';
import { generateTablePDF, exportToCSV } from '../../utils/pdfExport';
import toast from 'react-hot-toast';
import { useTheme, tokens } from '../../utils/theme';

const API_URL = config.FULL_API_URL;

// Page-level classes on top of theme.js tokens
const pageExt = {
  light: {
    surface: "bg-white",
    soft: "bg-[#F5F9FE]",
    line: "border-[#DCE7F3]",
    rowHover: "hover:bg-[#F3F8FE]",
    accentSoft: "bg-[#EAF4FF] text-[#0F5FAE]",
    accentRing: "ring-2 ring-[#1670C9]",
    input:
      "bg-white border border-[#CBDAEA] text-[#10243C] placeholder:text-[#5D718A] outline-none focus:border-[#1670C9] focus:ring-2 focus:ring-[#1670C9]/20",
    danger: "border border-rose-200 bg-white text-rose-700 hover:bg-rose-50",
    status: {
      Active: "bg-emerald-50 text-emerald-700",
      Inactive: "bg-rose-50 text-rose-700",
      "On Leave": "bg-amber-50 text-amber-700",
      Terminated: "bg-slate-100 text-slate-700",
    },
  },
  dark: {
    surface: "bg-[#11151D]",
    soft: "bg-white/[0.03]",
    line: "border-white/[0.08]",
    rowHover: "hover:bg-white/[0.04]",
    accentSoft: "bg-sky-400/10 text-sky-300",
    accentRing: "ring-2 ring-sky-400",
    input:
      "bg-[#11151D] border border-white/10 text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20",
    danger: "border border-rose-400/30 text-rose-300 hover:bg-rose-400/10",
    status: {
      Active: "bg-emerald-400/10 text-emerald-300",
      Inactive: "bg-rose-400/10 text-rose-300",
      "On Leave": "bg-amber-400/10 text-amber-300",
      Terminated: "bg-white/5 text-slate-300",
    },
  },
};

const usePageTheme = () => {
  const { theme } = useTheme();
  return { ...tokens[theme], ...pageExt[theme] };
};

const DEPARTMENT_OPTIONS = [
const FALLBACK_DEPARTMENTS = [
  "HR",
  "Sales",
  "Supporting Staff",
  "Production",
  "Digital Marketing",
  "Operations",
];

const FALLBACK_DESIGNATIONS = [
  "Internee",
  "Operations Manager",
  "Sr. Sales Executive",
  "HR Intern",
  "HR Manager",
  "Sales Executive",
  "Bidder",
  "Team Lead Sales",
  "Team Lead Development",
  "Production Manager",
  "Business Unit Head",
  "Sr. Graphics Designer",
  "Jr. Graphics Designer",
  "Animation Artist",
  "SEO Executive",
  "SEO Speacialist",
  "Social Media Marketer",
  "Office Boy",
  "Support Staff",
  "Sr. Developer",
  "Jr.Developer",
];

const FALLBACK_SUB_DEPARTMENTS = [
  "Design - Sales",
  "Sales Team",
  "Bidding",
  "HR Operations",
  "Recruitment",
  "Development",
  "Graphics Design",
  "Animation",
  "SEO",
  "Social Media",
  "Operations",
  "Support Staff",
  "Production",
  "Management",
  "Digital Marketing",
  "Administration",
];

/** Keep legacy free-text values selectable so edits don't wipe them. */
const withCurrentOption = (options, current) => {
  if (!current || options.includes(current)) return options;
  return [current, ...options];
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const dateOnly = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateOnly) return dateOnly[1];

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDateOnly = (value) => {
  const dateOnly = toDateInputValue(value);
  if (!dateOnly) return "N/A";

  const [year, month, day] = dateOnly.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
};

const EmployeeManagement = () => {
  const { role } = useAuth();
  const T = usePageTheme();
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState("employees");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterDept, setFilterDept] = useState("All");
  const [filterStatus, setFilterStatus] = useState("Active"); // New: Active/Inactive filter
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editFormData, setEditFormData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [DEPARTMENT_OPTIONS, setDepartmentOptions] = useState(FALLBACK_DEPARTMENTS);
  const [DESIGNATION_OPTIONS, setDesignationOptions] = useState(FALLBACK_DESIGNATIONS);
  const [SUB_DEPARTMENT_OPTIONS, setSubDepartmentOptions] = useState(FALLBACK_SUB_DEPARTMENTS);

  // Fetch employees from API
  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    const token =
      localStorage.getItem("token") || localStorage.getItem("authToken") || "";
    const headers = { Authorization: `Bearer ${token}` };
    const loadNames = async (url, fallback, setter) => {
      try {
        const res = await fetch(url, { headers });
        const data = await res.json();
        if (!res.ok || !data.success || !Array.isArray(data.data)) return;
        const names = data.data
          .map((row) => row.name)
          .filter(Boolean);
        if (names.length) setter(names);
      } catch {
        setter(fallback);
      }
    };
    loadNames(endpoints.settings.departments, FALLBACK_DEPARTMENTS, setDepartmentOptions);
    loadNames(endpoints.settings.designations, FALLBACK_DESIGNATIONS, setDesignationOptions);
    loadNames(
      endpoints.settings.subDepartments,
      FALLBACK_SUB_DEPARTMENTS,
      setSubDepartmentOptions,
    );
  }, []);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${API_URL}/employees?include_inactive=true`,
      );
      const data = await response.json();

      if (data.success && Array.isArray(data.data)) {
        setEmployees(data.data);
      } else {
        setEmployees([]);
      }
      setError(null);
    } catch (err) {
      console.error("Error fetching employees:", err);
      setError("Failed to load employees");
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  // Get unique departments from employees
  const departments = [
    "All",
    ...new Set(employees.map((emp) => emp.department || "N/A")),
  ];

  // Get unique statuses
  const statuses = ["All", "Active", "Inactive"];

  const filteredEmployees = employees.filter((emp) => {
    const term = searchTerm.toLowerCase();
    const matchesSearch =
      (emp.name || "").toLowerCase().includes(term) ||
      (emp.email || "").toLowerCase().includes(term) ||
      (emp.employee_id || "").toLowerCase().includes(term);
    const matchesDept = filterDept === "All" || emp.department === filterDept;
    const matchesStatus = filterStatus === "All" || emp.status === filterStatus;
    return matchesSearch && matchesDept && matchesStatus;
  });

  const handleDeleteEmployee = async (id) => {
    if (await confirmDialog('Are you sure you want to delete this employee?')) {
      try {
        const response = await fetch(`${API_URL}/employees/${id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });

        if (response.ok) {
          setEmployees(employees.filter((emp) => emp.id !== id));
          toast.success("Employee deleted successfully!");
        } else {
          toast.error("Failed to delete employee");
        }
      } catch (err) {
        console.error("Error deleting employee:", err);
        toast.error("Failed to delete employee");
      }
    }
  };

  const handleExportPDF = () => {
    try {
      const dataToExport = filteredEmployees;

      if (dataToExport.length === 0) {
        toast.error("No employees to export");
        return;
      }

      const columns = [
        { key: "employee_id", label: "Office ID", width: 12 },
        { key: "name", label: "Name", width: 20 },
        { key: "email", label: "Email", width: 22 },
        { key: "phone", label: "Phone", width: 15 },
        { key: "department", label: "Department", width: 16 },
        { key: "position", label: "Position", width: 16 },
        { key: "designation", label: "Designation", width: 16 },
        { key: "cnic", label: "CNIC", width: 16 },
        { key: "bank_account", label: "Bank Account", width: 18 },
        { key: "join_date", label: "Join Date", width: 14 },
        { key: "status", label: "Status", width: 12 },
      ];

      const filename = `Employee_Report_${new Date().toISOString().split("T")[0]}.pdf`;
      generateTablePDF(
        "Employee Management Report",
        "Complete Employee Directory",
        columns,
        dataToExport,
        filename,
      );
      console.log("✅ PDF exported successfully");
    } catch (error) {
      console.error("❌ Export error:", error);
      toast.error("Failed to export PDF");
    }
  };

  const handleExportCSV = () => {
    try {
      const dataToExport = filteredEmployees;

      if (dataToExport.length === 0) {
        toast.error("No employees to export");
        return;
      }

      const columns = [
        { key: "employee_id", label: "Office ID" },
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Phone" },
        { key: "department", label: "Department" },
        { key: "position", label: "Position" },
        { key: "designation", label: "Designation" },
        { key: "cnic", label: "CNIC" },
        { key: "bank_account", label: "Bank Account" },
        { key: "join_date", label: "Join Date" },
        { key: "address", label: "Address" },
        { key: "emergency_contact", label: "Emergency Contact" },
        { key: "status", label: "Status" },
      ];

      const filename = `Employee_Report_${new Date().toISOString().split("T")[0]}`;
      exportToCSV(columns, dataToExport, filename);
      console.log("✅ CSV exported successfully");
    } catch (error) {
      console.error("❌ Export error:", error);
      toast.error("Failed to export CSV");
    }
  };

  const handleViewDetails = async (employee) => {
    try {
      const response = await fetch(`${API_URL}/employees/${employee.id}`);
      const data = await response.json();

      if (data.success && data.data) {
        const fullEmployee = {
          ...data.data,
          laptop: data.data.resources?.laptop || false,
          laptop_serial: data.data.resources?.laptop_serial || null,
          charger: data.data.resources?.charger || false,
          charger_serial: data.data.resources?.charger_serial || null,
          mouse: data.data.resources?.mouse || false,
          mouse_serial: data.data.resources?.mouse_serial || null,
          keyboard: data.data.resources?.keyboard || false,
          keyboard_serial: data.data.resources?.keyboard_serial || null,
          monitor: data.data.resources?.monitor || false,
          monitor_serial: data.data.resources?.monitor_serial || null,
          mobile: data.data.resources?.mobile || false,
          mobile_serial: data.data.resources?.mobile_serial || null,
          resources_note: data.data.resources?.resources_note || null,
          dynamicResources: data.data.dynamicResources || [],
        };
        setSelectedEmployee(fullEmployee);
      } else {
        setSelectedEmployee(employee);
      }
    } catch (err) {
      console.error("Error fetching full employee details:", err);
      setSelectedEmployee(employee);
    }

    setEditFormData(null);
    setIsEditMode(false);
    setShowDetailsModal(true);
  };

  const handleEditEmployee = (employee) => {
    const formData = { ...employee };
    ["join_date", "dob", "cnic_issue_date", "cnic_expiry_date"].forEach(
      (field) => {
        formData[field] = toDateInputValue(formData[field]);
      },
    );
    if (!formData.allowances) {
      formData.allowances = [];
    }
    if (!formData.dynamicResources && !formData.dynamic_resources) {
      formData.dynamicResources = [];
      formData.dynamic_resources = [];
    } else if (!formData.dynamic_resources && formData.dynamicResources) {
      formData.dynamic_resources = formData.dynamicResources;
    } else if (!formData.dynamicResources && formData.dynamic_resources) {
      formData.dynamicResources = formData.dynamic_resources;
    }

    formData.newAllowanceName = "";
    formData.newAllowanceAmount = "";
    formData.newResourceName = "";
    formData.newResourceSerial = "";

    setEditFormData(formData);
    setIsEditMode(true);
  };

  const handleEditFormChange = (field, value) => {
    setEditFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const addAllowance = () => {
    const name = (editFormData?.newAllowanceName || "").trim();
    const amount = Number(editFormData?.newAllowanceAmount || 0);
    if (!name || !amount) {
      toast.error("Provide allowance name and amount");
      return;
    }
    const updated = [
      ...(editFormData.allowances || []),
      { allowance_name: name, allowance_amount: amount },
    ];
    handleEditFormChange("allowances", updated);
    handleEditFormChange("newAllowanceName", "");
    handleEditFormChange("newAllowanceAmount", "");
  };

  const removeAllowance = (idx) => {
    const list = [...(editFormData.allowances || [])];
    list.splice(idx, 1);
    handleEditFormChange("allowances", list);
  };

  const addDynamicResource = () => {
    const name = (editFormData?.newResourceName || "").trim();
    const serial = (editFormData?.newResourceSerial || "").trim();
    if (!name) {
      toast.error("Provide resource name");
      return;
    }
    const base =
      editFormData.dynamic_resources || editFormData.dynamicResources || [];
    const updated = [...base, { resource_name: name, resource_serial: serial }];
    handleEditFormChange("dynamic_resources", updated);
    handleEditFormChange("dynamicResources", updated);
    handleEditFormChange("newResourceName", "");
    handleEditFormChange("newResourceSerial", "");
  };

  const removeDynamicResource = (idx) => {
    const list = [
      ...(editFormData.dynamic_resources ||
        editFormData.dynamicResources ||
        []),
    ];
    list.splice(idx, 1);
    handleEditFormChange("dynamic_resources", list);
    handleEditFormChange("dynamicResources", list);
  };

  const handleSaveEmployee = async () => {
    try {
      setIsSaving(true);
      const employeeName = (editFormData?.name || "").trim();
      if (!employeeName) {
        toast.error("Employee name is required");
        return;
      }

      const normalizedAllowances = (editFormData.allowances || []).map((a) => ({
        allowance_name: a.allowance_name || a.name,
        allowance_amount: Number(a.allowance_amount || a.amount || 0),
      }));

      const dynamicResourcesPayload =
        editFormData.dynamic_resources || editFormData.dynamicResources || [];

      const normalizedDynamicResources = (dynamicResourcesPayload || [])
        .map((r) => ({
          resource_name: r.resource_name || r.name || r.resourceName || "",
          resource_serial:
            r.resource_serial || r.serial || r.resourceSerial || "",
        }))
        .filter((r) => r.resource_name && r.resource_name.trim() !== "");
      const baseSalary = Number(editFormData.base_salary);
      if (!Number.isFinite(baseSalary) || baseSalary < 0) {
        toast.error("Provide a valid base salary");
        return;
      }
      const totalSalary =
        baseSalary +
        normalizedAllowances.reduce(
          (total, allowance) => total + allowance.allowance_amount,
          0,
        );

      const payload = {
        ...editFormData,
        name: employeeName,
        salary: {
          base_salary: baseSalary,
          total_salary: totalSalary,
        },
        allowances: normalizedAllowances,
        dynamic_resources: normalizedDynamicResources,
      };

      const response = await fetch(`${API_URL}/employees/${editFormData.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (response.ok && result.success) {
        const updatedEmployee = {
          ...editFormData,
          name: employeeName,
          base_salary: baseSalary,
          total_salary: totalSalary,
          allowances: normalizedAllowances,
          dynamicResources: normalizedDynamicResources,
          dynamic_resources: normalizedDynamicResources,
        };
        setEmployees(
          employees.map((emp) =>
            emp.id === editFormData.id ? { ...emp, ...updatedEmployee } : emp,
          ),
        );
        setSelectedEmployee({ ...selectedEmployee, ...updatedEmployee });
        setIsEditMode(false);
        toast.success("Employee details updated successfully!");
      } else {
        toast.error(result.message || "Failed to update employee");
      }
    } catch (err) {
      console.error("Error updating employee:", err);
      toast.error("Failed to update employee");
    } finally {
      setIsSaving(false);
    }
  };

  // Get status badge color
  const getStatusBadge = (status) =>
    T.status[status || "Active"] || T.status.Terminated;

  // Get status icon
  const getStatusIcon = (status) => {
    if ((status || "Active") === 'Active') {
      return <UserCheck className="w-3 h-3 mr-1" />;
    }
    return <UserX className="w-3 h-3 mr-1" />;
  };

  // Escape closes the profile panel, but never while editing
  useEffect(() => {
    if (!showDetailsModal || isEditMode) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setShowDetailsModal(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [showDetailsModal, isEditMode]);

  // Summary tiles; the first three also set the status filter
  const summary = [
    { label: "Total Employees", value: employees.length, icon: Users, filter: "All" },
    { label: "Active Staff", value: employees.filter((e) => e.status === "Active").length, icon: UserCheck, filter: "Active" },
    { label: "Inactive Staff", value: employees.filter((e) => e.status === "Inactive").length, icon: UserX, filter: "Inactive" },
    { label: "Departments", value: new Set(employees.map((e) => e.department)).size, icon: Briefcase },
  ];

  // Shared props for an editable profile field
  const field = (key, extra = {}) => ({
    value: selectedEmployee?.[key],
    isEditMode,
    editValue: editFormData?.[key],
    onChange: (val) => handleEditFormChange(key, val),
    ...extra,
  });
  const dateField = (key) =>
    field(key, {
      type: "date",
      value: formatDateOnly(selectedEmployee?.[key]),
      editValue: toDateInputValue(editFormData?.[key]),
    });
  const selectField = (key, baseOptions, placeholder) =>
    field(key, {
      type: "select",
      placeholder,
      options: withCurrentOption(baseOptions, editFormData?.[key] || selectedEmployee?.[key]),
    });

  const th = `px-5 py-3 text-left text-xs font-semibold ${T.muted}`;
  const addButton = `rounded-lg px-3 py-2 text-sm font-semibold ${T.endBtn}`;
  const smallInput = `rounded-lg px-3 py-2 text-sm ${T.input}`;
  const allowanceList = isEditMode
    ? editFormData?.allowances || []
    : selectedEmployee?.allowances || [];
  const resourceList = isEditMode
    ? editFormData?.dynamic_resources || editFormData?.dynamicResources || []
    : selectedEmployee?.dynamicResources || [];

  return (
    <div className={`flex h-screen ${T.page}`}>
      <HrSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Header */}
        <DashboardHeader
          title="Employee Management"
          subtitle="Manage and organize your team members"
        />
        <RoleBasedNav role={role} />

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <div className="w-full space-y-5">
            {/* Page actions */}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button onClick={handleExportPDF} title="Export to PDF"
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${T.iconBtn}`}>
                <Download className="h-4 w-4" /> PDF
              </button>
              <button onClick={handleExportCSV} title="Export to CSV"
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${T.iconBtn}`}>
                <Download className="h-4 w-4" /> CSV
              </button>
              <button onClick={() => navigate("/hr/onboarding")}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${T.endBtn}`}>
                <Plus className="h-4 w-4" /> Onboard Employee
              </button>
            </div>

            {/* Summary tiles */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {summary.map(({ label, value, icon: Icon, filter }) => {
                const Tile = filter ? "button" : "div";
                const active = filter && filterStatus === filter;
                return (
                  <Tile
                    key={label}
                    {...(filter ? { type: "button", onClick: () => setFilterStatus(filter), "aria-pressed": active } : {})}
                    className={`flex items-center gap-4 rounded-2xl p-4 text-left ${T.card} ${active ? T.accentRing : ""}`}
                  >
                    <span className={`rounded-xl p-3 ${T.accentSoft}`}><Icon className="h-5 w-5" /></span>
                    <span>
                      <span className={`block text-2xl tabular-nums ${T.title}`}>{value}</span>
                      <span className={`block text-xs font-medium ${T.muted}`}>{label}</span>
                    </span>
                  </Tile>
                );
              })}
            </div>

            {/* Directory */}
            <section className={`overflow-hidden rounded-2xl ${T.card}`}>
              <div className={`flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center ${T.line}`}>
                <div className="relative flex-1">
                  <Search className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${T.faint}`} />
                  <input
                    type="search"
                    aria-label="Search employees"
                    placeholder="Search employees by name, email or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`w-full rounded-lg py-2 pl-9 pr-3 text-sm ${T.input}`}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className={`flex gap-1 rounded-xl ${T.seg}`}>
                    {statuses.map((status) => (
                      <button key={status} type="button" onClick={() => setFilterStatus(status)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${filterStatus === status ? T.segOn : T.segOff}`}>
                        {status}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Department"
                    value={filterDept}
                    onChange={(e) => setFilterDept(e.target.value)}
                    className={smallInput}
                  >
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept === "All" ? "All departments" : dept}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-2 py-16">
                  <Loader className={`h-5 w-5 animate-spin ${T.tones.blue}`} />
                  <span className={`font-medium ${T.muted}`}>Loading employees...</span>
                </div>
              ) : filteredEmployees.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <Users className={`mx-auto mb-3 h-12 w-12 ${T.faint}`} />
                  <h3 className={`text-base ${T.title}`}>{error || "No employees found"}</h3>
                  <p className={`mt-1 text-sm ${T.muted}`}>
                    {error ? "Refresh the page to try again" : "Try adjusting your search or filters"}
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className={`border-b ${T.soft} ${T.line}`}>
                        <tr>
                          <th className={th}>Employee</th>
                          <th className={`hidden md:table-cell ${th}`}>Employee ID</th>
                          <th className={`hidden xl:table-cell ${th}`}>Contact</th>
                          <th className={`hidden lg:table-cell ${th}`}>Department</th>
                          <th className={`hidden xl:table-cell ${th}`}>Join Date</th>
                          <th className={`hidden sm:table-cell ${th}`}>Status</th>
                          <th className={`${th} !text-right`}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEmployees.map((employee) => (
                          <tr key={employee.id} className={`border-b last:border-b-0 ${T.line} ${T.rowHover}`}>
                            <td className="w-full max-w-0 px-5 py-3 sm:w-auto sm:max-w-none">
                              <button type="button" onClick={() => handleViewDetails(employee)} className="flex w-full items-center gap-3 text-left">
                                <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full font-semibold ${T.accentSoft}`}>
                                  {employee.name?.charAt(0) || "U"}
                                </span>
                                <span className="min-w-0">
                                  <span className={`block truncate text-sm ${T.title}`}>{employee.name}</span>
                                  <span className={`block truncate text-xs ${T.muted}`}>{employee.email}</span>
                                </span>
                              </button>
                            </td>
                            <td className={`hidden whitespace-nowrap px-5 py-3 text-sm font-semibold tabular-nums md:table-cell ${T.text}`}>
                              {employee.employee_id}
                            </td>
                            <td className={`hidden whitespace-nowrap px-5 py-3 text-sm tabular-nums xl:table-cell ${T.text}`}>
                              {employee.phone || "N/A"}
                            </td>
                            <td className="hidden px-5 py-3 lg:table-cell">
                              <span className={`block text-sm font-medium ${T.text}`}>{employee.department || "N/A"}</span>
                              <span className={`block text-xs ${T.muted}`}>{employee.sub_department || "N/A"}</span>
                            </td>
                            <td className={`hidden whitespace-nowrap px-5 py-3 text-sm xl:table-cell ${T.text}`}>
                              {employee.join_date ? formatDateOnly(employee.join_date) : "N/A"}
                            </td>
                            <td className="hidden px-5 py-3 sm:table-cell">
                              <span className={`inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold ${getStatusBadge(employee.status)}`}>
                                {getStatusIcon(employee.status)}
                                {employee.status || "Active"}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <div className="flex justify-end gap-2">
                                <button onClick={() => handleViewDetails(employee)} title="View Details"
                                  aria-label={`View ${employee.name}`} className={`rounded-lg p-2 ${T.iconBtn}`}>
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button onClick={() => handleDeleteEmployee(employee.id)} title="Delete"
                                  aria-label={`Delete ${employee.name}`} className={`rounded-lg p-2 ${T.danger}`}>
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className={`flex justify-between border-t px-5 py-3 text-xs ${T.line} ${T.muted}`}>
                    <span>Showing {filteredEmployees.length} employees</span>
                    <span>Total: {employees.length} employees</span>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Employee profile panel */}
      {showDetailsModal && selectedEmployee && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-slate-900/50"
            onClick={isEditMode ? undefined : () => setShowDetailsModal(false)}
          />
          <div role="dialog" aria-modal="true" aria-label="Employee details"
            className={`relative flex h-full w-full max-w-2xl flex-col shadow-2xl ${T.surface} ${T.text}`}>
            {/* Profile header */}
            <header className={`border-b p-5 sm:px-7 ${T.line} ${T.soft}`}>
              <div className="flex items-start gap-4">
                <span className={`flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-2xl text-2xl font-bold ${T.accentSoft}`}>
                  {(isEditMode ? editFormData?.name : selectedEmployee.name)?.charAt(0) || "U"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs font-medium ${T.muted}`}>ID: {selectedEmployee.employee_id}</p>
                  {isEditMode ? (
                    <input
                      type="text"
                      aria-label="Employee name"
                      value={editFormData?.name || ""}
                      onChange={(e) => handleEditFormChange("name", e.target.value)}
                      className={`mt-1 w-full rounded-lg px-2 py-1 text-xl font-bold ${T.input}`}
                    />
                  ) : (
                    <h2 className={`truncate text-2xl ${T.title}`}>{selectedEmployee.name}</h2>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {isEditMode ? (
                      <select
                        aria-label="Status"
                        value={editFormData.status || "Active"}
                        onChange={(e) => handleEditFormChange("status", e.target.value)}
                        className={`rounded-lg px-2 py-1 text-xs font-semibold ${T.input}`}
                      >
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Terminated">Terminated</option>
                      </select>
                    ) : (
                      <span className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ${getStatusBadge(selectedEmployee.status)}`}>
                        {getStatusIcon(selectedEmployee.status)}
                        {selectedEmployee.status || "Active"}
                      </span>
                    )}
                    {selectedEmployee.department && (
                      <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${T.accentSoft}`}>
                        {selectedEmployee.department}
                      </span>
                    )}
                    <span className={`text-xs ${T.muted}`}>{selectedEmployee.designation}</span>
                  </div>
                </div>
                <button onClick={() => setShowDetailsModal(false)} aria-label="Close"
                  className={`rounded-lg p-2 ${T.iconBtn}`}>
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto p-5 sm:px-7">
              <FieldGroup title="Employment">
                <CompactField icon={Briefcase} label="Department" {...selectField("department", DEPARTMENT_OPTIONS, "Select Department")} />
                <CompactField label="Sub-Department" {...selectField("sub_department", SUB_DEPARTMENT_OPTIONS, "Select Sub-Department")} />
                <CompactField label="Designation" {...selectField("designation", DESIGNATION_OPTIONS, "Select Designation")} />
                <CompactField icon={Calendar} label="Join Date" {...dateField("join_date")} />
              </FieldGroup>

              <FieldGroup title="Contact">
                <CompactField icon={Mail} label="Email" {...field("email", { readOnly: true })} />
                <CompactField icon={Phone} label="Phone" {...field("phone")} />
                <CompactField label="Emergency Contact" {...field("emergency_contact")} />
                <CompactField icon={MapPin} label="Address" {...field("address")} />
              </FieldGroup>

              <FieldGroup title="Identity">
                <CompactField label="CNIC" {...field("cnic")} />
                <CompactField icon={Calendar} label="Date of Birth" {...dateField("dob")} />
                <CompactField label="CNIC Issue" {...dateField("cnic_issue_date")} />
                <CompactField label="CNIC Expiry" {...dateField("cnic_expiry_date")} />
                <CompactField label="CNIC Status" value={selectedEmployee.cnic_document_status || "N/A"} isEditMode={false} />
              </FieldGroup>

              <FieldGroup title="Salary and bank">
                <CompactField label="Base Salary" {...field("base_salary", {
                  type: "number",
                  value: selectedEmployee.base_salary
                    ? `PKR ${Number(selectedEmployee.base_salary).toLocaleString()}`
                    : "—",
                  editValue: editFormData?.base_salary ?? "",
                })} />
                <CompactField label="Account Title" {...field("account_title_name")} />
                <CompactField label="Bank Name" {...field("bank_name")} />
                <CompactField label="Bank Account" {...field("bank_account")} />
                <CompactField label="Tax ID" {...field("tax_id")} />
              </FieldGroup>

              {/* Allowances */}
              <section>
                <h3 className={`mb-3 border-b pb-2 text-sm ${T.title} ${T.line}`}>Allowances</h3>
                {isEditMode && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    <input type="text" placeholder="Name" aria-label="Allowance name"
                      value={editFormData?.newAllowanceName || ""}
                      onChange={(e) => handleEditFormChange("newAllowanceName", e.target.value)}
                      className={`min-w-0 flex-1 ${smallInput}`} />
                    <input type="number" placeholder="Amount" aria-label="Allowance amount"
                      value={editFormData?.newAllowanceAmount || ""}
                      onChange={(e) => handleEditFormChange("newAllowanceAmount", e.target.value)}
                      className={`w-32 ${smallInput}`} />
                    <button type="button" onClick={addAllowance} className={addButton}>Add</button>
                  </div>
                )}
                <ul className="space-y-2">
                  {allowanceList.map((a, idx) => (
                    <li key={idx} className={`flex items-center justify-between gap-3 rounded-lg p-3 ${T.soft}`}>
                      <div>
                        <p className={`text-sm ${T.title}`}>{a.allowance_name || a.name}</p>
                        <p className={`text-xs tabular-nums ${T.muted}`}>
                          PKR {Number(a.allowance_amount || a.amount).toLocaleString()}
                        </p>
                      </div>
                      {isEditMode && (
                        <button type="button" onClick={() => removeAllowance(idx)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${T.danger}`}>
                          Remove
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {!allowanceList.length && <p className={`text-sm ${T.muted}`}>No allowances assigned.</p>}
              </section>

              {/* Dynamic resources */}
              <section>
                <h3 className={`mb-3 border-b pb-2 text-sm ${T.title} ${T.line}`}>Resources (Dynamic)</h3>
                {isEditMode && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    <input type="text" placeholder="Resource Name" aria-label="Resource name"
                      value={editFormData?.newResourceName || ""}
                      onChange={(e) => handleEditFormChange("newResourceName", e.target.value)}
                      className={`min-w-0 flex-1 ${smallInput}`} />
                    <input type="text" placeholder="Serial (optional)" aria-label="Resource serial"
                      value={editFormData?.newResourceSerial || ""}
                      onChange={(e) => handleEditFormChange("newResourceSerial", e.target.value)}
                      className={`w-40 ${smallInput}`} />
                    <button type="button" onClick={addDynamicResource} className={addButton}>Allocate</button>
                  </div>
                )}
                <ul className="space-y-2">
                  {resourceList.map((r, idx) => (
                    <li key={idx} className={`flex items-center justify-between gap-3 rounded-lg p-3 ${T.soft}`}>
                      <div>
                        <p className={`text-sm ${T.title}`}>{r.resource_name || r.name}</p>
                        {r.resource_serial && (
                          <p className={`text-xs ${T.muted}`}>SN: {r.resource_serial || r.serial}</p>
                        )}
                      </div>
                      {isEditMode && (
                        <button type="button" onClick={() => removeDynamicResource(idx)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${T.danger}`}>
                          Remove
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {!resourceList.length && <p className={`text-sm ${T.muted}`}>No dynamic resources allocated.</p>}
              </section>
            </div>

            {/* Actions */}
            <footer className={`flex justify-end gap-2 border-t px-5 py-4 sm:px-7 ${T.line}`}>
              {!isEditMode ? (
                <>
                  <button onClick={() => setShowDetailsModal(false)}
                    className={`rounded-lg px-5 py-2 text-sm font-semibold ${T.iconBtn}`}>
                    Close
                  </button>
                  <button onClick={() => handleEditEmployee(selectedEmployee)}
                    className={`flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold ${T.endBtn}`}>
                    <Edit className="h-4 w-4" /> Edit
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => setIsEditMode(false)} disabled={isSaving}
                    className={`rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-50 ${T.iconBtn}`}>
                    Cancel
                  </button>
                  <button onClick={handleSaveEmployee} disabled={isSaving}
                    className={`flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-50 ${T.endBtn}`}>
                    {isSaving ? (
                      <><Loader className="h-4 w-4 animate-spin" /> Saving...</>
                    ) : "Save"}
                  </button>
                </>
              )}
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper Component: titled group of profile fields
const FieldGroup = ({ title, children }) => {
  const T = usePageTheme();
  return (
    <section>
      <h3 className={`mb-3 border-b pb-2 text-sm ${T.title} ${T.line}`}>{title}</h3>
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{children}</div>
    </section>
  );
};

// Helper Component: Compact Field Display/Edit
const CompactField = ({
  icon: Icon,
  label,
  value,
  isEditMode,
  editValue,
  onChange,
  type = "text",
  readOnly = false,
  options = null,
  placeholder = "Select…",
}) => {
  const T = usePageTheme();
  const editing = isEditMode && !readOnly;
  const Wrapper = editing ? "label" : "div";
  const inputClass = `w-full rounded-lg px-3 py-2 text-sm font-medium ${T.input}`;

  return (
    <Wrapper className="block min-w-0">
      <span className={`mb-1 flex items-center gap-1.5 text-xs font-medium ${T.muted}`}>
        {Icon && <Icon className="h-3.5 w-3.5" />}
        {label}
      </span>
      {editing ? (
        type === "select" && Array.isArray(options) ? (
          <select value={editValue || ""} onChange={(e) => onChange(e.target.value)} className={inputClass}>
            <option value="">{placeholder}</option>
            {options.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        ) : (
          <input type={type} value={editValue || ""} onChange={(e) => onChange(e.target.value)} className={inputClass} />
        )
      ) : (
        <span className={`block break-words text-sm ${T.title}`}>{value || "—"}</span>
      )}
    </Wrapper>
  );
};

export default EmployeeManagement;