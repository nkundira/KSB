const pool = require('../config/db');

async function overview(req, res) {
  try {
    const [[students]] = await pool.query("SELECT COUNT(*) as total, SUM(status='active') as active FROM students");
    const [[sponsors]] = await pool.query("SELECT COUNT(*) as total FROM sponsors WHERE status='active'");
    const [[fees]] = await pool.query("SELECT COALESCE(SUM(expected_amount),0) as expected FROM student_fee_records");
    const [[paid]] = await pool.query("SELECT COALESCE(SUM(amount),0) as collected FROM payments WHERE is_reversed = FALSE");
    const [[expenses]] = await pool.query("SELECT COALESCE(SUM(amount),0) as total FROM expenses");

    const expected = Number(fees.expected || 0);
    const collected = Number(paid.collected || 0);
    const totalExpenses = Number(expenses.total || 0);
    const outstanding = Math.max(expected - collected, 0);
    const net = collected - totalExpenses;

    res.json({
      totalStudents: Number(students.total || 0),
      activeStudents: Number(students.active || 0),
      totalSponsors: Number(sponsors.total || 0),
      expectedFees: expected,
      collectedPayments: collected,
      outstandingBalances: outstanding,
      totalExpenses: totalExpenses,
      netOperatingSurplus: net,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

module.exports = { overview };
