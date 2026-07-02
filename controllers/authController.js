const db = require('../config/db');
const bcrypt = require('bcryptjs');

exports.getLogin = (req, res) => {
    res.render('login', { error: null });
};

exports.postLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.render('login', { error: 'Email atau password salah.' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        
        if (!isMatch) {
            return res.render('login', { error: 'Email atau password salah.' });
        }

        // Menyimpan data penting ke dalam session server
        req.session.userId = user.id;
        req.session.userName = user.name;
        req.session.userRole = user.role;
        req.session.branchId = user.branch_id;

        res.redirect('/');
    } catch (error) {
        res.status(500).send(error.message);
    }
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/auth/login');
    });
};