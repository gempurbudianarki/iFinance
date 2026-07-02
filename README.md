# iFinance Pro — Sistem Keuangan Multi-Cabang Toko iPhone

> Solusi keuangan lengkap untuk mengelola stok produk, transaksi penjualan, biaya operasional, penggajian karyawan, dan laporan finansial secara real-time di banyak cabang toko.

---

## ✨ Fitur Utama

| Modul | Deskripsi |
|-------|-----------|
| **Dashboard Analitik** | Ringkasan modal, omset, laba bersih + grafik interaktif (harian/bulanan/tahunan) via Chart.js |
| **Manajemen Cabang** | CRUD outlet toko (nama, alamat/geolokasi) |
| **Logistik & Inventaris** | Input stok iPhone (model, varian, harga modal/jual, stok), auto-kapitalisasi modal saat input produk |
| **Transaksi Penjualan (Kasir)** | Pilih produk → qty → auto hitung profit & kurangi stok |
| **Biaya Operasional** | Kategori: Inventaris, Operasional Bulanan, Lainnya + deskripsi |
| **Payroll Karyawan** | CRUD staf, status gaji (Belum Dibayar / Sudah Dibayar), bayar gaji → auto catat ke expenses |
| **Jurnal Transaksi** | Log lengkap pemasukan (dengan detail profit per unit) & pengeluaran |
| **Ekspor Excel** | Laporan finansial ringkasan (ExcelJS) |
| **Autentikasi & Session** | Login bcrypt, role-based (owner/manager), session 2 jam |
| **UI Modern** | Tailwind CDN, dark mode, responsive, modal edit inline |

---

## 🛠️ Teknologi

| Layer | Stack |
|-------|-------|
| **Backend** | Node.js + Express.js |
| **Database** | MySQL (mysql2 pool) |
| **Template** | EJS (layout header/footer) |
| **Styling** | Tailwind CSS (CDN) |
| **Chart** | Chart.js (CDN) |
| **Auth** | express-session + bcryptjs |
| **Export** | ExcelJS |
| **Env** | dotenv |

---

## 📁 Struktur Proyek

```
iphone-finance/
├── app.js                    # Entry point Express
├── package.json
├── seed.js                   # Seeder akun owner (owner@iphonepro.com / owner123)
├── config/
│   └── db.js                 # MySQL connection pool
├── controllers/
│   ├── authController.js     # Login / logout
│   ├── dashboardController.js# Dashboard utama (ringkasan + chart)
│   ├── financeController.js  # Semua logika keuangan, CRUD, payroll, export
│   └── branchController.js   # CRUD cabang
├── middleware/
│   └── authMiddleware.js     # isAuthenticated, isOwner
├── models/
│   ├── financeModel.js       # Query finansial, produk, karyawan, logs
│   └── branchModel.js        # Query cabang
├── routes/
│   ├── authRoutes.js         # /auth/login, /auth/logout
│   ├── dashboardRoutes.js    # /
│   ├── branchRoutes.js       # /branches
│   └── financeRoutes.js      # /finance/*
├── views/
│   ├── layouts/
│   │   ├── header.ejs        # Nav + Tailwind + Chart.js CDN
│   │   └── footer.ejs
│   ├── login.ejs
│   ├── dashboard.ejs         # Kartu ringkasan + grafik + form kasir
│   ├── finance.ejs           # Input produk/expense + tabel CRUD + modal edit
│   ├── branches.ejs          # CRUD cabang + modal edit
│   ├── employees.ejs         # CRUD karyawan + bayar gaji + modal edit
│   └── logs.ejs              # Jurnal pemasukan & pengeluaran
├── public/
│   ├── css/style.css         # (kosong, pakai Tailwind)
│   └── js/chart-init.js      # (kosong, chart di dashboard.ejs inline)
└── node_modules/
```

---

## 🚀 Instalasi & Menjalankan

### 1. Prasyarat
- Node.js ≥ 18
- MySQL ≥ 8.0 (database `iphone_finance_db` sudah dibuat)
- Git

