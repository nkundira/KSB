const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const UPLOAD_ROOT = path.resolve(__dirname, '..', '..', process.env.UPLOAD_DIR || 'uploads');
const MIME_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function uploader(folder) {
  const destination = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(destination, { recursive: true });
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, destination),
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}-${crypto.randomUUID()}${MIME_EXT[file.mimetype] || ''}`);
    },
  });
  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!MIME_EXT[file.mimetype]) return cb(new Error('Only image files are allowed'));
      cb(null, true);
    },
  });
}

function removeUpload(publicPath) {
  if (!publicPath || typeof publicPath !== 'string') return;
  const relative = publicPath.startsWith('/uploads/') ? publicPath.slice('/uploads'.length) : null;
  if (!relative) return;
  const resolved = path.resolve(UPLOAD_ROOT, `.${relative}`);
  if (!resolved.startsWith(UPLOAD_ROOT + path.sep)) return;
  fs.promises.unlink(resolved).catch(() => {});
}

module.exports = { uploader, removeUpload };
