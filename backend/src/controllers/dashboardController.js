const db = require('../config/db');

// DASHBOARD STATISTIK UNTUK ADMIN UMKM
exports.getStats = async (req, res, next) => {
  try {
    // 1. Total Menu / Produk
    const [productCount] = await db.query('SELECT COUNT(*) AS total FROM products');

    // 2. Total Pelanggan Terdaftar
    const [customerCount] = await db.query('SELECT COUNT(*) AS total FROM users WHERE role_id = 2');

    // 3. Total Pesanan
    const [orderCount] = await db.query('SELECT COUNT(*) AS total FROM orders');

    // 4. Pesanan Pending (Menunggu Diproses)
    const [pendingOrders] = await db.query("SELECT COUNT(*) AS total FROM orders WHERE status = 'pending'");

    // 5. Total Pendapatan / Penjualan (dari status completed)
    const [revenue] = await db.query(
      "SELECT COALESCE(SUM(total_amount), 0) AS total_revenue FROM orders WHERE status = 'completed'"
    );

    // 6. Menu Stok Menipis (< 10)
    const [lowStock] = await db.query(
      'SELECT id, name, stock, price FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 5'
    );
    const formattedLowStock = lowStock.map(p => ({
      ...p,
      price: parseFloat(p.price) || 0,
      stock: parseInt(p.stock, 10) || 0
    }));

    // 7. Pesanan Terbaru
    const [recentOrders] = await db.query(
      `SELECT o.id, o.order_number, o.total_amount, o.status, o.created_at, u.name AS customer_name
       FROM orders o
       JOIN users u ON o.user_id = u.id
       ORDER BY o.id DESC
       LIMIT 5`
    );
    const formattedRecentOrders = recentOrders.map(o => ({
      ...o,
      total_amount: parseFloat(o.total_amount) || 0
    }));

    return res.status(200).json({
      success: true,
      message: 'Statistik dashboard UMKM Han-nori berhasil diambil.',
      data: {
        total_products: productCount[0].total,
        total_customers: customerCount[0].total,
        total_orders: orderCount[0].total,
        pending_orders: pendingOrders[0].total,
        total_revenue: parseFloat(revenue[0].total_revenue),
        low_stock_products: formattedLowStock,
        recent_orders: formattedRecentOrders
      }
    });
  } catch (error) {
    next(error);
  }
};
