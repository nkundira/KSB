const pool = require('../config/db');
const { logAudit } = require('../utils/audit');

async function list(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM sponsors ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  try {
    const b = req.body;
    const [result] = await pool.query(
      `INSERT INTO sponsors (name, organization_name, contact_person, phone, email, address, agreement_details, status, created_by)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [b.name, b.organization_name || null, b.contact_person || null, b.phone || null, b.email || null, b.address || null, b.agreement_details || null, b.status || 'active', req.user.id]
    );
    await logAudit({ userId: req.user.id, action: 'CREATE', entityType: 'sponsor', entityId: result.insertId, ipAddress: req.ip });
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
      `UPDATE sponsors SET name=?, organization_name=?, contact_person=?, phone=?, email=?, address=?, agreement_details=?, status=? WHERE id=?`,
      [b.name, b.organization_name || null, b.contact_person || null, b.phone || null, b.email || null, b.address || null, b.agreement_details || null, b.status || 'active', req.params.id]
    );
    res.json({ message: 'Updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { list, create, update };
