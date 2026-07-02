exports.isAuthenticated = (req, res, next) => {
    if (req.session && req.session.userId) {
        return next();
    }
    res.redirect('/auth/login');
};

exports.isOwner = (req, res, next) => {
    if (req.session && req.session.userRole === 'owner') {
        return next();
    }
    res.status(403).send('Akses Ditolak: Halaman ini hanya dapat diakses oleh pemilik utama usaha.');
};