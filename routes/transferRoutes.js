const express = require('express');
const router = express.Router();
const transferController = require('../controllers/transferController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

// Mount on /finance
router.get('/transfers', isAuthenticated, hasRole(['owner', 'manager']), transferController.getTransfersPage);
router.post('/transfers/add', isAuthenticated, hasRole(['owner', 'manager']), transferController.executeTransfer);
router.post('/transfers/approve', isAuthenticated, hasRole(['owner', 'manager']), transferController.approveTransfer);

module.exports = router;
