// A leave year is the calendar year (Pakistan time). A reset zeroes the "used" counters and first
// copies them into leave_resets, so applications and what was used before are never lost.
const pool = require("../config/database");
const { getPakistanDateString } = require("./timezone");

const currentLeaveYear = () => Number(getPakistanDateString().slice(0, 4));

let tableReady;

// Mirrors migrations/create_leave_resets.sql
const ensureLeaveResetTable = () => {
  if (!tableReady) {
    tableReady = pool
      .query(`
        CREATE TABLE IF NOT EXISTS leave_resets (
          id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          employee_id INT NOT NULL,
          leave_year INT NOT NULL,
          casual_used INT NOT NULL,
          sick_used INT NOT NULL,
          annual_used INT NOT NULL,
          reset_by VARCHAR(255) NULL,
          reset_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          KEY idx_leave_resets_employee (employee_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `)
      .catch((error) => {
        tableReady = undefined;
        throw error;
      });
  }
  return tableReady;
};

// Rows with no year yet belong to the year they were created in.
const STALE = "COALESCE(leaves_year, YEAR(created_at)) < ?";

const zero = async (where, params, year, resetBy) => {
  await ensureLeaveResetTable();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      `INSERT INTO leave_resets (employee_id, leave_year, casual_used, sick_used, annual_used, reset_by)
       SELECT employee_id, ?, COALESCE(casual_leaves_used, 0), COALESCE(sick_leaves_used, 0),
              COALESCE(annual_leaves_used, 0), ?
         FROM employee_leaves WHERE ${where} FOR UPDATE`,
      [year, resetBy, ...params],
    );
    const [result] = await connection.query(
      `UPDATE employee_leaves
          SET casual_leaves_used = 0, sick_leaves_used = 0, annual_leaves_used = 0, leaves_year = ?
        WHERE ${where}`,
      [year, ...params],
    );
    await connection.commit();
    return result.affectedRows;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

/** Manual reset: one employee, or everyone when `employeeId` is null. */
const resetUsedLeaves = (employeeId, resetBy) =>
  zero(employeeId ? "employee_id = ?" : "1 = 1", employeeId ? [employeeId] : [], currentLeaveYear(), resetBy);

/** Restarts everyone still on an earlier year. Safe to run any number of times. */
const rolloverLeaveYear = async () => {
  const year = currentLeaveYear();
  const reset = await zero(STALE, [year], year, null);
  await pool.query("UPDATE employee_leaves SET leaves_year = ? WHERE leaves_year IS NULL", [year]);
  return reset;
};

// shortcut: checked hourly, so balances restart within an hour of New Year; use a midnight cron if that matters.
const startLeaveRollover = () => {
  if (process.env.LEAVE_ROLLOVER === "off") return;
  const run = () =>
    rolloverLeaveYear()
      .then((n) => n && console.log(`Leave year rollover: restarted ${n} balance(s)`))
      .catch((error) => console.error("Leave year rollover failed:", error.message));
  run();
  setInterval(run, 60 * 60 * 1000).unref();
};

module.exports = { currentLeaveYear, ensureLeaveResetTable, resetUsedLeaves, rolloverLeaveYear, startLeaveRollover };
