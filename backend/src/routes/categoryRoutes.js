const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

// Endpoint publik: Semua orang bisa melihat daftar dan detail kategori
router.get('/', categoryController.getAllCategories);
router.get('/:id', categoryController.getCategoryById);

// Endpoint privat (Hanya Admin yang dapat mengelola kategori)
router.post('/', authenticate, authorizeRoles('admin'), categoryController.createCategory);
router.put('/:id', authenticate, authorizeRoles('admin'), categoryController.updateCategory);
router.delete('/:id', authenticate, authorizeRoles('admin'), categoryController.deleteCategory);

module.exports = router;
