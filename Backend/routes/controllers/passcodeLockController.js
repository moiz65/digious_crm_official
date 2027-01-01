// The confidential-module lock is each person's choice, off until they turn it on in My Settings.
const bcrypt = require("bcryptjs");
const pool = require("../../config/database");
const { isAdminRole } = require("../../utils/adminChatIdentity");

const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;

let columnReady;

// Mirrors migrations/add_passcode_lock_enabled.sql
const ensureColumn = () => {
  if (!columnReady) {
    columnReady = (async () => {
      const [cols] = await pool.query(
        `SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'user_passcodes' AND COLUMN_NAME = 'lock_enabled'`,
      );
      if (!cols.length) {
        await pool.query("ALTER TABLE user_passcodes ADD COLUMN lock_enabled TINYINT(1) NOT NULL DEFAULT 0");
      }
    })().catch((error) => {
      columnReady = undefined;
      throw error;
    });
  }
  return columnReady;
};

// Whose row, always from the token.
const owner = (user) =>
  isAdminRole(user.role)
    ? { column: "admin_id", id: user.userId, account: "admin_users" }
    : { column: "employee_id", id: user.employeeId, account: "user_as_employees" };

const findRow = async ({ column, id }) => {
  await ensureColumn();
  const [rows] = await pool.query(
    `SELECT id, passcode_hash, lock_enabled, failed_attempts, locked_until FROM user_passcodes WHERE ${column} = ?`,
    [id],
  );
  return rows[0];
};

const validPasscode = (p) => typeof p === "string" && p.length >= 4 && p.length <= 10;
const fail = (res, status, message) => res.status(status).json({ success: false, message });

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res, owner(req.user));
  } catch (error) {
    console.error("passcode lock:", error);
    fail(res, 500, "Could not update the passcode lock");
  }
};

// The current passcode or the login password. Wrong tries count towards the same 15 minute lock.
const proveOwner = async (req, res, who, row) => {
  const secret = req.body?.secret;
  if (typeof secret !== "string" || !secret) {
    fail(res, 400, "Enter your current passcode or login password");
    return false;
  }
  if (row.locked_until && new Date(row.locked_until) > new Date()) {
    fail(res, 423, "Too many wrong attempts. Try again later.");
    return false;
  }
  // user_as_employees.id is the token's userId; admin_users.id likewise.
  const [[account]] = await pool.query(`SELECT password FROM ${who.account} WHERE id = ?`, [req.user.userId]);
  const ok =
    (await bcrypt.compare(secret, row.passcode_hash)) ||
    (!!account?.password && (await bcrypt.compare(secret, account.password)));
  const attempts = ok ? 0 : Number(row.failed_attempts || 0) + 1;
  await pool.query("UPDATE user_passcodes SET failed_attempts = ?, locked_until = ? WHERE id = ?", [
    attempts >= MAX_ATTEMPTS ? 0 : attempts,
    attempts >= MAX_ATTEMPTS ? new Date(Date.now() + LOCK_MINUTES * 60 * 1000) : null,
    row.id,
  ]);
  if (!ok) fail(res, 401, "That is not your passcode or login password");
  return ok;
};

exports.getStatus = handle(async (req, res, who) => {
  const row = await findRow(who);
  res.json({
    success: true,
    data: { hasPasscode: !!row, enabled: !!row?.lock_enabled, isAdmin: who.column === "admin_id" },
  });
});

// First time: { passcode } creates it. Afterwards: { secret } switches the existing one back on.
exports.enable = handle(async (req, res, who) => {
  const row = await findRow(who);
  if (!row) {
    if (!validPasscode(req.body?.passcode)) return fail(res, 400, "Passcode must be 4-10 characters");
    await pool.query(
      `INSERT INTO user_passcodes (${who.column}, passcode_hash, favorite_movie, lock_enabled) VALUES (?, ?, '', 1)`,
      [who.id, await bcrypt.hash(req.body.passcode, 10)],
    );
  } else {
    if (!(await proveOwner(req, res, who, row))) return undefined;
    await pool.query("UPDATE user_passcodes SET lock_enabled = 1 WHERE id = ?", [row.id]);
  }
  return res.json({ success: true, message: "Passcode lock turned on" });
});

exports.disable = handle(async (req, res, who) => {
  const row = await findRow(who);
  if (row) {
    if (!(await proveOwner(req, res, who, row))) return undefined;
    await pool.query("UPDATE user_passcodes SET lock_enabled = 0 WHERE id = ?", [row.id]);
  }
  return res.json({ success: true, message: "Passcode lock turned off" });
});

exports.change = handle(async (req, res, who) => {
  if (!validPasscode(req.body?.newPasscode)) return fail(res, 400, "Passcode must be 4-10 characters");
  const row = await findRow(who);
  if (!row) return fail(res, 404, "You have no passcode yet");
  if (!(await proveOwner(req, res, who, row))) return undefined;
  await pool.query("UPDATE user_passcodes SET passcode_hash = ? WHERE id = ?", [
    await bcrypt.hash(req.body.newPasscode, 10),
    row.id,
  ]);
  return res.json({ success: true, message: "Passcode changed" });
});
