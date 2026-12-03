const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Inisialisasi Database Connection Pool
require('./src/config/db');

// Import Routes
const authRoutes = require('./src/routes/authRoutes');
const categoryRoutes = require('./src/routes/categoryRoutes');
const productRoutes = require('./src/routes/productRoutes');
const orderRoutes = require('./src/routes/orderRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');

// Import Error Handler
const errorHandler = require('./src/middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware Global
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Penyajian File Statis (Upload Gambar Produk)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Root Endpoint - Info API Han-nori
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Selamat datang di REST API Han-nori Japanese Food UMKM!',
    version: '1.0.0',
    documentation: {
      auth: {
        register: 'POST /api/auth/register',
        login: 'POST /api/auth/login',
        me: 'GET /api/auth/me',
        roles: 'GET /api/auth/roles'
      },
      categories: {
        list: 'GET /api/categories',
        detail: 'GET /api/categories/:id',
        create: 'POST /api/categories (Admin)',
        update: 'PUT /api/categories/:id (Admin)',
        delete: 'DELETE /api/categories/:id (Admin)'
      },
      products: {
        list: 'GET /api/products?category_id=&search=&sort=',
        detail: 'GET /api/products/:id',
        create: 'POST /api/products (Admin, multipart/form-data)',
        update: 'PUT /api/products/:id (Admin, multipart/form-data)',
        delete: 'DELETE /api/products/:id (Admin)'
      },
      orders: {
        create: 'POST /api/orders (User/Pelanggan)',
        my_orders: 'GET /api/orders/my-orders (User/Pelanggan)',
        all_orders: 'GET /api/orders (Admin)',
        detail: 'GET /api/orders/:id',
        update_status: 'PUT /api/orders/:id/status (Admin)'
      },
      dashboard: {
        stats: 'GET /api/dashboard/stats (Admin)'
      }
    },
    test_accounts: {
      admin: {
        email: 'admin@hannori.com',
        password: 'admin123',
        role: 'admin'
      },
      pelanggan: {
        email: 'user@hannori.com',
        password: 'user123',
        role: 'pelanggan'
      }
    }
  });
});

// Pemasangan Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Penanganan Route 404 Not Found
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint '${req.method} ${req.originalUrl}' tidak ditemukan pada server Han-nori.`
  });
});

// Penanganan Error Global
app.use(errorHandler);

// Jalankan Server hanya saat berjalan secara lokal (bukan di Vercel Serverless)
if (!process.env.VERCEL && require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    const { isCloudinaryConfigured } = require('./src/config/cloudinary');
    console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
    if (isCloudinaryConfigured()) {
      console.log(`☁️ Cloud Image: Cloudinary Terhubung (Cloud: ${process.env.CLOUDINARY_CLOUD_NAME})`);
    } else {
      console.log(`📂 Folder upload lokal: http://localhost:${PORT}/uploads/products/ (Cloudinary belum diatur di .env)`);
    }
    console.log(`🔑 Account Admin: admin@hannori.com / admin123`);
    console.log(`👤 Account Pelanggan: user@hannori.com / user123`);
  });
}

// Export app untuk Vercel Serverless Function & testing
module.exports = app;