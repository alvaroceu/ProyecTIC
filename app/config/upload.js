const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const AVATAR_DIR = path.join(__dirname, '..', 'public', 'uploads', 'avatars');
const MAX_AVATAR_SIZE_MB = 2;
const AVATAR_EXTENSIONS = { 'image/jpeg': '.jpg', 'image/png': '.png' };

fs.mkdirSync(AVATAR_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: AVATAR_DIR,
  filename: (req, file, cb) => {
    cb(null, crypto.randomBytes(16).toString('hex') + AVATAR_EXTENSIONS[file.mimetype]);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_AVATAR_SIZE_MB * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (Object.hasOwn(AVATAR_EXTENSIONS, file.mimetype)) return cb(null, true);
    const err = new Error('Tipo de archivo no permitido');
    err.code = 'INVALID_AVATAR_TYPE';
    cb(err);
  },
});

module.exports = {
  uploadAvatar: upload.single('avatar'),
  AVATAR_DIR,
  MAX_AVATAR_SIZE_MB,
};
