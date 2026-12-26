// Who may call a route. Runs after authMiddleware.
// Super Admin: everything. HR department: HR work, and may see roles but not change them.
// Anyone else: only what an assigned role grants. Assigning a role only ever adds access.
const pool = require("../config/database");
const { isAdminRole } = require("../utils/adminChatIdentity");

const ROLE_MANAGEMENT = /^(create|edit|delete|assign|manage)_roles?$/;

const isHr = (user) => String(user?.role || "").trim().toLowerCase() === "hr";

const hasPermission = async (user, permission) => {
  if (isAdminRole(user?.role)) return true;
  if (isHr(user) && !ROLE_MANAGEMENT.test(permission)) return true;
  const [rows] = await pool.query(
    `SELECT 1 FROM user_roles ur
       JOIN roles r ON r.id = ur.role_id AND r.is_active = 1
       JOIN role_permissions rp ON rp.role_id = r.id
       JOIN permissions p ON p.id = rp.permission_id
      WHERE ur.user_id = ? AND p.name = ? LIMIT 1`,
    [user?.userId, permission],
  );
  return rows.length > 0;
};

/** `self(req)` lets people through for their own record. */
const requirePermission = (permission, { self } = {}) => async (req, res, next) => {
  try {
    if (self?.(req) || (await hasPermission(req.user, permission))) return next();
    return res.status(403).json({ success: false, message: "You do not have permission to do this" });
  } catch (error) {
    console.error("permission check:", error);
    return res.status(500).json({ success: false, message: "Could not check permission" });
  }
};

const ownEmployee = (param) => (req) => Number(req.params[param]) === Number(req.user?.employeeId);

module.exports = { hasPermission, requirePermission, ownEmployee };
