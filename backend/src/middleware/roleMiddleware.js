/**
 * Middleware untuk membatasi akses endpoint berdasarkan role pengguna.
 * @param {...string} allowedRoles - Contoh: authorizeRoles('admin') atau authorizeRoles('admin', 'pelanggan')
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role_name) {
      return res.status(403).json({
        success: false,
        message: 'Akses terlarang. Informasi role tidak ditemukan.'
      });
    }

    if (!allowedRoles.includes(req.user.role_name)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Endpoint ini hanya dapat diakses oleh role: ${allowedRoles.join(', ')}.`
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
