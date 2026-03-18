const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const ical = require('node-ical');
const { pool } = require('../db');

function getGoogle() {
  try {
    return require('googleapis').google;
  } catch {
    return null;
  }
}
const { authMiddleware, adminMiddleware, canEditMiddleware } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'irys-dev-secret';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3070';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

const calendarScope = (req) => req.user?.calendar_id;

function getOAuth2Client() {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return null;
  }
  const baseUrl = process.env.BACKEND_URL || process.env.API_BASE_URL || 'http://localhost:3071';
  const redirectUri = `${baseUrl.replace(/\/$/, '')}/api/google-import/callback`;
  const google = getGoogle();
  if (!google) return null;
  return new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, redirectUri);
}

// Get OAuth URL to start connection flow (admin only)
router.get('/auth-url', authMiddleware, adminMiddleware, (req, res) => {
  const oauth2Client = getOAuth2Client();
  if (!oauth2Client) {
    const msg = getGoogle()
      ? 'Google Calendar integration is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your environment.'
      : 'Google Calendar integration requires the googleapis package. Run: npm install googleapis';
    return res.status(503).json({ error: msg });
  }
  const calId = calendarScope(req);
  if (!calId) return res.status(400).json({ error: 'No calendar context' });

  const state = jwt.sign(
    { calendarId: calId, userId: req.user.id, exp: Math.floor(Date.now() / 1000) + 600 },
    JWT_SECRET
  );
  const scopes = ['https://www.googleapis.com/auth/calendar.readonly'];
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes,
    state,
    prompt: 'consent', // Force consent to get refresh_token
  });
  res.json({ url });
});

// OAuth callback - public (user arrives here from Google redirect)
router.get('/callback', async (req, res) => {
  const oauth2Client = getOAuth2Client();
  if (!oauth2Client) {
    return res.redirect(`${FRONTEND_URL}/admin?import=error&message=Google+not+configured`);
  }
  const { code, state, error } = req.query;
  if (error) {
    return res.redirect(`${FRONTEND_URL}/admin?import=error&message=${encodeURIComponent(error)}`);
  }
  if (!code || !state) {
    return res.redirect(`${FRONTEND_URL}/admin?import=error&message=Missing+code+or+state`);
  }
  let payload;
  try {
    payload = jwt.verify(state, JWT_SECRET);
  } catch {
    return res.redirect(`${FRONTEND_URL}/admin?import=error&message=Invalid+or+expired+state`);
  }
  const { calendarId, userId } = payload;

  try {
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    const google = getGoogle();
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    const listRes = await calendar.calendarList.list();
    const primary = listRes.data.items?.find((c) => c.primary) || listRes.data.items?.[0];
    if (!primary) {
      return res.redirect(`${FRONTEND_URL}/admin?import=error&message=No+calendar+found`);
    }

    const { rows } = await pool.query(
      `INSERT INTO google_calendar_connections
       (calendar_id, google_calendar_id, google_calendar_name, access_token, refresh_token, token_expiry, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (calendar_id, google_calendar_id)
       DO UPDATE SET
         access_token = EXCLUDED.access_token,
         refresh_token = COALESCE(EXCLUDED.refresh_token, google_calendar_connections.refresh_token),
         token_expiry = EXCLUDED.token_expiry
       RETURNING *`,
      [
        calendarId,
        primary.id,
        primary.summary || primary.id,
        tokens.access_token,
        tokens.refresh_token || null,
        tokens.expiry_date ? new Date(tokens.expiry_date) : null,
        userId,
      ]
    );
    const conn = rows[0];
    return res.redirect(`${FRONTEND_URL}/admin?import=success&connection=${conn.id}&tab=import`);
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    const msg = err.message?.includes('invalid_grant') ? 'Authorization+denied+or+expired' : encodeURIComponent(err.message || 'Import+failed');
    return res.redirect(`${FRONTEND_URL}/admin?import=error&message=${msg}`);
  }
});

// List connections (admin only)
router.get('/connections', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      `SELECT id, google_calendar_id, google_calendar_name, created_at,
              (SELECT COUNT(*) FROM appointments WHERE google_connection_id = google_calendar_connections.id) as imported_count
       FROM google_calendar_connections
       WHERE calendar_id = $1
       ORDER BY created_at DESC`,
      [calId]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch connections' });
  }
});

// Delete connection (admin only)
router.delete('/connections/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      'DELETE FROM google_calendar_connections WHERE id = $1 AND calendar_id = $2 RETURNING id',
      [req.params.id, calId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Connection not found' });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete connection' });
  }
});

