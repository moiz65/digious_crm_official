const pool = require("../../config/database");
const {
  ensureAttendanceSettingsTable,
  getAttendancePolicy,
  invalidateAttendancePolicyCache,
  parseWeeklyOffDays,
  toPublicSettings,
  parseTimeToMinutes,
} = require("../../utils/attendancePolicy");
const {
  ensureCompanySettingsTable,
  getCompanySettings,
  invalidateCompanySettingsCache,
  normalizeAllowedEmailDomains,
} = require("../../utils/companySettings");
const {
  ensureOrgStructureTables,
  listDepartments,
  listDesignations,
  listSubDepartments,
} = require("../../utils/orgStructure");
const {
  ensureZkDevicesTable,
  getActiveZkDevice,
  invalidateZkDeviceCache,
  rowToDevice,
} = require("../../utils/zkDeviceSettings");
const {
  ensureLeavePolicyTable,
  getLeavePolicy,
  invalidateLeavePolicyCache,
} = require("../../utils/leavePolicy");
const {
  ensurePayrollSettingsTable,
  getPayrollSettings,
  invalidatePayrollSettingsCache,
} = require("../../utils/payrollSettings");
const {
  connectToDevice,
  resetDeviceConnection,
} = require("./zkTimeController");
const { hasModule } = require("../../middleware/permissions");

const requireAdmin = async (req, res, next) => {
  const role = String(req.user?.role || "")
    .trim()
    .toLowerCase();
  const allowed =
    role === "admin" ||
    role === "super_admin" ||
    role === "superadmin" ||
    role.includes("super admin");

  if (!allowed && !(await hasModule(req.user, "settings", req.method).catch(() => false))) {
    return res.status(403).json({
      success: false,
      message: "Only Super Admin can manage system settings",
    });
  }
  return next();
};

const normalizeTimeInput = (value, fieldName) => {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} is required (HH:MM)`);
  }
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    throw new Error(`${fieldName} must be HH:MM`);
  }
  const hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error(`${fieldName} must be a valid time`);
  }
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`;
};

exports.requireAdmin = requireAdmin;

exports.getAttendanceSettings = async (req, res) => {
  try {
    const policy = await getAttendancePolicy();
    return res.json({
      success: true,
      data: toPublicSettings(policy),
    });
  } catch (error) {
    console.error("getAttendanceSettings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load attendance settings",
    });
  }
};

exports.updateAttendanceSettings = async (req, res) => {
  try {
    await ensureAttendanceSettingsTable();

    const {
      shift_start,
      shift_end,
      late_grace_minutes,
      half_day_start,
      half_day_end,
      day_window_start,
      expected_working_minutes,
      weekly_off_days,
    } = req.body || {};

    const shiftStart = normalizeTimeInput(shift_start, "shift_start");
    const shiftEnd = normalizeTimeInput(shift_end, "shift_end");
    const halfDayStart = normalizeTimeInput(half_day_start, "half_day_start");
    const halfDayEnd = normalizeTimeInput(half_day_end, "half_day_end");
    const dayWindowStart = normalizeTimeInput(
      day_window_start,
      "day_window_start",
    );

    const grace = parseInt(late_grace_minutes, 10);
    if (Number.isNaN(grace) || grace < 0 || grace > 180) {
      return res.status(400).json({
        success: false,
        message: "late_grace_minutes must be 0–180",
      });
    }

    const expectedMinutes = parseInt(expected_working_minutes, 10);
    if (
      Number.isNaN(expectedMinutes) ||
      expectedMinutes < 60 ||
      expectedMinutes > 16 * 60
    ) {
      return res.status(400).json({
        success: false,
        message: "expected_working_minutes must be between 60 and 960",
      });
    }

    const offs = parseWeeklyOffDays(weekly_off_days);
    if (offs.length === 0) {
      return res.status(400).json({
        success: false,
        message: "weekly_off_days must include at least one weekday (0=Sun … 6=Sat)",
      });
    }

    if (parseTimeToMinutes(halfDayEnd) >= parseTimeToMinutes(dayWindowStart)) {
      return res.status(400).json({
        success: false,
        message: "half_day_end must be before day_window_start (invalid gap window)",
      });
    }

    await pool.query(
      `INSERT INTO attendance_settings (
         id, shift_start, shift_end, late_grace_minutes,
         half_day_start, half_day_end, day_window_start,
         expected_working_minutes, weekly_off_days
       ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         shift_start = VALUES(shift_start),
         shift_end = VALUES(shift_end),
         late_grace_minutes = VALUES(late_grace_minutes),
         half_day_start = VALUES(half_day_start),
         half_day_end = VALUES(half_day_end),
         day_window_start = VALUES(day_window_start),
         expected_working_minutes = VALUES(expected_working_minutes),
         weekly_off_days = VALUES(weekly_off_days)`,
      [
        shiftStart,
        shiftEnd,
        grace,
        halfDayStart,
        halfDayEnd,
        dayWindowStart,
        expectedMinutes,
        offs.join(","),
      ],
    );

    // Keep Company_Rules WORKING_HOURS display row in sync when present
    try {
      await pool.query(
        `UPDATE Company_Rules
         SET start_time = ?, end_time = ?, total_hours = ?,
             description = ?, updated_at = NOW()
         WHERE rule_type = 'WORKING_HOURS' AND is_active = 1`,
        [
          shiftStart,
          shiftEnd,
          Math.round(expectedMinutes / 60),
          `Office working hours from ${shiftStart.slice(0, 5)} to ${shiftEnd.slice(0, 5)} (late grace ${grace} min)`,
        ],
      );
    } catch (syncError) {
      console.warn(
        "Company_Rules WORKING_HOURS sync skipped:",
        syncError.message,
      );
    }

    invalidateAttendancePolicyCache();
    const policy = await getAttendancePolicy();

    return res.json({
      success: true,
      message: "Attendance settings updated",
      data: toPublicSettings(policy),
    });
  } catch (error) {
    console.error("updateAttendanceSettings:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update attendance settings",
    });
  }
};

