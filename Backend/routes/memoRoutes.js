const express = require('express');
const router = express.Router();
const memoController = require('./controllers/memoController');
const auth = require('../middleware/auth');
const { requireModule, hrDelegate } = require('../middleware/permissions');

const manage = [auth, hrDelegate, requireModule('memos', (user) =>
  ['admin', 'administration', 'hr'].includes(String(user?.role || '').toLowerCase()))];

// =====================================================
// MEMO ROUTES
// =====================================================
// All routes require authentication.
// CRUD operations are intended for HR/Admin.
// Employees use the /employee/:employeeId endpoint for read-only access.
// =====================================================

// Departments list (for dropdown when creating/editing memos)
router.get('/departments', auth, memoController.getDepartments);

// All memos — HR/Admin management view
router.get('/all', manage, memoController.getAllMemos);

// Employee-visible memos (filtered by their department)
router.get('/employee/:employeeId', auth, memoController.getEmployeeMemos);

// Single memo
router.get('/:id', auth, memoController.getMemoById);

// Create memo (HR/Admin)
router.post('/', manage, memoController.createMemo);

// Update memo (HR/Admin)
router.put('/:id', manage, memoController.updateMemo);

// Delete memo (HR/Admin)
router.delete('/:id', manage, memoController.deleteMemo);

module.exports = router;
