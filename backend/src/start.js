const { spawnSync } = require('child_process');
const path = require('path');
const pool = require('./config/db');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForDatabase() {
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    try {
      await pool.query('SELECT 1');
      return;
    } catch (err) {
      if (attempt === 30) throw err;
      await sleep(2000);
    }
  }
}

function runScript(relativePath) {
  const result = spawnSync(process.execPath, [path.join(__dirname, relativePath)], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

async function start() {
  await waitForDatabase();
  runScript('db/migrate.js');
  runScript('db/seed.js');
  process.env.START_SERVER = 'true';
  require('./server');
}

start().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
