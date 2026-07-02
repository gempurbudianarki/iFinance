const Finance = require('../models/financeModel');
const Branch = require('../models/branchModel');
const ExcelJS = require('exceljs');
const db = require('../config/db');

// =========================================================================
// 1. RENDER DASHBOARD UTAMA DENGAN FILTER GRAFIK (HARIAN, BULANAN, TAHUNAN)
// =========================================================================
exports.getDashboardPage = async (req, res) => {
    try {
        const userRole = req.session.userRole;
        const userBranchId = req.session.branchId;
        
        let branchId = req.query.branch_id || null;
        if (userRole === 'manager') {
            branchId = userBranchId;
        } else if (branchId === 'all' || branchId === '') {
            branchId = null;
        }
        const timeFilter = req.query.filter || 'daily'; // Default filter ke skala harian

        // Mengambil metrik ringkasan kartu finansial berjalan
        const summary = await Finance.getSummary(branchId) || {
            totalCapital: 0, currentCapital: 0, totalIncome: 0, grossProfit: 0, totalExpense: 0, netProfit: 0
        };

        // Mengambil data produk untuk kebutuhan dropdown input kasir
        const products = await Finance.getProductsByBranch(branchId) || [];
        const employees = await Finance.getEmployeesByBranch(branchId) || [];
        const branches = await Branch.getAll() || [];

        // Menyusun kueri SQL bersyarat berdasarkan jenis filter yang dipilih
        let incomeSql = '';
        let expenseSql = '';

        if (timeFilter === 'yearly') {
            incomeSql = `
                SELECT DATE_FORMAT(transaction_date, '%Y') AS periode, SUM(total_selling_price) AS total 
                FROM incomes ${branchId ? 'WHERE branch_id = ?' : ''} 
                GROUP BY DATE_FORMAT(transaction_date, '%Y') ORDER BY transaction_date ASC LIMIT 5`;
            expenseSql = `
                SELECT DATE_FORMAT(expense_date, '%Y') AS periode, SUM(amount) AS total 
                FROM expenses ${branchId ? 'WHERE branch_id = ?' : ''} 
                GROUP BY DATE_FORMAT(expense_date, '%Y') ORDER BY expense_date ASC LIMIT 5`;
        } else if (timeFilter === 'monthly') {
            incomeSql = `
                SELECT DATE_FORMAT(transaction_date, '%b %Y') AS periode, SUM(total_selling_price) AS total 
                FROM incomes ${branchId ? 'WHERE branch_id = ?' : ''} 
                GROUP BY DATE_FORMAT(transaction_date, '%Y-%m') ORDER BY transaction_date ASC LIMIT 6`;
            expenseSql = `
                SELECT DATE_FORMAT(expense_date, '%b %Y') AS periode, SUM(amount) AS total 
                FROM expenses ${branchId ? 'WHERE branch_id = ?' : ''} 
                GROUP BY DATE_FORMAT(expense_date, '%Y-%m') ORDER BY expense_date ASC LIMIT 6`;
        } else {
            // Default Skala Harian (daily) - Memantau data real-time fluktuatif dalam 7 rekaman terakhir
            incomeSql = `
                SELECT DATE_FORMAT(transaction_date, '%d %b') AS periode, SUM(total_selling_price) AS total 
                FROM incomes ${branchId ? 'WHERE branch_id = ?' : ''} 
                GROUP BY DATE_FORMAT(transaction_date, '%Y-%m-%d') ORDER BY transaction_date ASC LIMIT 7`;
            expenseSql = `
                SELECT DATE_FORMAT(expense_date, '%d %b') AS periode, SUM(amount) AS total 
                FROM expenses ${branchId ? 'WHERE branch_id = ?' : ''} 
                GROUP BY DATE_FORMAT(expense_date, '%Y-%m-%d') ORDER BY expense_date ASC LIMIT 7`;
        }

        // Eksekusi Query ke database MySQL
        const incomeResult = await db.query(incomeSql, branchId ? [branchId] : []);
        const expenseResult = await db.query(expenseSql, branchId ? [branchId] : []);

        // Proteksi tingkat tinggi: Memastikan hasil kueri diekstrak sebagai array murni untuk mencegah error map
        const incRows = (incomeResult && incomeResult[0] && Array.isArray(incomeResult[0])) ? incomeResult[0] : [];
        const expRows = (expenseResult && expenseResult[0] && Array.isArray(expenseResult[0])) ? expenseResult[0] : [];

        // Penyatuan label koordinat sumbu X dengan validasi array yang aman dari crash
        const mergedLabels = Array.from(new Set([
            ...incRows.map(d => d && d.periode ? d.periode : null),
            ...expRows.map(d => d && d.periode ? d.periode : null)
        ])).filter(Boolean);

        if (timeFilter === 'yearly' || timeFilter === 'daily') {
            mergedLabels.sort();
        }

        // Pemetaan data array nominal ke dalam format koordinat Chart.js
        const finalIncomeData = mergedLabels.map(label => {
            const found = incRows.find(d => d.periode === label);
            return found ? parseFloat(found.total) : 0;
        });

        const finalExpenseData = mergedLabels.map(label => {
            const found = expRows.find(d => d.periode === label);
            return found ? parseFloat(found.total) : 0;
        });

        // Struktur data penyeimbang untuk disuntikkan ke Chart.js
        const chartData = {
            labels: mergedLabels.length > 0 ? mergedLabels : (timeFilter === 'daily' ? ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun']),
            income: finalIncomeData.length > 0 ? finalIncomeData : [0, 0, 0, 0, 0, 0, 0],
            expense: finalExpenseData.length > 0 ? finalExpenseData : [0, 0, 0, 0, 0, 0, 0]
        };

        // Deteksi pemicu AJAX: Jika berupa request asinkron, kirim balik format data JSON murni
        if (req.xhr) {
            return res.json({ chartData });
        }

        // Render visual EJS secara utuh dengan menjamin eksistensi variabel filter
        res.render('dashboard', { 
            summary, 
            chartData, 
            products,
            employees,
            branches,
            selectedBranch: branchId,
            currentFilter: timeFilter,
            user: { 
                name: req.session.userName || 'Owner Utama', 
                role: req.session.userRole || 'owner', 
                branchId 
            } 
        });
    } catch (error) {
        res.status(500).send("Gagal memproses pengolahan data analitika dasbor: " + error.message);
    }
};

// =========================================================================
// 2. RENDER HALAMAN GUDANG INPUT LOGISTIK & OPERASIONAL
// =========================================================================
exports.getFinancePage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        const branches = await Branch.getAll() || [];
        const products = await Finance.getProductsByBranch(branchId) || [];
        const expenseLogs = await Finance.getExpenseLogs(branchId) || [];
        
        res.render('finance', { 
            branches, products, expenseLogs,
            user: { name: req.session.userName, role: req.session.userRole, branchId }
        });
    } catch (error) {
        res.status(500).send("Gagal memuat halaman finansial: " + error.message);
    }
};

