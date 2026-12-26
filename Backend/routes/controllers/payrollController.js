/**
 * Payroll Controller
 *
 * Handles payroll generation and management using existing tables:
 * - employee_onboarding (employee info)
 * - employee_salary (base salary)
 * - employee_allowances (allowances)
 * - employee_bank_accounts (bank info)
 * - Monthly_Attendance_Summary (view - attendance stats)
 * - employee_attendance (for detailed late count)
 * - employee_absent (absent records)
 * - payroll_records (stores generated payroll)
 *
 * Payroll Logic (from payroll_settings, defaults in parentheses):
 * - Daily rate = base_salary / salary_days_divisor (30)
 * - Late deduction: every lates_per_deduction_day lates = 1 day (3)
 * - Half days: every half_days_per_absent half days = 1 absent day (2)
 * - Absent deduction: absent_days * daily_rate
 * - Issue date: issue_day_of_month of the next month (5)
 * - FX fallback: default_fx_rate (280)
 * - Status: pending | processing | success | failed
 */

const pool = require("../../config/database");
const {
  ensureCompanyCalendarTable,
  getCompanyCalendarEntries,
  isWeekendDate,
} = require("../../utils/companyCalendar");
const { getPayrollSettings } = require("../../utils/payrollSettings");

// ──────────────────────────────────────────────
// HELPER: Ensure payroll_records table exists
// ──────────────────────────────────────────────
const ensurePayrollTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS payroll_records (
      id int(11) NOT NULL AUTO_INCREMENT,
      employee_id int(11) NOT NULL,
      month int(2) NOT NULL,
      year int(4) NOT NULL,
      pay_period_start date DEFAULT NULL,
      pay_period_end date DEFAULT NULL,
      days_in_month int(11) DEFAULT 30,
      issue_date date DEFAULT NULL,
      base_salary decimal(12,2) NOT NULL DEFAULT 0.00,
      daily_rate decimal(12,2) NOT NULL DEFAULT 0.00,
      total_allowances decimal(12,2) DEFAULT 0.00,
      working_days int(11) DEFAULT 30,
      present_days int(11) DEFAULT 0,
      absent_days int(11) DEFAULT 0,
      late_days int(11) DEFAULT 0,
      leave_days int(11) DEFAULT 0,
      half_days int(11) DEFAULT 0,
      paid_leave_days int(11) DEFAULT 0,
      late_deduction_days int(11) DEFAULT 0,
      absent_deduction decimal(12,2) DEFAULT 0.00,
      late_deduction decimal(12,2) DEFAULT 0.00,
      leave_deduction decimal(12,2) DEFAULT 0.00,
      total_deductions decimal(12,2) DEFAULT 0.00,
      gross_salary decimal(12,2) DEFAULT 0.00,
      bonus decimal(12,2) NOT NULL DEFAULT 0.00,
      adjustment decimal(12,2) NOT NULL DEFAULT 0.00,
      adjustment_reason text DEFAULT NULL,
      advance_deduction decimal(12,2) NOT NULL DEFAULT 0.00,
      net_salary decimal(12,2) DEFAULT 0.00,
      status enum('pending','processing','success','failed') DEFAULT 'pending',
      notes text DEFAULT NULL,
      generated_at timestamp NOT NULL DEFAULT current_timestamp(),
      updated_at timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
      PRIMARY KEY (id),
      UNIQUE KEY unique_employee_month (employee_id, month, year),
      KEY idx_month_year (month, year),
      KEY idx_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci
  `);

  // Ensure advance_deduction column exists (added for advance/loan integration)
  try {
    await pool.query(
      `ALTER TABLE payroll_records ADD COLUMN advance_deduction decimal(12,2) NOT NULL DEFAULT 0.00 AFTER adjustment_reason`,
    );
  } catch (e) {
    // Column already exists — ignore ER_DUP_FIELDNAME
    if (!e.message.includes("Duplicate column")) throw e;
  }
};

// Helper: Get days in a given month (handles leap years)
const getDaysInMonth = (year, month) => {
  return new Date(year, month, 0).getDate(); // month is 1-12
};

// Count weekdays (Mon–Fri) in a day range — matches absence generation rules
const countWeekdays = (year, month, fromDay, toDay) => {
  let count = 0;
  for (let day = fromDay; day <= toDay; day++) {
    const date = new Date(Date.UTC(year, month - 1, day));
    const dow = date.getUTCDay();
    if (dow !== 0 && dow !== 6) count++;
  }
  return count;
};

// Working days for an employee in a pay period (weekdays after join date)
const getEmployeeWorkingDays = (year, month, lastDay, joinDate) => {
  let startDay = 1;
  if (joinDate) {
    const [jy, jm, jd] = String(joinDate).split("-").map(Number);
    if (jy > year || (jy === year && jm > month)) return 0;
    if (jy === year && jm === month) startDay = jd;
  }
  if (startDay > lastDay) return 0;
  return countWeekdays(year, month, startDay, lastDay);
};

// Helper: Calculate pay period and expected issue date
// Pay period = 1st to last day of the salary month
// Issue date = issue_day_of_month of the NEXT month (default 5)
const getPayPeriod = (year, month, issueDayOfMonth = 5) => {
  const dim = getDaysInMonth(year, month);
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = `${year}-${String(month).padStart(2, "0")}-${String(dim).padStart(2, "0")}`;

  let issueYear = year;
  let issueMonth = month + 1;
  if (issueMonth > 12) {
    issueMonth = 1;
    issueYear = year + 1;
  }
  const issueDay = Math.min(28, Math.max(1, parseInt(issueDayOfMonth, 10) || 5));
  const issueDate = `${issueYear}-${String(issueMonth).padStart(2, "0")}-${String(issueDay).padStart(2, "0")}`;

  return { start, end, daysInMonth: dim, issueDate };
};

// ──────────────────────────────────────────────
// GET /payroll/:year/:month
// Fetch payroll records for a specific month
// ──────────────────────────────────────────────
const getMonthlyPayroll = async (req, res) => {
  try {
    const { year, month } = req.params;
    const yearNum = parseInt(year);
    const monthNum = parseInt(month);

    if (
      !year ||
      !month ||
      isNaN(yearNum) ||
      isNaN(monthNum) ||
      monthNum < 1 ||
      monthNum > 12 ||
      yearNum < 2000
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Valid year and month are required" });
    }

    await ensurePayrollTable();

    // Get payroll records joined with employee info, bank details, and leave balances
    const [records] = await pool.query(
      `
      SELECT 
        pr.*,
        eo.name AS employee_name,
        eo.employee_id AS employee_code,
        eo.department,
        eo.designation,
        eo.email,
        eo.profile_photo,
        ba.account_number,
        ba.account_title_name,
        ba.bank_name,
        ba.account_type,
        COALESCE(el.casual_leaves_used, 0) AS casual_leaves_used,
        COALESCE(el.casual_leaves_total, 8) AS casual_leaves_total,
        COALESCE(el.sick_leaves_used, 0) AS sick_leaves_used,
        COALESCE(el.sick_leaves_total, 8) AS sick_leaves_total,
        COALESCE(el.annual_leaves_used, 0) AS annual_leaves_used,
        COALESCE(el.annual_leaves_total, 12) AS annual_leaves_total
      FROM payroll_records pr
      JOIN employee_onboarding eo ON eo.id = pr.employee_id
      LEFT JOIN employee_bank_accounts ba ON ba.employee_id = eo.id AND ba.is_primary = 1
      LEFT JOIN employee_leaves el ON el.employee_id = eo.id
      WHERE pr.year = ? AND pr.month = ?
      ORDER BY eo.name ASC
    `,
      [yearNum, monthNum],
    );

    // Calculate summary stats
    const totalPayroll = records.reduce(
      (sum, r) => sum + parseFloat(r.net_salary || 0),
      0,
    );
    const totalDeductions = records.reduce(
      (sum, r) => sum + parseFloat(r.total_deductions || 0),
      0,
    );
    const totalGross = records.reduce(
      (sum, r) => sum + parseFloat(r.gross_salary || 0),
      0,
    );
    const successCount = records.filter((r) => r.status === "success").length;
    const pendingCount = records.filter((r) => r.status === "pending").length;
    const processingCount = records.filter(
      (r) => r.status === "processing",
    ).length;
    const failedCount = records.filter((r) => r.status === "failed").length;

    return res.status(200).json({
      success: true,
      message: `Payroll data for ${month}/${year}`,
      data: {
        records: records.map((r) => ({
          ...r,
          base_salary: parseFloat(r.base_salary),
          daily_rate: parseFloat(r.daily_rate),
          total_allowances: parseFloat(r.total_allowances),
          absent_deduction: parseFloat(r.absent_deduction),
          late_deduction: parseFloat(r.late_deduction),
          leave_deduction: parseFloat(r.leave_deduction),
          advance_deduction: parseFloat(r.advance_deduction || 0),
          total_deductions: parseFloat(r.total_deductions),
          gross_salary: parseFloat(r.gross_salary),
          net_salary: parseFloat(r.net_salary),
        })),
        summary: {
          total_employees: records.length,
          total_payroll: totalPayroll,
          total_deductions: totalDeductions,
          total_gross: totalGross,
          success_count: successCount,
          pending_count: pendingCount,
          processing_count: processingCount,
          failed_count: failedCount,
          average_salary:
            records.length > 0 ? totalPayroll / records.length : 0,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching monthly payroll:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payroll data",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────────
// POST /payroll/generate
// Generate payroll for all active employees for a given month/year
// Uses existing tables — no duplicate data
// ──────────────────────────────────────────────
const generatePayroll = async (req, res) => {
  try {
    const { month, year } = req.body;

    if (!month || !year) {
      return res
        .status(400)
        .json({ success: false, message: "Month and year are required" });
    }

    const monthNum = parseInt(month);
    const yearNum = parseInt(year);
    const payrollSettings = await getPayrollSettings();
    const salaryDays = payrollSettings.salary_days_divisor;
    const latesPerDeduction = payrollSettings.lates_per_deduction_day;
    const halfDaysPerAbsent = payrollSettings.half_days_per_absent;

    // Check if this is current month
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const isCurrentMonth = yearNum === currentYear && monthNum === currentMonth;
    const todayDate = now.getDate();

    // For current month, use yesterday's date as cutoff
    let cutoffDate = null;
    let totalDaysConsidered = 0;
    let proRateFactor = 1;

    if (isCurrentMonth) {
      cutoffDate = todayDate - 1;
      if (cutoffDate <= 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot generate payroll for ${monthNum}/${yearNum} on ${todayDate}th because no completed days in this month yet.`,
        });
      }
      const totalDaysInMonth = new Date(yearNum, monthNum, 0).getDate();
      totalDaysConsidered = cutoffDate;
      proRateFactor = cutoffDate / salaryDays;
      console.log(
        `📅 Current month detected: Generating payroll for ${monthNum}/${yearNum}`,
      );
      console.log(`   - Today's date: ${todayDate}`);
      console.log(`   - Cutoff date (yesterday): ${cutoffDate}`);
      console.log(`   - Pro-rate factor: ${proRateFactor} (${cutoffDate}/${salaryDays})`);
    }

    await ensurePayrollTable();
    await ensureCompanyCalendarTable();
    const monthStart = `${yearNum}-${String(monthNum).padStart(2, "0")}-01`;
    const monthEnd = `${yearNum}-${String(monthNum).padStart(2, "0")}-${String(
      isCurrentMonth ? cutoffDate : getDaysInMonth(yearNum, monthNum),
    ).padStart(2, "0")}`;
    const companyCalendarEntries = await getCompanyCalendarEntries(
      monthStart,
      monthEnd,
    );
    const calendarTypes = new Map(
      companyCalendarEntries.map((entry) => [entry.date, entry.type]),
    );

    // 1. Get all active employees
    const [employees] = await pool.query(`
      SELECT 
        eo.id,
        eo.employee_id AS employee_code,
        eo.name,
        eo.department,
        eo.email,
        DATE_FORMAT(eo.join_date, '%Y-%m-%d') AS join_date,
        COALESCE(es.base_salary, 0) AS base_salary,
        COALESCE(
          (SELECT SUM(ea.allowance_amount * ea.exchange_rate) FROM employee_allowances ea WHERE ea.employee_id = eo.id),
          0
        ) AS total_allowances
      FROM employee_onboarding eo
      LEFT JOIN employee_salary es ON es.employee_id = eo.id
      WHERE eo.status = 'Active'
      ORDER BY eo.name ASC
    `);

    if (employees.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "No active employees found" });
    }

    const [paidHolidayAttendanceRows] = await pool.query(
      `SELECT ea.employee_id,
              DATE_FORMAT(ea.attendance_date, '%Y-%m-%d') AS calendar_date
       FROM employee_attendance ea
       INNER JOIN company_calendar cc
         ON cc.calendar_date = ea.attendance_date
        AND cc.day_type = 'holiday'
       WHERE ea.attendance_date BETWEEN ? AND ?
         AND ea.status = 'Paid Leave'`,
      [monthStart, monthEnd],
    );
    const paidHolidayDatesByEmployee = new Map();
    paidHolidayAttendanceRows.forEach((row) => {
      if (!paidHolidayDatesByEmployee.has(row.employee_id)) {
        paidHolidayDatesByEmployee.set(row.employee_id, new Set());
      }
      paidHolidayDatesByEmployee.get(row.employee_id).add(row.calendar_date);
    });

    // 2. Get attendance summary with cutoff date for current month
    let attendanceSummary;
    if (isCurrentMonth && cutoffDate) {
      [attendanceSummary] = await pool.query(
        `
    SELECT 
      employee_id,
      SUM(CASE WHEN status = 'Present' AND DAY(attendance_date) <= ? THEN 1 ELSE 0 END) AS present_days,
      SUM(CASE WHEN status = 'Absent' AND DAY(attendance_date) <= ? THEN 1 ELSE 0 END) AS absent_days,
      SUM(CASE WHEN status = 'Late' AND DAY(attendance_date) <= ? THEN 1 ELSE 0 END) AS late_days,
      SUM(CASE WHEN status IN ('Leave', 'Paid Leave') AND DAY(attendance_date) <= ? THEN 1 ELSE 0 END) AS leave_days,
      SUM(CASE WHEN status = 'Half Day' AND DAY(attendance_date) <= ? THEN 1 ELSE 0 END) AS half_days
    FROM employee_attendance
    WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
      AND DAY(attendance_date) <= ?
    GROUP BY employee_id
  `,
        [
          cutoffDate,
          cutoffDate,
          cutoffDate,
          cutoffDate,
          cutoffDate,
          yearNum,
          monthNum,
          cutoffDate,
        ],
      );
    } else {
      // For previous months, query employee_attendance directly instead of using view
      [attendanceSummary] = await pool.query(
        `
    SELECT 
      employee_id,
      SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) AS present_days,
      SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) AS absent_days,
      SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) AS late_days,
      SUM(CASE WHEN status IN ('Leave', 'Paid Leave') THEN 1 ELSE 0 END) AS leave_days,
      SUM(CASE WHEN status = 'Half Day' THEN 1 ELSE 0 END) AS half_days
    FROM employee_attendance
    WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
    GROUP BY employee_id
  `,
        [yearNum, monthNum],
      );
    }

    const attendanceMap = {};
    attendanceSummary.forEach((a) => {
      attendanceMap[a.employee_id] = a;
    });

    // 3. Get paid leave counts from attendance
    let detailedAttendance;
    if (isCurrentMonth && cutoffDate) {
      [detailedAttendance] = await pool.query(
        `
        SELECT 
          employee_id,
          SUM(CASE WHEN status = 'Paid Leave' AND DAY(attendance_date) <= ? THEN 1 ELSE 0 END) AS paid_leave_days
        FROM employee_attendance
        WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
          AND DAY(attendance_date) <= ?
        GROUP BY employee_id
      `,
        [cutoffDate, yearNum, monthNum, cutoffDate],
      );
    } else {
      [detailedAttendance] = await pool.query(
        `
        SELECT 
          employee_id,
          SUM(CASE WHEN status = 'Paid Leave' THEN 1 ELSE 0 END) AS paid_leave_days
        FROM employee_attendance
        WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
        GROUP BY employee_id
      `,
        [yearNum, monthNum],
      );
    }

    const detailedMap = {};
    detailedAttendance.forEach((d) => {
      detailedMap[d.employee_id] = d;
    });

    // 3b. Get approved leaves from employee_absent
    let approvedLeaves;
    if (isCurrentMonth && cutoffDate) {
      [approvedLeaves] = await pool.query(
        `
        SELECT 
          employee_id,
          COUNT(*) AS paid_absent_days,
          SUM(CASE WHEN (ea.reason_type IN ('Leave', 'Medical', 'Sick', 'Paid Leave') OR ea.is_approved = 1) AND DAY(ea.absent_date) <= ? THEN 1 ELSE 0 END) AS approved_leave_days
        FROM employee_absent ea
        LEFT JOIN company_calendar cc ON cc.calendar_date = ea.absent_date
        WHERE YEAR(ea.absent_date) = ? AND MONTH(ea.absent_date) = ?
          AND DAY(ea.absent_date) <= ?
          AND (cc.calendar_date IS NULL OR cc.day_type = 'working')
          AND (
            ea.reason_type IN ('Leave', 'Medical', 'Sick', 'Paid Leave')
            OR ea.leave_type_key IS NOT NULL
            OR ea.is_approved = 1
          )
        GROUP BY ea.employee_id
      `,
        [cutoffDate, yearNum, monthNum, cutoffDate],
      );
    } else {
      [approvedLeaves] = await pool.query(
        `
        SELECT 
          employee_id,
          COUNT(*) AS paid_absent_days,
          SUM(CASE WHEN ea.reason_type IN ('Leave', 'Medical', 'Sick', 'Paid Leave') OR ea.is_approved = 1 THEN 1 ELSE 0 END) AS approved_leave_days
        FROM employee_absent ea
        LEFT JOIN company_calendar cc ON cc.calendar_date = ea.absent_date
        WHERE YEAR(ea.absent_date) = ? AND MONTH(ea.absent_date) = ?
          AND (cc.calendar_date IS NULL OR cc.day_type = 'working')
          AND (
            ea.reason_type IN ('Leave', 'Medical', 'Sick', 'Paid Leave')
            OR ea.leave_type_key IS NOT NULL
            OR ea.is_approved = 1
          )
        GROUP BY ea.employee_id
      `,
        [yearNum, monthNum],
      );
    }

    const approvedLeaveMap = {};
    approvedLeaves.forEach((l) => {
      approvedLeaveMap[l.employee_id] = l;
    });

    const [categorizedPaidLeaves] = await pool.query(
      `
      SELECT employee_id,
        SUM(CASE WHEN leave_type_key = 'casual' THEN 1 ELSE 0 END) AS casual_leave_days,
        SUM(CASE WHEN leave_type_key = 'sick' THEN 1 ELSE 0 END) AS sick_leave_days,
        SUM(CASE WHEN leave_type_key = 'annual' THEN 1 ELSE 0 END) AS annual_leave_days
      FROM (
        SELECT ea.employee_id, DATE(ea.absent_date) AS leave_date, ea.leave_type_key
        FROM employee_absent ea
        LEFT JOIN company_calendar cc ON cc.calendar_date = ea.absent_date
        WHERE ea.absent_date BETWEEN ? AND ?
          AND ea.leave_type_key IN ('casual', 'sick', 'annual')
          AND (ea.reason_type IN ('Leave', 'Medical', 'Sick', 'Paid Leave') OR ea.is_approved = 1)
          AND (cc.calendar_date IS NULL OR cc.day_type = 'working')

        UNION

        SELECT ea.employee_id, DATE(ea.attendance_date) AS leave_date,
          CASE
            WHEN LOWER(COALESCE(ea.remarks, '')) LIKE '%(casual)%' THEN 'casual'
            WHEN LOWER(COALESCE(ea.remarks, '')) LIKE '%(sick)%' THEN 'sick'
            WHEN LOWER(COALESCE(ea.remarks, '')) LIKE '%(annual)%' THEN 'annual'
          END AS leave_type_key
        FROM employee_attendance ea
        WHERE ea.attendance_date BETWEEN ? AND ?
          AND ea.status = 'Paid Leave'
          AND (
            LOWER(COALESCE(ea.remarks, '')) LIKE '%(casual)%'
            OR LOWER(COALESCE(ea.remarks, '')) LIKE '%(sick)%'
            OR LOWER(COALESCE(ea.remarks, '')) LIKE '%(annual)%'
          )
      ) typed_paid_leaves
      GROUP BY employee_id
    `,
      [monthStart, monthEnd, monthStart, monthEnd],
    );
    const categorizedPaidLeaveMap = {};
    categorizedPaidLeaves.forEach((leave) => {
      categorizedPaidLeaveMap[leave.employee_id] = leave;
    });

    // 3c. Count absent dates from attendance and absence records without
    // double-counting days represented in both tables.
    let totalAbsents;
    if (isCurrentMonth && cutoffDate) {
      [totalAbsents] = await pool.query(
        `
        SELECT 
          employee_id,
          absent_date
        FROM (
          SELECT ea.employee_id, DATE_FORMAT(ea.attendance_date, '%Y-%m-%d') AS absent_date
          FROM employee_attendance ea
          LEFT JOIN company_calendar cc ON cc.calendar_date = ea.attendance_date
          WHERE YEAR(ea.attendance_date) = ? AND MONTH(ea.attendance_date) = ?
            AND DAY(ea.attendance_date) <= ?
            AND ea.status IN ('Absent', 'Uninformed Absent')
            AND (cc.day_type = 'working' OR (cc.calendar_date IS NULL AND WEEKDAY(ea.attendance_date) < 5))
          UNION
          SELECT ea.employee_id, DATE_FORMAT(ea.absent_date, '%Y-%m-%d') AS absent_date
          FROM employee_absent ea
          LEFT JOIN company_calendar cc ON cc.calendar_date = ea.absent_date
          WHERE YEAR(ea.absent_date) = ? AND MONTH(ea.absent_date) = ?
            AND DAY(ea.absent_date) <= ?
            AND COALESCE(ea.is_approved, 0) = 0
            AND COALESCE(ea.reason_type, '') NOT IN ('Leave', 'Medical', 'Sick', 'Paid Leave')
            AND ea.leave_type_key IS NULL
            AND (cc.day_type = 'working' OR (cc.calendar_date IS NULL AND WEEKDAY(ea.absent_date) < 5))
        ) AS absent_dates
      `,
        [yearNum, monthNum, cutoffDate, yearNum, monthNum, cutoffDate],
      );
    } else {
      [totalAbsents] = await pool.query(
        `
        SELECT 
          employee_id,
          absent_date
        FROM (
          SELECT ea.employee_id, DATE_FORMAT(ea.attendance_date, '%Y-%m-%d') AS absent_date
          FROM employee_attendance ea
          LEFT JOIN company_calendar cc ON cc.calendar_date = ea.attendance_date
          WHERE YEAR(ea.attendance_date) = ? AND MONTH(ea.attendance_date) = ?
            AND ea.status IN ('Absent', 'Uninformed Absent')
            AND (cc.day_type = 'working' OR (cc.calendar_date IS NULL AND WEEKDAY(ea.attendance_date) < 5))
          UNION
          SELECT ea.employee_id, DATE_FORMAT(ea.absent_date, '%Y-%m-%d') AS absent_date
          FROM employee_absent ea
          LEFT JOIN company_calendar cc ON cc.calendar_date = ea.absent_date
          WHERE YEAR(ea.absent_date) = ? AND MONTH(ea.absent_date) = ?
            AND COALESCE(ea.is_approved, 0) = 0
            AND COALESCE(ea.reason_type, '') NOT IN ('Leave', 'Medical', 'Sick', 'Paid Leave')
            AND ea.leave_type_key IS NULL
            AND (cc.day_type = 'working' OR (cc.calendar_date IS NULL AND WEEKDAY(ea.absent_date) < 5))
        ) AS absent_dates
      `,
        [yearNum, monthNum, yearNum, monthNum],
      );
    }

    let recordedAttendanceDates;
    if (isCurrentMonth && cutoffDate) {
      [recordedAttendanceDates] = await pool.query(
        `
        SELECT employee_id, DATE_FORMAT(attendance_date, '%Y-%m-%d') AS attendance_date
        FROM employee_attendance
        WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
          AND DAY(attendance_date) <= ?
          AND (check_in_time IS NOT NULL OR status IN ('Leave', 'Paid Leave'))
      `,
        [yearNum, monthNum, cutoffDate],
      );
    } else {
      [recordedAttendanceDates] = await pool.query(
        `
        SELECT employee_id, DATE_FORMAT(attendance_date, '%Y-%m-%d') AS attendance_date
        FROM employee_attendance
        WHERE YEAR(attendance_date) = ? AND MONTH(attendance_date) = ?
          AND (check_in_time IS NOT NULL OR status IN ('Leave', 'Paid Leave'))
      `,
        [yearNum, monthNum],
      );
    }

    const totalAbsentMap = {};
    const absentDateMap = {};
    totalAbsents.forEach((a) => {
      if (!absentDateMap[a.employee_id]) {
        absentDateMap[a.employee_id] = new Set();
      }
      absentDateMap[a.employee_id].add(a.absent_date);
    });

    const attendanceDateMap = {};
    recordedAttendanceDates.forEach((a) => {
      if (!attendanceDateMap[a.employee_id]) {
        attendanceDateMap[a.employee_id] = new Set();
      }
      attendanceDateMap[a.employee_id].add(a.attendance_date);
    });

    // Match the company schedule: weekdays by default, with calendar overrides.
    const absenceCutoffDay =
      isCurrentMonth && cutoffDate
        ? cutoffDate
        : new Date(yearNum, monthNum, 0).getDate();
    for (const emp of employees) {
      const joinDate = emp.join_date;
      if (!joinDate) continue;

      const absentDates = absentDateMap[emp.id] || new Set();
      const attendanceDates = attendanceDateMap[emp.id] || new Set();
      for (let day = 1; day <= absenceCutoffDay; day++) {
        const dateString = `${yearNum}-${String(monthNum).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const calendarType = calendarTypes.get(dateString);
        if (
          calendarType === "holiday" ||
          (calendarType !== "working" && isWeekendDate(dateString))
        ) {
          continue;
        }
        if (
          dateString >= joinDate &&
          !attendanceDates.has(dateString) &&
          !absentDates.has(dateString)
        ) {
          absentDates.add(dateString);
        }
      }

      totalAbsentMap[emp.id] = absentDates.size;
    }

    // 3d. Get advance installments
    let advanceInstallmentMap = {};
    try {
      const [advInstallments] = await pool.query(
        `
        SELECT ai.employee_id, SUM(ai.amount) AS total_advance_deduction,
               GROUP_CONCAT(CONCAT(ea.type, ':', ai.amount, ':aid', ai.advance_id) SEPARATOR ', ') AS advance_details
        FROM advance_installments ai
        JOIN employee_advances ea ON ea.id = ai.advance_id AND ea.status IN ('active', 'completed')
        WHERE ai.year = ? AND ai.month = ? AND ai.status IN ('pending', 'deducted')
        GROUP BY ai.employee_id
      `,
        [yearNum, monthNum],
      );
      advInstallments.forEach((a) => {
        advanceInstallmentMap[a.employee_id] = a;
      });
    } catch (e) {
      console.log("Note: advance_installments not available yet:", e.message);
    }

    // 4. Calculate pay period
    const payPeriod = getPayPeriod(
      yearNum,
      monthNum,
      payrollSettings.issue_day_of_month,
    );
    const daysInMonth = payPeriod.daysInMonth;

    // 5. Generate payroll for each employee
    const payrollRecords = [];
    const errors = [];

    for (const emp of employees) {
      try {
        const fullBaseSalary = parseFloat(emp.base_salary) || 0;
        const fullTotalAllowances = parseFloat(emp.total_allowances) || 0;

        // Pro-rate for partial month
        let baseSalary = fullBaseSalary;
        let totalAllowances = fullTotalAllowances;
        let dailyRate = fullBaseSalary / salaryDays;

        if (isCurrentMonth && cutoffDate && cutoffDate < salaryDays) {
          baseSalary = fullBaseSalary * (cutoffDate / salaryDays);
          totalAllowances = fullTotalAllowances * (cutoffDate / salaryDays);
        }

        const attendance = attendanceMap[emp.id] || {};
        const detailed = detailedMap[emp.id] || {};
        const approvedLeave = approvedLeaveMap[emp.id] || {};
        const categorizedPaidLeave = categorizedPaidLeaveMap[emp.id] || {};
        const companyHolidayDays = emp.join_date
          ? companyCalendarEntries.filter(
              (entry) =>
                entry.type === "holiday" &&
                entry.date >= String(emp.join_date).slice(0, 10),
            ).length
          : 0;
        const companyHolidayAttendanceDays =
          paidHolidayDatesByEmployee.get(emp.id)?.size || 0;

        // Get attendance data
        const presentDays = parseInt(attendance.present_days) || 0;
        const lateDays = parseInt(attendance.late_days) || 0;
        const rawAbsentDays = parseInt(totalAbsentMap[emp.id]) || 0;
        const halfDays = parseInt(attendance.half_days) || 0;
        const paidLeaveDaysFromAttendance =
          parseInt(detailed.paid_leave_days) || 0;

        // half_days_per_absent half days = 1 absent day
        const halfDaysToAbsent = Math.floor(halfDays / halfDaysPerAbsent);
        const remainingHalfDays = halfDays % halfDaysPerAbsent;

        // Total absent days = raw absent days + half days converted to absent
        const totalAbsentDays = rawAbsentDays + halfDaysToAbsent;

        // Paid leave days from employee_absent
        const markedPaidDays = parseInt(approvedLeave.approved_leave_days) || 0;
        const casualFromAbsent =
          parseInt(categorizedPaidLeave.casual_leave_days) || 0;
        const sickFromAbsent =
          parseInt(categorizedPaidLeave.sick_leave_days) || 0;
        const annualFromAbsent =
          parseInt(categorizedPaidLeave.annual_leave_days) || 0;

        // Paid leave is recorded separately; it must not erase missed check-in workdays.
        const attendancePaidLeaveDays = Math.max(
          0,
          paidLeaveDaysFromAttendance - companyHolidayAttendanceDays,
        );
        const employeePaidLeaveDays = Math.max(
          markedPaidDays,
          attendancePaidLeaveDays,
        );
        const totalPaidLeaveDays = employeePaidLeaveDays + companyHolidayDays;
        const unpaidAbsentDays = rawAbsentDays;

        // Leave type breakdown
        const casualLeaveDays = casualFromAbsent;
        const sickLeaveDays = sickFromAbsent;
        const annualLeaveDays = annualFromAbsent;

        const lateDeductionDays = Math.floor(lateDays / latesPerDeduction);

        // Calculate deductions
        const absentDeduction = (unpaidAbsentDays + halfDaysToAbsent) * dailyRate;
        const lateDeduction = lateDeductionDays * dailyRate;
        const totalDeductions = absentDeduction + lateDeduction;

        const grossSalary = baseSalary + totalAllowances;
        const advanceInfo = advanceInstallmentMap[emp.id] || {};
        const advanceDeduction =
          parseFloat(advanceInfo.total_advance_deduction) || 0;

        const bonus = 0;
        const adjustment = 0;
        const netSalary =
          grossSalary + bonus + adjustment - totalDeductions - advanceDeduction;

        // Generate notes with half day info
        let noteParts = [];
        if (isCurrentMonth) {
          noteParts.push(
            `⚠️ PARTIAL MONTH: Data until ${cutoffDate}/${monthNum}/${yearNum} (${Math.round((cutoffDate / salaryDays) * 100)}% of salary)`,
          );
        }
        if (halfDaysToAbsent > 0) {
          noteParts.push(
            `${halfDays} half day(s) = ${halfDaysToAbsent} absent day(s) deducted${remainingHalfDays > 0 ? ` (${remainingHalfDays} half day remaining)` : ""}`,
          );
        }
        if (totalPaidLeaveDays > 0) {
          const leaveBreakdown = [
            casualLeaveDays > 0 ? `${casualLeaveDays} casual` : null,
            sickLeaveDays > 0 ? `${sickLeaveDays} sick` : null,
            annualLeaveDays > 0 ? `${annualLeaveDays} annual` : null,
          ].filter(Boolean);
          noteParts.push(
            `Paid leaves: ${totalPaidLeaveDays}${leaveBreakdown.length > 0 ? ` (${leaveBreakdown.join(", ")})` : ""}`,
          );
        } else if (totalAbsentDays > 0) {
          noteParts.push(`Unpaid absences: ${unpaidAbsentDays}`);
        }
        if (advanceDeduction > 0) {
          noteParts.push(
            `Advance/loan deduction: Rs.${advanceDeduction.toLocaleString()}`,
          );
        }

        const periodLastDay =
          isCurrentMonth && cutoffDate ? cutoffDate : daysInMonth;
        const workingDays = getEmployeeWorkingDays(
          yearNum,
          monthNum,
          periodLastDay,
          emp.join_date,
        );

        payrollRecords.push({
          employee_id: emp.id,
          month: monthNum,
          year: yearNum,
          pay_period_start: payPeriod.start,
          pay_period_end: isCurrentMonth
            ? `${yearNum}-${String(monthNum).padStart(2, "0")}-${String(cutoffDate).padStart(2, "0")}`
            : payPeriod.end,
          days_in_month: daysInMonth,
          issue_date: payPeriod.issueDate,
          base_salary: baseSalary,
          daily_rate: dailyRate,
          total_allowances: totalAllowances,
          working_days: workingDays,
          present_days: presentDays,
          absent_days: unpaidAbsentDays,
          late_days: lateDays,
          leave_days: employeePaidLeaveDays,
          half_days: halfDays,
          paid_leave_days: totalPaidLeaveDays,
          late_deduction_days: lateDeductionDays,
          absent_deduction: absentDeduction,
          late_deduction: lateDeduction,
          leave_deduction: 0,
          total_deductions: totalDeductions,
          gross_salary: grossSalary,
          bonus: bonus,
          adjustment: adjustment,
          adjustment_reason: null,
          advance_deduction: advanceDeduction,
          net_salary: netSalary,
          status: "pending",
          notes: noteParts.filter(Boolean).join(" | ") || null,
        });
      } catch (empError) {
        errors.push({
          employee_id: emp.id,
          name: emp.name,
          error: empError.message,
        });
      }
    }

    if (errors.length > 0 || payrollRecords.length !== employees.length) {
      console.error("Payroll calculation failed; saved payroll was not changed:", errors);
      return res.status(500).json({
        success: false,
        message: "Payroll calculation failed. Existing payroll records were left unchanged.",
        errors,
      });
    }

    // Replace the selected month atomically so a failed insert cannot erase saved payroll.
    const connection = await pool.getConnection();
    let insertedCount = 0;
    try {
      await connection.beginTransaction();

      const [deductedInsts] = await connection.query(
        `SELECT ai.id, ai.advance_id, ai.amount
         FROM advance_installments ai
         WHERE ai.year = ? AND ai.month = ? AND ai.status = 'deducted'`,
        [yearNum, monthNum],
      );

      for (const inst of deductedInsts) {
        await connection.query(
          `UPDATE employee_advances 
           SET total_repaid = total_repaid - ?, 
               remaining_balance = remaining_balance + ?,
               status = CASE WHEN status = 'completed' THEN 'active' ELSE status END
           WHERE id = ?`,
          [inst.amount, inst.amount, inst.advance_id],
        );
      }

      await connection.query(
        `UPDATE advance_installments
         SET status = 'pending', payroll_record_id = NULL, deducted_at = NULL
         WHERE year = ? AND month = ? AND status = 'deducted'`,
        [yearNum, monthNum],
      );

      await connection.query(
        `DELETE FROM payroll_records WHERE month = ? AND year = ?`,
        [monthNum, yearNum],
      );

      for (const record of payrollRecords) {
        const [result] = await connection.query(
          `INSERT INTO payroll_records 
            (employee_id, month, year, pay_period_start, pay_period_end, days_in_month, issue_date,
             base_salary, daily_rate, total_allowances,
             working_days, present_days, absent_days, late_days, leave_days,
             half_days, paid_leave_days, late_deduction_days,
             absent_deduction, late_deduction, leave_deduction, total_deductions,
             gross_salary, bonus, adjustment, adjustment_reason, advance_deduction, net_salary, status, notes)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            record.employee_id,
            record.month,
            record.year,
            record.pay_period_start,
            record.pay_period_end,
            record.days_in_month,
            record.issue_date,
            record.base_salary,
            record.daily_rate,
            record.total_allowances,
            record.working_days,
            record.present_days,
            record.absent_days,
            record.late_days,
            record.leave_days,
            record.half_days,
            record.paid_leave_days,
            record.late_deduction_days,
            record.absent_deduction,
            record.late_deduction,
            record.leave_deduction,
            record.total_deductions,
            record.gross_salary,
            record.bonus,
            record.adjustment,
            record.adjustment_reason,
            record.advance_deduction,
            record.net_salary,
            record.status,
            record.notes,
          ],
        );

        if (result.affectedRows !== 1) {
          throw new Error(`Payroll record was not inserted for employee ${record.employee_id}`);
        }
        insertedCount++;
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      console.error("Failed to replace payroll records; transaction rolled back:", error);
      return res.status(500).json({
        success: false,
        message: `Payroll generation failed while saving records. Existing payroll was preserved. ${error.message}`,
      });
    } finally {
      connection.release();
    }

    // 8. Mark advance installments as deducted
    try {
      const [payrollIds] = await pool.query(
        `SELECT id, employee_id FROM payroll_records WHERE month = ? AND year = ?`,
        [monthNum, yearNum],
      );
      const payrollIdMap = {};
      payrollIds.forEach((p) => {
        payrollIdMap[p.employee_id] = p.id;
      });

      const [pendingInsts] = await pool.query(
        `SELECT ai.id, ai.advance_id, ai.employee_id, ai.amount
         FROM advance_installments ai
         JOIN employee_advances ea ON ea.id = ai.advance_id AND ea.status = 'active'
         WHERE ai.year = ? AND ai.month = ? AND ai.status = 'pending'`,
        [yearNum, monthNum],
      );

      for (const inst of pendingInsts) {
        const prId = payrollIdMap[inst.employee_id] || null;
        await pool.query(
          `UPDATE advance_installments SET status = 'deducted', payroll_record_id = ?, deducted_at = NOW() WHERE id = ?`,
          [prId, inst.id],
        );

        await pool.query(
          `UPDATE employee_advances 
           SET total_repaid = total_repaid + ?, 
               remaining_balance = remaining_balance - ?,
               status = CASE WHEN remaining_balance - ? <= 0 THEN 'completed' ELSE status END
           WHERE id = ?`,
          [inst.amount, inst.amount, inst.amount, inst.advance_id],
        );
      }
    } catch (advError) {
      console.log(
        "Note: Could not update advance installments:",
        advError.message,
      );
    }

    return res.status(200).json({
      success: true,
      message: `Payroll generated for ${monthNum}/${yearNum}${isCurrentMonth ? ` (partial - up to ${cutoffDate}/${monthNum}/${yearNum})` : ""}`,
      data: {
        total_employees: employees.length,
        processed: insertedCount,
        errors: errors,
        month: monthNum,
        year: yearNum,
        is_partial: isCurrentMonth,
        cutoff_day: cutoffDate,
        pro_rate_factor: isCurrentMonth ? cutoffDate / salaryDays : 1,
      },
    });
  } catch (error) {
    console.error("Error generating payroll:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to generate payroll",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────────
// PUT /payroll/:id/status
// Update a single payroll record's status
// ──────────────────────────────────────────────
const updatePayrollStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ["pending", "processing", "success", "failed"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const [result] = await pool.query(
      "UPDATE payroll_records SET status = ? WHERE id = ?",
      [status, id],
    );

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Payroll record not found" });
    }

    return res.status(200).json({
      success: true,
      message: `Payroll status updated to ${status}`,
      data: { id: parseInt(id), status },
    });
  } catch (error) {
    console.error("Error updating payroll status:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update status",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────────
// PUT /payroll/bulk-status
// Update status for multiple payroll records
// ──────────────────────────────────────────────
const bulkUpdateStatus = async (req, res) => {
  try {
    const { ids, status } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "ids array is required" });
    }

    const validStatuses = ["pending", "processing", "success", "failed"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
      });
    }

    const [result] = await pool.query(
      "UPDATE payroll_records SET status = ? WHERE id IN (?)",
      [status, ids],
    );

    return res.status(200).json({
      success: true,
      message: `Updated ${result.affectedRows} records to ${status}`,
      data: { updated: result.affectedRows, status },
    });
  } catch (error) {
    console.error("Error in bulk update:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to bulk update status",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────────
// GET /payroll/:id/payslip
// Get detailed payslip for single employee record
// ──────────────────────────────────────────────
const getPayslip = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `
      SELECT 
        pr.*,
        eo.name AS employee_name,
        eo.employee_id AS employee_code,
        eo.department,
        eo.designation,
        eo.email,
        eo.phone,
        eo.cnic,
        eo.join_date,
        eo.profile_photo,
        ba.account_number,
        ba.account_title_name,
        ba.bank_name,
        ba.account_type
      FROM payroll_records pr
      JOIN employee_onboarding eo ON eo.id = pr.employee_id
      LEFT JOIN employee_bank_accounts ba ON ba.employee_id = eo.id AND ba.is_primary = 1
      WHERE pr.id = ?
    `,
      [id],
    );

    if (rows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Payroll record not found" });
    }

    const record = rows[0];

    // Get individual allowances for this employee
    const [allowances] = await pool.query(
      `
      SELECT allowance_name, allowance_amount, currency, exchange_rate
      FROM employee_allowances
      WHERE employee_id = ?
    `,
      [record.employee_id],
    );

    return res.status(200).json({
      success: true,
      data: {
        ...record,
        base_salary: parseFloat(record.base_salary),
        daily_rate: parseFloat(record.daily_rate),
        total_allowances: parseFloat(record.total_allowances),
        absent_deduction: parseFloat(record.absent_deduction),
        late_deduction: parseFloat(record.late_deduction),
        leave_deduction: parseFloat(record.leave_deduction),
        advance_deduction: parseFloat(record.advance_deduction || 0),
        total_deductions: parseFloat(record.total_deductions),
        gross_salary: parseFloat(record.gross_salary),
        bonus: parseFloat(record.bonus || 0),
        adjustment: parseFloat(record.adjustment || 0),
        net_salary: parseFloat(record.net_salary),
        allowances: allowances.map((a) => ({
          name: a.allowance_name,
          amount: parseFloat(a.allowance_amount),
          currency: a.currency,
          exchange_rate: parseFloat(a.exchange_rate),
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching payslip:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payslip",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────────
// GET /payroll/my-payroll — Employee views own payroll
// ──────────────────────────────────────────────
const getMyPayroll = async (req, res) => {
  try {
    // req.user comes from JWT: { userId, employeeId (numeric FK to employee_onboarding.id), email, name, role }
    const onboardingId = req.user?.employeeId;
    if (!onboardingId) {
      return res
        .status(401)
        .json({ success: false, message: "Employee ID not found in token" });
    }

    // employeeId in JWT is user_as_employees.employee_id which maps to employee_onboarding.id
    const [empRows] = await pool.query(
      "SELECT id, name, employee_id, department, designation, email, phone, cnic, join_date, profile_photo FROM employee_onboarding WHERE id = ? LIMIT 1",
      [onboardingId],
    );
    if (empRows.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Employee record not found" });
    }
    const emp = empRows[0];

    // Get all payroll records for this employee, newest first
    const [records] = await pool.query(
      `
      SELECT 
        pr.*,
        el.casual_leaves_used, el.casual_leaves_total,
        el.sick_leaves_used, el.sick_leaves_total,
        el.annual_leaves_used, el.annual_leaves_total
      FROM payroll_records pr
      LEFT JOIN employee_leaves el ON el.employee_id = pr.employee_id
      WHERE pr.employee_id = ?
      ORDER BY pr.year DESC, pr.month DESC
    `,
      [emp.id],
    );

    // Get bank info
    const [bankRows] = await pool.query(
      "SELECT account_number, account_title_name, bank_name, account_type FROM employee_bank_accounts WHERE employee_id = ? AND is_primary = 1 LIMIT 1",
      [emp.id],
    );

    return res.status(200).json({
      success: true,
      data: {
        employee: {
          ...emp,
          bank: bankRows[0] || null,
        },
        records: records.map((r) => ({
          ...r,
          base_salary: parseFloat(r.base_salary),
          daily_rate: parseFloat(r.daily_rate),
          total_allowances: parseFloat(r.total_allowances),
          absent_deduction: parseFloat(r.absent_deduction),
          late_deduction: parseFloat(r.late_deduction),
          leave_deduction: parseFloat(r.leave_deduction),
          advance_deduction: parseFloat(r.advance_deduction || 0),
          total_deductions: parseFloat(r.total_deductions),
          gross_salary: parseFloat(r.gross_salary),
          bonus: parseFloat(r.bonus || 0),
          adjustment: parseFloat(r.adjustment || 0),
          net_salary: parseFloat(r.net_salary),
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching employee payroll:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payroll",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────────
// GET /payroll/my-payslip/:id — Employee views own payslip detail
// ──────────────────────────────────────────────
const getMyPayslip = async (req, res) => {
  try {
    const { id } = req.params;
    const onboardingId = req.user?.employeeId;
    console.log(
      "📋 [getMyPayslip] payslip id:",
      id,
      "onboardingId from JWT:",
      onboardingId,
      typeof onboardingId,
    );
    if (!onboardingId) {
      return res
        .status(401)
        .json({ success: false, message: "Employee ID not found in token" });
    }

    // Query payslip directly with ownership check (no separate employee lookup needed)
    const [rows] = await pool.query(
      `
      SELECT 
        pr.*,
        eo.name AS employee_name,
        eo.employee_id AS employee_code,
        eo.department,
        eo.designation,
        eo.email,
        eo.phone,
        eo.cnic,
        eo.join_date,
        eo.profile_photo,
        ba.account_number,
        ba.account_title_name,
        ba.bank_name,
        ba.account_type,
        el.casual_leaves_used, el.casual_leaves_total,
        el.sick_leaves_used, el.sick_leaves_total,
        el.annual_leaves_used, el.annual_leaves_total
      FROM payroll_records pr
      JOIN employee_onboarding eo ON eo.id = pr.employee_id
      LEFT JOIN employee_bank_accounts ba ON ba.employee_id = eo.id AND ba.is_primary = 1
      LEFT JOIN employee_leaves el ON el.employee_id = eo.id
      WHERE pr.id = ? AND pr.employee_id = ?
    `,
      [id, onboardingId],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payslip not found or access denied",
      });
    }

    const record = rows[0];

    const [allowances] = await pool.query(
      "SELECT allowance_name, allowance_amount, currency, exchange_rate FROM employee_allowances WHERE employee_id = ?",
      [record.employee_id],
    );

    return res.status(200).json({
      success: true,
      data: {
        ...record,
        base_salary: parseFloat(record.base_salary),
        daily_rate: parseFloat(record.daily_rate),
        total_allowances: parseFloat(record.total_allowances),
        absent_deduction: parseFloat(record.absent_deduction),
        late_deduction: parseFloat(record.late_deduction),
        leave_deduction: parseFloat(record.leave_deduction),
        advance_deduction: parseFloat(record.advance_deduction || 0),
        total_deductions: parseFloat(record.total_deductions),
        gross_salary: parseFloat(record.gross_salary),
        bonus: parseFloat(record.bonus || 0),
        adjustment: parseFloat(record.adjustment || 0),
        net_salary: parseFloat(record.net_salary),
        allowances: allowances.map((a) => ({
          name: a.allowance_name,
          amount: parseFloat(a.allowance_amount),
          currency: a.currency,
          exchange_rate: parseFloat(a.exchange_rate),
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching employee payslip:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payslip",
      error: error.message,
    });
  }
};

// ──────────────────────────────────────────────
// PUT /payroll/:id/edit
// Edit bonus, adjustment, and adjustment_reason for a payroll record
const editPayrollRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      bonus,
      adjustment,
      adjustment_reason,
      bonus_reason,
      net_sales,
      commission_percentage,
      commission_amount_usd,
      commission_amount_pkr,
      dollar_conversion_rate,
      month,
      year
    } = req.body;

    // Get current record
    const [existing] = await pool.query(
      "SELECT gross_salary, total_deductions, advance_deduction FROM payroll_records WHERE id = ?",
      [id],
    );

    if (existing.length === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Payroll record not found" });
    }

    const grossSalary = parseFloat(existing[0].gross_salary);
    const totalDeductions = parseFloat(existing[0].total_deductions);
    const advanceDeduction = parseFloat(existing[0].advance_deduction) || 0;

    // Parse values
    const bonusVal = parseFloat(bonus) || 0;
    const adjustmentVal = parseFloat(adjustment) || 0;
    const bonusReasonVal = bonus_reason || null;
    const adjustmentReasonVal = adjustment_reason || null;

    // Sales commission fields
    const netSalesVal = parseFloat(net_sales) || 0;
    const commissionPercentVal = parseFloat(commission_percentage) || 0;
    const commissionUSDVal = parseFloat(commission_amount_usd) || 0;
    const commissionPKRVal = parseFloat(commission_amount_pkr) || 0;
    const payrollSettings = await getPayrollSettings();
    const dollarRateVal =
      parseFloat(dollar_conversion_rate) || payrollSettings.default_fx_rate;

    // Calculate net salary: gross + bonus + adjustment + commission - deductions - advance
    const newNetSalary =
      grossSalary +
      bonusVal +
      adjustmentVal +
      commissionPKRVal -
      totalDeductions -
      advanceDeduction;

    // ✅ Build update query dynamically with all fields
    const fields = [];
    const values = [];

    // Always update bonus and adjustment
    fields.push('bonus = ?');
    values.push(bonusVal);

    fields.push('adjustment = ?');
    values.push(adjustmentVal);

    fields.push('net_salary = ?');
    values.push(newNetSalary);

    // Optional fields
    if (bonus_reason !== undefined) {
      fields.push('bonus_reason = ?');
      values.push(bonusReasonVal);
    }

    if (adjustment_reason !== undefined) {
      fields.push('adjustment_reason = ?');
      values.push(adjustmentReasonVal);
    }

    // ✅ Sales commission fields - ONLY if provided
    if (net_sales !== undefined) {
      fields.push('net_sales = ?');
      values.push(netSalesVal);
    }

    if (commission_percentage !== undefined) {
      fields.push('commission_percentage = ?');
      values.push(commissionPercentVal);
    }

    if (commission_amount_usd !== undefined) {
      fields.push('commission_amount_usd = ?');
      values.push(commissionUSDVal);
    }

    if (commission_amount_pkr !== undefined) {
      fields.push('commission_amount_pkr = ?');
      values.push(commissionPKRVal);
    }

    if (dollar_conversion_rate !== undefined) {
      fields.push('dollar_conversion_rate = ?');
      values.push(dollarRateVal);
    }

    // Add id at the end
    values.push(id);

    const query = `UPDATE payroll_records SET ${fields.join(', ')} WHERE id = ?`;

    console.log('📝 [editPayrollRecord] Query:', query);
    console.log('📝 [editPayrollRecord] Values:', values);
    console.log('📝 [editPayrollRecord] New Net Salary:', newNetSalary);

    const [result] = await pool.query(query, values);

    if (result.affectedRows === 0) {
      return res
        .status(404)
        .json({ success: false, message: "Payroll record not found" });
    }

    // ✅ Fetch updated record to return
    const [updated] = await pool.query(
      `SELECT 
        pr.*,
        eo.name AS employee_name,
        eo.employee_id AS employee_code,
        eo.department
       FROM payroll_records pr
       JOIN employee_onboarding eo ON eo.id = pr.employee_id
       WHERE pr.id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      message: "Payroll record updated successfully",
      data: {
        id: parseInt(id),
        bonus: bonusVal,
        bonus_reason: bonusReasonVal,
        adjustment: adjustmentVal,
        adjustment_reason: adjustmentReasonVal,
        net_sales: netSalesVal,
        commission_percentage: commissionPercentVal,
        commission_amount_usd: commissionUSDVal,
        commission_amount_pkr: commissionPKRVal,
        dollar_conversion_rate: dollarRateVal,
        net_salary: newNetSalary,
        employee_name: updated[0]?.employee_name,
        department: updated[0]?.department,
      },
    });
  } catch (error) {
    console.error("Error editing payroll record:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to edit payroll record",
      error: error.message,
    });
  }
};

module.exports = {
  getMonthlyPayroll,
  generatePayroll,
  updatePayrollStatus,
  bulkUpdateStatus,
  getPayslip,
  editPayrollRecord,
  getMyPayroll,
  getMyPayslip,
};