// Remove all imported appointments from a connection (admin only)
router.delete('/connections/:id/imported', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const calId = calendarScope(req);
    if (!calId) return res.status(400).json({ error: 'No calendar context' });
    const { rows } = await pool.query(
      `DELETE FROM appointments
       WHERE google_connection_id = $1 AND calendar_id = $2
       RETURNING id`,
      [req.params.id, calId]
    );
    res.json({ deleted: rows.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove imported appointments' });
  }
});

// Import events from Google Calendar (admin/editor)
router.post(
  '/import',
  authMiddleware,
  canEditMiddleware,
  [
    body('connectionId').isInt().withMessage('Connection ID is required'),
    body('dateFrom').notEmpty().withMessage('Start date is required'),
    body('dateTo').notEmpty().withMessage('End date is required'),
    body('categoryId').isInt().withMessage('Please select a category for imported events'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
          error: errors.array()[0]?.msg || 'Validation failed',
        });
      }
      const calId = calendarScope(req);
      if (!calId) return res.status(400).json({ error: 'No calendar context' });
      const { connectionId, dateFrom, dateTo, categoryId } = req.body;

      const { rows: connRows } = await pool.query(
        'SELECT * FROM google_calendar_connections WHERE id = $1 AND calendar_id = $2',
        [connectionId, calId]
      );
      if (connRows.length === 0) return res.status(404).json({ error: 'Connection not found' });
      const conn = connRows[0];

      const { rows: catRows } = await pool.query(
        'SELECT id FROM appointment_categories WHERE id = $1 AND calendar_id = $2',
        [categoryId, calId]
      );
      if (catRows.length === 0) return res.status(400).json({ error: 'Invalid category' });

      const oauth2Client = getOAuth2Client();
      if (!oauth2Client) return res.status(503).json({ error: 'Google integration not configured' });

      oauth2Client.setCredentials({
        access_token: conn.access_token,
        refresh_token: conn.refresh_token,
        expiry_date: conn.token_expiry ? new Date(conn.token_expiry).getTime() : null,
      });

      // Refresh token if expired
      if (conn.token_expiry && new Date(conn.token_expiry) <= new Date()) {
        const { credentials } = await oauth2Client.refreshAccessToken();
        await pool.query(
          'UPDATE google_calendar_connections SET access_token = $1, token_expiry = $2 WHERE id = $3',
          [credentials.access_token, credentials.expiry_date ? new Date(credentials.expiry_date) : null, conn.id]
        );
        oauth2Client.setCredentials(credentials);
      }

      const google = getGoogle();
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
      const timeMin = new Date(dateFrom).toISOString();
      const timeMax = new Date(dateTo).toISOString();

      const eventsRes = await calendar.events.list({
        calendarId: conn.google_calendar_id,
        timeMin,
        timeMax,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const events = eventsRes.data.items || [];
      const { rows: existingIds } = await pool.query(
        'SELECT google_event_id FROM appointments WHERE google_connection_id = $1 AND google_event_id IS NOT NULL',
        [conn.id]
      );
      const existingSet = new Set(existingIds.map((r) => r.google_event_id));

      let imported = 0;
      let skipped = 0;

      for (const ev of events) {
        if (!ev.id || ev.status === 'cancelled') continue;
        if (existingSet.has(ev.id)) {
          skipped++;
          continue;
        }

        const start = ev.start?.dateTime || ev.start?.date;
        const end = ev.end?.dateTime || ev.end?.date;
        if (!start || !end) continue;

        let startTime = new Date(start);
        let endTime = new Date(end);
        if (ev.start?.date && !ev.start?.dateTime) {
          startTime.setHours(0, 0, 0, 0);
          endTime.setHours(23, 59, 59, 999);
        }

        const title = ev.summary || '(No title)';

        await pool.query(
          `INSERT INTO appointments (calendar_id, category_id, title, start_time, end_time, notes, location, status, created_by, google_event_id, google_connection_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'scheduled', $8, $9, $10)`,
          [
            calId,
            categoryId,
            title,
            startTime.toISOString(),
            endTime.toISOString(),
            ev.description || null,
            ev.location || null,
            req.user.id,
            ev.id,
            conn.id,
          ]
        );
        imported++;
        existingSet.add(ev.id);
      }

      res.json({
        imported,
        skipped,
        total: events.length,
        message: `Imported ${imported} event(s)${skipped > 0 ? `, skipped ${skipped} duplicate(s)` : ''}.`,
      });
    } catch (err) {
      console.error('Google import error:', err);
      if (err.code === 401 || err.message?.includes('invalid_grant')) {
        return res.status(401).json({
          error: 'Google authorization expired. Please disconnect and reconnect your Google Calendar.',
        });
      }
      res.status(500).json({
        error: err.message || 'Failed to import from Google Calendar',
      });
    }
  }
);

