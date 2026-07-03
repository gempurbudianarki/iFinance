const db = require('../config/db');

const Finance = {
    getSummary: async (branchId = null) => {
        try {
            let branchQueryTotal = '';
            let branchQueryIncome = '';
            let branchQueryExpense = '';

            if (branchId) {
                branchQueryTotal = ' WHERE branch_id = ' + db.escape(branchId);
                branchQueryIncome = ' WHERE branch_id = ' + db.escape(branchId);
                branchQueryExpense = ' WHERE branch_id = ' + db.escape(branchId);
            }

            const [capitalRow] = await db.query('SELECT SUM(amount) as total_capital FROM capitals' + branchQueryTotal);
            const [incomeRow] = await db.query('SELECT SUM(total_selling_price) as total_income, SUM(profit) as gross_profit FROM incomes' + branchQueryIncome);
            const [expenseRow] = await db.query('SELECT SUM(amount) as total_expense FROM expenses' + branchQueryExpense);

            // Memberikan nilai default 0 jika hasil query NULL / Kosong
            const totalCapital = capitalRow[0] && capitalRow[0].total_capital ? parseFloat(capitalRow[0].total_capital) : 0;
            const totalIncome = incomeRow[0] && incomeRow[0].total_income ? parseFloat(incomeRow[0].total_income) : 0;
            const grossProfit = incomeRow[0] && incomeRow[0].gross_profit ? parseFloat(incomeRow[0].gross_profit) : 0;
            const totalExpense = expenseRow[0] && expenseRow[0].total_expense ? parseFloat(expenseRow[0].total_expense) : 0;
            
            const netProfit = grossProfit - totalExpense;
            const currentCapital = totalCapital - totalExpense + totalIncome;

            return { totalCapital, currentCapital, totalIncome, grossProfit, totalExpense, netProfit };
        } catch (error) {
            // Jika terjadi error database, kembalikan objek default agar sistem tidak crash
            return { totalCapital: 0, currentCapital: 0, totalIncome: 0, grossProfit: 0, totalExpense: 0, netProfit: 0 };
        }
    },

    getMonthlyChartData: async (branchId = null) => {
        let branchFilter = '';
        const params = [];
        if (branchId) {
            branchFilter = ' WHERE branch_id = ?';
            params.push(branchId);
        }
        const query = `
            SELECT 
                DATE_FORMAT(transaction_date, '%M %Y') as month,
                SUM(total_selling_price) as income,
                SUM(profit) as profit
            FROM incomes
            ${branchFilter}
            GROUP BY DATE_FORMAT(transaction_date, '%M %Y'), YEAR(transaction_date), MONTH(transaction_date)
            ORDER BY MIN(transaction_date) ASC
        `;
        const [rows] = await db.query(query, params);
        return rows;
    },

    getProductsByBranch: async (branchId = null) => {
        if (branchId) {
            const [rows] = await db.query('SELECT * FROM products WHERE branch_id = ? AND stock > 0', [branchId]);
            return rows;
        }
        const [rows] = await db.query('SELECT p.*, b.name as branch_name FROM products p JOIN branches b ON p.branch_id = b.id WHERE p.stock > 0');
        return rows;
    },

    addProduct: async (branchId, modelName, variant, costPrice, sellingPrice, stock) => {
        const [result] = await db.query(
            'INSERT INTO products (branch_id, model_name, variant, cost_price, selling_price, stock) VALUES (?, ?, ?, ?, ?, ?)',
            [branchId, modelName, variant, costPrice, sellingPrice, stock]
        );
        const totalCostValue = parseFloat(costPrice) * parseInt(stock);
        await db.query(
            'INSERT INTO capitals (branch_id, amount, description) VALUES (?, ?, ?)',
            [branchId, totalCostValue, `Kapitalisasi modal awal otomatis untuk stok barang: ${modelName} ${variant} (${stock} unit)`]
        );
        return result.insertId;
    },

    addIncome: async (branchId, productId, quantity, employeeId = null) => {
        const [product] = await db.query('SELECT cost_price, selling_price, stock FROM products WHERE id = ?', [productId]);
        if (product.length === 0) throw new Error('Produk iPhone tidak ditemukan');
        if (product[0].stock < quantity) throw new Error('Stok iPhone tidak mencukupi untuk transaksi ini');

        const cost = product[0].cost_price;
        const sell = product[0].selling_price;
        const totalCost = cost * quantity;
        const totalSell = sell * quantity;
        const profit = totalSell - totalCost;

        await db.query(
            'INSERT INTO incomes (branch_id, product_id, quantity, total_selling_price, total_cost_price, profit, employee_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [branchId, productId, quantity, totalSell, totalCost, profit, employeeId || null]
        );
        await db.query('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, productId]);
    },

    addExpense: async (branchId, category, amount, description) => {
        await db.query(
            'INSERT INTO expenses (branch_id, category, amount, description) VALUES (?, ?, ?, ?)',
            [branchId, category, amount, description]
        );
    },

    // ==================== LOGIKA BARU UNTUK KARYAWAN & TRANSAKSI RINCI ====================

    getEmployeesByBranch: async (branchId = null) => {
        let query = `
            SELECT e.*, b.name as branch_name, 
            (COALESCE(SUM(i.quantity), 0) * 100000) as commission_earnings,
            e.salary + (COALESCE(SUM(i.quantity), 0) * 100000) as total_salary
            FROM employees e 
            JOIN branches b ON e.branch_id = b.id
            LEFT JOIN incomes i ON e.id = i.employee_id
        `;
        if (branchId) {
            query += ' WHERE e.branch_id = ' + db.escape(branchId);
        }
        query += ' GROUP BY e.id';
        const [rows] = await db.query(query);
        return rows;
    },

    payEmployeeSalary: async (employeeId, periodMonth) => {
        const query = `
            SELECT e.*, (COALESCE(SUM(i.quantity), 0) * 100000) as commission
            FROM employees e
            LEFT JOIN incomes i ON e.id = i.employee_id
            WHERE e.id = ?
            GROUP BY e.id
        `;
        const [emp] = await db.query(query, [employeeId]);
        if (emp.length === 0) throw new Error('Data karyawan ritel tidak ditemukan.');
        
        const employee = emp[0];
        const commission = parseFloat(employee.commission || 0);
        const totalAmount = parseFloat(employee.salary) + commission;
        const description = `Pembayaran gaji staf atas nama ${employee.name} (${employee.position}) untuk periode bulan ${periodMonth} (Gaji Pokok: Rp ${employee.salary.toLocaleString('id-ID')} + Komisi: Rp ${commission.toLocaleString('id-ID')})`;
        
        // Masukkan pencatatan pengeluaran operasional toko secara otomatis
        await db.query(
            'INSERT INTO expenses (branch_id, category, amount, description, employee_name, period_month) VALUES (?, \'gaji\', ?, ?, ?, ?)',
            [employee.branch_id, totalAmount, description, employee.name, periodMonth]
        );
        
        // Perbarui status master data karyawan ritel tersebut
        await db.query(
            'UPDATE employees SET salary_status = \'Sudah Dibayar\', last_paid_period = ? WHERE id = ?',
            [periodMonth, employeeId]
        );
    },

    getIncomeLogs: async (branchId = null) => {
        let query = `
            SELECT i.*, b.name as branch_name, p.model_name, p.variant 
            FROM incomes i
            JOIN branches b ON i.branch_id = b.id
            JOIN products p ON i.product_id = p.id
        `;
        if (branchId) query += ' WHERE i.branch_id = ' + db.escape(branchId);
        query += ' ORDER BY i.transaction_date DESC';
        const [rows] = await db.query(query);
        return rows;
    },

    getExpenseLogs: async (branchId = null) => {
        let query = `
            SELECT e.*, b.name as branch_name 
            FROM expenses e
            JOIN branches b ON e.branch_id = b.id
        `;
        if (branchId) query += ' WHERE e.branch_id = ' + db.escape(branchId);
        query += ' ORDER BY e.expense_date DESC';
        const [rows] = await db.query(query);
        return rows;
    },

    // 1. Memperbarui Data Spesifikasi & Stok Produk iPhone
    updateProduct: async (id, model_name, variant, cost_price, selling_price, stock) => {
        const db = require('../config/db');
        return await db.query(
            'UPDATE products SET model_name = ?, variant = ?, cost_price = ?, selling_price = ?, stock = ? WHERE id = ?',
            [model_name, variant, cost_price, selling_price, stock, id]
        );
    },

    // 2. Menghapus Produk dari Gudang
    deleteProduct: async (id) => {
        const db = require('../config/db');
        return await db.query('DELETE FROM products WHERE id = ?', [id]);
    },

    // 3. Memperbarui Catatan Nominal & Kategori Pengeluaran Operasional
    updateExpense: async (id, category, amount, description) => {
        const db = require('../config/db');
        return await db.query(
            'UPDATE expenses SET category = ?, amount = ?, description = ? WHERE id = ?',
            [category, amount, description, id]
        );
    },

    // 4. Menghapus Log Pengeluaran Kas
    deleteExpense: async (id) => {
        const db = require('../config/db');
        return await db.query('DELETE FROM expenses WHERE id = ?', [id]);
    },

    // Memperbarui Data Profil, Jabatan, Penempatan Cabang, dan Gaji Karyawan
    updateEmployee: async (id, branch_id, name, position, salary) => {
        const db = require('../config/db');
        return await db.query(
            'UPDATE employees SET branch_id = ?, name = ?, position = ?, salary = ? WHERE id = ?',
            [branch_id, name, position, salary, id]
        );
    },

    // Menghapus Data Karyawan dari Sistem Ritel
    deleteEmployee: async (id) => {
        const db = require('../config/db');
        return await db.query('DELETE FROM employees WHERE id = ?', [id]);
    },
};

module.exports = Finance;