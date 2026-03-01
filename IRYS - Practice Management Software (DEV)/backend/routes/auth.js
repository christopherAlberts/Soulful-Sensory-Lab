const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'irys-dev-secret';

router.post(
  '/register',
  [
    body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('email').isEmail().withMessage('Valid email required'),
    body('telephone').optional().trim(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }
      const { username, password, email, telephone } = req.body;
      const passwordHash = await bcrypt.hash(password, 10);
      // Admin status can only be set by existing admins via User Management
      const { rows } = await pool.query(
        'INSERT INTO users (username, password_hash, email, telephone, admin) VALUES ($1, $2, $3, $4, FALSE) RETURNING id, username, email, telephone, admin',
        [username, passwordHash, email, telephone || null]
      );
      const user = rows[0];
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ user, token });
    } catch (err) {
      if (err.code === '23505') {
        return res.status(400).json({ error: 'Username or email already exists' });
      }
      console.error(err);
      res.status(500).json({ error: 'Registration failed' });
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
    const { rows } = await pool.query(
      'SELECT id, username, email, telephone, admin FROM users WHERE id = $1 AND active = TRUE',
      [decoded.userId]
    );
    if (rows.length === 0) return res.status(401).json({ error: 'User not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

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
        'SELECT id, username, email, telephone, admin, password_hash FROM users WHERE username = $1 AND active = TRUE',
        [username]
      );
      if (rows.length === 0) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }
      const user = rows[0];
      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }
      delete user.password_hash;
      const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ user, token });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Login failed' });
    }
  }
);

module.exports = router;
