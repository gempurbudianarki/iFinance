const Transfer = require('../models/transferModel');
const Branch = require('../models/branchModel');
const Finance = require('../models/financeModel');
const db = require('../config/db');
const AuditLog = require('../models/auditModel');

exports.getTransfersPage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        
        const transfers = await Transfer.getAll(branchId) || [];
        const products = await Finance.getProductsByBranch(branchId) || [];
        const branches = await Branch.getAll() || [];

        res.render('transfers', {
            transfers,
            products,
            branches,
            user: {
                name: req.session.userName,
                role: req.session.userRole,
                branchId: branchId
            }
        });
    } catch (error) {
        res.status(500).send("Gagal memuat halaman transfer stok: " + error.message);
    }
};

exports.executeTransfer = async (req, res) => {
    try {
        const userRole = req.session.userRole;
        const userBranchId = req.session.branchId;

        let { product_id, from_branch_id, to_branch_id, quantity } = req.body;

        // Security check: manager can only transfer from their own branch
        if (userRole !== 'owner') {
            from_branch_id = userBranchId;
        }

        if (parseInt(from_branch_id) === parseInt(to_branch_id)) {
            return res.status(400).send('Cabang asal dan tujuan tidak boleh sama.');
        }

        // Security check: Verify that product belongs to the source branch
        const [prodRows] = await db.query('SELECT branch_id, model_name, variant FROM products WHERE id = ?', [product_id]);
        if (prodRows.length === 0 || prodRows[0].branch_id !== parseInt(from_branch_id)) {
            return res.status(403).send('Akses ditolak: Produk tidak terdaftar di cabang asal.');
        }

        await Transfer.create(product_id, from_branch_id, to_branch_id, quantity);

        // Audit Log
        AuditLog.log(
            req.session.userId,
            req.session.userName,
            req.session.userRole,
            'Stock Transferred',
            `Mentransfer ${quantity} unit ${prodRows[0].model_name} (${prodRows[0].variant}) dari Cabang ID ${from_branch_id} ke Cabang ID ${to_branch_id}`,
            req.ip
        );

        res.redirect('/finance/transfers');
    } catch (error) {
        res.status(500).send("Gagal memproses transfer stok: " + error.message);
    }
};