exports.getCompanySettings = async (req, res) => {
  try {
    const data = await getCompanySettings();
    return res.json({ success: true, data });
  } catch (error) {
    console.error("getCompanySettings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load company settings",
    });
  }
};

exports.getPublicCompanySettings = async (req, res) => {
  try {
    const data = await getCompanySettings();
    return res.json({
      success: true,
      data: {
        company_name: data.company_name,
        allowed_email_domains: data.allowed_email_domains,
      },
    });
  } catch (error) {
    console.error("getPublicCompanySettings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load company settings",
    });
  }
};

exports.updateCompanySettings = async (req, res) => {
  try {
    await ensureCompanySettingsTable();
    const body = req.body || {};

    const companyName = String(body.company_name || "").trim();
    if (!companyName || companyName.length > 200) {
      return res.status(400).json({
        success: false,
        message: "company_name is required (max 200 chars)",
      });
    }

    const timezone = String(body.timezone || "Asia/Karachi").trim();
    if (!timezone || timezone.length > 64) {
      return res.status(400).json({
        success: false,
        message: "timezone is required",
      });
    }

    const str = (value, max) => {
      if (value == null) return null;
      const text = String(value).trim();
      if (!text) return null;
      return text.slice(0, max);
    };

    const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
    const current = await getCompanySettings();

    const payload = {
      company_name: companyName,
      legal_name: str(body.legal_name, 200) || companyName,
      phone: str(body.phone, 50),
      email: str(body.email, 150),
      website: str(body.website, 200),
      address: str(body.address, 1000),
      timezone,
      currency: str(body.currency, 10) || "PKR",
      fiscal_year_start: str(body.fiscal_year_start, 20) || "January",
      logo_path: str(body.logo_path, 500),
      bank_name: str(body.bank_name, 100),
      bank_account_title: str(body.bank_account_title, 150),
      bank_account_number: str(body.bank_account_number, 64),
      bank_iban: str(body.bank_iban, 64),
      ntn: has("ntn") ? str(body.ntn, 50) : current.ntn || null,
      allowed_email_domains: has("allowed_email_domains")
        ? normalizeAllowedEmailDomains(body.allowed_email_domains)
        : current.allowed_email_domains,
    };

    await pool.query(
      `INSERT INTO company_settings (
         id, company_name, legal_name, phone, email, website, address,
         timezone, currency, fiscal_year_start, logo_path,
         bank_name, bank_account_title, bank_account_number, bank_iban,
         ntn, allowed_email_domains
       ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         company_name = VALUES(company_name),
         legal_name = VALUES(legal_name),
         phone = VALUES(phone),
         email = VALUES(email),
         website = VALUES(website),
         address = VALUES(address),
         timezone = VALUES(timezone),
         currency = VALUES(currency),
         fiscal_year_start = VALUES(fiscal_year_start),
         logo_path = VALUES(logo_path),
         bank_name = VALUES(bank_name),
         bank_account_title = VALUES(bank_account_title),
         bank_account_number = VALUES(bank_account_number),
         bank_iban = VALUES(bank_iban),
         ntn = VALUES(ntn),
         allowed_email_domains = VALUES(allowed_email_domains)`,
      [
        payload.company_name,
        payload.legal_name,
        payload.phone,
        payload.email,
        payload.website,
        payload.address,
        payload.timezone,
        payload.currency,
        payload.fiscal_year_start,
        payload.logo_path,
        payload.bank_name,
        payload.bank_account_title,
        payload.bank_account_number,
        payload.bank_iban,
        payload.ntn,
        payload.allowed_email_domains,
      ],
    );

    invalidateCompanySettingsCache();
    const data = await getCompanySettings();

    return res.json({
      success: true,
      message: "Company settings updated",
      data,
    });
  } catch (error) {
    console.error("updateCompanySettings:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update company settings",
    });
  }
};

