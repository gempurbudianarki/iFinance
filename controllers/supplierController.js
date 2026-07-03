const Supplier = require('../models/supplierModel');
const Branch = require('../models/branchModel');
const Finance = require('../models/financeModel');
const db = require('../config/db');

exports.getSuppliersPage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        
        const suppliers = await Supplier.getAllSuppliers() || [];
        const purchaseOrders = await Supplier.getAllPurchaseOrders(branchId) || [];
        const products = await Finance.getProductsByBranch(branchId) || [];
        
        let branches = [];
        if (req.session.userRole === 'owner') {
            branches = await Branch.getAll() || [];
        } else {
            const allBranches = await Branch.getAll() || [];
            branches = allBranches.filter(b => b.id === req.session.branchId);
        }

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
        const AuditLog = require('../models/auditModel');
        
        let { branch_id, product_id, supplier_id, quantity, cost_price, imeis } = req.body;
        
        // Secure branch assignment
        if (userRole !== 'owner') {
            branch_id = userBranchId;
        }

        // Security check: Verify product exists and belongs to the selected branch
        const [prodRows] = await db.query('SELECT branch_id, model_name, variant, selling_price FROM products WHERE id = ?', [product_id]);
        if (prodRows.length === 0 || prodRows[0].branch_id !== parseInt(branch_id)) {
            return res.status(403).send('Akses ditolak: Produk tidak terdaftar di cabang tersebut.');
        }

        // 1. Validasi Margin Keuntungan Negatif
        if (parseFloat(cost_price) > parseFloat(prodRows[0].selling_price)) {
            return res.status(400).send(`Gagal memproses PO: Harga modal restok (Rp ${parseFloat(cost_price).toLocaleString('id-ID')}) tidak boleh melebihi harga jual saat ini (Rp ${parseFloat(prodRows[0].selling_price).toLocaleString('id-ID')}).`);
        }

        // 2. Validasi Jumlah IMEI sesuai Qty
        const imeiList = (imeis || '').split(',').map(i => i.trim()).filter(i => i.length > 0);
        if (imeiList.length !== parseInt(quantity)) {
            return res.status(400).send(`Gagal memproses PO: Jumlah IMEI yang diinput (${imeiList.length}) harus sama dengan Qty restok (${quantity}).`);
        }

        await Supplier.createPurchaseOrder(branch_id, product_id, supplier_id, quantity, cost_price, imeis);

        // Audit Log
        AuditLog.log(
            req.session.userId,
            req.session.userName,
            req.session.userRole,
            'Restock Processed',
            `Menerima pasokan ${quantity} unit ${prodRows[0].model_name} (${prodRows[0].variant}) [IMEI: ${imeis}] dari Supplier ID ${supplier_id}`,
            req.ip
        );

        res.redirect('/finance/suppliers');
    } catch (error) {
        res.status(500).send("Gagal memproses transaksi restok pasokan: " + error.message);
    }
};
