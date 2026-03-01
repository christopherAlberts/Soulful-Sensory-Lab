const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');
const { adminMiddleware } = require('../middleware/auth');

const router = express.Router();
router.use(adminMiddleware);

const STATUSES = ['assigned', 'pending', 'rejected', 'completed', 'resolved'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT t.*, u.username AS assigned_to_username
      FROM todos t
      LEFT JOIN users u ON t.assigned_to_user_id = u.id
      ORDER BY t.todo_number DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

router.post(
  '/',
  [
    body('name').trim().notEmpty(),
    body('description').optional().trim(),
    body('assigned_to_user_id').optional().isInt().toInt(),
    body('status').optional().isIn(STATUSES),
    body('priority').optional().isIn(PRIORITIES),
    body('tags').optional(),
    body('attachments').optional(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
      const { name, description, assigned_to_user_id, status, priority, tags, attachments } = req.body;
      const createdBy = req.user?.id || null;
      const tagsJson = Array.isArray(tags) ? JSON.stringify(tags) : (typeof tags === 'string' ? tags : '[]');
      const attachmentsJson = Array.isArray(attachments) ? JSON.stringify(attachments) : (typeof attachments === 'string' ? attachments : '[]');
      const { rows } = await pool.query(
        `INSERT INTO todos (name, description, assigned_to_user_id, status, priority, tags, attachments, created_by, todo_number)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, (SELECT COALESCE(MAX(todo_number), 0) + 1 FROM todos))
         RETURNING *`,
        [name, description || null, assigned_to_user_id || null, status || 'assigned', priority || 'medium', tagsJson, attachmentsJson, createdBy]
      );
      const todo = rows[0];
      const { rows: withUser } = await pool.query(
        'SELECT t.*, u.username AS assigned_to_username FROM todos t LEFT JOIN users u ON t.assigned_to_user_id = u.id WHERE t.id = $1',
        [todo.id]
      );
      res.status(201).json(withUser[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create todo' });
    }
  }
);

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, assigned_to_user_id, status, priority, tags, attachments } = req.body;
    const updates = [];
    const values = [];
    let i = 1;
    if (name !== undefined) { updates.push(`name = $${i++}`); values.push(name); }
    if (description !== undefined) { updates.push(`description = $${i++}`); values.push(description); }
    if (assigned_to_user_id !== undefined) { updates.push(`assigned_to_user_id = $${i++}`); values.push(assigned_to_user_id || null); }
    if (status !== undefined) { updates.push(`status = $${i++}`); values.push(status); }
    if (priority !== undefined) { updates.push(`priority = $${i++}`); values.push(priority); }
    if (tags !== undefined) { updates.push(`tags = $${i++}`); values.push(Array.isArray(tags) ? JSON.stringify(tags) : tags); }
    if (attachments !== undefined) { updates.push(`attachments = $${i++}`); values.push(Array.isArray(attachments) ? JSON.stringify(attachments) : attachments); }
    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    await pool.query(`UPDATE todos SET ${updates.join(', ')} WHERE id = $${i}`, values);
    const { rows: updated } = await pool.query(
      `SELECT t.*, u.username AS assigned_to_username FROM todos t LEFT JOIN users u ON t.assigned_to_user_id = u.id WHERE t.id = $1`,
      [id]
    );
    if (updated.length === 0) return res.status(404).json({ error: 'Todo not found' });
    res.json(updated[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!status || !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const { rows } = await pool.query(
      `UPDATE todos SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *`,
      [status, id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Todo not found' });
    const { rows: withUser } = await pool.query(
      'SELECT t.*, u.username AS assigned_to_username FROM todos t LEFT JOIN users u ON t.assigned_to_user_id = u.id WHERE t.id = $1',
      [id]
    );
    res.json(withUser[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update todo status' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('DELETE FROM todos WHERE id = $1 RETURNING id', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Todo not found' });
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

module.exports = router;
