const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ message: 'Unauthorized' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role_id, r.name as role_name, u.is_active, u.photo_path, u.experience
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.id = ?`,
      [payload.userId]
    );
    if (!rows.length || !rows[0].is_active) return res.status(401).json({ message: 'Unauthorized' });
    req.user = rows[0];
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role_name)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
}

module.exports = { auth, requireRole };
