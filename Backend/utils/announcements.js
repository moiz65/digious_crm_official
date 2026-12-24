// Birthday date logic and the one permission rule for Employee Announcements.
const pool = require("../config/database");

const MANAGER_ROLES = ["hr", "admin", "super_admin", "superadmin", "super admin"];

const canManageAnnouncements = (user) =>
  MANAGER_ROLES.includes(String(user?.role || "").trim().toLowerCase());

// Super Admin may award anyone. HR may not award HR staff, which includes themselves.
const canAwardTo = (actor, target) => {
  if (!canManageAnnouncements(actor)) return false;
  if (String(actor.role).trim().toLowerCase() !== "hr") return true;
  return (
    String(target.department || "").trim().toLowerCase() !== "hr" &&
    Number(target.id) !== Number(actor.employeeId)
  );
};

const isLeapYear = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Day of `year` on which a birthday (month, day) is celebrated: 29 Feb moves to 28 Feb. */
const celebratedDay = (month, day, year) =>
  month === 2 && day === 29 && !isLeapYear(year) ? 28 : day;

/** `today` is a Pakistan date string, YYYY-MM-DD. */
const isBirthdayOn = (month, day, today) => {
  const [y, m, d] = today.split("-").map(Number);
  return month === m && celebratedDay(month, day, y) === d;
};

let tableReady;

// Mirrors migrations/create_employee_of_month.sql
const ensureAnnouncementTables = () => {
  if (!tableReady) {
    tableReady = pool
      .query(`
        CREATE TABLE IF NOT EXISTS employee_of_month (
          id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          month CHAR(7) NOT NULL,
          employee_id INT NOT NULL,
          employee_name VARCHAR(255) NOT NULL,
          department VARCHAR(100) NULL,
          designation VARCHAR(100) NULL,
          message VARCHAR(500) NOT NULL,
          created_by VARCHAR(255) NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          UNIQUE KEY uq_employee_of_month_month (month)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `)
      .catch((error) => {
        tableReady = undefined;
        throw error;
      });
  }
  return tableReady;
};

module.exports = {
  canManageAnnouncements,
  canAwardTo,
  celebratedDay,
  isBirthdayOn,
  ensureAnnouncementTables,
};
