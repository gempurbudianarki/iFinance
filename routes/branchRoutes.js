const express = require('express');
const router = express.Router();
const branchController = require('../controllers/branchController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Pemetaan endpoint manajemen cabang toko (Hanya satu deklarasi controller)
router.get('/', isAuthenticated, branchController.getBranches);
router.post('/add', isAuthenticated, branchController.createBranch);
router.post('/edit', isAuthenticated, branchController.editBranch);
router.get('/delete/:id', isAuthenticated, branchController.removeBranch);

module.exports = router;