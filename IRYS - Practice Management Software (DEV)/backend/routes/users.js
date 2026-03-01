const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');
const { adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(adminMiddleware);

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, username, email, telephone, admin, active, created_at FROM users ORDER BY username'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

router.post(
  '/',
  [
    body('username').trim().isLength({ min: 3 }),
    body('password').isLength({ min: 6 }),
    body('email').isEmail(),
    body('telephone').optional().trim(),
    body('admin').optional().isBoolean(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
      const { username, password, email, telephone, admin = false } = req.body;
      const passwordHash = await bcrypt.hash(password, 10);
      const { rows } = await pool.query(
        'INSERT INTO users (username, password_hash, email, telephone, admin) VALUES ($1, $2, $3, $4, $5) RETURNING id, username, email, telephone, admin, active',
        [username, passwordHash, email, telephone || null, admin]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === '23505') return res.status(400).json({ error: 'Username or email already exists' });
      res.status(500).json({ error: 'Failed to create user' });
    }
  }
);

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, telephone, admin, active } = req.body;
    const updates = [];
    const values = [];
    let i = 1;
    if (email !== undefined) { updates.push(`email = $${i++}`); values.push(email); }
    if (telephone !== undefined) { updates.push(`telephone = $${i++}`); values.push(telephone); }
    if (admin !== undefined) { updates.push(`admin = $${i++}`); values.push(admin); }
    if (active !== undefined) { updates.push(`active = $${i++}`); values.push(active); }
    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);
    const { rows } = await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = $${i} RETURNING id, username, email, telephone, admin, active`,
      values
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: current } = await pool.query('SELECT id, admin FROM users WHERE id = $1', [id]);
    if (current.length === 0) return res.status(404).json({ error: 'User not found' });
    if (current[0].admin) {
      const { rows: adminCount } = await pool.query('SELECT COUNT(*) as n FROM users WHERE admin = true');
      if (parseInt(adminCount[0].n, 10) <= 1) {
        return res.status(400).json({ error: 'Cannot delete the last admin user' });
      }
    }
    const { rows } = await pool.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ deleted: true });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Cannot delete user: has linked records' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

module.exports = router;
