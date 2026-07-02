const db = require('../config/db');

const Branch = {
    getAll: async () => {
        const [rows] = await db.query('SELECT * FROM branches');
        return rows;
    },
    create: async (name, address) => {
        const [result] = await db.query('INSERT INTO branches (name, address) VALUES (?, ?)', [name, address]);
        return result.insertId;
    },

    // Memperbarui Informasi Nama dan Alamat Lokasi Cabang Toko
    updateBranch: async (id, name, location) => {
        const db = require('../config/db');
        return await db.query(
            'UPDATE branches SET name = ?, location = ? WHERE id = ?',
            [name, location, id]
        );
    },

    // Menghapus Cabang Toko dari Sistem Manajemen Ritel
    deleteBranch: async (id) => {
        const db = require('../config/db');
        return await db.query('DELETE FROM branches WHERE id = ?', [id]);
    },
};


module.exports = Branch;