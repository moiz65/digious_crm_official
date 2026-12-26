/**
 * Company attendance / shift policy (Phase 1).
 * Single source of truth for shift times, late grace, half-day window, full-day minutes, weekly offs.
 */
const pool = require("../config/database");

const DEFAULTS = {
  shift_start: "21:00:00",
  shift_end: "06:00:00",
  late_grace_minutes: 15,
  half_day_start: "00:00:00",
  half_day_end: "06:00:00",
  day_window_start: "09:00:00",
  expected_working_minutes: 540,
  weekly_off_days: "0,6",
};

let tableReady;
let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 30_000;

const parseTimeToMinutes = (timeValue) => {
  if (timeValue == null) return 0;
  const parts = String(timeValue).split(":");
  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  return hours * 60 + minutes;
};

const minutesToTimeString = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`;
};

const parseWeeklyOffDays = (value) => {
  if (Array.isArray(value)) {
    return value.map((day) => parseInt(day, 10)).filter((day) => day >= 0 && day <= 6);
  }
  return String(value || DEFAULTS.weekly_off_days)
    .split(",")
    .map((part) => parseInt(part.trim(), 10))
    .filter((day) => !Number.isNaN(day) && day >= 0 && day <= 6);
};

const rowToPolicy = (row) => {
  const source = row || DEFAULTS;
  const shiftStartMinutes = parseTimeToMinutes(source.shift_start);
  const lateGraceMinutes =
    parseInt(source.late_grace_minutes, 10) >= 0
      ? parseInt(source.late_grace_minutes, 10)
      : DEFAULTS.late_grace_minutes;
  const halfDayStartMinutes = parseTimeToMinutes(source.half_day_start);
  const halfDayEndMinutes = parseTimeToMinutes(source.half_day_end);
  const dayWindowStartMinutes = parseTimeToMinutes(source.day_window_start);
  const expectedWorkingMinutes =
    parseInt(source.expected_working_minutes, 10) ||
    DEFAULTS.expected_working_minutes;
  const weeklyOffDays = parseWeeklyOffDays(source.weekly_off_days);

  return {
    shiftStart: String(source.shift_start).slice(0, 8),
    shiftEnd: String(source.shift_end).slice(0, 8),
    lateGraceMinutes,
    halfDayStart: String(source.half_day_start).slice(0, 8),
    halfDayEnd: String(source.half_day_end).slice(0, 8),
    dayWindowStart: String(source.day_window_start).slice(0, 8),
    expectedWorkingMinutes,
    weeklyOffDays,
    shiftStartMinutes,
    lateAfterMinutes: shiftStartMinutes + lateGraceMinutes,
    halfDayStartMinutes,
    halfDayEndMinutes,
    dayWindowStartMinutes,
  };
};

const ensureAttendanceSettingsTable = async () => {
  if (!tableReady) {
    tableReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS attendance_settings (
          id INT NOT NULL PRIMARY KEY DEFAULT 1,
          shift_start TIME NOT NULL DEFAULT '21:00:00',
          shift_end TIME NOT NULL DEFAULT '06:00:00',
          late_grace_minutes INT NOT NULL DEFAULT 15,
          half_day_start TIME NOT NULL DEFAULT '00:00:00',
          half_day_end TIME NOT NULL DEFAULT '06:00:00',
          day_window_start TIME NOT NULL DEFAULT '09:00:00',
          expected_working_minutes INT NOT NULL DEFAULT 540,
          weekly_off_days VARCHAR(32) NOT NULL DEFAULT '0,6',
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      const [rows] = await pool.query(
        "SELECT id FROM attendance_settings WHERE id = 1 LIMIT 1",
      );
      if (rows.length === 0) {
        await pool.query(
          `INSERT INTO attendance_settings (
            id, shift_start, shift_end, late_grace_minutes,
            half_day_start, half_day_end, day_window_start,
            expected_working_minutes, weekly_off_days
          ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            DEFAULTS.shift_start,
            DEFAULTS.shift_end,
            DEFAULTS.late_grace_minutes,
            DEFAULTS.half_day_start,
            DEFAULTS.half_day_end,
            DEFAULTS.day_window_start,
            DEFAULTS.expected_working_minutes,
            DEFAULTS.weekly_off_days,
          ],
        );
      }
    })().catch((error) => {
      tableReady = null;
      throw error;
    });
  }

  await tableReady;
};

