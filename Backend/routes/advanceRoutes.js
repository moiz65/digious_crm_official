/**
 * Advance / Loan Routes
 *
 * GET    /api/v1/advances                              – list all advances (filters: status, employee_id, type)
 * GET    /api/v1/advances/mine                         – logged-in employee’s own advances (view)
 * GET    /api/v1/advances/summary                      – dashboard stats
 * GET    /api/v1/advances/employees                    – active employees dropdown
 * GET    /api/v1/advances/installments/pending/:y/:m   – pending installments for a month
 * GET    /api/v1/advances/:id                          – single advance with installments
 * POST   /api/v1/advances                              – create advance + installment plan
 * PUT    /api/v1/advances/:id                          – update (notes, status/cancel)
 * DELETE /api/v1/advances/:id                          – delete (if no deductions yet)
 */

const express = require('express');
const router = express.Router();
const ctrl = require('./controllers/advanceController');
const authMiddleware = require('../middleware/auth');
const { hasModule, requireModule } = require('../middleware/permissions');

// A payroll grant makes someone an advances admin inside these routes only.
const asPayroll = async (req, res, next) => {
  try {
    if (await hasModule(req.user, 'payroll', req.method)) req.user = { ...req.user, role: 'admin' };
    next();
  } catch (error) {
    next(error);
  }
};
const listGuard = requireModule('payroll', (user) =>
  ['admin', 'superadmin', 'super admin', 'hr'].includes(String(user?.role || '').toLowerCase()));

// Summary & helper endpoints (before /:id)
router.get('/mine',                             authMiddleware, ctrl.getMyAdvances);
router.get('/summary',                          authMiddleware, ctrl.getAdvanceSummary);
router.get('/employees',                        authMiddleware, ctrl.getEmployeesForDropdown);
router.get('/installments/pending/:year/:month', authMiddleware, ctrl.getPendingInstallments);

// CRUD
router.get('/',      authMiddleware, asPayroll, listGuard, ctrl.getAdvances);
router.get('/:id',   authMiddleware, asPayroll, ctrl.getAdvance);
router.post('/',     authMiddleware, asPayroll, ctrl.createAdvance);
router.put('/:id',   authMiddleware, asPayroll, ctrl.updateAdvance);
router.delete('/:id', authMiddleware, asPayroll, ctrl.deleteAdvance);

module.exports = router;
