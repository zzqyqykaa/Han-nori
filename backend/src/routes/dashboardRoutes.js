const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const authenticate = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/roleMiddleware');

// Endpoint privat khusus Admin
router.get('/stats', authenticate, authorizeRoles('admin'), dashboardController.getStats);

module.exports = router;