// =========================================================================
// 3. AKSI INPUT TRANSAKSI BARU VIA KASIR DAN LOGISTIK GUDANG
// =========================================================================
exports.createProduct = async (req, res) => {
    try {
        const { branch_id, model_name, variant, cost_price, selling_price, stock } = req.body;
        await Finance.addProduct(branch_id, model_name, variant, cost_price, selling_price, stock);
        res.redirect('/finance');
    } catch (error) { 
        res.status(500).send("Gagal menambah data produk gudang: " + error.message); 
    }
};

exports.addIncome = async (req, res) => {
    try {
        const { branch_id, product_id, quantity, employee_id } = req.body;
        await Finance.addIncome(branch_id, product_id, quantity, employee_id);
        
        // Alihkan ke rute utama dashboard setelah berhasil input transaksi
        res.redirect('/'); 
    } catch (error) { 
        res.status(500).send("Gagal input nota penjualan kasir: " + error.message); 
    }
};

exports.addExpense = async (req, res) => {
    try {
        const { branch_id, category, amount, description } = req.body;
        await Finance.addExpense(branch_id, category, amount, description);
        res.redirect('/finance');
    } catch (error) { 
        res.status(500).send("Gagal input beban biaya pengeluaran: " + error.message); 
    }
};

// =========================================================================
// 4. LOGIKA MODIFIKASI DAN PENGHAPUSAN CRUD GUDANG
// =========================================================================
exports.editProduct = async (req, res) => {
    try {
        const { id, model_name, variant, cost_price, selling_price, stock } = req.body;
        await Finance.updateProduct(id, model_name, variant, cost_price, selling_price, stock);
        res.redirect('/finance');
    } catch (error) { 
        res.status(500).send("Gagal memperbarui data produk: " + error.message); 
    }
};

exports.removeProduct = async (req, res) => {
    try {
        await Finance.deleteProduct(req.params.id);
        res.redirect('/finance');
    } catch (error) { 
        res.status(500).send("Gagal menghapus produk gudang: " + error.message); 
    }
};

exports.editExpense = async (req, res) => {
    try {
        const { id, category, amount, description } = req.body;
        await Finance.updateExpense(id, category, amount, description);
        res.redirect('/finance');
    } catch (error) { 
        res.status(500).send("Gagal memperbarui data pengeluaran: " + error.message); 
    }
};

