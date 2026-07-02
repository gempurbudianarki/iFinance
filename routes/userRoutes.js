const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { isAuthenticated, hasRole } = require('../middleware/authMiddleware');

// Mount on /auth
router.get('/users', isAuthenticated, hasRole(['owner']), userController.getUsers);
router.post('/users/add', isAuthenticated, userController.createUser);
router.post('/users/edit', isAuthenticated, userController.editUser);
router.post('/users/change-password', isAuthenticated, userController.changePassword);
router.get('/users/delete/:id', isAuthenticated, userController.removeUser);

module.exports = router;