const validationError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.isValidation = true;
  error.statusCode = statusCode;
  return error;
};

const boundedInt = (value, field, min, max) => {
  if (typeof value === "boolean" || value == null || String(value).trim() === "") {
    throw validationError(`${field} is required`);
  }
  const text = String(value).trim();
  if (!/^-?\d+$/.test(text)) {
    throw validationError(`${field} must be an integer`);
  }
  const parsed = parseInt(text, 10);
  if (parsed < min || parsed > max) {
    throw validationError(`${field} must be between ${min} and ${max}`);
  }
  return parsed;
};

const assertIpv4 = (value) => {
  const ip = String(value || "").trim();
  const parts = ip.split(".");
  const valid =
    parts.length === 4 &&
    parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
  if (!valid) {
    throw validationError("ip must be a valid IPv4 address");
  }
  return ip;
};

const parseActiveFlag = (value, fallback) => {
  if (value == null || value === "") return fallback;
  if (value === true || value === 1 || value === "1") return 1;
  if (value === false || value === 0 || value === "0") return 0;
  throw validationError("is_active must be 0 or 1");
};

const readZkFields = (body, current) => {
  const source = body || {};
  const name =
    source.name != null ? String(source.name).trim() : current?.name || "";
  if (!name || name.length > 100) {
    throw validationError("name is required (max 100 chars)");
  }

  const ip = source.ip != null && source.ip !== "" ? assertIpv4(source.ip) : current?.ip;
  if (!ip) {
    throw validationError("ip is required");
  }

  const num = (key, field, min, max, fallback) => {
    if (source[key] == null || source[key] === "") return fallback;
    return boundedInt(source[key], field, min, max);
  };

  return {
    name,
    ip,
    port: num("port", "port", 1, 65535, current?.port ?? 4370),
    inport: num("inport", "inport", 1, 65535, current?.inport ?? 5200),
    timeout_ms: num("timeout_ms", "timeout_ms", 1000, 120000, current?.timeout_ms ?? 10000),
    retry_count: num("retry_count", "retry_count", 1, 10, current?.retry_count ?? 3),
    retry_delay_ms: num(
      "retry_delay_ms",
      "retry_delay_ms",
      0,
      60000,
      current?.retry_delay_ms ?? 2000,
    ),
    is_active: parseActiveFlag(source.is_active, current?.is_active ?? 1),
  };
};

