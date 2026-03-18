const express = require('express');
const { pool } = require('../db');

const router = express.Router();

const DEFAULTS = {
  theme: 'light',
  calendar_show_weekends: false,
  appointment_show_time: false,
  appointment_show_date: true,
  calendar_categories: null,
  sidebar_open: true,
  calendar_timeslots: true,
  calendar_start_hour: 7,
  calendar_time_interval: 60,
  ics_max_file_size_mb: 5,
};

function mergeWithDefaults(settings) {
  const merged = { ...DEFAULTS };
  if (settings && typeof settings === 'object') {
    for (const key of Object.keys(DEFAULTS)) {
      if (settings[key] !== undefined && settings[key] !== null) {
        merged[key] = settings[key];
      }
    }
  }
  return merged;
}

router.get('/', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { rows } = await pool.query(
      'SELECT settings FROM users WHERE id = $1',
      [userId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' });

    const raw = rows[0].settings;
    const settings = mergeWithDefaults(raw);
    res.json(settings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

router.patch('/', async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const updates = req.body;
    if (!updates || typeof updates !== 'object') {
      return res.status(400).json({ error: 'Invalid settings payload' });
    }

    const allowed = new Set(Object.keys(DEFAULTS));
    const toMerge = {};
    for (const key of Object.keys(updates)) {
      if (allowed.has(key)) toMerge[key] = updates[key];
    }
    if (Object.keys(toMerge).length === 0) {
      return res.json(mergeWithDefaults(null));
    }

    const { rows: current } = await pool.query('SELECT settings FROM users WHERE id = $1', [userId]);
    if (current.length === 0) return res.status(404).json({ error: 'User not found' });

    const existing = current[0].settings || {};
    const merged = { ...existing, ...toMerge };
    const settingsJson = JSON.stringify(merged);

    await pool.query(
      'UPDATE users SET settings = $1::jsonb, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [settingsJson, userId]
    );

    const settings = mergeWithDefaults(merged);
    res.json(settings);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

module.exports = router;
