const express = require('express');
const { pool } = require('../db');
const { adminMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get current calendar info (for calendar-scoped users)
router.get('/current', async (req, res) => {
  try {
    const calendarId = req.user?.calendar_id;
    if (!calendarId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      'SELECT id, name, description FROM calendars WHERE id = $1',
      [calendarId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Calendar not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch calendar' });
  }
});

module.exports = router;
