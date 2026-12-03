const db = require('../config/db');
const fs = require('fs');
const path = require('path');
const { uploadToCloudinary, deleteFromCloudinary } = require('../services/cloudinaryService');

// Helper URL gambar lengkap
const formatProduct = (product, req) => {
  const protocol = req.protocol;
  const host = req.get('host');
  let imageUrl = null;

  if (product.image) {
    if (product.image.startsWith('http://') || product.image.startsWith('https://')) {
      imageUrl = product.image;
    } else {
      imageUrl = `${protocol}://${host}/uploads/products/${product.image}`;
    }
  }

  return {
    ...product,
    price: parseFloat(product.price),
    stock: parseInt(product.stock, 10),
    is_available: Boolean(product.is_available),
    image_url: imageUrl
  };
};

// 1. GET ALL PRODUCTS (Daftar Menu Makanan Jepang)
// Query params: category_id, search, available_only, sort
exports.getAllProducts = async (req, res, next) => {
  try {
    const { category_id, search, available_only, sort } = req.query;

    let query = `
      SELECT p.id, p.category_id, p.name, p.description, p.price, p.stock, 
             p.image, p.is_available, p.created_at, p.updated_at,
             c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon
      FROM products p
      JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (category_id) {
      query += ` AND p.category_id = ?`;
      params.push(category_id);
    }

    if (search && search.trim() !== '') {
      query += ` AND (p.name LIKE ? OR p.description LIKE ?)`;
      params.push(`%${search.trim()}%`, `%${search.trim()}%`);
    }

    if (available_only === 'true' || available_only === '1') {
      query += ` AND p.is_available = 1 AND p.stock > 0`;
    }

    // Urutan
    if (sort === 'price_asc') {
      query += ` ORDER BY p.price ASC`;
    } else if (sort === 'price_desc') {
      query += ` ORDER BY p.price DESC`;
    } else if (sort === 'name_asc') {
      query += ` ORDER BY p.name ASC`;
    } else {
      query += ` ORDER BY p.id DESC`;
    }

    const [rows] = await db.query(query, params);
    const formatted = rows.map((p) => formatProduct(p, req));

    return res.status(200).json({
      success: true,
      message: 'Daftar menu makanan berhasil diambil.',
      count: formatted.length,
      data: formatted
    });
  } catch (error) {
    next(error);
  }
};

// 2. GET PRODUCT BY ID
exports.getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `SELECT p.id, p.category_id, p.name, p.description, p.price, p.stock, 
              p.image, p.is_available, p.created_at, p.updated_at,
              c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu makanan tidak ditemukan.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Detail menu makanan berhasil diambil.',
      data: formatProduct(rows[0], req)
    });
  } catch (error) {
    next(error);
  }
};

// 3. CREATE PRODUCT (Admin Only, Support Image Upload)
exports.createProduct = async (req, res, next) => {
  try {
    const { category_id, name, description, price, stock, is_available } = req.body;

    // Validasi input wajib
    if (!name || !category_id || price === undefined) {
      // Hapus file yang terlanjur terupload jika validasi gagal
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(400).json({
        success: false,
        message: 'Nama menu, kategori, dan harga wajib diisi!'
      });
    }

    if (isNaN(price) || parseFloat(price) < 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Harga menu harus berupa angka positif!'
      });
    }

    // Periksa apakah category_id valid
    const [categories] = await db.query('SELECT id FROM categories WHERE id = ?', [category_id]);
    if (categories.length === 0) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Kategori yang dipilih tidak valid.'
      });
    }

    // Upload gambar ke Cloudinary (atau disk lokal jika belum diatur)
    let imageFilename = null;
    if (req.file) {
      const uploadResult = await uploadToCloudinary(req.file);
      imageFilename = uploadResult ? uploadResult.filename : null;
    }

    const [result] = await db.query(
      `INSERT INTO products (category_id, name, description, price, stock, image, is_available) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        category_id,
        name.trim(),
        description ? description.trim() : null,
        parseFloat(price),
        stock !== undefined ? parseInt(stock, 10) : 50,
        imageFilename,
        is_available !== undefined ? (is_available === 'true' || is_available === '1' || is_available === true ? 1 : 0) : 1
      ]
    );

    const [newProducts] = await db.query(
      `SELECT p.*, c.name AS category_name 
       FROM products p 
       JOIN categories c ON p.category_id = c.id 
       WHERE p.id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Menu makanan berhasil ditambahkan.',
      data: formatProduct(newProducts[0], req)
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

// 4. UPDATE PRODUCT (Admin Only)
exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { category_id, name, description, price, stock, is_available } = req.body;

    const [existing] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existing.length === 0) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({
        success: false,
        message: 'Menu makanan tidak ditemukan.'
      });
    }

    const currentProduct = existing[0];
    let imageFilename = currentProduct.image;

    // Jika ada file gambar baru yang diupload
    if (req.file) {
      const uploadResult = await uploadToCloudinary(req.file);
      imageFilename = uploadResult ? uploadResult.filename : imageFilename;

      // Hapus file lama jika ada (dari Cloudinary atau disk lokal)
      if (currentProduct.image) {
        await deleteFromCloudinary(currentProduct.image);
      }
    }

    // Validasi kategori jika diberikan
    const finalCategoryId = category_id !== undefined ? category_id : currentProduct.category_id;
    if (category_id !== undefined) {
      const [categories] = await db.query('SELECT id FROM categories WHERE id = ?', [finalCategoryId]);
      if (categories.length === 0) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(400).json({
          success: false,
          message: 'Kategori yang dipilih tidak valid.'
        });
      }
    }

    await db.query(
      `UPDATE products 
       SET category_id = ?, name = ?, description = ?, price = ?, stock = ?, image = ?, is_available = ?
       WHERE id = ?`,
      [
        finalCategoryId,
        name !== undefined ? name.trim() : currentProduct.name,
        description !== undefined ? description.trim() : currentProduct.description,
        price !== undefined ? parseFloat(price) : currentProduct.price,
        stock !== undefined ? parseInt(stock, 10) : currentProduct.stock,
        imageFilename,
        is_available !== undefined ? (is_available === 'true' || is_available === '1' || is_available === true ? 1 : 0) : currentProduct.is_available,
        id
      ]
    );

    const [updated] = await db.query(
      `SELECT p.*, c.name AS category_name 
       FROM products p 
       JOIN categories c ON p.category_id = c.id 
       WHERE p.id = ?`,
      [id]
    );

    return res.status(200).json({
      success: true,
      message: 'Menu makanan berhasil diperbarui.',
      data: formatProduct(updated[0], req)
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

// 5. DELETE PRODUCT (Admin Only)
exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [existing] = await db.query('SELECT * FROM products WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Menu makanan tidak ditemukan.'
      });
    }

    const product = existing[0];

    // Cek apakah produk pernah dipesan dalam order_items
    const [ordersCount] = await db.query('SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?', [id]);
    if (ordersCount[0].count > 0) {
      // Soft-delete / non-aktifkan agar riwayat transaksi tetap terjaga
      await db.query('UPDATE products SET is_available = 0, stock = 0 WHERE id = ?', [id]);
      return res.status(200).json({
        success: true,
        message: 'Menu memiliki riwayat pesanan, status menu berhasil dinonaktifkan (arsip).'
      });
    }

    // Hapus file gambar jika ada (dari Cloudinary atau disk lokal)
    if (product.image) {
      await deleteFromCloudinary(product.image);
    }

    await db.query('DELETE FROM products WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Menu makanan berhasil dihapus secara permanen.'
    });
  } catch (error) {
    next(error);
  }
};