// Preview events before importing (admin/editor)
router.get(
  '/preview',
  authMiddleware,
  canEditMiddleware,
  async (req, res) => {
    try {
      const calId = calendarScope(req);
      if (!calId) return res.status(400).json({ error: 'No calendar context' });
      const { connectionId, dateFrom, dateTo } = req.query;
      if (!connectionId || !dateFrom || !dateTo) {
        return res.status(400).json({ error: 'connectionId, dateFrom, and dateTo are required' });
      }

      const { rows: connRows } = await pool.query(
        'SELECT * FROM google_calendar_connections WHERE id = $1 AND calendar_id = $2',
        [connectionId, calId]
      );
      if (connRows.length === 0) return res.status(404).json({ error: 'Connection not found' });
      const conn = connRows[0];

      const oauth2Client = getOAuth2Client();
      if (!oauth2Client) return res.status(503).json({ error: 'Google integration not configured' });

      oauth2Client.setCredentials({
        access_token: conn.access_token,
        refresh_token: conn.refresh_token,
        expiry_date: conn.token_expiry ? new Date(conn.token_expiry).getTime() : null,
      });

      if (conn.token_expiry && new Date(conn.token_expiry) <= new Date()) {
        const { credentials } = await oauth2Client.refreshAccessToken();
        await pool.query(
          'UPDATE google_calendar_connections SET access_token = $1, token_expiry = $2 WHERE id = $3',
          [credentials.access_token, credentials.expiry_date ? new Date(credentials.expiry_date) : null, conn.id]
        );
        oauth2Client.setCredentials(credentials);
      }

      const google = getGoogle();
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
      const timeMin = new Date(dateFrom).toISOString();
      const timeMax = new Date(dateTo).toISOString();

      const eventsRes = await calendar.events.list({
        calendarId: conn.google_calendar_id,
        timeMin,
        timeMax,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const events = (eventsRes.data.items || [])
        .filter((ev) => ev.id && ev.status !== 'cancelled')
        .map((ev) => {
          const start = ev.start?.dateTime || ev.start?.date;
          const end = ev.end?.dateTime || ev.end?.date;
          return {
            id: ev.id,
            summary: ev.summary || '(No title)',
            start,
            end,
            description: ev.description,
            location: ev.location,
          };
        });

      const { rows: existingIds } = await pool.query(
        'SELECT google_event_id FROM appointments WHERE google_connection_id = $1 AND google_event_id IS NOT NULL',
        [conn.id]
      );
      const existingSet = new Set(existingIds.map((r) => r.google_event_id));

      const preview = events.map((e) => ({
        ...e,
        alreadyImported: existingSet.has(e.id),
      }));

      res.json({ events: preview });
    } catch (err) {
      console.error('Google preview error:', err);
      if (err.code === 401 || err.message?.includes('invalid_grant')) {
        return res.status(401).json({
          error: 'Google authorization expired. Please disconnect and reconnect your Google Calendar.',
        });
      }
      res.status(500).json({
        error: err.message || 'Failed to preview events',
      });
    }
  }
);

const ICS_DEFAULT_MAX_MB = 5;
const ICS_MIN_MB = 1;
const ICS_MAX_MB = 100;

async function getIcsMaxFileSizeBytes(req) {
  const { rows } = await pool.query('SELECT settings FROM users WHERE id = $1', [req.user?.id || 0]);
  const settings = rows[0]?.settings || {};
  let mb = settings.ics_max_file_size_mb ?? ICS_DEFAULT_MAX_MB;
  mb = Math.max(ICS_MIN_MB, Math.min(ICS_MAX_MB, Number(mb) || ICS_DEFAULT_MAX_MB));
  return mb * 1024 * 1024;
}

function createIcsMulter(fileSizeBytes) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: fileSizeBytes },
    fileFilter: (req, file, cb) => {
      const ext = (file.originalname || '').toLowerCase();
      if (ext.endsWith('.ics') || file.mimetype === 'text/calendar' || file.mimetype === 'application/ics') {
        cb(null, true);
      } else {
        cb(new Error('Only .ics (iCalendar) files are allowed'));
      }
    },
  });
}

