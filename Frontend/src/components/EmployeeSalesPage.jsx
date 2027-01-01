import React, { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import {
  Search,
  Filter,
  ChevronDown,
  Download,
  MoreVertical,
  Mail,
  Phone,
  User,
  DollarSign,
  CreditCard,
  Calendar,
  ArrowUpDown,
  Eye,
  Plus,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  TrendingUp,
  Edit,
  Save,
  X,
  Globe,
  Palette,
  Megaphone,
  Code,
  ShoppingCart,
  Camera,
  PenTool,
  Layout,
  LogOut,
  BarChart3,
  PieChart,
  TrendingUp as TrendingUpIcon,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Flag,
  Loader2,
  Trash2,
  RefreshCw,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";
import {
  DashboardHeader,
  RoleBasedNav,
} from "../components/DashboardComponents";
import {
  getMySales,
  getAllSales,
  createSale,
  updateSale,
  deleteSale,
  getSalesCategories,
} from "../services/salesService";
import {
  EyeOff, // Add this
} from "lucide-react";

import ProtectedModule from "./ProtectedModule";
import { usePasscode } from "../context/PasscodeContext";
import { useTheme, tokens } from "../utils/theme";

// Colours theme.js has no token for. Same palette as the tokens.
const pageUi = {
  light: {
    panel: "border-[#DCE7F3]",
    divide: "divide-[#DCE7F3]",
    soft: "bg-[#F7FBFF]",
    rowHover: "hover:bg-[#F7FBFF]",
    input: "bg-white border-[#D6E3F1] text-[#10243C] placeholder:text-[#5D718A] focus:ring-2 focus:ring-[#1670C9] focus:border-transparent",
    inputOff: "bg-[#EEF3F9] border-[#E8EEF5] text-[#5D718A]",
    secondary: "bg-white border border-[#D6E3F1] text-[#334960] hover:bg-[#EAF4FF] transition-colors",
    iconHover: "hover:bg-[#E3EDF8]",
    modal: "bg-white border border-[#DCE7F3]",
    pill: {
      blue: "text-[#1263B3] bg-[#EAF4FF]",
      green: "text-[#047857] bg-[#ECFDF5]",
      yellow: "text-[#9A5308] bg-[#FFF8EB]",
      orange: "text-[#C2410C] bg-[#FFF4ED]",
      red: "text-[#D11F45] bg-[#FFF1F3]",
      purple: "text-[#7E22CE] bg-[#F7F0FF]",
      indigo: "text-[#4338CA] bg-[#EEF0FF]",
      pink: "text-[#BE185D] bg-[#FDF0F7]",
      cyan: "text-[#0E7490] bg-[#ECFAFD]",
      gray: "text-[#4A6078] bg-[#EEF3F9]",
    },
    stat: {
      blue: { card: "bg-[#F3F9FF] border-[#CFE4FA]", chip: "bg-[#E3F0FD]", text: "text-[#1670C9]", faint: "text-[#4A6078]", track: "bg-[#D6E8FA]", bar: "bg-[#1670C9]" },
      purple: { card: "bg-[#F9F5FF] border-[#E5D5FA]", chip: "bg-[#F0E6FD]", text: "text-[#7E22CE]", faint: "text-[#4A6078]", track: "bg-[#EADDFB]", bar: "bg-[#7E22CE]" },
      green: { card: "bg-[#F2FCF8] border-[#C3EEDC]", chip: "bg-[#DDF7EC]", text: "text-[#047857]" },
      orange: { card: "bg-[#FFF8F3] border-[#FBDCC4]", chip: "bg-[#FFEBDD]", text: "text-[#C2410C]" },
    },
  },
  dark: {
    panel: "border-white/[0.08]",
    divide: "divide-white/[0.08]",
    soft: "bg-white/[0.04]",
    rowHover: "hover:bg-white/[0.04]",
    input: "bg-[#0A0D13] border-white/10 text-slate-100 placeholder:text-slate-500 focus:ring-2 focus:ring-sky-400 focus:border-transparent",
    inputOff: "bg-white/[0.04] border-white/5 text-slate-400",
    secondary: "bg-white/[0.04] border border-white/10 text-slate-300 hover:bg-white/10 transition-colors",
    iconHover: "hover:bg-white/10",
    modal: "bg-[#11151D] border border-white/[0.08]",
    pill: {
      blue: "text-sky-300 bg-sky-400/10",
      green: "text-emerald-300 bg-emerald-400/10",
      yellow: "text-amber-300 bg-amber-400/10",
      orange: "text-orange-300 bg-orange-400/10",
      red: "text-rose-300 bg-rose-400/10",
      purple: "text-purple-300 bg-purple-400/10",
      indigo: "text-indigo-300 bg-indigo-400/10",
      pink: "text-pink-300 bg-pink-400/10",
      cyan: "text-cyan-300 bg-cyan-400/10",
      gray: "text-slate-300 bg-white/[0.06]",
    },
    stat: {
      blue: { card: "bg-sky-400/[0.07] border-sky-400/20", chip: "bg-sky-400/10", text: "text-sky-300", faint: "text-slate-400", track: "bg-white/[0.07]", bar: "bg-sky-400" },
      purple: { card: "bg-purple-400/[0.07] border-purple-400/20", chip: "bg-purple-400/10", text: "text-purple-300", faint: "text-slate-400", track: "bg-white/[0.07]", bar: "bg-purple-400" },
      green: { card: "bg-emerald-400/[0.07] border-emerald-400/20", chip: "bg-emerald-400/10", text: "text-emerald-300" },
      orange: { card: "bg-orange-400/[0.07] border-orange-400/20", chip: "bg-orange-400/10", text: "text-orange-300" },
    },
  },
};

const EmployeeSalesPage = () => {
  const { theme } = useTheme();
  const t = tokens[theme];
  const ui = pageUi[theme];
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMerchant, setFilterMerchant] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [sortField, setSortField] = useState("name");
  const [sortDirection, setSortDirection] = useState("asc");
  const [showAddSaleModal, setShowAddSaleModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editFormData, setEditFormData] = useState({});
  const [chartView, setChartView] = useState("monthly");
  const [dateRange, setDateRange] = useState("monthly"); // 'daily', 'monthly', 'custom'
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // API state
  const [salesData, setSalesData] = useState([]);
  const [apiTotals, setApiTotals] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [salesTarget, setSalesTarget] = useState(null);
  const [targetLoading, setTargetLoading] = useState(false);
  const [showStats, setShowStats] = useState(false);

  // Add new state
  const [quarterTarget, setQuarterTarget] = useState(null);
  const [quarterLoading, setQuarterLoading] = useState(false);

  // Get user info from localStorage
  const user = JSON.parse(localStorage.getItem("userInfo") || "{}");
  const role = user?.role || "employee";

  // Role configuration
  const roleInfo = {
    admin: {
      label: "Administrator",
      color: "text-purple-600",
    },
    manager: {
      label: "Manager",
      color: "text-blue-600",
    },
    employee: {
      label: "Sales Employee",
      color: "text-green-600",
    },
  };

  // Category options with icons (fallback if API categories fail)
  const [categories, setCategories] = useState([
    { id: "all", name: "All Categories", icon: null },
    { id: "website-design", name: "Website Design", icon: Globe },
    { id: "logo-design", name: "Logo Design", icon: Palette },
    { id: "branding", name: "Branding", icon: PenTool },
    { id: "marketing", name: "Marketing", icon: Megaphone },
    { id: "development", name: "Development", icon: Code },
    { id: "ecommerce", name: "E-commerce", icon: ShoppingCart },
    { id: "photography", name: "Photography", icon: Camera },
    { id: "graphic-design", name: "Graphic Design", icon: Layout },
  ]);

  // Fetch categories from API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getSalesCategories();
        if (data && data.length > 0) {
          const iconMap = {
            Globe,
            Palette,
            PenTool,
            Megaphone,
            Code,
            ShoppingCart,
            Camera,
            Layout,
          };
          const mapped = data.map((cat) => ({
            id: cat.slug,
            dbId: cat.id,
            name: cat.name,
            icon: iconMap[cat.icon] || Globe,
            color: cat.color,
          }));
          setCategories([
            { id: "all", name: "All Categories", icon: null },
            ...mapped,
          ]);
        }
      } catch (err) {
        console.error("Failed to load sales categories:", err);
      }
    };
    fetchCategories();
  }, []);

  // ── Fetch sales data from API ──────────────────────────
  const fetchSales = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters = {};

      // Build date filters
      if (dateRange === "daily") {
        const d = selectedDate.toISOString().slice(0, 10);
        filters.from = d;
        filters.to = d;
      } else if (dateRange === "monthly") {
        const y = selectedDate.getFullYear();
        const m = selectedDate.getMonth();
        filters.from = `${y}-${String(m + 1).padStart(2, "0")}-01`;
        const lastDay = new Date(y, m + 1, 0).getDate();
        filters.to = `${y}-${String(m + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
      } else if (dateRange === "custom" && customStartDate && customEndDate) {
        filters.from = customStartDate;
        filters.to = customEndDate;
      }

      // Use role-appropriate endpoint
      const isAdmin = role === "admin" || role === "hr";
      const response = isAdmin
        ? await getAllSales(filters)
        : await getMySales(filters);

      // Map API fields to component fields
      const mapped = (response.data || []).map((s) => ({
        id: s.id,
        name: s.client_name,
        email: s.client_email || "",
        phone: s.client_phone || "",
        about: s.project_description || "",
        category: s.category_slug || s.cat_slug || "website-design",
        categoryName: s.category_name || s.custom_category_name, // Add this field
        categoryId: s.category_id,
        totalSales: parseFloat(s.total_amount) || 0,
        upfrontPayment: parseFloat(s.upfront_payment) || 0,
        remainingPayment: parseFloat(s.remaining_balance) || 0,
        merchant: s.merchant || "",
        status: s.status || "pending",
        date: s.sale_date ? formatDateForFrontend(s.sale_date) : "",
        deadline: s.deadline ? formatDateForDeadline(s.deadline) : "",
        notes: s.notes || "",
        employeeName: s.employee_name || "",
        accountName: s.account_name || "",
        paymentMethod: s.payment_method || "",
        categoryIcon: s.category_icon || "Globe",
        categoryColor: s.category_color || "#3B82F6",
      }));

      setSalesData(mapped);
      if (response.totals) setApiTotals(response.totals);
    } catch (err) {
      console.error("Failed to fetch sales:", err);
      setError(err.message || "Failed to load sales data");
    } finally {
      setLoading(false);
    }
  }, [dateRange, selectedDate, customStartDate, customEndDate, role]);

  useEffect(() => {
    fetchSales();
  }, [fetchSales]);

  // Fetch sales target for current employee and selected month/year
  const fetchSalesTarget = useCallback(async () => {
    setTargetLoading(true);
    try {
      const token = localStorage.getItem("token");
      const userInfo = JSON.parse(localStorage.getItem("user") || "{}");
      const employeeId = userInfo.employeeId || userInfo.id;

      if (!employeeId) {
        console.warn("No employee ID found");
        return;
      }

      // Get current month and year based on selectedDate
      const targetYear = selectedDate.getFullYear();
      const targetMonth = selectedDate.getMonth() + 1;

      const response = await fetch(
        `${process.env.REACT_APP_API_URL || "http://localhost:5000"}/api/v1/sales-targets/${employeeId}?month=${targetMonth}&year=${targetYear}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const result = await response.json();
      if (result.success && result.data) {
        setSalesTarget(result.data);
      } else {
        setSalesTarget(null);
      }
    } catch (err) {
      console.error("Failed to fetch sales target:", err);
      setSalesTarget(null);
    } finally {
      setTargetLoading(false);
    }
  }, [selectedDate]); // Re-fetch when date changes


  // Call fetchSalesTarget in useEffect
  useEffect(() => {
    fetchSales();
    fetchSalesTarget(); // Add this
  }, [fetchSales, fetchSalesTarget, selectedDate, dateRange]);

  // Fetch quarterly summary
  const fetchQuarterTarget = useCallback(async () => {
    setQuarterLoading(true);
    try {
      const token = localStorage.getItem("token");
      const userInfo = JSON.parse(localStorage.getItem("user") || "{}");
      const employeeId = userInfo.employeeId || userInfo.id;

      if (!employeeId) {
        console.warn("No employee ID found");
        return;
      }

      const currentYear = selectedDate.getFullYear();
      const currentQuarter = Math.ceil((selectedDate.getMonth() + 1) / 3);

      const response = await fetch(
        `${process.env.REACT_APP_API_URL || "http://localhost:5000"}/api/v1/sales-targets/quarter-summary/${employeeId}?year=${currentYear}&quarter=${currentQuarter}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.json();
      if (result.success && result.data) {
        setQuarterTarget(result.data);
      } else {
        setQuarterTarget(null);
      }
    } catch (err) {
      console.error("Failed to fetch quarter target:", err);
      setQuarterTarget(null);
    } finally {
      setQuarterLoading(false);
    }
  }, [selectedDate]);

  // Call it in the useEffect
  useEffect(() => {
    fetchSales();
    fetchSalesTarget();
    fetchQuarterTarget(); // ⭐ Add this
  }, [fetchSales, fetchSalesTarget, fetchQuarterTarget, selectedDate, dateRange]);

  // Status options
  const statuses = ["completed", "in-progress", "pending", "cancelled"];

  // Merchant options
  const merchants = [
    "Ziffs PayPal",
    "Stripe",
    "CashApp",
    "Innovative PayPal",
    "Crypto",
    "Invoice",
  ];

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("userInfo");
    window.location.href = "/login";
  };

  // Get category icon and color
  const getCategoryDetails = (categorySlug, customName = null) => {
    if (customName) {
      return {
        icon: Globe,
        color: ui.pill.blue,
        name: customName,
      };
    }

    // If categorySlug is not in predefined list, format it nicely
    if (
      categorySlug &&
      ![
        "website-design",
        "logo-design",
        "branding",
        "marketing",
        "development",
        "ecommerce",
        "photography",
        "graphic-design",
      ].includes(categorySlug)
    ) {
      return {
        icon: Globe,
        color: ui.pill.blue,
        name: categorySlug
          .replace(/-/g, " ")
          .replace(/\b\w/g, (l) => l.toUpperCase()),
      };
    }

    const categoryMap = {
      "website-design": {
        icon: Globe,
        color: ui.pill.blue,
        name: "Website Design",
      },
      "logo-design": {
        icon: Palette,
        color: ui.pill.purple,
        name: "Logo Design",
      },
      branding: {
        icon: PenTool,
        color: ui.pill.indigo,
        name: "Branding",
      },
      marketing: {
        icon: Megaphone,
        color: ui.pill.orange,
        name: "Marketing",
      },
      development: {
        icon: Code,
        color: ui.pill.green,
        name: "Development",
      },
      ecommerce: {
        icon: ShoppingCart,
        color: ui.pill.pink,
        name: "E-commerce",
      },
      photography: {
        icon: Camera,
        color: ui.pill.yellow,
        name: "Photography",
      },
      "graphic-design": {
        icon: Layout,
        color: ui.pill.red,
        name: "Graphic Design",
      },
    };

    return (
      categoryMap[categorySlug] || {
        icon: Globe,
        color: ui.pill.gray,
        name: categorySlug || "Other",
      }
    );
  };

  // Get status color and icon
  const getStatusDetails = (status) => {
    const statusMap = {
      completed: {
        color: ui.pill.green,
        icon: CheckCircle,
        label: "Completed",
      },
      "in-progress": {
        color: ui.pill.blue,
        icon: TrendingUp,
        label: "In Progress",
      },
      pending: {
        color: ui.pill.yellow,
        icon: Clock,
        label: "Pending",
      },
      cancelled: {
        color: ui.pill.red,
        icon: XCircle,
        label: "Cancelled",
      },
    };
    return (
      statusMap[status] || {
        color: ui.pill.gray,
        icon: AlertCircle,
        label: status,
      }
    );
  };

  // Get merchant color
  const getMerchantColor = (merchant) => {
    const colors = {
      "Ziffs PayPal": ui.pill.blue,
      Stripe: ui.pill.purple,
      "Digious PayPal": ui.pill.green,
      "Innovative PayPal": ui.pill.cyan,
      Crypto: ui.pill.purple,
    };
    return colors[merchant] || ui.pill.gray;
  };

  // Get deadline status
  // Replace the getDeadlineStatus function:
  const getDeadlineStatus = (deadline) => {
    if (!deadline) return null;

    // Parse deadline as local date (YYYY-MM-DD format)
    const [year, month, day] = deadline.split("-");
    const deadlineDate = new Date(
      parseInt(year),
      parseInt(month) - 1,
      parseInt(day),
    );

    // Set today to start of day for accurate comparison
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const diffTime = deadlineDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        color: ui.pill.red,
        label: "Overdue",
        days: Math.abs(diffDays),
      };
    } else if (diffDays <= 7) {
      return {
        color: ui.pill.orange,
        label: "Due Soon",
        days: diffDays,
      };
    } else {
      return {
        color: ui.pill.green,
        label: "On Track",
        days: diffDays,
      };
    }
  };

  // Handle sorting
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Handle edit button click
  const handleEdit = (item) => {
    setEditingId(item.id);

    // Format deadline properly for input[type="date"]
    let formattedDeadline = "";
    if (item.deadline) {
      // If deadline is already in YYYY-MM-DD format from API
      if (typeof item.deadline === "string" && item.deadline.includes("-")) {
        const [year, month, day] = item.deadline.split("-");
        formattedDeadline = `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
      } else {
        // Convert from other formats
        const date = new Date(item.deadline);
        if (!isNaN(date.getTime())) {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, "0");
          const day = String(date.getDate()).padStart(2, "0");
          formattedDeadline = `${year}-${month}-${day}`;
        }
      }
    }

    setEditFormData({
      status: item.status,
      merchant: item.merchant,
      category: item.category,
      totalSales: item.totalSales,
      upfrontPayment: item.upfrontPayment,
      remainingPayment: item.remainingPayment,
      deadline: formattedDeadline, // Use properly formatted date // Format as YYYY-MM-DD
    });
  };

  // Handle save edit
  const handleSaveEdit = async (id) => {
    setSaving(true);
    try {
      // Find the category dbId from slug
      const catEntry = categories.find((c) => c.id === editFormData.category);
      await updateSale(id, {
        status: editFormData.status,
        merchant: editFormData.merchant,
        category_id: catEntry?.dbId || null,
        category_slug: editFormData.category,
        total_amount: parseFloat(editFormData.totalSales) || 0,
        upfront_payment: parseFloat(editFormData.upfrontPayment) || 0,
        deadline: editFormData.deadline,
      });
      setEditingId(null);
      setEditFormData({});
      await fetchSales(); // Refresh from API
    } catch (err) {
      console.error("Failed to update sale:", err);
      toast.error("Failed to update sale: " + (err.message || "Unknown error"));
    } finally {
      setSaving(false);
    }
  };

  // Handle cancel edit
  const handleCancelEdit = () => {
    setEditingId(null);
    setEditFormData({});
  };

  // Handle input change in edit mode
  const handleEditChange = (field, value) => {
    setEditFormData((prev) => {
      const newData = { ...prev, [field]: value };

      // Recalculate remaining payment if totalSales or upfrontPayment changes
      if (field === "totalSales" || field === "upfrontPayment") {
        const total = parseFloat(newData.totalSales) || 0;
        const upfront = parseFloat(newData.upfrontPayment) || 0;
        newData.remainingPayment = total - upfront;
      }

      return newData;
    });
  };

  // After - Add this helper function at the top of component:
  const formatDateForFrontend = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };
  const formatDateForDeadline = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Handle view details
  const handleView = (item) => {
    const deadlineStatus = getDeadlineStatus(item.deadline);
    toast.success(`Viewing details for ${item.name}`);
  };

  // Filter by date range — now handled server-side, this is a pass-through
  const filterByDateRange = (data) => {
    return data;
  };

  // Filter and sort data
  const filteredData = filterByDateRange(salesData)
    .filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.phone.includes(searchTerm) ||
        item.about.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesMerchant =
        filterMerchant === "all" || item.merchant === filterMerchant;
      const matchesStatus =
        filterStatus === "all" || item.status === filterStatus;
      const matchesCategory =
        filterCategory === "all" || item.category === filterCategory;

      return (
        matchesSearch && matchesMerchant && matchesStatus && matchesCategory
      );
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === "name") {
        comparison = a.name.localeCompare(b.name);
      } else if (sortField === "totalSales") {
        comparison = a.totalSales - b.totalSales;
      } else if (sortField === "date") {
        comparison = new Date(a.date) - new Date(b.date);
      } else if (sortField === "deadline") {
        comparison = new Date(a.deadline) - new Date(b.deadline);
      } else if (sortField === "status") {
        comparison = a.status.localeCompare(b.status);
      } else if (sortField === "category") {
        comparison = a.category.localeCompare(b.category);
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });

  // Pagination
  const RECORDS_PER_PAGE = 10;
  const totalPages = Math.ceil(filteredData.length / RECORDS_PER_PAGE);
  const startIndex = (currentPage - 1) * RECORDS_PER_PAGE;
  const paginatedData = filteredData.slice(
    startIndex,
    startIndex + RECORDS_PER_PAGE,
  );

  // Calculate totals
  const totals = filteredData.reduce(
    (acc, item) => ({
      totalSales: acc.totalSales + item.totalSales,
      upfrontPayment: acc.upfrontPayment + item.upfrontPayment, // This is paid amount
      remainingPayment: acc.remainingPayment + item.remainingPayment,
      completedSales:
        acc.completedSales + (item.status === "completed" ? 1 : 0),
    }),
    {
      totalSales: 0,
      upfrontPayment: 0,
      remainingPayment: 0,
      completedSales: 0,
    },
  );

  // Chart data preparation
  const getMonthlyChartData = () => {
    const monthlyData = {};
    const today = new Date();
    const filteredByDate = filterByDateRange(salesData);

    filteredByDate.forEach((item) => {
      const month = new Date(item.date).toLocaleDateString("en-US", {
        month: "short",
      });
      if (!monthlyData[month]) {
        monthlyData[month] = { month, total: 0, count: 0 };
      }
      monthlyData[month].total += item.totalSales;
      monthlyData[month].count += 1;
    });

    return Object.values(monthlyData);
  };

  const getDailyChartData = () => {
    const dailyData = {};
    const today = new Date();
    const last7Days = [];

    // Create last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      last7Days.push(dateStr);
      dailyData[dateStr] = { date: dateStr, total: 0 };
    }

    // Fill with actual data
    const filteredByDate = filterByDateRange(salesData);
    filteredByDate.forEach((item) => {
      const itemDate = new Date(item.date);
      const dateStr = itemDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      if (dailyData[dateStr]) {
        dailyData[dateStr].total += item.totalSales;
      }
    });

    return Object.values(dailyData);
  };

  const getCategoryDistribution = () => {
    const categoryData = {};
    const filteredByDate = filterByDateRange(salesData);

    filteredByDate.forEach((item) => {
      const category = getCategoryDetails(item.category).name;
      if (!categoryData[category]) {
        categoryData[category] = { name: category, value: 0 };
      }
      categoryData[category].value += item.totalSales;
    });

    return Object.values(categoryData);
  };

  const CHART_COLORS = [
    "#3b82f6",
    "#10b981",
    "#f59e0b",
    "#ef4444",
    "#8b5cf6",
    "#ec4899",
  ];

  // Date navigation functions
  const goToPreviousDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() - 1);
    setSelectedDate(newDate);
    setDateRange("daily");
  };

  const goToNextDay = () => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + 1);
    setSelectedDate(newDate);
    setDateRange("daily");
  };

  const goToPreviousMonth = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() - 1);
    setSelectedDate(newDate);
    setDateRange("monthly");
  };

  const goToNextMonth = () => {
    const newDate = new Date(selectedDate);
    newDate.setMonth(newDate.getMonth() + 1);
    setSelectedDate(newDate);
    setDateRange("monthly");
  };

  const applyCustomDateRange = () => {
    if (customStartDate && customEndDate) {
      setDateRange("custom");
      setShowDatePicker(false);
    }
  };

  // Custom CSS to hide number input arrows
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      /* Hide number input arrows for all browsers */
      input[type=number]::-webkit-inner-spin-button, 
      input[type=number]::-webkit-outer-spin-button { 
        -webkit-appearance: none; 
        margin: 0; 
      }
      input[type=number] {
        -moz-appearance: textfield;
        appearance: textfield;
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Add Sale Modal Component
  const AddSaleModal = () => {
    const [formData, setFormData] = useState({
      name: "",
      email: "",
      phone: "",
      about: "",
      category: "website-design",
      otherCategoryName: "", // New field for custom category
      totalSales: "",
      upfrontPayment: "",
      merchant: "Ziffs PayPal",
      status: "pending",
      date: new Date().toISOString().split("T")[0],
      deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
    });

    const [isCreatingNewCategory, setIsCreatingNewCategory] = useState(false);
    const [newCategorySaving, setNewCategorySaving] = useState(false);

    // In AddSaleModal, update the handleSubmit function
    const handleSubmit = async (e) => {
      e.preventDefault();
      setSaving(true);
      try {
        let categoryId = null;
        let categorySlug = formData.category;
        let categoryName = "";

        // If "other" is selected and custom name provided
        if (
          formData.category === "other" &&
          formData.otherCategoryName.trim()
        ) {
          // IMPORTANT: Use the user's input as the slug, not "other"
          categorySlug = formData.otherCategoryName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-"); // Convert to URL-friendly slug

          categoryName = formData.otherCategoryName.trim();

          // Optional: Create category in categories table (if you want)
          try {
            const newCategoryResponse = await fetch(
              `${process.env.REACT_APP_API_URL || "http://localhost:5000"}/api/v1/sales-categories`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
                body: JSON.stringify({
                  name: categoryName,
                  slug: categorySlug,
                  icon: "Globe",
                  color: "#3B82F6",
                }),
              },
            );

            const newCategoryResult = await newCategoryResponse.json();
            if (newCategoryResult.success && newCategoryResult.data) {
              categoryId = newCategoryResult.data.id;

              // Add to local categories
              const iconMap = { Globe };
              const newCategory = {
                id: newCategoryResult.data.slug,
                dbId: newCategoryResult.data.id,
                name: newCategoryResult.data.name,
                icon: iconMap[newCategoryResult.data.icon] || Globe,
                color: newCategoryResult.data.color,
              };
              setCategories((prev) => [...prev, newCategory]);
            }
          } catch (err) {
            console.error(
              "Failed to create category in categories table:",
              err,
            );
            // Continue anyway - sale will still be created with the slug
          }
        } else {
          // Normal category selection
          const catEntry = categories.find((c) => c.id === formData.category);
          categoryId = catEntry?.dbId || null;
          categoryName = catEntry?.name || "";
        }

        const saleDate = formData.date;
        // Prepare sale data
        const saleData = {
          client_name: formData.name,
          client_email: formData.email,
          client_phone: formData.phone,
          project_description: formData.about,
          category_id: categoryId,
          category_slug: categorySlug, // This will be the user's input value, not "other"
          category_name: categoryName,
          total_amount: parseFloat(formData.totalSales) || 0,
          upfront_payment: parseFloat(formData.upfrontPayment) || 0,
          merchant: formData.merchant,
          status: formData.status,
          sale_date: saleDate,
          deadline: formData.deadline,
        };

        console.log("Sending sale data:", saleData); // Debug log

        await createSale(saleData);

        setShowAddSaleModal(false);
        // Reset form
        setFormData({
          name: "",
          email: "",
          phone: "",
          about: "",
          category: "website-design",
          otherCategoryName: "",
          totalSales: "",
          upfrontPayment: "",
          merchant: "Ziffs PayPal",
          status: "pending",
          date: new Date().toISOString().split("T")[0],
          deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0],
        });
        setIsCreatingNewCategory(false);
        await fetchSales(); // Refresh from API
        await fetchSalesTarget();
        await fetchQuarterTarget();
        toast.success("Sale added successfully!");
      } catch (err) {
        console.error("Failed to create sale:", err);
        toast.error(
          "Failed to create sale: " + (err.message || "Unknown error"),
        );
      } finally {
        setSaving(false);
      }
    };

    // Reset other category field when category changes from "other"
    const handleCategoryChange = (value) => {
      setFormData({ ...formData, category: value });
      if (value !== "other") {
        setIsCreatingNewCategory(false);
        setFormData((prev) => ({ ...prev, otherCategoryName: "" }));
      } else {
        setIsCreatingNewCategory(true);
      }
    };

    if (!showAddSaleModal) return null;

    return (
      <div className={`fixed inset-0 bg-black/40 flex items-center justify-center z-50`}>
        <div className={`rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl ${ui.modal}`}>
          <div className={`p-6 border-b sticky top-0 z-10 ${ui.modal}`}>
            <div className="flex items-center justify-between">
              <h2 className={`text-xl ${t.title}`}>
                Add New Sale
              </h2>
              <button
                onClick={() => {
                  setShowAddSaleModal(false);
                  setIsCreatingNewCategory(false);
                  setFormData({
                    name: "",
                    email: "",
                    phone: "",
                    about: "",
                    category: "website-design",
                    otherCategoryName: "",
                    totalSales: "",
                    upfrontPayment: "",
                    merchant: "Ziffs PayPal",
                    status: "pending",
                    date: new Date().toISOString().split("T")[0],
                    deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                      .toISOString()
                      .split("T")[0],
                  });
                }}
                className={`${t.muted} hover:opacity-80`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            <div className="grid grid-cols-2 gap-4">
              {/* Customer Name */}
              <div className="col-span-2">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>

              {/* Email */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Email *
                </label>
                <input
                  type="email"
                  required
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                />
              </div>

              {/* Phone */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Phone Number
                </label>
                <input
                  type="tel"
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                />
              </div>

              {/* About Project */}
              <div className="col-span-2">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  About the Project *
                </label>
                <textarea
                  required
                  rows="3"
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.about}
                  onChange={(e) =>
                    setFormData({ ...formData, about: e.target.value })
                  }
                />
              </div>

              {/* Category with Other Option */}
              <div className="col-span-2">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Project Category *
                </label>
                <select
                  required
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.category}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                >
                  {categories.slice(1).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                  {/* <option value="other">Other</option> */}
                </select>
              </div>

              {/* New Category Input - Shows only when "Other" is selected */}
              {isCreatingNewCategory && (
                <div className="col-span-2 animate-in fade-in duration-200">
                  <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                    Category Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Mobile App Development, SEO Services, etc."
                    className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                    value={formData.otherCategoryName}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        otherCategoryName: e.target.value,
                      })
                    }
                  />
                </div>
              )}

              {/* Sale Date */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Sale Date *
                </label>
                <input
                  type="date"
                  required
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                />
              </div>

              {/* Project Deadline */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Project Deadline *
                </label>
                <input
                  type="date"
                  required
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.deadline}
                  onChange={(e) =>
                    setFormData({ ...formData, deadline: e.target.value })
                  }
                />
              </div>

              {/* Total Sales */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Total Sale Amount ($) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                  value={formData.totalSales}
                  onChange={(e) =>
                    setFormData({ ...formData, totalSales: e.target.value })
                  }
                  onWheel={(e) => e.target.blur()}
                />
              </div>

              {/* Paid Amount */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Paid Amount ($) *
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                  value={formData.upfrontPayment}
                  onChange={(e) =>
                    setFormData({ ...formData, upfrontPayment: e.target.value })
                  }
                  onWheel={(e) => e.target.blur()}
                />
              </div>

              {/* Remaining Payment (Auto-calculated) */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Remaining Payment
                </label>
                <input
                  type="number"
                  disabled
                  className={`w-full px-3 py-2 border rounded-lg ${ui.inputOff} [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
                  value={
                    formData.totalSales && formData.upfrontPayment
                      ? (
                        parseFloat(formData.totalSales) -
                        parseFloat(formData.upfrontPayment)
                      ).toFixed(2)
                      : "0.00"
                  }
                />
              </div>

              {/* Merchant */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Merchant *
                </label>
                <select
                  required
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.merchant}
                  onChange={(e) =>
                    setFormData({ ...formData, merchant: e.target.value })
                  }
                >
                  {merchants.map((merchant) => (
                    <option key={merchant} value={merchant}>
                      {merchant}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div className="col-span-2 sm:col-span-1">
                <label className={`block text-sm font-medium mb-1 ${t.text}`}>
                  Status *
                </label>
                <select
                  required
                  className={`w-full px-3 py-2 border rounded-lg ${ui.input}`}
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value })
                  }
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status.charAt(0).toUpperCase() +
                        status.slice(1).replace("-", " ")}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowAddSaleModal(false);
                  setIsCreatingNewCategory(false);
                }}
                className={`px-4 py-2 rounded-lg ${ui.secondary}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  saving ||
                  newCategorySaving ||
                  (isCreatingNewCategory && !formData.otherCategoryName.trim())
                }
                className={`px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${t.endBtn}`}
              >
                {(saving || newCategorySaving) && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                {newCategorySaving
                  ? "Creating Category..."
                  : saving
                    ? "Saving..."
                    : "Add Sale"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // ── Layout helpers (plain functions, so nothing remounts) ──
  const percent = (value, target) =>
    target > 0 ? Math.round((value / target) * 100) : 0;

  const monthLabel = selectedDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const renderRing = (value, target) => {
    const pct = percent(value, target);
    const length = 2 * Math.PI * 34;
    return (
      <div className="relative w-24 h-24 shrink-0">
        <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle cx="40" cy="40" r="34" fill="none" strokeWidth="8" stroke={t.hero.ringTrack} />
          <circle
            cx="40" cy="40" r="34" fill="none" strokeWidth="8" strokeLinecap="round"
            stroke={t.hero.ringColor}
            strokeDasharray={length}
            strokeDashoffset={length * (1 - Math.min(100, pct) / 100)}
            opacity={pct > 0 ? 1 : 0}
            className="transition-all duration-500"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums">
          {target > 0 ? `${Math.min(100, pct)}%` : "–"}
        </span>
      </div>
    );
  };

  // Changing a filter always returns to page 1
  const changeFilter = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  // Counts for the status tabs (respect every filter except status)
  const term = searchTerm.toLowerCase();
  const statusPool = salesData.filter(
    (item) =>
      (item.name.toLowerCase().includes(term) ||
        item.email.toLowerCase().includes(term) ||
        item.phone.includes(searchTerm) ||
        item.about.toLowerCase().includes(term)) &&
      (filterMerchant === "all" || item.merchant === filterMerchant) &&
      (filterCategory === "all" || item.category === filterCategory),
  );

  const sortHeader = (field, label) => (
    <button
      type="button"
      onClick={() => handleSort(field)}
      className={`inline-flex items-center gap-1 uppercase tracking-wider hover:underline ${sortField === field ? t.tones.blue : ""}`}
    >
      {label}
      <ArrowUpDown className="w-3 h-3" />
    </button>
  );

  const editInput = `w-24 px-2 py-1 border rounded text-right text-xs ${ui.input}`;
  const editSelect = `px-2 py-1 border rounded text-xs ${ui.input}`;
  const iconButton = `p-1.5 rounded-lg ${t.iconBtn}`;
  const monthlyTarget = salesTarget?.monthly_target || 0;
  const quarterlyTarget = quarterTarget?.quarterly_target || 0;

  return (
    <div className={`min-h-screen ${t.page}`}>
      {/* Header */}
      <DashboardHeader
        title="Sales Dashboard"
        subtitle="Manage and track all customer sales"
      />
      <RoleBasedNav role={role} />

      <ProtectedModule
        moduleName="emp_sales"
        title="Employee Sales"
        description="Sensitive employee sales information. Access requires security verification."
      >
        <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto">
          {/* ── 1. Command bar: period on the left, actions on the right ── */}
          <section className={`rounded-2xl p-3 ${t.card}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className={`flex items-center rounded-lg ${t.seg}`}>
                  {[
                    ["daily", "Daily"],
                    ["monthly", "Monthly"],
                    ["custom", "Custom"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        if (value === "custom") {
                          setShowDatePicker(!showDatePicker);
                          return;
                        }
                        setShowDatePicker(false);
                        setDateRange(value);
                        setSelectedDate(new Date());
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${dateRange === value ? t.segOn : t.segOff}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {dateRange !== "custom" ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label="Previous period"
                      onClick={dateRange === "daily" ? goToPreviousDay : goToPreviousMonth}
                      className={iconButton}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className={`min-w-[160px] text-center text-sm ${t.title}`}>
                      {dateRange === "daily"
                        ? selectedDate.toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        : monthLabel}
                    </span>
                    <button
                      type="button"
                      aria-label="Next period"
                      onClick={dateRange === "daily" ? goToNextDay : goToNextMonth}
                      className={iconButton}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <span className={`inline-flex items-center gap-2 text-sm ${t.title}`}>
                    <CalendarIcon className="w-4 h-4" />
                    {customStartDate} – {customEndDate}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowStats(!showStats)}
                  aria-expanded={showStats}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium ${ui.secondary}`}
                >
                  {showStats ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  {showStats ? "Hide Stats" : "Show Stats"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddSaleModal(true)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${t.endBtn}`}
                >
                  <Plus className="w-4 h-4" />
                  Add Sale
                </button>
              </div>
            </div>

            {showDatePicker && (
              <div className={`mt-3 pt-3 border-t flex flex-wrap items-end gap-3 ${ui.panel}`}>
                <label className={`text-xs ${t.muted}`}>
                  Start Date
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    className={`block mt-1 px-3 py-2 border rounded-lg text-sm ${ui.input}`}
                  />
                </label>
                <label className={`text-xs ${t.muted}`}>
                  End Date
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    className={`block mt-1 px-3 py-2 border rounded-lg text-sm ${ui.input}`}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    applyCustomDateRange();
                    setCurrentPage(1);
                  }}
                  disabled={!customStartDate || !customEndDate}
                  className={`px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed ${t.endBtn}`}
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => setShowDatePicker(false)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium ${ui.secondary}`}
                >
                  Cancel
                </button>
              </div>
            )}
          </section>

          {/* ── 2. Performance panel (hidden until requested) ── */}
          {showStats && (
            <section className="grid gap-4 lg:grid-cols-3">
              <div className={`relative overflow-hidden rounded-2xl p-6 lg:col-span-2 ${t.hero.wrap}`}>
                <div className={`absolute -top-16 -right-10 w-56 h-56 rounded-full pointer-events-none ${t.hero.glowA}`} />
                <span className={`relative inline-block mb-4 px-3 py-1 rounded-full text-xs font-medium ${t.hero.pill}`}>
                  Confidential
                </span>
                <div className="relative grid gap-6 md:grid-cols-2">
                  {/* Collection vs monthly target */}
                  <div className="flex items-center gap-4">
                    {renderRing(totals.upfrontPayment, monthlyTarget)}
                    <div>
                      <p className={`text-sm ${t.hero.sub}`}>Total Collection</p>
                      <p className="text-3xl font-bold tabular-nums">
                        ${totals.upfrontPayment.toLocaleString()}
                      </p>
                      <p className={`text-xs ${t.hero.subFaint}`}>
                        {targetLoading
                          ? "Loading target..."
                          : monthlyTarget > 0
                            ? `of $${monthlyTarget.toLocaleString()} ${dateRange === "custom" ? "monthly" : monthLabel} target`
                            : "No monthly target set"}
                      </p>
                      {salesTarget?.exceeded && (
                        <p className="text-xs font-semibold mt-1">
                          🎉 Exceeded by ${Math.abs(salesTarget.remaining).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Quarter */}
                  <div className="flex items-center gap-4">
                    {renderRing(quarterTarget?.achieved || 0, quarterlyTarget)}
                    <div>
                      <p className={`text-sm ${t.hero.sub}`}>
                        Quarter {quarterTarget?.quarter_name || "Q"} {quarterTarget?.year || ""}
                      </p>
                      <p className="text-3xl font-bold tabular-nums">
                        ${(quarterTarget?.achieved || 0).toLocaleString()}
                      </p>
                      <p className={`text-xs ${t.hero.subFaint}`}>
                        {quarterLoading
                          ? "Loading target..."
                          : quarterlyTarget > 0
                            ? `of $${quarterlyTarget.toLocaleString()} quarterly target`
                            : "No target set. Assign a tier to see targets."}
                      </p>
                      {!quarterLoading && quarterlyTarget > 0 && (
                        <p className="text-xs font-semibold mt-1">
                          {quarterTarget.exceeded
                            ? `🎉 Exceeded by $${Math.abs(quarterTarget.remaining).toLocaleString()}`
                            : `$${quarterTarget.remaining.toLocaleString()} remaining • ${quarterTarget.days_remaining} days left`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
                {[
                  { label: "Total Sales Value", value: totals.totalSales, icon: DollarSign, tone: ui.stat.green },
                  { label: "Remaining Payment", value: totals.remainingPayment, icon: CreditCard, tone: ui.stat.orange },
                ].map(({ label, value, icon: Icon, tone }) => (
                  <div key={label} className={`rounded-2xl p-5 flex items-center gap-4 ${t.card}`}>
                    <div className={`hidden sm:flex w-11 h-11 rounded-xl items-center justify-center ${tone.chip}`}>
                      <Icon className={`w-5 h-5 ${tone.text}`} />
                    </div>
                    <div>
                      <p className={`text-xs ${t.muted}`}>{label}</p>
                      <p className={`text-2xl font-bold tabular-nums ${tone.text}`}>
                        ${value.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Error Banner */}
          {error && (
            <div className={`rounded-xl p-4 flex items-center justify-between ${t.breakOver}`}>
              <div className="flex items-center gap-2">
                <AlertCircle className={`w-5 h-5 ${t.tones.rose}`} />
                <span className={`text-sm ${t.tones.rose}`}>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchSales}
                className={`flex items-center gap-1 text-sm font-medium hover:underline ${t.tones.rose}`}
              >
                <RefreshCw className="w-4 h-4" /> Retry
              </button>
            </div>
          )}

          {/* ── 3. Records: tabs, filters and table in one card ── */}
          <section className={`rounded-2xl overflow-hidden ${t.card}`}>
            <div className={`p-4 border-b space-y-3 ${ui.panel}`}>
              <div className="overflow-x-auto">
                <div className={`inline-flex rounded-lg ${t.seg}`}>
                  {["all", ...statuses].map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => changeFilter(setFilterStatus)(status)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-all ${filterStatus === status ? t.segOn : t.segOff}`}
                    >
                      {status === "all" ? "All" : getStatusDetails(status).label}
                      <span className="ml-1.5 tabular-nums opacity-70">
                        {status === "all"
                          ? statusPool.length
                          : statusPool.filter((item) => item.status === status).length}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${t.muted}`} />
                  <input
                    type="text"
                    placeholder="Search customers..."
                    className={`w-full pl-9 pr-4 py-2 border rounded-lg text-sm ${ui.input}`}
                    value={searchTerm}
                    onChange={(e) => changeFilter(setSearchTerm)(e.target.value)}
                  />
                </div>
                {[
                  {
                    label: "Category",
                    value: filterCategory,
                    set: setFilterCategory,
                    options: categories.map((c) => [c.id, c.name]),
                  },
                  {
                    label: "Merchant",
                    value: filterMerchant,
                    set: setFilterMerchant,
                    options: [["all", "All Merchants"], ...merchants.map((m) => [m, m])],
                  },
                ].map((filter) => (
                  <div key={filter.label} className="relative">
                    <select
                      aria-label={filter.label}
                      className={`pl-3 pr-8 py-2 border rounded-lg appearance-none text-sm ${ui.input}`}
                      value={filter.value}
                      onChange={(e) => changeFilter(filter.set)(e.target.value)}
                    >
                      {filter.options.map(([value, text]) => (
                        <option key={value} value={value}>
                          {text}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className={`absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none ${t.muted}`} />
                  </div>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px]">
                <thead className={`border-b text-xs font-medium uppercase tracking-wider ${ui.soft} ${ui.panel} ${t.muted}`}>
                  <tr>
                    <th className="px-4 py-3 text-left">{sortHeader("name", "Customer")}</th>
                    <th className="px-4 py-3 text-left">{sortHeader("category", "Project")}</th>
                    <th className="px-4 py-3 text-right">{sortHeader("totalSales", "Amount")}</th>
                    <th className="px-4 py-3 text-left">Merchant</th>
                    <th className="px-4 py-3 text-left">{sortHeader("status", "Status")}</th>
                    <th className="px-4 py-3 text-left">{sortHeader("deadline", "Deadline")}</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${ui.divide}`}>
                  {paginatedData.map((item) => {
                    const statusInfo = getStatusDetails(item.status);
                    const StatusIcon = statusInfo.icon;
                    const CategoryIcon = getCategoryDetails(item.category).icon;
                    const isEditing = editingId === item.id;
                    const paidPct = Math.min(100, percent(item.upfrontPayment, item.totalSales));

                    return (
                      <tr key={item.id} className={`align-top transition-colors ${ui.rowHover}`}>
                        {/* Customer + contact */}
                        <td className="px-4 py-4">
                          <div className="flex items-start gap-3">
                            <div className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ${ui.pill.blue}`}>
                              {item.name?.charAt(0).toUpperCase() || <User className="w-4 h-4" />}
                            </div>
                            <div className="space-y-0.5">
                              <p className={`text-sm ${t.title}`}>{item.name}</p>
                              {item.email && (
                                <p className={`flex items-center gap-1.5 text-xs ${t.muted}`}>
                                  <Mail className="w-3 h-3" />
                                  {item.email}
                                </p>
                              )}
                              {item.phone && (
                                <p className={`flex items-center gap-1.5 text-xs ${t.muted}`}>
                                  <Phone className="w-3 h-3" />
                                  {item.phone}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Category + description */}
                        <td className="px-4 py-4">
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit ${getCategoryDetails(item.category, item.categoryName).color}`}
                          >
                            <CategoryIcon className="w-3 h-3" />
                            {item.categoryName || getCategoryDetails(item.category).name}
                          </span>
                          <p className={`mt-1.5 text-xs max-w-[220px] line-clamp-2 ${t.text}`} title={item.about}>
                            {item.about}
                          </p>
                        </td>

                        {/* Total, paid, remaining */}
                        <td className="px-4 py-4 text-right tabular-nums">
                          {isEditing ? (
                            <div className="flex flex-col items-end gap-1">
                              {[
                                ["totalSales", "Total"],
                                ["upfrontPayment", "Paid"],
                              ].map(([field, label]) => (
                                <label key={field} className={`flex items-center gap-2 text-xs ${t.muted}`}>
                                  {label}
                                  <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    className={editInput}
                                    value={editFormData[field]}
                                    onChange={(e) => handleEditChange(field, e.target.value)}
                                    onWheel={(e) => e.target.blur()}
                                  />
                                </label>
                              ))}
                              <p className={`text-xs ${t.tones.amber}`}>
                                Due ${editFormData.remainingPayment?.toFixed(2) || "0.00"}
                              </p>
                            </div>
                          ) : (
                            <div className="ml-auto w-36">
                              <p className={`text-sm ${t.title}`}>${item.totalSales.toLocaleString()}</p>
                              <div className={`my-1.5 h-1.5 rounded-full overflow-hidden ${t.track}`}>
                                <div className="h-full rounded-full bg-emerald-500" style={{ width: `${paidPct}%` }} />
                              </div>
                              <p className="flex justify-between gap-2 text-xs">
                                <span className={t.tones.emerald}>${item.upfrontPayment.toLocaleString()} paid</span>
                                <span className={t.tones.amber}>${item.remainingPayment.toLocaleString()} due</span>
                              </p>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          {isEditing ? (
                            <select
                              aria-label="Merchant"
                              className={editSelect}
                              value={editFormData.merchant}
                              onChange={(e) => handleEditChange("merchant", e.target.value)}
                            >
                              {merchants.map((merchant) => (
                                <option key={merchant} value={merchant}>
                                  {merchant}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getMerchantColor(item.merchant)}`}>
                              {item.merchant}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          {isEditing ? (
                            <select
                              aria-label="Status"
                              className={editSelect}
                              value={editFormData.status}
                              onChange={(e) => handleEditChange("status", e.target.value)}
                            >
                              {statuses.map((status) => (
                                <option key={status} value={status}>
                                  {getStatusDetails(status).label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 w-fit whitespace-nowrap ${statusInfo.color}`}>
                              <StatusIcon className="w-3 h-3" />
                              {statusInfo.label}
                            </span>
                          )}
                        </td>

                        {/* Deadline + sale date */}
                        <td className="px-4 py-4 whitespace-nowrap">
                          {isEditing ? (
                            <input
                              type="date"
                              aria-label="Deadline"
                              className={editSelect}
                              value={editFormData.deadline}
                              onChange={(e) => handleEditChange("deadline", e.target.value)}
                            />
                          ) : (
                            <p className={`text-xs font-medium ${t.text}`}>
                              {formatDateForFrontend(item.deadline)}
                            </p>
                          )}
                          <p className={`mt-1 text-xs ${t.faint}`}>
                            Sold {formatDateForFrontend(item.date)}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-1">
                            {isEditing ? (
                              <>
                                <button type="button" onClick={() => handleSaveEdit(item.id)} disabled={saving} className={iconButton} title="Save">
                                  <Save className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={handleCancelEdit} className={iconButton} title="Cancel">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button type="button" onClick={() => handleView(item)} className={iconButton} title="View Details">
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button type="button" onClick={() => handleEdit(item)} className={iconButton} title="Edit">
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {loading && (
              <div className="text-center py-12">
                <Loader2 className={`w-8 h-8 mx-auto mb-3 animate-spin ${t.tones.blue}`} />
                <p className={`font-medium ${t.text}`}>Loading sales data...</p>
              </div>
            )}

            {!loading && filteredData.length === 0 && (
              <div className="text-center py-12">
                <User className={`w-12 h-12 mx-auto mb-3 ${t.muted}`} />
                <p className={`font-medium ${t.text}`}>No sales data found</p>
                <p className={`text-xs mt-1 ${t.muted}`}>
                  Try adjusting your search, filter, or date range
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddSaleModal(true)}
                  className={`mt-4 px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 ${t.endBtn}`}
                >
                  <Plus className="w-4 h-4" />
                  Add Your First Sale
                </button>
              </div>
            )}

            {filteredData.length > 0 && totalPages > 1 && (
              <div className={`border-t px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${ui.panel}`}>
                <p className={`text-xs ${t.text}`}>
                  Showing {startIndex + 1} to{" "}
                  {Math.min(startIndex + RECORDS_PER_PAGE, filteredData.length)}{" "}
                  of {filteredData.length} entries
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed ${ui.secondary}`}
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${currentPage === page ? t.endBtn : ui.secondary}`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed ${ui.secondary}`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </ProtectedModule>

      <AddSaleModal />
    </div>
  );
};

export default EmployeeSalesPage;