### 2. Clone & Install
```bash
git clone https://github.com/lewassv/iFinance.git
cd iFinance
npm install
```

### 3. Konfigurasi Database
Edit `config/db.js` atau buat file `.env` (jika pakai dotenv) dengan kredensial MySQL Anda:
```js
// config/db.js
host: 'localhost',
user: 'root',
password: '',           // isi password MySQL Anda
database: 'iphone_finance_db',
```

### 4. Migrasi Schema (Manual)
Jalankan SQL berikut di MySQL Workbench / CLI untuk membuat tabel:

```sql
CREATE DATABASE IF NOT EXISTS iphone_finance_db;
USE iphone_finance_db;

-- Users (auth)
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('owner','manager') DEFAULT 'manager',
    branch_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Branches
CREATE TABLE branches (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products (stok iPhone per cabang)
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    model_name VARCHAR(100) NOT NULL,
    variant VARCHAR(100) NOT NULL,
    cost_price DECIMAL(15,2) NOT NULL,
    selling_price DECIMAL(15,2) NOT NULL,
    stock INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
);

-- Capitals (modal masuk per cabang)
CREATE TABLE capitals (
    id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
);

-- Incomes (penjualan)
CREATE TABLE incomes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    total_selling_price DECIMAL(15,2) NOT NULL,
    total_cost_price DECIMAL(15,2) NOT NULL,
    profit DECIMAL(15,2) NOT NULL,
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Expenses (pengeluaran operasional & gaji)
CREATE TABLE expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    category ENUM('inventaris','operasional','gaji','lainnya') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    description TEXT,
    employee_name VARCHAR(100) NULL,
    period_month VARCHAR(50) NULL,
    expense_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
);

-- Employees (karyawan per cabang)
CREATE TABLE employees (
    id INT AUTO_INCREMENT PRIMARY KEY,
    branch_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    position VARCHAR(100) NOT NULL,
    salary DECIMAL(15,2) NOT NULL,
    salary_status ENUM('Belum Dibayar','Sudah Dibayar') DEFAULT 'Belum Dibayar',
    last_paid_period VARCHAR(50) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE
);
```

### 5. Seed Akun Owner
```bash
node seed.js
```
Output:
```
SUKSES: Akun Owner Utama berhasil ditanam ke database!
Email   : owner@iphonepro.com
Password: owner123
```

### 6. Jalankan Server
```bash
npm start
# atau
node app.js
```
Server berjalan di: **http://localhost:3000**

---

## 🔐 Login Default
| Role | Email | Password |
|------|-------|----------|
| Owner | owner@iphonepro.com | owner123 |

> Manager login dibuat manual via database (role=`manager`, `branch_id` = id cabang).

---

## 📚 Panduan Endpoint

| Method | Path | Deskripsi | Auth |
|--------|------|-----------|------|
| GET | `/auth/login` | Halaman login | ❌ |
| POST | `/auth/login` | Proses login | ❌ |
| GET | `/auth/logout` | Logout | ✅ |
| GET | `/` | Dashboard utama (ringkasan + chart) | ✅ |
| GET | `/branches` | Kelola cabang | ✅ |
| POST | `/branches/add` | Tambah cabang | ✅ |
| POST | `/branches/edit` | Edit cabang | ✅ |
| GET | `/branches/delete/:id` | Hapus cabang | ✅ |
| GET | `/finance` | Input produk & expense + tabel CRUD | ✅ |
| POST | `/finance/product/add` | Tambah produk (auto kapital) | ✅ |
| POST | `/finance/income` | Transaksi penjualan (kasir) | ✅ |
| POST | `/finance/expense` | Catat pengeluaran | ✅ |
| GET | `/finance/dashboard` | Dashboard finansial + filter chart (AJAX) | ✅ |
| GET | `/finance/logs` | Jurnal pemasukan & pengeluaran | ✅ |
| GET | `/finance/export/excel` | Unduh laporan Excel | ✅ |
| GET | `/finance/employees` | Manajemen karyawan & payroll | ✅ |
| POST | `/finance/employees/add` | Tambah karyawan | ✅ |
| POST | `/finance/salary/pay` | Bayar gaji (auto ke expenses) | ✅ |

