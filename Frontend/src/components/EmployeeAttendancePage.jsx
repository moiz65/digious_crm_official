import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { DashboardHeader, RoleBasedNav } from "./DashboardComponents";
import AttendanceCorrectionModal from "./AttendanceCorrectionModal";
import { useAuth } from "../context/AuthContext";
import { endpoints } from "../config/api";
import { getPakistanDate } from "../utils/timezone";
import { getBreakElapsedSeconds } from "../utils/breakTimer";
import { useTheme, tokens } from "../utils/theme";
import { emitDesktopMonitorEvent, DESKTOP_MONITOR_EVENTS } from "../utils/desktopMonitoringEvents";
import {
  CheckCircle,
  Clock,
  User,
  Activity,
  AlertCircle,
  PauseCircle,
  Table,
  Edit3,
  RefreshCw,
  Wifi,
} from "lucide-react";

// Helper function to parse YYYY-MM-DD string correctly without timezone shift
const parseAttendanceDate = (dateStr) => {
  if (typeof dateStr === "string" && dateStr.includes("-")) {
    const [year, month, day] = dateStr.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  return new Date(dateStr);
};

const getPakistanMonthValue = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  return `${year}-${month}`;
};

const getMonthSyncDateRange = (monthValue) => {
  const [year, month] = monthValue.split("-").map(Number);
  const pad = (value) => String(value).padStart(2, "0");
  const lastDay = new Date(year, month, 0).getDate();
  const nextMonthStart = new Date(year, month, 1);
  return {
    from: `${year}-${pad(month)}-01`,
    to: `${year}-${pad(month)}-${pad(lastDay)}`,
    deviceTo: `${nextMonthStart.getFullYear()}-${pad(nextMonthStart.getMonth() + 1)}-${pad(nextMonthStart.getDate())}`,
  };
};

