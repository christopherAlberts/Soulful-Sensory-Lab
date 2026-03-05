const bcrypt = require('bcryptjs');
const { pool } = require('./db');

const FIRST_NAMES = [
  'James', 'Mary', 'John', 'Patricia', 'Robert', 'Jennifer', 'Michael', 'Linda',
  'William', 'Elizabeth', 'David', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Charles', 'Karen', 'Daniel', 'Nancy', 'Matthew', 'Betty',
  'Anthony', 'Margaret', 'Mark', 'Sandra', 'Donald', 'Ashley', 'Steven', 'Kimberly'
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
  'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson'
];

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function toISO(d) {
  return d.toISOString();
}

async function seed() {
  const client = await pool.connect();
  try {
    // Check if Admin user exists (by email)
    let { rows: adminRows } = await client.query(
      "SELECT id FROM users WHERE LOWER(email) = 'admin@iris-clinic.com'"
    );
    let adminId;

    if (adminRows.length === 0) {
      const passwordHash = await bcrypt.hash('admin1234', 10);
      const { rows } = await client.query(
        `INSERT INTO users (password_hash, email, telephone, first_name)
         VALUES ($1, 'admin@iris-clinic.com', '+27123456789', 'Admin')
         RETURNING id`,
        [passwordHash]
      );
      adminId = rows[0].id;
      // Add to first calendar as admin if calendars exist
      const { rows: cals } = await client.query('SELECT id FROM calendars LIMIT 1');
      if (cals.length > 0) {
        await client.query(
          'INSERT INTO calendar_users (calendar_id, user_id, role) VALUES ($1, $2, $3) ON CONFLICT (calendar_id, user_id) DO NOTHING',
          [cals[0].id, adminId, 'admin']
        );
      }
      console.log('Created Admin user (email: admin@iris-clinic.com, password: admin1234)');
    } else {
      adminId = adminRows[0].id;
    }

    // Get category IDs (with calendar_id for appointments)
    const { rows: categories } = await client.query(
      'SELECT id, calendar_id, name, default_duration_minutes FROM appointment_categories ORDER BY id'
    );
    if (categories.length === 0) {
      console.log('No categories found, skipping seed');
      return;
    }

    // Create patients if none exist
    const { rows: patientCount } = await client.query('SELECT COUNT(*) FROM patients');
    let patientIds = [];

    if (parseInt(patientCount[0].count) === 0) {
      for (let i = 0; i < 40; i++) {
        const firstName = randomItem(FIRST_NAMES);
        const lastName = randomItem(LAST_NAMES);
        const dob = new Date(1950 + randomInt(0, 50), randomInt(0, 11), randomInt(1, 28));
        const { rows } = await client.query(
          `INSERT INTO patients (first_name, last_name, date_of_birth, phone, email, address)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
          [
            firstName,
            lastName,
            dob.toISOString().slice(0, 10),
            `+27${randomInt(600000000, 899999999)}`,
            `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
            `${randomInt(1, 200)} Main Street, City`
          ]
        );
        patientIds.push(rows[0].id);
      }
      console.log(`Created ${patientIds.length} test patients`);
    } else {
      const { rows } = await client.query('SELECT id FROM patients');
      patientIds = rows.map((r) => r.id);
    }

    // Create appointments if few exist
    const { rows: apptCount } = await client.query('SELECT COUNT(*) FROM appointments');
    const existingAppts = parseInt(apptCount[0].count);

    const createAppointmentsForRange = async (startDate, endDate, maxPerDay = 18) => {
      let created = 0;
      const d = new Date(startDate);
      d.setHours(0, 0, 0, 0);
      while (d <= endDate) {
        const dayOfWeek = d.getDay();
        if (dayOfWeek >= 1 && dayOfWeek <= 5) {
          const date = new Date(d);
          const slotsPerDay = randomInt(5, maxPerDay);
          const usedSlots = new Set();

          for (let s = 0; s < slotsPerDay; s++) {
            const hour = randomInt(8, 16);
            const slotKey = `${hour}`;
            if (usedSlots.has(slotKey)) continue;
            usedSlots.add(slotKey);

            const category = randomItem(categories);
            const patientId = patientIds.length > 0 ? randomItem(patientIds) : null;
            const start = new Date(date);
            start.setHours(hour, randomInt(0, 3) * 15, 0, 0);
            const end = new Date(start);
            const duration = category.default_duration_minutes || randomInt(15, 45);
            end.setMinutes(end.getMinutes() + duration);

            await client.query(
              `INSERT INTO appointments (calendar_id, patient_id, category_id, title, start_time, end_time, notes, created_by)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                category.calendar_id,
                patientId,
                category.id,
                patientId ? null : `Task - ${category.name}`,
                toISO(start),
                toISO(end),
                randomInt(0, 10) === 0 ? 'Follow-up required' : null,
                adminId
              ]
            );
            created++;
          }
        }
        d.setDate(d.getDate() + 1);
      }
      return created;
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const futureEnd = new Date(today);
    futureEnd.setMonth(futureEnd.getMonth() + 3);

    if (existingAppts < 150) {
      const pastStart = new Date(today);
      pastStart.setDate(1);
      pastStart.setMonth(pastStart.getMonth() - 3);
      const pastEnd = new Date(today);
      pastEnd.setDate(pastEnd.getDate() - 1);

      let created = 0;
      if (pastStart <= pastEnd) {
        created += await createAppointmentsForRange(pastStart, pastEnd);
      }
      created += await createAppointmentsForRange(today, futureEnd);
      console.log(`Created ${created} test appointments (past + next 3 months)`);
    } else {
      const { rows: futureCount } = await client.query(
        'SELECT COUNT(*) FROM appointments WHERE start_time >= $1 AND start_time <= $2',
        [toISO(today), toISO(futureEnd)]
      );
      if (parseInt(futureCount[0].count) < 50) {
        const created = await createAppointmentsForRange(today, futureEnd, 12);
        console.log(`Created ${created} test appointments for next 3 months`);
      }
    }
  } finally {
    client.release();
  }
}

module.exports = { seed };
