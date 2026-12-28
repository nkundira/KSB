require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { dbConfig, isManagedDb } = require('../config/dbConfig');

async function run() {
  const { database, ...serverConfig } = dbConfig;
  const conn = await mysql.createConnection({
    ...serverConfig,
    multipleStatements: true,
  });

  if (!isManagedDb) {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  }
  await conn.query(`USE \`${database}\`;`);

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
      [database, table, column]
    );
    if (!found.length) await conn.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`);
  }

  console.log('Migration complete for database:', database);
  await conn.end();
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
