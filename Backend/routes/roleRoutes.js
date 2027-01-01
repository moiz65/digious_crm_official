// Backend/routes/roleRoutes.js
const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/auth");
const rolesController = require("./controllers/rolesController");
const { requirePermission } = require("../middleware/permissions");

// Specific paths BEFORE /:id to avoid "permissions" matching as an id

// What the signed-in person may open, and modules granted to one person
router.get("/me/access", authMiddleware, rolesController.getMyAccess);
router.get("/users/:userId/access", authMiddleware, requirePermission("view_roles"), rolesController.getUserAccess);
router.put("/users/:userId/access", authMiddleware, requirePermission("assign_roles"), rolesController.setUserAccess);

// Permissions catalog
router.get("/permissions/groups", authMiddleware, requirePermission("view_roles"), rolesController.getPermissionGroups);
router.get("/permissions", authMiddleware, requirePermission("view_roles"), rolesController.getPermissions);

// User ↔ role assignment
router.get("/users/with-roles", authMiddleware, requirePermission("view_roles"), rolesController.getUsersWithRoles);
router.get("/users/:userId/roles", authMiddleware, requirePermission("view_roles"), rolesController.getUserRoles);
router.post("/users/:userId/roles", authMiddleware, requirePermission("assign_roles"), rolesController.assignUserRoles);

// Roles CRUD
router.get("/", authMiddleware, requirePermission("view_roles"), rolesController.getRoles);
router.post("/", authMiddleware, requirePermission("create_role"), rolesController.createRole);
router.get("/:id/permissions", authMiddleware, requirePermission("view_roles"), rolesController.getRolePermissions);
router.put("/:id", authMiddleware, requirePermission("edit_role"), rolesController.updateRole);
router.delete("/:id", authMiddleware, requirePermission("delete_role"), rolesController.deleteRole);

module.exports = router;
