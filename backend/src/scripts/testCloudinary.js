const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

async function testConnection() {
  console.log('--- TEST KONEKSI CLOUDINARY HAN-NORI ---');
  console.log('Status Terkonfigurasi:', isCloudinaryConfigured());
  console.log('Cloud Name di .env   :', process.env.CLOUDINARY_CLOUD_NAME || '(kosong)');
  console.log('API Key di .env      :', process.env.CLOUDINARY_API_KEY ? `${process.env.CLOUDINARY_API_KEY.slice(0, 6)}...` : '(kosong)');
  console.log('API Secret di .env   :', process.env.CLOUDINARY_API_SECRET ? 'Terisi (disembunyikan)' : '(kosong)');

  try {
    const res = await cloudinary.api.ping();
    console.log('\n✅ SUKSES! Cloudinary berhasil terhubung:', res);
  } catch (err) {
    console.error('\n❌ GAGAL! Error dari Cloudinary:');
    console.error('Pesan:', err.message || err);
    if (err.http_code === 401 && (err.message || '').includes('cloud_name mismatch')) {
      console.error('\n⚠️ PENYEBAB: Nilai CLOUDINARY_CLOUD_NAME tidak cocok dengan API Key ini!');
      console.error('Biasanya nama akun/tampilan ("Root") tertukar dengan Cloud Name asli.');
      console.error('Silakan cek dashboard Cloudinary dan cari "Cloud name" (biasanya huruf kecil acak/unik).');
    }
  }
}

testConnection();
