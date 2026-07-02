const User = require('../models/userModel');
const Branch = require('../models/branchModel');
const bcrypt = require('bcryptjs');

exports.getUsers = async (req, res) => {
    try {
        // Safeguard: Only owners can manage accounts
        if (req.session.userRole !== 'owner') {
            return res.status(403).send('Akses ditolak: Hanya pemilik toko yang dapat mengelola akun pengguna.');
        }

        const users = await User.getAll() || [];
        const branches = await Branch.getAll() || [];
        
        res.render('users', {
            users,
            branches,
            user: {
                name: req.session.userName,
                role: req.session.userRole,
                branchId: req.session.branchId
            }
        });
    } catch (error) {
        res.status(500).send("Gagal memuat manajemen akun pengguna: " + error.message);
    }
};

exports.createUser = async (req, res) => {
    try {
        if (req.session.userRole !== 'owner') {
            return res.status(403).send('Akses ditolak.');
        }

        const { name, email, password, role, branch_id } = req.body;
        
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        await User.create(name, email, hashedPassword, role, branch_id);
        res.redirect('/auth/users');
    } catch (error) {
        res.status(500).send("Gagal mendaftarkan akun baru: " + error.message);
    }
};

exports.editUser = async (req, res) => {
    try {
        if (req.session.userRole !== 'owner') {
            return res.status(403).send('Akses ditolak.');
        }

        const { id, name, email, role, branch_id } = req.body;
        await User.update(id, name, email, role, branch_id);
        res.redirect('/auth/users');
    } catch (error) {
        res.status(500).send("Gagal memperbarui informasi akun: " + error.message);
    }
};

exports.changePassword = async (req, res) => {
    try {
        if (req.session.userRole !== 'owner') {
            return res.status(403).send('Akses ditolak.');
        }

        const { id, new_password } = req.body;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(new_password, salt);
        
        await User.updatePassword(id, hashedPassword);
        res.redirect('/auth/users');
    } catch (error) {
        res.status(500).send("Gagal memperbarui password keamanan: " + error.message);
    }
};

exports.removeUser = async (req, res) => {
    try {
        if (req.session.userRole !== 'owner') {
            return res.status(403).send('Akses ditolak.');
        }

        const { id } = req.params;
        // Protect the current logged in user from self deletion
        if (parseInt(id) === parseInt(req.session.userId)) {
            return res.status(400).send('Kesalahan: Anda tidak dapat menghapus akun Anda sendiri yang sedang aktif.');
        }

        await User.delete(id);
        res.redirect('/auth/users');
    } catch (error) {
        res.status(500).send("Gagal menghapus akun pengguna: " + error.message);
    }
};
