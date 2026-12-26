const pool = require('../config/db');
const { logAudit } = require('../utils/audit');

function genTxnNo() {
  return 'TXN-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
}

async function list(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, s.full_name as student_name, sp.name as sponsor_name, u.full_name as recorded_by_name
       FROM payments p
       JOIN students s ON s.id = p.student_id
       LEFT JOIN sponsors sp ON sp.id = p.sponsor_id
       LEFT JOIN users u ON u.id = p.recorded_by
       ORDER BY p.payment_date DESC, p.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

async function create(req, res) {
  const conn = await pool.getConnection();
  try {
    const { student_id, sponsor_id, academic_year_id, amount, payment_date, method, reference_no, notes, allocations } = req.body;
    if (!student_id || !amount || !payment_date || !method) {
      return res.status(400).json({ message: 'student_id, amount, payment_date, method required' });
    }
    const amt = Number(amount);
    if (amt <= 0) return res.status(400).json({ message: 'Amount must be positive' });

    await conn.beginTransaction();
    const txnNo = genTxnNo();
    const [pRes] = await conn.query(
      `INSERT INTO payments (transaction_no, student_id, sponsor_id, academic_year_id, amount, payment_date, method, reference_no, notes, recorded_by)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [txnNo, student_id, sponsor_id || null, academic_year_id || null, amt, payment_date, method, reference_no || null, notes || null, req.user.id]
    );
    const paymentId = pRes.insertId;

    // If allocations provided, use them; else allocate to latest fee record for student+year or any open record
    if (Array.isArray(allocations) && allocations.length > 0) {
      for (const al of allocations) {
        await conn.query(
          'INSERT INTO payment_allocations (payment_id, student_fee_record_id, amount) VALUES (?,?,?)',
          [paymentId, al.student_fee_record_id, Number(al.amount)]
        );
      }
    } else {
      // auto-allocate: find fee record for student (and academic_year if provided) with remaining balance
      const [feeRows] = await conn.query(
        `SELECT sfr.id, sfr.expected_amount,
          COALESCE((SELECT SUM(pa.amount) FROM payment_allocations pa JOIN payments p2 ON p2.id=pa.payment_id WHERE pa.student_fee_record_id=sfr.id AND p2.is_reversed=FALSE),0) as paid
         FROM student_fee_records sfr
         WHERE sfr.student_id = ? ${academic_year_id ? 'AND sfr.academic_year_id = ?' : ''}
         ORDER BY sfr.created_at DESC LIMIT 1`,
        academic_year_id ? [student_id, academic_year_id] : [student_id]
      );
      if (!feeRows.length) {
        await conn.rollback();
        return res.status(400).json({ message: 'No fee record found to allocate payment. Create a fee record first.' });
      }
      const fr = feeRows[0];
      const remaining = Number(fr.expected_amount) - Number(fr.paid);
      const allocAmt = Math.min(amt, remaining);
      if (allocAmt > 0) {
        await conn.query('INSERT INTO payment_allocations (payment_id, student_fee_record_id, amount) VALUES (?,?,?)', [paymentId, fr.id, allocAmt]);
      }
    }

    await conn.commit();
    await logAudit({ userId: req.user.id, action: 'CREATE', entityType: 'payment', entityId: paymentId, details: { txnNo, amount: amt }, ipAddress: req.ip });
    res.status(201).json({ id: paymentId, transaction_no: txnNo });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  } finally {
    conn.release();
  }
}

module.exports = { list, create };
