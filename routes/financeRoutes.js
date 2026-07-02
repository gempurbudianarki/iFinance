const express = require('express');
const router = express.Router();
const financeController = require('../controllers/financeController');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Alamat: http://localhost:3000/finance/dashboard
router.get('/dashboard', isAuthenticated, financeController.getDashboardPage);

// Alamat: http://localhost:3000/finance
router.get('/', isAuthenticated, financeController.getFinancePage);

// Jalur Aksi Form Input
router.post('/product/add', isAuthenticated, financeController.createProduct);
router.post('/income', isAuthenticated, financeController.addIncome);
router.post('/expense', isAuthenticated, financeController.addExpense);

// Jalur Log & Excel
router.get('/logs', isAuthenticated, financeController.getLogsPage);
router.get('/export/excel', isAuthenticated, financeController.exportExcel);

// Jalur CRUD Karyawan (Alamat: http://localhost:3000/finance/employees)
router.get('/employees', isAuthenticated, financeController.getEmployeePage);
router.post('/employees/add', isAuthenticated, financeController.addEmployee);
router.post('/employees/edit', isAuthenticated, financeController.editEmployee);
router.get('/employees/delete/:id', isAuthenticated, financeController.removeEmployee);
router.post('/salary/pay', isAuthenticated, financeController.processSalary);

// Jalur CRUD Produk Gudang & Biaya Operasional
router.post('/product/edit', isAuthenticated, financeController.editProduct);
router.get('/product/delete/:id', isAuthenticated, financeController.removeProduct);
router.post('/expense/edit', isAuthenticated, financeController.editExpense);
router.get('/expense/delete/:id', isAuthenticated, financeController.removeExpense);

module.exports = router;