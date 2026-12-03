const db = require('../config/db');

// Helper membuat slug
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
};

// 1. GET ALL CATEGORIES
exports.getAllCategories = async (req, res, next) => {
  try {
    const [categories] = await db.query(
      `SELECT c.id, c.name, c.slug, c.description, c.icon, c.created_at,
              COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON c.id = p.category_id AND p.is_available = 1
       GROUP BY c.id
       ORDER BY c.id ASC`
    );

    return res.status(200).json({
      success: true,
      message: 'Daftar kategori berhasil diambil.',
      data: categories
    });
  } catch (error) {
    next(error);
  }
};

// 2. GET CATEGORY BY ID
exports.getCategoryById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [categories] = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan.'
      });
    }

    const [products] = await db.query(
      `SELECT id, name, description, price, stock, image, is_available, created_at 
       FROM products 
       WHERE category_id = ? 
       ORDER BY id DESC`,
      [id]
    );

    const category = categories[0];
    category.products = products;

    return res.status(200).json({
      success: true,
      message: 'Detail kategori berhasil diambil.',
      data: category
    });
  } catch (error) {
    next(error);
  }
};

// 3. CREATE CATEGORY (Admin Only)
exports.createCategory = async (req, res, next) => {
  try {
    const { name, description, icon } = req.body;

    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Nama kategori wajib diisi!'
      });
    }

    const slug = slugify(name);

    // Cek duplikasi slug
    const [existing] = await db.query('SELECT id FROM categories WHERE slug = ?', [slug]);
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Kategori dengan nama tersebut sudah ada.'
      });
    }

    const [result] = await db.query(
      'INSERT INTO categories (name, slug, description, icon) VALUES (?, ?, ?, ?)',
      [name.trim(), slug, description || null, icon || 'ramen_dining']
    );

    const [newCategory] = await db.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);

    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan.',
      data: newCategory[0]
    });
  } catch (error) {
    next(error);
  }
};

// 4. UPDATE CATEGORY (Admin Only)
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description, icon } = req.body;

    const [categories] = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan.'
      });
    }

    let slug = categories[0].slug;
    if (name && name.trim() !== categories[0].name) {
      slug = slugify(name);
      const [existing] = await db.query('SELECT id FROM categories WHERE slug = ? AND id != ?', [slug, id]);
      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Kategori dengan nama tersebut sudah ada.'
        });
      }
    }

    await db.query(
      'UPDATE categories SET name = ?, slug = ?, description = ?, icon = ? WHERE id = ?',
      [
        name ? name.trim() : categories[0].name,
        slug,
        description !== undefined ? description : categories[0].description,
        icon || categories[0].icon,
        id
      ]
    );

    const [updated] = await db.query('SELECT * FROM categories WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil diperbarui.',
      data: updated[0]
    });
  } catch (error) {
    next(error);
  }
};

// 5. DELETE CATEGORY (Admin Only)
exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [categories] = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Kategori tidak ditemukan.'
      });
    }

    // Cek apakah masih ada produk yang menggunakan kategori ini
    const [products] = await db.query('SELECT COUNT(*) AS count FROM products WHERE category_id = ?', [id]);
    if (products[0].count > 0) {
      return res.status(400).json({
        success: false,
        message: `Kategori tidak dapat dihapus karena masih digunakan oleh ${products[0].count} menu makanan.`
      });
    }

    await db.query('DELETE FROM categories WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: 'Kategori berhasil dihapus.'
    });
  } catch (error) {
    next(error);
  }
};
