const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'irys-dev-secret';

// Get calendars for a user (by email) - used before login to show calendar picker
router.post(
  '/calendars-for-user',
  [
    body('email').trim().notEmpty().withMessage('Email required'),
    body('password').notEmpty().withMessage('Password required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { email, password } = req.body;
      const { rows } = await pool.query(
        'SELECT id, email, password_hash FROM users WHERE LOWER(email) = LOWER($1) AND active = TRUE',
        [email.trim()]
      );
      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const user = rows[0];
      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const { rows: memberships } = await pool.query(
        `SELECT c.id, c.name FROM calendars c
         JOIN calendar_users cu ON cu.calendar_id = c.id
         WHERE cu.user_id = $1 ORDER BY c.name`,
        [user.id]
      );
      if (memberships.length === 0) {
        return res.status(403).json({ error: 'No calendar access. Contact your administrator.' });
      }
      res.json({
        userId: user.id,
        email: user.email,
        calendars: memberships,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to verify credentials' });
    }
  }
);

// Login with calendar selection - returns JWT with userId + calendarId
router.post(
  '/login',
  [
    body('email').trim().notEmpty().withMessage('Email required'),
    body('password').notEmpty().withMessage('Password required'),
    body('calendarId').isInt().withMessage('Calendar selection required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { email, password, calendarId } = req.body;
      const { rows } = await pool.query(
        'SELECT id, email, telephone, title, first_name, last_name, profile_image, password_hash FROM users WHERE LOWER(email) = LOWER($1) AND active = TRUE',
        [email.trim()]
      );
      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const user = rows[0];
      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const { rows: membership } = await pool.query(
        'SELECT role FROM calendar_users WHERE user_id = $1 AND calendar_id = $2',
        [user.id, calendarId]
      );
      if (membership.length === 0) {
        return res.status(403).json({ error: 'Access denied to this calendar' });
      }
      delete user.password_hash;
      const token = jwt.sign(
        { userId: user.id, calendarId: parseInt(calendarId, 10) },
        JWT_SECRET,
        { expiresIn: '7d' }
      );
      res.json({
        user: {
          ...user,
          calendarId: parseInt(calendarId, 10),
          role: membership[0].role,
          admin: membership[0].role === 'admin',
          canEdit: ['editor', 'admin'].includes(membership[0].role),
        },
        token,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'irys-dev-secret');
    if (decoded.type === 'superadmin') {
      return res.status(401).json({ error: 'Use super admin token for /api/superadmin/me' });
    }
    const { userId, calendarId } = decoded;
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.telephone, u.title, u.first_name, u.last_name, u.profile_image, cu.role, cu.calendar_id
       FROM users u
       JOIN calendar_users cu ON cu.user_id = u.id AND cu.calendar_id = $2
       WHERE u.id = $1 AND u.active = TRUE`,
      [userId, calendarId]
    );
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' });
    const r = rows[0];
    res.json({
      id: r.id,
      email: r.email,
      telephone: r.telephone,
      title: r.title,
      first_name: r.first_name,
      last_name: r.last_name,
      profile_image: r.profile_image,
      admin: r.role === 'admin',
      canEdit: ['editor', 'admin'].includes(r.role),
      calendarId: r.calendar_id,
      role: r.role,
    });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
