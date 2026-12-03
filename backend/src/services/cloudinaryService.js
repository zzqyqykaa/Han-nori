const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const fs = require('fs');
const path = require('path');

/**
 * Upload file gambar ke Cloudinary (dengan fallback ke penyimpanan lokal jika kredensial belum diisi)
 * @param {Express.Multer.File} file Objek file dari Multer
 * @param {string} folder Nama folder di Cloudinary
 * @returns {Promise<{ url: string, publicId?: string, isCloudinary: boolean, filename: string }>}
 */
const uploadToCloudinary = async (file, folder = 'hannori-products') => {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: folder,
        resource_type: 'image',
        transformation: [
          { quality: 'auto', fetch_format: 'auto' } // Optimasi otomatis ukuran & format webp
        ]
      });

      // Hapus file temporary lokal setelah berhasil terunggah ke Cloudinary
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      console.log(`[Cloudinary] Berhasil upload gambar: ${result.secure_url}`);

      return {
        isCloudinary: true,
        url: result.secure_url,
        publicId: result.public_id,
        filename: result.secure_url // Simpan URL lengkap ke kolom `image` produk
      };
    } catch (error) {
      console.error('[Cloudinary Upload Error]:', error.message);
      // Jika upload Cloudinary gagal (misal koneksi internet bermasalah), tetap gunakan file lokal
      return {
        isCloudinary: false,
        url: file.filename,
        filename: file.filename
      };
    }
  }

  // Jika Cloudinary belum dikonfigurasi di .env, gunakan file lokal
  console.log('[Upload] Cloudinary belum diatur, menggunakan penyimpanan lokal:', file.filename);
  return {
    isCloudinary: false,
    url: file.filename,
    filename: file.filename
  };
};

/**
 * Menghapus gambar dari Cloudinary jika berupa URL Cloudinary, atau dari disk lokal jika file lokal
 * @param {string} imagePathOrUrl
 */
const deleteFromCloudinary = async (imagePathOrUrl) => {
  if (!imagePathOrUrl) return;

  if (imagePathOrUrl.startsWith('http://res.cloudinary.com/') || imagePathOrUrl.startsWith('https://res.cloudinary.com/')) {
    try {
      // Ekstrak public_id dari URL Cloudinary: https://res.cloudinary.com/<cloud>/image/upload/v12345/hannori-products/xyz.jpg
      const parts = imagePathOrUrl.split('/image/upload/');
      if (parts.length > 1) {
        const withoutVersion = parts[1].replace(/^v\d+\//, '');
        const publicId = withoutVersion.substring(0, withoutVersion.lastIndexOf('.'));
        if (publicId && isCloudinaryConfigured()) {
          await cloudinary.uploader.destroy(publicId);
          console.log(`[Cloudinary] Berhasil menghapus gambar: ${publicId}`);
        }
      }
    } catch (err) {
      console.error('[Cloudinary Delete Error]:', err.message);
    }
  } else if (!imagePathOrUrl.startsWith('http')) {
    // Hapus dari disk lokal jika ada
    const localPath = path.join(__dirname, '..', '..', 'uploads', 'products', imagePathOrUrl);
    if (fs.existsSync(localPath)) {
      try {
        fs.unlinkSync(localPath);
      } catch (e) {
        // Abaikan jika gagal
      }
    }
  }
};

module.exports = {
  uploadToCloudinary,
  deleteFromCloudinary,
  isCloudinaryConfigured
};
