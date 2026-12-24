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

const API_URL = config.FULL_API_URL;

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
  const getStatusBadge = (status) => {
    const statusMap = {
      'Active': 'bg-green-100 text-green-700',
      'Inactive': 'bg-red-100 text-red-700',
      'On Leave': 'bg-yellow-100 text-yellow-700',
      'Terminated': 'bg-gray-100 text-gray-700',
    };
    return statusMap[status] || 'bg-gray-100 text-gray-700';
  };

  // Get status icon
  const getStatusIcon = (status) => {
    if (status === 'Active') {
      return <UserCheck className="w-3 h-3 mr-1" />;
    }
    return <UserX className="w-3 h-3 mr-1" />;
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <HrSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <DashboardHeader
          title="Employee Management"
          subtitle="Manage and organize your team members"
        />
        <RoleBasedNav role={role} />

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto px-4 py-10 md:px-8">
          <div className="w-full max-w-full mx-auto">
            {/* Stats Cards */}
            <div className="mb-12">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-2xl p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-800">
                        Total Employees
                      </p>
                      <p className="text-3xl font-bold text-blue-900 mt-4">
                        {employees.length}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 shadow-lg">
                      <Users className="w-7 h-7 text-white" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-2xl p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-green-800">
                        Active Staff
                      </p>
                      <p className="text-3xl font-bold text-green-900 mt-4">
                        {employees.filter((e) => e.status === "Active").length}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-green-500 to-green-600 shadow-lg">
                      <UserCheck className="w-7 h-7 text-white" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-2xl p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-red-800">
                        Inactive Staff
                      </p>
                      <p className="text-3xl font-bold text-red-900 mt-4">
                        {employees.filter((e) => e.status === "Inactive").length}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-red-500 to-red-600 shadow-lg">
                      <UserX className="w-7 h-7 text-white" />
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-2xl p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-purple-800">
                        Departments
                      </p>
                      <p className="text-4xl font-bold text-purple-900 mt-4">
                        {new Set(employees.map((e) => e.department)).size}
                      </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 shadow-lg">
                      <Briefcase className="w-7 h-7 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Search and Filter */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm mb-8">
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="Search employees by name, email or ID..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900"
                  />
                </div>
                <div className="flex flex-wrap gap-3">
                  <select
                    value={filterDept}
                    onChange={(e) => setFilterDept(e.target.value)}
                    className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900 font-medium"
                  >
                    {departments.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-gray-900 font-medium"
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  <div className="flex gap-2">
                    <button
                      onClick={handleExportPDF}
                      className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all font-semibold text-sm"
                      title="Export to PDF"
                    >
                      <Download className="w-5 h-5" />
                      PDF
                    </button>
                    <button
                      onClick={handleExportCSV}
                      className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all font-semibold text-sm"
                      title="Export to CSV"
                    >
                      <Download className="w-5 h-5" />
                      CSV
                    </button>
                    <button
                      onClick={() => navigate("/hr/onboarding")}
                      className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-md hover:shadow-lg font-semibold text-sm"
                    >
                      <Plus className="w-5 h-5" />
                      Onboard Employee
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Employee Table - No Pagination */}
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100 hover:shadow-md transition-shadow duration-300">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Employee ID
                      </th>
                      <th className="text-left py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Employee
                      </th>
                      <th className="text-left py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Contact
                      </th>
                      <th className="text-left py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Department
                      </th>
                      <th className="text-left py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Sub-Department
                      </th>
                      <th className="text-left py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Join Date
                      </th>
                      <th className="text-left py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Status
                      </th>
                      <th className="text-center py-5 px-7 text-xs font-bold text-gray-700 capitalize tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loading ? (
                      <tr>
                        <td colSpan="8" className="py-12 px-7 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <Loader className="w-5 h-5 animate-spin text-blue-500" />
                            <span className="text-gray-600 font-medium">
                              Loading employees...
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : filteredEmployees.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="py-12 px-7 text-center">
                          <span className="text-gray-500">
                            No employees found
                          </span>
                        </td>
                      </tr>
                    ) : (
                      filteredEmployees.map((employee) => (
                        <tr
                          key={employee.id}
                          className="hover:bg-blue-50 transition-colors duration-150 group"
                        >
                          <td className="py-5 px-7">
                            <span className="font-bold text-blue-600 text-sm bg-blue-50 px-4 py-2 rounded-lg group-hover:bg-blue-100">
                              {employee.employee_id}
                            </span>
                          </td>
                          <td className="py-5 px-7">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md">
                                {employee.name?.charAt(0) || "U"}
                              </div>
                              <div>
                                <p className="font-semibold text-gray-900 text-sm">
                                  {employee.name}
                                </p>
                                <p className="text-xs text-gray-500">
                                  {employee.email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-5 px-7">
                            <div className="flex items-center gap-2 text-gray-700 text-sm">
                              <Phone className="w-4 h-4 text-gray-400" />
                              <span className="font-medium">
                                {employee.phone || "N/A"}
                              </span>
                            </div>
                          </td>
                          <td className="py-5 px-7">
                            <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg text-xs font-bold uppercase tracking-wide">
                              {employee.department || "N/A"}
                            </span>
                          </td>
                          <td className="py-5 px-7">
                            <p className="text-gray-900 font-medium text-sm">
                              {employee.sub_department || "N/A"}
                            </p>
                          </td>
                          <td className="py-5 px-7">
                            <p className="text-gray-700 text-sm font-medium">
                              {employee.join_date
                                ? formatDateOnly(employee.join_date)
                                : "N/A"}
                            </p>
                          </td>
                          <td className="py-5 px-7">
                            <span className={`inline-flex items-center px-4 py-2 rounded-lg text-xs font-bold capitalize tracking-wide ${getStatusBadge(employee.status)}`}>
                              {getStatusIcon(employee.status)}
                              {employee.status || "Active"}
                            </span>
                          </td>
                          <td className="py-5 px-7">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleViewDetails(employee)}
                                className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-all font-medium"
                                title="View Details"
                              >
                                <Eye className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleDeleteEmployee(employee.id)}
                                className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-all font-medium"
                                title="Delete"
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Show total count instead of pagination */}
              {filteredEmployees.length > 0 && (
                <div className="flex items-center justify-between px-7 py-6 bg-gray-50 border-t border-gray-100">
                  <div className="text-sm text-gray-600 font-medium">
                    Showing <span className="font-bold text-gray-900">{filteredEmployees.length}</span> employees
                  </div>
                  <div className="text-sm text-gray-500">
                    Total: <span className="font-bold text-gray-900">{employees.length}</span> employees
                  </div>
                </div>
              )}
            </div>

            {/* Empty State */}
            {filteredEmployees.length === 0 && (
              <div className="bg-white rounded-2xl p-16 text-center border border-gray-100">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No employees found
                </h3>
                <p className="text-gray-500">
                  Try adjusting your search or filters
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Employee Details Modal - Same as before */}
      {showDetailsModal && selectedEmployee && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl max-h-[95vh] overflow-y-auto">
            {/* Header - Sticky */}
            <div className="sticky top-0 flex justify-between items-start p-4 sm:p-6 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-t-2xl gap-4">
              <div className="flex-1">
                <h2 className="text-xl sm:text-2xl font-bold">
                  Employee Details
                </h2>
                <p className="text-xs sm:text-sm text-blue-100 mt-1">
                  ID: {selectedEmployee.employee_id}
                </p>
              </div>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="p-2 hover:bg-white/20 rounded-lg shrink-0"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
              {/* Top Summary */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gradient-to-r from-blue-500 to-cyan-600 rounded-2xl flex items-center justify-center text-white text-3xl sm:text-4xl font-bold shadow-lg shrink-0">
                  {(isEditMode
                    ? editFormData?.name
                    : selectedEmployee.name
                  )?.charAt(0) || "U"}
                </div>
                <div className="flex-1">
                  {isEditMode ? (
                    <input
                      type="text"
                      aria-label="Employee name"
                      value={editFormData?.name || ""}
                      onChange={(e) =>
                        handleEditFormChange("name", e.target.value)
                      }
                      className="w-full bg-white text-slate-800 text-2xl sm:text-3xl font-bold border border-blue-300 rounded px-2 py-1 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  ) : (
                    <h3 className="text-2xl sm:text-3xl font-bold text-slate-800">
                      {selectedEmployee.name}
                    </h3>
                  )}
                  <p className="text-sm sm:text-lg text-slate-600 mt-1">
                    {selectedEmployee.sub_department || ""}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs sm:text-sm font-semibold ${getStatusBadge(selectedEmployee.status)}`}>
                      {getStatusIcon(selectedEmployee.status)}
                      {isEditMode ? (
                        <select
                          value={editFormData.status || "Active"}
                          onChange={(e) =>
                            handleEditFormChange("status", e.target.value)
                          }
                          className={`bg-transparent border-0 outline-none cursor-pointer font-semibold ${getStatusBadge(editFormData.status || "Active")}`}
                        >
                          <option value="Active">Active</option>
                          <option value="Inactive">Inactive</option>
                          <option value="On Leave">On Leave</option>
                          <option value="Terminated">Terminated</option>
                        </select>
                      ) : (
                        selectedEmployee.status || "Active"
                      )}
                    </span>
                    <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs sm:text-sm font-semibold">
                      {selectedEmployee.department}
                    </span>
                  </div>
                </div>
              </div>

              {/* Compact Grid - Same as before */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <CompactField
                  icon={Mail}
                  label="Email"
                  value={selectedEmployee.email}
                  isEditMode={isEditMode}
                  editValue={editFormData?.email}
                  onChange={(val) => handleEditFormChange("email", val)}
                  readOnly={true}
                />
                <CompactField
                  icon={Phone}
                  label="Phone"
                  value={selectedEmployee.phone}
                  isEditMode={isEditMode}
                  editValue={editFormData?.phone}
                  onChange={(val) => handleEditFormChange("phone", val)}
                />
                <CompactField
                  icon={Calendar}
                  label="Join Date"
                  value={formatDateOnly(selectedEmployee.join_date)}
                  isEditMode={isEditMode}
                  editValue={toDateInputValue(editFormData?.join_date)}
                  onChange={(val) => handleEditFormChange("join_date", val)}
                  type="date"
                />
                <CompactField
                  icon={Briefcase}
                  label="Department"
                  value={selectedEmployee.department}
                  isEditMode={isEditMode}
                  editValue={editFormData?.department}
                  onChange={(val) => handleEditFormChange("department", val)}
                  type="select"
                  options={withCurrentOption(
                    DEPARTMENT_OPTIONS,
                    editFormData?.department || selectedEmployee.department,
                  )}
                  placeholder="Select Department"
                />
                <CompactField
                  label="Sub-Department"
                  value={selectedEmployee.sub_department}
                  isEditMode={isEditMode}
                  editValue={editFormData?.sub_department}
                  onChange={(val) =>
                    handleEditFormChange("sub_department", val)
                  }
                  type="select"
                  options={withCurrentOption(
                    SUB_DEPARTMENT_OPTIONS,
                    editFormData?.sub_department ||
                      selectedEmployee.sub_department,
                  )}
                  placeholder="Select Sub-Department"
                />
                <CompactField
                  label="Designation"
                  value={selectedEmployee.designation}
                  isEditMode={isEditMode}
                  editValue={editFormData?.designation}
                  onChange={(val) => handleEditFormChange("designation", val)}
                  type="select"
                  options={withCurrentOption(
                    DESIGNATION_OPTIONS,
                    editFormData?.designation || selectedEmployee.designation,
                  )}
                  placeholder="Select Designation"
                />
                <CompactField
                  label="CNIC"
                  value={selectedEmployee.cnic}
                  isEditMode={isEditMode}
                  editValue={editFormData?.cnic}
                  onChange={(val) => handleEditFormChange("cnic", val)}
                />
                <CompactField
                  icon={Calendar}
                  label="Date of Birth"
                  value={formatDateOnly(selectedEmployee.dob)}
                  isEditMode={isEditMode}
                  editValue={toDateInputValue(editFormData?.dob)}
                  onChange={(val) => handleEditFormChange("dob", val)}
                  type="date"
                />
                <CompactField
                  label="CNIC Issue"
                  value={formatDateOnly(selectedEmployee.cnic_issue_date)}
                  isEditMode={isEditMode}
                  editValue={toDateInputValue(editFormData?.cnic_issue_date)}
                  onChange={(val) =>
                    handleEditFormChange("cnic_issue_date", val)
                  }
                  type="date"
                />
                <CompactField
                  label="CNIC Expiry"
                  value={formatDateOnly(selectedEmployee.cnic_expiry_date)}
                  isEditMode={isEditMode}
                  editValue={toDateInputValue(editFormData?.cnic_expiry_date)}
                  onChange={(val) =>
                    handleEditFormChange("cnic_expiry_date", val)
                  }
                  type="date"
                />
                <CompactField
                  label="CNIC Status"
                  value={selectedEmployee.cnic_document_status || "N/A"}
                  isEditMode={false}
                />
                <CompactField
                  label="Emergency Contact"
                  value={selectedEmployee.emergency_contact}
                  isEditMode={isEditMode}
                  editValue={editFormData?.emergency_contact}
                  onChange={(val) =>
                    handleEditFormChange("emergency_contact", val)
                  }
                />
                <CompactField
                  icon={MapPin}
                  label="Address"
                  value={selectedEmployee.address}
                  isEditMode={isEditMode}
                  editValue={editFormData?.address}
                  onChange={(val) => handleEditFormChange("address", val)}
                />
                <CompactField
                  label="Account Title"
                  value={selectedEmployee.account_title_name}
                  isEditMode={isEditMode}
                  editValue={editFormData?.account_title_name}
                  onChange={(val) =>
                    handleEditFormChange("account_title_name", val)
                  }
                />
                <CompactField
                  label="Bank Name"
                  value={selectedEmployee.bank_name}
                  isEditMode={isEditMode}
                  editValue={editFormData?.bank_name}
                  onChange={(val) => handleEditFormChange("bank_name", val)}
                />
                <CompactField
                  label="Bank Account"
                  value={selectedEmployee.bank_account}
                  isEditMode={isEditMode}
                  editValue={editFormData?.bank_account}
                  onChange={(val) => handleEditFormChange("bank_account", val)}
                />
                <CompactField
                  label="Tax ID"
                  value={selectedEmployee.tax_id}
                  isEditMode={isEditMode}
                  editValue={editFormData?.tax_id}
                  onChange={(val) => handleEditFormChange("tax_id", val)}
                />
                <CompactField
                  label="Base Salary"
                  value={
                    selectedEmployee.base_salary
                      ? `PKR ${Number(selectedEmployee.base_salary).toLocaleString()}`
                      : "—"
                  }
                  isEditMode={isEditMode}
                  editValue={editFormData?.base_salary ?? ""}
                  onChange={(val) => handleEditFormChange("base_salary", val)}
                  type="number"
                />
              </div>

              {/* Allowances Section */}
              <div className="col-span-1 sm:col-span-2 lg:col-span-3">
                <div className="p-4 bg-white rounded-lg border border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-gray-900">Allowances</h4>
                    {isEditMode && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          placeholder="Name"
                          value={editFormData?.newAllowanceName || ""}
                          onChange={(e) =>
                            handleEditFormChange(
                              "newAllowanceName",
                              e.target.value,
                            )
                          }
                          className="px-3 py-2 border rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Amount"
                          value={editFormData?.newAllowanceAmount || ""}
                          onChange={(e) =>
                            handleEditFormChange(
                              "newAllowanceAmount",
                              e.target.value,
                            )
                          }
                          className="px-3 py-2 border rounded w-36 text-sm"
                        />
                        <button
                          type="button"
                          onClick={addAllowance}
                          className="px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                        >
                          Add
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(isEditMode
                      ? editFormData?.allowances || []
                      : selectedEmployee.allowances || []
                    ).map((a, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded"
                      >
                        <div>
                          <p className="font-semibold">
                            {a.allowance_name || a.name}
                          </p>
                          <p className="text-sm text-gray-500">
                            PKR{" "}
                            {Number(
                              a.allowance_amount || a.amount,
                            ).toLocaleString()}
                          </p>
                        </div>
                        {isEditMode && (
                          <button
                            type="button"
                            onClick={() => removeAllowance(idx)}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}

                    {(isEditMode
                      ? !editFormData?.allowances?.length
                      : !selectedEmployee.allowances?.length) && (
                        <p className="text-sm text-gray-500">
                          No allowances assigned.
                        </p>
                      )}
                  </div>
                </div>
              </div>

              {/* Dynamic Resources Section */}
              <div className="col-span-1 sm:col-span-2 lg:col-span-3">
                <div className="p-4 bg-white rounded-lg border border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-gray-900">
                      Resources (Dynamic)
                    </h4>
                    {isEditMode && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="text"
                          placeholder="Resource Name"
                          value={editFormData?.newResourceName || ""}
                          onChange={(e) =>
                            handleEditFormChange(
                              "newResourceName",
                              e.target.value,
                            )
                          }
                          className="px-3 py-2 border rounded text-sm"
                        />
                        <input
                          type="text"
                          placeholder="Serial (optional)"
                          value={editFormData?.newResourceSerial || ""}
                          onChange={(e) =>
                            handleEditFormChange(
                              "newResourceSerial",
                              e.target.value,
                            )
                          }
                          className="px-3 py-2 border rounded w-36 text-sm"
                        />
                        <button
                          type="button"
                          onClick={addDynamicResource}
                          className="px-3 py-2 bg-green-500 text-white rounded text-sm hover:bg-green-600"
                        >
                          Allocate
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {(isEditMode
                      ? editFormData?.dynamic_resources ||
                        editFormData?.dynamicResources ||
                        []
                      : selectedEmployee.dynamicResources || []
                    ).map((r, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded"
                      >
                        <div>
                          <p className="font-semibold">
                            {r.resource_name || r.name}
                          </p>
                          {r.resource_serial && (
                            <p className="text-sm text-gray-500">
                              SN: {r.resource_serial || r.serial}
                            </p>
                          )}
                        </div>
                        {isEditMode && (
                          <button
                            type="button"
                            onClick={() => removeDynamicResource(idx)}
                            className="text-red-500 hover:text-red-700 text-sm"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}

                    {(isEditMode
                      ? !(
                          editFormData?.dynamic_resources ||
                          editFormData?.dynamicResources
                        )?.length
                      : !selectedEmployee.dynamicResources?.length) && (
                        <p className="text-sm text-gray-500">
                          No dynamic resources allocated.
                        </p>
                      )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="sticky bottom-0 flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 mt-6 pt-4 border-t border-gray-200 bg-white">
                {!isEditMode ? (
                  <>
                    <button
                      onClick={() => setShowDetailsModal(false)}
                      className="w-full sm:w-auto px-4 sm:px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-all font-medium text-sm sm:text-base"
                    >
                      Close
                    </button>
                    <button
                      onClick={() => handleEditEmployee(selectedEmployee)}
                      className="w-full sm:w-auto px-4 sm:px-6 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:shadow-lg transition-all font-medium flex items-center justify-center gap-2 text-sm sm:text-base"
                    >
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setIsEditMode(false)}
                      disabled={isSaving}
                      className="w-full sm:w-auto px-4 sm:px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-all font-medium disabled:opacity-50 text-sm sm:text-base"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEmployee}
                      disabled={isSaving}
                      className="w-full sm:w-auto px-4 sm:px-6 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg transition-all font-medium disabled:opacity-50 flex items-center justify-center gap-2 text-sm sm:text-base"
                    >
                      {isSaving ? (
                        <>
                          <Loader className="w-4 h-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save"
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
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
  return (
    <div className="p-3 sm:p-4 bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg border border-blue-100 hover:border-blue-300 transition">
      <p className="text-xs font-semibold text-slate-600 capitalize tracking-wide flex items-center gap-1 mb-1">
        {Icon && <Icon className="w-3 h-3" />}
        {label}
      </p>
      {isEditMode && !readOnly ? (
        type === "select" && Array.isArray(options) ? (
          <select
            value={editValue || ""}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-white text-slate-800 font-semibold border border-blue-300 rounded px-2 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          >
            <option value="">{placeholder}</option>
            {options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={type}
            value={editValue || ""}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-white text-slate-800 font-semibold border border-blue-300 rounded px-2 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        )
      ) : (
        <p className="text-slate-800 font-semibold text-sm">{value || "—"}</p>
      )}
    </div>
  );
};

export default EmployeeManagement;