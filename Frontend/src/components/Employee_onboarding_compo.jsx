// Frontend/src/pages/HR/EmployeeOnboarding.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { endpoints } from '../config/api';
import {
  ArrowLeft, Save, Plus, CheckCircle, AlertCircle, Eye, EyeOff, X, RefreshCw
} from 'lucide-react';
import { useTheme, tokens } from '../utils/theme';

/* Page colours, matched to utils/theme.js */
const pageExt = {
  light: {
    surface: "bg-white",
    soft: "bg-[#F5F9FE]",
    track: "bg-[#E3EDF8]",
    line: "border-[#DCE7F3]",
    lineStrong: "border-[#8AA6C4]",
    strong: "text-[#10243C]",
    body: "text-[#334960]",
    muted: "text-[#4A6078]",
    faint: "text-[#55697F]",
    hover: "hover:bg-[#EAF4FF]",
    accentText: "text-[#1670C9]",
    accentBg: "bg-[#1670C9]",
    spinner: "border-[#D6E3F1] border-t-[#1670C9]",
    input: "bg-white border-[#CBDAEA] text-[#10243C] placeholder:text-slate-400 focus:border-[#1670C9] focus:ring-[#1670C9]/30",
    inputError: "bg-white border-[#D11F45] text-[#10243C] placeholder:text-slate-400 focus:border-[#D11F45] focus:ring-[#D11F45]/30",
    inputOk: "bg-emerald-50 border-emerald-500 text-[#10243C] focus:ring-emerald-500/30",
    inputOff: "bg-[#EEF3F9] border-[#E8EEF5] text-[#5D718A]",
    inputGroup: "bg-white border-[#CBDAEA] focus-within:border-[#1670C9] focus-within:ring-[#1670C9]/30",
    addon: "bg-[#E8F1FB] border-[#CBDAEA] text-[#334960]",
    chip: "bg-[#E8F1FB] text-[#1263B3]",
    error: "text-[#D11F45]",
    danger: "bg-rose-50 text-[#D11F45] hover:bg-rose-100",
    dangerBox: "bg-rose-50 border-rose-200",
    okBox: "bg-emerald-50 border-emerald-200",
    okText: "text-[#047857]",
    okChip: "bg-emerald-50 text-[#047857]",
    off: "bg-[#EEF3F9] text-[#5D718A]",
    stepDone: "bg-emerald-600 text-white",
  },
  dark: {
    surface: "bg-[#11151D]",
    soft: "bg-white/[0.03]",
    track: "bg-white/[0.07]",
    line: "border-white/[0.08]",
    lineStrong: "border-white/25",
    strong: "text-slate-50",
    body: "text-slate-300",
    muted: "text-slate-400",
    faint: "text-slate-400",
    hover: "hover:bg-white/[0.06]",
    accentText: "text-sky-400",
    accentBg: "bg-sky-400",
    spinner: "border-white/10 border-t-sky-400",
    input: "bg-[#11151D] border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/30",
    inputError: "bg-[#11151D] border-rose-400 text-slate-100 placeholder:text-slate-500 focus:border-rose-400 focus:ring-rose-400/30",
    inputOk: "bg-emerald-400/10 border-emerald-400/60 text-slate-100 focus:ring-emerald-400/30",
    inputOff: "bg-white/[0.03] border-white/5 text-slate-500",
    inputGroup: "bg-[#11151D] border-white/10 focus-within:border-sky-400 focus-within:ring-sky-400/30",
    addon: "bg-white/[0.06] border-white/10 text-slate-200",
    chip: "bg-sky-400/10 text-sky-300",
    error: "text-rose-400",
    danger: "bg-rose-400/10 text-rose-300 hover:bg-rose-400/20",
    dangerBox: "bg-rose-400/10 border-rose-400/25",
    okBox: "bg-emerald-400/10 border-emerald-400/25",
    okText: "text-emerald-400",
    okChip: "bg-emerald-400/10 text-emerald-300",
    off: "bg-white/[0.04] text-slate-500",
    stepDone: "bg-emerald-500 text-slate-950",
  },
};

