const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const isCloudDb = process.env.DB_HOST && !['127.0.0.1', 'localhost'].includes(process.env.DB_HOST);

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '3306', 10),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'hannori_db',
  waitForConnections: true,
  connectionLimit: process.env.VERCEL ? 3 : 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  // Dukungan SSL otomatis untuk cloud database (Aiven / PlanetScale / AWS RDS)
  ssl: (process.env.DB_SSL === 'true' || isCloudDb) ? { rejectUnauthorized: false } : undefined
});

// Test connection on startup
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log(`[Database] Terhubung ke MySQL database '${process.env.DB_NAME || 'hannori_db'}' dengan sukses.`);
    connection.release();
  } catch (err) {
    console.error('[Database ERROR] Gagal terhubung ke MySQL:', err.message);
  }
})();

module.exports = pool;