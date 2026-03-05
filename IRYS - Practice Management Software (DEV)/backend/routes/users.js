const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');
const { adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Update own profile (title, first_name, last_name, email)
router.patch('/me', [
  body('email').optional().isEmail().withMessage('Invalid email format'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ error: errors.array()[0]?.msg || 'Validation failed' });
    const userId = req.user.id;
    const { title, first_name, last_name, email } = req.body;
    const updates = [];
    const values = [];
    let i = 1;
    if (title !== undefined) { updates.push(`title = $${i++}`); values.push(title); }
    if (first_name !== undefined) { updates.push(`first_name = $${i++}`); values.push(first_name); }
    if (last_name !== undefined) { updates.push(`last_name = $${i++}`); values.push(last_name); }
    if (email !== undefined) {
      const emailTrim = email.trim().toLowerCase();
      const { rows: existing } = await pool.query(
        'SELECT id FROM users WHERE LOWER(email) = $1 AND id != $2',
        [emailTrim, userId]
      );
      if (existing.length > 0) return res.status(400).json({ error: 'Email already in use' });
      updates.push(`email = $${i++}`); values.push(emailTrim);
    }
    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(userId);
    await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${i}`, values);
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.telephone, u.title, u.first_name, u.last_name, u.profile_image, u.active
       FROM users u WHERE u.id = $1`,
      [userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ ...rows[0], role: req.user.role, admin: req.user.role === 'admin', calendarId: req.user.calendar_id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Change own password
router.patch('/me/password', [
  body('currentPassword').notEmpty().withMessage('Current password required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;
    const { rows } = await pool.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const match = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!match) return res.status(400).json({ error: 'Current password is incorrect' });
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [passwordHash, userId]
    );
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// List users for this calendar only
router.get('/', adminMiddleware, async (req, res) => {
  try {
    const calendarId = req.user.calendar_id;
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.telephone, u.title, u.first_name, u.last_name, u.profile_image, u.active, u.created_at, cu.role
       FROM users u
       JOIN calendar_users cu ON cu.user_id = u.id
       WHERE cu.calendar_id = $1
       ORDER BY u.email`,
      [calendarId]
    );
    res.json(rows.map((r) => ({ ...r, admin: r.role === 'admin' })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Create user for this calendar (admin only) - default role: viewer
router.post(
  '/',
  adminMiddleware,
  [
    body('password').optional().isLength({ min: 6 }),
    body('email').isEmail(),
    body('telephone').optional().trim(),
    body('title').optional().trim(),
    body('first_name').optional().trim(),
    body('last_name').optional().trim(),
    body('role').optional().isIn(['viewer', 'editor', 'admin']),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
      const { password, email, telephone, title, first_name, last_name, role = 'viewer' } = req.body;
      const emailTrim = email.trim().toLowerCase();
      const calendarId = req.user.calendar_id;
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
      res.status(500).json({ error: 'Failed to create user' });
    }
  }
);

// Update user (admin only) - can change role, email, telephone, active
router.patch('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const calendarId = req.user.calendar_id;
    const { email, telephone, title, first_name, last_name, role, active } = req.body;

    const { rows: membership } = await pool.query(
      'SELECT id FROM calendar_users WHERE user_id = $1 AND calendar_id = $2',
      [id, calendarId]
    );
    if (membership.length === 0) return res.status(404).json({ error: 'User not found in this calendar' });

    const updates = [];
    const values = [];
    let i = 1;
    if (email !== undefined) { updates.push(`email = $${i++}`); values.push(email); }
    if (telephone !== undefined) { updates.push(`telephone = $${i++}`); values.push(telephone); }
    if (title !== undefined) { updates.push(`title = $${i++}`); values.push(title); }
    if (first_name !== undefined) { updates.push(`first_name = $${i++}`); values.push(first_name); }
    if (last_name !== undefined) { updates.push(`last_name = $${i++}`); values.push(last_name); }
    if (active !== undefined) { updates.push(`active = $${i++}`); values.push(active); }
    if (updates.length > 0) {
      updates.push('updated_at = CURRENT_TIMESTAMP');
      values.push(id);
      await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = $${i}`, values);
    }
    if (role !== undefined && ['viewer', 'editor', 'admin'].includes(role)) {
      await pool.query(
        'UPDATE calendar_users SET role = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2 AND calendar_id = $3',
        [role, id, calendarId]
      );
    }

    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.telephone, u.title, u.first_name, u.last_name, u.profile_image, u.active, u.created_at, cu.role
       FROM users u JOIN calendar_users cu ON cu.user_id = u.id
       WHERE u.id = $1 AND cu.calendar_id = $2`,
      [id, calendarId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ ...rows[0], admin: rows[0].role === 'admin' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Remove user from calendar (admin only)
router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const calendarId = req.user.calendar_id;
    const { rows } = await pool.query(
      'DELETE FROM calendar_users WHERE user_id = $1 AND calendar_id = $2 RETURNING id',
      [id, calendarId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found in this calendar' });
    // If user has no other calendar memberships, optionally deactivate or leave user record
    const { rows: otherCals } = await pool.query(
      'SELECT id FROM calendar_users WHERE user_id = $1',
      [id]
    );
    if (otherCals.length === 0) {
      await pool.query('UPDATE users SET active = FALSE WHERE id = $1', [id]);
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to remove user' });
  }
});

module.exports = router;
