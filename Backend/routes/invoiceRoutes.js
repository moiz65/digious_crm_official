/**
 * Invoice Routes
 *
 * GET    /api/v1/invoices              – list invoices (search, filters, stats)
 * GET    /api/v1/invoices/stats        – summary stats
 * GET    /api/v1/invoices/:id          – single invoice with items
 * POST   /api/v1/invoices              – create invoice
 * PUT    /api/v1/invoices/:id          – update invoice
 * PATCH  /api/v1/invoices/:id/status   – update status / paid amount
 * DELETE /api/v1/invoices/:id          – delete invoice
 */

const express = require('express');
const router = express.Router();
const ctrl = require('./controllers/invoiceController');
const authMiddleware = require('../middleware/auth');
const { requireModule } = require('../middleware/permissions');

const adminGuard = requireModule('sales', (user) =>
  ['admin', 'administration', 'sales'].includes(String(user?.role || '').toLowerCase()));

router.get('/stats', authMiddleware, adminGuard, ctrl.getInvoiceStats);
router.get('/', authMiddleware, adminGuard, ctrl.getInvoices);
router.get('/:id', authMiddleware, adminGuard, ctrl.getInvoiceById);
router.post('/', authMiddleware, adminGuard, ctrl.createInvoice);
router.post('/:id/send', authMiddleware, adminGuard, ctrl.sendSuperInvoice);
router.put('/:id', authMiddleware, adminGuard, ctrl.updateInvoice);
router.patch('/:id/status', authMiddleware, adminGuard, ctrl.updateInvoiceStatus);
router.delete('/:id', authMiddleware, adminGuard, ctrl.deleteInvoice);


module.exports = router;
