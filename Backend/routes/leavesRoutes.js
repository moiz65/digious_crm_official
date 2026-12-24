const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requirePermission, ownEmployee } = require('../middleware/permissions');
router.use(authMiddleware);
const view = requirePermission('view_leaves');
const manage = requirePermission('manage_leaves');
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

// Reset leaves for a new year
// PUT /api/leaves/resetYear
// Body: { year: 2026 (optional) }
router.put('/resetYear', manage, resetLeavesForYear);

/**
 * DELETE ENDPOINTS
 */

// Remove a leave record (admin only)
// DELETE /api/employee/:id/removeLeaveRecord
router.delete('/employee/:id/removeLeaveRecord', manage, removeLeaveRecord);

module.exports = router;
