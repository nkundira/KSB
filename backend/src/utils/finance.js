function computeFeeStatus(expected, paidAmount) {
  const expectedN = Number(expected || 0);
  const paidN = Number(paidAmount || 0);
  const remaining = Math.max(expectedN - paidN, 0);
  const pct = expectedN > 0 ? Math.round((paidN / expectedN) * 100) : 0;
  let status = 'unpaid';
  if (expectedN > 0 && paidN >= expectedN) status = 'fully_paid';
  else if (paidN > 0) status = 'partially_paid';
  return { expected: expectedN, paid: paidN, remaining, payment_progress_pct: pct, payment_status: status };
}

module.exports = { computeFeeStatus };
