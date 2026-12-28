require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const multer = require('multer');
const path = require('path');
const routes = require('./routes');

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true); // mobile apps / curl (no Origin header)
    if (allowedOrigins.includes(origin)) return cb(null, true);
    if (/^capacitor:\/\/localhost$/.test(origin)) return cb(null, true);
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return cb(null, true);
    if (/^https?:\/\/192\.168\./.test(origin) || /^https?:\/\/10\./.test(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '5mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads')));

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'KSB API' }));
app.use('/api', routes);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message === 'Only image files are allowed') {
    return res.status(400).json({ message: 'Photo must be an image under 5 MB' });
  }
  console.error(err);
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(err.code)) {
    const message = err.code === 'ER_BAD_DB_ERROR'
      ? 'Database not found'
      : err.code === 'ER_ACCESS_DENIED_ERROR'
        ? 'Database access denied'
        : 'Database server unavailable';
    return res.status(503).json({ message });
  }
  res.status(500).json({ message: 'Internal server error' });
});

const port = Number(process.env.PORT || 4000);
if (require.main === module || process.env.START_SERVER === 'true') {
  app.listen(port, '0.0.0.0', () => {
    console.log(`KSB API listening on ${port}`);
    if (process.env.NODE_ENV !== 'production') {
      if (process.env.SIGNUP_KEY) console.log(`Sign-up code: ${process.env.SIGNUP_KEY}`);
      if (process.env.RECOVERY_CODE) console.log(`Recovery code: ${process.env.RECOVERY_CODE}`);
    }
  });
}
module.exports = app;
