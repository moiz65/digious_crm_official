/**
 * ZKTeco device connection settings (Phase 4).
 * Active device is cached for 30s. Defaults match the previous zkConfig hardcodes.
 */
const pool = require("../config/database");

const DEFAULTS = {
  name: "Digious Main",
  ip: "192.168.1.80",
  port: 4370,
  inport: 5200,
  timeout_ms: 10000,
  retry_count: 3,
  retry_delay_ms: 2000,
  is_active: 1,
};

let tableReady;
let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 30_000;

const positiveInt = (value, fallback) => {
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const rowToDevice = (row) => {
  const source = row || DEFAULTS;
  return {
    id: source.id != null ? parseInt(source.id, 10) : null,
    name: source.name || DEFAULTS.name,
    ip: source.ip || DEFAULTS.ip,
    port: positiveInt(source.port, DEFAULTS.port) || DEFAULTS.port,
    inport: positiveInt(source.inport, DEFAULTS.inport) || DEFAULTS.inport,
    timeout_ms: positiveInt(source.timeout_ms, DEFAULTS.timeout_ms) || DEFAULTS.timeout_ms,
    retry_count: positiveInt(source.retry_count, DEFAULTS.retry_count) || DEFAULTS.retry_count,
    retry_delay_ms: positiveInt(source.retry_delay_ms, DEFAULTS.retry_delay_ms),
    is_active: source.is_active == null ? 1 : Number(source.is_active) ? 1 : 0,
    created_at: source.created_at || null,
    updated_at: source.updated_at || null,
  };
};

const ensureZkDevicesTable = async () => {
  if (!tableReady) {
    tableReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS zk_devices (
          id INT NOT NULL AUTO_INCREMENT,
          name VARCHAR(100) NOT NULL,
          ip VARCHAR(64) NOT NULL,
          port INT NOT NULL DEFAULT 4370,
          inport INT NOT NULL DEFAULT 5200,
          timeout_ms INT NOT NULL DEFAULT 10000,
          retry_count INT NOT NULL DEFAULT 3,
          retry_delay_ms INT NOT NULL DEFAULT 2000,
          is_active TINYINT NOT NULL DEFAULT 1,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      const [rows] = await pool.query("SELECT id FROM zk_devices LIMIT 1");
      if (rows.length === 0) {
        await pool.query(
          `INSERT INTO zk_devices (
            name, ip, port, inport, timeout_ms, retry_count, retry_delay_ms, is_active
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            DEFAULTS.name,
            DEFAULTS.ip,
            DEFAULTS.port,
            DEFAULTS.inport,
            DEFAULTS.timeout_ms,
            DEFAULTS.retry_count,
            DEFAULTS.retry_delay_ms,
            DEFAULTS.is_active,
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

const getActiveZkDevice = async () => {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
    return cache;
  }

  try {
    await ensureZkDevicesTable();
    const [rows] = await pool.query(
      "SELECT * FROM zk_devices WHERE is_active = 1 ORDER BY id ASC LIMIT 1",
    );
    cache = rowToDevice(rows[0] || DEFAULTS);
  } catch (error) {
    console.warn(
      "⚠️ zk_devices unavailable — using hardcoded defaults:",
      error.message,
    );
    cache = rowToDevice(DEFAULTS);
  }

  cacheAt = Date.now();
  return cache;
};

const invalidateZkDeviceCache = () => {
  cache = null;
  cacheAt = 0;
};

module.exports = {
  DEFAULTS,
  ensureZkDevicesTable,
  getActiveZkDevice,
  invalidateZkDeviceCache,
  rowToDevice,
};
