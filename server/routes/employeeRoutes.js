const express = require('express');
const router = express.Router();
const {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    bulkCreateEmployees,
    updateEmployee,
    deleteEmployee
} = require('../controller/employeeController');
const { requireAuth, requirePermission } = require('../middleware/authMiddleware');

router.get('/employees', requireAuth, requirePermission('employees', 'view'), getAllEmployees);
router.post('/employees/bulk-import', requireAuth, requirePermission('employees', 'add'), bulkCreateEmployees);
router.get('/employees/:id', requireAuth, requirePermission('employees', 'view'), getEmployeeById);
router.post('/employees', requireAuth, requirePermission('employees', 'add'), createEmployee);
router.put('/employees/:id', requireAuth, requirePermission('employees', 'edit'), updateEmployee);
router.delete('/employees/:id', requireAuth, requirePermission('employees', 'edit'), deleteEmployee);

module.exports = router;
