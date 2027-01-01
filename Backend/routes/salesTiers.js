// Backend/routes/salesTiers.js

const express = require('express');
const router = express.Router();
const ctrl = require('./controllers/salesTierController');
const authMiddleware = require('../middleware/auth');
const { requireModule, hrDelegate } = require('../middleware/permissions');

router.use(authMiddleware, hrDelegate);

// HR/Admin guard
const hrGuard = requireModule('sales', (user) =>
  ['admin', 'administration', 'hr'].includes(String(user?.role || '').toLowerCase()) ||
  String(user?.department || '').toLowerCase() === 'hr');

// ═══════════════ TIERS ═══════════════
router.get   ('/tiers',           authMiddleware, ctrl.getTiers);
router.post  ('/tiers',           authMiddleware, hrGuard, ctrl.createTier);
router.put   ('/tiers/:id',       authMiddleware, hrGuard, ctrl.updateTier);
router.delete('/tiers/:id',       authMiddleware, hrGuard, ctrl.deleteTier);

// ═══════════════ SALES EMPLOYEES ═══════════════
router.get   ('/employees',            authMiddleware, ctrl.getSalesEmployees);
router.post  ('/employees',            authMiddleware, hrGuard, ctrl.assignEmployee);
router.delete('/employees/:employeeId', authMiddleware, hrGuard, ctrl.removeSalesEmployee);
router.post  ('/employees/bulk',         authMiddleware, hrGuard, ctrl.bulkAssignEmployees);

// ═══════════════ QUARTERS ═══════════════
router.get   ('/quarters',                    authMiddleware, ctrl.getQuarters);
router.post  ('/quarters',                    authMiddleware, hrGuard, ctrl.createQuarter);
router.put   ('/quarters/:id',                authMiddleware, hrGuard, ctrl.updateQuarter);
router.delete('/quarters/:id',                authMiddleware, hrGuard, ctrl.deleteQuarter);
router.post  ('/quarters/:id/evaluate',       authMiddleware, hrGuard, ctrl.evaluateQuarter);
router.get   ('/quarters/:id/preview',        authMiddleware, hrGuard, ctrl.previewQuarter);

// ═══════════════ PERFORMANCE ═══════════════
router.get('/performance',              authMiddleware, ctrl.getQuarterPerformance);
router.get('/tier-history/:employeeId', authMiddleware, ctrl.getTierHistory);

module.exports = router;