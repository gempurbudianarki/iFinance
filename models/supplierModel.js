const db = require('../config/db');

const Supplier = {
    // Supplier CRUD
    getAllSuppliers: async () => {
        const [rows] = await db.query('SELECT * FROM suppliers ORDER BY name ASC');
        return rows;
    },

    createSupplier: async (name, contact, address) => {
        const [result] = await db.query(
            'INSERT INTO suppliers (name, contact, address) VALUES (?, ?, ?)',
            [name, contact, address]
        );
        return result.insertId;
    },

    updateSupplier: async (id, name, contact, address) => {
        return await db.query(
            'UPDATE suppliers SET name = ?, contact = ?, address = ? WHERE id = ?',
            [name, contact, address, id]
        );
    },

    deleteSupplier: async (id) => {
        return await db.query('DELETE FROM suppliers WHERE id = ?', [id]);
    },

    // Purchase Orders (Restocking)
    getAllPurchaseOrders: async (branchId = null) => {
        let query = `
            SELECT po.*, p.model_name, p.variant, s.name as supplier_name, b.name as branch_name
            FROM purchase_orders po
            JOIN products p ON po.product_id = p.id
            JOIN suppliers s ON po.supplier_id = s.id
            JOIN branches b ON po.branch_id = b.id
        `;
        if (branchId) {
            query += ' WHERE po.branch_id = ' + db.escape(branchId);
        }
        query += ' ORDER BY po.purchase_date DESC';
        const [rows] = await db.query(query);
        return rows;
    },

    createPurchaseOrder: async (branchId, productId, supplierId, quantity, costPrice, imeis = '') => {
        // 1. Insert purchase order
        await db.query(
            'INSERT INTO purchase_orders (branch_id, product_id, supplier_id, quantity, cost_price) VALUES (?, ?, ?, ?, ?)',
            [branchId, productId, supplierId, quantity, costPrice]
        );

        // 2. Increase stock of the product
        await db.query(
            'UPDATE products SET stock = stock + ? WHERE id = ?',
            [quantity, productId]
        );

        // 3. Auto-capitalize to capital log
        const totalValue = parseFloat(costPrice) * parseInt(quantity);
        const [prod] = await db.query('SELECT model_name, variant FROM products WHERE id = ?', [productId]);
        const details = prod.length > 0 ? `${prod[0].model_name} ${prod[0].variant}` : 'iPhone';
        
        await db.query(
            'INSERT INTO capitals (branch_id, amount, description) VALUES (?, ?, ?)',
            [branchId, totalValue, `Restok barang dari supplier otomatis: ${details} (${quantity} unit)`]
        );

        // 4. Record IMEIs in product_items
        if (imeis && imeis.trim().length > 0) {
            const imeiList = imeis.split(',').map(i => i.trim()).filter(i => i.length > 0);
            if (imeiList.length > 0) {
                const values = imeiList.map(imei => [productId, imei, 'Available', null]);
                await db.query(
                    'INSERT INTO product_items (product_id, imei, status, income_id) VALUES ?',
                    [values]
                );
            }
        }
    }
};

module.exports = Supplier;
