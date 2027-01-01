const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requirePermission, ownEmployee } = require('../middleware/permissions');
const { isAdminRole } = require('../utils/adminChatIdentity');
const { effectivePermissions } = require('../utils/moduleAccess');
router.use(authMiddleware);
const view = requirePermission('view_leaves');
const manage = requirePermission('manage_leaves');

// Wiping counts is narrower than other leave work: being in HR is not enough without the permission.
const canReset = async (req, res, next) => {
  try {
    if (isAdminRole(req.user?.role)
      || (await effectivePermissions(req.user?.userId)).some((p) => p.name === 'manage_leaves')) return next();
    return res.status(403).json({ success: false, message: 'Only Super Admin can reset used leave' });
  } catch (error) {
    console.error('permission check:', error);
    return res.status(500).json({ success: false, message: 'Could not check permission' });
  }
};
const {
  getEmployeeLeaveBalance,
  getAllEmployeeLeaves,
  markEmployeeLeave,
  updateLeaveAllocation,
  resetLeavesForYear,
  removeLeaveRecord,
  getLeaveStatistics
} = require('./controllers/employeeLeavesController');

/**
 * ============================================================================
 * EMPLOYEE LEAVES ROUTES
 * ============================================================================
 * All routes for managing employee leaves
 */

/**
 * GET ENDPOINTS
 */

// Get leave balance for a specific employee
// GET /api/employee/:id/leaveBalance
router.get('/employee/:id/leaveBalance', requirePermission('view_leaves', { self: ownEmployee('id') }), getEmployeeLeaveBalance);

// Get all employee leaves (admin/HR only)
// GET /api/leaves/all
router.get('/all', view, getAllEmployeeLeaves);

// Get leave statistics for dashboard
// GET /api/leaves/statistics
router.get('/statistics', view, getLeaveStatistics);

/**
 * POST ENDPOINTS
 */

// Mark/use leave days for an employee
// POST /api/employee/:id/markLeave
// Body: { leaveType: 'casual|sick|annual', days: 1, reason: 'optional' }
router.post('/employee/:id/markLeave', manage, markEmployeeLeave);

/**
 * PUT ENDPOINTS
 */

// Update leave allocation totals
// PUT /api/employee/:id/updateLeaveAllocation
// Body: { casual_total: 8, sick_total: 8, annual_total: 12 }
router.put('/employee/:id/updateLeaveAllocation', manage, updateLeaveAllocation);

// Restart used leave for one employee or everyone
// PUT /api/leaves/resetYear
// Body: { employeeId } or { all: true }
router.put('/resetYear', canReset, resetLeavesForYear);

/**
 * DELETE ENDPOINTS
 */

// Remove a leave record (admin only)
// DELETE /api/employee/:id/removeLeaveRecord
router.delete('/employee/:id/removeLeaveRecord', manage, removeLeaveRecord);

module.exports = router;
