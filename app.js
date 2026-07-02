const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');

// 1. Inisialisasi Aplikasi Express
const app = express();
const PORT = process.env.PORT || 3000;

// 2. WAJIB DI ATAS: Konfigurasi View Engine EJS dan Folder Views
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 3. Konfigurasi Middleware Pengolah Data dan File Statis
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// 4. Konfigurasi Session untuk Keamanan Sistem
app.use(session({
    secret: 'kunci_rahasia_dan_unik_untuk_keamanan_iphone_store_2026',
    resave: false,
    saveUninitialized: false,
    cookie: { 
        secure: false, 
        maxAge: 1000 * 60 * 60 * 2 
    }
}));

// 5. Import Rute Aplikasi
const dashboardRoutes = require('./routes/dashboardRoutes');
const branchRoutes = require('./routes/branchRoutes');
const financeRoutes = require('./routes/financeRoutes');
const authRoutes = require('./routes/authRoutes');

// 6. Peta Endpoint Rute Utama (Wajib Berada di Bawah Set Engine)
app.use('/auth', authRoutes);
app.use('/', dashboardRoutes);
app.use('/branches', branchRoutes);
app.use('/finance', financeRoutes);

// 7. Menjalankan Server
app.listen(PORT, () => {
    console.log(`Server iFinance berjalan profesional di http://localhost:${PORT}`);
});