const express = require('express');
const router = express.Router();
const branchController = require('../controllers/branchController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

// Pemetaan endpoint manajemen cabang toko (Hanya satu deklarasi controller)
router.get('/', isAuthenticated, hasRole(['owner', 'manager']), branchController.getBranches);
router.post('/add', isAuthenticated, hasRole(['owner']), branchController.createBranch);
router.post('/edit', isAuthenticated, hasRole(['owner']), branchController.editBranch);
router.get('/delete/:id', isAuthenticated, hasRole(['owner']), branchController.removeBranch);

module.exports = router;