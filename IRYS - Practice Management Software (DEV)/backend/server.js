require('dotenv').config();
const express = require('express');
const cors = require('cors');

const { pool } = require('./db');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const settingsRoutes = require('./routes/settings');
const patientsRoutes = require('./routes/patients');
const appointmentsRoutes = require('./routes/appointments');
const categoriesRoutes = require('./routes/categories');
const todosRoutes = require('./routes/todos');
const { authMiddleware } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 3071;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3070', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/settings', authMiddleware, settingsRoutes);
app.use('/api/users', authMiddleware, usersRoutes);
app.use('/api/patients', authMiddleware, patientsRoutes);
app.use('/api/appointments', authMiddleware, appointmentsRoutes);
app.use('/api/categories', authMiddleware, categoriesRoutes);
app.use('/api/todos', authMiddleware, todosRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

async function initDb() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        telephone VARCHAR(50),
        admin BOOLEAN DEFAULT FALSE,
        active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS appointment_categories (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        color VARCHAR(7) DEFAULT '#3B82F6',
        capacity_limit INTEGER,
        description TEXT,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS patients (
        id SERIAL PRIMARY KEY,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        date_of_birth DATE,
        id_number VARCHAR(50),
        phone VARCHAR(50),
        email VARCHAR(255),
        address TEXT,
        insurance_provider VARCHAR(100),
        insurance_policy VARCHAR(100),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        id SERIAL PRIMARY KEY,
        patient_id INTEGER REFERENCES patients(id),
        category_id INTEGER REFERENCES appointment_categories(id),
        title VARCHAR(255),
        start_time TIMESTAMP NOT NULL,
        end_time TIMESTAMP NOT NULL,
        notes TEXT,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // Add new columns if they don't exist (migrations)
    const migrations = [
      'ALTER TABLE appointments ADD COLUMN location VARCHAR(255)',
      'ALTER TABLE appointments ADD COLUMN status VARCHAR(50) DEFAULT \'scheduled\'',
      'ALTER TABLE appointment_categories ADD COLUMN default_duration_minutes INTEGER',
      'ALTER TABLE patients ADD COLUMN emergency_contact VARCHAR(255)',
      'ALTER TABLE patients ADD COLUMN emergency_contact_phone VARCHAR(50)',
      'ALTER TABLE patients ADD COLUMN preferred_language VARCHAR(50)',
      'ALTER TABLE patients ADD COLUMN referral_source VARCHAR(255)',
      'ALTER TABLE patients ADD COLUMN allergies TEXT',
      'ALTER TABLE patients ADD COLUMN medical_notes TEXT',
      'ALTER TABLE users ADD COLUMN settings JSONB',
    ];
    await client.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        todo_number INTEGER NOT NULL DEFAULT 1,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        assigned_to_user_id INTEGER REFERENCES users(id),
        status VARCHAR(50) DEFAULT 'pending',
        priority VARCHAR(50) DEFAULT 'medium',
        tags TEXT DEFAULT '[]',
        attachments TEXT DEFAULT '[]',
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    for (const sql of migrations) {
      try {
        await client.query(sql);
      } catch (e) {
        if (e.code !== '42701') throw e; // ignore duplicate_column
      }
    }

    const { rows } = await client.query('SELECT COUNT(*) FROM appointment_categories');
    if (parseInt(rows[0].count) === 0) {
      const defaults = [
        ['FOLLOW-UPS', '#3B82F6', null],
        ['CLINIC F/UP', '#10B981', null],
        ['THEATRE LA (NEW)', '#8B5CF6', null],
        ['WALK IN', '#F59E0B', 15],
        ['THEATRE GA', '#EC4899', null],
        ['AVASTIN', '#06B6D4', null],
        ['LASER', '#EF4444', null],
        ['DR SM + AXM CLINIC', '#6366F1', null],
        ['NEW PATIENTS', '#14B8A6', null],
        ['DEP EVENTS', '#84CC16', null],
        ['Birthdays', '#F97316', null],
        ['EYECLINIC/WARD Nursing', '#0EA5E9', null],
        ['Tasks', '#64748B', null],
        ['VISUAL FIELD', '#A855F7', 3],
      ];
      for (let i = 0; i < defaults.length; i++) {
        await client.query(
          'INSERT INTO appointment_categories (name, color, capacity_limit, sort_order) VALUES ($1, $2, $3, $4)',
          [defaults[i][0], defaults[i][1], defaults[i][2], i]
        );
      }
    }

    await require('./seed').seed();
  } finally {
    client.release();
  }
}

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`IRIS Backend running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database init failed:', err);
    process.exit(1);
  });

module.exports = { app, pool };
