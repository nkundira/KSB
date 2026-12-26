const pool = require('../config/db');
const { logAudit } = require('../utils/audit');

async function list(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT sfr.*, s.full_name, s.registration_number, ay.name as academic_year_name
       FROM student_fee_records sfr
       JOIN students s ON s.id = sfr.student_id
       JOIN academic_years ay ON ay.id = sfr.academic_year_id
       ORDER BY sfr.created_at DESC`
    );
    // compute paid per record (allocations sum)
    const [allocs] = await pool.query(
      `SELECT pa.student_fee_record_id, COALESCE(SUM(pa.amount),0) as paid
       FROM payment_allocations pa
       JOIN payments p ON p.id = pa.payment_id
       WHERE p.is_reversed = FALSE
       GROUP BY pa.student_fee_record_id`
    );
    const paidMap = new Map(allocs.map(a => [a.student_fee_record_id, Number(a.paid)]));
    const data = rows.map(r => {
      const paidAmt = paidMap.get(r.id) || 0;
      const expected = Number(r.expected_amount);
      const remaining = Math.max(expected - paidAmt, 0);
      const pct = expected > 0 ? Math.round((paidAmt / expected) * 100) : 0;
      let status = 'unpaid';
      if (paidAmt >= expected && expected > 0) status = 'fully_paid';
      else if (paidAmt > 0) status = 'partially_paid';
      return { ...r, paid_amount: paidAmt, remaining_balance: remaining, payment_progress_pct: pct, payment_status: status };
    });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  try {
    const { student_id, academic_year_id, expected_amount, notes } = req.body;
    if (!student_id || !academic_year_id || expected_amount == null) {
      return res.status(400).json({ message: 'student_id, academic_year_id, expected_amount required' });
    }
    const [result] = await pool.query(
      'INSERT INTO student_fee_records (student_id, academic_year_id, expected_amount, notes) VALUES (?,?,?,?)',
      [student_id, academic_year_id, expected_amount, notes || null]
    );
    await logAudit({ userId: req.user.id, action: 'CREATE', entityType: 'student_fee_record', entityId: result.insertId, ipAddress: req.ip });
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Fee record already exists for this student and academic year' });
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { list, create };
