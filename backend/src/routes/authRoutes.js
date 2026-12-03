const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');

// Endpoint publik
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/roles', authController.getRoles);

// Endpoint privat (memerlukan token autentikasi)
router.get('/me', authenticate, authController.getProfile);
router.put('/profile', authenticate, authController.updateProfile);

module.exports = router;
