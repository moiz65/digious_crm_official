/**
 * Org lists used by onboarding (Phase 8). Seed matches Employee_onboarding_compo.jsx.
 */
const pool = require("../config/database");

const DEPARTMENT_NAMES = [
  "HR",
  "Sales",
  "Supporting Staff",
  "Production",
  "Digital Marketing",
  "Operations",
];

const DESIGNATION_NAMES = [
  "Internee",
  "Operations Manager",
  "Sr. Sales Executive",
  "HR Intern",
  "HR Manager",
  "Sales Executive",
  "Bidder",
  "Team Lead Sales",
  "Team Lead Development",
  "Production Manager",
  "Business Unit Head",
  "Sr. Graphics Designer",
  "Jr. Graphics Designer",
  "Animation Artist",
  "SEO Executive",
  "SEO Speacialist",
  "Social Media Marketer",
  "Office Boy",
  "Support Staff",
  "Sr. Developer",
  "Jr.Developer",
];

const SUB_DEPARTMENT_NAMES = [
  "Design - Sales",
  "Sales Team",
  "Bidding",
  "HR Operations",
  "Recruitment",
  "Development",
  "Graphics Design",
  "Animation",
  "SEO",
  "Social Media",
  "Operations",
  "Support Staff",
  "Production",
  "Management",
  "Digital Marketing",
  "Administration",
];

let tableReady;

const seedIfEmpty = async (table, names, withDepartmentId) => {
  const [countRows] = await pool.query(`SELECT COUNT(*) AS n FROM ${table}`);
  if (Number(countRows[0].n) > 0) return;

  const placeholders = names.map(() => (withDepartmentId ? "(?, NULL)" : "(?)")).join(", ");
  await pool.query(
    withDepartmentId
      ? `INSERT INTO ${table} (name, department_id) VALUES ${placeholders}`
      : `INSERT INTO ${table} (name) VALUES ${placeholders}`,
    names,
  );
};

const ensureOrgStructureTables = async () => {
  if (!tableReady) {
    tableReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS departments (
          id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          is_active TINYINT NOT NULL DEFAULT 1,
          UNIQUE KEY uq_departments_name (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS designations (
          id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          is_active TINYINT NOT NULL DEFAULT 1,
          UNIQUE KEY uq_designations_name (name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS sub_departments (
          id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(150) NOT NULL,
          department_id INT NULL,
          is_active TINYINT NOT NULL DEFAULT 1,
          UNIQUE KEY uq_sub_departments_name (name),
          KEY idx_sub_departments_department (department_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `);

      await seedIfEmpty("departments", DEPARTMENT_NAMES, false);
      await seedIfEmpty("designations", DESIGNATION_NAMES, false);
      await seedIfEmpty("sub_departments", SUB_DEPARTMENT_NAMES, true);
    })().catch((error) => {
      tableReady = null;
      throw error;
    });
  }

  await tableReady;
};

const listDepartments = async () => {
  await ensureOrgStructureTables();
  const [rows] = await pool.query(
    "SELECT id, name, is_active FROM departments WHERE is_active = 1 ORDER BY name ASC",
  );
  return rows;
};

const listDesignations = async () => {
  await ensureOrgStructureTables();
  const [rows] = await pool.query(
    "SELECT id, name, is_active FROM designations WHERE is_active = 1 ORDER BY name ASC",
  );
  return rows;
};

const listSubDepartments = async () => {
  await ensureOrgStructureTables();
  const [rows] = await pool.query(
    `SELECT s.id, s.name, s.department_id, s.is_active, d.name AS department_name
     FROM sub_departments s
     LEFT JOIN departments d ON d.id = s.department_id
     WHERE s.is_active = 1
     ORDER BY s.name ASC`,
  );
  return rows;
};

module.exports = {
  DEPARTMENT_NAMES,
  DESIGNATION_NAMES,
  SUB_DEPARTMENT_NAMES,
  ensureOrgStructureTables,
  listDepartments,
  listDesignations,
  listSubDepartments,
};
