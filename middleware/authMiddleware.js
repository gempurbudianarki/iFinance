// ============================================================
// authMiddleware.js — iFinance Pro Security Layer
// ============================================================

/**
 * isAuthenticated — Wajib login sebelum mengakses halaman manapun.
 * Jika belum login, redirect ke halaman welcome.
 */
exports.isAuthenticated = (req, res, next) => {
    if (req.session && req.session.userId) {
        return next();
    }
    // Simpan URL yang dituju agar bisa redirect setelah login (opsional)
    req.session.returnTo = req.originalUrl;
    return res.redirect('/welcome');
};

/**
 * isGuest — Mencegah user yang SUDAH login mengakses halaman welcome/login.
 * Jika sudah login, langsung ke dashboard.
 */
exports.isGuest = (req, res, next) => {
    if (req.session && req.session.userId) {
        return res.redirect('/');
    }
    return next();
};

/**
 * isOwner — Hanya owner yang boleh akses.
 * Render halaman 403 jika bukan owner.
 */
exports.isOwner = (req, res, next) => {
    if (req.session && req.session.userRole === 'owner') {
        return next();
    }
    return res.status(403).render('error', {
        code: '403',
        title: 'Akses Ditolak',
        message: 'Halaman ini hanya dapat diakses oleh Pemilik Usaha (Owner). Hubungi administrator jika Anda merasa ini adalah kesalahan.',
        backUrl: '/',
        backLabel: 'Kembali ke Dasbor'
    });
};

/**
 * isOwnerOrManager — Owner dan Manager boleh akses.
 */
exports.isOwnerOrManager = (req, res, next) => {
    const allowed = ['owner', 'manager'];
    if (req.session && allowed.includes(req.session.userRole)) {
        return next();
    }
    return res.status(403).render('error', {
        code: '403',
        title: 'Akses Ditolak',
        message: 'Halaman ini hanya dapat diakses oleh Owner atau Manager. Anda tidak memiliki wewenang yang cukup.',
        backUrl: '/',
        backLabel: 'Kembali ke Dasbor'
    });
};

/**
 * hasRole — Role-based guard dinamis.
 * @param {string[]} allowedRoles — daftar role yang diizinkan
 */
exports.hasRole = (allowedRoles) => {
    return (req, res, next) => {
        if (req.session && allowedRoles.includes(req.session.userRole)) {
            return next();
        }
        return res.status(403).render('error', {
            code: '403',
            title: 'Akses Ditolak',
            message: 'Peran akun Anda tidak memiliki wewenang untuk membuka halaman ini.',
            backUrl: '/',
            backLabel: 'Kembali ke Dasbor'
        });
    };
};