// backend/middleware/marksUpload.js
//
// If you already have a multer setup used for Homework submission photos,
// you likely don't need this file — just reuse that config and point its
// destination folder differently, or add 'application/pdf' to its fileFilter
// if it only currently allows images. This file is self-contained in case
// you don't have a reusable one.

const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '..', 'uploads', 'answer-sheets');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, WEBP, or PDF files are allowed'), false);
  }
};

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// ── IMPORTANT ──────────────────────────────────────────────────────────
// Make sure your server.js / app.js serves the uploads folder statically,
// the same way it must already do for Homework submission photos:
//
//   app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
//
// If that line doesn't already exist, add it once (not per-feature) —
// it will cover both submissions and answer sheets.