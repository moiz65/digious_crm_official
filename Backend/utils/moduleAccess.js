// Effective permissions = assigned roles + modules granted straight to one person (optionally until a date).
const pool = require("../config/database");
const { getPakistanDateString } = require("./timezone");

let tableReady;

// Mirrors migrations/create_user_module_access.sql
const ensureModuleAccessTable = () => {
  if (!tableReady) {
    tableReady = pool
      .query(`
        CREATE TABLE IF NOT EXISTS user_module_access (
          user_id INT NOT NULL,
          module VARCHAR(50) NOT NULL,
          expires_on DATE NULL,
          granted_by INT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (user_id, module)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
      `)
      .catch((error) => {
        tableReady = undefined;
        throw error;
      });
  }
  return tableReady;
};

/** [{ name, module }] for a user_as_employees id. `expires_on` is the last day it works. */
const effectivePermissions = async (userId) => {
  if (!userId) return [];
  await ensureModuleAccessTable();
  const [rows] = await pool.query(
    `SELECT p.name, p.module FROM permissions p
       JOIN role_permissions rp ON rp.permission_id = p.id
       JOIN roles r ON r.id = rp.role_id AND r.is_active = 1
       JOIN user_roles ur ON ur.role_id = r.id AND ur.user_id = ?
     UNION
     SELECT p.name, p.module FROM permissions p
       JOIN user_module_access a ON a.module = p.module
      WHERE a.user_id = ? AND (a.expires_on IS NULL OR a.expires_on >= ?)`,
    [userId, userId, getPakistanDateString()],
  );
  return rows;
};

module.exports = { ensureModuleAccessTable, effectivePermissions };
