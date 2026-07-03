const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

// Mount on /auth
router.get('/users', isAuthenticated, hasRole(['owner']), userController.getUsers);
router.post('/users/add', isAuthenticated, hasRole(['owner']), userController.createUser);
router.post('/users/edit', isAuthenticated, hasRole(['owner']), userController.editUser);
router.post('/users/change-password', isAuthenticated, hasRole(['owner']), userController.changePassword);
router.get('/users/delete/:id', isAuthenticated, hasRole(['owner']), userController.removeUser);

module.exports = router;
