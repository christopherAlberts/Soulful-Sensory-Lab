const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { pool } = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

const uploadsDir = path.join(__dirname, '../uploads/profile');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const id = req.params.id || 'unknown';
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase().replace(/jpeg/, 'jpg');
    const safeExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `user-${id}-${Date.now()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /^image\/(jpeg|jpg|png|gif|webp|pjpeg|x-png)$/i;
    const ext = (path.extname(file.originalname) || '').toLowerCase();
    const validExt = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
    if (allowed.test(file.mimetype) || validExt) cb(null, true);
    else cb(new Error('Only images (JPEG, PNG, GIF, WebP) allowed'));
  },
});

const handleUpload = (req, res, next) => {
  upload.single('profile_image')(req, res, (err) => {
    if (err) {
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 2MB)' : (err.message || 'Invalid image');
      return res.status(400).json({ error: msg });
    }
    next();
  });
};

// Upload profile image for a user (self or admin for calendar users)
router.post('/users/:id/profile-image', authMiddleware, handleUpload, async (req, res) => {
  try {
    const userId = parseInt(req.params.id, 10);
    const isSelf = req.user.id === userId;
    const isAdmin = req.user.admin;
    const calendarId = req.user.calendar_id;

    if (!isSelf && !isAdmin) {
      return res.status(403).json({ error: 'Not allowed to update this user' });
    }
    if (isAdmin && !isSelf) {
      const { rows } = await pool.query(
        'SELECT id FROM calendar_users WHERE user_id = $1 AND calendar_id = $2',
        [userId, calendarId]
      );
      if (rows.length === 0) {
        return res.status(403).json({ error: 'User not in this calendar' });
      }
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No image file uploaded' });
    }

    const filename = req.file.filename;
    const profileImagePath = `/uploads/profile/${filename}`;

    await pool.query(
      'UPDATE users SET profile_image = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [profileImagePath, userId]
    );

    res.json({ profile_image: profileImagePath });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to upload profile image' });
  }
});

module.exports = { router, upload };