const zkOverrideFromBody = (body) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const keys = ["ip", "port", "inport", "timeout_ms", "retry_count", "retry_delay_ms"];
  const present = keys.some((key) => body[key] != null && body[key] !== "");
  if (!present) return null;

  const override = {};
  if (body.ip != null && body.ip !== "") override.ip = assertIpv4(body.ip);
  if (body.port != null && body.port !== "") {
    override.port = boundedInt(body.port, "port", 1, 65535);
  }
  if (body.inport != null && body.inport !== "") {
    override.inport = boundedInt(body.inport, "inport", 1, 65535);
  }
  if (body.timeout_ms != null && body.timeout_ms !== "") {
    override.timeout = boundedInt(body.timeout_ms, "timeout_ms", 1000, 120000);
  }
  if (body.retry_count != null && body.retry_count !== "") {
    override.retryCount = boundedInt(body.retry_count, "retry_count", 1, 10);
  }
  if (body.retry_delay_ms != null && body.retry_delay_ms !== "") {
    override.retryDelay = boundedInt(body.retry_delay_ms, "retry_delay_ms", 0, 60000);
  }
  return override;
};

const persistZkDevice = async (id, fields) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    if (fields.is_active === 1) {
      await connection.query("UPDATE zk_devices SET is_active = 0 WHERE id <> ?", [
        id || 0,
      ]);
    }

    if (id) {
      await connection.query(
        `UPDATE zk_devices
         SET name = ?, ip = ?, port = ?, inport = ?, timeout_ms = ?,
             retry_count = ?, retry_delay_ms = ?, is_active = ?
         WHERE id = ?`,
        [
          fields.name,
          fields.ip,
          fields.port,
          fields.inport,
          fields.timeout_ms,
          fields.retry_count,
          fields.retry_delay_ms,
          fields.is_active,
          id,
        ],
      );
    } else {
      const [result] = await connection.query(
        `INSERT INTO zk_devices (
           name, ip, port, inport, timeout_ms, retry_count, retry_delay_ms, is_active
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          fields.name,
          fields.ip,
          fields.port,
          fields.inport,
          fields.timeout_ms,
          fields.retry_count,
          fields.retry_delay_ms,
          fields.is_active,
        ],
      );
      id = result.insertId;
    }

    await connection.commit();
    return id;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

const loadZkDevice = async (id) => {
  const [rows] = await pool.query("SELECT * FROM zk_devices WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? rowToDevice(rows[0]) : null;
};

exports.listZkDevices = async (req, res) => {
  try {
    await ensureZkDevicesTable();
    const [rows] = await pool.query("SELECT * FROM zk_devices ORDER BY id ASC");
    return res.json({ success: true, data: rows.map(rowToDevice) });
  } catch (error) {
    console.error("listZkDevices:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load ZK devices",
    });
  }
};

exports.getActiveZkDevice = async (req, res) => {
  try {
    const data = await getActiveZkDevice();
    return res.json({ success: true, data });
  } catch (error) {
    console.error("getActiveZkDevice:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load active ZK device",
    });
  }
};

exports.createZkDevice = async (req, res) => {
  try {
    await ensureZkDevicesTable();
    const fields = readZkFields(req.body, null);
    const id = await persistZkDevice(null, fields);
    invalidateZkDeviceCache();
    await resetDeviceConnection();
    const data = await loadZkDevice(id);
    return res.status(201).json({
      success: true,
      message: "ZK device created",
      data,
    });
  } catch (error) {
    console.error("createZkDevice:", error);
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Failed to create ZK device",
    });
  }
};

exports.updateZkDevice = async (req, res) => {
  try {
    await ensureZkDevicesTable();
    const id = boundedInt(req.params.id, "id", 1, 2147483647);
    const current = await loadZkDevice(id);
    if (!current) {
      return res.status(404).json({ success: false, message: "ZK device not found" });
    }
    const fields = readZkFields(req.body, current);
    await persistZkDevice(id, fields);
    invalidateZkDeviceCache();
    await resetDeviceConnection();
    const data = await loadZkDevice(id);
    return res.json({
      success: true,
      message: "ZK device updated",
      data,
    });
  } catch (error) {
    console.error("updateZkDevice:", error);
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Failed to update ZK device",
    });
  }
};

exports.testZkDeviceConnection = async (req, res) => {
  try {
    const override = zkOverrideFromBody(req.body);
    const result = await connectToDevice(override || undefined);
    return res.json({
      success: true,
      message: "ZK device connection succeeded",
      data: result.info || null,
      device: result.device || null,
    });
  } catch (error) {
    if (error.isValidation) {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error("testZkDeviceConnection:", error.message);
    return res.json({
      success: false,
      message: error.message || "ZK device connection failed",
      device: error.device || null,
    });
  }
};

exports.getLeavePolicy = async (req, res) => {
  try {
    const data = await getLeavePolicy();
    return res.json({ success: true, data });
  } catch (error) {
    console.error("getLeavePolicy:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load leave policy",
    });
  }
};

exports.updateLeavePolicy = async (req, res) => {
  try {
    await ensureLeavePolicyTable();
    const body = req.body || {};
    const casualTotal = boundedInt(body.casual_total, "casual_total", 0, 365);
    const sickTotal = boundedInt(body.sick_total, "sick_total", 0, 365);
    const annualTotal = boundedInt(body.annual_total, "annual_total", 0, 365);

    await pool.query(
      `INSERT INTO leave_policy (id, casual_total, sick_total, annual_total)
       VALUES (1, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         casual_total = VALUES(casual_total),
         sick_total = VALUES(sick_total),
         annual_total = VALUES(annual_total)`,
      [casualTotal, sickTotal, annualTotal],
    );

    invalidateLeavePolicyCache();
    const data = await getLeavePolicy();
    return res.json({
      success: true,
      message: "Leave policy updated",
      data,
    });
  } catch (error) {
    console.error("updateLeavePolicy:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update leave policy",
    });
  }
};

const LEAVE_ALLOTMENT_SQL = `
  SELECT
    el.employee_id,
    COALESCE(eo.name, el.name) AS name,
    COALESCE(eo.email, el.email) AS email,
    eo.employee_id AS employee_code,
    eo.department,
    eo.designation,
    eo.status,
    el.casual_leaves_total,
    el.casual_leaves_used,
    el.casual_leaves_remaining,
    el.sick_leaves_total,
    el.sick_leaves_used,
    el.sick_leaves_remaining,
    el.annual_leaves_total,
    el.annual_leaves_used,
    el.annual_leaves_remaining,
    el.updated_at
  FROM employee_leaves el
  LEFT JOIN employee_onboarding eo ON eo.id = el.employee_id
`;

exports.listLeaveAllotments = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `${LEAVE_ALLOTMENT_SQL} ORDER BY name ASC, el.employee_id ASC`,
    );
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("listLeaveAllotments:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load leave allotments",
    });
  }
};

exports.updateLeaveAllotment = async (req, res) => {
  try {
    const employeeId = boundedInt(req.params.employeeId, "employeeId", 1, 2147483647);
    const [existing] = await pool.query(
      "SELECT * FROM employee_leaves WHERE employee_id = ? LIMIT 1",
      [employeeId],
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Employee leave record not found",
      });
    }

    const current = existing[0];
    const body = req.body || {};
    const updates = [];
    const values = [];
    const fields = [
      ["casual_total", "casual_leaves_total", "casual_leaves_used"],
      ["sick_total", "sick_leaves_total", "sick_leaves_used"],
      ["annual_total", "annual_leaves_total", "annual_leaves_used"],
    ];

    for (const [bodyKey, column, usedColumn] of fields) {
      if (body[bodyKey] == null || body[bodyKey] === "") continue;
      const total = boundedInt(body[bodyKey], bodyKey, 0, 365);
      const used = parseInt(current[usedColumn], 10) || 0;
      if (total < used) {
        return res.status(400).json({
          success: false,
          message: `${bodyKey} cannot be less than leaves already used (${used})`,
        });
      }
      updates.push(`${column} = ?`);
      values.push(total);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide casual_total, sick_total, and/or annual_total",
      });
    }

    values.push(employeeId);
    await pool.query(
      `UPDATE employee_leaves SET ${updates.join(", ")} WHERE employee_id = ?`,
      values,
    );

    const [rows] = await pool.query(
      `${LEAVE_ALLOTMENT_SQL} WHERE el.employee_id = ? LIMIT 1`,
      [employeeId],
    );
    return res.json({
      success: true,
      message: "Leave allotment updated",
      data: rows[0] || null,
    });
  } catch (error) {
    console.error("updateLeaveAllotment:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update leave allotment",
    });
  }
};

exports.getPayrollSettings = async (req, res) => {
  try {
    const data = await getPayrollSettings();
    return res.json({ success: true, data });
  } catch (error) {
    console.error("getPayrollSettings:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load payroll settings",
    });
  }
};

exports.updatePayrollSettings = async (req, res) => {
  try {
    await ensurePayrollSettingsTable();
    const body = req.body || {};
    const salaryDays = boundedInt(body.salary_days_divisor, "salary_days_divisor", 1, 31);
    const latesPerDay = boundedInt(
      body.lates_per_deduction_day,
      "lates_per_deduction_day",
      1,
      31,
    );
    const halfDaysPerAbsent = boundedInt(
      body.half_days_per_absent,
      "half_days_per_absent",
      1,
      31,
    );
    const issueDay = boundedInt(body.issue_day_of_month, "issue_day_of_month", 1, 28);
    const fxRate = parseFloat(body.default_fx_rate);
    if (!Number.isFinite(fxRate) || fxRate <= 0 || fxRate > 1000000) {
      return res.status(400).json({
        success: false,
        message: "default_fx_rate must be greater than 0",
      });
    }

    await pool.query(
      `INSERT INTO payroll_settings (
         id, salary_days_divisor, lates_per_deduction_day, half_days_per_absent,
         issue_day_of_month, default_fx_rate
       ) VALUES (1, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         salary_days_divisor = VALUES(salary_days_divisor),
         lates_per_deduction_day = VALUES(lates_per_deduction_day),
         half_days_per_absent = VALUES(half_days_per_absent),
         issue_day_of_month = VALUES(issue_day_of_month),
         default_fx_rate = VALUES(default_fx_rate)`,
      [salaryDays, latesPerDay, halfDaysPerAbsent, issueDay, fxRate],
    );

    invalidatePayrollSettingsCache();
    const data = await getPayrollSettings();
    return res.json({
      success: true,
      message: "Payroll settings updated",
      data,
    });
  } catch (error) {
    console.error("updatePayrollSettings:", error);
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to update payroll settings",
    });
  }
};

let policiesReady;
const ensureCompanyPoliciesTable = async () => {
  if (!policiesReady) {
    policiesReady = pool
      .query(`
        CREATE TABLE IF NOT EXISTS company_policies (
          id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(200) NOT NULL,
          content TEXT NULL,
          file_url VARCHAR(500) NULL,
          version VARCHAR(20) NOT NULL DEFAULT '1.0',
          is_active TINYINT NOT NULL DEFAULT 1,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `)
      .catch((error) => {
        policiesReady = null;
        throw error;
      });
  }
  await policiesReady;
};

const POLICY_COLUMNS =
  "id, title, content, file_url, version, is_active, created_at, updated_at";

const readPolicyTitle = (value) => {
  const title = String(value || "").trim();
  if (!title || title.length > 200) {
    throw validationError("title is required (max 200 chars)");
  }
  return title;
};

const readOptionalText = (value, field, max) => {
  if (value == null) return null;
  const text = String(value).trim();
  if (!text) return null;
  if (text.length > max) {
    throw validationError(`${field} exceeds ${max} characters`);
  }
  return text;
};

const loadPolicy = async (id) => {
  const [rows] = await pool.query(
    `SELECT ${POLICY_COLUMNS} FROM company_policies WHERE id = ? LIMIT 1`,
    [id],
  );
  return rows[0] || null;
};

exports.listPolicies = async (req, res) => {
  try {
    await ensureCompanyPoliciesTable();
    const [rows] = await pool.query(
      `SELECT ${POLICY_COLUMNS} FROM company_policies WHERE is_active = 1 ORDER BY id ASC`,
    );
    return res.json({ success: true, data: rows });
  } catch (error) {
    console.error("listPolicies:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load policies",
    });
  }
};

exports.createPolicy = async (req, res) => {
  try {
    await ensureCompanyPoliciesTable();
    const body = req.body || {};
    const title = readPolicyTitle(body.title);
    const content = readOptionalText(body.content, "content", 100000);
    const fileUrl = readOptionalText(body.file_url, "file_url", 500);
    const version = readOptionalText(body.version, "version", 20) || "1.0";
    const [result] = await pool.query(
      `INSERT INTO company_policies (title, content, file_url, version, is_active)
       VALUES (?, ?, ?, ?, 1)`,
      [title, content, fileUrl, version],
    );
    const data = await loadPolicy(result.insertId);
    return res.status(201).json({
      success: true,
      message: "Policy created",
      data,
    });
  } catch (error) {
    console.error("createPolicy:", error);
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Failed to create policy",
    });
  }
};

exports.updatePolicy = async (req, res) => {
  try {
    await ensureCompanyPoliciesTable();
    const id = boundedInt(req.params.id, "id", 1, 2147483647);
    const current = await loadPolicy(id);
    if (!current) {
      return res.status(404).json({ success: false, message: "Policy not found" });
    }

    const body = req.body || {};
    const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
    const title = has("title") ? readPolicyTitle(body.title) : current.title;
    const content = has("content")
      ? readOptionalText(body.content, "content", 100000)
      : current.content;
    const fileUrl = has("file_url")
      ? readOptionalText(body.file_url, "file_url", 500)
      : current.file_url;
    const version = has("version")
      ? readOptionalText(body.version, "version", 20) || "1.0"
      : current.version;
    const isActive = has("is_active")
      ? parseActiveFlag(body.is_active, current.is_active)
      : current.is_active;

    await pool.query(
      `UPDATE company_policies
       SET title = ?, content = ?, file_url = ?, version = ?, is_active = ?
       WHERE id = ?`,
      [title, content, fileUrl, version, isActive, id],
    );

    const data = await loadPolicy(id);
    return res.json({ success: true, message: "Policy updated", data });
  } catch (error) {
    console.error("updatePolicy:", error);
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Failed to update policy",
    });
  }
};

exports.deletePolicy = async (req, res) => {
  try {
    await ensureCompanyPoliciesTable();
    const id = boundedInt(req.params.id, "id", 1, 2147483647);
    const current = await loadPolicy(id);
    if (!current) {
      return res.status(404).json({ success: false, message: "Policy not found" });
    }
    await pool.query("UPDATE company_policies SET is_active = 0 WHERE id = ?", [id]);
    return res.json({ success: true, message: "Policy deactivated" });
  } catch (error) {
    console.error("deletePolicy:", error);
    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message || "Failed to deactivate policy",
    });
  }
};

const ORG_TABLES = {
  departments: "departments",
  designations: "designations",
  sub_departments: "sub_departments",
};

const ORG_LISTS = {
  departments: listDepartments,
  designations: listDesignations,
  sub_departments: listSubDepartments,
};

const readOrgName = (value) => {
  const name = String(value || "").trim();
  if (!name || name.length > 150) {
    throw validationError("name is required (max 150 chars)");
  }
  return name;
};

const readDepartmentId = async (value) => {
  if (value == null || value === "") return null;
  const departmentId = boundedInt(value, "department_id", 1, 2147483647);
  const [rows] = await pool.query(
    "SELECT id FROM departments WHERE id = ? AND is_active = 1 LIMIT 1",
    [departmentId],
  );
  if (!rows.length) {
    throw validationError("department_id does not match an active department");
  }
  return departmentId;
};

const selectOrg = async (table, id) => {
  if (table === "sub_departments") {
    const [rows] = await pool.query(
      `SELECT s.id, s.name, s.department_id, s.is_active, d.name AS department_name
       FROM sub_departments s
       LEFT JOIN departments d ON d.id = s.department_id
       WHERE s.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] || null;
  }
  const [rows] = await pool.query(
    `SELECT id, name, is_active FROM ${table} WHERE id = ? LIMIT 1`,
    [id],
  );
  return rows[0] || null;
};

const insertOrg = async (table, name, departmentId) => {
  try {
    if (table === "sub_departments") {
      const [result] = await pool.query(
        "INSERT INTO sub_departments (name, department_id, is_active) VALUES (?, ?, 1)",
        [name, departmentId],
      );
      return result.insertId;
    }
    const [result] = await pool.query(
      `INSERT INTO ${table} (name, is_active) VALUES (?, 1)`,
      [name],
    );
    return result.insertId;
  } catch (error) {
    if (error.code !== "ER_DUP_ENTRY") throw error;
    // Delete only deactivates, so adding the same name again brings the old row back.
    const sub = table === "sub_departments";
    const [[old]] = await pool.query(
      `SELECT id FROM ${table} WHERE name = ? AND is_active = 0${sub ? " AND department_id = ?" : ""} LIMIT 1`,
      sub ? [name, departmentId] : [name],
    );
    if (!old) throw validationError("name already exists", 409);
    await pool.query(`UPDATE ${table} SET is_active = 1 WHERE id = ?`, [old.id]);
    return old.id;
  }
};

const makeOrgHandlers = (kind) => {
  const table = ORG_TABLES[kind];

  return {
    list: async (req, res) => {
      try {
        const data = await ORG_LISTS[kind]();
        return res.json({ success: true, data });
      } catch (error) {
        console.error(`list ${kind}:`, error);
        return res.status(500).json({
          success: false,
          message: `Failed to load ${kind.replace(/_/g, " ")}`,
        });
      }
    },
    create: async (req, res) => {
      try {
        await ensureOrgStructureTables();
        const name = readOrgName(req.body?.name);
        const departmentId =
          table === "sub_departments"
            ? await readDepartmentId(req.body?.department_id)
            : null;
        const id = await insertOrg(table, name, departmentId);
        return res.status(201).json({
          success: true,
          message: "Created",
          data: await selectOrg(table, id),
        });
      } catch (error) {
        console.error(`create ${kind}:`, error);
        return res.status(error.statusCode || 400).json({
          success: false,
          message: error.message || "Failed to create",
        });
      }
    },
    update: async (req, res) => {
      try {
        await ensureOrgStructureTables();
        const id = boundedInt(req.params.id, "id", 1, 2147483647);
        const current = await selectOrg(table, id);
        if (!current) {
          return res.status(404).json({ success: false, message: "Not found" });
        }

        const body = req.body || {};
        const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
        const name = has("name") ? readOrgName(body.name) : current.name;
        let departmentId = current.department_id ?? null;
        if (table === "sub_departments" && has("department_id")) {
          departmentId = await readDepartmentId(body.department_id);
        }
        const isActive = has("is_active")
          ? parseActiveFlag(body.is_active, current.is_active)
          : current.is_active;

        try {
          if (table === "sub_departments") {
            await pool.query(
              "UPDATE sub_departments SET name = ?, department_id = ?, is_active = ? WHERE id = ?",
              [name, departmentId, isActive, id],
            );
          } else {
            await pool.query(`UPDATE ${table} SET name = ?, is_active = ? WHERE id = ?`, [
              name,
              isActive,
              id,
            ]);
          }
        } catch (error) {
          if (error.code === "ER_DUP_ENTRY") {
            throw validationError("name already exists", 409);
          }
          throw error;
        }

        return res.json({
          success: true,
          message: "Updated",
          data: await selectOrg(table, id),
        });
      } catch (error) {
        console.error(`update ${kind}:`, error);
        return res.status(error.statusCode || 400).json({
          success: false,
          message: error.message || "Failed to update",
        });
      }
    },
    remove: async (req, res) => {
      try {
        await ensureOrgStructureTables();
        const id = boundedInt(req.params.id, "id", 1, 2147483647);
        const current = await selectOrg(table, id);
        if (!current) {
          return res.status(404).json({ success: false, message: "Not found" });
        }
        await pool.query(`UPDATE ${table} SET is_active = 0 WHERE id = ?`, [id]);
        return res.json({ success: true, message: "Deactivated" });
      } catch (error) {
        console.error(`delete ${kind}:`, error);
        return res.status(error.statusCode || 400).json({
          success: false,
          message: error.message || "Failed to deactivate",
        });
      }
    },
  };
};

const departmentHandlers = makeOrgHandlers("departments");
exports.listDepartments = departmentHandlers.list;
exports.createDepartment = departmentHandlers.create;
exports.updateDepartment = departmentHandlers.update;
exports.deleteDepartment = departmentHandlers.remove;

const designationHandlers = makeOrgHandlers("designations");
exports.listDesignations = designationHandlers.list;
exports.createDesignation = designationHandlers.create;
exports.updateDesignation = designationHandlers.update;
exports.deleteDesignation = designationHandlers.remove;

const subDepartmentHandlers = makeOrgHandlers("sub_departments");
exports.listSubDepartments = subDepartmentHandlers.list;
exports.createSubDepartment = subDepartmentHandlers.create;
exports.updateSubDepartment = subDepartmentHandlers.update;
exports.deleteSubDepartment = subDepartmentHandlers.remove;
