/**
 * Break rules from Company_Rules (Phase 2).
 * Frontend sends short types: Smoke, Dinner, Washroom, Prayer, Other.
 * DB rows often use "Smoke Break", "Dinner Break", etc.
 */
const pool = require("../config/database");

const FALLBACK = {
  Smoke: { allowedMinutes: 5, maxMinutes: 30, maxPerDay: 9 },
  Dinner: { allowedMinutes: 60, maxMinutes: 90, maxPerDay: 1 },
  Washroom: { allowedMinutes: 10, maxMinutes: 20, maxPerDay: null },
  Prayer: { allowedMinutes: 10, maxMinutes: 15, maxPerDay: null },
  Other: { allowedMinutes: 10, maxMinutes: 30, maxPerDay: null },
};

let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 30_000;

const normalizeKey = (label) =>
  String(label || "")
    .trim()
    .replace(/\s*break\s*$/i, "")
    .trim()
    .toLowerCase();

const toCanonicalType = (label) => {
  const key = normalizeKey(label);
  if (!key) return "Other";
  return key.charAt(0).toUpperCase() + key.slice(1);
};

const loadBreakRulesFromDb = async () => {
  const [rows] = await pool.query(
    `SELECT id, rule_name, break_type, break_duration_minutes, priority
     FROM Company_Rules
     WHERE rule_type = 'BREAK_TIME' AND is_active = 1
     ORDER BY priority ASC, id ASC`,
  );

  const byKey = {};
  for (const row of rows) {
    const key = normalizeKey(row.break_type || row.rule_name);
    if (!key) continue;
    const allowed = parseInt(row.break_duration_minutes, 10);
    const allowedMinutes =
      Number.isFinite(allowed) && allowed > 0 ? allowed : 10;
    const fallback = FALLBACK[toCanonicalType(key)] || FALLBACK.Other;
    byKey[key] = {
      id: row.id,
      label: row.break_type || row.rule_name,
      allowedMinutes,
      maxMinutes: Math.max(allowedMinutes * 2, fallback.maxMinutes || allowedMinutes),
      maxPerDay: fallback.maxPerDay,
      canonical: toCanonicalType(key),
    };
  }
  return byKey;
};

const getBreakRulesMap = async () => {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
    return cache;
  }
  try {
    cache = await loadBreakRulesFromDb();
  } catch (error) {
    console.warn("⚠️ Company_Rules break load failed — using fallbacks:", error.message);
    cache = {};
  }
  cacheAt = Date.now();
  return cache;
};

const invalidateBreakRulesCache = () => {
  cache = null;
  cacheAt = 0;
};

const getBreakConfig = async (breakType) => {
  const map = await getBreakRulesMap();
  const key = normalizeKey(breakType);
  if (map[key]) {
    return map[key];
  }

  const canonical = toCanonicalType(breakType);
  const fallback = FALLBACK[canonical] || FALLBACK.Other;
  return {
    label: canonical,
    allowedMinutes: fallback.allowedMinutes,
    maxMinutes: fallback.maxMinutes,
    maxPerDay: fallback.maxPerDay,
    canonical,
    fromFallback: true,
  };
};

const isAllowedBreakType = async (breakType) => {
  if (!breakType || typeof breakType !== "string") return false;
  const map = await getBreakRulesMap();
  const key = normalizeKey(breakType);
  if (map[key]) return true;
  // Keep legacy short names even if DB uses "X Break"
  return Object.prototype.hasOwnProperty.call(FALLBACK, toCanonicalType(breakType));
};

const listBreakTypes = async () => {
  const map = await getBreakRulesMap();
  const keys = Object.keys(map);
  if (keys.length === 0) {
    return Object.keys(FALLBACK);
  }
  return keys.map((k) => toCanonicalType(k));
};

module.exports = {
  FALLBACK,
  getBreakConfig,
  getBreakRulesMap,
  isAllowedBreakType,
  listBreakTypes,
  invalidateBreakRulesCache,
  normalizeKey,
  toCanonicalType,
};
