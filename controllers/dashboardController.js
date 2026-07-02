const Finance = require('../models/financeModel');
const Branch = require('../models/branchModel');

exports.getDashboard = async (req, res) => {
    try {
        const userRole = req.session.userRole;
        const userBranchId = req.session.branchId;
        
        let branchId = req.query.branch_id || null;
        if (userRole === 'manager') {
            branchId = userBranchId;
        }

        const summary = await Finance.getSummary(branchId);
        const branches = await Branch.getAll() || [];
        const products = await Finance.getProductsByBranch(branchId) || [];
        const chartData = await Finance.getMonthlyChartData() || [];

        // PASTIKAN BARIS INI MENGGUNAKAN res.render BUKAN res.send
        res.render('dashboard', { 
            summary, 
            branches, 
            products,
            selectedBranch: branchId, 
            chartData,
            user: {
                name: req.session.userName,
                role: userRole,
                branchId: userBranchId
            }
        });
    } catch (error) {
        res.status(500).send(error.message);
    }
};