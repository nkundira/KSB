require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

async function run() {
  const conn = await pool.getConnection();
  try {
    // Roles
    await conn.query("INSERT IGNORE INTO roles (name, description) VALUES ('director','Director / Super Admin'), ('administrator','Administrator'), ('accountant','Accountant'), ('teacher','Teacher / Trainer')");
    // Permissions (basic set)
    const perms = [
      ['students.read','View students'],['students.write','Manage students'],
      ['sponsors.read','View sponsors'],['sponsors.write','Manage sponsors'],
      ['fees.read','View fees'],['fees.write','Manage fees'],
      ['payments.read','View payments'],['payments.write','Manage payments'],
      ['expenses.read','View expenses'],['expenses.write','Manage expenses'],
      ['reports.read','View reports'],['reports.export','Export reports'],
      ['lessons.read','View lessons'],['lessons.write','Manage lessons'],
      ['academic.read','View academic'],['academic.write','Manage academic'],
      ['users.manage','Manage users'],['audit.read','View audit logs'],['settings.manage','Manage settings']
    ];
    for (const [code, desc] of perms) {
      await conn.query('INSERT IGNORE INTO permissions (code, description) VALUES (?,?)', [code, desc]);
    }
    // Assign all perms to director
    const [[dirRole]] = await conn.query("SELECT id FROM roles WHERE name='director'");
    const [allPerms] = await conn.query('SELECT id FROM permissions');
    for (const p of allPerms) {
      await conn.query('INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?,?)', [dirRole.id, p.id]);
    }
    // Default admin user (change password immediately)
    const [[existing]] = await conn.query("SELECT id FROM users WHERE email='hylou.noir12@gmail.com'");
    if (!existing) {
      const hash = await bcrypt.hash('Hylou.noir12', 10);
      await conn.query('INSERT INTO users (role_id, full_name, email, password_hash, is_active) VALUES (?,?,?,?,TRUE)', [dirRole.id, 'System Director', 'hylou.noir12@gmail.com', hash]);
      console.log('Seeded default admin: hylou.noir12@gmail.com / Hylou.noir12');
    }
    // Default expense categories
    const cats = ['Transport','Stationery','Utilities','Training Materials','Other'];
    for (const c of cats) await conn.query('INSERT IGNORE INTO expense_categories (name) VALUES (?)', [c]);

    // Academic year defaults (current year and neighbouring years)
    const currentYear = new Date().getFullYear();
    for (let offset = -1; offset <= 1; offset += 1) {
      const start = currentYear + offset;
      const name = `${start}-${start + 1}`;
      await conn.query(
        'INSERT IGNORE INTO academic_years (name, start_date, end_date, is_active) VALUES (?,?,?,TRUE)',
        [name, `${start}-09-01`, `${start + 1}-08-31`]
      );
    }

    console.log('Seed complete.');
  } finally {
    conn.release();
    process.exit(0);
  }
}

run().catch((e) => { console.error(e); process.exit(1); });
