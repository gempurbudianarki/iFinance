<div align="center">

<img src="public/logoweb.png" alt="iFinance Pro Logo" width="120" />

# iFinance Pro Enterprise
### 🏪 Apple Store Multi-Branch ERP System

**Platform manajemen keuangan ritel iPhone yang canggih, aman, dan terintegrasi penuh untuk bisnis multi-cabang skala industri.**

[![Node.js](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://mysql.com)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3.x-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

---

</div>

## 📋 Daftar Isi

- [Tentang Proyek](#-tentang-proyek)
- [Fitur Unggulan](#-fitur-unggulan)
- [Sistem Role & Akses](#-sistem-role--akses)
- [Tech Stack](#-tech-stack)
- [Struktur Proyek](#-struktur-proyek)
- [Instalasi & Setup](#-instalasi--setup)
- [Konfigurasi Database](#-konfigurasi-database)
- [Akun Demo](#-akun-demo)
- [Screenshot](#-screenshot)
- [Kontribusi](#-kontribusi)
- [Lisensi](#-lisensi)

---

## 🎯 Tentang Proyek

**iFinance Pro** adalah sistem ERP (Enterprise Resource Planning) berbasis web yang dirancang khusus untuk bisnis ritel iPhone multi-cabang. Sistem ini memungkinkan pemilik usaha, manajer cabang, dan karyawan untuk mengelola seluruh operasional bisnis dalam satu platform yang terintegrasi.

> Dibangun dengan arsitektur **MVC (Model-View-Controller)** yang bersih, sistem peran berbasis 3 level, dan antarmuka **Claymorphism UI** yang modern dan responsif.

---

## ✨ Fitur Unggulan

### 💰 Manajemen Keuangan
| Fitur | Deskripsi |
|-------|-----------|
| 📊 **Dasbor Real-time** | Statistik penjualan, laba, dan stok terkini per cabang |
| 🧾 **Kasir & Transaksi** | Sistem point-of-sale untuk penjualan iPhone dengan kalkulasi otomatis |
| 📈 **Laporan Keuangan** | Laporan laba-rugi, jurnal transaksi, dan export ke Excel |
| 💳 **Jurnal Jurnal Keuangan** | Log lengkap setiap transaksi masuk dan keluar |

### 🏪 Manajemen Stok & Gudang
| Fitur | Deskripsi |
|-------|-----------|
| 📦 **Inventori Produk** | CRUD produk iPhone (model, varian, stok, harga modal & jual) |
| 🔄 **Transfer Stok Antar Cabang** | Kirim stok dari satu cabang ke cabang lain dengan catatan |
| 🛒 **Purchase Order (PO)** | Buat nota pembelian restok dari supplier dengan tracking lengkap |
| 📉 **Alert Stok Rendah** | Notifikasi otomatis ketika stok mendekati batas minimum |

### 🤝 Manajemen Supplier
| Fitur | Deskripsi |
|-------|-----------|
| 📋 **Daftar Supplier** | Kelola rekanan vendor dan distributor iPhone |
| 📝 **Log Pembelian** | Histori lengkap setiap PO restok dari setiap supplier |

### 🏢 Manajemen Cabang & SDM
| Fitur | Deskripsi |
|-------|-----------|
| 🏬 **Multi-Cabang** | Kelola beberapa cabang toko dari satu akun owner |
| 👥 **Manajemen Pengguna** | Daftarkan dan kelola akun manajer & karyawan |
| 🔐 **Kontrol Akses Berbasis Peran** | Setiap peran hanya bisa akses menu yang relevan |

### 🔒 Keamanan Sistem
- ✅ **Session Regeneration** — Mencegah session fixation attack
- ✅ **httpOnly Cookie** — Cookie tidak dapat diakses via JavaScript
- ✅ **Role-Based Guard** — Setiap endpoint dilindungi middleware role
- ✅ **Guest Guard** — User yang sudah login tidak bisa mengakses halaman welcome/login
- ✅ **Custom Error Pages** — Halaman 404, 403, 500 yang informatif dan elegan
- ✅ **Input Sanitization** — Pembersihan input sebelum query database

---

## 👥 Sistem Role & Akses

iFinance Pro mengimplementasikan sistem **3 level role** yang ketat:

```
┌─────────────────────────────────────────────────────────────┐
│                      OWNER (Pemilik)                        │
│  ✅ Semua fitur tanpa batas                                 │
│  ✅ Lihat data SEMUA cabang                                 │
│  ✅ Kelola cabang, pengguna, supplier                       │
│  ✅ Laporan keuangan konsolidasi multi-cabang               │
│  ✅ Transfer stok antar cabang                              │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│                   MANAGER (Manajer)                         │
│  ✅ Akses data CABANGNYA sendiri                            │
│  ✅ Kelola stok, kasir, supplier (cabang sendiri)           │
│  ✅ Lihat laporan keuangan cabang                           │
│  ✅ Approve transfer stok masuk                             │
│  ❌ Tidak bisa kelola cabang lain atau akun owner           │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  EMPLOYEE (Karyawan)                        │
│  ✅ Akses kasir & penjualan                                 │
│  ✅ Lihat stok produk cabangnya                             │
│  ❌ Tidak bisa ubah harga, laporan, atau manajemen          │
└─────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Teknologi |
|-------|-----------|
| **Runtime** | Node.js 18+ |
| **Framework** | Express.js 4.x |
| **View Engine** | EJS (Embedded JavaScript Templates) |
| **Database** | MySQL 8.0+ |
| **ORM/Query** | mysql2 (Promise-based) |
| **Auth** | express-session + bcryptjs |
| **Styling** | Tailwind CSS 3.x (CDN) + Custom Claymorphism |
| **Charts** | Chart.js |
| **Export** | xlsx (Excel export) |
| **Fonts** | Google Fonts (Outfit + Inter) |

---

## 📁 Struktur Proyek

```
iphone-finance/
│
├── 📂 config/
│   └── db.js                    # Koneksi MySQL pool
│
├── 📂 controllers/
│   ├── authController.js        # Login, logout, welcome
│   ├── dashboardController.js   # Statistik dasbor
│   ├── financeController.js     # Kasir & transaksi
│   ├── supplierController.js    # Supplier & PO restok
│   ├── transferController.js    # Transfer stok antar cabang
│   └── userController.js        # Manajemen pengguna
│
├── 📂 middleware/
│   └── authMiddleware.js        # isAuthenticated, isGuest, isOwner, hasRole
│
├── 📂 models/
│   ├── branchModel.js           # Query cabang
│   ├── financeModel.js          # Query transaksi & produk
│   ├── supplierModel.js         # Query supplier & PO
│   ├── transferModel.js         # Query transfer stok
│   └── userModel.js             # Query pengguna
│
├── 📂 routes/
│   ├── authRoutes.js            # /auth/login, /auth/logout
│   ├── branchRoutes.js          # /branches
│   ├── financeRoutes.js         # /finance
│   ├── supplierRoutes.js        # /finance/suppliers
│   ├── transferRoutes.js        # /finance/transfers
│   └── userRoutes.js            # /auth/users
│
├── 📂 views/
│   ├── 📂 layouts/
│   │   ├── header.ejs           # Sidebar navigasi + mobile header
│   │   └── footer.ejs           # Closing wrapper
│   ├── welcome.ejs              # Halaman landing (/)
│   ├── login.ejs                # Form login
│   ├── dashboard.ejs            # Dasbor utama
│   ├── branches.ejs             # Manajemen cabang
│   ├── cashier.ejs              # Kasir POS
│   ├── finance.ejs              # Laporan keuangan
│   ├── suppliers.ejs            # Supplier & PO
│   ├── transfers.ejs            # Transfer stok
│   ├── users.ejs                # Manajemen pengguna
│   ├── employees.ejs            # Data karyawan
│   ├── logs.ejs                 # Jurnal transaksi
│   └── error.ejs                # Halaman error (404/403/500)
│
├── 📂 public/
│   ├── css/style.css
│   ├── js/chart-init.js
│   ├── logoweb.png              # Logo sistem
│   └── baigronweb.jpeg          # Background halaman welcome
│
├── 📂 logo/                     # Aset logo original
├── app.js                       # Entry point aplikasi
├── seed.js                      # Seed data awal
├── seed-demo.js                 # Seed data demo lengkap
└── package.json
```

---

## 🚀 Instalasi & Setup

### Prasyarat
- [Node.js](https://nodejs.org) versi 18 atau lebih baru
- [MySQL](https://mysql.com) versi 8.0 atau lebih baru
- [Git](https://git-scm.com)

### Langkah Instalasi

```bash
# 1. Clone repository
git clone https://github.com/lewassv/iFinance.git
cd iFinance

# 2. Install dependencies
npm install

# 3. Konfigurasi database (lihat bagian berikut)

# 4. Jalankan seed data awal
node seed.js

# 5. (Opsional) Isi data demo lengkap
node seed-demo.js

# 6. Jalankan server
npm start
```

Server akan berjalan di **http://localhost:3000**

---

## 🗄️ Konfigurasi Database

Buat file `config/db.js` atau sesuaikan yang sudah ada:

```javascript
const mysql = require('mysql2');

const pool = mysql.createPool({
    host:     'localhost',
    user:     'root',        // Ganti dengan user MySQL Anda
    password: '',            // Ganti dengan password MySQL Anda
    database: 'ifinance_db', // Nama database
    waitForConnections: true,
    connectionLimit: 10,
});

module.exports = pool.promise();
```

Buat database MySQL:

```sql
CREATE DATABASE ifinance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Kemudian jalankan:
```bash
node seed.js        # Buat tabel dan akun admin awal
node seed-demo.js   # (Opsional) Isi data demo cabang, produk, transaksi
```

---

## 🔐 Akun Demo

Setelah menjalankan `seed.js`, gunakan akun berikut untuk login:

| Role | Email | Password |
|------|-------|----------|
| 👑 **Owner** | `owner@ifinance.com` | `owner123` |
| 👔 **Manager** | `manager@ifinance.com` | `manager123` |
| 👤 **Employee** | `employee@ifinance.com` | `employee123` |

> ⚠️ **Penting:** Ganti semua password default setelah deployment ke production!

---

## 🎨 Desain UI/UX

iFinance Pro menggunakan konsep **Claymorphism** — gaya desain modern dengan karakteristik:

- 🟤 **Soft 3D Shadow** — bayangan berlapis yang memberikan kedalaman visual
- ⬜ **White Background** — latar bersih dan cerah
- 🎨 **Clay Card** — komponen dengan border putih tebal dan shadow asimetris
- 🖋️ **Typography Premium** — font Outfit (heading) + Inter (body)
- 📱 **Fully Responsive** — sidebar mobile dengan hamburger drawer
- ✨ **Micro-animations** — transisi hover yang halus di setiap elemen interaktif

---

## 📸 Screenshot

### Halaman Welcome
> Foto toko iPhone sebagai background, logo sistem di tengah, tombol masuk yang elegan.

### Dasbor Owner
> Statistik multi-cabang, grafik penjualan, kartu KPI dengan warna dan ikon yang informatif.

### Halaman Kasir
> Interface POS yang bersih untuk transaksi penjualan iPhone.

### Manajemen Supplier & PO
> Form pembelian restok dengan layout grid yang rapi dan tabel log transaksi.

---

## 🗺️ Roadmap

- [x] Sistem login multi-role (Owner, Manager, Employee)
- [x] Dasbor statistik real-time per cabang
- [x] Kasir & manajemen transaksi penjualan
- [x] Manajemen supplier & Purchase Order (PO)
- [x] Transfer stok antar cabang
- [x] Export laporan ke Excel
- [x] Halaman error 404/403/500 yang elegan
- [x] Keamanan session (regeneration, httpOnly cookie)
- [ ] Notifikasi real-time (WebSocket)
- [ ] Multi-currency support
- [ ] Mobile app (React Native)
- [ ] Backup & restore database otomatis
- [ ] Integrasi payment gateway

---

## 🤝 Kontribusi

Kontribusi sangat diterima! Ikuti langkah berikut:

1. **Fork** repository ini
2. Buat branch fitur: `git checkout -b feature/nama-fitur`
3. Commit perubahan: `git commit -m 'feat: tambah fitur X'`
4. Push ke branch: `git push origin feature/nama-fitur`
5. Buat **Pull Request**

---

## 📄 Lisensi

Proyek ini dilisensikan di bawah **MIT License** — lihat file [LICENSE](LICENSE) untuk detail.

---

<div align="center">

**Dibuat dengan ❤️ untuk bisnis ritel iPhone Indonesia**

[🌐 Live Demo](http://localhost:3000) · [🐛 Laporkan Bug](https://github.com/lewassv/iFinance/issues) · [💡 Request Fitur](https://github.com/lewassv/iFinance/issues)

</div>