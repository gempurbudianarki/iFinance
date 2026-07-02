const Supplier = require('../models/supplierModel');
const Branch = require('../models/branchModel');
const Finance = require('../models/financeModel');

exports.getSuppliersPage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        
        const suppliers = await Supplier.getAllSuppliers() || [];
        const purchaseOrders = await Supplier.getAllPurchaseOrders(branchId) || [];
        const products = await Finance.getProductsByBranch(branchId) || [];
        const branches = await Branch.getAll() || [];

        res.render('suppliers', {
            suppliers,
            purchaseOrders,
            products,
            branches,
            user: {
                name: req.session.userName,
                role: req.session.userRole,
                branchId: branchId
            }
        });
    } catch (error) {
        res.status(500).send("Gagal memuat halaman supplier & restok: " + error.message);
    }
};

exports.addSupplier = async (req, res) => {
    try {
        const { name, contact, address } = req.body;
        await Supplier.createSupplier(name, contact, address);
        res.redirect('/finance/suppliers');
    } catch (error) {
        res.status(500).send("Gagal menambah data supplier: " + error.message);
    }
};

exports.editSupplier = async (req, res) => {
    try {
        const { id, name, contact, address } = req.body;
        await Supplier.updateSupplier(id, name, contact, address);
        res.redirect('/finance/suppliers');
    } catch (error) {
        res.status(500).send("Gagal mengubah data supplier: " + error.message);
    }
};

exports.removeSupplier = async (req, res) => {
    try {
        const { id } = req.params;
        await Supplier.deleteSupplier(id);
        res.redirect('/finance/suppliers');
    } catch (error) {
        res.status(500).send("Gagal menghapus supplier: " + error.message);
    }
};

exports.processRestock = async (req, res) => {
    try {
        const userRole = req.session.userRole;
        const userBranchId = req.session.branchId;
        
        let { branch_id, product_id, supplier_id, quantity, cost_price } = req.body;
        
        // Secure branch assignment
        if (userRole === 'manager') {
            branch_id = userBranchId;
        }

        await Supplier.createPurchaseOrder(branch_id, product_id, supplier_id, quantity, cost_price);
        res.redirect('/finance/suppliers');
    } catch (error) {
        res.status(500).send("Gagal memproses transaksi restok pasokan: " + error.message);
    }
};
