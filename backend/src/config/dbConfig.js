require('dotenv').config();

function pick(...keys) {
  for (const key of keys) {
    const value = process.env[key];
    if (value !== undefined && value !== '') return value;
  }
  return undefined;
}

const isProduction = process.env.NODE_ENV === 'production';
const host = pick('DB_HOST', 'MYSQLHOST') || '127.0.0.1';
const port = Number(pick('DB_PORT', 'MYSQLPORT') || 3306);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Startup configuration error: DB_PORT must be a valid port number (1-65535).');
  process.exit(1);
}
const user = pick('DB_USER', 'MYSQLUSER') || 'root';
const password = pick('DB_PASSWORD', 'MYSQLPASSWORD') ?? '';
const database = pick('DB_NAME', 'MYSQLDATABASE') || 'ksb_db';
const sslValue = String(pick('DB_SSL') || '').toLowerCase();
const sslEnabled = ['true', '1', 'require', 'required'].includes(sslValue);
const isManagedDb = Boolean(pick('MYSQLDATABASE')) || ['true', '1'].includes(String(pick('DB_MANAGED') || '').toLowerCase()) || ['true', '1'].includes(String(pick('DB_SKIP_CREATE') || '').toLowerCase());

if (isProduction && ['127.0.0.1', 'localhost', '::1'].includes(String(host).toLowerCase())) {
  console.error('Startup configuration error: DB_HOST must point to your remote MySQL server in production (localhost is not allowed).');
  process.exit(1);
}

const dbConfig = {
  host,
  port,
  user,
  password,
  database,
  ssl: sslEnabled ? { rejectUnauthorized: false } : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  connectTimeout: 10000,
};

module.exports = { dbConfig, isManagedDb };
