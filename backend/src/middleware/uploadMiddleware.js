const multer = require('multer');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Pada environment serverless (seperti Vercel), hanya /tmp yang bisa ditulisi (read-only root FS)
const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.NOW_REGION);
const localUploadDir = path.join(__dirname, '..', '..', 'uploads', 'products');
const tmpUploadDir = path.join(os.tmpdir(), 'hannori-uploads', 'products');

const resolveUploadDir = () => {
  const targetDir = isServerless ? tmpUploadDir : localUploadDir;
  if (!fs.existsSync(targetDir)) {
    try {
      fs.mkdirSync(targetDir, { recursive: true });
    } catch (err) {
      // Fallback ke OS temp directory jika filesystem utama read-only
      if (!fs.existsSync(tmpUploadDir)) {
        fs.mkdirSync(tmpUploadDir, { recursive: true });
      }
      return tmpUploadDir;
    }
  }
  return targetDir;
};

// Konfigurasi penyimpanan disk multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      const dir = resolveUploadDir();
      cb(null, dir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `menu-${uniqueSuffix}${ext}`);
  }
});

// Filter tipe file gambar
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

  if (allowedExtensions.includes(ext) && allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format file tidak didukung! Hanya diperbolehkan upload gambar JPG, JPEG, PNG, atau WEBP.'), false);
  }
};

// Limit ukuran file 5 MB
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB
  },
  fileFilter: fileFilter
});

module.exports = upload;
