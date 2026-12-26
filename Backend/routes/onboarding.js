const express = require('express');
const router = express.Router();
const onboardingController = require('./controllers/onboardingController');
const cnicDocumentController = require('./controllers/cnicDocumentController');
const debugController = require('./controllers/debugController');
const authMiddleware = require('../middleware/auth');
const { requirePermission } = require('../middleware/permissions');

// Employees may change their own contact details, nothing else.
const SELF_FIELDS = ['email', 'phone', 'personal_phone', 'address'];
const ownContactDetails = (req) =>
  Number(req.params.id) === Number(req.user?.employeeId) &&
  Object.keys(req.body || {}).every((key) => SELF_FIELDS.includes(key));
// const employeeProfilePictureRoutes = require('../routes/employeeProfilePicture');

// GET - Return the next unused employee numeric ID
router.get('/next-employee-id', onboardingController.getNextEmployeeId);

// GET - Check if employee ID exists and get next available ID
router.get('/check-employee-id/:numericId', onboardingController.checkEmployeeIdAvailability);

// router.use('/employees', employeeProfilePictureRoutes);

// POST - Create new employee
router.post('/employees', authMiddleware, requirePermission('create_employee'), onboardingController.createEmployee);

// GET - Get all employees
router.get('/employees', onboardingController.getAllEmployees);
router.get('/all-employees', onboardingController.getAllEmployees); // Alias for compatibility

// GET - Get employee by ID
router.get('/employees/:id', onboardingController.getEmployeeById);

// PUT - Update employee
router.put('/employees/:id', authMiddleware, requirePermission('edit_employee', { self: ownContactDetails }), onboardingController.updateEmployee);

// DELETE - Delete employee
router.delete('/employees/:id', authMiddleware, requirePermission('delete_employee'), onboardingController.deleteEmployee);

// GET - Get onboarding progress
router.get('/employees/:id/progress', onboardingController.getOnboardingProgress);

// ============================================================
// CNIC Document Endpoints
// ============================================================
// GET - Get CNIC document for employee
router.get('/employees/:employeeId/cnic-document', cnicDocumentController.getEmployeeCnicDocument);

// PUT - Update CNIC document
router.put('/employees/:employeeId/cnic-document', authMiddleware, requirePermission('edit_employee'), cnicDocumentController.updateEmployeeCnicDocument);

// GET - Get employees with expiring CNIC (within days threshold)
router.get('/cnic-documents/expiring', cnicDocumentController.getExpiringCnicDocuments);

// GET - Get employees with expired CNIC
router.get('/cnic-documents/expired', cnicDocumentController.getExpiredCnicDocuments);

// DEBUG ENDPOINTS
router.get('/debug/resources', debugController.debugDynamicResources);
router.get('/debug/employee/:id/resources', debugController.debugEmployeeResources);

module.exports = router;
