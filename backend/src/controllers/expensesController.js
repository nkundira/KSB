const pool = require('../config/db');
const { logAudit } = require('../utils/audit');

function genRef() {
  return 'EXP-' + Date.now();
}

async function list(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT e.*, ec.name as category_name, u.full_name as recorded_by_name
       FROM expenses e
       LEFT JOIN expense_categories ec ON ec.id = e.category_id
       LEFT JOIN users u ON u.id = e.recorded_by
       ORDER BY e.expense_date DESC, e.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  try {
    const { category_id, description, amount, expense_date, payment_method, recipient_supplier } = req.body;
    if (!description || !amount || !expense_date || !payment_method) {
      return res.status(400).json({ message: 'description, amount, expense_date, payment_method required' });
    }
    const ref = genRef();
    const [result] = await pool.query(
      `INSERT INTO expenses (expense_ref, category_id, description, amount, expense_date, payment_method, recipient_supplier, recorded_by)
       VALUES (?,?,?,?,?,?,?,?)`,
      [ref, category_id || null, description, Number(amount), expense_date, payment_method, recipient_supplier || null, req.user.id]
    );
    await logAudit({ userId: req.user.id, action: 'CREATE', entityType: 'expense', entityId: result.insertId, ipAddress: req.ip });
    res.status(201).json({ id: result.insertId, expense_ref: ref });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function categories(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM expense_categories ORDER BY name');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { list, create, categories };
