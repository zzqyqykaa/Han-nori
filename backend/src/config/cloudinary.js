const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const cloudinary = require('cloudinary').v2;

// Konfigurasi Cloudinary dari Environment Variables
// Cloudinary SDK otomatis mengenali CLOUDINARY_URL jika diisi
if (process.env.CLOUDINARY_URL) {
  cloudinary.config({
    cloudinary_url: process.env.CLOUDINARY_URL,
    secure: true
  });
} else {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true
  });
}

/**
 * Memeriksa apakah kredensial Cloudinary sudah diatur di file .env
 * @returns {boolean}
 */
const isCloudinaryConfigured = () => {
  if (process.env.CLOUDINARY_URL && process.env.CLOUDINARY_URL.startsWith('cloudinary://')) {
    return true;
  }
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(
    CLOUDINARY_CLOUD_NAME &&
    CLOUDINARY_API_KEY &&
    CLOUDINARY_API_SECRET &&
    !CLOUDINARY_CLOUD_NAME.includes('your_') &&
    !CLOUDINARY_API_KEY.includes('your_')
  );
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured
};
