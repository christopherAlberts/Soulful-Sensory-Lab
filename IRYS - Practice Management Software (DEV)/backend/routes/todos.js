const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');
const { adminMiddleware, canEditMiddleware } = require('../middleware/auth');

const router = express.Router();
const calendarScope = (req) => req.user?.calendar_id;

const STATUSES = ['assigned', 'pending', 'rejected', 'completed', 'resolved'];
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

router.get('/', async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      `SELECT t.*, COALESCE(u.first_name, u.email) AS assigned_to_username
       FROM todos t
       LEFT JOIN users u ON t.assigned_to_user_id = u.id
       WHERE t.calendar_id = $1
       ORDER BY t.todo_number DESC`,
      [calId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch todos' });
  }
});

router.post(
  '/',
  adminMiddleware,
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
      const calId = calendarScope(req);
      if (!calId) return res.status(400).json({ error: 'No calendar context' });
      const { name, description, assigned_to_user_id, status, priority, tags, attachments } = req.body;
      const tagsJson = Array.isArray(tags) ? JSON.stringify(tags) : (typeof tags === 'string' ? tags : '[]');
      const attachmentsJson = Array.isArray(attachments) ? JSON.stringify(attachments) : (typeof attachments === 'string' ? attachments : '[]');
      const { rows } = await pool.query(
        `INSERT INTO todos (calendar_id, name, description, assigned_to_user_id, status, priority, tags, attachments, created_by, todo_number)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, (SELECT COALESCE(MAX(todo_number), 0) + 1 FROM todos WHERE calendar_id = $1))
         RETURNING *`,
        [calId, name, description || null, assigned_to_user_id || null, status || 'assigned', priority || 'medium', tagsJson, attachmentsJson, req.user?.id]
      );
      const todo = rows[0];
      const { rows: withUser } = await pool.query(
        'SELECT t.*, COALESCE(u.first_name, u.email) AS assigned_to_username FROM todos t LEFT JOIN users u ON t.assigned_to_user_id = u.id WHERE t.id = $1',
        [todo.id]
      );
      res.status(201).json(withUser[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create todo' });
    }
  }
);

router.patch('/:id', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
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
    values.push(id, calId);
    await pool.query(`UPDATE todos SET ${updates.join(', ')} WHERE id = $${i} AND calendar_id = $${i + 1}`, values);
    const { rows: updated } = await pool.query(
      'SELECT t.*, COALESCE(u.first_name, u.email) AS assigned_to_username FROM todos t LEFT JOIN users u ON t.assigned_to_user_id = u.id WHERE t.id = $1',
      [id]
    );
    if (updated.length === 0) return res.status(404).json({ error: 'Todo not found' });
    res.json(updated[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

router.patch('/:id/status', adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { status } = req.body;
    if (!status || !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const { rows } = await pool.query(
      `UPDATE todos SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND calendar_id = $3 RETURNING *`,
      [status, id, calId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Todo not found' });
    const { rows: withUser } = await pool.query(
      'SELECT t.*, COALESCE(u.first_name, u.email) AS assigned_to_username FROM todos t LEFT JOIN users u ON t.assigned_to_user_id = u.id WHERE t.id = $1',
      [id]
    );
    res.json(withUser[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update todo status' });
  }
});

router.delete('/:id', adminMiddleware, async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query('DELETE FROM todos WHERE id = $1 AND calendar_id = $2 RETURNING id', [req.params.id, calId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Todo not found' });
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

// Chat messages - any user in the calendar can read/write
async function ensureTodoAccess(req, res, next) {
  const calId = calendarScope(req);
  if (!calId) return res.status(400).json({ error: 'No calendar context' });
  const { id } = req.params;
  const { rows } = await pool.query(
    'SELECT id FROM todos WHERE id = $1 AND calendar_id = $2',
    [id, calId]
  );
  if (rows.length === 0) return res.status(404).json({ error: 'Todo not found' });
  req.todoId = parseInt(id, 10);
  next();
}

router.get('/:id/messages', ensureTodoAccess, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT m.id, m.todo_id, m.user_id, m.message, m.created_at,
              COALESCE(u.first_name, u.email) AS author_name
       FROM todo_messages m
       JOIN users u ON m.user_id = u.id
       WHERE m.todo_id = $1
       ORDER BY m.created_at ASC`,
      [req.todoId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

router.post('/:id/messages', ensureTodoAccess, [
  body('message').trim().notEmpty().withMessage('Message required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const { message } = req.body;
    const { rows } = await pool.query(
      `INSERT INTO todo_messages (todo_id, user_id, message)
       VALUES ($1, $2, $3)
       RETURNING id, todo_id, user_id, message, created_at`,
      [req.todoId, req.user.id, message.trim()]
    );
    const msg = rows[0];
    const { rows: withAuthor } = await pool.query(
      `SELECT m.id, m.todo_id, m.user_id, m.message, m.created_at,
              COALESCE(u.first_name, u.email) AS author_name
       FROM todo_messages m
       JOIN users u ON m.user_id = u.id
       WHERE m.id = $1`,
      [msg.id]
    );
    res.status(201).json(withAuthor[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to send message' });
  }
});

router.patch('/:id/messages/:msgId', ensureTodoAccess, [
  body('message').trim().notEmpty().withMessage('Message required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const msgId = parseInt(req.params.msgId, 10);
    const { message } = req.body;
    const { rows } = await pool.query(
      `UPDATE todo_messages SET message = $1
       WHERE id = $2 AND todo_id = $3 AND user_id = $4
       RETURNING id, todo_id, user_id, message, created_at`,
      [message.trim(), msgId, req.todoId, req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Message not found or you can only edit your own messages' });
    const msg = rows[0];
    const { rows: withAuthor } = await pool.query(
      `SELECT m.id, m.todo_id, m.user_id, m.message, m.created_at,
              COALESCE(u.first_name, u.email) AS author_name
       FROM todo_messages m
       JOIN users u ON m.user_id = u.id
       WHERE m.id = $1`,
      [msg.id]
    );
    res.json(withAuthor[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update message' });
  }
});

router.delete('/:id/messages/:msgId', ensureTodoAccess, async (req, res) => {
  try {
    const msgId = parseInt(req.params.msgId, 10);
    const { rows } = await pool.query(
      `DELETE FROM todo_messages
       WHERE id = $1 AND todo_id = $2 AND user_id = $3
       RETURNING id`,
      [msgId, req.todoId, req.user.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Message not found or you can only delete your own messages' });
    res.json({ deleted: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

module.exports = router;