---

## 🎨 UI/UX Highlights

- **Dark theme** (Tailwind `bg-gray-900`)
- **Responsive grid** (mobile: 1 kolom, desktop: 4 kolom kartu)
- **Chart.js real-time** dengan filter AJAX (Daily/Monthly/Yearly) tanpa reload
- **Modal inline** untuk edit produk/expense/cabang/karyawan (tanpa halaman terpisah)
- **Warna semantik**: Emerald (income/profit), Rose (expense/loss), Blue (produk), Amber (payroll)
- **Toast/indikator loading** visual pada chart & form

---

## 📊 Alur Data Finansial

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  MODAL      │────▶│  PRODUCTS   │────▶│  INCOMES    │
│  (capitals) │     │  (stok)     │     │  (penjualan)        │
└─────────────┘     └─────────────┘     └──────┬──────┘
                                                │
                        ┌─────────────┐         │
                        │  EXPENSES   │◀────────┘
                        │ (operasional│
                        │  + gaji)    │
                        └──────┬──────┘
                               │
                    ┌──────────▼──────────┐
                    │   SUMMARY (VIEW)    │
                    │ totalCapital        │
                    │ currentCapital      │
                    │ totalIncome         │
                    │ grossProfit         │
                    │ totalExpense        │
                    │ netProfit           │
                    └─────────────────────┘
```

**Rumus:**
- `grossProfit = Σ(incomes.profit)`
- `totalExpense = Σ(expenses.amount)`
- `netProfit = grossProfit - totalExpense`
- `currentCapital = totalCapital - totalExpense + totalIncome`

---

## 🧪 Testing Manual Checklist

- [ ] Login owner → redirect ke `/`
- [ ] Dashboard menampilkan 4 kartu ringkasan + grafik
- [ ] Filter chart Daily/Monthly/Yearly jalan via AJAX
- [ ] Tambah cabang → muncul di tabel
- [ ] Input produk iPhone → stok > 0 → muncul di dropdown kasir
- [ ] Transaksi penjualan → stok berkurang, income tersimpan, profit dihitung
- [ ] Input expense → muncul di tabel & jurnal
- [ ] Tambah karyawan → status "Belum Dibayar"
- [ ] Bayar gaji → status "Sudah Dibayar", auto insert ke expenses (kategori: gaji)
- [ ] Jurnal logs menampilkan pemasukan (dengan profit per unit) & pengeluaran
- [ ] Export Excel → file `.xlsx` terdownload dengan 5 baris metrik

---

## 🔒 Keamanan

- Password di-hash **bcryptjs** (salt rounds 10)
- Session **server-side** (express-session), cookie `httpOnly`, `maxAge: 2 jam`
- Middleware `isAuthenticated` di semua route `/branches`, `/finance/*`, `/`
- Role-based: `isOwner` middleware siap untuk halaman sensitif
- SQL injection prevention: **parameterized queries** (`?` placeholder) di semua model

---

## 📦 Deployment (Production)

### PM2 (Rekomendasi)
```bash
npm install -g pm2
pm2 start app.js --name "iFinance"
pm2 startup
pm2 save
```

### Nginx Reverse Proxy
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Environment Variables (`.env`)
```env
PORT=3000
DB_HOST=localhost
DB_USER=your_user
DB_PASS=your_strong_password
DB_NAME=iphone_finance_db
SESSION_SECRET=super_long_random_string_32_chars_min
```

---

## 🤝 Kontribusi

1. Fork repo
2. Buat branch fitur: `git checkout -b fitur/nama-fitur`
3. Commit: `git commit -m "feat: tambah fitur X"`
4. Push: `git push origin fitur/nama-fitur`
5. Buat Pull Request

---

## 📄 Lisensi

MIT License — bebas digunakan, dimodifikasi, dan didistribusikan.

---

## 👨‍💻 Author

**lewassv** — [GitHub](https://github.com/lewassv)

> Dibangun dengan ❤️ untuk kemudahan pengelolaan bisnis ritel iPhone multi-cabang.