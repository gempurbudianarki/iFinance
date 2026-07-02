const Finance = require('../models/financeModel');
const Branch = require('../models/branchModel');
const ExcelJS = require('exceljs');
const db = require('../config/db');

// =========================================================================
// 1. RENDER DASHBOARD UTAMA DENGAN FILTER GRAFIK (HARIAN, BULANAN, TAHUNAN)
// =========================================================================
exports.getDashboardPage = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        const timeFilter = req.query.filter || 'daily'; // Default filter ke skala harian

        // Mengambil metrik ringkasan kartu finansial berjalan
        const summary = await Finance.getSummary(branchId) || {
            totalCapital: 0, currentCapital: 0, totalIncome: 0, grossProfit: 0, totalExpense: 0, netProfit: 0
        };

        // Mengambil data produk untuk kebutuhan dropdown input kasir
        const products = await Finance.getProductsByBranch(branchId) || [];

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
        const { branch_id, product_id, quantity } = req.body;
        await Finance.addIncome(branch_id, product_id, quantity);
        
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
// 6. RENDER LOGS JURNAL & EKSPOR DOKUMEN SPREADSHEET EXCEL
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

exports.exportExcel = async (req, res) => {
    try {
        const branchId = req.session.branchId || null;
        const summary = await Finance.getSummary(branchId);

        const workbook = new ExcelJS.Workbook();
        const sheet1 = workbook.addWorksheet('Ringkasan Finansial');
        
        sheet1.columns = [
            { header: 'Metrik Keuangan', key: 'metric', width: 35 }, 
            { header: 'Nilai Saldo (Rp)', key: 'value', width: 25 }
        ];
        
        sheet1.addRow({ metric: 'Total Modal Pokok', value: summary.totalCapital });
        sheet1.addRow({ metric: 'Modal Berjalan (Sisa Kas)', value: summary.currentCapital });
        sheet1.addRow({ metric: 'Total Omset Pemasukan', value: summary.totalIncome });
        sheet1.addRow({ metric: 'Total Biaya & Operasional', value: summary.totalExpense });
        sheet1.addRow({ metric: 'Laba Bersih Akhir', value: summary.netProfit });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=Laporan_Keuangan_RAB_iFinance.xlsx');
        
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) { 
        res.status(500).send("Gagal melakukan penulisan berkas spreadsheet kustom: " + error.message); 
    }
};