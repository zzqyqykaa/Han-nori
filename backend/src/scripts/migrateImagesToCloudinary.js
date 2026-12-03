const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const db = require('../config/db');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

async function migrateAllImages() {
  console.log('=== MIGRASI SEMUA GAMBAR LOKAL KE CLOUDINARY ===');
  if (!isCloudinaryConfigured()) {
    console.error('❌ Cloudinary belum dikonfigurasi dengan benar di .env!');
    process.exit(1);
  }

  try {
    const [products] = await db.query('SELECT id, name, image FROM products');
    console.log(`Ditemukan ${products.length} produk di database.\n`);

    let uploadedCount = 0;
    let skippedCount = 0;

    for (const p of products) {
      if (!p.image) {
        console.log(`- [SKIP] ID ${p.id} (${p.name}): Tidak ada gambar.`);
        skippedCount++;
        continue;
      }

      if (p.image.startsWith('http://') || p.image.startsWith('https://')) {
        console.log(`- [SKIP] ID ${p.id} (${p.name}): Sudah menggunakan URL cloud (${p.image.slice(0, 45)}...).`);
        skippedCount++;
        continue;
      }

      const localPath = path.join(__dirname, '..', '..', 'uploads', 'products', p.image);
      if (!fs.existsSync(localPath)) {
        console.log(`- [NOT FOUND] ID ${p.id} (${p.name}): File ${p.image} tidak ada di disk.`);
        skippedCount++;
        continue;
      }

      console.log(`- [UPLOADING] ID ${p.id} (${p.name}): Mengunggah ${p.image} ke Cloudinary...`);
      const uploadRes = await cloudinary.uploader.upload(localPath, {
        folder: 'hannori-products',
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }]
      });

      await db.query('UPDATE products SET image = ? WHERE id = ?', [uploadRes.secure_url, p.id]);
      console.log(`  -> Berhasil! URL: ${uploadRes.secure_url}`);
      uploadedCount++;
    }

    console.log(`\n🎉 SELESAI! ${uploadedCount} gambar berhasil diunggah ke Cloudinary, ${skippedCount} dilewati.`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error migrasi:', error);
    process.exit(1);
  }
}

migrateAllImages();