exports.removeExpense = async (req, res) => {
    try {
        await Finance.deleteExpense(req.params.id);
        res.redirect('/finance');
    } catch (error) { 
        res.status(500).send("Gagal menghapus data pengeluaran: " + error.message); 
    }
};

// =========================================================================
// 5. MANAJEMEN GAJI STAF KARYAWAN RETAIL (PAYROLL)
// =========================================================================
exports.getEmployeePage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        const branches = await Branch.getAll() || [];
        const employees = await Finance.getEmployeesByBranch(branchId) || [];
        const currentMonth = new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' });
        
        res.render('employees', { 
            branches, employees, currentMonth,
            user: { name: req.session.userName, role: req.session.userRole, branchId }
        });
    } catch (error) { 
        res.status(500).send("Gagal memuat halaman karyawan: " + error.message); 
    }
};

exports.addEmployee = async (req, res) => {
    try {
        const { branch_id, name, position, salary } = req.body;
        await db.query('INSERT INTO employees (branch_id, name, position, salary, salary_status) VALUES (?, ?, ?, ?, \'Belum Dibayar\')', [branch_id, name, position, salary]);
        res.redirect('/finance/employees');
    } catch (error) { 
        res.status(500).send("Gagal menambah data karyawan baru: " + error.message); 
    }
};

exports.editEmployee = async (req, res) => {
    try {
        const { id, branch_id, name, position, salary } = req.body;
        await Finance.updateEmployee(id, branch_id, name, position, salary);
        res.redirect('/finance/employees');
    } catch (error) { 
        res.status(500).send("Gagal memperbarui data profil staf: " + error.message); 
    }
};

exports.removeEmployee = async (req, res) => {
    try {
        await Finance.deleteEmployee(req.params.id);
        res.redirect('/finance/employees');
    } catch (error) { 
        res.status(500).send("Gagal menghapus staf karyawan: " + error.message); 
    }
};

exports.processSalary = async (req, res) => {
    try {
        const { employee_id, period_month } = req.body;
        await Finance.payEmployeeSalary(employee_id, period_month);
        res.redirect('/finance/employees');
    } catch (error) { 
        res.status(500).send("Gagal memproses konfirmasi pembayaran gaji: " + error.message); 
    }
};

// =========================================================================
// 6. RENDER LOGS JURNAL, CASHIER VIEW, & EKSPOR EXCEL KOMPREHENSIF
// =========================================================================
exports.getLogsPage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        const incomeLogs = await Finance.getIncomeLogs(branchId) || [];
        const expenseLogs = await Finance.getExpenseLogs(branchId) || [];
        
        res.render('logs', { 
            incomeLogs, expenseLogs,
            user: { name: req.session.userName, role: req.session.userRole, branchId }
        });
    } catch (error) { 
        res.status(500).send("Gagal memuat log riwayat jurnal keuangan: " + error.message); 
    }
};

exports.getCashierPage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        const products = await Finance.getProductsByBranch(branchId) || [];
        const employees = await Finance.getEmployeesByBranch(branchId) || [];
        
        res.render('cashier', {
            products,
            employees,
            user: {
                name: req.session.userName,
                role: req.session.userRole,
                branchId: branchId
            }
        });
    } catch (error) {
        res.status(500).send("Gagal memuat panel kasir karyawan: " + error.message);
    }
};

