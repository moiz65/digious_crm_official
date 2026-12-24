/**
 * Company leave allotment policy (Phase 5). Single row id = 1.
 */
const pool = require("../config/database");

const DEFAULTS = {
  casual_total: 8,
  sick_total: 8,
  annual_total: 12,
};

let tableReady;
let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 30_000;

const nonNegativeInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const rowToPolicy = (row) => {
  const source = row || DEFAULTS;
  return {
    casual_total: nonNegativeInt(source.casual_total, DEFAULTS.casual_total),
    sick_total: nonNegativeInt(source.sick_total, DEFAULTS.sick_total),
    annual_total: nonNegativeInt(source.annual_total, DEFAULTS.annual_total),
  };
};

const ensureLeavePolicyTable = async () => {
  if (!tableReady) {
    tableReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS leave_policy (
          id INT NOT NULL PRIMARY KEY DEFAULT 1,
          casual_total INT NOT NULL DEFAULT 8,
          sick_total INT NOT NULL DEFAULT 8,
          annual_total INT NOT NULL DEFAULT 12,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      const [rows] = await pool.query(
        "SELECT id FROM leave_policy WHERE id = 1 LIMIT 1",
      );
      if (rows.length === 0) {
        await pool.query(
          `INSERT INTO leave_policy (id, casual_total, sick_total, annual_total)
           VALUES (1, ?, ?, ?)`,
          [DEFAULTS.casual_total, DEFAULTS.sick_total, DEFAULTS.annual_total],
        );
      }
    })().catch((error) => {
      tableReady = null;
      throw error;
    });
  }

  await tableReady;
};

const getLeavePolicy = async () => {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
    return cache;
  }

  try {
    await ensureLeavePolicyTable();
    const [rows] = await pool.query(
      "SELECT * FROM leave_policy WHERE id = 1 LIMIT 1",
    );
    cache = rowToPolicy(rows[0]);
  } catch (error) {
    console.warn(
      "⚠️ leave_policy unavailable — using hardcoded defaults:",
      error.message,
    );
    cache = rowToPolicy(DEFAULTS);
  }

  cacheAt = Date.now();
  return cache;
};

const invalidateLeavePolicyCache = () => {
  cache = null;
  cacheAt = 0;
};

module.exports = {
  DEFAULTS,
  ensureLeavePolicyTable,
  getLeavePolicy,
  invalidateLeavePolicyCache,
  rowToPolicy,
};
