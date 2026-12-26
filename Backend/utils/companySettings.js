/**
 * Company / org settings (Phase 0 foundation).
 */
const pool = require("../config/database");

const DEFAULTS = {
  company_name: "Digious Solutions",
  legal_name: "Digious Solutions",
  phone: "(+92) 33 127 38475",
  email: "digious.info@gmail.com",
  website: "www.digioussolutions.com",
  address: "B-71 Block D, North Nazimabad, Karachi",
  timezone: "Asia/Karachi",
  currency: "PKR",
  fiscal_year_start: "January",
  logo_path: null,
  bank_name: "Meezan Bank",
  bank_account_title: "DIGIOUS SOLUTIONS",
  bank_account_number: "99060107878756",
  bank_iban: "PK49MEZN0099060107878756",
  ntn: "",
  allowed_email_domains: "digioussolutions.com,digious.com",
};

let tableReady;
let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 30_000;

const normalizeAllowedEmailDomains = (value) => {
  const domains = String(value == null ? "" : value)
    .split(",")
    .map((part) => part.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);

  if (domains.length === 0) {
    return DEFAULTS.allowed_email_domains;
  }

  for (const domain of domains) {
    if (
      domain.length > 253 ||
      !domain.includes(".") ||
      !/^[a-z0-9.-]+$/.test(domain)
    ) {
      throw new Error(`Invalid email domain: ${domain}`);
    }
  }

  const joined = [...new Set(domains)].join(",");
  if (joined.length > 500) {
    throw new Error("allowed_email_domains exceeds 500 characters");
  }
  return joined;
};

const parseAllowedDomains = (value) =>
  String(value || DEFAULTS.allowed_email_domains)
    .split(",")
    .map((part) => part.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);

const ensureCompanySettingsColumn = async (column, definition) => {
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'company_settings'
       AND COLUMN_NAME = ?
     LIMIT 1`,
    [column],
  );
  if (cols.length === 0) {
    await pool.query(`ALTER TABLE company_settings ADD COLUMN ${column} ${definition}`);
  }
};

const ensureCompanySettingsTable = async () => {
  if (!tableReady) {
    tableReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS company_settings (
          id INT NOT NULL PRIMARY KEY DEFAULT 1,
          company_name VARCHAR(200) NOT NULL DEFAULT 'Digious Solutions',
          legal_name VARCHAR(200) DEFAULT NULL,
          phone VARCHAR(50) DEFAULT NULL,
          email VARCHAR(150) DEFAULT NULL,
          website VARCHAR(200) DEFAULT NULL,
          address TEXT DEFAULT NULL,
          timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Karachi',
          currency VARCHAR(10) NOT NULL DEFAULT 'PKR',
          fiscal_year_start VARCHAR(20) NOT NULL DEFAULT 'January',
          logo_path VARCHAR(500) DEFAULT NULL,
          bank_name VARCHAR(100) DEFAULT NULL,
          bank_account_title VARCHAR(150) DEFAULT NULL,
          bank_account_number VARCHAR(64) DEFAULT NULL,
          bank_iban VARCHAR(64) DEFAULT NULL,
          ntn VARCHAR(50) DEFAULT NULL,
          allowed_email_domains VARCHAR(500) DEFAULT 'digioussolutions.com,digious.com',
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await ensureCompanySettingsColumn("ntn", "VARCHAR(50) NULL");
      await ensureCompanySettingsColumn(
        "allowed_email_domains",
        "VARCHAR(500) NULL DEFAULT 'digioussolutions.com,digious.com'",
      );

      const [rows] = await pool.query(
        "SELECT id FROM company_settings WHERE id = 1 LIMIT 1",
      );
      if (rows.length === 0) {
        await pool.query(
          `INSERT INTO company_settings (
            id, company_name, legal_name, phone, email, website, address,
            timezone, currency, fiscal_year_start, logo_path,
            bank_name, bank_account_title, bank_account_number, bank_iban,
            ntn, allowed_email_domains
          ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            DEFAULTS.company_name,
            DEFAULTS.legal_name,
            DEFAULTS.phone,
            DEFAULTS.email,
            DEFAULTS.website,
            DEFAULTS.address,
            DEFAULTS.timezone,
            DEFAULTS.currency,
            DEFAULTS.fiscal_year_start,
            DEFAULTS.logo_path,
            DEFAULTS.bank_name,
            DEFAULTS.bank_account_title,
            DEFAULTS.bank_account_number,
            DEFAULTS.bank_iban,
            null,
            DEFAULTS.allowed_email_domains,
          ],
        );
      }

      await pool.query(
        `UPDATE company_settings
         SET allowed_email_domains = ?
         WHERE id = 1 AND (allowed_email_domains IS NULL OR allowed_email_domains = '')`,
        [DEFAULTS.allowed_email_domains],
      );
    })().catch((error) => {
      tableReady = null;
      throw error;
    });
  }

  await tableReady;
};

const rowToSettings = (row) => {
  const source = row || DEFAULTS;
  return {
    company_name: source.company_name || DEFAULTS.company_name,
    legal_name: source.legal_name || source.company_name || DEFAULTS.legal_name,
    phone: source.phone || "",
    email: source.email || "",
    website: source.website || "",
    address: source.address || "",
    timezone: source.timezone || DEFAULTS.timezone,
    currency: source.currency || DEFAULTS.currency,
    fiscal_year_start: source.fiscal_year_start || DEFAULTS.fiscal_year_start,
    logo_path: source.logo_path || null,
    bank_name: source.bank_name || "",
    bank_account_title: source.bank_account_title || "",
    bank_account_number: source.bank_account_number || "",
    bank_iban: source.bank_iban || "",
    ntn: source.ntn || "",
    allowed_email_domains:
      source.allowed_email_domains || DEFAULTS.allowed_email_domains,
  };
};

const isAllowedCompanyEmail = async (email) => {
  const settings = await getCompanySettings();
  const domains = parseAllowedDomains(settings.allowed_email_domains);
  const normalized = String(email || "").trim().toLowerCase();
  return domains.some((domain) => normalized.endsWith(`@${domain}`));
};

const getCompanySettings = async () => {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
    return cache;
  }

  try {
    await ensureCompanySettingsTable();
    const [rows] = await pool.query(
      "SELECT * FROM company_settings WHERE id = 1 LIMIT 1",
    );
    cache = rowToSettings(rows[0]);
  } catch (error) {
    console.warn(
      "⚠️ company_settings unavailable — using defaults:",
      error.message,
    );
    cache = rowToSettings(DEFAULTS);
  }

  cacheAt = Date.now();
  return cache;
};

const getSetting = async (key) => {
  const settings = await getCompanySettings();
  if (!(key in settings)) {
    return undefined;
  }
  return settings[key];
};

const invalidateCompanySettingsCache = () => {
  cache = null;
  cacheAt = 0;
};

module.exports = {
  DEFAULTS,
  ensureCompanySettingsTable,
  getCompanySettings,
  getSetting,
  invalidateCompanySettingsCache,
  isAllowedCompanyEmail,
  normalizeAllowedEmailDomains,
  rowToSettings,
};
