const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

// Endpoint privat (Pengguna harus login)
router.post('/', authenticate, orderController.createOrder);
router.get('/my-orders', authenticate, orderController.getMyOrders);
router.get('/:id', authenticate, orderController.getOrderById);

// Endpoint khusus Admin: Melihat seluruh pesanan & ubah status
router.get('/', authenticate, authorizeRoles('admin'), orderController.getAllOrders);
router.patch('/:id/status', authenticate, authorizeRoles('admin'), orderController.updateOrderStatus);
router.put('/:id/status', authenticate, authorizeRoles('admin'), orderController.updateOrderStatus);

module.exports = router;