const Employee_onboarding_compo = () => {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const t = tokens[theme];
  const ui = pageExt[theme];
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeItem, setActiveItem] = useState('employees');
  const [showPassword, setShowPassword] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [employees, setEmployees] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingId, setIsGeneratingId] = useState(false);
  const [roles, setRoles] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(false);


  // Fetch roles, org lists, and allowed email domains on mount
  useEffect(() => {
    fetchRoles();

    const token = localStorage.getItem("token") || localStorage.getItem("authToken") || "";
    const loadNames = async (url, fallback, setter) => {
      try {
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!response.ok || !data.success || !Array.isArray(data.data)) {
          throw new Error(data.message || "Failed to load options");
        }
        setter(data.data.map((row) => row.name).filter(Boolean));
      } catch (error) {
        console.error(error);
        setter(fallback);
      }
    };

    loadNames(endpoints.settings.departments, FALLBACK_DEPARTMENTS, setDepartments);
    loadNames(endpoints.settings.designations, FALLBACK_DESIGNATIONS, setDesignations);
    loadNames(endpoints.settings.subDepartments, FALLBACK_SUB_DEPARTMENTS, setSubDepartments);

    fetch(endpoints.settings.companyPublic)
      .then((response) => response.json())
      .then((data) => {
        const domains = String(data?.data?.allowed_email_domains || "")
          .split(",")
          .map((part) => part.trim().toLowerCase().replace(/^@/, ""))
          .filter(Boolean);
        if (domains.length) setAllowedDomains(domains);
      })
      .catch((error) => console.error(error));
  }, []);

  const fetchRoles = async () => {
    try {
      setLoadingRoles(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/v1/roles`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (data.success) {
        setRoles(data.data);
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
    } finally {
      setLoadingRoles(false);
    }
  };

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

  const [departments, setDepartments] = useState(FALLBACK_DEPARTMENTS);
  const [designations, setDesignations] = useState(FALLBACK_DESIGNATIONS);
  const [subDepartments, setSubDepartments] = useState(FALLBACK_SUB_DEPARTMENTS);
  const [allowedDomains, setAllowedDomains] = useState(["digioussolutions.com"]);

  const [formData, setFormData] = useState({
    employeeId: '',
    device_user_id: '',
    name: '',
    email: '',
    password: 'karachi123',
    selectedRole: '',
    confirmPassword: 'karachi123',
    phone: '',
    cnic: '',
    department: '',
    sub_department: '',
    employment_status: '',
    joinDate: '',
    confirmation_date: '',
    // Salary breakdown: baseSalary (required) + allowances[] (optional)
    baseSalary: '',
    allowances: [],
    allowanceName: '',
    allowanceAmount: '',
    address: '',
    emergencyContact: '',
    emergencyContactName: '',
    emergencyContactRelationship: '',
    requestPasswordChange: true,
    bankAccount: '',
    taxId: '',
    designation: '',
    account_title_name: '',
    bank_name: '',
    custom_bank_name: '',
    cnic_issue_date: '',
    cnic_issue_month: '',
    cnic_issue_year: '',
    cnic_expiry_date: '',
    cnic_expiry_month: '',
    cnic_expiry_year: '',
    dob: '',
    currency: 'PKR',
    exchange_rate: 278,
    // Resource allocation (optional) - predefined resources
    laptop: false,
    laptopSerial: '',
    charger: false,
    chargerSerial: '',
    mouse: false,
    mouseSerial: '',
    mobile: false,
    mobileSerial: '',
    keyboard: false,
    keyboardSerial: '',
    monitor: false,
    monitorSerial: '',
    // Dynamic resources
    dynamicResources: [],
    newResourceName: '',
    newResourceSerial: '',
    resourcesNote: ''
  });

  const [employeeIdStatus, setEmployeeIdStatus] = useState(null); // 'available', 'exists', 'checking', 'generated'
  const [suggestedNextId, setSuggestedNextId] = useState(null);
  const EMPLOYEE_ID_PREFIX = 'DG';
  const ID_PADDING_LENGTH = 3; // Use 3 for 001, 4 for 0001, etc.

  // Auto-generate employee ID on component mount
  useEffect(() => {
    generateNextEmployeeId();
  }, []);

  // Function to check if an employee ID exists in the database
  const checkIdExistsinDB = async (numericId) => {
    try {
      // Pad to at least 3 digits so the backend validation passes (expects 001, not 1)
      const paddedId = numericId.toString().padStart(ID_PADDING_LENGTH, '0');
      const response = await fetch(endpoints.employees.checkIdAvailability(paddedId));
      const data = await response.json();
      // If the endpoint returns 'exists: true', the ID is already taken
      return data.exists === true;
    } catch (error) {
      console.error('Error checking ID availability:', error);
      return false; // Assume available if check fails
    }
  };

  // Function to generate next available employee ID starting from 001
  const generateNextEmployeeId = async () => {
    setIsGeneratingId(true);
    setEmployeeIdStatus('checking');

    try {
      // Call backend API to get next available ID
      const response = await fetch(endpoints.employees.getNextId);
      const data = await response.json();

      if (data.success && data.nextId) {
        // Format the ID to start from 001 (or 0001 based on padding length)
        // Ensure we start from 001, not 000
        let numericId = parseInt(data.nextId);

        // If no employees exist yet, start from 1
        if (numericId === 0) {
          numericId = 1;
        }

        // Check if this ID exists in database, and keep incrementing until we find an available one
        let idExists = await checkIdExistsinDB(numericId);
        while (idExists && numericId < 999999) {
          numericId++;
          idExists = await checkIdExistsinDB(numericId);
        }

        // Pad with zeros to reach desired length (001, 0001, etc.)
        const formattedId = numericId.toString().padStart(ID_PADDING_LENGTH, '0');

        setFormData(prev => ({
          ...prev,
          employeeId: formattedId
        }));

        setEmployeeIdStatus('generated');
        setSuggestedNextId(null);

        console.log(`✅ Auto-generated Employee ID: ${EMPLOYEE_ID_PREFIX}-${formattedId}`);
      } else {
        // Fallback to local generation if API fails - start from 001
        generateLocalNextId();
      }
    } catch (error) {
      console.error('Error fetching next ID from API:', error);
      // Fallback to local generation
      generateLocalNextId();
    } finally {
      setIsGeneratingId(false);
    }
  };

  // Local fallback function to generate next ID starting from 001
  const generateLocalNextId = async () => {
    // This is a fallback if the API is not available
    // Check if there are existing employees to determine the next ID
    let nextId;

    if (employees.length > 0) {
      // Find the maximum existing employee ID
      const maxId = employees.reduce((max, emp) => {
        // Extract numeric part from employeeId (remove prefix)
        const empIdStr = emp.employeeId || '';
        const numericPart = empIdStr.replace(`${EMPLOYEE_ID_PREFIX}-`, '');
        const num = parseInt(numericPart) || 0;
        return Math.max(max, num);
      }, 0);

      // Next ID is max + 1
      nextId = maxId + 1;
    } else {
      // No employees yet, start from 001
      nextId = 1;
    }

    // Check if the generated ID exists in database, and keep incrementing until we find an available one
    let idExists = await checkIdExistsinDB(nextId);
    while (idExists && nextId < 999999) {
      nextId++;
      idExists = await checkIdExistsinDB(nextId);
    }

    const formattedId = nextId.toString().padStart(ID_PADDING_LENGTH, '0');

    setFormData(prev => ({
      ...prev,
      employeeId: formattedId
    }));

    setEmployeeIdStatus('generated');
    setSuggestedNextId(null);

    console.log(`✅ Generated Employee ID (local fallback): ${EMPLOYEE_ID_PREFIX}-${formattedId}`);
  };

  // Manual refresh of employee ID
  const handleRefreshId = () => {
    generateNextEmployeeId();
  };

  // ----- Form step helpers and validation -----
  const validateStep = (step) => {
    const newErrors = {};
    if (step === 1) {
      if (!formData.employeeId.trim()) newErrors.employeeId = 'Employee ID is required';
      // Validate that ID is not 000
      if (formData.employeeId === '000' || formData.employeeId === '0000' || formData.employeeId === '00000') {
        newErrors.employeeId = 'Employee ID cannot be 000';
      }

      if (!formData.name.trim()) newErrors.name = 'Name is required';
      if (!formData.email.trim()) newErrors.email = 'Email is required';
      const emailDomain = (formData.email.split('@')[1] || '').toLowerCase();
      if (formData.email && !allowedDomains.includes(emailDomain)) {
        newErrors.email = `Email must use an allowed domain (${allowedDomains.map((domain) => `@${domain}`).join(', ')})`;
      }
      if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
      if (!formData.address.trim()) newErrors.address = 'Address is required';
      if (!formData.emergencyContactName.trim()) newErrors.emergencyContactName = 'Contact person name is required';
      if (!formData.emergencyContactRelationship.trim()) newErrors.emergencyContactRelationship = 'Relationship is required';
      if (!formData.emergencyContact.trim()) newErrors.emergencyContact = 'Emergency contact phone is required';
      if (!formData.cnic.trim()) newErrors.cnic = 'CNIC is required';
      if (!formData.cnic_issue_date) newErrors.cnic_issue_date = 'CNIC issue date is required';
      else if (!/^\d{4}-\d{2}-\d{2}$/.test(formData.cnic_issue_date)) newErrors.cnic_issue_date = 'CNIC issue must be day, month and year (YYYY-MM-DD)';
      if (!formData.cnic_expiry_date) newErrors.cnic_expiry_date = 'CNIC expiry date is required';
      else if (!/^\d{4}-\d{2}-\d{2}$/.test(formData.cnic_expiry_date)) newErrors.cnic_expiry_date = 'CNIC expiry must be day, month and year (YYYY-MM-DD)';

      // Ensure expiry is same or after issue date
      if (formData.cnic_issue_date && formData.cnic_expiry_date && /^\d{4}-\d{2}-\d{2}$/.test(formData.cnic_issue_date) && /^\d{4}-\d{2}-\d{2}$/.test(formData.cnic_expiry_date)) {
        const issue = new Date(formData.cnic_issue_date + 'T00:00:00');
        const expiry = new Date(formData.cnic_expiry_date + 'T00:00:00');
        if (isNaN(issue.getTime())) newErrors.cnic_issue_date = 'Invalid CNIC issue date';
        else if (isNaN(expiry.getTime())) newErrors.cnic_expiry_date = 'Invalid CNIC expiry date';
        else if (expiry < issue) newErrors.cnic_expiry_date = 'CNIC expiry must be same or after issue date';
      }
      if (!formData.account_title_name.trim()) newErrors.account_title_name = 'Account title name is required';
      if (!formData.bank_name) newErrors.bank_name = 'Bank name is required';
      if (formData.bank_name === 'Other' && !formData.custom_bank_name?.trim()) newErrors.custom_bank_name = 'Custom bank name is required when selecting Other';
    }
    if (step === 2) {
      if (!formData.password || formData.password.length < 8) newErrors.password = 'Password must be at least 8 characters';
      if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
      // if (!formData.selectedRole) {
      //   newErrors.selectedRole = 'Please select a role for the employee';
      // }
    }
    if (step === 3) {
      if (!formData.department) newErrors.department = 'Please select a department';
      if (!formData.sub_department.trim()) newErrors.sub_department = 'Sub-Department is required';
      if (!formData.employment_status) newErrors.employment_status = 'Employment status is required';
      if (!formData.joinDate) newErrors.joinDate = 'Join date is required';
      // if (!formData.confirmation_date) newErrors.confirmation_date = 'Confirmation date is required';
      if (!formData.baseSalary) newErrors.baseSalary = 'Base salary is required';
    }
    return newErrors;
  };

  const handleNextStep = () => {
    const newErrors = validateStep(onboardingStep);
    if (Object.keys(newErrors).length === 0) {
      setErrors({});
      setOnboardingStep(prev => prev + 1);
    } else {
      setErrors(newErrors);
    }
  };

  const handlePreviousStep = () => {
    setErrors({});
    setOnboardingStep(prev => Math.max(1, prev - 1));
  };

  // Form submission
  const handleSubmit = async () => {
    // Validate all steps before submission
    const stepsToValidate = [1, 2, 3];
    let hasErrors = false;

    for (let step of stepsToValidate) {
      const stepErrors = validateStep(step);
      if (Object.keys(stepErrors).length > 0) {
        setErrors(stepErrors);
        setOnboardingStep(step);
        hasErrors = true;
        break;
      }
    }

    if (hasErrors) return;

    // Prepare data to send to backend
    const employeeDataForBackend = {
      // Basic info
      employeeId: `${EMPLOYEE_ID_PREFIX}-${String(formData.employeeId).padStart(ID_PADDING_LENGTH, '0')}`,
      device_user_id: formData.device_user_id?.trim() || null,
      name: formData.name,
      email: formData.email,
      roleId: formData.selectedRole || null,
      password: formData.password,
      phone: formData.phone,
      cnic: formData.cnic,
      dob: formData.dob,
      department: formData.department,
      sub_department: formData.sub_department,

      // Employment details
      employment_status: formData.employment_status,
      join_date: formData.joinDate,
      confirmation_date: formData.confirmation_date,
      designation: formData.designation,

      // Contact & Address
      address: formData.address,
      emergency_contact_name: formData.emergencyContactName,
      emergency_contact_relationship: formData.emergencyContactRelationship,
      emergency_contact: formData.emergencyContact,

      // Bank & Account details
      account_title_name: formData.account_title_name,
      bank_name: formData.bank_name === 'Other' ? formData.custom_bank_name : formData.bank_name,
      bank_account: formData.bankAccount,
      tax_id: formData.taxId,

      // CNIC dates
      cnic_issue_date: formData.cnic_issue_date,
      cnic_expiry_date: formData.cnic_expiry_date,

      // Salary & Allowances
      baseSalary: Number(formData.baseSalary || 0),
      allowances: formData.allowances,
      currency: formData.currency,
      exchange_rate: formData.exchange_rate,

      // Password settings
      requestPasswordChange: formData.requestPasswordChange,

      // Resources
      laptop: formData.laptop,
      laptopSerial: formData.laptopSerial,
      charger: formData.charger,
      chargerSerial: formData.chargerSerial,
      mouse: formData.mouse,
      mouseSerial: formData.mouseSerial,
      mobile: formData.mobile,
      mobileSerial: formData.mobileSerial,
      keyboard: formData.keyboard,
      keyboardSerial: formData.keyboardSerial,
      monitor: formData.monitor,
      monitorSerial: formData.monitorSerial,
      dynamicResources: formData.dynamicResources,
      resourcesNote: formData.resourcesNote
    };

    try {
      setIsLoading(true);
      console.log('🔄 Sending employee data to backend...', employeeDataForBackend);

      const response = await fetch(endpoints.employees.create, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(employeeDataForBackend),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create employee');
      }

      console.log('✅ Employee onboarded successfully:', data);

      // If successful, update local state
      const newEmployee = {
        id: data.data.id,
        ...formData,
        employeeId: `${EMPLOYEE_ID_PREFIX}-${String(formData.employeeId).padStart(ID_PADDING_LENGTH, '0')}`,
        baseSalary: Number(formData.baseSalary || 0),
        totalCompensation: computeTotalSalary(),
        status: 'Active',
        avatar: null
      };
      setEmployees([...employees, newEmployee]);

      // Set success message with better timing
      setSuccessMessage(`✅ Employee ${formData.name} has been successfully onboarded!`);

      // Reset form after success
      setTimeout(() => {
        resetForm();
        setOnboardingStep(1);
        setSuccessMessage('');
        // Generate new ID for next employee
        generateNextEmployeeId();
      }, 2500);
    } catch (error) {
      console.error('❌ Error saving employee:', error);
      setSuccessMessage('');
      setErrors({ submit: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      employeeId: '',
      name: '',
      email: '',
      password: 'karachi123',
      confirmPassword: 'karachi123',
      phone: '',
      cnic: '',
      department: '',
      sub_department: '',
      employment_status: '',
      joinDate: '',
      confirmation_date: '',
      baseSalary: '',
      allowances: [],
      allowanceName: '',
      allowanceAmount: '',
      address: '',
      emergencyContact: '',
      emergencyContactName: '',
      emergencyContactRelationship: '',
      requestPasswordChange: true,
      bankAccount: '',
      taxId: '',
      designation: '',
      account_title_name: '',
      bank_name: '',
      custom_bank_name: '',
      cnic_issue_date: '',
      cnic_issue_month: '',
      cnic_issue_year: '',
      cnic_expiry_date: '',
      cnic_expiry_month: '',
      cnic_expiry_year: '',
      dob: '',
      currency: 'PKR',
      exchange_rate: 278,
      // Resource allocation fields reset
      laptop: false,
      laptopSerial: '',
      charger: false,
      chargerSerial: '',
      mouse: false,
      mouseSerial: '',
      mobile: false,
      mobileSerial: '',
      keyboard: false,
      keyboardSerial: '',
      monitor: false,
      monitorSerial: '',
      dynamicResources: [],
      newResourceName: '',
      newResourceSerial: '',
      resourcesNote: ''
    });
    setErrors({});
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    let newValue = value;

    // Handle employee ID - now auto-generated, but allow manual override if needed
    if (name === 'employeeId') {
      newValue = value.replace(/[^0-9]/g, ''); // Remove all non-numeric characters
      // Optional: You could still check availability if manually entered
      if (newValue && newValue.length >= 3) {
        // Optionally check ID availability for manual entries
        // checkEmployeeIdAvailability(newValue);
      }
    }

    // CNIC month/year selects -> keep combined YYYY-MM in cnic_issue_date / cnic_expiry_date
    if (name === 'cnic_issue_date') {
      const dateVal = newValue; // expected YYYY-MM-DD or empty
      let month = '';
      let year = '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
        [year, month] = dateVal.split('-');
      } else if (/^\d{4}-\d{2}$/.test(dateVal)) {
        [year, month] = dateVal.split('-');
      }
      setFormData({
        ...formData,
        cnic_issue_date: dateVal,
        cnic_issue_month: month,
        cnic_issue_year: year
      });
      if (errors.cnic_issue_date) setErrors({ ...errors, cnic_issue_date: '' });
      return;
    }

    if (name === 'cnic_expiry_date') {
      const dateVal = newValue; // expected YYYY-MM-DD or empty
      let month = '';
      let year = '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
        [year, month] = dateVal.split('-');
      } else if (/^\d{4}-\d{2}$/.test(dateVal)) {
        [year, month] = dateVal.split('-');
      }
      setFormData({
        ...formData,
        cnic_expiry_date: dateVal,
        cnic_expiry_month: month,
        cnic_expiry_year: year
      });
      if (errors.cnic_expiry_date) setErrors({ ...errors, cnic_expiry_date: '' });
      return;
    }

    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : newValue
    });
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const checkEmployeeIdAvailability = async (numericId) => {
    setEmployeeIdStatus('checking');
    try {
      // Validate input - must be numeric only
      if (!numericId || !/^\d+$/.test(numericId)) {
        setEmployeeIdStatus('invalid');
        setSuggestedNextId('Employee ID must contain only numeric digits');
        return;
      }

      // Validate minimum 3 digits
      if (numericId.length < 3) {
        setEmployeeIdStatus('invalid');
        setSuggestedNextId(`Employee ID must have at least 3 digits (currently ${numericId.length})`);
        return;
      }

      // Validate "000" is not allowed
      if (numericId === '000' || parseInt(numericId) === 0) {
        setEmployeeIdStatus('invalid');
        setSuggestedNextId('000 is not allowed');
        return;
      }

      // Call backend API to check availability
      const response = await fetch(endpoints.employees.checkIdAvailability(numericId));
      const data = await response.json();

      if (data.exists) {
        // ID exists
        setEmployeeIdStatus('exists');
        setSuggestedNextId(data.suggestedId);
      } else if (data.success) {
        // ID is available
        setEmployeeIdStatus('available');
        setSuggestedNextId(null);
      } else {
        // Invalid input
        setEmployeeIdStatus('invalid');
        setSuggestedNextId(data.message);
      }
    } catch (error) {
      console.error('Error checking employee ID:', error);
      setEmployeeIdStatus(null);
      setSuggestedNextId(null);
    }
  };

  const addAllowance = () => {
    const name = formData.allowanceName.trim();
    const amount = Number(formData.allowanceAmount);
    if (!name || !amount || Number.isNaN(amount)) return;
    setFormData({
      ...formData,
      allowances: [...formData.allowances, { name, amount }],
      allowanceName: '',
      allowanceAmount: ''
    });
  };

  const removeAllowance = (index) => {
    const list = [...formData.allowances];
    list.splice(index, 1);
    setFormData({ ...formData, allowances: list });
  };

  const addDynamicResource = () => {
    const name = formData.newResourceName.trim();
    if (!name) return;

    const newResource = {
      id: Date.now(),
      name,
      serial: formData.newResourceSerial.trim() || 'N/A'
    };

    setFormData({
      ...formData,
      dynamicResources: [...formData.dynamicResources, newResource],
      newResourceName: '',
      newResourceSerial: ''
    });
  };

  const removeDynamicResource = (id) => {
    setFormData({
      ...formData,
      dynamicResources: formData.dynamicResources.filter(r => r.id !== id)
    });
  };

  function computeTotalSalary() {
    const base = Number(formData.baseSalary || 0);
    const allowances = (formData.allowances || []).reduce((s, a) => s + (Number(a.amount) || 0), 0);
    return base + allowances;
  }

  const monthOptions = [
    { value: '01', label: '01 - Jan' },
    { value: '02', label: '02 - Feb' },
    { value: '03', label: '03 - Mar' },
    { value: '04', label: '04 - Apr' },
    { value: '05', label: '05 - May' },
    { value: '06', label: '06 - Jun' },
    { value: '07', label: '07 - Jul' },
    { value: '08', label: '08 - Aug' },
    { value: '09', label: '09 - Sep' },
    { value: '10', label: '10 - Oct' },
    { value: '11', label: '11 - Nov' },
    { value: '12', label: '12 - Dec' }
  ];

  const currentYear = new Date().getFullYear();
  // Allow wider ranges so Year pickers aren't limited to the current year (e.g., not capped at 2026)
  const issueYears = Array.from({ length: 121 }, (_, i) => currentYear - i); // currentYear down to -120 (covers ~120 years back)
  const expiryYears = Array.from({ length: 101 }, (_, i) => currentYear + i); // currentYear to +100 (far future)



  const formatMonthYear = (ym) => {
    if (!ym) return '';
    const parts = ym.split('-');
    if (parts.length !== 2) return ym;
    return `${parts[1]} / ${parts[0]}`; // MM / YYYY
  };

  const formatToDDMMYYYY = (ymd) => {
    if (!ymd) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
      const [y, m, d] = ymd.split('-');
      return `${d}-${m}-${y}`;
    }
    if (/^\d{4}-\d{2}$/.test(ymd)) {
      const [y, m] = ymd.split('-');
      return `01-${m}-${y}`;
    }
    return ymd;
  };

  const stepTitles = [
    'Basic Information',
    'Security Setup',
    'Job Details',
    'Review & Confirm'
  ];

  return (
    <div className={`flex h-screen supports-[height:100dvh]:h-[100dvh] ${t.page}`}>
      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className={`mx-4 rounded-2xl p-6 sm:p-10 shadow-2xl flex flex-col items-center gap-4 ${t.card}`}>
            <div className={`w-16 h-16 border-4 rounded-full animate-spin ${ui.spinner}`}></div>
            <div className="text-center">
              <p className={`text-lg font-bold ${ui.strong}`}>Processing Employee Data</p>
              <p className={`text-sm ${ui.muted} mt-2`}>Please wait while we save the information...</p>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar
      <HrSidebar
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        activeItem={activeItem}
        setActiveItem={setActiveItem}
      /> */}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Header */}
        <div className={`px-4 py-3 sm:px-6 lg:px-8 lg:py-5 ${t.topbar}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={() => navigate(-1)}
                className={`p-2 ${ui.hover} rounded-lg transition`}
              >
                <ArrowLeft className={`w-6 h-6 ${ui.muted}`} />
              </button>
              <div>
                <h1 className={`text-xl sm:text-2xl lg:text-3xl font-bold ${ui.strong}`}>Employee Onboarding</h1>
                <p className={`${ui.faint} text-sm mt-1`}>Complete onboarding process for new employees</p>
              </div>
            </div>
          </div>
        </div>

        {/* Success Message - Toast Notification */}
        {successMessage && (
          <div className="fixed top-4 left-4 right-4 sm:left-auto sm:top-8 sm:right-8 sm:max-w-md z-50 animate-in fade-in slide-in-from-top-5 duration-500">
            <div className={`rounded-xl shadow-2xl p-5 flex items-start gap-4 border-l-4 border-l-emerald-500 ${t.card} ${ui.strong}`}>
              <div className="flex-shrink-0">
                <CheckCircle className="w-6 h-6 mt-0.5" />
              </div>
              <div className="flex-1">
                <p className="font-bold text-base">{successMessage}</p>
                <p className={`text-sm ${ui.muted} mt-1`}>Redirecting back to employee list...</p>
              </div>
              <button
                onClick={() => setSuccessMessage('')}
                className={`${ui.faint} hover:opacity-70 transition`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-3 py-5 sm:px-6 sm:py-10">
          <div className="w-full mx-auto">
            {/* Progress Indicator */}
            <div className="mb-6 sm:mb-12">
              <div className="flex justify-between items-start mb-6">
                {stepTitles.map((title, index) => (
                  <div key={index} className="flex flex-col items-center flex-1 min-w-0 px-0.5">
                    <div
                      className={`w-10 h-10 sm:w-14 sm:h-14 rounded-full flex items-center justify-center font-bold text-sm sm:text-base transition-all shadow-md ${index + 1 === onboardingStep
                        ? `${t.endBtn} scale-100`
                        : index + 1 < onboardingStep
                          ? ui.stepDone
                          : `${ui.track} ${ui.muted}`
                        }`}
                    >
                      {index + 1 < onboardingStep ? <span className="text-lg">✓</span> : index + 1}
                    </div>
                    <p className={`text-[10px] sm:text-xs font-semibold mt-2 sm:mt-3 text-center max-w-[80px] leading-tight transition-colors ${index + 1 <= onboardingStep ? `${ui.strong}` : `${ui.faint}`
                      }`}>
                      {title}
                    </p>
                  </div>
                ))}
              </div>
              <div className={`h-2 ${ui.track} rounded-full overflow-hidden`}>
                <div
                  className={`h-full transition-all duration-500 ease-out ${ui.accentBg}`}
                  style={{ width: `${((onboardingStep - 1) / (stepTitles.length - 1)) * 100}%` }}
                ></div>
              </div>
            </div>

            {/* Form Content */}
            <div className={`rounded-2xl p-4 sm:p-8 lg:p-12 lg:mx-6 ${t.card}`}>
              {/* Step 1: Basic Information */}
              {onboardingStep === 1 && (
                <div className="space-y-8">
                  <div className="mb-6 sm:mb-10">
                    <h2 className={`text-2xl sm:text-3xl font-bold ${ui.strong}`}>Basic Information</h2>
                    <p className={`${ui.muted} mt-3 text-base`}>Enter employee's personal, contact, CNIC and bank details</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8">
                    <div>
                      <label className={`block text-sm font-bold ${ui.body} mb-3`}>
                        Employee ID *
                        {/* <span className={`ml-2 text-xs font-normal ${ui.faint}`}>(Auto-generated starting from 001)</span> */}
                      </label>
                      <div className="relative">
                        <div className="flex items-center">
                          <span className={`absolute left-4 ${ui.body} font-semibold text-base z-10`}>{EMPLOYEE_ID_PREFIX}-</span>
                          <div className="relative w-full">
                            <input
                              type="text"
                              name="employeeId"
                              value={formData.employeeId}
                              onChange={handleInputChange}
                              // readOnly={!isGeneratingId} // Make it read-only by default, but allow manual override if needed
                              placeholder="Auto-generated"
                              className={`w-full pl-20 pr-12 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all ${errors.employeeId ? ui.inputError :
                                employeeIdStatus === 'generated' ? ui.inputOk : ui.input
                                }`}
                          />

                            {/* Refresh button to generate new ID */}
                            <button
                              type="button"
                              onClick={handleRefreshId}
                              disabled={isGeneratingId}
                              className={`absolute right-2 top-1/2 transform -translate-y-1/2 p-2 rounded-full transition hover:opacity-80 ${ui.chip}`}
                              title="Generate new ID"
                            >
                              <RefreshCw className={`w-4 h-4 ${isGeneratingId ? 'animate-spin' : ''}`} />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Error message */}
                      {errors.employeeId && <p className={`${ui.error} text-sm mt-1`}>{errors.employeeId}</p>}

                      {/* Generating indicator */}
                      {isGeneratingId && (
                        <div className={`mt-2 p-2 rounded-lg ${ui.chip}`}>
                          <p className="text-sm font-medium flex items-center gap-1">
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            Generating next available ID...
                          </p>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className={`block text-sm font-bold ${ui.body} mb-3`}>Device user ID</label>
                      <input
                        type="text"
                        name="device_user_id"
                        value={formData.device_user_id}
                        onChange={handleInputChange}
                        placeholder="ZKTeco user id"
                        className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 ${ui.input}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-sm font-bold ${ui.body} mb-3`}>Full Name *</label>
                      <input
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="John Doe"
                        className={`w-full px-4 py-3 border-2 rounded-lg focus:outline-none focus:ring-2 transition-all ${errors.name ? ui.inputError : ui.input}`}
                      />
                      {errors.name && <p className={`${ui.error} text-sm mt-2 font-medium`}>{errors.name}</p>}
                    </div>

                    <div>
                      <label className={`block text-sm font-bold ${ui.body} mb-3`}>Email Address *</label>
                      <div className={`flex items-center gap-0 rounded-lg overflow-hidden border-2 focus-within:ring-2 transition-all ${errors.email ? ui.dangerBox : ui.inputGroup}`}>
                        <input
                          type="text"
                          name="email"
                          value={formData.email.includes('@') ? formData.email.slice(0, formData.email.lastIndexOf('@')) : formData.email}
                          onChange={(e) => {
                            const emailPart = e.target.value.replace(/[^a-zA-Z0-9.]/g, '');
                            const currentDomain = (formData.email.split('@')[1] || '').toLowerCase();
                            const domain = allowedDomains.includes(currentDomain) ? currentDomain : allowedDomains[0];
                            setFormData({ ...formData, email: emailPart ? `${emailPart}@${domain}` : '' });
                          }}
                          placeholder="Name"
                          className={`min-w-0 flex-1 px-4 py-3 bg-transparent focus:outline-none ${ui.strong}`}
                        />
                        <select
                          aria-label="Email domain"
                          value={allowedDomains.includes((formData.email.split('@')[1] || '').toLowerCase()) ? formData.email.split('@')[1].toLowerCase() : allowedDomains[0]}
                          onChange={(e) => {
                            const local = formData.email.includes('@')
                              ? formData.email.slice(0, formData.email.lastIndexOf('@'))
                              : formData.email;
                            setFormData({ ...formData, email: local ? `${local}@${e.target.value}` : '' });
                          }}
                          className={`max-w-[55%] px-2 sm:px-3 py-3 border-l font-semibold text-sm focus:outline-none ${ui.addon}`}
                        >
                          {allowedDomains.map((domain) => (
                            <option key={domain} value={domain}>@{domain}</option>
                          ))}
                        </select>
                      </div>
                      {errors.email && <p className={`${ui.error} text-sm mt-1`}>{errors.email}</p>}
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Phone Number *</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="+92 300 1234567"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.phone ? ui.inputError : ui.input}`}
                      />
                      {errors.phone && <p className={`${ui.error} text-sm mt-1`}>{errors.phone}</p>}
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>CNIC Number *</label>
                      <input
                        type="text"
                        name="cnic"
                        value={formData.cnic}
                        onChange={handleInputChange}
                        placeholder="e.g. 12345-6789012-3"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.cnic ? ui.inputError : ui.input}`}
                      />
                      {errors.cnic && <p className={`${ui.error} text-sm mt-1`}>{errors.cnic}</p>}
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>CNIC Issue (DD / MM / YYYY) *</label>
                      <div>
                        <input
                          type="date"
                          name="cnic_issue_date"
                          value={formData.cnic_issue_date && /^\d{4}-\d{2}$/.test(formData.cnic_issue_date) ? `${formData.cnic_issue_date}-01` : (formData.cnic_issue_date || '')}
                          onChange={handleInputChange}
                          min="1900-01-01"
                          max="9999-12-31"
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.cnic_issue_date ? ui.inputError : ui.input}`}
                        />
                      </div>
                      <p className={`text-xs ${ui.faint} mt-1`}>Pick date (DD / MM / YYYY). Selected: {formatToDDMMYYYY(formData.cnic_issue_date)}</p>
                      {errors.cnic_issue_date && <p className={`${ui.error} text-sm mt-1`}>{errors.cnic_issue_date}</p>}
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>CNIC Expiry (DD / MM / YYYY) *</label>
                      <div>
                        <input
                          type="date"
                          name="cnic_expiry_date"
                          value={formData.cnic_expiry_date && /^\d{4}-\d{2}$/.test(formData.cnic_expiry_date) ? `${formData.cnic_expiry_date}-01` : (formData.cnic_expiry_date || '')}
                          onChange={handleInputChange}
                          min="1900-01-01"
                          max="9999-12-31"
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.cnic_expiry_date ? ui.inputError : ui.input}`}
                        />
                      </div>
                      <p className={`text-xs ${ui.faint} mt-1`}>Pick date (DD / MM / YYYY). Selected: {formatToDDMMYYYY(formData.cnic_expiry_date)}</p>
                      {errors.cnic_expiry_date && <p className={`${ui.error} text-sm mt-1`}>{errors.cnic_expiry_date}</p>}
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Date of Birth</label>
                      <input
                        type="date"
                        name="dob"
                        value={formData.dob}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${ui.input}`}
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Address *</label>
                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        placeholder="Enter full residential address"
                        rows="3"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.address ? ui.inputError : ui.input}`}
                      />
                      {errors.address && <p className={`${ui.error} text-sm mt-1`}>{errors.address}</p>}
                    </div>

                    <div className="md:col-span-2">
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Emergency Contact</label>
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div>
                          <label className={`block text-xs font-medium ${ui.muted} mb-1`}>Contact Person Name *</label>
                          <input
                            type="text"
                            name="emergencyContactName"
                            value={formData.emergencyContactName}
                            onChange={handleInputChange}
                            placeholder="John Doe"
                            className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.emergencyContactName ? ui.inputError : ui.input}`}
                          />
                          {errors.emergencyContactName && <p className={`${ui.error} text-sm mt-1`}>{errors.emergencyContactName}</p>}
                        </div>
                        <div>
                          <label className={`block text-xs font-medium ${ui.muted} mb-1`}>Relationship with Employee *</label>
                          <input
                            type="text"
                            name="emergencyContactRelationship"
                            value={formData.emergencyContactRelationship}
                            onChange={handleInputChange}
                            placeholder="Father, Mother, Spouse"
                            className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.emergencyContactRelationship ? ui.inputError : ui.input}`}
                          />
                          {errors.emergencyContactRelationship && <p className={`${ui.error} text-sm mt-1`}>{errors.emergencyContactRelationship}</p>}
                        </div>
                        <div>
                          <label className={`block text-xs font-medium ${ui.muted} mb-1`}>Phone Number *</label>
                          <input
                            type="tel"
                            name="emergencyContact"
                            value={formData.emergencyContact}
                            onChange={handleInputChange}
                            placeholder="+92 300 1234567"
                            className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.emergencyContact ? ui.inputError : ui.input}`}
                          />
                          {errors.emergencyContact && <p className={`${ui.error} text-sm mt-1`}>{errors.emergencyContact}</p>}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Account Title Name *</label>
                      <input
                        type="text"
                        name="account_title_name"
                        value={formData.account_title_name}
                        onChange={handleInputChange}
                        placeholder="Full name as on bank account"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.account_title_name ? ui.inputError : ui.input}`}
                      />
                      {errors.account_title_name && <p className={`${ui.error} text-sm mt-1`}>{errors.account_title_name}</p>}
                    </div>

                    <div>
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Bank Name *</label>
                      <select
                        name="bank_name"
                        value={formData.bank_name}
                        onChange={handleInputChange}
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.bank_name ? ui.inputError : ui.input}`}
                      >
                        <option value="">Select Bank</option>
                        <option value="HBL">Habib Bank Limited (HBL)</option>
                        <option value="NBP">National Bank of Pakistan (NBP)</option>
                        <option value="UBL">United Bank Limited (UBL)</option>
                        <option value="MCB">MCB Bank</option>
                        <option value="Faysal">Faysal Bank</option>
                        <option value="Allied">Allied Bank</option>
                        <option value="SCB">Standard Chartered Bank</option>
                        <option value="Meezan">Meezan Bank</option>
                        <option value="ADIB">Al Baraka Bank</option>
                        <option value="Other">Other</option>
                      </select>
                      {errors.bank_name && <p className={`${ui.error} text-sm mt-1`}>{errors.bank_name}</p>}
                    </div>

                    {formData.bank_name === 'Other' && (
                      <div>
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Custom Bank Name *</label>
                        <input
                          type="text"
                          name="custom_bank_name"
                          value={formData.custom_bank_name || ''}
                          onChange={handleInputChange}
                          placeholder="Enter bank name"
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.custom_bank_name ? ui.inputError : ui.input}`}
                        />
                        {errors.custom_bank_name && <p className={`${ui.error} text-sm mt-1`}>{errors.custom_bank_name}</p>}
                      </div>
                    )}

                    <div className="md:col-span-2">
                      <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Bank Account Number</label>
                      <input
                        type="text"
                        name="bankAccount"
                        value={formData.bankAccount}
                        onChange={handleInputChange}
                        placeholder="Enter bank account number (optional)"
                        className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${ui.input}`}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Security Setup */}
              {onboardingStep === 2 && (
                <div className="space-y-8">
                  <div className="mb-6 sm:mb-10">
                    <h2 className={`text-2xl sm:text-3xl font-bold ${ui.strong}`}>Security Setup</h2>
                    <p className={`${ui.muted} mt-3 text-base`}>Set up employee account security and role-based access</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8">
                    {/* Password Section */}
                    <div className="md:col-span-2">
                      <div className={`border rounded-xl p-4 sm:p-6 ${ui.soft} ${ui.line}`}>
                        <h3 className={`text-lg font-bold ${ui.strong} mb-4 flex items-center gap-3`}>
                          <span className={`w-1 h-6 ${ui.accentBg} rounded`}></span>
                          Default Password
                        </h3>
                        <div className="space-y-4">
                          <div>
                            <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Password *</label>
                            <div className="relative">
                              <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={formData.password}
                                onChange={handleInputChange}
                                placeholder="karachi123"
                                disabled
                                className={`w-full px-4 py-3 border rounded-xl focus:outline-none cursor-not-allowed ${ui.inputOff}`}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className={`absolute right-4 top-1/2 transform -translate-y-1/2 ${ui.faint} hover:opacity-70`}
                              >
                                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                              </button>
                            </div>
                            <p className={`text-sm ${ui.muted} mt-2`}>Default password for all new employees</p>
                          </div>

                          <div>
                            <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Confirm Password *</label>
                            <input
                              type={showPassword ? 'text' : 'password'}
                              name="confirmPassword"
                              value={formData.confirmPassword}
                              onChange={handleInputChange}
                              placeholder="karachi123"
                              disabled
                              className={`w-full px-4 py-3 border rounded-xl focus:outline-none cursor-not-allowed ${ui.inputOff}`}
                            />
                            <p className={`text-sm ${ui.muted} mt-2`}>Matches the default password</p>
                          </div>

                          <div className={`p-4 rounded-xl border ${ui.okBox}`}>
                            <div className="flex items-start gap-3">
                              <CheckCircle className={`w-5 h-5 ${ui.okText} flex-shrink-0 mt-0.5`} />
                              <div>
                                <p className={`text-sm font-medium ${ui.body}`}>✓ Password Set</p>
                                <p className={`text-xs ${ui.muted} mt-1`}>Default password "karachi123" has been assigned. The employee will be required to change their password on first login for security.</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ✅ ROLE SELECTION - NEW SECTION */}

                  </div>
                </div>
              )}

              {/* Step 3: Job Details (includes Allowances, Resources, and Employment Dates) */}
              {onboardingStep === 3 && (
                <div className="space-y-10">
                  <div className="mb-6 sm:mb-10">
                    <h2 className={`text-2xl sm:text-3xl font-bold ${ui.strong}`}>Job Details</h2>
                    <p className={`${ui.muted} mt-3 text-base`}>Enter job-related information, employment dates, salary, allowances, and resources</p>
                  </div>

                  {/* Job Information Section */}
                  <div className={`border rounded-xl p-4 sm:p-6 lg:p-8 ${ui.soft} ${ui.line}`}>
                    <h3 className={`text-xl font-bold ${ui.strong} mb-6 flex items-center gap-3`}><span className={`w-1 h-8 ${ui.accentBg} rounded`}></span>Job Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8">
                      <div>
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Department *</label>
                        <select
                          name="department"
                          value={formData.department}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.department ? ui.inputError : ui.input}`}
                        >
                          <option value="">Select Department</option>
                          {departments.map(dept => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                        {errors.department && <p className={`${ui.error} text-sm mt-1`}>{errors.department}</p>}
                      </div>

                      <div>
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Sub-Department *</label>
                        <select
                          name="sub_department"
                          value={formData.sub_department}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.sub_department ? ui.inputError : ui.input}`}
                        >
                          <option value="">Select Sub-Department</option>
                          {subDepartments.map((sub) => (
                            <option key={sub} value={sub}>{sub}</option>
                          ))}
                        </select>
                        {errors.sub_department && <p className={`${ui.error} text-sm mt-1`}>{errors.sub_department}</p>}
                      </div>

                      <div>
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Employment Status *</label>
                        <select
                          name="employment_status"
                          value={formData.employment_status}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.employment_status ? ui.inputError : ui.input}`}
                        >
                          <option value="">Select Status</option>
                          <option value="Probation">Probation</option>
                          <option value="Part-Time">Part-Time</option>
                          <option value="Intern">Intern</option>
                          <option value="MTO">MTO</option>
                          <option value="Permanent">Permanent</option>
                        </select>
                        {errors.employment_status && <p className={`${ui.error} text-sm mt-1`}>{errors.employment_status}</p>}
                      </div>

                      <div>
                        <label for="designation" className={`block text-sm font-semibold ${ui.body} mb-2`}>Designation</label>
                        {/* <input
                          type="text"
                          name="designation"
                          value={formData.designation}
                          onChange={handleInputChange}
                          placeholder="e.g. Senior Manager"
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${ui.input}`}
                        /> */}
                        <select
                          name="designation"
                          value={formData.designation}
                          onChange={handleInputChange}
                          className={`w-full px-3 py-2.5 border rounded-xl focus:outline-none focus:ring-2 ${errors.designation ? ui.inputError : ui.input} custom_select_for_height text-sm leading-tight`}
                          size={1}
                          style={{ maxHeight: '42px' }}
                        >
                          <option value="">Select Designation</option>
                          {designations.map(designation => (
                            <option key={designation} value={designation}>{designation}</option>
                          ))}
                        </select>
                        {errors.designation && <p className={`${ui.error} text-sm mt-1`}>{errors.designation}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Employment Dates Section */}
                  <div className={`border rounded-xl p-4 sm:p-6 lg:p-8 ${ui.soft} ${ui.line}`}>
                    <h3 className={`text-xl font-bold ${ui.strong} mb-6 flex items-center gap-3`}><span className={`w-1 h-8 ${ui.accentBg} rounded`}></span>Employment Dates</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-8">
                      <div>
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Join Date *</label>
                        <input
                          type="date"
                          name="joinDate"
                          value={formData.joinDate}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.joinDate ? ui.inputError : ui.input}`}
                        />
                        {errors.joinDate && <p className={`${ui.error} text-sm mt-1`}>{errors.joinDate}</p>}
                      </div>

                      <div>
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Confirmation Date </label>
                        <input
                          type="date"
                          name="confirmation_date"
                          value={formData.confirmation_date}
                          onChange={handleInputChange}
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.confirmation_date ? ui.inputError : ui.input}`}
                        />
                        {errors.confirmation_date && <p className={`${ui.error} text-sm mt-1`}>{errors.confirmation_date}</p>}
                        <p className={`text-xs ${ui.faint} mt-1`}>Usually 3 months after joining</p>
                      </div>
                    </div>
                  </div>

                  {/* Salary & Allowances Section */}
                  <div className={`border rounded-xl p-4 sm:p-6 lg:p-8 ${ui.soft} ${ui.line}`}>
                    <h3 className={`text-xl font-bold ${ui.strong} mb-6 flex items-center gap-3`}><span className={`w-1 h-8 ${ui.accentBg} rounded`}></span>Salary & Allowances</h3>
                    <div className="space-y-6">
                      <div>
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Base Salary *</label>
                        <input
                          type="number"
                          name="baseSalary"
                          value={formData.baseSalary}
                          onChange={handleInputChange}
                          placeholder="75000"
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${errors.baseSalary ? ui.inputError : ui.input}`}
                        />
                        {errors.baseSalary && <p className={`${ui.error} text-sm mt-1`}>{errors.baseSalary}</p>}
                      </div>

                      <div className={`p-4 sm:p-6 ${ui.soft} rounded-xl border ${ui.line}`}>
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Allowance Name</label>
                              <input
                                type="text"
                                name="allowanceName"
                                value={formData.allowanceName}
                                onChange={handleInputChange}
                                placeholder="e.g., Housing Allowance"
                                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${ui.input}`}
                              />
                            </div>
                            <div>
                              <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Amount</label>
                              <input
                                type="number"
                                name="allowanceAmount"
                                value={formData.allowanceAmount}
                                onChange={handleInputChange}
                                placeholder="5000"
                                className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${ui.input}`}
                              />
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={addAllowance}
                            className={`w-full px-4 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 ${t.endBtn}`}
                          >
                            <Plus className="w-5 h-5" />
                            Add Allowance
                          </button>
                        </div>
                      </div>

                      {formData.allowances.length > 0 && (
                        <div className="space-y-3">
                          <h4 className={`text-sm font-semibold ${ui.strong}`}>Current Allowances</h4>
                          {formData.allowances.map((allowance, index) => (
                            <div key={index} className={`flex items-center justify-between p-4 ${ui.soft} rounded-xl border ${ui.line}`}>
                              <div>
                                <p className={`font-semibold ${ui.strong}`}>{allowance.name}</p>
                                <p className={`text-sm ${ui.muted}`}>PKR {Number(allowance.amount).toLocaleString()}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeAllowance(index)}
                                className={`px-3 py-2 rounded-lg transition text-sm font-medium ${ui.danger}`}
                              >
                                Remove
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Resources Section */}
                  <div className={`border rounded-xl p-4 sm:p-6 lg:p-8 ${ui.soft} ${ui.line}`}>
                    <h3 className={`text-xl font-bold ${ui.strong} mb-6 flex items-center gap-3`}><span className={`w-1 h-8 ${ui.accentBg} rounded`}></span>Resources & Equipment</h3>
                    <div className={`p-4 ${ui.soft} rounded-xl border ${ui.line}`}>
                      <div className={`border-b ${ui.line} pb-6`}>
                        <h4 className={`text-sm font-semibold ${ui.strong} mb-3`}>Add Custom Resources</h4>
                        <div className="flex flex-col sm:flex-row gap-2 mb-4">
                          <input
                            type="text"
                            name="newResourceName"
                            value={formData.newResourceName}
                            onChange={handleInputChange}
                            placeholder="Resource name (e.g., Headphones, Monitor Stand, Docking Station)"
                            className={`w-full min-w-0 sm:flex-1 px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 ${ui.input}`}
                          />
                          <input
                            type="text"
                            name="newResourceSerial"
                            value={formData.newResourceSerial}
                            onChange={handleInputChange}
                            placeholder="Serial/Model (optional)"
                            className={`w-full min-w-0 sm:flex-1 px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 ${ui.input}`}
                          />
                          <button
                            type="button"
                            onClick={addDynamicResource}
                            disabled={!formData.newResourceName.trim()}
                            className={`flex justify-center px-4 py-2 rounded-md text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed ${t.endBtn}`}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Display Added Custom Resources */}
                        {formData.dynamicResources.length > 0 && (
                          <div className="space-y-2 mb-4">
                            {formData.dynamicResources.map((resource) => (
                              <div key={resource.id} className={`flex items-center justify-between p-2 ${ui.surface} rounded-md border ${ui.line}`}>
                                <div className="flex-1">
                                  <p className={`text-sm font-medium ${ui.strong}`}>{resource.name}</p>
                                  <p className={`text-xs ${ui.faint}`}>{resource.serial}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeDynamicResource(resource.id)}
                                  className={`p-2 rounded-md ${ui.danger}`}
                                  title="Remove resource"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-4">
                        <label className={`block text-sm font-semibold ${ui.body} mb-2`}>Notes</label>
                        <textarea
                          name="resourcesNote"
                          value={formData.resourcesNote}
                          onChange={handleInputChange}
                          placeholder="Add notes about the resource allocation or special instructions"
                          className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 ${ui.input}`}
                          rows={3}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Review & Confirm */}
              {onboardingStep === 4 && (
                <div className="space-y-8">
                  <div className="mb-6 sm:mb-10">
                    <h2 className={`text-2xl sm:text-3xl font-bold ${ui.strong}`}>Review & Confirm</h2>
                    <p className={`${ui.muted} mt-3 text-base`}>Please review all information before submitting</p>
                  </div>

                  {errors.submit && (
                    <div className={`p-4 border rounded-xl flex items-center gap-3 ${ui.dangerBox}`}>
                      <AlertCircle className={`w-5 h-5 ${ui.error}`} />
                      <p className={`${ui.error} font-medium`}>{errors.submit}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
                    <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                      <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Employee ID</p>
                      <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>
                        {EMPLOYEE_ID_PREFIX}-{formData.employeeId}
                        <span className={`ml-2 text-xs font-normal px-2 py-1 rounded-full ${ui.okChip}`}>Auto-generated (starting from 001)</span>
                      </p>
                    </div>
                    <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                      <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Full Name</p>
                      <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.name}</p>
                    </div>
                    <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                      <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Email</p>
                      <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.email}</p>
                    </div>
                    <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                      <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Department</p>
                      <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.department}</p>
                    </div>
                    {formData.sub_department && (
                      <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                        <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Sub-Department</p>
                        <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.sub_department}</p>
                      </div>
                    )}

                    {formData.employment_status && (
                      <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                        <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Employment Status</p>
                        <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.employment_status}</p>
                      </div>
                    )}
                    <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                      <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Join Date</p>
                      <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.joinDate}</p>
                    </div>
                    <div className={`sm:col-span-2 min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                      <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Salary Breakdown</p>
                      <div className={`mt-3 space-y-3 p-3 ${ui.surface} rounded-lg border ${ui.line}`}>
                        {/* Base Salary */}
                        <div className={`flex flex-wrap justify-between items-center gap-x-3 pb-2 border-b ${ui.line}`}>
                          <p className={`text-sm font-medium ${ui.body}`}>Base Salary:</p>
                          <p className={`text-sm font-bold ${ui.strong}`}>PKR {Number(formData.baseSalary || 0).toLocaleString()}</p>
                        </div>

                        {/* Allowed Allowances */}
                        {formData.allowances && formData.allowances.length > 0 && (
                          <>
                            <div className="space-y-2">
                              <p className={`text-xs font-semibold ${ui.body} uppercase tracking-wide`}>Allowed Allowances:</p>
                              {formData.allowances.map((a, i) => (
                                <div key={i} className={`flex flex-wrap justify-between items-center gap-x-3 text-sm ml-2 pl-2 border-l-2 ${ui.lineStrong}`}>
                                  <span className={`${ui.body}`}>{a.name}</span>
                                  <span className={`font-semibold ${ui.strong}`}>PKR {Number(a.amount || 0).toLocaleString()}</span>
                                </div>
                              ))}
                            </div>

                            {/* Allowances Subtotal */}
                            <div className={`flex flex-wrap justify-between items-center gap-x-3 py-2 px-2 ${ui.soft} rounded border ${ui.line}`}>
                              <p className={`text-sm font-semibold ${ui.body}`}>Total Allowances:</p>
                              <p className={`text-sm font-bold ${ui.accentText}`}>PKR {formData.allowances.reduce((sum, a) => sum + (Number(a.amount || 0)), 0).toLocaleString()}</p>
                            </div>
                          </>
                        )}

                        {/* Total Compensation */}
                        <div className={`flex flex-wrap justify-between items-center gap-x-3 pt-2 border-t-2 ${ui.lineStrong}`}>
                          <p className={`text-sm font-bold ${ui.strong}`}>Total Compensation:</p>
                          <p className={`text-lg font-bold ${ui.okText}`}>PKR {computeTotalSalary().toLocaleString()}</p>
                        </div>
                      </div>
                    </div>
                    <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                      <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Phone</p>
                      <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.phone}</p>
                    </div>
                    {formData.cnic && (
                      <>
                        <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                          <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>CNIC</p>
                          <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.cnic}</p>
                        </div>

                        {formData.cnic_issue_date && (
                          <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                            <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>CNIC Issue</p>
                            <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formatMonthYear(formData.cnic_issue_date)}</p>
                          </div>
                        )}

                        {formData.cnic_expiry_date && (
                          <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                            <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>CNIC Expiry</p>
                            <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formatMonthYear(formData.cnic_expiry_date)}</p>
                          </div>
                        )}
                      </>
                    )}

                    {formData.dob && (
                      <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                        <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Date of Birth</p>
                        <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.dob}</p>
                      </div>
                    )}

                    {(formData.emergencyContactName || formData.emergencyContactRelationship || formData.emergencyContact) && (
                      <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                        <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Emergency Contact</p>
                        <div className="mt-2 space-y-1">
                          {formData.emergencyContactName && <p className={`text-sm font-medium ${ui.strong}`}>Name: {formData.emergencyContactName}</p>}
                          {formData.emergencyContactRelationship && <p className={`text-sm font-medium ${ui.strong}`}>Relationship: {formData.emergencyContactRelationship}</p>}
                          {formData.emergencyContact && <p className={`text-sm font-medium ${ui.strong}`}>Phone: {formData.emergencyContact}</p>}
                        </div>
                      </div>
                    )}

                    {formData.address && (
                      <div className={`sm:col-span-2 min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                        <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Address</p>
                        <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>{formData.address}</p>
                      </div>
                    )}

                    {formData.requestPasswordChange && (
                      <div className={`sm:col-span-2 p-4 border rounded-xl flex items-center gap-3 ${t.banner}`}>
                        <AlertCircle className="w-5 h-5" />
                        <div>
                          <p className="font-semibold">Password change required</p>
                          <p className="text-sm">Employee must change password on first login</p>
                        </div>
                      </div>
                    )}

                    {/* In Step 4 Review section - Add role display */}
                    {/* {formData.selectedRole && (
                      <div className={`min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                        <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Assigned Role</p>
                        <p className={`text-base sm:text-lg font-bold ${ui.strong} mt-2`}>
                          {roles.find(r => r.id === parseInt(formData.selectedRole))?.name || 'Not assigned'}
                        </p>
                      </div>
                    )} */}

                    {formData.dynamicResources.length > 0 && (
                      <div className={`sm:col-span-2 min-w-0 break-words p-4 ${ui.soft} rounded-xl`}>
                        <p className={`text-xs ${ui.muted} font-medium uppercase tracking-wide`}>Resources Issued</p>
                        <div className="mt-3 grid gap-2">
                          {formData.dynamicResources.map((resource) => (
                            <div key={resource.id} className="flex items-center justify-between text-sm">
                              <div>
                                <div className={`font-medium ${ui.strong}`}>{resource.name}</div>
                                {resource.serial && <div className={`text-xs ${ui.faint}`}>{resource.serial}</div>}
                              </div>
                              <div>
                                <button
                                  type="button"
                                  disabled
                                  className={`px-3 py-1 rounded text-xs ${ui.off}`}
                                >
                                  Issued
                                </button>
                              </div>
                            </div>
                          ))}

                          {formData.resourcesNote && (
                            <div className={`text-sm ${ui.body} mt-2 pt-2 border-t ${ui.line}`}>Note: {formData.resourcesNote}</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Navigation Buttons */}
              <div className={`flex flex-col-reverse sm:flex-row sm:justify-between gap-3 sm:gap-4 mt-8 pt-6 sm:mt-14 sm:pt-10 border-t-2 ${ui.line}`}>
                <button
                  onClick={handlePreviousStep}
                  disabled={onboardingStep === 1}
                  className={`px-6 sm:px-10 py-3 rounded-lg font-semibold transition-all text-base ${onboardingStep === 1
                    ? `${ui.off} cursor-not-allowed`
                    : t.iconBtn
                    }`}
                >
                  ← Previous
                </button>

                {onboardingStep === 4 ? (
                  <button
                    onClick={handleSubmit}
                    disabled={isLoading}
                    className={`flex justify-center items-center gap-3 px-6 sm:px-10 py-3 rounded-lg font-semibold text-base transition-all ${isLoading
                      ? `${ui.off} cursor-not-allowed`
                      : `${t.endBtn} hover:scale-105`
                      }`}
                  >
                    {isLoading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                        <span>Processing...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5" />
                        Complete Onboarding
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={handleNextStep}
                    className={`flex justify-center items-center gap-2 px-6 sm:px-10 py-3 rounded-lg font-semibold text-base hover:scale-105 ${t.endBtn}`}
                  >
                    Next →
                  </button>
                )}
              </div>
            </div>

            {/* Recently Onboarded Employees Table */}
            {employees.length > 0 && (
              <div className="mt-8 sm:mt-14 lg:mx-6">
                <h3 className={`text-xl sm:text-2xl font-bold ${ui.strong} mb-4 sm:mb-6`}>Recently Onboarded Employees</h3>
                <div className={`${ui.surface} rounded-xl border ${ui.line} overflow-hidden shadow-lg`}>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px]">
                      <thead>
                        <tr className={`${ui.soft} ${ui.muted}`}>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Employee ID</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Name</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Email</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Department</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Sub-Department</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Base Salary</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Total Compensation</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Resources</th>
                          <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employees.map((emp, index) => (
                          <tr key={emp.id} className={`border-t transition-colors ${ui.line} ${ui.hover} ${index % 2 === 0 ? '' : ui.soft}`}>
                            <td className={`px-6 py-4 text-sm font-semibold ${ui.strong}`}>{emp.employeeId}</td>
                            <td className={`px-6 py-4 text-sm ${ui.strong} font-medium`}>{emp.name}</td>
                            <td className={`px-6 py-4 text-sm ${ui.muted}`}>{emp.email}</td>
                            <td className={`px-6 py-4 text-sm ${ui.muted}`}>{emp.department}</td>
                            <td className={`px-6 py-4 text-sm ${ui.muted}`}>{emp.sub_department || ''}</td>
                            <td className={`px-6 py-4 text-sm font-semibold ${ui.strong}`}>PKR {Number(emp.baseSalary || 0).toLocaleString()}</td>
                            <td className={`px-6 py-4 text-sm font-bold ${ui.okText}`}>PKR {Number(emp.totalCompensation || emp.baseSalary || 0).toLocaleString()}</td>
                            <td className="px-6 py-4 text-sm">
                              {(
                                (emp.laptop ? 1 : 0) +
                                (emp.charger ? 1 : 0) +
                                (emp.mouse ? 1 : 0) +
                                (emp.keyboard ? 1 : 0) +
                                (emp.monitor ? 1 : 0) +
                                (emp.other ? 1 : 0)
                              ) > 0 ? (
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${ui.chip}`}>
                                  {(
                                    (emp.laptop ? 1 : 0) +
                                    (emp.charger ? 1 : 0) +
                                    (emp.mouse ? 1 : 0) +
                                    (emp.keyboard ? 1 : 0) +
                                    (emp.monitor ? 1 : 0) +
                                    (emp.other ? 1 : 0)
                                  )} items
                                </span>
                              ) : (
                                <span className={`${ui.faint}`}>None</span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-sm">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${ui.okChip}`}>
                                {emp.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Employee_onboarding_compo;