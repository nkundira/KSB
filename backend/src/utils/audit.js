const pool = require('../config/db');

async function logAudit({ userId, action, entityType, entityId, details, ipAddress }) {
  try {
    await pool.query(
      'INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?,?,?,?,?,?)',
      [userId || null, action, entityType, entityId || null, details ? JSON.stringify(details) : null, ipAddress || null]
    );
  } catch (e) {
    console.error('Audit log failed:', e.message);
  }
}

module.exports = { logAudit };
