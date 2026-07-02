const Transfer = require('../models/transferModel');
const Branch = require('../models/branchModel');
const Finance = require('../models/financeModel');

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
        if (userRole === 'manager') {
            from_branch_id = userBranchId;
        }

        if (parseInt(from_branch_id) === parseInt(to_branch_id)) {
            return res.status(400).send('Cabang asal dan tujuan tidak boleh sama.');
        }

        await Transfer.create(product_id, from_branch_id, to_branch_id, quantity);
        res.redirect('/finance/transfers');
    } catch (error) {
        res.status(500).send("Gagal memproses transfer stok: " + error.message);
    }
};
