// Who may call a route. Runs after authMiddleware.
// Super Admin: everything. HR department (or a manage_hr grant): HR work, and may see roles but not change them.
// Anyone else: only what a role or a direct module grant gives. Granting only ever adds access.
const { isAdminRole } = require("../utils/adminChatIdentity");
const { effectivePermissions } = require("../utils/moduleAccess");

const ROLE_MANAGEMENT = /^(create|edit|delete|assign|manage)_roles?$/;
const WRITE_VERBS = {
  POST: ["create", "manage"],
  PUT: ["edit", "manage", "approve"],
  PATCH: ["edit", "manage", "approve"],
  DELETE: ["delete", "manage"],
};

const isHr = (user) => String(user?.role || "").trim().toLowerCase() === "hr";

const hasPermission = async (user, permission) => {
  if (isAdminRole(user?.role)) return true;
  const roleChange = ROLE_MANAGEMENT.test(permission);
  if (isHr(user) && !roleChange) return true;
  const names = (await effectivePermissions(user?.userId)).map((p) => p.name);
  return names.includes(permission) || (!roleChange && names.includes("manage_hr"));
};

/** Does a grant in `module` cover this HTTP method? Reading needs any permission in the module. */
const hasModule = async (user, module, method = "GET") => {
  if (isAdminRole(user?.role)) return true;
  const verbs = WRITE_VERBS[method];
  return (await effectivePermissions(user?.userId)).some(
    (p) => p.module === module && (!verbs || verbs.includes(p.name.split("_")[0])),
  );
};

const guard = (allows) => async (req, res, next) => {
  try {
    if (await allows(req)) return next();
    return res.status(403).json({ success: false, message: "You do not have permission to do this" });
  } catch (error) {
    console.error("permission check:", error);
    return res.status(500).json({ success: false, message: "Could not check permission" });
  }
};

/** `self(req)` lets people through for their own record. */
const requirePermission = (permission, { self } = {}) =>
  guard(async (req) => self?.(req) || hasPermission(req.user, permission));

/** `base(user)` is whoever the route already allowed; a module grant adds to it. */
const requireModule = (module, base) =>
  guard(async (req) => base?.(req.user) || hasModule(req.user, module, req.method));

// For routers that still test `role === 'HR'`: someone granted all of HR is HR inside them.
const hrDelegate = async (req, res, next) => {
  try {
    if (!isAdminRole(req.user?.role) && !isHr(req.user) && (await hasPermission(req.user, "manage_hr"))) {
      req.user = { ...req.user, role: "HR", department: "HR" };
    }
    next();
  } catch (error) {
    console.error("permission check:", error);
    next();
  }
};

const ownEmployee = (param) => (req) => Number(req.params[param]) === Number(req.user?.employeeId);

module.exports = { hasPermission, hasModule, requirePermission, requireModule, hrDelegate, ownEmployee };
