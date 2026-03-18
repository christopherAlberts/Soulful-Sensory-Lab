require('dotenv').config();
const express = require('express');
const cors = require('cors');

const { pool } = require('./db');
const authRoutes = require('./routes/auth');
const superAdminRoutes = require('./routes/superadmin');
const usersRoutes = require('./routes/users');
const settingsRoutes = require('./routes/settings');
const patientsRoutes = require('./routes/patients');
const appointmentsRoutes = require('./routes/appointments');
const categoriesRoutes = require('./routes/categories');
const todosRoutes = require('./routes/todos');
const uploadRoutes = require('./routes/upload');
const { authMiddleware } = require('./middleware/auth');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3071;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3070', credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/superadmin', superAdminRoutes);
app.use('/api/settings', authMiddleware, settingsRoutes);
app.use('/api/users', authMiddleware, usersRoutes);
app.use('/api/patients', authMiddleware, patientsRoutes);
app.use('/api/appointments', authMiddleware, appointmentsRoutes);
app.use('/api/categories', authMiddleware, categoriesRoutes);
app.use('/api/todos', authMiddleware, todosRoutes);
app.use('/api/calendars', authMiddleware, require('./routes/calendars'));
app.use('/api/google-import', require('./routes/google-import'));
app.use('/api', uploadRoutes.router);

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
    // Create tables only if they don't exist - dev data persists across restarts
    await client.query(`
      CREATE TABLE IF NOT EXISTS super_admins (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        password_hash VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        telephone VARCHAR(50),
        title VARCHAR(50),
        first_name VARCHAR(100),
        last_name VARCHAR(100),
        profile_image VARCHAR(255),
        active BOOLEAN DEFAULT TRUE,
        settings JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS calendars (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS calendar_users (
        id SERIAL PRIMARY KEY,
        calendar_id INTEGER NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        role VARCHAR(20) NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer', 'editor', 'admin')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(calendar_id, user_id)
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS appointment_categories (
        id SERIAL PRIMARY KEY,
        calendar_id INTEGER NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        color VARCHAR(7) DEFAULT '#3B82F6',
        capacity_limit INTEGER,
        description TEXT,
        default_duration_minutes INTEGER,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(calendar_id, name)
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS patients (
        id SERIAL PRIMARY KEY,
        calendar_id INTEGER NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        date_of_birth DATE,
        id_number VARCHAR(50),
        hospital_number VARCHAR(50),
        eye_clinic_number VARCHAR(50),
        phone VARCHAR(50),
        phone_2 VARCHAR(50),
        email VARCHAR(255),
        address TEXT,
        insurance_provider VARCHAR(100),
        insurance_policy VARCHAR(100),
        notes TEXT,
        emergency_contact VARCHAR(255),
        emergency_contact_phone VARCHAR(50),
        preferred_language VARCHAR(50),
        referral_source VARCHAR(255),
        allergies TEXT,
        medical_notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await client.query(`ALTER TABLE patients ADD COLUMN IF NOT EXISTS hospital_number VARCHAR(50)`);
    await client.query(`ALTER TABLE patients ADD COLUMN IF NOT EXISTS eye_clinic_number VARCHAR(50)`);
    await client.query(`ALTER TABLE patients ADD COLUMN IF NOT EXISTS phone_2 VARCHAR(50)`);
    await client.query(`
      UPDATE patients SET eye_clinic_number = 'EC-' || LPAD(id::text, 4, '0')
      WHERE eye_clinic_number IS NULL OR eye_clinic_number = ''
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS appointments (
        id SERIAL PRIMARY KEY,
        calendar_id INTEGER NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
        patient_id INTEGER REFERENCES patients(id),
        category_id INTEGER REFERENCES appointment_categories(id),
        title VARCHAR(255),
        start_time TIMESTAMP NOT NULL,
        end_time TIMESTAMP NOT NULL,
        notes TEXT,
        location VARCHAR(255),
        status VARCHAR(50) DEFAULT 'scheduled',
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS google_calendar_connections (
        id SERIAL PRIMARY KEY,
        calendar_id INTEGER NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
        google_calendar_id VARCHAR(255) NOT NULL,
        google_calendar_name VARCHAR(255),
        access_token TEXT,
        refresh_token TEXT,
        token_expiry TIMESTAMP,
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(calendar_id, google_calendar_id)
      )
    `);

    await client.query(`ALTER TABLE appointments ADD COLUMN IF NOT EXISTS google_event_id VARCHAR(255)`);
    await client.query(`ALTER TABLE appointments ADD COLUMN IF NOT EXISTS google_connection_id INTEGER REFERENCES google_calendar_connections(id) ON DELETE SET NULL`);

    await client.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        calendar_id INTEGER NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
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

    await client.query(`
      CREATE TABLE IF NOT EXISTS todo_messages (
        id SERIAL PRIMARY KEY,
        todo_id INTEGER NOT NULL REFERENCES todos(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL REFERENCES users(id),
        message TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create default super admin (admin / admin1234)
    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash('admin1234', 10);
    await client.query(
      `INSERT INTO super_admins (username, password_hash) VALUES ('admin', $1)
       ON CONFLICT (username) DO NOTHING`,
      [passwordHash]
    );
    console.log('Super admin ready (username: admin, password: admin1234)');

    // Seed default appointment categories for calendars that have none
    const defaultCategories = [
      ['FOLLOW-UPS', '#3B82F6', null, 15],
      ['CLINIC F/UP', '#10B981', null, 15],
      ['THEATRE LA (NEW)', '#8B5CF6', null, 30],
      ['WALK IN', '#F59E0B', 15, 15],
      ['THEATRE GA', '#EC4899', null, 60],
      ['AVASTIN', '#06B6D4', null, 30],
      ['LASER', '#F97316', null, 30],
      ['DR SM + AXM CLINIC', '#84CC16', null, 30],
      ['NEW PATIENTS', '#14B8A6', null, 30],
      ['DEP EVENTS', '#6366F1', null, 60],
      ['Birthdays', '#F43F5E', null, 15],
      ['EYECLINIC/WARD Nursing', '#0EA5E9', null, 30],
      ['Tasks', '#64748B', null, 15],
      ['VISUAL FIELD', '#22C55E', 3, 30],
      ['Private', '#6B7280', null, 30],
    ];
    const { rows: calendars } = await client.query('SELECT id FROM calendars');
    for (const cal of calendars) {
      let added = 0;
      for (let i = 0; i < defaultCategories.length; i++) {
        const [name, color, capacityLimit, defaultDuration] = defaultCategories[i];
        const { rowCount } = await client.query(
          `INSERT INTO appointment_categories (calendar_id, name, color, capacity_limit, default_duration_minutes, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (calendar_id, name) DO NOTHING`,
          [cal.id, name, color, capacityLimit, defaultDuration, i]
        );
        if (rowCount > 0) added++;
      }
      if (added > 0) console.log(`Seeded ${added} default categories for calendar ${cal.id}`);
    }

    // Seed test data for demo calendar (next 4 months: patients, appointments)
    const { rows: demoCals } = await client.query(
      "SELECT id FROM calendars WHERE name ILIKE '%demo%'"
    );
    const FIRST_NAMES = ['James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda', 'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica', 'Thomas', 'Sarah', 'Charles', 'Karen'];
    const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson'];
    const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    const toISO = (d) => d.toISOString();

    for (const { id: calId } of demoCals) {
      const { rows: categories } = await client.query(
        'SELECT id, calendar_id, name, default_duration_minutes FROM appointment_categories WHERE calendar_id = $1',
        [calId]
      );
      if (categories.length === 0) continue;

      const { rows: calUsers } = await client.query(
        'SELECT user_id FROM calendar_users WHERE calendar_id = $1 LIMIT 1',
        [calId]
      );
      const createdBy = calUsers[0]?.user_id || null;

      const { rows: existingPatients } = await client.query(
        'SELECT id FROM patients WHERE calendar_id = $1',
        [calId]
      );
      let patientIds = existingPatients.map((p) => p.id);
      if (patientIds.length < 30) {
        const toCreate = 30 - patientIds.length;
        for (let i = 0; i < toCreate; i++) {
          const fn = randomItem(FIRST_NAMES);
          const ln = randomItem(LAST_NAMES);
          const { rows } = await client.query(
            `INSERT INTO patients (calendar_id, first_name, last_name, date_of_birth, phone, email, address)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
            [calId, fn, ln, new Date(1950 + randomInt(0, 50), randomInt(0, 11), randomInt(1, 28)).toISOString().slice(0, 10), `+27${randomInt(600000000, 899999999)}`, `${fn.toLowerCase()}.${ln.toLowerCase()}@example.com`, `${randomInt(1, 200)} Main Street`]
          );
          patientIds.push(rows[0].id);
        }
        console.log(`Seeded ${toCreate} patients for demo calendar ${calId}`);
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const futureEnd = new Date(today);
      futureEnd.setMonth(futureEnd.getMonth() + 4);
      const { rows: futureCount } = await client.query(
        'SELECT COUNT(*) FROM appointments WHERE calendar_id = $1 AND start_time >= $2 AND start_time <= $3',
        [calId, toISO(today), toISO(futureEnd)]
      );
      if (parseInt(futureCount[0].count) < 100) {
        let created = 0;
        const d = new Date(today);
        while (d <= futureEnd) {
          if (d.getDay() >= 1 && d.getDay() <= 5) {
            const slotsPerDay = randomInt(8, 16);
            const used = new Set();
            for (let s = 0; s < slotsPerDay; s++) {
              const hour = randomInt(8, 16);
              const slotKey = `${d.getTime()}-${hour}`;
              if (used.has(slotKey)) continue;
              used.add(slotKey);
              const cat = randomItem(categories);
              const patientId = patientIds.length > 0 && Math.random() > 0.2 ? randomItem(patientIds) : null;
              const start = new Date(d);
              start.setHours(hour, randomInt(0, 3) * 15, 0, 0);
              const end = new Date(start);
              end.setMinutes(end.getMinutes() + (cat.default_duration_minutes || 30));
              await client.query(
                `INSERT INTO appointments (calendar_id, patient_id, category_id, title, start_time, end_time, notes, created_by)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                [calId, patientId, cat.id, patientId ? null : `Task - ${cat.name}`, toISO(start), toISO(end), randomInt(0, 8) === 0 ? 'Follow-up required' : null, createdBy]
              );
              created++;
            }
          }
          d.setDate(d.getDate() + 1);
        }
        console.log(`Seeded ${created} appointments for demo calendar ${calId} (next 4 months)`);
      }

    }
  } finally {
    client.release();
  }
}

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`IRYS Backend running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database init failed:', err);
    process.exit(1);
  });

module.exports = { app, pool };
