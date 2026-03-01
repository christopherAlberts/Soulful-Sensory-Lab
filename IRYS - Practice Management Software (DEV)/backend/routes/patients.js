const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    let query = 'SELECT * FROM patients';
    const values = [];
    if (search) {
      query += ' WHERE first_name ILIKE $1 OR last_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1 OR id_number ILIKE $1';
      values.push(`%${search}%`);
    }
    query += ' ORDER BY last_name, first_name';
    const { rows } = await pool.query(query, values);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch patients' });
  }
});

const PATIENT_FIELDS = [
  'first_name', 'last_name', 'date_of_birth', 'id_number', 'phone', 'email',
  'address', 'insurance_provider', 'insurance_policy', 'notes',
  'emergency_contact', 'emergency_contact_phone', 'preferred_language',
  'referral_source', 'allergies', 'medical_notes'
];

router.post(
  '/',
  [
    body('first_name').trim().notEmpty(),
    body('last_name').trim().notEmpty(),
    body('date_of_birth').optional(),
    body('id_number').optional().trim(),
    body('phone').optional().trim(),
    body('email').optional().trim(),
    body('address').optional().trim(),
    body('insurance_provider').optional().trim(),
    body('insurance_policy').optional().trim(),
    body('notes').optional().trim(),
    body('emergency_contact').optional().trim(),
    body('emergency_contact_phone').optional().trim(),
    body('preferred_language').optional().trim(),
    body('referral_source').optional().trim(),
    body('allergies').optional().trim(),
    body('medical_notes').optional().trim(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
      const cols = PATIENT_FIELDS;
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
      const values = cols.map((c) => req.body[c] || null);
      const { rows } = await pool.query(
        `INSERT INTO patients (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
        values
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create patient' });
    }
  }
);

router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM patients WHERE id = $1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Patient not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const fields = PATIENT_FIELDS;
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
    const { rows } = await pool.query(`UPDATE patients SET ${updates.join(', ')} WHERE id = $${i} RETURNING *`, values);
    if (rows.length === 0) return res.status(404).json({ error: 'Patient not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update patient' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('DELETE FROM patients WHERE id = $1 RETURNING id', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Patient not found' });
    res.json({ deleted: true });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Cannot delete patient: has linked appointments' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete patient' });
  }
});

module.exports = router;
