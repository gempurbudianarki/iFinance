const db = require('../config/db');

const AuditLog = {
    // Record a new action to audit trail
    log: async (userId, userName, userRole, action, details, ipAddress = null) => {
        try {
            await db.query(
                'INSERT INTO audit_logs (user_id, user_name, user_role, action, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
                [userId || null, userName || 'Guest', userRole || 'Guest', action, details, ipAddress]
            );
        } catch (error) {
            console.error('Gagal menulis log audit:', error.message);
        }
    },

    // Retrieve all audit logs ordered by time
    getAll: async () => {
        const [rows] = await db.query(
            'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 500'
        );
        return rows;
    }
};

module.exports = AuditLog;