exports.exportExcel = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        const summary = await Finance.getSummary(branchId);
        const incomeLogs = await Finance.getIncomeLogs(branchId) || [];
        const expenseLogs = await Finance.getExpenseLogs(branchId) || [];
        const products = await Finance.getProductsByBranch(branchId) || [];

        const workbook = new ExcelJS.Workbook();
        
        // Helper to format header rows
        const applyHeaderStyle = (sheet) => {
            const row = sheet.getRow(1);
            row.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
            row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }; // Charcoal Navy
            row.alignment = { vertical: 'middle', horizontal: 'center' };
            sheet.properties.defaultRowHeight = 22;
        };

        // ==================== SHEET 1: RINGKASAN ====================
        const sheet1 = workbook.addWorksheet('Ringkasan Finansial');
        sheet1.columns = [
            { header: 'Metrik Keuangan', key: 'metric', width: 35 }, 
            { header: 'Nilai Saldo (Rp)', key: 'value', width: 25 }
        ];
        applyHeaderStyle(sheet1);
        
        sheet1.addRows([
            { metric: 'Total Modal Pokok', value: summary.totalCapital },
            { metric: 'Modal Berjalan (Sisa Kas)', value: summary.currentCapital },
            { metric: 'Total Omset Pemasukan', value: summary.totalIncome },
            { metric: 'Total Biaya & Operasional', value: summary.totalExpense },
            { metric: 'Laba Bersih Akhir', value: summary.netProfit }
        ]);
        
        sheet1.getColumn(2).numFmt = '"Rp"#,##0';
        sheet1.getColumn(2).alignment = { horizontal: 'right' };
        sheet1.getColumn(1).alignment = { horizontal: 'left' };

        // ==================== SHEET 2: JURNAL PEMASUKAN ====================
        const sheet2 = workbook.addWorksheet('Jurnal Pemasukan');
        sheet2.columns = [
            { header: 'Tanggal & Waktu', key: 'date', width: 22 },
            { header: 'Cabang Ritel', key: 'branch', width: 25 },
            { header: 'Model iPhone', key: 'model', width: 22 },
            { header: 'Varian Warna', key: 'variant', width: 18 },
            { header: 'Qty', key: 'qty', width: 10 },
            { header: 'Harga Modal Satuan', key: 'cost_price', width: 22 },
            { header: 'Harga Jual Satuan', key: 'selling_price', width: 22 },
            { header: 'Laba Bersih', key: 'profit', width: 22 }
        ];
        applyHeaderStyle(sheet2);
        
        incomeLogs.forEach(log => {
            const qty = log.quantity || 1;
            const singleCost = log.total_cost_price / qty;
            const singleSell = log.total_selling_price / qty;
            
            sheet2.addRow({
                date: new Date(log.transaction_date).toLocaleString('id-ID'),
                branch: log.branch_name,
                model: log.model_name,
                variant: log.variant,
                qty: qty,
                cost_price: singleCost,
                selling_price: singleSell,
                profit: log.profit
            });
        });
        
        sheet2.getColumn(5).alignment = { horizontal: 'center' };
        ['cost_price', 'selling_price', 'profit'].forEach(colKey => {
            const col = sheet2.getColumn(colKey);
            col.numFmt = '"Rp"#,##0';
            col.alignment = { horizontal: 'right' };
        });

        // ==================== SHEET 3: JURNAL PENGELUARAN ====================
        const sheet3 = workbook.addWorksheet('Jurnal Pengeluaran');
        sheet3.columns = [
            { header: 'Tanggal & Waktu', key: 'date', width: 22 },
            { header: 'Cabang Ritel', key: 'branch', width: 25 },
            { header: 'Kategori Biaya', key: 'category', width: 18 },
            { header: 'Nominal Beban', key: 'amount', width: 22 },
            { header: 'Keterangan Kebutuhan', key: 'description', width: 45 }
        ];
        applyHeaderStyle(sheet3);
        
        expenseLogs.forEach(log => {
            sheet3.addRow({
                date: new Date(log.expense_date).toLocaleString('id-ID'),
                branch: log.branch_name,
                category: log.category.toUpperCase(),
                amount: log.amount,
                description: log.description
            });
        });
        
        sheet3.getColumn(4).numFmt = '"Rp"#,##0';
        sheet3.getColumn(4).alignment = { horizontal: 'right' };

        // ==================== SHEET 4: STOK INVENTARIS ====================
        const sheet4 = workbook.addWorksheet('Stok Inventaris');
        sheet4.columns = [
            { header: 'Cabang Ritel', key: 'branch', width: 25 },
            { header: 'Model iPhone', key: 'model', width: 22 },
            { header: 'Varian Warna', key: 'variant', width: 18 },
            { header: 'Sisa Stok', key: 'stock', width: 12 },
            { header: 'Harga Beli (Modal)', key: 'cost_price', width: 22 },
            { header: 'Harga Jual Toko', key: 'selling_price', width: 22 },
            { header: 'Total Nilai Aset', key: 'total_value', width: 22 }
        ];
        applyHeaderStyle(sheet4);
        
        products.forEach(p => {
            sheet4.addRow({
                branch: p.branch_name,
                model: p.model_name,
                variant: p.variant,
                stock: p.stock,
                cost_price: p.cost_price,
                selling_price: p.selling_price,
                total_value: p.cost_price * p.stock
            });
        });
        
        sheet4.getColumn(4).alignment = { horizontal: 'center' };
        ['cost_price', 'selling_price', 'total_value'].forEach(colKey => {
            const col = sheet4.getColumn(colKey);
            col.numFmt = '"Rp"#,##0';
            col.alignment = { horizontal: 'right' };
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Laporan_Komprehensif_iFinance_Pro.xlsx');
        
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) { 
        res.status(500).send("Gagal mengekspor laporan excel terformat: " + error.message); 
    }
};