const getAttendancePolicy = async () => {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
    return cache;
  }

  try {
    await ensureAttendanceSettingsTable();
    const [rows] = await pool.query(
      "SELECT * FROM attendance_settings WHERE id = 1 LIMIT 1",
    );
    cache = rowToPolicy(rows[0]);
  } catch (error) {
    console.warn(
      "⚠️ attendance_settings unavailable — using hardcoded defaults:",
      error.message,
    );
    cache = rowToPolicy(DEFAULTS);
  }

  cacheAt = Date.now();
  return cache;
};

const invalidateAttendancePolicyCache = () => {
  cache = null;
  cacheAt = 0;
};

/**
 * Same status rules as legacy check-in, driven by policy minutes.
 */
const computeCheckInStatus = (checkInTotalMinutes, policy) => {
  const {
    shiftStartMinutes,
    lateAfterMinutes,
    halfDayStartMinutes,
    halfDayEndMinutes,
    dayWindowStartMinutes,
  } = policy;

  const inInvalidGap =
    checkInTotalMinutes > halfDayEndMinutes &&
    checkInTotalMinutes < dayWindowStartMinutes;

  if (inInvalidGap) {
    return {
      valid: false,
      status: null,
      onTime: 0,
      lateByMinutes: 0,
      message: `Invalid check-in time. Allowed: ${minutesToTimeString(halfDayStartMinutes).slice(0, 5)}-${minutesToTimeString(halfDayEndMinutes).slice(0, 5)} (half-day window) or ${minutesToTimeString(dayWindowStartMinutes).slice(0, 5)} onwards.`,
    };
  }

  if (
    checkInTotalMinutes >= halfDayStartMinutes &&
    checkInTotalMinutes <= halfDayEndMinutes
  ) {
    return {
      valid: true,
      status: "Half Day",
      onTime: 0,
      lateByMinutes: checkInTotalMinutes,
    };
  }

  if (
    checkInTotalMinutes >= dayWindowStartMinutes &&
    checkInTotalMinutes < shiftStartMinutes
  ) {
    return { valid: true, status: "Present", onTime: 1, lateByMinutes: 0 };
  }

  if (
    checkInTotalMinutes >= shiftStartMinutes &&
    checkInTotalMinutes <= lateAfterMinutes
  ) {
    return { valid: true, status: "Present", onTime: 1, lateByMinutes: 0 };
  }

  if (
    checkInTotalMinutes > lateAfterMinutes &&
    checkInTotalMinutes <= 23 * 60 + 59
  ) {
    return {
      valid: true,
      status: "Late",
      onTime: 0,
      lateByMinutes: checkInTotalMinutes - lateAfterMinutes,
    };
  }

  return { valid: true, status: "Present", onTime: 1, lateByMinutes: 0 };
};

/** Sync weekend check using cached policy (defaults Sat/Sun until cache warm). */
const isWeeklyOffDate = (date) => {
  const offs =
    (cache && cache.weeklyOffDays && cache.weeklyOffDays.length
      ? cache.weeklyOffDays
      : [0, 6]);
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return offs.includes(day);
};

const toPublicSettings = (policy) => ({
  shift_start: String(policy.shiftStart).slice(0, 5),
  shift_end: String(policy.shiftEnd).slice(0, 5),
  late_grace_minutes: policy.lateGraceMinutes,
  half_day_start: String(policy.halfDayStart).slice(0, 5),
  half_day_end: String(policy.halfDayEnd).slice(0, 5),
  day_window_start: String(policy.dayWindowStart).slice(0, 5),
  expected_working_minutes: policy.expectedWorkingMinutes,
  weekly_off_days: policy.weeklyOffDays,
});

module.exports = {
  DEFAULTS,
  ensureAttendanceSettingsTable,
  getAttendancePolicy,
  invalidateAttendancePolicyCache,
  computeCheckInStatus,
  isWeeklyOffDate,
  parseTimeToMinutes,
  minutesToTimeString,
  parseWeeklyOffDays,
  toPublicSettings,
  rowToPolicy,
};
