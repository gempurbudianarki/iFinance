const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

router.get('/audit-logs', isAuthenticated, hasRole(['owner']), auditController.getAuditLogsPage);

module.exports = router;
