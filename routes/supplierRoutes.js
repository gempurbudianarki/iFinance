const express = require('express');
const router = express.Router();
const supplierController = require('../controllers/supplierController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

// Mount on /finance
router.get('/suppliers', isAuthenticated, hasRole(['owner', 'manager']), supplierController.getSuppliersPage);
router.post('/suppliers/add', isAuthenticated, hasRole(['owner', 'manager']), supplierController.addSupplier);
router.post('/suppliers/edit', isAuthenticated, hasRole(['owner', 'manager']), supplierController.editSupplier);
router.get('/suppliers/delete/:id', isAuthenticated, hasRole(['owner', 'manager']), supplierController.removeSupplier);
router.post('/suppliers/restock', isAuthenticated, hasRole(['owner', 'manager']), supplierController.processRestock);

module.exports = router;
