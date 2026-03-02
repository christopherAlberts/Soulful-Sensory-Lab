const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { start, end } = req.query;
    let query = `
      SELECT a.*, p.first_name as patient_first_name, p.last_name as patient_last_name,
             c.name as category_name, c.color as category_color
      FROM appointments a
      LEFT JOIN patients p ON a.patient_id = p.id
      LEFT JOIN appointment_categories c ON a.category_id = c.id
      WHERE 1=1
    `;
    const values = [];
    let i = 1;
    if (start) {
      query += ` AND a.end_time >= $${i++}`;
      values.push(start);
    }
    if (end) {
      query += ` AND a.start_time <= $${i++}`;
      values.push(end);
    }
    query += ' ORDER BY a.start_time';
    const { rows } = await pool.query(query, values);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch appointments' });
  }
});

router.post(
  '/',
  [
    body('patient_id').optional({ nullable: true }).isInt(),
    body('category_id').isInt().withMessage('Please select a valid appointment category'),
    body('title').optional().trim(),
    body('start_time').notEmpty().withMessage('Start time is required'),
    body('end_time').notEmpty().withMessage('End time is required'),
    body('notes').optional().trim(),
    body('location').optional().trim(),
    body('status').optional().isIn(['scheduled', 'confirmed', 'completed', 'cancelled', 'no-show']),
  ],
  async (req, res) => {
    try {
      console.log('[Appointments POST] Request body:', JSON.stringify(req.body, null, 2));
      console.log('[Appointments POST] req.user:', req.user ? { id: req.user.id, username: req.user.username } : 'undefined');
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        const errs = errors.array();
        console.error('[Appointments POST] Validation failed:', JSON.stringify(errs, null, 2));
        return res.status(400).json({
          errors: errs,
          error: errs[0]?.msg || 'Validation failed',
        });
      }
      const { patient_id, category_id, title, start_time, end_time, notes, location, status } = req.body;
      const insertValues = [patient_id || null, category_id, title || null, start_time, end_time, notes || null, location || null, status || 'scheduled', req.user?.id];
      console.log('[Appointments POST] Insert values:', insertValues);
      const { rows } = await pool.query(
        `INSERT INTO appointments (patient_id, category_id, title, start_time, end_time, notes, location, status, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        insertValues
      );
      const [appt] = rows;
      console.log('[Appointments POST] Created appointment id:', appt?.id);
      const { rows: full } = await pool.query(
        `SELECT a.*, p.first_name as patient_first_name, p.last_name as patient_last_name,
                c.name as category_name, c.color as category_color
         FROM appointments a
         LEFT JOIN patients p ON a.patient_id = p.id
         LEFT JOIN appointment_categories c ON a.category_id = c.id
         WHERE a.id = $1`,
        [appt.id]
      );
      res.status(201).json(full[0] || appt);
    } catch (err) {
      console.error('[Appointments POST] Error:', err.message);
      console.error('[Appointments POST] Full error:', err);
      if (err.code) console.error('[Appointments POST] DB error code:', err.code);
      if (err.detail) console.error('[Appointments POST] DB error detail:', err.detail);
      res.status(500).json({ error: 'Failed to create appointment' });
    }
  }
);

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['patient_id', 'category_id', 'title', 'start_time', 'end_time', 'notes', 'location', 'status'];
    const updates = [];
    const values = [];
    let i = 1;
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = $${i++}`);
        values.push(req.body[f]);
      }
    }
    if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
    updates.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);
    const { rows } = await pool.query(`UPDATE appointments SET ${updates.join(', ')} WHERE id = $${i} RETURNING *`, values);
    if (rows.length === 0) return res.status(404).json({ error: 'Appointment not found' });
    const [appt] = rows;
    const { rows: full } = await pool.query(
      `SELECT a.*, p.first_name as patient_first_name, p.last_name as patient_last_name,
              c.name as category_name, c.color as category_color
       FROM appointments a
       LEFT JOIN patients p ON a.patient_id = p.id
       LEFT JOIN appointment_categories c ON a.category_id = c.id
       WHERE a.id = $1`,
      [appt.id]
    );
    res.json(full[0] || appt);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update appointment' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('DELETE FROM appointments WHERE id = $1 RETURNING id', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Appointment not found' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete appointment' });
  }
});

module.exports = router;
