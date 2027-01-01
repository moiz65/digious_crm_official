/**
 * Client Routes (alias for customers table, invoice UI format)
 *
 * GET  /api/v1/clients       – list customers as clients { id, name, email, phone, address }
 * POST /api/v1/clients       – create a new customer/client
 */

const express = require('express');
const router = express.Router();
const invoiceCtrl = require('./controllers/invoiceController');
const customerCtrl = require('./controllers/customerController');
const authMiddleware = require('../middleware/auth');
const { requireModule } = require('../middleware/permissions');

const adminGuard = requireModule('sales', (user) =>
  ['admin', 'administration', 'sales'].includes(String(user?.role || '').toLowerCase()));

router.get('/', authMiddleware, adminGuard, invoiceCtrl.getClients);
router.post('/', authMiddleware, adminGuard, customerCtrl.createCustomer);

module.exports = router;