const HRMyAttendance = () => {
  const { user, role } = useAuth();
  const { isDark } = useTheme();
  const t = isDark ? tokens.dark : tokens.light;

  const [currentTime, setCurrentTime] = useState(new Date());
  const [attendanceData, setAttendanceData] = useState(null);
  const [monthlyAttendance, setMonthlyAttendance] = useState([]);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [activeBreaks, setActiveBreaks] = useState([]);
  const [breakTimers, setBreakTimers] = useState({});
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [currentPage, setCurrentPage] = useState(1);
  
  const [pendingCheckout, setPendingCheckout] = useState(null);
  const [isOverlapWindow, setIsOverlapWindow] = useState(false);

  // Sync state variables
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [deviceStatus, setDeviceStatus] = useState(null);
  const [syncResult, setSyncResult] = useState(null);
  const [deviceSyncMonth, setDeviceSyncMonth] = useState(getPakistanMonthValue);
  const [hasSyncedToday, setHasSyncedToday] = useState(false);
  const [syncedDate, setSyncedDate] = useState(null);
  const [companyCalendar, setCompanyCalendar] = useState([]);

  // Modal state
  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionRecord, setCorrectionRecord] = useState(null);

  const getDaysInMonth = (month, year) => {
    return new Date(year, month, 0).getDate();
  };
  const RECORDS_PER_PAGE = getDaysInMonth(selectedMonth, selectedYear);

  const isInOverlapWindow = () => {
    const now = getPakistanDate ? getPakistanDate() : new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const currentTotalMinutes = currentHour * 60 + currentMin;
    const nineAM = 9 * 60;
    const ninePM = 21 * 60;
    return currentTotalMinutes >= nineAM && currentTotalMinutes < ninePM;
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([
      fetchTodayAttendance(),
      fetchPendingCheckout(),
      fetchActiveBreaks(),
      fetchMonthlyAttendance(),
      fetchLeaveBalance(),
      checkDeviceStatus(),
    ]).catch((err) => console.error("Initial fetch error:", err));
  }, []);

  useEffect(() => {
    setCurrentPage(1);
    fetchMonthlyAttendance();
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    let isMounted = true;
    fetch(endpoints.companyCalendar.byMonth(selectedYear, selectedMonth))
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to fetch company calendar");
        }
        if (isMounted) setCompanyCalendar(result.data || []);
      })
      .catch((error) => {
        console.error("Failed to load company calendar:", error);
        if (isMounted) {
          setCompanyCalendar([]);
          toast.error(`Unable to load company calendar: ${error.message}`);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    if (activeBreaks.length === 0) return;
    const updateTimers = () => {
      const newTimers = {};
      activeBreaks.forEach((breakItem) => {
        newTimers[breakItem.id] = getBreakElapsedSeconds(breakItem);
      });
      setBreakTimers(newTimers);
    };
    updateTimers();
    const timerInterval = setInterval(updateTimers, 1000);
    return () => clearInterval(timerInterval);
  }, [activeBreaks]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  const getEmployeeId = () => {
    const id = user?.employeeId || user?.employee_id || user?.id;
    if (!id) {
      console.error("[ERROR] No employee ID found in user object!", user);
      toast.error("Unable to determine employee ID. Please logout and login again.");
      return null;
    }
    return id;
  };

  const getDeviceUserId = () => {
    const deviceUserId = user?.device_user_id;
    if (!deviceUserId) {
      console.warn("[WARNING] No device_user_id found in user object!");
      return null;
    }
    return deviceUserId;
  };

  const checkDeviceStatus = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${process.env.REACT_APP_API_URL || "http://localhost:5000"}/api/v1/zkTime/connect`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      setDeviceStatus({ connected: data.success });
      return data.success;
    } catch (error) {
      setDeviceStatus({ connected: false, error: error.message });
      return false;
    }
  };

  const handleSyncWithDevice = async () => {
    const employeeId = getEmployeeId();
    const deviceUserId = getDeviceUserId();
    const isCurrentSyncMonth = deviceSyncMonth === getPakistanMonthValue();

    if (!employeeId) { toast.error("Employee ID not found"); return; }
    if (hasSyncedToday && isCurrentSyncMonth) {
      toast(`Already synced today (${syncedDate}). Come back tomorrow for new sync.`, { duration: 3000, icon: "ℹ️" });
      return;
    }
    if (!deviceUserId) { toast.error("Device User ID not found. Please contact HR."); return; }

    setIsSyncing(true);
    try {
      const token = localStorage.getItem("token");
      const syncDateRange = getMonthSyncDateRange(deviceSyncMonth);
      const deviceResponse = await fetch(
        `${process.env.REACT_APP_API_URL || "http://localhost:5000"}/api/v1/zkTime/attendance/user/${deviceUserId}?from=${syncDateRange.from}&to=${syncDateRange.deviceTo}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const deviceData = await deviceResponse.json();
      if (!deviceData.success) { toast.error("Failed to fetch device attendance"); setIsSyncing(false); return; }

      const deviceLogs = deviceData.data || [];
      const getCorrectedDate = (punchTimeStr, originalDateStr) => {
        const [hour] = punchTimeStr.split(":").map(Number);
        if (hour >= 0 && hour <= 8) {
          const [inputYear, inputMonth, inputDay] = originalDateStr.split("-").map(Number);
          const date = new Date(inputYear, inputMonth - 1, inputDay);
          date.setDate(date.getDate() - 1);
          return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
        }
        return originalDateStr;
      };

      const monthDeviceLogs = deviceLogs.filter((log) => {
        const fullDateTime = log.attendance_time;
        const deviceDate = log.punch_date_date;
        if (!fullDateTime || !deviceDate) return false;
        const [, punchTime] = fullDateTime.split(" ");
        const correctedDate = getCorrectedDate(punchTime, deviceDate);
        return correctedDate >= syncDateRange.from && correctedDate <= syncDateRange.to;
      });

      if (monthDeviceLogs.length === 0) { toast("No records for selected month", { icon: "ℹ️" }); setIsSyncing(false); return; }

      let savedCount = 0, skippedCount = 0;
      for (const log of monthDeviceLogs) {
        const fullDateTime = log.attendance_time;
        const deviceDate = log.punch_date_date;
        if (!fullDateTime) { skippedCount++; continue; }
        const [, punchTime] = fullDateTime.split(" ");
        let punchType = null;
        if (log.punch_label === 'check-in') punchType = 'IN';
        else if (log.punch_label === 'check-out') punchType = 'OUT';

        if (!punchType) { skippedCount++; continue; }
        const correctedDate = getCorrectedDate(punchTime, deviceDate);
        const requestBody = {
          employee_id: employeeId, email: user?.email, name: user?.name,
          device_info: "ZKTeco Device", is_device_sync: true, punch_type: punchType,
        };
        let endpoint;
        if (punchType === "IN") { requestBody.check_in_time = punchTime; requestBody.attendance_date = correctedDate; endpoint = endpoints.attendance.checkIn; }
        else if (punchType === "OUT") { requestBody.check_out_time = punchTime; requestBody.attendance_date = correctedDate; endpoint = endpoints.attendance.checkOut; }

        try {
          const res = await fetch(endpoint, {
            method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify(requestBody),
          });
          if (res.ok) savedCount++; else skippedCount++;
        } catch (err) { skippedCount++; }
      }

      if (savedCount > 0) {
        if (isCurrentSyncMonth) {
          const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
          setHasSyncedToday(true); setSyncedDate(today);
          localStorage.setItem(`zk_sync_${employeeId}`, JSON.stringify({ date: today, syncedAt: new Date().toISOString() }));
        }
        toast.success(`${savedCount} record(s) synced`);
      } else {
        toast(`No new records. ${skippedCount} skipped.`, { icon: "ℹ️" });
      }
      await fetchTodayAttendance();
      await fetchMonthlyAttendance();
    } catch (error) {
      toast.error("Sync failed: " + error.message);
    } finally { setIsSyncing(false); }
  };

  useEffect(() => {
    const employeeId = getEmployeeId();
    if (employeeId) {
      const savedSync = localStorage.getItem(`zk_sync_${employeeId}`);
      if (savedSync) {
        try {
          const syncData = JSON.parse(savedSync);
          const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(new Date());
          if (syncData.date === today) { setHasSyncedToday(true); setSyncedDate(syncData.date); setLastSyncTime(new Date(syncData.syncedAt)); }
          else { localStorage.removeItem(`zk_sync_${employeeId}`); setHasSyncedToday(false); setSyncedDate(null); }
        } catch (e) { console.error(e); }
      }
    }
  }, [user]);

  const fetchPendingCheckout = async () => {
    try {
      const token = localStorage.getItem("token");
      const employeeId = getEmployeeId();
      if (!employeeId) { setPendingCheckout(null); return; }
      const response = await fetch(`${endpoints.attendance.base}/pending-checkout?employee_id=${employeeId}`, {
        method: "GET", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) { setPendingCheckout(data.data); setIsOverlapWindow(isInOverlapWindow()); }
        else setPendingCheckout(null);
      } else setPendingCheckout(null);
    } catch (error) { setPendingCheckout(null); }
  };

  const fetchTodayAttendance = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const employeeId = getEmployeeId();
      if (!employeeId) { setLoading(false); return; }
      const response = await fetch(endpoints.attendance.today(employeeId), {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (data.success && data.data) {
        setAttendanceData(data.data);
        setIsCheckedIn(data.isCheckedIn || (data.data.check_in_time && !data.data.check_out_time));
      }
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const fetchMonthlyAttendance = async () => {
    try {
      const token = localStorage.getItem("token");
      const employeeId = getEmployeeId();
      if (!employeeId) return;
      const response = await fetch(endpoints.attendance.monthly(employeeId, selectedYear, selectedMonth), {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (data.success) {
        let records = data.data || [];
        const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
        const recordsByDate = {};
        records.forEach((record) => {
          if (record.attendance_date) {
            const dateNum = new Date(record.attendance_date).getDate();
            recordsByDate[dateNum] = record;
          }
        });
        const completeMonthData = [];
        for (let date = 1; date <= daysInMonth; date++) {
          const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
          const existingRecord = recordsByDate[date];
          if (existingRecord) completeMonthData.push(existingRecord);
          else completeMonthData.push({
            id: null, employee_id: employeeId, attendance_date: dateStr, check_in_time: null,
            check_out_time: null, status: "Absent", net_working_time_minutes: 0,
            total_breaks_taken: 0, total_break_duration_minutes: 0, late_by_minutes: null, overtime_minutes: 0, is_absent: true,
          });
        }
        setMonthlyAttendance(completeMonthData);
      }
    } catch (error) { console.error(error); }
  };

  const fetchActiveBreaks = async () => {
    try {
      const token = localStorage.getItem("token");
      const employeeId = getEmployeeId();
      if (!employeeId) return;
      const response = await fetch(endpoints.attendance.ongoingBreaks(employeeId), {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (data.success) {
        const receivedAt = Date.now();
        setActiveBreaks((data.data || []).map((breakItem) => ({ ...breakItem, _durationReceivedAt: receivedAt })));
      }
    } catch (error) { console.error(error); }
  };

  const fetchLeaveBalance = async () => {
    try {
      const token = localStorage.getItem("token");
      const employeeId = getEmployeeId();
      if (!employeeId) return;
      const response = await fetch(endpoints.leaves.employeeBalance(employeeId), {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (data.success) {
        // You can store this in state if you want to display it
      }
    } catch (error) { console.error(error); }
  };

  const handleCheckIn = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(endpoints.attendance.checkIn, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ employee_id: getEmployeeId(), email: user?.email, name: user?.name, device_info: "Web Browser" }),
      });
      const data = await response.json();
      if (data.success) { setIsCheckedIn(true); await fetchTodayAttendance(); await fetchPendingCheckout(); await fetchMonthlyAttendance(); }
      else toast.error(data.message || "Check-in failed");
    } catch (error) { toast.error("Failed to check in"); }
      if (data.success) {
        console.log("[SUCCESS] Check-in successful:", data);
        setIsCheckedIn(true);
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.CHECKED_IN);
        await fetchTodayAttendance();
        await fetchPendingCheckout();
        await fetchMonthlyAttendance();
      } else {
        console.error("[ERROR] Check-in failed:", data.message);
        if (
          data.data?.reason === "PENDING_CHECKOUT_EXISTS" &&
          data.data?.pendingRecord
        ) {
          setPendingCheckout(data.data.pendingRecord);
          setIsOverlapWindow(isInOverlapWindow());
        }
        toast.error(data.message || "Check-in failed");
      }
    } catch (error) {
      console.error("Check-in error:", error);
      toast.error("Failed to check in");
    }
  };

  const handleCheckOut = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(endpoints.attendance.checkOut, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ employee_id: getEmployeeId() }),
      });
      const data = await response.json();
      if (data.success) { toast.success("Checked out"); setIsCheckedIn(false); await fetchTodayAttendance(); await fetchPendingCheckout(); await fetchMonthlyAttendance(); }
      else toast.error(data.message || "Check-out failed");
    } catch (error) { toast.error("Failed to check out"); }
      if (data.success) {
        console.log("[SUCCESS] Check-out successful:", data);
        toast.success("Checked out successfully");
        setIsCheckedIn(false);
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.CHECKED_OUT);
        await fetchTodayAttendance();
        await fetchPendingCheckout();
        await fetchMonthlyAttendance();
      } else {
        console.error("[ERROR] Check-out failed:", data.message);
        toast.error(data.message || "Check-out failed");
      }
    } catch (error) {
      console.error("Check-out error:", error);
      toast.error("Failed to check out");
    }
  };

  const handleBreakStart = async (breakType) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(endpoints.attendance.breakStart, {
        method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ employee_id: getEmployeeId(), break_type: breakType, reason: `${breakType} break` }),
      });
      const data = await response.json();
      if (data.success) fetchActiveBreaks();
      else toast.error(data.message || "Failed to start break");
    } catch (error) { toast.error("Failed to start break"); }
      if (data.success) {
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.BREAK_STARTED);
        fetchActiveBreaks();
      } else {
        toast.error(data.message || "Failed to start break");
      }
    } catch (error) {
      console.error("Start break error:", error);
      toast.error("Failed to start break");
    }
  };

  const handleBreakEnd = async (breakId) => {
    try {
      const token = localStorage.getItem("token");
      const employeeId = getEmployeeId();
      const breakRecord = activeBreaks.find((b) => b.id === breakId);
      if (!breakRecord) { toast.error("Break not found"); return; }
      const durationSeconds = breakTimers[breakId] ?? getBreakElapsedSeconds(breakRecord);
      const duration = Math.max(0, Math.floor(durationSeconds / 60));
      const response = await fetch(endpoints.attendance.breakEnd, {
        method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ employee_id: employeeId, break_type: breakRecord.break_type, break_duration_minutes: duration }),
      });
      const data = await response.json();
      if (data.success) { fetchActiveBreaks(); fetchTodayAttendance(); }
      else toast.error(data.message || "Failed to end break");
    } catch (error) { toast.error("Failed to end break"); }
      if (data.success) {
        emitDesktopMonitorEvent(DESKTOP_MONITOR_EVENTS.BREAK_ENDED);
        fetchActiveBreaks();
        fetchTodayAttendance();
      } else {
        toast.error(data.message || "Failed to end break");
      }
    } catch (error) {
      console.error("End break error:", error);
      toast.error("Failed to end break");
    }
  };

  const getWorkingHours = () => {
    if (!attendanceData?.check_in_time) return "0h 0m";

    const [checkInHour, checkInMin] = attendanceData.check_in_time
      .split(":")
      .map(Number);
    const checkInTotalMinutes = checkInHour * 60 + checkInMin;

    let checkOutTotalMinutes = 0;

    if (attendanceData.check_out_time) {
      const [checkOutHour, checkOutMin] = attendanceData.check_out_time
        .split(":")
        .map(Number);
      checkOutTotalMinutes = checkOutHour * 60 + checkOutMin;
    } else {
      const now = getPakistanDate ? getPakistanDate() : new Date();
      checkOutTotalMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    }

    let grossMinutes = 0;
    const isNightShift = checkInTotalMinutes >= 21 * 60;

    if (isNightShift) {
      if (checkOutTotalMinutes >= checkInTotalMinutes) {
        grossMinutes = checkOutTotalMinutes - checkInTotalMinutes;
      } else {
        const minutesUntilMidnight = 24 * 60 - checkInTotalMinutes;
        const minutesAfterMidnight = checkOutTotalMinutes;
        grossMinutes = minutesUntilMidnight + minutesAfterMidnight;
      }
    } else if (checkOutTotalMinutes < checkInTotalMinutes) {
      const minutesUntilMidnight = 24 * 60 - checkInTotalMinutes;
      const minutesAfterMidnight = checkOutTotalMinutes;
      grossMinutes = minutesUntilMidnight + minutesAfterMidnight;
    } else {
      grossMinutes = checkOutTotalMinutes - checkInTotalMinutes;
    }

    const hours = Math.floor(grossMinutes / 60);
    const minutes = grossMinutes % 60;

    return `${hours}h ${minutes}m`;
  };

  const getStatusColor = () => {
    if (!attendanceData?.check_in_time) return "text-[#009336]";
    if (attendanceData?.check_out_time) return "text-[#009336]";
    return attendanceData?.status === "Present"
      ? "text-green-500"
      : attendanceData?.status === "Late"
        ? "text-orange-500"
        : "text-orange-500";
  };

  const getStatusText = () => {
    if (!attendanceData?.check_in_time) return "Not Checked In";
    if (attendanceData?.check_out_time) return "Checked Out";

    if (attendanceData?.check_in_time) {
      const [hour, min] = attendanceData.check_in_time.split(":").map(Number);
      const checkInMinutes = hour * 60 + min;
      const shiftStart = 21 * 60;
      const nineAM = 9 * 60;

      if (checkInMinutes >= nineAM && checkInMinutes < shiftStart) {
        return "Present";
      }
    }

    return attendanceData?.status || "Present";
  };

  const getWeeklyData = () => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const startOfWeek = new Date(today.setDate(diff));
    startOfWeek.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    const weekDays = {};
    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(date.getDate() + i);
      const dateStr = date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "numeric",
        day: "numeric",
      });
      weekDays[dateStr] = { hours: 0, status: "Absent", raw_minutes: 0 };
    }

    monthlyAttendance
      .filter((r) => {
        const recordDate = parseAttendanceDate(r.attendance_date);
        return recordDate >= startOfWeek && recordDate <= endOfWeek;
      })
      .forEach((record) => {
        const dateStr = parseAttendanceDate(
          record.attendance_date,
        ).toLocaleDateString("en-US", {
          weekday: "short",
          month: "numeric",
          day: "numeric",
        });
        let hours = record.net_working_time_minutes
          ? Math.floor(record.net_working_time_minutes / 60)
          : 0;
        let rawMinutes = record.net_working_time_minutes || 0;

        const recordDate = parseAttendanceDate(record.attendance_date);
        const isToday = recordDate.toDateString() === today.toDateString();
        if (isToday && record.check_in_time && !record.check_out_time) {
          const [checkInHour, checkInMin] = record.check_in_time
            .split(":")
            .map(Number);
          const checkInTotalMinutes = checkInHour * 60 + checkInMin;

          const now = new Date();
          const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();

          let grossMinutes = 0;
          const isNightShift = checkInTotalMinutes >= 21 * 60;

          if (isNightShift) {
            const minutesUntilMidnight = 24 * 60 - checkInTotalMinutes;
            const minutesAfterMidnight = currentTotalMinutes;
            grossMinutes = minutesUntilMidnight + minutesAfterMidnight;
          } else {
            const timeDifferenceMinutes =
              currentTotalMinutes - checkInTotalMinutes;
            if (timeDifferenceMinutes >= 0) {
              grossMinutes = timeDifferenceMinutes;
            } else {
              const minutesUntilMidnight = 24 * 60 - checkInTotalMinutes;
              const minutesAfterMidnight = currentTotalMinutes;
              grossMinutes = minutesUntilMidnight + minutesAfterMidnight;
            }
          }

          const breakMinutes = record.total_break_duration_minutes || 0;
          const netMinutes = Math.max(0, grossMinutes - breakMinutes);

          hours = Math.floor(netMinutes / 60);
          rawMinutes = netMinutes;
        }

        weekDays[dateStr] = {
          hours: hours,
          status: record.status === "ML" ? "Late" : record.status,
          raw_minutes: rawMinutes,
        };
      });

    return Object.entries(weekDays).map(([date, data]) => ({
      date: date,
      hours: data.hours,
      status: data.status,
      raw_minutes: data.raw_minutes,
    }));
  };

  const getMonthlyChartData = () => {
    const today = new Date();
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;

    const monthDays = {};
    for (let i = 1; i <= today.getDate(); i++) {
      const date = new Date(currentYear, today.getMonth(), i);
      const dateStr = date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      monthDays[dateStr] = { hours: 0, status: "Absent", raw_minutes: 0 };
    }

    monthlyAttendance
      .filter((r) => {
        const recordDate = new Date(r.attendance_date);
        return (
          recordDate.getFullYear() === currentYear &&
          recordDate.getMonth() === today.getMonth() &&
          recordDate.getDate() <= today.getDate()
        );
      })
      .forEach((record) => {
        const dateStr = parseAttendanceDate(
          record.attendance_date,
        ).toLocaleDateString("en-US", { month: "short", day: "numeric" });
        let hours = record.net_working_time_minutes
          ? Math.floor(record.net_working_time_minutes / 60)
          : 0;
        let rawMinutes = record.net_working_time_minutes || 0;

        const recordDate = parseAttendanceDate(record.attendance_date);
        const isToday = recordDate.toDateString() === today.toDateString();
        if (isToday && record.check_in_time && !record.check_out_time) {
          const [checkInHour, checkInMin] = record.check_in_time
            .split(":")
            .map(Number);
          const checkInTotalMinutes = checkInHour * 60 + checkInMin;

          const now = new Date();
          const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();

          let grossMinutes = 0;
          const isNightShift = checkInTotalMinutes >= 21 * 60;

          if (isNightShift) {
            const minutesUntilMidnight = 24 * 60 - checkInTotalMinutes;
            const minutesAfterMidnight = currentTotalMinutes;
            grossMinutes = minutesUntilMidnight + minutesAfterMidnight;
          } else {
            const timeDifferenceMinutes =
              currentTotalMinutes - checkInTotalMinutes;
            if (timeDifferenceMinutes >= 0) {
              grossMinutes = timeDifferenceMinutes;
            } else {
              const minutesUntilMidnight = 24 * 60 - checkInTotalMinutes;
              const minutesAfterMidnight = currentTotalMinutes;
              grossMinutes = minutesUntilMidnight + minutesAfterMidnight;
            }
          }

          const breakMinutes = record.total_break_duration_minutes || 0;
          const netMinutes = Math.max(0, grossMinutes - breakMinutes);

          hours = Math.floor(netMinutes / 60);
          rawMinutes = netMinutes;
        }

        monthDays[dateStr] = {
          hours: hours,
          status: record.status === "ML" ? "Late" : record.status,
          raw_minutes: rawMinutes,
        };
      });

    const chartData = Object.entries(monthDays).map(([date, data]) => ({
      date: date,
      hours: data.hours,
      status: data.status,
      total: data.raw_minutes,
      days_worked: data.hours > 0 ? 1 : 0,
    }));

    return chartData.length > 0
      ? chartData
      : [
        {
          date: "No Data",
          hours: 0,
          status: "N/A",
          total: 0,
          days_worked: 0,
        },
      ];
  };

  const getStatusDistribution = () => {
    const statusCount = monthlyAttendance.reduce((acc, record) => {
      acc[record.status] = (acc[record.status] || 0) + 1;
      return acc;
    }, {});

    const COLORS = {
      Present: "#10b981",
      Late: "#f59e0b",
      Absent: "#ef4444",
      Leave: "#8b5cf6",
    };

    return Object.entries(statusCount).map(([status, count]) => ({
      name: status,
      value: count,
      color: COLORS[status] || "#6b7280",
    }));
  };

  const getMonthlyStats = () => {
    if (monthlyAttendance.length === 0) return { totalHours: 0, totalMinutes: 0, workDays: 0, totalBreakMinutes: 0 };
    const totalMinutes = monthlyAttendance.reduce((sum, r) => sum + (r.net_working_time_minutes || 0), 0);
    const totalBreakMinutes = monthlyAttendance.reduce((sum, r) => sum + (r.total_break_duration_minutes || 0), 0);
    const workDays = monthlyAttendance.filter((r) => r.status === "Present" || r.status === "Late").length;
    return { totalHours: Math.floor(totalMinutes / 60), totalMinutes: totalMinutes % 60, workDays, totalBreakMinutes };
  };

  const getMonthlyData = () => {
    const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const recordsByDate = {};
    monthlyAttendance.forEach((record) => {
      const dateNum = parseAttendanceDate(record.attendance_date).getDate();
      recordsByDate[dateNum] = record;
    });
    const allDates = [];
    for (let date = 1; date <= daysInMonth; date++) {
      const record = recordsByDate[date];
      const dateObj = new Date(selectedYear, selectedMonth - 1, date);
      const dayOfWeek = dateObj.getDay();
      const dateString = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
      const calendarEntry = companyCalendar.find((entry) => entry.date === dateString);
      const isCompanyHoliday = calendarEntry?.type === "holiday";
      const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6) && calendarEntry?.type !== "working" && !record && !isCompanyHoliday;

      if (record) {
        allDates.push({
          date, hours: record.net_working_time_minutes ? Math.floor(record.net_working_time_minutes / 60) : 0,
          minutes: record.net_working_time_minutes ? record.net_working_time_minutes % 60 : 0,
          status: isCompanyHoliday ? "Paid Leave" : record.status === "ML" ? "Late" : record.status || "Absent",
          check_in_time: record.check_in_time, check_out_time: record.check_out_time,
          total_breaks_taken: record.total_breaks_taken || 0, total_break_duration_minutes: record.total_break_duration_minutes || 0,
          late_by_minutes: record.late_by_minutes, overtime_minutes: record.overtime_minutes || 0,
          id: record.id, is_absent: false, is_weekend: isWeekend, is_company_holiday: isCompanyHoliday,
          holiday_title: calendarEntry?.name || "", has_attendance: true,
        });
      } else {
        allDates.push({
          date, hours: 0, minutes: 0, status: isCompanyHoliday ? "Paid Leave" : "Absent",
          check_in_time: null, check_out_time: null, total_breaks_taken: 0, total_break_duration_minutes: 0,
          late_by_minutes: null, overtime_minutes: 0, id: null, is_absent: !isCompanyHoliday && !isWeekend,
          is_weekend: isWeekend, is_company_holiday: isCompanyHoliday, holiday_title: calendarEntry?.name || "", has_attendance: isCompanyHoliday,
        });
      }
    }
    return allDates.sort((a, b) => b.date - a.date);
  };

  const stats = getMonthlyStats();
  const monthData = getMonthlyData();
  const monthLabel = new Date(selectedYear, selectedMonth - 1).toLocaleDateString("en-US", { month: "long" });
  
  const stripDays = [...monthData].sort((a, b) => a.date - b.date).map((d) => {
    const dt = new Date(selectedYear, selectedMonth - 1, d.date);
    const isFuture = dt > new Date() && dt.toDateString() !== new Date().toDateString();
    const isToday = dt.toDateString() === new Date().toDateString();
    let tone = "mute";
    if (d.is_company_holiday) tone = "hol";
    else if (d.is_weekend) tone = "wk";
    else if (isFuture) tone = "future";
    else if (isToday && d.is_absent) tone = "pending";
    else if (d.is_absent || d.status === "Absent" || d.status === "Uninformed Absent") tone = "bad";
    else if (d.status === "Present") tone = "ok";
    else if (d.status === "Late") tone = "warn";
    else if (d.status === "Half Day") tone = "info";
    else if (d.status === "Paid Leave") tone = "hol";
    return { ...d, tone };
  });

  const elapsedWorkingDays = stripDays.filter((d) => !["hol", "wk", "future", "pending"].includes(d.tone)).length;
  const attendanceRate = elapsedWorkingDays > 0 ? Math.min(100, Math.round((stats.workDays / elapsedWorkingDays) * 100)) : 0;
  
  const pillFor = (record) => {
    if (record.is_company_holiday) return { cls: "hol", text: "Paid Leave" };
    if (record.is_weekend) return { cls: "wk", text: "Weekend" };
    switch (record.status) {
      case "Present": return { cls: "ok", text: "Present" };
      case "Late": return { cls: "warn", text: "Late" };
      case "Half Day": return { cls: "info", text: "Half Day" };
      case "Absent": return { cls: "bad", text: "Absent" };
      case "Uninformed Absent": return { cls: "bad", text: "Uninformed" };
      case "Paid Leave": return { cls: "hol", text: "Paid Leave" };
      default: return { cls: "mute", text: record.status };
    }
  };

  const filterOptions = [
    { key: "All Status", label: "All", count: monthlyAttendance.length },
    { key: "Present", label: "Present", count: monthlyAttendance.filter((r) => r.status === "Present").length },
    { key: "Late", label: "Late", count: monthlyAttendance.filter((r) => r.status === "Late").length },
    { key: "Absent", label: "Absent", count: monthlyAttendance.filter((r) => r.status === "Absent").length },
    { key: "Paid Leave", label: "Leave", count: monthlyAttendance.filter((r) => r.status === "Paid Leave").length },
  ];

  const statTiles = [
    { label: "Total Hours", value: `${stats.totalHours}h ${stats.totalMinutes}m`, Icon: Clock },
    { label: "Work Days", value: stats.workDays, Icon: CheckCircle },
    { label: "Breaks", value: `${Math.floor(stats.totalBreakMinutes / 60)}h ${stats.totalBreakMinutes % 60}m`, Icon: PauseCircle },
    { label: "Attendance Rate", value: `${attendanceRate}%`, Icon: Activity },
  ];

  const goPrevMonth = () => {
    if (selectedMonth === 1) { setSelectedMonth(12); setSelectedYear(selectedYear - 1); } 
    else { setSelectedMonth(selectedMonth - 1); }
  };
  const goNextMonth = () => {
    if (selectedMonth === 12) { setSelectedMonth(1); setSelectedYear(selectedYear + 1); } 
    else { setSelectedMonth(selectedMonth + 1); }
  };

  const syncBlockedForToday = hasSyncedToday && deviceSyncMonth === getPakistanMonthValue();

  return (
    <div className={`flex h-screen ${t.page}`}>
      <div className="flex-1 flex flex-col overflow-hidden">
        <DashboardHeader
          title="My Attendance Sheet"
          subtitle="View your monthly attendance records"
          role={role}
          currentTime={currentTime}
        />
        <RoleBasedNav role={role} />

        {/* DEVICE LINK BAR (Theme Toggle Removed) */}
        <div className={`border-b px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${t.card} rounded-none border-x-0 border-t-0`}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${deviceStatus?.connected ? "bg-emerald-500" : "bg-rose-500"}`} />
              <Wifi className={`w-4 h-4 ${t.muted}`} />
              <span className={`text-sm font-semibold ${t.text}`}>
                Device {deviceStatus?.connected ? "connected" : "offline"}
              </span>
            </div>
            {lastSyncTime && <span className={`text-xs px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 ${t.muted}`}>Last sync {lastSyncTime.toLocaleTimeString()}</span>}
            {hasSyncedToday && <span className="text-xs px-2 py-1 rounded-md bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Synced {syncedDate}</span>}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className={`flex items-center gap-2 text-sm ${t.muted}`}>
              Month
              <input type="month" value={deviceSyncMonth} max={getPakistanMonthValue()} onChange={(e) => setDeviceSyncMonth(e.target.value)} disabled={isSyncing} className={`px-2 py-1.5 rounded-lg border text-sm ${t.card}`} />
            </label>
            <button onClick={handleSyncWithDevice} disabled={isSyncing || syncBlockedForToday} className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${isSyncing || syncBlockedForToday ? "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600" : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"}`}>
              <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} /> {isSyncing ? "Syncing..." : "Sync Device"}
            </button>
          </div>
        </div>

        {/* MAIN CONTENT: BENTO GRID */}
        <main className={`flex-1 overflow-y-auto p-4 md:p-6 ${t.page}`}>
          <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-6 lg:grid-cols-12">
            
            {/* LEFT COLUMN */}
            <div className="flex flex-col gap-6 lg:col-span-4 xl:col-span-3">
              
              {/* HERO: Month Navigator */}
              <section className={`p-5 rounded-2xl border ${t.card}`}>
                <p className={`text-[11px] uppercase tracking-widest font-bold ${t.faint}`}>Attendance Records</p>
                <h2 className={`text-2xl font-bold mt-1 ${t.title}`}>{monthLabel} <span className="text-blue-500">{selectedYear}</span></h2>
                <div className={`flex items-center gap-1 p-1 rounded-xl mt-4 ${t.seg}`}>
                  <button onClick={goPrevMonth} className={`flex-1 text-center py-1.5 rounded-lg text-sm font-semibold ${t.text} hover:bg-white dark:hover:bg-slate-700`}>←</button>
                  <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))} className={`flex-1 text-center py-1.5 rounded-lg text-sm font-semibold bg-transparent outline-none cursor-pointer ${t.text}`}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => <option key={m} value={m}>{new Date(2026, m - 1).toLocaleDateString("en-US", { month: "short" })}</option>)}
                  </select>
                  <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} className={`flex-1 text-center py-1.5 rounded-lg text-sm font-semibold bg-transparent outline-none cursor-pointer ${t.text}`}>
                    {[2024, 2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
                  </select>
                  <button onClick={goNextMonth} className={`flex-1 text-center py-1.5 rounded-lg text-sm font-semibold ${t.text} hover:bg-white dark:hover:bg-slate-700`}>→</button>
                </div>
              </section>

              {/* ATTENDANCE RING */}
              <section className={`p-5 rounded-2xl border flex flex-col items-center justify-center text-center ${t.card}`}>
                <p className={`text-[11px] uppercase tracking-widest font-bold mb-4 ${t.faint}`}>Attendance Rate</p>
                <div className="relative">
                  <svg width="120" height="120" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" fill="none" strokeWidth="10" stroke={isDark ? "#1e293b" : "#e2e8f0"} />
                    <circle cx="60" cy="60" r="50" fill="none" strokeWidth="10" stroke="#3b82f6" strokeDasharray={314} strokeDashoffset={314 * (1 - attendanceRate / 100)} transform="rotate(-90 60 60)" strokeLinecap="round" />
                    <text x="60" y="65" textAnchor="middle" className={`text-xl font-bold ${t.title}`} fill="currentColor">{attendanceRate}%</text>
                  </svg>
                </div>
                <p className={`text-sm mt-4 ${t.muted}`}>{stats.workDays} of {elapsedWorkingDays} working days</p>
              </section>

              {/* HEATMAP STRIP */}
              <section className={`p-5 rounded-2xl border ${t.card}`}>
                <div className="flex items-center justify-between mb-4">
                  <p className={`text-[11px] uppercase tracking-widest font-bold ${t.faint}`}>Month at a glance</p>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {stripDays.map((d) => (
                    <div key={d.date} title={`${monthLabel} ${d.date}`} className={`aspect-square flex items-center justify-center rounded text-[10px] font-semibold cursor-default transition-transform hover:scale-105 
                      ${d.tone === "ok" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" :
                        d.tone === "warn" ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" :
                        d.tone === "bad" ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300" :
                        d.tone === "hol" ? "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300" :
                        d.tone === "wk" ? "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500" :
                        "bg-transparent border border-dashed border-slate-300 dark:border-slate-700 text-slate-400"}`}>
                      {d.date}
                    </div>
                  ))}
                </div>
              </section>

              {/* STATS GRID */}
              <section className="grid grid-cols-2 gap-3">
                {statTiles.map(({ label, value, Icon }) => (
                  <div key={label} className={`p-4 rounded-2xl border flex flex-col justify-between ${t.card}`}>
                    <div className="flex items-start justify-between">
                      <span className={`text-[10px] uppercase tracking-wider font-bold leading-tight ${t.faint}`}>{label}</span>
                      <Icon className="w-4 h-4 text-blue-500" />
                    </div>
                    <p className={`text-lg font-extrabold mt-3 ${t.title}`}>{value}</p>
                  </div>
                ))}
              </section>

            </div>

            {/* RIGHT COLUMN */}
            <div className="flex flex-col gap-6 lg:col-span-8 xl:col-span-9">
              
              {/* FILTERS */}
              <section className={`p-3 rounded-2xl border flex flex-wrap items-center gap-2 ${t.card}`}>
                <span className={`text-[11px] uppercase tracking-widest font-bold mr-2 ${t.faint}`}>Filter</span>
                {filterOptions.map((f) => (
                  <button key={f.key} onClick={() => setStatusFilter(f.key)} className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 ${statusFilter === f.key ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"}`}>
                    {f.label} <span className="opacity-60">{f.count}</span>
                  </button>
                ))}
              </section>

              {/* TABLE */}
              <section className={`rounded-2xl border overflow-hidden flex flex-col flex-1 min-h-[500px] ${t.card}`}>
                <div className={`px-5 py-4 flex items-center justify-between border-b ${t.topbar}`}>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400`}>
                      <Table className="w-4 h-4" />
                    </span>
                    <h2 className={`text-base font-bold ${t.title}`}>Detailed Attendance</h2>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 ${t.muted} hidden sm:inline-flex`}>{monthLabel} {selectedYear}</span>
                </div>

                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`text-[11px] uppercase tracking-wider font-bold border-b ${t.faint} bg-slate-50 dark:bg-slate-900/50`}>
                        <th className="px-5 py-3">Date</th>
                        <th className="px-5 py-3">Check In</th>
                        <th className="px-5 py-3">Check Out</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3">Hours</th>
                        <th className="px-5 py-3">Breaks</th>
                        <th className="px-5 py-3">Late</th>
                        <th className="px-5 py-3">OT</th>
                        <th className="px-5 py-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? "divide-slate-800" : "divide-slate-100"}`}>
                      {(() => {
                        let filteredRecords = monthData;
                        if (statusFilter !== "All Status") filteredRecords = monthData.filter((r) => r.status === statusFilter);
                        if (filteredRecords.length === 0) return (<tr><td colSpan="9" className={`text-center py-12 text-sm ${t.muted}`}>No records found</td></tr>);
                        
                        const startIndex = (currentPage - 1) * RECORDS_PER_PAGE;
                        const paginatedRecords = filteredRecords.slice(startIndex, startIndex + RECORDS_PER_PAGE);

                        return paginatedRecords.map((record) => {
                          const isWeekend = record.is_weekend;
                          const isCompanyHoliday = record.is_company_holiday;
                          const isNonWorking = isWeekend || isCompanyHoliday;
                          const pill = pillFor(record);

                          return (
                            <tr key={record.id || `date-${record.date}`} className={`text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50`}>
                              <td className={`px-5 py-3 font-semibold ${t.text}`}>
                                {new Date(selectedYear, selectedMonth - 1, record.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
                                {isCompanyHoliday && <span className="ml-2 text-[10px] bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300 px-1.5 py-0.5 rounded font-bold">{record.holiday_title || "Holiday"}</span>}
                                {isWeekend && !isCompanyHoliday && <span className="ml-2 text-[10px] bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 px-1.5 py-0.5 rounded font-bold">Weekend</span>}
                              </td>
                              <td className={`px-5 py-3 ${t.muted}`}>{isNonWorking ? "—" : !record.check_in_time ? <span className="text-rose-500 font-semibold">Missed</span> : record.check_in_time}</td>
                              <td className={`px-5 py-3 ${t.muted}`}>{isNonWorking ? "—" : !record.check_in_time ? <span className="text-rose-500 font-bold">—</span> : (record.check_out_time || "-")}</td>
                              <td className="px-5 py-3">
                                <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 w-max
                                  ${pill.cls === "ok" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" :
                                    pill.cls === "warn" ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" :
                                    pill.cls === "bad" ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300" :
                                    pill.cls === "hol" ? "bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-300" :
                                    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
                                  <span className="w-1.5 h-1.5 rounded-full bg-current" /> {pill.text}
                                </span>
                              </td>
                              <td className={`px-5 py-3 font-medium ${t.text}`}>{isNonWorking || record.is_absent ? "—" : `${record.hours}h ${record.minutes}m`}</td>
                              <td className={`px-5 py-3 ${t.muted}`}>{isNonWorking || record.is_absent ? "—" : `${record.total_breaks_taken || 0} (${record.total_break_duration_minutes || 0}m)`}</td>
                              <td className={`px-5 py-3 ${record.late_by_minutes ? "text-amber-500 font-semibold" : t.muted}`}>{isNonWorking || record.is_absent ? "—" : record.late_by_minutes ? `${record.late_by_minutes}m` : "-"}</td>
                              <td className="px-5 py-3">
                                {isNonWorking || record.is_absent ? "—" : record.overtime_minutes > 0 ? (
                                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                                    {Math.floor(record.overtime_minutes / 60)}h {record.overtime_minutes % 60}m
                                  </span>
                                ) : <span className={t.faint}>-</span>}
                              </td>
                              <td className="px-5 py-3 text-center">
                                {!isNonWorking && (
                                  <button onClick={() => {
                                    const dateStr = `${selectedYear}-${String(selectedMonth).padStart(2, "0")}-${String(record.date).padStart(2, "0")}`;
                                    setCorrectionRecord({ ...record, attendance_date: dateStr });
                                    setCorrectionModalOpen(true);
                                  }} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border transition-colors ${t.card} hover:border-blue-500 hover:text-blue-500`}>
                                    <Edit3 className="w-3 h-3" /> <span className="hidden sm:inline">Correct</span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
              </section>

            </div>
          </div>
        </main>
      </div>

      <AttendanceCorrectionModal
        isOpen={correctionModalOpen}
        onClose={() => { setCorrectionModalOpen(false); setCorrectionRecord(null); }}
        record={correctionRecord}
        onSubmitted={() => fetchMonthlyAttendance()}
      />
    </div>
  );
};

export default HRMyAttendance;
export const EmployeeAttendancePage = HRMyAttendance;