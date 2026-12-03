const db = require('../config/db');

// Helper nomor pesanan unik
const generateOrderNumber = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomStr = Math.floor(1000 + Math.random() * 9000);
  return `HN-${dateStr}-${randomStr}`;
};

// 1. BUAT PESANAN BARU (PELANGGAN)
exports.createOrder = async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    const { items, payment_method, customer_notes, table_number } = req.body;
    const userId = req.user.id;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Keranjang belanja kosong! Silakan pilih menu makanan terlebih dahulu.'
      });
    }

    // Mulai Database Transaction
    await connection.beginTransaction();

    let totalAmount = 0;
    const preparedItems = [];

    // Validasi setiap produk dan ketersediaan stok
    for (const item of items) {
      const { product_id, quantity } = item;
      const qty = parseInt(quantity, 10);

      if (!product_id || isNaN(qty) || qty <= 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Format data item pesanan tidak valid.'
        });
      }

      // Kunci baris dengan FOR UPDATE agar race condition stok dicegah
      const [products] = await connection.query(
        'SELECT id, name, price, stock, is_available FROM products WHERE id = ? FOR UPDATE',
        [product_id]
      );

      if (products.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: `Menu dengan ID ${product_id} tidak ditemukan.`
        });
      }

      const product = products[0];

      if (!product.is_available) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Menu '${product.name}' saat ini sedang tidak tersedia.`
        });
      }

      if (product.stock < qty) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Stok menu '${product.name}' tidak mencukupi (Tersisa: ${product.stock}, diminta: ${qty}).`
        });
      }

      const subtotal = parseFloat(product.price) * qty;
      totalAmount += subtotal;

      preparedItems.push({
        product_id: product.id,
        product_name: product.name,
        price: parseFloat(product.price),
        quantity: qty,
        subtotal: subtotal
      });

      // Kurangi stok produk
      await connection.query(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [qty, product.id]
      );
    }

    const orderNumber = generateOrderNumber();

    // Simpan ke tabel orders
    const [orderResult] = await connection.query(
      `INSERT INTO orders (order_number, user_id, total_amount, status, payment_method, customer_notes, table_number) 
       VALUES (?, ?, ?, 'pending', ?, ?, ?)`,
      [
        orderNumber,
        userId,
        totalAmount,
        payment_method || 'Cash / Tunai',
        customer_notes || null,
        table_number || null
      ]
    );

    const orderId = orderResult.insertId;

    // Simpan setiap item ke order_items
    for (const item of preparedItems) {
      await connection.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity, subtotal) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.product_id, item.product_name, item.price, item.quantity, item.subtotal]
      );
    }

    // Commit transaksi
    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Pesanan berhasil dibuat! Tim dapur Han-nori siap menyajikan.',
      data: {
        order_id: orderId,
        order_number: orderNumber,
        total_amount: totalAmount,
        status: 'pending',
        items: preparedItems
      }
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};

// 2. GET PESANAN SAYA (PELANGGAN)
exports.getMyOrders = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const [orders] = await db.query(
      `SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_method, 
              o.customer_notes, o.table_number, o.created_at,
              COUNT(oi.id) AS total_items
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = ?
       GROUP BY o.id
       ORDER BY o.id DESC`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Riwayat pesanan Anda berhasil diambil.',
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

// 3. GET SEMUA PESANAN (ADMIN)
exports.getAllOrders = async (req, res, next) => {
  try {
    const { status, search } = req.query;

    let query = `
      SELECT o.id, o.order_number, o.total_amount, o.status, o.payment_method, 
             o.customer_notes, o.table_number, o.created_at,
             u.id AS user_id, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone,
             COUNT(oi.id) AS total_items
      FROM orders o
      JOIN users u ON o.user_id = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ` AND o.status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (o.order_number LIKE ? OR u.name LIKE ? OR u.email LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` GROUP BY o.id ORDER BY o.id DESC`;

    const [orders] = await db.query(query, params);

    return res.status(200).json({
      success: true,
      message: 'Daftar seluruh pesanan berhasil diambil.',
      count: orders.length,
      data: orders
    });
  } catch (error) {
    next(error);
  }
};

// 4. GET DETAIL PESANAN BY ID
exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const role = req.user.role_name;

    const [orders] = await db.query(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone 
       FROM orders o
       JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [id]
    );

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan.'
      });
    }

    const order = orders[0];

    // Otorisasi: Pelanggan hanya bisa melihat pesanannya sendiri
    if (role !== 'admin' && order.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki izin untuk melihat detail pesanan ini.'
      });
    }

    // Ambil item produk dalam pesanan
    const [items] = await db.query(
      `SELECT oi.*, p.image, p.category_id, c.name AS category_name
       FROM order_items oi
       LEFT JOIN products p ON oi.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE oi.order_id = ?`,
      [id]
    );

    order.items = items.map((it) => ({
      ...it,
      price: parseFloat(it.price),
      subtotal: parseFloat(it.subtotal),
      image_url: it.image
        ? (it.image.startsWith('http') ? it.image : `${req.protocol}://${req.get('host')}/uploads/products/${it.image}`)
        : null
    }));

    return res.status(200).json({
      success: true,
      message: 'Detail pesanan berhasil diambil.',
      data: order
    });
  } catch (error) {
    next(error);
  }
};

// 5. UPDATE STATUS PESANAN (ADMIN ONLY)
exports.updateOrderStatus = async (req, res, next) => {
  const connection = await db.getConnection();
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'processing', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status tidak valid. Pilihan: ${validStatuses.join(', ')}.`
      });
    }

    await connection.beginTransaction();

    const [orders] = await connection.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [id]);
    if (orders.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Pesanan tidak ditemukan.'
      });
    }

    const currentOrder = orders[0];

    // Jika dibatalkan dan status sebelumnya bukan cancelled, kembalikan stok produk
    if (status === 'cancelled' && currentOrder.status !== 'cancelled') {
      const [items] = await connection.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [id]);
      for (const item of items) {
        await connection.query('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.product_id]);
      }
    }

    await connection.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `Status pesanan #${currentOrder.order_number} berhasil diubah menjadi '${status}'.`
    });
  } catch (error) {
    await connection.rollback();
    next(error);
  } finally {
    connection.release();
  }
};