// Preview ICS file before import
router.post(
  '/ics-preview',
  authMiddleware,
  canEditMiddleware,
  async (req, res, next) => {
    try {
      const limitBytes = await getIcsMaxFileSizeBytes(req);
      const upload = createIcsMulter(limitBytes);
      upload.single('icsFile')(req, res, (err) => {
        if (err) {
          const msg = err.code === 'LIMIT_FILE_SIZE'
            ? `File too large (max ${Math.round(limitBytes / 1024 / 1024)}MB)`
            : (err.message || 'Invalid file');
          return res.status(400).json({ error: msg });
        }
        next();
      });
    } catch (e) {
      next(e);
    }
  },
  async (req, res) => {
    try {
      const calId = calendarScope(req);
      if (!calId) return res.status(400).json({ error: 'No calendar context' });
      if (!req.file || !req.file.buffer) return res.status(400).json({ error: 'No file uploaded' });

      const icsStr = req.file.buffer.toString('utf-8');
      const parsed = ical.parseICS(icsStr);

      const events = [];
      for (const key of Object.keys(parsed)) {
        const ev = parsed[key];
        if (!ev || ev.type !== 'VEVENT') continue;
        const start = ev.start ? (ev.start instanceof Date ? ev.start : new Date(ev.start)) : null;
        const end = ev.end ? (ev.end instanceof Date ? ev.end : new Date(ev.end)) : null;
        if (!start || !end) continue;
        events.push({
          uid: ev.uid || key,
          summary: ev.summary || '(No title)',
          start: start.toISOString(),
          end: end.toISOString(),
          description: ev.description,
          location: ev.location,
        });
      }
      events.sort((a, b) => new Date(a.start) - new Date(b.start));
      res.json({ events });
    } catch (err) {
      console.error('ICS preview error:', err);
      res.status(400).json({ error: err.message || 'Failed to parse ICS file' });
    }
  }
);

// Import from ICS file
router.post(
  '/ics-file',
  authMiddleware,
  canEditMiddleware,
  [
    body('categoryId').isInt().withMessage('Please select a category for imported events'),
  ],
  async (req, res, next) => {
    try {
      const limitBytes = await getIcsMaxFileSizeBytes(req);
      const upload = createIcsMulter(limitBytes);
      upload.single('icsFile')(req, res, (err) => {
        if (err) {
          const msg = err.code === 'LIMIT_FILE_SIZE'
            ? `File too large (max ${Math.round(limitBytes / 1024 / 1024)}MB)`
            : (err.message || 'Invalid file');
          return res.status(400).json({ error: msg });
        }
        next();
      });
    } catch (e) {
      next(e);
    }
  },
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          errors: errors.array(),
          error: errors.array()[0]?.msg || 'Validation failed',
        });
      }
      const calId = calendarScope(req);
      if (!calId) return res.status(400).json({ error: 'No calendar context' });
      if (!req.file || !req.file.buffer) return res.status(400).json({ error: 'No file uploaded' });

      const categoryId = parseInt(req.body.categoryId, 10);
      const { rows: catRows } = await pool.query(
        'SELECT id FROM appointment_categories WHERE id = $1 AND calendar_id = $2',
        [categoryId, calId]
      );
      if (catRows.length === 0) return res.status(400).json({ error: 'Invalid category' });

      const icsStr = req.file.buffer.toString('utf-8');
      const parsed = ical.parseICS(icsStr);

      const { rows: existingIds } = await pool.query(
        `SELECT google_event_id FROM appointments WHERE calendar_id = $1 AND google_event_id LIKE 'ics:%'`,
        [calId]
      );
      const existingSet = new Set(existingIds.map((r) => r.google_event_id));

      let imported = 0;
      let skipped = 0;

      for (const key of Object.keys(parsed)) {
        const ev = parsed[key];
        if (!ev || ev.type !== 'VEVENT') continue;
        const uid = ev.uid || key;
        const icsEventId = 'ics:' + uid;
        if (existingSet.has(icsEventId)) {
          skipped++;
          continue;
        }

        const start = ev.start ? (ev.start instanceof Date ? ev.start : new Date(ev.start)) : null;
        const end = ev.end ? (ev.end instanceof Date ? ev.end : new Date(ev.end)) : null;
        if (!start || !end) continue;

        const title = ev.summary || '(No title)';

        await pool.query(
          `INSERT INTO appointments (calendar_id, category_id, title, start_time, end_time, notes, location, status, created_by, google_event_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'scheduled', $8, $9)`,
          [
            calId,
            categoryId,
            title,
            start.toISOString(),
            end.toISOString(),
            ev.description || null,
            ev.location || null,
            req.user.id,
            icsEventId,
          ]
        );
        imported++;
        existingSet.add(icsEventId);
      }

      res.json({
        imported,
        skipped,
        message: `Imported ${imported} event(s) from file${skipped > 0 ? `, skipped ${skipped} duplicate(s)` : ''}.`,
      });
    } catch (err) {
      console.error('ICS import error:', err);
      res.status(500).json({ error: err.message || 'Failed to import ICS file' });
    }
  }
);

module.exports = router;
