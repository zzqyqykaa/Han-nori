const multer = require('multer');

const errorHandler = (err, req, res, next) => {
  console.error('[Error Handler]:', err);

  // Tangani error dari Multer (file upload)
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'Ukuran file terlalu besar! Maksimal ukuran file adalah 5 MB.'
      });
    }
    return res.status(400).json({
      success: false,
      message: `Error upload file: ${err.message}`
    });
  }

  // Pesan error kustom dari filter file
  if (err.message && err.message.includes('Format file tidak didukung')) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }

  // Error database atau error server umum
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.message || 'Terjadi kesalahan internal pada server.',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;
