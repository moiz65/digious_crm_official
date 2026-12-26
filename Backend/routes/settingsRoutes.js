const express = require("express");
const authMiddleware = require("../middleware/auth");
const settingsController = require("./controllers/settingsController");

const router = express.Router();

// Public branding slice for signup domain checks (no auth)
router.get("/company/public", settingsController.getPublicCompanySettings);

// Company profile (Phase 0)
router.get(
  "/company",
  authMiddleware,
  settingsController.getCompanySettings,
);
router.put(
  "/company",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.updateCompanySettings,
);

// Attendance rules (Phase 1) — authenticated read; admin write
router.get(
  "/attendance",
  authMiddleware,
  settingsController.getAttendanceSettings,
);
router.put(
  "/attendance",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.updateAttendanceSettings,
);

// ZK devices (Phase 4) — test-connection before /:id
router.get(
  "/zk-devices",
  authMiddleware,
  settingsController.listZkDevices,
);
router.get(
  "/zk-devices/active",
  authMiddleware,
  settingsController.getActiveZkDevice,
);
router.post(
  "/zk-devices/test-connection",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.testZkDeviceConnection,
);
router.post(
  "/zk-devices",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.createZkDevice,
);
router.put(
  "/zk-devices/:id",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.updateZkDevice,
);

// Leave policy (Phase 5)
router.get(
  "/leave-policy",
  authMiddleware,
  settingsController.getLeavePolicy,
);
router.put(
  "/leave-policy",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.updateLeavePolicy,
);
router.get(
  "/leave-allotments",
  authMiddleware,
  settingsController.listLeaveAllotments,
);
router.put(
  "/leave-allotments/:employeeId",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.updateLeaveAllotment,
);

// Payroll rules (Phase 6)
router.get(
  "/payroll",
  authMiddleware,
  settingsController.getPayrollSettings,
);
router.put(
  "/payroll",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.updatePayrollSettings,
);

// Company policies (Phase 7)
router.get("/policies", authMiddleware, settingsController.listPolicies);
router.post(
  "/policies",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.createPolicy,
);
router.put(
  "/policies/:id",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.updatePolicy,
);
router.delete(
  "/policies/:id",
  authMiddleware,
  settingsController.requireAdmin,
  settingsController.deletePolicy,
);

const orgRoutes = [
  ["departments", "listDepartments", "createDepartment", "updateDepartment", "deleteDepartment"],
  ["designations", "listDesignations", "createDesignation", "updateDesignation", "deleteDesignation"],
  [
    "sub-departments",
    "listSubDepartments",
    "createSubDepartment",
    "updateSubDepartment",
    "deleteSubDepartment",
  ],
];

for (const [path, list, create, update, remove] of orgRoutes) {
  router.get(`/${path}`, authMiddleware, settingsController[list]);
  router.post(
    `/${path}`,
    authMiddleware,
    settingsController.requireAdmin,
    settingsController[create],
  );
  router.put(
    `/${path}/:id`,
    authMiddleware,
    settingsController.requireAdmin,
    settingsController[update],
  );
  router.delete(
    `/${path}/:id`,
    authMiddleware,
    settingsController.requireAdmin,
    settingsController[remove],
  );
}

module.exports = router;
