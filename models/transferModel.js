const db = require('../config/db');

const Transfer = {
    getAll: async (branchId = null) => {
        let query = `
            SELECT t.*, p.model_name, p.variant, b1.name as from_branch_name, b2.name as to_branch_name
            FROM stock_transfers t
            JOIN products p ON t.product_id = p.id
            JOIN branches b1 ON t.from_branch_id = b1.id
            JOIN branches b2 ON t.to_branch_id = b2.id
        `;
        if (branchId) {
            query += ` WHERE t.from_branch_id = ${db.escape(branchId)} OR t.to_branch_id = ${db.escape(branchId)}`;
        }
        query += ' ORDER BY t.transfer_date DESC';
        const [rows] = await db.query(query);
        return rows;
    },

    create: async (productId, fromBranchId, toBranchId, quantity) => {
        if (parseInt(fromBranchId) === parseInt(toBranchId)) {
            throw new Error('Cabang asal dan cabang tujuan tidak boleh sama.');
        }

        // 1. Get source product details
        const [sourceProd] = await db.query('SELECT model_name, variant, cost_price, selling_price, stock FROM products WHERE id = ?', [productId]);
        if (sourceProd.length === 0) throw new Error('Produk sumber tidak ditemukan');
        if (sourceProd[0].stock < quantity) throw new Error('Stok cabang asal tidak mencukupi untuk transfer ini');

        const { model_name, variant, cost_price, selling_price } = sourceProd[0];

        // 2. Reduce stock at source product
        await db.query('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, productId]);

        // 3. Find if product exists at target branch
        const [targetProd] = await db.query(
            'SELECT id FROM products WHERE branch_id = ? AND model_name = ? AND variant = ?',
            [toBranchId, model_name, variant]
        );

        if (targetProd.length > 0) {
            // Increase stock
            await db.query('UPDATE products SET stock = stock + ? WHERE id = ?', [quantity, targetProd[0].id]);
        } else {
            // Create product at target branch
            await db.query(
                'INSERT INTO products (branch_id, model_name, variant, cost_price, selling_price, stock) VALUES (?, ?, ?, ?, ?, ?)',
                [toBranchId, model_name, variant, cost_price, selling_price, quantity]
            );
        }

        // 4. Record stock transfer log as Completed
        await db.query(
            'INSERT INTO stock_transfers (product_id, from_branch_id, to_branch_id, quantity, status) VALUES (?, ?, ?, ?, ?)',
            [productId, fromBranchId, toBranchId, quantity, 'Completed']
        );
    }
};

module.exports = Transfer;
