/**
 * Payroll calculation settings (Phase 6). Single row id = 1.
 */
const pool = require("../config/database");

const DEFAULTS = {
  salary_days_divisor: 30,
  lates_per_deduction_day: 3,
  half_days_per_absent: 2,
  issue_day_of_month: 5,
  default_fx_rate: 280,
};

let tableReady;
let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 30_000;

const positiveInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const positiveNumber = (value, fallback) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const rowToSettings = (row) => {
  const source = row || DEFAULTS;
  return {
    salary_days_divisor: positiveInt(
      source.salary_days_divisor,
      DEFAULTS.salary_days_divisor,
    ),
    lates_per_deduction_day: positiveInt(
      source.lates_per_deduction_day,
      DEFAULTS.lates_per_deduction_day,
    ),
    half_days_per_absent: positiveInt(
      source.half_days_per_absent,
      DEFAULTS.half_days_per_absent,
    ),
    issue_day_of_month: positiveInt(
      source.issue_day_of_month,
      DEFAULTS.issue_day_of_month,
    ),
    default_fx_rate: positiveNumber(
      source.default_fx_rate,
      DEFAULTS.default_fx_rate,
    ),
  };
};

const ensurePayrollSettingsTable = async () => {
  if (!tableReady) {
    tableReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS payroll_settings (
          id INT NOT NULL PRIMARY KEY DEFAULT 1,
          salary_days_divisor INT NOT NULL DEFAULT 30,
          lates_per_deduction_day INT NOT NULL DEFAULT 3,
          half_days_per_absent INT NOT NULL DEFAULT 2,
          issue_day_of_month INT NOT NULL DEFAULT 5,
          default_fx_rate DECIMAL(12,2) NOT NULL DEFAULT 280.00,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      const [rows] = await pool.query(
        "SELECT id FROM payroll_settings WHERE id = 1 LIMIT 1",
      );
      if (rows.length === 0) {
        await pool.query(
          `INSERT INTO payroll_settings (
            id, salary_days_divisor, lates_per_deduction_day, half_days_per_absent,
            issue_day_of_month, default_fx_rate
          ) VALUES (1, ?, ?, ?, ?, ?)`,
          [
            DEFAULTS.salary_days_divisor,
            DEFAULTS.lates_per_deduction_day,
            DEFAULTS.half_days_per_absent,
            DEFAULTS.issue_day_of_month,
            DEFAULTS.default_fx_rate,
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

const getPayrollSettings = async () => {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
    return cache;
  }

  try {
    await ensurePayrollSettingsTable();
    const [rows] = await pool.query(
      "SELECT * FROM payroll_settings WHERE id = 1 LIMIT 1",
    );
    cache = rowToSettings(rows[0]);
  } catch (error) {
    console.warn(
      "⚠️ payroll_settings unavailable — using hardcoded defaults:",
      error.message,
    );
    cache = rowToSettings(DEFAULTS);
  }

  cacheAt = Date.now();
  return cache;
};

const invalidatePayrollSettingsCache = () => {
  cache = null;
  cacheAt = 0;
};

module.exports = {
  DEFAULTS,
  ensurePayrollSettingsTable,
  getPayrollSettings,
  invalidatePayrollSettingsCache,
  rowToSettings,
};
