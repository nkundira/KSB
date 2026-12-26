require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const envPath = path.join(__dirname, '..', '..', '.env');
const content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const generated = {};

for (const [key, prefix] of [['SIGNUP_KEY', 'KSB-JOIN'], ['RECOVERY_CODE', 'KSB-RESET']]) {
  if (!process.env[key]) generated[key] = `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

if (Object.keys(generated).length) {
  const lines = content.split(/\r?\n/);
  for (const [key, value] of Object.entries(generated)) {
    const index = lines.findIndex((line) => line.startsWith(`${key}=`));
    if (index >= 0) lines[index] = `${key}=${value}`;
    else lines.push(`${key}=${value}`);
  }
  fs.writeFileSync(envPath, `${lines.join('\n').replace(/\n+$/, '')}\n`);
}

console.log('Sign-up code:', generated.SIGNUP_KEY || process.env.SIGNUP_KEY || '(not set)');
console.log('Recovery code:', generated.RECOVERY_CODE || process.env.RECOVERY_CODE || '(not set)');
console.log('On localhost both codes are optional; they are required for remote access.');
