require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
  const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || 'ksb_db';
  const managed = Boolean(process.env.MYSQLDATABASE) || process.env.DB_MANAGED === 'true';
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || process.env.MYSQLHOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
    user: process.env.DB_USER || process.env.MYSQLUSER || 'root',
    password: process.env.DB_PASSWORD ?? process.env.MYSQLPASSWORD ?? '',
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    multipleStatements: true,
  });

  if (!managed) {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  }
  await conn.query(`USE \`${dbName}\`;`);

  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await conn.query(sql);

  const columns = [
    ['students', 'photo_path', 'VARCHAR(255) NULL'],
    ['users', 'photo_path', 'VARCHAR(255) NULL'],
    ['users', 'experience', 'VARCHAR(255) NULL'],
  ];
  for (const [table, column, definition] of columns) {
    const [found] = await conn.query(
      'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?',
      [dbName, table, column]
    );
    if (!found.length) await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  }

  console.log('Migration complete for database:', dbName);
  await conn.end();
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
