const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');
const { adminMiddleware, canEditMiddleware } = require('../middleware/auth');

const router = express.Router();
const calendarScope = (req) => req.user?.calendar_id;

router.get('/', async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      'SELECT * FROM appointment_categories WHERE calendar_id = $1 ORDER BY sort_order, name',
      [calId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

router.post(
  '/',
  adminMiddleware,
  [
    body('name').trim().notEmpty(),
    body('color').optional().matches(/^#[0-9A-Fa-f]{6}$/).withMessage('Invalid hex color'),
    body('capacity_limit').optional().isInt({ min: 0 }),
    body('description').optional().trim(),
    body('default_duration_minutes').optional().isInt({ min: 1 }),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
      const calId = calendarScope(req);
      if (!calId) return res.status(400).json({ error: 'No calendar context' });
      const { name, color = '#3B82F6', capacity_limit, description, default_duration_minutes } = req.body;
      const { rows } = await pool.query(
        `INSERT INTO appointment_categories (calendar_id, name, color, capacity_limit, description, default_duration_minutes)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [calId, name, color, capacity_limit || null, description || null, default_duration_minutes || null]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      if (err.code === '23505') return res.status(400).json({ error: 'Category name already exists in this calendar' });
      res.status(500).json({ error: 'Failed to create category' });
    }
  }
);

router.patch('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { name, color, capacity_limit, description, sort_order, default_duration_minutes } = req.body;
    const updates = [];
    const values = [];
    let i = 1;
    if (name !== undefined) { updates.push(`name = $${i++}`); values.push(name); }
    if (color !== undefined) { updates.push(`color = $${i++}`); values.push(color); }
    if (capacity_limit !== undefined) { updates.push(`capacity_limit = $${i++}`); values.push(capacity_limit); }
    if (description !== undefined) { updates.push(`description = $${i++}`); values.push(description); }
    if (sort_order !== undefined) { updates.push(`sort_order = $${i++}`); values.push(sort_order); }
    if (default_duration_minutes !== undefined) { updates.push(`default_duration_minutes = $${i++}`); values.push(default_duration_minutes); }
    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
    values.push(id, calId);
    const { rows } = await pool.query(
      `UPDATE appointment_categories SET ${updates.join(', ')} WHERE id = $${i} AND calendar_id = $${i + 1} RETURNING *`,
      values
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Category not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update category' });
  }
});

router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      'DELETE FROM appointment_categories WHERE id = $1 AND calendar_id = $2 RETURNING id',
      [req.params.id, calId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Category not found' });
    res.json({ deleted: true });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Category is in use by appointments' });
    res.status(500).json({ error: 'Failed to delete category' });
  }
});

module.exports = router;
