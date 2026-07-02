const Branch = require('../models/branchModel');

// 1. Menampilkan daftar cabang aktif
exports.getBranches = async (req, res) => {
    try {
        const branches = await Branch.getAll() || [];
        res.render('branches', { branches });
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 2. Membuat data cabang baru
exports.createBranch = async (req, res) => {
    try {
        const { name, location } = req.body;
        await Branch.create(name, location);
        res.redirect('/branches');
    } catch (error) {
        res.status(500).send(error.message);
    }
};

// 3. Memproses pengubahan identitas ruko cabang
exports.editBranch = async (req, res) => {
    try {
        const { id, name, location } = req.body;
        await Branch.updateBranch(id, name, location);
        res.redirect('/branches');
    } catch (error) {
        res.status(500).send("Gagal memperbarui informasi cabang: " + error.message);
    }
};

// 4. Memproses penutupan atau penghapusan ruko cabang
exports.removeBranch = async (req, res) => {
    try {
        const { id } = req.params;
        await Branch.deleteBranch(id);
        res.redirect('/branches');
    } catch (error) {
        res.status(500).send("Gagal menghapus cabang toko: " + error.message);
    }
};