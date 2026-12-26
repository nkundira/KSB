const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { logAudit } = require('../utils/audit');

function matchesCode(provided, expected) {
  if (!expected || !provided) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function issueToken(user) {
  return jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '8h' });
}

function isLocalRequest(req) {
  const ip = String(req.ip || req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
  if (['127.0.0.1', '::1'].includes(ip)) return true;
  if (/^(192\.168\.|10\.)/.test(ip)) return true;
  const match = ip.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

function dbErrorResponse(res, err) {
  console.error(err);
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT'].includes(err.code)) {
    return res.status(503).json({ message: 'Database server unavailable' });
  }
  return res.status(500).json({ message: 'Server error' });
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.password_hash, u.is_active, u.photo_path, r.name as role_name
       FROM users u JOIN roles r ON r.id = u.role_id WHERE u.email = ?`,
      [email]
    );
    if (!rows.length) return res.status(401).json({ message: 'Invalid credentials' });
    const user = rows[0];
    if (!user.is_active) return res.status(401).json({ message: 'Account disabled' });

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
    const token = issueToken(user);

    await logAudit({ userId: user.id, action: 'LOGIN', entityType: 'user', entityId: user.id, ipAddress: req.ip });

    res.json({
      token,
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role_name, photo_path: user.photo_path || null }
    });
  } catch (err) {
    return dbErrorResponse(res, err);
  }
}

async function me(req, res) {
  res.json({ user: req.user });
}

async function autoLogin(req, res) {
  if (!isLocalRequest(req)) return res.status(403).json({ message: 'Forbidden' });
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.photo_path, r.name as role_name
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE u.is_active = TRUE
       ORDER BY (r.name = 'director') DESC, u.id ASC LIMIT 1`
    );
    if (!rows.length) return res.status(404).json({ message: 'No active account' });
    const user = rows[0];
    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
    await logAudit({ userId: user.id, action: 'LOGIN', entityType: 'user', entityId: user.id, ipAddress: req.ip });
    res.json({
      token: issueToken(user),
      user: { id: user.id, full_name: user.full_name, email: user.email, role: user.role_name, photo_path: user.photo_path || null }
    });
  } catch (err) {
    return dbErrorResponse(res, err);
  }
}

async function setupStatus(req, res) {
  try {
    const [[row]] = await pool.query('SELECT COUNT(*) as count FROM users');
    res.json({ available: Number(row.count) === 0 });
  } catch (err) {
    return dbErrorResponse(res, err);
  }
}

async function setup(req, res) {
  try {
    const { full_name, email, password } = req.body || {};
    if (!full_name || !email || !password) {
      return res.status(400).json({ message: 'full_name, email and password required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const [[countRow]] = await pool.query('SELECT COUNT(*) as count FROM users');
    if (Number(countRow.count) > 0) {
      return res.status(403).json({ message: 'Setup is only available when no accounts exist' });
    }

    const [[dirRole]] = await pool.query("SELECT id FROM roles WHERE name='director'");
    if (!dirRole) return res.status(500).json({ message: 'Server error' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (role_id, full_name, email, password_hash, is_active) VALUES (?,?,?,?,TRUE)',
      [dirRole.id, full_name, email, hash]
    );

    const user = { id: result.insertId, full_name, email, role: 'director' };
    await logAudit({ userId: user.id, action: 'SIGNUP', entityType: 'user', entityId: user.id, ipAddress: req.ip });
    res.status(201).json({ token: issueToken(user), user });
  } catch (err) {
    return dbErrorResponse(res, err);
  }
}

async function signupStatus(req, res) {
  try {
    const [[row]] = await pool.query('SELECT COUNT(*) as count FROM users');
    const noUsers = Number(row.count) === 0;
    res.json({ requiresCode: !noUsers && !isLocalRequest(req), codeConfigured: Boolean(process.env.SIGNUP_KEY) });
  } catch (err) {
    console.error(err);
    res.json({ requiresCode: !isLocalRequest(req), codeConfigured: Boolean(process.env.SIGNUP_KEY) });
  }
}

async function recoveryStatus(req, res) {
  res.json({ requiresCode: !isLocalRequest(req), codeConfigured: Boolean(process.env.RECOVERY_CODE) });
}

async function signup(req, res) {
  try {
    const { full_name, email, phone, role, password, code } = req.body || {};
    if (!full_name || !email || !password) {
      return res.status(400).json({ message: 'full_name, email and password required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const [[countRow]] = await pool.query('SELECT COUNT(*) as count FROM users');
    if (Number(countRow.count) > 0 && !isLocalRequest(req) && !matchesCode(code, process.env.SIGNUP_KEY)) {
      return res.status(403).json({ message: 'Invalid sign-up code' });
    }

    const roleName = role || 'administrator';
    const [[roleRow]] = await pool.query('SELECT id, name FROM roles WHERE name = ?', [roleName]);
    if (!roleRow) return res.status(400).json({ message: 'Invalid role' });

    const [exists] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length) return res.status(400).json({ message: 'Email already exists' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (role_id, full_name, email, phone, password_hash, is_active) VALUES (?,?,?,?,?,TRUE)',
      [roleRow.id, full_name, email, phone || null, hash]
    );

    const user = { id: result.insertId, full_name, email, role: roleRow.name };
    await logAudit({ userId: user.id, action: 'SIGNUP', entityType: 'user', entityId: user.id, ipAddress: req.ip });
    res.status(201).json({ token: issueToken(user), user });
  } catch (err) {
    return dbErrorResponse(res, err);
  }
}

async function resetPassword(req, res) {
  try {
    const { email, code, new_password } = req.body || {};
    if (!email || !new_password) {
      return res.status(400).json({ message: 'email and new_password required' });
    }
    if (String(new_password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }
    if (!isLocalRequest(req) && !matchesCode(code, process.env.RECOVERY_CODE)) {
      return res.status(403).json({ message: 'Invalid recovery code' });
    }

    const [rows] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (!rows.length) return res.status(403).json({ message: 'Invalid email or recovery code' });

    const hash = await bcrypt.hash(new_password, 10);
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, rows[0].id]);
    await logAudit({ userId: rows[0].id, action: 'PASSWORD_RESET', entityType: 'user', entityId: rows[0].id, ipAddress: req.ip });

    res.json({ message: 'Password updated' });
  } catch (err) {
    return dbErrorResponse(res, err);
  }
}

module.exports = { login, me, autoLogin, setupStatus, setup, signupStatus, recoveryStatus, signup, resetPassword };
