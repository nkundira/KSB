const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { logAudit } = require('../utils/audit');
const { removeUpload } = require('../middleware/upload');

async function listRoles(req, res) {
  try {
    const [rows] = await pool.query('SELECT id, name, description FROM roles ORDER BY id');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function list(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role_id, r.name as role_name,
              u.is_active, u.photo_path, u.experience, u.last_login_at, u.created_at
       FROM users u JOIN roles r ON r.id = u.role_id
       ORDER BY u.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  try {
    const { full_name, email, password, phone, role_id, experience } = req.body || {};
    if (!full_name || !email || !password || !role_id) {
      return res.status(400).json({ message: 'full_name, email, password and role_id required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const [[role]] = await pool.query('SELECT id, name FROM roles WHERE id = ?', [role_id]);
    if (!role) return res.status(400).json({ message: 'Invalid role' });
    if (role.name === 'director' && req.user.role_name !== 'director') {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const [exists] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (exists.length) return res.status(400).json({ message: 'Email already exists' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (role_id, full_name, email, phone, password_hash, experience, is_active) VALUES (?,?,?,?,?,?,TRUE)',
      [role.id, full_name, email, phone || null, hash, experience || null]
    );

    await logAudit({ userId: req.user.id, action: 'CREATE', entityType: 'user', entityId: result.insertId, ipAddress: req.ip });
    res.status(201).json({ id: result.insertId, full_name, email, role: role.name, experience: experience || null, photo_path: null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function update(req, res) {
  try {
    const id = req.params.id;
    const { full_name, phone, role_id, experience, is_active } = req.body || {};
    const [rows] = await pool.query(
      'SELECT u.id, u.role_id, u.is_active, r.name as role_name FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = ?',
      [id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    const target = rows[0];

    let newRoleId = target.role_id;
    if (role_id !== undefined && Number(role_id) !== Number(target.role_id)) {
      const [[role]] = await pool.query('SELECT id, name FROM roles WHERE id = ?', [role_id]);
      if (!role) return res.status(400).json({ message: 'Invalid role' });
      if (role.name === 'director' && req.user.role_name !== 'director') {
        return res.status(403).json({ message: 'Forbidden' });
      }
      newRoleId = role.id;
    }

    const newActive = is_active === undefined ? Boolean(target.is_active) : Boolean(is_active);
    if (Number(id) === req.user.id && (!newActive || Number(newRoleId) !== Number(target.role_id))) {
      return res.status(400).json({ message: 'You cannot change your own status or role' });
    }
    if (target.role_name === 'director' && target.is_active && (!newActive || Number(newRoleId) !== Number(target.role_id))) {
      const [[countRow]] = await pool.query("SELECT COUNT(*) as count FROM users u JOIN roles r ON r.id = u.role_id WHERE r.name = 'director' AND u.is_active = TRUE");
      if (Number(countRow.count) <= 1) {
        return res.status(400).json({ message: 'At least one active director is required' });
      }
    }

    const fields = { role_id: newRoleId, is_active: newActive };
    if (full_name !== undefined) fields.full_name = String(full_name).trim();
    if (phone !== undefined) fields.phone = phone || null;
    if (experience !== undefined) fields.experience = experience || null;
    const keys = Object.keys(fields);
    const setSql = keys.map((key) => `\`${key}\` = ?`).join(', ');
    await pool.query(`UPDATE users SET ${setSql} WHERE id = ?`, [...keys.map((key) => fields[key]), id]);

    await logAudit({ userId: req.user.id, action: 'UPDATE', entityType: 'user', entityId: Number(id), ipAddress: req.ip });
    res.json({ message: 'Updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function uploadPhoto(req, res) {
  try {
    if (!req.file) return res.status(400).json({ message: 'Photo required' });
    const id = req.params.id;
    const [rows] = await pool.query('SELECT photo_path FROM users WHERE id = ?', [id]);
    if (!rows.length) {
      removeUpload(`/uploads/staff/${req.file.filename}`);
      return res.status(404).json({ message: 'Not found' });
    }
    const photoPath = `/uploads/staff/${req.file.filename}`;
    await pool.query('UPDATE users SET photo_path = ? WHERE id = ?', [photoPath, id]);
    removeUpload(rows[0].photo_path);
    await logAudit({ userId: req.user.id, action: 'UPDATE', entityType: 'user', entityId: Number(id), ipAddress: req.ip });
    res.json({ photo_path: photoPath });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function deletePhoto(req, res) {
  try {
    const id = req.params.id;
    const [rows] = await pool.query('SELECT photo_path FROM users WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    await pool.query('UPDATE users SET photo_path = NULL WHERE id = ?', [id]);
    removeUpload(rows[0].photo_path);
    await logAudit({ userId: req.user.id, action: 'UPDATE', entityType: 'user', entityId: Number(id), ipAddress: req.ip });
    res.json({ photo_path: null });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { list, listRoles, create, update, uploadPhoto, deletePhoto };
