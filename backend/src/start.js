const { spawnSync } = require('child_process');
const path = require('path');
const pool = require('./config/db');
const { dbConfig } = require('./config/dbConfig');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function describeTarget() {
  const host = dbConfig.host || 'unknown-host';
  const port = dbConfig.port || 3306;
  const db = dbConfig.database || 'unknown-db';
  return `${host}:${port}/${db}`;
}

function isConnectionError(err) {
  return ['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(err.code);
}

async function waitForDatabase() {
  const attempts = process.env.NODE_ENV === 'production' ? 20 : 30;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      if (attempt === 1) {
        console.error(`Database connection attempt ${attempt} failed (${describeTarget()}): ${err.code || err.message}`);
      }
      if (!isConnectionError(err) || attempt === attempts) throw err;
      await sleep(2000);
    }
  }
}

function runScript(relativePath) {
  const result = spawnSync(process.execPath, [path.join(__dirname, relativePath)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

function validateProductionConfig() {
  if (process.env.NODE_ENV !== 'production') return;
  const missing = [];
  if (!process.env.DB_HOST && !process.env.MYSQLHOST) missing.push('DB_HOST');
  if (!process.env.DB_USER && !process.env.MYSQLUSER) missing.push('DB_USER');
  if (!process.env.DB_NAME && !process.env.MYSQLDATABASE) missing.push('DB_NAME');
  if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');
  if (missing.length) {
    console.error(`Startup configuration error: missing required production environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }
}

async function start() {
  validateProductionConfig();
  await waitForDatabase();
  runScript('db/migrate.js');
  runScript('db/seed.js');
  process.env.START_SERVER = 'true';
  require('./server');
}

start().catch((err) => {
  console.error(`Startup failed (${describeTarget()}): ${err.code || err.message}`);
  process.exit(1);
});
