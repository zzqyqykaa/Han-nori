const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Endpoint publik: Melihat menu makanan jepang & pencarian
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProductById);

// Endpoint privat (Admin Only): Tambah, Edit, Hapus menu makanan beserta upload gambar
router.post(
  '/',
  authenticate,
  authorizeRoles('admin'),
  upload.single('image'),
  productController.createProduct
);

router.put(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  upload.single('image'),
  productController.updateProduct
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('admin'),
  productController.deleteProduct
);

module.exports = router;
