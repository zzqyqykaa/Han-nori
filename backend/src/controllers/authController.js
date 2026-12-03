const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Helper membuat token JWT
const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role_name },
    process.env.JWT_SECRET || 'hannori_secret_key_2026_super_secure',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// 1. REGISTER PENGGUNA BARU
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, address, role } = req.body;

    // Validasi input
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap, email, dan password wajib diisi!'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password minimal harus terdiri dari 6 karakter!'
      });
    }

    // Cek apakah email sudah terdaftar
    const [existingUsers] = await db.query('SELECT id FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (existingUsers.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Email sudah terdaftar. Silakan gunakan email lain atau login.'
      });
    }

    // Tentukan role_id (default: 2 / pelanggan)
    let roleId = 2;
    if (role === 'admin') {
      roleId = 1;
    }

    // Hash password dengan bcrypt
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Simpan ke database
    const [result] = await db.query(
      `INSERT INTO users (role_id, name, email, password, phone, address) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [roleId, name.trim(), email.trim().toLowerCase(), hashedPassword, phone || null, address || null]
    );

    // Ambil user yang baru dibuat
    const [newUsers] = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.address, u.role_id, r.name AS role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [result.insertId]
    );

    const user = newUsers[0];
    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registrasi berhasil! Selamat datang di Han-nori.',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          address: user.address,
          role: user.role_name
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// 2. LOGIN PENGGUNA
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email dan password wajib diisi!'
      });
    }

    // Cari user berdasarkan email
    const [users] = await db.query(
      `SELECT u.id, u.name, u.email, u.password, u.phone, u.address, u.avatar, u.role_id, r.name AS role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = ?`,
      [email.trim().toLowerCase()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password yang Anda masukkan salah.'
      });
    }

    const user = users[0];

    // Bandingkan password hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Email atau password yang Anda masukkan salah.'
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: `Login berhasil! Selamat datang kembali, ${user.name}.`,
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          address: user.address,
          avatar: user.avatar,
          role: user.role_name
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// 3. GET PROFIL PENGGUNA AKTIF (ME)
exports.getProfile = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      message: 'Data profil berhasil diambil.',
      data: {
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          phone: req.user.phone,
          address: req.user.address,
          avatar: req.user.avatar,
          role: req.user.role_name
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// 4. UPDATE PROFIL PENGGUNA
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, phone, address } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap wajib diisi!'
      });
    }

    await db.query(
      `UPDATE users SET name = ?, phone = ?, address = ? WHERE id = ?`,
      [name.trim(), phone || null, address || null, userId]
    );

    const [updatedUsers] = await db.query(
      `SELECT u.id, u.name, u.email, u.phone, u.address, u.avatar, r.name AS role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diperbarui.',
      data: {
        user: updatedUsers[0]
      }
    });
  } catch (error) {
    next(error);
  }
};

// 5. GET SEMUA ROLE (UNTUK REFERENSI / PENGUJIAN)
exports.getRoles = async (req, res, next) => {
  try {
    const [roles] = await db.query('SELECT id, name, description FROM roles ORDER BY id ASC');
    return res.status(200).json({
      success: true,
      data: roles
    });
  } catch (error) {
    next(error);
  }
};
