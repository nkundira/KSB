const pool = require('../config/db');

async function list(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, start_date, end_date, is_active FROM academic_years ORDER BY start_date DESC, name DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  try {
    const { name, start_date: startDate, end_date: endDate } = req.body;
    if (!name || !startDate || !endDate) {
      return res.status(400).json({ message: 'name, start_date and end_date are required' });
    }
    if (new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({ message: 'end_date must be after start_date' });
    }
    const [result] = await pool.query(
      'INSERT INTO academic_years (name, start_date, end_date, is_active) VALUES (?,?,?,TRUE)',
      [name, startDate, endDate]
    );
    res.status(201).json({ id: result.insertId, name, start_date: startDate, end_date: endDate, is_active: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Academic year already exists' });
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { list, create };
