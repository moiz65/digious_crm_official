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
    `SELECT id, rule_name, break_type, break_duration_minutes, description, priority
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
      description: row.description,
      allowedMinutes,
      maxMinutes: Math.max(allowedMinutes * 2, fallback.maxMinutes || allowedMinutes),
      maxPerDay: fallback.maxPerDay,
      canonical: toCanonicalType(key),
    };
  }
  return byKey;
};

// Only for when Company_Rules cannot be read; an empty table means no breaks are offered.
const fallbackMap = () =>
  Object.fromEntries(
    Object.entries(FALLBACK).map(([canonical, f]) => [
      canonical.toLowerCase(),
      { ...f, label: canonical, canonical },
    ]),
  );

const getBreakRulesMap = async () => {
  if (cache && Date.now() - cacheAt < CACHE_TTL_MS) {
    return cache;
  }
  try {
    cache = await loadBreakRulesFromDb();
  } catch (error) {
    console.warn("⚠️ Company_Rules break load failed — using fallbacks:", error.message);
    return fallbackMap();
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
  return Boolean(map[normalizeKey(breakType)]);
};

const listBreakTypes = async () =>
  Object.keys(await getBreakRulesMap()).map(toCanonicalType);

/** Why another break of this type cannot start today, or null. `day` is the attendance row. */
const breakLimitMessage = (canonical, config, day) => {
  if (canonical === "Dinner") {
    return Number(day?.dinner_break_duration_minutes || 0) >= config.allowedMinutes
      ? `Dinner break time (${config.allowedMinutes} min) is already used today`
      : null;
  }
  if (canonical === "Smoke" && config.maxPerDay) {
    return Number(day?.smoke_break_count || 0) >= config.maxPerDay
      ? `Daily smoke break limit (${config.maxPerDay}) reached`
      : null;
  }
  return null;
};

module.exports = {
  FALLBACK,
  getBreakConfig,
  getBreakRulesMap,
  isAllowedBreakType,
  listBreakTypes,
  breakLimitMessage,
  invalidateBreakRulesCache,
  normalizeKey,
  toCanonicalType,
};
