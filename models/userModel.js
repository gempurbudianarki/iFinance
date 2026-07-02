const db = require('../config/db');

const User = {
    getAll: async () => {
        const query = `
            SELECT u.id, u.name, u.email, u.role, u.branch_id, b.name as branch_name, u.created_at
            FROM users u
            LEFT JOIN branches b ON u.branch_id = b.id
            ORDER BY u.role ASC, u.name ASC
        `;
        const [rows] = await db.query(query);
        return rows;
    },

    create: async (name, email, hashedPassword, role, branchId) => {
        const query = `
            INSERT INTO users (name, email, password, role, branch_id)
            VALUES (?, ?, ?, ?, ?)
        `;
        const [result] = await db.query(query, [name, email, hashedPassword, role, branchId || null]);
        return result.insertId;
    },

    update: async (id, name, email, role, branchId) => {
        const query = `
            UPDATE users
            SET name = ?, email = ?, role = ?, branch_id = ?
            WHERE id = ?
        `;
        return await db.query(query, [name, email, role, branchId || null, id]);
    },

    updatePassword: async (id, hashedPassword) => {
        const query = `
            UPDATE users
            SET password = ?
            WHERE id = ?
        `;
        return await db.query(query, [hashedPassword, id]);
    },

    delete: async (id) => {
        return await db.query('DELETE FROM users WHERE id = ?', [id]);
    }
};

module.exports = User;
