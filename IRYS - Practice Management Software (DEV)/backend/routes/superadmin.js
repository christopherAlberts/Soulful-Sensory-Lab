const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');
const { superAdminAuthMiddleware } = require('../middleware/auth');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'irys-dev-secret';

// Login as super admin
router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('Username required'),
    body('password').notEmpty().withMessage('Password required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { username, password } = req.body;
      const { rows } = await pool.query(
        'SELECT id, username, password_hash FROM super_admins WHERE username = $1',
        [username]
      );
      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }
      const sa = rows[0];
      const match = await bcrypt.compare(password, sa.password_hash);
      if (!match) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }
      const token = jwt.sign(
        { superAdminId: sa.id, type: 'superadmin' },
        JWT_SECRET,
        { expiresIn: '7d' }
      );
      res.json({ user: { id: sa.id, username: sa.username, type: 'superadmin' }, token });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

// Change super admin password (requires super admin auth)
router.post(
  '/change-password',
  superAdminAuthMiddleware,
  [
    body('currentPassword').notEmpty().withMessage('Current password required'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { currentPassword, newPassword } = req.body;
      const { rows } = await pool.query(
        'SELECT id, password_hash FROM super_admins WHERE id = $1',
        [req.superAdmin.id]
      );
      if (rows.length === 0) return res.status(401).json({ error: 'User not found' });
      const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
      if (!match) return res.status(400).json({ error: 'Current password is incorrect' });
      const passwordHash = await bcrypt.hash(newPassword, 10);
      await pool.query(
        'UPDATE super_admins SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [passwordHash, req.superAdmin.id]
      );
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to change password' });
    }
  }
);

// Get all calendars (super admin only)
router.get('/calendars', superAdminAuthMiddleware, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, description, created_at FROM calendars ORDER BY name'
    );
    res.json(rows);
  } catch (err) {
    console.error('[superadmin/calendars]', err.message, err.stack);
    res.status(500).json({ error: err.message || 'Failed to fetch calendars' });
  }
});

// Create calendar (super admin only)
router.post(
  '/calendars',
  superAdminAuthMiddleware,
  [
    body('name').trim().notEmpty().withMessage('Calendar name required'),
    body('description').optional().trim(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { name, description } = req.body;
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows: calRows } = await client.query(
          'INSERT INTO calendars (name, description) VALUES ($1, $2) RETURNING id, name, description, created_at',
          [name, description || null]
        );
        const calendar = calRows[0];

        const defaultCategories = [
          ['FOLLOW-UPS', '#3B82F6', null, 15],
          ['CLINIC F/UP', '#10B981', null, 15],
          ['THEATRE LA (NEW)', '#8B5CF6', null, 30],
          ['WALK IN', '#F59E0B', 15, 15],
          ['THEATRE GA', '#EC4899', null, 60],
          ['AVASTIN', '#06B6D4', null, 30],
          ['LASER', '#F97316', null, 30],
          ['DR SM + AXM CLINIC', '#84CC16', null, 30],
          ['NEW PATIENTS', '#14B8A6', null, 30],
          ['DEP EVENTS', '#6366F1', null, 60],
          ['Birthdays', '#F43F5E', null, 15],
          ['EYECLINIC/WARD Nursing', '#0EA5E9', null, 30],
          ['Tasks', '#64748B', null, 15],
          ['VISUAL FIELD', '#22C55E', 3, 30],
        ];
        for (let i = 0; i < defaultCategories.length; i++) {
          const [name, color, capacityLimit, defaultDuration] = defaultCategories[i];
          await client.query(
            'INSERT INTO appointment_categories (calendar_id, name, color, capacity_limit, default_duration_minutes, sort_order) VALUES ($1, $2, $3, $4, $5, $6)',
            [calendar.id, name, color, capacityLimit, defaultDuration, i]
          );
        }

        await client.query('COMMIT');
        res.status(201).json(calendar);
      } catch (e) {
        await client.query('ROLLBACK');
        if (e.code === '23505') {
          return res.status(400).json({ error: 'Calendar name already exists' });
        }
        throw e;
      } finally {
        client.release();
      }
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create calendar' });
    }
  }
);

// Add user to calendar (super admin only)
router.post(
  '/calendars/:calendarId/users',
  superAdminAuthMiddleware,
  [
    body('email').isEmail(),
    body('password').optional().isLength({ min: 6 }),
    body('telephone').optional().trim(),
    body('title').optional().trim(),
    body('first_name').optional().trim(),
    body('last_name').optional().trim(),
    body('role').optional().isIn(['viewer', 'editor', 'admin']),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const calendarId = parseInt(req.params.calendarId, 10);
      const { password, email, telephone, title, first_name, last_name, role = 'admin' } = req.body;
      const emailTrim = email.trim().toLowerCase();

      const { rows: calRows } = await pool.query('SELECT id FROM calendars WHERE id = $1', [calendarId]);
      if (calRows.length === 0) {
        return res.status(404).json({ error: 'Calendar not found' });
      }

      const client = await pool.connect();
      try {
        const { rows: existing } = await client.query(
          'SELECT id, email, telephone, title, first_name, last_name, profile_image, active, created_at FROM users WHERE LOWER(email) = $1',
          [emailTrim]
        );
        let user;
        if (existing.length > 0) {
          user = existing[0];
          const { rows: alreadyIn } = await client.query(
            'SELECT id FROM calendar_users WHERE calendar_id = $1 AND user_id = $2',
            [calendarId, user.id]
          );
          if (alreadyIn.length > 0) {
            return res.status(400).json({ error: 'User is already in this calendar' });
          }
          await client.query(
            'INSERT INTO calendar_users (calendar_id, user_id, role) VALUES ($1, $2, $3)',
            [calendarId, user.id, role]
          );
        } else {
          if (!password || password.length < 6) {
            return res.status(400).json({ error: 'Password required for new user (min 6 characters)' });
          }
          const passwordHash = await bcrypt.hash(password, 10);
          const { rows } = await client.query(
            `INSERT INTO users (password_hash, email, telephone, title, first_name, last_name, active)
             VALUES ($1, $2, $3, $4, $5, $6, TRUE)
             RETURNING id, email, telephone, title, first_name, last_name, profile_image, active, created_at`,
            [passwordHash, emailTrim, telephone || null, title || null, first_name || null, last_name || null]
          );
          user = rows[0];
          await client.query(
            'INSERT INTO calendar_users (calendar_id, user_id, role) VALUES ($1, $2, $3)',
            [calendarId, user.id, role]
          );
        }
        res.status(201).json({ ...user, role, admin: role === 'admin' });
      } finally {
        client.release();
      }
    } catch (err) {
      if (err.code === '23505') return res.status(400).json({ error: 'Email already exists' });
      console.error(err);
      res.status(500).json({ error: 'Failed to add user' });
    }
  }
);

// Verify super admin token
router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'irys-dev-secret');
    if (decoded.type !== 'superadmin' || !decoded.superAdminId) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    const { rows } = await pool.query(
      'SELECT id, username FROM super_admins WHERE id = $1',
      [decoded.superAdminId]
    );
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' });
    res.json({ ...rows[0], type: 'superadmin' });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
