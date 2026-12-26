const pool = require('../config/db');
const { logAudit } = require('../utils/audit');

async function list(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT l.id, l.title, l.description, l.status, l.created_at, l.updated_at, u.full_name as created_by_name
       FROM lessons l LEFT JOIN users u ON u.id = l.created_by
       ORDER BY l.updated_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getOne(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM lessons WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  try {
    const { title, description, content_html, status } = req.body;
    if (!title || !content_html) return res.status(400).json({ message: 'title and content_html required' });
    const [result] = await pool.query(
      'INSERT INTO lessons (title, description, content_html, status, created_by, updated_by) VALUES (?,?,?,?,?,?)',
      [title, description || null, content_html, status || 'draft', req.user.id, req.user.id]
    );
    await logAudit({ userId: req.user.id, action: 'CREATE', entityType: 'lesson', entityId: result.insertId, ipAddress: req.ip });
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function update(req, res) {
  try {
    const { title, description, content_html, status } = req.body;
    await pool.query(
      'UPDATE lessons SET title=?, description=?, content_html=?, status=?, updated_by=? WHERE id=?',
      [title, description || null, content_html, status || 'draft', req.user.id, req.params.id]
    );
    await logAudit({ userId: req.user.id, action: 'UPDATE', entityType: 'lesson', entityId: Number(req.params.id), ipAddress: req.ip });
    res.json({ message: 'Updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { list, getOne, create, update };
