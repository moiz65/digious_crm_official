const express = require('express');
const router = express.Router();
const adjustmentController = require('./controllers/adjustmentController');
const authMiddleware = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');
const editAttendance = requirePermission('edit_attendance');
const manageLeaves = requirePermission('manage_leaves');

// Get approved tickets for adjustment
router.get('/approved-tickets', authMiddleware, requirePermission('view_attendance'), adjustmentController.getApprovedTickets);

// Get all tickets with optional filters
router.get('/tickets', authMiddleware, requirePermission('view_attendance'), adjustmentController.getAllTickets);

// Get employee data (attendance, leaves, absent, checkout missing, breaks)
router.get('/employee-data/:employeeId', authMiddleware, requirePermission('view_attendance'), adjustmentController.getEmployeeData);

// Update attendance record
router.put('/attendance/:id', authMiddleware, editAttendance, adjustmentController.updateAttendance);

// Add new attendance record
router.post('/attendance', authMiddleware, editAttendance, adjustmentController.addAttendance);

// Update leave balances
router.put('/leaves/:employeeId', authMiddleware, manageLeaves, adjustmentController.updateLeaves);

// Update absent record
router.put('/absent/:id', authMiddleware, editAttendance, adjustmentController.updateAbsent);

// Add new absent record
router.post('/absent', authMiddleware, editAttendance, adjustmentController.addAbsent);

// Delete absent record
router.delete('/absent/:id', authMiddleware, editAttendance, adjustmentController.deleteAbsent);

// Resolve checkout missing
router.put('/checkout-missing/:id', authMiddleware, editAttendance, adjustmentController.resolveCheckoutMissing);

// Close/resolve ticket
router.put('/close-ticket/:applicationId', authMiddleware, editAttendance, adjustmentController.closeTicket);

// Ignore ticket
router.put('/ignore-ticket/:applicationId', authMiddleware, editAttendance, adjustmentController.ignoreTicket);

// Get adjustment/approval log for a ticket
router.get('/log/:applicationId', authMiddleware, requirePermission('view_attendance'), adjustmentController.getAdjustmentLog);

// Convert uninformed absent to paid leave (HR action)
router.put('/absent/:id/convert-to-paid-leave', authMiddleware, editAttendance, adjustmentController.convertAbsentToPaidLeave);

module.exports = router;
