const pool = require('../config/db');
const { logAudit } = require('../utils/audit');
const { removeUpload } = require('../middleware/upload');

async function list(req, res) {
  try {
    const { q, status } = req.query;
    let sql = `SELECT s.*, ay.name as academic_year_name
               FROM students s
               LEFT JOIN academic_years ay ON ay.id = s.academic_year_id
               WHERE 1=1`;
    const params = [];
    if (q) { sql += ' AND (s.full_name LIKE ? OR s.registration_number LIKE ?)'; params.push(`%${q}%`, `%${q}%`); }
    if (status) { sql += ' AND s.status = ?'; params.push(status); }
    sql += ' ORDER BY s.created_at DESC';
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function getOne(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  try {
    const b = req.body;
    const [exists] = await pool.query('SELECT id FROM students WHERE registration_number = ?', [b.registration_number]);
    if (exists.length) return res.status(400).json({ message: 'Registration number already exists' });

    const [result] = await pool.query(
      `INSERT INTO students (registration_number, full_name, gender, date_of_birth, phone, email, address, guardian_name, guardian_phone, guardian_email, school_id, class_or_level, academic_year_id, status, notes, created_by)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [b.registration_number, b.full_name, b.gender || null, b.date_of_birth || null, b.phone || null, b.email || null, b.address || null,
       b.guardian_name || null, b.guardian_phone || null, b.guardian_email || null, b.school_id || null, b.class_or_level || null,
       b.academic_year_id || null, b.status || 'active', b.notes || null, req.user.id]
    );
    await logAudit({ userId: req.user.id, action: 'CREATE', entityType: 'student', entityId: result.insertId, ipAddress: req.ip });
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function update(req, res) {
  try {
    const b = req.body;
    await pool.query(
      `UPDATE students SET full_name=?, gender=?, date_of_birth=?, phone=?, email=?, address=?, guardian_name=?, guardian_phone=?, guardian_email=?,
       school_id=?, class_or_level=?, academic_year_id=?, status=?, notes=? WHERE id=?`,
      [b.full_name, b.gender || null, b.date_of_birth || null, b.phone || null, b.email || null, b.address || null,
       b.guardian_name || null, b.guardian_phone || null, b.guardian_email || null, b.school_id || null, b.class_or_level || null,
       b.academic_year_id || null, b.status || 'active', b.notes || null, req.params.id]
    );
    await logAudit({ userId: req.user.id, action: 'UPDATE', entityType: 'student', entityId: Number(req.params.id), ipAddress: req.ip });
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
    const [rows] = await pool.query('SELECT photo_path FROM students WHERE id = ?', [id]);
    if (!rows.length) {
      removeUpload(`/uploads/students/${req.file.filename}`);
      return res.status(404).json({ message: 'Not found' });
    }
    const photoPath = `/uploads/students/${req.file.filename}`;
    await pool.query('UPDATE students SET photo_path = ? WHERE id = ?', [photoPath, id]);
    removeUpload(rows[0].photo_path);
    await logAudit({ userId: req.user.id, action: 'UPDATE', entityType: 'student', entityId: Number(id), ipAddress: req.ip });
    res.json({ photo_path: photoPath });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function remove(req, res) {
  try {
    const id = req.params.id;
    const [rows] = await pool.query('SELECT id, photo_path FROM students WHERE id = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Not found' });
    const [[payments]] = await pool.query('SELECT COUNT(*) as count FROM payments WHERE student_id = ?', [id]);
    if (Number(payments.count) > 0) {
      return res.status(409).json({ message: 'Student has payment records and cannot be deleted' });
    }
    await pool.query('DELETE FROM students WHERE id = ?', [id]);
    removeUpload(rows[0].photo_path);
    await logAudit({ userId: req.user.id, action: 'DELETE', entityType: 'student', entityId: Number(id), ipAddress: req.ip });
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { list, getOne, create, update, uploadPhoto, remove };
