const express = require('express');
const { body, validationResult } = require('express-validator');
const { pool } = require('../db');
const { canEditMiddleware } = require('../middleware/auth');

const router = express.Router();
const calendarScope = (req) => req.user?.calendar_id;

router.get('/next-eye-clinic-number', async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      `SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM patients WHERE calendar_id = $1`,
      [calId]
    );
    const nextId = rows[0]?.next_id || 1;
    const eyeClinicNumber = 'EC-' + String(nextId).padStart(4, '0');
    res.json({ next_eye_clinic_number: eyeClinicNumber });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to get next eye clinic number' });
  }
});

router.get('/', async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { search } = req.query;
    let query = 'SELECT * FROM patients WHERE calendar_id = $1';
    const values = [calId];
    if (search) {
      query += ' AND (first_name ILIKE $2 OR last_name ILIKE $2 OR email ILIKE $2 OR phone ILIKE $2 OR phone_2 ILIKE $2 OR id_number ILIKE $2 OR hospital_number ILIKE $2 OR eye_clinic_number ILIKE $2)';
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
  'first_name', 'last_name', 'date_of_birth', 'id_number', 'hospital_number',
  'eye_clinic_number', 'phone', 'phone_2', 'email', 'address',
  'insurance_provider', 'insurance_policy', 'notes',
  'emergency_contact', 'emergency_contact_phone', 'preferred_language',
  'referral_source', 'allergies', 'medical_notes'
];

router.post(
  '/',
  canEditMiddleware,
  [
    body('first_name').trim().notEmpty(),
    body('last_name').trim().notEmpty(),
    body('date_of_birth').optional(),
    body('id_number').optional().trim(),
    body('hospital_number').optional().trim(),
    body('eye_clinic_number').optional().trim(),
    body('phone').optional().trim(),
    body('phone_2').optional().trim(),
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
      const calId = calendarScope(req);
      if (!calId) return res.status(400).json({ error: 'No calendar context' });
      const cols = ['calendar_id', ...PATIENT_FIELDS];
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
      const values = [calId, ...PATIENT_FIELDS.map((c) => req.body[c] || null)];
      const { rows } = await pool.query(
        `INSERT INTO patients (${cols.join(', ')}) VALUES (${placeholders}) RETURNING *`,
        values
      );
      const patient = rows[0];
      const { rows: updated } = await pool.query(
        `UPDATE patients SET eye_clinic_number = 'EC-' || LPAD(id::text, 4, '0')
         WHERE id = $1 AND calendar_id = $2 RETURNING *`,
        [patient.id, calId]
      );
      res.status(201).json(updated[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Failed to create patient' });
    }
  }
);

router.get('/:id', async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query('SELECT * FROM patients WHERE id = $1 AND calendar_id = $2', [req.params.id, calId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Patient not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch patient' });
  }
});

router.patch('/:id', canEditMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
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
    values.push(id, calId);
    const { rows } = await pool.query(
      `UPDATE patients SET ${updates.join(', ')} WHERE id = $${i} AND calendar_id = $${i + 1} RETURNING *`,
      values
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Patient not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update patient' });
  }
});

router.delete('/:id', canEditMiddleware, async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query('DELETE FROM patients WHERE id = $1 AND calendar_id = $2 RETURNING id', [req.params.id, calId]);
    if (rows.length === 0) return res.status(404).json({ error: 'Patient not found' });
    res.json({ deleted: true });
  } catch (err) {
    if (err.code === '23503') return res.status(400).json({ error: 'Cannot delete patient: has linked appointments' });
    console.error(err);
    res.status(500).json({ error: 'Failed to delete patient' });
  }
});

module.exports = router;
