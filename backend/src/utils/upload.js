const multer = require('multer');
const path = require('path');
const fs = require('fs');

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function makeStorage(subDir) {
  const dest = path.join(__dirname, '..', 'uploads', subDir);
  ensureDir(dest);
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dest),
    filename: (req, file, cb) => {
      const timestamp = Date.now();
      const safeOriginal = file.originalname.replace(/[^a-zA-Z0-9-_\.]/g, '_');
      cb(null, `${timestamp}-${safeOriginal}`);
    },
  });
}

function filterByMimes(allowed) {
  return (req, file, cb) => {
    if (allowed.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Invalid file type'));
  };
}

const uploadResearch = multer({
  storage: makeStorage('research'),
  fileFilter: filterByMimes([
    'application/pdf',
    'image/png', 'image/jpeg', 'image/webp',
    'text/plain',
  ]),
  limits: { fileSize: 50 * 1024 * 1024 },
});

const uploadTranscript = multer({
  storage: makeStorage('transcripts'),
  fileFilter: filterByMimes([
    'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp4',
    'video/mp4', 'video/quicktime',
  ]),
  limits: { fileSize: 500 * 1024 * 1024 },
});

const uploadStoryboard = multer({
  storage: makeStorage('storyboards'),
  fileFilter: filterByMimes(['image/png', 'image/jpeg', 'image/webp']),
  limits: { fileSize: 20 * 1024 * 1024 },
});

module.exports = { uploadResearch, uploadTranscript, uploadStoryboard };
